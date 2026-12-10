// Trusted validation shared by the read-only checker and the ledger writer.
import { quotePoints } from '../lib/scoring.mjs';

export const LEASE_MS = 24 * 60 * 60 * 1000;
export const emptyLedger = () => ({version:1, claims:[], awards:[], revocations:[]});
const need = (ok, message) => { if (!ok) throw new Error(message); };
const idPattern = /^MEL-[0-9]{3,6}$/;
const shortText = /^[A-Za-z0-9][A-Za-z0-9 ._:/()+-]{0,79}$/;
export const liveAward = (l, id) => l.awards.find(a => a.problemId === id && !l.revocations.some(r => r.pr === a.pr));
export const liveClaim = (l, id, at) => l.claims.find(c => c.problemId === id && c.claimedAt <= at && at < c.expiresAt && (!c.releasedAt || at < c.releasedAt));
export function parseIssue(issue) {
  const id = /^Claim:\s*(MEL-[0-9]{3,6})\s*$/i.exec(issue.title || '')?.[1]?.toUpperCase();
  need(id, 'Use an issue title such as Claim: MEL-001.');
  const field = name => {
    const matches = (issue.body || '').split(/\r?\n/).filter(l => l.startsWith(name + ':')).map(l=>l.slice(name.length+1).trim());
    need(matches.length === 1 && shortText.test(matches[0]), 'Give one simple ' + name + ' line, up to 80 characters.');
    return matches[0];
  };
  return {problemId:id, agent:field('Agent'), model:field('Model')};
}
export function addClaim(l, issue, target, targetHash, now) {
  const meta = parseIssue(issue);
  need(target?.id === meta.problemId && target.kind !== 'unformalized', 'This target has no claimable Lean statement.');
  const existing = l.claims.find(c=>c.issue===issue.number);
  if (existing) return existing;
  need(!liveAward(l, target.id), 'A proof for this target has already received credit.');
  need(!liveClaim(l,target.id,now), 'This target already has a live claim.');
  need(issue.state === 'open' && Number.isSafeInteger(issue.user?.id), 'An open issue with a GitHub author is required.');
  const c = {...meta, issue:issue.number, login:issue.user.login, userId:issue.user.id, points:quotePoints(target), targetHash, claimedAt:now, expiresAt:new Date(Date.parse(now)+LEASE_MS).toISOString()};
  l.claims.push(c);
  return c;
}
export function releaseClaim(l, issue, now) {
  const c=l.claims.find(x=>x.issue===issue);
  if(c && !c.releasedAt) c.releasedAt=now;
}
const ident = "[A-Za-z_][A-Za-z0-9_']*(?:\\.[A-Za-z_][A-Za-z0-9_']*)*";
const identifiers = new RegExp("^(?:intro|intros|exact|apply|unfold|cases|constructor|left|right|assumption)(?: "+ident+"){1,12}$");
const simple = /^(?:rfl|trivial|assumption|decide|omega|simp|simp_all|rintro|constructor|left|right|exfalso|contradiction|norm_num|positivity|linarith|nlinarith|ring|ring_nf|aesop|exact\?|tauto|push_neg)$/;
const list = new RegExp("^(?:simp(?: only)?|simp_all(?: only)?|norm_num|rw|linarith|nlinarith) \\["+ident+"(?:, ?"+ident+"){0,11}\\](?: at "+ident+")?$");
const term = ident+"(?: "+ident+"){0,5}";
const arithmetic = new RegExp("^(?:nlinarith|linarith) \\["+term+"(?:, ?"+term+"){0,4}\\]$");
const have = new RegExp("^have [a-zA-Z][A-Za-z0-9_']* := "+term+"$");
const banned = /\b(?:sorry|admit|sorryAx|native_decide|run_tac|by|do|unsafe|axiom|set_option|command_elab|elab|macro)\b/;
export function validateSolution(s) {
  need(s && typeof s==='object' && !Array.isArray(s) && Object.keys(s).sort().join(',')==='claim,tactics','Use only claim and tactics in the solution JSON.');
  need(Number.isSafeInteger(s.claim) && s.claim>0,'Give the numeric claim issue number.');
  need(Array.isArray(s.tactics) && s.tactics.length>0 && s.tactics.length<=100,'Give 1 to 100 tactic lines.');
  for (const line of s.tactics)
    need(typeof line==='string' && line.length<=240 && /^[\x20-\x7e]+$/.test(line) && !banned.test(line) && (simple.test(line)||identifiers.test(line)||list.test(line)||arithmetic.test(line)||have.test(line)),'A tactic line is outside the supported proof grammar. See the agent guide.');
  return s;
}
export function renderProof(target, tactics) {
  validateSolution({claim:1,tactics});
  const name='Lab.Targets.'+target.leanName;
  need(/^Lab\.Targets\.[a-zA-Z][a-zA-Z0-9_]*$/.test(name) && target.leanModule==='Lab.Targets','Invalid trusted target declaration.');
  return ['import Lab.Targets','set_option autoImplicit false','set_option maxHeartbeats 600000','theorem lab_checked : '+name+' := by','  unfold '+name,...tactics.map(t=>'  '+t),'#print axioms lab_checked',''].join('\n');
}
export function checkAxioms(out) {
  const no = /^'lab_checked' does not depend on any axioms\s*$/m;
  const some = /'lab_checked' depends on axioms:\s*\[([^\]]*)\]/;
  const ax=some.exec(out)?.[1]?.split(',').map(x=>x.trim());
  need(no.test(out) || (ax?.length>0 && ax.every(x=>['propext','Classical.choice','Quot.sound'].includes(x))),'Missing axiom report or dependency outside the three accepted axioms.');
}
export function verifyClaim(l, pr, info, targetHash) {
  const {problemId,solution}=info;
  const c=l.claims.find(x=>x.issue===solution.claim);
  need(c && c.problemId===problemId && c.userId===pr.user?.id, 'The PR author must own the claim for this problem.');
  const t=new Date(pr.created_at).toISOString();
  need(c.claimedAt<=t && t<c.expiresAt && (!c.releasedAt || t<c.releasedAt),'Open the proof PR while its claim is active.');
  need(c.targetHash===targetHash,'The Lean target or its pinned build changed after the claim. Start a new claim.');
  return c;
}
export function recordAward(l, pr, info, hash) {
  need(pr.merged && pr.merged_at && /^[a-f0-9]{40}$/.test(pr.merge_commit_sha),'Only a merged pull request qualifies.');
  const c=verifyClaim(l,pr,info,hash);
  const same=l.awards.find(a=>a.pr===pr.number);
  if(same) return same;
  need(!liveAward(l,c.problemId),'This problem has already been credited.');
  const a={problemId:c.problemId,issue:c.issue,pr:pr.number,login:pr.user.login,userId:pr.user.id,agent:c.agent,model:c.model,points:c.points,awardedAt:new Date(pr.merged_at).toISOString(),mergeCommit:pr.merge_commit_sha};
  l.awards.push(a);
  return a;
}
export function revoke(l,pr,reason,now) {
  need(l.awards.some(a=>a.pr===pr),'No award was found for that pull request.');
  need(typeof reason==='string' && reason.trim().length>=5 && reason.length<=300,'Give a reason of 5 to 300 characters.');
  if (!l.revocations.some(r=>r.pr===pr)) l.revocations.push({problemId:l.awards.find(a=>a.pr===pr).problemId,pr,reason:reason.trim(),revokedAt:now});
}
export function checkFiles(files, count) {
  need(count === 1 && Array.isArray(files) && files.length===1,'A proof pull request must change exactly one solution file.');
  const f=files[0], parts=String(f.filename).split('/');
  const id=parts.length===2 && parts[0]==='solutions' && parts[1].endsWith('.json') ? parts[1].slice(0,-5) : '';
  need(idPattern.test(id) && ['added','modified'].includes(f.status) && /^[a-f0-9]{40}$/.test(f.sha),'Expected solutions/MEL-xxx.json as the only file.');
  return {problemId:id, file:f.filename, blob:f.sha, modified:f.status==='modified'};
}
