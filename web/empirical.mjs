import {mountObservatory} from "./observatory.mjs";
import {esc as e} from "./model.mjs";
const feed = "https://d4qjn87f9wfwb.cloudfront.net/";
const repo = "https://github.com/econman-aristotle/matheconlib-ai-lab";
const stamp = s => new Date(s).toISOString().slice(0,16).replace("T"," ")+" UTC";

export function validateProgress(data, syllabus, digest) {
  const ids = new Set(syllabus.topics.flatMap(t=>t.goals.map(g=>g.id)));
  if (data.digest !== digest || data.version !== syllabus.version || data.total !== ids.size ||
      !Array.isArray(data.proofs) || data.proofs.length !== data.verified ||
      !Number.isFinite(Date.parse(data.updated)) || !Number.isFinite(Date.parse(data.lastReplay)) ||
      !data.proofs.every(p=>ids.delete(p.id) && typeof p.proof==="string" && p.proof.trim() &&
        Array.isArray(p.axioms) && p.axioms.every(a=>["propext","Classical.choice","Quot.sound"].includes(a))))
    throw Error("Incompatible verification record");
  return data;
}

async function read(url){
  const res = await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(12000)});
  if (!res.ok) throw Error("Unavailable");
  return res.json();
}

function sourceList(sources) {
  return sources.map(s=>{
    const base="https://github.com/"+s.repo;
    return `<article><div><strong><a href="${base}/tree/${s.rev}">${e(s.name)} →</a></strong>
    ${s.paper?`<a class="em-paper" href="${s.paper}">Read paper</a>`:""}<p>${e(s.scope)}</p></div>
    <div><small>${s.leanFiles.toLocaleString("en-US")} Lean files · ${s.rev.slice(0,8)}</small>
    ${s.examples.map(x=>`<a href="${base}/blob/${s.rev}/${encodeURI(x.path)}">${e(x.path)}</a>`).join("")}</div></article>`;
  }).join("");
}

