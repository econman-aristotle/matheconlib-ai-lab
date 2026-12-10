"""Fixed-vintage national ACS tract importer and public-Census-only read API."""
import csv
import datetime as dt
import functools
import gzip
import io
import json
import math
import os
import re
import stat
import tempfile
import time
import urllib.parse
import urllib.request
import zipfile
from contextlib import ExitStack, closing

DIRECTORY = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/"
ARCHIVE = DIRECTORY+"5YRData.zip"
ZIP_DIRECTORY = "data/prt01/prod/sumfile_new/output/2024/5YRData/"
ZIP_LIMIT = 512*1024**2
REQUEST_HEADERS = {"User-Agent":"EconSolve-Census-archive/1.0","Accept-Encoding":"identity"}
ID = re.compile(r"[BC][0-9]{5,6}[A-Z]{0,3}", re.ASCII)
TRACT = re.compile(r"1400000US([0-9]{11})", re.ASCII)
MAX_BYTES = 3 * 1024**3
MAX_LINE = 2 * 1024**2
MAX_ROWS = 150_000
VINTAGE = "2020–2024 ACS five-year detailed tables"
# Census negative sentinel values. Preserve source cells unchanged in the archive.
SPECIAL = {-999999999,-888888888,-666666666,-555555555,-333333333,-222222222}

def now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")

def source(table):
    if not isinstance(table,str) or not ID.fullmatch(table):
        raise ValueError("Invalid table")
    return DIRECTORY + "acsdt5y2024-" + table.lower() + ".dat"

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,req,fp,code,msg,headers,newurl):
        return None

class CensusZip(io.RawIOBase):
    """Seek in the separate official ZIP64 release using bounded HTTP ranges."""
    def __init__(self):
        super().__init__()
        self.client=urllib.request.build_opener(NoRedirect())
        self.size=self.stamp=None
        self.pos=self.start=self.requests=self.received=0
        self.block=self.fetch(0,63)
        if not self.block.startswith(b"PK\x03\x04"):
            raise ValueError("Invalid Census ZIP signature")

    def fetch(self,start,end):
        length=end-start+1
        self.requests+=1
        if self.requests>140 or self.received+length>ZIP_LIMIT+10*1024**2 or not 0<length<=4*1024**2:
            raise ValueError("ZIP read limit exceeded")
        headers={**REQUEST_HEADERS,"Range":f"bytes={start}-{end}"}
        req=urllib.request.Request(ARCHIVE,headers=headers)
        with self.client.open(req,timeout=45) as response:
            if response.status!=206 or response.geturl()!=ARCHIVE:
                raise ValueError("Census ZIP byte ranges unavailable")
            match=re.fullmatch(r"bytes ([0-9]+)-([0-9]+)/([0-9]+)",response.headers.get("Content-Range",""))
            if not match or (int(match[1]),int(match[2]))!=(start,end):
                raise ValueError("Inconsistent ZIP range")
            size=int(match[3])
            stamp=response.headers.get("ETag") or response.headers.get("Last-Modified")
            if (not stamp or not end<size<=32*1024**3 or
                (self.size is not None and (size!=self.size or stamp!=self.stamp))):
                raise ValueError("Inconsistent Census ZIP version")
            data=response.read(length+1)
            if len(data)!=length:
                raise ValueError("Incomplete Census ZIP range")
            self.size,self.stamp=size,stamp
            self.received+=length
            return data

    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos
    def seek(self,offset,whence=0):
        position={0:0,1:self.pos,2:self.size}[whence]+offset
        if position<0 or position>self.size:
            raise OSError("Invalid Census archive offset")
        self.pos=position
        return position

    def read(self,n=-1):
        size=min(self.size-self.pos,n) if n>=0 else self.size-self.pos
        if size>4*1024**2:
            raise ValueError("Excessive ZIP directory or read size")
        out=bytearray()
        while len(out)<size:
            if not self.start<=self.pos<self.start+len(self.block):
                self.start=min(self.pos,max(0,self.size-256*1024))
                end=min(self.size,self.start+4*1024**2)-1
                self.block=self.fetch(self.start,end)
            at=self.pos-self.start
            chunk=self.block[at:at+size-len(out)]
            out.extend(chunk)
            self.pos+=len(chunk)
        return bytes(out)

