/* ---------- controls ---------- */
function setUnits(u){S.units=u;savePrefs();if(typeof syncUnitBtn==="function")syncUnitBtn();$$(".seg.units button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.u===u));syncLayerUI();if(D){updatePanel(false);renderHours();renderAlerts();renderMeteogram();renderModels();renderCyclones();renderState();renderPrecision();drawTop()}}
$$(".seg.units button").forEach(b=>b.onclick=()=>setUnits(b.dataset.u));
function setInicio(v){S.inicio=v;savePrefs();$$(".seg.inicio button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.i===v));toast(v==="auto"?"Al abrir: tu ubicación si ya diste permiso; si no, tu primer favorito.":v==="fav"?"Al abrir: tu primer favorito.":"Al abrir: Mazatlán.",3200)}
$$(".seg.inicio button").forEach(b=>{b.onclick=()=>setInicio(b.dataset.i);b.setAttribute("aria-pressed",b.dataset.i===S.inicio)});
$$(".seg.units button").forEach(x=>x.setAttribute("aria-pressed",x.dataset.u===S.units));
syncWindUI();$("#mCy").setAttribute("aria-checked",S.cyclones);
$("#bannerX").onclick=()=>{$("#banner").hidden=true;positionLayers()};
$("#play").onclick=()=>togglePlay();
$("#nowbtn").onclick=()=>{togglePlay(false);setT(S.now)};
$("#tslider").addEventListener("input",e=>{togglePlay(false);setT(+e.target.value)});
$("#zin").onclick=()=>zoomAt(W/2,H/2,1.35);$("#zout").onclick=()=>zoomAt(W/2,H/2,1/1.35);
$("#zhome").onclick=()=>{V.k=Math.max(60,Math.min(200,W/8));select({...HOME},{center:true})};
$("#zloc").onclick=()=>{
  if(!PREVIEW_GEOLOCATION){toast("Este navegador no permite obtener tu ubicación.");return}
  toast("Buscando tu ubicación…",8000);
  PREVIEW_GEOLOCATION.getCurrentPosition(p=>{
    const la=p.coords.latitude,lo=p.coords.longitude;
    if(!inGrid(la,lo)&&!(D&&D.src==="gfs")){toast("Tu ubicación queda fuera del área que cubre Ventus.");return}
    $("#toast").hidden=true;S.me={lat:la,lon:lo,acc:p.coords.accuracy||0,t:Date.now()};V.k=Math.max(V.k,inRepArea(la,lo)?24000:160);select({lat:la,lon:lo,name:"Mi ubicación"},{center:true});
  },err=>toast(err.code===1?"Permiso de ubicación denegado. Actívalo en el navegador para usar esta función.":"No se pudo obtener tu ubicación."),{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
};
$("#sheetToggle").onclick=()=>setSheet($("#panel").classList.contains("collapsed"));
const spSel=$("#spots");function syncUnitBtn(){const z=$("#zunit");if(!z)return;const l=SPEED[S.units].l;z.querySelector("span").textContent=l==="kn"?"nudos":l;z.setAttribute("aria-label",`Unidades de viento: ${l}. Cambiar`)}
$("#zunit").onclick=()=>{const i=UNITS.indexOf(S.units);setUnits(UNITS[(i+1)%UNITS.length]);syncUnitBtn();toast(`Viento en ${SPEED[S.units].l==="kn"?"nudos":SPEED[S.units].l}`,1800)};
$("#zwind").onclick=()=>{const o=reduceMotion?["arrows","none"]:["parts","arrows","none"],i=o.indexOf(S.wind);setWind(o[(i+1)%o.length],true)};
syncUnitBtn();syncWindUI();
