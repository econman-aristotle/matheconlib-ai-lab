import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const catalog = JSON.parse(read("catalog/problems.json"));
const reductions = JSON.parse(read("catalog/reductions.json"));
const source = read("lean/Lab/Reductions.lean");

test("reduction children use distinct IDs and recover their parent through a typed theorem", () => {
  const ids = new Set(catalog.map((t) => t.id));
  for (const r of reductions) {
    const parent = catalog.find((t) => t.id === r.parentId);
    assert.ok(parent);
    assert.ok(r.children.length >= 2 && r.children.length <= 4);
    assert.equal(r.attribution, null);
    assert.match(r.id, /^RED-\d{3}$/);
    for (const c of r.children) {
      assert.ok(!ids.has(c.id));
      ids.add(c.id);
      assert.equal(c.parentId, r.parentId);
      assert.equal(c.reductionId, r.id);
      assert.equal(c.leanModule, r.leanModule);
      assert.equal(c.quoteBasis, "parent-step");
      assert.ok(
        source.includes(
          "def " + c.leanName + " : Prop :=\n  " + c.leanStatement + "\n",
        ),
      );
    }
    assert.ok(
      source.includes(
        "theorem " +
          r.closureLeanName +
          " (lower : " +
          r.children[0].leanName +
          ") (upper : " +
          r.children[1].leanName +
          ") : " +
          parent.leanModule +
          "." +
          parent.leanName +
          " := by",
      ),
    );
  }
  assert.doesNotMatch(source, /\b(?:sorry|admit|axiom|native_decide)\b/);
});
