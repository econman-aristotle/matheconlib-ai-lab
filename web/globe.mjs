import {esc} from "./model.mjs";
import {globeStyle,registerGlobeProtocols,setGlobeBase,setGlobeTerrain,setGlobeHillshade,GLOBE_CREDITS,GLOBE_LIMITS} from "./globe-layers.mjs";
import {mountGlobeTools} from "./globe-tools.mjs";

const datasetRoot="./atlas-data/globe/";
const empty=()=>({type:"FeatureCollection",features:[]});
const formatNumber=new Intl.NumberFormat(undefined,{maximumFractionDigits:3});
const format=x=>Number.isFinite(x)?formatNumber.format(x):"No data";
const fips=v=>/^\d{5}$/.test(v??"")?String(v):"";
const fold=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function matchPlaces(places,query,limit=7){
  const q=fold(query);if(!q)return [];
  const terms=q.split(" "),matches=[];
  for(const p of places){
    const label=p._query||fold(p.name+" "+p.abbr+" "+p.geoid);
    if(!terms.every(term=>label.includes(term)))continue;
    const score=p.geoid===q?0:fold(p.name)===q?1:label.startsWith(q+" ")?2:label.startsWith(q)?3:4;
    matches.push({p,score});
  }
  return matches.sort((a,b)=>a.score-b.score||a.p.name.localeCompare(b.p.name)||a.p.abbr.localeCompare(b.p.abbr)).slice(0,limit).map(x=>x.p);
}
export function geographicBounds(features){
  let west=Infinity,south=Infinity,east=-Infinity,north=-Infinity,origin;
  function visit(points){
    if(!Array.isArray(points))return;
    if(!Number.isFinite(points[0])){for(const p of points)visit(p);return;}
    if(!Number.isFinite(points[1])||Math.abs(points[0])>180||Math.abs(points[1])>90)return;
    origin??=points[0];
    const x=origin+((points[0]-origin+540)%360)-180;
    west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,points[1]);north=Math.max(north,points[1]);
  }
  for(const feature of features)visit(feature?.geometry?.coordinates);
  if(!Number.isFinite(west))return null;
  return [[west,south],[east,north]];
}
export function tractOverlay(data,scale){
  return {type:"FeatureCollection",features:data.features.filter(f=>f.geometry&&["Polygon","MultiPolygon"].includes(f.geometry.type)).map(f=>({
    type:"Feature",geometry:f.geometry,properties:{geoid:String(f.properties.geoid),name:f.properties.name||String(f.properties.geoid),
      shade:scale.color(f.properties.value),value:f.properties.value??null},
  }))};
}
export function globeZoom(width,height){
  return Math.max(-1,Math.min(2.6,Math.log2(Math.max(210,Math.min(width*.80,height*.79))*Math.PI/512)));
}
export function globeRequest(url,origin){
  const uri=new URL(url,origin);
  return {url:uri.href,credentials:uri.origin===new URL(origin).origin?"same-origin":"omit",referrerPolicy:"no-referrer"};
}
let library;
function loadLibrary(){
  if(globalThis.maplibregl?.Map)return Promise.resolve(globalThis.maplibregl);
  if(!library)library=new Promise((resolve,reject)=>{
    const script=document.createElement("script");
    script.src=new URL("./vendor/maplibre-gl.js",import.meta.url).href;
    script.async=true;script.onload=()=>globalThis.maplibregl?.Map?resolve(globalThis.maplibregl):reject(Error("Map library unavailable."));
    script.onerror=()=>reject(Error("Map library could not be loaded."));document.head.append(script);
  }).catch(error=>{library=null;throw error;});
  return library;
}
const icon=(path)=>'<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">'+path+'</svg>';
const paths={
  expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  north:'<path d="M12 2l7 19-7-4-7 4z"/><path d="M12 2v15"/>',
  minus:'<path d="M5 12h14"/>',plus:'<path d="M5 12h14M12 5v14"/>',
  layers:'<path d="M2 7l10-5 10 5-10 5zM3 12l9 5 9-5m-18 5 9 5 9-5"/>',
  tools:'<path d="M5 21l-3-3L18 2l4 4L6 22zM6 14l2 2m1-5 3 3m0-6 2 2m1-5 3 3"/>',
  search:'<circle cx="10" cy="10" r="6.5"/><path d="M15 15l6 6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01"/>',
  close:'<path d="M5 5l14 14M19 5L5 19"/>',
};
const btn=(action,label,text="",extra="")=>'<button type="button" data-earth="'+action+'" aria-label="'+label+'" title="'+label+'" '+extra+'>'+(paths[action]?icon(paths[action]):"")+(text?'<span>'+text+'</span>':"")+'</button>';
const toggle=(name,label,on=true)=>'<label class="earth-check"><input type="checkbox" data-layer="'+name+'" '+(on?"checked":"")+'><span>'+label+'</span></label>';
const slider=(name,label,value)=>'<label class="earth-range">'+label+'<input data-slider="'+name+'" type="range" value="'+value+'" min="0" max="100"></label>';
const panel=(key,title,body)=>'<section class="earth-panel" data-drawer="'+key+'" aria-label="'+title+'" hidden><div class="earth-panelhead"><h2>'+title+'</h2>'+btn("close","Close panel")+'</div>'+body+'</section>';
function credits(){
  return (GLOBE_CREDITS||[]).filter(x=>/^https:\/\//.test(x.url)).map(x=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(x.url)+'">'+esc(x.name)+'</a>').join(" · ");
}
function markup(){
  return '<div class="earth-render" data-world></div><div class="earth-backdrop"></div>'+
  '<div class="earth-head"><div><h1>Census atlas</h1><div class="earth-search"><form role="search" aria-label="Search map">'+
  icon(paths.search)+'<input type="search" placeholder="Search U.S. places or county FIPS" aria-label="Search U.S. places or county FIPS" autocomplete="off" spellcheck="false" aria-controls="earth-results" aria-expanded="false" role="combobox" aria-autocomplete="list"></form><div id="earth-results" role="listbox" hidden></div></div></div>'+
  '<div class="earth-head-actions"><div class="earth-switch">'+btn("imagery","Satellite imagery","Satellite",'aria-pressed="true"')+btn("topo","Topographic map","Topo",'aria-pressed="false"')+'</div>'+btn("expand","Expand map","",'aria-pressed="false"')+'</div></div>'+
  '<div class="earth-actions"><div class="earth-stack">'+btn("plus","Zoom in")+btn("minus","Zoom out")+btn("north","Reset north and tilt")+btn("tilt","Toggle 3D view","3D",'aria-pressed="false"')+'</div><div class="earth-stack">'+
  btn("layers","Map layers","Layers",'aria-expanded="false"')+btn("tools","GIS tools","Tools",'aria-expanded="false"')+btn("help","Map controls and credits","",'aria-expanded="false"')+'</div></div>'+
  panel("layers","Map layers",slider("imagery","Basemap opacity",100)+toggle("terrain","3D terrain",false)+toggle("relief","Shaded relief",false)+
  '<h3>Boundaries</h3>'+toggle("states","States")+toggle("counties","Counties")+toggle("lines","Tract outlines")+toggle("fill","Tract colors")+slider("opacity","Tract opacity",64)+
  '<p>County boundaries appear as you zoom in. Select a county to load its tracts.</p>')+
  panel("tools","GIS tools",'<div data-globe-tools></div>')+
  panel("help","Controls and sources",'<p>Drag to pan. Scroll or pinch to zoom. Right-drag to rotate and tilt. Click a state to zoom in, a county to load its data, or a tract to inspect it.</p><p>With the map focused, use the arrow keys to pan, + and − to zoom, and Shift with the arrows to rotate or tilt. Escape closes a panel or the expanded map.</p><h3>Map credits</h3><div class="earth-sources">'+credits()+' · <a href="https://www.census.gov/geographies/mapping-files.html" target="_blank" rel="noopener noreferrer">U.S. Census Bureau</a> · <a href="https://maplibre.org/" target="_blank" rel="noopener noreferrer">MapLibre</a></div>')+
  '<div class="earth-bottom"><section class="earth-place" aria-label="Selected geography"><div class="earth-metric-label" data-indicator-title>U.S. census tracts</div><strong data-place-title>Choose a county</strong><div class="earth-subtitle" data-place-value></div><div data-scale></div><button type="button" data-earth="analysis">Data and analysis ↓</button></section>'+
  '<div class="earth-camera">'+btn("orbit","View the globe","Globe")+btn("us","View the contiguous United States","U.S.")+btn("county","Fly to the selected county","County","disabled")+btn("tract","Fly to the selected tract","Tract","disabled")+'</div></div>'+
  '<div class="earth-note" data-world-message role="status" hidden></div><div class="earth-hover" hidden></div><div class="earth-position"></div>';
}
const vis=on=>on?"visible":"none";
const none=["==",["get","geoid"],""];
export function installBoundaries(map,base){
  const src=(id,path)=>map.addSource("econ-"+id,{type:"geojson",data:path?new URL(path,base).href:empty(),tolerance:.45});
  src("states","states.geojson");src("counties","counties.geojson");src("tracts");
  const add=(id,type,source,paint,minzoom=0,filter)=>map.addLayer({id:"econ-"+id,type,source:"econ-"+source,paint,minzoom,...(filter?{filter}:{})});
  add("state-hit","fill","states",{"fill-opacity":0});
  add("state-line","line","states",{"line-color":"#f1f6de","line-width":["interpolate",["linear"],["zoom"],1,.45,5,1.25,10,2],"line-opacity":["interpolate",["linear"],["zoom"],1,0,2.8,.48,7,.72]});
  add("county-hit","fill","counties",{"fill-opacity":0},4);
  add("county-line","line","counties",{"line-color":"#f8f6ee","line-width":["interpolate",["linear"],["zoom"],4,.4,8,1.1],"line-opacity":["interpolate",["linear"],["zoom"],4,.24,8,.72]},4);
  add("county-hover","line","counties",{"line-width":2,"line-color":"#f3ffa6"},4,none);
  add("tract-hit","fill","tracts",{"fill-opacity":0},5);
  add("tract-fill","fill","tracts",{"fill-color":["get","shade"],"fill-opacity":.64},5);
  add("tract-outline","line","tracts",{"line-color":"#effcef","line-width":["interpolate",["linear"],["zoom"],5,.35,11,1.35],"line-opacity":.87},5);
  add("active-tract","line","tracts",{"line-color":"#ffce48","line-width":3},5,none);
}

export function mountGlobe(root,{onCounty=()=>{},onTract=()=>{},onFallback=()=>{},onAnalysis=()=>{}}={}){
  root.className="earth-stage";root.innerHTML=markup();root.hidden=false;
  const $=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)],control=key=>$('[data-earth="'+key+'"]'),
    field=key=>$('[data-layer="'+key+'"]'),label=$("[data-place-title]"),metric=$("[data-indicator-title]"),
    value=$("[data-place-value]"),canvas=$("[data-world]"),search=$(".earth-search input"),results=$("#earth-results");
  const stop=new AbortController(),signal=stop.signal;
  const base=new URL(datasetRoot,document.baseURI).href;
  let map,tools,observer,ready=false,payload=null,selection="",bounds=null,rows=new Map(),pendingFly=false,
    places=[],matches=[],cursor=-1,hovered="",hoverTime=0,initialStyle,
    panelName="",noteTimer,frame=0;
  const shownWarnings=new Set();
  const timing=()=>globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches?0:1200;
  function notify(message,sticky=false){
    if(signal.aborted)return;
    const box=$("[data-world-message]");clearTimeout(noteTimer);box.textContent=message||"";box.hidden=!message;
    if(message&&!sticky)noteTimer=setTimeout(()=>{box.hidden=true;},5200);
  }
  function destroy(){
    if(signal.aborted)return;
    stop.abort();clearTimeout(noteTimer);cancelAnimationFrame(frame);observer?.disconnect();
    tools?.destroy();map?.remove();root.classList.remove("earth-expanded");
    document.documentElement.classList.remove("earth-locked");root.replaceChildren();root.hidden=true;
  }
  function fallback(){if(!signal.aborted){destroy();onFallback();}}
  function resetProcessing(){
    if(!ready||signal.aborted)return;
    map.getSource("econ-tracts")?.setData(payload?.overlay||empty());
    map.setFilter("econ-active-tract",selection?["==",["get","geoid"],selection]:none);
  }
  function setActive(next){
    for(const k of ["orbit","us","county","tract"])control(k).setAttribute("aria-pressed",String(next===k));
  }
  function fit(box,next){
    if(!box||!ready)return;
    map.stop();setActive(next);map.fitBounds(box,{padding:Math.max(32,Math.min(110,Math.floor(canvas.clientHeight*.15),Math.floor(canvas.clientWidth*.15))),duration:timing(),maxZoom:next==="tract"?16:next==="county"?13:8,pitch:0,bearing:0,retainPadding:false});
  }
  function go(next){
    if(!ready)return;
    if(next==="orbit"){
      setActive(next);map.stop();map.flyTo({center:[-95,28],zoom:globeZoom(canvas.clientWidth,canvas.clientHeight),pitch:0,bearing:0,duration:timing()});
    }else if(next==="us")fit([[-126,23],[-65,51]],next);
    else if(next==="county")fit(bounds,next);
    else if(next==="tract"&&rows.has(selection))fit(geographicBounds([rows.get(selection)]),next);
  }
  function select(tid){
    if(signal.aborted)return;
    const f=rows.get(tid);selection=f?String(tid):"";
    control("tract").disabled=!f?.geometry;
    if(ready)map.setFilter("econ-active-tract",selection?["==",["get","geoid"],selection]:none);
    if(!payload)return;
    const s=payload.s,county=[s.countyName,s.stateName].filter(Boolean).join(", ");
    label.textContent=f?.properties.name||county;
    value.textContent=f?(format(f.properties.value)+(Number.isFinite(f.properties.moe)?" ± "+format(f.properties.moe):"")+" · "+county):format(payload.overlay.features.length)+" mapped tracts";
  }
  function setData(data,s,scale,{fly=false}={}){
    if(signal.aborted)return;
    const overlay=tractOverlay(data,scale);payload={s,overlay};rows=new Map(data.features.map(f=>[String(f.properties.geoid),f]));
    bounds=geographicBounds(overlay.features);control("county").disabled=!bounds;
    metric.textContent=s.label+(data.metadata?.units?" · "+data.metadata.units:"");
    const bins=scale.bins,values=data.features.map(f=>f.properties.value).filter(Number.isFinite);
    $("[data-scale]").innerHTML=bins.length?'<div class="earth-ramp">'+bins.map(b=>'<i style="background:'+b.fill+'" title="Up to '+esc(format(b.end))+'"></i>').join("")+'</div><div class="earth-extremes"><span>'+format(Math.min(...values))+'</span><span>'+format(bins.at(-1).end)+'</span></div>':"";
    select("");resetProcessing();
    if(fly&&ready&&bounds){
      root.scrollIntoView({behavior:timing()?"smooth":"instant",block:"start"});go("county");
    }else pendingFly=fly;
  }
  function clearData(){
    if(signal.aborted)return;
    payload=null;selection="";bounds=null;rows.clear();pendingFly=false;
    control("county").disabled=true;control("tract").disabled=true;metric.textContent="Census atlas";
    label.textContent="Choose a county";value.textContent="";$("[data-scale]").replaceChildren();resetProcessing();
  }
  function togglePanel(next){
    const open=panelName===next?"":next;panelName=open;
    for(const el of $$("[data-drawer]")){
      const k=el.dataset.drawer;el.hidden=k!==open;control(k).setAttribute("aria-expanded",String(k===open));
    }
    if(open)$('[data-drawer="'+open+'"] [data-earth="close"]').focus({preventScroll:true});
  }
  function expand(on){
    root.classList.toggle("earth-expanded",on);document.documentElement.classList.toggle("earth-locked",on);
    control("expand").setAttribute("aria-pressed",String(on));control("expand").setAttribute("aria-label",on?"Exit expanded map":"Expand map");
    control("expand").title=on?"Exit expanded map":"Expand map";
    requestAnimationFrame(()=>{if(!signal.aborted)map?.resize();});
  }
  function refreshCamera(){
    if(!map||signal.aborted)return;
    const center=map.getCenter(),degrees=map.getBearing();
    control("north").querySelector("svg").style.transform="rotate("+(-degrees)+"deg)";
    control("tilt").setAttribute("aria-pressed",String(map.getPitch()>5));
    $(".earth-position").textContent=center.lat.toFixed(3)+"°, "+center.wrap().lng.toFixed(3)+"° · z"+map.getZoom().toFixed(1);
  }
  function syncLayers(){
    if(!ready)return;
    const set=(name,show)=>map.setLayoutProperty("econ-"+name,"visibility",vis(show));
    for(const name of ["state-line","state-hit"])set(name,field("states").checked);
    for(const name of ["county-line","county-hit","county-hover"])set(name,field("counties").checked);
    set("tract-fill",field("fill").checked);set("tract-outline",field("lines").checked);
    const enabled=field("fill").checked||field("lines").checked;
    set("tract-hit",enabled);set("active-tract",enabled);
    map.setPaintProperty("econ-tract-fill","fill-opacity",Number($('[data-slider="opacity"]').value)/100);
  }
  function imageryOpacity(){
    if(!ready)return;
    const alpha=Number($('[data-slider="imagery"]').value)/100;
    for(const layer of initialStyle.layers.filter(x=>x.type==="raster")){
      const raw=layer.paint?.["raster-opacity"]??1;
      const opacity=Array.isArray(raw)?raw.map((v,i)=>i>=4&&i%2===0&&typeof v==="number"?v*alpha:v):raw*alpha;
      map.setPaintProperty(layer.id,"raster-opacity",opacity);
    }
  }
  function terrain(on){
    field("terrain").checked=on;
    try{setGlobeTerrain(map,on,1.25);}
    catch{field("terrain").checked=false;notify("Elevation data is unavailable for this view.");}
  }
  function activate(k){
    if(k==="expand"){expand(!root.classList.contains("earth-expanded"));return;}
    if(k==="close"){const previous=panelName;togglePanel("");control(previous)?.focus({preventScroll:true});return;}
    if(k==="analysis"){expand(false);onAnalysis();return;}
    if(["layers","tools","help"].includes(k)){togglePanel(k);return;}
    if(!ready){notify("The globe is still loading.");return;}
    if(["orbit","county","tract","us"].includes(k)){go(k);return;}
    if(k==="plus"||k==="minus")map.zoomTo(map.getZoom()+(k==="plus"?1:-1),{duration:timing()/4});
    if(k==="north")map.easeTo({pitch:0,bearing:0,duration:timing()/2});
    if(k==="tilt"){
      const on=map.getPitch()<5;terrain(on);
      if(on&&map.getZoom()<5&&bounds){
        const center=[(bounds[0][0]+bounds[1][0])/2,(bounds[0][1]+bounds[1][1])/2];
        setActive("county");map.flyTo({center,zoom:10.6,pitch:58,bearing:-22,duration:timing()*1.5});
      }else map.easeTo({pitch:on?58:0,duration:timing()/2});
    }
    if(k==="imagery"||k==="topo"){
      setGlobeBase(map,k);
      for(const name of ["imagery","topo"])control(name).setAttribute("aria-pressed",String(name===k));
      if(k==="topo"&&map.getZoom()<6)notify("USGS topographic detail appears over the United States at closer zooms. Choose County to fly in.");
    }
  }
  function closeSearch(){
    cursor=-1;results.hidden=true;search.setAttribute("aria-expanded","false");search.removeAttribute("aria-activedescendant");
  }
  function findPlaces(){
    if(!search.value.trim()){closeSearch();return;}
    matches=matchPlaces(places,search.value);cursor=-1;
    results.innerHTML=matches.map((p,i)=>'<button type="button" role="option" aria-selected="false" tabindex="-1" id="earth-place-'+i+'" data-place="'+i+'"><span>'+esc(p.name)+', '+esc(p.abbr)+'</span><small>'+esc(p.kind==="county"?"FIPS "+p.geoid:"Place")+'</small></button>').join("")||
      '<p>'+(!places.length?"Place index is loading.":"No match. Try a county name or five-digit county FIPS.")+'</p>';
    results.hidden=false;search.setAttribute("aria-expanded","true");
  }
  function choosePlace(i){
    const p=matches[i];if(!p||!ready)return;
    closeSearch();search.value=p.name+", "+p.abbr;
    const isCounty=p.kind==="county",code=fips(isCounty?p.geoid:p.state+p.county);
    if(!isCounty){setActive("");map.flyTo({center:[p.longitude,p.latitude],zoom:11.4,pitch:0,bearing:0,duration:timing()});}
    if(code)void onCounty(code,isCounty);
    else notify("Select the corresponding county on the map to load tract data.");
  }
  const shapesAt=point=>map.queryRenderedFeatures(point,{layers:["econ-tract-hit","econ-county-hit","econ-state-hit"]});
  function featureAt(point){
    const found=shapesAt(point);
    return found.find(f=>f.layer.id==="econ-tract-hit")||found.find(f=>f.layer.id==="econ-county-hit")||found[0];
  }
  function pick(event){
    if(!ready||tools?.isDrawing())return;
    const foreground=["econ-seismic-events","econ-local-point","econ-local-line","econ-local-fill"].filter(layer=>map.getLayer(layer)&&map.getLayoutProperty(layer,"visibility")!=="none");
    if(foreground.length&&map.queryRenderedFeatures(event.point,{layers:foreground}).length)return;
    closeSearch();const feature=featureAt(event.point);if(!feature)return;
    const p=feature.properties;
    if(feature.layer.id==="econ-tract-hit"){onTract(String(p.geoid));return;}
    const coords=[p.west,p.south,p.east,p.north].map(Number);
    if(coords.every(Number.isFinite))fit([[coords[0],coords[1]],[coords[2],coords[3]]],feature.layer.id==="econ-state-hit"?"":"county");
    if(feature.layer.id==="econ-county-hit"&&fips(p.geoid))void onCounty(p.geoid,false);
  }
  function pointer(event){
    if(!ready||tools?.isDrawing()||map.isMoving())return;
    const now=performance.now();if(now-hoverTime<44)return;hoverTime=now;
    const hit=featureAt(event.point),popup=$(".earth-hover"),p=hit?.properties;
    const next=hit?.layer.id==="econ-county-hit"?p.geoid:"";
    if(hovered!==next){hovered=next;map.setFilter("econ-county-hover",next?["==",["get","geoid"],next]:none);}
    map.getCanvas().style.cursor=hit?"pointer":"";
    if(!hit){popup.hidden=true;return;}
    popup.textContent=p.name+(hit.layer.id==="econ-tract-hit"?" · "+format(p.value):p.abbr?", "+p.abbr:"");
    popup.hidden=false;
    popup.style.left=Math.max(4,Math.min(event.point.x+12,canvas.clientWidth-popup.offsetWidth-10))+"px";
    popup.style.top=Math.max(8,event.point.y-popup.offsetHeight-12)+"px";
  }
  root.addEventListener("click",event=>{
    const target=event.target.closest("[data-earth]"),place=event.target.closest("[data-place]");
    if(target)activate(target.dataset.earth);
    if(place)choosePlace(Number(place.dataset.place));
    if(!event.target.closest(".earth-search"))closeSearch();
  },{signal});
  for(const check of $$("[data-layer]"))check.onchange=()=>{
    if(!ready)return;
    if(check.dataset.layer==="terrain")terrain(check.checked);
    else if(check.dataset.layer==="relief")setGlobeHillshade(map,check.checked);
    else syncLayers();
  };
  $('[data-slider="imagery"]').oninput=imageryOpacity;$('[data-slider="opacity"]').oninput=syncLayers;
  search.oninput=findPlaces;search.onfocus=findPlaces;
  $(".earth-search form").onsubmit=event=>{event.preventDefault();choosePlace(Math.max(0,cursor));};
  search.onkeydown=event=>{
    if(!["ArrowUp","ArrowDown"].includes(event.key)||!matches.length)return;
    event.preventDefault();if(results.hidden)findPlaces();
    cursor=(cursor+(event.key==="ArrowDown"?1:-1)+matches.length)%matches.length;
    for(const el of $$("[data-place]"))el.setAttribute("aria-selected",String(Number(el.dataset.place)===cursor));
    search.setAttribute("aria-activedescendant","earth-place-"+cursor);
    $("#earth-place-"+cursor)?.scrollIntoView({block:"nearest"});
  };
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape")return;
    if(!results.hidden)closeSearch();
    else if(panelName)activate("close");
    else if(root.classList.contains("earth-expanded"))expand(false);
  },{signal});
  async function init(){
    const gl=await loadLibrary();if(signal.aborted)return;
    registerGlobeProtocols(gl);
    initialStyle=globeStyle();
    map=new gl.Map({
      container:canvas,style:initialStyle,center:[-95,28],zoom:globeZoom(canvas.clientWidth,canvas.clientHeight),
      minZoom:-1,maxZoom:GLOBE_LIMITS.maxZoom,maxPitch:75,attributionControl:false,renderWorldCopies:false,
      transformRequest:url=>globeRequest(url,document.baseURI),keyboard:true,hash:false,dragRotate:true,
      pitchWithRotate:true,canvasContextAttributes:{antialias:true,preserveDrawingBuffer:false},
    });
    map.addControl(new gl.AttributionControl({compact:true,customAttribution:"U.S. Census Bureau"}),"bottom-right");
    map.addControl(new gl.ScaleControl({maxWidth:104,unit:"metric"}),"bottom-right");
    map.getCanvas().setAttribute("aria-label","Interactive Census globe. Use arrows to pan, plus and minus to zoom, or Shift and arrows to rotate and tilt.");
    map.on("error",event=>{
      if(signal.aborted)return;
      if(/webgl|shader compilation/i.test(event.error?.message||"")){fallback();return;}
      const source=event.sourceId||event.error?.sourceId;
      const category=source?.startsWith("earth-")?"base":source?.startsWith("econ-federal-")||["econ-dated-modis","econ-seismic-events"].includes(source)?"observation":
        ["econ-states","econ-counties","econ-tracts"].includes(source)?"boundaries":null;
      if(!category||shownWarnings.has(category))return;
      shownWarnings.add(category);
      if(category==="base")notify("Some remote map tiles are unavailable. The local world map and Census data remain available.");
      else if(category==="observation")notify("A requested observation or GIS tile is unavailable for this view.");
      else notify("A boundary layer could not load. You can still select counties below.");
    });
    map.once("style.load",()=>{
      if(signal.aborted)return;
      try{
        installBoundaries(map,base);ready=true;resetProcessing();syncLayers();setActive("orbit");
        if(pendingFly&&bounds){pendingFly=false;go("county");}
        refreshCamera();
      }catch{fallback();}
    });
    map.once("load",()=>{
      if(signal.aborted)return;
      try{
        tools=mountGlobeTools($("[data-globe-tools]"),map,{onModeChange:()=>{$(".earth-hover").hidden=true;}});
      }catch{$("[data-globe-tools]").textContent="GIS tools could not start. The map remains available.";}
    });
    $("[data-globe-tools]").textContent="Loading tools…";
    map.on("click",pick);map.on("mousemove",pointer);
    map.on("mouseout",()=>{$(".earth-hover").hidden=true;});
    map.on("movestart",event=>{$(".earth-hover").hidden=true;if(event.originalEvent)setActive("");});
    map.on("move",()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;refreshCamera();});});
    if(typeof ResizeObserver!=="undefined"){
      observer=new ResizeObserver(()=>{if(!signal.aborted)map.resize();});observer.observe(canvas);
    }
    const res=await fetch(new URL("places.json",base),{credentials:"same-origin",referrerPolicy:"no-referrer",signal});
    if(!res.ok)throw Error("Place search is unavailable.");
    const items=await res.json();if(signal.aborted)return;
    places=items.filter(p=>typeof p.name==="string"&&typeof p.abbr==="string"&&Number.isFinite(p.latitude)&&Number.isFinite(p.longitude));
    for(const p of places)p._query=fold(p.name+" "+p.abbr+" "+p.geoid);
    if(search.value)findPlaces();
  }
  void init().catch(()=>{
    if(signal.aborted)return;
    if(!map)fallback();else{search.disabled=true;search.placeholder="Use the state and county selectors below";notify("The place search index could not load.");}
  });
  return {destroy,setData,clearData,select,setStatus:text=>{
    if(!payload&&!signal.aborted)value.textContent=text||"";
  }};
}
