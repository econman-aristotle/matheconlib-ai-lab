import test from "node:test";
import assert from "node:assert/strict";
import {
  geographicBounds, globeRequest, globeZoom, installBoundaries,
  matchPlaces, tractOverlay,
} from "../web/globe.mjs";
import { getScale } from "../web/atlas.mjs";

const tract=(geoid,value,ring)=>({
  type:"Feature",properties:{geoid,name:"Test "+geoid,value},
  geometry:ring?{type:"Polygon",coordinates:[ring]}:null,
});
const shape=[[-83,38],[-82,38],[-82,39],[-83,38]];

test("globe geocoding finds a city and county by name, state, or zero-padded FIPS",()=>{
  const places=[
    {name:"Charleston city",abbr:"SC",geoid:"4513330"},
    {name:"Charleston city",abbr:"WV",geoid:"5414600"},
    {name:"Autauga County",abbr:"AL",geoid:"01001"},
    {name:"Mayagüez",abbr:"PR",geoid:"7252310"},
  ];
  assert.equal(matchPlaces(places,"Charleston, WV")[0].geoid,"5414600");
  assert.equal(matchPlaces(places,"01001")[0].name,"Autauga County");
  assert.equal(matchPlaces(places,"Mayaguez")[0].abbr,"PR");
  assert.equal(matchPlaces(places,"Charleston",1).length,1);
  assert.deepEqual(matchPlaces(places,"  "),[]);
});
test("fit bounds ignore missing shapes and unwrap Aleutian coordinates",()=>{
  assert.deepEqual(geographicBounds([tract("a",5,shape),tract("b",2)]),[[-83,38],[-82,39]]);
  const b=geographicBounds([tract("ak",1,[[179.2,50],[-179.8,51],[-179.4,49],[179.2,50]])]);
  assert.ok(b[1][0]-b[0][0]<2);
  assert.deepEqual([b[0][1],b[1][1]],[49,51]);
  assert.equal(geographicBounds([tract("empty",null)]),null);
  assert.ok(globeZoom(390,720)<globeZoom(1280,800));
});
test("globe color bins match the SVG and exclude absent geometry without changing source values",()=>{
  const features=[tract("a",0,shape),tract("b",null,shape),tract("c",50)];
  const scale=getScale(features),overlay=tractOverlay({features},scale);
  assert.equal(overlay.type,"FeatureCollection");
  assert.equal(overlay.features.length,2);
  assert.equal(overlay.features[0].properties.value,0);
  assert.equal(overlay.features[1].properties.value,null);
  assert.equal(overlay.features[1].properties.shade,scale.color(null));
  assert.notEqual(overlay.features[0].properties.shade,overlay.features[1].properties.shade);
  assert.equal(features[0].properties.shade,undefined);
});
test("external imagery requests never carry the site credentials or a referrer",()=>{
  const base="https://atlas.example.test/";
  assert.equal(globeRequest("./atlas-data/globe/counties.geojson",base).credentials,"same-origin");
  for(const url of ["https://gibs.earthdata.nasa.gov/a.jpg","https://basemap.nationalmap.gov/a","econsolve-raster://photo/12/8/2"]){
    const req=globeRequest(url,base);
    assert.equal(req.credentials,"omit");
    assert.equal(req.referrerPolicy,"no-referrer");
    assert.equal(req.headers,undefined);
  }
});
test("Census layers use self-hosted GeoJSON and separate hit, fill, and outline layers",()=>{
  const layers=new Map(),sources=new Map();
  installBoundaries({addSource:(n,s)=>sources.set(n,s),addLayer:l=>layers.set(l.id,l)},"https://example.test/atlas-data/globe/");
  assert.equal(sources.get("econ-counties").data,"https://example.test/atlas-data/globe/counties.geojson");
  assert.equal(sources.get("econ-states").data,"https://example.test/atlas-data/globe/states.geojson");
  assert.deepEqual(sources.get("econ-tracts").data.features,[]);
  for(const layer of ["econ-state-hit","econ-county-hit","econ-tract-hit","econ-tract-fill","econ-tract-outline","econ-active-tract"])
    assert.ok(layers.has(layer));
  assert.equal(layers.get("econ-tract-outline").type,"line");
  assert.equal(layers.get("econ-tract-hit").paint["fill-opacity"],0);
});
