'use strict';
const {randomBytes,createHash,timingSafeEqual}=require('node:crypto');
const serial=()=>randomBytes(32).toString('base64url');
const hash=s=>createHash('sha256').update(s).digest('base64url');
const same=(a,b)=>timingSafeEqual(Buffer.from(hash(a)),Buffer.from(hash(b)));
const opaque=/^[\w-]{43}$/;
const loginPattern=/^(?!.*--)[A-Z0-9](?:[A-Z0-9-]{0,37}[A-Z0-9])?$/i;
const gistFile='econsolve-verification.txt';
const sessionPattern=/^es1_[A-Za-z0-9_-]{43}$/;
const iso=seconds=>new Date(seconds*1000).toISOString();
const safeHeaders={'cache-control':'private, no-store','referrer-policy':'no-referrer','x-content-type-options':'nosniff'};
const json=(statusCode,obj)=>({statusCode,headers:{...safeHeaders,'content-type':'application/json; charset=utf-8'},body:JSON.stringify(obj)});
const player=login=>({login,profileUrl:'https://github.com/'+login});
class AuthError extends Error {constructor(status,message){super(message);this.status=status;}}
function fail(status,message){throw new AuthError(status,message);}
function valid(s,re){return typeof s==='string'&&re.test(s);}
function readBody(event,headers){
  if(!event.body)return {};
  if(typeof event.body!=='string'||event.body.length>6000)fail(413,'Request too large.');
  if(!/^application\/json(?:\s*;|$)/i.test(headers['content-type']||''))fail(415,'Use application/json.');
  let value;
  try{value=JSON.parse(event.isBase64Encoded?Buffer.from(event.body,'base64').toString('utf8'):event.body);}
  catch{fail(400,'Invalid JSON.');}
  if(!value||typeof value!=='object'||Array.isArray(value))fail(400,'Expected a JSON object.');
  return value;
}
function identity(profile){
  if(!Number.isSafeInteger(profile?.id)||profile.id<=0||!valid(profile.login,loginPattern)||profile.type!=='User')fail(403,'A personal GitHub account is required.');
  return {id:String(profile.id),login:profile.login};
}
async function github(url,opts={}){
  // All caller paths are constant or validated hex IDs / one-use GitHub codes.
  const u=new URL(url);
  if(!['https://api.github.com','https://github.com'].includes(u.origin))throw Error('Invalid GitHub origin');
  const res=await fetch(u,{...opts,headers:{'user-agent':'EconSolve-signin','accept':'application/json',...opts.headers},
    redirect:'error',signal:AbortSignal.timeout(7500)});
  if(!res.ok){
    await res.body?.cancel();
    if(res.status===404)fail(404,'GitHub could not find that Gist. Check its link and try again.');
    if([403,429].includes(res.status))fail(429,'GitHub is limiting requests. Please try again later.');
    fail(502,'GitHub could not verify this request. Please try again.');
  }
  const reader=res.body.getReader(),parts=[];let bytes=0;
  for(;;){const {done,value}=await reader.read();if(done)break;
    bytes+=value.length;if(bytes>180000){await reader.cancel();fail(400,'Use a new Gist with just the verification file.');}parts.push(value);}
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

function createAuth({store,config,origin,api,ownerLogin,ownerId,remote=github,clock=()=>Math.floor(Date.now()/1000)}){
  const callback=api+'/auth/github/callback';
  const redirect=s=>({statusCode:303,headers:{...safeHeaders,location:origin+'/#signin?'+s},body:''});
  async function put(kind,secret,record){
    await store.put(kind,hash(secret),record,true);
  }
  async function active(kind,secret){
    if(!valid(secret,opaque))fail(401,'This verification is invalid or has expired.');
    const data=await store.get(kind,hash(secret));
    if(!data||data.expiresAt<=clock())fail(401,'This verification is invalid or has expired.');
    return data;
  }
  async function consume(kind,secret){
    if(!valid(secret,opaque))fail(401,'Invalid verification request.');
    const record=await store.take(kind,hash(secret),clock());
    if(!record)fail(401,'This verification has expired or was already used.');
    return record;
  }
  async function startSession(user){
    const token='es1_'+serial(),expiresAt=clock()+7200;
    await store.put('PLAYER',user.id,{login:user.login},false);
    await put('SESSION',token,{...user,expiresAt});
    return json(200,{sessionToken:token,expiresAt:iso(expiresAt),player:player(user.login)});
  }
  async function oauthReturn(params,setup){
    const {state,code}=params;
    if(!valid(code,/^[A-Za-z0-9_.-]{8,256}$/))throw Error('Missing code');
    const flow=await consume(setup?'SETUP':'OAUTH',state);
    if(setup){
      const response=await remote('https://api.github.com/app-manifests/'+code+'/conversions',{method:'POST'});
      const owner=identity(response.owner);
      if(owner.id!==String(ownerId)||owner.login.toLowerCase()!==ownerLogin.toLowerCase()||
        !valid(response.client_id,/^[a-zA-Z0-9_.-]{8,128}$/)||!valid(response.client_secret,/^[a-zA-Z0-9_.-]{20,256}$/))throw Error('Invalid App registration');
      // The unused app private key, webhook secret and other response fields are discarded.
      await config.create({clientId:response.client_id,clientSecret:response.client_secret});
      return redirect('setup=success');
    }
    // The authorization code cannot be exchanged without the original tab's
    // PKCE verifier. Only an opaque single-use ticket crosses the fragment.
    const ticket=serial();
    await put('TICKET',ticket,{code,binding:flow.binding,expiresAt:Math.min(clock()+120,flow.expiresAt)});
    return redirect('ticket='+ticket);
  }
  return async function handle(event){
    const path=event.rawPath,method=event.requestContext?.http?.method;
    if(method==='GET'&&(path==='/auth/github/callback'||path==='/auth/github/registered')){
      const setup=path.endsWith('registered');
      try{return await oauthReturn(event.queryStringParameters||{},setup);}
      catch{return redirect('error='+(setup?'setup':'github'));}
    }
    try{
      const headers=Object.fromEntries(Object.entries(event.headers||{}).map(([k,v])=>[k.toLowerCase(),v]));
      if(headers.origin&&headers.origin!==origin)fail(403,'Origin is not allowed.');
      const bearer=/^Bearer ([^\s,]{1,512})$/i.exec(headers.authorization||'')?.[1];
      const input=method==='POST'?readBody(event,headers):{};
      const route=method+' '+path;
      if(route==='GET /auth/status')return json(200,{oauth:!!(await config.read()),gist:true});
      if(route==='GET /players'){
        const cursor=event.queryStringParameters?.cursor;
        if(cursor!==undefined&&!valid(cursor,/^\d{1,20}$/))fail(400,'Invalid player cursor.');
        const list=await store.players(cursor);
        return json(200,{items:list.items.filter(x=>valid(x.login,loginPattern)).map(x=>player(x.login)),nextCursor:list.last||null});
      }
      if(route==='POST /auth/github/register'){
        if(!bearer)fail(401,'Owner key required.');
        const owner=await config.owner();
        if(typeof owner!=='string'||owner.length<24||!same(owner,bearer))fail(403,'Owner key required.');
        if(await config.read())fail(409,'GitHub sign-in is already configured.');
        const state=serial();await put('SETUP',state,{expiresAt:clock()+600});
        const manifest={name:'EconSolve Login '+serial().slice(0,6),url:origin+'/',public:true,
          redirect_url:api+'/auth/github/registered',callback_urls:[callback],
          description:'Sign in to EconSolve using your public GitHub username.',
          hook_attributes:{active:false,url:api+'/auth/github/unused-hook'},default_permissions:{},default_events:[],request_oauth_on_install:false};
        return json(200,{action:'https://github.com/settings/apps/new?state='+state,manifest});
      }
      if(route==='POST /auth/github/start'||route==='POST /auth/gist/start'){
        if(input.consent!==true)fail(400,'Confirm that your GitHub username will appear on the public leaderboard.');
      }
      if(route==='POST /auth/github/start'){
        const app=await config.read();if(!app)fail(409,'GitHub OAuth is not configured. Use Gist verification.');
        const state=serial(),verifier=serial(),binding=hash(verifier);
        await put('OAUTH',state,{binding,expiresAt:clock()+600});
        const url=new URL('https://github.com/login/oauth/authorize');
        url.search=new URLSearchParams({client_id:app.clientId,redirect_uri:callback,state,code_challenge:binding,code_challenge_method:'S256'}).toString();
        return json(200,{url:url.href,verifier});
      }
      if(route==='POST /auth/complete'){
        const {ticket,verifier}=input;
        const pending=await active('TICKET',ticket);
        if(!valid(verifier,opaque)||!same(pending.binding,hash(verifier)))fail(401,'Complete sign-in in the tab that started it.');
        const app=await config.read();if(!app)fail(409,'GitHub OAuth is unavailable.');
        const flow=await consume('TICKET',ticket);
        const body=new URLSearchParams({client_id:app.clientId,client_secret:app.clientSecret,code:flow.code,redirect_uri:callback,code_verifier:verifier});
        const response=await remote('https://github.com/login/oauth/access_token',{method:'POST',body,headers:{'content-type':'application/x-www-form-urlencoded'}});
        if(!valid(response.access_token,/^[a-zA-Z0-9_.-]{12,512}$/))fail(401,'GitHub did not authorize this sign-in. Please try again.');
        const profile=await remote('https://api.github.com/user',{headers:{authorization:'Bearer '+response.access_token}});
        return await startSession(identity(profile));
      }
      if(route==='POST /auth/gist/start'){
        if(!valid(input.login,loginPattern))fail(400,'Enter a valid GitHub username.');
        const login=input.login.toLowerCase(),challengeId=serial(),proof='EconSolve verification for @'+login+': '+serial();
        const issuedAt=clock(),expiresAt=issuedAt+600;
        await put('GIST',challengeId,{login,binding:hash(proof),issuedAt,expiresAt});
        return json(200,{challengeId,proof,filename:gistFile,expiresAt:iso(expiresAt)});
      }
      if(route==='POST /auth/gist/verify'){
        const {challengeId,gistUrl}=input,proof=await active('GIST',challengeId);
        const m=typeof gistUrl==='string'&&/^https:\/\/gist\.github\.com\/([a-z\d-]{1,39})\/([a-f\d]{20,64})\/?$/i.exec(gistUrl);
        if(!m||m[1].toLowerCase()!==proof.login)fail(400,'Use the full GitHub Gist URL for this account.');
        const id=m[2].toLowerCase(),gist=await remote('https://api.github.com/gists/'+id);
        const user=identity(gist.owner),body=gist.files?.[gistFile],created=Date.parse(gist.created_at)/1000;
        if(gist.id!==id||user.login.toLowerCase()!==proof.login||!Number.isFinite(created)||created<proof.issuedAt||created>clock()+1||
          !body||Object.keys(gist.files).length!==1||body.truncated||typeof body.content!=='string'||!same(hash(body.content.trim()),proof.binding))
          fail(403,'Create a new Gist under the specified account with only the exact verification file and text.');
        await consume('GIST',challengeId);
        return await startSession(user);
      }
      if(route==='GET /auth/session'||route==='POST /auth/logout'){
        if(!valid(bearer,sessionPattern))fail(401,'Sign in to continue.');
        const data=method==='GET'?await store.get('SESSION',hash(bearer)):await store.take('SESSION',hash(bearer),clock());
        if(!data||data.expiresAt<=clock())fail(401,'Your session has expired. Please sign in again.');
        return json(200,method==='GET'?{player:player(data.login),expiresAt:iso(data.expiresAt)}:{ok:true});
      }
      fail(404,'Unknown sign-in route.');
    }catch(e){
      return e instanceof AuthError?json(e.status,{error:e.message}):json(503,{error:'Sign-in temporarily unavailable. Please try again.'});
    }
  };
}

function aws(env){
  const {DynamoDBClient,PutItemCommand,GetItemCommand,DeleteItemCommand,QueryCommand}=require('@aws-sdk/client-dynamodb');
  const {SSMClient,GetParameterCommand,PutParameterCommand}=require('@aws-sdk/client-ssm');
  const db=new DynamoDBClient({}),ssm=new SSMClient({}),TableName=env.AUTH_TABLE;
  const key=(pk,sk)=>({pk:{S:pk},sk:{S:sk}});
  const data=attrs=>attrs&&JSON.parse(attrs.payload.S);
  async function read(Name,optional=false){
    try{
      const {Parameter:p}=await ssm.send(new GetParameterCommand({Name,WithDecryption:true}));
      if(p?.Type!=='SecureString'||!p.Value)throw Error('Invalid configuration');return p.Value;
    }catch(e){if(optional&&e.name==='ParameterNotFound')return null;throw e;}
  }
  return {origin:env.SITE_ORIGIN,api:env.AUTH_API,ownerLogin:env.GH_OWNER,ownerId:env.GH_OWNER_ID,
    store:{
      async put(pk,sk,payload,unique){
        const Item={...key(pk,sk),payload:{S:JSON.stringify(payload)}};
        if(payload.expiresAt)Item.expiresAt={N:String(payload.expiresAt)};
        await db.send(new PutItemCommand({TableName,Item,...(unique?{ConditionExpression:'attribute_not_exists(pk)'}:{})}));
      },
      async get(pk,sk){return data((await db.send(new GetItemCommand({TableName,Key:key(pk,sk),ConsistentRead:true}))).Item);},
      async take(pk,sk,now){
        try{return data((await db.send(new DeleteItemCommand({TableName,Key:key(pk,sk),ConditionExpression:'expiresAt > :now',
          ExpressionAttributeValues:{':now':{N:String(now)}},ReturnValues:'ALL_OLD'}))).Attributes);}
        catch(e){if(e.name==='ConditionalCheckFailedException')return null;throw e;}
      },
      async players(cursor){
        const page=await db.send(new QueryCommand({TableName,KeyConditionExpression:'pk = :p',ExpressionAttributeValues:{':p':{S:'PLAYER'}},
          Limit:100,ConsistentRead:true,...(cursor?{ExclusiveStartKey:key('PLAYER',cursor)}:{})}));
        return {items:(page.Items||[]).map(data),last:page.LastEvaluatedKey?.sk?.S};
      }
    },
    config:{
      owner:()=>read(env.OWNER_KEY_PARAM),
      async read(){
        const stored=await read(env.OAUTH_KEY_PARAM,true);if(!stored)return null;
        const app=JSON.parse(stored);if(!app.clientId||!app.clientSecret)throw Error('Invalid application');return app;
      },
      async create(value){
        // Initial registration is create-only, even across concurrent browser tabs.
        await ssm.send(new PutParameterCommand({Name:env.OAUTH_KEY_PARAM,Type:'SecureString',Value:JSON.stringify(value),Overwrite:false}));
      }
    }
  };
}
let active;
exports.handler=event=>(active||=createAuth(aws(process.env)))(event);
exports.createAuth=createAuth;
exports.aws=aws;
