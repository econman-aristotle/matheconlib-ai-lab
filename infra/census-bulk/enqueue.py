"""One shot, operator-only producer for the fixed 2024 ACS table archive."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.request import Request, urlopen
from runtime import DIRECTORY, ID, source

TOTAL=1198

class Links(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=set()
    def handle_starttag(self,tag,attrs):
        if tag!="a": return
        href=dict(attrs).get("href","")
        m=re.fullmatch(r"acsdt5y2024-([a-z0-9]+)\.dat",href,re.ASCII)
        if m and ID.fullmatch(m[1].upper()): self.ids.add(m[1].upper())

def official():
    parser=Links()
    with urlopen(Request(DIRECTORY,headers={"User-Agent":"EconSolve-Census-archive/1.0"}),timeout=45) as response:
        if response.geturl()!=DIRECTORY: raise ValueError("Unexpected Census directory redirect")
        data=response.read(4*1024**2+1)
        if len(data)>4*1024**2: raise ValueError("Unexpected directory size")
    parser.feed(data.decode("utf-8")); parser.close()
    if len(parser.ids)!=TOTAL: raise ValueError(f"Expected {TOTAL} official 2024 tables, found {len(parser.ids)}")
    return parser.ids

def normalize(raw,official_ids):
    rows=raw.get("tables") if isinstance(raw,dict) else raw
    if not isinstance(rows,list) or len(rows)!=len(official_ids): raise ValueError("Incomplete table manifest")
    clean={}
    for item in rows:
        if isinstance(item,str): item={"id":item}
        table=item.get("id") or item.get("table") or item.get("name")
        if table not in official_ids or table in clean: raise ValueError("Unverified or duplicate table")
        vs=[]; variable_ids=set()
        for v in item.get("variables",[]):
            code=v.get("id","")
            if not re.fullmatch(re.escape(table)+r"_[0-9]{3}E",code) or code in variable_ids: continue
            variable_ids.add(code); vs.append({"id":code,"label":str(v.get("label") or code)[:1000]})
        clean[table]={"id":table,"source":source(table),"title":str(item.get("title") or table)[:1000],
                      "universe":str(item.get("universe") or "")[:1500],"variables":vs}
    return [clean[k] for k in sorted(clean)]

def select(ids, done, requested, limit):
    if not isinstance(limit,int) or not 1<=limit<=TOTAL: raise ValueError("Set --limit between 1 and 1198")
    wanted=list(dict.fromkeys(requested)) if requested else sorted(ids)
    if set(wanted)-ids: raise ValueError("Requested table is not in the official manifest")
    return [i for i in wanted if i not in done][:limit]

def session_resources(args):
    import boto3
    from botocore.config import Config
    session=boto3.Session(profile_name=args.profile,region_name=args.region)
    cfg=Config(retries={"mode":"standard","total_max_attempts":3})
    cf=session.client("cloudformation",config=cfg)
    info=cf.describe_stacks(StackName=args.stack)["Stacks"][0]
    outputs={x["OutputKey"]:x["OutputValue"] for x in info["Outputs"]}
    return session.client("s3",config=cfg),session.client("sqs",config=cfg),outputs

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--manifest",type=Path)
    p.add_argument("--region",default="us-east-1")
    p.add_argument("--profile",default=None)
    p.add_argument("--stack",default="econsolve-census-bulk")
    p.add_argument("--limit",type=int,help="Maximum tables for this explicit one-shot run")
    p.add_argument("--tables",help="Comma-separated specific IDs, in priority order")
    p.add_argument("--submit",action="store_true",help="Write the verified manifest and send the finite queue batch")
    p.add_argument("--status",action="store_true",help="Read operator queue counts, including the dead letter queue")
    args=p.parse_args()
    s3,sqs,outputs=session_resources(args)
    url=outputs["QueueUrl"]; bucket=outputs["BucketName"]
    if args.status:
        for name in ["QueueUrl","DlqUrl"]:
            attrs=sqs.get_queue_attributes(QueueUrl=outputs[name],AttributeNames=[
                "ApproximateNumberOfMessages","ApproximateNumberOfMessagesNotVisible"])["Attributes"]
            print(name,json.dumps(attrs))
        return 0
    if not args.manifest or args.limit is None: p.error("--manifest and --limit are required")
    ids=official()
    clean=normalize(json.loads(args.manifest.read_text(encoding="utf-8-sig")),ids)
    done={r["Key"].removeprefix("complete/").removesuffix(".json")
          for page in s3.get_paginator("list_objects_v2").paginate(Bucket=bucket,Prefix="complete/") for r in page.get("Contents",[])}
    requested=[s.strip().upper() for s in args.tables.split(",")] if args.tables else None
    selected=select(ids,done,requested,args.limit)
    print(json.dumps({"verified":len(ids),"completed":len(done),"selected":len(selected),
        "first":selected[:10],"submitting":bool(args.submit)}),flush=True)
    if not args.submit: return 0
    payload=json.dumps(clean,ensure_ascii=False,separators=(",",":")).encode()
    if len(payload)>32*1024**2: raise ValueError("Unexpected manifest size")
    s3.put_object(Bucket=bucket,Key="manifest/tables.json",Body=payload,ContentType="application/json",ServerSideEncryption="AES256")
    sent=0
    for start in range(0,len(selected),10):
        entries=[{"Id":i,"MessageBody":json.dumps({"table":i},separators=(",",":")),
            "MessageGroupId":i,"MessageDeduplicationId":"acs-2024-"+i} for i in selected[start:start+10]]
        response=sqs.send_message_batch(QueueUrl=url,Entries=entries)
        sent+=len(response.get("Successful",[]))
        if response.get("Failed"):
            raise RuntimeError(f"Queue rejected entries after {sent} acknowledgements: "+str([v["Id"] for v in response["Failed"]]))
    print(json.dumps({"acknowledged":sent,"manifestSha256":hashlib.sha256(payload).hexdigest()}))
    return 0

if __name__=="__main__":
    sys.exit(main())
