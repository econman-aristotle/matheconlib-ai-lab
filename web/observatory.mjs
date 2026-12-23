import {esc as e} from "./model.mjs";

const cdn="https://d4qjn87f9wfwb.cloudfront.net/", base=cdn+"observatory/";
const github="https://github.com/", method=github+"econman-aristotle/matheconlib-ai-lab/tree/main/empirical";
const tabs=[["projects","Projects"],["changes","Changes"],["theorems","Theorems"],["gaps","Gap review"],["worker","Bedrock"],["syllabus","EconSolve syllabus"],["sources","Reading list"]];
const featured=["matheconlib/matheconlib","formal-economics/formal-economics","mostlyharmfuleconometrics/lean-hansen-econometrics","LeanEconomics/LeanEconometrics","LeanEconomics/LeanEconomics","gametheoryinlean/EconCSLib","DavidRitzwoller/EconometricsLeanUtilities","LeanEconomics/LeanMicroeconomics","LeanEconomics/EconomicGrowth"];
const num=n=>Number(n).toLocaleString("en-US");
const date=s=>Number.isFinite(Date.parse(s))?new Date(s).toISOString().slice(0,16).replace("T"," ")+" UTC":"Unavailable";
const delta=n=>n>0?"+"+num(n):num(n);
const path=r=>"#desk/project/"+encodeURIComponent(r);
const searchText=s=>s.toLowerCase().replace(/[\s_.-]/g,"");
const projectLink=p=>`<a href="${path(p.repo)}">${e(p.name)}</a>`;
const rank=p=>featured.includes(p.repo)?featured.indexOf(p.repo):featured.length;
const rev=p=>`<a class="ob-rev" href="${github+p.repo}/tree/${p.rev}">${p.rev.slice(0,8)} ↗</a>`;
const evidence=(r,label)=>r&&/^https:\/\/github\.com\/[a-z0-9_.-]+\/[a-z0-9_.-]+\/blob\/[0-9a-f]{40}\//i.test(r.url)?
  `<a href="${e(r.url)}">${e(label||r.name)} ↗</a>`:"";
const asset=(file)=>/^(all|objects|gaps)\/[a-f0-9]{64}\.json$/.test(file)?base+file:"";
async function read(url,signal){
  if(!url)throw Error("No asset");
  const r=await fetch(url,{signal:AbortSignal.any([signal,AbortSignal.timeout(90000)]),cache:url.includes("/index.json")||url.endsWith("work.json")?"no-store":"default"});
  if(!r.ok)throw Error("Feed unavailable");
  return r.json();
}

export function validateIndex(d){
  const seen=new Set();
  if(!Number.isFinite(Date.parse(d.updated))||!Array.isArray(d.projects)||!d.projects.length||d.projects.length!==d.totals.projects)throw Error("Invalid scan");
  for(const p of d.projects){
    if(!/^[\w-]+\/[\w.-]+$/.test(p.repo)||!/^[a-f0-9]{40}$/.test(p.rev)||seen.has(p.repo)||
       ![p.files,p.bodies,p.placeholders,p.gaps,p.covered,p.overlaps,p.axioms,p.unknown].every(n=>Number.isSafeInteger(n)&&n>=0)||
       p.gaps+p.covered!==p.placeholders)throw Error("Invalid project");
    seen.add(p.repo);
  }
  for(const key of ["bodies","files","placeholders","covered","gaps"]){
    if(d.projects.reduce((n,p)=>n+p[key],0)!==d.totals[key])throw Error("Inconsistent counts");
  }
  return d;
}

function menu(tab){
  return `<div class="ob-tabs"><div class="shell" role="navigation" aria-label="Observatory">${tabs.map(([id,label])=>`<a href="#desk/${id}" ${tab===id?'aria-current="page"':""}>${label}</a>`).join("")}</div></div>`;
}

