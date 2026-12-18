import {hasPendingCredit} from "../web/market-credit.mjs";

// Quotes are computed solely from the public catalogue, GitHub identities and the
// independent review history. A posted price is never read from a contributor.
const day=86400000, clamp=(a,b,x)=>Math.min(b,Math.max(a,x));
export const supplemental={
 recheck:[8,"Independent check of a credited proof"], known:[20,"Reconstruct a known result"],
 atlas:[12,"Verify an Atlas comparison"], layer:[24,"Build a reusable Atlas layer or tool"],
 collection:[6,"Collect and document data"]
};
export const marketId=id=>"proof-"+id.toLowerCase();
export const identity=e=>e.pr?"pr:"+e.pr:"issue:"+e.issue;
export const scope=e=>e.target?"extra:"+e.target.toLowerCase().normalize("NFKC").replace(/[^a-z0-9]+/g,""):e.id;
export function contracts(tasks,proofs) {
 const rows=tasks.map(t=>{
   const proof=proofs.get(t.proofTarget);
   const [kind,base]=proof?["proof",proof.points]:({
    "Module validation":["validation",12],"Documented specification":["research",20],
    "Research frontier":["discovery",48],"Roadmap priority":["research",32],
    "Upstream coordination":["research",24]
   }[t.kind]??["research",20]);
   return {...t,kind,base,statement:proof?.statement||t.statement};
 });
 for(const [id,[base,title]] of Object.entries(supplemental))rows.push({id,kind:id,base,title,area:"Contributions",dependsOn:[],extra:true});
 return rows;
}
export function quoteBook(rows,entries,now,epoch,previous={}) {
 const complete=new Set(entries.filter(x=>x.status==="accepted"&&!x.target).map(x=>x.id));
 const waiting=new Map(), open=rows.filter(r=>!complete.has(r.id));
 for(const row of open)for(const id of new Set(row.dependsOn||[]))waiting.set(id,(waiting.get(id)||0)+1);
 const book={},ranked=[];
 for (const r of rows) {
   const related=entries.filter(e=>e.id===r.id), settled=complete.has(r.id);
   const working=related.filter(e=>e.status==="work"&&!e.draft&&now-Date.parse(e.at)<day&&(!e.until||Date.parse(e.until)>now));
   const pending=related.filter(e=>e.status==="pending"&&!e.draft);
   const competing=new Set([...working,...pending].map(e=>e.userId)).size;
   const recent=related.filter(e=>e.status==="accepted"&&now-Date.parse(e.reviewedAt)<14*day).length;
   const last=Math.max(Date.parse(previous[r.id]?.since||epoch),...related.filter(e=>e.status==="accepted").map(e=>Date.parse(e.reviewedAt)));
   const days=Math.max(0,Math.floor((now-last)/day));
   const waitingFor=waiting.get(r.id)||0, blocked=(r.dependsOn||[]).filter(x=>!complete.has(x)).length;
   const backlog=r.extra? (r.id==="recheck"?entries.filter(e=>e.status==="accepted"&&e.kind==="proof"&&!entries.some(i=>i.status==="accepted"&&i.kind==="recheck"&&i.target?.endsWith(e.head))).length
      :r.id==="atlas"?entries.filter(e=>e.status==="accepted"&&e.kind==="layer").length:0):0;
   const priority=r.priority===1?.25:r.priority===2?.12:0;
   const demand=1+priority+Math.min(.6,.12*(waitingFor+backlog))+Math.min(.45,.025*days);
   const supply=1+.22*competing+.15*Math.min(recent,4);
   const points=settled?0:Math.max(1,Math.round(r.base*clamp(.55,2,demand/supply)));
   const reason=settled?"Completed":(priority?"Priority "+r.priority+" · ":"")+
     (waitingFor+backlog?String(waitingFor+backlog)+" waiting · ":"")+days+" days open · "+competing+" active or in review"+
     (recent?" · "+recent+" recently accepted":"")+(blocked?" · "+blocked+" related prerequisites":"");
   book[r.id]={kind:r.kind,base:r.base,points,reason,since:previous[r.id]?.since||epoch,
     active:competing,waiting:waitingFor+backlog,ready:!blocked&&pending.length===0&&!settled};
   if(!settled&&!r.extra&&!pending.length)ranked.push({id:r.id,score:demand/supply*(blocked?.4:1)*(competing?.6:1)*Math.sqrt(r.base),points});
 }
 ranked.sort((a,b)=>b.score-a.score||b.points-a.points||a.id.localeCompare(b.id));
 ranked.forEach((x,i)=>{book[x.id].rank=i+1});
 const next=ranked[0]?.id??null;
 return {quotes:book,next};
}
export function settle(items,previous,rows,now,epoch){
 const old=new Map(previous.entries.map(e=>[identity(e),e])), existing=new Map(), hashes=new Set();
 const entries=[],byId=new Map(rows.map(r=>[r.id,r]));
 // Accepted evidence is immutable even if an issue is edited or PR closes later.
 for(const e of previous.entries)if(e.status==="accepted"){
   entries.push(e); existing.set(scope(e),e);hashes.add(e.contentHash||e.digest);
 }
 const prior=previous.quotes||{}, fallback=quoteBook(rows,entries,now,epoch,prior).quotes;
 for(const item of items.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||identity(a).localeCompare(identity(b)))){
   const prev=old.get(identity(item));
   if(prev?.status==="accepted")continue;
   const row=byId.get(item.id);
   if(!row)continue;
   const same=prev&&prev.id===item.id&&prev.userId===item.userId&&scope(prev)===scope(item);
   const quoted=same&&!prev.draft&&prev.points>0?prev.points:prior[item.id]?.points>0?prior[item.id].points:fallback[item.id].points;
   const e={...item,points:item.draft||["work","closed"].includes(item.status)?0:quoted};
   if(e.status==="work"||e.status==="closed"||e.draft){entries.push(e);continue;}
   if(existing.has(scope(e))||hashes.has(e.contentHash||e.digest)){e.status="closed";e.points=0;e.reason="Already credited. Duplicate results earn no additional points.";}
   else if(e.status==="accepted"){existing.set(scope(e),e);hashes.add(e.contentHash||e.digest);}
   else if(e.status==="pending"&&same&&prev.digest===e.digest&&prev.status==="revise"&&prev.reviewedAt)Object.assign(e,{status:"revise",reason:prev.reason,reviewedAt:prev.reviewedAt,review:prev.review,reviewRun:prev.reviewRun});
   entries.push(e);
 }
 for(const e of entries)if(hasPendingCredit(e)&&(existing.has(scope(e))||hashes.has(e.contentHash||e.digest))){
   e.status="closed";e.points=0;e.reason="The submitted scope or evidence already earned credit.";
 }
 const asOf=new Date(now).toISOString();
 return {version:1,asOf,epoch,...quoteBook(rows,entries,now,epoch,prior),entries};
}
