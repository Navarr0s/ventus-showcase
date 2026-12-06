/* ---------- estado y arranque ---------- */
function setStatus(m,text,title){
  S.mode=m;const b=$("#status");b.className="pill "+m;b.querySelector("span").textContent=text;b.title=title||text;
}
const modelName=()=>D&&D.modelName?D.modelName:"NOAA GFS";
function runLabel(){const r=D.run||"";return r.length===10?`${r.slice(6,8)}/${r.slice(4,6)} ${r.slice(8)} UTC`:"–"}
function freshInfo(){
  if(!D||D.src!=="gfs"||!D.runTs||!D.ts)return null;
  const stepH=D.model==="ecmwf"?12:6,lag=Math.max(0,D.ts-D.runTs),nextRun=D.runTs+stepH*3600e3,eta=nextRun+lag;
  const utc=ts=>{const d=new Date(ts);return`${String(d.getUTCDate()).padStart(2,"0")}/${String(d.getUTCMonth()+1).padStart(2,"0")} ${String(d.getUTCHours()).padStart(2,"0")} UTC`};
  const late=Date.now()>eta;
  return{lag,nextRun,eta,late,nextRunTxt:utc(nextRun),etaTxt:`${clockStr(eta)}${new Date(eta).toLocaleDateString("es-MX",{timeZone:TZ,day:"2-digit"})!==new Date().toLocaleDateString("es-MX",{timeZone:TZ,day:"2-digit"})?" ("+new Date(eta).toLocaleDateString("es-MX",{timeZone:TZ,weekday:"short"})+")":""}`,lagTxt:`${Math.floor(lag/3600e3)} h ${String(Math.round(lag%3600e3/60e3)).padStart(2,"0")} min`};
}
function freshLine(){
  const f=freshInfo();if(!f)return"";
  return f.late?`Corrida ${f.nextRunTxt} esperada desde las ${f.etaTxt}; llega sola cuando el servidor la procese.`:`Próxima corrida ${f.nextRunTxt}; se espera hacia las ${f.etaTxt}.`;
}
function statusFromData(){
  if(!D.live){setStatus("demo","Datos simulados","Vista previa: datos sintéticos");return}
  if(D.stale){setStatus("stale",`Datos de ${clockStr(D.ts)}`,`El servidor no ha podido actualizar el pronóstico. Mostrando la descarga de ${agoStr(D.ts)}.`);return}
  setStatus("live",`Actualizado ${clockStr(D.ts)}`,D.src==="gfs"?`${modelName()}, corrida ${runLabel()}, procesada ${agoStr(D.ts)}. ${freshLine()}`:`Pronóstico de Open-Meteo descargado ${agoStr(D.ts)}`);
}
function showState(kind,{title,text,err}={}){
  const st=$("#state");
  if(kind==="hide"){st.hidden=true;return}
  st.hidden=false;$("#stSpin").hidden=kind!=="load";$("#stActs").hidden=kind==="load";
  $("#stTitle").textContent=title;$("#stText").textContent=text;
  $("#stErr").hidden=!err;$("#stErr").textContent=err||"";
  if(kind==="error")$("#retry").focus();
}
function errorCopy(e){
  if(e&&e.status===429)return"Open-Meteo limitó las consultas porque se alcanzó la cuota gratuita. El servidor reintentará solo; vuelve a intentar en unos minutos.";
  if(e&&e.status>=500)return"El servicio de datos respondió con un error. Suele resolverse solo en unos minutos.";
  if(e&&e.status===0)return"No hubo respuesta del servidor de datos. Revisa tu conexión a internet.";
  return"No se pudo descargar el pronóstico.";
}
function trimPast(d){
  const save=D;D=d;const k=Math.max(0,nowIndex()-stepsOf(3));D=save;
  if(!k)return d;
  let v=d.v;if(v){v={};for(const key in d.v)v[key]=d.v[key].subarray(k*NN)}
  return{...d,times:d.times.slice(k),times0:d.times0?d.times0.slice(k):undefined,v,toff:(d.toff||0)+k};
}
function applyData(nd,keepOffset){
  const off=keepOffset&&D?S.t-S.now:0;
  if(!nd.times0)nd.times0=nd.times.slice();nd.times=relabel(nd.times0);
  nd=trimPast(nd);
  D=nd;derive();S.now=nowIndex();S.t=Math.max(0,Math.min(D.times.length-1,S.now+off));
  if(layer().marine&&!D.marine)S.layer="wind";
  $("#hrsTitle").textContent=DT()>1?`Cada ${DT()} horas`:"Hora por hora";
  buildTimeline();syncLayerUI();syncTime();updatePanel(true);if(store.get("ventus-pnlhide")&&!isMobile()&&!S.pnlHide)setPanelHidden(true,false);redraw();statusFromData();setTimeout(schedulePrefetch,2500);if(START.pending){START.pending=false;startPlace()}
  $("#mInfo").innerHTML=D.live?`${D.src==="gfs"?`Mapa: ${esc(modelName())}, corrida ${esc(runLabel())}, procesada ${esc(agoStr(D.ts))}.`:`Pronóstico de Open-Meteo descargado ${esc(agoStr(D.ts))}.`} Ventus ${esc(CFG.version)}.`:`Vista previa con datos simulados. Ventus ${esc(CFG.version)}.`;
  if(D.live)loadStatus().then(st=>{if(!st||!D)return;const parts=[D.src==="gfs"?`Mapa: ${esc(modelName())}, corrida ${esc(runLabel())}, procesada ${esc(agoStr(D.ts))}.`:`Pronóstico de Open-Meteo descargado ${esc(agoStr(D.ts))}.`];
    if(st.next_run&&D.src!=="gfs"){const nx=new Date(st.next_run);if(nx.getTime()>Date.now())parts.push(`Próxima actualización a las ${esc(clockStr(nx.getTime()))}.`)}
    if(st.storms_ok)parts.push(`Ciclones del NHC revisados ${esc(agoStr(Date.parse(st.storms_ok)))}.`);
    parts.push(st.alert_points&&st.alert_points.length?`Alertas ntfy activas para ${esc(st.alert_points.join(", "))}.`:"Alertas ntfy desactivadas.");
    const mo=st.monitor;if(mo&&mo.checks){const bad=Object.values(mo.checks).filter(c=>!c.ok).map(c=>c.name);parts.push(bad.length?`Sistema: revisar ${esc(bad.join(", "))}.`:`Sistema: todo en orden, revisado ${esc(agoStr(Date.parse(mo.at)))}.`)}
    parts.push(`Ventus ${esc(CFG.version)}.`);$("#mInfo").innerHTML=parts.join(" ")});
}
let loading=false;
async function refresh(force,manual){
  if(loading)return;loading=true;
  const first=!D;
  if(first)showState("load",{title:"Cargando pronóstico",text:"Leyendo el pronóstico de viento, oleaje y tormentas de las Américas."});
  else if(manual)setStatus("load","Actualizando");
  try{
    if(!BUILD.data)throw new FetchError("Sin origen de datos configurado",0);
    const prevTs=D&&D.ts;lastFetch=Date.now();
    const nd=await loadData();
    if(!first&&(nd.same||nd.ts===prevTs)){statusFromData();if(manual)toast("Ya tienes el pronóstico más reciente.");return}
    await LANDP;applyData(nd,!first);showState("hide");
    if(nd.stale)toast(`El servidor no ha actualizado el pronóstico desde las ${clockStr(nd.ts)}.`,5000);
    else if(manual)toast("Pronóstico actualizado.");
  }catch(e){
    console.warn("Ventus: error al cargar datos",e);
    if(BUILD.demo&&first){applyData(makeDemo(),false);showState("hide");$("#banner").hidden=false;positionLayers()}
    else if(first){setStatus("err","Sin datos");showState("error",{title:"No se pudo cargar el pronóstico",text:errorCopy(e),err:e&&e.message})}
    else{statusFromData();toast(errorCopy(e),5000)}
  }finally{loading=false}
}
let lastFetch=0;
function maybeRefresh(){if(!D||!D.live)return;if(D.src==="gfs"){if(Date.now()-lastFetch>30*60e3)refresh(true,false);return}if(Date.now()-D.ts>(CFG.refreshHours*3600e3+10*60e3)&&Date.now()-lastFetch>10*60e3)refresh(true,false)}
$("#retry").onclick=()=>refresh(true,true);
setInterval(()=>{if(!document.hidden)loadStorms()},10*60e3);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-STORMS.ts>15*60e3)loadStorms()});
setInterval(()=>{
  if(!D)return;
  maybeRefresh();
  const n=nowIndex();if(n!==S.now){const wasNow=S.t===S.now;S.now=n;patchNowFromPT();buildTimeline();if(wasNow)setT(n);else syncTime();renderHours();renderState();updatePanel(false)}
  if(D.live)statusFromData();
},60e3);

