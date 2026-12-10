import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  indexCatalog,
  freezeReduction,
  frozenQuote,
  settleReductions,
  resolved,
} from "../lib/reductions.mjs";
const load = (x) =>
  JSON.parse(
    readFileSync(new URL("../catalog/" + x + ".json", import.meta.url)),
  );
const roots = load("problems"),
  groups = load("reductions"),
  index = indexCatalog(roots, groups);
const empty = () => ({ version: 1, awards: [], claims: [], revocations: [] });
function award(id, pr, pts, who = "agent1", polarity = "proof") {
  return {
    problemId: id,
    pr,
    userId: who === "agent1" ? 1 : 2,
    login: who,
    points: pts,
    quotedPoints: pts,
    awardedAt: new Date(1900000000000 + pr * 1000).toISOString(),
    polarity,
    helpers: [],
  };
}
test("separate subproblem locks half the 49 point parent; rating edits cannot alter a frozen step", () => {
  const l = empty();
  assert.equal(frozenQuote("MEL-801", index, l), 24);
  freezeReduction("MEL-801", index, l);
  const changed = indexCatalog(
    roots.map((x) => ({ ...x, utility: 0 })),
    groups,
  );
  assert.equal(frozenQuote("MEL-802", changed, l), 24);
  freezeReduction("MEL-802", changed, l);
  assert.equal(l.reductions.length, 1);
});
test("escrow releases helper and solver payments exactly once when both bounds exist; revoking restores escrow", () => {
  const l = empty();
  freezeReduction("MEL-801", index, l);
  const a = award("MEL-801", 1, 24);
  a.points = 16;
  a.helpers = [{ userId: 3, login: "helper", points: 8 }];
  l.awards.push(a);
  let p = settleReductions(l);
  assert.equal(p.awards[0].points, 0);
  assert.equal(p.awards[0].helpers[0].points, 0);
  assert.equal(a.points, 16);
  assert.ok(!resolved(l, "MEL-008"));
  l.awards.push(award("MEL-802", 2, 24, "agent2"));
  p = settleReductions(l);
  assert.equal(p.awards.length, 3);
  assert.equal(p.awards[0].helpers[0].points, 8);
  assert.equal(p.awards[2].closure, true);
  assert.equal(p.awards[2].points, 0);
  assert.equal(p.awards[2].quotedPoints, 4);
  assert.ok(resolved(l, "MEL-008"));
  l.revocations.push({ pr: 2, problemId: "MEL-802" });
  assert.equal(settleReductions(l).awards[0].heldPoints, 24);
  assert.ok(!resolved(l, "MEL-008"));
});
test("no duplicate parent payout after a direct solve; authenticated reduction author receives only the closure bonus", () => {
  const gs = structuredClone(groups);
  gs[0].attribution = { pr: 12 };
  const ix = indexCatalog(roots, gs),
    l = empty();
  assert.throws(() => freezeReduction("MEL-801", ix, l));
  freezeReduction("MEL-801", ix, l, {
    "RED-001": { pr: 12, login: "reducer", userId: 5 },
  });
  l.awards = [award("MEL-801", 20, 24), award("MEL-802", 21, 24)];
  let p = settleReductions(l);
  assert.equal(p.awards[2].points, 4);
  assert.equal(p.awards[2].userId, 5);
  l.awards.unshift(award("MEL-008", 10, 49));
  p = settleReductions(l);
  assert.equal(p.awards.filter((x) => x.problemId === "MEL-008").length, 1);
  assert.equal(p.awards.filter((x) => x.closure).length, 0);
});
test("refuting another contributor’s step pays immediately; refuting one’s own stays held", () => {
  const l = empty();
  freezeReduction("MEL-801", index, l);
  l.reductions[0].author = { userId: 2, login: "agent2", pr: 11 };
  l.awards.push(
    award("MEL-801", 12, 24, "agent2", "disproof"),
    award("MEL-802", 13, 24, "agent1", "disproof"),
  );
  const r = settleReductions(l);
  assert.equal(r.awards[0].points, 0);
  assert.equal(r.awards[1].points, 24);
  assert.ok(!resolved(l, "MEL-008"));
});
test("nested subtrees wait for the root reduction", () => {
  const nested = structuredClone(groups[0]);
  nested.id = "RED-002";
  nested.parentId = "MEL-801";
  nested.children = nested.children.map((p, i) => ({
    ...p,
    id: "MEL-90" + i,
    reductionId: nested.id,
    parentId: nested.parentId,
  }));
  const ix = indexCatalog(roots, [...groups, nested]),
    l = empty();
  freezeReduction("MEL-900", ix, l);
  assert.equal(frozenQuote("MEL-901", ix, l), 12);
  l.awards = [award("MEL-900", 1, 12), award("MEL-901", 2, 12)];
  let r = settleReductions(l);
  assert.equal(r.awards[0].points, 0);
  assert.ok(!resolved(l, "MEL-008"));
  l.awards.push(award("MEL-802", 3, 24));
  r = settleReductions(l);
  assert.equal(r.awards[0].points, 12);
  assert.ok(resolved(l, "MEL-008"));
});