function intro(d,live){
  const t=d.totals, overdue=Date.now()-Date.parse(d.updated)>21600000;
  const list=d.projects.slice().sort((a,b)=>a.repo.localeCompare(b.repo));
  return `<div class="ob-heading"><div class="shell ob-intro"><div>
    <div class="em-eyebrow">Lean economics observatory</div>
    <h1>Economics <em>in Lean.</em></h1>
    <p>Track projects, search theorems and compare new work across econometrics, game theory and economic theory.</p>
    <div class="ob-stamp"><span class="ob-dot ${!live||overdue?"ob-warn":""}"></span>${!live?"Saved scan":overdue?"Refresh overdue":"Last scan"} &nbsp; ${date(d.updated)} · 5h cycle</div>
    </div><div class="ob-plot">
    <div class="ob-plot-title"><span>${num(t.projects)} repositories</span> <small>One square per project</small></div>
    <div class="ob-tiles">${list.map(p=>`<a tabindex="-1" href="${path(p.repo)}" aria-label="${e(p.name)}" title="${e(p.repo)} · ${num(p.bodies)} bodies" class="level${Math.min(4,Math.floor(Math.log10(p.bodies+1)))}"></a>`).join("")}</div>
    <div class="ob-key">Fewer bodies <i></i><i class="level1"></i><i class="level2"></i><i class="level3"></i><i class="level4"></i> More</div>
    </div></div></div>
    <div class="shell ob-counts">${[["Bodies in source",t.bodies,"theorems"],["Statement groups",t.distinct,"theorems"],["Placeholders",t.placeholders,"gaps"],["With a matching body",t.covered,"gaps"],["Possible gaps",t.gaps,"gaps"]].map(([label,n,id])=>`<a href="#desk/${id}"><span>${num(n)}</span>${label}</a>`).join("")}</div>`;
}

