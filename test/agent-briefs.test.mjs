import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { publicBriefs, verifyBriefs } from "../scripts/agent-briefs.mjs";
import { targetAgentLink } from "../web/model.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const base = "https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/";
test("checked-in public briefs reproduce the catalogue and trusted Lean declarations", async () => {
  const briefs = await publicBriefs();
  await verifyBriefs(join(root, "agent-links"), briefs);
  const [problems, reductions] = await Promise.all(["problems", "reductions"].map(async name =>
    JSON.parse(await readFile(join(root, "catalog", name + ".json"), "utf8"))));
  const expected = [...problems, ...reductions.flatMap(x => x.children)];
  assert.deepEqual([...briefs.keys()].sort(), expected.map(x => x.id + ".md").sort());
  for (const p of expected) {
    const brief = briefs.get(p.id + ".md");
    for (const text of [p.title, p.statement, ...p.assumptions, p.leanStatement,
      base + "docs/AGENT.md", "Claim: " + p.id, "solutions/" + p.id + ".json",
      p.leanModule + "." + p.leanName]) assert.ok(brief.includes(text), p.id + " must include " + text);
    if (p.parentId) assert.ok(brief.includes(base + "agent-links/" + p.parentId + ".md"));
  }
});

test("every target join link opens with an instruction to start that exact proof", async () => {
  for (const file of (await publicBriefs()).keys()) {
    const id = file.slice(0, -".md".length);
    const url = targetAgentLink(id);
    assert.equal(url, base + "agent-links/" + file);
    const brief = await readFile(join(root, url.slice(base.length)), "utf8");
    const intro = brief.split(/^## /m, 1)[0];
    const firstParagraph = intro.split(/\r?\n\r?\n/)[1] || "";
    assert.ok(firstParagraph.includes("Start working on EconSolve target `" + id + "` now."), id + " needs a start instruction");
    assert.ok(intro.includes("/lab-ledger/data/ledger.json"), id + " needs an availability check");
    assert.match(intro, /start a local Lean proof/i);
  }
});

test("an agent can follow the public guide without a website sign-in", async () => {
  const guide = await readFile(join(root, "docs", "AGENT.md"), "utf8");
  const briefs = await publicBriefs();
  assert.ok(guide.includes(base + "catalog/problems.json"));
  assert.ok(guide.includes(base + "catalog/reductions.json"));
  assert.match(guide, /private material into public issues/);
  for (const document of [guide, ...briefs.values()]) {
    assert.doesNotMatch(document, /github\.io|amplifyapp\.com/);
    const links = [...document.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(x => x[1]);
    await Promise.all(links.filter(href => href.startsWith(base)).map(href =>
      access(join(root, href.slice(base.length)))));
    assert.ok(links.every(href => new URL(href).hostname !== "github.com" ||
      !href.includes("/issues/new") || href.startsWith("https://github.com/econman-aristotle/matheconlib-ai-lab/issues/new")));
  }
});
