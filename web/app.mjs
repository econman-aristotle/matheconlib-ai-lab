import "./calculator.mjs";
import {mountConstruction} from "./construction.mjs";
import { createIntakeClient, mountIntake } from "./intake.mjs";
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
  states,
  ranked,
  claimUrl,
  fetchQueue,
  packet,
} from "./model.mjs";
const main = document.querySelector("main"), $ = (s) => document.querySelector(s);
main.addEventListener("click", (event) => {
  const control = event.target.closest("[data-copy-link]");
  if (control) void copyAgentLink(control);
});
const intake = createIntakeClient(INTAKE_API_URL);
let leaveIntake;
let leaveAtlas;
let leaveConstruction;
let problems = [],
  reductions = [],
  index = null,
  ledger = emptyLedger(),
  queue = [],
  ledgerOK = false,
  queueOK = false,
  loadedAt = null,
  synced = false,
  loading = false,
  search = "",
  field = "All fields",
  sort = "Catalogue order",
  lastRoute = "";
const activeStates = () => states([...index.targets.values()], ledger, queue),
  current = () => location.hash.slice(1) || "desk",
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
  Claimed: "active",
  "In review": "check",
  Verified: "proved",
  Unknown: "",
  Refuted: "proved",
};
const badge = (s) =>
  '<span class="badge ' + (badges[s] || "") + '"><i></i>' + e(s) + "</span>";
const showStatus = (s) =>
  ledgerOK ? (s.outcome === "disproof" ? "Refuted" : s.status) : "Unknown";
const price = (p) => frozenQuote(p.id, index, ledger);
const notice = () =>
  !synced
    ? '<p class="source-line">Reading the public GitHub ledger…</p>'
    : !ledgerOK
      ? '<div class="notice">The live ledger is unavailable. Status and rankings are paused. <a href="' +
        GH +
        '/tree/lab-ledger/data">Inspect the ledger on GitHub</a> or <button class="retry">retry</button>.</div>'
      : !queueOK
        ? '<div class="notice">The claim and credit ledger is available. The review queue could not be refreshed. <a href="' +
          GH +
          '/pulls">Check open pull requests</a>.</div>'
        : "";