function pager(el,total,page,setPage){
  const size=20,from=page*size;
  el.querySelector(".ob-pages").innerHTML=`<span role="status">${total?num(from+1)+"–"+num(Math.min(total,from+size))+" of "+num(total):"No matches"}</span>
    <button type="button" data-previous ${!page?"disabled":""}>← Previous</button><button type="button" data-next ${from+size>=total?"disabled":""}>Next →</button>`;
  for(const [attr,step] of [["previous",-1],["next",1]])el.querySelector("[data-"+attr+"]").onclick=()=>{
    setPage(page+step);
    el.scrollIntoView({block:"start"});
  };
}
function explore(el,placeholder,choices,getRows,render){
  el.innerHTML=`<div class="ob-tools"><input aria-label="${placeholder}" type="search" placeholder="${placeholder}" maxlength="160">
    <select aria-label="View options">${choices.map(([v,l])=>`<option value="${v}">${l}</option>`).join("")}</select></div>
    <div class="ob-rows"></div><div class="ob-pages"></div>`;
  const input=el.querySelector("input"),sel=el.querySelector("select");
  let matches,timer;
  function show(page){
    el.querySelector(".ob-rows").innerHTML=matches.length?render(matches.slice(page*20,page*20+20)):"<p>No matches. Try a shorter search or change the filter.</p>";
    pager(el,matches.length,page,show);
  }
  function update(){
    matches=getRows(searchText(input.value.trim()),sel.value);
    show(0);
  }
  input.oninput=()=>{clearTimeout(timer);timer=setTimeout(update,130);};
  sel.onchange=update;
  update();
}
const section=(heading,blurb)=>`<div class="ob-section"><h2>${heading}</h2><p>${blurb}</p></div>`;
const table=(heads,rows)=>`<div class="ob-table"><table><thead><tr>${heads.map(s=>"<th scope='col'>"+s+"</th>").join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
function change(p){
  const c=p.lastChange;
  if(!c||!/^[a-f0-9]{40}$/.test(c.rev))return '<span class="ob-dim">—</span>';
  return `<a title="Compared with ${c.rev.slice(0,8)}" href="${github+p.repo}/compare/${c.rev}...${p.rev}">${delta(c.delta.bodies)} ↗</a>`;
}
function projects(el,d){
  el.innerHTML=section("Project directory","Source counts include unverified work. Select a project to inspect its declarations and latest change.")+'<div class="ob-search"></div>';
  explore(el.lastChild,"Search projects or owners",[["top","Featured first"],["recent","Latest changes"],["largest","Most bodies"],["gap","Most possible gaps"],["name","Name A–Z"],["new","New candidates"]],
    (q,order)=>d.projects.filter(p=>(order!=="new"||!p.tracked)&&searchText(p.repo+" "+p.name).includes(q)).sort((a,b)=>
      (order==="top"?rank(a)-rank(b):order==="recent"?(Date.parse(b.lastChange?.at)||0)-(Date.parse(a.lastChange?.at)||0):order==="largest"?b.bodies-a.bodies:order==="gap"?b.gaps-a.gaps:0)||a.name.localeCompare(b.name)),
    rows=>table(["Repository","Lean files","Bodies","Last change","Placeholders","Possible gaps","Revision"],rows.map(p=>`<tr>
    <td><strong>${projectLink(p)}</strong><small>${e(p.repo)}${!p.tracked?" · Candidate":""}${p.stale?" · Refresh failed":""}</small></td>
    <td>${num(p.files)}</td><td>${num(p.bodies)}</td><td>${change(p)}</td><td>${num(p.placeholders)}</td><td>${num(p.gaps)}</td><td>${rev(p)}</td></tr>`).join("")));
}

function changes(el,d){
  const latest=d.projects.filter(p=>p.lastChange).sort((a,b)=>Date.parse(b.lastChange.at)-Date.parse(a.lastChange.at));
  el.innerHTML=section("Latest changes","Each project shows its latest observed revision change. The first comparison uses a pinned revision where available. A new repository starts with a baseline.")+
    (latest.map(p=>`<div class="ob-entry"><div>${projectLink(p)} · ${rev(p)}<small>${date(p.lastChange.at)}</small></div>
    <div>${change(p)} bodies · ${delta(p.lastChange.delta.files)} files · ${delta(p.lastChange.delta.placeholders)} placeholders</div></div>`).join("")||"<p>No revisions changed since the baseline.</p>")+
    section("Scan history","The latest 34 scans show how the index is changing. Adding a repository can increase the counts without any new proofs.")+
    d.history.slice().reverse().map(h=>`<div class="ob-entry"><div>${date(h.at)}<small>${num(h.projects)} repositories · ${num(h.files)} files</small></div><div>${num(h.bodies)} bodies · ${num(h.gaps)} possible gaps</div></div>`).join("");
}
function project(el,p){
  const c=p.lastChange;
  el.innerHTML=`<a href="#desk">← All projects</a>${section(e(p.name),e(p.repo)+" · "+rev(p)+" · Last checked "+date(p.checked)+(p.stale?" · Latest refresh failed":""))}
    <div class="ob-cards">${[["Lean files",p.files],["Bodies",p.bodies],["Placeholders",p.placeholders],["Possible gaps",p.gaps],["Axioms",p.axioms],["Unclassified",p.unknown]].map(([l,n])=>`<span>${l}<b>${num(n)}</b></span>`).join("")}</div>
    <p>${c?`Last observed revision change on ${date(c.at)} · ${change(p)} bodies · ${delta(c.delta.files)} files · ${delta(c.delta.placeholders)} placeholders.`:p.previous?"No revision change since the previous scan.":"First scan. Changes will appear after the next revision."}</p>
    <p>${num(p.covered)} ${p.covered===1?"placeholder has":"placeholders have"} a possible solution in the index. ${num(p.overlaps)} ${p.overlaps===1?"declaration shares":"declarations share"} a statement fingerprint with another entry.</p>`;
}
function declarations(el,d,scope,data){
  const records=[],freq=new Map();
  const projects=new Map(d.projects.map(p=>[p.repo,p]));
  for(const [repo,item] of Object.entries(data)){
    const p=projects.get(repo);
    if(!p||p.rev!==item.rev)throw Error("Inventory revision mismatch");
    const fileSearch=item.files.map(f=>searchText(f+" "+p.repo+" "+p.name));
    for(const row of item.entries){
      const k=row[4];
      records.push({p,row,file:item.files[row[1]],fileSearch});
      if(k)freq.set(k,(freq.get(k)||0)+1);
    }
  }
  el.innerHTML=section(scope?"Declarations":"Theorem inventory",scope?"Search this revision by name or file. Repeats here are local to this project.":"Search all revisions in the current scan by declaration, repository, file or statement fingerprint. Filter repeated statements to compare the sources.");
  el.insertAdjacentHTML("beforeend",'<div class="ob-search"></div>');
  explore(el.lastChild,"Search declarations or files",[["","All declarations"],["body","Bodies"],["repeat","Repeated statements"],["placeholder","Placeholders"],["axiom","Axioms"],["unknown","Unclassified"]],
    (q,kind)=>records.filter(({p,row:[n,i,l,state,k],fileSearch})=>(!kind||kind===state||(kind==="repeat"&&freq.get(k)>1))&&
      (!q||k===q||fileSearch[i].includes(q)||searchText(n).includes(q)) ),
    rows=>rows.map(({p,row:[n,i,l,state,k],file})=>{
      const url=github+p.repo+"/blob/"+p.rev+"/"+file.split("/").map(encodeURIComponent).join("/")+"#L"+Number(l);
      return `<div class="ob-entry"><div><a href="${e(url)}">${e(n)} ↗</a><small>${projectLink(p)} · ${e(file)}#L${Number(l)}</small></div><div>${e(state)}${freq.get(k)>1?` <button type="button" data-key="${e(k)}">Compare ${freq.get(k)}</button>`:""}</div></div>`;
    }).join(""));
  el.onclick=ev=>{
    const k=ev.target.dataset.key;
    if(!k)return;
    const input=el.querySelector("input");
    input.value=k;input.oninput();input.focus();
  };
}

