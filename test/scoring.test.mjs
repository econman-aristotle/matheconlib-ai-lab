import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SCORING_VERSION,
  V2_START,
  quotePoints,
  explainQuote,
  utilityOf,
  splitTeamAward,
  reductionStepQuote,
  reductionClosureAward,
} from "../lib/scoring.mjs";

test("direct quotes match v2 worked values, including both rounding stages", () => {
  const examples = [
    // raw difficulty, curated utility, ordinary award, open award
    [0, 0, 1, 2],
    [5, 10, 1, 2],
    [45, 20, 19, 29],
    [20, 85, 39, 59],
    [50, 50, 35, 53],
    [60, 80, 64, 96],
    [83, 92, 97, 146],
    [100, 100, 125, 188],
  ];
  for (const [difficulty, utility, ordinary, open] of examples) {
    for (const [kind, points] of [
      ["known", ordinary],
      ["warmup", ordinary],
      ["open", open],
      ["unformalized", 0],
    ]) {
      assert.equal(
        quotePoints({ difficulty, utility, kind }, V2_START),
        points,
      );
    }
  }
});

test("a frozen quote explains both its multiplier and its rounding", () => {
  const problem = { difficulty: 60, utility: 80, kind: "open" };
  const snapshot = explainQuote(problem, V2_START);
  assert.deepEqual(snapshot, {
    version: SCORING_VERSION,
    difficulty: 60,
    utility: 80,
    kind: "open",
    base: 64,
    multiplier: 1.5,
    points: 96,
  });
  problem.utility = 30;
  assert.notEqual(quotePoints(problem, V2_START), snapshot.points);
  assert.equal(snapshot.points, 96);
});

test("v1 ends at the November 29 cutover", () => {
  const p = { difficulty: 45, utility: 20, kind: "open" };
  assert.equal(quotePoints(p, V2_START - 1), 45);
  assert.equal(quotePoints(p, "2026-11-29T17:00:00Z"), 29);
  assert.equal(quotePoints({ ...p, kind: "unformalized" }, V2_START - 1), 0);
});

test("utility uses an explicit rating, then a rated parent for variants, then catalogue signals", () => {
  assert.equal(
    utilityOf({ id: "example.variant.x", utility: 72, parentUtility: 80 }),
    72,
  );
  assert.equal(utilityOf({ id: "example.variants.x", parentUtility: 80 }), 60);
  assert.equal(utilityOf({ id: "example.variants.x", parentUtility: 7 }), 10);
  assert.equal(
    utilityOf({
      id: "example.variants.x",
      fame: 50,
      prize: "Award",
      forumPosts: 7,
    }),
    51,
  );
  assert.equal(utilityOf({ fame: 60, forumPosts: 1e6 }), 70);
  assert.equal(utilityOf({}), 40);
  assert.equal(utilityOf({ utility: 0 }), 0);
  assert.equal(utilityOf({ utility: 99.5 }), 100);
});

test("the catalogue score is bounded, and malformed inputs do not mint credit", () => {
  assert.equal(
    quotePoints({ difficulty: 300, utility: 300, kind: "known" }),
    125,
  );
  assert.throws(() =>
    quotePoints({ difficulty: "100", utility: 100, kind: "known" }),
  );
  assert.throws(() =>
    quotePoints({ difficulty: NaN, utility: 100, kind: "known" }),
  );
  assert.throws(() =>
    quotePoints({ difficulty: 100, utility: 100, kind: "other" }),
  );
  assert.throws(() =>
    quotePoints({ difficulty: 10, utility: 80, kind: "open" }, "yesterday"),
  );
});

test("helper arithmetic conserves the award and reserves at least half for the author", () => {
  assert.deepEqual(splitTeamAward(53, 0), {
    authorPoints: 53,
    pointsPerNote: 0,
  });
  assert.deepEqual(splitTeamAward(53, 1), {
    authorPoints: 36,
    pointsPerNote: 17,
  });
  assert.deepEqual(splitTeamAward(53, 2), {
    authorPoints: 27,
    pointsPerNote: 13,
  });
  assert.deepEqual(splitTeamAward(53, 3), {
    authorPoints: 29,
    pointsPerNote: 8,
  });
  for (let n = 0; n <= 8; n++)
    for (let p = 0; p <= 188; p++) {
      const { authorPoints, pointsPerNote } = splitTeamAward(p, n);
      assert.equal(authorPoints + n * pointsPerNote, p);
      assert.ok(authorPoints >= p / 2);
    }
  assert.throws(() => splitTeamAward(5, 9));
});

test("reduction arithmetic uses the actual priced child hypotheses", () => {
  assert.equal(reductionStepQuote(53, 4), 13);
  assert.equal(reductionClosureAward([13, 13, 13, 13]), 5);
  assert.equal(reductionStepQuote(1, 4), 1);
  assert.equal(reductionClosureAward([1, 1]), 1);
  assert.throws(() => reductionStepQuote(80, 1));
  assert.throws(() => reductionClosureAward([7]));
});
