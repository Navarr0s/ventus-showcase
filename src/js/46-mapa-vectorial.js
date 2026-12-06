/* ---------- mapa base vectorial (beta): MapLibre + PMTiles propios ---------- */
const VEC={state:"idle",info:null,lib:null,base:null,lbl:null,flavor:null,w:0,h:0,styles:{},attr:null};
const vecActive=()=>VEC.state==="ready"&&!!S.vector;
function vecLoadLib(){
  if(VEC.lib)return VEC.lib;
  const js=(src,type)=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;if(type)s.type=type;s.onload=ok;s.onerror=()=>no(new Error("no se pudo cargar "+src));document.head.appendChild(s)});
  const l=document.createElement("link");l.rel="stylesheet";l.href="vendor/maplibre-gl.css";document.head.appendChild(l);
  VEC.lib=js("vendor/maplibre-loader.js","module").then(()=>js("vendor/pmtiles.js"));
  VEC.lib.catch(()=>{VEC.lib=null});
  return VEC.lib;
}
async function vecProbe(){
  if(!BUILD.vmap)return false;
  try{
    const r=await fetch(BUILD.vmap,{cache:"no-store"});if(!r.ok)return false;
    const j=await r.json();
    if(!j||typeof j.file!=="string"||!/^[a-z0-9._-]+\.pmtiles$/.test(j.file))return false;
    if(j.base!==undefined&&!/^(mapas\/|https:\/\/mapas\.sof-ia\.solutions\/)$/.test(j.base))return false;
    VEC.info=j;return true;
  }catch(_){return false}
}
async function vecStyle(flavor,part){
  const key=flavor+"-"+part;
  if(!VEC.styles[key]){
    const r=await fetch(`map/style-${key}.json`);if(!r.ok)throw new Error("estilo "+key+": HTTP "+r.status);
    const txt=(await r.text()).split("__ORIGIN__").join(new URL("./",location.href).href).split("__PMT__").join(VEC.url);
    VEC.styles[key]=txt;
  }
  return JSON.parse(VEC.styles[key]);
}
function vecCam(){return{center:[V.lon,iY(V.my)],zoom:Math.max(0,Math.log2(V.k*360/512)),bearing:0,pitch:0}}
async function vecMake(el,flavor,part){
  const style=await vecStyle(flavor,part);
  const map=new maplibregl.Map({container:el,style,...vecCam(),interactive:false,attributionControl:false,fadeDuration:0,pixelRatio:DPR,trackResize:false,renderWorldCopies:true,canvasContextAttributes:{antialias:false}});
  await new Promise((ok,no)=>{map.once("load",ok);map.once("error",e=>no(e.error||new Error("error de mapa")))});
  map.on("error",e=>{if(VEC.state==="ready"&&e&&e.error&&!/abort/i.test(String(e.error.message)))console.warn("mapa vectorial:",e.error.message)});
  return map;
}
function vecAttrib(on){
  const txt='Mapa © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a>';
  for(const id of["#cvattr","#attrib"]){
    const a=$(id);if(!a)continue;
    if(a.dataset.orig===undefined)a.dataset.orig=a.innerHTML;
    a.innerHTML=on?txt:a.dataset.orig;
    if(id==="#attrib")a.hidden=!(on||tilesOk);else a.classList.toggle("on",on||tilesOk);
  }
}
function vecShow(on){for(const e of[VEC.elB,VEC.elL])if(e)e.style.display=on?"":"none"}
async function vecStart(){
  if(VEC.state==="loading"||VEC.state==="ready"||!VEC.info)return;
  VEC.state="loading";
  try{
    await vecLoadLib();
    VEC.url=new URL((VEC.info.base||"mapas/")+VEC.info.file,location.href).href;
    maplibregl.setWorkerUrl(new URL("vendor/maplibre-gl-worker.mjs",location.href).href);
    const proto=new pmtiles.Protocol(),pm=new pmtiles.PMTiles(VEC.url);proto.add(pm);
    const head=await pm.getHeader();VEC.maxz=head.maxZoom;
    maplibregl.addProtocol("pmtiles",proto.tile);
    const fl=isLight()?"light":"dark",mk=(id,before)=>{const d=document.createElement("div");d.id=id;before.parentNode.insertBefore(d,before);return d};
    VEC.elB=mk("vbase",$("#ovl"));VEC.elL=mk("vlbl",$("#lbl"));
    VEC.base=await vecMake(VEC.elB,fl,"base");VEC.lbl=await vecMake(VEC.elL,fl,"labels");
    VEC.flavor=fl;VEC.state="ready";vecAttrib(true);redraw();
  }catch(e){
    console.warn("mapa vectorial no disponible:",e&&e.message);
    VEC.state="fail";vecStop();
    S.vector=false;
    toast("El mapa vectorial no está disponible; se usa el mapa clásico.");redraw();
  }
}
function vecStop(){
  for(const k of["base","lbl"]){try{VEC[k]&&VEC[k].remove()}catch(_){}VEC[k]=null}
  for(const k of["elB","elL"]){if(VEC[k]){VEC[k].remove();VEC[k]=null}}
  vecAttrib(false);
}
function vecSync(){
  if(!vecActive())return;
  const fl=isLight()?"light":"dark";
  if(fl!==VEC.flavor){
    VEC.flavor=fl;
    Promise.all([vecStyle(fl,"base"),vecStyle(fl,"labels")]).then(([a,b])=>{if(VEC.base&&VEC.lbl){VEC.base.setStyle(a);VEC.lbl.setStyle(b)}}).catch(()=>{});
  }
  if(VEC.w!==W||VEC.h!==H){VEC.w=W;VEC.h=H;VEC.base.resize();VEC.lbl.resize()}
  const cam=vecCam();VEC.base.jumpTo(cam);VEC.lbl.jumpTo(cam);
}
async function vecInit(){
  if(!(await vecProbe())){S.vector=false;return}
  vecStart();
}
