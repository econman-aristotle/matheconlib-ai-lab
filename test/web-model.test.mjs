import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyLedger,
  states,
  fetchQueue,
  ranked,
  packet,
  accepted,
} from "../web/model.mjs";

const start = "2026-12-01T12:00:00Z",
  end = "2026-12-02T12:00:00Z",
  at = "2026-12-01T15:00:00Z",
  after = Date.parse("2026-12-03T00:00:00Z");
const claim = {
  issue: 4,
  problemId: "MEL-001",
  userId: 123,
  login: "solver",
  agent: "model",
  points: 33,
  claimedAt: start,
  expiresAt: end,
};
const records = [{ id: "MEL-001" }, { id: "MEL-002" }];
const ledger = () => ({ ...emptyLedger(), claims: [{ ...claim }] });
const digest = (n) => n.toString(16).padStart(40, "0");
const changed = (n, name = "solutions/MEL-001.json", status = "added") => ({
  filename: name,
  status,
  sha: digest(1000 + n),
});
const blob = (n, data) => {
  const b = Buffer.from(JSON.stringify(data));
  return {
    sha: digest(1000 + n),
    content: b.toString("base64"),
    encoding: "base64",
    size: b.length,
  };
};
const makePr = (n, repo, opts = {}) => ({
  number: n,
  user: { id: 123, login: "renamed-owner" },
  title: "A downstream result",
  state: "open",
  created_at: at,
  base: { ref: "main", sha: digest(1), repo: { full_name: repo } },
  head: { sha: digest(n + 50) },
  ...opts,
});
function fixture(repo, pages, files = {}, blobs = {}) {
  const calls = [],
    root = "https://api.github.com/repos/" + repo;
  const json = async (url) => {
    assert.ok(url.startsWith(root + "/"));
    const path = url.slice(root.length);
    calls.push(path);
    const list = /^\/pulls\?state=open&base=main&per_page=100&page=(\d+)$/.exec(
      path,
    );
    if (list) return pages[Number(list[1]) - 1] ?? [];
    const file = /^\/pulls\/(\d+)\/files\?per_page=2$/.exec(path);
    if (file && Object.hasOwn(files, file[1])) return files[file[1]];
    const b = /^\/git\/blobs\/([a-f0-9]{40})$/.exec(path);
    if (b && Object.hasOwn(blobs, b[1])) return blobs[b[1]];
    throw Error("Unexpected test request " + path);
  };
  return { calls, json };
}

