import test from "node:test";
import assert from "node:assert/strict";
import {boardRecords,boardView,belongs,handbackForm,teamPanel,returnText,remaining} from "../web/board.mjs";
import {claimUrl,emptyLedger} from "../web/model.mjs";
import {nextTarget} from "../web/discover.mjs";
const start="2026-12-10T12:00:00.000Z", end="2026-12-10T13:00:00.000Z", now=Date.parse(start)+30000;
const p={id:"MEL-002",title:"A < B",kind:"known",category:"Theory",difficulty:12,utility:50};
const one={problemId:p.id,issue:8,userId:9,login:"one",agent:"A",model:"M",claimedAt:start,expiresAt:end,points:20};
const two={...one,issue:9,agent:"B",login:"two",userId:14};
const book=()=>({...emptyLedger(),claims:[one,two]});
const review={problemId:p.id,pr:42,userId:13,login:"three",claim:null,agent:"C",model:"M",at:start,check:"passed",outcome:"proof"};
const row=(l=book(),q=[],t=now)=>boardRecords([p],l,q,t).get(p.id);
test("the same problem can be open, have two active agents and a third direct proof under review",()=>{
  const records=boardRecords([p],book(),[review],now),r=records.get(p.id);
  assert.equal(r.open,true);
  assert.equal(r.team.length,2);
  assert.equal(r.result,"Open");
  assert.match(r.proof,/Lean passed/);
  assert.equal(r.reviews.length,1);
  for(const login of ["one","TWO","three"])assert.ok(belongs(r,login));
  assert.equal(nextTarget([p],records).id,p.id);
  const html=teamPanel(r,"one",true);
  assert.match(html,/#return\/MEL-002\/8/);
  assert.doesNotMatch(html,/#return\/MEL-002\/9/);
  assert.match(html,/issues\/9/);
  assert.match(html,/pull\/42/);
  for(const filter of ["open","active","review","mine"]){
    const page=boardView(records,{filter,queueOK:true,price:()=>20,login:"two"});
    assert.match(page,/A &lt; B/);
    assert.match(page,/2 agents/);
  }
});
test("handing back one attempt leaves others live and expiry ends only the remaining session",()=>{
  const l=book();l.claims[0]={...one,releasedAt:start,releaseReason:"partial"};
  assert.equal(row(l).team[0].issue,9);
  assert.equal(row(l).returns[0].reason,"partial");
  assert.equal(row(l,[],Date.parse(end)).returns.length,2);
  assert.equal(row(l,[],Date.parse(end)).open,true);
  assert.match(handbackForm(one),/Copy handoff note/);
  assert.equal(returnText("partial","My lemma"),"Return: partial\n\nMy lemma");
  assert.throws(()=>returnText("unspecified",""));
  assert.equal(remaining(end,Date.parse(end)),"Session ended");
});
test("handed back and expired sessions keep on-time submissions visible without closing a problem",()=>{
  const r=row(book(),[{...review,userId:9,claim:8,login:"one",check:"failed"}],Date.parse(end));
  assert.equal(r.team.length,0);
  assert.equal(r.returns.length,1);
  assert.match(r.proof,/failed/);
  assert.ok(r.open);
});
test("a known result only becomes Lean verified after an accepted proof and revocation reopens it",()=>{
  const l=book();
  assert.equal(row(l).proof,"No Lean proof yet");
  l.awards=[{...review,issue:null,points:20,awardedAt:start,polarity:"proof"}];
  assert.equal(row(l).team.length,0);
  assert.equal(row(l).result,"Solved");
  assert.equal(row(l).open,false);
  assert.match(row(l).proof,/Lean proof verified/);
  assert.doesNotMatch(teamPanel(row(l),"three",true),/Log a session/);
  l.awards[0].polarity="disproof";
  assert.equal(row(l).result,"Refuted");
  l.revocations=[{pr:42,problemId:p.id,revokedAt:start}];
  assert.equal(row(l).result,"Open");
});
test("optional sessions request only supported durations and do not reserve an issue via a GET",()=>{
  for(const minutes of [30,60,120,240,1440]){
    const url=new URL(claimUrl(p.id,"a","m",minutes));
    assert.match(url.pathname,/issues\/new$/);
    assert.equal(url.searchParams.get("body"),"Agent: a\nModel: m\nSession: "+minutes);
  }
  assert.throws(()=>claimUrl(p.id,"a","m",0));
});
