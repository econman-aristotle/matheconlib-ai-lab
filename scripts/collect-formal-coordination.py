"""Capture public project coordination metadata from the official repository, read only."""
import argparse, datetime as dt, json, re, subprocess
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parents[1]
REPO="matheconlib/matheconlib"
FIELDS={
 "issues":"number title state url updatedAt body labels(first:40){nodes{name}} closedByPullRequestsReferences(first:60,includeClosedPrs:true){totalCount nodes{number repository{nameWithOwner}}}",
 "pullRequests":"number title state url updatedAt isDraft body closingIssuesReferences(first:60){totalCount nodes{number repository{nameWithOwner}}}",
 "discussions":"number title url updatedAt closed category{name} body"
}
def gh(*args):
    result=subprocess.run(["gh","api",*args],capture_output=True,encoding="utf-8",timeout=75)
    if result.returncode:
        raise RuntimeError("GitHub read failed: "+result.stderr[:450])
    return json.loads(result.stdout)
def collect(kind):
    ordering="orderBy:{field:CREATED_AT,direction:ASC},"
    query='query($cursor:String){repository(owner:"matheconlib",name:"matheconlib"){'+kind+'(first:50,'+ordering+'after:$cursor){totalCount pageInfo{endCursor hasNextPage} nodes{'+FIELDS[kind]+'}}}}'
    rows=[];cursor=None;seen=set()
    while True:
        args=["graphql","-f","query="+query]
        if cursor:args.extend(["-f","cursor="+cursor])
        data=gh(*args)
        if data.get("errors"):raise ValueError(str(data["errors"])[:350])
        page=data["data"]["repository"][kind]
        for item in page["nodes"]:
            if item["number"] in seen:raise ValueError("Overlapping GitHub pages")
            seen.add(item["number"]);rows.append(item)
        if not page["pageInfo"]["hasNextPage"]:break
        cursor=page["pageInfo"]["endCursor"]
    if len(rows)!=page["totalCount"]:raise ValueError("Incomplete coordination collection; retry")
    return rows
def refs(item):
    if item["totalCount"]!=len(item["nodes"]):raise ValueError("Missing linked items; inspect pagination")
    return sorted({x["number"] for x in item["nodes"] if x["repository"]["nameWithOwner"].lower()==REPO})
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--sha",required=True)
    parser.add_argument("--detail",type=Path,help="Optional private working copy of public discussion text")
    args=parser.parse_args()
    if not re.fullmatch("[a-f0-9]{40}",args.sha):raise ValueError("Expected a source revision")
    with ThreadPoolExecutor(max_workers=3) as pool:
        batches=dict(zip(FIELDS,pool.map(collect,FIELDS)))
    if args.detail:args.detail.write_text(json.dumps(batches,ensure_ascii=False),encoding="utf-8")
    out={"version":1,"repository":REPO,"sourceSha":args.sha,"asOf":dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00","Z")}
    for kind,rows in batches.items():
        public=[]
        for x in rows:
            row={k:x[k] for k in ["number","title","url","updatedAt"]}
            row["state"]=x.get("state",("CLOSED" if x.get("closed") else "OPEN"))
            if kind=="issues":
                row["labels"]=[l["name"] for l in x["labels"]["nodes"]];row["closedBy"]=refs(x["closedByPullRequestsReferences"])
            if kind=="pullRequests":
                row["draft"]=x["isDraft"];row["closes"]=refs(x["closingIssuesReferences"])
            if kind=="discussions":row["category"]=x["category"]["name"]
            public.append(row)
        out["pulls" if kind=="pullRequests" else kind]=public
    (ROOT/"web/formal-coordination.json").write_text(json.dumps(out,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
    print({k:len(v) for k,v in batches.items()})
if __name__=="__main__":main()