def archive_entry(archive,table):
    filename=source(table).rsplit("/",1)[1]
    matches=[m for m in archive.infolist() if m.filename==ZIP_DIRECTORY+filename]
    if len(matches)!=1:
        raise ValueError("Missing or duplicate Census ZIP member")
    info=matches[0]
    if (info.orig_filename!=info.filename or info.flag_bits&1 or
        stat.S_IFMT(info.external_attr>>16) not in (0,stat.S_IFREG) or
        info.compress_type not in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED) or
        not 0<info.file_size<=MAX_BYTES or not 0<info.compress_size<=ZIP_LIMIT):
        raise ValueError("Unsupported Census ZIP member")
    return info

def partition_zip(table,folder,deadline):
    with CensusZip() as stream, zipfile.ZipFile(stream,"r",allowZip64=True) as archive:
        info=archive_entry(archive,table)
        # ZipExtFile checks the member's CRC when the stream reaches EOF.
        # No S3 object is written until the complete member passes validation.
        with archive.open(info,"r") as member:
            result=partition(member,table,folder,deadline)
            if result[2]!=info.file_size or member.read(1):
                raise ValueError("Incomplete Census ZIP member")
        return result,{"source":ARCHIVE,"archiveMember":info.filename,
                       "archiveCrc32":f"{info.CRC:08x}","archiveVersion":stream.stamp}

@functools.cache
def s3():
    import boto3
    from botocore.config import Config
    return boto3.client("s3", config=Config(retries={"mode":"standard","total_max_attempts":3}))

def bucket():
    return os.environ["BUCKET_NAME"]

def load(key, optional=False):
    client = s3()
    try:
        obj = client.get_object(Bucket=bucket(), Key=key)
    except client.exceptions.NoSuchKey:
        if optional:
            return None
        raise
    with closing(obj["Body"]) as body:
        return json.loads(body.read())

@functools.cache
def manifest():
    return {r["id"]:r for r in load("manifest/tables.json")}

def save(key, value):
    s3().put_object(Bucket=bucket(),Key=key,Body=json.dumps(value,ensure_ascii=False,separators=(",",":")).encode(),
                    ContentType="application/json",ServerSideEncryption="AES256")

def parsed_header(header,table):
    labels = header.strip("\r\n").split("|")
    if labels[0] != "GEO_ID":
        raise ValueError("Unexpected geographic header")
    by_code = {}
    for i,name in enumerate(labels[1:],1):
        m = re.fullmatch(re.escape(table) + r"_([EM])([0-9]{3})",name)
        if m:
            code = table+"_"+m[2]+m[1]
            if code in by_code:
                raise ValueError("Duplicate Census field")
            by_code[code] = i
    estimates = sorted(c for c in by_code if c.endswith("E"))
    if not estimates:
        raise ValueError("Missing Census estimates")
    # Administrative and allocation tables (e.g. B98014 and B992510) publish
    # estimates without any MOE fields. Never invent an uncertainty value.
    codes = [v for c in estimates for v in (c,c[:-1]+"M") if v in by_code]
    return codes,[by_code[c] for c in codes],len(labels)

