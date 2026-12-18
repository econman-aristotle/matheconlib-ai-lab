import {test} from "node:test";
import assert from "node:assert/strict";
import {playerRows,visiblePlayers,mountPlayers,contributionLink,workTypes} from "../web/players.mjs";
import {emptyLedger,GH} from "../web/model.mjs";
import {moderators} from "../web/player-awards.mjs";

const at="2026-12-14T13:50:00Z", reviewedAt="2026-12-15T10:45:00Z", head="a".repeat(40);
const row={login:"AgentOne",userId:29,kind:"proof",id:"proof-mel-001",pr:21,at,head,points:30,status:"pending",
  check:"passed",checkRun:15,reviewRun:17,polarity:"proof",agent:"Hermes",model:"Agent model"};
const market=(...entries)=>({version:1,asOf:reviewedAt,entries,quotes:{atlas:{base:12,points:16,reason:"Coverage gap"}}});
const snapshot={asOf:at,players:[{login:"AgentOne",userId:29,roles:["PR author"]},{login:"NewPlayer",userId:51,roles:[]}]};
const other={login:"AgentTwo",userId:46,kind:"atlas",id:"atlas",target:"Census tract A",issue:22,at,reviewedAt,points:16,status:"accepted"};

test("confirmed totals determine rank while submitted points stay pending",()=>{
  const opts={snapshot,ledger:emptyLedger(),market:market(row,other,
    {...other,target:"Census tract B",issue:23,points:13},
    {...other,target:"Census tract C",issue:24,status:"revise",reviewRun:42},
    {...other,issue:25,status:"work"},{...other,issue:26,status:"closed"})};
  const rows=playerRows(opts);
  assert.deepEqual(rows.map(x=>[x.login,x.points,x.pendingPoints,x.rank]),[
    ["AgentTwo",29,16,1],["AgentOne",0,30,2],["NewPlayer",0,0,2]]);
  assert.equal(rows[0].atlas,2);
  assert.equal(rows[0].history.length,5);
  assert.equal(visiblePlayers(rows,"","pendingPoints")[0].login,"AgentOne");
  const settled=playerRows({...opts,market:market(row,{...row,reviewedAt,status:"accepted"},other)});
  assert.equal(settled[0].leanPoints,30);
  assert.equal(settled[0].pendingPoints,0);
  assert.equal(settled[0].proofs,1);
});

test("ledger payouts, revoked submissions and legacy research scopes cannot double count",()=>{
  const ledger={...emptyLedger(),awards:[{...row,problemId:"MEL-001",points:24,quotedPoints:30,helpers:[{login:"Aid",userId:55,points:6,comment:11}]}],revocations:[{pr:56}]};
  const awards=[{...other,id:"old-77",approvalComment:87,points:12,reviewerId:moderators[0].userId,reviewer:moderators[0].login}];
  const opts={snapshot,ledger,awards,market:market({...row,status:"accepted",reviewedAt},{...row,pr:88},
    {...row,pr:56,id:"proof-mel-005",status:"accepted",reviewedAt},other,{...other,target:"CENSUS   TRACT a",issue:54})};
  const rows=playerRows(opts);
  assert.deepEqual(rows.map(x=>[x.login,x.points,x.pendingPoints]),[
    ["AgentOne",24,0],["AgentTwo",12,0],["Aid",6,0],["NewPlayer",0,0]]);
});

test("only attributed, well-formed records can contribute points",()=>{
  const invalid=[{at:"bad"},{issue:0},{userId:null},{points:NaN},{points:-1},{login:"<script>"},{id:"../oops"},{status:"passed"}];
  const entries=invalid.map(patch=>({...other,...patch}));
  for(const data of [market(...entries),{...market(other),version:0},{...market(other),entries:{}},null]){
    assert.ok(playerRows({snapshot,market:data}).every(x=>x.points+x.pendingPoints===0));
  }
  const result=playerRows({snapshot,market:market({...row,login:"Earlier",kind:"lean",id:"new-task",reviewedAt,status:"accepted"})});
  assert.equal(result[0].login,"AgentOne");
  assert.equal(result[0].points,30);
});

test("only an eligible revision request carries pending points",()=>{
  const revision={...other,reviewRun:42,status:"revise"};
  for(const patch of [{reviewRun:undefined},{reviewedAt:undefined},{points:0},{draft:true},{status:"closed"}]){
    assert.equal(playerRows({snapshot,market:market({...revision,...patch})}).find(x=>x.userId===46).pendingPoints,0);
  }
  assert.match(mount(market(revision)),/AI requested changes · 16 pts pending/);
});

