import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {distanceKm,areaKm2,readOverlay,overlayBounds,readCamera,cameraLink,measurementGeometry} from "../web/globe-tools.mjs";
import {seismicData,satelliteDateURL} from "../web/earth-observations.mjs";
test("distances and spherical polygon areas handle both axes and the date line",()=>{
 const radius=6371.0088;
 assert.equal(distanceKm([[2,3],[2,3]]),0);
 assert.ok(Math.abs(distanceKm([[179,0],[-179,0]])-radius*Math.PI/90)<1e-7);
 assert.ok(Math.abs(areaKm2([[0,0],[90,0],[0,90]])-Math.PI*radius**2/2)<1e-6);
 const a=areaKm2([[179,0],[-179,0],[-179,1],[179,1]]);
 assert.ok(a>24700&&a<24800);
 assert.equal(areaKm2([[0,0],[1,0]]),0);
 const line=measurementGeometry([[179,10],[-179,10]]);assert.equal(line.type,"MultiLineString");
 for(const segment of line.coordinates)assert.ok(Math.abs(segment[0][0]-segment.at(-1)[0])<=1.001);
 const polygon=measurementGeometry([[179,10],[-179,10],[-179,11],[179,11]],true);
 assert.equal(polygon.type,"MultiPolygon");for(const [ring] of polygon.coordinates){assert.deepEqual(ring[0],ring.at(-1));assert.ok(Math.max(...ring.map(p=>p[0]))-Math.min(...ring.map(p=>p[0]))<=1.001);}
 const curved=measurementGeometry([[0,55],[100,55]]);assert.ok(curved.coordinates.some(p=>p[1]>62));
});
test("local imports check coordinates and preserve displayable attributes without remote references",()=>{
 const f=readOverlay({type:"Feature",geometry:{type:"LineString",coordinates:[[179,5],[-179,7]]},properties:{name:"Track",cost:3,nested:{a:"b"}}});
 assert.deepEqual(overlayBounds(f),[[179,5],[181,7]]);
 assert.deepEqual(f.features[0].properties,{name:"Track",cost:3});
 for(const doc of [{type:"Point",coordinates:[300,0]},{type:"Polygon",coordinates:[[[0,0],[1,1],[1,2],[0,4]]]},{type:"NetworkLink",href:"https://example.org"},{type:"FeatureCollection",features:[]}]){
  assert.throws(()=>readOverlay(doc));
 }
 const x=readOverlay({type:"GeometryCollection",geometries:[{type:"Point",coordinates:[1,0]},{type:"Point",coordinates:[3,2]}]});
 assert.equal(x.features.length,2);
 assert.throws(()=>readOverlay({type:"Point",coordinates:[0,1],crs:{type:"name",properties:{name:"EPSG:3857"}}}),/Reproject/);
});
test("browser loads the exact self-hosted MapLibre release with its license",async()=>{
 const expected={"maplibre-gl.js":"a9c9e2aa36d4d5b63b131f27c1272f1a28883eeecc0eddd1e0dbfae4033bc7c9","maplibre-gl.css":"ab1e70d59ec40465bae7e7030da2f3ccf28133fd502e62bd598eefbadfd7a732","MAPLIBRE-LICENSE.txt":"ee5fc05a0677eaf69601d2c7db0d9ecd6cc27c3abc1d0733bc9ed34707cf8ef2"};
 for(const [name,hash] of Object.entries(expected)){
  const b=await readFile(new URL("../web/vendor/"+name,import.meta.url));
  assert.equal(createHash("sha256").update(b).digest("hex"),hash);
 }
});
test("share links contain only a validated camera position and strip unrelated parameters",()=>{
 const link=cameraLink("https://example.org/?secret=private#atlas",{lat:38.3,lng:-81.6},9,43,12);
 assert.equal(new URL(link).search,"");assert.deepEqual(readCamera(new URL(link).hash),{center:[-81.6,38.3],zoom:9,pitch:43,bearing:12});
 assert.equal(readCamera("#atlas/view/35/-82/-0.50/10/15").zoom,-.5);
 for(const h of ["#atlas","#atlas/view/90/300/2/0/0","#atlas/view/0/0/50/0/0","#atlas/view/1/2/3/4/x"])assert.equal(readCamera(h),null);
});
test("dated layers accept only calendar dates and discard invalid earthquake observations",()=>{
 assert.match(satelliteDateURL("2024-02-29","2026-01-01"),/^https:\/\/gibs\.earthdata\.nasa\.gov\/.*2024-02-29/);
 for(const x of ["2025-02-29","2050-02-28","../x","1999-01-01"])assert.equal(satelliteDateURL(x,"2026-01-01"),null);
 const f={geometry:{type:"Point",coordinates:[-81,35,3]},properties:{mag:4,time:1000,place:"Example"}};
 const source={type:"FeatureCollection",metadata:{generated:12345},features:[f,{...f,properties:{...f.properties,mag:null}},{...f,properties:{...f.properties,type:"quarry blast"}},{...f,properties:{...f.properties,time:-9*86400000}},{...f,geometry:{type:"Point",coordinates:[200,10]}}]};
 const result=seismicData(source);assert.equal(result.features.length,1);assert.deepEqual(result.features[0].geometry.coordinates,[-81,35]);
 assert.throws(()=>seismicData({features:[]}));
});
