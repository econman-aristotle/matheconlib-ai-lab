// This queue is informational. Only the trusted GitHub workflow can verify Lean and award points.
// Main remains eligible for legacy/manual proof awards. Only submissions can auto-merge.
export const submissionsBranch = "submissions";
export const isProofBranch = (branch) => branch === "main" || branch === submissionsBranch;
export const proofStatusContext = (branch) => branch === submissionsBranch
  ? "EconSolve / Submission proof"
  : "matheconlib / Lean proof";

const sha = (s) => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
const integer = (v) => Number.isSafeInteger(v) && v > 0;
const attribution = (s) => typeof s === "string" && /^[A-Za-z0-9][A-Za-z0-9 ._:/()+-]{0,79}$/.test(s);
const githubUser = (u) => integer(u?.id) && (!u.type || u.type === "User") &&
  typeof u.login === "string" && /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(u.login);
export const withinClaim = (c, ms) =>
  Date.parse(c.claimedAt) <= ms &&
  ms < Date.parse(c.expiresAt) &&
  (!c.releasedAt || ms < Date.parse(c.releasedAt));
const snapshotCache = new Map();
const backoffUntil = new Map();
function remember(key, value) {
  if (snapshotCache.size >= 600)
    snapshotCache.delete(snapshotCache.keys().next().value);
  snapshotCache.set(key, value);
  return value;
}
function solutionClaim(blob, expectedSha) {
  if (
    !blob ||
    blob.sha !== expectedSha ||
    blob.encoding !== "base64" ||
    !Number.isSafeInteger(blob.size) ||
    blob.size < 1 ||
    blob.size > 25000 ||
    typeof blob.content !== "string" ||
    blob.content.length > 37000
  )
    return null;
  try {
    const bytes = Uint8Array.from(atob(blob.content), (c) => c.charCodeAt(0));
    if (bytes.length !== blob.size) return null;
    const x = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    );
    if (
      !x ||
      typeof x !== "object" ||
      Array.isArray(x) ||
      Object.keys(x).some(
        (k) => !["claim", "agent", "model", "tactics", "polarity", "helperNotes"].includes(k),
      ) ||
      !Array.isArray(x.tactics) ||
      !x.tactics.length ||
      x.tactics.length > 100 ||
      !x.tactics.every(
        (t) => typeof t === "string" && t.length > 0 && t.length <= 240,
      )
    )
      return null;
    const claimed = Object.hasOwn(x,"claim");
    if (claimed ? (!integer(x.claim) || "agent" in x || "model" in x)
                : (!attribution(x.agent) || !attribution(x.model))) return null;
    const polarity = x.polarity === undefined ? "proof" : x.polarity;
    const notes = x.helperNotes === undefined ? [] : x.helperNotes;
    if (
      !["proof", "disproof"].includes(polarity) ||
      !Array.isArray(notes) ||
      notes.length > 8 ||
      !notes.every(
        (n) =>
          n &&
          Object.keys(n).sort().join(",") === "comment,start" &&
          integer(n.comment) &&
          integer(n.start) &&
          n.start <= x.tactics.length,
      ) ||
      new Set(notes.map((n) => n.comment)).size !== notes.length
    )
      return null;
    return claimed ? { claim: x.claim, polarity } :
      { claim: null, polarity, agent: x.agent, model: x.model };
  } catch {
    return null;
  }
}

export async function inspect(read, root, pr) {
  const key = [root, pr.number, pr.base.sha, pr.head.sha].join("/");
  if (snapshotCache.has(key)) return snapshotCache.get(key);
  const files = await read(root + "/pulls/" + pr.number + "/files?per_page=2");
  if (!Array.isArray(files))
    throw Error("GitHub did not return pull-request files.");
  if (files.length !== 1) return remember(key, null);
  const f = files[0],
    problemId = /^solutions\/(MEL-[0-9]{3,6})\.json$/.exec(f.filename)?.[1];
  if (!problemId || !["added", "modified"].includes(f.status) || !sha(f.sha))
    return remember(key, null);
  const result = solutionClaim(await read(root + "/git/blobs/" + f.sha), f.sha);
  return remember(
    key,
    result ? { problemId, ...result, modified: f.status === "modified" } : null,
  );
}

function officialRun(status, repository, context) {
  const prefix = "https://github.com/" + repository.toLowerCase() + "/actions/runs/";
  const target = status?.target_url;
  return status?.context === context && typeof target === "string" &&
    target.toLowerCase().startsWith(prefix) && /^[1-9][0-9]*$/.test(target.slice(prefix.length));
}

