// Optional, read-only integrity check for proposed non-proof credits.
// Run the trusted copy from the lab checkout, never unreviewed PR code with a credential.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {REPO} from "../web/model.mjs";
import {reviewedAwards} from "../web/player-awards.mjs";
import {awardedWork} from "../web/players.mjs";
import {settleReductions} from "../lib/reductions.mjs";
const run=promisify(execFile);
async function read(path){
  if (!path.startsWith("/")||path.includes(".."))throw Error("Invalid repository resource");
  const {stdout}=await run("gh",["api","repos/"+REPO+path],{maxBuffer:24*1024*1024,windowsHide:true,timeout:30000});
  return JSON.parse(stdout);
}
export const approvalText=a=>["EconSolve credit",a.id,a.kind,a.points,a.target].join(" | ");
export async function verifyApproval(a,api=read){
  const [issue,note]=await Promise.all([api("/issues/"+a.issue),api("/issues/comments/"+a.approvalComment)]);
  const owns=(user,id,name)=>user?.type==="User"&&user.id===id&&user.login.toLowerCase()===name.toLowerCase();
  if(!owns(issue.user,a.userId,a.login)||issue.number!==a.issue||issue.state!=="closed")
    throw Error("The credited user must own the resolved GitHub submission.");
  if(!owns(note.user,a.reviewerId,a.reviewer)||note.id!==a.approvalComment||note.issue_url!==issue.url||
    note.user.id===issue.user.id||note.body?.trim()!==approvalText(a)||note.created_at!==a.reviewedAt||note.updated_at!==note.created_at)
    throw Error("Expected an unedited reviewer decision on this submission.");
  if(issue.pull_request&&!issue.pull_request.merged_at)throw Error("Submitted PR has not merged.");
}
async function main(){
  const record=await read("/contents/data/ledger.json?ref=lab-ledger");
  const ledger=settleReductions(JSON.parse(Buffer.from(record.content,"base64").toString("utf8")));
  const eligible=awardedWork(reviewedAwards,ledger);
  if(eligible.length!==reviewedAwards.filter(a=>!a.revokedAt).length)throw Error("A decision is invalid, revoked, duplicated, or lacks a current source proof.");
  for(const a of eligible)await verifyApproval(a);
  console.log("Verified "+eligible.length+" active contribution decisions against GitHub.");
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  main().catch(e=>{console.error(e.message);process.exitCode=1;});
}
