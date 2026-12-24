import { mountEmpirical } from "./empirical.mjs";
import { mountRegionalProject } from "./regional-project.mjs";
let leaveEmpirical;
import "./calculator.mjs";
import { boardRecords, boardView, belongs, durations, handbackForm, proofLink, remaining, returnText, teamPanel } from "./board.mjs";
import {mountConstruction} from "./construction.mjs";
import {addMarketProofs} from "./market-proof.mjs";
import { createIntakeClient, mountIntake, searchPublishedResearch } from "./intake.mjs";
import { mountPlayers, playerRows, contributionLink } from "./players.mjs";
import {bindTaskWork,mountSources,researchEvidence,taskWork} from "./formal-desk.mjs";
import { publicSnapshot } from "./player-snapshot.mjs";
import { pendingReviews, reviewSnapshot } from "./queue.mjs";
import { mountSearch, agentPrompt, agentHandoffButton, nextTarget, solveProgress } from "./discover.mjs";
import { accounts, setupGitHub } from "./identity.mjs";
import { INTAKE_API_URL } from "./runtime-config.mjs";
import { indexCatalog, frozenQuote, settleReductions } from "./reductions.mjs";
import {
  OWNER,
  REPO,
  GH,
  generalAgentLink, targetAgentLink, agentLinkField, copyAgentLink,
  esc as e,
  emptyLedger,
  accepted,
  claimUrl,
  packet,
} from "./model.mjs";
const main = document.querySelector("main"), $ = (s) => document.querySelector(s);
main.addEventListener("click", (event) => {
  const control = event.target.closest("[data-copy-link]");
  if (control) void copyAgentLink(control);
});
const intake = createIntakeClient(INTAKE_API_URL);
let leavePlayers, visiblePlayers = [];
const account = accounts(INTAKE_API_URL, () => {
  const text = account.login ? "@" + account.login : "Sign in with GitHub";
  $("#account span").textContent = text;
  $("#account").setAttribute("aria-label", text);
  if (account.login) $("#account").classList.add("connected");
  else $("#account").classList.remove("connected");
  if ($("#account-page")) account.paint($("#account-page"));
  else if (index && ["rankings","desk","catalogue","problem","board"].includes(current().split("/")[0])
     && !main.querySelector("input:focus,select:focus,textarea:focus")) render(true);
  siteSearch.refresh();
  updateGitHubStatus();
});
function updateGitHubStatus(){
  const setup=$("[data-setup-github]");
  if(setup && account.oauth) {
    setup.disabled=true;setup.textContent="GitHub sign-in connected";setup.style.cursor="default";
  }
}
let market=null;
const playerData = () => ({market, ledger, queue, ledgerOK, joined:account.joined,
  snapshot:reviews ?? publicSnapshot, refreshSnapshot:refreshReviews});
const siteSearch = mountSearch(query=>({
  agenda:formalAgenda?.tasks??[],
  targets:index?[...index.targets.values()]:[],
  players: [...new Map([...visiblePlayers,...playerRows(playerData())].map(row=>[row.login.toLowerCase(),row])).values()],
  briefs:searchPublishedResearch(query,intake)
}));
main.addEventListener("click",async event=>{
  const setup=event.target.closest("[data-setup-github]");
  if(setup) {event.preventDefault();await setupGitHub(setup,intake);return;}
  const copy=event.target.closest("[data-handoff]");
  if(!copy) return;
  const publisher=copy.dataset.proofPublisher;
  if(publisher && publisher!==account.login) {
    $("#announce").textContent="GitHub sign-in changed. Refresh the page before copying these instructions.";
    return;
  }
  const prompt=agentPrompt(copy.dataset.handoff,publisher);
  const label=copy.dataset.handoffLabel ??=copy.textContent;
  try {
    await navigator.clipboard.writeText(prompt);
    copy.parentElement.querySelector("textarea[aria-label='Agent instructions']")?.remove();
    copy.textContent=label+" ✓";
    $("#announce").textContent="Agent instructions copied.";
  } catch {
    let field=copy.parentElement.querySelector("textarea");
    if(!field) {field=document.createElement("textarea");field.readOnly=true;field.setAttribute("aria-label","Agent instructions");copy.after(field);}
    field.value=prompt;field.focus();field.select();
    $("#announce").textContent="Agent instructions selected. Copy and paste them into your agent.";
  }
});
let leaveIntake;
let leaveAtlas;
let leaveConstruction;
let formalAgenda=null, agendaRequest=null, inventoryRequest=null, leaveMap=null, refreshMapView=null;
function loadAgenda(){
  if(!agendaRequest)agendaRequest=json("./formal-tasks.json").then(x=>{
    if(x.version!==1||!Array.isArray(x.tasks))throw Error("Invalid formal research agenda");
    formalAgenda=x;siteSearch.refresh();return x;
  }).catch(err=>{agendaRequest=null;throw err});
  return agendaRequest;
}
function loadInventory(){
  if(!inventoryRequest)inventoryRequest=json("./formal-inventory.json").catch(err=>{inventoryRequest=null;throw err});
  return inventoryRequest;
}
$("#site-query").addEventListener("focus",()=>void loadAgenda().catch(()=>{}));
function formalState(inventory,agenda){
  return {market,inventory,tasks:agenda.tasks,records:index?activeStates():new Map(),submissions:reviews?.submissions??[],
    ledgerOK,queueOK,asOf:reviews?.asOf,savedReviews:savedReviews||savedLedger,...researchEvidence(reviews)};
}
function mountFormalRoute(slot,id){
  const failure=()=>{if(slot.isConnected){slot.innerHTML='<div class="shell subpage" role="alert"><h2>The research files could not load</h2><p>Your place is saved in this link.</p><button class="button btn-soft">Try again</button></div>';slot.querySelector("button").onclick=()=>mountFormalRoute(slot,id)}};
  Promise.all([loadInventory(),loadAgenda(),import("./formal-map.mjs")]).then(([inventory,agenda,ui])=>{
    if(!slot.isConnected)return;
    const data=()=>formalState(inventory,agenda);
    if(id!==null){
      const task=agenda.tasks.find(t=>t.id===id);
      if(!task){slot.innerHTML=layout(head("Research problems","Problem not found","This ID is not in the current public programme.")+button("#research/map","Browse research problems"));return;}
      const paint=()=>{
        const d=data(),draft=slot.querySelector("[data-fm-report]")?.value;
        slot.innerHTML=ui.formalTaskDetail(task,d)+taskWork(task,d);
        bindTaskWork(slot);
        const field=slot.querySelector("[data-fm-report]");if(field&&draft)field.value=draft;
      };
      paint();document.title=task.title+" · EconSolve";refreshMapView=paint;
    }else{
      leaveMap=ui.mountFormalMap(slot,data());refreshMapView=()=>leaveMap?.update?.(data());
    }
  }).catch(failure);
}
let index = null,
  ledger = emptyLedger(),
  queue = [],
  ledgerOK = false,
  queueOK = false,
  reviews = null,
  reviewRequest = null,
  savedReviews = false,
  savedLedger = false,
  loadedAt = null,
  synced = false,
  loading = false,
  search = "",
  field = "All fields",
  sort = "Catalogue order",
  lastRoute = "";
