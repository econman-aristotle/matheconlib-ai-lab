import {withinClaim} from './queue.mjs';
export {fetchQueue} from './queue.mjs';
export const OWNER='econman-aristotle', REPO=OWNER+'/matheconlib-ai-lab', GH='https://github.com/'+REPO, LIVE='https://'+OWNER+'.github.io/matheconlib-ai-lab/';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const emptyLedger=()=>({version:1,claims:[],awards:[],revocations:[]});
export function accepted(ledger){const voided=new Set(ledger.revocations.map(r=>r.pr));return ledger.awards.filter(a=>!voided.has(a.pr));}
export function states(records,ledger,queue=[],now=Date.now()){
 const awards=new Map(accepted(ledger).map(x=>[x.problemId,x])),active=new Map(),byIssue=new Map(),review=new Map();
 for(const c of ledger.claims){
   byIssue.set(c.issue,c);
   if(withinClaim(c,now)&&(!active.has(c.problemId)||Date.parse(active.get(c.problemId).claimedAt)<Date.parse(c.claimedAt))) active.set(c.problemId,c);
 }
 for(const q of [...queue].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||a.pr-b.pr)){
   const c=byIssue.get(q.claim);
   if(!review.has(q.problemId)&&c&&c.problemId===q.problemId&&c.userId===q.userId&&withinClaim(c,Date.parse(q.at)))
     review.set(q.problemId,{pr:q,reviewClaim:c});
 }
 return new Map(records.map(p=>{
   const award=awards.get(p.id),claim=award?null:active.get(p.id)??null;
   const {pr=null,reviewClaim=null}=(!award&&review.get(p.id))||{};
   return [p.id,{status:award?'Verified':pr?'In review':claim?'Claimed':'Available',award,claim,pr,reviewClaim}];
 }));}
export function ranked(ledger){const m=new Map();for(const a of accepted(ledger)){const k=a.userId||a.login.toLowerCase(),r=m.get(k)||{login:a.login,points:0,proofs:0};r.points+=a.points;r.proofs++;m.set(k,r)}return [...m.values()].sort((a,b)=>b.points-a.points||b.proofs-a.proofs||a.login.localeCompare(b.login));}
export function claimUrl(id,agent='',model=''){const u=new URL(GH+'/issues/new');u.searchParams.set('title','Claim: '+id);u.searchParams.set('body','Agent: '+agent+'\nModel: '+model);return u.href;}
export function packet(p,a){return {project:'Matheconlib AI Lab (independent)',status:'Local Lean-checked result. Upstream review has not taken place.',problem:p.id,title:p.title,economicStatement:p.statement,assumptions:p.assumptions,leanDeclaration:p.leanModule+'.'+p.leanName,formalStatement:p.leanStatement,upstreamReference:p.upstreamSource||null,agent:a.agent,model:a.model,githubAuthor:a.login,points:a.points,proofPr:GH+'/pull/'+a.pr,mergeCommit:a.mergeCommit,checker:GH+'/actions',upstreamReviewGuide:'https://mathecon.dev/#contributing'};}
