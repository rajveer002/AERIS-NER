export const FEED="https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_month.geojson";
export const CITIES=Object.freeze({
  guwahati:{name:"Guwahati",lat:26.1445,lon:91.7362},
  shillong:{name:"Shillong",lat:25.5788,lon:91.8933},
  imphal:{name:"Imphal",lat:24.817,lon:93.9368},
  aizawl:{name:"Aizawl",lat:23.7271,lon:92.7176},
  gangtok:{name:"Gangtok",lat:27.3389,lon:88.6065},
  kohima:{name:"Kohima",lat:25.6751,lon:94.1086},
  itanagar:{name:"Itanagar",lat:27.0844,lon:93.6053},
  agartala:{name:"Agartala",lat:23.8315,lon:91.2868}
});
const finite=n=>typeof n==="number"&&Number.isFinite(n);
export function validPoint(lat,lon){return finite(lat)&&finite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180}
export function distanceKm(lat,lon,lat2,lon2){
  if(!validPoint(lat,lon)||!validPoint(lat2,lon2))throw new RangeError("Invalid coordinates");
  const r=Math.PI/180,a=(lat2-lat)*r,b=(lon2-lon)*r;
  const h=Math.sin(a/2)**2+Math.cos(lat*r)*Math.cos(lat2*r)*Math.sin(b/2)**2;
  return 6371.0088*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
export function normalize(raw){
  if(raw?.type!=="FeatureCollection"||!Array.isArray(raw.features)||!finite(raw.metadata?.generated)||raw.metadata.generated<=0||raw.metadata.generated>8.64e15)throw new Error("Invalid USGS feed");
  const events=new Map();let skipped=0;
  for(const f of raw.features){
    const p=f?.properties,c=f?.geometry?.coordinates;
    if(p?.type!=="earthquake"||f?.geometry?.type!=="Point"||!Array.isArray(c)||!validPoint(c[1],c[0])||!finite(c[2])||!finite(p.mag)||!finite(p.time)||p.time<=0||p.time>8.64e15||typeof f.id!=="string"||!f.id){skipped++;continue}
    let url=null;
    try{const u=new URL(p.url);if(u.protocol==="https:"&&u.hostname==="earthquake.usgs.gov")url=u.href}catch{}
    const e={id:f.id,place:typeof p.place==="string"?p.place:"Location description unavailable",lat:c[1],lon:c[0],depth:c[2],mag:p.mag,time:p.time,updated:finite(p.updated)?p.updated:p.time,status:typeof p.status==="string"?p.status:"unknown",url};
    if(!events.has(e.id)||events.get(e.id).updated<e.updated)events.set(e.id,e);
  }
  return {generated:raw.metadata.generated,events:[...events.values()],skipped};
}
export function selectEvents(catalog,{lat,lon,radius,days,mag,sort}){
  if(!validPoint(lat,lon)||!finite(radius)||radius<=0||!finite(days)||days<=0||!finite(mag)||!["nearest","recent","magnitude"].includes(sort))throw new RangeError("Invalid filters");
  const start=catalog.generated-days*86400000;
  return catalog.events.filter(e=>e.time>=start&&e.time<=catalog.generated+300000&&e.mag>=mag)
    .map(e=>({...e,distance:distanceKm(lat,lon,e.lat,e.lon)})).filter(e=>e.distance<=radius)
    .sort((a,b)=> (sort==="nearest"?a.distance-b.distance:sort==="magnitude"?b.mag-a.mag:b.time-a.time)||a.id.localeCompare(b.id));
}
export function feedState(generated,now=Date.now()){
  const age=now-generated;
  if(age< -300000)return "clock mismatch";
  return age>3600000?"older than one hour":"recent";
}
