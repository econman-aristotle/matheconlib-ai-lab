// Read-only validation of reviewer-approved receipts. No issue or PR title completes work.
const repo="econman-aristotle/matheconlib-ai-lab", site="https://github.com/"+repo;
const stamp=v=>typeof v==="string" && Number.isFinite(Date.parse(v));
const validId=id=>typeof id==="string" && /^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/.test(id);
const positive=n=>Number.isSafeInteger(n)&&n>0;
const sha=s=>typeof s==="string"&&/^[a-f0-9]{40}$/.test(s);
const need=(x,msg)=>{if(!x)throw Error(msg)};
export const emptyResearch=()=>({version:1,accepted:[],activity:[]});
export async function collectResearch(read, ids, receipts) {
  const accepted=[],seen=new Set(),activity=[];
  need(Array.isArray(receipts),"Expected reviewed research receipts.");
  for(const receipt of receipts){
    const {id,kind,pr,commit,run}=receipt;
    need(validId(id)&&ids.has(id)&&!seen.has(id)&&positive(pr)&&sha(commit)&&["lean","research"].includes(kind),"Invalid or duplicate research receipt.");
    const proof=kind==="lean",artifact="research-work/"+id+"/"+(proof?"Proof.lean":"REPORT.md");
    const meta=await read("/pulls/"+pr);
    need(meta.number===pr&&meta.merged===true&&meta.base.ref==="main"&&meta.base.repo.full_name===repo&&meta.merge_commit_sha===commit&&sha(meta.head.sha)&&stamp(meta.merged_at),"Receipt requires a merged independent lab PR.");
    const [merged,head,files]=await Promise.all([
      read("/contents/"+artifact+"?ref="+commit),read("/contents/"+artifact+"?ref="+meta.head.sha),read("/pulls/"+pr+"/files?per_page=100")
    ]);
    need(meta.changed_files<=2&&files.length===meta.changed_files&&files.every(f=>["Proof.lean","REPORT.md"].some(n=>f.filename==="research-work/"+id+"/"+n))
      &&merged.type==="file"&&merged.path===artifact&&sha(merged.sha)&&merged.sha===head.sha&&merged.size>0
      &&files.some(f=>f.filename===artifact&&["added","modified"].includes(f.status)&&f.sha===head.sha),"Receipt artifact must be delivered by the cited PR and match the merged bytes.");
    if(proof){
      need(positive(run),"Lean receipts require a checker run.");
      const [check,jobs]=await Promise.all([read("/actions/runs/"+run),read("/actions/runs/"+run+"/jobs?per_page=100")]);
      need(check.repository?.full_name===repo&&check.path===".github/workflows/research-artifacts.yml"&&check.event==="workflow_dispatch"&&check.head_branch==="main"&&check.display_title==="Audit research PR "+pr+" at "+commit&&check.conclusion==="success"&&check.status==="completed"&&
        jobs.jobs.some(j=>j.name==="research-proof"&&j.conclusion==="success"&&j.steps?.some(s=>s.name==="Compile and audit submitted proof"&&s.conclusion==="success")),"A successful research proof check on the submitted head is required.");
    }
    seen.add(id);accepted.push({id,kind,pr,commit,artifact,checkedAt:meta.merged_at,...(proof?{run}:{}),url:site+"/pull/"+pr});
  }
  for(let page=1;;page++){
    const batch=await read("/issues?state=all&sort=created&direction=asc&per_page=100&page="+page);
    need(Array.isArray(batch),"Incomplete research activity list.");
    for(const x of batch){
      const m=/^\[Research (work|evidence)\] ([\w-]+)$/.exec(x.title??"");
      if(!m||!ids.has(m[2])||x.pull_request||x.user?.type!=="User"||!positive(x.number)||!stamp(x.created_at)||!["open","closed"].includes(x.state))continue;
      activity.push({id:m[2],kind:m[1],issue:x.number,login:x.user.login,at:x.created_at,state:x.state});
    }
    if(batch.length<100)break;
  }
  return {version:1,accepted,activity,asOf:new Date().toISOString()};
}
