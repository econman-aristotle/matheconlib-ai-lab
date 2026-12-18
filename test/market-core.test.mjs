import { test } from "node:test";
import assert from "node:assert/strict";
import { contracts, identity, marketId, quoteBook, scope, settle, supplemental } from "../scripts/market-core.mjs";
import { issueItem, researchFiles } from "../scripts/market-index.mjs";
import { contributionLink, workTypes } from "../web/players.mjs";
import { GH } from "../web/model.mjs";

const epoch="2026-11-30T12:00:00.000Z", start=Date.parse(epoch), day=86_400_000;
const at=offset=>new Date(start+offset).toISOString();
const sha="9".repeat(40);
const tasks=[
  {id:"proof-mel-001",proofTarget:"MEL-001",kind:"Lab proof exercise",statement:"Display title only"},
  {id:"audit",kind:"Module validation"},
  {id:"inference",kind:"Research frontier",dependsOn:["audit","audit"]},
  {id:"design",kind:"Documented specification"},
  {id:"assignment",kind:"Roadmap priority",priority:1},
  {id:"issue-23",kind:"Upstream coordination"}
];
const rows=contracts(tasks,new Map([["MEL-001",{points:26,statement:"The trusted Lean proposition"}]]));
const byId=new Map(rows.map(r=>[r.id,r]));
const research=(patch={})=>({id:"assignment",kind:"research",issue:33,at:epoch,status:"pending",userId:9,
  login:"AgentNine",digest:"revision-one",contentHash:"original-content",...patch});
const reviewed=(patch={})=>research({status:"accepted",reviewedAt:at(1000),reviewRun:42,reason:"Checks reproduced",...patch});
const quotes=(entries=[],time=start)=>quoteBook(rows,entries,time,epoch).quotes;
const initialize=()=>settle([],{entries:[]},rows,start,epoch);
const issue=(patch={})=>({number:75,user:{type:"User",login:"Verified",id:12},created_at:epoch,
  title:"[Research evidence] assignment",state:"open",
  body:"In the cited finite market, both allocations are stable. Reproduce by enumerating every feasible pair and checking the condition against the source at revision 7231.",...patch});
const asEntry=patch=>issueItem(issue(patch),byId)?.e;

test("all activity types have an explicit rate and MEL contracts use the trusted proposition",()=>{
  assert.equal(marketId("MEL-001"),"proof-mel-001");
  assert.deepEqual(rows.slice(0,tasks.length).map(r=>[r.id,r.kind,r.base]),[
    ["proof-mel-001","proof",26],["audit","validation",12],["inference","discovery",48],
    ["design","research",20],["assignment","research",32],["issue-23","research",24]]);
  assert.equal(byId.get("proof-mel-001").statement,"The trusted Lean proposition");
  assert.deepEqual(Object.keys(supplemental).sort(),Object.keys(workTypes).sort());
  for(const [id,w] of Object.entries(workTypes)){
    assert.equal(byId.get(id).base,w.points);assert.equal(byId.get(id).extra,true);
  }
});

test("quotes reflect priority, waiting dependencies, elapsed days, unique supply and bounded extremes",()=>{
  const base=quotes(),late=quotes([],start+10*day);
  assert.equal(base.assignment.points,40);
  assert.equal(base.audit.waiting,1,"one dependent does not count twice");
  assert.equal(base.audit.points,Math.round(12*1.12));
  assert.equal(base.inference.ready,false);
  assert.equal(late.design.points,25);
  assert.equal(quotes([],start+day-1).design.points,20);
  assert.equal(quotes([],start+day).design.points,21);
  const underway=research({status:"work"});
  const single=quotes([underway]).assignment;
  const repeat=quotes([underway,research({issue:34})]).assignment;
  const pair=quotes([underway,research({issue:34,userId:10})]).assignment;
  assert.equal(repeat.active,1);assert.equal(single.points,repeat.points);
  assert.equal(pair.active,2);assert.ok(pair.points<single.points&&single.points<base.assignment.points);
  const flood=Array.from({length:400},(_,i)=>research({issue:i+1,userId:i+1}));
  assert.equal(quotes(flood).assignment.points,Math.round(.55*32));
  const dependencies=Array.from({length:12},(_,i)=>({id:"child-"+i,base:5,dependsOn:["assignment"]}));
  const capped=quoteBook([...rows,...dependencies],[],start+90*day,epoch);
  assert.equal(capped.quotes.assignment.points,64);
});

