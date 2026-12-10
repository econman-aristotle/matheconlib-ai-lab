// All URLs are public data endpoints. Never attach a site password or API key.
const NASA = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/";
const BLUE = NASA + "BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/";
const WELD = NASA + "Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual/default/2000-12-01/GoogleMapsCompatible_Level12/";
const NATIONAL = "https://basemap.nationalmap.gov/arcgis/rest/services/";
const TERRARIUM = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/";
const local = new URL("./globe-assets/world/", import.meta.url).href;
const registration = new WeakSet();
const protocol = "econsolve-raster";

export const GLOBE_LIMITS = Object.freeze({
  minZoom:0, defaultZoom:2, maxZoom:19, terrainMaxZoom:15,
  usMaxZoom:16, landsatMaxZoom:12, blueMarbleMaxZoom:8
});
export const GLOBE_CREDITS = Object.freeze([
  {name:"NASA Earth Observatory",url:"https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/"},
  {name:"NASA GIBS · Landsat WELD",url:"https://nasa-gibs.github.io/gibs-api-docs/access-basics/"},
  {name:"USDA & USGS The National Map",url:"https://www.usgs.gov/programs/national-geospatial-program/national-map"},
  {name:"Mapzen terrain contributors",url:"https://github.com/tilezen/joerd/blob/master/docs/attribution.md"}
]);
const credit = i => '<a href="'+GLOBE_CREDITS[i].url+'" target="_blank" rel="noopener noreferrer">'+GLOBE_CREDITS[i].name+'</a>';
const raster = (url,minzoom,maxzoom,attribution) => ({
  type:"raster",tiles:[url],tileSize:256,scheme:"xyz",minzoom,maxzoom,attribution
});
const dem = () => ({
  type:"raster-dem",tiles:[TERRARIUM+"{z}/{x}/{y}.png"],tileSize:256,
  encoding:"terrarium", minzoom:0, maxzoom:GLOBE_LIMITS.terrainMaxZoom,attribution:credit(3)
});
export function globeSources() {
  const us = key => ({...raster(protocol+"://"+key+"/{z}/{x}/{y}",6,GLOBE_LIMITS.usMaxZoom,credit(2)),
    bounds:[-180,17,-64,72]});
  return {
    "earth-overview":raster(local+"{z}/{x}/{y}.jpg",0,2,credit(0)),
    "earth-global":raster(BLUE+"{z}/{y}/{x}.jpeg",3,GLOBE_LIMITS.blueMarbleMaxZoom,credit(0)),
    "earth-landsat":{...raster(protocol+"://landsat/{z}/{x}/{y}",8,GLOBE_LIMITS.landsatMaxZoom,credit(1)),
      bounds:[-180,-60,180,76]},
    "earth-us-photo":us("photo"),"earth-us-topo":us("topo"),
    // MapLibre terrain and hillshade must use independent source caches.
    "earth-dem":dem(),"earth-shade":dem()
  };
}
const visible = state => state ? "visible" : "none";
const opacity = (start,end,alpha=1) => ["interpolate",["linear"],["zoom"],start,0,end,alpha];
const imageLayer = (id,show,paint={}) => ({
  id,type:"raster",source:id,layout:{visibility:visible(show)},
  paint:{"raster-fade-duration":150,"raster-resampling":"linear",...paint}
});
export function globeLayers({base="imagery",hillshade=false}={}) {
  return [
    {id:"earth-ocean",type:"background",paint:{"background-color":"#09243c"}},
    imageLayer("earth-overview",true,{"raster-fade-duration":0}),
    imageLayer("earth-global",true,{"raster-opacity":opacity(1.7,2.5)}),
    imageLayer("earth-landsat",true,{"raster-opacity":opacity(7.5,9.4,.96)}),
    imageLayer("earth-us-photo",base!=="topo",{"raster-opacity":opacity(6.6,8.25)}),
    imageLayer("earth-us-topo",base==="topo",{"raster-opacity":opacity(5.5,7.2)}),
    {id:"earth-shade",type:"hillshade",source:"earth-shade",minzoom:4,
      layout:{visibility:visible(hillshade)},paint:{
        "hillshade-exaggeration":.44,"hillshade-shadow-color":"#172837",
        "hillshade-highlight-color":"#fff8da","hillshade-accent-color":"#4e625d",
        "hillshade-illumination-anchor":"map","hillshade-illumination-direction":315}}
  ];
}
export function globeStyle(options={}) {
  if(globalThis.maplibregl?.addProtocol)registerGlobeProtocols(globalThis.maplibregl);
  const style={version:8,name:"EconSolve Earth",projection:{type:"globe"},
    sky:{"sky-color":"#061220","horizon-color":"#91c9e8","fog-color":"#c8ddea",
      "fog-ground-blend":.18,"horizon-fog-blend":.24,"sky-horizon-blend":.38,
      "atmosphere-blend":["interpolate",["linear"],["zoom"],0,1,5,.85,9,.12,13,0]},
    sources:globeSources(),layers:globeLayers(options)};
  if(options.terrain) style.terrain={source:"earth-dem",exaggeration:1.25};
  return style;
}
export function setGlobeBase(map,base){
  map.setLayoutProperty("earth-us-photo","visibility",visible(base!=="topo"));
  map.setLayoutProperty("earth-us-topo","visibility",visible(base==="topo"));
}
export function setGlobeHillshade(map,enabled){
  map.setLayoutProperty("earth-shade","visibility",visible(enabled));
}
export function setGlobeTerrain(map,enabled,exaggeration=1.25){
  const scale=Number.isFinite(exaggeration)?Math.min(5,Math.max(0,exaggeration)):1.25;
  map.setTerrain(enabled?{source:"earth-dem",exaggeration:scale}:null);
}

