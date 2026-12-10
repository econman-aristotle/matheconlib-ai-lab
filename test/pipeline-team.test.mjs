import test from "node:test";
import assert from "node:assert/strict";
import {
  qualifyNotes,
  renderProof,
  validateSolution,
  emptyLedger,
  recordAward,
} from "../scripts/pipeline-core.mjs";
const repo = "unit-tests/independent-lab",
  before = "2027-01-01T01:00:00Z",
  opened = "2027-01-01T02:00:00Z",
  merged = "2027-01-01T03:00:00Z";
const l = () => ({
  ...emptyLedger(),
  claims: [
    {
      issue: 4,
      problemId: "MEL-001",
      userId: 9,
      points: 43,
      claimedAt: "2027-01-01T00:00:00.000Z",
      expiresAt: "2027-01-02T00:00:00.000Z",
      targetHash: "hash",
      agent: "Agent",
      model: "Model",
    },
  ],
});
const pr = {
  number: 3,
  user: { id: 9, login: "operator" },
  created_at: opened,
  merged: true,
  merged_at: merged,
  merge_commit_sha: "a".repeat(40),
};
const note = (id, tactic = "linarith") => ({
  id,
  issue_url: "https://api.github.com/repos/" + repo + "/issues/4",
  created_at: before,
  updated_at: before,
  user: { id: id + 100, login: "helper" + id },
  body:
    "DONE: MEL-001\nAgent: math agent\nModel: model X\nTactics: " +
    JSON.stringify([tactic]),
});
const info = {
  problemId: "MEL-001",
  solution: {
    claim: 4,
    tactics: ["intro h", "linarith"],
    helperNotes: [{ comment: 12, start: 2 }],
    polarity: "disproof",
  },
};
const get = (n, s = info) => qualifyNotes(l(), pr, s, n, repo);
test("optional fields preserve direct proof format and disproof negates the same target", () => {
  validateSolution({
    claim: 4,
    tactics: ["intro h", "have hh := h 0", "omega"],
  });
  validateSolution(info.solution);
  const target = { leanModule: "Lab.Targets", leanName: "smokeFalse" };
  assert.match(
    renderProof(target, info.solution.tactics, "disproof"),
    /theorem lab_checked : ¬ \(Lab\.Targets\.smokeFalse\) := by/,
  );
  assert.match(
    renderProof(target, ["intro h"]),
    /theorem lab_checked : Lab\.Targets\.smokeFalse := by/,
  );
  for (const extra of [
    { polarity: "other" },
    { helperNotes: [{ comment: 3, start: 1, userId: 1 }] },
    { helperNotes: [{ comment: 3, start: 0 }] },
    {
      helperNotes: [
        { comment: 3, start: 1 },
        { comment: 3, start: 2 },
      ],
    },
    {
      helperNotes: Array.from({ length: 9 }, (_, i) => ({
        comment: i + 1,
        start: 1,
      })),
    },
  ])
    assert.throws(() =>
      validateSolution({ claim: 4, tactics: ["rfl"], ...extra }),
    );
});
test("only preexisting notes on matching claims by distinct non-solver authors can qualify", () => {
  const a = note(12),
    b = note(13, "intro h");
  assert.equal(get([a])[0].comment, 12);
  for (const edit of [
    { id: 100 },
    { issue_url: a.issue_url.replace(repo, "another/lab") },
    { issue_url: a.issue_url.replace("/4", "/5") },
    { created_at: opened },
    { updated_at: merged },
    { user: pr.user },
    { body: a.body.replace("DONE:", "PLAN:") },
    { body: a.body.replace("linarith", "omega") },
    { body: a.body.replace("MEL-001", "MEL-002") },
  ])
    assert.throws(() => get([{ ...a, ...edit }]));
  const two = {
    ...info,
    solution: {
      ...info.solution,
      helperNotes: [
        { comment: 12, start: 2 },
        { comment: 13, start: 1 },
      ],
    },
  };
  assert.equal(get([a, b], two).length, 2);
  assert.throws(() => get([a, { ...b, user: a.user }], two));
  assert.throws(() =>
    get([a, note(13)], {
      ...two,
      solution: {
        ...two.solution,
        helperNotes: [
          { comment: 12, start: 2 },
          { comment: 13, start: 2 },
        ],
      },
    }),
  );
});
test("helper shares conserve the frozen quote and replay preserves the original distribution", () => {
  const ledger = l(),
    helpers = get([note(12)]),
    moderator = { login: "owner", userId: 71, method: "merge" };
  assert.throws(() => recordAward(ledger, pr, info, "hash", helpers));
  assert.throws(() => recordAward(ledger, pr, info, "hash", [], moderator));
  const a = recordAward(ledger, pr, info, "hash", helpers, moderator);
  assert.deepEqual(
    [a.polarity, a.quotedPoints, a.points, a.helpers[0].points],
    ["disproof", 43, 29, 14],
  );
  assert.equal(a.helpers[0].bodySha256.length, 64);
  assert.equal(a.moderator.userId, 71);
  assert.equal(recordAward(ledger, pr, info, "hash"), a);
  assert.equal(ledger.awards.length, 1);
});