export async function proofVerdict(read, root, repository, head, evidence, branch = evidence?.baseBranch) {
  const proofContext = proofStatusContext(branch);
  const base = root + "/commits/" + head;
  const combined = await read(base + "/status");
  if (combined?.sha !== head || !Array.isArray(combined.statuses) ||
      (combined.repository?.full_name && combined.repository.full_name.toLowerCase() !== repository.toLowerCase()))
    return "pending";
  // The combined status includes unrelated checks. Only the most recent Lean context matters.
  const latest = combined.statuses.filter(s => s?.context === proofContext).sort((a,b) =>
    (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0) || (b.id || 0) - (a.id || 0)
  )[0];
  if (!officialRun(latest, repository, proofContext) || !["success","failure","error"].includes(latest.state)) return "pending";
  let creator = latest.creator;
  // GitHub may omit creators from combined statuses. Verify the identical record
  // rather than falling back to an older successful run or trusting an avatar URL.
  if (!creator && integer(latest.id)) {
    const detailed = await read(base + "/statuses?per_page=100");
    if (Array.isArray(detailed))
      creator = detailed.find(s => s?.id === latest.id && s.context === latest.context &&
        s.state === latest.state && s.target_url === latest.target_url)?.creator;
  }
  if (creator?.login !== "github-actions[bot]" || (creator.type && creator.type !== "Bot")) return "pending";
  if (evidence) {
    evidence.run = Number(latest.target_url.split("/").at(-1));
    evidence.checkedAt = latest.created_at;
  }
  return latest.state === "success" ? "passed" : "failed";
}

// Read only the lab's public projection. The separate award ledger remains the
// authority for points. A bad snapshot is rejected as a unit, never as zero PRs.
export function reviewSnapshot(value, repository) {
  const stamp = v => typeof v === "string" && Number.isFinite(Date.parse(v));
  const seen = new Set();
  const fail = () => { throw Error("Incomplete proof review snapshot."); };
  if (value?.version !== 1 || value.repository !== repository || !stamp(value.asOf) ||
      !Array.isArray(value.submissions) || !Array.isArray(value.players) ||
      value.count !== value.submissions.length || Date.parse(value.asOf) > Date.now() + 300000) fail();
  for (const q of value.submissions) {
    if (!q || !integer(q.pr) || seen.has(q.pr) || !sha(q.head) ||
        !githubUser({id:q.userId, login:q.login}) || !/^MEL-[0-9]{3,6}$/.test(q.problemId) ||
        (q.baseBranch !== undefined && !isProofBranch(q.baseBranch)) ||
        !stamp(q.at) || !["proof","disproof"].includes(q.outcome) ||
        !["open","closed","merged","superseded"].includes(q.state) ||
        !["passed","failed","pending"].includes(q.check) ||
        (q.check !== "pending" && (!integer(q.run) || !stamp(q.checkedAt))) ||
        (q.state === "merged" && (!stamp(q.mergedAt) || !sha(q.mergeCommit))) ||
        (q.state === "closed" && !stamp(q.closedAt)) ||
        (q.claim === null ? !attribution(q.agent) || !attribution(q.model) : !integer(q.claim))) fail();
    seen.add(q.pr);
  }
  for (const p of value.players) {
    if (!p || !githubUser({id:p.userId,login:p.login}) || !Array.isArray(p.roles) ||
        !p.roles.every(role=>typeof role === "string" && role.length <= 40)) fail();
  }
  return value;
}

export function pendingReviews(snapshot, ledger, targets) {
  const revoked = new Set(ledger.revocations.map(a => a.pr));
  const settled = new Set(ledger.awards.filter(a=>a.closure || !revoked.has(a.pr)).map(a => a.problemId));
  const recorded = new Set([...ledger.awards,...ledger.revocations].map(a => a.pr));
  const claims = new Map(ledger.claims.map(c => [c.issue,c]));
  return snapshot.submissions.filter(q => {
    if (!targets.has(q.problemId) || settled.has(q.problemId) || recorded.has(q.pr) ||
        !["open","merged"].includes(q.state)) return false;
    if (q.claim === null) return true;
    const c = claims.get(q.claim);
    return c?.userId === q.userId && c.problemId === q.problemId && withinClaim(c,Date.parse(q.at));
  });
}

/** List eligible standalone proof PRs, reading file names and immutable JSON blobs.
 * The caller supplies its read-only JSON fetcher. A failed or incomplete refresh rejects.
 * Optional check results run last and never change membership or issue credit.
 */
