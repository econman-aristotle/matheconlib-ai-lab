import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import {createAuth} from '../infra/intake/github-auth.cjs';
import {createHandler} from '../infra/intake/handler.cjs';
import {buildTemplate} from '../infra/intake/build.mjs';
import {checkSignIn} from '../scripts/check-signin.mjs';

const owner='test-secret-only-for-owner'.padEnd(44,'o'),viewer='test-secret-only-for-viewers'.padEnd(44,'v');
const app={clientId:'Iv1.test-client',clientSecret:'mock-client-secret-in-memory-only'};
const origin='https://site.example',api='https://api.example';
const account={login:'Sample-User',type:'User',id:12345,email:'never-return@example.test'};
const ownerAccount={login:'econman-aristotle',id:281288486,type:'User'};
const gistId='abc1234567890effedcba12345678901',gistUrl='https://gist.github.com/Sample-User/'+gistId;
const code='abc1234567-ONE-use';
const hash=x=>createHash('sha256').update(x).digest('base64url');

function fixture(){
  const rows=new Map(),calls=[];
  const state={now:1800000000,app:null,gist:null,registration:ownerAccount};
  const store={
    async put(pk,sk,v,unique){const k=pk+'/'+sk;if(unique)assert.ok(!rows.has(k));rows.set(k,{...v});},
    async get(pk,sk){return rows.get(pk+'/'+sk);},
    async take(pk,sk,now){
      const key=pk+'/'+sk,r=rows.get(key);
      if(!r||r.expiresAt<=now)return null;
      rows.delete(key);return r;
    },
    async players(){return {items:[...rows].filter(([k])=>k.startsWith('PLAYER/')).map(([,v])=>v)};}
  };
  const config={read:async()=>state.app,owner:async()=>owner,create:async value=>{
    if(state.app)throw Error('already registered');state.app=value;
  }};
  const remote=async(url,opts)=>{
    calls.push({url,opts});
    if(state.throw)throw Error('do-not-echo:'+owner+app.clientSecret);
    if(url.endsWith('/conversions'))return {owner:state.registration,client_id:app.clientId,client_secret:app.clientSecret,pem:'sensitive-private-key',webhook_secret:'unused-secret'};
    if(url.endsWith('/access_token'))return {access_token:'mock-github-provider-token',refresh_token:'mock-never-store'};
    if(url==='https://api.github.com/user')return account;
    if(url==='https://api.github.com/gists/'+gistId)return state.gist;
    throw Error('Unexpected provider route');
  };
  const handle=createAuth({store,config,remote,origin,api,ownerLogin:ownerAccount.login,ownerId:ownerAccount.id,clock:()=>state.now});
  async function req(path,body,token,query,extra={}){
    const event={rawPath:path,headers:{origin,'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},
      requestContext:{http:{method:body===undefined?'GET':'POST'}},queryStringParameters:query,body:JSON.stringify(body),...extra};
    const res=await handle(event);
    return {...res,value:res.body?JSON.parse(res.body):null};
  }
  async function challenge(){
    const r=await req('/auth/gist/start',{login:account.login,consent:true});
    const v=r.value;
    state.gist={id:gistId,owner:account,created_at:new Date(state.now*1000).toISOString(),
      files:{[v.filename]:{filename:v.filename,content:v.proof+'\n',truncated:false}}};
    return v;
  }
  return {req,state,calls,rows,challenge};
}
test('Gist proof is independent from the private challenge, one-use and bound to the login',async()=>{
  const {req,challenge,calls,rows}=fixture();
  assert.deepEqual((await req('/auth/status')).value,{oauth:false,gist:true});
  assert.equal((await req('/auth/gist/start',{login:'person'})).statusCode,400);
  assert.equal((await req('/auth/gist/start',{login:'../invalid',consent:true})).statusCode,400);
  const a=await challenge(),b=await challenge();
  assert.notEqual(a.proof,b.proof);assert.notEqual(a.challengeId,b.challengeId);
  assert.ok(!a.proof.includes(a.challengeId));assert.ok(!JSON.stringify([...rows]).includes(a.proof));
  assert.equal((await req('/auth/gist/verify',{challengeId:a.challengeId,gistUrl})).statusCode,403);
  const count=calls.length;
  for(const address of ['http://gist.github.com/Sample-User/'+gistId,'https://gist.github.com.attacker.test/Sample-User/'+gistId,
    'https://gist.github.com/Other/'+gistId,gistUrl+'?secret=x',gistUrl+'#fragment']){
    assert.equal((await req('/auth/gist/verify',{challengeId:b.challengeId,gistUrl:address})).statusCode,400);
  }
  assert.equal(calls.length,count);
  const post=()=>req('/auth/gist/verify',{challengeId:b.challengeId,gistUrl});
  const pair=await Promise.all([post(),post()]);assert.deepEqual(pair.map(x=>x.statusCode).sort(),[200,401]);
  const success=pair.find(r=>r.statusCode===200);
  assert.equal(success.value.player.login,account.login);assert.equal(success.value.player.profileUrl,'https://github.com/Sample-User');
  assert.match(success.value.sessionToken,/^es1_[\w-]{43}$/);
  assert.equal((await post()).statusCode,401);
  assert.ok(!JSON.stringify([...rows]).includes(success.value.sessionToken));assert.ok(!success.body.includes(account.email));
  assert.equal(calls.at(-1).url,'https://api.github.com/gists/'+gistId);
});
test('wrong author, timestamp, Gist ID, filename, content, age or account type fails closed',async()=>{
  for(const change of [g=>{g.owner={...account,login:'other'};},g=>{g.owner={...account,type:'Bot'};},
    g=>{g.id='deadc0de';},g=>{g.created_at='2020-01-01T00:00:00Z';},g=>{g.created_at='not a date';},
    g=>{g.files={other:{content:'invalid'}};},g=>{g.files.extra={content:'extra'};},
    g=>{Object.values(g.files)[0].truncated=true;},g=>{Object.values(g.files)[0].content='copied';}]){
    const {req,challenge,state}=fixture();const proof=await challenge();change(state.gist);
    assert.equal((await req('/auth/gist/verify',{challengeId:proof.challengeId,gistUrl})).statusCode,403);
    assert.deepEqual((await req('/players')).value.items,[]);
  }
  const {req,challenge,state,calls}=fixture();const proof=await challenge();state.now+=600;
  assert.equal((await req('/auth/gist/verify',{challengeId:proof.challengeId,gistUrl})).statusCode,401);
  assert.equal(calls.length,0);
});
test('player profile is public by consent, sessions expire or log out and never authorize private research',async()=>{
  const {req,challenge,state}=fixture();
  const signIn=async()=>{const c=await challenge();return (await req('/auth/gist/verify',{challengeId:c.challengeId,gistUrl})).value;};
  const data=await signIn(),token=data.sessionToken;
  assert.deepEqual((await req('/players')).value,{items:[data.player],nextCursor:null});
  assert.deepEqual((await req('/auth/session',undefined,token)).value,{player:data.player,expiresAt:data.expiresAt});
  assert.equal((await req('/auth/github/register',{},token)).statusCode,403);
  const research=createHandler({store:{},origin,loadKeys:async()=>({viewer,owner})});
  for(const [method,path] of [['GET','/problems'],['GET','/suggestions'],['POST','/suggestions'],['POST','/problems'],['GET','/join/private']]){
    const result=await research({rawPath:path,requestContext:{http:{method}},headers:{authorization:'Bearer '+token}});
    assert.equal(result.statusCode,401);
  }
  assert.deepEqual((await req('/auth/logout',{},token)).value,{ok:true});
  assert.equal((await req('/auth/session',undefined,token)).statusCode,401);
  const again=await signIn();assert.notEqual(again.sessionToken,token);state.now+=7200;
  assert.equal((await req('/auth/session',undefined,again.sessionToken)).statusCode,401);
  assert.equal((await req('/players')).value.items.length,1);
});
test('GitHub registration requires the owner key, pinned GitHub ID and login, and one-time state',async()=>{
  const {req,state,calls}=fixture();
  assert.equal((await req('/auth/github/register',{})).statusCode,401);
  assert.equal((await req('/auth/github/register',{},viewer)).statusCode,403);
  async function begin(){
    const r=await req('/auth/github/register',{},owner);assert.equal(r.statusCode,200);
    const action=new URL(r.value.action);assert.equal(action.origin+action.pathname,'https://github.com/settings/apps/new');
    assert.deepEqual(r.value.manifest.callback_urls,[api+'/auth/github/callback']);assert.equal(r.value.manifest.hook_attributes.active,false);
    assert.deepEqual(r.value.manifest.default_permissions,{});assert.ok(!r.body.includes(owner));
    return action.searchParams.get('state');
  }
  const callback=v=>req('/auth/github/registered',undefined,undefined,{code,state:v});
  assert.equal((await callback('forged')).headers.location,origin+'/#signin?error=setup');assert.equal(calls.length,0);
  for(const wrongOwner of [{...ownerAccount,id:5678},{...ownerAccount,login:'attacker'}]){
    state.registration=wrongOwner;const key=await begin();assert.match((await callback(key)).headers.location,/error=setup/);assert.equal(state.app,null);
  }
  state.registration=ownerAccount;const k=await begin();const c=await callback(k);
  assert.equal(c.statusCode,303);assert.equal(c.headers.location,origin+'/#signin?setup=success');assert.deepEqual(state.app,app);
  assert.match((await callback(k)).headers.location,/error=setup/);assert.equal((await req('/auth/github/register',{},owner)).statusCode,409);
  assert.deepEqual((await req('/auth/status')).value,{oauth:true,gist:true});
  assert.ok(!JSON.stringify(c).includes(app.clientSecret));
});
test('OAuth code exchange uses S256, single-use state, a browser-bound ticket and fresh GitHub identity',async()=>{
  const {req,state,rows,calls}=fixture();
  assert.equal((await req('/auth/github/start',{consent:true})).statusCode,409);
  state.app=app;
  assert.equal((await req('/auth/github/start',{})).statusCode,400);
  const {url,verifier}=(await req('/auth/github/start',{consent:true})).value;
  const u=new URL(url),k=u.searchParams.get('state');
  assert.equal(u.origin,'https://github.com');assert.equal(u.searchParams.get('code_challenge_method'),'S256');
  assert.equal(u.searchParams.get('code_challenge'),hash(verifier));assert.equal(u.searchParams.get('scope'),null);
  assert.equal(u.searchParams.get('redirect_uri'),api+'/auth/github/callback');
  assert.ok(!JSON.stringify([...rows]).includes(verifier));assert.ok(!url.includes(verifier));
  const callback=s=>req('/auth/github/callback',undefined,undefined,{state:s,code});
  assert.match((await callback('invalid')).headers.location,/error=github/);
  const redirected=await callback(k);assert.ok(!redirected.headers.location.includes(code));
  assert.match((await callback(k)).headers.location,/error=github/);
  const ticket=redirected.headers.location.split('ticket=')[1];
  assert.equal((await req('/auth/complete',{ticket,verifier:'z'.repeat(43)})).statusCode,401);assert.equal(calls.length,0);
  const result=await req('/auth/complete',{ticket,verifier});assert.equal(result.statusCode,200);
  assert.equal(calls[0].opts.body.get('code_verifier'),verifier);assert.equal(calls[0].opts.body.get('client_secret'),app.clientSecret);
  assert.equal(calls[1].url,'https://api.github.com/user');assert.equal(result.value.player.login,account.login);
  assert.equal((await req('/auth/complete',{ticket,verifier})).statusCode,401);
  for(const secret of [app.clientSecret,code,'mock-github-provider-token','mock-never-store',account.email]){
    assert.ok(!JSON.stringify([...rows]).includes(secret));assert.ok(!result.body.includes(secret));
  }
});
test('expired tickets, unexpected origins and upstream provider errors return safe responses',async()=>{
  const {req,state,challenge}=fixture();state.app=app;
  const {url,verifier}=(await req('/auth/github/start',{consent:true})).value;
  const r=await req('/auth/github/callback',undefined,undefined,{state:new URL(url).searchParams.get('state'),code});
  state.now+=120;
  assert.equal((await req('/auth/complete',{ticket:r.headers.location.split('ticket=')[1],verifier})).statusCode,401);
  assert.equal((await req('/auth/gist/start',{},null,null,{headers:{origin:'https://unrelated.test'}})).statusCode,403);
  const c=await challenge();state.throw=true;
  const err=await req('/auth/gist/verify',{challengeId:c.challengeId,gistUrl});assert.equal(err.statusCode,503);
  assert.ok(!err.body.includes(owner));assert.ok(!err.body.includes(app.clientSecret));assert.match(err.headers['cache-control'],/no-store/);
});
test('the live sign-in probe rejects a 404 even when the CORS headers look valid',async()=>{
  const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET,OPTIONS,POST',
    'access-control-allow-headers':'authorization,content-type'};
  const seen=[];
  const fake=(status,override={})=>async(url,opts)=>{
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.headers.origin,origin);
    assert.equal(opts.headers.authorization,undefined);
    if(url===api+'/auth/status')return Response.json({oauth:true},{headers});
    assert.equal(opts.method,'OPTIONS');
    seen.push(new URL(url).pathname);
    return new Response(null,{status,headers:{...headers,...override}});
  };
  await assert.rejects(checkSignIn(api,origin,fake(404)),/POST .auth.github.start .*404/);
  await assert.rejects(checkSignIn(api,origin,fake(204,{'access-control-allow-origin':'*'})),/preflight/);
  await assert.rejects(checkSignIn(api,origin,fake(204,{'access-control-allow-headers':'content-type'})),/session/);
  assert.equal(await checkSignIn(api,origin,fake(204)),7);
  assert.ok(seen.includes('/auth/complete'));
});
test('Chrome preflights for GitHub, Gist and session requests stay at API Gateway',()=>{
  const {Resources:r}=buildTemplate();
  const cors=r.Api.Properties.CorsConfiguration;
  assert.deepEqual(cors.AllowOrigins,[{Ref:'SiteOrigin'}]);
  assert.deepEqual([...cors.AllowHeaders].sort(),['authorization','content-type']);
  assert.deepEqual([...cors.AllowMethods].sort(),['GET','OPTIONS','POST']);
  const routes=Object.entries(r).filter(([,v])=>v.Type==='AWS::ApiGatewayV2::Route');
  for(const [name,method] of [['AuthRoute','GET'],['AuthPostRoute','POST']]){
    assert.equal(r[name].Properties.RouteKey,method+' /auth/{proxy+}');
    assert.deepEqual(r[name].Properties.Target,{'Fn::Sub':'integrations/${AuthIntegration}'});
    assert.ok(r.Stage.DependsOn.includes(name));
  }
  for(const [,route] of routes){
    assert.doesNotMatch(route.Properties.RouteKey,/^(ANY |OPTIONS |\$default$)/);
  }
});
test('the deployed sign-in Lambda is isolated, TTL-backed, IAM scoped and uses atomic consume and create-only SSM',async()=>{
  const t=buildTemplate(),r=t.Resources;
  assert.ok(Buffer.byteLength(JSON.stringify(t,null,2))<51200);
  assert.equal(r.PlayersRoute.Properties.RouteKey,'GET /players');
  assert.equal(r.AuthData.Properties.TimeToLiveSpecification.AttributeName,'expiresAt');
  assert.equal(r.Data.DeletionPolicy,'Retain');assert.deepEqual(r.IntakeFunction.Properties.Environment.Variables.DATA_TABLE,{Ref:'Data'});
  const iam=JSON.stringify(r.AuthRole);assert.ok(!iam.includes('"Data"'));assert.ok(!iam.includes('ReaderKeyParameter'));
  assert.match(iam,/ssm:Overwrite/);assert.ok(!iam.includes('"Resource":"*"'));
  const requests=[],sdk={};
  for(const name of ['DeleteItemCommand','PutParameterCommand','GetParameterCommand'])sdk[name]=class{constructor(input){this.input=input;this.name=name;}};
  sdk.SSMClient=sdk.DynamoDBClient=class{async send(cmd){requests.push(cmd);if(cmd.name==='GetParameterCommand'){const e=Error('unset');e.name='ParameterNotFound';throw e;}return {};}};
  const host=createRequire(import.meta.url),ctx={exports:{},Buffer,URL,URLSearchParams,require:k=>k.startsWith('@aws-sdk/')?sdk:host(k)};
  runInNewContext(r.AuthFunction.Properties.Code.ZipFile,ctx);
  const services=ctx.exports.aws({AUTH_TABLE:'auth-only',OAUTH_KEY_PARAM:'/app/credentials'});
  assert.equal(await services.config.read(),null);
  await services.config.create(app);assert.equal(requests[1].input.Type,'SecureString');assert.equal(requests[1].input.Overwrite,false);
  await services.store.take('GIST','test-hash',250);assert.equal(requests[2].input.TableName,'auth-only');
  assert.equal(requests[2].input.ReturnValues,'ALL_OLD');assert.equal(requests[2].input.ConditionExpression,'expiresAt > :now');
});