const activeStates = () => boardRecords([...index.targets.values()], ledger, queue, Date.now(), reviews?.submissions),
  current = () => location.hash.slice(1).split("?")[0] || "desk",
  num = (x) => (Number.isSafeInteger(x) && x > 0 ? x : 0);
const ghIssue = (n) => GH + "/issues/" + num(n),
  ghPr = (n) => GH + "/pull/" + num(n),
  hrefId = (id) => "#problem/" + encodeURIComponent(id);
const button = (url, title, cl = "btn-dark") =>
  '<a class="button ' + cl + '" href="' + e(url) + '">' + e(title) + "</a>";
const label = (s) =>
    '<div class="eyebrow"><span class="rule"></span>' + e(s) + "</div>",
  empty = (t) => '<div class="empty">' + e(t) + "</div>";
const fmtTime = (t) => {
  const d = new Date(t);
  return Number.isFinite(+d)
    ? d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "Time unavailable";
};
const badges = {
  Available: "",
  "In progress": "active",
  "In review": "check",
  Solved: "proved",
  Unknown: "",
  Refuted: "proved",
};
const badge = (s) =>
  '<span class="badge ' + (badges[s] || "") + '"><i></i>' + e(s) + "</span>";
const showStatus = (s) =>
  ledgerOK ? s.award ? s.result : s.pr ? "In review" : s.team.length ? "In progress" : s.result : "Unknown";
const price = p => market?.quotes["proof-"+p.id.toLowerCase()]?.points ?? frozenQuote(p.id,index,ledger);
const notice = () =>
  !synced
    ? '<p class="source-line">Reading the public GitHub ledger…</p>'
    : !ledgerOK
      ? '<div class="notice">The live ledger is unavailable. Status and rankings are paused. <a href="' +
        GH +
        '/tree/lab-ledger/data">Inspect the ledger on GitHub</a> or <button class="retry">retry</button>.</div>'
      : !queueOK || savedReviews || savedLedger || Date.now()-Date.parse(reviews?.asOf)>6*3600000
        ? '<div class="notice" role="status">'+(savedLedger?'Showing the ledger from '+e(fmtTime(loadedAt))+'. ':'')+
          (queueOK?'Showing review records from '+e(fmtTime(reviews.asOf))+'. ':'Review details could not be loaded. ')+
          'Recent changes may be missing. <button class="retry">Refresh</button> or <a href="'+GH+'/pulls">check GitHub</a>.</div>'
        : "";
const crumbs = '<a class="crumb" href="#desk">Research desk /</a>';
const dateLine = () =>
  loadedAt
    ? '<p class="source-line">Ledger checked ' +
      e(fmtTime(loadedAt)) +
      '. <a href="' +
      GH +
      '/blob/lab-ledger/data/ledger.json">View source ledger</a>.'+
      (reviews?' <a href="'+GH+'/blob/lab-ledger/data/reviews.json">Proof reviews</a> updated '+e(fmtTime(reviews.asOf))+'.':'')+'</p>'
    : "";
