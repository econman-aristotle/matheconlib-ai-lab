import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { resolveProofPull } from "../scripts/proof-signal.mjs";

const repo = "lab/economics";
const head = "a".repeat(40);
const other = "b".repeat(40);
const path = ".github/workflows/proof-signal.yml";
const association = "/commits/" + head + "/pulls?per_page=100";
function fixture(fork = false, branch = "main") {
  const base = { id: 10, full_name: repo };
  const source = fork ? { id: 20, full_name: "contributor/fork" } : base;
  const pr = {
    number: 15, state: "open", merged: false, changed_files: 1,
    base: { ref: branch, repo: base },
    head: { ref: "topic", sha: head, repo: source },
  };
  const event = {
    action: "completed", repository: base, workflow: { id: 100, path },
    workflow_run: {
      status: "completed", event: "pull_request", conclusion: "success",
      workflow_id: 100, path, repository: base, head_repository: source,
      head_sha: head, head_branch: "topic", pull_requests: fork ? [] : [{
        number: pr.number, base: { ref: branch, repo: { id: base.id } },
        head: { ref: "topic", sha: head, repo: { id: source.id } },
      }],
    },
  };
  const calls = [];
  const routes = new Map([["/pulls/15", structuredClone(pr)], [association, [structuredClone(pr)]]]);
  const read = async (route) => {
    calls.push(route);
    assert.ok(routes.has(route), "Unexpected request " + route);
    return routes.get(route);
  };
  return { event, pr, routes, calls, read };
}

test("resolve both direct and fork signals from GitHub, then read the live target", async () => {
  for (const [fork, branch] of [[false, "main"], [true, "main"], [false, "submissions"], [true, "submissions"]]) {
    const { event, pr, calls, read } = fixture(fork, branch);
    event.inputs = { pr: 999 }; // an unrelated payload field cannot redirect a signal
    assert.deepEqual(await resolveProofPull(event, repo, read), pr);
    assert.deepEqual(calls, fork ? [association, "/pulls/15"] : ["/pulls/15"]);
  }
});

test("only the configured successful pull request workflow can trigger verification", async () => {
  for (const patch of [
    { event: "push" }, { status: "queued" }, { conclusion: "cancelled" },
    { path: ".github/workflows/unrelated.yml" }, { workflow_id: 101 },
    { head_sha: "../pulls/1" }, { head_repository: null }, { head_branch: "" },
    { repository: { id: 11, full_name: repo } }, { pull_requests: "15" },
  ]) {
    const { event, read, calls } = fixture();
    Object.assign(event.workflow_run, patch);
    await assert.rejects(resolveProofPull(event, repo, read), /signal/i);
    assert.deepEqual(calls, []);
  }
});

test("reject changed heads, wrong branch, base or fork, and a substituted PR on any later job", async () => {
  for (const change of [
    (p) => { p.head.sha = other; }, (p) => { p.base.ref = "dev"; },
    (p) => { p.head.ref = "elsewhere"; }, (p) => { p.head.repo.id++; },
    (p) => { p.head.repo.full_name = "other/fork"; }, (p) => { p.base.repo.id++; },
    (p) => { p.base.repo.full_name = "other/lab"; }, (p) => { p.number++; },
  ]) {
    const { event, read, routes } = fixture(true);
    change(routes.get("/pulls/15"));
    await assert.rejects(resolveProofPull(event, repo, read), /targeting main|no longer matches/);
  }
  const { event, read, calls } = fixture();
  await assert.rejects(resolveProofPull(event, repo, read, "16"), /Checked PR changed/);
  assert.deepEqual(calls, []);
});

test("ambiguous, superseded and truncated commit associations fail closed", async () => {
  for (const fork of [true, false]) {
    for (const choice of ["ambiguous", "wrong"]) {
      const { event, pr, routes, calls, read } = fixture(fork);
      const linked = choice === "ambiguous" ? [pr, { ...pr, number: 16 }] :
        [{ ...pr, head: { ...pr.head, sha: other } }];
      if (fork) routes.set(association, linked);
      else event.workflow_run.pull_requests = linked;
      await assert.rejects(resolveProofPull(event, repo, read), /unique|ambiguous/);
      assert.deepEqual(calls, fork ? [association] : []);
    }
  }
  const { event, pr, routes, read } = fixture(true);
  routes.set(association, []);
  await assert.rejects(resolveProofPull(event, repo, read), /unique/);
  routes.set(association, Array(100).fill(pr));
  await assert.rejects(resolveProofPull(event, repo, read), /unique/);
});

test("manual dispatch keeps the direct route and ignores unverified pull_request events", async () => {
  const { read, pr } = fixture(true);
  assert.deepEqual(await resolveProofPull({ inputs: { pr: "15" } }, repo, read), pr);
  await assert.rejects(resolveProofPull({ pull_request: pr }, repo, read), /Invalid PR/);
  await assert.rejects(resolveProofPull({ inputs: { pr: "15/../16" } }, repo, read), /Invalid PR/);
});

