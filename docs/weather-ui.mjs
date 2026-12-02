import {URL_WEATHER,summarize} from "./weather.mjs";
const $=id=>document.getElementById(id);
const fmt=(v,u)=>v===null?"Unavailable":v.toFixed(u==="m³/m³"?3:1)+" "+u;
let busy=false;
function render(v,mode,retrieved){
 $("weather-mode").textContent=mode;
 $("wx-rain24").textContent=fmt(v.rain24,"mm");
 $("wx-rain72").textContent=fmt(v.rain72,"mm");
 $("wx-temp").textContent=fmt(v.temperature,"°C");
 $("wx-soil").textContent=fmt(v.soil,"m³/m³");
 $("weather-time").textContent="Model hour: "+new Date(v.end*1000).toISOString()+" · retrieved: "+new Date(retrieved*1000).toISOString();
}
async function load(){
 if(busy)return;busy=true;$("weather-refresh").disabled=true;
 try{
  const r=await fetch(URL_WEATHER,{signal:AbortSignal.timeout(12000),cache:"no-store",credentials:"omit"});
  if(!r.ok)throw Error("Weather unavailable");
  const now=Math.floor(Date.now()/1000),raw=await r.json();
  render(summarize(raw,now),"REAL SOURCE / MODEL ESTIMATES",now);
 }catch{
  try{
   const r=await fetch("./weather-snapshot.json",{signal:AbortSignal.timeout(5000)});
   if(!r.ok)throw Error("No saved data");
   const d=await r.json();render(summarize(d.payload,d.retrieved),"OFFLINE / SAVED MODEL ESTIMATES",d.retrieved);
  }catch{
   $("weather-mode").textContent="UNAVAILABLE";
   $("weather-time").textContent="No verified weather response. Simulation remains separate.";
   for(const id of ["wx-rain24","wx-rain72","wx-temp","wx-soil"])$(id).textContent="Unavailable";
  }
 }finally{busy=false;$("weather-refresh").disabled=false}
}
$("weather-refresh").addEventListener("click",load);load();