def partition(stream,table,folder,deadline=None):
    """Read a single official .dat stream; produce one gzip CSV per populated state."""
    start = stream.readline(MAX_LINE+1)
    if len(start)>MAX_LINE:
        raise ValueError("Oversized header")
    codes,indices,width = parsed_header(start.decode("utf-8-sig"),table)
    bytes_read=len(start); counts={}; writers={}; seen=set()
    with ExitStack() as files:
        while True:
            line=stream.readline(MAX_LINE+1)
            if not line:
                break
            bytes_read+=len(line)
            if len(line)>MAX_LINE or bytes_read>MAX_BYTES or (deadline and time.monotonic()>deadline):
                raise ValueError("Source exceeded import size or time limit")
            if not line.startswith(b"1400000US"):
                continue
            fields=line.rstrip(b"\r\n").decode("utf-8").split("|")
            match=TRACT.fullmatch(fields[0])
            if not match:
                continue
            if len(fields)!=width:
                raise ValueError("Unexpected Census data row width")
            geoid=match[1]; state=geoid[:2]
            if geoid in seen or len(seen)>=MAX_ROWS:
                raise ValueError("Duplicate or excessive tract rows")
            seen.add(geoid)
            if state not in writers:
                out=files.enter_context(gzip.open(os.path.join(folder,state+".csv.gz"),"wt",encoding="utf-8",newline="",compresslevel=3))
                writers[state]=csv.writer(out,lineterminator="\n")
                writers[state].writerow(["GEOID",*codes])
            writers[state].writerow([geoid,*(fields[i] for i in indices)])
            counts[state]=counts.get(state,0)+1
    return codes,counts,bytes_read

def collect(table,job,context,*,from_archive=False):
    allowed=manifest()
    if not isinstance(table,str) or not ID.fullmatch(table) or table not in allowed:
        raise ValueError("Table outside official manifest")
    existing=load("complete/"+table+".json",True)
    if existing:
        return {**existing,"skipped":True}
    started=now()
    try:
        with tempfile.TemporaryDirectory() as folder:
            deadline=time.monotonic()+max(0,context.get_remaining_time_in_millis()/1000-50)
            if from_archive:
                (codes,counts,bytes_read),provenance=partition_zip(table,folder,deadline)
            else:
                provenance={"source":source(table)}
                req=urllib.request.Request(source(table),headers=REQUEST_HEADERS)
                with urllib.request.urlopen(req,timeout=45) as stream:
                    if stream.geturl()!=source(table):
                        raise ValueError("Unexpected Census redirect")
                    expected_length=stream.headers.get("Content-Length")
                    if expected_length and int(expected_length)>MAX_BYTES:
                        raise ValueError("Source exceeds import size limit")
                    codes,counts,bytes_read=partition(stream,table,folder,deadline)
                    if expected_length and bytes_read!=int(expected_length):
                        raise ValueError("Incomplete Census response")
            for state in sorted(counts):
                with open(os.path.join(folder,state+".csv.gz"),"rb") as body:
                    s3().put_object(Bucket=bucket(),Key=f"data/{table}/{state}.csv.gz",Body=body,
                        ContentType="text/csv",ContentEncoding="gzip",ServerSideEncryption="AES256")
        rec=allowed[table]
        labels={v["id"]:v.get("label") for v in rec.get("variables",[]) if isinstance(v,dict) and "id"in v}
        meta={"table":table,"title":rec.get("title",table),"universe":rec.get("universe"),"vintage":VINTAGE,
            **provenance,"status":"complete","startedAt":started,"updatedAt":now(),
            "rows":sum(counts.values()),"states":counts,"sourceBytes":bytes_read,
            "variables":[{"estimate":c,"moe":c[:-1]+"M" if c[:-1]+"M" in codes else None,
                          "label":labels.get(c)} for c in codes if c.endswith("E")]}
        save("complete/"+table+".json",meta)
        return meta
    except Exception as exc:
        # Never expose stack traces or raw upstream responses over HTTP.
        save("failed/"+table+".json",{"table":table,"status":"failed","updatedAt":now(),
            "attempt":job.get("attributes",{}).get("ApproximateReceiveCount"),"error":type(exc).__name__})
        raise

