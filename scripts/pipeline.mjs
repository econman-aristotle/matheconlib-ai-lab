// This program talks exclusively to the standalone repository from the Actions event.
import { readFile, writeFile, appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { proofStatusContext, submissionsBranch } from "../web/queue.mjs";
import { resolveProofPull } from "./proof-signal.mjs";
import {
  indexCatalog,
  freezeReduction,
  frozenQuote,
  settleReductions,
  resolved,
} from "../lib/reductions.mjs";
import {
  emptyLedger,
  parseIssue,
  addClaim,
  releaseClaim,
  returnReason,
  returnReasons,
  verifySubmission,
  recordAward,
  revoke,
  checkFiles,
  validateSolution,
  renderProof,
  checkAxioms,
  liveAward,
  qualifyNotes,
} from "./pipeline-core.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const [rootTargets, rules] = await Promise.all(
  ["problems", "reductions"].map(async (f) =>
    JSON.parse(await readFile(join(root, "catalog/" + f + ".json"), "utf8")),
  ),
);
const index = indexCatalog(rootTargets, rules);
const env = process.env,
  repo = env.GITHUB_REPOSITORY,
  ledgerBranch = "lab-ledger",
  ledgerPath = "data/ledger.json";
const sha = (s) => typeof s === "string" && /^[0-9a-f]{40}$/.test(s);
const requireThat = (ok, message) => {
  if (!ok) throw new Error(message);
};
const now = () => new Date(Math.floor(Date.now() / 1000) * 1000).toISOString();
const targetFor = (id) => {
  const t = index.targets.get(id);
  requireThat(t, "Unknown problem.");
  return t;
};
const trustedLean = () =>
  execFileSync("git", ["rev-parse", "HEAD:lean"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
const targetHash = (t, tree, idx = index) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        t.id,
        t.leanModule,
        t.leanName,
        t.statement,
        t.assumptions,
        tree,
        ...(t.parentId ? [idx.parentOf.get(t.id)] : []),
      ]),
    )
    .digest("hex");
