export const URL_WEATHER="https://api.open-meteo.com/v1/forecast?latitude=25.39&longitude=91.57&hourly=rain,temperature_2m,soil_moisture_0_to_1cm&past_days=3&forecast_days=1&timezone=GMT&timeformat=unixtime";
const number=n=>typeof n==="number"&&Number.isFinite(n);
export function summarize(raw,asOf){
 const h=raw?.hourly,u=raw?.hourly_units;
 if(!number(asOf)||!Array.isArray(h?.time)||u?.time!=="unixtime"||u?.rain!=="mm"||u?.soil_moisture_0_to_1cm!=="m³/m³"&&u?.soil_moisture_0_to_1cm!=="m3/m3"||!["°C","C"].includes(u?.temperature_2m))throw new Error("Unexpected weather data or units");
 for(const key of ["rain","temperature_2m","soil_moisture_0_to_1cm"])if(!Array.isArray(h[key])||h[key].length!==h.time.length)throw new Error("Incomplete weather series");
 const end=Math.floor(asOf/3600)*3600,idx=h.time.indexOf(end);
 if(idx<0)throw new Error("No current completed hourly time");
 const sum=n=>{
  if(idx<n-1)return null;
  let total=0;
  for(let i=idx-n+1;i<=idx;i++){if(h.time[i]!==end-(idx-i)*3600||!number(h.rain[i])||h.rain[i]<0)return null;total+=h.rain[i]}
  return total;
 };
 return {end,rain24:sum(24),rain72:sum(72),temperature:number(h.temperature_2m[idx])?h.temperature_2m[idx]:null,soil:number(h.soil_moisture_0_to_1cm[idx])&&h.soil_moisture_0_to_1cm[idx]>=0&&h.soil_moisture_0_to_1cm[idx]<=1?h.soil_moisture_0_to_1cm[idx]:null};
}