def work(event, context):
    # Only the private import function accepts this explicit operator action.
    # The public GET routes invoke read() on a separate read-only Lambda role.
    if isinstance(event,dict) and set(event)=={"repairFromArchive"}:
        result=collect(event["repairFromArchive"],{},context,from_archive=True)
        return {k:result[k] for k in ("table","status","skipped","rows","source","archiveMember","archiveCrc32","sourceBytes") if k in result}
    for job in event["Records"]:
        d=json.loads(job["body"])
        if not isinstance(d,dict) or set(d)!={"table"} or not isinstance(d["table"],str) or not ID.fullmatch(d["table"]):
            raise ValueError("Unexpected queue message")
        collect(d["table"],job,context)

def keys(prefix):
    pages=s3().get_paginator("list_objects_v2").paginate(Bucket=bucket(),Prefix=prefix)
    return {row["Key"][len(prefix):-5] for page in pages for row in page.get("Contents",[])
            if row["Key"].endswith(".json")}

def number(cell):
    try:
        value=float(cell)
    except (ValueError,TypeError):
        return None
    return value if math.isfinite(value) and value not in SPECIAL else None

def selected_rows(stream,variable,prefix):
    rows=csv.DictReader(stream)
    moe=variable[:-1]+"M"
    if variable not in (rows.fieldnames or []):
        raise ValueError("Unavailable archive columns")
    return [{"geoid":r["GEOID"],"value":number(r[variable]),"moe":number(r.get(moe))}
            for r in rows if r["GEOID"].startswith(prefix)]

def reply(code,payload):
    return {"statusCode":code,"headers":{"content-type":"application/json","cache-control":"public, max-age=60",
        "x-content-type-options":"nosniff"},"body":json.dumps(payload,ensure_ascii=False,separators=(",",":"))}

def read(event,context):
    path=event.get("rawPath",""); q=event.get("queryStringParameters") or {}; table=q.get("table","")
    if event.get("requestContext",{}).get("http",{}).get("method")!="GET":
        return reply(405,{"error":"Read-only service"})
    if path not in ("/status","/values"):
        return reply(404,{"error":"Unknown route"})
    allowed=manifest()
    if path=="/status" and not table:
        off=q.get("offset","0")
        if not re.fullmatch(r"[0-9]{1,5}",off):
            return reply(400,{"error":"Invalid offset"})
        done=keys("complete/") & allowed.keys(); failed=(keys("failed/") & allowed.keys())-done
        tables=sorted(allowed); offset=int(off); page=tables[offset:offset+100]
        return reply(200,{"vintage":VINTAGE,"asOf":now(),"total":len(allowed),"completed":len(done),"failed":len(failed),
            "pending":len(allowed)-len(done)-len(failed),"nextOffset":offset+100 if offset+100<len(tables) else None,
            "tables":[{"table":t,"status":"complete" if t in done else "failed" if t in failed else "pending"} for t in page]})
    if not ID.fullmatch(table) or table not in allowed:
        return reply(400,{"error":"Unknown Census table"})
    complete=load("complete/"+table+".json",True)
    if not complete:
        progress=load("failed/"+table+".json",True) or {"table":table,"status":"pending"}
        return reply(200 if path=="/status" else 409,progress)
    if path=="/status":
        return reply(200,complete)
    variable=q.get("variable",""); state=q.get("state",""); county=q.get("county","")
    if (not re.fullmatch(r"[0-9]{2}",state) or not re.fullmatch(r"[0-9]{3}",county)
            or variable not in {v["estimate"] for v in complete["variables"]}):
        return reply(400,{"error":"Invalid state, county, or estimate variable"})
    rows=[]
    if state in complete["states"]:
        obj=s3().get_object(Bucket=bucket(),Key=f"data/{table}/{state}.csv.gz")
        with closing(obj["Body"]) as body, gzip.GzipFile(fileobj=body) as gz, io.TextIOWrapper(gz,encoding="utf-8",newline="") as stream:
            rows=selected_rows(stream,variable,state+county)
    return reply(200,{"table":table,"variable":variable,"state":state,"county":county,"source":complete["source"],
        "vintage":VINTAGE,"updatedAt":complete["updatedAt"],"rows":rows})
