// This queue is informational. Only the trusted GitHub workflow can verify Lean and award points.
const sha = (s) => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
const integer = (v) => Number.isSafeInteger(v) && v > 0;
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
        (k) => !["claim", "tactics", "polarity", "helperNotes"].includes(k),
      ) ||
      !integer(x.claim) ||
      !Array.isArray(x.tactics) ||
      !x.tactics.length ||
      x.tactics.length > 100 ||
      !x.tactics.every(
        (t) => typeof t === "string" && t.length > 0 && t.length <= 240,
      )
    )
      return null;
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
    return { claim: x.claim, polarity };
  } catch {
    return null;
  }
}

async function inspect(read, root, pr) {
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

/** List eligible standalone proof PRs, reading file names and immutable JSON blobs.
 * The caller supplies its read-only JSON fetcher. A failed or incomplete refresh rejects.
 */
export async function fetchQueue(json, repository, ledger) {
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || repository.includes(".."))
    throw Error("Invalid repository name.");
  const revoked = new Set(ledger.revocations.map((r) => r.pr));
  const awarded = new Set(
    ledger.awards
      .filter((a) => a.closure || !revoked.has(a.pr))
      .map((a) => a.problemId),
  );
  const claims = ledger.claims.filter((c) => !awarded.has(c.problemId));
  if (!claims.length) return [];
  const byAuthor = new Map(),
    byIssue = new Map();
  for (const c of claims) {
    if (!integer(c.userId) || !integer(c.issue)) continue;
    if (!byAuthor.has(c.userId)) byAuthor.set(c.userId, []);
    byAuthor.get(c.userId).push(c);
    byIssue.set(c.issue, c);
  }
  if (!byIssue.size) return [];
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
      root + "/pulls?state=open&base=main&per_page=100&page=" + page,
    );
    if (!Array.isArray(list))
      throw Error("GitHub did not return a pull-request list.");
    for (const p of list) {
      const ms = Date.parse(p.created_at);
      if (
        !integer(p.number) ||
        seen.has(p.number) ||
        p.state !== "open" ||
        p.base?.ref !== "main" ||
        p.base.repo?.full_name?.toLowerCase() !== repository.toLowerCase() ||
        !sha(p.base.sha) ||
        !sha(p.head?.sha) ||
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
      if (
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
        problemId: c.problemId,
        claim: c.issue,
        pr: p.number,
        userId: c.userId,
        login: p.user.login,
        at: p.created_at,
        outcome: file.polarity,
      });
    }
  }
  await Promise.all([worker(), worker()]);
  return queue.sort(
    (a, b) => Date.parse(a.at) - Date.parse(b.at) || a.pr - b.pr,
  );
}
