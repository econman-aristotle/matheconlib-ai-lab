import {test} from "node:test";
import assert from "node:assert/strict";
import {fetchQueue} from "../web/queue.mjs";
import {emptyLedger,states,attemptHistory} from "../web/model.mjs";

const digest = n => n.toString(16).padStart(40,"0");
const author = {id:37,login:"researcher"};
const githubActions = {login:"github-actions[bot]",type:"Bot"};
const context = "matheconlib / Lean proof";
const baseLedger = {
  version:1,awards:[],revocations:[],
  claims:[{issue:10,problemId:"MEL-001",userId:author.id,login:author.login,
    claimedAt:"2026-12-01T00:00:00Z",expiresAt:"2026-12-02T00:00:00Z",points:26}],
};
function fixture(name,size=1,solution={claim:10,tactics:["simp"]}){
  const encoded = Buffer.from(JSON.stringify(solution));
  const repository="owner/"+name,root="https://api.github.com/repos/"+repository;
  const pulls=Array.from({length:size},(_,index)=>({
    number:index+1,state:"open",created_at:"2026-12-01T01:00:00Z",user:author,
    base:{ref:"main",sha:digest(9999),repo:{full_name:repository}},head:{sha:digest(100+index)}
  }));
  const status={id:65,context,state:"success",creator:githubActions,
    created_at:"2026-12-01T02:00:00Z",target_url:"https://github.com/"+repository+"/actions/runs/789"};
  const calls=[];
  const service={repository,pulls,status,calls,combined:head=>({sha:head,statuses:[status]}),
    details:()=>{throw Error("Unexpected details read");}};
  const json=async path=>{
    assert.ok(path.startsWith(root+"/"));
    const api=path.slice(root.length);
    calls.push(api);
    if(api.startsWith("/pulls?"))return pulls;
    const file=/^\/pulls\/(\d+)\/files\?per_page=2$/.exec(api);
    if(file)return [{filename:"solutions/MEL-001.json",status:"added",sha:digest(500+Number(file[1]))}];
    const blob=/^\/git\/blobs\/([a-f0-9]{40})$/.exec(api);
    if(blob)return {sha:blob[1],size:encoded.length,encoding:"base64",content:encoded.toString("base64")};
    const combined=/^\/commits\/([a-f0-9]{40})\/status$/.exec(api);
    if(combined)return service.combined(combined[1]);
    const details=/^\/commits\/([a-f0-9]{40})\/statuses\?per_page=100$/.exec(api);
    if(details)return service.details(details[1]);
    throw Error("Unexpected URL "+path);
  };
  service.load=(opts,ledger=baseLedger)=>fetchQueue(json,repository,ledger,opts);
  service.checked=()=>service.load({verdicts:true});
  return service;
}

test("the default queue is unchanged; an optional successful status conveys no award",async()=>{
  const f=fixture("optional-check");
  const [plain]=await f.load();
  assert.equal(f.calls.length,3);assert.ok(!("check" in plain));
  const [status]=await f.checked();
  assert.deepEqual(status,{...plain,check:"passed"});
  assert.equal(f.calls.at(-1),"/commits/"+f.pulls[0].head.sha+"/status");
  assert.equal(baseLedger.awards.length,0);
});
test("the latest Lean context wins over aggregate state, unrelated contexts and older success",async()=>{
  const f=fixture("latest-check");
  for (const [state,expected] of [["failure","failed"],["error","failed"],["pending","pending"],["other","pending"],["success","passed"]]){
    f.combined=sha=>({sha,state:"failure",statuses:[f.status,{...f.status,context:"other check",state:"failure"},
      {...f.status,state,id:66,created_at:"2026-12-01T02:05:00Z"}]});
    assert.equal((await f.checked())[0].check,expected);
  }
});
test("untrusted actors, states, altered head or repository, other contexts and look-alike links are pending",async()=>{
  const f=fixture("ignore-lookalikes");
  for(const patch of [{creator:{login:"someone"}},{creator:{...githubActions,type:"User"}},{creator:null},
    {context:context+" extra"},{target_url:"https://github.com/unrelated/fork/actions/runs/789"},
    {target_url:f.status.target_url+"/jobs/7"},{target_url:f.status.target_url+"?redirect=unsafe"},{target_url:"http://github.com/"+f.repository+"/actions/runs/789"}]){
    f.combined=sha=>({sha,statuses:[{...f.status,...patch}]});
    assert.equal((await f.checked())[0].check,"pending",JSON.stringify(patch));
  }
  for(const payload of [{sha:digest(678),statuses:[f.status]},{sha:f.pulls[0].head.sha,repository:{full_name:"other/repo"},statuses:[f.status]},null,{statuses:[f.status]},{}]){
    f.combined=()=>payload;
    assert.equal((await f.checked())[0].check,"pending");
  }
});
test("missing creator is resolved only by the same immutable status ID and exact target URL",async()=>{
  const f=fixture("no-creator");
  f.combined=sha=>({sha,statuses:[{...f.status,creator:undefined}]});
  for (const [patch,expected] of [[{},"passed"],[{id:60},"pending"],[{context:"other"},"pending"],[{target_url:f.status.target_url+"1"},"pending"],[{state:"failure"},"pending"]]){
    f.details=()=>[{...f.status,...patch}];
    assert.equal((await f.checked())[0].check,expected);
    assert.equal(f.calls.at(-1),"/commits/"+f.pulls[0].head.sha+"/statuses?per_page=100");
  }
});
test("every refresh is keyed to the current head and shared head SHAs cost a single check",async()=>{
  const f=fixture("changed-head",2);
  f.pulls[1].head.sha=f.pulls[0].head.sha;
  assert.deepEqual((await f.checked()).map(q=>q.check),["passed","passed"]);
  assert.equal(f.calls.filter(p=>p.endsWith("/status")).length,1);
  const old=f.pulls[0].head.sha;f.pulls[0].head.sha=digest(889);
  f.combined=sha=>({sha,statuses:sha===old?[f.status]:[]});
  assert.deepEqual((await f.checked()).map(q=>q.check),["pending","passed"]);
});
test("rate limiting and other optional failures never suppress the successfully assembled queue",async()=>{
  const f=fixture("optional-errors",3);
  f.combined=()=>{throw Error("HTTP 429")};
  assert.deepEqual((await f.checked()).map(p=>p.check),["pending","pending","pending"]);
  assert.equal((await f.load()).length,3);
  f.combined=()=>{throw Error("offline")};
  assert.equal((await f.checked()).length,3);
});
test("optional status reads are last and cannot exceed 24 requests even when identity lookups are needed",async()=>{
  const f=fixture("budget-ceiling",11);
  f.combined=sha=>({sha,statuses:[{...f.status,creator:undefined}]});
  f.details=()=>[f.status];
  const all=await f.checked();
  assert.equal(all.length,11);assert.ok(all.every(q=>q.check==="pending"));
  assert.equal(f.calls.length,24);
  assert.ok(f.calls.slice(0,23).every(url=>!url.includes("/commits/")));
  assert.match(f.calls.at(-1),/\/status$/);
});

