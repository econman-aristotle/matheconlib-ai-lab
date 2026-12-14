// The permissionless workflow provides only a signal. Trust GitHub's association
// and fresh PR metadata, never a PR body, branch name as a ref, or a run artifact.
import { isProofBranch } from "../web/queue.mjs";

const signalPath = ".github/workflows/proof-signal.yml";
const id = (n) => Number.isSafeInteger(n) && n > 0;
const sha = (s) => typeof s === "string" && /^[a-f0-9]{40}$/.test(s);
const sameName = (a, b) => typeof a === "string" && typeof b === "string" &&
  a.length > 0 && a.toLowerCase() === b.toLowerCase();
function need(ok, message) {
  if (!ok) throw new Error(message);
}

function validateSignal(e, repo) {
  const run = e.workflow_run;
  need(e.action === "completed" && run.status === "completed" &&
    run.event === "pull_request" && run.conclusion === "success" &&
    (run.path ?? e.workflow?.path) === signalPath &&
    (!e.workflow || (e.workflow.path === signalPath && e.workflow.id === run.workflow_id)),
  "Unexpected proof signal workflow or conclusion.");
  need(id(e.repository?.id) && sameName(e.repository.full_name, repo) &&
    run.repository?.id === e.repository.id && sameName(run.repository.full_name, repo) &&
    id(run.head_repository?.id) && typeof run.head_repository.full_name === "string" &&
    run.head_repository.full_name.length > 0 && sha(run.head_sha) &&
    typeof run.head_branch === "string" && run.head_branch.length > 0,
  "Invalid proof signal repository or revision.");
}

function matchesSignal(pr, run) {
  return id(pr?.number) && isProofBranch(pr.base?.ref) &&
    pr.base.repo?.id === run.repository.id && pr.head?.sha === run.head_sha &&
    pr.head.ref === run.head_branch && pr.head.repo?.id === run.head_repository.id;
}

async function signalNumber(e, repo, read) {
  validateSignal(e, repo);
  const run = e.workflow_run;
  const linked = run.pull_requests ?? [];
  need(Array.isArray(linked), "Invalid signal PR list.");
  if (linked.length) {
    need(linked.length === 1 && matchesSignal(linked[0], run),
      "Unrelated or ambiguous signal PR.");
    return linked[0].number;
  }
  // GitHub omits pull_requests for forks. An association may also refer to
  // another branch or to a PR containing this commit only as an ancestor.
  const candidates = await read("/commits/" + run.head_sha + "/pulls?per_page=100");
  need(Array.isArray(candidates) && candidates.length < 100,
    "Cannot establish a unique PR from the commit associations.");
  const matches = candidates.filter((pr) => matchesSignal(pr, run));
  need(matches.length === 1, "No unique PR matches the exact signal revision.");
  return matches[0].number;
}

export async function resolveProofPull(e, repo, read, checkedPr) {
  const n = e.workflow_run ? await signalNumber(e, repo, read) : Number(e.inputs?.pr);
  need(id(n) && (e.workflow_run || (!e.pull_request && String(e.inputs?.pr) === String(n))),
    "Invalid PR number.");
  if (checkedPr !== undefined) need(String(n) === checkedPr, "Checked PR changed.");
  const pr = await read("/pulls/" + n);
  need(pr?.number === n && sameName(pr.base?.repo?.full_name, repo) &&
    isProofBranch(pr.base.ref) && sha(pr.head?.sha),
  "Only standalone lab PRs targeting main or submissions qualify.");
  if (e.workflow_run) {
    need(matchesSignal(pr, e.workflow_run) &&
      sameName(pr.head.repo.full_name, e.workflow_run.head_repository.full_name),
    "Signal no longer matches the current PR head or repository.");
  }
  return pr;
}
