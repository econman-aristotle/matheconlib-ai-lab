import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import { createPagesHandoff } from "../scripts/pages-entry.mjs";

const destination = "https://main.d1y0ib0adsleqs.amplifyapp.com/";

test("the public site allows indexing and keeps research keys separate from browsing", async () => {
  const [html, desk] = await Promise.all(["index.html", "intake.mjs"].map(name =>
    readFile(new URL("../web/" + name, import.meta.url), "utf8")));
  assert.ok(html.includes(`<link rel="canonical" href="${destination}"`));
  assert.doesNotMatch(html, /noindex|nofollow/i);
  assert.doesNotMatch(desk, /site password/i);
  assert.match(desk, /Browse public problems below without signing in/);
  assert.match(desk, /type="password" name="key" required/);
});

test("Pages publishes one generic file from a fresh directory on every run", async (t) => {
  const parent = await mkdtemp(join(tmpdir(), "econsolve-test-"));
  t.after(() => rm(parent, {recursive: true, force: true}));
  const privateText = "UNPUBLISHED TEST SUGGESTION";
  await mkdir(join(parent, "dist"));
  await Promise.all(["index.html", "problems.json", "suggestions.json"].map(name =>
    writeFile(join(parent, "dist", name), privateText)));

  const first = await createPagesHandoff(parent);
  await writeFile(join(first, "stale.json"), privateText);
  const second = await createPagesHandoff(parent);
  assert.notEqual(first, second);
  assert.equal(dirname(second), parent);
  assert.deepEqual(await readdir(second), ["index.html"]);
  const html = await readFile(join(second, "index.html"), "utf8");
  assert.ok(!html.includes(privateText));
  assert.doesNotMatch(html, /problems\.json|suggestions\.json|reductions\.json|<form\b|<link\b|\bsrc=|MEL-\d/i);
  assert.match(html, /<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.ok(html.includes(`<a href="${destination}">`));
  assert.ok(html.includes(`<noscript><meta http-equiv="refresh" content="0;url=${destination}">`));
  const script = html.match(/<script>([\s\S]+?)<\/script>/)?.[1];
  assert.ok(script);
  for (const hash of ["", "#desk", "#executive", "#//example.org"]) {
    let redirected;
    runInNewContext(script, {location: {hash, search: "?example=omit", replace: url => {redirected = url}}});
    assert.equal(redirected, destination + hash);
  }
});

test("the Pages artifact uploads only the handoff step's directory", async () => {
  const workflow = await readFile(new URL("../.github/workflows/site.yml", import.meta.url), "utf8");
  assert.match(workflow, /id: handoff\s+run: node scripts\/pages-entry\.mjs/);
  const uploads = [...workflow.matchAll(/uses: actions\/upload-pages-artifact@[^\n]+\s+with:\s+path: ([^\r\n]+)/g)];
  assert.deepEqual(uploads.map(match => match[1]), ["${{ steps.handoff.outputs.directory }}"]);
});