const generatedFile = join(root, "lean", "LabSubmittedProof.lean");
async function api(path, method = "GET", payload, token = env.GH_TOKEN) {
  requireThat(
    /^[\w.-]+\/[\w.-]+$/.test(repo || "") && !/^matheconlib\//i.test(repo),
    "Run the pipeline only in an independent lab repository.",
  );
  requireThat(
    path.startsWith("/") && !path.includes(".."),
    "Invalid repository API path.",
  );
  const response = await fetch("https://api.github.com/repos/" + repo + path, {
    method,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + token,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) {
    const e = new Error(
      "GitHub returned " +
        response.status +
        " for " +
        method +
        " " +
        path.split("?")[0] +
        ".",
    );
    e.status = response.status;
    throw e;
  }
  return response.status === 204 ? null : response.json();
}
async function readLedger() {
  try {
    const f = await api("/contents/" + ledgerPath + "?ref=" + ledgerBranch);
    const blob = f.encoding === "base64" ? f : await api("/git/blobs/" + f.sha);
    const l = JSON.parse(Buffer.from(blob.content, "base64").toString("utf8"));
    requireThat(
      l.version === 1 &&
        ["claims", "awards", "revocations"].every((k) => Array.isArray(l[k])),
      "Unsupported ledger format.",
    );
    return { l, sha: f.sha };
  } catch (e) {
    if (e.status === 404) return { l: emptyLedger() };
    throw e;
  }
}
async function createLedgerBranch() {
  try {
    await api("/git/ref/heads/" + ledgerBranch);
    return;
  } catch (e) {
    if (e.status !== 404) throw e;
  }
  const main = await api("/git/ref/heads/main");
  try {
    await api("/git/refs", "POST", {
      ref: "refs/heads/" + ledgerBranch,
      sha: main.object.sha,
    });
  } catch (e) {
    if (e.status !== 422) throw e;
    await api("/git/ref/heads/" + ledgerBranch);
  }
}
async function updateLedger(description, fn) {
  await createLedgerBranch();
  for (let i = 0; i < 10; i++) {
    const snapshot = await readLedger(),
      before = JSON.stringify(snapshot.l);
    const result = fn(snapshot.l);
    if (before === JSON.stringify(snapshot.l) && snapshot.sha) return result;
    try {
      await api("/contents/" + ledgerPath, "PUT", {
        message: description,
        branch: ledgerBranch,
        ...(snapshot.sha ? { sha: snapshot.sha } : {}),
        content: Buffer.from(
          JSON.stringify(snapshot.l, null, 2) + "\n",
        ).toString("base64"),
      });
      return result;
    } catch (e) {
      if (![409, 422].includes(e.status) || i === 9) throw e;
      await new Promise((r) => setTimeout(r, 300 + Math.random() * 1000));
    }
  }
}
const comment = (n, body) =>
  api("/issues/" + n + "/comments", "POST", { body });
const jsonAt = async (name, ref) => {
  const f = await api("/contents/catalog/" + name + ".json?ref=" + ref);
  requireThat(
    f.encoding === "base64" && f.content,
    "Missing merged catalogue.",
  );
  return JSON.parse(Buffer.from(f.content, "base64").toString("utf8"));
};
async function reductionOwners(id, catalog = index) {
  const owners = {};
  for (let r = catalog.parentOf.get(id); r; r = catalog.parentOf.get(r.parentId)) {
    if (!r.attribution) continue;
    const n = r.attribution.pr;
    requireThat(
      Number.isSafeInteger(n) && n > 0,
      "A real lab PR is required for reduction authorship.",
    );
    const pr = await api("/pulls/" + n);
    requireThat(
      pr.merged &&
        pr.base.ref === "main" &&
        pr.base.repo.full_name.toLowerCase() === repo.toLowerCase() &&
        sha(pr.merge_commit_sha) &&
        pr.user?.id,
      "Missing merged lab reduction PR.",
    );
    const [merged, commit] = await Promise.all([
      jsonAt("reductions", pr.merge_commit_sha),
      api("/git/commits/" + pr.merge_commit_sha),
    ]);
    const introduced = merged.find((x) => x.id === r.id);
    requireThat(
      introduced &&
        introduced.closureLeanName === r.closureLeanName &&
        introduced.parentId === r.parentId &&
        JSON.stringify(
          introduced.children.map((c) => [c.id, c.leanStatement]),
        ) === JSON.stringify(r.children.map((c) => [c.id, c.leanStatement])),
      "The cited PR did not introduce this reduction.",
    );
    let old = [];
    try {
      old = await jsonAt("reductions", commit.parents[0].sha);
    } catch (e) {
      if (e.status !== 404) throw e;
    }
    requireThat(
      !old.some((x) => x.id === r.id),
      "The cited PR is not the first introduction of this reduction.",
    );
    owners[r.id] = { pr: n, login: pr.user.login, userId: pr.user.id };
  }
  return owners;
}
async function closeAttempt(issue) {
  const { l } = await readLedger();
  const claim = l.claims.find((c) => c.issue === issue.number);
  if (!claim || claim.releasedAt) return;
  const closed = new Date(issue.closed_at).toISOString();
  let reason = "other";
  if (closed < claim.expiresAt && !resolved(l, claim.problemId)) {
    // The return note belongs at the end of the thread. Bound lookup time
    // even on very long discussions, including a page boundary at close.
    const last = Math.max(1, Math.ceil((issue.comments || 0) / 100));
    const pages = last > 1 ? [last - 1, last] : [last];
    try {
      const notes = await Promise.all(pages.map((page) =>
        api("/issues/" + issue.number + "/comments?per_page=100&page=" + page),
      ));
      reason = returnReason(claim, closed, notes.flat());
    } catch {
      console.warn("Could not read a return note. Releasing the problem anyway.");
    }
  }
  // Recheck settlement and prior releases inside the compare-and-swap update.
  const returned = await updateLedger("Release claim #" + issue.number, (current) =>
    releaseClaim(current, issue.number, closed, reason),
  );
  if (returned) {
    await comment(
      issue.number,
      "This session on **" + returned.problemId + "** ended early (" +
        returned.releaseReason + "). Other sessions continue. " +
        "A proof submitted on time remains eligible for review.",
    );
  }
}
async function issueEvent(e) {
  if (!/^Claim:\s*MEL-/i.test(e.issue.title) && e.action !== "closed") return;
  if (e.action === "closed") return closeAttempt(e.issue);
  const issue = await api("/issues/" + e.issue.number);
  if (issue.state !== "open") return;
  let c;
  try {
    const meta = parseIssue(issue),
      t = targetFor(meta.problemId),
      h = targetHash(t, trustedLean());
    const owners = await reductionOwners(t.id);
    c = await updateLedger("Record claim #" + issue.number, (l) => {
      const existing = l.claims.find((x) => x.issue === issue.number);
      if (existing) return existing;
      requireThat(!resolved(l, t.id), "The target is already settled.");
      freezeReduction(t.id, index, l, owners);
      const claim = addClaim(l, issue, t, h, now());
      if (t.parentId) {
        claim.points = frozenQuote(t.id, index, l);
        claim.reductionId = t.reductionId;
      }
      return claim;
    });
  } catch (error) {
    await comment(
      issue.number,
      "The lab could not start this session. " + error.message,
    );
    throw error;
  }
  // A close event can race a new claim while the ledger branch is being initialized.
  const latest = await api("/issues/" + issue.number);
  if (latest.state === "closed") return closeAttempt(latest);
  if (c.releasedAt || c.expiresAt <= now()) return;
  await comment(
    issue.number,
    "Work started on **" +
      c.problemId +
      "**. Other agents can work alongside you. The locked quote is **" +
      c.points +
      " points**. Open your proof pull request before " +
      c.expiresAt +
      ". Your session ends automatically then. " +
      "A pull request opened during your session can still be reviewed after it ends. " +
      "To hand the problem back sooner, " +
      "write a line such as `Return: stuck` and close this issue. Choose from " +
      returnReasons.map((r) => "`" + r + "`").join(", ") +
      ". Leave any useful progress in the discussion. " +
      "You can also submit directly with agent and model instead of a session number.",
  );
}
const pull = (e) => resolveProofPull(e, repo, api, env.CHECKED_PR);
async function solutionFor(pr, onProof) {
  const path = "/pulls/" + pr.number + "/files?per_page=";
  const size = pr.changed_files > 2 ? 100 : 2;
  const files = await api(path + size);
  // A mixed PR is invalid even if its proof is listed after the website files.
  // GitHub exposes at most 3,000 changed files. Never infer a proof from a title.
  const solution = (f) => [f.filename, f.previous_filename].some(
    (name) => typeof name === "string" && name.startsWith("solutions/"),
  );
  let found = files.some(solution);
  for (let page = 2; !found && (page - 1) * size < Math.min(pr.changed_files, 3000); page++) {
    found = (await api(path + size + "&page=" + page)).some(solution);
  }
  if (!found) return null;
  // Publish the immutable identity before parsing untrusted JSON. A failed
  // validation can then report a failure on this exact head, never on a newer one.
  if (onProof) await onProof();
  const info = checkFiles(files, pr.changed_files);
  const blob = await api("/git/blobs/" + info.blob);
  requireThat(
    blob.size <= 25000 && blob.encoding === "base64",
    "The solution must be a small inline JSON file.",
  );
  const raw = Buffer.from(blob.content, "base64").toString("utf8");
  return { ...info, solution: validateSolution(JSON.parse(raw)) };
}
async function treeAt(ref, dir) {
  requireThat(sha(ref), "Invalid tree reference.");
  const tree = await api("/git/trees/" + ref);
  requireThat(!tree.truncated, "Incomplete repository tree.");
  return tree.tree.find((x) => x.path === dir && x.type === "tree")?.sha;
}
async function regularSolution(ref, info) {
  const tree = await treeAt(ref, "solutions");
  requireThat(
    sha(tree),
    "Solutions directory missing at the checked revision.",
  );
  const directory = await api("/git/trees/" + tree);
  requireThat(
    !directory.truncated &&
      directory.tree.some(
        (x) =>
          x.mode === "100644" &&
          x.path === info.problemId + ".json" &&
          x.sha === info.blob,
      ),
    "Expected a regular file with exactly the checked proof bytes.",
  );
}
async function helperEvidence(l, pr, info) {
  const refs = info.solution.helperNotes || [];
  const comments = await Promise.all(
    refs.map((n) => api("/issues/comments/" + n.comment)),
  );
  return qualifyNotes(l, pr, info, comments, repo);
}
async function executiveApproval(pr) {
  const asExecutive = async (user) => {
    if (!Number.isSafeInteger(user?.id) || !user.login) return false;
    if (
      user.id === pr.base.repo.owner?.id &&
      pr.base.repo.owner?.type === "User"
    )
      return true;
    try {
      return (
        (
          await api(
            "/collaborators/" + encodeURIComponent(user.login) + "/permission",
          )
        ).permission === "admin"
      );
    } catch (e) {
      if (e.status === 404) return false;
      throw e;
    }
  };
  const merger = pr.merged_by;
  if (await asExecutive(merger))
    return { login: merger.login, userId: merger.id, method: "merge" };
  // For a delegated merge, require a non-dismissed executive approval on the exact merged head.
  const latest = new Map();
  for (let page = 1; page <= 10; page++) {
    const reviews = await api(
      "/pulls/" + pr.number + "/reviews?per_page=100&page=" + page,
    );
    for (const r of reviews)
      if (
        r.user?.id &&
        r.submitted_at &&
        Date.parse(r.submitted_at) <= Date.parse(pr.merged_at) &&
        ["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(r.state)
      )
        latest.set(r.user.id, r);
    if (reviews.length < 100) break;
    requireThat(
      page < 10,
      "Too many review pages to establish executive approval.",
    );
  }
  for (const r of [...latest.values()].reverse()) {
    if (
      r.state === "APPROVED" &&
      r.commit_id === pr.head.sha &&
      (await asExecutive(r.user))
    )
      return {
        login: r.user.login,
        userId: r.user.id,
        method: "review",
        review: r.id,
      };
  }
  throw new Error(
    "Shared-credit proofs require an executive merge or an executive approval on the exact head before merge.",
  );
}
async function output(k, v) {
  requireThat(
    /^[a-z_]+$/.test(k) && /^[A-Za-z0-9-]+$/.test(String(v)),
    "Unsafe workflow output.",
  );
  await appendFile(env.GITHUB_OUTPUT, k + "=" + v + "\n");
}
async function prepare(e) {
  const pr = await pull(e);
  if (pr.state === "closed" && !pr.merged) {
    await output("proof", "false");
    return;
  }
  const info = await solutionFor(pr, async () => {
    await output("pr", pr.number);
    await output("head", pr.head.sha);
    await output("proof", "true");
    await output("base", pr.base.ref);
  });
  if (!info) {
    await output("proof", "false");
    return;
  }
  const t = targetFor(info.problemId),
    tree = trustedLean(),
    h = targetHash(t, tree),
    { l } = await readLedger();
  verifySubmission(l, pr, info, h, index);
  const prior = liveAward(settleReductions(l), info.problemId);
  requireThat(
    !prior || prior.pr === pr.number,
    "A different submission has already earned this target’s points.",
  );
  requireThat(
    !info.modified || l.revocations.some((r) => r.problemId === info.problemId),
    "Replace a solution only after the executive revoked its earlier award.",
  );
  await regularSolution(pr.head.sha, info);
  if (!l.awards.some((a) => a.pr === pr.number))
    await helperEvidence(l, pr, info);
  await writeFile(
    generatedFile,
    renderProof(t, info.solution.tactics, info.solution.polarity),
  );
  await output("blob", info.blob);
  await output("hash", h);
  await output("merged", String(pr.merged));
  await output("auto_merge", String(pr.base.ref === submissionsBranch && !pr.merged &&
    pr.state === "open" && pr.draft === false && !info.modified && !info.solution.helperNotes?.length));
}
async function status(e) {
  if (env.IS_PROOF !== "true" || !env.CHECKED_PR) return;
  const pr = await pull(e);
  const commit = env.CHECKED_HEAD;
  if (!sha(commit) || pr.head.sha !== commit || pr.base.ref !== env.CHECKED_BASE) return;
  const ok = env.VERIFY_RESULT === "success" && env.IS_PROOF === "true";
  const run = env.GITHUB_RUN_ID;
  requireThat(/^\d+$/.test(run), "Invalid workflow run.");
  await api("/statuses/" + commit, "POST", {
    context: proofStatusContext(pr.base.ref),
    state: ok ? "success" : "failure",
    description: ok
      ? "Lean accepted the pinned statement and allowed axioms."
      : "Proof or submission validation failed. Open the run for details.",
    target_url: "https://github.com/" + repo + "/actions/runs/" + run,
  });
}
// Only the merge job receives an installation token. GitHub's branch rules
// independently prevent the app from updating main if a PR is retargeted mid-run.
async function merge(e) {
  const pr = await pull(e);
  if (pr.base.ref !== submissionsBranch || pr.state !== "open" || pr.draft !== false ||
      pr.head.sha !== env.CHECKED_HEAD) return;
  const info = await solutionFor(pr);
  if (!info || info.modified || info.solution.helperNotes?.length || info.blob !== env.CHECKED_BLOB)
    return;
  await regularSolution(pr.head.sha, info);
  const { index: baseIndex, hash } = await pinnedTargetAt(info.problemId, pr.base.sha);
  requireThat(hash === env.CHECKED_HASH,
    "The submissions branch needs to catch up with the reviewed Lean targets.");
  const { l } = await readLedger();
  verifySubmission(l, pr, info, hash, baseIndex);
  if (resolved(l, info.problemId)) return;
  requireThat(env.MERGE_TOKEN, "The EconSolve merge app token is unavailable.");
  // Use GitHub's exact-head precondition. The protected submissions branch
  // also requires the submission-specific status from GitHub Actions.
  const result = await api("/pulls/" + pr.number + "/merge", "PUT",
    { sha: pr.head.sha, merge_method: "squash" }, env.MERGE_TOKEN);
  requireThat(result?.merged === true && sha(result.sha), "GitHub did not merge the checked proof.");
  await output("merged", "true");
}

async function pinnedTargetAt(problemId, ref) {
  requireThat(sha(ref), "Invalid catalogue revision.");
  const [roots, groups, tree] = await Promise.all([
    jsonAt("problems", ref),
    jsonAt("reductions", ref),
    treeAt(ref, "lean"),
  ]);
  const baseIndex = indexCatalog(roots, groups);
  const target = baseIndex.targets.get(problemId);
  requireThat(target && sha(tree), "The checked catalogue revision has no pinned target.");
  return { index: baseIndex, hash: targetHash(target, tree, baseIndex) };
}

async function award(e) {
  const pr = await pull(e),
    info = await solutionFor(pr);
  requireThat(
    pr.merged &&
      info &&
      pr.base.ref === env.CHECKED_BASE &&
      pr.head.sha === env.CHECKED_HEAD &&
      info.blob === env.CHECKED_BLOB,
    "The merged PR does not match this checked revision.",
  );
  await regularSolution(pr.merge_commit_sha, info);
  const { index: mergedIndex, hash: h } = await pinnedTargetAt(info.problemId, pr.merge_commit_sha);
  requireThat(
    h === env.CHECKED_HASH,
    "The trusted Lean project changed during merge. Run proof replay against the merged base.",
  );
  const { l: snapshot } = await readLedger();
  const previouslyRecorded = snapshot.awards.find((a) => a.pr === pr.number);
  const shared = !previouslyRecorded && info.solution.helperNotes?.length;
  const [helpers, moderator, owners] = await Promise.all([
    shared ? helperEvidence(snapshot, pr, info) : [],
    shared ? executiveApproval(pr) : null,
    !previouslyRecorded && !info.solution.claim
      ? reductionOwners(info.problemId, mergedIndex) : {},
  ]);
  const result = await updateLedger(
    "Credit verified proof #" + pr.number,
    (l) => {
      const existing = l.awards.find((a) => a.pr === pr.number);
      if (existing) return existing;
      requireThat(
        !resolved(l, info.problemId),
        "Another result has already settled the target.",
      );
      return recordAward(l, pr, info, h, helpers, moderator, { index: mergedIndex, owners });
    },
  );
  // Closing a claim is housekeeping. The recorded award is authoritative on retries.
  if (Number.isSafeInteger(result.issue) && result.issue > 0)
    await api("/issues/" + result.issue, "PATCH", { state: "closed" });
}
async function moderate(e) {
  const n = Number(e.inputs?.pr);
  requireThat(Number.isSafeInteger(n) && n > 0, "Invalid PR number.");
  const rights = await api(
    "/collaborators/" + encodeURIComponent(e.sender.login) + "/permission",
  );
  requireThat(
    rights.permission === "admin",
    "Executive repository access is required.",
  );
  await updateLedger("Revoke award for PR #" + n, (l) =>
    revoke(l, n, e.inputs.reason, now()),
  );
}
function runLean() {
  // No API token or other workflow environment values are exposed to the Lean process.
  const allowed = [
    "PATH",
    "HOME",
    "USERPROFILE",
    "ELAN_HOME",
    "TMPDIR",
    "TEMP",
    "TMP",
    "SystemRoot",
  ];
  const clean = Object.fromEntries(
    allowed.filter((k) => env[k]).map((k) => [k, env[k]]),
  );
  const res = execFileSync(
    "lake",
    ["env", "lean", "-DwarningAsError=true", "LabSubmittedProof.lean"],
    {
      cwd: join(root, "lean"),
      encoding: "utf8",
      timeout: 150000,
      maxBuffer: 200000,
      env: clean,
    },
  );
  checkAxioms(res);
  console.log("Lean accepted the pinned theorem. Its axiom audit passed.");
}
async function auditClosures() {
  const reductions = JSON.parse(
    await readFile(join(root, "catalog/reductions.json"), "utf8"),
  );
  const decl = (m, n) => {
    requireThat(
      ["Lab.Targets", "Lab.Reductions"].includes(m) &&
        /^[A-Za-z][A-Za-z0-9_]*$/.test(n),
      "Invalid reduction declaration.",
    );
    return m + "." + n;
  };
  for (const group of reductions) {
    const p = targetFor(group.parentId),
      children = group.children.map((x) => decl(x.leanModule, x.leanName));
    requireThat(
      children.length >= 2 && children.length <= 4,
      "Invalid reduction size.",
    );
    const prop = [...children, decl(p.leanModule, p.leanName)].join(" → ");
    const closure = decl(group.leanModule, group.closureLeanName);
    await writeFile(
      generatedFile,
      "import Lab.Reductions\ntheorem lab_checked : " +
        prop +
        " := " +
        closure +
        "\n#print axioms lab_checked\n",
    );
    runLean();
  }
}
async function main(mode) {
  if (mode === "smoke") {
    const fixture = JSON.parse(
      await readFile(join(root, "lean/smoke.json"), "utf8"),
    );
    requireThat(
      fixture.problemId === "MEL-000",
      "Use the unscored smoke target.",
    );
    await writeFile(
      generatedFile,
      renderProof(
        { leanModule: "Lab.Targets", leanName: "smoke" },
        fixture.tactics,
      ),
    );
    runLean();
    await writeFile(
      generatedFile,
      renderProof(
        { leanModule: "Lab.Targets", leanName: "smokeFalse" },
        ["intro h", "have hh := h Nat.zero", "omega"],
        "disproof",
      ),
    );
    runLean();
    await auditClosures();
    return;
  }
  if (mode === "check") {
    runLean();
    await auditClosures();
    return;
  }
  const e = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, "utf8"));
  if (mode === "issue") await issueEvent(e);
  else if (mode === "prepare") await prepare(e);
  else if (mode === "merge") await merge(e);
  else if (mode === "award") await award(e);
  else if (mode === "moderate") await moderate(e);
  else if (mode === "status") await status(e);
  else if (mode === "init")
    await updateLedger("Initialize empty research ledger", () => {});
  else throw new Error("Unknown pipeline command.");
}
await main(process.argv[2]);
