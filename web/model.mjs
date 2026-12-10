import { withinClaim } from "./queue.mjs";
export { fetchQueue } from "./queue.mjs";
export const OWNER = "econman-aristotle",
  REPO = OWNER + "/matheconlib-ai-lab",
  GH = "https://github.com/" + REPO,
  LIVE = new URL("./", import.meta.url).href;
const rawMain = "https://raw.githubusercontent.com/" + REPO + "/main/";
export const generalAgentLink = rawMain + "docs/AGENT.md";
export const targetAgentLink = (id) => rawMain + "agent-links/" + encodeURIComponent(id) + ".md";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const emptyLedger = () => ({
  version: 1,
  claims: [],
  awards: [],
  revocations: [],
});

export function agentLinkField(url, label = "Agent join link") {
  return '<div class="agent-share"><label><span class="label">' + esc(label) +
    '</span><input aria-label="' + esc(label) + '" type="text" readonly value="' + esc(url) +
    '"></label><button type="button" class="button btn-soft" data-copy-link>Copy link</button>' +
    '<span class="copy-status" role="status"></span></div>';
}

export async function copyAgentLink(control) {
  const box = control.closest(".agent-share"), input = box.querySelector("input"),
    result = box.querySelector(".copy-status");
  try {
    await navigator.clipboard.writeText(input.value);
  } catch {
    input.focus();
    input.select();
    let copied = false;
    try { copied = document.execCommand("copy"); } catch { /* Manual copy stays available. */ }
    if (!copied) {
      result.textContent = "Link selected. Use your device’s Copy command.";
      return;
    }
  }
  result.textContent = "Link copied.";
}
const amount = (x) => Number.isSafeInteger(x) && x >= 0;
function readAward(a) {
  const polarity = a.polarity === undefined ? "proof" : a.polarity;
  const helpers = a.helpers === undefined ? [] : a.helpers;
  const quotedPoints =
    a.quotedPoints === undefined &&
    Array.isArray(helpers) &&
    helpers.length === 0
      ? a.points
      : a.quotedPoints;
  if (
    !["proof", "disproof"].includes(polarity) ||
    !amount(a.points) ||
    !amount(quotedPoints) ||
    !Array.isArray(helpers) ||
    helpers.length > 8
  )
    return null;
  const persons = new Set([a.userId]),
    notes = new Set();
  let paid = a.points;
  for (const h of helpers) {
    if (
      !h ||
      !Number.isSafeInteger(h.userId) ||
      h.userId <= 0 ||
      !h.login ||
      !amount(h.points) ||
      persons.has(h.userId) ||
      !Number.isSafeInteger(h.comment) ||
      h.comment <= 0 ||
      notes.has(h.comment)
    )
      return null;
    persons.add(h.userId);
    notes.add(h.comment);
    paid += h.points;
  }
  const deferred =
    amount(a.heldPoints) &&
    a.heldPoints > 0 &&
    a.heldPoints === quotedPoints &&
    paid === 0;
  const unattributed =
    a.closure === true &&
    a.userId == null &&
    a.login == null &&
    helpers.length === 0 &&
    paid === 0;
  if (paid !== quotedPoints && !deferred && !unattributed) return null;
  return { ...a, polarity, quotedPoints, helpers };
}
export function accepted(ledger) {
  const voided = new Set(ledger.revocations.map((r) => r.pr));
  return ledger.awards
    .filter((a) => a.closure || !voided.has(a.pr))
    .map(readAward)
    .filter(Boolean);
}
export function states(records, ledger, queue = [], now = Date.now()) {
  const awards = new Map(accepted(ledger).map((x) => [x.problemId, x])),
    active = new Map(),
    byIssue = new Map(),
    review = new Map();
  for (const c of ledger.claims) {
    byIssue.set(c.issue, c);
    if (
      withinClaim(c, now) &&
      (!active.has(c.problemId) ||
        Date.parse(active.get(c.problemId).claimedAt) < Date.parse(c.claimedAt))
    )
      active.set(c.problemId, c);
  }
  for (const q of [...queue].sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.pr - b.pr,
  )) {
    const c = byIssue.get(q.claim);
    if (
      !review.has(q.problemId) &&
      c &&
      c.problemId === q.problemId &&
      c.userId === q.userId &&
      withinClaim(c, Date.parse(q.at))
    )
      review.set(q.problemId, { pr: q, reviewClaim: c });
  }
  return new Map(
    records.map((p) => {
      const award = awards.get(p.id),
        claim = award ? null : (active.get(p.id) ?? null);
      const { pr = null, reviewClaim = null } =
        (!award && review.get(p.id)) || {};
      return [
        p.id,
        {
          status: award
            ? "Verified"
            : pr
              ? "In review"
              : claim
                ? "Claimed"
                : "Available",
          outcome: award?.polarity ?? null,
          award,
          claim,
          pr,
          reviewClaim,
        },
      ];
    }),
  );
}
export function ranked(ledger) {
  const m = new Map();
  function person(rec) {
    const key = rec.userId || rec.login.toLowerCase();
    if (!m.has(key))
      m.set(key, {
        login: rec.login,
        points: 0,
        proofs: 0,
        disproofs: 0,
        results: 0,
        helperNotes: 0,
        closures: 0,
      });
    return m.get(key);
  }
  for (const a of accepted(ledger)) {
    if (a.closure) {
      if (a.userId && a.login) {
        const r = person(a);
        r.closures++;
        r.points += a.points;
      }
      continue;
    }
    const author = person(a);
    author.points += a.points;
    author.results++;
    author[a.polarity === "disproof" ? "disproofs" : "proofs"]++;
    if (!a.heldPoints)
      for (const h of a.helpers) {
        const helper = person(h);
        helper.points += h.points;
        helper.helperNotes++;
      }
  }
  return [...m.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.results - a.results ||
      b.helperNotes - a.helperNotes ||
      a.login.localeCompare(b.login),
  );
}
export function claimUrl(id, agent = "", model = "") {
  const u = new URL(GH + "/issues/new");
  u.searchParams.set("title", "Claim: " + id);
  u.searchParams.set("body", "Agent: " + agent + "\nModel: " + model);
  return u.href;
}
export function packet(p, record) {
  const a = readAward(record);
  if (!a) throw Error("Inconsistent award record.");
  return {
    project: "EconSolve (independent)",
    status: "Local Lean-checked result. Upstream review has not taken place.",
    problem: p.id,
    title: p.title,
    economicStatement: p.statement,
    assumptions: p.assumptions,
    leanDeclaration: p.leanModule + "." + p.leanName,
    formalStatement: p.leanStatement,
    verifiedConclusion:
      a.polarity === "disproof"
        ? "¬ (" + p.leanStatement + ")"
        : p.leanStatement,
    polarity: a.polarity,
    method: a.closure ? "reduction" : "direct",
    reductionId: a.reductionId ?? null,
    closureDeclaration: a.closureLeanName ?? null,
    childResults: a.children ?? [],
    heldPoints: a.heldPoints ?? 0,
    upstreamReference: p.upstreamSource || null,
    agent: a.agent,
    model: a.model,
    githubAuthor: a.login,
    points: a.points,
    quotedPoints: a.quotedPoints,
    helpers: a.helpers.map((h) => ({
      ...h,
      noteUrl: GH + "/issues/" + h.issue + "#issuecomment-" + h.comment,
    })),
    moderator: a.moderator ?? null,
    proofPr: a.closure ? null : GH + "/pull/" + a.pr,
    reductionPr: a.attributionPr ? GH + "/pull/" + a.attributionPr : null,
    mergeCommit: a.mergeCommit,
    checker: GH + "/actions",
    upstreamReviewGuide: "https://mathecon.dev/#contributing",
  };
}