const direct={agent:"Hermes Agent",model:"test-model (local)",tactics:["simp"]};
const options={verdicts:true,direct:true,targets:["MEL-001"]};
test("a direct GitHub file enters review without a claim and never creates a claim, result or award",async()=>{
  const f=fixture("direct-proof",1,{...direct,polarity:"disproof",helperNotes:[{comment:99,start:1}]});
  const ledger=emptyLedger();
  assert.deepEqual(await f.load(undefined,ledger),[]);
  assert.deepEqual(await f.load({verdicts:true},ledger),[]);
  assert.deepEqual(await f.load({...options,targets:[]},ledger),[]);
  assert.equal(f.calls.length,0);
  const q=await f.load(options,ledger);
  assert.deepEqual(q,[{claim:null,problemId:"MEL-001",userId:37,login:"researcher",pr:1,at:f.pulls[0].created_at,
    agent:direct.agent,model:direct.model,outcome:"disproof",check:"passed"}]);
  const state=states([{id:"MEL-001"}],ledger,q).get("MEL-001");
  assert.equal(state.status,"In review");assert.equal(state.claim,null);assert.equal(state.reviewClaim,null);
  assert.equal(state.pr.userId,37);assert.equal(state.outcome,null);assert.equal(state.award,undefined);
  assert.deepEqual(attemptHistory(ledger,q),[]);assert.deepEqual(ledger,emptyLedger());
  assert.deepEqual(await f.load(),[],"a cached direct file never leaks into the claimed-only queue");
});
test("a direct submission is independent of another author's session and optional checker failure",async()=>{
  const f=fixture("direct-coexist",1,direct);f.pulls[0].user={login:"independent",id:82,type:"User"};
  f.combined=()=>{throw Error("offline")};
  const q=await f.load(options);
  assert.equal(q[0].check,"pending");assert.equal(q[0].claim,null);
  const when=Date.parse(f.pulls[0].created_at);
  const record=states([{id:"MEL-001"}],baseLedger,q,when).get("MEL-001");
  assert.equal(record.status,"In review");assert.equal(record.reviewClaim,null);assert.equal(record.claim.issue,10);
  assert.equal(attemptHistory(baseLedger,q,when)[0].stage,"working");
});
test("invalid metadata, double attribution, unknown targets, malformed authors and already credited targets stay out",async()=>{
  let i=0;
  for(const patch of [{agent:""},{model:3},{model:"x".repeat(81)},{model:"<tag>"},{claim:10},{claim:null},{unexpected:true},{tactics:[]}]){
    const f=fixture("direct-invalid-"+(++i),1,{...direct,...patch});
    assert.deepEqual(await f.load(options),[]);
  }
  const f=fixture("direct-target",1,direct);
  assert.deepEqual(await f.load({...options,targets:["MEL-002"]},emptyLedger()),[]);
  assert.deepEqual(await f.load(options,{...emptyLedger(),awards:[{problemId:"MEL-001",pr:9}]}),[]);
  for(const user of [{id:0,login:"ok"},{id:12,login:"not/a/user"},{type:"Bot",id:13,login:"automated"}]){
    f.pulls[0].user=user;
    assert.deepEqual(await f.load(options,emptyLedger()),[]);
  }
});