function review(el,d,items){
  const flags=new Map(d.flags.map(f=>[f.source.url,f]));
  el.innerHTML=section("Gap review",`${num(d.totals.gaps)} placeholders lack a matching body. They represent ${num(d.totals.gapGroups)} normalized statements. Some may be exercises, refuted claims or results expressed with other definitions.`)+
    `<p>${num(d.totals.covered)} placeholders have a possible match. Only reviewed targets can enter the <a href="#desk/worker">Bedrock queue</a>.</p><div class="ob-search"></div>`;
  explore(el.lastChild,"Search gaps or projects",[["all","All placeholders"],["gap","No matching body"],["match","With matching body"],["review","Review notes"]],
    (q,v)=>items.filter(g=>(v==="all"||(v==="review"?flags.has(g.url):v==="match"?g.match:!g.match))&&searchText(g.repo+" "+g.name).includes(q)).sort((a,b)=>Number(flags.has(b.url))-Number(flags.has(a.url))||Number(!!a.match)-Number(!!b.match)),
    rows=>rows.map(g=>{
      const note=flags.get(g.url);
      return `<div class="ob-entry"><div>${evidence(g)}<small>${e(g.repo)}</small></div>
      <div>${note?e(note.reason):g.match?"Possible match":"No matching body"}<small>${evidence(g.match||note?.match)}</small></div></div>`;
    }).join(""));
}

function work(el,report,d,progress,audit){
  const stale=Date.now()-Date.parse(report.updated)>30*60000;
  el.innerHTML=section("Bedrock proof search","Claude Sonnet 4.6 proposes tactics. Lean checks each proof and its axioms before the worker saves it as an example. A subgoal proves only the displayed claim and does not close the upstream question.")+
    `<p><b>${stale?"Update overdue":e(report.phase)}</b> · ${date(report.updated)} · <a href="${base}work.json">Worker record ↗</a></p>
    <div class="ob-cards"><span>Gap proofs<b>${num(report.verified)} / ${report.goals.length}</b></span><span>Gap calls<b>${num(report.calls)}</b></span><span>Examples retrieved<b>${num(report.examplesRetrieved)}</b></span>
    ${progress?`<span>Syllabus<b><a href="#desk/syllabus">${num(progress.verified)} / ${num(progress.total)}</a></b></span>`:""}</div>
    <p>${audit?e(audit.summary):""}</p>
    ${report.goals.map(g=>`<details class="ob-task"><summary>${e(g.title)}<b>${g.proof?"Lean checked":e(g.status)}</b></summary>
      <p>${e(g.kind)} · ${num(g.attempts)} attempts · ${evidence(g.source)} ${evidence(g.match)}</p><pre>${e(g.statement)}${g.proof?" := by\n  "+e(g.proof).replaceAll("\n","\n  "):""}</pre>
      ${g.proof?`<small>Axioms used · ${g.axioms.map(e).join(", ")||"none"}</small>`:""}</details>`).join("")}
    <p>Reviewed against the scan of ${date(report.scan)}. The worker waits for a fresh index when it is over six hours old or a tracked repository is stale.</p>`;
}
function footer(d){
  const t=d.totals,stale=d.projects.filter(p=>p.stale).map(p=>p.repo);
  const pending=d.projects.filter(p=>!p.tracked).length;
  return `<div class="shell ob-foot"><div><h3>How to read the counts</h3>
    <p>Across ${num(t.files)} Lean files we found ${num(t.withBody)} distinct statement fingerprints with bodies. ${num(t.repeated)} fingerprints occur more than once. The scanner also lists ${num(t.axioms)} axioms and ${num(t.unknown)} unclassified declarations.</p>
    <p>Source scans look for theorem and lemma bodies, including those with <code>sorry</code> or <code>admit</code>. Matches ignore formatting and some binder names. Different contexts can produce false matches. Only <a href="#desk/syllabus">EconSolve’s syllabus</a> and the <a href="#desk/worker">worker’s checked results</a> have been replayed here.</p></div>
    <div><h3>Coverage</h3><p>The index follows public GitHub repositories, including related mathematical libraries. New search candidates are included and labeled. Private and undiscovered work may be missing.</p>
    <p>${num(d.projects.length-pending)} registered · ${num(pending)} candidates · ${stale.length} stale · ${d.unavailable.length} unavailable</p>
    ${stale.length?`<p>Last known revisions · ${stale.map(e).join(", ")}</p>`:""}
    ${d.unavailable.length?`<p>Unavailable or oversized · ${d.unavailable.map(e).join(", ")}</p>`:""}
    ${d.partial.length?`<p>Incomplete searches · ${d.partial.map(e).join(", ")}</p>`:""}
    <p><a href="${base}index.json">Scan data ↗</a> · <a href="${method}">Methods ↗</a> · <a href="${github}econman-aristotle/matheconlib-ai-lab/issues/new">Suggest a project ↗</a></p></div></div>`;
}

