// A deliberately uncalibrated exercise index. Never use for real-world decisions.
const factors=Object.freeze([
 {key:"rain",label:"24h rainfall input",weight:40,scale:180,unit:"mm"},
 {key:"soil",label:"Soil saturation input",weight:35,scale:100,unit:"%"},
 {key:"move",label:"Displacement input",weight:25,scale:12,unit:"mm"}
]);
export function assessScenario(input){
 if(input?.mode!=="SIMULATION")throw new Error("Assessment accepts synthetic scenarios only");
 const contributions=factors.map(f=>{
  const value=input[f.key];
  if(typeof value!=="number"||!Number.isFinite(value)||value<0||(f.key==="soil"&&value>100))throw new RangeError("Invalid "+f.key);
  return {...f,value,points:f.weight*Math.min(1,value/f.scale)};
 });
 return {mode:"SIMULATION",index:contributions.reduce((n,f)=>n+f.points,0),contributions,
 disclaimer:"Illustrative exercise index; arbitrary weights, not probability, forecast or validated hazard score."};
}
export function scenarioAt(progress){
 if(typeof progress!=="number"||!Number.isFinite(progress))throw new RangeError("Invalid scenario progression");
 const p=Math.max(0,Math.min(100,progress))/100;
 return {mode:"SIMULATION",hours:12*p,rain:24+156*p**1.4,soil:46+48*p,temp:24-4*p,move:12*p**3,stage:p<.2?"Baseline":p<.55?"Increasing rainfall":p<.85?"Saturation exercise":"Peak scenario"};
}
