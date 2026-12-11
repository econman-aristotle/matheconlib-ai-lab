import assert from "node:assert/strict";
import test from "node:test";
import {readFile} from "node:fs/promises";
import {generate} from "../scripts/build-formal-agenda.mjs";
import {collectResearch} from "../scripts/research-receipts.mjs";
import {filterAgenda,discussionLink,researchEvidence,taskHref} from "../web/formal-desk.mjs";
import {findSiteResults} from "../web/discover.mjs";

test("the published task directory and every raw agent brief reproduce from the pinned inventory",async()=>{
 const a=await generate(true);
 for(const t of a.tasks){assert.ok(findSiteResults(t.id,{agenda:[t]}).some(x=>x.href===taskHref(t.id)));
   assert.equal(filterAgenda([t],{area:t.area,query:t.id}).length,1);}
 assert.ok(a.tasks.length>100);
 const [coord,inv]=await Promise.all(["formal-coordination","formal-inventory"].map(async key=>JSON.parse(await readFile(new URL("../web/"+key+".json",import.meta.url)))));
 assert.equal(inv.source.sha,coord.sourceSha);
 const links=a.tasks.flatMap(t=>t.sources.map(s=>s.url));const files=new Set(inv.files.map(f=>f.path));
 for(const u of links){
   assert.equal(new URL(u).protocol,"https:");
   const prefix="https://github.com/matheconlib/matheconlib/blob/"+inv.source.sha+"/";
   if(u.startsWith(prefix))assert.ok(files.has(decodeURIComponent(u.slice(prefix.length).split("#")[0])),u);
 }
});
test("an open work issue and closed evidence issue preserve attribution without completing any task",async()=>{
 const ids=new Set(["project"]);
 const cur=await collectResearch(async()=>[
   {title:"[Research work] project",number:4,created_at:"2026-12-11T10:00:00Z",state:"open",user:{type:"User",login:"contributor"}},
   {title:"[Research evidence] project",number:5,created_at:"2026-12-11T10:30:00Z",state:"closed",user:{type:"User",login:"reviewer"}},
   {title:"[Research work] not-in-agenda",number:6,user:{type:"User"}}
 ],ids,[]);
 const state=researchEvidence({research:cur});
 assert.equal(state.researchEvidenceOK,true);assert.equal(state.activity.length,2);assert.equal(state.acceptedResearch.size,0);
 assert.equal(researchEvidence({}).researchEvidenceOK,false);
 const u=new URL(discussionLink("project","work"));assert.equal(u.pathname,"/econman-aristotle/matheconlib-ai-lab/issues/new");assert.equal(u.searchParams.get("title"),"[Research work] project");assert.throws(()=>discussionLink("../wrong","evidence"));
});
test("only a reviewed, merged lab artifact with the recorded revision and checker receipt earns formal credit",async()=>{
 const repo="econman-aristotle/matheconlib-ai-lab",commit="a".repeat(40),head="b".repeat(40),blob="c".repeat(40);
 let run={repository:{full_name:repo},path:".github/workflows/research-artifacts.yml",event:"workflow_dispatch",head_branch:"main",display_title:"Audit research PR 23 at "+commit,conclusion:"success",status:"completed"};
 const id="project",receipt={id,kind:"lean",pr:23,commit,run:45};
 const artifact="research-work/project/Proof.lean",file={type:"file",path:artifact,sha:blob,size:55};
 const read=async u=>{
  if(u==="/pulls/23")return {number:23,merged:true,base:{ref:"main",repo:{full_name:repo}},head:{sha:head},merge_commit_sha:commit,merged_at:"2026-12-11T14:00:00Z",changed_files:1};
  if(u.startsWith("/contents/"))return file;
  if(u.startsWith("/pulls/23/files"))return [{filename:artifact,status:"added",sha:blob}];
  if(u==="/actions/runs/45")return run;
  if(u.includes("/jobs?"))return {jobs:[{name:"research-proof",conclusion:"success",steps:[{name:"Compile and audit submitted proof",conclusion:"success"}]}]};
  return [];
 };
 const accepted=await collectResearch(read,new Set([id]),[receipt]);
 assert.equal(researchEvidence({research:accepted}).acceptedResearch.get(id).kind,"lean");
 run={...run,display_title:"Audit research PR 99 at "+commit};await assert.rejects(collectResearch(read,new Set([id]),[receipt]),/successful/);
 await assert.rejects(collectResearch(read,new Set(),[receipt]),/Invalid/);
});
