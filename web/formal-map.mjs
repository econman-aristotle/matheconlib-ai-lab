import { agentLinkField, copyAgentLink, esc, GH, REPO } from "./model.mjs";

const site = "https://main.d1y0ib0adsleqs.amplifyapp.com/";
const raw = "https://raw.githubusercontent.com/" + REPO + "/main/research-agents/";
const list = value => Array.isArray(value) ? value : [];
const number = value => value.toLocaleString("en-US");
const quantity = (value, noun) => number(value) + " " + noun + (value === 1 ? "" : "s");
const words = text => String(text ?? "").replace(/([a-z])([A-Z])/g, "$1 $2");
const normalize = text => String(text ?? "").normalize("NFKC").toLocaleLowerCase();
const compare = (a, b) => a.localeCompare(b, "en", { numeric: true });
const areaOf = item => String(item.area || "Other");
const areaKey = name => normalize(words(name)).replace(/[\s_-]+/g, " ").trim();
const htmlLink = (url, label) => '<a href="' + esc(url) + '">' + esc(label) + '</a>';
export const formalTaskLink = id => "#research/task/" + encodeURIComponent(id);
export const formalAgentLink = id => raw + encodeURIComponent(id) + ".md";

function external(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password) return url.href;
  } catch { /* Omit unrecognized source URLs. */ }
  return "";
}

function repoRoot(source) {
  const repo = source?.repo;
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo || "") ||
      !/^[a-f0-9]{40}$/i.test(source?.sha || "")) return "";
  return "https://github.com/" + repo + "/blob/" + source.sha;
}

export function moduleSource(source, module, line) {
  const base = repoRoot(source), path = String(module?.path || "");
  if (!base || !path.endsWith(".lean") ||
      path.split("/").some(part => !part || part === "." || part === "..")) return "";
  const hash = Number.isSafeInteger(line) && line > 0 ? "#L" + line : "";
  return base + "/" + path.split("/").map(encodeURIComponent).join("/") + hash;
}

const statusLabels = {
  accepted: "Accepted Lean result", reviewed: "Reviewed research", checked: "Lean passed · awaiting acceptance",
  review: "Submitted for review", active: "Active session", scoped: "Scoped",
  unknown: "Status unavailable",
};
const stateKeys = Object.keys(statusLabels);

function indexSubmissions(submissions) {
  const rows = new Map();
  for (const submission of list(submissions)) {
    if (!submission?.problemId || submission.revoked ||
        ["closed", "superseded"].includes(submission.state)) continue;
    if (!rows.has(submission.problemId)) rows.set(submission.problemId, []);
    rows.get(submission.problemId).push(submission);
  }
  return rows;
}

function taskProgress(task, data, submissions) {
  const target = task.proofTarget;
  if (!target) {
    const receipt = data.researchEvidenceOK && data.acceptedResearch?.get(task.id);
    if (receipt?.kind === "lean") return "accepted";
    if (receipt?.kind === "research") return "reviewed";
    const activity = list(data.activity).filter(row => row.id === task.id && row.state === "open");
    if (activity.some(row => row.kind === "evidence")) return "review";
    if (activity.some(row => row.kind === "work")) return "active";
    return data.researchEvidenceOK ? "scoped" : "unknown";
  }
  const record = data.records?.get(target);
  if (data.ledgerOK && record?.award) return "accepted";
  if (data.queueOK) {
    const reviews = [...(submissions.get(target) || []), ...list(record?.reviews)];
    if (reviews.some(q => q.check === "passed")) return "checked";
    if (reviews.length || record?.pr) return "review";
  }
  if (!data.ledgerOK || !data.queueOK) return "unknown";
  return record?.team?.length ? "active" : "scoped";
}

function uniqueBy(rows, key) {
  const unique = new Map();
  for (const row of list(rows)) if (row?.[key] && !unique.has(row[key])) unique.set(row[key], row);
  return [...unique.values()];
}

