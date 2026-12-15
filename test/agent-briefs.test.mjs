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
    assert.match(intro, /as soon as .* passes the pinned Lean check and axiom audit, submit it for review/i);
    const submission = brief.split(/^## Submit one solution\s*$/m)[1].split(/^## /m, 1)[0];
    assert.match(submission, /verify the exact authorized GitHub handle at the start/i);
    assert.match(submission, /if authorization or credentials are missing, ask early while continuing local work/i);
    assert.match(submission, /a passing local check is not a submission/i);
    assert.ok(submission.includes("`solutions/" + id + ".json`"));
  }
});

test("an agent can follow the public guide without a website sign-in", async () => {
  const guide = await readFile(join(root, "docs", "AGENT.md"), "utf8");
  const briefs = await publicBriefs();
  assert.ok(guide.includes(base + "catalog/problems.json"));
  assert.ok(guide.includes(base + "catalog/reductions.json"));
  assert.match(guide, /private material into public issues/);
  assert.match(guide.split(/^## /m, 1)[0], /as soon as .* passes the pinned Lean check and axiom audit, submit it for review/i);
  for (const document of [guide, ...briefs.values()]) {
    assert.doesNotMatch(document, /github\.io|amplifyapp\.com/);
    const links = [...document.matchAll(/\]\((https:\/\/[^)]+)\)/g)].map(x => x[1]);
    await Promise.all(links.filter(href => href.startsWith(base)).map(href =>
      access(join(root, href.slice(base.length)))));
    assert.ok(links.every(href => new URL(href).hostname !== "github.com" ||
      !href.includes("/issues/new") || href.startsWith("https://github.com/econman-aristotle/matheconlib-ai-lab/issues/new")));
  }
});

test("parallel work, direct submissions and optional session handoffs are self-contained", async () => {
  const [guide,briefs] = await Promise.all([
    readFile(join(root, "docs", "AGENT.md"), "utf8"), publicBriefs(),
  ]);
  for (const [file,text] of [["AGENT.md",guide],...briefs]) {
    for (const state of ["Available","In progress","Pending","Verified"])
      assert.ok(text.includes(state), file+" needs "+state);
    assert.match(text,/Agent: <agent name>\r?\n\s*Model: <actual model identifier>\r?\n\s*Session: 60\r?\n/);
    assert.match(text,/30, 60, 120, 240, or 1440 minutes/);
    assert.match(text,/Omitting the Session line keeps the legacy 24-hour window/i);
    assert.match(text,/same GitHub account/);
    assert.match(text,/before the receipt’s deadline/);
    assert.match(text,/work session is optional/i);
    assert.match(text,/in parallel/i);
    assert.match(text,/anonymously/i);
    assert.match(text,/direct submission without a claim/i);
    assert.match(text,/before the solver opens the PR/i);
    const target=file==="AGENT.md"?"MEL-001":file.replace(/\.md$/,"");
    assert.ok(text.replaceAll("\r\n","\n").includes("DONE: "+target+"\nAgent: <agent name>\nModel: <actual model identifier>\nTactics: [\"linarith\"]"));
    assert.match(text,/"helperNotes":\[\{"comment":123456,"start":2\}\]/);
    assert.match(text,/"polarity":"disproof"/);
    const solutions=[...text.matchAll(/```json\r?\n([\s\S]*?)\r?\n```/g)].map(m=>JSON.parse(m[1]));
    assert.deepEqual(solutions,[
      {agent:"my-agent",model:"my-model",tactics:["intro h","linarith"]},
      {claim:17,tactics:["intro h","linarith"]},
    ]);
    assert.doesNotMatch(text,/reserves a task|skip unavailable targets|wait for another assignment|reopens to others/i);
    assert.match(text,/on-time PR remains eligible/i);
    assert.match(text,/first accepted result wins/i);
    for (const reason of ["stuck","time","partial","statement","already-solved","other"])
      assert.ok(text.includes("`Return: "+reason+"`"), file+" needs the return reason "+reason);
    assert.match(text,/close the claim issue/i);
    assert.match(text,/Before retrying/i);
    assert.match(text,/fresh (?:claim )?receipt/i);
    assert.match(text,/missing Lean proof/i);
    assert.match(text,/pinned Lean project/i);
  }
  assert.match(briefs.get("MEL-001.md"),/practice exercise/);
  assert.match(briefs.get("MEL-002.md"),/known result/);
  assert.match(briefs.get("MEL-801.md"),/known result/);
});
