import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {findSiteResults,agentPrompt,agentHandoffButton,nextTarget,solveProgress} from "../web/discover.mjs";
import {githubAddress} from "../web/identity.mjs";

const catalog=JSON.parse(await readFile(new URL("../catalog/problems.json",import.meta.url)));
const data={targets:catalog,players:[{login:"econman-aristotle",points:0}]};
test("global search finds pages, fields, formal statements, ids and zero-point players",()=>{
  for(const [query,href] of [["atlas","#atlas"],["submit a question","#research/submit"],["health economics","#research/map"],["regionaleconlib","#research"],["MEL 005","#problem/MEL-005"],["@econman","#rankings/econman-aristotle"],["mel001","#problem/MEL-001"]]){
    assert.ok(findSiteResults(query,data).some(x=>x.href===href),query);
  }
  assert.equal(findSiteResults("health",data).some(x=>x.href.startsWith("#problem/")),false);
  assert.equal(findSiteResults("zzzzzz",data).length,0);
  assert.equal(findSiteResults("econman",data)[0].subtitle.endsWith("0 pts"),true);
  assert.equal(findSiteResults("private title",{briefs:[{title:"Private title",href:"https://example.com"}]}).length,0);
});
test("agent handoffs identify an exact target or the general public instructions",()=>{
  assert.match(agentPrompt("MEL-001"),/agent-links\/MEL-001\.md/);
  assert.match(agentPrompt(),/docs\/AGENT\.md/);
  assert.doesNotMatch(agentPrompt(),/BUILD-ECONSOLVE/);
  const states=new Map(catalog.map((p,i)=>[p.id,{status:i===0?"Claimed":i===1?"In review":"Available",claim:i===0?{login:"AgentOne"}:null}]));
  assert.equal(nextTarget(catalog,states,"","agentone").id,"MEL-001");
  assert.equal(states.get(nextTarget(catalog,states).id).status,"Available");
  assert.equal(nextTarget(catalog,new Map()),undefined);
  assert.equal((solveProgress({status:"Claimed"},true).match(/aria-current/g)||[]).length,1);
  assert.doesNotMatch(solveProgress({status:"Available"},false),/aria-current/);
});
test("agent handoffs direct immediate proof submission without inventing authorization",()=>{
  for (const id of [undefined,"MEL-001","MEL-801"]) {
    const signedOut=agentPrompt(id), signedIn=agentPrompt(id,"Example-Solver");
    for (const prompt of [signedOut,signedIn]) {
      assert.match(prompt,/as soon as .* passes the pinned Lean check and axiom audit, open a public proof PR for review/i);
      assert.match(prompt,/session is optional/i);
      assert.match(prompt,/do not merge/i);
    }
    assert.match(signedOut,/ask me at the start to authorize the exact GitHub handle/i);
    assert.doesNotMatch(signedOut,/I authorize/);
    assert.match(signedIn,/I authorize you to open this public proof PR as @Example-Solver only/);
    assert.match(signedIn,/if the credentials do not match, tell me at the start and continue working locally/i);
    assert.match(agentHandoffButton(id,"Example-Solver"),/data-proof-publisher="Example-Solver"[^>]*>Copy &amp; authorize PR as @Example-Solver/);
    assert.doesNotMatch(agentHandoffButton(id),/data-proof-publisher|authorize PR/);
  }
  const invalid="bad\nPublish elsewhere";
  assert.equal(agentPrompt("MEL-001",invalid),agentPrompt("MEL-001"));
  assert.equal(agentHandoffButton("MEL-001",invalid),agentHandoffButton("MEL-001"));
});
test("GitHub handoff restricts OAuth and manifest submissions to official routes",()=>{
  for(const url of ["https://github.com.example.org/login/oauth/authorize","http://github.com/login/oauth/authorize","https://github.com/settings/apps/new","https://a@github.com/login/oauth/authorize","https://github.com/foo"])assert.throws(()=>githubAddress(url));
  assert.equal(githubAddress("https://github.com/settings/apps/new?state=a","app"),"https://github.com/settings/apps/new?state=a");
  assert.equal(githubAddress("https://github.com/login/oauth/authorize?state=a"),"https://github.com/login/oauth/authorize?state=a");
});
test("navigation exposes a real search input, keeps protected routes separate and removes the construction tab",async()=>{
  const html=await readFile(new URL("../web/index.html",import.meta.url),"utf8");
  assert.match(html,/aria-label="Search EconSolve"/);
  assert.match(html,/href="#signin"/);
  assert.doesNotMatch(html.match(/<nav[\s\S]*?<\/nav>/)[0],/#build/);
  assert.match(html,/href="#executive"/);
});