export function formalMapModel(data = {}) {
  const modules = uniqueBy(data.inventory?.modules, "name");
  const tasks = uniqueBy(data.tasks, "id");
  const submissions = indexSubmissions(data.submissions);
  const statuses = new Map(tasks.map(task => [task.id, taskProgress(task, data, submissions)]));
  const areas = new Map();
  function areaFor(row) {
    const area = areaOf(row), key = areaKey(area);
    if (!areas.has(key)) areas.set(key, {
      name: area, modules: 0, tasks: 0, completeData: true, states: Object.fromEntries(stateKeys.map(key => [key, 0])),
    });
    return areas.get(key);
  }
  for (const module of modules) areaFor(module).modules++;
  for (const task of tasks) {
    const area = areaFor(task);
    area.tasks++;
    if (!(task.proofTarget ? data.ledgerOK : data.researchEvidenceOK)) area.completeData = false;
    area.states[statuses.get(task.id)]++;
  }
  return {
    modules, tasks, statuses,
    moduleByName: new Map(modules.map(module => [module.name, module])),
    taskById: new Map(tasks.map(task => [task.id, task])),
    areas: [...areas.values()].sort((a, b) => b.modules - a.modules || b.tasks - a.tasks || compare(a.name, b.name)),
  };
}

function searchModule(module) {
  return [module.name, module.path, module.role, areaOf(module), words(areaOf(module)),
    ...list(module.imports), ...list(module.declarations).map(d => d.kind + " " + d.name)].join(" ");
}
function searchTask(task) {
  return [task.id, task.title, task.kind, task.statement, task.origin, task.area,
    words(task.area), task.proofTarget, ...list(task.modules), ...list(task.dependsOn),
    ...list(task.acceptance), ...list(task.milestones).map(step => step.number + " " + step.title)].join(" ");
}
function matches(value, terms) {
  const text = normalize(value);
  return terms.every(term => text.includes(term));
}
export function selectFormalRows(model, { area = "", query = "", role = "", status = "" } = {}) {
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const fits = item => !area || areaKey(area) === areaKey(areaOf(item));
  const tasks = model.tasks.filter(task => fits(task) && (!status || model.statuses.get(task.id) === status) &&
    (!terms.length || matches(searchTask(task), terms)));
  if (terms.length) {
    const exact = tasks.findIndex(task => [task.id, task.proofTarget].some(id => id && normalize(id) === terms.join(" ")));
    if (exact > 0) tasks.unshift(...tasks.splice(exact, 1));
  }
  return {
    tasks,
    modules: model.modules.filter(module => fits(module) && (!role || role === module.role) &&
      (!terms.length || matches(searchModule(module), terms))),
  };
}

function badge(state) {
  return '<span class="fm-badge"><i class="fm-swatch fm-' + state +
    '" aria-hidden="true"></i>' + esc(statusLabels[state]) + '</span>';
}
function sourceLinks(items) {
  return list(items).filter(source => external(source.url)).map(source =>
    '<li>' + htmlLink(external(source.url), source.label || source.url) + '</li>').join("");
}

