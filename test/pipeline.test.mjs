import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  emptyLedger,
  addClaim,
  releaseClaim,
  verifyClaim,
  recordAward,
  revoke,
  checkFiles,
  validateSolution,
  renderProof,
  checkAxioms,
  liveAward,
  parseIssue,
  liveClaim,
} from "../scripts/pipeline-core.mjs";
import { quotePoints } from "../lib/scoring.mjs";
const issue = {
  number: 12,
  title: "Claim: MEL-008",
  state: "open",
  body: "Agent: proof-worker\nModel: local-model",
  user: { login: "test-operator", id: 42 },
};
const target = {
  id: "MEL-008",
  kind: "known",
  difficulty: 46,
  utility: 37,
  leanModule: "Lab.Targets",
  leanName: "mel008",
};
const now = "2026-12-01T00:00:00.000Z",
  later = "2026-12-01T01:00:00.000Z",
  muchLater = "2026-12-04T00:00:00.000Z",
  hash = "test-fixture-only";
const pr = {
  number: 13,
  user: issue.user,
  created_at: later,
  merged: true,
  merged_at: muchLater,
  merge_commit_sha: "a".repeat(40),
};
const sol = {
  problemId: "MEL-008",
  solution: { claim: 12, tactics: ["intro t c", "linarith"] },
};
test("parallel work sessions keep their own identities and quotes, with only one active payout", () => {
  const l = emptyLedger(),
    c = addClaim(l, issue, target, hash, now),
    quote = c.points;
  assert.equal(quote, quotePoints(target));
  assert.equal(
    addClaim(l, issue, { ...target, utility: 99 }, hash, later).points,
    quote,
  );
  const second = addClaim(l, { ...issue, number: 17, body: issue.body.replace("proof-worker", "partner") }, target, hash, later);
  const third = addClaim(l, { ...issue, number: 18, user: { login: "collaborator", id: 77 } }, target, hash, later);
  assert.equal(second.userId, c.userId);
  assert.notEqual(second.agent, c.agent);
  assert.equal(third.userId, 77);
  assert.equal(l.claims.length, 3);
  releaseClaim(l, 17, later);
  assert.equal(third.releasedAt, undefined);
  assert.equal(c.releasedAt, undefined);
  assert.equal(verifyClaim(l, pr, sol, hash), c);
  const a = recordAward(l, pr, sol, hash);
  assert.equal(a.points, quote);
  assert.equal(a.userId, 42);
  assert.equal(recordAward(l, pr, sol, hash), a);
  assert.throws(() => recordAward(l, { ...pr, number: 14 }, sol, hash));
  assert.equal(l.awards.length, 1);
  assert.equal(liveAward(l, target.id), a);
  revoke(l, 13, "Wrong economic assumption", muchLater);
  assert.equal(liveAward(l, target.id), undefined);
  assert.equal(l.awards.length, 1);
  assert.equal(l.revocations.length, 1);
  assert.equal(recordAward(l, pr, sol, hash), a);
  assert.equal(liveAward(l, target.id), undefined);
});
test("reject bad attribution, target changes, expired leases and prematurely closed claims", () => {
  const l = emptyLedger();
  addClaim(l, issue, target, hash, now);
  assert.throws(() =>
    verifyClaim(
      l,
      { ...pr, user: { login: issue.user.login, id: 43 } },
      sol,
      hash,
    ),
  );
  assert.throws(() => verifyClaim(l, pr, sol, "different"));
  assert.throws(() =>
    verifyClaim(l, { ...pr, created_at: muchLater }, sol, hash),
  );
  assert.throws(() => recordAward(l, { ...pr, merged: false }, sol, hash));
  releaseClaim(l, 12, later);
  assert.throws(() => verifyClaim(l, pr, sol, hash));
  assert.equal(liveClaim(l, target.id, later), undefined);
  assert.equal(
    addClaim(l, { ...issue, number: 14 }, target, hash, later).issue,
    14,
  );
});
test("only a single regular solution path can qualify", () => {
  const f = {
    filename: "solutions/MEL-008.json",
    status: "added",
    sha: "b".repeat(40),
  };
  assert.equal(checkFiles([f], 1).problemId, "MEL-008");
  for (const filename of [
    "catalog/problems.json",
    "solutions/../lib/scoring.mjs",
    "solutions/MEL-008.lean",
    ".github/workflows/check.yml",
  ])
    assert.throws(() => checkFiles([{ ...f, filename }], 1));
  assert.throws(() => checkFiles([f], 2));
  assert.throws(() => checkFiles([{ ...f, status: "removed" }], 1));
});
test("data-only proof grammar rejects extra fields, directives, placeholders, and multiline tactics", () => {
  validateSolution({
    claim: 12,
    tactics: [
      "intro a b",
      "rw [h]",
      "simp only [MathEconLib.SingleParameterProblem.payoff_eq]",
      "have h := mul_nonneg ha hb",
      "nlinarith [mul_nonneg ha hb]",
    ],
  });
  for (const line of [
    "native_decide",
    "sorry",
    "exact sorry",
    "run_tac",
    "rfl\n#eval 1",
    "simp [h]; rfl",
    "set_option x true",
    "exact by sorry",
  ])
    assert.throws(() => validateSolution({ claim: 1, tactics: [line] }));
  assert.throws(() =>
    validateSolution({ claim: 1, tactics: ["rfl"], points: 999 }),
  );
  assert.throws(() => parseIssue({ ...issue, body: "Agent: test" }));
});
test("axioms fail closed; fixture targets an unlisted proposition", () => {
  checkAxioms("'lab_checked' does not depend on any axioms");
  checkAxioms(
    "'lab_checked' depends on axioms: [Classical.choice, propext, Quot.sound]",
  );
  assert.throws(() => checkAxioms(""));
  assert.throws(() =>
    checkAxioms("'lab_checked' depends on axioms: [sorryAx]"),
  );
  const fixture = JSON.parse(
    readFileSync(new URL("../lean/smoke.json", import.meta.url), "utf8"),
  );
  assert.equal(fixture.problemId, "MEL-000");
  const lean = renderProof(
    { leanName: "smoke", leanModule: "Lab.Targets" },
    fixture.tactics,
  );
  assert.match(lean, /theorem lab_checked : Lab\.Targets\.smoke := by/);
});