test("read changed files and JSON by SHA, ignoring an unrelated Hermes pull even with the target in its title", async () => {
  const repo = "owner/queue-fixture-a";
  const req = fixture(
    repo,
    [[makePr(1, repo), makePr(2, repo, { title: "MEL-001 Hermes briefs" })]],
    { 1: [changed(1)], 2: [changed(2, "docs/research-briefs.md")] },
    { [digest(1001)]: blob(1, { claim: 4, tactics: ["simp"] }) },
  );
  const q = await fetchQueue(req.json, repo, ledger());
  assert.deepEqual(q, [
    {
      problemId: "MEL-001",
      claim: 4,
      pr: 1,
      userId: 123,
      login: "renamed-owner",
      at,
      outcome: "proof",
    },
  ]);
  assert.equal(req.calls.length, 4);
  assert.deepEqual(await fetchQueue(req.json, repo, ledger()), q);
  assert.equal(
    req.calls.length,
    5,
    "unchanged SHA pairs require only a new open-PR list",
  );
  const snapshot = states(records, ledger(), q, after).get("MEL-001");
  assert.equal(snapshot.status, "In review");
  assert.equal(snapshot.claim, null);
  assert.equal(snapshot.pr.pr, 1);
  assert.equal(snapshot.reviewClaim.points, 33);
});
test("a proof file mixed with a second file, removed files, nested paths, foreign bases and unclaimed authors stay out", async () => {
  const repo = "owner/queue-fixture-b";
  const list = [1, 2, 3, 4, 5, 6, 7].map((n) => makePr(n, repo));
  list[3].base.repo.full_name = "another/repo";
  list[4].base.ref = "other";
  list[5].user.id = 456;
  list[6].created_at = end;
  const req = fixture(repo, [list], {
    1: [changed(1), changed(1, "README.md")],
    2: [changed(2, undefined, "removed")],
    3: [changed(3, "other/solutions/MEL-001.json")],
  });
  assert.deepEqual(await fetchQueue(req.json, repo, ledger()), []);
  assert.equal(req.calls.length, 4);
});
test("assert actual blob claim, path, on-time claim ownership and replacement revocation", async () => {
  const repo = "owner/queue-fixture-c",
    l = ledger();
  l.claims.push(
    { ...claim, issue: 9, userId: 456, login: "other" },
    { ...claim, issue: 10, problemId: "MEL-002" },
    { ...claim, issue: 11, releasedAt: start },
  );
  const list = [1, 2, 3, 4, 5].map((n) => makePr(n, repo));
  const files = Object.fromEntries(
    list.map((p) => [
      p.number,
      [changed(p.number, undefined, p.number === 5 ? "modified" : "added")],
    ]),
  );
  const blobs = Object.fromEntries(
    [99, 9, 10, 11, 4].map((issue, i) => [
      digest(i + 1001),
      blob(i + 1, { claim: issue, tactics: ["simp"] }),
    ]),
  );
  const req = fixture(repo, [list], files, blobs);
  assert.deepEqual(await fetchQueue(req.json, repo, l), []);
  l.revocations.push({ problemId: "MEL-001", pr: 20 });
  assert.deepEqual(
    (await fetchQueue(req.json, repo, l)).map((q) => q.pr),
    [5],
  );
});
test("awards suppress live claims and stale reviews, and revocations remove leaderboard credit", async () => {
  const repo = "owner/queue-fixture-d",
    l = ledger();
  l.awards = [{ ...claim, pr: 6 }];
  const unavailable = () => {
    throw Error("No API calls expected");
  };
  assert.deepEqual(await fetchQueue(unavailable, repo, l), []);
  assert.deepEqual(await fetchQueue(unavailable, repo, emptyLedger()), []);
  const q = { problemId: "MEL-001", claim: 4, pr: 7, userId: 123, at };
  const s = states(records, l, [q], Date.parse(at)).get("MEL-001");
  assert.equal(s.status, "Verified");
  assert.equal(s.claim, null);
  assert.equal(s.pr, null);
  assert.equal(s.reviewClaim, null);
  l.revocations = [{ pr: 6, problemId: "MEL-001" }];
  assert.deepEqual(ranked(l), []);
  assert.equal(
    states(records, l, [q], after).get("MEL-001").status,
    "In review",
  );
});
test("old review remains linked to its own quote even if a new active claim belongs to someone else", () => {
  const l = ledger(),
    newClaim = {
      ...claim,
      claimedAt: end,
      expiresAt: "2026-12-04T00:00:00Z",
      issue: 5,
      userId: 304,
      login: "second",
      points: 89,
    };
  l.claims.push(newClaim);
  const rows = [
    { problemId: "MEL-001", claim: 4, pr: 19, userId: 123, at },
    {
      problemId: "MEL-001",
      claim: 5,
      pr: 5,
      userId: 304,
      at: "2026-12-02T19:00:00Z",
    },
  ];
  const s = states(records, l, rows, after).get("MEL-001");
  assert.equal(s.claim.issue, 5);
  assert.equal(s.reviewClaim.issue, 4);
  assert.equal(s.pr.pr, 19);
});
test("check further open-PR pages and reject a failed file refresh without returning an empty queue", async () => {
  const repo = "owner/queue-fixture-e";
  const irrelevant = Array.from({ length: 100 }, (_, i) =>
    makePr(i + 1, repo, { user: { id: 904 } }),
  );
  const req = fixture(
    repo,
    [irrelevant, [makePr(501, repo)]],
    { 501: [changed(501)] },
    { [digest(1501)]: blob(501, { claim: 4, tactics: ["simp"] }) },
  );
  assert.deepEqual(
    (await fetchQueue(req.json, repo, ledger())).map((q) => q.pr),
    [501],
  );
  assert.match(req.calls[1], /page=2/);
  const repo2 = "owner/queue-fixture-f";
  await assert.rejects(
    fetchQueue(fixture(repo2, [[makePr(33, repo2)]]).json, repo2, ledger()),
    /Unexpected test request/,
  );
});
test("rate-limited repositories back off and do not repeat GitHub requests on immediate refresh", async () => {
  const repo = "owner/queue-fixture-g";
  let attempts = 0;
  const limited = async () => {
    attempts++;
    throw Error("HTTP 429");
  };
  await assert.rejects(fetchQueue(limited, repo, ledger()), /429/);
  await assert.rejects(fetchQueue(limited, repo, ledger()), /limited/);
  assert.equal(attempts, 1);
});