export async function fetchQueue(json, repository, ledger, {verdicts = false, direct = false, targets = []} = {}) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || repository.includes(".."))
    throw Error("Invalid repository name.");
  const revoked = new Set(ledger.revocations.map((r) => r.pr));
  const awarded = new Set(
    ledger.awards
      .filter((a) => a.closure || !revoked.has(a.pr))
      .map((a) => a.problemId),
  );
  const claims = ledger.claims.filter((c) => !awarded.has(c.problemId));
  const directTargets = new Set(direct === true && verdicts === true && Array.isArray(targets)
    ? targets.filter(t=>typeof t === "string" && /^MEL-[0-9]{3,6}$/.test(t) && !awarded.has(t)) : []);
  if (!claims.length && !directTargets.size) return [];
  const byAuthor = new Map(),
    byIssue = new Map();
  for (const c of claims) {
    if (!integer(c.userId) || !integer(c.issue)) continue;
    if (!byAuthor.has(c.userId)) byAuthor.set(c.userId, []);
    byAuthor.get(c.userId).push(c);
    byIssue.set(c.issue, c);
  }
  if (!byIssue.size && !directTargets.size) return [];
  const root = "https://api.github.com/repos/" + repository;
  if ((backoffUntil.get(root) || 0) > Date.now())
    throw Error("GitHub has limited queue requests. Try again later.");
  // At most two in-flight inspections; completed SHA pairs are reused on later refreshes.
  let reads = 0,
    stopped = false;
  const read = async (url) => {
    if (stopped || ++reads > 24) {
      stopped = true;
      throw Error("Queue refresh request limit reached.");
    }
    try {
      return await json(url);
    } catch (e) {
      stopped = true;
      if (
        [403, 429].includes(e?.status) ||
        /\bHTTP (?:403|429)\b/i.test(String(e?.message))
      )
        backoffUntil.set(root, Date.now() + 10 * 60 * 1000);
      throw e;
    }
  };
  const candidates = [],
    seen = new Set();
  for (let page = 1; ; page++) {
    const list = await read(
      root + "/pulls?state=open&per_page=100&page=" + page,
    );
    if (!Array.isArray(list))
      throw Error("GitHub did not return a pull-request list.");
    for (const p of list) {
      const ms = Date.parse(p.created_at);
      if (
        !integer(p.number) ||
        seen.has(p.number) ||
        p.state !== "open" ||
        !isProofBranch(p.base?.ref) ||
        p.base.repo?.full_name?.toLowerCase() !== repository.toLowerCase() ||
        !sha(p.base.sha) ||
        !sha(p.head?.sha) ||
        !(directTargets.size && githubUser(p.user) && Number.isFinite(ms)) &&
        !byAuthor.get(p.user?.id)?.some((c) => withinClaim(c, ms))
      )
        continue;
      seen.add(p.number);
      candidates.push(p);
    }
    if (list.length < 100) break;
  }
  let next = 0;
  const queue = [];
  async function worker() {
    while (!stopped && next < candidates.length) {
      const p = candidates[next++],
        file = await inspect(read, root, p);
      if (!file) continue;
      const c = byIssue.get(file.claim);
      if (file.claim === null) {
        if (!directTargets.has(file.problemId) || !githubUser(p.user)) continue;
      } else if (
        !c ||
        c.userId !== p.user.id ||
        c.problemId !== file.problemId ||
        !withinClaim(c, Date.parse(p.created_at))
      )
        continue;
      if (
        file.modified &&
        !ledger.revocations.some((r) => r.problemId === file.problemId)
      )
        continue;
      queue.push({
        problemId: file.problemId,
        claim: file.claim,
        ...(file.claim === null ? {agent:file.agent, model:file.model} : {}),
        pr: p.number,
        userId: p.user.id,
        login: p.user.login,
        at: p.created_at,
        outcome: file.polarity,
      });
    }
  }
  await Promise.all([worker(), worker()]);
  queue.sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.pr - b.pr,
  );
  if (!verdicts || !queue.length) return queue;
  const revisions = new Map(candidates.map(p => [p.number, p]));
  const grouped = new Map();
  for (const row of queue) {
    row.check = "pending";
    const p = revisions.get(row.pr), key = p.base.ref + "/" + p.head.sha;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  // The optional phase consumes only the remaining reads. Failure here cannot
  // poison the main queue's backoff or discard a successfully fetched submission.
  let limited = false;
  const optional = async url => {
    if (limited || reads >= 24) return null;
    reads++;
    try { return await json(url); }
    catch (e) {
      if ([403,429].includes(e?.status) || /\bHTTP (?:403|429)\b/i.test(String(e?.message))) limited = true;
      return null;
    }
  };
  const jobs = grouped.values();
  async function checkWorker() {
    for (const rows of jobs) {
      if (limited || reads >= 24) break;
      const p = revisions.get(rows[0].pr);
      const check = await proofVerdict(optional, root, repository, p.head.sha, undefined, p.base.ref)
        .catch(() => "pending");
      for (const row of rows) row.check = check;
    }
  }
  await Promise.all([checkWorker(),checkWorker()]);
  return queue;
}
