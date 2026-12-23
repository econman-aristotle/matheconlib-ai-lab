"""Five-hour public GitHub monitor. Upload immutable inventories before their manifest."""
import concurrent.futures
import gzip
import hashlib
import json
import os
from pathlib import Path
import sys
import time

from discover import ROOT, PINNED, REGISTRY, discover, head, download
from frontier import FRONTIER, screen, link
from observatory import scan, summarize
from worker import GOALS, utc

REGISTERED = set(json.loads(REGISTRY.read_text())) | set(PINNED)
EXCLUDED = set(json.loads((ROOT/'excluded.json').read_text()))
PREFIX = 'public/observatory/'
GUARD = 'state/observatory-guard.json'

def encode(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode()

def packed(obj):
    return gzip.compress(encode(obj),compresslevel=3,mtime=0)

def snapshot(scans,previous,failed,partial,checked):
    stats,totals = summarize(scans)
    old = {p['repo']:p for p in previous.get('projects',[])}
    projects=[]
    for repo in sorted(stats,key=str.lower):
        row=stats[repo]
        prior=old.get(repo)
        stale=repo in failed
        row.update(name=PINNED.get(repo,{}).get('name',repo.split('/')[1]),
                   tracked=repo in REGISTERED,checked=prior['checked'] if stale and prior else checked,
                   stale=stale,delta=None,previous=None)
        if prior:
            row['delta']={k:row[k]-prior[k] for k in ('bodies','placeholders','files')}
            row['previous']=prior['rev']
            row['lastChange']=prior.get('lastChange')
            if prior['rev']!=row['rev']:
                row['lastChange']=dict(at=checked,rev=prior['rev'],delta=row['delta'])
        projects.append(row)
    unavailable=sorted(set(failed)-scans.keys())
    verdicts,flags=screen(scans,GOALS|FRONTIER,REGISTERED.intersection(failed) or REGISTERED-scans.keys())
    history=previous.get('history',[])[-33:]+[dict(at=checked,**totals)]
    return dict(updated=checked,projects=projects,totals=totals,history=history,flags=flags,
                unavailable=unavailable,partial=partial,verdicts=verdicts)

def gaps(scans):
    # Include evidence on both sides of each overlap, without distributing code.
    results=[]
    matches={}
    for repo,item in scans.items():
        for row in item['entries']:
            if row[3]=='placeholder':
                results.append(dict(link(repo,item,row),key=row[4]))
                matches[row[4]]=None
    for repo,item in scans.items():
        for row in item['entries']:
            k=row[4]
            if k and row[3]=='body' and k in matches and not matches[k]:
                matches[k]=link(repo,item,row)
    for g in results:
        g['match']=matches[g['key']]
    return results

def publish(scans,manifest,put,previous):
    # A revision always resolves to the same bytes for a given parser version.
    existing={p['repo']:p for p in previous.get('projects',[])}
    def send(row):
        repo=row['repo']
        old=existing.get(repo,{})
        if old.get('rev')==row['rev'] and old.get('inventory'):
            row['inventory']=old['inventory']
            return
        data=packed(scans[repo])
        row['inventory']='objects/'+hashlib.sha256(data).hexdigest()+'.json'
        put(PREFIX+row['inventory'],data,True)
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(send,manifest['projects']))
    # A compact cross-project search index includes every declaration. Keep
    # the multi-megabyte download off the critical path of the homepage.
    revision=hashlib.sha256(encode([p['inventory'] for p in manifest['projects']])).hexdigest()
    manifest['inventory']='all/'+revision+'.json'
    manifest['gaps']='gaps/'+revision+'.json'
    if manifest['gaps']!=previous.get('gaps'):
        put(PREFIX+manifest['gaps'],packed(gaps(scans)),True)
    if manifest['inventory']!=previous.get('inventory'):
        put(PREFIX+manifest['inventory'],packed(scans),True)
    put(GUARD,encode({k:manifest[k] for k in ('updated','verdicts','inventory')}),False)
    put(PREFIX+'index.json',encode(manifest),False)