export function formalTaskDetail(task, data = {}) {
  if (!task?.id) return '<section class="fm-detail shell subpage"><h1>Task unavailable</h1><a href="#research-map">Browse the research map</a></section>';
  const model = formalMapModel(data);
  const status = model.statuses.get(task.id) || taskProgress(task, data, indexSubmissions(data.submissions));
  const moduleUrls = new Set(list(task.modules).map(name => moduleSource(data.inventory?.source, model.moduleByName.get(name))));
  const sources = sourceLinks(list(task.sources).filter(source => !moduleUrls.has(source.url)));
  const modules = list(task.modules).map(name => {
    const module = model.moduleByName.get(name), url = moduleSource(data.inventory?.source, module);
    return '<li>' + (url ? htmlLink(url, name) : esc(name)) + '</li>';
  }).join("");
  const dependencies = list(task.dependsOn).map(id => {
    const title = model.taskById.get(id)?.title;
    return '<li>' + htmlLink(formalTaskLink(id), title ? id + " · " + title : id) + '</li>';
  }).join("");
  const criteria = list(task.acceptance).map(text => '<li>' + esc(text) + '</li>').join("");
  const milestones = list(task.milestones).map(step => {
    const title = [step.number, step.title].filter(x => x !== undefined).join(" · "), url = external(step.url);
    const checked = typeof step.sourceChecked === "boolean" ?
      ' <small>· Upstream checkbox ' + (step.sourceChecked ? 'marked' : 'clear') + '</small>' : "";
    return '<li>' + (url ? htmlLink(url, title) : esc(title)) + checked + '</li>';
  }).join("");
  const award = data.ledgerOK && data.records?.get(task.proofTarget)?.award;
  const awardUrl = award?.closure ? GH + "/blob/main/lean/Lab/Reductions.lean" :
    Number.isSafeInteger(award?.pr) && award.pr > 0 ? GH + "/pull/" + award.pr : "";
  const receipt = data.researchEvidenceOK && !task.proofTarget && data.acceptedResearch?.get(task.id);
  const receiptLinks = [];
  if (receipt && ["research", "lean"].includes(receipt.kind)) {
    if (Number.isSafeInteger(receipt.pr) && receipt.pr > 0)
      receiptLinks.push(htmlLink(GH + "/pull/" + receipt.pr, "Accepted PR #" + receipt.pr));
    if (/^[a-f0-9]{40}$/i.test(receipt.commit) && typeof receipt.artifact === "string" &&
        receipt.artifact.split("/").every(part => part && part !== "." && part !== ".."))
      receiptLinks.push(htmlLink(GH + "/blob/" + receipt.commit + "/" +
        receipt.artifact.split("/").map(encodeURIComponent).join("/"), "Reviewed artifact"));
    if (Number.isSafeInteger(receipt.run) && receipt.run > 0)
      receiptLinks.push(htmlLink(GH + "/actions/runs/" + receipt.run, "Check run"));
  }
  const activity = list(data.activity).filter(row => row.id === task.id && Number.isSafeInteger(row.issue) && row.issue > 0)
    .map(row => '<li>' + htmlLink(GH + "/issues/" + row.issue,
      (row.kind === "evidence" ? "Evidence" : "Work session") + " #" + row.issue) + ' · ' + esc(row.state) +
      (row.login ? ' · @' + esc(row.login) : "") + '</li>').join("");
  const proofReviews = data.queueOK && task.proofTarget ? uniqueBy([
    ...(indexSubmissions(data.submissions).get(task.proofTarget) || []),
    ...list(data.records?.get(task.proofTarget)?.reviews),
  ], "pr").filter(q => Number.isSafeInteger(q.pr) && q.pr > 0).map(q =>
    '<li>' + htmlLink(GH + "/pull/" + q.pr, "PR #" + q.pr) + ' · ' +
    esc(q.state || "open") + ' · ' + (q.check === "passed" ? "Lean passed" : q.check === "failed" ? "Lean check failed" : "Check pending") +
    (Number.isSafeInteger(q.run) && q.run > 0 ? ' · ' + htmlLink(GH + "/actions/runs/" + q.run, "Check run") : "") + '</li>').join("") : "";
  return '<article class="fm-detail shell subpage"><a class="crumb" href="#research-map">← Research map</a>' +
    '<p class="fm-kicker">' + esc(task.id) + ' · ' + esc(words(task.area)) + '</p>' +
    '<h1>' + esc(task.title) + '</h1><div class="fm-chips">' + badge(status) + '<span>' + esc(task.kind) +
    '</span>' + (task.priority ? '<span>Upstream priority ' + esc(task.priority) + '</span>' : "") + '</div>' +
    '<p class="fm-statement">' + esc(task.statement) + '</p>' +
    (criteria ? '<section><h2>Acceptance criteria</h2><ol>' + criteria + '</ol></section>' : "") +
    (milestones ? '<details class="fm-milestones"><summary>Source milestones (' + number(task.milestones.length) +
      ')</summary>' + (task.milestones.some(step => typeof step.sourceChecked === "boolean") ?
      '<p>Checkboxes record the upstream roadmap snapshot. EconSolve tracks completion through its own acceptance register.</p>' : "") +
      '<ul tabindex="0" aria-label="Source milestone list">' + milestones + '</ul></details>' : "") +
    (receiptLinks.length ? '<section><h2>' + (receipt.kind === "lean" ? "Lean review evidence" : "Research review evidence") +
      '</h2><div class="fm-actions">' + receiptLinks.join("") + '</div></section>' : "") +
    (activity ? '<section><h2>Recorded activity</h2><ul>' + activity + '</ul></section>' : "") +
    (proofReviews ? '<section><h2>Proof submissions</h2><ul>' + proofReviews + '</ul></section>' : "") +
    '<div class="fm-evidence">' +
    (modules ? '<section><h2>Upstream modules</h2><ul>' + modules + '</ul></section>' : "") +
    (sources ? '<section><h2>Sources</h2><ul>' + sources + '</ul></section>' : "") +
    (dependencies ? '<section><h2>Related prerequisites</h2><ul>' + dependencies + '</ul></section>' : "") + '</div>' +
    (task.origin ? '<p class="fm-origin">Origin · ' + esc(words(task.origin)) + '</p>' : "") +
    '<section class="fm-handoff"><h2>Work on this task</h2><div class="fm-actions">' +
    htmlLink(formalAgentLink(task.id), "Read agent instructions") + (task.proofTarget ?
      htmlLink("#problem/" + encodeURIComponent(task.proofTarget), "Open proof target " + task.proofTarget) : "") +
    (awardUrl ? htmlLink(awardUrl, "Read accepted result") : "") +
    htmlLink(GH + "/issues", "Collaborate on GitHub") + htmlLink("#signin", "Connect GitHub account") + '</div>' +
    agentLinkField(formalAgentLink(task.id), "Agent brief link") +
    htmlLink(site + formalTaskLink(task.id), "Permanent task link") + '</section></article>';
}