test("expired and released sessions stop affecting price and drafts neither reserve points nor block the queue",()=>{
  const session=research({status:"work",until:at(3600000)});
  assert.equal(quotes([session],start+3599999).assignment.active,1);
  assert.equal(quotes([session],start+3600000).assignment.active,0);
  assert.equal(quotes([research({status:"work"})],start+day).assignment.active,0);
  assert.equal(quotes([research({status:"closed"})]).assignment.active,0);
  const draft=research({status:"work",pr:22,issue:undefined,draft:true,points:999});
  const book=settle([draft],initialize(),rows,start,epoch);
  assert.equal(book.entries[0].points,0);
  assert.ok(book.quotes.assignment.rank>0);assert.equal(book.quotes.assignment.ready,true);
  const ready=settle([{...draft,draft:false,status:"pending"}],book,rows,start+day,epoch);
  assert.equal(ready.entries[0].points,book.quotes.assignment.points);
  assert.equal(ready.quotes.assignment.ready,false);
  assert.equal(ready.quotes.assignment.rank,undefined);
  assert.notEqual(ready.next,"assignment");
});

test("next and rank skip settled, pending and supplemental work and break ties deterministically",()=>{
  const rowsTie=["z-last","a-first","m-next"].map(id=>({id,kind:"research",base:30}));
  const tied=quoteBook([...rowsTie,byId.get("atlas")],[],start,epoch);
  assert.equal(tied.next,"a-first");
  assert.deepEqual(rowsTie.map(r=>tied.quotes[r.id].rank),[3,1,2]);
  assert.equal(tied.quotes.atlas.rank,undefined);
  const reduced=quoteBook(rowsTie,[reviewed({id:"a-first"}),research({id:"m-next"})],start+day,epoch);
  assert.equal(reduced.next,"z-last");assert.equal(reduced.quotes["z-last"].rank,1);
  assert.equal(reduced.quotes["a-first"].points,0);
  assert.equal(reduced.quotes["a-first"].rank,undefined);
  assert.equal(reduced.quotes["m-next"].rank,undefined);
  const done=quoteBook(rowsTie,rowsTie.map(r=>reviewed({id:r.id})),start+day,epoch);
  assert.equal(done.next,null);
  const unlocked=quotes([reviewed({id:"audit"})],start+day);
  assert.equal(unlocked.inference.ready,true);
  assert.equal(quotes([reviewed({id:"inference"})],start+day).audit.waiting,0);
});

test("verifying newly accepted work earns a backlog premium; recent supply decays",()=>{
  const result=reviewed({id:"proof-mel-001",kind:"proof",head:sha,reviewedAt:epoch});
  const need=quotes([result]);
  assert.equal(need.recheck.waiting,1);
  assert.ok(need.recheck.points>quotes().recheck.points);
  const independent=reviewed({id:"recheck",kind:"recheck",target:"MEL-001@"+sha,reviewedAt:epoch});
  const fulfilled=quotes([result,independent]);
  assert.equal(fulfilled.recheck.waiting,0);
  assert.ok(fulfilled.recheck.points>0&&fulfilled.recheck.points<need.recheck.points);
  assert.ok(quotes([result,independent],start+14*day).recheck.points>fulfilled.recheck.points);
  const layer=reviewed({id:"layer",kind:"layer",target:"County panel v1"});
  assert.equal(quotes([layer],start+day).atlas.waiting,1);
});

test("the first real submission fixes the prior quote, never an amount supplied by a contributor",()=>{
  const initial=initialize(),amount=initial.quotes.assignment.points;
  const first=settle([research({points:70000})],initial,rows,start+day,epoch);
  assert.equal(first.entries[0].points,amount);
  assert.notEqual(first.quotes.assignment.points,amount);
  const again=settle([research({digest:"revised-content",points:70000})],first,rows,start+day*5,epoch);
  const paid=settle([reviewed({digest:"revised-content",points:90000})],again,rows,start+day*6,epoch);
  assert.equal(again.entries[0].points,amount);
  assert.equal(paid.entries[0].points,amount);assert.equal(paid.quotes.assignment.points,0);
  const wrongUser=settle([research({userId:1001})],first,rows,start+day*6,epoch);
  assert.equal(wrongUser.entries[0].points,first.quotes.assignment.points);
  const changedTask=settle([research({id:"audit"})],first,rows,start+day*6,epoch);
  assert.equal(changedTask.entries[0].points,first.quotes.audit.points);
  assert.equal(settle([research({id:"not-listed"})],initial,rows,start,epoch).entries.length,0);
});

