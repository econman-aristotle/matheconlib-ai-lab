import {test} from "node:test";
import assert from "node:assert/strict";
import {mountPlayers,playerRows,refreshPlayers} from "../web/players.mjs";
import {publicSnapshot} from "../web/player-snapshot.mjs";
import {emptyLedger} from "../web/model.mjs";

const person=(login,userId,roles=["Contributor"])=>({login,userId,roles});
const roster=(day,...players)=>({asOf:"2026-12-"+day+"T16:00:00Z",players});
const rendered=()=>new Promise(resolve=>setImmediate(resolve));
function mount(options){
  const fields=new Map([".pl-filters input",".pl-tablebox tbody",".pl-source",".pl-refresh",".pl-stats",".pl-count"]
    .map(k=>[k,{value:"",addEventListener(name,fn){this[name]=fn;}}]));
  const main={querySelector:key=>fields.get(key)??null,querySelectorAll:()=>[]};
  const leave=mountPlayers(main,{ledger:emptyLedger(),...options});
  return {leave,button:fields.get(".pl-refresh"),table:fields.get(".pl-tablebox tbody"),note:fields.get(".pl-source")};
}

test("shared roster renders immediately, refreshes once, and never falls back to GitHub REST",async t=>{
  const github=t.mock.fn(async()=>[]),fetch=t.mock.method(globalThis,"fetch",async()=>{throw Error("No network expected");});
  const before=roster(10,person("Before",8));
  const after=roster(11,{...person("After",8),token:"private"},person("After",8,["Reviewer","Private note"]));
  const refreshSnapshot=t.mock.fn(async()=>({...after,joined:["NotPublic"],ledger:{awards:["forged"]}}));
  const events=[];
  const options={snapshot:before,refreshSnapshot,readGitHub:github,onPlayers:(rows,snapshot)=>events.push({rows,snapshot})};
  const first=mount({...options,joined:["LocalOnly"]});
  assert.match(first.table.innerHTML,/@Before/);
  assert.match(first.note.innerHTML,/Dec 10, 2026/);
  assert.equal(refreshSnapshot.mock.callCount(),0);
  first.button.click();await rendered();
  assert.equal(refreshSnapshot.mock.callCount(),1);
  assert.match(first.table.innerHTML,/@After/);
  assert.doesNotMatch(first.table.innerHTML,/@Before|NotPublic|Private note/);
  assert.match(first.note.innerHTML,/refreshed.*Dec 11, 2026/);
  assert.deepEqual(events.at(-1).snapshot,roster(11,person("After",8,["Contributor","Reviewer"])));
  assert.equal(events.at(-1).rows.length,2);
  first.leave();
  const second=mount(options);
  assert.match(second.table.innerHTML,/@After/);
  assert.doesNotMatch(second.table.innerHTML,/@Before|LocalOnly/);
  assert.equal(events.at(-1).rows.length,1);
  second.leave();
  const third=mount({...options,snapshot:roster(12,person("Newest",8))});
  assert.match(third.table.innerHTML,/@Newest/);
  third.leave();
  assert.equal(refreshSnapshot.mock.callCount(),1);
  assert.equal(github.mock.callCount(),0);assert.equal(fetch.mock.callCount(),0);
});

test("a refresh arriving after remount only paints the active page and cannot rewind newer data",async t=>{
  const gate=Promise.withResolvers(),refreshSnapshot=t.mock.fn(()=>gate.promise);
  const first=mount({refreshSnapshot});
  assert.ok(first.table.innerHTML.includes("@"+publicSnapshot.players[0].login));
  first.button.click();assert.equal(first.button.disabled,true);first.leave();
  const active=mount({refreshSnapshot,snapshot:roster(13,person("Latest",11))});
  assert.equal(active.button.disabled,true);
  gate.resolve(roster(12,person("Stale",12)));await rendered();
  assert.match(active.table.innerHTML,/@Latest/);
  assert.doesNotMatch(active.table.innerHTML,/@Stale/);
  assert.equal(active.button.disabled,false);
  assert.equal(refreshSnapshot.mock.callCount(),1);
  active.leave();
});