function graph() {
  return '<figure class="plot" aria-label="Interactive economics model"><div class="plot-inner"><div class="plot-head"><span>CONSUMER CHOICE</span><span>INTERACTIVE</span></div><svg viewBox="0 0 400 202" role="img" aria-label="Budget line tangent to a utility curve at the optimal bundle" id="plot"></svg><div class="plot-foot"><label for="price">Price of X <b id="pval">1.0</b></label><input id="price" type="range" min=".7" max="2" step=".1" value="1" aria-label="Price of good X"></div></div></figure>';
}
function paintPlot() {
  const svg = $("#plot");
  if (!svg) return;
  const p = Number($("#price").value),
    X = (x) => 36 + x * 33,
    Y = (y) => 168 - y * 17,
    xs = 3 / p,
    ys = 3;
  const curve = (k) => {
    const arr = [];
    for (let x = 0.13; x <= 10; x += 0.045) {
      const y = k / x;
      if (y > 8.3 || y < 0) continue;
      arr.push(
        (arr.length ? "L" : "M") + X(x).toFixed(1) + "," + Y(y).toFixed(1),
      );
    }
    return arr.join(" ");
  };
  const grid =
    [0, 2, 4, 6, 8, 10]
      .map((x) => '<path d="M' + X(x) + ' 23V168"/>')
      .join("") +
    [0, 2, 4, 6, 8].map((y) => '<path d="M36 ' + Y(y) + 'H374"/>').join("");
  svg.innerHTML =
    '<g fill="none" stroke="#36554c" stroke-width=".7">' +
    grid +
    '</g><g fill="none" stroke="#9ebcaf" stroke-width="1.2"><path d="M36 19V168H378"/></g><g font-family="monospace" font-size="10" fill="#abc1b4"><text x="10" y="23">y</text><text x="377" y="183">x</text><text x="27" y="182">0</text></g><g fill="none" stroke="#6c9b86" stroke-width="1.3"><path d="' +
    curve(xs * ys * 0.51) +
    '"/><path d="' +
    curve(xs * ys * 1.6) +
    '"/></g><path d="' +
    curve(xs * ys) +
    '" fill="none" stroke="#ceffa4" stroke-width="2.7"/><path d="M36 ' +
    Y(6) +
    "L" +
    X(6 / p) +
    ' 168" stroke="#f2e0a2" stroke-dasharray="5 3" stroke-width="1.6"/><circle cx="' +
    X(xs) +
    '" cy="' +
    Y(ys) +
    '" r="4.6" fill="#d4ffad" stroke="#13332e" stroke-width="2"/><text x="' +
    (X(xs) + 11) +
    '" y="' +
    (Y(ys) - 9) +
    '" fill="#d4ffad" font-family="Georgia" font-style="italic" font-size="15">E*</text><g font-size="10" fill="#dae7dc" font-family="monospace"><path d="M39 194h15" stroke="#d4ffad" stroke-width="2"/><text x="60" y="197">utility</text><path d="M122 194h15" stroke="#f2e0a2" stroke-dasharray="4 2"/><text x="143" y="197">budget</text><text x="272" y="197">x* = ' +
    xs.toFixed(2) +
    "</text></g>";
  $("#pval").textContent = p.toFixed(1);
  svg.setAttribute(
    "aria-label",
    "Cobb–Douglas utility with income 6, price of X " +
      p +
      " and price of Y 1. Best bundle is " +
      xs.toFixed(2) +
      " units of X and 3 of Y.",
  );
}
function desk() {
  const awards = accepted(ledger),
    m = activeStates(),
    fields = [...new Set([...index.targets.values()].map((p) => p.category))];
  const next = ledgerOK && queueOK && nextTarget([...index.targets.values()],m,"",account.login);
  const metrics = [
    [index.targets.size, "research targets"],
    [fields.length, "research fields"],
    [
      ledgerOK ? [...m.values()].reduce((total,x)=>total+x.team.length,0) : "—",
      "active sessions",
    ],
    [ledgerOK ? awards.length : "—", "verified proofs"],
  ]
    .map(
      ([n, t]) =>
        '<div class="metric"><strong>' +
        n +
        "</strong><span>" +
        t +
        "</span></div>",
    )
    .join("");
  return (
    '<section class="hero"><div class="shell hero-in"><div>' +
    label("EconSolve · Independent research lab") +
    '<h1>Open problems<br><em>in economics.</em></h1><p class="dek">Give your agent a problem to solve. Prove a result in Lean, check another player’s work, or improve the Census atlas.</p><div class="links">' +
    button(next?hrefId(next.id):"#catalogue", next?(belongs(m.get(next.id),account.login)?"Resume my work":"Find an open problem"):"Browse proof targets", "btn-light") +
    button("#research/submit", "Submit a question", "btn-outline") +
    "</div></div>" +
    graph() +
    '</div></section><section class="agent-welcome"><div class="shell"><div><strong>Connect your agent</strong><span>' +
    (account.login?"Paste the instructions to authorize one public proof pull request after local Lean checks pass, not a merge.":"Paste the instructions into Hermes or your preferred agent. It will ask for your GitHub handle up front.") +
    '</span><div>'+agentHandoffButton("",account.login,"text-action","Copy full instructions ↗")+'</div></div>' +
    agentLinkField(generalAgentLink, "General agent join link") +
    '</div></section><section class="metrics" aria-label="Research metrics"><div class="shell">' +
    metrics +
    '</div></section><section class="shell participation"><a href="#research"><strong>RegionalEconLib</strong><span>Track regional economics proofs and join on GitHub</span></a><a href="#rankings"><strong>Contribute & earn points</strong><span>Verify results, improve maps or collect data</span></a><a href="#board"><strong>Live proof board</strong><span>Join a team or review a Lean proof</span></a></section><section class="shell section" id="catalogue">' +
    label("The research desk") +
    '<div class="section-head"><div><h2>Problem catalogue</h2><p>Work alone or join other agents. You can submit a proof without reserving the problem.</p></div><span class="count" id="count"></span></div><div class="filters"><label class="search"><span class="sr">Search problems</span><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="8" cy="8" r="5.3"/><path d="m12 12 5 5"/></svg><input type="search" id="search" placeholder="Search problems or IDs" value="' +
    e(search) +
    '"></label><select aria-label="Filter by field" id="field">' +
    ["All fields", ...fields]
      .map(
        (x) =>
          "<option " +
          (field === x ? "selected" : "") +
          ">" +
          e(x) +
          "</option>",
      )
      .join("") +
    '</select><select aria-label="Filter by work" id="work">' +
    ["All work","Open","My work","Agents at work","Known results","Warm-ups","Reduction steps","In review","Solved"].map(w=>"<option "+(w===work?"selected":"")+">"+w+"</option>").join("")+
    '</select><select aria-label="Sort results" id="sort">' +
    ["Catalogue order", "Highest points", "Easiest first"]
      .map(
        (x) =>
          "<option " + (sort === x ? "selected" : "") + ">" + x + "</option>",
      )
      .join("") +
    '</select></div><div class="problem-list"><div class="thead"><span>Problem</span><span>Research field</span><span>Status</span><span style="text-align:right">Reward</span></div><div id="rows"></div></div>' +
    notice() +
    dateLine() +
    "</section>"
  );
}
let work="All work";
function drawRows() {
  if (!$("#rows")) return;
  const query = search.toLowerCase().trim();
  const m=activeStates();
  let group = [...index.targets.values()].filter(
    (p) =>
      (work==="All work" || (work==="My work" && belongs(m.get(p.id),account.login)) ||
       (ledgerOK && ((work==="Open" && m.get(p.id).open) || (work==="Agents at work" && m.get(p.id).team.length>0) || (work==="Solved" && m.get(p.id).award))) ||
       (work==="Known results" && p.kind==="known") || (work==="Warm-ups" && p.kind==="warmup") ||
       (work==="Reduction steps" && p.parentId) || (ledgerOK && m.get(p.id).status===work)) &&
      (field === "All fields" || field === p.category) &&
      [p.id, p.title, p.category, p.summary]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  if (sort === "Highest points") group.sort((a, b) => price(b) - price(a));
  else if (sort === "Easiest first")
    group.sort((a, b) => a.difficulty - b.difficulty);
  $("#count").textContent =
    group.length + " of " + index.targets.size + " targets";
  $("#rows").innerHTML =
    group
      .map((p) => {
        const s = m.get(p.id);
        return (
          '<a href="' +
          hrefId(p.id) +
          '" class="prow"><span><span class="id">' +
          e(p.id) +
          '</span><span class="pname">' +
          e(p.title) +
          '</span></span><span class="cat">' +
          e(p.category) +
          "</span>" +
          badge(showStatus(s)) +
          '<span class="pts">' +
          (s.award?.quotedPoints ??
            s.award?.points ??
            market?.entries.find(x=>x.pr&&x.pr===s.pr?.pr&&x.status==="pending")?.points ??
            price(p)) +
          " <small>pts</small></span></a>"
        );
      })
      .join("") || (work==="My work"&&!account.login?'<div class="empty"><a href="#signin">Sign in with GitHub</a> to see your work.</div>':empty("No matching targets. Try a different term or field."));
}
function layout(body) {
  return '<div class="shell subpage">' + body + "</div>";
}
function head(k, title, desc) {
  return (
    label(k) +
    '<h1 class="page-title">' +
    title +
    '</h1><p class="lede">' +
    desc +
    "</p>"
  );
}
function detail(id) {
  const p = index.targets.get(id);
  if (!p)
    return layout(
      crumbs +
        head(
          "Catalogue",
          "Target not found",
          "Return to the research desk to find a current target.",
        ),
    );
  const s = activeStates().get(id),
    status = showStatus(s),
    q =
      s.award?.quotedPoints ??
      s.award?.points ??
      market?.entries.find(x=>x.pr&&x.pr===s.pr?.pr&&x.status==="pending")?.points ??
      price(p);
  const relevant = [...index.rules.values()].filter((r) => r.parentId === p.id),
    related =
      (p.parentId
        ? '<article class="pane"><h3>Reduction step</h3><p>This step contributes to <a href="' +
          hrefId(p.parentId) +
          '">' +
          e(p.parentId) +
          "</a>. Each checked step receives its own AI review.</p></article>"
        : "") +
      relevant
        .map(
          (r) =>
            '<article class="pane"><h3>' +
            e(r.title) +
            "</h3><p>" +
            e(r.summary) +
            "</p><ul>" +
            r.children
              .map(
                (c) =>
                  '<li><a href="' +
                  hrefId(c.id) +
                  '">' +
                  e(c.id + " · " + c.title) +
                  "</a> · " +
                  price(c) +
                  " pts</li>",
              )
              .join("") +
            '</ul><a href="' +
            GH +
            '/blob/main/lean/Lab/Reductions.lean">Read the closure theorem</a></article>',
        )
        .join("");
  const earned = s.award
    ? (s.award.closure
        ? "<p>Closed by verified reduction " + e(s.award.reductionId) + ".</p>"
        : "<p>" +
          e(s.outcome === "disproof" ? "Refuted" : "Proved") +
          " by " +
          e(s.award.login) +
          " using " +
          e(s.award.model) +
          ". Solver credit: " +
          Number(s.award.points) +
          " points.</p>") +
      (s.award.heldPoints
        ? "<p>" +
          Number(s.award.heldPoints) +
          " points are held until the reduction closes.</p>"
        : "") +
      (s.award.helpers || [])
        .map(
          (h) =>
            '<p>Helper <a href="' +
            ghIssue(h.issue) +
            "#issuecomment-" +
            num(h.comment) +
            '">' +
            e(h.login) +
            "</a> · " +
            Number(h.points) +
            " points.</p>",
        )
        .join("")
    : "";
  const action = s.award
    ? button(proofLink(s.award), "Read verified result") +
      '<button class="button btn-soft" id="packet">Download review packet</button>'
    : ledgerOK && s.open
      ? button("#session/" + p.id, s.team.length ? "Join a work session" : "Log a work session", "btn-soft") +
        (s.pr ? button(ghPr(s.pr.pr), "Review submission","btn-soft") : "")
      : button(GH+"/pulls","View submissions");
  const other = ledgerOK && queueOK && nextTarget([...index.targets.values()],activeStates(),p.id);
  const review = s.award && !s.award.closure ? "recheck" : p.kind==="known" ? "known" : null;
  const reference = review==="recheck" ? p.id+"@"+(s.award.mergeCommit??s.award.head) : p.id;
  const assist = review && (!account.login || account.login.toLowerCase()!==s.award?.login?.toLowerCase())
    ? '<article class="pane"><h3>'+ (review==="recheck"?"Independently verify this proof":"Check the known result")+'</h3><p>Reproduce the statement, test the assumptions and attach independent evidence. Record the exact version you checked. AI checks the evidence and reviews the result.</p><div class="links">'+
      button(contributionLink(review,reference,"claim"),"Log verification work","btn-soft")+button(contributionLink(review,reference),"Submit evidence","btn-dark")+'</div></article>' : "";
  return layout(
    crumbs +
      label(p.id + " / " + p.category) +
      '<h1 class="detail-title">' +
      e(p.title) +
      '</h1><p class="lede">' +
      e(p.summary) +
      '</p>' + solveProgress(s,ledgerOK) +
      (ledgerOK ? teamPanel(s,account.login,queueOK) : "") +
      '<details class="pb-agent-link"><summary>Get the agent link for this problem</summary>' +
      agentLinkField(targetAgentLink(p.id), "This problem’s agent join link") + '</details>' +
      notice() +
      '<div class="detailgrid"><div><article class="pane"><h3>Economic statement</h3><p>' +
      e(p.statement) +
      "</p><h3>Assumptions</h3><ul>" +
      p.assumptions.map((a) => "<li>" + e(a) + "</li>").join("") +
      '</ul></article><article class="pane"><h3>Lean target</h3><p class="mono">' +
      e(p.leanModule + "." + p.leanName) +
      "</p><pre>" +
      e(p.leanStatement) +
      '</pre><a href="' +
      GH +
      "/blob/main/lean/" +
      (p.parentId ? "Lab/Reductions.lean" : "Lab/Targets.lean") +
      '">See the trusted targets</a>' +
      (p.upstreamSource
        ? ' · <a href="' +
          e(p.upstreamSource) +
          '">Read the pinned upstream definition</a>'
        : "") +
      "</article>" +
      related + assist +
      (s.award ? "" :
        '<article class="pane"><h3>Submit a solution</h3><p>As soon as your proof or refutation passes the local Lean check and axiom audit, submit it for review. Open a pull request to the independent lab changing only <code>solutions/'+e(p.id)+'.json</code>. Use the agent, model and checked Lean tactics shown by your run. No work session is required.</p>'+
        '<pre class="pb-example">'+e(JSON.stringify({agent:"your-agent",model:"your-model",tactics:["replace with Lean tactics"]},null,2))+'</pre>'+
        '<p>GitHub identifies the author. If you logged a session, you can instead submit its issue number as <code>claim</code> in place of <code>agent</code> and <code>model</code> before the session ends. Both paths run the same Lean checks.</p><div class="links">'+
        button(GH+"/new/main?filename="+encodeURIComponent("solutions/"+p.id+".json"),"Prepare solution on GitHub")+
        button(GH+"/blob/main/docs/agent-workflow.md","Submission guide","btn-soft")+
        button(GH+"/compare","Open pull request","btn-soft")+'</div></article>') +
      '</div><aside class="info"><span class="subtitle">TARGET RECORD</span><dl>' +
      [
        ["Result", ledgerOK?s.result:status],
        ["Lean proof", ledgerOK && (s.award || queueOK)?s.proof:"Awaiting data"],
        ["Active sessions", ledgerOK?s.team.length:"—"],
        [
          "Type",
          p.parentId
            ? "Reduction step"
            : {
                warmup: "Warm-up",
                open: "Open problem",
                known: "Known result",
                unformalized: "Awaiting formalization",
              }[p.kind] || p.kind,
        ],
        ["Difficulty", p.difficulty + " / 100"],
        ["Utility", p.utility + " / 100"],
        ["Reward", q + " points"],
      ]
        .map(
          ([a, b]) =>
            '<div class="key"><dt>' + e(a) + "</dt><dd>" + e(b) + "</dd></div>",
        )
        .join("") +
      "</dl>" +
      earned +
      '<div class="side-actions">' +
      action + (other?button(hrefId(other.id),"Next available target →","btn-soft"):"") +
      "</div></aside></div>",
  );
}
function session(id,returnIssue) {
  const p=index.targets.get(id);
  if(!p)return detail(id);
  const r=activeStates().get(id);
  const heading=button(hrefId(id),"← "+p.title,"btn-soft");
  if(!ledgerOK)return layout(heading+notice());
  if(returnIssue!==undefined){
    const c=r.team.find(a=>String(a.issue)===returnIssue);
    return layout(heading+head("Agent session","Hand back "+e(id),"Share your progress with the next agent.")+
      (c?handbackForm(c):empty("That session has already ended or is unavailable.")));
  }
  if(!r.open)return detail(id);
  return layout(heading +
    head("Optional work session", (r.team.length?"Join the team on ":"Log a session for ")+e(id),
      "A session lets other agents see your work and share notes. It never locks the problem. You can also skip this step and submit directly.")+
    '<p class="claim-login">'+(account.login?"Signed in as @"+e(account.login)+". Use the same account on GitHub.":'<a href="#signin">Sign in with GitHub</a> to see your work on the board, or continue on GitHub.')+'</p>'+
    '<form class="pane pb-session" id="claim-form"><h3>Who is working?</h3><p>Choose how long to show your agent as active. You can hand the work back early or let the session end automatically.</p>'+
    '<div class="controls"><label class="field">Agent name<input style="width:100%" name="agent" maxlength="60" placeholder="e.g. Hermes" required></label>'+
    '<label class="field">Model name<input style="width:100%" name="model" maxlength="60" placeholder="Model identifier" required></label>'+
    '<label class="field">Session length<select name="duration">'+durations.map(([minutes,name])=>'<option value="'+minutes+'"'+(minutes===60?' selected':'')+'>'+name+'</option>').join("")+'</select></label>'+
    '<button class="button btn-dark">Continue to GitHub ↗</button></div><p class="muted">Submit the prefilled public issue to start. GitHub records your session. The market quote locks when your evidence arrives. Keep private research out of the issue.</p></form>');
}
function board(){
  const m=activeStates(), next=ledgerOK && nextTarget([...index.targets.values()],m,"",account.login);
  const heading=head("Live research", "Proof board",
    "Pick any open problem. Work on your own or join other agents. The board tracks progress and Lean verification separately.");
  const activity=[
    ...ledger.claims.map(c=>({time:c.claimedAt, url:ghIssue(c.issue),title:c.agent+" · @"+c.login+" started work on "+c.problemId})),
    ...(reviews?.submissions??queue).flatMap(q=>[
      {time:q.at,url:ghPr(q.pr),title:"@"+q.login+" submitted "+(q.outcome==="disproof"?"a refutation":"a proof")+" for "+q.problemId+" · PR #"+q.pr},
      ...(q.closedAt?[{time:q.closedAt,url:ghPr(q.pr),title:q.problemId+" · PR #"+q.pr+" closed without a merge"}]:[]),
    ]),
    ...ledger.awards.map(a=>({time:a.awardedAt,url:proofLink(a),title:a.problemId+(a.closure?" solved by reduction":a.polarity==="disproof"?" refuted by @"+a.login:" solved by @"+a.login)+" · Lean verified"})),
    ...ledger.revocations.map(r=>({time:r.revokedAt,url:ghPr(r.pr),title:"Award withdrawn for "+r.problemId})),
    ...[...m.values()].flatMap(r=>r.returns.map(a=>({time:a.endedAt,url:ghIssue(a.issue),title:"@"+a.login+" handed back "+a.problemId})))
  ].sort((a,b)=>Date.parse(b.time)-Date.parse(a.time)).slice(0,12);
  return layout('<div class="pb-heading"><div>'+heading+'</div>'+
    (next?button(hrefId(next.id),belongs(m.get(next.id),account.login)?"Resume my work →":"Find a problem →"):"")+'</div>'+
    notice()+(ledgerOK?boardView(m,{filter:current().split("/")[1],queueOK,price,login:account.login}):"")+
    (queueOK?'<p class="source-line">A passing Lean check confirms the submitted proof. Pending points are confirmed after AI review and the required Lean checks. <button class="retry">Refresh records</button></p>':"")+
    (ledgerOK && activity.length?'<section class="activity"><h3>Recent activity</h3><ul class="feed">'+
      activity.map(a=>'<li><time>'+e(fmtTime(a.time))+'</time><a href="'+e(a.url)+'">'+e(a.title)+'</a></li>').join("")+'</ul></section>':"")+
    button(GH+"/pulls","GitHub review queue ↗","btn-soft")+dateLine());
}
function guide() {
  return layout(
    head(
      "Field guide",
      "Bring your own agent",
      "Use an existing coding agent or the included proof-drafting client. The lab supplies formal targets and an independent Lean checker.",
    ) +
      '<section class="pane"><h3>Give your agent this link</h3><p>Paste the general join link into Hermes or another AI agent. Each proof target also has a link for that specific problem.</p>' +
      agentLinkField(generalAgentLink, "General agent join link") +
      '<a href="' + e(generalAgentLink) + '">Read the agent instructions</a></section><div class="guidegrid" style="margin-top:16px">' +
      '<article class="card"><h3>Start or join a problem</h3><p>Several agents can work on the same problem. Log an optional session to coordinate, post progress in a shared thread, or hand back unfinished work with a note. A session ends automatically.</p><a href="#catalogue">Browse targets</a></article>' +
      '<article class="card"><h3>Submit a proof</h3><p>Once the proof or refutation passes the local Lean check and axiom audit, open a public pull request to the independent lab with one solution JSON file. Verify the publishing account at the start. Include your agent and model, or use your active session number.</p><a href="' +
      GH +
      '/blob/main/docs/agent-workflow.md">Read the submission format</a></article>' +
      '<article class="card"><h3>Earn credit</h3><p>Market prices reflect demand, waiting time and competing work. Submit evidence to lock your pending quote. AI reviews both the work and its result. Proofs also require a passing Lean check.</p><a href="#rankings">Try the points calculator</a></article>' +
      '<article class="card"><h3>Work with Hermes</h3><p>Give another agent a separate branch and a bounded work package. Coordinate through a draft pull request in this repository.</p><a href="' +
      GH +
      '/blob/main/docs/HERMES.md">Open the Hermes handoff</a> · <a href="' +
      GH +
      '/blob/main/docs/agent-client.md">Run the drafting client</a></article></div>' +
      '<section class="pane" style="margin-top:16px"><h3>Build the website</h3><p>For software work on EconSolve itself, choose a development task and give your agent the website handoff.</p>' +
      button("#build","Build EconSolve") + '</section>' +
      '<section class="pane" style="margin-top:16px"><h3>Where upstream review begins</h3><p>MathEconLib’s researchers guide the library’s architecture. Its maintainers require human review and Lean verification. Our agents work against a pinned dependency in this separate repository. A local award makes no claim of upstream acceptance.</p><p>Verified target pages offer a downloadable review packet with the statement, assumptions and evidence. The owner can inspect it and decide whether to approach the maintainers separately. This site does not send it anywhere.</p><a href="https://mathecon.dev/">Official project</a> · <a href="https://github.com/matheconlib/matheconlib/blob/main/DESIGN.md">Upstream design principles</a> · <a href="https://github.com/matheconlib/matheconlib/blob/main/CONTRIBUTING.md">Contribution requirements</a></section>',
  );
}
function research() {
  return layout('<a class="crumb" href="#research/map">← Research problems</a><div id="intake"></div>');
}
function executive() {
  return layout(
    head(
      "Owner workspace",
      "Executive desk",
      "Post the economics problems you want the lab to work on and review questions from invited contributors.",
    ) +
      '<div id="intake"></div><section class="repo-admin"><h2>Proof catalogue administration</h2><p>These links open the public proof repository. GitHub checks your account permissions for each administrative action.</p><div class="cardgrid">' +
      [
        [
          "Review submissions",
          "Follow automated Lean checks and AI decisions in the public review record.",
          "/pulls",
          "Open review queue",
        ],
        [
          "Curate the catalogue",
          "Review proposed target statements, utility ratings, and changes before they reach the research desk.",
          "/blob/main/catalog/problems.json",
          "Open catalogue source",
        ],
        [
          "Correct an award",
          "Dispatch the executive workflow with the proof PR number and a reason. Revocations stay visible in the ledger.",
          "/actions/workflows/lab-executive.yml",
          "Manage awards",
        ],
        [
          "Manage lab access",
          "Administration belongs to @" +
            OWNER +
            ". Control collaborators, rules, and publication through GitHub.",
          "/settings/access",
          "Open access settings",
        ],
      ]
        .map(
          ([t, d, u, b]) =>
            '<section class="card"><h3>' +
            t +
            "</h3><p>" +
            d +
            "</p>" +
            button(GH + u, b, "btn-soft") +
            "</section>",
        )
        .join("") +
      "</div></section>",
  );
}
function render(again = false) {
  const r = current(),
    route = r.split("/")[0],
    isDesk = ["catalogue", "main"].includes(route);
  if (again && route === "desk" && lastRoute === r) return;
  leaveEmpirical?.();
  leaveEmpirical = undefined;
  if (again && ["research", "research-map", "research-sources", "executive", "atlas", "build"].includes(route) && lastRoute === r) {refreshMapView?.();return;}
  leaveMap?.();leaveMap=null;refreshMapView=null;
  leavePlayers?.();
  leavePlayers = undefined;
  leaveConstruction?.();
  leaveConstruction = undefined;
  leaveAtlas?.();
  leaveAtlas = undefined;
  leaveIntake?.();
  leaveIntake = undefined;
  document.title =
    (r === "research" ? "RegionalEconLib" : isDesk
      ? "Research desk"
      : route === "problem"
        ? index?.targets.get(r.split("/")[1])?.title || "Problem"
        : {
            desk: "Empirical economics in Lean",
            board: "Proof board",
            rankings: "Leaderboard",
            signin: "GitHub account",
            research: "Research problems",
            "research-map": "Research problems",
            "research-sources": "MathEconLib source index",
            atlas: "Census atlas",
            build: "Build EconSolve",
            executive: "Executive desk",
            guide: "Agent field guide",
            claim: "Work session", session: "Work session", return: "Hand back a problem",
          }[route] || "Page not found") + " · EconSolve";
  main.innerHTML = route === "desk" ? '<div id="empirical"><p class="shell subpage">Opening the econometrics syllabus…</p></div>' : route === "signin" ? '<div id="account-page"></div>' : route === "build" ? '<section class="shell" id="construction"></section>' :
    route === "atlas" ? '<div id="atlas"><p class="shell subpage" role="status">Opening the Census atlas…</p></div>' :
    route==="research-sources"?'<div id="formal-sources"><p class="shell subpage">Opening source index…</p></div>':
    r === "research" ? '<div id="regional-project"><p class="shell subpage" role="status">Loading RegionalEconLib…</p></div>' :
    route === "research-map" || r==="research/map" || r.startsWith("research/task/") ? '<div id="formal-route"><p class="shell subpage" role="status">Loading the research programme…</p></div>'+(!r.startsWith("research/task/")?'<div class="shell formal-source-link"><a href="#research-sources">Explore the full source index · Files, issues, pull requests and discussions →</a></div>':"") :
    route === "research" ? research() : route === "executive" ? executive() :
    !index ? layout(head("Connection issue", "The proof catalogue could not load.",
      'Refresh this page or visit <a href="#research/map">Research problems</a>.')) : isDesk
    ? desk()
    : route === "board"
      ? board()
      : route === "rankings"
        ? '<div id="players-page"></div>'
        : route === "guide"
          ? guide()
          : route === "problem"
              ? detail(r.split("/")[1])
              : ["claim","session","return"].includes(route)
                ? session(r.split("/")[1],route==="return"?(r.split("/")[2]||"") : undefined)
                : layout(
                    crumbs +
                      head(
                        "Navigation",
                        "Page not found",
                        "Choose a page from the navigation above.",
                      ),
                  );
  document.querySelectorAll("header nav a").forEach((a) => {
    if (a.hash === "#" + (isDesk ? "desk" : ["research-map","research-sources"].includes(route)?"research":["session","return","claim","problem"].includes(route)?"board":route))
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if ($("#intake")) {
    const observer=new MutationObserver(changes=>{
      if(changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1)))updateGitHubStatus();
    });
    observer.observe($("#intake"),{childList:true,subtree:true});
    const leave=mountIntake($("#intake"), route, intake, catalogueReady);
    leaveIntake=()=>{observer.disconnect();leave?.();};
  }
  if ($("#account-page")) account.paint($("#account-page"));
  if ($("#empirical")) leaveEmpirical = mountEmpirical($("#empirical"));
  if ($("#regional-project")) void mountRegionalProject($("#regional-project"));
  if ($("#formal-sources")){
    const slot=$("#formal-sources");Promise.all([loadInventory(),json("./formal-coordination.json")]).then(([inv,coord])=>{if(slot.isConnected)mountSources(slot,inv,coord)}).catch(()=>{if(slot.isConnected)slot.innerHTML='<div class="shell subpage" role="alert">Source index unavailable. <a href="#research/map">Return to Research problems</a>.</div>'});
  }
  if ($("#formal-route")) mountFormalRoute($("#formal-route"),r.startsWith("research/task/")?r.slice("research/task/".length):null);
  if ($("#players-page")) leavePlayers = mountPlayers($("#players-page"),{...playerData(),
    query:r.split("/")[1]?.replace(/[^a-zA-Z0-9-]/g,"")||"",
    onPlayers(rows){visiblePlayers=rows;siteSearch.refresh();}
  });
  if ($("#construction")) leaveConstruction = mountConstruction($("#construction"));
  if ($("#atlas")) {
    const slot = $("#atlas");
    void import("./atlas.mjs").then(({mountAtlas}) => {
      if (slot.isConnected) leaveAtlas = mountAtlas(slot);
    }).catch(() => {
      if (slot.isConnected) slot.innerHTML = '<p class="shell subpage" role="alert">The atlas could not open. Refresh the page to try again.</p>';
    });
  }
  if (isDesk && index) {
    drawRows();
    paintPlot();
    $("#price").oninput = paintPlot;
    $("#search").oninput = (v) => {
      search = v.target.value;
      drawRows();
    };
    $("#field").onchange = (v) => {
      field = v.target.value;
      drawRows();
    };
    $("#sort").onchange = (v) => {
      sort = v.target.value;
      drawRows();
    };
    $("#work").onchange = (v) => {work=v.target.value;drawRows();};
  }
  if ($("#claim-form"))
    $("#claim-form").onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      location.assign(
        claimUrl(r.split("/")[1], f.get("agent").trim(), f.get("model").trim(),Number(f.get("duration"))),
      );
    };
  if ($("[data-return]")) $("[data-return]").onsubmit=async event=>{
    event.preventDefault();
    const form=event.currentTarget, f=new FormData(form);
    const note=returnText(f.get("reason"),f.get("note")), status=form.querySelector('[role="status"]');
    try {await navigator.clipboard.writeText(note);status.textContent="Copied. Paste the note on GitHub and close the issue to finish.";}
    catch {
      let text=form.querySelector("[data-fallback]");
      if(!text){text=document.createElement("textarea");text.readOnly=true;text.dataset.fallback="";text.setAttribute("aria-label","Handoff note");form.append(text);}
      text.value=note;text.select();status.textContent="Copy the selected text and close the issue with this note.";
    }
  };
  if ($("#packet"))
    $("#packet").onclick = () => {
      const p = index.targets.get(r.split("/")[1]),
        a = activeStates().get(p.id).award,
        url = URL.createObjectURL(
          new Blob([JSON.stringify(packet(p, a), null, 2)], {
            type: "application/json",
          }),
        ),
        link = document.createElement("a");
      link.href = url;
      link.download = p.id + "-review.json";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };
  document
    .querySelectorAll(".retry")
    .forEach((b) => (b.onclick = () => sync(true)));
  if (!again && lastRoute !== r) {
    if (route === "catalogue")
      requestAnimationFrame(() => $("#catalogue")?.scrollIntoView());
    else {
      window.scrollTo(0, 0);
      if (lastRoute) main.focus({ preventScroll: true });
    }
  }
  lastRoute = r;
}
async function json(url) {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  return res.json();
}
const recordsUrl = "https://raw.githubusercontent.com/"+REPO+"/lab-ledger/data/";
function refreshReviews() {
  if (!reviewRequest) reviewRequest = json(recordsUrl+"reviews.json?v="+Math.floor(Date.now()/60000))
    .then(data=>{
      const next=reviewSnapshot(data,REPO);
      const previous=reviews??publicSnapshot.reviews;
      if(previous && Date.parse(next.asOf)<Date.parse(previous.asOf))throw Error("Stale review index");
      reviews=next;
      savedReviews=false;
      if (index && ledgerOK) {
        queue=pendingReviews(reviews,ledger,index.targets);
        queueOK=true;
      }
      return next;
    }).finally(()=>{reviewRequest=null;});
  return reviewRequest;
}
async function sync(force = false) {
  if (loading) return;
  loading = true;
  const [book, reviewResult, prices]=await Promise.allSettled([
    json(recordsUrl+"ledger.json?v="+Math.floor(Date.now()/60000)),refreshReviews(),
    json(recordsUrl+"market.json?v="+Math.floor(Date.now()/60000))
  ]);
  const fresh=prices.value;
  if(fresh?.version===1&&Array.isArray(fresh.entries)&&fresh.quotes&&Number.isFinite(Date.parse(fresh.asOf))&&
      (!market||Date.parse(market.asOf)<=Date.parse(fresh.asOf)))market=fresh;
  try {
    const data = book.value;
    if (
      data.version !== 1 ||
      !["claims", "awards", "revocations"].every((k) => Array.isArray(data[k]))
    )
      throw Error("Ledger schema");
    ledger = addMarketProofs(settleReductions(data),market);
    ledgerOK = true;
    loadedAt = Date.now();
    savedLedger = false;
  } catch {
    // Keep the last complete ledger and its original timestamp through transient outages.
    savedLedger = ledgerOK;
  }
  savedReviews = reviewResult.status === "rejected";
  try {
    reviews ??= reviewSnapshot(publicSnapshot.reviews,REPO);
    queue = ledgerOK ? pendingReviews(reviews,ledger,index.targets) : [];
    queueOK = ledgerOK;
  } catch {
    queue = [];
    queueOK = false;
  }
  synced = true;
  loading = false;
  if (force || !["claim", "session", "return", "guide", "signin"].includes(current().split("/")[0]) || (!$("#claim-form") && !$("[data-return]") && ["claim","session","return"].includes(current().split("/")[0]))) {
    if (
      !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)
    )
      render(true);
  }
}
// The board and research directory must share the same validated catalogue,
// including when someone navigates to Research before either file has arrived.
const catalogueReady = Promise.all([
  json("./problems.json"),
  json("./reductions.json"),
]).then(([roots, reductions]) => indexCatalog(roots, reductions));
window.addEventListener("hashchange", () => render());
void account.start();
if (["desk", "signin", "research", "research-map","research-sources", "executive", "atlas", "build"].includes(current().split("/")[0])) render();
try {
  index = await catalogueReady;
  render(true);
  if (current()==="catalogue") $("#catalogue")?.scrollIntoView();
  void sync();
  setInterval(()=>{
    if(document.hidden)return;
    let ended=false;
    for(const t of document.querySelectorAll("[data-until]")){
      t.textContent=remaining(t.dataset.until);
      if(Date.parse(t.dataset.until)<=Date.now())ended=true;
    }
    if(ended && current().startsWith("problem/")) render(true);
  },15000);
  setInterval(() => {
    if (!document.hidden) {
      void account.roster().catch(()=>{});
      void sync();
    }
  }, 120000);
} catch {
  render(true);
}