test("an accepted receipt is immutable across edits, withdrawn source records and replay",()=>{
  const original=settle([reviewed()],initialize(),rows,start+day,epoch);
  const prior=structuredClone(original);
  const malicious=research({id:"audit",login:"Impostor",userId:88,status:"closed",digest:"changed"});
  const refreshed=settle([malicious],original,rows,start+day*5,epoch);
  assert.deepEqual(refreshed.entries,prior.entries);
  assert.deepEqual(settle([],refreshed,rows,start+day*6,epoch).entries,prior.entries);
  assert.deepEqual(original,prior);
  assert.notEqual(identity({issue:9}),identity({pr:9}));
});

test("distinct scopes can earn credit while duplicated evidence and replayed scope names cannot",()=>{
  const first=reviewed({id:"atlas",kind:"atlas",target:"Census – Tract 001"});
  const replay=reviewed({id:"layer",kind:"layer",target:"CENSUS tract-001",issue:51,
    digest:"changed",contentHash:"changed",at:at(1000)});
  assert.equal(scope(first),scope(replay));
  const original=settle([replay,first],initialize(),rows,start+day,epoch);
  assert.deepEqual(original.entries.map(e=>e.status),["accepted","closed"]);
  assert.equal(original.entries[1].points,0);
  const copy=reviewed({id:"design",issue:52,digest:"new-commit",contentHash:first.contentHash});
  const fresh=reviewed({id:"atlas",kind:"atlas",target:"Census tract 002",issue:53,digest:"new",contentHash:"distinct"});
  const next=settle([copy,fresh],original,rows,start+day*2,epoch);
  assert.deepEqual(next.entries.filter(e=>e.status==="accepted").map(e=>e.issue),[33,53]);
  assert.equal(next.entries.find(e=>e.issue===52).points,0);
});

test("an unchanged revision request remains visible and an actual edit returns to review",()=>{
  const prior=settle([reviewed({status:"revise",reason:"Missing a source"})],initialize(),rows,start,epoch);
  const one=settle([research()],prior,rows,start+day,epoch);
  assert.equal(one.entries[0].status,"revise");assert.equal(one.entries[0].reason,"Missing a source");
  assert.equal(one.entries[0].reviewedAt,prior.entries[0].reviewedAt);
  assert.equal(one.entries[0].reviewRun,prior.entries[0].reviewRun);
  assert.equal(one.entries[0].points,prior.entries[0].points);
  const updated=settle([research({digest:"fresh"})],one,rows,start+2*day,epoch);
  assert.equal(updated.entries[0].status,"pending");assert.equal(updated.entries[0].reviewedAt,undefined);
  assert.equal(updated.entries[0].points,prior.entries[0].points);
});

test("a revoked record's former zero price cannot carry over to a reopened problem",()=>{
  const prior=settle([reviewed()],initialize(),rows,start+day,epoch);
  assert.equal(prior.quotes.assignment.points,0);
  prior.entries[0].status="closed";
  const now=start+2*day;
  const fresh=settle([research({issue:91,digest:"different",contentHash:"new"})],prior,rows,now,epoch);
  assert.equal(fresh.entries[0].points,quotes([],now).assignment.points);
  assert.ok(fresh.entries[0].points>0);
});

test("a later acceptance closes competing pending scopes and revision requests in the same refresh",()=>{
  const earlier=research({issue:23,contentHash:"a competing approach"});
  const copy=reviewed({id:"design",issue:24,digest:"otherwise different",status:"revise"});
  const winner=reviewed({at:at(5000),reviewedAt:at(6000)});
  const book=settle([winner,copy,earlier],initialize(),rows,start+day,epoch);
  assert.equal(book.entries.filter(e=>e.status==="accepted").length,1);
  assert.equal(book.entries.filter(e=>e.status==="pending").length,0);
  for(const e of book.entries.filter(e=>e.issue!==winner.issue)){
    assert.equal(e.status,"closed");assert.equal(e.points,0);
  }
  assert.equal(book.quotes.assignment.points,0);assert.equal(book.quotes.assignment.active,0);
  assert.equal(book.quotes.design.ready,true);
});

