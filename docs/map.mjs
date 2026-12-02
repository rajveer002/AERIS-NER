import {distanceKm,validPoint} from "./catalog.mjs";
const $=id=>document.getElementById(id);
const empty=()=>({type:"FeatureCollection",features:[]});
const point=(lon,lat,properties={})=>({type:"Feature",geometry:{type:"Point",coordinates:[lon,lat]},properties});
const featureCollection=features=>({type:"FeatureCollection",features});
const reduced=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let map=null,ready=false,events=[],reference=null,cursor=0,timer=null,selected=null,terrain=false,weather=false,weatherTimer=null;
let sceneError=false;
const city=[91.7362,26.1445],pilot=[91.57,25.39];
let rainStrength=0.3;
export function setRainStrength(value){rainStrength=Math.max(0,Math.min(1,value));}
const mapMessage=msg=>{$("map-status").textContent=msg};
function enableControls(on){for(const id of ["map-india","map-region","map-pilot","map-terrain","map-rain","layer-events","layer-radius","layer-reference"])$(id).disabled=!on;updateReplay()}
function updateReplay(){
 const n=events.length,enabled=ready&&n>0;
 $("map-play").disabled=!enabled||n<2;
 $("map-reset").disabled=!enabled;
 $("map-timeline").disabled=!enabled;
 $("map-timeline").max=String(Math.max(0,n-1));
 $("map-timeline").value=String(Math.max(0,cursor));
 $("map-play").textContent=timer?"Pause":"Play history";
 $("map-play").setAttribute("aria-pressed",String(Boolean(timer)));
 const e=events[cursor];
 $("map-time").textContent=e?new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"}).format(e.time)+" IST · "+(cursor+1)+" of "+n:"No matching recorded events";
}
function stop(){if(timer){clearInterval(timer);timer=null}updateReplay()}
function src(id,data){const source=map?.getSource(id);if(source)source.setData(data)}
function ring(lat,lon,radius){
 const a=radius/6371.0088,r=Math.PI/180,p=lat*r,l=lon*r,coords=[];
 for(let i=0;i<=100;i++){
  const b=i*2*Math.PI/100;
  const q=Math.asin(Math.sin(p)*Math.cos(a)+Math.cos(p)*Math.sin(a)*Math.cos(b));
  const z=l+Math.atan2(Math.sin(b)*Math.sin(a)*Math.cos(p),Math.cos(a)-Math.sin(p)*Math.sin(q));
  coords.push([z/r,q/r]);
 }
 return {type:"Feature",geometry:{type:"LineString",coordinates:coords},properties:{}};
}
function render(){
 if(!ready)return;
 const visible=events.slice(0,cursor+1);
 src("aeris-events",featureCollection(visible.map(e=>point(e.lon,e.lat,{id:e.id,mag:e.mag,depth:e.depth}))));
 const e=selected||(cursor<events.length-1?events[cursor]:null);
 src("aeris-selected",e?featureCollection([point(e.lon,e.lat)]):empty());
 src("aeris-reference",reference?featureCollection([point(reference.lon,reference.lat)]):empty());
 const radius=reference&&Math.abs(reference.lat)<75&&Math.abs(reference.lon)<150?ring(reference.lat,reference.lon,reference.radius):null;
 src("aeris-radius",radius?featureCollection([radius]):empty());
 updateReplay();
}
function details(e){
 const panel=$("map-event");panel.replaceChildren();
 if(!e){panel.textContent="Select an earthquake marker to inspect its source record.";return}
 const title=document.createElement("strong");title.textContent=e.place;
 const meta=document.createElement("span");meta.textContent="M "+e.mag+" · "+e.depth.toFixed(1)+" km depth · "+e.distance.toFixed(1)+" km from reference";
 panel.append(title,meta);
 if(e.url){const a=document.createElement("a");a.href=e.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Official event record ↗";panel.append(a)}
}
function fly(center,zoom,pitch=0,bearing=0){if(!ready)return;map.stop();map.flyTo({center:[center[0],Math.max(-85,Math.min(85,center[1]))],zoom,pitch,bearing,duration:reduced()?0:1600,essential:false})}
function addLayers(){
 for(const id of ["aeris-radius","aeris-reference","aeris-events","aeris-selected","aeris-rain"])map.addSource(id,{type:"geojson",data:empty()});
 map.addLayer({id:"aeris-radius-line",type:"line",source:"aeris-radius",paint:{"line-color":"#0b9d97","line-width":2,"line-dasharray":[3,3],"line-opacity":.85}});
 map.addLayer({id:"aeris-rain-cells",type:"circle",source:"aeris-rain",paint:{"circle-radius":["get","size"],"circle-color":"#3498db","circle-opacity":.27,"circle-blur":.65}});
 map.addLayer({id:"aeris-quakes",type:"circle",source:"aeris-events",paint:{"circle-radius":["interpolate",["linear"],["get","mag"],2.5,5,4,9,6,17,8,25],"circle-color":["interpolate",["linear"],["get","mag"],2.5,"#44b7a7",4,"#f0b44d",6,"#d95744",8,"#962e54"],"circle-stroke-width":1.3,"circle-stroke-color":"#fff","circle-opacity":.88}});
 map.addLayer({id:"aeris-reference-point",type:"circle",source:"aeris-reference",paint:{"circle-radius":7,"circle-color":"#17495b","circle-stroke-width":3,"circle-stroke-color":"#fff"}});
 map.addLayer({id:"aeris-highlight",type:"circle",source:"aeris-selected",paint:{"circle-radius":20,"circle-color":"#fff","circle-opacity":0,"circle-stroke-width":2.5,"circle-stroke-color":"#164e63"}});
 map.addSource("aeris-dem",{type:"raster-dem",tiles:["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],tileSize:256,maxzoom:12,encoding:"terrarium",attribution:"Elevation: AWS Open Data / Terrarium"});
 map.addLayer({id:"aeris-relief",type:"hillshade",source:"aeris-dem",layout:{visibility:"none"},paint:{"hillshade-exaggeration":0.55,"hillshade-shadow-color":"#354957","hillshade-highlight-color":"#f3f3ec"}}, "aeris-radius-line");
 map.on("click","aeris-quakes",ev=>{const id=ev.features?.[0]?.properties?.id,e=events.find(x=>x.id===id);if(e){stop();selected=e;details(e);render()}});
 map.on("mouseenter","aeris-quakes",()=>{map.getCanvas().style.cursor="pointer"});
 map.on("mouseleave","aeris-quakes",()=>{map.getCanvas().style.cursor=""});
}
export function initMap(){
 enableControls(false);
 if(!window.maplibregl){mapMessage("Map library unavailable. The event table remains usable.");return}
 try{
  map=new maplibregl.Map({container:"aeris-map",style:"https://tiles.openfreemap.org/styles/liberty",center:[80,23],zoom:3.6,maxPitch:75,attributionControl:true,renderWorldCopies:false});
  map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),"top-right");
  if(typeof ResizeObserver!=="undefined"){const observer=new ResizeObserver(()=>map.resize());observer.observe($("aeris-map"));window.addEventListener("pagehide",()=>observer.disconnect(),{once:true})}
  const timeout=setTimeout(()=>{if(!ready)mapMessage("Map tiles or WebGL unavailable. Use the event table below; retry by reloading.")},15000);
  map.on("error",()=>{sceneError=true;mapMessage(ready?"Map or elevation tile request failed; some geography may be missing. Event table remains available.":"Map data unavailable or still loading; event table remains available.")});
  map.once("load",()=>{clearTimeout(timeout);try{addLayers();ready=true;enableControls(true);mapMessage(sceneError?"Map loaded with tile errors. Geography may be incomplete.":"Interactive map · observed events only");render()}catch(e){mapMessage("Map initialization failed; use the event table.");console.warn(e)}});
 }catch(e){mapMessage("WebGL map unavailable. The event table remains usable.")}
}
export function updateMap(list,filters){
 stop();events=[...list].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id));reference=filters;cursor=Math.max(0,events.length-1);selected=null;details(null);render();
}
export function focusEvent(e){
 if(!ready){mapMessage("Map not available yet; open the official event link instead.");return}
 stop();cursor=events.length-1;selected=e;details(e);render();fly([e.lon,e.lat],Math.max(6,map.getZoom()),terrain?55:0);
}
function view(label,center,zoom,pitch=0,bearing=0){
 $("view-label").textContent="VIEW / "+label;fly(center,zoom,pitch,bearing);
}
function setTerrain(on){
 if(!ready)return;try{
 map.setTerrain(on?{source:"aeris-dem",exaggeration:1.25}:null);
 map.setLayoutProperty("aeris-relief","visibility",on?"visible":"none");
 terrain=on;$("map-terrain").setAttribute("aria-pressed",String(on));$("map-terrain").textContent=on?"Flat map":"3D terrain";
 }catch{terrain=false;mapMessage("Elevation layer unavailable. Flat map remains available.")}
}
$("map-india").addEventListener("click",()=>{setTerrain(false);view("INDIA OVERVIEW",[80,23],3.6)});
$("map-region").addEventListener("click",()=>{setTerrain(false);view("NER REGIONAL FOCUS",[92.6,26],5.9)});
$("map-pilot").addEventListener("click",()=>{setTerrain(true);view("3D PILOT TERRAIN / MEGHALAYA",pilot,11,62,-28)});
$("map-terrain").addEventListener("click",()=>{setTerrain(!terrain);if(terrain)view("3D TERRAIN",pilot,10.8,60,-20);else view("NER REGIONAL FOCUS",[92.6,26],5.9)});
for(const [control,layers] of [["layer-events",["aeris-quakes","aeris-highlight"]],["layer-radius",["aeris-radius-line"]],["layer-reference",["aeris-reference-point"]]]){
 $(control).addEventListener("change",()=>{if(ready)for(const layer of layers)map.setLayoutProperty(layer,"visibility",$(control).checked?"visible":"none")});
}
$("map-play").addEventListener("click",()=>{
 if(!ready||events.length<2)return;
 if(timer){stop();return}
 if(cursor>=events.length-1)cursor=0;
 selected=null;details(events[cursor]);render();
 timer=setInterval(()=>{if(cursor>=events.length-1){stop();return}cursor++;details(events[cursor]);render();if(cursor>=events.length-1)stop()},reduced()?1100:700);updateReplay();
});
$("map-reset").addEventListener("click",()=>{stop();cursor=events.length-1;selected=null;details(null);render()});
$("map-timeline").addEventListener("input",()=>{const next=Number($("map-timeline").value);stop();cursor=next;selected=null;details(events[cursor]);render()});
$("map-rain").addEventListener("click",()=>{
 if(!ready)return;weather=!weather;$("map-rain").setAttribute("aria-pressed",String(weather));$("map-rain").textContent=weather?"Hide demo rain":"Demo rain";
 $("rain-label").hidden=!weather;
 if(weatherTimer){clearInterval(weatherTimer);weatherTimer=null}
 if(!weather){src("aeris-rain",empty());return}
 let t=0;
 function draw(){const c=pilot;const cells=Array.from({length:12},(_,i)=>point(c[0]+Math.sin(i*2.3+t)*1.2,Math.max(-85,Math.min(85,c[1]+Math.cos(i*1.9+t)*.7)),{size:12+(i%4)*10+rainStrength*65}));src("aeris-rain",featureCollection(cells));t+=.07}
 draw();if(!reduced())weatherTimer=setInterval(draw,100);
});
window.addEventListener("pagehide",()=>{stop();if(weatherTimer)clearInterval(weatherTimer)});
