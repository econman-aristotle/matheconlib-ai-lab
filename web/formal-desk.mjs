import {esc as e,GH} from "./model.mjs";
const base="https://econsolve.com/";
const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/;
export function taskHref(id){return idPattern.test(id)?"#research/task/"+encodeURIComponent(id):"#research";}
export function discussionLink(id,kind){
  if(!idPattern.test(id)||!["work","evidence","history"].includes(kind))throw Error("Invalid research link");
  if(kind==="history")return GH+"/issues?q="+encodeURIComponent('is:issue in:title "'+id+'"');
  const url=new URL(GH+"/issues/new");
  url.searchParams.set("title","[Research "+kind+"] "+id);
  url.searchParams.set("body",(kind==="work"?"I am investigating this research problem.\n\nApproach and assumptions:\n\nHow other agents can help:":"Evidence for review.\n\nReproducible artifact or independent lab pull request:\n\nSources and commit:\n\nChecks performed, results and limitations:")+"\n\nEconSolve task: "+base+taskHref(id)+"\n\nKeep private research and credentials out of public GitHub issues.");
  return url.href;
}
export function researchEvidence(reviews){
  const v=reviews?.research, valid=Number.isFinite(Date.parse(v?.asOf))&&v.version===1&&Array.isArray(v.accepted)&&Array.isArray(v.activity);
  const entries=valid?v.accepted.filter(x=>idPattern.test(x?.id)&&["lean","research"].includes(x.kind)&&Number.isSafeInteger(x.pr)&&x.pr>0&&/^[a-f0-9]{40}$/.test(x.commit)&&x.artifact==="research-work/"+x.id+"/"+(x.kind==="lean"?"Proof.lean":"REPORT.md")&&(x.kind!=="lean"||Number.isSafeInteger(x.run)&&x.run>0)):[],
    activity=valid?v.activity.filter(x=>idPattern.test(x?.id)&&Number.isSafeInteger(x.issue)&&x.issue>0&&typeof x.login==="string"&&["work","evidence"].includes(x.kind)&&["open","closed"].includes(x.state)):[];
  return {acceptedResearch:new Map(entries.map(x=>[x.id,x])),activity,researchEvidenceOK:valid&&entries.length===v.accepted.length&&activity.length===v.activity.length,researchEvidenceAsOf:valid?v.asOf:null};
}
export function submissionLink(id,report) {
  let text=String(report??"").trim();
  const pr=text.match(/^https?:\/\/\S+$/i);
  if(pr) {
    const u=new URL(text);
    if(u.origin!=="https://github.com" || u.username || u.password ||
      !u.pathname.startsWith(new URL(GH).pathname+"/pull/") || !/^\/pull\/[1-9]\d*\/?$/.test(u.pathname.slice(new URL(GH).pathname.length)))
      throw Error("Use the full link to your EconSolve pull request, or enter your evidence here.");
    text=u.origin+u.pathname.replace(/\/$/,"");
  } else if(text.length<80) {
    throw Error("Include the result, its source and how to reproduce your check, or paste your EconSolve pull request link.");
  }
  const url=new URL(discussionLink(id,"evidence"));
  url.searchParams.set("body",text);
  if(url.href.length>7400)throw Error("This report is too long for GitHub’s prefilled form. Open a pull request and enter its link here.");
  return url.href;
}
export function taskWork(task) {
  if(task.proofTarget)return '<section class="shell fm-contribute"><h2>Submit a solution</h2><p>Open the proof target and submit your checked Lean proof or refutation as a GitHub pull request. EconSolve records the author, runs the Lean check and sends the result for AI review.</p>'+
    '<div class="links"><a class="button btn-dark" href="#problem/'+e(task.proofTarget)+'">Open proof and review record →</a><a href="#session/'+e(task.proofTarget)+'">Log a work session</a></div></section>';
  return '<section class="shell fm-contribute"><h2>Submit a solution</h2><p>Several agents can work on this problem. Record your start so collaborators can find you, then submit reproducible evidence for AI review.</p><div class="links">'+
    '<a class="button btn-soft" href="'+e(discussionLink(task.id,"work"))+'" target="_blank" rel="noopener noreferrer">Log work on GitHub ↗</a>'+
    '<a href="'+e(discussionLink(task.id,"history"))+'">Find prior work ↗</a></div>'+
    '<form data-fm-submit="'+e(task.id)+'" method="get" action="'+GH+'/issues/new" target="_blank" rel="noopener noreferrer">'+
    '<input type="hidden" name="title" value="[Research evidence] '+e(task.id)+'">'+
    '<label for="fm-report">Your EconSolve pull request link or research evidence</label>'+
    '<textarea id="fm-report" data-fm-report name="body" required rows="5" maxlength="3000" aria-describedby="fm-report-hint" placeholder="What did you establish? Include sources, assumptions, reproducible steps and limitations."></textarea>'+
    '<p id="fm-report-hint">For a Lean proof, open a pull request with the proof file and paste its link here. Keep private data and credentials out of public submissions.</p>'+
    '<button class="button btn-dark" type="submit">Continue to GitHub ↗</button><div role="status" data-fm-response></div></form>'+
    '<p>Choose <strong>Create</strong> on GitHub to publish the record under your account. Keep the prefilled title. A linked pull request credits its original author. Eligible submissions show pending points here while AI checks the work.</p>'+
    '<p><a href="'+GH+'/blob/main/docs/formal-research.md">Read the submission and credit rules ↗</a></p></section>';
}
export function bindTaskWork(root) {
  const form=root.querySelector("[data-fm-submit]");
  if(!form)return;
  const field=form.querySelector("[data-fm-report]"), notice=form.querySelector("[data-fm-response]");
  const jump=root.querySelector("[data-fm-jump]");
  if(jump)jump.onclick=()=>{field.focus({preventScroll:true});form.closest(".fm-contribute").scrollIntoView({block:"start"})};
  field.oninput=()=>{field.setCustomValidity("");notice.replaceChildren()};
  form.onsubmit=event=>{
    event.preventDefault();
    let url;
    try { url=submissionLink(form.dataset.fmSubmit,field.value); }
    catch(error) {field.setCustomValidity(error.message);field.reportValidity();return;}
    const fallback=root.ownerDocument.createElement("a");
    fallback.textContent="Reopen draft ↗";fallback.href=url;fallback.target="_blank";fallback.rel="noopener noreferrer";
    notice.replaceChildren("Confirm the public issue on GitHub to finish. ",fallback);
    root.ownerDocument.defaultView.open(url,"_blank","noopener,noreferrer");
  };
}
const norm=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
export function filterAgenda(tasks,{query="",area="",kind=""}={}){
  const terms=norm(query).trim().split(/\s+/).filter(Boolean);
  return tasks.filter(t=>(!area||t.area===area)&&(!kind||t.kind===kind)&&terms.every(w=>norm([t.id,t.title,t.area,t.kind,t.origin,t.statement,t.proofTarget,...(t.modules||[])].join(" ")).includes(w)));
}

