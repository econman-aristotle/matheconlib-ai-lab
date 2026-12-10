import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  detailTileURL, globeSources, globeStyle, registerGlobeProtocols, setGlobeBase,
  setGlobeHillshade, setGlobeTerrain, GLOBE_LIMITS, GLOBE_CREDITS,
} from "../web/globe-layers.mjs";

test("every local globe overview tile has a matching NASA URL, XYZ coordinate and SHA-256",async()=>{
  const dir=fileURLToPath(new URL("../web/globe-assets/",import.meta.url));
  const inventory=JSON.parse(await readFile(join(dir,"sources.json"),"utf8"));
  assert.equal(inventory.tiles.length,21);
  const index = new Map(inventory.tiles.map(t=>[t.path,t]));
  const expected=["sources.json"];
  for(let z=0; z<=2; z++) for(let x=0;x<2**z;x++)for(let y=0;y<2**z;y++){
    const path="world/"+z+"/"+x+"/"+y+".jpg", rec=index.get(path);
    expected.push(path);
    assert.equal(rec.url,"https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/"+z+"/"+y+"/"+x+".jpeg");
    const bytes=await readFile(join(dir,path));
    assert.equal(bytes.readUInt16BE(0),0xffd8);
    assert.equal(bytes.length,rec.bytes);
    assert.equal(createHash("sha256").update(bytes).digest("hex"),rec.sha256);
  }
  const files=await readdir(dir,{recursive:true,withFileTypes:true});
  const actual=files.filter(x=>x.isFile()).map(f=>join(f.parentPath,f.name).slice(dir.length).replaceAll("\\","/"));
  assert.deepEqual(actual.sort(),expected.sort());
});
test("the globe overlays detail on a local starter layer, and leaves terrain independent of hillshade",()=>{
  const style=globeStyle({terrain:true,hillshade:true,base:"topo"}), s=style.sources;
  assert.equal(style.projection.type,"globe");
  assert.equal(style.terrain.source,"earth-dem");
  assert.notEqual(s["earth-dem"],s["earth-shade"]);
  assert.equal(s["earth-dem"].encoding,"terrarium");
  assert.equal(s["earth-dem"].maxzoom,15);
  assert.equal(s["earth-us-photo"].maxzoom,16);
  assert.equal(s["earth-landsat"].maxzoom,12);
  assert.equal(s["earth-global"].maxzoom,8);
  assert.ok(GLOBE_LIMITS.maxZoom>s["earth-us-photo"].maxzoom);
  assert.ok(GLOBE_CREDITS.every(ref=>new URL(ref.url).protocol==="https:"));
  const ids=style.layers.map(l=>l.id);
  assert.equal(ids[1],"earth-overview");
  for(const layer of style.layers)if(layer.source)assert.ok(s[layer.source]);
  assert.ok(ids.indexOf("earth-global")<ids.indexOf("earth-landsat"));
  assert.ok(ids.indexOf("earth-landsat")<ids.indexOf("earth-us-photo"));
  assert.equal(style.layers.find(l=>l.id==="earth-us-topo").layout.visibility,"visible");
  assert.equal(style.layers.find(l=>l.id==="earth-us-photo").layout.visibility,"none");
  assert.equal(globeStyle().terrain,undefined);
  assert.notEqual(s["earth-us-photo"],globeSources()["earth-us-photo"]);
});
test("map detail routes stay on approved public providers and protect nearby non-US areas",()=>{
  assert.match(detailTileURL("econsolve-raster://landsat/11/1037/704"),/Global_Annual\/default\/2000-12-01\/GoogleMapsCompatible_Level12\/11\/704\/1037\.jpeg$/);
  assert.equal(detailTileURL("econsolve-raster://photo/11/1037/704"),null);
  assert.match(detailTileURL("econsolve-raster://photo/9/139/196"),/USGSImageryOnly\/MapServer\/tile\/9\/196\/139$/);
  assert.match(detailTileURL("econsolve-raster://topo/9/139/196"),/USGSTopo\/MapServer\/tile\/9\/196\/139$/);
  for (const path of ["https://example.org/1","econsolve-raster://photo/17/111/1","econsolve-raster://landsat/12/4096/1",
    "econsolve-raster://topo/9/1/1?url=other","econsolve-raster://topo/9/../5","econsolve-raster://other/9/1/1"])
    assert.throws(()=>detailTileURL(path));
});
test("protocol setup is idempotent and style changes preserve other application layers",()=>{
  const calls=[];
  const map={setLayoutProperty:(...args)=>calls.push(args),setTerrain:t=>calls.push(t)};
  const api={addProtocol:(name,handler)=>{assert.equal(name,"econsolve-raster");assert.equal(typeof handler,"function");calls.push(name);}};
  registerGlobeProtocols(api);registerGlobeProtocols(api);
  setGlobeBase(map,"imagery");setGlobeHillshade(map,false);setGlobeTerrain(map,true,2);setGlobeTerrain(map,false);
  assert.deepEqual(calls,["econsolve-raster",["earth-us-photo","visibility","visible"],["earth-us-topo","visibility","none"],
    ["earth-shade","visibility","none"],{source:"earth-dem",exaggeration:2},null]);
});
