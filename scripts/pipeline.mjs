// This program talks exclusively to the standalone repository from the Actions event.
import {readFile,writeFile,appendFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {emptyLedger,parseIssue,addClaim,releaseClaim,verifyClaim,recordAward,revoke,checkFiles,validateSolution,renderProof,checkAxioms,liveAward} from './pipeline-core.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const catalog=JSON.parse(await readFile(join(root,'catalog/problems.json'),'utf8'));
const env=process.env, repo=env.GITHUB_REPOSITORY, ledgerBranch='lab-ledger', ledgerPath='data/ledger.json';
const sha = s=> typeof s==='string' && /^[0-9a-f]{40}$/.test(s);
const requireThat=(ok,message)=>{if(!ok)throw new Error(message)};
const now=()=>new Date(Math.floor(Date.now()/1000)*1000).toISOString();
const targetFor=id=>{const t=catalog.find(x=>x.id===id); requireThat(t,'Unknown problem.'); return t;};
const trustedLean=()=>execFileSync('git',['rev-parse','HEAD:lean'],{cwd:root,encoding:'utf8'}).trim();
const targetHash=(t,tree)=>createHash('sha256').update(JSON.stringify([t.id,t.leanModule,t.leanName,t.statement,t.assumptions,tree])).digest('hex');
const generatedFile=join(root,'lean','LabSubmittedProof.lean');
async function api(path,method='GET',payload) {
  requireThat(/^[\w.-]+\/[\w.-]+$/.test(repo||'') && !/^matheconlib\//i.test(repo),'Run the pipeline only in an independent lab repository.');
  requireThat(path.startsWith('/') && !path.includes('..'),'Invalid repository API path.');
  const response=await fetch('https://api.github.com/repos/'+repo+path,{method,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+env.GH_TOKEN,'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined,redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!response.ok){const e=new Error('GitHub returned '+response.status+' for '+method+' '+path.split('?')[0]+'.');e.status=response.status;throw e;}
  return response.status===204?null:response.json();
}
async function readLedger(){
  try{
    const f=await api('/contents/'+ledgerPath+'?ref='+ledgerBranch);
    const blob=f.encoding==='base64'?f:await api('/git/blobs/'+f.sha);
    const l=JSON.parse(Buffer.from(blob.content,'base64').toString('utf8'));
    requireThat(l.version===1 && ['claims','awards','revocations'].every(k=>Array.isArray(l[k])),'Unsupported ledger format.');
    return {l,sha:f.sha};
  }catch(e){if(e.status===404)return {l:emptyLedger()};throw e;}
}
async function createLedgerBranch(){
  try{await api('/git/ref/heads/'+ledgerBranch);return;}catch(e){if(e.status!==404)throw e;}
  const main=await api('/git/ref/heads/main');
  try{await api('/git/refs','POST',{ref:'refs/heads/'+ledgerBranch,sha:main.object.sha});}
  catch(e){if(e.status!==422)throw e;await api('/git/ref/heads/'+ledgerBranch);}
}
async function updateLedger(description,fn){
  await createLedgerBranch();
  for(let i=0;i<10;i++){
    const snapshot=await readLedger(), before=JSON.stringify(snapshot.l);
    const result=fn(snapshot.l);
    if(before===JSON.stringify(snapshot.l) && snapshot.sha)return result;
    try{
      await api('/contents/'+ledgerPath,'PUT',{message:description,branch:ledgerBranch,...(snapshot.sha?{sha:snapshot.sha}:{}),content:Buffer.from(JSON.stringify(snapshot.l,null,2)+'\n').toString('base64')});
      return result;
    }catch(e){if(![409,422].includes(e.status)||i===9)throw e;await new Promise(r=>setTimeout(r,300+Math.random()*1000));}
  }
}
const comment=(n,body)=>api('/issues/'+n+'/comments','POST',{body});
async function issueEvent(e){
  if(!/^Claim:\s*MEL-/i.test(e.issue.title) && e.action!=='closed')return;
  if(e.action==='closed'){
    if(!(await readLedger()).l.claims.some(c=>c.issue===e.issue.number))return;
    const closed=new Date(e.issue.closed_at).toISOString();
    await updateLedger('Release claim #'+e.issue.number,l=>releaseClaim(l,e.issue.number,closed)); return;
  }
  const issue=await api('/issues/'+e.issue.number);
  if(issue.state!=='open')return;
  let c;
  try{
    const meta=parseIssue(issue), t=targetFor(meta.problemId), h=targetHash(t,trustedLean());
    c=await updateLedger('Record claim #'+issue.number,l=>addClaim(l,issue,t,h,now()));
  }catch(error){await comment(issue.number,'The lab could not record this claim. '+error.message);throw error;}
  // A close event can race a new claim while the ledger branch is being initialized.
  const latest=await api('/issues/'+issue.number);
  if(latest.state==='closed'){
    await updateLedger('Release closed claim #'+issue.number,l=>releaseClaim(l,issue.number,new Date(latest.closed_at).toISOString()));
    return;
  }
  await comment(issue.number,'Claim recorded for **'+c.problemId+'**. The locked quote is **'+c.points+' points**. Open your proof pull request before '+c.expiresAt+'. Closing this issue releases the claim. A new issue is required after expiry or release.');
}
const prNumber=e=>Number(e.pull_request?.number ?? e.inputs?.pr);
async function pull(e){
  const n=prNumber(e); requireThat(Number.isSafeInteger(n)&&n>0,'Invalid PR number.');
  const p=await api('/pulls/'+n);
  requireThat(p.base.repo.full_name.toLowerCase()===repo.toLowerCase() && p.base.ref==='main','Only standalone lab PRs targeting main qualify.');
  return p;
}
async function solutionFor(pr){
  const files=await api('/pulls/'+pr.number+'/files?per_page=2');
  // Ordinary website or catalog development does not earn proof credit.
  if(!files.some(f=>f.filename.startsWith('solutions/')))return null;
  const info=checkFiles(files,pr.changed_files);
  const blob=await api('/git/blobs/'+info.blob);
  requireThat(blob.size<=25000 && blob.encoding==='base64','The solution must be a small inline JSON file.');
  const raw=Buffer.from(blob.content,'base64').toString('utf8');
  return {...info,solution:validateSolution(JSON.parse(raw))};
}
async function treeAt(ref, dir){
  requireThat(sha(ref),'Invalid tree reference.');
  const tree=await api('/git/trees/'+ref);
  requireThat(!tree.truncated,'Incomplete repository tree.');
  return tree.tree.find(x=>x.path===dir && x.type==='tree')?.sha;
}
async function regularSolution(ref,info) {
  const tree=await treeAt(ref,'solutions');
  requireThat(sha(tree),'Solutions directory missing at the checked revision.');
  const directory=await api('/git/trees/'+tree);
  requireThat(!directory.truncated && directory.tree.some(x=>x.mode==='100644' && x.path===info.problemId+'.json' && x.sha===info.blob),'Expected a regular file with exactly the checked proof bytes.');
}
async function output(k,v){requireThat(/^[a-z_]+$/.test(k) && /^[A-Za-z0-9-]+$/.test(String(v)),'Unsafe workflow output.');await appendFile(env.GITHUB_OUTPUT,k+'='+v+'\n');}
async function prepare(e){
  const pr=await pull(e);
  // A superseded workflow must never attach its success to a later commit.
  if(e.pull_request)requireThat(e.pull_request.head.sha===pr.head.sha,'A newer pull-request revision exists. Check the newer run.');
  if(pr.state==='closed'&&!pr.merged){await output('proof','false');return;}
  const info=await solutionFor(pr);
  if(!info){await output('proof','false');return;}
  const t=targetFor(info.problemId), tree=trustedLean(), h=targetHash(t,tree), {l}=await readLedger();
  verifyClaim(l,pr,info,h);
  const prior=liveAward(l,info.problemId);
  requireThat(!prior || prior.pr===pr.number,'A different submission has already earned this target’s points.');
  requireThat(!info.modified||l.revocations.some(r=>r.problemId===info.problemId),'Replace a solution only after the executive revoked its earlier award.');
  await regularSolution(pr.head.sha,info);
  await writeFile(generatedFile,renderProof(t,info.solution.tactics));
  await output('head',pr.head.sha); await output('blob',info.blob); await output('hash',h); await output('merged',String(pr.merged)); await output('proof','true');
}
async function status(e){
  const pr=await pull(e);
  const commit=e.pull_request?.head?.sha || env.CHECKED_HEAD;
  if(!sha(commit)||pr.head.sha!==commit)return;
  const ok=env.VERIFY_RESULT==='success' && env.IS_PROOF==='true';
  const run=env.GITHUB_RUN_ID;
  requireThat(/^\d+$/.test(run),'Invalid workflow run.');
  await api('/statuses/'+commit,'POST',{context:'matheconlib / Lean proof',state:ok?'success':'failure',description:ok?'Lean accepted the pinned statement and allowed axioms.':'Proof or claim validation failed. Open the run for details.',target_url:'https://github.com/'+repo+'/actions/runs/'+run});
}
async function award(e){
  const pr=await pull(e), info=await solutionFor(pr);
  requireThat(pr.merged && info && pr.head.sha===env.CHECKED_HEAD && info.blob===env.CHECKED_BLOB,'The merged PR does not match this checked revision.');
  await regularSolution(pr.merge_commit_sha,info);
  const [file,tree]=await Promise.all([api('/contents/catalog/problems.json?ref='+pr.merge_commit_sha),treeAt(pr.merge_commit_sha,'lean')]);
  requireThat(file.encoding==='base64' && file.content,'The merged catalog was unavailable.');
  const mergedTarget=JSON.parse(Buffer.from(file.content,'base64').toString('utf8')).find(t=>t.id===info.problemId);
  requireThat(mergedTarget,'The merged catalog no longer contains this problem.');
  const h=targetHash(mergedTarget,tree);
  requireThat(h===env.CHECKED_HASH,'The trusted Lean project changed during merge. Run proof replay against the merged base.');
  const result=await updateLedger('Credit verified proof #'+pr.number,l=>recordAward(l,pr,info,h));
  // Closing a claim is housekeeping. The recorded award is authoritative on retries.
  await api('/issues/'+result.issue,'PATCH',{state:'closed'});
}
async function moderate(e){
  const n=Number(e.inputs?.pr);
  requireThat(Number.isSafeInteger(n)&&n>0,'Invalid PR number.');
  const rights=await api('/collaborators/'+encodeURIComponent(e.sender.login)+'/permission');
  requireThat(rights.permission==='admin','Executive repository access is required.');
  await updateLedger('Revoke award for PR #'+n,l=>revoke(l,n,e.inputs.reason,now()));
}
function runLean(){
  // No API token or other workflow environment values are exposed to the Lean process.
  const allowed=['PATH','HOME','USERPROFILE','ELAN_HOME','TMPDIR','TEMP','TMP','SystemRoot'];
  const clean=Object.fromEntries(allowed.filter(k=>env[k]).map(k=>[k,env[k]]));
  const res=execFileSync('lake',['env','lean','-DwarningAsError=true','LabSubmittedProof.lean'],{cwd:join(root,'lean'),encoding:'utf8',timeout:150000,maxBuffer:200000,env:clean});
  checkAxioms(res); console.log('Lean accepted the pinned theorem. Its axiom audit passed.');
}
async function main(mode){
  if(mode==='smoke'){
    const fixture=JSON.parse(await readFile(join(root,'lean/smoke.json'),'utf8'));
    requireThat(fixture.problemId==='MEL-000','Use the unscored smoke target.');
    await writeFile(generatedFile,renderProof({leanModule:'Lab.Targets',leanName:'smoke'},fixture.tactics));runLean();return;
  }
  if(mode==='check'){runLean();return;}
  const e=JSON.parse(await readFile(env.GITHUB_EVENT_PATH,'utf8'));
  if(mode==='issue')await issueEvent(e);
  else if(mode==='prepare')await prepare(e);
  else if(mode==='award')await award(e);
  else if(mode==='moderate')await moderate(e);
  else if(mode==='status')await status(e);
  else if(mode==='init')await updateLedger('Initialize empty research ledger',()=>{});
  else throw new Error('Unknown pipeline command.');
}
await main(process.argv[2]);
