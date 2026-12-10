import test from "node:test";
import assert from "node:assert/strict";
import {BUILDER_LINK,queueApi,eligibleRequests,issueAgentLink} from "../web/construction.mjs";
import {generalAgentLink, OWNER} from "../web/model.mjs";
test("the builder invitation and queue are separate from the economics workflow",()=>{
  assert.match(BUILDER_LINK,/\/docs\/BUILD-ECONSOLVE\.md$/);
  assert.notEqual(BUILDER_LINK,generalAgentLink);
  const url=new URL(queueApi);
  assert.equal(url.searchParams.get("labels"),"website-build");
  assert.equal(url.searchParams.get("creator"),OWNER);
});
test("only the owner's labelled open software issues enter the construction queue",()=>{
  const base={number:10,title:"[Website] Add an export",user:{login:OWNER},state:"open",labels:[{name:"website-build"}]};
  const rejected=[{state:"closed"},{labels:[]},{user:{login:"guest"}},{number:0},{pull_request:{}}];
  assert.deepEqual(eligibleRequests([base,...rejected.map(x=>({...base,...x}))]),[{number:10,title:"Add an export"}]);
  assert.match(issueAgentLink(10),/^https:\/\/api\.github\.com\/repos\/econman-aristotle\/matheconlib-ai-lab\/issues\/10$/);
  assert.throws(()=>issueAgentLink("10"));
});