const options = (pairs, current) => pairs.map(([value, label]) => '<option value="' +
  esc(value) + '"' + (value === current ? " selected" : "") + '>' + esc(label) + '</option>').join("");
const knownCount = (n, complete) => complete ? number(n) : n ? "≥" + number(n) : "—";

function areaChart(model, state) {
  const max = Math.max(1, ...model.areas.map(area => area.modules));
  const shown = state.allAreas ? model.areas : model.areas.slice(0, 7);
  if (state.area && !shown.some(area => area.name === state.area)) {
    const selected = model.areas.find(area => area.name === state.area);
    if (selected) shown.push(selected);
  }
  const rows = shown.map(area => {
    const summary = stateKeys.filter(key => area.states[key]).map(key =>
      area.states[key] + " " + statusLabels[key].toLowerCase()).join(", ");
    const bars = stateKeys.filter(key => area.states[key]).map(key =>
      '<i class="fm-' + key + '" style="width:' + area.states[key] / area.tasks * 100 + '%"></i>').join("");
    const label = words(area.name) + ". " + quantity(area.modules, "upstream module") + ". " +
      quantity(area.tasks, "scoped task") + (summary ? ". " + summary : "") + ". Filter this area.";
    return '<button type="button" class="fm-area-row" data-fm-area="' + esc(area.name) +
      '" aria-pressed="' + (state.area === area.name) + '" aria-label="' + esc(label) + '" title="' + esc(label) + '">' +
      '<span class="fm-area-name">' + esc(words(area.name)) + '</span><span class="fm-track-wrap">' +
      '<span class="fm-track" aria-hidden="true"><i class="fm-module-bar" style="width:' +
      area.modules / max * 100 + '%"></i></span><span class="fm-count">' + number(area.modules) + '</span></span>' +
      '<span class="fm-track-wrap"><span class="fm-track" aria-hidden="true">' + bars + '</span><span class="fm-fraction">' +
      knownCount(area.states.accepted + area.states.reviewed, area.completeData) + '<small> / </small>' +
      number(area.tasks) + '</span></span></button>';
  }).join("");
  return '<section class="fm-chart"><div class="fm-chart-title"><div><h2>Coverage by area</h2>' +
    '<p>Select an area to explore its modules and tasks.</p></div><span class="fm-chart-total">' +
    quantity(model.areas.length, "area") + '</span></div><div class="fm-chart-headers" aria-hidden="true">' +
    '<span>Research area</span><span>Upstream modules</span><span>Completed / scoped tasks</span></div>' +
    (rows || '<p class="fm-empty">The module and task inventories are unavailable.</p>') +
    (model.areas.length > 7 ? '<button type="button" class="fm-text-button" data-fm-more-areas aria-expanded="' +
      state.allAreas + '">' + (state.allAreas ? "Show fewer areas" : "Show all " + model.areas.length + " areas") + '</button>' : "") +
    '<div class="fm-legend" aria-label="Chart legend"><span><i class="fm-module-bar"></i>Upstream module count</span>' +
    [...new Set(["accepted", "reviewed", "checked", ...model.statuses.values()])].map(status => '<span><i class="fm-' + status +
      '"></i>' + esc(statusLabels[status]) + '</span>').join("") + '</div></section>';
}

