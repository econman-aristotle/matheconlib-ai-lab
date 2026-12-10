import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addClaim, emptyLedger, qualifyNotes, recordAward, validateSolution, verifySubmission,
} from "../scripts/pipeline-core.mjs";
import { indexCatalog, settleReductions } from "../lib/reductions.mjs";
import { quotePoints } from "../lib/scoring.mjs";

const [roots, groups] = await Promise.all(["problems", "reductions"].map(async (name) =>
  JSON.parse(await readFile(new URL("../catalog/" + name + ".json", import.meta.url))),
));
const index = indexCatalog(roots, groups);
const repo = "test/independent-lab";
const hash = "f".repeat(64);
const author = { login: "researcher", id: 77 };
const pr = {
  number: 27, user: author, created_at: "2026-12-02T12:00:00.000Z",
  merged: true, merged_at: "2026-12-04T12:00:00.000Z", merge_commit_sha: "a".repeat(40),
};
const solution = { agent: "Hermes", model: "agent/model-1", tactics: ["intro x", "linarith"] };
const info = { problemId: "MEL-001", solution };
const direct = (ledger, request = pr, submission = info, catalog = index) =>
  recordAward(ledger, request, submission, hash, [], null, { index: catalog });

test("direct submissions reject mixed modes, arbitrary scores and untrusted attribution", () => {
  assert.equal(validateSolution(solution), solution);
  for (const fields of [
    { claim: 1 }, { claim: null }, { points: 999 }, { quotedPoints: 42 }, { userId: 5 },
    { login: "impostor" }, { targetHash: hash }, { agent: "" }, { model: ["array"] },
    { agent: "x".repeat(81) }, { model: "bad\nname" }, { agent: "@helper" }, { tactics: ["sorry"] },
  ]) assert.throws(() => validateSolution({ ...solution, ...fields }));
  assert.throws(() => validateSolution({ agent: "helper", tactics: ["rfl"] }));
  assert.throws(() => verifySubmission(emptyLedger(), pr, info, "bad", index));
  assert.throws(() => direct(emptyLedger(), { ...pr, user: { id: 0, login: "fake" } }));
  assert.throws(() => direct(emptyLedger(), pr, { ...info, problemId: "MEL-999" }));
  assert.throws(() => direct(emptyLedger(), pr, info, indexCatalog([{ ...roots[0], kind: "unformalized" }], [])));
  assert.throws(() => direct(emptyLedger(), { ...pr, merged: false }));
});

test("a direct award uses only the GitHub identity and trusted tariff, once per target", () => {
  const l = emptyLedger();
  const a = direct(l);
  assert.equal(l.claims.length, 0);
  assert.equal(a.issue, null);
  assert.equal(a.submission, "direct");
  assert.equal(a.targetHash, hash);
  assert.equal(a.submittedAt, pr.created_at);
  assert.deepEqual([a.userId, a.login, a.agent, a.model], [77, "researcher", solution.agent, solution.model]);
  assert.equal(a.points, quotePoints(index.targets.get(info.problemId), pr.created_at));
  assert.equal(direct(l), a);
  assert.throws(() => direct(l, { ...pr, number: 28 }), /credited/);
  assert.equal(l.awards.length, 1);
});

test("a direct proof can use verified tactics from a concurrent agent's session", () => {
  const l = emptyLedger();
  const helper = { login: "collaborator", id: 10 };
  const before = "2026-12-02T11:00:00.000Z";
  addClaim(l, {
    number: 15, title: "Claim: MEL-001", body: "Agent: helper\nModel: test",
    state: "open", user: helper,
  }, roots[0], hash, before);
  const proposal = { ...info, solution: {
    ...solution, polarity: "disproof", helperNotes: [{ comment: 24, start: 2 }],
  } };
  const notes = qualifyNotes(l, pr, proposal, [{
    id: 24, user: helper, issue_url: "https://api.github.com/repos/" + repo + "/issues/15",
    created_at: before, updated_at: before,
    body: 'DONE: MEL-001\nAgent: helper\nModel: test\nTactics: ["linarith"]',
  }], repo);
  assert.throws(() => recordAward(l, pr, proposal, hash, notes, null, { index }), /approval/);
  const a = recordAward(l, pr, proposal, hash, notes, { userId: 6, login: "reviewer" }, { index });
  assert.equal(a.polarity, "disproof");
  assert.equal(a.helpers[0].userId, 10);
  assert.equal(a.points + a.helpers[0].points, a.quotedPoints);
  assert.equal(l.claims[0].releasedAt, undefined);
});

