import test from 'node:test';
import assert from 'node:assert/strict';
import census from '../infra/census/handler.cjs';
import {buildTemplate} from '../infra/census/build.mjs';
const {createAtlas,httpHandler,Fault,numeric}=census;
const API='https://api.census.gov/data';
const AC='2024/acs/acs5',DEC='2020/tigerweb';
const catalog=[['2021/demo','Demo state-only survey'],[AC,'ACS five-year survey'],['timeseries/demo','Time series dataset']].map(([id,title])=>({
  title,c_vintage:/^\d/.test(id)?Number(id.slice(0,4)):undefined,distribution:[{accessURL:API+'/'+id}],description:'Test catalog record.'
}));
const tractId=n=>'54039'+String(n).padStart(6,'0');
function feature(n){
  return {type:'Feature',geometry:{type:'Polygon',coordinates:[[[-81.1,38],[-81,38],[-81,38.1],[-81.1,38]]]},
    properties:{GEOID:tractId(n),NAME:'Census Tract '+n,POP100:120+n,HU100:44,AREALAND:1234,AREAWATER:1,INTPTLAT:'+38.103',INTPTLON:'-081.001'}};
}
function mock({key=null,custom,now}={}){
  const calls=[];
  async function read(input){
    const u=new URL(input);calls.push(u);if(custom){const v=await custom(u);if(v!==undefined)return v;}
    if(input===API+'.json')return {dataset:catalog};
    if(u.pathname.endsWith('/geography.json'))return {fips:[{name:'state',geoLevelDisplay:'040'},...(u.pathname.includes('/acs/')?[{name:'tract',geoLevelDisplay:'140',requires:['state','county'],referenceDate:'2024-01-01'}]:[])]};
    if(u.pathname.endsWith('/groups.json'))return {groups:[{name:'B01003',description:'Total population'},{name:'B25001',description:'Housing units'}]};
    if(u.pathname.endsWith('/groups/B01003.json')||u.pathname.endsWith('/variables.json'))return {variables:{B01003_001E:{label:'Estimate!!Total',concept:'Total population',predicateType:'int',group:'B01003'}}};
    if(u.pathname.includes('/MapServer')&&!u.pathname.endsWith('query'))return {layers:[{id:8,name:'Census Tracts'},{id:76,name:'Counties'}]};
    if(u.pathname.endsWith('/76/query'))return {features:[{attributes:{STATE:'54',COUNTY:'039',NAME:'Kanawha County'}}]};
    if(u.pathname.endsWith('/query')){const i=Number(u.searchParams.get('resultOffset'));return {type:'FeatureCollection',features:Array.from({length:Math.min(41,46-i)},(_,n)=>feature(i+n+1))};}
    if(u.pathname.endsWith('/acs/acs5'))return [['B01003_001E','state','county','tract'],['210','54','039','000001'],['-666666666','54','039','000002']];
    throw Error('Unexpected test fixture URL');
  }
  return {run:createAtlas({read,getKey:async()=>key,...(now?{now}:{})}),calls};
}
test('catalog preserves datasets of all vintages and filters supported geographies using official metadata',async()=>{
  const {run,calls}=mock();
  const all=await run('/datasets');assert.equal(all.total,4);assert.ok(all.items.find(x=>x.id==='timeseries/demo'));
  const filtered=await run('/datasets',{geo:'tract',year:'2024',q:'ACS'});
  assert.deepEqual(filtered.items.map(x=>x.id),[AC]);assert.equal(filtered.total,null);assert.equal(filtered.nextOffset,null);
  assert.deepEqual(filtered.items[0].geographies,['state','tract']);assert.equal(filtered.items[0].geographyKnown,true);
  const stateOnly=await run('/datasets',{geo:'tract',year:'2021'});assert.equal(stateOnly.items.length,0);
  const levels=await run('/geographies',{dataset:AC});assert.equal(levels.items[1].referenceDate,'2024-01-01');
  assert.equal(calls.filter(x=>x.href===API+'.json').length,1);
  await assert.rejects(run('/datasets',{geo:'nonsense'}),{status:400});
});
test('group and variable discovery are searchable, paginated and available without an observation key',async()=>{
  const {run}=mock();
  const groups=await run('/groups',{dataset:AC,q:'housing'});assert.deepEqual(groups.items,[{id:'B25001',label:'Housing units'}]);
  const vars=await run('/variables',{dataset:AC,group:'B01003',q:'population'});assert.equal(vars.items[0].type,'int');
  assert.equal((await run('/variables',{dataset:DEC,group:'CENSUS2020'})).items.length,4);
  assert.equal((await run('/variables',{dataset:DEC,q:'land'})).items[0].units,'square meters');
  assert.equal((await run('/variables',{dataset:DEC,offset:'9'})).items.length,0);
});
test('key-free 2020 tract features include official data, internal points, source and complete nonoverlapping pages',async()=>{
  const {run,calls}=mock();const params={dataset:DEC,state:'54',county:'039',variable:'POP100'};
  const first=await run('/tracts',params);assert.equal(first.features.length,40);assert.equal(first.nextOffset,40);
  const f=first.features[0];assert.deepEqual(f.properties,{geoid:tractId(1),name:'Census Tract 1',value:121,longitude:-81.001,latitude:38.103});assert.equal(f.id,tractId(1));assert.equal(f.properties.POP100,undefined);
  assert.equal(first.metadata.geometryVintage,'2020');assert.equal(first.metadata.units,'people');
  const second=await run('/tracts',{...params,offset:'40'});assert.equal(second.features.length,6);assert.equal(second.nextOffset,null);
  assert.equal(new Set([...first.features,...second.features].map(x=>x.id)).size,46);
  assert.equal(calls[0].searchParams.get('outSR'),'4326');assert.equal(calls[0].searchParams.get('orderByFields'),'GEOID');
  assert.equal(calls[0].searchParams.get('where'),"STATE='54' AND COUNTY='039'");
  assert.equal((await run('/tracts',{...params,variable:'HU100'})).features[0].properties.value,44);
  assert.equal(calls.length,2);
});
test('keyless geometry and county lookup select the exact vintage and never substitute a different map',async()=>{
  const {run,calls}=mock();
  const geom=await run('/geometry',{year:'2024',state:'54',county:'039'});
  assert.match(geom.metadata.geometrySourceUrl,/ACS2024\/MapServer\/8$/);assert.equal(geom.features[0].properties.value,null);
  const county=await run('/counties',{state:'54',year:'2024'});assert.deepEqual(county.items,[{id:'039',name:'Kanawha County',state:'54'}]);
  assert.ok(calls.every(u=>u.hostname==='tigerweb.geo.census.gov'));
  const missing=mock({custom:u=>u.pathname.includes('ACS2007')?Promise.reject(new Fault(404,'missing')):undefined});
  await assert.rejects(missing.run('/geometry',{year:'2007',state:'54',county:'039'}),{status:422});
  assert.ok(missing.calls.every(u=>u.pathname.includes('ACS2007')));
});
test('keyed API joins by full GEOID, preserves missing data and never includes the Census key in output',async()=>{
  const key='synthetic-test-token',p={dataset:AC,variable:'B01003_001E',state:'54',county:'039'};
  const unavailable=mock();await assert.rejects(unavailable.run('/tracts',p),{status:503});
  const {run,calls}=mock({key});const result=await run('/tracts',p);
  assert.equal(result.features[0].properties.value,210);assert.equal(result.features[1].properties.value,null);assert.equal(result.features[2].properties.value,null);
  assert.ok(!JSON.stringify(result).includes(key));const obs=calls.find(u=>u.searchParams.has('key'));assert.equal(obs.hostname,'api.census.gov');
  assert.equal(obs.searchParams.get('in'),'state:54 county:039');
  assert.equal(result.metadata.units,'See variable definition');
  for(const v of [null,'',undefined,'-999999999','-888888888','-666666666','-555555555','-333333333','-222222222','(X)','1x',false])assert.equal(numeric(v),null);
  assert.equal(numeric('-1'),-1);assert.equal(numeric(0),0);
});
test('rejects invalid inputs and arbitrary proxy destinations without making a network call',async()=>{
  const {run,calls}=mock();
  for(const q of [{dataset:'https://untrusted.example'},{dataset:'2024/../../other'},{dataset:'2024/%2f%2funtrusted'}])await assert.rejects(run('/groups',q),{status:400});
  await assert.rejects(run('/tracts',{state:"54' OR 1=1",county:'039',dataset:DEC,variable:'POP100'}),{status:400});
  await assert.rejects(run('/tracts',{state:'54',county:'039',dataset:DEC,variable:'*'}),{status:400});
  await assert.rejects(run('/datasets',{offset:'-1'}),{status:400});await assert.rejects(run('/geometry',{state:'54',county:'039',year:'2024/foo'}),{status:400});
  assert.equal(calls.length,0);
  await assert.rejects(census.readOfficial('https://untrusted.example/'),{status:500});
  await assert.rejects(census.readOfficial('https://user:pass@api.census.gov/'),{status:500});
});
test('handler and template are read-only with bounded throttling and isolated role',async()=>{
  const r=httpHandler(async()=>{throw Error('Sensitive upstream request details');});
  const method=await r({requestContext:{http:{method:'POST'}},rawPath:'/tracts'});assert.equal(method.statusCode,405);
  const fail=await r({requestContext:{http:{method:'GET'}},rawPath:'/tracts'});assert.equal(fail.statusCode,502);assert.ok(!fail.body.includes('Sensitive'));
  const t=buildTemplate(),resources=t.Resources;
  assert.ok(Buffer.byteLength(JSON.stringify(t,null,2))<51200);assert.ok(t.Outputs.ApiUrl);
  assert.deepEqual(Object.values(resources).filter(x=>x.Type==='AWS::ApiGatewayV2::Route').map(x=>x.Properties.RouteKey).sort(),
    ['GET /counties','GET /datasets','GET /geographies','GET /geometry','GET /groups','GET /tracts','GET /variables']);
  assert.equal(resources.Stage.Properties.DefaultRouteSettings.ThrottlingRateLimit,4);
  assert.deepEqual(resources.Api.Properties.CorsConfiguration.AllowOrigins,[{Ref:'SiteOrigin'}]);
  const policies=JSON.stringify(resources.Role.Properties.Policies);
  assert.ok(!policies.includes('dynamodb'));assert.ok(!policies.includes('econsolve/intake'));assert.match(policies,/CensusKeyParameter/);
});