const compactDate = date => {
  const time = new Date(date);
  return date && Number.isFinite(time.getTime()) ? time.toISOString().slice(0, 10) : "";
};
export function completionSummary(model, data) {
  const tally = Object.fromEntries(stateKeys.map(key => [key, 0]));
  for (const state of model.statuses.values()) tally[state]++;
  const total = model.tasks.length, done = tally.accepted + tally.reviewed;
  const complete = model.areas.every(area => area.completeData);
  const checked = knownCount(tally.checked, Boolean(data.queueOK && data.ledgerOK));
  const remaining = complete ? number(total - done) : "Unknown";
  return '<section class="fm-completion" aria-label="EconSolve research progress"><div><h2>Our research progress</h2>' +
    '<span><b>' + remaining + '</b> remaining</span></div>' +
    (complete && total ? '<progress aria-label="Completed EconSolve tasks" value="' + done + '" max="' + total + '"></progress>' : '') +
    '<p><b>' + knownCount(tally.accepted, complete) + '</b> accepted Lean results · <b>' + knownCount(tally.reviewed, complete) +
    '</b> other reviewed results · <b>' + checked + '</b> Lean checks awaiting acceptance</p></section>';
}

function overview(model, data) {
  const source = data.inventory?.source, base = repoRoot(source);
  const evidence = data.inventory?.buildEvidence;
  const counts = data.inventory?.counts, signatures = data.inventory?.signatureComparison;
  const complete = model.areas.every(area => area.completeData);
  const finished = model.areas.reduce((sum, area) => sum + area.states.accepted + area.states.reviewed, 0);
  const shortSha = base ? source.sha.slice(0, 8) : "";
  const pin = base ? htmlLink(base.replace("/blob/", "/tree/"), shortSha) : "Revision unavailable";
  const check = evidence?.conclusion === "success" && evidence.sha === source?.sha && external(evidence.url);
  const notices = [];
  if (data.savedReviews) notices.push("Showing saved proof records.");
  if (!data.ledgerOK) notices.push("The proof award ledger is unavailable.");
  if (!data.queueOK) notices.push("Proof review status is unavailable.");
  if (!data.researchEvidenceOK) notices.push("The research evidence register is unavailable.");
  const asOf = compactDate(data.asOf), evidenceDate = compactDate(data.researchEvidenceAsOf);
  const stages = [];
  if (asOf) stages.push("Proof records " + asOf);
  if (evidenceDate) stages.push("Research evidence " + evidenceDate);
  return '<header class="fm-hero"><p class="fm-kicker">Independent EconSolve research</p><h1>Formalization map</h1>' +
    '<p>Explore MathEconLib’s Lean source by area and track EconSolve’s work on the research problems below.</p></header>' +
    '<div class="fm-metrics"><div><span>Pinned upstream modules</span><strong>' + number(model.modules.length) +
    '</strong><small>' + (Number.isSafeInteger(counts?.productionModules) ? number(counts.productionModules) + " production · " : "Revision ") +
    pin + '</small></div><div><span>Scoped EconSolve tasks</span><strong>' +
    number(model.tasks.length) + '</strong><small>Across ' + quantity(model.areas.filter(area => area.tasks).length, "area") +
    '</small></div><div><span>Completed tasks</span><strong>' + knownCount(finished, complete) + '</strong><small>' +
    (complete ? 'Accepted Lean results and reviewed research' : 'Available acceptance records only') + '</small></div></div>' +
    completionSummary(model, data) +
    (notices.length ? '<p class="fm-notice" role="status">' + esc(notices.join(" ")) + '</p>' : "") +
    '<details class="fm-method"><summary>Scope and evidence</summary><p>The module count includes each indexed Lean file once, including examples, tests and tooling. A source declaration records what appears in a file. The task denominator includes each published EconSolve task once in its assigned area. Accepted Lean outcomes and reviewed research receipts count as completed. Active sessions and pending checks appear separately.</p>' +
    (Number.isSafeInteger(counts?.declarations) ? '<p>The inventory includes ' + quantity(counts.declarations, "source declaration") +
      ' across all indexed Lean files.' + (Number.isSafeInteger(signatures?.renderedDeclarations) && external(source?.signatureIndexUrl) ?
      ' The ' + htmlLink(external(source.signatureIndexUrl), "upstream public signature index") + ' renders ' +
      quantity(signatures.renderedDeclarations, "declaration") + ' in its production scope.' : "") + '</p>' : "") +
    (check ? '<p>' + htmlLink(check, "Upstream build and integrity audit") + ' · ' + esc(shortSha) +
      '. Module details show audit scope. The upstream run applies to the pinned library project.</p>' : "") +
    (stages.length ? '<p>' + esc(stages.join(" · ")) + ' (UTC)</p>' : "") +
    '<p>Coverage is measured against the indexed source files and this published task catalogue.</p></details>';
}