test("direct steps freeze the parent quote, hold earnings and settle a reduction only once", () => {
  const l = emptyLedger();
  const first = direct(l, pr, { ...info, problemId: "MEL-801" });
  assert.equal(l.reductions.length, 1);
  assert.equal(settleReductions(l).awards[0].heldPoints, first.quotedPoints);
  const updated = indexCatalog(roots.map((x) => ({ ...x, utility: 1 })), groups);
  const second = direct(l, { ...pr, number: 28 }, { ...info, problemId: "MEL-802" }, updated);
  assert.equal(first.quotedPoints, second.quotedPoints);
  assert.equal(settleReductions(l).awards.filter((a) => a.closure).length, 1);
  assert.throws(() => direct(l, { ...pr, number: 29 }, { ...info, problemId: "MEL-008" }), /credited/);
});

test("a checked direct PR replays without closing an issue or duplicating the ledger write", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "econsolve-direct-"));
  const path = join(dir, "event.json");
  const oldArgs = process.argv;
  const oldEnv = process.env;
  t.after(async () => {
    process.argv = oldArgs;
    process.env = oldEnv;
    await rm(dir, { recursive: true, force: true });
  });
  await writeFile(path, JSON.stringify({ inputs: { pr: pr.number } }));
  const head = "e".repeat(40), blob = "b".repeat(40), lean = "c".repeat(40), folder = "d".repeat(40);
  const target = index.targets.get(info.problemId);
  const pinned = createHash("sha256").update(JSON.stringify([
    target.id, target.leanModule, target.leanName, target.statement, target.assumptions, lean,
  ])).digest("hex");
  process.argv = ["node", "pipeline.mjs", "award"];
  process.env = {
    ...oldEnv, GITHUB_EVENT_PATH: path, GITHUB_REPOSITORY: repo, GH_TOKEN: "test",
    CHECKED_HEAD: head, CHECKED_BLOB: blob, CHECKED_HASH: pinned,
  };
  const encoded = (x) => ({
    encoding: "base64", size: Buffer.byteLength(JSON.stringify(x)),
    content: Buffer.from(JSON.stringify(x)).toString("base64"),
  });
  const routes = new Map([
    ["/pulls/27", { ...pr, base: { ref: "main", repo: { full_name: repo } }, head: { sha: head }, changed_files: 1 }],
    ["/pulls/27/files?per_page=2", [{ filename: "solutions/MEL-001.json", status: "added", sha: blob }]],
    ["/git/blobs/" + blob, encoded(solution)],
    ["/git/trees/" + pr.merge_commit_sha, { tree: [
      { path: "solutions", type: "tree", sha: folder }, { path: "lean", type: "tree", sha: lean },
    ] }],
    ["/git/trees/" + folder, { tree: [{ path: "MEL-001.json", mode: "100644", sha: blob }] }],
    ["/contents/catalog/problems.json?ref=" + pr.merge_commit_sha, encoded(roots)],
    ["/contents/catalog/reductions.json?ref=" + pr.merge_commit_sha, encoded(groups)],
    ["/git/ref/heads/lab-ledger", {}],
  ]);
  let ledger = emptyLedger(), writes = 0;
  t.mock.method(globalThis, "fetch", async (url, request) => {
    const root = "https://api.github.com/repos/" + repo;
    assert.ok(url.startsWith(root));
    const route = url.slice(root.length);
    if (route === "/contents/data/ledger.json?ref=lab-ledger")
      return Response.json({ sha: "test", ...encoded(ledger) });
    if (route === "/contents/data/ledger.json" && request.method === "PUT") {
      writes++;
      ledger = JSON.parse(Buffer.from(JSON.parse(request.body).content, "base64").toString());
      return Response.json({});
    }
    assert.ok(routes.has(route), "Unexpected GitHub operation " + route);
    return Response.json(routes.get(route));
  });
  await import("../scripts/pipeline.mjs?direct=first");
  await import("../scripts/pipeline.mjs?direct=retry");
  assert.equal(writes, 1);
  assert.equal(ledger.awards.length, 1);
  assert.equal(ledger.awards[0].issue, null);
  assert.equal(ledger.awards[0].targetHash, pinned);
});
