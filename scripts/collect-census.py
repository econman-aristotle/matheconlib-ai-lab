"""Build a reproducible, county-partitioned ACS tract archive from official bulk files."""
import argparse
import concurrent.futures
import csv
import datetime
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import shutil
import time
import urllib.request
import zipfile

BASE='https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/'
DATA=BASE+'data/5YRData/'
SHELL=BASE+'documentation/ACS20245YR_Table_Shells.txt'
TABLES={
 'B01003':('people', {1:'Total population'}),
 'B01002':('years', {1:'Median age',2:'Median age, male',3:'Median age, female'}),
 'B19013':('2024 dollars', {1:'Median household income'}),
 'B19301':('2024 dollars', {1:'Per capita income'}),
 'B25064':('2024 dollars per month', {1:'Median gross rent'}),
 'B25077':('2024 dollars', {1:'Median owner-occupied home value'}),
 'B23025':('people', {1:'Population age 16 and over',2:'In the labor force',3:'Civilian labor force',4:'Employed civilians',5:'Unemployed civilians',6:'Armed Forces',7:'Outside the labor force'}),
 'B25002':('housing units', {1:'Total housing units',2:'Occupied housing units',3:'Vacant housing units'}),
 'B25003':('housing units', {1:'Occupied housing units by tenure',2:'Owner-occupied housing units',3:'Renter-occupied housing units'}),
 'C17002':('people', {1:'Population with a determined poverty status',2:'Income below 50% of the poverty threshold',3:'Income from 50% to 99% of the poverty threshold'}),
}
SENTINELS={-999999999,-888888888,-666666666,-555555555,-333333333,-222222222}

def collect_url(url,dest):
    if dest.is_file(): return
    for i in range(4):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'EconSolve/1.0 Census data collector'})
            with urllib.request.urlopen(req,timeout=100) as src, dest.with_suffix('.part').open('wb') as out:
                if 'text/html' in src.headers.get('Content-Type','') and dest.suffix!='.html':
                    raise ValueError('Census sent HTML in place of data')
                shutil.copyfileobj(src,out)
                if src.headers.get('Content-Length') and out.tell()!=int(src.headers['Content-Length']): raise IOError('Truncated official input')
            os.replace(dest.with_suffix('.part'),dest)
            return
        except (OSError,ValueError):
            if i==3: raise
            time.sleep(2**i)

def number(s):
    if not s or not re.fullmatch(r'-?\d+(?:\.\d+)?',s.strip()): return None
    value=float(s) if '.' in s else int(s)
    return value if value not in SENTINELS and math.isfinite(value) else None

def dump(path,obj):
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n',encoding='utf-8')

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    cache,out=args.cache,args.out
    cache.mkdir(parents=True,exist_ok=True)
    (out/'county').mkdir(parents=True,exist_ok=True)
    collect_url(DATA,cache/'index.html')
    collect_url(SHELL,cache/'shells.txt')
    available=sorted(set(x.upper() for x in re.findall(r'href="acsdt5y2024-([bc]\d{5,6}[a-z]*)\.dat"',(cache/'index.html').read_text(),re.I)))
    assert len(available)>1000 and set(TABLES)<=set(available)
    all_tables={name:{'id':name,'title':name,'universe':'','source':DATA+'acsdt5y2024-'+name.lower()+'.dat','variables':[]} for name in available}
    paths={}
    with (cache/'shells.txt').open(encoding='utf-8-sig',errors='replace') as f:
        for row in csv.DictReader(f,delimiter='|'):
            tid=row['Table ID']
            if tid not in all_tables: continue
            base=row['Unique ID'].strip()
            if not re.fullmatch(re.escape(tid)+r'_\d{3}',base): continue
            group=all_tables[tid]
            label=row['Label'].strip().rstrip(':')
            try: indent=int(row['Indent'])
            except ValueError: indent=0
            prior=paths.get(tid,[])[:indent]
            paths[tid]=prior+[label]
            group.update(title=row['Title'] or group['title'],universe=row['Universe'] or group['universe'])
            group['variables'].append({'id':base+'E','label':' / '.join(paths[tid])})
    dump(out/'tables.json',list(all_tables.values()))
    columns=['GEOID']; specs=[]; variables=[]
    for table,(unit,lines) in TABLES.items():
        for n,label in lines.items():
            for suffix,kind in [('E','Estimate'),('M','Margin of error')]:
                var=f'{table}_{n:03}{suffix}'
                columns.append(var)
                variables.append({'id':var,'label':label if suffix=='E' else label+' — margin of error','unit':unit,'table':table,'type':kind,'universe':all_tables[table]['universe']})
                specs.append((table,f'{table}_{suffix}{n:03}',len(columns)-1))
    def download(t):
        path=cache/(t+'.dat')
        collect_url(all_tables[t]['source'],path)
        return t,path
    rows={}; sources=[]
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        for t,path in pool.map(download,TABLES):
            seen=set()
            with path.open(encoding='utf-8-sig',newline='') as f:
                reader=csv.reader(f,delimiter='|'); header=next(reader)
                assert header[0]=='GEO_ID'
                indices=[(header.index(key),k) for table,key,k in specs if table==t]
                for row in reader:
                    if not row[0].startswith('1400000US'): continue
                    geoid=row[0][9:]
                    if not re.fullmatch(r'\d{11}',geoid) or geoid in seen: raise ValueError('Invalid or duplicate tract in '+t)
                    seen.add(geoid)
                    if geoid not in rows: rows[geoid]=[geoid]+[None]*(len(columns)-1)
                    for i,k in indices: rows[geoid][k]=number(row[i])
            if not seen: raise ValueError('No tracts in '+t)
            with path.open('rb') as f: sha=hashlib.file_digest(f,'sha256').hexdigest()
            sources.append({'table':t,'url':all_tables[t]['source'],'tracts':len(seen),'sha256':sha})
            print(t,len(seen),'tracts',flush=True)
    by_county={}
    for gid in sorted(rows): by_county.setdefault(gid[:5],[]).append(rows[gid])
    for fips,vals in by_county.items(): dump(out/'county'/(fips+'.json'),{'columns':columns,'rows':vals})
    manifest={'schema':1,'year':2024,'period':'2020–2024 ACS 5-year estimates','geography':'Census tract, summary level 140, geography component 00','collectedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'tractCount':len(rows),'countyCount':len(by_county),'stateEquivalents':len({g[:2] for g in rows}),'counties':sorted(by_county),'variables':variables,'sources':sources,'catalogueTableCount':len(available),'archive':'acs2024-tracts.zip','nulls':'Unpublished, unavailable, or a special Census value. Never imputed as zero.','moe':'Published 90% margins of error; estimates are for overlapping five-year survey periods.'}
    dump(out/'manifest.json',manifest)
    with zipfile.ZipFile(out/'acs2024-tracts.zip','w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        with z.open('acs2024-tracts.csv','w') as binary, io.TextIOWrapper(binary,encoding='utf-8',newline='') as stream:
            w=csv.writer(stream); w.writerow(columns); w.writerows(rows[gid] for gid in sorted(rows))
        z.write(out/'manifest.json','manifest.json')
    print('Ready:',len(rows),'tracts in',len(by_county),'county equivalents;',len(variables),'estimate/MOE columns,',len(all_tables),'indexed tables.',flush=True)

if __name__=='__main__': main()
