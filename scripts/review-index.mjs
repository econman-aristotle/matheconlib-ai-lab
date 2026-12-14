// Trusted main only. Index public proof metadata, never checkout or execute PR code.
// The index can describe an award in progress, but cannot mint or revoke points.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFile, mkdir, writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {indexCatalog} from "../lib/reductions.mjs";
import {inspect, isProofBranch, proofVerdict, reviewSnapshot, withinClaim} from "../web/queue.mjs";
import {REPO} from "../web/model.mjs";
import {refreshPlayers} from "../web/players.mjs";
import {collectResearch} from "./research-receipts.mjs";

const branch = "lab-ledger", path = "data/reviews.json";
const hash = s => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
const run = promisify(execFile);
const requireThat = (ok, message) => { if (!ok) throw Error(message); };
const endpoint = p => "repos/" + REPO + p;
async function api(p) {
  requireThat(p.startsWith("/") && !p.includes(".."), "Unexpected GitHub path.");
  const {stdout} = await run("gh", ["api", endpoint(p)], {maxBuffer:32*1024*1024, timeout:30000, windowsHide:true});
  return JSON.parse(stdout);
}
async function readFileAt(file) {
  const content = await api("/contents/" + file + "?ref=" + branch);
  const blob = content.encoding === "base64" ? content : await api("/git/blobs/" + content.sha);
  requireThat(hash(content.sha) && blob.sha === content.sha && blob.encoding === "base64", "Invalid ledger blob.");
  return {sha:content.sha, data:JSON.parse(Buffer.from(blob.content,"base64").toString("utf8"))};
}

// GitHub returns only two filenames for each candidate. A second file excludes
// the PR from the proof lane, even when it also touches the solutions directory.
export async function collectSubmissions(read, ledger, targets, previous = []) {
  const pulls = [], seen = new Set();
  const claims = new Map(ledger.claims.map(c=>[c.issue,c]));
  const root = "https://api.github.com/repos/" + REPO;
  const get = url => {
    requireThat(url.startsWith(root + "/"), "Unexpected repository in proof index.");
    return read(url.slice(root.length));
  };
  for(let page=1;;page++){
    const batch = await read("/pulls?state=all&sort=created&direction=asc&per_page=100&page=" + page);
    requireThat(Array.isArray(batch), "Incomplete pull request list.");
    for(const p of batch){
      requireThat(Number.isSafeInteger(p?.number) && p.number>0 && !seen.has(p.number) &&
        p.base?.repo?.full_name?.toLowerCase()===REPO && hash(p.base.sha) && hash(p.head?.sha) &&
        ["open","closed"].includes(p.state), "Partial or overlapping GitHub pages.");
      seen.add(p.number);
      if (isProofBranch(p.base.ref) && p.user?.type==="User") pulls.push(p);
    }
    if(batch.length<100)break;
  }
  requireThat(previous.every(q=>seen.has(q.pr)), "Cannot discard missing proof history.");
  const current = new Map(), work = pulls.values();
  async function worker(){
    for(const p of work){
      const state=p.state==="open"?"open":p.merged_at?"merged":"closed";
      const file = await inspect(get,root,p);
      if(!file || !targets.has(file.problemId))continue;
      const claim = claims.get(file.claim);
      if(file.claim!==null && (claim?.userId!==p.user.id || claim.problemId!==file.problemId ||
          !withinClaim(claim,Date.parse(p.created_at))))continue;
      if(file.modified && !ledger.revocations.some(r=>r.problemId===file.problemId))continue;
      const q = {
        problemId:file.problemId, pr:p.number, baseBranch:p.base.ref, head:p.head.sha, userId:p.user.id, login:p.user.login,
        claim:file.claim, ...(file.claim===null?{agent:file.agent,model:file.model}:{}),
        at:p.created_at, outcome:file.polarity, state, draft:p.draft===true,
        ...(state==="closed"?{closedAt:p.closed_at}:{}),
        ...(state==="merged"?{mergedAt:p.merged_at,mergeCommit:p.merge_commit_sha}:{})
      };
      q.check=await proofVerdict(get,root,REPO,q.head,q);
      // Reject a file/status pair if the contributor pushed during inspection.
      const confirmed=await read("/pulls/"+p.number);
      requireThat(confirmed.head?.sha===q.head && confirmed.base?.sha===p.base.sha &&
        confirmed.state===p.state && confirmed.base.ref===p.base.ref && confirmed.user?.id===q.userId,
        "Pull request changed during refresh. Retry the complete scan.");
      current.set(p.number,q);
    }
  }
  await Promise.all([worker(),worker()]);
  // Preserve the last eligible revision if someone replaces the files or retargets a PR.
  for(const old of previous) if(!current.has(old.pr))current.set(old.pr,{...old,state:"superseded"});
  return [...current.values()].sort((a,b)=>a.pr-b.pr);
}

export function createSnapshot(submissions, roster, asOf=new Date().toISOString()){
  return reviewSnapshot({version:1,repository:REPO,asOf,players:roster.players,
    count:submissions.length,submissions},REPO);
}

async function publish(snapshot, previous){
  const payload={message:"Refresh public proof and contributor records",branch,
    content:Buffer.from(JSON.stringify(snapshot,null,2)+"\n").toString("base64"),
    ...(previous?{sha:previous.sha}:{})};
  // Compare-and-swap the separate projection only. Never overwrite the awards ledger.
  const proc=run("gh",["api","--method","PUT",endpoint("/contents/"+path),"--input","-","--silent"],
    {timeout:45000,windowsHide:true});
  proc.child.stdin.end(JSON.stringify(payload));
  await proc;
}
async function main(){
  const publishMode=process.argv[2]==="--publish";
  if(publishMode) requireThat(process.env.GITHUB_ACTIONS==="true" && process.env.GITHUB_REPOSITORY===REPO &&
    process.env.GITHUB_REF==="refs/heads/main", "Publish only from trusted main.");
  const [files,book,roots,groups] = await Promise.all([
    api("/contents/data?ref="+branch),readFileAt("data/ledger.json"),
    ...["problems","reductions"].map(async name=>JSON.parse(await readFile(new URL("../catalog/"+name+".json",import.meta.url),"utf8")))
  ]);
  const previous=files.some(f=>f.path===path)?await readFileAt(path):null;
  const prior=previous?reviewSnapshot(previous.data,REPO).submissions:[];
  const l=book.data;
  requireThat(l.version===1 && ["claims","awards","revocations"].every(k=>Array.isArray(l[k])), "Unsupported ledger.");
  const targets=indexCatalog(roots,groups).targets;
  const [submissions,roster]=await Promise.all([collectSubmissions(api,l,targets,prior),refreshPlayers(api)]);
  const snapshot=createSnapshot(submissions,roster);
  const [agenda,receipts]=await Promise.all(["../web/formal-tasks.json","../catalog/formal-acceptances.json"].map(async path=>JSON.parse(await readFile(new URL(path,import.meta.url),"utf8"))));
  snapshot.research=await collectResearch(api,new Set(agenda.tasks.filter(t=>!t.proofTarget).map(t=>t.id)),receipts);
  console.log("Proof submissions:",snapshot.count,"players:",roster.players.length);
  for(const q of submissions)console.log(q.problemId,"PR",q.pr,q.state,q.check,q.head.slice(0,8));
  if(publishMode)await publish(snapshot, previous);
  else {
    await mkdir("out",{recursive:true});
    await writeFile("out/reviews.json",JSON.stringify(snapshot,null,2)+"\n");
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{console.error("Review refresh stopped.",error.message.split("\n")[0].slice(0,200));process.exitCode=1;});
}
