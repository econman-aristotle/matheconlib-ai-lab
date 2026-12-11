import test from "node:test";
import assert from "node:assert/strict";
import {collectSubmissions,createSnapshot} from "../scripts/review-index.mjs";
import {reviewSnapshot,pendingReviews} from "../web/queue.mjs";
import {REPO,emptyLedger} from "../web/model.mjs";
import {boardRecords,boardView,teamPanel} from "../web/board.mjs";
import {playerRows} from "../web/players.mjs";
import {publicSnapshot} from "../web/player-snapshot.mjs";

const at="2026-11-04T03:48:00Z",closed="2026-11-05T05:00:00Z";
const sha=n=>n.toString(16).padStart(40,"0");
const ledger=()=>({...emptyLedger(),claims:[{issue:42,userId:1,login:"person1",problemId:"MEL-001",
  agent:"Agent",model:"Model",claimedAt:at,expiresAt:closed}]});
const target={id:"MEL-001",kind:"known",title:"Test",category:"Theory"},targets=new Set([target.id]);
const roster={players:[{login:"person1",userId:1,roles:["Contributor"]}]};
function fixture(count=3){
  const pulls=Array.from({length:count},(_,i)=>({number:i+1,state:"open",created_at:at,
    user:{login:"person"+(i+1),id:i+1,type:"User"},head:{sha:sha(i+1000)},base:{sha:sha(991),ref:"main",repo:{full_name:REPO}}}));
  const status={context:"matheconlib / Lean proof",creator:{login:"github-actions[bot]",type:"Bot"},
    created_at:at,id:7,state:"success",target_url:"https://github.com/"+REPO+"/actions/runs/19"};
  const options={pulls,status,requests:0};
  options.read=async path=>{
    options.requests++;
    if(path.startsWith("/pulls?")){
      const start=(Number(new URLSearchParams(path.split("?")[1]).get("page"))-1)*100;
      return pulls.slice(start,start+100);
    }
    const [,kind,key,action]=path.split("/");
    if(kind==="pulls" && action)return [{filename:Number(key)===2?"web/app.mjs":"solutions/MEL-001.json",status:"added",sha:sha(Number(key))}];
    if(kind==="pulls")return options.changed?{...pulls[key-1],head:{sha:sha(654)}}:pulls[key-1];
    if(kind==="git"){
      const body=Buffer.from(JSON.stringify({...((action===sha(1)||options.stolen)?{claim:42}:{agent:"Model",model:"Public"}),tactics:["simp"]}));
      return {encoding:"base64",sha:action,size:body.length,content:body.toString("base64")};
    }
    if(kind==="commits")return {sha:key,statuses:[status]};
    throw Error("Unexpected read "+path);
  };
  return options;
}
test("authenticated refresh handles many concurrent proofs, skips website PRs and never scores a passing check",async()=>{
  const f=fixture(25),book=ledger(),rows=await collectSubmissions(f.read,book,targets);
  assert.ok(f.requests>24);assert.equal(rows.length,24);
  assert.deepEqual(rows.map(x=>x.pr),[1,...Array.from({length:23},(_,i)=>i+3)]);
  assert.ok(rows.every(x=>x.check==="passed"&&x.run===19));
  const snap=createSnapshot(rows,roster),queue=pendingReviews(snap,book,targets);
  assert.equal(queue.length,24);
  const records=boardRecords([target],book,queue,Date.parse(at),rows),r=records.get(target.id);
  assert.equal(r.reviews.length,24);
  assert.match(boardView(records,{price:()=>26,queueOK:true}),/Lean passed · in review/);
  assert.match(teamPanel(r,null,true),/actions\/runs\/19/);
  assert.match(teamPanel(r,null,true),/commit\/00000/);
  assert.ok(playerRows({snapshot:snap,ledger:book,queue}).every(p=>p.points===0));
  assert.deepEqual(book.awards,[]);
});
test("withdrawn and merged attempts remain auditable without reopening or doubling credit",async()=>{
  const f=fixture(),book=ledger();
  f.pulls[0].state="closed";f.pulls[0].closed_at=closed;
  Object.assign(f.pulls[2],{state:"closed",merged_at:closed,merge_commit_sha:sha(123)});
  const rows=await collectSubmissions(f.read,book,targets),snap=createSnapshot(rows,roster);
  assert.deepEqual(rows.map(r=>r.state),["closed","merged"]);
  const active=pendingReviews(snap,book,targets);
  assert.deepEqual(active.map(q=>q.pr),[3]);
  const r=boardRecords([target],book,active,Date.now(),rows).get(target.id);
  assert.match(r.proof,/credit pending/);
  assert.match(teamPanel(r,null,true),/Closed without merge/);
  book.awards.push({pr:3,problemId:target.id});
  assert.equal(pendingReviews(snap,book,targets).length,0);
  book.revocations.push({pr:3,problemId:target.id});
  assert.equal(pendingReviews(snap,book,targets).length,0);
  const replacement={...rows[1],pr:4,state:"open"};
  assert.deepEqual(pendingReviews(createSnapshot([...rows,replacement],roster),book,targets),[replacement]);
  f.status.state="failure";
  const rechecked=await collectSubmissions(f.read,book,targets,rows);
  assert.equal(rechecked.find(q=>q.pr===3).check,"failed");
});
test("a changed PR during collection or a partial refresh cannot replace prior proof history",async()=>{
  const f=fixture(),previous=await collectSubmissions(f.read,ledger(),targets);
  f.changed=true;
  await assert.rejects(collectSubmissions(f.read,ledger(),targets,previous),/changed/);
  await assert.rejects(collectSubmissions(async()=>[],ledger(),targets,previous),/missing proof history/);
  await assert.rejects(collectSubmissions(async()=>{throw Error("HTTP 403")},ledger(),targets,previous),/403/);
  assert.equal(previous.length,2);
});
test("a different account cannot take another participant's session or spoof a Lean verdict",async()=>{
  const f=fixture();f.stolen=true;f.status.creator.login="other";
  // A changed solution must have a different immutable head.
  f.pulls[2].head.sha=sha(3901);
  const rows=await collectSubmissions(f.read,ledger(),targets);
  assert.equal(rows.length,1);assert.equal(rows[0].userId,1);
  assert.equal(rows[0].check,"pending");assert.equal(rows[0].run,undefined);
});
test("the dated fallback and live projections use the same strict shape",async()=>{
  reviewSnapshot(publicSnapshot.reviews,REPO);
  const f=fixture(),good=createSnapshot(await collectSubmissions(f.read,ledger(),targets),roster);
  const invalid=patch=>assert.throws(()=>reviewSnapshot({...good,...patch},REPO),/Incomplete/);
  invalid({repository:"other/fork"});invalid({count:8});invalid({asOf:null});
  invalid({submissions:[good.submissions[0],good.submissions[0]]});
  for(const patch of [{run:null},{head:"oops"},{login:"<img>"},{check:"verified"},{userId:0}]){
    invalid({submissions:[{...good.submissions[0],...patch},good.submissions[1]]});
  }
});
