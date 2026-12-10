import {test} from "node:test";
import assert from "node:assert/strict";
import {playerRows,visiblePlayers,awardedWork,refreshPlayers,contributionLink,workTypes,mountPlayers} from "../web/players.mjs";
import {publicSnapshot} from "../web/player-snapshot.mjs";
import {reviewedAwards,moderators} from "../web/player-awards.mjs";
import {emptyLedger,GH} from "../web/model.mjs";
import {approvalText,verifyApproval} from "../scripts/check-player-awards.mjs";

const hash="a".repeat(40);
const raw={...emptyLedger(),claims:[{issue:5,login:"Proofmaker",userId:8}],
  awards:[{login:"Proofmaker",userId:8,issue:5,problemId:"MEL-001",mergeCommit:hash,pr:6,points:22,quotedPoints:33,
    helpers:[{login:"Helper",userId:9,comment:77,points:11,issue:5}]}]};
const credit={id:"lab-12",login:"Reproducer",userId:10,kind:"recheck",target:"MEL-001@"+hash,
  issue:12,approvalComment:99,reviewer:moderators[0].login,reviewerId:moderators[0].userId,
  reviewedAt:"2026-12-10T19:00:00Z",points:8};
const bare={players:[]};

test("offline snapshot contains only sourced participants and public proof fields",()=>{
  assert.ok(publicSnapshot.players.length>0);
  for(const p of publicSnapshot.players){
    assert.match(p.login,/^[a-z\d-]+$/i);assert.ok(p.userId>0);
    assert.ok(p.roles.length);assert.deepEqual(Object.keys(p).sort(),["login","roles","userId"]);
  }
  assert.doesNotMatch(JSON.stringify(publicSnapshot),/"(?:email|token|body|title|content)"\s*:/i);
  assert.deepEqual(awardedWork(reviewedAwards,publicSnapshot.ledger),reviewedAwards.filter(a=>!a.revokedAt));
});

test("rebuilds distinct humans from all issues, PRs, comments, code comments, approved and dismissed reviews",async()=>{
  const u=(login,id,type="User")=>({login,id,type});
  const rows={"/contributors":[u("Author",12),u("automation",25,"Bot")],
    "/issues":[{user:u("Author",12),number:1,state:"open"},{user:u("PRmaker",8),number:2,state:"closed",pull_request:{}},{user:u("Issue",9),number:3,state:"closed"}],
    "/issues/comments":[{user:u("Discussion",7)},{user:u("ghost",5)}],
    "/pulls/comments":[{user:u("LineReview",6)}],
    "/pulls/2/reviews":[{state:"APPROVED",user:u("Reviewed",2)},{state:"PENDING",user:u("Private",13)}]};
  const data=await refreshPlayers(async p=>{
    if(p.startsWith("/issues?"))assert.match(p,/state=all/);
    return rows[p.split("?")[0]];
  });
  assert.deepEqual(data.players.map(p=>p.login),["Author","Discussion","Issue","LineReview","PRmaker","Reviewed"]);
  assert.deepEqual(data.players[0].roles,["Contributor","Issue author"]);
});

test("joined players and pending submitters appear at zero and user searches retain global ranks",()=>{
  const opts={snapshot:bare,ledger:raw,joined:["ProofMaker","Zero","zero","github-actions[bot]","ghost","---","oops<script>"],
    queue:[{login:"Pending",userId:1000}],awards:[credit]};
  const rows=playerRows(opts);
  assert.deepEqual(rows.map(v=>[v.login,v.points]),[["Proofmaker",22],["Helper",11],["Reproducer",8],["Pending",0],["Zero",0]]);
  assert.equal(visiblePlayers(rows,"@ReProD")[0].rank,3);
  assert.equal(visiblePlayers(rows,"@zero")[0].rank,4);
  assert.equal(visiblePlayers(rows,"","login",false)[0].login,"Helper");
  assert.equal(visiblePlayers(rows,"","workPoints")[0].login,"Reproducer");
  assert.equal(rows[0].points,22);
  const fallback=playerRows({...opts,ledgerOK:false,snapshot:{ledger:raw,players:[]}});
  assert.deepEqual(fallback,rows);
});

test("rejects unauthorized or self-reviewed work, duplicate approvals and corrections",()=>{
  const rejected=[{reviewer:"stranger"},{reviewerId:13},{userId:moderators[0].userId},{login:moderators[0].login.toUpperCase()},
    {userId:8},{login:"helper"},{reviewedAt:"invalid"},{points:99},{approvalComment:0},{issue:5},{issue:6},
    {target:"MEL-001@"+("c".repeat(40))},{target:"MEL-001"},{kind:"invalid"}];
  for(const x of rejected)assert.deepEqual(awardedWork([{...credit,...x}],raw),[],JSON.stringify(x));
  const replay={...credit,id:"lab-18",login:"Copy",userId:55,issue:18,approvalComment:100,reviewedAt:"2026-12-10T20:00:00Z"};
  assert.deepEqual(awardedWork([replay,credit,credit],raw),[credit]);
  const revoked={...credit,revokedAt:"2026-12-10T21:00:00Z"};
  assert.deepEqual(awardedWork([revoked,credit],raw),[]);
  assert.deepEqual(awardedWork([credit],{...raw,revocations:[{pr:6}]}),[]);
});