if(BUILD.sw&&"serviceWorker" in navigator&&location.protocol==="https:"){
  const hadSW=!!navigator.serviceWorker.controller;let reloading=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(hadSW&&!reloading){reloading=true;location.reload()}});
  addEventListener("load",()=>navigator.serviceWorker.register("sw.js").then(reg=>{setInterval(()=>reg.update().catch(()=>{}),30*60e3);document.addEventListener("visibilitychange",()=>{if(!document.hidden)reg.update().catch(()=>{})})}).catch(e=>console.warn("Ventus: service worker",e)));
}

/* init */
const startHashSelf=()=>{try{if(!standalone()||!location.hash)return false;const cold=!sessionStorage.getItem("ventus-sess");sessionStorage.setItem("ventus-sess","1");return cold&&store.get(LASTHASH_KEY)===location.hash}catch(_){return false}};
if(startHashSelf())history.replaceState(null,"",location.pathname+location.search);
const fromHash=readHash();
const START={pending:!fromHash};
function startPlace(){
  const m=S.inicio||"auto",useFav=()=>{if(!FAVS.length)return;const f=FAVS[0];select({lat:f.lat,lon:f.lon,name:f.name},{center:true})};
  if(m==="home")return;
  if(m==="fav"){useFav();return}
  if(!(PREVIEW_GEOLOCATION&&navigator.permissions)){useFav();return}
  navigator.permissions.query({name:"geolocation"}).then(r=>{
    if(r.state!=="granted"){useFav();return}
    PREVIEW_GEOLOCATION.getCurrentPosition(p=>{
      const la=p.coords.latitude,lo=p.coords.longitude;
      if(!inGrid(la,lo)&&!(D&&D.src==="gfs")){useFav();return}
      S.me={lat:la,lon:lo,acc:p.coords.accuracy||0,t:Date.now()};V.k=Math.max(V.k,160);select({lat:la,lon:lo,name:"Mi ubicación"},{center:true});
    },()=>useFav(),{enableHighAccuracy:false,timeout:8000,maximumAge:600000});
  }).catch(useFav);
}
V.k=fromHash&&V.k!==90?V.k:Math.max(60,Math.min(200,innerWidth/8));
W=innerWidth;H=innerHeight;
if(fromHash)centerOn(S.sel.lat,S.sel.lon);
else if(isMobile()){V.lon=HOME.lon;V.my=mY(HOME.lat-1.0)}
if(isMobile())setSheet(false);
if(BUILD.tiles)fetch(`${BUILD.tiles}/enabled`,{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.enabled){tilesOk=true;$("#attrib").hidden=false;$("#cvattr").classList.add("on");redraw()}}).catch(()=>{});
vecInit();
applyUI();applyTheme();resize();requestAnimationFrame(loop);refresh(false,false);loadStorms();
if(S.view==="today")setToday(true);
if(BUILD.states)fetch(BUILD.states).then(r=>r.ok?r.json():Promise.reject(new Error("HTTP "+r.status))).then(d=>{buildST(d);addStatesToSearch();if(S.sel&&setZone(zoneFor(S.sel.lat,S.sel.lon)))updatePanel(true);drawLabels();drawTop();if(D){renderPcoord();renderState()}}).catch(e=>console.warn("Ventus: límites",e));
})();