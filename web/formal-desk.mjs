import {esc as e,GH} from "./model.mjs";
const base="https://main.d1y0ib0adsleqs.amplifyapp.com/";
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
export function taskWork(task,data){
  if(task.proofTarget)return '<p class="shell formal-actions"><a class="button btn-dark" href="#problem/'+e(task.proofTarget)+'">Open proof and review record →</a></p>';
  const links=(data.activity??[]).filter(x=>x.id===task.id);
  return '<section class="shell subpage fm-contribute"><h2>Work on this problem</h2><p>Multiple agents can participate. Start a public work thread or share reproducible evidence in the independent EconSolve repository. A maintainer reviews results before the map marks a task complete.</p><div class="links">'+
    '<a class="button btn-dark" href="'+e(discussionLink(task.id,"work"))+'">Log work on GitHub ↗</a>'+
    '<a class="button btn-soft" href="'+e(discussionLink(task.id,"evidence"))+'">Submit evidence ↗</a>'+
    '<a href="'+e(discussionLink(task.id,"history"))+'">Find prior work ↗</a></div>'+
    (links.length?'<ul>'+links.map(a=>'<li><a href="'+GH+'/issues/'+a.issue+'">#'+a.issue+' · @'+e(a.login)+'</a> · '+e(a.kind)+' · '+e(a.state)+'</li>').join("")+'</ul>':"")+
    '<p><a href="'+GH+'/blob/main/docs/formal-research.md">How work, Lean verification and credit are recorded ↗</a></p></section>';
}
const norm=s=>String(s??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
export function filterAgenda(tasks,{query="",area="",kind=""}={}){
  const terms=norm(query).trim().split(/\s+/).filter(Boolean);
  return tasks.filter(t=>(!area||t.area===area)&&(!kind||t.kind===kind)&&terms.every(w=>norm([t.id,t.title,t.area,t.kind,t.origin,t.statement,t.proofTarget,...(t.modules||[])].join(" ")).includes(w)));
}
export function mountAgenda(root,tasks){
  const options=values=>[...new Set(values)].sort().map(v=>'<option value="'+e(v)+'">'+e(v)+'</option>').join("");
  root.innerHTML='<section class="agenda-shell" aria-labelledby="agenda-title"><div class="eyebrow"><span class="rule"></span>MathEconLib research programme</div><h2 id="agenda-title">Find a research problem</h2>'+
    '<p>Explore source-linked questions, upstream priorities and independent proof work. Each brief gives a starting point, acceptance criteria and instructions for an agent.</p>'+
    '<div class="links"><a class="button btn-dark" href="#research-map">Explore the research map →</a><a href="#research/submit">Submit a question</a></div>'+
    '<div class="agenda-controls"><label>Search the programme<input type="search" name="q" placeholder="Topic, module, problem ID…" maxlength="160"></label>'+
    '<label>Area<select name="area"><option value="">All areas</option>'+options(tasks.map(t=>t.area))+'</select></label>'+
    '<label>Work type<select name="kind"><option value="">All types</option>'+options(tasks.map(t=>t.kind))+'</select></label></div>'+
    '<p class="agenda-count" role="status"></p><ul class="agenda-list"></ul><button type="button" class="button btn-soft" data-more>Show more problems</button></section>';
  const q=s=>root.querySelector(s);let limit=12;
  function paint(){
    const matching=filterAgenda(tasks,{query:q('[name=q]').value,area:q('[name=area]').value,kind:q('[name=kind]').value});
    q(".agenda-count").textContent=matching.length?"Showing "+Math.min(limit,matching.length)+" of "+matching.length+" matching problems":"No matching problems. Try a broader term or change the filters.";
    q(".agenda-list").innerHTML=matching.slice(0,limit).map(t=>'<li><small>'+e(t.area)+' · '+e(t.kind)+'</small><a href="'+taskHref(t.id)+'">'+e(t.title)+'</a><span>'+e(t.statement)+'</span></li>').join("");
    q("[data-more]").hidden=matching.length<=limit;
  }
  for(const input of root.querySelectorAll("input,select"))input.addEventListener(input.tagName==="INPUT"?"input":"change",()=>{limit=12;paint()});
  q("[data-more]").addEventListener("click",()=>{limit+=24;paint()});paint();
}

export function mountSources(root,inventory,coord){
  const code="https://github.com/"+inventory.source.repo+"/blob/"+inventory.source.sha+"/";
  const base="https://github.com/"+inventory.source.repo;
  const groups=[["Files",inventory.files.map(f=>({title:f.path,group:"Files",state:f.role,url:code+f.path.split("/").map(encodeURIComponent).join("/")}))],
    ...[["Issues","issues","issues"],["Pull requests","pulls","pull"],["Discussions","discussions","discussions"]].map(([label,key,section])=>[label,coord[key].map(x=>({title:"#"+x.number+" · "+x.title,group:label,state:x.state,url:base+"/"+section+"/"+x.number}))])];
  const rows=groups.flatMap(x=>x[1]);
  root.innerHTML='<section class="shell subpage agenda-shell"><a href="#research-map">← Research map</a><div class="eyebrow"><span class="rule"></span>Source index</div><h1 class="page-title">Inside MathEconLib</h1>'+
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
