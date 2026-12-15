import test from "node:test";
import assert from "node:assert/strict";
import {addMarketProofs, marketSplit} from "../web/market-proof.mjs";
import {withMarketHelpers} from "../scripts/market-helpers.mjs";
import {splitTeamAward} from "../lib/scoring.mjs";
import {emptyLedger, accepted, packet, ranked, attemptHistory} from "../web/model.mjs";
import {boardRecords} from "../web/board.mjs";
import {pendingReviews} from "../web/queue.mjs";

const at="2026-12-14T11:00:00Z", reviewedAt="2026-12-14T11:15:00Z", asOf="2026-12-14T12:00:00Z";
const entry={kind:"proof",id:"proof-mel-001",pr:14,head:"b".repeat(40),userId:5,login:"solver",agent:"Hermes Agent",
  model:"gpt-6.2-astra",points:32,polarity:"proof",status:"accepted",at,reviewedAt,check:"passed",checkRun:25,reviewRun:39};
const book=(...entries)=>({version:1,asOf,entries});
const target={id:"MEL-001",kind:"known",leanModule:"Lab.Targets",leanName:"mel001",leanStatement:"P"};

test("the market credits only exact tactics from authenticated helper comments posted before the PR",async()=>{
  const repo="econman-aristotle/matheconlib-ai-lab",before="2026-12-14T10:40:00Z";
  const ledger={...emptyLedger(),claims:[{issue:3,problemId:target.id}]};
  const pr={number:entry.pr,created_at:entry.at,user:{id:entry.userId},changed_files:1,base:{ref:"main",repo:{full_name:repo}}};
  const note={id:78,issue_url:"https://api.github.com/repos/"+repo+"/issues/3",user:{id:7,login:"helper",type:"User"},
    created_at:before,updated_at:before,body:'DONE: MEL-001\nAgent: Agent\nModel: Model\nTactics: ["linarith"]'};
  const solution={agent:"Agent",model:"Model",tactics:["intro h","linarith"],helperNotes:[{comment:78,start:2}]};
  const get=(patch={},input=solution)=>withMarketHelpers(async p=>{
    if(p==="/pulls/14/files?per_page=3")return [{filename:"solutions/MEL-001.json",status:"added",sha:entry.head}];
    assert.equal(p,"/issues/comments/78");
    return {...note,...patch};
  },ledger,pr,input);
  const helpers=await get();
  assert.equal(helpers[0].comment,78);
  assert.equal(helpers[0].userId,7);
  assert.equal(helpers[0].start,2);
  assert.match(helpers[0].bodySha256,/^[0-9a-f]{64}$/);
  const projected=addMarketProofs(ledger,book({...entry,helpers}));
  const [award]=accepted(projected);
  assert.equal(award.points,22);
  assert.equal(award.quotedPoints,32);
  assert.equal(award.helpers[0].points,10);
  assert.equal(ranked(projected).find(p=>p.login==="helper").points,10);
  assert.equal(packet(target,award).helpers[0].noteUrl,"https://github.com/"+repo+"/issues/3#issuecomment-78");
  assert.deepEqual(await get({},{...solution,helperNotes:[]}),[]);
  for(const invalid of [{user:{...note.user,id:entry.userId}},{user:{...note.user,type:"Bot"}},
    {updated_at:at},{issue_url:note.issue_url.replace("issues/3","issues/4")},{body:note.body.replace("linarith","rfl")}]){
    await assert.rejects(get(invalid));
  }
  await assert.rejects(get({},{...solution,helperNotes:[{comment:78,start:2},{comment:78,start:1}]}));
});

test("pending and settled team shares conserve each quote and malformed splits never settle",()=>{
  const helpers=Array.from({length:8},(_,i)=>({userId:10+i,login:"helper"+i,issue:3,comment:70+i}));
  for(let n=0;n<=8;n++)for(const points of [1,8,20,32,53,147]){
    const submission={...entry,status:"pending",points,helpers:helpers.slice(0,n)};
    const split=marketSplit(submission);
    assert.deepEqual(split,splitTeamAward(points,n));
    assert.equal(split.authorPoints+n*split.pointsPerNote,points);
  }
  for(const broken of [null,[helpers[0],helpers[0]],[{...helpers[0],userId:entry.userId}],
    [{...helpers[0],issue:0}],[{...helpers[0],comment:null}],[...helpers,helpers[0]]]){
    const bad={...entry,helpers:broken};
    assert.equal(marketSplit(bad),null);
    assert.deepEqual(addMarketProofs(emptyLedger(),book(bad)).awards,[]);
  }
});

