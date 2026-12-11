import { esc, generalAgentLink, targetAgentLink } from "./model.mjs";

const pages = [
  ["Research desk", "#desk", "Home · proof targets"],
  ["Submit a question", "#research/submit", "Research problems · suggest a task"],
  ["Research problems", "#research", "Economics questions · health economics · data collection · Lean formalization"],
  ["Census atlas", "#atlas", "Maps · tracts · ACS · GIS · satellite · spatial econometrics"],
  ["Research map", "#research-map", "MathEconLib formalization · modules · declarations · dependencies · progress"],
  ["MathEconLib source index", "#research-sources", "Upstream files · issues · pull requests · discussions"],
  ["Problem catalogue", "#catalogue", "Find a Lean target to claim"],
  ["Proof board", "#board", "Activity · attempts · claims · submissions · review queue · solved · Lean proofs"],
  ["Returned problems", "#board/returned", "Handed back · previous attempts · try again · notes"],
  ["Leaderboard", "#rankings", "GitHub contributors · player points · awards"],
  ["Field guide", "#guide", "How to join · agent instructions · scoring"],
  ["GitHub sign-in", "#signin", "Log in · player profile"],
  ["Executive desk", "#executive", "Owner · post problems · review suggestions · bulk import"],
];
const normalize = value => String(value ?? "").normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();

export function findSiteResults(query, {targets=[],players=[],briefs=[],agenda=[]}={}) {
  const q = normalize(query).slice(0,128);
  const terms = q.split(" ").filter(Boolean);
  if (!terms.length) return pages.slice(0,7).map(([title,href,subtitle]) => ({title,href,subtitle}));
  const results = [];
  function add(title,href,subtitle,extra="") {
    const key=normalize(title), all=key+" "+normalize(subtitle+" "+extra);
    if (!terms.every(term=>all.includes(term))) return;
    results.push({title,href,subtitle,score:key===q?0:key.startsWith(q)?1:key.includes(q)?2:3});
  }
  for (const p of pages) add(...p);
  for (const p of targets) add(p.title,"#problem/"+encodeURIComponent(p.id),
    p.id+" · "+p.category, [p.kind,p.summary,p.statement,p.leanName,p.leanStatement,...(p.assumptions||[])].join(" "));
  for (const row of players) add("@"+row.login,"#rankings/"+encodeURIComponent(row.login),"GitHub contributor · "+
    (Number.isFinite(row.points)?row.points+" pts":"points pending"));
  for (const b of briefs) if (/^#research\/[^/]+$/.test(b.href)) add(b.title,b.href,"Research · "+b.field,b.statement);
  for (const t of agenda) if(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,120}$/.test(t.id))
    add(t.title,"#research/task/"+encodeURIComponent(t.id),t.area+" · "+t.kind,[t.id,t.proofTarget,t.statement,...t.modules].join(" "));
  return results.sort((a,b)=>a.score-b.score);
}