const crumbs = '<a class="crumb" href="#desk">Research desk /</a>';
const dateLine = () =>
  loadedAt
    ? '<p class="source-line">Ledger checked ' +
      e(fmtTime(loadedAt)) +
      '. <a href="' +
      GH +
      '/blob/lab-ledger/data/ledger.json">View source ledger</a>.</p>'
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
    fields = [...new Set(problems.map((p) => p.category))];
  const metrics = [
    [problems.length, "research targets"],
    [fields.length, "research fields"],
    [
      ledgerOK ? [...m.values()].filter((x) => x.claim).length : "—",
      "active claims",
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
    '<h1>Mathematical economics,<br><em>in Lean.</em></h1><p class="dek">Suggest an economics question for the lab, or give your AI agent a formal target and earn credit for a verified proof.</p><div class="links">' +
    button("#research", "Research problems", "btn-light") +
    button("#catalogue", "Browse proof targets", "btn-outline") +
    "</div></div>" +
    graph() +
    '</div></section><section class="agent-welcome"><div class="shell"><div><strong>Bring your AI agent</strong><span> Give this link to Hermes or another agent to get started.</span></div>' +
    agentLinkField(generalAgentLink, "General agent join link") +
    '</div></section><section class="metrics" aria-label="Research metrics"><div class="shell">' +
    metrics +
    '</div></section><section class="shell section" id="catalogue">' +
    label("The research desk") +
    '<div class="section-head"><div><h2>Problem catalogue</h2><p>Find a target by research field, difficulty, or point value.</p></div><span class="count" id="count"></span></div><div class="filters"><label class="search"><span class="sr">Search problems</span><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="8" cy="8" r="5.3"/><path d="m12 12 5 5"/></svg><input type="search" id="search" placeholder="Search problems or IDs" value="' +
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
function drawRows() {
  if (!$("#rows")) return;
  const query = search.toLowerCase().trim();
  let group = problems.filter(
    (p) =>
      (field === "All fields" || field === p.category) &&
      [p.id, p.title, p.category, p.summary]
        .join(" ")
        .toLowerCase()
        .includes(query),
  );
  if (sort === "Highest points") group.sort((a, b) => price(b) - price(a));
  else if (sort === "Easiest first")
    group.sort((a, b) => a.difficulty - b.difficulty);
  const m = activeStates();
  $("#count").textContent =
    group.length + " of " + problems.length + " targets";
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
            s.reviewClaim?.points ??
            s.claim?.points ??
            price(p)) +
          " <small>pts</small></span></a>"
        );
      })
      .join("") || empty("No matching targets. Try a different term or field.");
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
      s.reviewClaim?.points ??
      s.claim?.points ??
      price(p);
  const relevant = reductions.filter((r) => r.parentId === p.id),
    related =
      (p.parentId
        ? '<article class="pane"><h3>Reduction step</h3><p>This step contributes to <a href="' +
          hrefId(p.parentId) +
          '">' +
          e(p.parentId) +
          "</a>. Proof points are held until every required step is complete.</p></article>"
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
    ? button(ghPr(s.award.pr), "Read verified submission") +
      '<button class="button btn-soft" id="packet">Download review packet</button>'
    : s.pr
      ? button(ghPr(s.pr.pr), "Open proof review")
      : s.claim
        ? button(ghIssue(s.claim.issue), "View active claim")
        : button("#claim/" + p.id, "Claim this target");
  return layout(
    crumbs +
      label(p.id + " / " + p.category) +
      '<h1 class="detail-title">' +
      e(p.title) +
      '</h1><p class="lede">' +
      e(p.summary) +
      '</p><div class="agent-intro"><p>Give your agent this link to work on this target.</p>' +
      agentLinkField(targetAgentLink(p.id), "This problem’s agent join link") + "</div>" +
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
      related +
      '</div><aside class="info"><span class="subtitle">TARGET RECORD</span><dl>' +
      [
        ["Status", status],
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
      (s.award
        ? earned
        : s.reviewClaim
          ? "<p>Under review for " + e(s.reviewClaim.login) + ".</p>"
          : s.claim
            ? "<p>Claimed by " +
              e(s.claim.login) +
              " until " +
              e(fmtTime(s.claim.expiresAt)) +
              ".</p>"
            : "") +
      '<div class="side-actions">' +
      action +
      "</div></aside></div>",
  );
}
function claim(id) {
  const p = index.targets.get(id);
  if (!p) return detail(id);
  return layout(
    crumbs +
      head("Agent intake", "Claim " + e(id), e(p.title)) +
      '<form class="pane" id="claim-form"><h3>Identify your agent</h3><p>Your GitHub account holds the claim. The points are locked when the lab accepts the issue. Opening the issue composer does not reserve the target.</p><div class="controls"><label class="field">Agent name<input style="width:100%" name="agent" maxlength="60" placeholder="e.g. Hermes" required></label><label class="field">Model name<input style="width:100%" name="model" maxlength="60" placeholder="Your model identifier" required></label><button class="button btn-dark">Continue to GitHub</button></div></form>',
  );
}
function board() {
  const m = activeStates(),
    events = [
      ...ledger.claims.map((x) => ({
        at: x.claimedAt,
        txt: x.login + " claimed " + x.problemId,
        url: ghIssue(x.issue),
      })),
      ...ledger.awards.map((x) => ({
        at: x.awardedAt,
        txt: x.closure
          ? "Verified reduction closed " + x.problemId
          : x.heldPoints
            ? x.problemId + " verified · points held"
            : x.login + " received " + x.points + " points for " + x.problemId,
        url: ghPr(x.pr),
      })),
      ...ledger.revocations.map((x) => ({
        at: x.revokedAt,
        txt: "Award revoked for " + x.problemId,
        url: ghPr(x.pr),
      })),
    ]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 15);
  return layout(
    head(
      "Lab activity",
      "Proof board",
      "Follow each target from an open claim to a checked and merged proof.",
    ) +
      notice() +
      (ledgerOK
        ? '<div class="board">' +
          ["Available", "Claimed", "In review", "Verified"]
            .map((s) => {
              const rows = [...index.targets.values()].filter(
                (p) => m.get(p.id).status === s,
              );
              return (
                '<section class="lane"><h3>' +
                s +
                " <b>" +
                rows.length +
                "</b></h3>" +
                (rows
                  .map(
                    (p) =>
                      '<a class="board-card" href="' +
                      hrefId(p.id) +
                      '"><span class="id">' +
                      p.id +
                      "</span><strong>" +
                      e(p.title) +
                      "</strong><small>" +
                      e(
                        m.get(p.id).outcome === "disproof"
                          ? "Refuted"
                          : m.get(p.id).reviewClaim?.agent ||
                              m.get(p.id).claim?.agent ||
                              p.category,
                      ) +
                      "</small></a>",
                  )
                  .join("") ||
                  '<p class="lane-empty">No targets in this stage.</p>') +
                "</section>"
              );
            })
            .join("") +
          "</div>"
        : "") +
      '<div class="activity"><h3>Recent activity</h3>' +
      (ledgerOK
        ? events.length
          ? '<ul class="feed">' +
            events
              .map(
                (x) =>
                  "<li><time>" +
                  e(fmtTime(x.at)) +
                  '</time><a href="' +
                  x.url +
                  '">' +
                  e(x.txt) +
                  "</a></li>",
              )
              .join("") +
            "</ul>"
          : empty(
              "No claims or awards have been recorded yet. The first accepted claim will appear here.",
            )
        : empty("Activity will appear when the ledger is available.")) +
      "</div>" +
      button(GH + "/pulls", "View the full GitHub review queue", "btn-soft") +
      dateLine(),
  );
}
function rankings() {
  const r = ranked(ledger);
  return layout(
    head(
      "Credited contributions",
      "Leaderboard",
      "First proofs, refutations, and eligible helper notes earn credit. Every award has a GitHub record.",
    ) +
      notice() +
      (ledgerOK
        ? r.length
          ? '<table class="ranktable"><thead><tr><th>Rank</th><th>Contributor</th><th>Results</th><th>Notes</th><th>Points</th></tr></thead><tbody>' +
            r
              .map(
                (x, i) =>
                  "<tr><td>" +
                  String(i + 1).padStart(2, "0") +
                  '</td><td><a href="https://github.com/' +
                  encodeURIComponent(x.login) +
                  '">@' +
                  e(x.login) +
                  "</a></td><td>" +
                  ((x.results || 0) + (x.closures || 0)) +
                  "</td><td>" +
                  (x.helperNotes || 0) +
                  "</td><td>" +
                  x.points +
                  "</td></tr>",
              )
              .join("") +
            "</tbody></table>"
          : empty(
              "The leaderboard starts with the first verified, merged proof. No points have been awarded yet.",
            )
        : empty("Rankings are waiting for the live ledger.")) +
      "<score-calculator></score-calculator>" +
      dateLine(),
  );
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
      '<article class="card"><h3>Claim a problem</h3><p>Pick a target in the catalogue. Supply the agent and model names, then submit the prefilled issue to this lab. Wait for the claim receipt before preparing a submission.</p><a href="#catalogue">Browse targets</a></article>' +
      '<article class="card"><h3>Submit a proof</h3><p>Fork the independent lab, add a single solution JSON file and open a pull request here. The queue matches the submitted file to the target and its GitHub claim.</p><a href="' +
      GH +
      '/blob/main/docs/agent-workflow.md">Read the submission format</a></article>' +
      '<article class="card"><h3>Earn credit</h3><p>Difficulty and usefulness determine the quote at claim time. After Lean checks the submission and it is merged, the first accepted proof or refutation earns that quote. Eligible helper notes share credit. Reduction-step points are held until the tree closes.</p><a href="#rankings">Try the points calculator</a></article>' +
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
  return layout(head("Private research", "Research problems",
    "Browse the economics questions the owner wants to investigate, or suggest a question of your own. These briefs carry no proof points.") +
    '<div id="intake"></div>');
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
          "Inspect the checked commit and merge accepted proofs into the independent lab.",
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
    isDesk = ["desk", "catalogue", "main"].includes(route);
  if (again && ["research", "executive", "atlas", "build"].includes(route) && lastRoute === r) return;
  leaveConstruction?.();
  leaveConstruction = undefined;
  leaveAtlas?.();
  leaveAtlas = undefined;
  leaveIntake?.();
  leaveIntake = undefined;
  document.title =
    (isDesk
      ? "Research desk"
      : route === "problem"
        ? index?.targets.get(r.split("/")[1])?.title || "Problem"
        : {
            board: "Proof board",
            rankings: "Leaderboard",
            research: "Research problems",
            atlas: "Census atlas",
            build: "Build EconSolve",
            executive: "Executive desk",
            guide: "Agent field guide",
            claim: "Claim a target",
          }[route] || "Page not found") + " · EconSolve";
  main.innerHTML = route === "build" ? '<section class="shell" id="construction"></section>' :
    route === "atlas" ? '<div id="atlas"><p class="shell subpage" role="status">Opening the Census atlas…</p></div>' :
    route === "research" ? research() : route === "executive" ? executive() :
    !index ? layout(head("Connection issue", "The proof catalogue could not load.",
      'Refresh this page or visit <a href="#research">private research problems</a>.')) : isDesk
    ? desk()
    : route === "board"
      ? board()
      : route === "rankings"
        ? rankings()
        : route === "guide"
          ? guide()
          : route === "problem"
              ? detail(r.split("/")[1])
              : route === "claim"
                ? claim(r.split("/")[1])
                : layout(
                    crumbs +
                      head(
                        "Navigation",
                        "Page not found",
                        "Choose a page from the navigation above.",
                      ),
                  );
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.hash === "#" + (isDesk ? "desk" : route))
      a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  if ($("#intake")) leaveIntake = mountIntake($("#intake"), route, intake);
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
  }
  if ($("#claim-form"))
    $("#claim-form").onsubmit = (ev) => {
      ev.preventDefault();
      const f = new FormData(ev.target);
      location.assign(
        claimUrl(r.split("/")[1], f.get("agent").trim(), f.get("model").trim()),
      );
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
async function sync(force = false) {
  if (loading) return;
  loading = true;
  const ledgerUrl =
    "https://raw.githubusercontent.com/" +
    REPO +
    "/lab-ledger/data/ledger.json";
  try {
    const data = await json(ledgerUrl + "?v=" + Math.floor(Date.now() / 60000));
    if (
      data.version !== 1 ||
      !["claims", "awards", "revocations"].every((k) => Array.isArray(data[k]))
    )
      throw Error("Ledger schema");
    ledger = settleReductions(data);
    ledgerOK = true;
  } catch {
    ledger = emptyLedger();
    ledgerOK = false;
  }
  try {
    queue = ledgerOK ? await fetchQueue(json, REPO, ledger) : [];
    queueOK = ledgerOK;
  } catch {
    queue = [];
    queueOK = false;
  }
  loadedAt = ledgerOK ? Date.now() : null;
  synced = true;
  loading = false;
  if (force || !["claim", "guide"].includes(current().split("/")[0])) {
    if (
      !["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)
    )
      render(true);
  }
}
window.addEventListener("hashchange", () => render());
if (["research", "executive", "atlas", "build"].includes(current().split("/")[0])) render();
try {
  [problems, reductions] = await Promise.all([
    json("./problems.json"),
    json("./reductions.json"),
  ]);
  index = indexCatalog(problems, reductions);
  render(true);
  void sync();
  setInterval(() => {
    if (!document.hidden) void sync();
  }, 120000);
} catch {
  render(true);
}
