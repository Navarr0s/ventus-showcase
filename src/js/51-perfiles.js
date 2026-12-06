/* ---------- perfiles: básico, intermedio, avanzado ---------- */
const PROFILES={
  basico:{n:"Básico",d:"Lo que necesitas para tu día: si va a llover, cuánto calor hará, el viento, el mar y los avisos importantes.",off:["cape","cloud","rh","pres","gmax","r72","vis","swell"],fold:{det:false,cmp:false,prec:false},iso:false},
  intermedio:{n:"Intermedio",d:"Lo del básico y además nubes, humedad, presión y tormentas eléctricas, para quien quiere un poco más.",off:["gmax","r72","vis","swell"],fold:{det:false,cmp:false,prec:false},iso:false},
  avanzado:{n:"Avanzado",d:"Todo a la vista: los mapas de presión, cómo se comparan los modelos, qué tan acertados han sido y los datos de la atmósfera.",off:[],fold:{det:true,cmp:true,prec:true},iso:true}
};
function applyProfileAttr(){document.documentElement.dataset.profile=S.profile||"intermedio"}
function setProfile(p){
  const P=PROFILES[p];if(!P)return;S.profile=p;
  S.off=P.off.filter(id=>id!==S.layer&&LAYERS.some(l=>l.id===id));
  store.set(FOLD_KEY,{...P.fold});$$(".sect.fold").forEach(b=>setFold(b,!!P.fold[b.dataset.fold],false));
  if(S.iso!==P.iso&&typeof setIso==="function")setIso(P.iso);
  applyProfileAttr();savePrefs();buildLayers();if(typeof syncLayerUI==="function")syncLayerUI();
  if(typeof buildSettingsLists==="function")buildSettingsLists();syncProfileUI();if(D)updatePanel(false);redraw();
}
function syncProfileUI(){$$("#profSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.prof===(S.profile||"intermedio")));const n=$("#profNote");if(n)n.textContent=PROFILES[S.profile||"intermedio"].d}
$$("#profSeg button").forEach(b=>b.onclick=()=>{setProfile(b.dataset.prof);toast(`Perfil ${PROFILES[b.dataset.prof].n}.`)});
if(FIRST_RUN&&!store.get("ventus-tour-v2")){S.profile="basico";S.off=PROFILES.basico.off.filter(id=>id!==S.layer&&LAYERS.some(l=>l.id===id));savePrefs();if(typeof buildLayers==="function")buildLayers()}
applyProfileAttr();syncProfileUI();