test("a submitted disproof with a helper remains a pending proposal with no credit", async () => {
  const repo = "owner/queue-fixture-h",
    l = ledger();
  const sol = {
    claim: 4,
    tactics: ["intro h", "contradiction"],
    polarity: "disproof",
    helperNotes: [{ start: 1, comment: 700 }],
  };
  const list = [1, 2, 3].map((n) => makePr(n, repo));
  const files = Object.fromEntries(
    list.map((p) => [p.number, [changed(p.number)]]),
  );
  const blobs = Object.fromEntries(
    [
      sol,
      { ...sol, polarity: "maybe" },
      { ...sol, helperNotes: [{ start: 4, comment: 700 }] },
    ].map((s, i) => [digest(1001 + i), blob(i + 1, s)]),
  );
  const q = await fetchQueue(fixture(repo, [list], files, blobs).json, repo, l);
  assert.equal(q.length, 1);
  const s = states(records, l, q, after).get("MEL-001");
  assert.equal(s.status, "In review");
  assert.equal(s.pr.outcome, "disproof");
  assert.equal(s.outcome, null);
  assert.equal(s.reviewClaim.points, 33);
  assert.deepEqual(ranked(l), []);
});
const helper = {
  login: "proof-helper",
  userId: 988,
  agent: "Example agent",
  model: "Example model",
  comment: 700,
  issue: 4,
  start: 1,
  length: 1,
  createdAt: start,
  bodySha256: "f".repeat(64),
  points: 11,
};
const splitAward = {
  ...claim,
  pr: 7,
  polarity: "disproof",
  points: 22,
  quotedPoints: 33,
  helpers: [helper],
  moderator: { login: "admin", userId: 42 },
};
test("rank only confirmed net credits and attach each checked conclusion to its evidence", () => {
  const l = ledger();
  l.awards = [
    splitAward,
    {
      ...claim,
      issue: 8,
      problemId: "MEL-002",
      pr: 20,
      points: 10,
      login: helper.login,
      userId: helper.userId,
    },
  ];
  const view = ranked(l);
  assert.deepEqual(view, [
    {
      login: "solver",
      points: 22,
      proofs: 0,
      disproofs: 1,
      results: 1,
      helperNotes: 0,
      closures: 0,
    },
    {
      login: helper.login,
      points: 21,
      proofs: 1,
      disproofs: 0,
      results: 1,
      helperNotes: 1,
      closures: 0,
    },
  ]);
  assert.equal(
    view.reduce((n, r) => n + r.points, 0),
    43,
  );
  assert.equal(accepted(l)[1].quotedPoints, 10);
  assert.equal(
    states(records, l, [], after).get("MEL-001").outcome,
    "disproof",
  );
  const p = packet(
    {
      id: "MEL-001",
      leanStatement: "P",
      leanModule: "Lab.Targets",
      leanName: "mel001",
    },
    splitAward,
  );
  assert.equal(p.verifiedConclusion, "¬ (P)");
  assert.equal(p.points, 22);
  assert.equal(p.quotedPoints, 33);
  assert.equal(p.moderator.login, "admin");
  assert.match(p.helpers[0].noteUrl, /issues\/4#issuecomment-700$/);
  l.revocations = [{ pr: 7, problemId: "MEL-001" }];
  assert.deepEqual(ranked(l), [
    {
      login: helper.login,
      points: 10,
      proofs: 1,
      disproofs: 0,
      results: 1,
      helperNotes: 0,
      closures: 0,
    },
  ]);
});
test("closure awards stay separate from direct outcomes, and held step earnings do not pay helpers early", () => {
  const l = ledger();
  const closure = {
    ...splitAward,
    helpers: [],
    closure: true,
    polarity: "proof",
    reductionId: "RED-001",
    quotedPoints: 5,
    points: 0,
    login: null,
    userId: null,
  };
  l.awards = [
    closure,
    {
      ...splitAward,
      problemId: "MEL-801",
      points: 0,
      heldPoints: 33,
      helpers: [{ ...helper, points: 0, heldPoints: 11 }],
    },
  ];
  assert.equal(accepted(l).length, 2);
  assert.equal(ranked(l).length, 1);
  assert.equal(ranked(l)[0].points, 0);
  l.awards[0] = { ...closure, userId: 525, login: "reducer", points: 5 };
  const reducer = ranked(l).find((x) => x.login === "reducer");
  assert.equal(reducer.points, 5);
  assert.equal(reducer.proofs, 0);
  assert.equal(reducer.results, 0);
  assert.equal(reducer.closures, 1);
});
test("a malformed split does not mint extra points or count a completed outcome", () => {
  const l = ledger();
  for (const corrupt of [
    { points: 33 },
    { quotedPoints: 1 },
    { helpers: [helper, helper] },
    { helpers: [{ ...helper, userId: claim.userId }] },
  ]) {
    l.awards = [{ ...splitAward, ...corrupt }];
    assert.deepEqual(ranked(l), []);
    assert.equal(states(records, l, [], after).get("MEL-001").outcome, null);
  }
});