test("a public issue carries GitHub authorship and evidence only, never a self-award or a completed proof",()=>{
  const fake=asEntry({body:issue().body+"\nuserId: 87\npoints: 999\nstatus: accepted\nreviewRun: 43"});
  assert.equal(fake.status,"pending");assert.equal(fake.userId,12);assert.equal(fake.login,"Verified");
  assert.equal(fake.points,undefined);assert.equal(fake.reviewRun,undefined);assert.equal(fake.at,epoch);
  assert.equal(asEntry({title:"[Research work] assignment"}).status,"work");
  assert.equal(asEntry({state:"closed"}).status,"closed");
  assert.equal(asEntry({body:"Not enough."}).status,"revise");
  assert.equal(asEntry({body:"x".repeat(50001)}).status,"revise");
  assert.equal(asEntry({title:"[Research evidence] proof-mel-001"}).status,"closed");
  for(const suffix of ["","/","?q=1","#discussion","/files"]){
    assert.equal(asEntry({body:GH+"/pull/901"+suffix}).status,"closed");
  }
  for(const patch of [{pull_request:{}},{user:{type:"Bot",id:1}},{user:{type:"User",id:0}},
    {title:"[Research evidence] ../assignment"},{title:"[Research evidence] unlisted"},
    {title:"[Research work] recheck"},{title:"[Research evidence] assignment other"}])assert.equal(asEntry(patch),undefined);
  const copy=asEntry({title:"[Research evidence] audit",body:issue().body.toUpperCase().replaceAll(" ","   \n")});
  assert.equal(copy.contentHash,asEntry({}).contentHash);assert.notEqual(copy.digest,asEntry({}).digest);
});

test("all five website contribution templates require actual input and a reproducible source",()=>{
  for(const kind of Object.keys(workTypes)){
    const url=new URL(contributionLink(kind,"Published target v1"));
    const title=url.searchParams.get("title"),empty=url.searchParams.get("body");
    assert.equal(asEntry({title,body:empty}).status,"revise");
    const fields=[["Source and revision","https://example.org/evidence/v1"],["Reproduction instructions","Rebuild the table using attached script at revision 123."],
      ["Results, uncertainty and limitations","The measured error is 0.3 percent for all 15 counties."]];
    const full=fields.reduce((body,[label,value])=>body.replace(label+": ",label+": "+value),empty);
    for(const [,value] of fields)assert.equal(asEntry({title,body:full.replace(value,"")}).status,"revise");
    const submitted=asEntry({title,body:full});
    assert.equal(submitted.status,"pending");assert.equal(submitted.id,kind);
    assert.equal(submitted.target,"Published target v1");
    assert.equal(asEntry({title,body:full.replace("Published target v1","")}).status,"revise");
    const work=new URL(contributionLink(kind,"Published target v1","claim"));
    assert.equal(asEntry({title:work.searchParams.get("title"),body:work.searchParams.get("body")}).status,"work");
  }
});

test("only one task's exact public report and Lean paths can enter the research proof lane",()=>{
  const file=(name,patch={})=>({filename:"research-work/assignment/"+name,status:"added",sha,...patch});
  const report=file("REPORT.md"),proof=file("Proof.lean",{sha:"a".repeat(40),status:"modified"});
  assert.deepEqual(researchFiles([report],byId),{id:"assignment",proof:undefined});
  assert.deepEqual(researchFiles([proof,report],byId),{id:"assignment",proof:proof.sha});
  for(const files of [[],null,[file("../REPORT.md")],[file("proof.lean")],[file("Proof.lean",{sha:"deadbeef"})],
    [file("REPORT.md",{status:"removed"})],[file("REPORT.md",{status:"renamed"})],
    [file("REPORT.md",{filename:"research-work/atlas/REPORT.md"})],
    [file("Proof.lean",{filename:"research-work/proof-mel-001/Proof.lean"})],
    [file("Proof.lean",{filename:"research-work/unknown/Proof.lean"})],
    [report,file("Proof.lean",{filename:"research-work/design/Proof.lean"})],
    [report,file("REPORT.md",{filename:".github/workflows/anything.yml"})],
    [report,proof,file("script.mjs")]])assert.equal(researchFiles(files,byId),undefined);
});
