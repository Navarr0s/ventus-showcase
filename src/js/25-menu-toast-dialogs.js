/* ---------- menu, toast, dialogs ---------- */
function openMenu(){$("#menu").hidden=false;$("#menuBtn").setAttribute("aria-expanded","true");$("#menu").scrollTop=0;$("#menu button:not([inert] *)").focus({preventScroll:true})}
function closeMenu(){if($("#menu").hidden)return;$("#menu").hidden=true;$("#menuBtn").setAttribute("aria-expanded","false")}
$("#menuBtn").onclick=e=>{e.stopPropagation();$("#menu").hidden?openMenu():closeMenu()};
document.addEventListener("click",e=>{if(!e.target.closest(".menuwrap"))closeMenu()});
function menuFocusableItems(){return[...$$("#menu button")].filter(b=>!b.closest(".msec-body[inert]"))}
$$("#menu .msec-hd").forEach(b=>{b.onclick=e=>{
  const s=b.closest(".msec"),open=s.dataset.open!=="true",body=s.querySelector(".msec-body");
  s.dataset.open=open?"true":"false";b.setAttribute("aria-expanded",String(open));body.inert=!open;
  e.stopPropagation();
}});
$("#menu").addEventListener("keydown",e=>{
  const items=menuFocusableItems(),i=items.indexOf(document.activeElement);
  if(e.key==="ArrowDown"){items[(i+1)%items.length].focus();e.preventDefault()}
  else if(e.key==="ArrowUp"){items[(i-1+items.length)%items.length].focus();e.preventDefault()}
  else if(e.key==="Escape"){closeMenu();$("#menuBtn").focus()}
});
let toastT=0;
function toast(msg,ms=3200){const t=$("#toast");t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{t.hidden=true},ms)}
const THEMES=["auto","light","dark"];
function applyTheme(){
  const r=document.documentElement;
  if(S.theme==="auto")r.removeAttribute("data-vt");else r.setAttribute("data-vt",S.theme);
  $$("#themeSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.th===S.theme));
  PCOL=col("--particle");buildLuts();
  const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",col("--ink"));
  buildLayers();syncLayerUI();redraw();
  if(D){renderMeteogram();renderHours();renderModels()}
}
function detectUI(){
  const ua=navigator.userAgent||"";
  if(/Android/i.test(ua))return"android";
  if(/iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1))return"ios";
  return"classic";
}
function applyUI(){
  const u=S.ui==="auto"?detectUI():S.ui;
  document.documentElement.setAttribute("data-ui",u);
  $$("#uiSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ui===S.ui));
}
function setUI(u){S.ui=u;savePrefs();applyUI();const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",col("--ink"))}
$$("#uiSeg button").forEach(b=>b.onclick=e=>{e.stopPropagation();setUI(b.dataset.ui)});
function setTheme(t){S.theme=t;savePrefs();applyTheme()}
$("#themeBtn").onclick=()=>{const nt=THEMES[(THEMES.indexOf(S.theme)+1)%3];setTheme(nt);toast(`Tema: ${{auto:"automático",light:"claro",dark:"oscuro"}[nt]}`)};
$$("#themeSeg button").forEach(b=>b.onclick=e=>{e.stopPropagation();setTheme(b.dataset.th)});
matchMedia("(prefers-color-scheme: light)").addEventListener("change",()=>{if(S.theme==="auto")applyTheme()});
new MutationObserver(()=>{if(S.theme==="auto")applyTheme()}).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
const WIND_NAMES={parts:"partículas animadas",arrows:"flechas",none:"oculta"};
function syncWindUI(){$$("#windSeg button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.wd===S.wind));const z=$("#zwind");if(z){z.querySelector("use").setAttribute("href",S.wind==="arrows"?"#i-warrow":S.wind==="none"?"#i-wnone":"#i-wind");z.setAttribute("aria-label",`Dirección del viento: ${WIND_NAMES[S.wind]}. Cambiar`);z.title=`Dirección del viento: ${WIND_NAMES[S.wind]}`}}
function setWind(m,say){if(m==="parts"&&reduceMotion)m="arrows";S.wind=m;S.parts=m==="parts";savePrefs();syncWindUI();clearParticles();drawTop();if(say)toast("Dirección del viento: "+WIND_NAMES[m])}
function cycleWind(){const o=reduceMotion?["arrows","none"]:["parts","arrows","none"];setWind(o[(o.indexOf(S.wind)+1)%o.length],true)}
$$("#windSeg button").forEach(b=>b.onclick=e=>{e.stopPropagation();setWind(b.dataset.wd)});
function setCyclones(on){S.cyclones=on;savePrefs();$("#mCy").setAttribute("aria-checked",on);renderCyclones();drawTop()}
$("#mCy").onclick=()=>setCyclones(!S.cyclones);
$("#cyChip").onclick=()=>{const st=STORMS.storms.slice().sort((a,b)=>(inView(b.lat,b.lon,15)-inView(a.lat,a.lon,15))||(b.wind||0)-(a.wind||0))[0];if(st)focusStorm(st.id)};
$("#mReload").onclick=()=>{closeMenu();refresh(true,true)};
$("#mKeys").onclick=()=>{closeMenu();openKeys()};
$("#mSet").onclick=()=>{closeMenu();buildSettingsLists();const d=$("#setDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal()};$("#setClose").onclick=()=>$("#setDlg").close();
$("#keysClose").onclick=()=>$("#keys").close();
function openKeys(){const d=$("#keys");if(typeof d.showModal==="function"&&!d.open)d.showModal()}
function openLearn(){closeMenu();const d=$("#learnDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal()}
$("#mLearn").onclick=openLearn;
$("#learnClose").onclick=()=>$("#learnDlg").close();
async function copyText(txt){
  try{await navigator.clipboard.writeText(txt);return true}catch(e){
    const ta=document.createElement("textarea");ta.value=txt;ta.setAttribute("readonly","");ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();
    let ok=false;try{ok=document.execCommand("copy")}catch(_){}ta.remove();return ok}
}
async function sharePlace(){
  writeHash(true);const url=location.href,name=S.sel.name||coordStr(S.sel.lat,S.sel.lon);
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share({title:`Ventus · ${name}`,text:`${name}: ${$("#miniwind").dataset.txt||"pronóstico de viento, lluvia y oleaje"}`,url});return}catch(e){if(e&&e.name==="AbortError")return}}
  const ok=await copyText(url);toast(ok?"Enlace copiado.":"No se pudo copiar. Copia la dirección desde la barra del navegador.");
}
$("#shareBtn").onclick=e=>{e.stopPropagation();sharePlace()};
$("#mShare").onclick=async()=>{closeMenu();if(navigator.share&&matchMedia("(pointer:coarse)").matches){sharePlace();return}writeHash(true);const ok=await copyText(location.href);toast(ok?"Enlace copiado.":"No se pudo copiar. Copia la dirección desde la barra del navegador.")};