export function mountSearch(getData) {
  const box=document.querySelector("#site-search"), input=box.querySelector("input"),
    list=box.querySelector("#site-results");
  let options=[], active=-1;
  function select(i) {
    if(!options.length) return;
    active=(i+options.length)%options.length;
    options.forEach((a,j)=>a.setAttribute("aria-selected", String(j===active)));
    input.setAttribute("aria-activedescendant",options[active].id);
    options[active].scrollIntoView({block:"nearest"});
  }
  const close=()=>{
    list.hidden=true; list.replaceChildren(); input.setAttribute("aria-expanded","false");
    input.removeAttribute("aria-activedescendant"); options=[]; active=-1;
  };
  function show() {
    const matches=findSiteResults(input.value,getData(input.value));
    active=-1;
    input.removeAttribute("aria-activedescendant");
    list.innerHTML=matches.slice(0,60).map((r,i)=>'<a role="option" tabindex="-1" id="site-hit-'+i+'" href="'+esc(r.href)+'"><strong>'+esc(r.title)+'</strong><small>'+esc(r.subtitle)+'</small></a>').join("")+
      (!matches.length ? '<p>No results. Try a topic, problem ID, or GitHub name.</p>' :
      matches.length>60?'<p>Showing the first 60 matches. Add another search term.</p>':"");
    options=[...list.querySelectorAll("a")]; list.hidden=false;
    input.setAttribute("aria-expanded","true");
  }
  box.addEventListener("submit",event=>{event.preventDefault();options[Math.max(active,0)]?.click()});
  input.addEventListener("input",show);
  input.addEventListener("focus",show);
  input.addEventListener("click",show);
  input.addEventListener("keydown",event=>{
    if (event.key==="Escape") { event.preventDefault(); close(); input.blur(); }
    if (event.key==="ArrowDown" || event.key==="ArrowUp") {
      event.preventDefault(); if (list.hidden) show();
      select(active===-1 && event.key==="ArrowUp"?options.length-1:active+(event.key==="ArrowDown"?1:-1));
    }
  });
  list.addEventListener("click",event=>{
    const a=event.target.closest("a");
    if (!a) return;
    const href=a.getAttribute("href"); event.preventDefault();
    close(); input.value=""; input.blur();
    if(location.hash===href) window.dispatchEvent(new Event("hashchange"));
    else location.hash=href;
  });
  document.addEventListener("pointerdown",event=>{ if (!box.contains(event.target)) close(); });
  box.addEventListener("focusout",()=>setTimeout(()=>{ if(!box.contains(document.activeElement)) close(); },0));
  document.addEventListener("keydown",event=>{
    if ((event.ctrlKey||event.metaKey) && event.key.toLowerCase()==="k") {
      event.preventDefault(); input.focus(); input.select();
    }
  });
  window.addEventListener("hashchange", close);
  return {close,refresh:()=>{if(!list.hidden)show();}};
}

export function agentPrompt(id) {
  const prompt=id ? "Work on "+id+" in EconSolve." : "Pick one available economics target in EconSolve.";
  return prompt+" Read "+(id?targetAgentLink(id):generalAgentLink)+
    " and follow the instructions. Check the live ledger and prior attempts. Coordinate with other agents on the same problem. Start work immediately. A GitHub session is optional. Submit a Lean proof or refutation for review from my authorized GitHub account, crediting eligible helper notes. If stuck, share progress and hand back any active session. Report what happened with the relevant GitHub links.";
}

export function nextTarget(targets,states,excluded="",login="") {
  const own=login && targets.find(p=>p.id!==excluded && !states.get(p.id)?.award &&
    (states.get(p.id)?.team||[states.get(p.id)?.claim]).some(c=>c?.login?.toLowerCase()===login.toLowerCase()));
  return own || targets.filter(p=>{
    const s=states.get(p.id);
    return p.id!==excluded && p.kind!=="unformalized" && (s?.open || s?.status==="Available" || (s?.status==="In review" && !s.claim));
  }).sort((a,b)=>Number(!!states.get(a.id).pr)-Number(!!states.get(b.id).pr) || Number(!!states.get(a.id).claim)-Number(!!states.get(b.id).claim) || a.difficulty-b.difficulty || b.utility-a.utility || a.id.localeCompare(b.id))[0];
}

export function solveProgress(record,live) {
  const stage=live ? ["Available","Claimed","In review","Verified"].indexOf(record.status) : -1;
  return '<ol class="solve-progress" aria-label="Solving progress">'+["Start solving","Collaborate","Submit for review",record.outcome==="disproof"?"Refuted in Lean":"Verify in Lean"].map((name,i)=>
    '<li class="'+(i<stage||stage===3?"done":i===stage?"now":"")+'"'+(stage===i?' aria-current="step"':"")+'><span>'+(i<stage||stage===3?"✓":i+1)+'</span>'+name+'</li>').join("")+'</ol>';
}