function taskCard(task, model) {
  return '<article class="fm-task"><div class="fm-row-meta"><span>' + esc(task.id) + ' · ' + esc(words(task.area)) +
    '</span>' + badge(model.statuses.get(task.id)) + '</div><h3>' + htmlLink(formalTaskLink(task.id), task.title) +
    '</h3><p>' + esc(task.statement) + '</p><div class="fm-card-foot"><span>' + esc(task.kind) + '</span>' +
    (task.proofTarget ? htmlLink("#problem/" + encodeURIComponent(task.proofTarget), "Proof target " + task.proofTarget) :
      htmlLink(formalAgentLink(task.id), "Read agent brief ↗")) + '</div><details class="fm-card-share"><summary>Copy agent link</summary>' +
    agentLinkField(formalAgentLink(task.id), "Agent brief for " + task.id) + '</details></article>';
}

function moduleCard(module) {
  const segments = module.name.split("."), title = segments.pop();
  return '<details class="fm-module" data-fm-module="' + esc(module.name) + '"><summary><span class="fm-module-label">' +
    '<span class="fm-row-meta">' + esc(segments.join(".") || words(areaOf(module))) + '</span><strong>' + esc(title) +
    '</strong></span><span class="fm-module-stat">' + esc(module.role || "module") + ' · ' +
    quantity(list(module.declarations).length, "declaration") + '</span></summary><div class="fm-module-body"></div></details>';
}

function moduleBody(module, model, data, query, declarationsShown) {
  const url = moduleSource(data.inventory?.source, module);
  const imports = list(module.imports).map(name => {
    const target = model.moduleByName.get(name);
    return '<li>' + (target ? '<button type="button" class="fm-inline" data-fm-import="' + esc(name) +
      '">' + esc(name) + '</button>' : esc(name)) + '</li>';
  }).join("");
  const gaps = list(module.gaps).map(gap => {
    const label = gap.kind + (gap.line ? ' · line ' + gap.line : ''), target = moduleSource(data.inventory?.source, module, gap.line);
    return '<li>' + (target ? htmlLink(target, label) : esc(label)) + '</li>';
  }).join("");
  const allDeclarations = list(module.declarations);
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const matching = terms.length ? allDeclarations.filter(d => matches(d.kind + " " + d.name, terms)) : [];
  const declarations = matching.length ? matching : allDeclarations;
  const entries = declarations.slice(0, declarationsShown).map(d => {
    const target = moduleSource(data.inventory?.source, module, d.line), label = d.name || "(anonymous)";
    return '<li><span>' + esc(d.kind) + '</span>' + (target ? htmlLink(target, label) : esc(label)) +
      (d.line ? '<small>L' + esc(d.line) + '</small>' : "") + '</li>';
  }).join("");
  const related = model.tasks.filter(task => list(task.modules).includes(module.name));
  return '<p class="fm-file">' + (url ? htmlLink(url, module.path) : esc(module.path)) + '</p>' +
    (module.auditScope ? '<p class="fm-audit">' + (module.auditScope === "upstream-project" ?
      "In the upstream project audit scope" : "Outside the upstream project audit scope") + '</p>' : "") +
    '<h4>Direct imports (' + number(list(module.imports).length) + ')</h4>' +
    (imports ? '<ul class="fm-imports">' + imports + '</ul>' : '<p>None indexed.</p>') +
    '<h4>' + (matching.length ? "Matching declarations" : "Declarations") + ' (' + number(declarations.length) + ')</h4>' +
    (entries ? '<ul class="fm-declarations">' + entries + '</ul>' : '<p>None indexed.</p>') +
    (declarations.length > declarationsShown ? '<button class="fm-text-button" type="button" data-fm-more-decls>Show more declarations</button>' : "") +
    (gaps ? '<h4>Source markers</h4><ul>' + gaps + '</ul>' : "") +
    (related.length ? '<h4>Related EconSolve tasks</h4><ul>' + related.map(task =>
      '<li>' + htmlLink(formalTaskLink(task.id), task.title) + '</li>').join("") + '</ul>' : "");
}

