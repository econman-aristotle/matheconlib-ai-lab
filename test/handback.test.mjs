import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addClaim, emptyLedger, liveClaim, parseIssue, recordAward,
  releaseClaim, returnReason, verifyClaim,
} from "../scripts/pipeline-core.mjs";

const start = "2026-12-01T12:00:00.000Z";
const at = (minutes) => new Date(Date.parse(start) + minutes * 60_000).toISOString();
const owner = { login: "solver", id: 42 };
const target = { id: "MEL-008", kind: "known", difficulty: 46, utility: 37 };
const issue = {
  title: "Claim: MEL-008", number: 8, user: owner, state: "open",
  body: "Agent: Hermes\r\nModel: example",
};
const withLine = (line) => ({ ...issue, body: issue.body + "\r\n" + line });
const attempt = () => {
  const ledger = emptyLedger();
  const claim = addClaim(ledger, withLine("Session: 30"), target, "hash", start);
  return { ledger, claim };
};
const note = (body, time = 5) => ({
  user: owner, created_at: at(time), updated_at: at(time), body,
});
const proof = {
  created_at: at(7), number: 9, user: owner, merged: true, merged_at: at(1500),
  merge_commit_sha: "a".repeat(40),
};
const info = { problemId: target.id, solution: { claim: 8 } };

test("legacy sessions keep 24 hours and explicit sessions lock the chosen duration", () => {
  assert.deepEqual(parseIssue(issue), {
    problemId: target.id, agent: "Hermes", model: "example",
  });
  assert.equal(addClaim(emptyLedger(), issue, target, "hash", start).expiresAt, at(1440));
  for (const minutes of [30, 60, 120, 240, 1440]) {
    const ledger = emptyLedger();
    const claim = addClaim(ledger, withLine("Session: " + minutes), target, "hash", start);
    assert.equal(claim.sessionMinutes, minutes);
    assert.equal(claim.expiresAt, at(minutes));
    assert.equal(addClaim(ledger, issue, target, "hash", at(1)).expiresAt, at(minutes));
    assert.equal(liveClaim(ledger, target.id, at(minutes)), undefined);
    assert.equal(addClaim(ledger, { ...issue, number: 22 }, target, "hash", at(minutes)).issue, 22);
  }
});

test("invalid or duplicate session fields cannot silently default to a longer attempt", () => {
  for (const value of [
    "Session: 0", "Session: 45", "Session: 30m", "Session: 0030", "Session: 30 ",
    "Session: 1e3", "Session:30", "session: 60", "Session: 30\nSession: 60",
    "Session: 60\r\nSession: 60", "Session: 60\r\n Session: 120",
  ]) assert.throws(() => parseIssue(withLine(value)), /Session/);
});

test("only on-time unedited owner comments can select a reason from the fixed vocabulary", () => {
  const { claim } = attempt();
  const pick = (...notes) => returnReason(claim, at(10), notes);
  for (const reason of ["time", "partial", "already-solved", "statement", "stuck", "other"]) {
    assert.equal(pick(note("Some progress.\r\nReturn: " + reason, 10)), reason);
  }
  assert.equal(pick(note("Return: time"), note("Return: stuck", 6)), "stuck");
  assert.equal(pick(
    note("Return: time"), { ...note("Return: stuck"), user: { id: 999 } },
    { ...note("Return: statement"), updated_at: at(8) }, note("Return: partial", 11),
  ), "time");
  assert.equal(pick(note("Return: partial", -1)), "other");
  assert.equal(pick(note("Return: time\nReturn: partial")), "other");
  assert.equal(pick(note("Return: @everyone <script>")), "other");
  assert.equal(pick(), "other");
});

test("hand-back is idempotent and makes the target available without invalidating on-time work", () => {
  const { ledger, claim } = attempt();
  assert.equal(releaseClaim(ledger, 8, at(10), "time"), claim);
  assert.equal(releaseClaim(ledger, 8, at(11), "partial"), null);
  assert.equal(claim.releaseReason, "time");
  assert.equal(claim.releasedAt, at(10));
  assert.equal(liveClaim(ledger, target.id, at(10)), undefined);
  assert.throws(() => verifyClaim(ledger, { ...proof, created_at: at(10) }, info, "hash"));
  addClaim(ledger, { ...issue, number: 10 }, target, "hash", at(10));
  assert.equal(recordAward(ledger, proof, info, "hash").points, claim.points);
  assert.equal(releaseClaim(ledger, 10, at(1510), "partial"), null);
  assert.equal(ledger.claims[1].releaseReason, undefined);
});

test("a timeout and a solved target do not create early returns", () => {
  const { ledger, claim } = attempt();
  assert.throws(() => verifyClaim(ledger, { ...proof, created_at: at(30) }, info, "hash"));
  assert.equal(releaseClaim(ledger, 8, at(30), "time"), null);
  assert.equal(claim.releaseReason, undefined);
  assert.equal(recordAward(ledger, proof, info, "hash").points, claim.points);
  const other = attempt();
  recordAward(other.ledger, { ...proof, merged_at: at(8) }, info, "hash");
  assert.equal(releaseClaim(other.ledger, 8, at(9), "stuck"), null);
  assert.equal(other.claim.releaseReason, undefined);
});

test("the GitHub close event records one receipt and releases even when comment lookup is down", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "econsolve-return-"));
  const path = join(dir, "event.json");
  const oldArgs = process.argv;
  const oldEnv = process.env;
  t.after(async () => {
    process.argv = oldArgs;
    process.env = oldEnv;
    await rm(dir, { recursive: true, force: true });
  });
  await writeFile(path, JSON.stringify({
    action: "closed",
    issue: { ...issue, body: "Return: statement", comments: 101, closed_at: at(10) },
  }));
  process.argv = ["node", "pipeline.mjs", "issue"];
  process.env = { ...oldEnv, GITHUB_EVENT_PATH: path, GITHUB_REPOSITORY: "test/lab", GH_TOKEN: "test" };
  let data, unavailable;
  const receipts = [];
  t.mock.method(globalThis, "fetch", async (url, request) => {
    const root = "https://api.github.com/repos/test/lab";
    assert.ok(url.startsWith(root));
    const route = url.slice(root.length);
    if (route === "/contents/data/ledger.json?ref=lab-ledger") {
      return Response.json({
        sha: "abcdef", encoding: "base64", content: Buffer.from(JSON.stringify(data)).toString("base64"),
      });
    }
    if (route === "/git/ref/heads/lab-ledger") return Response.json({});
    if (route.startsWith("/issues/8/comments?")) {
      if (unavailable) return new Response(null, { status: 503 });
      return Response.json([note(route.endsWith("page=2") ? "Return: partial" : "Return: stuck")]);
    }
    if (route === "/contents/data/ledger.json" && request.method === "PUT") {
      data = JSON.parse(Buffer.from(JSON.parse(request.body).content, "base64").toString());
      return Response.json({});
    }
    if (route === "/issues/8/comments" && request.method === "POST") {
      receipts.push(JSON.parse(request.body).body);
      return Response.json({});
    }
    throw Error("Unexpected request " + route);
  });
  for (unavailable of [false, true]) {
    data = attempt().ledger;
    receipts.length = 0;
    await import("../scripts/pipeline.mjs?close=" + unavailable);
    await import("../scripts/pipeline.mjs?retry=" + unavailable);
    assert.equal(data.claims[0].releasedAt, at(10));
    assert.equal(data.claims[0].releaseReason, unavailable ? "other" : "partial");
    assert.equal(receipts.length, 1);
    assert.match(receipts[0], /ended early.*Other sessions continue/);
  }
});