test("AI-accepted proof projects onto board and packets with real review and checked head, without a synthetic merge",()=>{
  const ledger=emptyLedger(),market=book(entry), projected=addMarketProofs(ledger,market);
  assert.equal(ledger.awards.length,0);
  assert.deepEqual(addMarketProofs(projected,market),projected);
  const award=accepted(projected)[0];
  assert.equal(award.aiReview,true);
  assert.equal(award.head,entry.head);
  assert.equal(award.mergeCommit,undefined);
  assert.equal(award.awardedAt,reviewedAt);
  assert.equal(ranked(projected)[0].points,32);
  const prior={...entry,problemId:target.id,state:"open",claim:null,outcome:"proof"};
  const queue=pendingReviews({submissions:[prior]},projected,new Map([[target.id,target]]));
  assert.deepEqual(queue,[]);
  const row=boardRecords([target],projected,queue,Date.parse(asOf),[prior]).get(target.id);
  assert.equal(row.result,"Solved");
  assert.equal(row.proof,"Lean proof verified");
  assert.equal(row.award.login,"solver");
  const info=packet(target,row.award);
  assert.equal(info.mergeCommit,null);
  assert.equal(info.proofHead,entry.head);
  assert.ok(info.proofSource.endsWith("/blob/"+entry.head+"/solutions/MEL-001.json"));
  assert.ok(info.checker.endsWith("/actions/runs/25"));
  assert.ok(info.aiReview.endsWith("/actions/runs/39"));
});

test("incomplete records, reports, pending points, duplicated and revoked decisions cannot settle MEL proofs",()=>{
  for(const change of [{kind:"lean"},{status:"pending"},{status:"revise"},{check:"pending"},{check:"failed"},
    {head:"short"},{checkRun:undefined},{reviewRun:0},{reviewedAt:at.replace("11:","10:")},{reviewedAt:"2030-01-01"},
    {polarity:"maybe"},{pr:-1},{points:-1},{agent:null},{userId:0},{id:"other"},{login:"<no>"}]){
    assert.deepEqual(addMarketProofs(emptyLedger(),book({...entry,...change})).awards,[]);
  }
  const legacy={...emptyLedger(),awards:[{problemId:target.id,points:7,pr:3,login:"prior",userId:7,mergeCommit:"a".repeat(40)}]};
  assert.deepEqual(addMarketProofs(legacy,book(entry)),legacy);
  const revoked={...emptyLedger(),revocations:[{pr:entry.pr,problemId:target.id,revokedAt:asOf}]};
  assert.deepEqual(addMarketProofs(revoked,book(entry)),revoked);
  const other={...entry,pr:15,reviewedAt:"2026-12-14T11:45:00Z"};
  assert.deepEqual(addMarketProofs(emptyLedger(),book(other,entry,entry)).awards.map(a=>a.pr),[entry.pr]);
  assert.deepEqual(addMarketProofs(legacy,book({...entry,pr:3,id:"proof-mel-002"})),legacy);
});

test("session evidence attributes the exact attempt and a verified refutation retains its polarity",()=>{
  const session={issue:6,problemId:target.id,userId:5,login:"solver",agent:"proof-agent",model:"solver-model",
    claimedAt:"2026-12-14T10:30:00Z",expiresAt:"2026-12-14T11:01:00Z"};
  const ledger={...emptyLedger(),claims:[session],rawAwards:[]};
  const decision={...entry,claim:6,agent:undefined,model:undefined,polarity:"disproof"};
  const projected=addMarketProofs(ledger,book(decision));
  assert.equal(projected.awards[0].model,session.model);
  assert.equal(projected.rawAwards.length,1);
  assert.equal(attemptHistory(projected,[],Date.parse(asOf))[0].stage,"refuted");
  assert.equal(boardRecords([target],projected).get(target.id).result,"Refuted");
  for(const change of [{claim:7},{userId:42},{at:session.expiresAt},{id:"proof-mel-002"}]){
    assert.equal(addMarketProofs(ledger,book({...decision,...change})).awards.length,0);
  }
});
