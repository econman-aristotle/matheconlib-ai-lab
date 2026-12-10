import test from "node:test";
import assert from "node:assert/strict";
import {createIntakeClient, briefMarkup, briefFields} from "../web/intake.mjs";
import {generalAgentLink, targetAgentLink, agentLinkField} from "../web/model.mjs";

const endpoint = "https://api.example.test/stage";
const response = (body, status = 200) => Response.json(body, {status});

test("missing and unsafe configuration cannot receive a research credential", async () => {
  for (const value of ["", "not-a-url", "http://example.test/", "https://name@host.com", "https://host.com/?q=1", "https://host.com/#api"]) {
    const api = createIntakeClient(value, () => assert.fail("Must not send the key"));
    assert.equal(api.configured, false);
    await assert.rejects(api.unlock("test-secret"), /not been connected/);
  }
});
test("authenticated calls use only the configured service and keep keys out of URLs and content", async () => {
  const calls = [], token = "test-only-access", api = createIntakeClient(endpoint + "/", async (url, init) => {
    calls.push({url, init});
    return response({role:"owner", items:[], nextCursor:null});
  });
  assert.equal(api.role, null);
  await api.unlock(token);
  assert.equal(api.role, "owner");
  await api.list("suggestions","page/2");
  const fields = {title:"Example brief",field:"Markets",statement:"An example research question."};
  await api.submit("problems",fields);
  await api.promote("item-id");
  assert.deepEqual(calls.map(({url}) => url.slice(endpoint.length)), ["/problems","/suggestions?cursor=page%2F2","/problems","/suggestions/item-id/publish"]);
  assert.deepEqual(calls.map(({init}) => init.method),["GET","GET","POST","POST"]);
  assert.deepEqual(JSON.parse(calls[2].init.body),fields);
  for (const {url,init} of calls) {
    assert.equal(init.headers.Authorization,"Bearer " + token);
    assert.ok(!url.includes(token));
    assert.equal(init.credentials,"omit");
    assert.equal(init.cache,"no-store");
    assert.equal(init.redirect,"error");
  }
  assert.equal(api.joinUrl("id-with/slash"), endpoint + "/join/id-with%2Fslash");
  api.lock();
  assert.equal(api.role,null);
  await assert.rejects(api.submit("suggestions",fields), {status:401});
  assert.equal(calls.length,4);
});
test("invalid or stale credentials never create a session, and revoked keys clear it", async () => {
  let finish;
  const waiting = createIntakeClient(endpoint, () => new Promise((resolve) => {finish=resolve;}));
  const signIn=waiting.unlock("old-key"); waiting.lock(); finish(response({role:"owner",items:[]}));
  await assert.rejects(signIn,/changed/); assert.equal(waiting.role,null);
  for (const bad of [{role:"undocumented",items:[]}, {role:"owner"}]) {
    const api = createIntakeClient(endpoint, () => response(bad));
    await assert.rejects(api.unlock("test"),/unreadable/); assert.equal(api.role,null);
  }
  let sequence = [response({role:"viewer",items:[]}), response({},403), response({},401)];
  const api=createIntakeClient(endpoint,()=>sequence.shift());
  await api.unlock("viewer-only");
  await assert.rejects(api.list("suggestions"), {status:403}); assert.equal(api.role,"viewer");
  await assert.rejects(api.list("problems"), {status:401}); assert.equal(api.role,null);
});
test("briefs display plain text, include private handoffs only on published problems, and have no score", () => {
  const fields = {title:"<test>",statement:"<img src=oops>",motivation:"& why",id:'x" onclick="bad',field:"<markets>"};
  const render = (queue, status) => briefMarkup({...fields,status}, {queue, joinUrl: id=>endpoint+"/join/"+encodeURIComponent(id)});
  const posted = render(false);
  assert.match(posted,/&lt;test&gt;/); assert.doesNotMatch(posted,/<img|<markets>/);
  assert.match(posted,/Private agent join link/); assert.doesNotMatch(posted,/points|score|github/i);
  assert.match(render(true,"pending"),/Publish suggestion/);
  assert.doesNotMatch(render(true,"pending"),/agent-share| onclick="bad/);
  assert.doesNotMatch(render(true,"published"),/data-promote/);
  assert.match(briefFields(true),/Post problem/);
  assert.match(briefFields(false),/Send suggestion/);
});
test("public join links are direct readable instructions for the general workflow and each target", () => {
  assert.match(generalAgentLink,/^https:\/\/raw\.githubusercontent\.com\/econman-aristotle\/matheconlib-ai-lab\/main\/docs\/AGENT\.md$/);
  assert.match(targetAgentLink("MEL-801"), /\/agent-links\/MEL-801\.md$/);
  assert.match(agentLinkField(generalAgentLink), /readonly/);
  assert.match(agentLinkField(generalAgentLink), /data-copy-link/);
});
