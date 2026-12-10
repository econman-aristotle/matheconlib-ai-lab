import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import { createHandler } from '../infra/intake/handler.cjs';
import { buildTemplate } from '../infra/intake/build.mjs';

const viewer = 'test-only-viewer-'.padEnd(44, 'v');
const owner = 'test-only-owner-'.padEnd(44, 'o');
const origin = 'https://research.example';
const brief = { title:'Market access and wages', field:'Labor economics', statement:'How does market access affect regional wage convergence?', motivation:'Separate mobility from price effects.' };
function fixture() {
  const records = {suggestions:new Map(),problems:new Map()};
  let seq = 0;
  const store = {
    async add(category,item) { records[category].set(item.id,{...item}); },
    async get(category,id) { const item = records[category].get(id); return item && {...item}; },
    async page(category,cursor) {
      const all = [...records[category].values()].filter(x => !cursor || x.id < cursor).sort((a,b) => b.id.localeCompare(a.id));
      return {items:all.slice(0,25),last:all.length > 25 ? all[24].id : null};
    },
    async publish(id,item) {
      const s = records.suggestions.get(id);
      if (s.status !== 'pending') return false;
      records.problems.set(item.id,{...item});
      Object.assign(s,{status:'published',publishedProblemId:item.id,publishedAt:item.createdAt});
      return true;
    }
  };
  const api = createHandler({store,origin,loadKeys:async () => ({viewer,owner}),now:() => '2026-06-03T12:00:00.000Z',
    uuid:() => '32100987-0000-4000-a000-' + String(++seq).padStart(12,'0')});
  const req = async (method,rawPath,key,body,opts = {}) => {
    const result = await api({
      requestContext:{http:{method}},rawPath,body:body === undefined ? undefined : JSON.stringify(body),
      headers:{...(key ? {authorization:'Bearer '+key} : {}),'content-type':'application/json',...opts.headers},
      queryStringParameters:opts.query
    });
    return {...result,value:result.headers['content-type'].includes('application/json') ? JSON.parse(result.body) : null};
  };
  return {api,req,store,records};
}
test('read and write operations require authentication even without an Origin header', async () => {
  const {req} = fixture();
  for (const [method,path] of [['GET','/problems'],['POST','/problems'],['POST','/suggestions'],['GET','/suggestions'],['POST','/suggestions/anything/publish']]) {
    assert.equal((await req(method,path,undefined,brief)).statusCode,401);
    assert.equal((await req(method,path,'wrong-key',brief)).statusCode,401);
  }
  assert.equal((await req('GET','/problems',owner,undefined,{headers:{origin:'https://unrelated.example'}})).statusCode,403);
  assert.equal((await req('GET','/problems',viewer,undefined,{headers:{origin}})).value.role,'viewer');
  assert.equal((await req('GET','/problems',owner)).value.role,'owner');
});
test('visitors suggest and owners decide which briefs to publish', async () => {
  const {req} = fixture();
  const candidate = await req('POST','/suggestions',viewer,brief);
  assert.equal(candidate.statusCode,201);
  assert.equal(candidate.value.item.status,'pending');
  const id = candidate.value.item.id;
  assert.deepEqual((await req('GET','/problems',viewer)).value.items,[]);
  assert.equal((await req('GET','/suggestions',viewer)).statusCode,403);
  assert.equal((await req('POST','/problems',viewer,brief)).statusCode,403);
  assert.equal((await req('POST','/suggestions/'+encodeURIComponent(id)+'/publish',viewer)).statusCode,403);
  assert.equal((await req('GET','/suggestions',owner)).value.items[0].id,id);
  const route = '/suggestions/'+encodeURIComponent(id)+'/publish';
  const concurrent = await Promise.all([req('POST',route,owner,{}),req('POST',route,owner)]);
  assert.deepEqual(concurrent.map(r=>r.statusCode).sort(),[200,201]);
  assert.equal(concurrent[0].value.item.id,concurrent[1].value.item.id);
  const repeated = await req('POST',route,owner);
  assert.equal(repeated.statusCode,200);
  assert.equal(repeated.value.item.id,concurrent[0].value.item.id);
  const items = (await req('GET','/problems',viewer)).value.items;
  assert.equal(items.length,1); assert.equal(items[0].title,brief.title); assert.equal(items[0].status,undefined);
  const suggestion = (await req('GET','/suggestions',owner)).value.items[0];
  assert.equal(suggestion.status,'published'); assert.equal(suggestion.publishedProblemId,items[0].id);
  const own = await req('POST','/problems',owner,{...brief,motivation:undefined});
  assert.equal(own.statusCode,201); assert.equal(own.value.item.motivation,'');
  assert.equal((await req('GET','/problems',viewer)).value.items.length,2);
});
test('anonymous join cannot enumerate briefs and authenticated join sees only published briefs', async () => {
  const {req,store} = fixture();
  const pending = (await req('POST','/suggestions',viewer,brief)).value.item;
  const published = (await req('POST','/problems',owner,brief)).value.item;
  const join = item => '/join/' + encodeURIComponent(item.id);
  const known = await req('GET',join(published));
  assert.equal(known.statusCode,200); assert.match(known.headers['content-type'],/markdown/);
  assert.match(known.headers['cache-control'],/no-store/); assert.match(known.body,/ECONSOLVE_ACCESS_KEY/);
  assert.ok(!known.body.includes(published.title)); assert.ok(!known.body.includes(published.id));
  assert.equal((await req('GET',join(pending))).body,known.body);
  assert.equal((await req('GET','/join/missing')).body,known.body);
  assert.equal((await req('GET',join(pending),viewer)).statusCode,404);
  assert.equal((await req('GET',join(pending),owner)).statusCode,404);
  const unknown = {...pending,id:pending.id.replace(/\d$/,'8')};
  assert.equal((await req('GET',join(unknown),viewer)).statusCode,404);
  for (const key of [viewer,owner]) {
    const detail = await req('GET',join(published),key);
    assert.equal(detail.statusCode,200); assert.ok(detail.body.includes(brief.statement));
    assert.ok(!detail.body.includes(key)); assert.match(detail.body,/public GitHub/);
  }
  assert.equal((await req('GET',join(published),'bad-key')).statusCode,401);
  assert.equal((await req('GET',join(published),'bad-key')).body,(await req('GET',join(pending),'bad-key')).body);
  store.get = async () => { throw new Error('broken'); };
  assert.equal((await req('GET',join(published))).body,known.body);
});
test('validates fields, body size, cursor, publication options and content type before writes', async () => {
  const {req,records} = fixture();
  for (const payload of [null,[],{...brief,title:'a'}, {...brief,field:''},{...brief,statement:'?'},{...brief,title:'A'.repeat(161)},
    {...brief,motivation:'a'.repeat(2001)},{...brief,motivation:null},{...brief,title:'A\nB'},{...brief,statement:'X\x00'.repeat(8)},
    {...brief,status:'published'}]) assert.equal((await req('POST','/suggestions',viewer,payload)).statusCode,400);
  assert.equal((await req('POST','/suggestions',viewer,{...brief,title:'x'.repeat(38000)})).statusCode,413);
  assert.equal((await req('POST','/suggestions',viewer,brief,{headers:{'content-type':'text/plain'}})).statusCode,415);
  assert.equal(records.suggestions.size,0);
  const good = (await req('POST','/suggestions',viewer,{...brief,title:'  '+brief.title+'  ',statement:brief.statement+'\nContinue here.'})).value.item;
  assert.equal(good.title,brief.title); assert.match(good.statement,/\nContinue here/);
  assert.equal((await req('POST','/suggestions/'+good.id+'/publish',owner,{bypass:true})).statusCode,400);
  assert.equal((await req('GET','/problems',viewer,undefined,{query:{cursor:'bad'}})).statusCode,400);
  assert.equal(records.problems.size,0);
});
test('owner and viewer list pages expose a bounded, validated cursor', async () => {
  const {req} = fixture();
  for (let i=0;i<28;i++) await req('POST','/problems',owner,{...brief,title:'Brief '+i});
  const a = (await req('GET','/problems',viewer)).value;
  assert.equal(a.items.length,25); assert.ok(a.nextCursor);
  const b = (await req('GET','/problems',viewer,undefined,{query:{cursor:a.nextCursor}})).value;
  assert.equal(b.items.length,3); assert.equal(b.nextCursor,null);
  assert.equal(new Set([...a.items,...b.items].map(x=>x.id)).size,28);
});
test('storage or identity errors fail closed without echoing secrets or payloads', async () => {
  const {store} = fixture();
  for (const keys of [{viewer, owner:viewer},{viewer,owner:undefined},{viewer,owner:'short'}]) {
    const api = createHandler({store,origin,loadKeys:async()=>keys});
    const r = await api({headers:{authorization:'Bearer '+viewer},requestContext:{http:{method:'GET'}},rawPath:'/problems'});
    assert.equal(r.statusCode,503); assert.ok(!r.body.includes(viewer)); assert.match(r.headers['cache-control'],/no-store/);
  }
  store.page = async () => {throw new Error(owner+brief.statement);};
  const api = createHandler({store,origin,loadKeys:async()=>({viewer,owner})});
  const r = await api({headers:{authorization:'Bearer '+owner},requestContext:{http:{method:'GET'}},rawPath:'/problems'});
  assert.equal(r.statusCode,503); assert.ok(!r.body.includes(owner)); assert.ok(!r.body.includes(brief.statement));
});
test('CloudFormation bundles the Lambda and scopes IAM, CORS and the route set', () => {
  const t = buildTemplate(), r = t.Resources;
  assert.ok(Buffer.byteLength(JSON.stringify(t,null,2)) < 51200);
  assert.match(r.IntakeFunction.Properties.Code.ZipFile,/exports\.handler/);
  assert.deepEqual(r.Api.Properties.CorsConfiguration.AllowOrigins,[{Ref:'SiteOrigin'}]);
  assert.equal(r.Data.DeletionPolicy,'Retain'); assert.equal(r.Data.Properties.BillingMode,'PAY_PER_REQUEST');
  assert.ok(r.Stage.Properties.DefaultRouteSettings.ThrottlingRateLimit > 0);
  const perms = r.RuntimeRole.Properties.Policies[0].PolicyDocument.Statement;
  assert.deepEqual(perms.find(x=>x.Action==='ssm:GetParameters').Resource.length,2);
  assert.ok(!JSON.stringify(perms).includes('"Resource":"*"'));
  assert.deepEqual(Object.values(r).filter(x=>x.Type==='AWS::ApiGatewayV2::Route').map(x=>x.Properties.RouteKey).sort(),[
    'GET /auth/{proxy+}','GET /join/{id}','GET /players','GET /problems','GET /suggestions','POST /auth/{proxy+}','POST /problems','POST /suggestions','POST /suggestions/{id}/publish'
  ]);
  assert.ok(t.Outputs.ApiUrl && t.Outputs.DataTableName);
});
test('deployed handler reads only named secure strings and uses a bounded query and conditional transaction', async () => {
  const captured = {db:[],ssm:[]};
  const testId = '2026-06-03T12:00:00.000Z_32100987-0000-4000-a000-000000000001';
  const objectToStrings = o => Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{S:v}]));
  const payload = {pk:'SUGGESTION',sk:testId,id:testId,createdAt:'2026-06-03T12:00:00.000Z',status:'pending',...brief};
  const ddb = {}, ssm = {};
  for (const name of ['QueryCommand','GetItemCommand','TransactWriteItemsCommand','PutItemCommand']) {
    ddb[name] = class {constructor(input) {this.input=input; this.name=name;}};
  }
  ddb.DynamoDBClient = class {
    async send(cmd) {
      captured.db.push(cmd);
      if (cmd.name === 'QueryCommand') return {Items:[objectToStrings(payload)], LastEvaluatedKey:{pk:{S:'SUGGESTION'},sk:{S:testId}}};
      if (cmd.name === 'GetItemCommand') return {Item:objectToStrings(payload)};
      return {};
    }
  };
  ssm.GetParametersCommand = class {constructor(input) {this.input=input;}};
  ssm.SSMClient = class {
    async send(cmd) {
      captured.ssm.push(cmd);
      return {Parameters:[{Name:'/owner',Type:'SecureString',Value:owner},{Name:'/viewer',Type:'SecureString',Value:viewer}]};
    }
  };
  const hostRequire = createRequire(import.meta.url);
  const context = {Buffer,TextDecoder,exports:{},process:{env:{SITE_ORIGIN:origin,DATA_TABLE:'testTable',OWNER_KEY_PARAM:'/owner',READER_KEY_PARAM:'/viewer'}},
    require:name => name==='@aws-sdk/client-dynamodb' ? ddb : name==='@aws-sdk/client-ssm' ? ssm : hostRequire(name)};
  runInNewContext(readFileSync(new URL('../infra/intake/handler.cjs',import.meta.url),'utf8'),context);
  const invoke = async (method,rawPath,key,extra={}) => context.exports.handler({requestContext:{http:{method}},rawPath,headers:{authorization:'Bearer '+key},...extra});
  const list = await invoke('GET','/suggestions',owner);
  assert.equal(list.statusCode,200);
  const value = JSON.parse(list.body);
  assert.equal(value.items[0].id,testId); assert.equal(value.items[0].pk,undefined); assert.ok(value.nextCursor);
  assert.equal(captured.db[0].input.Limit,25); assert.equal(captured.db[0].input.ExpressionAttributeValues[':pk'].S,'SUGGESTION');
  await invoke('GET','/suggestions',owner,{queryStringParameters:{cursor:value.nextCursor}});
  assert.equal(captured.db[1].input.ExclusiveStartKey.sk.S,testId);
  const published = await invoke('POST','/suggestions/'+encodeURIComponent(testId)+'/publish',owner);
  assert.equal(published.statusCode,201);
  assert.equal(captured.ssm.length,1); assert.equal(captured.ssm[0].input.WithDecryption,true);
  assert.deepEqual([...captured.ssm[0].input.Names].sort(),['/owner','/viewer']);
  const transaction = captured.db.at(-1);
  assert.equal(transaction.name,'TransactWriteItemsCommand');
  const [put,update] = transaction.input.TransactItems;
  assert.equal(put.Put.Item.pk.S,'PROBLEM'); assert.equal(update.Update.Key.pk.S,'SUGGESTION');
  assert.equal(update.Update.Key.sk.S,testId); assert.equal(update.Update.ExpressionAttributeValues[':id'].S,put.Put.Item.id.S);
  assert.ok(put.Put.ConditionExpression); assert.ok(update.Update.ConditionExpression);
  assert.equal((await invoke('GET','/problems',viewer)).statusCode,200);
  assert.equal(captured.db.at(-1).input.ExpressionAttributeValues[':pk'].S,'PROBLEM');
});
