const feed="https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson";
const nasa="https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/";
const day=864e5;
export const observedLayersMarkup='<details class="geo-field-group" data-earth-history><summary>Earth observations</summary><label class="geo-field-check"><input type="checkbox" data-observe-day>Dated satellite imagery</label><label>NASA MODIS observation date (UTC)<input type="date" data-image-day min="2000-02-24" value="2026-12-02"></label><p data-image-note>Choose a date for the Terra true-color mosaic. Clouds and gaps are part of the observation.</p><label class="geo-field-check"><input type="checkbox" data-quakes>Earthquakes · past 7 days</label><button type="button" data-refresh-quakes disabled>Refresh events</button><p data-quake-note role="status">USGS events of magnitude 2.5 or greater. Click an event to inspect its time and magnitude.</p></details>';
export function satelliteDateURL(date,today=new Date().toISOString().slice(0,10)){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<"2000-02-24"||date>today)return null;
  const t=Date.parse(date+"T00:00:00Z");if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date)return null;
  return nasa+date+"/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpeg";
}
export function seismicData(doc){
  if(doc?.type!=="FeatureCollection"||!Array.isArray(doc.features)||doc.features.length>25000||!Number.isFinite(doc.metadata?.generated))throw Error("The USGS feed is unavailable.");
  const features=doc.features.flatMap(f=>{
    const p=f?.properties,g=f?.geometry,c=g?.coordinates;
    if(g?.type!=="Point"||!Array.isArray(c)||!Number.isFinite(c[0])||!Number.isFinite(c[1])||Math.abs(c[0])>180||Math.abs(c[1])>90||!Number.isFinite(p?.mag)||p.mag<2.5||!Number.isFinite(p.time)||Math.abs(p.time)>100_000_000*day||p.time<doc.metadata.generated-7*day||p.time>doc.metadata.generated||(p.type&&p.type!=="earthquake"))return [];
    return [{type:"Feature",geometry:{type:"Point",coordinates:[c[0],c[1]]},properties:{magnitude:p.mag,place:String(p.place||"Unspecified location").slice(0,180),time:new Date(p.time).toISOString()}}];
  });
  return {type:"FeatureCollection",features};
}
export function mountEarthObservations(host,map){
  const $=s=>host.querySelector(s);
  const sat=$("[data-observe-day]"),input=$("[data-image-day]"),quake=$("[data-quakes]"),refresh=$("[data-refresh-quakes]");
  const imageId="econ-dated-modis",seisId="econ-seismic-events";let pending,features=null,dead=false;
  input.max=new Date().toISOString().slice(0,10);
  function remove(id){if(map.getLayer(id))map.removeLayer(id);if(map.getSource(id))map.removeSource(id);}
  function drawImage(){
    remove(imageId);if(!sat.checked){$("[data-image-note]").textContent="Dated imagery is off. Choose a date to inspect a different observation.";return;}
    const url=satelliteDateURL(input.value);if(!url){$("[data-image-note]").textContent="Choose a valid past date on or after February 24, 2000.";return;}
    map.addSource(imageId,{type:"raster",tiles:[url],tileSize:256,minzoom:0,maxzoom:9,attribution:'<a href="https://www.earthdata.nasa.gov/data/tools/gibs">NASA Terra / MODIS GIBS</a>'});
    const before=["econ-state-hit","econ-county-line","econ-local-fill"].find(id=>map.getLayer(id));
    map.addLayer({id:imageId,type:"raster",source:imageId,paint:{"raster-opacity":.88}},before);
    $("[data-image-note]").textContent="Requested observation for "+input.value+" UTC. Coverage varies by date and location; this layer can contain clouds or gaps.";
  }
  function drawEvents(){
    if(!quake.checked||!features)return;
    if(map.getSource(seisId)){map.getSource(seisId).setData(features);return;}
    map.addSource(seisId,{type:"geojson",data:features,attribution:'<a href="https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php">USGS Earthquake Hazards Program</a>'});
    map.addLayer({id:seisId,source:seisId,type:"circle",paint:{"circle-radius":["interpolate",["linear"],["get","magnitude"],2.5,3,5,7,8,13],"circle-color":"#ff8530","circle-opacity":.82,"circle-stroke-width":1.3,"circle-stroke-color":"#fff0c6"}});
  }
  async function load(){
    pending?.abort();if(!quake.checked){features=null;remove(seisId);refresh.disabled=true;$("[data-quake-note]").textContent="Earthquake markers are off.";return;}
    const request=new AbortController();pending=request;refresh.disabled=true;$("[data-quake-note]").textContent="Loading the latest seven-day USGS feed…";
    try{
      const res=await fetch(feed,{signal:AbortSignal.any([request.signal,AbortSignal.timeout(15000)]),credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});if(!res.ok)throw Error();
      const data=await res.json();if(dead||request.signal.aborted||!quake.checked)return;features=seismicData(data);drawEvents();
      $("[data-quake-note]").textContent=features.features.length+" earthquakes · USGS feed updated "+new Date(data.metadata.generated).toISOString().replace("T"," ").slice(0,19)+" UTC.";
    }catch{if(!dead&&!request.signal.aborted)$("[data-quake-note]").textContent=features?"Refresh unavailable. Showing the previously loaded events.":"USGS events are temporarily unavailable.";}
    finally{if(!dead&&request===pending)refresh.disabled=!quake.checked;}
  }
  const restore=()=>{if(!dead){drawImage();drawEvents();}};
  const click=ev=>{if(!map.getLayer(seisId))return;const f=map.queryRenderedFeatures(ev.point,{layers:[seisId]})[0];if(f)$("[data-quake-note]").textContent="M"+f.properties.magnitude+" · "+f.properties.place+" · "+f.properties.time;};
  sat.onchange=drawImage;input.onchange=()=>{if(sat.checked)drawImage();};quake.onchange=load;refresh.onclick=load;
  map.on("click",click);map.on("style.load",restore);
  return ()=>{dead=true;pending?.abort();map.off("click",click);map.off("style.load",restore);remove(imageId);remove(seisId);};
}