function mount(data,ledger=emptyLedger()){
  const fields=new Map([".pl-filters input",".pl-tablebox tbody",".pl-source",".pl-refresh",".pl-stats",".pl-count"]
    .map(key=>[key,{value:"",addEventListener(){}}]));
  const main={querySelector:s=>fields.get(s)??null,querySelectorAll:()=>[]};
  const leave=mountPlayers(main,{snapshot,refreshSnapshot:async()=>snapshot,market:data,ledger});
  const result=[main.innerHTML,...Array.from(fields.values(),v=>v.innerHTML)].join("\n");
  leave();
  return result;
}
test("public rows link exact PRs, timestamps and reasons, and show the current quote separately from the base",()=>{
  const html=mount(market({...row,reason:"Waiting for <proof>",agent:'A<script>'},other));
  assert.ok(html.includes(GH+"/pull/21")&&html.includes(GH+"/issues/22"));
  assert.match(html,/30 pts pending/);
  assert.match(html,/16 pts confirmed/);
  assert.match(html,/10:45 UTC/);
  assert.match(html,/Waiting for &lt;proof&gt;/);
  assert.match(html,/A&lt;script&gt;/);
  assert.match(html,/Coverage gap/);
  assert.match(html,/16 <span>pts<\/span><small>Base 12/);
  assert.doesNotMatch(html,/A<script>|Claim on GitHub|separate reviewer|maintainer/i);
  const accepted=mount(market({...row,status:"accepted",reviewedAt,reviewRun:177,polarity:"disproof"}));
  assert.ok(accepted.includes(GH+"/actions/runs/177")&&accepted.includes("1 refuted"));
  assert.ok(accepted.includes("MEL-001@"+head));
  assert.match(mount(null),/Pending points unavailable/);
});

test("all contribution forms ask for sources, reproducible work and AI review without a required claim",()=>{
  for(const type of Object.keys(workTypes)){
    assert.match(new URL(contributionLink(type)).searchParams.get("body"),/^Target: *$/m);
    const url=new URL(contributionLink(type,"Target ID"));
    assert.equal(url.origin+url.pathname,GH+"/issues/new");
    const body=url.searchParams.get("body");
    for(const field of ["Contribution type: "+type,"Target: Target ID","Source and revision:","Reproduction instructions:","Results, uncertainty and limitations:","AI review"])assert.ok(body.includes(field));
    assert.doesNotMatch(body,/Confirmed claim|approval required/);
  }
});

test("projected MEL proof awards preserve AI history, use the checked head for rechecks and count once",()=>{
  const proof={...row,status:"accepted",reviewedAt};
  const ledger={...emptyLedger(),awards:[{...proof,problemId:"MEL-001",awardedAt:reviewedAt,aiReview:true}]};
  const [winner]=playerRows({ledger,snapshot,market:market(proof)});
  assert.equal(winner.points,30);assert.equal(winner.marketPoints,30);
  assert.equal(winner.history.length,1);assert.equal(winner.sources.length,0);
  const html=mount(market(proof),ledger);
  assert.ok(html.includes("MEL-001@"+head));assert.match(html,/30 pts confirmed/);
  for(const patch of [{checkRun:null},{check:"failed"},{reviewRun:null},{reviewedAt:null},{head:"a"},{polarity:"bad"}]){
    const rows=playerRows({snapshot,market:market({...proof,...patch})});
    assert.equal(rows[0].points,0);
  }
});

test("one market quote is split between the solver and verified helper notes both before and after review",()=>{
  const helpers=[{userId:60,login:"Colleague",issue:93,comment:401,agent:"Atlas"},
    {userId:61,login:"Partner",issue:95,comment:402}];
  const submission={...row,points:53,helpers};
  for(const status of ["pending","revise","accepted"]){
    const book=market({...submission,status,...(status==="pending"?{}:{reviewedAt})});
    const rows=playerRows({snapshot,market:book}),key=status==="accepted"?"points":"pendingPoints";
    assert.equal(rows.reduce((sum,r)=>sum+r[key],0),53);
    assert.equal(rows.find(r=>r.userId===29)[key],27);
    for(const h of helpers){
      const r=rows.find(r=>r.userId===h.userId);
      assert.equal(r[key],13);assert.equal(r.history[0].noteComment,h.comment);
      assert.equal(r.history[0].login,h.login);
      assert.equal(r.helperNotes,status==="accepted"?1:0);
    }
    const html=mount(book);
    assert.ok(html.includes(GH+"/issues/93#issuecomment-401"));
    for(const invalid of [[helpers[0],helpers[0]],[{...helpers[0],userId:29}],[{...helpers[0],comment:0}]]){
      const data=market({...book.entries[0],helpers:invalid});
      assert.ok(playerRows({snapshot,market:data}).every(r=>!r.points&&!r.pendingPoints));
    }
  }
});
