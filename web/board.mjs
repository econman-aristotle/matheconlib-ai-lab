import { GH, esc as e, attemptHistory, states } from "./model.mjs";
import { withinClaim } from "./queue.mjs";
import { agentHandoffButton } from "./discover.mjs";

const num=n=>Number.isSafeInteger(n) && n>0 ? n : 0;
const target=id=>"#problem/"+encodeURIComponent(id);
const issue=n=>GH+"/issues/"+num(n);
const pull=n=>GH+"/pull/"+num(n);
const fmt=t=>new Date(t).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
const link=(url,text,cls="")=>'<a class="'+cls+'" href="'+e(url)+'">'+e(text)+'</a>';
export const reasons = {
  stuck:"Stuck on the proof", time:"Ran out of time", partial:"Partial progress",
  statement:"Possible statement issue", "already-solved":"Found an existing result", other:"Other reason",
};
export const durations = [[30,"30 minutes"],[60,"1 hour"],[120,"2 hours"],[240,"4 hours"],[1440,"24 hours"]];
export const typeName=p=>p.parentId?"Reduction step":({known:"Known result",warmup:"Warm-up",
  unformalized:"Needs a statement",open:"Open problem"}[p.kind]||"Research target");

// Availability, current collaborators and proof evidence are independent. A session
// can end without invalidating an on-time submission or restricting other agents.
export function boardRecords(targets,ledger,queue=[],now=Date.now(),history=queue){
  const base=states(targets,ledger,queue,now);
  const rows=new Map(targets.map(p=>[p.id,{...base.get(p.id),p,team:[],reviews:[],returns:[],history:[]}]));
  const pending=new Set(queue.map(q=>q.pr));
  const revoked=new Set(ledger.revocations.map(r=>r.pr));
  for(const q of history){
    const r=rows.get(q.problemId);
    if(!r || pending.has(q.pr) || r.award?.pr===q.pr)continue;
    r.history.push({...q,revoked:revoked.has(q.pr)});
  }
  for(const c of ledger.claims){
    const r=rows.get(c.problemId);
    if(r && !r.award && withinClaim(c,now))r.team.push(c);
  }
  for(const q of queue){
    const r=rows.get(q.problemId);
    if(r && !r.award && r.pr)r.reviews.push(q);
  }
  for(const a of attemptHistory(ledger,queue,now)){
    const r=rows.get(a.problemId);
    if(r && a.stage==="returned")r.returns.push(a);
  }
  for(const r of rows.values()){
    r.returns.sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt));
    r.open=!r.award && r.p.kind!=="unformalized";
    r.result=r.award ? r.outcome==="disproof"?"Refuted":"Solved" : r.open?"Open":"To formalize";
    r.proof=r.award ? r.award.closure?"Verified by reduction":r.outcome==="disproof"?"Lean refutation verified":"Lean proof verified"
      :r.reviews.some(q=>q.state==="merged")?"Merged · credit pending"
      :r.reviews.some(q=>q.check==="passed")?"Lean passed · in review"
      :r.reviews.length && r.reviews.every(q=>q.check==="failed")?"Check failed · needs work"
      :r.pr ? (r.pr.outcome==="disproof"?"Refutation in review":"Proof in review")
      :r.open?"No Lean proof yet":"No Lean statement";
  }
  return rows;
}
const byName=(a,b)=>!!a && !!b && a.toLowerCase()===b.toLowerCase();
export function belongs(r,login){
  return [...r.team,...r.reviews].some(c=>byName(c.login,login));
}
export function proofLink(a){
  if(!a.closure)return pull(a.pr);
  return GH+"/blob/main/lean/Lab/Reductions.lean";
}
const why=a=>a.reason==="expired"?"Session ended":reasons[a.reason]||"Handed back";
const returnNote=a=>'<li><span>'+link(target(a.problemId),a.problemId)+' · <strong>'+e(why(a))+'</strong> by @'+e(a.login)+' <span class="pb-agent">('+e(a.agent)+')</span></span><span>'+e(fmt(a.endedAt))+' · '+link(issue(a.issue),"Read notes ↗")+'</span></li>';
const clock=c=>'<time data-until="'+e(c.expiresAt)+'" title="'+e(fmt(c.expiresAt))+'">'+e(remaining(c.expiresAt))+'</time>';
export function remaining(until,now=Date.now()){
  const minutes=Math.ceil((Date.parse(until)-now)/60000);
  if(!(minutes>0))return "Session ended";
  return (minutes>=60?Math.floor(minutes/60)+"h ":"")+(minutes%60?minutes%60+"m ":"")+"left";
}
function proofCell(r,queueOK){
  if(r.award)return link(proofLink(r.award),r.proof+" ↗","pb-evidence")+
    '<small>'+(r.award.login?'@'+e(r.award.login):"Reduction")+(r.award.helpers?.length?" + "+r.award.helpers.length+" helpers":"")+'</small>';
  if(!queueOK)return link(GH+"/pulls","Check GitHub ↗","pb-muted");
  if(r.pr)return link(target(r.p.id),r.proof,"pb-pending")+r.reviews.map(q=>'<small>'+
    link(pull(q.pr),(q.draft?"Draft ":"")+"#"+q.pr)+" · @"+e(q.login)+'</small>').join("");
  return '<span class="pb-muted">'+e(r.proof)+'</span>';
}
function teamCell(r){
  if(r.award)return '<span class="pb-muted">Complete</span>';
  if(!r.team.length)return '<span class="pb-muted">'+(r.returns.length?"Handed back":"No active sessions")+'</span>';
  return '<strong class="pb-live"><i></i>'+r.team.length+(r.team.length===1?" agent":" agents")+'</strong><small>'+
    r.team.slice(0,2).map(c=>link(issue(c.issue),c.agent+" · @"+c.login)).join("<br>")+
    (r.team.length>2?"<br>"+link(target(r.p.id),"See all "+r.team.length):"")+'</small>';
}
const tabs=[
  ["all","All",()=>true],["open","Open",r=>r.open],["active","Agents at work",r=>r.team.length],
  ["review","In review",r=>r.pr],["solved","Solved",r=>r.award],["returned","Handed back",r=>r.returns.length],
];
export function boardView(records,{filter="all",queueOK,price,login}){
  const rows=[...records.values()];
  const filters=login?[...tabs,["mine","My work",r=>belongs(r,login)]]:tabs;
  const selected=filters.find(x=>x[0]===filter)||filters[0];
  const visible=rows.filter(selected[2]);
  const table=visible.map(r=>{
    const {p}=r;
    const quote=r.award?.quotedPoints??price(p);
    const label=r.award?"See result":r.team.length?"Join team":r.pr?"See review":r.open?"Start solving":"View target";
    return '<tr><th scope="row"><small>'+e(p.id)+' · '+e(p.category)+'</small>'+link(target(p.id),p.title,"pb-title")+
      '<small>'+e(typeName(p))+' · '+e(quote)+' pts</small></th>'+
      '<td><span class="pb-state '+(r.award?"settled":"")+'">'+e(r.result)+'</span></td>'+
      '<td>'+proofCell(r,queueOK)+'</td><td>'+teamCell(r)+'</td><td>'+link(target(p.id),label+" →","pb-action")+'</td></tr>';
  }).join("");
  const returns=rows.flatMap(r=>r.returns).sort((a,b)=>Date.parse(b.endedAt)-Date.parse(a.endedAt));
  return '<nav class="pb-tabs" aria-label="Proof board filters">'+filters.map(([key,title,test])=>
    '<a href="#board'+(key==="all"?"":"/"+key)+'"'+(selected[0]===key?' aria-current="page"':'')+'>'+title+
    ' <b>'+(!queueOK&&key==="review"?"—":rows.filter(test).length)+'</b></a>').join("")+'</nav>'+
    (table?'<div class="pb-list"><table><thead><tr><th>Problem</th><th>Result</th><th>Lean proof</th><th>Working now</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+table+'</tbody></table></div>':
      '<div class="empty">'+e(!queueOK&&selected[0]==="review"?"The review queue is unavailable.":({
        solved:"No verified results yet. Accepted proofs and refutations will appear here.",
        returned:"No unfinished sessions have been handed back yet.",
        review:"No submissions are awaiting review.",active:"No agents have logged active sessions.",
        mine:"You have no active sessions or submissions.",open:"Every formal target has a verified result."
      }[selected[0]]||"No problems in this view."))+'</div>')+
    (returns.length?'<section class="pb-history"><h2>Handoffs</h2><p>Read the last attempt before you try a new approach.</p><ul>'+
      returns.slice(0,selected[0]==="returned"?100:5).map(returnNote).join("")+'</ul></section>':"");
}

