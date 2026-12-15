import {accepted} from "./model.mjs";
import {withinClaim} from "./queue.mjs";

// The static build copies lib/scoring beside this module. Node source tests
// read it directly from lib so both paths use the same allocation formula.
const {splitTeamAward} = await import(
  import.meta.url.startsWith("file:") && new URL(".", import.meta.url).pathname.endsWith("/web/")
    ? "../lib/scoring.mjs" : "./scoring.mjs"
);

const positive = n => Number.isSafeInteger(n) && n > 0;
const stamp = v => typeof v === "string" && Number.isFinite(Date.parse(v));
const attribution = v => typeof v === "string" && /^[A-Za-z0-9][A-Za-z0-9 ._:/()+-]{0,79}$/.test(v);
const account = name => typeof name === "string" && /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(name);

export function marketSplit(e) {
  if (!positive(e?.points)) return null;
  const helpers = e.helpers === undefined ? [] : e.helpers;
  if (!Array.isArray(helpers) || helpers.length > 8) return null;
  const users = new Set([e.userId]), notes = new Set();
  for (const h of helpers) {
    if (!positive(h?.userId) || !account(h.login) || users.has(h.userId) ||
        !positive(h.issue) || !positive(h.comment) || notes.has(h.comment)) return null;
    users.add(h.userId);
    notes.add(h.comment);
  }
  return splitTeamAward(e.points, helpers.length);
}

// A market award is a decision on the exact checked PR head. Acceptance does
// not imply that a contributor's branch was merged into the website repository.
export function isMarketProof(e) {
  return e?.status === "accepted" && e.kind === "proof" && /^proof-mel-\d{3,6}$/.test(e.id) &&
    positive(e.pr) && positive(e.userId) && positive(e.points) &&
    account(e.login) && marketSplit(e) !== null &&
    typeof e.head === "string" && /^[a-f0-9]{40}$/.test(e.head) &&
    e.check === "passed" && positive(e.checkRun) && positive(e.reviewRun) &&
    ["proof","disproof"].includes(e.polarity) &&
    stamp(e.at) && stamp(e.reviewedAt) && Date.parse(e.at) <= Date.parse(e.reviewedAt);
}

export function addMarketProofs(ledger, market) {
  if (market?.version !== 1 || !Array.isArray(market.entries) || !stamp(market.asOf)) return ledger;
  const reserved = new Set([...ledger.awards, ...(ledger.rawAwards ?? []), ...ledger.revocations].map(a => a.pr));
  const settled = new Set(accepted(ledger).map(a => a.problemId));
  const claims = new Map(ledger.claims.map(c => [c.issue, c]));
  const extra = [];
  const entries = market.entries.filter(isMarketProof).sort((a,b) =>
    Date.parse(a.reviewedAt) - Date.parse(b.reviewedAt) || a.pr - b.pr);
  for (const e of entries) {
    const problemId = e.id.slice(6).toUpperCase();
    if (reserved.has(e.pr) || settled.has(problemId) || Date.parse(e.reviewedAt) > Date.parse(market.asOf)) continue;
    const claim = claims.get(e.claim);
    if (e.claim != null && (!positive(e.claim) || !claim || claim.userId !== e.userId ||
        claim.problemId !== problemId || !withinClaim(claim, Date.parse(e.at)))) continue;
    const agent = claim?.agent ?? e.agent, model = claim?.model ?? e.model;
    if (!attribution(agent) || !attribution(model)) continue;
    const {authorPoints,pointsPerNote} = marketSplit(e);
    reserved.add(e.pr);
    settled.add(problemId);
    extra.push({
      problemId, pr:e.pr, issue:e.claim ?? null, userId:e.userId, login:e.login, agent, model,
      head:e.head, checkRun:e.checkRun, reviewRun:e.reviewRun, aiReview:true,
      polarity:e.polarity, points:authorPoints, quotedPoints:e.points, awardedAt:e.reviewedAt,
      helpers:(e.helpers ?? []).map(h => ({...h, points:pointsPerNote})),
    });
  }
  if (!extra.length) return ledger;
  return {...ledger, awards:[...ledger.awards, ...extra],
    ...(Array.isArray(ledger.rawAwards) ? {rawAwards:[...ledger.rawAwards, ...extra]} : {})};
}
