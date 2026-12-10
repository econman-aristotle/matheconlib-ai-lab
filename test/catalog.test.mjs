import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const list = JSON.parse(read("catalog/problems.json"));
const lean = read("lean/Lab/Targets.lean");
const manifest = JSON.parse(read("lean/lake-manifest.json"));

test("every discovery card maps to a distinct trusted Lean proposition", () => {
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  assert.equal(new Set(list.map((p) => p.leanName)).size, list.length);
  assert.ok(new Set(list.map((p) => p.field)).size >= 4);
  for (const p of list) {
    assert.match(p.id, /^MEL-\d{3}$/);
    assert.equal(p.leanName, "mel" + p.id.slice(-3));
    assert.ok(
      lean.includes(
        "def " + p.leanName + " : Prop :=\n  " + p.leanStatement + "\n",
      ),
    );
    assert.equal(p.leanModule, "Lab.Targets");
    assert.equal(p.field, p.category);
    assert.ok(p.assumptions.length >= 2 && p.statement.length > 50);
    assert.ok(["known", "warmup", "open", "unformalized"].includes(p.kind));
    for (const key of ["difficulty", "utility"])
      assert.ok(Number.isInteger(p[key]) && p[key] >= 0 && p[key] <= 100);
    if (p.upstreamSource)
      assert.ok(
        p.upstreamSource.startsWith(
          "https://github.com/matheconlib/matheconlib/blob/" +
            manifest.packages[0].rev +
            "/",
        ),
      );
  }
  assert.doesNotMatch(lean, /\b(?:sorry|admit|axiom|native_decide)\b/);
});

test("dependency revisions and Lean version are pinned", () => {
  for (const dep of manifest.packages) assert.match(dep.rev, /^[a-f0-9]{40}$/);
  const lib = manifest.packages.find((p) => p.name === "matheconlib");
  assert.ok(lib && read("lean/lakefile.toml").includes(lib.rev));
  assert.match(
    read("lean/lean-toolchain").trim(),
    /^leanprover\/lean4:v\d+\.\d+\.\d+$/,
  );
});