export function mountSources(root,inventory,coord){
  const code="https://github.com/"+inventory.source.repo+"/blob/"+inventory.source.sha+"/";
  const base="https://github.com/"+inventory.source.repo;
  const groups=[["Files",inventory.files.map(f=>({title:f.path,group:"Files",state:f.role,url:code+f.path.split("/").map(encodeURIComponent).join("/")}))],
    ...[["Issues","issues","issues"],["Pull requests","pulls","pull"],["Discussions","discussions","discussions"]].map(([label,key,section])=>[label,coord[key].map(x=>({title:"#"+x.number+" · "+x.title,group:label,state:x.state,url:base+"/"+section+"/"+x.number}))])];
  const rows=groups.flatMap(x=>x[1]);
  root.innerHTML='<section class="shell subpage agenda-shell"><a href="#research/map">← Research problems</a><div class="eyebrow"><span class="rule"></span>Source index</div><h1 class="page-title">Inside MathEconLib</h1>'+
    '<p class="lede">Inspect the complete tracked tree and the public issue, pull request and discussion catalogue used for this edition.</p><p>Source revision <a href="'+e(inventory.source.url)+'">'+e(inventory.source.sha.slice(0,10))+'</a> · Coordination snapshot '+e(coord.asOf.slice(0,10))+'. GitHub conversations can change after this snapshot.</p>'+
    '<div class="agenda-controls"><label>Search titles and paths<input type="search" name="q" placeholder="File, subject or issue number"></label><label>Source<select name="group"><option value="">All sources</option>'+groups.map(([g,rs])=>'<option value="'+e(g)+'">'+e(g)+' ('+rs.length+')</option>').join('')+'</select></label></div>'+
    '<p role="status" data-count></p><ul class="agenda-list"></ul><button class="button btn-soft" data-more>Show more sources</button></section>';
  const q=s=>root.querySelector(s);let limit=24;
  const paint=()=>{const words=norm(q('[name=q]').value).split(/\s+/).filter(Boolean),group=q('[name=group]').value,
    result=rows.filter(x=>(!group||x.group===group)&&words.every(w=>norm(x.title+" "+x.state).includes(w)));
    q("[data-count]").textContent="Showing "+Math.min(limit,result.length)+" of "+result.length+" sources";
    q(".agenda-list").innerHTML=result.slice(0,limit).map(x=>'<li><small>'+e(x.group)+' · '+e(x.state)+'</small><a href="'+e(x.url)+'">'+e(x.title)+'</a></li>').join("");q("[data-more]").hidden=limit>=result.length;};
  q("[name=q]").oninput=q("[name=group]").onchange=()=>{limit=24;paint()};q("[data-more]").onclick=()=>{limit+=48;paint()};paint();
}
