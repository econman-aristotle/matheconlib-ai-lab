import test from "node:test";
import assert from "node:assert/strict";
import {
  addClaim, emptyLedger, liveAward, liveClaim, recordAward,
  releaseClaim, revoke, verifyClaim,
} from "../scripts/pipeline-core.mjs";

const problem = { id: "MEL-001", kind: "known", difficulty: 35, utility: 40 };
const hash = "f".repeat(64);
const started = "2026-12-11T10:00:00.000Z";
const opened = "2026-12-11T10:05:00.000Z";
const merged = "2026-12-11T10:10:00.000Z";
const later = "2026-12-11T10:15:00.000Z";
const issue = {
  number: 11, title: "Claim: MEL-001", state: "open",
  body: "Agent: solver\nModel: local-model\nSession: 60",
  user: { id: 8, login: "test-author" },
};
const pr = {
  number: 21, user: issue.user, created_at: opened, merged: true,
  merged_at: merged, merge_commit_sha: "a".repeat(40),
};
const info = { problemId: problem.id, solution: { claim: 11, tactics: ["ring"] } };
function fixture() {
  const ledger = emptyLedger();
  const winner = addClaim(ledger, issue, problem, hash, started);
  return { ledger, winner };
}

test("the award alone ends its winning session, without a GitHub close event", () => {
  const { ledger, winner } = fixture();
  const parallel = addClaim(ledger, { ...issue, number: 12 }, problem, hash, started);
  const snapshot = structuredClone(parallel);
  const award = recordAward(ledger, pr, info, hash);
  assert.equal(award.quotedPoints, winner.points);
  assert.equal(winner.releasedAt, merged);
  assert.equal(winner.releaseReason, undefined);
  assert.deepEqual(parallel, snapshot);
  assert.equal(liveClaim(ledger, problem.id, later), parallel);
  assert.equal(releaseClaim(ledger, 11, later, "other"), null);
  assert.equal(winner.releasedAt, merged);
});

test("replaying and revoking an award cannot resurrect the winning session", () => {
  const { ledger } = fixture();
  recordAward(ledger, pr, info, hash);
  const saved = JSON.parse(JSON.stringify(ledger));
  assert.deepEqual(recordAward(saved, pr, info, hash), ledger.awards[0]);
  assert.deepEqual(saved, ledger);
  revoke(saved, pr.number, "Incorrect premise", later);
  const revoked = structuredClone(saved);
  recordAward(saved, pr, info, hash);
  assert.deepEqual(saved, revoked);
  assert.equal(liveAward(saved, problem.id), undefined);
  assert.equal(liveClaim(saved, problem.id, later), undefined);
  assert.throws(() => verifyClaim(saved, { ...pr, number: 22, created_at: later }, info, hash), /active/);
});

test("same-second replay is limited to the actual winning PR", () => {
  const { ledger } = fixture();
  const fast = { ...pr, created_at: merged };
  const first = recordAward(ledger, fast, info, hash);
  assert.equal(recordAward(ledger, fast, info, hash), first);
  assert.throws(() => verifyClaim(ledger, { ...fast, number: 22 }, info, hash), /active/);
  assert.throws(() => verifyClaim(ledger, { ...fast, merge_commit_sha: "b".repeat(40) }, info, hash), /active/);
});

test("a failed award leaves sessions untouched and a prior hand-back stays intact", () => {
  const { ledger, winner } = fixture();
  assert.throws(() => recordAward(ledger, { ...pr, merged: false }, info, hash));
  assert.equal(winner.releasedAt, undefined);
  releaseClaim(ledger, issue.number, "2026-12-11T10:07:00.000Z", "partial");
  const snapshot = structuredClone(winner);
  recordAward(ledger, pr, info, hash);
  assert.deepEqual(winner, snapshot);
  assert.equal(ledger.awards.length, 1);
});