export function mountFormalMap(root, initial = {}) {
  let data = initial, model = formalMapModel(data), disposed = false;
  const state = { area: "", query: "", role: "", status: "", view: "tasks", page: 0, allAreas: false };
  const pageSize = 10;
  const $ = selector => root.querySelector(selector);
  root.innerHTML = '<div class="fm-wrap shell subpage"><div data-fm-overview></div><div data-fm-chart></div>' +
    '<section class="fm-explorer"><div class="fm-explorer-title"><h2>Explore the catalogue</h2></div>' +
    '<div class="fm-search-row"><label>Search<input type="search" data-fm-search placeholder="Task, module, import or declaration" maxlength="160"></label>' +
    '<label>Research area<select data-fm-select-area></select></label><label><span data-fm-filter-label>Task status</span><select data-fm-filter></select></label></div>' +
    '<div class="fm-tabs"><button type="button" data-fm-tab="tasks">EconSolve tasks</button><button type="button" data-fm-tab="modules">Upstream modules</button></div>' +
    '<div class="fm-results-line"><p data-fm-result-count role="status"></p><button class="fm-inline" type="button" data-fm-reset>Clear filters</button></div>' +
    '<div data-fm-results></div><nav class="fm-pages" aria-label="Map result pages"><button type="button" data-fm-prev>Previous</button>' +
    '<span data-fm-page></span><button type="button" data-fm-next>Next</button></nav></section></div>';
  function controls() {
    const areas = [...model.areas].sort((a,b) => compare(words(a.name), words(b.name)));
    $("[data-fm-select-area]").innerHTML = options([["","All areas"], ...areas.map(a => [a.name, words(a.name)])], state.area);
    const tasksView = state.view === "tasks";
    $("[data-fm-filter-label]").textContent = tasksView ? "Task status" : "Module role";
    const roles = [...new Set(model.modules.map(m => m.role).filter(Boolean))].sort(compare);
    $("[data-fm-filter]").innerHTML = tasksView ? options([["", "All statuses"], ...Object.entries(statusLabels)], state.status) :
      options([["","All roles"], ...roles.map(role => [role,role])], state.role);
  }
  function draw(keepResults = false) {
    const results = selectFormalRows(model, state), rows = results[state.view];
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    state.page = Math.min(Math.max(0, state.page), pages - 1);
    const start = state.page * pageSize;
    const counter = $("[data-fm-result-count]");
    const description = state.view === "tasks" ? "tasks" : "modules";
    counter.textContent = (rows.length ? number(start + 1) + "–" + number(Math.min(start + pageSize, rows.length)) +
      " of " + number(rows.length) : "0") + " " + description + (state.area ? " · " + words(state.area) : "");
    for (const button of root.querySelectorAll("[data-fm-tab]")) {
      const key = button.dataset.fmTab;
      button.setAttribute("aria-pressed", String(key === state.view));
      button.textContent = (key === "tasks" ? "EconSolve tasks" : "Upstream modules") + " (" + number(results[key].length) + ")";
    }
    if (!keepResults) {
      $("[data-fm-results]").innerHTML = rows.slice(start, start + pageSize).map(row =>
        state.view === "tasks" ? taskCard(row, model) : moduleCard(row)).join("") ||
        '<p class="fm-empty">No ' + description + ' match these filters. Choose another area, switch views or clear the search.</p>';
    }
    $("[data-fm-reset]").hidden = !(state.area || state.query || state.role || state.status);
    $(".fm-pages").hidden = pages <= 1;
    $("[data-fm-page]").textContent = "Page " + number(state.page + 1) + " of " + number(pages);
    $("[data-fm-prev]").disabled = !state.page;
    $("[data-fm-next]").disabled = state.page + 1 >= pages;
  }
  function drawChart() { $("[data-fm-chart]").innerHTML = areaChart(model, state); }
  function all(keepResults = false) {
    const methodOpen = $(".fm-method")?.open;
    $("[data-fm-overview]").innerHTML = overview(model, data);
    if (methodOpen) $(".fm-method").open = true;
    drawChart(); controls(); draw(keepResults);
  }
  function reset() {
    state.query = state.area = state.role = state.status = "";
    state.page = 0;
    $("[data-fm-search]").value = "";
    drawChart(); controls(); draw();
  }
  function openModule(details) {
    const module = model.moduleByName.get(details.dataset.fmModule);
    if (!module) return;
    details.querySelector(".fm-module-body").innerHTML = moduleBody(module, model, data, state.query,
      Number(details.dataset.shown) || 40);
  }
  function toggle(event) {
    const details = event.target;
    if (details.matches?.("details[data-fm-module]") && details.open) openModule(details);
  }
  function input(event) {
    if (!event.target.matches("[data-fm-search]")) return;
    state.query = event.target.value; state.page = 0; draw();
  }
  function change(event) {
    if (event.target.matches("[data-fm-select-area]")) {
      state.area = event.target.value; drawChart();
    } else if (event.target.matches("[data-fm-filter]")) {
      state[state.view === "tasks" ? "status" : "role"] = event.target.value;
    } else return;
    state.page = 0; draw();
  }
  function click(event) {
    const button = event.target.closest("button");
    if (!button || !root.contains(button)) return;
    if (button.hasAttribute("data-copy-link")) {
      event.stopPropagation(); void copyAgentLink(button); return;
    }
    if (button.hasAttribute("data-fm-more-areas")) {
      state.allAreas = !state.allAreas; drawChart(); $("[data-fm-more-areas]").focus(); return;
    }
    if (button.hasAttribute("data-fm-area")) {
      state.area = state.area === button.dataset.fmArea ? "" : button.dataset.fmArea;
      state.page = 0; drawChart(); controls(); draw(); $("[data-fm-select-area]").focus(); return;
    }
    if (button.dataset.fmTab) {
      state.view = button.dataset.fmTab; state.page = 0; controls(); draw(); return;
    }
    if (button.hasAttribute("data-fm-reset")) { reset(); $("[data-fm-search]").focus(); return; }
    if (button.hasAttribute("data-fm-more-decls")) {
      const details = button.closest("[data-fm-module]");
      details.dataset.shown = String((Number(details.dataset.shown) || 40) + 40);
      openModule(details);
      (details.querySelector("[data-fm-more-decls]") || details.querySelector("summary")).focus();
      return;
    }
    if (button.dataset.fmImport) {
      const target = button.dataset.fmImport;
      Object.assign(state, {area:"", role:"", query:target, page:0, view:"modules"});
      $("[data-fm-search]").value = target;
      const matches = selectFormalRows(model, state).modules;
      state.page = Math.floor(Math.max(0, matches.findIndex(m => m.name === target)) / pageSize);
      drawChart(); controls(); draw();
      const details = [...root.querySelectorAll("[data-fm-module]")].find(el => el.dataset.fmModule === target);
      if (details) { details.open = true; details.querySelector("summary").focus(); }
      return;
    }
    if (button.hasAttribute("data-fm-prev") || button.hasAttribute("data-fm-next")) {
      state.page += button.hasAttribute("data-fm-prev") ? -1 : 1;
      draw(); $("[data-fm-search]").focus({preventScroll:true}); $(".fm-explorer").scrollIntoView({block:"start"});
    }
  }
  root.addEventListener("input", input);
  root.addEventListener("change", change);
  root.addEventListener("click", click);
  root.addEventListener("toggle", toggle, true);
  all();
  const cleanup = () => {
    disposed = true;
    root.removeEventListener("input", input);
    root.removeEventListener("change", change);
    root.removeEventListener("click", click);
    root.removeEventListener("toggle", toggle, true);
    root.replaceChildren();
  };
  cleanup.update = next => {
    if (disposed) return;
    const updated = {...data, ...next};
    const keepResults = state.view === "modules" && data.inventory === updated.inventory && data.tasks === updated.tasks;
    data = updated; model = formalMapModel(data); all(keepResults);
  };
  return cleanup;
}
