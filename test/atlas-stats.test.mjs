import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSpatial, analyzeSpatialRegression, representativePoint } from "../web/atlas-stats.mjs";

const tract = (id, value, longitude, latitude = 0, extra = {}) => ({
  type:"Feature", id, properties:{value,longitude,latitude,...extra}, geometry:null
});
const pairData = [tract("a",0,0),tract("b",0,.1),tract("c",1,10),tract("d",1,10.2)];
const close = (a, b, tolerance=1e-11) => assert.ok(Math.abs(a-b)<tolerance, a+" differs from "+b);

test("clustered pairs have I=1, high-low pairs have I=-1, row lags stay in original units", () => {
  const options = {k:1, permutations:0};
  const clustered = analyzeSpatial(pairData, options);
  assert.equal(clustered.moranI,1); close(clustered.expectedI,-1/3); assert.equal(clustered.pValue,null);
  assert.deepEqual(clustered.rows.map(r=>[r.id, r.lag, r.neighbors]),[
    ["a",0,["b"]],["b",0,["a"]],["c",1,["d"]],["d",1,["c"]]]);
  const anti = analyzeSpatial(pairData,{...options,value:f=>({a:0,b:1,c:0,d:1})[f.id]});
  assert.equal(anti.moranI,-1);
  assert.equal(anti.rows[0].lag,1); assert.equal(anti.rows[0].z,-1); assert.equal(anti.rows[0].lagZ,1);
});
test("directed row weights agree with the explicit matrix formula, including asymmetric links",() => {
  const f=[tract("a",1,0),tract("b",2,1),tract("c",4,3),tract("d",7,10)];
  const r=analyzeSpatial(f,{k:1,permutations:0});
  // Neighbors are b, a, b, c. The last two links are not reciprocal.
  const z=[-2.5,-1.5,.5,3.5], lag=[-1.5,-2.5,-1.5,.5];
  close(r.moranI,z.reduce((s,x,i)=>s+x*lag[i],0)/z.reduce((s,x)=>s+x*x,0));
  assert.deepEqual(r.rows.map(x=>x.lag),[2,1,2,4]);
});
test("permutation results match the exact small-sample null within Monte Carlo error and include ties",()=>{
  const r=analyzeSpatial(pairData,{k:1,permutations:999,seed:0});
  // Of the 6 assignments of the two high observations, 2 have I=1,
  // and 4 have I=-1. Only I=1 is at least 4/3 away from E[I].
  close(r.pValue,1/3,.05);
  assert.equal(r.pValue*1000,Math.round(r.pValue*1000));
  const repeated=analyzeSpatial([...pairData].reverse(),{k:1,permutations:999,seed:0});
  assert.deepEqual(repeated,r);
  const complete=analyzeSpatial(pairData,{k:16,seed:11,permutations:19});
  assert.equal(complete.k,3); close(complete.moranI,-1/3); assert.equal(complete.pValue,1);
});
test("undefined observations and duplicated GEOIDs are removed before neighbor selection",()=>{
  const f=[...pairData,tract("null",null,1),tract("blank","",1),tract("neg",-2,25),
    tract("bad",3,190),tract("dup",6,2),tract("dup",5,3),tract("",5,2),tract("na",NaN,1)];
  const r=analyzeSpatial(f,{k:3,permutations:0});
  assert.equal(r.excluded,7); assert.equal(r.n,5); assert.ok(r.rows.some(x=>x.value===0));
  assert.ok(r.rows.some(x=>x.value===-2));
  for (const row of r.rows) {
    assert.equal(row.neighbors.length,3); assert.ok(!row.neighbors.includes(row.id));
    assert.ok(row.neighbors.every(n=>r.rows.some(x=>x.id===n)));
  }
});
test("small samples, constant metrics and isolated tracts have explicit behavior",()=>{
  for (const f of [[],[tract("one",0,0)],[tract("a",1,0),tract("b",2,20)]]) {
    const r=analyzeSpatial(f); assert.equal(r.moranI,null); assert.equal(r.pValue,null); assert.ok(r.reason);
    if (r.n===1) assert.equal(r.rows[0].lag,null);
  }
  const c=analyzeSpatial(pairData,{value:()=>2});
  assert.ok(c.reason); assert.equal(c.moranI,null); assert.equal(c.pValue,null);
  assert.ok(c.rows.every(row=>row.lag===2 && row.z===null));
  const islands=analyzeSpatial([tract("west",2,179.9),tract("east",3,-179),tract("inland",1,140)],{k:1});
  assert.deepEqual(islands.rows.find(x=>x.id==="west").neighbors,["east"]);
  assert.ok(islands.rows.every(r=>r.neighbors.length===1));
});
test("coincident locations break distance ties by GEOID and keep the diagonal empty",()=>{
  const r=analyzeSpatial(["c","a","d","b"].map((id,i)=>tract(id,i,0)), {k:2,permutations:0});
  assert.deepEqual(r.rows.map(r=>[r.id,r.neighbors]),[["a",["b","c"]],["b",["a","c"]],["c",["a","b"]],["d",["a","b"]]]);
});
test("prefer Census internal points, then use geometry, including antimeridian multipolygons",()=>{
  const box=(x1,x2,y1,y2)=>[[[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]]];
  const geometry={type:"MultiPolygon",coordinates:[box(5,5.1,0,1),box(179,-179,-1,1)]};
  assert.deepEqual(representativePoint({properties:{INTPTLON:"-079.300",INTPTLAT:"+38.5"},geometry}),[-79.3,38.5]);
  const p=representativePoint({geometry}); close(Math.abs(p[0]),180); close(p[1],0);
  assert.equal(representativePoint({geometry:{type:"Polygon",coordinates:[[[1,1],[2,2],[1,1]]]}}),null);
});
test("constant inputs and numerical limits produce no spurious evidence",()=>{
  const f=pairData.map(p=>({...p,properties:{...p.properties,value:987654321.1}}));
  assert.equal(analyzeSpatial(f).moranI,null);
  assert.throws(()=>analyzeSpatial(f,{k:0}),RangeError);
  assert.throws(()=>analyzeSpatial(f,{permutations:1000}),RangeError);
  assert.throws(()=>analyzeSpatial(f,{seed:-5}),RangeError);
});
test("OLS uses aligned complete tracts and reports residual Moran only descriptively",()=>{
  const data=[tract("a",3,0,0,{x:0}),tract("b",5,1,0,{x:1}),tract("c",7,3,0,{x:2}),
    tract("d",9,10,0,{x:3}),tract("other",4,20,0,{x:null})];
  const opts={predictor:f=>f.properties.x,k:1};
  const fit=analyzeSpatialRegression(data,opts);
  assert.equal(fit.n,4); assert.equal(fit.excluded,1); assert.equal(fit.slope,2);
  assert.equal(fit.intercept,3);assert.equal(fit.rSquared,1);assert.equal(fit.residualMoranI,null);
  data[0].properties.value=4;
  const imperfect=analyzeSpatialRegression(data,opts);
  const resid=analyzeSpatial(data.slice(0,4),{
    value:f=>f.properties.value-imperfect.intercept-imperfect.slope*f.properties.x,k:1,permutations:0});
  close(imperfect.residualMoranI,resid.moranI);assert.ok(imperfect.rSquared<1);
  assert.equal(analyzeSpatialRegression(data,{predictor:()=>1}).slope,null);
});
