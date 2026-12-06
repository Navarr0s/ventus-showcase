/* ---------- notificaciones web ---------- */
const PUSH_KEY="ventus-push-v1";
const pushSupported=()=>!!(BUILD.push&&"serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window&&location.protocol==="https:");
const isIOS=()=>/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
const standalone=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const b64uToBytes=s=>{const p="=".repeat((4-s.length%4)%4),b=atob((s+p).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from(b,c=>c.charCodeAt(0))};
async function pushSub(){if(!pushSupported())return null;try{const reg=await navigator.serviceWorker.ready;return await reg.pushManager.getSubscription()}catch(e){return null}}
async function pushApi(path,body){
  const r=await fetch(BUILD.push+path,{method:body?"POST":"GET",headers:body?{"Content-Type":"application/json"}:{},body:body?JSON.stringify(body):undefined,cache:"no-store"});
  const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||(r.status===429?"Demasiadas solicitudes; intenta en unos minutos.":`Error ${r.status}`));return j;
}
const pushPlace=()=>({tz:zoneFor(S.sel.lat,S.sel.lon),lat:+S.sel.lat.toFixed(2),lon:+S.sel.lon.toFixed(2),name:(S.sel.name||(S.sel.geo&&(S.sel.geo.colonia||S.sel.geo.ciudad))||"").slice(0,40)});
const pushTopics=()=>[...$$("#pushForm input")].filter(i=>i.checked).map(i=>i.name);
async function syncPushUI(){
  const st=$("#pushState"),on=$("#pushOn"),off=$("#pushOff"),test=$("#pushTest");
  off.hidden=test.hidden=true;on.hidden=false;on.disabled=false;$("#pushForm").hidden=false;
  if(!BUILD.push){st.textContent="Las notificaciones solo funcionan en la versión instalada.";on.hidden=true;$("#pushForm").hidden=true;return}
  if(!pushSupported()){
    st.textContent=isIOS()&&!standalone()?"En iPhone y iPad las notificaciones web solo llegan con Ventus en la pantalla de inicio: toca Compartir → Agregar a inicio, abre Ventus desde ese icono y vuelve aquí (iOS 16.4 o posterior).":"Este navegador no permite notificaciones web.";
    on.hidden=true;$("#pushForm").hidden=true;return}
  if(Notification.permission==="denied"){st.textContent="Bloqueaste las notificaciones para este sitio. Actívalas en los ajustes del navegador y vuelve a intentar.";on.hidden=true;return}
  const sub=await pushSub(),saved=store.get(PUSH_KEY),pl=saved&&saved.loc?saved.loc:pushPlace(),cur=pushPlace();
  const plTxt=(pl.name||`${pl.lat.toFixed(2)}, ${pl.lon.toFixed(2)}`)+(saved&&saved.loc&&(saved.loc.lat!==cur.lat||saved.loc.lon!==cur.lon)?" (guarda para cambiarlo al lugar que tienes abierto)":"");
  $$(".pushPlace").forEach(e=>e.textContent=plTxt);
  if(sub&&saved){st.textContent="Activadas en este dispositivo. Puedes cambiar los temas y guardar.";on.textContent="Guardar";off.hidden=test.hidden=false;$$("#pushForm input").forEach(i=>i.checked=saved.topics.includes(i.name))}
  else{st.textContent="Recibe un aviso en este dispositivo aunque Ventus esté cerrado.";on.textContent="Activar"}
  $("#pushDot").hidden=!(sub&&saved);
}
async function pushEnable(){
  const topics=pushTopics();if(!topics.length){toast("Elige al menos un tipo de aviso.");return}
  const on=$("#pushOn");on.disabled=true;
  try{
    const perm=await Notification.requestPermission();if(perm!=="granted"){toast("Sin permiso no se pueden enviar notificaciones.");return}
    const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
    if(!sub){const{key}=await pushApi("key");sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(key)})}
    const loc=topics.some(t=>t!=="track")?pushPlace():null;
    await pushApi("subscribe",{subscription:sub.toJSON(),topics,loc});store.set(PUSH_KEY,{topics,loc,at:Date.now()});
    toast("Notificaciones activadas.");
  }catch(e){toast("No se pudieron activar: "+e.message,5000)}
  finally{on.disabled=false;syncPushUI()}
}
async function pushDisable(){
  try{const sub=await pushSub();if(sub){await pushApi("unsubscribe",{subscription:sub.toJSON()}).catch(()=>{});await sub.unsubscribe()}store.set(PUSH_KEY,null);toast("Notificaciones desactivadas en este dispositivo.")}
  catch(e){toast(e.message)}
  syncPushUI();
}
async function pushTest(){
  try{const sub=await pushSub();if(!sub)throw new Error("Este dispositivo no está suscrito.");await pushApi("test",{subscription:sub.toJSON()});toast("Prueba enviada; debe llegar en unos segundos.")}
  catch(e){toast(e.message,4500)}
}
function openPush(){closeMenu();syncPushUI();const d=$("#pushDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal()}
$("#mPush").onclick=openPush;$("#pushOn").onclick=pushEnable;$("#pushOff").onclick=pushDisable;$("#pushTest").onclick=pushTest;$("#pushClose").onclick=()=>$("#pushDlg").close();
if(pushSupported())pushSub().then(s=>{$("#pushDot").hidden=!(s&&store.get(PUSH_KEY))});
