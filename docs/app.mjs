import {FEED,CITIES,normalize,selectEvents,feedState} from "./catalog.mjs";
import {initMap,updateMap,focusEvent} from "./map.mjs";
const $=id=>document.getElementById(id),PAGE=20;
let catalog=null,results=[],page=0,applied=null,source="snapshot",loading=false;
const fmt=new Intl.NumberFormat("en-IN",{maximumFractionDigits:1});
const ist=new Intl.DateTimeFormat("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"});
const time=n=>ist.format(n)+" IST";
function setCity(){const c=CITIES[$("city").value];if(c){$("lat").value=c.lat;$("lon").value=c.lon}}
$("city").addEventListener("change",setCity);setCity();initMap();
for(const id of ["lat","lon"])$(id).addEventListener("input",()=>{$("city").value="custom"});
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
function filters(){return {lat:$("lat").valueAsNumber,lon:$("lon").valueAsNumber,radius:Number($("radius").value),days:Number($("days").value),mag:Number($("mag").value),sort:$("sort").value}}
function updateStatus(extra=""){
 if(!catalog){$("status").textContent="No catalog available";$("provenance").textContent=extra||"Try refreshing or visit USGS directly.";return}
 $("status").textContent=(source==="live"?"USGS response":"Saved snapshot")+" · "+feedState(catalog.generated);
 $("provenance").textContent="Source generated "+time(catalog.generated)+" · "+catalog.events.length+" validated earthquake records · "+catalog.skipped+" excluded records. "+extra;
}
function apply(f=filters()){
 if(!catalog)return;
 try{results=selectEvents(catalog,f);applied=f;page=0;render();updateMap(results,applied)}catch(e){$("result-note").textContent=e.message}
}
function render(){
 const summary=$("summary");summary.replaceChildren();
 const largest=results.length?Math.max(...results.map(e=>e.mag)):null;
 const nearest=results.length?Math.min(...results.map(e=>e.distance)):null;
 for(const [label,value] of [["Matching reports",String(results.length)],["Largest magnitude",largest===null?"—":fmt.format(largest)],["Nearest epicenter",nearest===null?"—":fmt.format(nearest)+" km"],["Catalog lookback",applied.days+" days"]]){
  const card=node("div","");card.className="stat";card.append(node("span",label),node("strong",value));summary.append(card)
 }
 $("result-note").textContent=results.length?results.length+" recorded earthquakes within "+applied.radius+" km of "+applied.lat.toFixed(3)+", "+applied.lon.toFixed(3)+". Window ends "+time(catalog.generated)+".":"No matching records in this catalog and filter window. This does not mean there were no earthquakes or that the area is safe.";
 const tbody=$("events");tbody.replaceChildren();
 for(const e of results.slice(page*PAGE,(page+1)*PAGE)){
  const tr=node("tr",""),place=node("td","");
  if(e.url){const a=node("a",e.place);a.href=e.url;a.target="_blank";a.rel="noopener noreferrer";place.append(a)}else place.textContent=e.place;
  const locate=node("button","Locate on map");locate.type="button";locate.className="locate secondary";locate.addEventListener("click",()=>focusEvent(e));place.append(locate);
  tr.append(place);
  for(const x of [fmt.format(e.mag),fmt.format(e.distance)+" km",fmt.format(e.depth)+" km",time(e.time),e.status])tr.append(node("td",x));
  tbody.append(tr)
 }
 if(!results.length){const tr=node("tr",""),td=node("td","No matching reports");td.colSpan=6;tr.append(td);tbody.append(tr)}
 $("pageinfo").textContent=results.length?(page*PAGE+1)+"–"+Math.min(results.length,(page+1)*PAGE)+" of "+results.length:"0 results";
 $("prev").disabled=page===0;$("next").disabled=(page+1)*PAGE>=results.length;$("download").disabled=!results.length;
}
$("filters").addEventListener("submit",e=>{e.preventDefault();apply()});
$("prev").addEventListener("click",()=>{if(page>0){page--;render()}});
$("next").addEventListener("click",()=>{if((page+1)*PAGE<results.length){page++;render()}});
$("download").addEventListener("click",()=>{
 const blob=new Blob([JSON.stringify({source:FEED,generated:new Date(catalog.generated).toISOString(),mode:source,filters:applied,disclaimer:"Recorded events only; not hazard assessment",events:results},null,2)],{type:"application/json"});
 const url=URL.createObjectURL(blob),a=node("a","");a.href=url;a.download="aeris-ner-events.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
});
async function retrieve(url){const r=await fetch(url,{signal:AbortSignal.timeout(12000),cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("HTTP "+r.status);return normalize(await r.json())}
async function refresh(){
 if(loading)return;loading=true;$("refresh").disabled=true;
 $("refresh").textContent="Refreshing…";
 try{const next=await retrieve(FEED);if(catalog&&next.generated<catalog.generated)throw new Error("Upstream catalog older than current copy");catalog=next;source="live";updateStatus();apply(applied||filters())}
 catch(e){updateStatus("Live refresh unavailable; retained existing data.")}
 finally{loading=false;$("refresh").disabled=false;$("refresh").textContent="Refresh from USGS"}
}
try{catalog=await retrieve("./snapshot.json");updateStatus();apply()}catch{updateStatus("Saved catalog could not be loaded.")}
await refresh();