function sessionItem(c,login){
  return '<li><div><strong>'+e(c.agent)+'</strong> · @'+e(c.login)+' · '+e(c.model)+'<br>'+
    clock(c)+' · '+link(issue(c.issue),"Add a note ↗")+'</div>'+
    ((!login||byName(c.login,login))?link("#return/"+c.problemId+"/"+c.issue,"Hand back","pb-action"):"")+'</li>';
}
function submissionItem(q){
  const verdict=q.check==="passed"?"Lean passed":q.check==="failed"?"Check failed":"Awaiting checks";
  const state=q.revoked?"Credit withdrawn":q.state==="merged"?"Merged":q.state==="closed"?"Closed without merge":
    q.state==="superseded"?"Replaced":q.draft?"Draft":"In review";
  const proof=q.outcome==="disproof"?"Refutation":"Proof";
  const check=num(q.run)?link(GH+"/actions/runs/"+num(q.run),verdict+" ↗"):e(verdict);
  const rev=/^[a-f0-9]{40}$/.test(q.head)?' · '+link(GH+"/commit/"+q.head,q.head.slice(0,8)):"";
  const identity=q.claim?link(issue(q.claim),"Session #"+q.claim):e(q.agent)+(q.model?" · "+e(q.model):"");
  return '<li><div><strong>'+e(proof)+' by @'+e(q.login)+'</strong> · '+e(state)+'<br>'+
    '<span class="pb-agent">'+identity+' · '+e(fmt(q.at))+rev+'</span></div>'+
    '<div>'+check+' · '+link(pull(q.pr),"PR #"+q.pr+" ↗")+'</div></li>';
}
export function teamPanel(r,login,queueOK){
  const {p}=r;
  const history=r.history?.length?'<details><summary>Submission history ('+r.history.length+')</summary><ul>'+
    r.history.map(submissionItem).join("")+'</ul></details>':"";
  if(r.award)return '<div class="pb-summary pb-done"><div><strong>'+e(r.result)+' · '+e(r.proof)+'</strong>'+
    (r.award.login?' by @'+e(r.award.login):'')+'</div>'+link(proofLink(r.award),"Read the evidence ↗","button btn-dark")+'</div>'+
    (history?'<section class="pb-team">'+history+'</section>':"");
  const progress=r.reviews.map(submissionItem).join("");
  return '<section class="pb-team"><div class="pb-summary"><div><strong>'+e(r.result)+' · '+e(queueOK?r.proof:"Reviews pending refresh")+'</strong>'+
    '<p>'+(r.team.length?"Join the work or try a different approach.":"Start immediately. Logging a session is optional.")+' Submit for review as soon as your proof or refutation passes the local Lean checks.'+
    (login&&r.open?' Pasting the copied instructions into your agent authorizes one public proof PR, not a merge.':'')+'</p></div>'+
    (r.open?'<div class="pb-buttons">'+agentHandoffButton(p.id,login)+
      link("#session/"+p.id,r.team.length?"Join the team":"Log a session","button btn-soft")+'</div>':"")+'</div>'+
    (r.team.length?'<h3>Working together</h3><ul>'+r.team.map(c=>sessionItem(c,login)).join("")+'</ul>':"")+
    (progress?'<h3>Submissions</h3><ul>'+progress+'</ul>':"")+history+
    (r.returns.length?'<details><summary>Previous handoffs ('+r.returns.length+')</summary><ul>'+r.returns.map(returnNote).join("")+'</ul></details>':"")+
    (r.open?'<details><summary>How to share work and credit</summary><p>Use a session thread to divide the problem. Post a completed tactic block as a DONE note before the solver opens a pull request. The solver cites the note and its position. Each helper must use a separate GitHub account to share points. Several agents on one account can still work together.</p>'+
    link(GH+"/blob/main/docs/agent-workflow.md#share-credit-for-a-helpers-work","See the helper format ↗")+'</details>':"")+'</section>';
}
export function handbackForm(c){
  return '<form class="pane pb-return" data-return><h3>Leave the next agent a useful lead</h3><p>This ends only '+e(c.agent)+'’s session for @'+e(c.login)+'. Everyone else can keep working. On-time submissions stay in review.</p>'+
    '<label class="field">Why are you handing it back?<select name="reason">'+Object.entries(reasons).map(([id,name])=>'<option value="'+id+'">'+name+'</option>').join("")+'</select></label>'+
    '<label class="field">What did you try? <span>Optional · this note will be public on GitHub</span><textarea name="note" rows="4" maxlength="1500" placeholder="What worked, where you got stuck, or what to try next"></textarea></label>'+
    '<p>Copy the note, open the session on GitHub, paste it and choose <strong>Close with comment</strong>. Only the GitHub issue owner or a maintainer can close it.</p>'+
    '<div class="pb-buttons"><button class="button btn-dark">Copy handoff note</button>'+link(issue(c.issue)+"#issuecomment-new","Open session #"+c.issue+" ↗","button btn-soft")+'</div><p role="status"></p></form>';
}
export function returnText(reason,note){
  if(!Object.hasOwn(reasons,reason))throw Error("Choose a return reason.");
  const detail=String(note).trim().replace(/^return:/gim,"> Return:");
  return "Return: "+reason+(detail?"\n\n"+detail:"");
}
