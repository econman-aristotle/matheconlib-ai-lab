'use strict';

// Only these two official hosts are used. Request parameters cannot select a host.
const API = 'https://api.census.gov/data';
const TIGER = 'https://tigerweb.geo.census.gov/arcgis/rest/services';
const DEC = '2020/tigerweb', DEC_GROUP='CENSUS2020', DEC_MAP=TIGER+'/Census2020/tigerWMS_Census2020/MapServer';
const measures = {
  POP100:{label:'2020 Census total population',units:'people'},
  HU100:{label:'2020 Census total housing units',units:'housing units'},
  AREALAND:{label:'Land area',units:'square meters'},
  AREAWATER:{label:'Water area',units:'square meters'}
};
const local = {id:DEC,title:'2020 Decennial Census — TIGERweb tract counts and area',year:2020,description:'2020 Census population, housing units, land and water area from the Census Bureau’s TIGERweb service. No Census API key is required.',geographies:['state','county','tract'],geographyKnown:true,sourceUrl:DEC_MAP+'/6'};
const codes = new Set(['-999999999','-888888888','-666666666','-555555555','-333333333','-222222222']);
class Fault extends Error {constructor(status,message){super(message);this.status=status;}}
function fail(status,message){throw new Fault(status,message);}
const text = x=>typeof x==='string'?x:'';
const validId = s=>typeof s==='string'&&s.length<=220&&/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(s)&&!s.includes('..')&&!s.endsWith('/.');
function code(s,what,pattern){if(typeof s!=='string'||!pattern.test(s))fail(400,'Enter a valid '+what+'.');return s;}
function offset(s){if(s===undefined)return 0;code(s,'page offset',/^(?:0|[1-9]\d{0,5})$/);return Number(s);}
const lower=s=>text(s).toLowerCase();
function numeric(raw){
  if(raw===null||raw===undefined||typeof raw==='boolean'||(!['number','string'].includes(typeof raw)))return null;
  const s=String(raw).trim();if(!s||codes.has(s)||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))return null;
  const n=Number(s);return Number.isFinite(n)?n:null;
}
const page=(arr,i,n=60)=>({items:arr.slice(i,i+n),nextOffset:i+n<arr.length?i+n:null,total:arr.length});
function query(base,args){const u=new URL(base);for(const [k,v] of Object.entries(args))u.searchParams.set(k,String(v));return u.href;}
async function readOfficial(url,max=32*1024*1024){
  const u=new URL(url);
  if(u.protocol!=='https:'||!['api.census.gov','tigerweb.geo.census.gov'].includes(u.hostname)||u.port||u.username||u.password)fail(500,'Invalid source configuration.');
  let response;
  try {response=await fetch(u,{headers:{accept:'application/json, application/geo+json'},redirect:'error',signal:AbortSignal.timeout(16000)});}
  catch {fail(502,'The Census Bureau did not respond. Please retry.');}
  if(!response.ok){await response.body?.cancel();if(response.status===404)fail(404,'The Census Bureau does not list this resource.');if([400,204].includes(response.status))fail(422,'The selected Census dataset does not accept this query. Check its required predicates and geography.');fail(502,'The Census Bureau could not complete this request. Please retry.');}
  if(Number(response.headers.get('content-length'))>max){await response.body?.cancel();fail(422,'This Census resource is too large for one request. Narrow your selection to a group.');}
  const reader=response.body?.getReader();if(!reader)fail(422,'No data was returned for this selection.');
  const chunks=[];let size=0;
  try {while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>max){await reader.cancel();fail(422,'This Census resource is too large. Narrow the selection.');}chunks.push(value);}}
  catch(e){if(e instanceof Fault)throw e;fail(502,'The Census Bureau response was interrupted. Please retry.');}
  let data;try{data=JSON.parse(Buffer.concat(chunks,size).toString('utf8'));}catch{fail(502,'The Census Bureau returned an unreadable response.');}
  if(data?.error)fail(502,'TIGERweb could not complete this spatial query. Please retry or change the selection.');
  return data;
}
function createAtlas({read=readOfficial,getKey=async()=>null,now=Date.now}={}){
  const cache=new Map();let held=0;
  async function memo(k,fn,ttl=10*60_000){
    let hit=cache.get(k);
    if(hit&&hit.expires>now()){cache.delete(k);cache.set(k,hit);return hit.value;}
    if(hit){held-=hit.size;cache.delete(k);}
    const value=await fn(),size=Buffer.byteLength(JSON.stringify(value));
    // Keep warm-runtime memory bounded. Values are always official public data.
    if(size<8*1024*1024){
      while(cache.size&&(cache.size>=80||held+size>26*1024*1024)){const first=cache.keys().next().value;held-=cache.get(first).size;cache.delete(first);}
      cache.set(k,{value,size,expires:now()+ttl});held+=size;
    }
    return value;
  }
  async function catalog(){return memo('catalog',async()=>{
    const json=await read(API+'.json');if(!Array.isArray(json.dataset))fail(502,'Census catalog metadata is unavailable.');
    const items=new Map([[DEC,local]]);
    for(const d of json.dataset){
      const endpoint=d.distribution?.map(s=>s.accessURL).find(s=>/^https?:\/\/api\.census\.gov\/data\//.test(s||''));if(!endpoint)continue;
      let u;try{u=new URL(endpoint);}catch{continue;}
      const id=u.pathname.replace(/^\/data\//,'').replace(/\/$/,'');
      if(!validId(id)||u.search||u.hash||items.has(id))continue;
      const year=Number(d.c_vintage);
      items.set(id,{id,title:text(d.title)||id,year:Number.isInteger(year)&&year>0?year:null,description:text(d.description).slice(0,1100),geographies:[],geographyKnown:false,sourceUrl:API+'/'+id+'.html'});
    }
    const priority=d=>d.id===DEC?0:/^\d{4}\/acs\/acs5$/.test(d.id)?1:/^\d{4}\/dec\/(pl|dhc|sf1)$/.test(d.id)?2:3;
    return [...items.values()].sort((a,b)=>priority(a)-priority(b)||(b.year||0)-(a.year||0)||a.id.localeCompare(b.id));
  },60*60_000);}
  async function dataset(id){
    if(!validId(id))fail(400,'Enter a valid Census catalog dataset ID.');
    if(id===DEC)return local;
    const entry=(await catalog()).find(d=>d.id===id);if(!entry)fail(404,'This dataset is absent from the official catalog.');return entry;
  }
  async function levels(d){if(d.id===DEC)return ['state','county','tract'].map((name,i)=>({name,level:['040','050','140'][i],requires:[[],['state'],['state','county']][i],referenceDate:'2020-01-01'}));
    return memo('geo:'+d.id,async()=>{
      let result;try{result=await read(API+'/'+d.id+'/geography.json');}catch(e){if(e.status===404)return [];throw e;}
      return (result.fips||[]).map(g=>({name:text(g.name),level:text(g.geoLevelDisplay),requires:Array.isArray(g.requires)?g.requires:[],referenceDate:text(g.referenceDate)}));
    },60*60_000);
  }
  async function datasets(p){
    const geo=(p.geo||'').toLowerCase(),search=lower(p.q).trim(),year=p.year?code(p.year,'year',/^\d{4}$/):'',i=offset(p.offset);
    if(geo&&!['state','county','tract'].includes(geo))fail(400,'Choose state, county or tract.');
    const all=(await catalog()).filter(d=>(!year||String(d.year)===year)&&(!search||lower(d.id+' '+d.title+' '+d.description).includes(search)));
    if(!geo)return {...page(all,i),sourceUrl:API+'.json'};
    const batch=all.slice(i,i+12),found=[];
    for(let n=0;n<batch.length;n+=6)found.push(...await Promise.all(batch.slice(n,n+6).map(async d=>{
      const lev=await levels(d),names=lev.map(g=>g.name);return names.includes(geo)?{...d,geographies:names,geographyKnown:true}:null;
    })));
    return {items:found.filter(Boolean),nextOffset:i+batch.length<all.length?i+batch.length:null,total:null,examined:batch.length,availableCandidates:all.length,sourceUrl:API+'.json'};
  }
  async function groups(d){if(d.id===DEC)return [{id:DEC_GROUP,label:'Decennial population, housing and area'}];
    return memo('groups:'+d.id,async()=>{const data=await read(API+'/'+d.id+'/groups.json');return (data.groups||[]).filter(g=>g.name).map(g=>({id:String(g.name),label:text(g.description)||String(g.name)})).sort((a,b)=>a.id.localeCompare(b.id));});
  }
  async function variables(d,g){
    if(g)code(g,'group ID',/^[A-Za-z0-9_-]{1,65}$/);
    if(d.id===DEC)return !g||g===DEC_GROUP?Object.entries(measures).map(([id,v])=>({id,label:v.label,concept:'2020 Decennial Census',type:'int',units:v.units})): [];
    const group=g?'/groups/'+g+'.json':'/variables.json';
    return memo('v:'+d.id+group,async()=>{
      const result=await read(API+'/'+d.id+group);return Object.entries(result.variables||{}).map(([id,v])=>({
        id,label:text(v.label)||id,concept:text(v.concept),type:text(v.predicateType),group:text(v.group),units:'See variable definition'
      })).sort((a,b)=>a.id.localeCompare(b.id));
    });
  }
  async function layer(year,name){
    code(String(year),'geometry year',/^(?:19|20)\d{2}$/);
    const service=year==='2020'?DEC_MAP:TIGER+'/TIGERweb/tigerWMS_'+(year==='2010'?'Census':'ACS')+year+'/MapServer';
    if(year==='2020'&&name==='Census Tracts')return {base:DEC_MAP+'/6',vintage:year};
    const layers=await memo('ly:'+service,async()=>{
      let data;try{data=await read(service+'?f=json');}catch(e){if([404,502].includes(e.status))fail(422,'TIGERweb could not provide exact-year boundaries for '+year+'. No other vintage has been substituted.');throw e;}
      return (data.layers||[]).map(x=>({id:x.id,name:x.name}));
    },24*3600_000);
    const l=layers.find(x=>x.name===name&&Number.isInteger(x.id));if(!l)fail(422,'No matching '+name+' layer was found for '+year+'.');
    return {base:service+'/'+l.id,vintage:year};
  }
  async function counties(p){
    const state=code(p.state,'two-digit state FIPS',/^\d{2}$/),year=p.year||'2020';
    return memo('counties:'+year+state,async()=>{
      const l=await layer(year,'Counties'),result=await read(query(l.base+'/query',{where:"STATE='"+state+"'",outFields:'STATE,COUNTY,NAME',returnGeometry:false,orderByFields:'COUNTY',resultRecordCount:500,f:'json'}));
      if(result.exceededTransferLimit)fail(502,'The Census Bureau returned an incomplete list of counties.');
      return {items:(result.features||[]).map(x=>({id:x.attributes.COUNTY,name:x.attributes.NAME,state:x.attributes.STATE})),sourceUrl:l.base,geometryVintage:year};
    });
  }
  async function shapes(state,county,year,i){
    const l=await layer(year,'Census Tracts'),fields='GEOID,NAME,INTPTLAT,INTPTLON'+(year==='2020'?',POP100,HU100,AREALAND,AREAWATER':'');
    // Geometry is generalized to about one thousandth of a degree for display.
    const chunk=40;
    return memo('shape:'+year+state+county+':'+i,async()=>{
      const result=await read(query(l.base+'/query',{where:"STATE='"+state+"' AND COUNTY='"+county+"'",outFields:fields,returnGeometry:true,outSR:4326,
        f:'geojson',orderByFields:'GEOID',maxAllowableOffset:0.0005,geometryPrecision:5,resultOffset:i,resultRecordCount:chunk+1}),12*1024*1024);
      if(result.type!=='FeatureCollection'||!Array.isArray(result.features))fail(502,'TIGERweb returned no usable geographic feature collection.');
      const features=result.features.slice(0,chunk).map(f=>{
        const a=f.properties||{},id=String(a.GEOID||'');
        if(!/^\d{11}$/.test(id)||!id.startsWith(state+county)||!['Polygon','MultiPolygon'].includes(f.geometry?.type))fail(502,'TIGERweb returned an invalid tract feature.');
        return {id,type:'Feature',geometry:f.geometry,properties:{geoid:id,name:text(a.NAME),longitude:numeric(a.INTPTLON),latitude:numeric(a.INTPTLAT)},attributes:a};
      });
      return {features,base:l.base,nextOffset:result.features.length>chunk?i+chunk:result.exceededTransferLimit&&features.length?i+features.length:null};
    });
  }
  async function observations(d,variable,state,county){
    return memo('obs:'+d.id+':'+variable+state+county,async()=>{
      const key=await getKey();if(!key)fail(503,'A server-side Census API key is needed for observations in this dataset. Use the key-free 2020 TIGERweb measures or the available ACS archive.');
      const args={get:variable,for:'tract:*',in:'state:'+state+' county:'+county,key};
      let rows=await read(query(API+'/'+d.id,args),8*1024*1024);
      if(!Array.isArray(rows)||!Array.isArray(rows[0]))fail(422,'No tabular tract observations were returned for this selection.');
      const names=rows[0],ix=names.indexOf(variable),st=names.indexOf('state'),ct=names.indexOf('county'),tr=names.indexOf('tract');
      if(Math.min(ix,st,ct,tr)<0)fail(422,'This variable and dataset did not return a tract column. Check required predicates.');
      const values={};for(const row of rows.slice(1)){
        if(row[st]===state&&row[ct]===county&&/^\d{6}$/.test(row[tr]))values[state+county+row[tr]]=numeric(row[ix]);
      }return values;
    });
  }
  async function tracts(p,geometryOnly=false){
    const state=code(p.state,'two-digit state FIPS',/^\d{2}$/),county=code(p.county,'three-digit county FIPS',/^\d{3}$/),i=offset(p.offset);
    let d,variable,year,values,sourceUrl,source,units;
    if(geometryOnly){year=code(p.year,'boundary year',/^\d{4}$/);source='U.S. Census Bureau TIGERweb';}
    else{
      d=await dataset(p.dataset);variable=code(p.variable,'variable ID',/^[A-Za-z0-9_]{1,90}$/);year=String(d.year||'');
      if(d.id===DEC){if(!Object.hasOwn(measures,variable))fail(400,'Choose a published 2020 TIGERweb measure.');source='U.S. Census Bureau 2020 Decennial Census TIGERweb';sourceUrl=DEC_MAP+'/6';units=measures[variable].units;}
      else{
        const tract=(await levels(d)).find(g=>g.name==='tract'&&g.requires.includes('state')&&g.requires.includes('county'));
        if(!tract)fail(422,'This Census dataset does not advertise a county-scoped tract geography.');
        // Some time-series/economic products use reference dates different from catalog vintage.
        const ref=/^(\d{4})(?:-|$)/.exec(tract.referenceDate||'');if(ref)year=ref[1];
        if(!/^\d{4}$/.test(year))fail(422,'The dataset does not identify a geometry vintage.');
        values=await observations(d,variable,state,county);
        source='U.S. Census Bureau Data API';sourceUrl=API+'/'+d.id+'.html';units='See variable definition';
      }
    }
    const shape=await shapes(state,county,year,i);
    const features=shape.features.map(({attributes,...f})=>({...f,properties:{...f.properties,
      value:geometryOnly?null:d.id===DEC?numeric(attributes[variable]):values[f.id]??null}}));
    const metadata={source,sourceUrl:sourceUrl||shape.base,geometrySourceUrl:shape.base,geometryVintage:year,units:units||'',variable:variable||null,dataset:d?.id||null,state,county,
      coordinateSystem:'EPSG:4326',geometryNote:'Exact-year TIGERweb boundaries generalized for map display. Internal points come from TIGERweb.',missingNote:'Null means missing, suppressed, nonnumeric, or absent for this GEOID.'};
    const response={type:'FeatureCollection',features,nextOffset:shape.nextOffset,metadata};
    if(Buffer.byteLength(JSON.stringify(response))>4_800_000)fail(422,'The tract shapes exceed the display response limit for this area.');
    return response;
  }
  return async function execute(path,p={}){
    if(Object.values(p).some(x=>typeof x!=='string'||x.length>350))fail(400,'Invalid or oversized query parameter.');
    if(path==='/datasets')return datasets(p);
    if(path==='/counties')return counties(p);
    if(path==='/tracts'||path==='/geometry')return tracts(p,path==='/geometry');
    if(['/geographies','/groups','/variables'].includes(path)){
      const d=await dataset(p.dataset);
      if(path==='/geographies')return {items:await levels(d),dataset:d.id,sourceUrl:d.id===DEC?DEC_MAP+'/6':API+'/'+d.id+'/geography.json'};
      const items=path==='/groups'?await groups(d):await variables(d,p.group);
      const q=lower(p.q);return {...page(items.filter(x=>!q||lower(x.id+' '+x.label+' '+(x.concept||'')).includes(q)),offset(p.offset)),dataset:d.id};
    }
    fail(404,'Unknown Census data route.');
  };
}
function httpHandler(execute){return async event=>{
  let status=200,result;
  try{
    if(event.requestContext?.http?.method!=='GET')fail(405,'Only read requests are available.');
    result=await execute(event.rawPath,event.queryStringParameters||{});
  }catch(e){status=e instanceof Fault?e.status:502;result={error:e instanceof Fault?e.message:'The Census service is temporarily unavailable.'};}
  return {statusCode:status,headers:{'content-type':'application/json; charset=utf-8','cache-control':status===200?'public, max-age=300':'no-store','x-content-type-options':'nosniff'},body:JSON.stringify(result)};
};}
let secret,expires=0,client,handler;
async function serverKey(){
  if(Date.now()<expires)return secret;
  const {SSMClient,GetParameterCommand}=require('@aws-sdk/client-ssm');client||=new SSMClient({});
  try{
    const response=await client.send(new GetParameterCommand({Name:process.env.CENSUS_KEY_PARAM,WithDecryption:true}));
    secret=response.Parameter?.Type==='SecureString'?response.Parameter.Value:null;
  }catch(e){if(e.name!=='ParameterNotFound')fail(503,'Server Census key is unavailable. Contact the site owner.');secret=null;}
  expires=Date.now()+60000;return secret;
}
exports.handler=e=>(handler||=httpHandler(createAtlas({getKey:serverKey})))(e);
Object.assign(exports,{createAtlas,httpHandler,readOfficial,numeric,Fault});
