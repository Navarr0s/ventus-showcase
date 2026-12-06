/* ---------- vista mini (para usar como widget: acceso directo o ventana pequeña) ---------- */
const MINI=/[?&]mini=1\b/.test(location.search);
if(MINI){
  document.documentElement.classList.add("mini");
  const go=()=>{if(D&&typeof setToday==="function"){if(!TD.on)setToday(true)}else setTimeout(go,300)};setTimeout(go,0);
  setInterval(()=>{if(document.visibilityState==="visible"&&TD.on){tdFresh();renderToday()}},10*60e3);
  document.addEventListener("click",e=>{const a=e.target.closest("#miniFull");if(a){e.preventDefault();location.href=location.pathname+location.hash}});
}
function miniFoot(){return MINI?`<div class="tdfoot"><a href="./" id="miniFull" class="ghost sm">Abrir Ventus completo</a></div>`:""}
if(location.hash==="#ruta"){history.replaceState(null,"",location.pathname+location.search);const go=()=>{if(D&&typeof rtOpen==="function")rtOpen();else setTimeout(go,300)};setTimeout(go,600)}