def seed(cache,dest):
    # Only lexical metadata is placed in the release, never executable project files.
    entries={}
    for repo in sorted(REGISTERED):
        path,=(cache/'trees').glob(repo.replace('/','~')+'~*.zip')
        entries[repo]=json.load(gzip.open(cache/'cache-index'/(path.stem+'.gz')))
        assert entries[repo]['rev']==path.stem.split('~')[-1] and entries[repo]['files']
    base=[]
    for path in (cache/'base').glob('*.zip'):
        repo='/'.join(path.stem.split('~')[:2])
        item=json.load(gzip.open(cache/'cache-index'/(path.stem+'.gz')))
        assert item['rev']==PINNED[repo]['rev']
        base.append(summarize({repo:item})[0][repo])
    info=json.loads((cache/'trees/discovery.json').read_text())
    baseline=snapshot(entries,{'projects':base},[n for n in info['names'] if n not in EXCLUDED and
        n not in entries and not list((cache/'trees').glob(n.replace('/','~')+'~*.zip'))],info['failed'],utc())
    dest.mkdir(parents=True,exist_ok=True)
    (dest/'seed.gz').write_bytes(packed(entries))
    (dest/'baseline.json').write_bytes(encode(baseline))
    print(baseline['totals'],baseline['unavailable'])
    print({k:v['status'] for k,v in baseline['verdicts'].items() if v['status']!='ready'})

def run():
    import boto3
    s3=boto3.client('s3',region_name='us-east-1')
    bucket=os.environ['BUCKET']
    def put(path,data,compressed):
        attrs={'ContentEncoding':'gzip','CacheControl':'public,max-age=31536000,immutable'} if compressed else {'CacheControl':'max-age=30,must-revalidate'}
        s3.put_object(Bucket=bucket,Key=path,Body=data,ContentType='application/json',**attrs)
    def get(path):
        return s3.get_object(Bucket=bucket,Key=PREFIX+path)['Body'].read()
    marker='state/observatory-current.json'
    try:
        current=s3.list_objects_v2(Bucket=bucket,Prefix=marker)
        previous=json.loads(s3.get_object(Bucket=bucket,Key=marker)['Body'].read()) if current.get('Contents') else {}
    except s3.exceptions.ClientError as ex:
        if ex.response['Error']['Code'] not in ('NoSuchKey','404'):
            raise
        previous={}
    if not previous:
        scans=json.load(gzip.open(ROOT/'seed.gz'))
        baseline=json.loads((ROOT/'baseline.json').read_text())
        publish(scans,baseline,put,{})
        print('Published initial scan',baseline['totals'],flush=True)
        put(marker,encode(baseline),False)
        previous=baseline
    else:
        scans=json.loads(gzip.decompress(get(previous['inventory'])))
    names,partial=discover(scans)
    repos=sorted(set(names)-EXCLUDED)
    def update(repo):
        old=scans.get(repo)
        for wait in (0,4):
            time.sleep(wait)
            try:
                sha=head(repo)
                if old and old['rev']==sha:
                    return repo,old,True
                data=scan(download(repo,sha),sha)
                if data['files']:
                    return repo,data,True
                if not old and repo not in REGISTERED:
                    return repo,None,True
            except Exception as exc:
                print(repo,type(exc).__name__,flush=True)
        return repo,old,False
    failed=[]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for repo,item,ok in pool.map(update,repos):
            if item:
                scans[repo]=item
            if not ok:
                failed.append(repo)
    if not scans or not (scans.keys()-set(failed)):
        raise ValueError('No revisions refreshed')
    manifest=snapshot(scans,previous,failed,partial,utc())
    publish(scans,manifest,put,previous)
    put(marker,encode(manifest),False)
    print(manifest['totals'],failed,partial,flush=True)

if __name__=='__main__':
    if len(sys.argv)==3:
        seed(Path(sys.argv[1]),Path(sys.argv[2]))
    else:
        run()
