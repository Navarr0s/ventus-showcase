/* ---------- mapa completo y límites ---------- */
function setClean(on){
  S.clean=on;$("#app").classList.toggle("clean",on);setTimeout(positionFab,0);
  const b=$("#zclean");b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Mostrar paneles":"Mapa completo");b.title=on?"Mostrar paneles (F)":"Mapa completo (F)";
  b.innerHTML=`<svg class="i"><use href="#i-${on?"shrink":"expand"}"/></svg>`;
  $("#mClean span").textContent=on?"Mostrar paneles":"Mapa completo";$("#mClean use").setAttribute("href",`#i-${on?"shrink":"expand"}`);
  if(on&&isMobile())setSheet(false);
  redraw();
}
$("#zclean").onclick=()=>setClean(!S.clean);
$("#mClean").onclick=()=>{closeMenu();setClean(!S.clean)};
const AUTO={last:null,at:0,why:""};
function syncModelUI(){$$("#modelSeg button").forEach(b=>b.setAttribute("aria-pressed",S.modelMode==="auto"?b.dataset.md==="auto":b.dataset.md===S.model));const a=$('#modelSeg [data-md="auto"]');if(a)a.textContent=S.modelMode==="auto"?`Auto · ${S.model==="ecmwf"?"ECMWF":"GFS"}`:"Auto";const n=$("#modelNote");if(n)n.textContent=S.modelMode==="auto"?(AUTO.why||"Elige solo el modelo que menos se equivocó cerca de tu lugar en los últimos 7 días, comparado con estaciones reales."):`Fijo en ${S.model==="ecmwf"?"ECMWF":"GFS"}. Con Auto, Ventus usa el que menos se equivocó cerca de tu lugar.`}
function applyModel(m){if(m===S.model)return;S.model=m;savePrefs();syncModelUI();STC.clear();PCACHE.clear();toast(`Cargando ${m==="ecmwf"?"ECMWF IFS":"NOAA GFS"}…`,2500);refresh(true,true)}
function setModel(m){if(m==="auto"){S.modelMode="auto";savePrefs();AUTO.last=null;autoModel(true);syncModelUI();return}S.modelMode=m;savePrefs();syncModelUI();applyModel(m)}
$$("#modelSeg button").forEach(b=>b.onclick=e=>{e.stopPropagation();setModel(b.dataset.md)});
syncModelUI();
function setBorders(on){S.borders=on;savePrefs();$("#mBorders").setAttribute("aria-checked",on);drawLabels()}
{const r=$("#mOvl"),ap=()=>{cv.ovl.style.opacity=S.ovl;cv.part.style.opacity=Math.max(.35,S.ovl)};r.value=Math.round(S.ovl*100);ap();
  r.oninput=()=>{S.ovl=r.value/100;ap()};r.onchange=()=>savePrefs();r.onclick=e=>e.stopPropagation()}
$("#mBorders").onclick=()=>setBorders(!S.borders);
function setIso(on){S.iso=on;savePrefs();$("#mIso").setAttribute("aria-checked",on);drawTop();schedulePrefetch();if(on&&D&&!fieldsFor("pressure_msl",S.t).length)toast("Isobaras: sin datos de presión en esta actualización.")}
$("#mIso").onclick=()=>setIso(!S.iso);
$("#mIso").setAttribute("aria-checked",S.iso);
$("#mBorders").setAttribute("aria-checked",S.borders);
