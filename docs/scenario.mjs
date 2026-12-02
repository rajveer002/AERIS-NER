import {setRainStrength} from "./map.mjs";
import {scenarioAt,assessScenario} from "./assessment.mjs";
const $=id=>document.getElementById(id);
let timer=null;
function render(){
 const p=Number($("scenario-progress").value),v=scenarioAt(p);
 $("scenario-stage").textContent=v.stage;$("scenario-time").textContent=v.hours.toFixed(1)+" h / simulated";
 $("sim-rain").textContent=v.rain.toFixed(1)+" mm/24h";$("sim-soil").textContent=v.soil.toFixed(1)+"%";
 $("sim-temp").textContent=v.temp.toFixed(1)+" °C";$("sim-move").textContent=v.move.toFixed(1)+" mm";
 const assessment=assessScenario(v);
 $("exercise-score").textContent=assessment.index.toFixed(1)+" / 100";
 $("exercise-score-bar").value=assessment.index;
 const drivers=$("exercise-drivers");drivers.replaceChildren();
 for(const f of assessment.contributions){
  const row=document.createElement("div");row.className="driver-row";
  const label=document.createElement("span");label.textContent=f.label;
  const value=document.createElement("strong");value.textContent=f.points.toFixed(1)+" / "+f.weight;
  row.append(label,value);drivers.append(row);
 }
 setRainStrength(p/100);
}
function pause(){if(timer!==null)clearInterval(timer);timer=null;$("scenario-start").disabled=false;$("scenario-pause").disabled=true}
function start(){if(timer!==null)return;if(Number($("scenario-progress").value)>=100)$("scenario-progress").value="0";const rain=$("map-rain");if(!rain.disabled&&rain.getAttribute("aria-pressed")!=="true")rain.click();$("scenario-start").disabled=true;$("scenario-pause").disabled=false;timer=setInterval(()=>{const p=Math.min(100,Number($("scenario-progress").value)+Number($("scenario-speed").value));$("scenario-progress").value=String(p);render();if(p>=100)pause()},400)}
$("scenario-start").addEventListener("click",start);$("scenario-pause").addEventListener("click",pause);
$("scenario-reset").addEventListener("click",()=>{pause();$("scenario-progress").value="0";render();const rain=$("map-rain");if(rain.getAttribute("aria-pressed")==="true")rain.click()});
$("scenario-progress").addEventListener("input",()=>{pause();render()});window.addEventListener("pagehide",pause);render();
