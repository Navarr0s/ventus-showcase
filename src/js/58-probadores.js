/* ---------- versión de prueba: uso anónimo (sin ubicación) ---------- */
const BETA={c:{},t0:Date.now(),last:0};
function betaHit(k){if(TEL.on&&BUILD.beta)BETA.c[k]=(BETA.c[k]||0)+1}
function betaPlat(){const u=navigator.userAgent;return/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?(innerWidth<700?"iphone":"ipad"):/Android/.test(u)?(innerWidth<700?"android":"android-tableta"):/Windows/.test(u)?"windows":/Macintosh/.test(u)?"mac":/Linux/.test(u)?"linux":"otro"}
function betaSend(force){
  if(!TEL.on||!BUILD.beta)return;const now=Date.now();if(!force&&now-BETA.last<60000)return;BETA.last=now;
  const pwa=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  let push=false;try{push=typeof Notification!=="undefined"&&Notification.permission==="granted"}catch(e){}
  const body={iid:TEL.id,v:CFG.version,ui:document.documentElement.dataset.ui||"",plat:betaPlat(),prof:S.profile,lang:(navigator.language||"").slice(0,10),tz:(Intl.DateTimeFormat().resolvedOptions().timeZone||"").slice(0,40),pwa,push,min:Math.min(1440,Math.round((now-BETA.t0)/6000)/10),c:BETA.c};
  BETA.c={};BETA.t0=now;
  try{const b=JSON.stringify(body);if(navigator.sendBeacon&&navigator.sendBeacon(BUILD.beta,new Blob([b],{type:"application/json"})))return;fetch(BUILD.beta,{method:"POST",headers:{"Content-Type":"application/json"},body:b,keepalive:true,cache:"no-store"}).catch(()=>{})}catch(e){}
}
{const W=(f,k)=>function(){try{const x=k.apply(null,arguments);if(x)betaHit(x)}catch(e){}return f.apply(this,arguments)};
 setLayer=W(setLayer,id=>"capa:"+id);
 setToday=W(setToday,on=>on?"vista:hoy":null);
 setSheet=W(setSheet,open=>open?"vista:ficha":null);
 openCam=W(openCam,()=>"webcam");
 setObs=W(setObs,on=>on?"capa:observaciones":null);
 setCams=W(setCams,on=>on?"capa:webcams":null);
 openRep=W(openRep,()=>"reporte:abrir");
 openPush=W(openPush,()=>"avisos:abrir");
 rtOpen=W(rtOpen,()=>"ruta:abrir");
 select=W(select,()=>"punto");}
addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")betaSend(true)});
addEventListener("pagehide",()=>betaSend(true));
setTimeout(()=>betaSend(true),15000);setInterval(()=>{if(Object.keys(BETA.c).length)betaSend()},10*60000);
function syncTelUI(){$$("#telSeg button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.tel===(TEL.on?"1":"0"))));const n=$("#telNote");if(n)n.textContent=TEL.on?`Identificador anónimo de este dispositivo: ${TEL.id.slice(0,6)}…`:"No se envía nada. Los errores tampoco."}
$$("#telSeg button").forEach(b=>b.onclick=()=>{TEL.on=b.dataset.tel==="1";try{localStorage.setItem("ventus-telem",TEL.on?"1":"0")}catch(e){}syncTelUI();toast(TEL.on?"Gracias: Ventus enviará uso anónimo.":"Listo: Ventus no enviará datos de uso.")});
syncTelUI();