test("contribution links target only the independent repository and all five fixed prices reconcile",()=>{
  const records=Object.entries(workTypes).map(([kind,w],i)=>{
    for(const action of ["claim","submit"]){
      const u=new URL(contributionLink(kind,"atlas & collection",action));
      assert.equal(u.origin+u.pathname,GH+"/issues/new");assert.match(u.searchParams.get("body"),/atlas & collection/);
      assert.ok(u.searchParams.get("title").toLowerCase().startsWith("["+action));
    }
    return {...credit,id:"ent-"+i,kind,points:w.points,issue:20+i,approvalComment:81+i,target:i?kind+"-v1":credit.target};
  });
  assert.equal(awardedWork(records,raw).length,5);
  const r=playerRows({snapshot:bare,ledger:raw,awards:records}).find(x=>x.login==="Reproducer");
  assert.equal(r.layer,1);assert.equal(r.atlas,1);
  assert.equal(r.workPoints,70);assert.equal(r.leanPoints,0);assert.equal(r.points,70);
  const layerLink=new URL(contributionLink("layer")).searchParams.get("body");
  assert.match(layerLink,/24 points/);assert.match(layerLink,/provenance/);assert.match(layerLink,/reproducible tests/);
  assert.throws(()=>contributionLink("unexpected"));
});
test("layer credit requires independent approval and cannot repeat the same Atlas scope",()=>{
  const layer={...credit,target:"dataset-version-2",kind:"layer",points:24};
  const check={...layer,id:"duplicate",issue:14,approvalComment:40,kind:"atlas",points:12};
  assert.deepEqual(awardedWork([layer,check],raw),[layer]);
  assert.deepEqual(awardedWork([{...layer,points:12}],raw),[]);
  assert.deepEqual(awardedWork([{...layer,login:layer.reviewer,userId:layer.reviewerId}],raw),[]);
});

function playerMountFixture(){
  const fields=new Map();
  for(const selector of [".pl-filters input",".pl-tablebox tbody",".pl-source",".pl-refresh",".pl-stats",".pl-count"]){
    fields.set(selector,{value:"",listeners:{},addEventListener(event,fn){this.listeners[event]=fn;}});
  }
  return {
    set innerHTML(html){fields.get(".pl-filters input").value=html.match(/spellcheck="false" value="([^"]*)"/)?.[1]||"";},
    querySelector:s=>fields.get(s)??null,querySelectorAll:()=>[],fields
  };
}
test("automatic reads survive remounts, preserve search, throttle for ten minutes and allow manual refresh",async t=>{
  t.mock.timers.enable({apis:["Date"],now:Date.parse("2026-12-10T12:01:00Z")});
  const gate=Promise.withResolvers(),events=[];
  let calls=0;
  const readGitHub=async path=>{
    calls++;await gate.promise;
    return path.startsWith("/contributors?")?[{login:"GitHubParticipant",id:321,type:"User"}]:[];
  };
  const opts={readGitHub,ledger:emptyLedger(),snapshot:bare,onPlayers:rows=>events.push(rows),query:"github"};
  const first=playerMountFixture();
  const leave=mountPlayers(first,opts);
  assert.equal(calls,4);
  first.fields.get(".pl-filters input").value="participant";leave();
  const second=playerMountFixture(),leaveAgain=mountPlayers(second,opts);
  assert.equal(second.fields.get(".pl-filters input").value,"participant");
  assert.equal(calls,4);
  gate.resolve();await new Promise(done=>setImmediate(done));
  assert.equal(events.length,1);assert.equal(events[0][0].login,"GitHubParticipant");
  assert.equal(second.fields.get(".pl-filters input").value,"participant");
  assert.match(second.fields.get(".pl-tablebox tbody").innerHTML,/GitHubParticipant/);
  leaveAgain();
  const third=playerMountFixture(),end=mountPlayers(third,opts);
  assert.equal(calls,4);assert.match(third.fields.get(".pl-tablebox tbody").innerHTML,/GitHubParticipant/);
  third.fields.get(".pl-refresh").listeners.click();
  await new Promise(done=>setImmediate(done));assert.equal(calls,8);
  end();
  t.mock.timers.tick(600001);
  const stop=mountPlayers(playerMountFixture(),opts);
  await new Promise(done=>setImmediate(done));assert.equal(calls,12);stop();
});

test("a public decision is checked against both immutable actor IDs and the same issue",async()=>{
  const issue={number:12,state:"closed",url:"https://api.github.com/repos/local/example/issues/12",
    user:{login:credit.login,id:credit.userId,type:"User"}};
  const decision={issue_url:issue.url,id:99,user:{login:credit.reviewer,id:credit.reviewerId,type:"User"},
    body:approvalText(credit),created_at:credit.reviewedAt,updated_at:credit.reviewedAt};
  const read=(i,n)=>async path=>path==="/issues/12"?i:n;
  await verifyApproval(credit,read(issue,decision));
  for(const patch of [{updated_at:"2026-12-11T00:00:00Z"},{body:"Approved"},{issue_url:"other"},{user:issue.user}]){
    await assert.rejects(verifyApproval(credit,read(issue,{...decision,...patch})));
  }
  await assert.rejects(verifyApproval(credit,read({...issue,state:"open"},decision)));
  await assert.rejects(verifyApproval(credit,read({...issue,pull_request:{merged_at:null}},decision)));
});
test("a catalogue audit must name an actual known result and cannot duplicate its solver’s proof",()=>{
  const target=publicSnapshot.knownTargets[0],audit={...credit,kind:"known",points:20,target};
  assert.equal(awardedWork([audit],raw).length,1);
  assert.equal(awardedWork([{...audit,target:"MEL-999999"}],raw).length,0);
  const withProof={...raw,awards:[{...raw.awards[0],problemId:target}]};
  assert.equal(awardedWork([{...audit,login:"Proofmaker",userId:8}],withProof).length,0);
  assert.equal(awardedWork([{...audit,login:"Other",userId:19}],withProof).length,1);
});