test("failed or malformed shared results leave the last public snapshot intact",async t=>{
  const readGitHub=t.mock.fn(async()=>[]);
  for(const refreshSnapshot of [async()=>{throw Error("private server error");},async()=>({players:[]}),
    async()=>roster(12,person("Duplicated",10),person("duplicated",20))]){
    const view=mount({snapshot:roster(10,person("Saved",2)),readGitHub,refreshSnapshot});
    view.button.click();await rendered();
    assert.match(view.table.innerHTML,/@Saved/);assert.equal(view.button.disabled,false);
    assert.match(view.note.innerHTML,/previous player list.*Dec 10, 2026/);
    assert.doesNotMatch(view.note.innerHTML,/private server error/);
    view.leave();
  }
  assert.equal(readGitHub.mock.callCount(),0);
});

test("server roster deduplicates PR review calls and follows IDs across changed and reused names",async()=>{
  const user=(login,id)=>({login,id,type:"User"});
  const pr={number:7,pull_request:{},user:user("NewLogin",101)};
  const data={
    "/contributors":[user("OldLogin",101)],"/issues":[pr,pr,{user:user("OldLogin",202)}],
    "/issues/comments":[{user:user("NewLogin",101)}],"/pulls/comments":[],
    "/pulls/7/reviews":[{state:"APPROVED",user:user("OldLogin",202)}],
  };
  const calls=[];
  const {players}=await refreshPlayers(async path=>{
    const key=path.split("?")[0];calls.push(key);return data[key];
  });
  assert.equal(calls.filter(k=>k==="/pulls/7/reviews").length,1);
  assert.deepEqual(players,[person("NewLogin",101,["Contributor","PR author","Discussion"]),
    person("OldLogin",202,["Issue author","Reviewer"])]);
});

test("proof and helper credit stay on immutable account IDs when a username is recycled",()=>{
  const ledger={...emptyLedger(),claims:[{login:"OldLogin",userId:101,issue:6}],awards:[
    {pr:7,login:"OldLogin",userId:101,points:12,quotedPoints:20,helpers:[{login:"Helper",userId:303,points:8,comment:77}]},
    {pr:9,login:"OldLogin",userId:202,points:7,polarity:"disproof"},
    {pr:11,login:"Renamed",userId:101,points:6,closure:true},
    {pr:12,login:"Helper",userId:404,points:0,quotedPoints:19,heldPoints:19},
    {pr:13,login:"OldLogin",userId:101,points:300}
  ],revocations:[{pr:13}]};
  const snapshot=roster(11,person("Renamed",101),person("OldLogin",202),person("NewHelper",303),person("Helper",404));
  const rows=playerRows({ledger,snapshot,joined:["Renamed","oldlogin","HELPER","newhelper"]});
  assert.deepEqual(rows.map(r=>[r.userId,r.login,r.leanPoints,r.claims,r.helperNotes,r.disproofs,r.closures]),[
    [101,"Renamed",18,1,0,0,1],[303,"NewHelper",8,0,1,0,0],[202,"OldLogin",7,0,0,1,0],[404,"Helper",0,0,0,0,0]
  ]);
  assert.deepEqual(rows[0].sources.map(s=>s.pr),[7,11]);
});

test("an old ID missing from the roster cannot link its points to a new owner of the login",()=>{
  const ledger={...emptyLedger(),awards:[{login:"Reused",userId:1,pr:41,points:32}]};
  const snapshot=roster(11,person("Reused",2));
  const view=mount({ledger,snapshot,refreshSnapshot:async()=>snapshot});
  assert.match(view.table.innerHTML,/GitHub ID 1/);
  assert.equal(view.table.innerHTML.match(/href="https:\/\/github.com\/Reused"/g)?.length,1);
  assert.deepEqual(playerRows({ledger,snapshot}).map(r=>[r.userId,r.points]),[[1,32],[2,0]]);
  view.leave();
});