// The bounding boxes prevent map navigation in other countries from repeatedly
// requesting unavailable U.S. tiles. Some border and island tiles are still sparse.
const regions=[[-125,24,-66,50],[-180,50,-129,72],[-161,18,-154,23],[-68,17,-64,19]];
function intersectsUS(z,x,y){
  const width=2**z;
  const lon=x=>x/width*360-180;
  const lat=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/width)))*180/Math.PI;
  return regions.some(([w,s,e,n])=>lon(x+1)>w && lon(x)<e && lat(y)>s && lat(y+1)<n);
}
export function detailTileURL(path) {
  const match=/^econsolve-raster:\/\/(landsat|photo|topo)\/([0-9]{1,2})\/([0-9]{1,6})\/([0-9]{1,6})$/.exec(path);
  if(!match) throw Error("Unsupported EconSolve map tile");
  const kind=match[1], [z,x,y]=match.slice(2).map(Number);
  const global=kind==="landsat";
  if(z<(global?8:6)||z>(global?12:16)||x>=2**z||y>=2**z) throw Error("Invalid map tile coordinates");
  if(global) return WELD+z+"/"+y+"/"+x+".jpeg";
  if(!intersectsUS(z,x,y))return null;
  return NATIONAL+(kind==="photo"?"USGSImageryOnly":"USGSTopo")+"/MapServer/tile/"+z+"/"+y+"/"+x;
}
function canvas256(){
  if(typeof OffscreenCanvas!=="undefined")return new OffscreenCanvas(256,256);
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;return canvas;
}
async function png(canvas){
  const blob=canvas.convertToBlob?await canvas.convertToBlob({type:"image/png"}):
    await new Promise((resolve,reject)=>canvas.toBlob(image=>image?resolve(image):reject(Error("Raster encoding failed")),"image/png"));
  return blob.arrayBuffer();
}
let blank;
async function transparent(){
  blank??=png(canvas256());
  // Workers may transfer the buffer, so each response must own its copy.
  return {data:(await blank).slice(0)};
}
async function showNoData(bytes){
  // The historical Global WELD mosaic uses opaque black for gaps, including
  // open water. Let the Blue Marble bathymetry show through those pixels.
  if(typeof createImageBitmap!=="function")return bytes;
  const bitmap=await createImageBitmap(new Blob([bytes],{type:"image/jpeg"}));
  const canvas=canvas256(), ctx=canvas.getContext("2d",{willReadFrequently:true});
  try{ctx.drawImage(bitmap,0,0);}finally{bitmap.close();}
  const pixels=ctx.getImageData(0,0,256,256), data=pixels.data;
  let changed=false;
  for(let i=0;i<data.length;i+=4){
    if(data[i]<=3&&data[i+1]<=3&&data[i+2]<=3){data[i+3]=0;changed=true;}
  }
  if(!changed)return bytes;
  ctx.putImageData(pixels,0,0);
  return png(canvas);
}
export function registerGlobeProtocols(maplibre){
  if(registration.has(maplibre))return;
  maplibre.addProtocol(protocol,async ({url},controller)=>{
    const target=detailTileURL(url);
    if(!target)return transparent();
    const response=await fetch(target,{signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if(response.status===404||response.status===204)return transparent();
    if(!response.ok)throw Error("Map source returned HTTP "+response.status);
    if(!/^image\/(?:jpeg|png)/i.test(response.headers.get("Content-Type")||""))throw Error("Map source returned a non-image response");
    const bytes=await response.arrayBuffer();
    return {data:target.startsWith(WELD)?await showNoData(bytes):bytes,
      cacheControl:response.headers.get("Cache-Control")||undefined};
  });
  registration.add(maplibre);
}