export function mountObservatory(el,tab,programme){
  if(programme){el.innerHTML=menu(tab);return ()=>{};}
  const ctrl=new AbortController(), get=url=>read(url,ctrl.signal);
  let state,busy=false;
  el.innerHTML=menu(tab)+'<div class="shell subpage" role="status">Loading the latest scan…</div>';
  async function update(){
    if(busy||ctrl.signal.aborted)return;
    busy=true;
    try{
      let d,live=true;
      try{d=validateIndex(await get(base+"index.json"));}
      catch{
        live=false;
        d=state?.d||validateIndex(await get("./baseline.json"));
      }
      if(ctrl.signal.aborted)return;
      if(state&&state.d.updated===d.updated&&state.live===live&&tab!=="worker"){
        const stamp=el.querySelector(".ob-stamp");
        if(stamp&&Date.now()-Date.parse(d.updated)>21600000)stamp.textContent="Refresh overdue · "+date(d.updated);
        return;
      }
      const open=[...el.querySelectorAll(".ob-task")].map(t=>t.open);
      const pane=document.createElement("div");
      pane.className="shell ob-pane";
      const selected=tab==="project"?"projects":tabs.some(([id])=>id===tab)?tab:"projects";
      let workerData;
      if(tab==="worker"){
        const [w,p,a]=await Promise.allSettled([get(base+"work.json"),get(cdn+"progress.json"),get(cdn+"audit.json")]);
        if(w.status==="fulfilled")workerData=[w.value,d,p.value,a.value];
        else if(state)return;
        if(ctrl.signal.aborted)return;
      }
      el.innerHTML=(tab&&!["projects"].includes(tab)?"":intro(d,live))+menu(selected);
      el.append(pane);
      if(tab&&tab!=="projects"){
        pane.innerHTML=`<div class="ob-stamp">${!live?"Saved scan":Date.now()-Date.parse(d.updated)>21600000?"Refresh overdue":"Source scan"} · ${date(d.updated)}</div>`;
      }
      el.insertAdjacentHTML("beforeend",footer(d));
      const slot=document.createElement("div");pane.append(slot);
      state={d,live};
      if(tab==="worker"){
        if(!workerData)throw Error("Unavailable");
        work(slot,...workerData);
        slot.querySelectorAll(".ob-task").forEach((t,i)=>t.open=!!open[i]);
      }else if(tab==="changes"){
        changes(slot,d);
      }else if(tab==="gaps"){
        slot.innerHTML='<p role="status">Checking possible matches…</p>';
        review(slot,d,await get(asset(d.gaps)));
      }else if(tab==="project"||tab==="theorems"){
        const p=tab==="project"&&d.projects.find(r=>path(r.repo)===location.hash);
        if(tab==="project"&&!p){slot.innerHTML='<p>Project not found. <a href="#desk">Go to all projects</a></p>';return;}
        if(p)project(slot,p);
        const sub=document.createElement("div");slot.append(sub);
        sub.innerHTML=`<p role="status">Opening ${p?e(p.name):"the cross-project inventory"}…</p>`;
        try{
          const data=await get(asset(p?p.inventory:d.inventory));
          if(!ctrl.signal.aborted)declarations(sub,d,p,p?{[p.repo]:data}:data);
        }catch{
          sub.innerHTML='<p>Declaration data is unavailable. <a href="#desk">Return to the project directory</a>.</p>';
          state=null;
        }
      }else projects(slot,d);
    }catch{
      if(!ctrl.signal.aborted){
        el.innerHTML=menu(tab)+'<div class="shell subpage">This feed is temporarily unavailable. <a href="#desk">Project directory</a> · <a href="#desk/syllabus">Verified syllabus</a></div>';
        state=null;
      }
    }finally{busy=false;}
  }
  void update();
  const timer=setInterval(()=>{if(!document.hidden)void update();},120000);
  return ()=>{clearInterval(timer);ctrl.abort();};
}
