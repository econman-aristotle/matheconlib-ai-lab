import {checkFiles, qualifyNotes, validateSolution} from "./pipeline-core.mjs";

const repo = "econman-aristotle/matheconlib-ai-lab";
const positive = n => Number.isSafeInteger(n) && n > 0;

// The market decides when to settle. Helper identity, authorship, timing and
// tactic positions use the same trusted evidence rules as the proof pipeline.
export async function withMarketHelpers(read, ledger, pr, solution) {
  validateSolution(solution);
  const refs = solution.helperNotes ?? [];
  if (!refs.length) return [];
  if (!positive(pr.number) || !positive(pr.user?.id) || !Number.isFinite(Date.parse(pr.created_at)) ||
      pr.base?.ref !== "main" || pr.base?.repo?.full_name !== repo) throw Error("Invalid proof pull request.");
  const [files, comments] = await Promise.all([
    read("/pulls/" + pr.number + "/files?per_page=3"),
    Promise.all(refs.map(n => read("/issues/comments/" + n.comment))),
  ]);
  const {problemId} = checkFiles(files, pr.changed_files);
  if (comments.some(n => !n?.user || n.user.type !== "User" ||
      !/^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/.test(n.user.login))) {
    throw Error("Credit requires a GitHub contributor account.");
  }
  return qualifyNotes(ledger,pr,{problemId,solution},comments,repo);
}
