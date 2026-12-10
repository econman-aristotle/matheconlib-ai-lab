import {mountEarthObservations,observedLayersMarkup} from "./earth-observations.mjs";
const R=6371.0088,rad=Math.PI/180, wrap=d=>((d+180)%360+360)%360-180;
const empty=()=>({type:"FeatureCollection",features:[]});
const feature=(type,coordinates,properties={})=>({type:"Feature",properties,geometry:{type,coordinates}});
const okPoint=p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90;
export function distanceKm(points){
  let sum=0; for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],v=Math.sin((d-b)*rad/2)**2+Math.cos(b*rad)*Math.cos(d*rad)*Math.sin(wrap(c-a)*rad/2)**2;
    sum+=2*R*Math.asin(Math.sqrt(Math.max(0,Math.min(1,v))));
  } return sum;
}
export function areaKm2(points){
  if(points.length<3)return 0;
  const vector=([lng,lat])=>[Math.cos(lat*rad)*Math.cos(lng*rad),Math.cos(lat*rad)*Math.sin(lng*rad),Math.sin(lat*rad)];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const a=vector(points[0]);let b=vector(points[1]),v=0;
  for(let i=2;i<points.length;i++){
    const c=vector(points[i]),bc=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]];
    v+=2*Math.atan2(dot(a,bc),1+dot(a,b)+dot(b,c)+dot(c,a));b=c;
  }
  const sphere=4*Math.PI*R*R,area=(Math.abs(v)*R*R)%sphere;return Math.min(area,sphere-area);
}
const equalPoint=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function traceArc(points){
  const unit=([x,y])=>[Math.cos(y*rad)*Math.cos(x*rad),Math.cos(y*rad)*Math.sin(x*rad),Math.sin(y*rad)];
  const path=[[...points[0]]];let prev=unit(points[0]);
  for(let i=1;i<points.length;i++){
    const cur=unit(points[i]),angle=Math.acos(Math.max(-1,Math.min(1,prev.reduce((sum,x,k)=>sum+x*cur[k],0))));
    const steps=Math.max(1,Math.ceil(angle/(2*rad))),sin=Math.sin(angle);
    for(let j=1;j<=steps;j++){
      let p=points[i];
      if(j<steps&&Math.abs(sin)>1e-9){
        const a=Math.sin(angle*(1-j/steps))/sin,b=Math.sin(angle*j/steps)/sin,v=prev.map((x,k)=>x*a+cur[k]*b);
        p=[Math.atan2(v[1],v[0])/rad,Math.atan2(v[2],Math.hypot(v[0],v[1]))/rad];
      }
      const x=path.at(-1)[0];path.push([x+wrap(p[0]-x),p[1]]);
    }
    prev=cur;
  }
  return path;
}
const cutAt=(a,b,x)=>[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];
function clipRing(points,edge,left){
  const keep=p=>left?p[0]>=edge:p[0]<=edge,out=[];let prev=points.at(-1);
  for(const p of points){if(keep(prev)!==keep(p))out.push(cutAt(prev,p,edge));if(keep(p))out.push(p);prev=p;}return out;
}
const norm=(p,band)=>[Math.max(-180,Math.min(180,p[0]-360*band)),p[1]];
export function measurementGeometry(points,area=false){
  if(points.length<(area?3:2))return null;
  const path=traceArc(area?[...points,points[0]]:points),groups=[];
  if(!area){
    let lastBand=null;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];if(equalPoint(a,b))continue;
      const low=Math.min(a[0],b[0]),edge=(Math.floor((low+180)/360)+1)*360-180;
      const cuts=edge<Math.max(a[0],b[0])?[a,cutAt(a,b,edge),b]:[a,b];
      for(let j=1;j<cuts.length;j++){
        const l=cuts[j-1],r=cuts[j],band=Math.floor(((l[0]+r[0])/2+180)/360);
        if(band!==lastBand){groups.push([norm(l,band)]);lastBand=band;}
        groups.at(-1).push(norm(r,band));
      }
    }
    if(!groups.length)return {type:"LineString",coordinates:[points[0],points[0]]};
    return groups.length===1?{type:"LineString",coordinates:groups[0]}:{type:"MultiLineString",coordinates:groups};
  }
  if(Math.abs(path.at(-1)[0]-path[0][0])>180){
    const pole=points.reduce((s,p)=>s+p[1],0)>=0?90:-90;
    path.push([path.at(-1)[0],pole],[path[0][0],pole],path[0]);
  }
  const min=Math.min(...path.map(p=>p[0])),max=Math.max(...path.map(p=>p[0]));
  for(let band=Math.floor((min+180)/360);band<=Math.floor((max+180)/360);band++){
    const left=clipRing(path,band*360-180,true);if(!left.length)continue;
    const ring=clipRing(left,band*360+180,false).map(p=>norm(p,band)).filter((p,i,a)=>!i||!equalPoint(p,a[i-1]));
    if(ring.length<3)continue;if(!equalPoint(ring[0],ring.at(-1)))ring.push(ring[0]);if(ring.length>=4)groups.push([ring]);
  }
  return !groups.length?null:groups.length===1?{type:"Polygon",coordinates:groups[0]}:{type:"MultiPolygon",coordinates:groups};
}
export function readOverlay(input){
  const out=empty(),counts={points:0};
  function checkCrs(v){
    if(!v?.crs)return;
    const n=String(v.crs?.properties?.name||"");
    if(v.crs.type!=="name"||!/(?:^|:|\/)4326$|(?:^|:|\/)CRS84$/i.test(n))throw Error("Reproject the layer to WGS84 longitude and latitude before import.");
  }
  checkCrs(input);
  function point(v){if(!okPoint(v))throw Error("Expected WGS84 longitude and latitude.");if(++counts.points>100000)throw Error("The layer exceeds 100,000 vertices.");return v.slice(0,2);}
  function line(v,min){if(!Array.isArray(v)||v.length<min)throw Error("An imported line or ring has too few points.");return v.map(point);}
  function ring(v){const p=line(v,4);if(!equalPoint(p[0],p.at(-1)))throw Error("Polygon rings must be closed.");return p;}
  function many(v,fn){if(!Array.isArray(v)||!v.length)throw Error("Empty geometry collection.");return v.map(fn);}
  function add(g,attrs){
    if(!g)return;
    checkCrs(g);
    if(g.type==="GeometryCollection"){many(g.geometries,x=>add(x,attrs));return;}
    const fns={Point:point,MultiPoint:v=>line(v,1),LineString:v=>line(v,2),MultiLineString:v=>many(v,x=>line(x,2)),Polygon:v=>many(v,ring),MultiPolygon:v=>many(v,x=>many(x,ring))};
    if(!Object.hasOwn(fns,g.type))throw Error("Unsupported geometry type.");
    if(out.features.length>=5000)throw Error("Use a layer with 5,000 features or fewer.");
    const props={};
    for(const [key,val] of Object.entries(attrs||{}).slice(0,24)){
      if(!key||key.length>80||["__proto__","constructor","prototype"].includes(key))continue;
      if(typeof val==="string") props[key]=val.slice(0,240);
      else if(typeof val==="boolean"||Number.isFinite(val))props[key]=val;
    }
    out.features.push(feature(g.type,fns[g.type](g.coordinates),props));
  }
  if(input?.type==="FeatureCollection"){if(!Array.isArray(input.features)||input.features.length>5000)throw Error("Invalid or oversized feature collection.");for(const f of input.features){if(f?.type!=="Feature")throw Error("Expected a GeoJSON feature.");checkCrs(f);add(f.geometry,f.properties);}}
  else if(input?.type==="Feature")add(input.geometry,input.properties);
  else add(input);
  if(!out.features.length)throw Error("No displayable geometry was found.");
  return out;
}
export function readKml(text){
  if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error("KML documents with declarations are unsupported.");
  const doc=new DOMParser().parseFromString(text,"application/xml");
  if(doc.getElementsByTagName("parsererror").length)throw Error("Could not read this KML document.");
  const sub=(el,n)=>Array.from(el.getElementsByTagNameNS("*",n));
  const coords=el=>(sub(el,"coordinates")[0]?.textContent||"").trim().split(/\s+/).filter(Boolean).map(s=>s.split(",").slice(0,2).map(x=>x.trim()===""?NaN:Number(x)));
  const arr=[];
  for(const mark of sub(doc,"Placemark")){
    const props={name:Array.from(mark.children).find(x=>x.localName==="name")?.textContent||"KML feature"};
    for(const geom of Array.from(mark.getElementsByTagName("*"))){
      const t=geom.localName;
      if(t==="Point")arr.push(feature(t,coords(geom)[0],props));
      else if(t==="LineString")arr.push(feature(t,coords(geom),props));
      else if(t==="Polygon"){const outer=sub(geom,"outerBoundaryIs")[0],inner=sub(geom,"innerBoundaryIs");if(outer)arr.push(feature(t,[outer,...inner].map(coords),props));}
    }
  }return readOverlay({type:"FeatureCollection",features:arr});
}
function eachPoint(node,fn){if(typeof node[0]==="number"){fn(node);return;}for(const c of node)eachPoint(c,fn);}
export function overlayBounds(fc){
  const lng=[];let south=90,north=-90;
  for(const f of fc.features)eachPoint(f.geometry.coordinates,([x,y])=>{lng.push((x+360)%360);south=Math.min(y,south);north=Math.max(y,north);});
  if(!lng.length)return null;
  lng.sort((a,b)=>a-b);let gap=-1,start=0;
  for(let i=0;i<lng.length;i++){const d=(i+1<lng.length?lng[i+1]:lng[0]+360)-lng[i];if(d>gap){gap=d;start=lng[(i+1)%lng.length];}}
  const w=start>180?start-360:start;return [[w,south],[w+360-gap,north]];
}
const layerIds=["econ-local-fill","econ-local-line","econ-local-point","econ-ruler-fill","econ-ruler-line","econ-ruler-point"];
export const federalOverlays={
  hydro:{label:"Rivers and waterbodies",min:5,max:17,tiles:"https://basemap.nationalmap.gov/arcgis/rest/services/USGSHydroCached/MapServer/tile/{z}/{y}/{x}",url:"https://www.usgs.gov/national-hydrography/access-national-hydrography-products"},
  transport:{label:"Transportation network",min:5,max:18,tiles:"https://carto.nationalmap.gov/arcgis/rest/services/transportation/MapServer/export?f=image&transparent=true&format=png32&size=256,256&bboxSR=3857&imageSR=3857&bbox={bbox-epsg-3857}",url:"https://apps.nationalmap.gov/services/"}
};
function addLayers(map,prefix,color,data){
  const source="econ-"+prefix;
  if(!map.getSource(source))map.addSource(source,{type:"geojson",data});
  for(const [suffix,geom,type,paint] of [
    ["fill","Polygon","fill",{"fill-color":color,"fill-opacity":.18}],
    ["line",null,"line",{"line-color":color,"line-width":3}],
    ["point","Point","circle",{"circle-color":color,"circle-radius":5,"circle-stroke-width":1.5,"circle-stroke-color":"#11242d"}]
  ]){
    const id=source+"-"+suffix;
    if(!map.getLayer(id))map.addLayer({id,type,source,filter:geom?["==",["geometry-type"],geom]:["in",["geometry-type"],["literal",["Polygon","LineString"]]],paint});
  }
}
const format=n=>n.toLocaleString(undefined,{maximumFractionDigits:n<1?3:2});
const reduced=()=>globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
export function cameraLink(site,center,zoom,pitch,bearing){
  const url=new URL(site);url.search="";url.username="";url.password="";
  url.hash="atlas/view/"+[center.lat,wrap(center.lng),zoom,pitch,wrap(bearing)].map((n,i)=>Number(n).toFixed(i<2?5:2)).join("/");
  return url.href;
}
export function readCamera(hash){
  const match=/^#atlas\/view\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/.exec(hash);
  if(!match)return null;
  const [lat,lng,zoom,pitch,bearing]=match.slice(1).map(Number);
  if(!okPoint([lng,lat])||zoom>19||zoom< -1||pitch>75||Math.abs(bearing)>180)return null;
  return {center:[lng,lat],zoom,pitch,bearing};
}
export function mountGlobeTools(host,map,{onModeChange}={}){
  let mode="",last="line",points=[],overlay=empty(),ruler=empty(),dead=false;
  const enabled=new Set();let paintedOverlay;
  host.classList.add("geo-field-tools");
  host.innerHTML='<div class="geo-field-group"><h4>U.S. GIS layers</h4>'+Object.entries(federalOverlays).map(([k,s])=>'<label class="geo-field-check"><input type="checkbox" data-federal="'+k+'">'+s.label+'</label>').join("")+'<p>Zoom in to see <a href="https://apps.nationalmap.gov/services/" target="_blank" rel="noreferrer">USGS National Map</a> features. Layers stream directly from USGS.</p></div>'+
    observedLayersMarkup+'<div class="geo-field-group"><h4>Measure on Earth</h4><div class="geo-field-row"><button type="button" data-distance aria-pressed="false">Distance</button><button type="button" data-area aria-pressed="false">Area</button><button type="button" data-finish>Finish</button></div><p data-measure role="status">Choose a tool, then click points on the map.</p><div class="geo-field-row"><button type="button" data-undo>Undo point</button><button type="button" data-clear>Clear</button><button type="button" data-export>Export line</button></div></div>'+
    '<div class="geo-field-group"><h4>Map location</h4><form data-goto><label>Latitude, longitude<input type="text" name="point" placeholder="38.35, -81.63" aria-label="Latitude, longitude" required></label><button>Go</button></form><p data-location role="status"></p><button type="button" data-link-view>Copy this camera view</button><input readonly hidden data-view-text aria-label="Camera view link"><p data-view-status role="status"></p></div>'+
    '<div class="geo-field-group"><h4>Your GIS layer</h4><label class="geo-file-label">Open GeoJSON or KML<input data-file type="file" accept=".geojson,.json,.kml,application/geo+json,application/vnd.google-earth.kml+xml"></label><p data-import role="status">The file stays in this tab. External imagery providers receive viewport tile requests.</p><div class="geo-field-row"><button type="button" data-fit-overlay>Fit layer</button><button type="button" data-remove>Remove</button></div></div>';
  const $=s=>host.querySelector(s);
  const setMode=m=>{mode=m;onModeChange?.(m);for(const [sel,k]of [["[data-distance]","line"],["[data-area]","area"]])$(sel).setAttribute("aria-pressed",String(mode===k));};
  function paint(){
    if(dead)return;
    const f=points.map((p,i)=>feature("Point",p,{vertex:i+1}));
    const line=measurementGeometry(points);if(line)f.push({type:"Feature",geometry:line,properties:{measurement:"path",kilometers:distanceKm(points)}});
    const polygon=last==="area"&&measurementGeometry(points,true);if(polygon)f.push({type:"Feature",geometry:polygon,properties:{measurement:"area",squareKilometers:areaKm2(points)}});
    ruler={type:"FeatureCollection",features:f};
    for(const [id,d,c] of [["local",overlay,"#f08ee6"],["ruler",ruler,"#ffd464"]]){const existed=map.getSource("econ-"+id);addLayers(map,id,c,d);if(existed&&(id==="ruler"||d!==paintedOverlay))existed.setData(d);}
    paintedOverlay=overlay;
    for(const [name,s] of Object.entries(federalOverlays)){
      const id="econ-federal-"+name;
      if(enabled.has(name)&&!map.getSource(id))map.addSource(id,{type:"raster",tiles:[s.tiles],tileSize:256,minzoom:s.min,maxzoom:s.max,attribution:'<a href="'+s.url+'">USGS National Map</a>'});
      if(enabled.has(name)&&!map.getLayer(id))map.addLayer({id,type:"raster",source:id,minzoom:s.min,paint:{"raster-opacity":.82}},"econ-local-fill");
      if(map.getLayer(id))map.setLayoutProperty(id,"visibility",enabled.has(name)?"visible":"none");
    }
    const text=last==="area"&&points.length>=3?format(areaKm2(points))+" km² ("+format(areaKm2(points)*.386102159)+" mi²) · "+format(distanceKm([...points,points[0]]))+" km perimeter":points.length>1?format(distanceKm(points))+" km ("+format(distanceKm(points)*.621371192)+" mi)":points.length+" points";
    $("[data-measure]").textContent=points.length?text+(mode?" · Click to add points.":" · Finished."):"Choose a tool, then click points on the map.";
    $("[data-finish]").disabled=!mode;$("[data-undo]").disabled=!points.length;$("[data-clear]").disabled=!points.length;$("[data-export]").disabled=points.length<(last==="area"?3:2);
    $("[data-export]").textContent=last==="area"?"Export area":"Export line";$("[data-fit-overlay]").disabled=$("[data-remove]").disabled=!overlay.features.length;
  }
  for(const [sel,k]of [["[data-distance]","line"],["[data-area]","area"]])$(sel).onclick=()=>{if(mode===k){setMode("");}else{last=k;points=[];setMode(k);}paint();};
  $("[data-finish]").onclick=()=>{setMode("");paint();};$("[data-clear]").onclick=()=>{points=[];setMode("");paint();};$("[data-undo]").onclick=()=>{points.pop();paint();};
  const click=ev=>{if(!mode){
    if(overlay.features.length){
      const hit=map.queryRenderedFeatures(ev.point,{layers:["econ-local-point","econ-local-line","econ-local-fill"]})[0];
      if(hit){const values=Object.entries(hit.properties||{}).slice(0,12).map(([k,v])=>k+": "+String(v));$("[data-import]").textContent=values.length?values.join(" · "):"Local feature selected (no attributes).";}
    }
    return;
  }if(points.length>=512){$("[data-measure]").textContent="A measurement can contain up to 512 points.";return;}
    const p=[wrap(ev.lngLat.lng),ev.lngLat.lat];if(okPoint(p)){
      if(points.length&&distanceKm([points.at(-1),p])>=Math.PI*R-.00001){$("[data-measure]").textContent="Add an intermediate point to choose a path between antipodes.";return;}
      points.push(p);paint();
    }};
  const escape=ev=>{if(ev.key==="Escape"&&mode){setMode("");paint();}};
  $("[data-export]").onclick=()=>{
    const doc=ruler.features.at(-1);if(!doc)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:"application/geo+json"}));
    const a=document.createElement("a");a.href=url;a.download="econsolve-measurement.geojson";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $("[data-goto]").onsubmit=ev=>{ev.preventDefault();const raw=ev.currentTarget.elements.point.value.trim().split(/\s*,\s*/);
    const [y,x]=raw.map(Number);if(raw.length!==2||raw.some(s=>!s.trim())||!okPoint([x,y])){$("[data-location]").textContent="Enter latitude from −90 to 90, then longitude from −180 to 180.";return;}
    map.flyTo({center:[x,y],zoom:Math.max(map.getZoom(),10),duration:reduced()?0:1100});$("[data-location]").textContent="Moved to "+y+", "+x+".";
  };
  $("[data-link-view]").onclick=async()=>{
    const url=cameraLink(location.href,map.getCenter(),map.getZoom(),map.getPitch(),map.getBearing());
    try{await navigator.clipboard.writeText(url);$("[data-view-status]").textContent="View link copied. It includes only the camera position.";}
    catch{const i=$("[data-view-text]");i.hidden=false;i.value=url;i.focus();i.select();$("[data-view-status]").textContent="Copy the selected camera link. Site sign-in is still required.";}
  };
  const fit=()=>{const b=overlayBounds(overlay);if(b)map.fitBounds(b,{padding:48,maxZoom:15,duration:reduced()?0:800});};
  for(const el of host.querySelectorAll("[data-federal]"))el.onchange=()=>{if(el.checked)enabled.add(el.dataset.federal);else enabled.delete(el.dataset.federal);paint();};
  $("[data-fit-overlay]").onclick=fit;
  $("[data-file]").onchange=async ev=>{
    const file=ev.target.files[0];if(!file)return;
    try{if(file.size>6*1024*1024)throw Error("Use a file smaller than 6 MiB.");
      const data=await file.text();if(dead)return;
      overlay=/\.kml$/i.test(file.name)?readKml(data):readOverlay(JSON.parse(data));
      $("[data-import]").textContent=overlay.features.length+" local features · "+file.name;paint();fit();
    }catch(err){if(!dead)$("[data-import]").textContent=err instanceof SyntaxError?"Invalid GeoJSON file.":err.message;}
    finally{if(!dead)ev.target.value="";}
  };
  $("[data-remove]").onclick=()=>{overlay=empty();$("[data-import]").textContent="Local layer removed.";paint();};
  map.on("click",click);map.on("style.load",paint);document.addEventListener("keydown",escape);paint();
  const removeObservations=mountEarthObservations(host,map);
  const saved=readCamera(location.hash);if(saved)map.jumpTo(saved);
  return {isDrawing:()=>!!mode,destroy(){dead=true;removeObservations();map.off("click",click);map.off("style.load",paint);document.removeEventListener("keydown",escape);
    const overlayIds=Object.keys(federalOverlays).map(n=>"econ-federal-"+n);
    for(const id of [...layerIds,...overlayIds].reverse())if(map.getLayer(id))map.removeLayer(id);
    for(const id of ["econ-local","econ-ruler",...overlayIds])if(map.getSource(id))map.removeSource(id);
  }};
}
