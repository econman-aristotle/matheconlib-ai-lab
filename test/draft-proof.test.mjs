import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { draft, parseCli, readTarget } from "../scripts/draft-proof.mjs";
import { validateSolution } from "../scripts/pipeline-core.mjs";

const local = {
  MATHECONLIB_API_BASE: "http://localhost:1234/v1",
  MATHECONLIB_MODEL: "local-fixture",
};
const noNetwork = () => {
  throw new Error("Unexpected network request");
};
const reply = (content) =>
  Response.json({
    choices: [
      { finish_reason: "stop", message: { content: JSON.stringify(content) } },
    ],
  });
async function directory(t) {
  const dir = await mkdtemp(join(tmpdir(), "matheconlib-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}
const args = (out) => ["MEL-001", "--out", out, "--claim", "27"];
const directArgs = (out, agent = "my-agent") => [
  "MEL-001", "--out", out, "--agent", agent,
];

test("dry runs work offline and reveal the selected pinned declaration only", async (t) => {
  const dir = await directory(t);
  const body = JSON.parse(
    await draft(["MEL-001", "--dry-run", "--out", dir], {
      env: {},
      fetchImpl: noNetwork,
    }),
  );
  const prompt = JSON.parse(body.messages[1].content);
  assert.match(prompt.declaration, /def mel001 : Prop/);
  assert.doesNotMatch(prompt.declaration, /mel002/);
  assert.match(prompt.toolchain, /^leanprover\/lean4:/);
  assert.match(prompt.dependencies.matheconlib, /^[a-f0-9]{40}$/);
  assert.equal(body.response_format.json_schema.strict, true);
  assert.deepEqual(await readdir(dir), []);
});

test("every formalized entry matches its local Lean definition", async () => {
  const [main, reductions] = await Promise.all(
    ["problems.json", "reductions.json"].map(async (n) =>
      JSON.parse(
        await readFile(new URL("../catalog/" + n, import.meta.url), "utf8"),
      ),
    ),
  );
  const items = [...main, ...reductions.flatMap((r) => r.children)];
  await Promise.all(
    items
      .filter((p) => p.kind !== "unformalized")
      .map(async (p) => {
        const info = await readTarget(p.id);
        assert.equal(info.target, p.leanModule + "." + p.leanName);
      }),
  );
});

test("a child dry run uses only its own trusted lower-bound statement", async () => {
  const body = JSON.parse(
    await draft(["MEL-801", "--dry-run"], { env: {}, fetchImpl: noNetwork }),
  );
  const prompt = JSON.parse(body.messages[1].content);
  assert.equal(prompt.target, "Lab.Reductions.mel801");
  assert.match(prompt.declaration, /def mel801 : Prop/);
  assert.doesNotMatch(prompt.declaration, /mel802|mel008FromBounds/);
  assert.deepEqual(prompt.imports, ["import Lab.Targets"]);
});

test("real path exercises one mock provider call and saves only validated JSON", async (t) => {
  const out = await directory(t);
  let calls = 0;
  const fetchImpl = async (url, req) => {
    calls++;
    assert.equal(url.href, "http://localhost:1234/v1/chat/completions");
    assert.equal(req.redirect, "error");
    assert.equal(req.headers.Authorization, undefined);
    assert.equal(JSON.parse(req.body).model, "local-fixture");
    return reply({ tactics: ["intro A P a v d", "ring"] });
  };
  assert.match(
    await draft(args(out), { env: local, fetchImpl }),
    /Nothing was submitted/,
  );
  assert.equal(calls, 1);
  assert.deepEqual(await readdir(out), ["MEL-001.json"]);
  const stored = validateSolution(
    JSON.parse(await readFile(join(out, "MEL-001.json"), "utf8")),
  );
  assert.deepEqual(stored, { claim: 27, tactics: ["intro A P a v d", "ring"] });
  await assert.rejects(
    draft(args(out), { env: local, fetchImpl: noNetwork }),
    /already exists/,
  );
});

test("a direct draft uses the local agent and the model requested, without a session", async (t) => {
  const out = await directory(t);
  let calls = 0;
  await draft(directArgs(out, "  local-agent  "), {
    env: { ...local, MATHECONLIB_MODEL: "  org/fixture-v2  " },
    fetchImpl: async (_, req) => {
      calls++;
      assert.equal(JSON.parse(req.body).model, "org/fixture-v2");
      assert.doesNotMatch(req.body, /local-agent/);
      return reply({ tactics: ["intro A P a v d", "ring"] });
    },
  });
  assert.equal(calls, 1);
  const stored = JSON.parse(await readFile(join(out, "MEL-001.json"), "utf8"));
  assert.deepEqual(validateSolution(stored), {
    agent: "local-agent",
    model: "org/fixture-v2",
    tactics: ["intro A P a v d", "ring"],
  });
});

test("ambiguous or invalid attribution is rejected before a model request", async (t) => {
  const out = await directory(t);
  assert.throws(() => parseCli([...args(out), "--agent", "example"]), /either/);
  assert.throws(() => parseCli(directArgs(out, "  ")), /--agent/);
  assert.throws(() => parseCli(["MEL-001", "--claim", "0", "--out", out]), /numeric claim/);
  for (const [agent, model] of [["bad\nagent", "model"], ["agent", "a".repeat(81)]]) {
    await assert.rejects(
      draft(directArgs(out, agent), {
        env: { ...local, MATHECONLIB_MODEL: model },
        fetchImpl: noNetwork,
      }),
      /agent and model names/,
    );
  }
  assert.deepEqual(await readdir(out), []);
});

test("the model cannot replace direct attribution or add a claim", async (t) => {
  const out = await directory(t);
  for (const extra of [{ agent: "another" }, { model: "different" }, { claim: 17 }]) {
    await assert.rejects(
      draft(directArgs(out), {
        env: local,
        fetchImpl: async () => reply({ ...extra, tactics: ["simp"] }),
      }),
      /unexpected fields/,
    );
  }
  assert.deepEqual(await readdir(out), []);
});

test("malformed, disallowed and empty drafts never create an output directory", async (t) => {
  const parent = await directory(t);
  const out = join(parent, "still-absent");
  for (const payload of [
    { tactics: ["unknown_tactic"] },
    { tactics: ["simp"], claim: 1 },
    { tactics: [] },
    { tactics: ["simp\ntrivial"] },
  ]) {
    await assert.rejects(
      draft(args(out), { env: local, fetchImpl: async () => reply(payload) }),
    );
  }
  assert.deepEqual(await readdir(parent), []);
});

test("provider failures leave no output and do not print the provider response body", async (t) => {
  const dir = await directory(t);
  await assert.rejects(
    draft(args(dir), {
      env: local,
      fetchImpl: async () =>
        new Response("provider-internal-details", { status: 429 }),
    }),
    (err) =>
      err.message.includes("HTTP 429") &&
      !err.message.includes("provider-internal"),
  );
  await assert.rejects(
    draft(args(dir), {
      env: local,
      fetchImpl: async () =>
        Response.json({
          choices: [{ finish_reason: "length", message: { content: "{}" } }],
        }),
    }),
    /stopped early/,
  );
  assert.deepEqual(await readdir(dir), []);
});

test("live mode requires explicit provider settings, output and attribution", async (t) => {
  const dir = await directory(t);
  await assert.rejects(
    draft(args(dir), { env: {}, fetchImpl: noNetwork }),
    /MATHECONLIB_API_BASE/,
  );
  await assert.rejects(
    draft(args(dir), {
      env: { ...local, MATHECONLIB_API_BASE: "http://example.test/v1" },
      fetchImpl: noNetwork,
    }),
    /HTTPS/,
  );
  await assert.rejects(
    draft(args(dir), {
      env: { ...local, MATHECONLIB_API_BASE: "https://example.test/v1" },
      fetchImpl: noNetwork,
    }),
    /API_KEY/,
  );
  assert.throws(() => parseCli(["MEL-001", "--out", dir]), /numeric claim/);
  assert.throws(
    () => parseCli(["MEL-001", "--claim", "42"]),
    /output directory/,
  );
  await assert.rejects(
    draft(["MEL-999999", "--dry-run"], { env: {}, fetchImpl: noNetwork }),
    /No formalized/,
  );
});