function render(el, syllabus, sources, data, online, audit, keep) {
  const proofs=new Map(data.proofs.map(p=>[p.id,p]));
  const total=data.total, count=proofs.size;
  const complete=count===total && data.phase==="complete";
  const stale=Date.now()-Date.parse(data.updated)>30*60000 && !complete;
  const status=!online?"Launch snapshot":complete?"Syllabus verified":stale?"Update overdue":
    data.phase==="searching"?"Proof search active":data.phase==="rechecking"?"Final replay":e(data.phase);
  const bars=syllabus.topics.map(t=>t.goals.filter(g=>proofs.has(g.id)).length);
  const selected=keep?.selected||"all", hash=location.hash.split("/")[1];
  const report=audit?.digest===data.digest && Number.isFinite(Date.parse(audit.at)) &&
    typeof audit.summary==="string" && audit.summary.length<600 ? audit:null;
  el.innerHTML=`
    <div class="em-hero"><div class="shell em-pair">
      <section><div class="em-eyebrow">EconSolve &nbsp; / &nbsp; Research programme &nbsp; 01</div>
      <h1>Empirical economics<br><em>in Lean.</em></h1>
      <p>Follow each econometric claim from its assumptions to a machine-checked proof. Explore identification, estimation and policy evaluation, then check results against Census estimates.</p>
      <div class="em-jump"><a href="#desk/syllabus">Explore the syllabus ↓</a><a href="#desk/sources">${sources.length} pinned sources →</a></div></section>
      <aside aria-label="Syllabus progress">
        <div class="em-eyebrow">Verified proofs &nbsp; / &nbsp; v${e(syllabus.version)}</div>
        <div class="em-count">${count}<span> / ${total}</span> <b>${(count*100/total).toFixed(1)}%</b></div>
        <div class="em-grid" aria-hidden="true">${syllabus.topics.map(t=>t.goals.map(g=>`<i class="${proofs.has(g.id)?"checked":""}"></i>`).join("")).join("")}</div>
        <div class="em-caption"><strong>${status}</strong><time>${stamp(data.updated)}</time></div>
        <small>Each square is one goal in this syllabus. Version 1 contributed 64 checked proofs.</small>
      </aside>
    </div></div>
    <div class="shell">
      <section class="em-log"><div><div class="em-eyebrow">Verification log</div>
        <p>${report?e(report.summary):"Each proof must compile against the original statement and pass an axiom check. The worker retrieves successful proofs as examples for later goals."}</p>
        <small>${report?"Audit published "+stamp(report.at)+" · ":""}Five-hour audit cycle · Last full replay ${stamp(data.lastReplay)}</small></div>
        <div class="em-stats"><strong>${data.skills} proof patterns</strong><small>Amazon Bedrock · Claude Sonnet 4.6</small><small>${data.calls} worker calls · ${data.examplesRetrieved} examples retrieved</small>
        <a href="${online?feed+"progress.json":"./launch.json"}">Proof record →</a>
        <a href="${repo}/tree/main/empirical">Methods →</a></div>
      </section>
      <section id="em-syllabus">
      <div class="em-heading"><div><div class="em-eyebrow">01 / Proof library</div><h2>Econometrics syllabus</h2></div>
        <select aria-label="Filter proof status"><option value="all">All ${total} goals</option><option value="verified">${count} verified</option><option value="open">${total-count} open</option></select>
      </div>
      <div class="em-topics">${syllabus.topics.map((t,i)=>`
        <details class="em-topic" data-id="topic-${i}">
        <summary><span>${String(i+1).padStart(2,"0")}</span><strong>${e(t.title)}</strong><span class="em-bar"><i style="width:${100*bars[i]/t.goals.length}%"></i></span><span>${bars[i]} / ${t.goals.length}</span></summary>
        <div class="em-body"><p>${e(t.aims)}</p><div class="em-refs">${t.sources.map(r=>{
          const s=sources.find(s=>s.repo===r);return `<a href="https://github.com/${r}/tree/${s.rev}">${e(s.name)} →</a>`;
        }).join("")}</div>
        ${t.title.startsWith('Empirical lab')?`<p>Tracts ${syllabus.data.tracts.join(" and ")} · ${syllabus.data.tables.join(", ")} · <a href="${syllabus.data.url}">Source estimates</a> · <a href="#atlas">Census Atlas</a></p>`:""}
        ${t.goals.map(g=>{
          const p=proofs.get(g.id), state=p?"verified":"open";
          return `<details class="em-goal" data-id="${g.id}" data-state="${state}"><summary>${e(g.title)}<b>${p?"Verified":"Open"}</b></summary>
            <pre>theorem econ_${g.id} : ${e(g.statement)}${p?" := by\n  "+e(p.proof).replaceAll("\n","\n  "):""}</pre>
            <small>${p?e(p.origin)+" · Axioms used — "+(p.axioms.map(e).join(", ")||"none"):(data.attempts[g.id]||0)+" attempts · Awaiting a checked proof"}</small></details>`;
        }).join("")}</div></details>`).join("")}</div>
        <p class="em-note"><a href="${repo}/blob/main/empirical/Version1.lean">Version 1 · 64 proofs</a> · Explore the <a href="#catalogue">original proof catalogue</a> and <a href="#research">broader research map</a>. Their credits are tracked separately.</p>
      </section>
      <section id="em-sources"><div class="em-heading"><div><div class="em-eyebrow">02 / Related work</div><h2>Reading list at pinned revisions</h2></div>
      <a href="./sources.json">Download index ↓</a></div>
      <p>These pinned projects inform the syllabus and proof search. File counts describe their source trees. Only proofs checked here contribute to the total above.</p>
      <div class="em-list">${sourceList(sources)}</div></section>
    </div>`;
  const select=el.querySelector("select");
  select.value=selected;
  select.onchange=()=>{
    el.querySelectorAll(".em-topic").forEach(t=>{
      for(const g of t.querySelectorAll(".em-goal")) g.hidden=select.value!=="all" && select.value!==g.dataset.state;
      t.hidden=!t.querySelector(".em-goal:not([hidden])");
    });
  };
  select.onchange();
  if(keep){
    for(const d of el.querySelectorAll("details"))d.open=keep.open.includes(d.dataset.id);
  }else if(hash==="sources") el.querySelector("#em-"+hash).scrollIntoView();
}

export function mountEmpirical(root) {
  const tab=location.hash.split("/")[1];
  const programme=["sources","syllabus"].includes(tab);
  root.innerHTML='<div id="observatory"></div><div id="programme"></div>';
  const leave=mountObservatory(root.firstElementChild,tab,programme);
  if(!programme)return leave;
  const el=root.lastElementChild;
  let stopped=false, busy=false, last;
  const base=Promise.all(["./syllabus.json","./sources.json","./launch.json"].map(read));
  async function update(){
    if(stopped||busy)return;
    busy=true;
    try{
      const [syllabus,sources,snapshot]=await base;
      if(stopped)return;
      if(!last){
        last=validateProgress(snapshot,syllabus,snapshot.digest);
        render(el,syllabus,sources,last,false,null);
      }
      const [status,audit]=await Promise.allSettled([read(feed+"progress.json"),read(feed+"audit.json")]);
      if(stopped)return;
      let live=false;
      if(status.status==="fulfilled"){
        const current=validateProgress(status.value,syllabus,snapshot.digest);
        if(Date.parse(current.updated)>=Date.parse(last.updated)){last=current;live=true;}
      }
      const keep={selected:el.querySelector("select").value,open:[...el.querySelectorAll("details[open]")].map(d=>d.dataset.id)};
      render(el,syllabus,sources,last,live||last.phase!=="snapshot",audit.value,keep);
      if(!live && last.phase!=="snapshot")el.querySelector(".em-caption strong").textContent="Last saved result";
    }catch{
      if(!stopped && !last)el.innerHTML='<p class="shell subpage">The syllabus could not load. <a href="./syllabus.json">Open the source file</a>.</p>';
    }finally{busy=false;}
  }
  void update();
  const timer=setInterval(()=>{if(!document.hidden)void update();},120000);
  return ()=>{stopped=true;clearInterval(timer);leave();};
}
