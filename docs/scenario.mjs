import {setRainStrength} from "./map.mjs";
const $=id=>document.getElementById(id);
let timer=null;
export function scenarioAt(progress){
 const p=Math.max(0,Math.min(100,progress))/100;
 return {hours:12*p,rain:24+156*p**1.4,soil:46+48*p,temp:24-4*p,move:12*p**3,stage:p<.2?"Baseline":p<.55?"Increasing rainfall":p<.85?"Saturation exercise":"Peak scenario"};
}
function render(){
 const p=Number($("scenario-progress").value),v=scenarioAt(p);
 $("scenario-stage").textContent=v.stage;$("scenario-time").textContent=v.hours.toFixed(1)+" h / simulated";
 $("sim-rain").textContent=v.rain.toFixed(1)+" mm/24h";$("sim-soil").textContent=v.soil.toFixed(1)+"%";
 $("sim-temp").textContent=v.temp.toFixed(1)+" °C";$("sim-move").textContent=v.move.toFixed(1)+" mm";
 setRainStrength(p/100);
}
function pause(){if(timer!==null)clearInterval(timer);timer=null;$("scenario-start").disabled=false;$("scenario-pause").disabled=true}
function start(){if(timer!==null)return;if(Number($("scenario-progress").value)>=100)$("scenario-progress").value="0";const rain=$("map-rain");if(!rain.disabled&&rain.getAttribute("aria-pressed")!=="true")rain.click();$("scenario-start").disabled=true;$("scenario-pause").disabled=false;timer=setInterval(()=>{const p=Math.min(100,Number($("scenario-progress").value)+Number($("scenario-speed").value));$("scenario-progress").value=String(p);render();if(p>=100)pause()},400)}
$("scenario-start").addEventListener("click",start);$("scenario-pause").addEventListener("click",pause);
$("scenario-reset").addEventListener("click",()=>{pause();$("scenario-progress").value="0";render();const rain=$("map-rain");if(rain.getAttribute("aria-pressed")==="true")rain.click()});
$("scenario-progress").addEventListener("input",()=>{pause();render()});window.addEventListener("pagehide",pause);render();
