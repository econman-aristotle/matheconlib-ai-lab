import {test} from "node:test";
import assert from "node:assert/strict";
import {attemptHistory, emptyLedger, states} from "../web/model.mjs";

const start="2026-12-01T12:00:00.000Z", opened="2026-12-01T13:00:00.000Z",
  released="2026-12-01T14:00:00.000Z", expires="2026-12-02T12:00:00.000Z",
  merged="2026-12-03T15:00:00.000Z", revoked="2026-12-04T15:00:00.000Z";
const after=Date.parse("2026-12-05T12:00:00Z");
const claim={problemId:"MEL-001",issue:4,userId:23,login:"Example",agent:"Agent",model:"Model",
  points:26,claimedAt:start,expiresAt:expires};
const review={problemId:claim.problemId,claim:4,pr:12,userId:23,login:"Renamed",at:opened,outcome:"proof"};
const award={...claim,pr:12,awardedAt:merged,polarity:"proof",points:26,quotedPoints:26};
const ledger=(...claims)=>({...emptyLedger(),claims});

test("a working claim returns to the pool at the exact deadline, with no invented PR",()=>{
  const l=ledger(claim);
  assert.deepEqual(attemptHistory(l,[],Date.parse(start)-1),[]);
  assert.deepEqual(attemptHistory(l,[],Date.parse(expires)-1),[
    {...claim,stage:"working",endedAt:null,reason:null,pr:null}]);
  assert.deepEqual(attemptHistory(l,[],Date.parse(expires)),[
    {...claim,stage:"returned",endedAt:expires,reason:"expired",pr:null}]);
  assert.equal(states([{id:claim.problemId}],l,[],after).get(claim.problemId).status,"Available");
  assert.equal(claim.stage,undefined);
});

test("all hand-back reasons are preserved, with ordinary closures and timeout distinguished",()=>{
  for(const reason of ["stuck","time","partial","statement","already-solved","other",undefined,"unrecognized"]){
    const c={...claim,releasedAt:released,releaseReason:reason};
    const l=ledger(c);
    assert.equal(attemptHistory(l,[],Date.parse(released)-1)[0].stage,"working");
    const [row]=attemptHistory(l,[],Date.parse(released));
    assert.equal(row.stage,"returned");
    assert.equal(row.endedAt,released);
    assert.equal(row.reason,!reason||reason==="unrecognized"?"other":reason);
    assert.equal(states([{id:c.problemId}],l,[],after).get(c.problemId).status,"Available");
  }
  for(const releasedAt of [expires,merged]){
    const [row]=attemptHistory(ledger({...claim,releasedAt,releaseReason:"stuck"}),[],after);
    assert.equal(row.reason,"expired");assert.equal(row.endedAt,expires);
  }
});

test("the original on-time review survives a release, expiration and a second claim by the same author",()=>{
  const first={...claim,releasedAt:released,releaseReason:"partial"};
  const next={...claim,issue:19,claimedAt:merged,expiresAt:"2026-12-06T15:00:00Z"};
  const l=ledger(first,next);
  const q=[{...review,at:"2026-12-01T13:25:00Z",pr:20},review,{...review,pr:13}];
  const [old,current]=attemptHistory(l,q,after);
  assert.deepEqual(old,{...first,stage:"submitted",endedAt:opened,reason:null,pr:12});
  assert.equal(current.stage,"working");assert.equal(current.pr,null);
  assert.equal(attemptHistory(l,q,Date.parse(start))[0].stage,"working");
});

test("a raw title, wrong actor, target, claim, invalid PR or outside-window submission never identifies a claim",()=>{
  const l=ledger({...claim,releasedAt:released});
  const q=[{title:"MEL-001",number:12,user:{id:23},created_at:opened},
    ...[{userId:24},{problemId:"MEL-002"},{claim:3},{pr:0},{at:"2026-11-30T12:00:00Z"},
      {at:released},{at:expires},{at:"bad timestamp"}].map(p=>({...review,...p}))];
  const [outcome]=attemptHistory(l,q,after);
  assert.equal(outcome.stage,"returned");assert.equal(outcome.pr,null);
});

test("direct checked proofs and refutations supersede both a timely review and housekeeping closure",()=>{
  for(const polarity of ["proof","disproof",undefined]){
    const l=ledger({...claim,releasedAt:released,releaseReason:"other"});
    l.awards=[{...award,polarity}];
    const [row]=attemptHistory(l,[{...review,pr:13}],after);
    assert.equal(row.stage,polarity==="disproof"?"refuted":"solved");
    assert.equal(row.pr,12);assert.equal(row.endedAt,merged);assert.equal(row.reason,null);
    assert.equal(attemptHistory(l,[review],Date.parse(expires))[0].stage,"submitted");
  }
});

test("only the matching solver's direct award counts, including a verified step with deferred points",()=>{
  for(const patch of [{issue:5},{userId:24},{problemId:"MEL-002"},{closure:true},{pr:null},{points:99}]){
    assert.equal(attemptHistory({...ledger(claim),awards:[{...award,...patch}]},[],after)[0].stage,"returned");
  }
  const held={...award,points:0,heldPoints:26};
  assert.equal(attemptHistory({...ledger(claim),awards:[held]},[],after)[0].stage,"solved");
});

test("a revoked award stays attached to its original attempt even after reduction projection",()=>{
  const l=ledger({...claim,releasedAt:merged},{...claim,issue:15,claimedAt:revoked,expiresAt:"2026-12-05T15:00:00Z"});
  l.revocations=[{pr:12,problemId:claim.problemId,revokedAt:revoked,reason:"Reviewer correction"}];
  for(const records of [{awards:[award]},{awards:[],rawAwards:[award]}]){
    assert.equal(attemptHistory({...l,...records},[],Date.parse(merged))[0].stage,"solved");
    const [first,second]=attemptHistory({...l,...records},[review],after);
    assert.equal(first.stage,"withdrawn");assert.equal(first.reason,"revoked");assert.equal(first.endedAt,revoked);
    assert.equal(first.pr,12);assert.equal(second.stage,"working");
  }
});