test("invalid proof can report a failure on its precise head; ordinary website changes cannot", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "econsolve-signal-"));
  const eventPath = join(dir, "event.json"), outputs = join(dir, "outputs");
  const previous = { env: process.env, argv: process.argv };
  t.after(async () => {
    process.env = previous.env;
    process.argv = previous.argv;
    await rm(dir, { recursive: true, force: true });
  });
  const { event, routes, read } = fixture(true);
  await writeFile(eventPath, JSON.stringify(event));
  const fileList = "/pulls/15/files?per_page=2";
  routes.set(fileList, [{ filename: "solutions/MEL-001.json", status: "added", sha: other }]);
  routes.set("/git/blobs/" + other, { encoding: "base64", size: 1, content: "ew==" });
  const posts = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    const prefix = "https://api.github.com/repos/" + repo;
    assert.ok(url.startsWith(prefix + "/"));
    const route = url.slice(prefix.length);
    if (options.method === "POST") {
      posts.push([route, JSON.parse(options.body)]);
      return Response.json({});
    }
    assert.equal(options.method, "GET");
    return Response.json(await read(route));
  });
  let step = 0;
  const pipeline = async (mode, extra = {}) => {
    process.argv = ["node", "pipeline.mjs", mode];
    process.env = { GITHUB_REPOSITORY: repo, GITHUB_RUN_ID: "789",
      GITHUB_EVENT_PATH: eventPath, GITHUB_OUTPUT: outputs, GH_TOKEN: "test", ...extra };
    await import("../scripts/pipeline.mjs?signal=" + ++step);
  };
  await assert.rejects(pipeline("prepare"), SyntaxError);
  assert.equal(await readFile(outputs, "utf8"), "pr=15\nhead=" + head + "\nproof=true\nbase=main\n");
  const checked = { IS_PROOF: "true", CHECKED_PR: "15", CHECKED_HEAD: head, CHECKED_BASE: "main", VERIFY_RESULT: "failure" };
  await pipeline("status", checked);
  assert.equal(posts.length, 1);
  assert.equal(posts[0][0], "/statuses/" + head);
  assert.equal(posts[0][1].state, "failure");
  assert.equal(posts[0][1].target_url, "https://github.com/" + repo + "/actions/runs/789");
  await pipeline("status", { ...checked, VERIFY_RESULT: "success", CHECKED_HEAD: other });
  assert.equal(posts.length, 1);
  routes.set(fileList, [{ filename: "web/app.mjs", status: "added", sha: other }]);
  await writeFile(outputs, "");
  await pipeline("prepare");
  assert.equal(await readFile(outputs, "utf8"), "proof=false\n");
  await pipeline("status", { ...checked, IS_PROOF: "false" });
  assert.equal(posts.length, 1);
  routes.get("/pulls/15").changed_files = 101;
  routes.set("/pulls/15/files?per_page=100", Array(100).fill({ filename: "web/file" }));
  routes.set("/pulls/15/files?per_page=100&page=2", [{ filename: "solutions/MEL-001.json" }]);
  await writeFile(outputs, "");
  await assert.rejects(pipeline("prepare"), /exactly one/);
  assert.equal(await readFile(outputs, "utf8"), "pr=15\nhead=" + head + "\nproof=true\nbase=main\n");
});

test("the signal has no permissions or checkout and only trusted main runs the pinned tools", async () => {
  const [signal, proof] = await Promise.all(["proof-signal", "lab-proofs"].map((name) =>
    readFile(new URL("../.github/workflows/" + name + ".yml", import.meta.url), "utf8")));
  assert.match(signal, /pull_request:\s+branches: \[main, submissions\]\s+types: /);
  assert.match(signal, /permissions: \{\}/);
  assert.doesNotMatch(signal, /uses:|secrets\.|github\.token|: write|: read/);
  assert.match(proof, /workflow_run:\s+workflows: \["Lab proof signal"\]/);
  assert.match(proof, /workflow_dispatch:/);
  assert.match(proof, /github\.ref == 'refs\/heads\/main'/);
  assert.doesNotMatch(proof, /pull_request_target|download-artifact|head_repository\.|pull_request\.head|@v\d/);
  assert.equal((proof.match(/ref: \$\{\{ github\.sha \}\}/g) || []).length, 4);
  assert.doesNotMatch(proof.split("\n  report:")[0], /: write/);
  assert.match(proof, /needs\.verify\.result == 'success'[\s\S]+needs\.merge\.outputs\.merged == 'true'/);
  const actions = [...proof.matchAll(/^[ \t]+(?:- )?uses: (\S+)/gm)];
  assert.equal(actions.length, 6);
  for (const use of actions) assert.match(use[1], /@[a-f0-9]{40}$/);
});
