import {REPO, GH, esc, emptyLedger, accepted} from "./model.mjs";
import {publicSnapshot} from "./player-snapshot.mjs";
import {reviewedAwards, moderators} from "./player-awards.mjs";

const integer=n=>Number.isSafeInteger(n)&&n>0;
const account=s=>typeof s==="string"&&/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(s)&&
  !/^(?:ghost|github-actions|dependabot|renovate|copilot|web-flow)$/i.test(s);
const fold=s=>String(s??"").trim().toLowerCase();
const realUser=u=>u?.type==="User"&&integer(u.id)&&account(u.login);
const api="https://api.github.com/repos/"+REPO;
async function publicRead(path) {
  const r=await fetch(api+path,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error("GitHub returned HTTP "+r.status);
  return r.json();
}

// Keep only public GitHub identity and participation types, never issue or review prose.
export async function refreshPlayers(read=publicRead) {
  let calls=0;
  const budget=read===publicRead?24:1000;
  async function series(path) {
    const rows=[];
    for(let page=1;;page++){
      if(++calls>budget)throw Error("The GitHub request budget was reached.");
      const data=await read(path+(path.includes("?")?"&":"?")+"per_page=100&page="+page);
      if(!Array.isArray(data))throw Error("Incomplete GitHub response");
      rows.push(...data);
      if(data.length<100)return rows;
    }
  }
  const [contributors,issues,comments,inline]=await Promise.all([
    series("/contributors"),series("/issues?state=all"),series("/issues/comments"),series("/pulls/comments")
  ]);
  const roster=new Map(),pulls=new Set();
  const add=(u,role)=>{
    if(!realUser(u))return;
    const profile=roster.get(u.id)??{login:u.login,userId:u.id,roles:[]};
    // GitHub can serve an older contributors cache than its issue and review data.
    profile.login=u.login;
    if(!profile.roles.includes(role))profile.roles.push(role);
    roster.set(u.id,profile);
  };
  for(const u of contributors)add(u,"Contributor");
  for(const i of issues){
    add(i.user,i.pull_request?"PR author":"Issue author");
    if(i.pull_request&&integer(i.number))pulls.add(i.number);
  }
  for(const c of comments)add(c.user,"Discussion");
  for(const c of inline)add(c.user,"Reviewer");
  const numbers=[...pulls],reviews=[];
  let next=0;
  async function collectReviews(){
    while(next<numbers.length) {
      const i=next++;
      reviews[i]=await series("/pulls/"+numbers[i]+"/reviews");
    }
  }
  await Promise.all([collectReviews(),collectReviews()]);
  for(const list of reviews)for(const r of list)if(r.state!=="PENDING")add(r.user,"Reviewer");
  const players=[...roster.values()].sort((a,b)=>a.login.localeCompare(b.login));
  if(new Set(players.map(p=>fold(p.login))).size!==players.length)throw Error("GitHub returned conflicting account names.");
  return {asOf:new Date().toISOString(),players};
}

export const workTypes=Object.freeze({
  recheck:{title:"Independent recheck",points:8,scope:"Rebuild a verified result at its exact commit. Check the economic assumptions and report any discrepancy.",reference:"MEL target and the full merge commit",evidence:"Pinned result, reproduction steps, checker output and an independent assessment"},
  known:{title:"Known result",points:20,scope:"Reconstruct a published result with its assumptions, derivation and an independent check against the source.",reference:"Stable theorem or publication ID and version",evidence:"Primary citation, statement, derivation and independent verification"},
  atlas:{title:"Atlas verification",points:12,scope:"Reproduce a map or comparison from the source data. Check geography, vintage and uncertainty.",reference:"Dataset, vintage, geography and published measure",evidence:"Source table, estimate, margin of error, geography and reproducible comparison"},
  layer:{title:"New Atlas layer or spatial tool",points:24,scope:"Add a substantial map layer, spatial dataset or geoprocessing capability. Supply provenance and reproducible tests for the new result.",reference:"New layer, dataset or spatial operation and release",evidence:"Merged implementation, source provenance and reuse terms, geographic coverage, coordinate system, reproducible tests and expected outputs"},
  collection:{title:"Data collection",points:6,scope:"Contribute a reusable, sourced dataset or collection with a data dictionary and quality checks.",reference:"Dataset or collection ID and release",evidence:"Public source, reuse terms, extraction date, schema and validation results"}
});
export function contributionLink(kind,target="",action="submit"){
  if(!Object.hasOwn(workTypes,kind)||!["claim","submit"].includes(action))throw Error("Unknown contribution route");
  const w=workTypes[kind],subject=String(target).trim().replace(/[\r\n]/g," ").slice(0,175);
  const u=new URL(GH+"/issues/new");
  u.searchParams.set("title","["+(action==="claim"?"Claim":"Submit")+" · "+w.title+"] "+subject);
  const parts=["Contribution type: "+kind,"Target: "+(subject||w.reference),"Source and revision: ","Existing work or related issues: "];
  if(action==="claim")parts.push("Scope and plan: ","Please confirm this scope and check for duplicate claims.");
  else parts.push("Confirmed claim issue: #","Evidence requested: "+w.evidence,"Reproduction instructions: ","Results, uncertainty and limitations: ","Independent of original authors: ","Please review this contribution for "+w.points+" points.");
  parts.push("Public information only. Do not include credentials or private research.");
  u.searchParams.set("body",parts.join("\n\n"));
  return u.href;
}

const ordered=(a,b)=>a.reviewedAt.localeCompare(b.reviewedAt)||a.issue-b.issue;
const shortId=/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/;
const stamp=t=>typeof t==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(t)&&Number.isFinite(Date.parse(t));
const qualified=a=>a&&typeof a==="object"&&shortId.test(a.id)&&typeof a.id==="string"&&
  integer(a.userId)&&account(a.login)&&integer(a.reviewerId)&&account(a.reviewer)&&
  moderators.some(m=>m.userId===a.reviewerId&&fold(m.login)===fold(a.reviewer))&&
  a.userId!==a.reviewerId&&fold(a.login)!==fold(a.reviewer)&&integer(a.issue)&&integer(a.approvalComment)&&
  Object.hasOwn(workTypes,a.kind)&&a.points===workTypes[a.kind].points&&stamp(a.reviewedAt)&&
  typeof a.target==="string"&&a.target.trim().length>=3&&a.target.length<=180&&!/[\u0000-\u001f]/.test(a.target);

// Trusted inputs are records approved in the independent repository. Never score issue prose,
// labels, open pull requests, browser storage, or declared work without a published decision.
export function awardedWork(records,ledger=emptyLedger()){
  const active=accepted(ledger),ids=new Set(),issues=new Set(),targets=new Set(),receipts=new Set();
  const voided=new Set(records.filter(a=>a&&stamp(a.revokedAt)&&qualified(a)).map(a=>a.id));
  const work=[];
  for(const a of records.filter(qualified).sort(ordered)){
    const target=fold(a.target).replace(/\s+/g," ");
    if(a.revokedAt!=null||voided.has(a.id)||ids.has(a.id)||issues.has(a.issue)||targets.has(target)||receipts.has(a.approvalComment))continue;
    // GitHub issues and PRs share a number space. A Lean proof or its claim cannot be resubmitted for a second payout.
    if(ledger.claims.some(c=>c.issue===a.issue)||ledger.awards.some(p=>p.pr===a.issue))continue;
    if(a.kind==="recheck"){
      const match=/^(mel-\d{3,6})@([a-f0-9]{40})$/.exec(target);
      const original=match&&active.find(p=>!p.closure&&fold(p.problemId)===match[1]&&p.mergeCommit===match[2]);
      if(!original||[original,...original.helpers].some(p=>p.userId===a.userId||fold(p.login)===fold(a.login)))continue;
    }else if(/^mel-\d{3,6}(?:@|$)/.test(target)){
      if(a.kind!=="known"||!publicSnapshot.knownTargets?.includes(target.toUpperCase()))continue;
      const duplicate=active.some(p=>fold(p.problemId)===target&&(!p.awardedAt||Date.parse(p.awardedAt)<=Date.parse(a.reviewedAt))&&
        [p,...p.helpers].some(person=>person.userId===a.userId||fold(person.login)===fold(a.login)));
      if(duplicate)continue;
    }
    ids.add(a.id);issues.add(a.issue);targets.add(target);receipts.add(a.approvalComment);
    work.push(a);
  }
  return work;
}

function sourceLedger(options,snapshot){
  const l=(options.ledgerOK??!!options.ledger)?options.ledger:(snapshot?.ledger??publicSnapshot.ledger);
  return l&&["claims","awards","revocations"].every(k=>Array.isArray(l[k]))?l:emptyLedger();
}
export function playerRows(options={}){
  const {snapshot=publicSnapshot,queue=[],joined=[],awards=[]}=options;
  const l=sourceLedger(options,snapshot),people=new Map(),aliases=new Map(),current=new Map();
  function add(login,id,role){
    if(!account(login))return null;
    const k=integer(id)?id:fold(login);
    let r=people.get(k);
    if(!r){
      r={login,userId:integer(id)?id:null,roles:[],points:0,leanPoints:0,workPoints:0,proofs:0,disproofs:0,results:0,
        helperNotes:0,closures:0,claims:0,pending:0,recheck:0,known:0,atlas:0,layer:0,collection:0,work:[],sources:[]};
      people.set(k,r);
    }
    aliases.set(fold(login),r);
    if(role&&!r.roles.includes(role))r.roles.push(role);
    return r;
  }
  for(const u of snapshot?.players??[]){
    const r=add(u.login,u.userId);
    if(!r)continue;
    current.set(fold(r.login),r);
    for(const role of u.roles??["Participant"])if(!r.roles.includes(role))r.roles.push(role);
  }
  for(const c of l.claims){const r=add(c.login,c.userId,"Claimant");if(r)r.claims++;}
  for(const p of queue){const r=add(p.login,p.userId,"PR author");if(r)r.pending++;}
  // The display-only ranked() output omits IDs. Accumulate the same projected
  // shares here while each payment still has its original immutable account ID.
  for(const a of accepted(l)){
    if(a.closure&&!integer(a.userId))continue;
    for(const [p,role] of [[a,a.closure?"Reduction author":"Solver"],...a.helpers.map(h=>[h,"Helper"])]){
      const r=add(p.login,p.userId,role);
      if(!r)continue;
      if(integer(a.pr))r.sources.push({pr:a.pr,problemId:a.problemId,points:p.points,role,held:!!a.heldPoints});
      if(p!==a){
        if(a.heldPoints||a.closure)continue;
        r.helperNotes++;
      }else if(a.closure)r.closures++;
      else {r.results++;r[a.polarity==="disproof"?"disproofs":"proofs"]++;}
      r.leanPoints+=p.points;r.points+=p.points;
    }
  }
  const decisions=awardedWork([...reviewedAwards,...awards],l);
  for(const a of decisions){
    const r=add(a.login,a.userId,workTypes[a.kind].title);
    if(!r)continue;
    r.work.push(a);r[a.kind]++;r.points+=a.points;r.workPoints+=a.points;
  }
  // Joined names are local hints only. Never use them to assign a payment.
  for(const name of joined){
    const r=current.get(fold(name))??aliases.get(fold(name))??add(name);
    if(r&&!r.roles.includes("Joined"))r.roles.push("Joined");
  }
  // A historical login can have a new owner. Do not link the original
  // recipient's points to that new owner's GitHub profile.
  const names=new Map();
  for(const r of people.values())names.set(fold(r.login),(names.get(fold(r.login))??0)+1);
  for(const r of people.values()){
    const name=fold(r.login);
    if(names.get(name)>1&&current.get(name)!==r)r.historical=true;
  }
  const rows=[...people.values()].sort((a,b)=>b.points-a.points||a.login.localeCompare(b.login,"en",{sensitivity:"base"}));
  let rank=0;
  for(const [i,r] of rows.entries()){
    if(i===0||rows[i-1].points!==r.points)rank=i+1;
    r.rank=rank;
  }
  return rows;
}

export function visiblePlayers(rows,query="",sort="points",descending=true){
  const term=fold(query).replace(/^@/,"");
  const filtered=rows.filter(r=>fold(r.login).includes(term));
  if(!["points","login","leanPoints","workPoints","results","recheck","known","atlas","layer","collection"].includes(sort))sort="points";
  return filtered.sort((a,b)=>{
    const delta=sort==="login"?a.login.localeCompare(b.login,"en",{sensitivity:"base"}):a[sort]-b[sort];
    return (descending?-1:1)*delta||a.rank-b.rank||a.login.localeCompare(b.login);
  });
}

const profile=login=>"https://github.com/"+encodeURIComponent(login);
const format=n=>n.toLocaleString("en-US");
const dateLabel=stamp=>stamp?new Date(stamp).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"}):"unavailable";
function evidence(r){
  const proof=r.sources.map(p=>'<li><a href="'+GH+'/pull/'+p.pr+'">'+esc(p.problemId)+' · PR #'+p.pr+'</a> · '+esc(p.role)+' · '+(p.held?"On hold":format(p.points)+" pts")+'</li>');
  const other=r.work.map(a=>'<li><a href="'+GH+'/issues/'+a.issue+'#issuecomment-'+a.approvalComment+'">'+esc(workTypes[a.kind].title)+' · #'+a.issue+'</a> · '+format(a.points)+' pts · Reviewed by @'+esc(a.reviewer)+'</li>');
  return '<div class="player-breakdown"><div><strong>Lean contributions</strong><p>'+r.proofs+' proved · '+r.disproofs+' refuted · '+r.helperNotes+' helper notes · '+r.closures+' reductions closed</p></div>'+
    '<div><strong>Reviewed work</strong><p>'+r.recheck+' rechecks · '+r.known+' known results · '+r.atlas+' Atlas checks · '+r.layer+' layers or spatial tools · '+r.collection+' collections</p></div>'+
    (proof.length+other.length?'<ul>'+proof.join("")+other.join("")+'</ul>':'<p>No approved awards yet. Joining, opening an issue or claiming a target earns zero points.</p>')+
    (r.historical?'':'<p><a href="'+GH+'/issues?q='+encodeURIComponent('author:'+r.login)+'">See public issues and pull requests</a></p>')+'</div>';
}
const columns=[["login","Player"],["leanPoints","Lean pts"],["workPoints","Reviewed pts"],["points","Total pts"]];
const rowKey=r=>"player-"+(r.userId??("name-"+fold(r.login)));
function rowMarkup(r,expanded){
  const key=rowKey(r),label=esc(r.login);
  const identity=r.historical?(r.userId?"GitHub ID "+r.userId:"Historical account")+' <small>Formerly @'+label+'</small>':'<a href="'+profile(r.login)+'">@'+label+'</a>';
  return '<tr class="pl-person"><td class="pl-rank">'+format(r.rank)+'</td><th scope="row">'+identity+
    '<small>'+esc(r.roles.slice(0,3).join(" · ")||"Participant")+'</small></th><td class="pl-extra">'+format(r.leanPoints)+'</td><td class="pl-extra">'+format(r.workPoints)+'</td>'+
    '<td class="pl-total">'+format(r.points)+'</td><td class="pl-action"><button type="button" aria-controls="'+key+'" aria-expanded="'+expanded+'" data-player="'+key+'" aria-label="Point details for '+label+'">'+(expanded?'Hide':'Details')+'</button></td></tr>'+
    '<tr class="pl-detail" id="'+key+'"'+(expanded?'':' hidden')+'><td colspan="6">'+evidence(r)+'</td></tr>';
}
const compose=(kind,target="")=>'<div class="pl-ctas"><a class="button btn-soft" href="'+esc(contributionLink(kind,target,"claim"))+'">Claim on GitHub</a><a class="button btn-dark" href="'+esc(contributionLink(kind,target))+'">Submit evidence</a></div>';
function workRules(l){
  const solved=accepted(l).filter(x=>!x.closure&&/^[0-9a-f]{40}$/.test(x.mergeCommit));
  return '<section class="pl-earn"><div class="eyebrow"><span class="rule"></span>Contribution guide</div><h2>How to earn points</h2>'+
    '<p>For Atlas and independent checks, confirm the scope of your task before starting. A separate reviewer must approve your evidence. Only the first accepted submission for each scope earns credit.</p>'+
    '<div class="pl-types">'+Object.entries(workTypes).map(([key,w])=>'<article><div class="pl-value">'+w.points+' <span>pts</span></div><div><h3>'+esc(w.title)+'</h3><p>'+esc(w.scope)+'</p>'+
      (key==="recheck"&&solved.length?'<label>Verified result<select data-recheck>'+solved.map(a=>'<option value="'+esc(a.problemId+'@'+a.mergeCommit)+'">'+esc(a.problemId)+' · PR #'+a.pr+'</option>').join("")+'</select></label>':'')+
      (key==="recheck"&&!solved.length?'<small>No direct lab result is ready to recheck in this ledger. You can review published work under Known result.</small>':'')+
      '</div><div class="pl-linkset" data-kind="'+key+'">'+compose(key,key==="recheck"&&solved.length?solved[0].problemId+"@"+solved[0].mergeCommit:"")+'</div></article>').join("")+'</div>'+
    '<p class="pl-footnote">GitHub issues are public. Keep private research and credentials out of submissions. <a href="'+GH+'/blob/main/docs/contribution-credit.md">Read the review policy</a>.</p></section>'+
    '<section class="pl-formula"><h2>Lean proof credit</h2><p>Submit directly or use an optional work session to lock in a quote. Any number of agents can work together. The first verified merge earns the award. Eligible helpers share the award, and incomplete reduction steps stay on hold.</p>'+
    '<p><a href="#catalogue">Choose a Lean target</a> · <a href="#guide">Connect an agent</a> · <a href="'+GH+'/blob/main/docs/scoring.md">Read the formula</a></p><score-calculator></score-calculator></section>';
}
// Share only public identity fields. Never cache joins, credentials, claims or
// awards from a board response. Only the separate proof ledger supplies points.
const publicRoles=new Set(["Contributor","PR author","Issue author","Discussion","Reviewer","Participant"]);
function publicRoster(value){
  if(!stamp(value?.asOf)||!Array.isArray(value.players))return null;
  const people=new Map(),names=new Map();
  for(const u of value.players){
    if(!integer(u?.userId)||!account(u.login)||!Array.isArray(u.roles??[]))return null;
    const p=people.get(u.userId)??{login:u.login,userId:u.userId,roles:[]};
    p.login=u.login;
    for(const role of u.roles??[])if(publicRoles.has(role)&&!p.roles.includes(role))p.roles.push(role);
    people.set(u.userId,p);
  }
  for(const p of people.values()){
    if(names.has(fold(p.login)))return null;
    names.set(fold(p.login),p);
  }
  return {asOf:value.asOf,players:[...people.values()]};
}
function rememberRoster(session,roster){
  if(!session.roster||Date.parse(roster.asOf)>Date.parse(session.roster.asOf))session.roster=roster;
  return session.roster;
}
const rosterSessions=new WeakMap(),sharedSessions=new WeakMap();
const tenMinutes=600000;
function sessionFor(read,shared){
  const sessions=shared?sharedSessions:rosterSessions;
  if(!sessions.has(read))sessions.set(read,{next:0,inFlight:null,roster:null,view:null});
  return sessions.get(read);
}
function readRoster(read,session,manual,shared) {
  if(session.inFlight)return session.inFlight;
  if(!manual&&(shared||Date.now()<session.next))return null;
  session.next=Date.now()+tenMinutes;
  const load=async()=>shared?read():refreshPlayers(read);
  session.inFlight=load().then(data=>{
    const roster=publicRoster(data);
    if(!roster)throw Error("Incomplete public player snapshot.");
    session.next=Date.now()+tenMinutes;
    return rememberRoster(session,roster);
  }).finally(()=>{session.inFlight=null;});
  return session.inFlight;
}
export function mountPlayers(main,options={}){
  const shared=typeof options.refreshSnapshot==="function";
  const read=shared?options.refreshSnapshot:(options.readGitHub??publicRead),session=sessionFor(read,shared);
  const initialRoster=shared?publicRoster(options.snapshot):null;
  if(initialRoster)rememberRoster(session,initialRoster);
  const opts={...options,snapshot:shared?(session.roster??publicRoster(publicSnapshot)):
    {...(options.snapshot??publicSnapshot),...session.roster}};
  const route=globalThis.location?.hash??"",initial=String(options.query??"").replace(/^@/,"").slice(0,60);
  const saved=session.view?.initial===initial&&session.view.route===route?session.view:null;
  session.view=null;
  let rows=playerRows(opts),sort=saved?.sort??"points",desc=saved?.desc??true,disposed=false;
  const q=saved?.search??initial,expanded=saved?.expanded??new Map();
  main.innerHTML='<section class="players'+(main.closest?.(".shell")?'':' shell subpage')+'"><div class="eyebrow"><span class="rule"></span>Player standings</div>'+
    '<div class="pl-head"><div><h1 class="page-title">Leaderboard</h1><p class="lede">Search every player, including people still working toward their first point.</p></div>'+
    '<div class="pl-stats" aria-label="Participation totals"></div></div>'+
    '<div class="pl-filters"><label><span class="sr">Search GitHub players</span><input type="search" placeholder="Search by GitHub username" autocomplete="off" spellcheck="false" value="'+esc(q)+'"></label>'+
    '<span class="pl-count" role="status"></span><button type="button" class="pl-refresh">Refresh GitHub players</button></div>'+
    '<div class="pl-tablebox"><table aria-label="Player standings"><thead><tr><th scope="col">Rank</th>'+columns.map(([key,label])=>'<th scope="col" class="'+(key==="leanPoints"||key==="workPoints"?'pl-extra':'')+'"><button type="button" data-sort="'+key+'">'+label+'<span aria-hidden="true"></span></button></th>').join("")+'<th scope="col" class="pl-action"><span class="sr">Point history</span></th></tr></thead><tbody></tbody></table></div>'+
    '<p class="pl-source" role="status"></p>'+workRules(sourceLedger(opts,opts.snapshot))+'</section>';
  const find=selector=>main.querySelector(selector);
  const search=find(".pl-filters input"),body=find(".pl-tablebox tbody"),source=find(".pl-source"),refresh=find(".pl-refresh");
  function paint(){
    const shown=visiblePlayers(rows,search.value,sort,desc);
    find(".pl-stats").innerHTML='<div><b>'+format(rows.length)+'</b> '+(rows.length===1?"Player":"Players")+'</div><div><b>'+format(rows.filter(r=>r.points>0).length)+'</b> With points</div>';
    find(".pl-count").textContent="Showing "+shown.length+" of "+rows.length;
    for(const b of main.querySelectorAll("[data-sort]")){
      const active=sort===b.dataset.sort;
      b.parentElement.setAttribute("aria-sort",active?(desc?"descending":"ascending"):"none");
      b.querySelector("span").textContent=active?(desc?" ↓":" ↑"):"";
    }
    body.innerHTML=shown.length?shown.map(r=>rowMarkup(r,expanded.get(rowKey(r))??(fold(search.value).replace(/^@/,"")===fold(r.login)))).join(""):
      '<tr><td colspan="6" class="pl-empty">No usernames match this search. <button type="button" data-reset>Show everyone</button></td></tr>';
  }
  function note(message=""){
    const recent=opts.snapshot?.asOf;
    source.innerHTML=(message?esc(message)+" ":"")+'Public participation as of '+esc(dateLabel(recent))+'. '+
      ((opts.ledgerOK??!!opts.ledger)?'Lean credits use the live ledger. ':'Live Lean credits are unavailable. Showing the saved ledger from '+esc(dateLabel(publicSnapshot.asOf))+'. ')+
      '<a href="'+GH+'/blob/lab-ledger/data/ledger.json">Proof ledger</a> · <a href="'+GH+'/blob/main/web/player-awards.mjs">Reviewed credits</a>';
  }
  search.addEventListener("input",paint);
  for(const b of main.querySelectorAll("[data-sort]"))b.addEventListener("click",()=>{
    desc=sort===b.dataset.sort?!desc:b.dataset.sort!=="login";sort=b.dataset.sort;paint();
  });
  body.addEventListener("click",event=>{
    const b=event.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-reset")){search.value="";paint();search.focus();return;}
    if(!b.dataset.player)return;
    const detail=b.closest("tr").nextElementSibling;
    const show=detail.hidden;detail.hidden=!show;b.textContent=show?"Hide":"Details";b.setAttribute("aria-expanded",String(show));
    expanded.set(b.dataset.player,show);
  });
  const recheck=find("[data-recheck]");
  if(recheck){
    const link=()=>{find('[data-kind="recheck"]').innerHTML=compose("recheck",recheck.value);};
    if(saved?.recheck&&[...recheck.options].some(o=>o.value===saved.recheck)){recheck.value=saved.recheck;link();}
    recheck.addEventListener("change",link);
  }
  const calculator=find("score-calculator")?.shadowRoot;
  if(saved?.controls&&calculator){
    for(const [id,value] of saved.controls){const control=calculator.getElementById(id);if(control)control.value=value;}
    calculator.querySelector("input")?.dispatchEvent(new Event("input",{bubbles:true}));
  }
  async function syncRoster(manual){
    const pending=readRoster(read,session,manual,shared);
    if(!pending){if(shared||session.roster)options.onPlayers?.(rows,opts.snapshot);return;}
    refresh.disabled=true;refresh.textContent="Checking GitHub…";
    try{
      const latest=await pending;
      if(disposed)return;
      opts.snapshot=shared?latest:{...opts.snapshot,...latest};rows=playerRows(opts);
      paint();note(manual?"Player list refreshed.":"");options.onPlayers?.(rows,opts.snapshot);
    }catch{if(!disposed)note("GitHub could not complete a refresh. The previous player list is still available.");}
    finally{if(!disposed){refresh.disabled=false;refresh.textContent="Refresh GitHub players";}}
  }
  refresh.addEventListener("click",()=>void syncRoster(true));
  paint();note();void syncRoster(false);
  return ()=>{
    disposed=true;
    if((globalThis.location?.hash??"")!==route){session.view=null;return;}
    session.view={route,initial,sort,desc,search:search.value,expanded,recheck:recheck?.value,
      controls:calculator?[...calculator.querySelectorAll("input,select")].map(c=>[c.id,c.value]):[]};
  };
}
