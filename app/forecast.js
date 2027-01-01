// Fetches seven days of public forecasts. Times come back as local wall-clock strings.
// NOAA can answer OK with an empty list, so each list must have about a week in it.
const TIDE=['9414131','9414275','9414290','9415469','9415625','9413745','9441102','9437540','9435385','9433445','9419750','9418767'],CURR=['PCT0256','PCT0286','PCT1316','PCT1096','PCT1081','PCT1066'];
const SEA={linda:[37.6,-122.52],pillar:[37.48,-122.5],ocean:[37.75,-122.54],baker:[37.795,-122.51],lawson:[38.23,-123],doran:[38.29,-123.04],cruz:[36.94,-122.02],wa:[46.9,-124.25],orn:[45.56,-124.05],orc:[44.61,-124.15],ors:[43.67,-124.3],cc:[41.72,-124.25],eur:[40.78,-124.27]};
const AIR={hmb:[37.502,-122.482],sf:[37.79,-122.485],bod:[38.3,-123.04],cruz:[36.96,-122.02],wa:[46.9,-124.11],orn:[45.56,-123.91],orc:[44.62,-124.05],ors:[43.68,-124.18],cc:[41.75,-124.19],eur:[40.79,-124.19]},ZONES=['CAZ006','CAZ505','CAZ509','CAZ529','ORZ102','ORZ103','ORZ021','WAZ331','CAZ101','CAZ103'];
async function loadAll(d0){
 const q=x=>new Date(Date.parse(d0+'T00:00Z')+x*864e5).toISOString().slice(0,10),z=x=>q(x).replace(/-/g,'');
 const j=async(u,ok,n=2)=>{try{const r=await(await fetch(u)).json();if(!ok(r))throw Error('no data: '+u);return r}catch(e){if(!n)throw e;await new Promise(r=>setTimeout(r,n==2?1000:4000));return j(u,ok,n-1)}};
 const noaa=(s,p)=>`https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?begin_date=${z(-1)}&end_date=${z(7)}&station=${s}&time_zone=lst_ldt&units=english&format=json&${p}`;
 // One request for all places: Open-Meteo refuses bursts of separate ones.
 const all=async(o,u,ok,f)=>{const E=Object.entries(o),c=i=>E.map(e=>e[1][i]).join(),L=await j(`${u}&latitude=${c(0)}&longitude=${c(1)}`,r=>r.length==E.length&&r.every(ok));E.forEach(([k],i)=>f(k,L[i].hourly))},D={from:d0,tides:{},curr:{},sea:{},air:{},alerts:[]},r1=x=>Math.round(x*10)/10,th=a=>a.filter((_,i)=>i%3==0).map(r1);
 await Promise.all([
 ...TIDE.map(async s=>{D.tides[s]=(await j(noaa(s,'product=predictions&datum=MLLW&interval=hilo'),r=>r.predictions&&r.predictions.length>20)).predictions.map(p=>[p.t,r1(+p.v),p.type])}),
 ...CURR.map(async s=>{D.curr[s]=(await j(noaa(s,'product=currents_predictions&interval=MAX_SLACK'),r=>r.current_predictions&&r.current_predictions.cp.length>20)).current_predictions.cp.map(p=>[p.Time,p.Type=='slack'?0:+p.Velocity_Major.toFixed(2),p.Type[0]])}),
 all(SEA,`https://marine-api.open-meteo.com/v1/marine?hourly=wave_height,wave_period&start_date=${d0}&end_date=${q(6)}&length_unit=imperial&timezone=America/Los_Angeles&cell_selection=sea`,r=>r.hourly&&r.hourly.wave_height.every(x=>x!=null),(k,h)=>{D.sea[k]=[th(h.wave_height),th(h.wave_period)]}),
 all(AIR,`https://api.open-meteo.com/v1/forecast?hourly=temperature_2m,wind_gusts_10m,precipitation_probability,precipitation&start_date=${q(-2)}&end_date=${q(6)}&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=America/Los_Angeles`,r=>r.hourly,(k,h)=>{
  D.air[k]={t:th(h.temperature_2m.slice(48)),g:th(h.wind_gusts_10m.slice(48)),p:th(h.precipitation_probability.slice(48)),r:h.precipitation.map(x=>Math.round(x*100)/100)}}),
 (async()=>{D.alerts=(await j('https://api.weather.gov/alerts/active?zone='+ZONES.join(','),r=>r.features)).features.map(f=>f.properties).map(p=>({e:p.event,a:(p.onset||p.effective).slice(0,16).replace('T',' '),b:(p.ends||p.expires).slice(0,16).replace('T',' '),z:(p.geocode?.UGC||[]).filter(x=>ZONES.includes(x)),w:((p.description||'').match(/WHAT\.\.\.([\s\S]*?)(\n\s*\n|$)/)||['',''])[1].replace(/\s+/g,' ').trim()}))})()]);
 return D}
