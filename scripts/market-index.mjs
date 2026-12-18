import {readFile,writeFile,mkdir} from "node:fs/promises";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {pathToFileURL} from "node:url";
import {contracts,settle,identity,scope,marketId,supplemental} from "./market-core.mjs";
import {indexCatalog,frozenQuote} from "../lib/reductions.mjs";
import {workTypes} from "../web/players.mjs";
import {withMarketHelpers} from "./market-helpers.mjs";
import {reviewSnapshot,proofVerdict} from "../web/queue.mjs";
const repo="econman-aristotle/matheconlib-ai-lab",branch="lab-ledger",run=promisify(execFile);
const hex=x=>/^[a-f\d]{40}$/.test(x), integer=x=>Number.isSafeInteger(x)&&x>0;
const fingerprint=s=>sha(s.normalize("NFKC").toLowerCase().replace(/\s+/g," ").trim());
const sha=x=>createHash("sha256").update(x).digest("hex");
const load=async p=>JSON.parse(await readFile(p,"utf8"));
const path="/contents/data/market.json",publish=process.argv.includes("--publish");
const stamp=()=>new Date().toISOString();
async function api(p,body,method="POST"){
 if(!p.startsWith("/")||p.includes(".."))throw Error("Invalid API route");
 if(!process.env.GH_TOKEN&&!body){
  const {stdout}=await run("gh",["api","repos/"+repo+p],{maxBuffer:30_000_000,timeout:45000,windowsHide:true});
  return JSON.parse(stdout);
 }
 if(body&&(!publish||process.env.GITHUB_REPOSITORY!==repo||process.env.GITHUB_REF!=="refs/heads/main"||process.env.GITHUB_ACTIONS!=="true"))throw Error("Mutations require trusted main");
 const res=await fetch("https://api.github.com/repos/"+repo+p,{method:body?method:"GET",
    headers:{authorization:"Bearer "+process.env.GH_TOKEN,accept:"application/vnd.github+json","User-Agent":"EconSolve-market"},
    body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(45000)});
 if(!res.ok)throw Error("GitHub HTTP "+res.status+" on "+p.split("?")[0]);
 return res.status===204?null:res.json();
}
async function all(p){
 const records=[];
 for(let page=1;;page++){
  const pageRows=await api(p+"&per_page=100&page="+page);
  if(!Array.isArray(pageRows))throw Error("Incomplete public record.");
  records.push(...pageRows);
  if(pageRows.length<100)return records;
 }
}
async function bytes(meta){
 const raw=meta.encoding==="base64"?meta:await api("/git/blobs/"+meta.sha);
 if(raw.encoding!=="base64"||raw.sha!==meta.sha||raw.truncated)throw Error("Incomplete public file.");
 return Buffer.from(raw.content,"base64").toString("utf8");
}
async function data(name){
 const meta=await api("/contents/data/"+name+".json?ref="+branch);
 return {sha:meta.sha,value:JSON.parse(await bytes(meta))};
}
export function issueItem(issue,byId){
 if(issue.pull_request||issue.user?.type!=="User"||!integer(issue.user.id))return;
 const body=String(issue.body||"").trim(),title=String(issue.title||"");
 const field=k=>body.split(/\r?\n/).find(l=>l.startsWith(k+":"))?.slice(k.length+1).trim()||"";
 const research=/^\[Research (work|evidence)\] ([a-z0-9_-]+)$/.exec(title);
 const kind=field("Contribution type"), extra=/^\[(Submit|Claim) · [^\]]+\]/.exec(title)&&Object.hasOwn(supplemental,kind);
 const id=research?.[2]??(extra?kind:null),row=byId.get(id);
 if(!row||Boolean(research)===Boolean(row.extra))return;
 const work=research?research[1]==="work":title.startsWith("[Claim · ");
 const target=extra?field("Target").slice(0,200):undefined;
 const e={id,kind:row.kind,userId:issue.user.id,login:issue.user.login,at:issue.created_at,issue:issue.number,
   ...(extra?{target}:{}),status:issue.state==="closed"?"closed":work?"work":"pending",digest:sha(title+"\n"+body),contentHash:fingerprint(body)};
 if(e.status==="pending"){
  if(row.proofTarget||/https:\/\/github\.com\/econman-aristotle\/matheconlib-ai-lab\/pull\/\d+\b/i.test(body)){
   e.status="closed";e.reason="The pull request is indexed separately under its GitHub author.";
  }else if(body.length<80||body.length>50000||extra&&(!target||target===workTypes[kind].reference||!["Source and revision","Reproduction instructions","Results, uncertainty and limitations"].every(k=>field(k).length>=8))){
   e.status="revise";e.reason="Add the source, concrete findings and reproducible steps in the submission fields.";
  }
 }
 return {e,body};
}
export function researchFiles(files,byId){
 if(!Array.isArray(files)||files.length<1||files.length>2)return;
 const found=files.map(f=>/^research-work\/([a-z0-9-]+)\/(REPORT\.md|Proof\.lean)$/.exec(f.filename));
 const id=found[0]?.[1],row=byId.get(id);
 if(!row||row.extra||row.proofTarget||files.some((f,i)=>found[i]?.[1]!==id||!hex(f.sha)||!["added","modified"].includes(f.status)))return;
 return {id,proof:files.find(f=>f.filename.endsWith("/Proof.lean"))?.sha};
}
async function checkRuns(){
 const runs=await api("/actions/workflows/research-artifacts.yml/runs?event=workflow_dispatch&branch=main&per_page=100");
 return runs.workflow_runs.filter(x=>x.event==="workflow_dispatch"&&x.head_branch==="main"&&x.path===".github/workflows/research-artifacts.yml");
}
async function writeBook(next,file){
 const payload={branch,message:"Rebalance research prices and record AI review outcomes",
   content:Buffer.from(JSON.stringify(next)+"\n").toString("base64"),...(file?{sha:file.sha}:{})};
 await api(path,payload,"PUT");
}
async function main(){
 const [roots,groups,agenda,files,ledger,issues,pulls,runs]=await Promise.all([
 load("catalog/problems.json"),load("catalog/reductions.json"),load("web/formal-tasks.json"),api("/contents/data?ref="+branch),
 data("ledger"),all("/issues?state=all&sort=created&direction=asc"),all("/pulls?state=all&sort=created&direction=asc"),checkRuns()]);
 const f=files.some(x=>x.name==="market.json")?await data("market"):null;
 const now=Date.now(),epoch=f?.value.epoch??stamp(),previous=f?.value??{entries:[]};
 if(f&&(previous.version!==1||!Array.isArray(previous.entries)||!previous.quotes))throw Error("Invalid previous market");
 const index=indexCatalog(roots,groups),l=ledger.value;
 for(const e of previous.entries)if(e.pr&&l.revocations.some(r=>r.pr===e.pr))e.status="closed";
 const proofs=new Map([...index.targets].map(([k,v])=>[k,{points:frozenQuote(k,index,l),statement:v.statement+"\n"+v.leanStatement}]));
 const rows=contracts(agenda.tasks,proofs), byId=new Map(rows.map(r=>[r.id,r])),items=[],tasks=new Map(),dispatch=[];
 const old=new Map(previous.entries.map(e=>[identity(e),e]));
 const decisions=process.argv.includes("--apply")?await load("out/decisions.json"):{};
 const note=(e,body,ready=true)=>{
   const prior=old.get(identity(e)),row=byId.get(e.id);
   if(prior?.status==="accepted")return;
   if(e.status==="pending"&&ready&&body.length>65000&&[...body].length>65000){
    e.status="revise";e.reason="Provide a focused artifact of at most 65,000 characters for full-context AI review.";
   }
   if(e.status==="pending"&&ready&&!(prior?.digest===e.digest&&prior.reviewedAt&&prior.status==="revise")){
    const key=e.digest+":"+identity(e),decision=decisions[key];
    if(decision&&["accepted","revise"].includes(decision.status)&&typeof decision.reason==="string"&&decision.reason.trim()&&decision.reason.length<=500){
      Object.assign(e,{status:decision.status,reason:decision.reason,reviewedAt:stamp(),review:"Qwen3-4B · evidence and result",reviewRun:Number(process.env.GITHUB_RUN_ID)||undefined});
    }else tasks.set(identity(e),{key,id:e.id,kind:e.kind,title:row.title,target:e.target,statement:row.statement,
     requirements:row.acceptance??[],sources:row.sources?.map(s=>s.url),machineCheck:e.check,body});
   }
   items.push(e);
 };
 for(const x of issues){
  const parsed=issueItem(x,byId);if(!parsed)continue;
  const {e,body}=parsed;
  if(e.id==="recheck"&&e.status==="pending"){
   const source=previous.entries.find(y=>y.kind==="proof"&&y.status==="accepted"&&y.id.slice(6).toUpperCase()+"@"+y.head===e.target)||
    l.awards.find(y=>y.problemId+"@"+y.mergeCommit===e.target&&!l.revocations.some(r=>r.pr===y.pr));
   if(!source||source.userId===e.userId||source.helpers?.some(h=>h.userId===e.userId)){e.status="revise";e.reason="Use a different contributor’s accepted proof and the exact recorded commit.";}
  }
  note(e,body);
 }
 for(const c of l.claims){
   items.push({id:marketId(c.problemId),kind:"proof",login:c.login,userId:c.userId,agent:c.agent,at:c.claimedAt,issue:c.issue,
    until:c.expiresAt,status:c.releasedAt||Date.parse(c.expiresAt)<=now?"closed":"work"});
 }
 const cached=new Map();
 const read=p=>{if(!cached.has(p))cached.set(p,api(p));return cached.get(p)};
 // Reuse the proof index instead of walking the full history twice per batch.
 // The head, current files and authenticated status are still rechecked below.
 const checked=reviewSnapshot((await data("reviews")).value,repo).submissions;
 const known=new Map(checked.filter(q=>!["closed","superseded"].includes(q.state)).map(q=>[q.pr,q]));
 let i=0;
 async function inspect(){
   while(i<pulls.length){
    const p=pulls[i++];
    if(p.base?.ref!=="main"||p.base.repo?.full_name!==repo||p.user?.type!=="User"||!hex(p.head?.sha))continue;
    const pr=p.number,head=p.head.sha,review=known.get(pr),prior=old.get("pr:"+pr);
    const q=review?.head===head&&review.userId===p.user.id?{...review}:null;
    if(prior?.status==="accepted"||l.revocations.some(r=>r.pr===pr))continue;
    if(prior?.status==="revise"&&prior.reviewedAt&&prior.head===head&&prior.userId===p.user.id&&p.state==="open"&&!p.draft){items.push(prior);continue;}
    const files=await read("/pulls/"+pr+"/files?per_page=3");
    const research=researchFiles(files,byId);
    if(!q&&!research)continue;
    if(q){
     if(files.length!==1||files[0].filename!=="solutions/"+q.problemId+".json"||!index.targets.has(q.problemId))continue;
     const root="https://api.github.com/repos/"+repo;
     q.check=await proofVerdict(url=>read(url.slice(root.length)),root,repo,head,q);
    }
    const id=q?marketId(q.problemId):research.id;
    const e={id,pr,head,kind:q?"proof":research.proof?"lean":byId.get(id).kind,at:p.created_at,userId:p.user.id,login:p.user.login,
      status:p.state==="closed"&&!p.merged_at?"closed":"pending",...(q?{claim:q.claim,agent:q.agent,model:q.model,polarity:q.outcome,check:q.check,checkRun:q.run}:{})};
    const records=await Promise.all(files.map(async file=>{
     const blob=await read("/git/blobs/"+file.sha);
     if(blob.size>250000)return "";
     return (await bytes(blob)).trim();
    }));
    const body=records.join("\n\n"),contentHash=fingerprint(body);
    e.digest=sha(id+"|"+head+"|"+files.map(f=>f.sha).join(","));
    e.contentHash=contentHash;
    const current=await api("/pulls/"+pr);
    if(current.head.sha!==head||current.state!==p.state||current.user.id!==p.user.id||current.base.ref!=="main"||current.changed_files!==files.length)throw Error("Submission changed during refresh.");
    if(e.status!=="closed"){
     if(p.draft){e.draft=true;e.status="work";e.reason="Draft · mark the pull request ready to start AI review.";note(e,"",false);continue;}
     if(q&&JSON.parse(body).helperNotes?.length){
       try{e.helpers=await withMarketHelpers(read,l,current,JSON.parse(body));}
       catch(error){
         if(/GitHub HTTP (403|429|5\d\d)|fetch failed|timeout/i.test(error.message))throw error;
         e.status="revise";e.reason="Check the authors, timing and exact tactic lines in your cited helper notes.";
       }
     }
     if(records.some(x=>!x)||(!q&&body.length<80)){e.status="revise";e.reason="Submit a substantive, nonempty result within the file size limit.";}
     if(research?.proof){
       const title="Audit research PR "+pr+" at "+head+" blob "+research.proof;
       let audit=runs.find(r=>r.display_title===title);
       if(!audit&&prior?.digest===e.digest&&prior?.checkRun){
         const historical=await api("/actions/runs/"+prior.checkRun);
         if(historical.display_title===title&&historical.path===".github/workflows/research-artifacts.yml"&&historical.event==="workflow_dispatch"&&historical.head_branch==="main")audit=historical;
       }
       if(!audit&&dispatch.length<3)dispatch.push({pr:String(pr),commit:head,blob:research.proof});
       const passed=audit?.conclusion==="success"&&(await api("/actions/runs/"+audit.id+"/jobs?per_page=100")).jobs
        .some(j=>j.name==="research-proof"&&j.conclusion==="success"&&j.steps.some(s=>s.name==="Compile and audit submitted proof"&&s.conclusion==="success"));
       e.check=passed?"passed":audit?.conclusion==="failure"?"failed":"pending";e.checkRun=audit?.id;
     }
     if(e.check==="failed"){e.status="revise";e.reason="Lean check unsuccessful. Inspect the run and revise the submission.";}
     if(e.check==="pending")e.reason="Waiting for the exact revision to pass Lean.";
    }
    note(e,body,!e.check||e.check==="passed");
   }
 }
 await Promise.all([inspect(),inspect(),inspect()]);
 const market=settle(items,previous,rows,Date.now(),epoch);
 const queue=market.entries.filter(e=>e.status==="pending"&&tasks.has(identity(e))).map(e=>tasks.get(identity(e)));
 const start=queue.length>8?(previous.cursor??0)%queue.length:0;
 const batch=[...queue.slice(start),...queue.slice(0,start)].slice(0,8);
 market.cursor=process.argv.includes("--apply")?previous.cursor??0:start+batch.length;
 await mkdir("out",{recursive:true});
 await Promise.all([writeFile("out/market.json",JSON.stringify(market)),writeFile("out/market-input.json",JSON.stringify(batch))]);
 if(publish){
  await writeBook(market,f);
  if(!process.argv.includes("--apply"))for(const inputs of dispatch)await api("/actions/workflows/research-artifacts.yml/dispatches",{ref:"main",inputs});
 }
 console.log(JSON.stringify({quotes:Object.keys(market.quotes).length,records:market.entries.length,reviewBatch:batch.length,leanDispatches:dispatch.length,
    pending:market.entries.filter(e=>e.status==="pending").length,accepted:market.entries.filter(e=>e.status==="accepted").length,next:market.next}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(e=>{console.error(e.message.slice(0,230));process.exitCode=1});
