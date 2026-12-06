/* ---------- navegación de la ficha ---------- */
const pscroll=$("#pscroll"),pnav=$("#pnav");
const FOLD_KEY="ventus-fold";
const foldState=()=>store.get(FOLD_KEY)||{};
function setFold(btn,open,save){
  const body=$("#"+btn.getAttribute("aria-controls"));if(!body)return;
  btn.setAttribute("aria-expanded",open);body.hidden=!open;
  if(save){const st=foldState();st[btn.dataset.fold]=open;store.set(FOLD_KEY,st)}
  if(open&&save&&D){const k=btn.dataset.fold;if(k==="cmp")renderModels();else if(k==="prec")renderPrecision()}
}
$$(".sect.fold").forEach(b=>{setFold(b,!!foldState()[b.dataset.fold],false);b.addEventListener("click",()=>setFold(b,b.getAttribute("aria-expanded")!=="true",true))});
pnav.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const t=$("#"+b.dataset.go);if(!t)return;
  if(t.classList.contains("fold")&&t.getAttribute("aria-expanded")!=="true")setFold(t,true,true);
  const top=t.getBoundingClientRect().top-pscroll.getBoundingClientRect().top+pscroll.scrollTop-pnav.offsetHeight-4;
  pscroll.scrollTo({top:b.dataset.go==="pTop"?0:Math.max(0,top),behavior:reduceMotion?"auto":"smooth"})});
let pnT=0;pscroll.addEventListener("scroll",()=>{cancelAnimationFrame(pnT);pnT=requestAnimationFrame(syncPnav)},{passive:true});
function syncPnav(){
  const lim=pscroll.getBoundingClientRect().top+pnav.offsetHeight+30;let cur="pTop";
  for(const b of pnav.children){const t=$("#"+b.dataset.go);if(t&&t.offsetParent&&t.getBoundingClientRect().top<=lim)cur=b.dataset.go}
  if(pscroll.scrollTop+pscroll.clientHeight>=pscroll.scrollHeight-4)cur="sGraph";
  for(const b of pnav.children){const on=b.dataset.go===cur;if(on!==(b.getAttribute("aria-current")==="true")){b.setAttribute("aria-current",on);if(on){const l=b.offsetLeft-pnav.offsetLeft,r=l+b.offsetWidth;if(l<pnav.scrollLeft)pnav.scrollLeft=l-12;else if(r>pnav.scrollLeft+pnav.clientWidth)pnav.scrollLeft=r-pnav.clientWidth+12}}}
}
syncPnav();

function positionFab(){try{fabPos()}catch(e){}}
function fabPos(){
  const f=$("#repFab");if(!f)return;
  const show=S.reps&&(BUILD.reports||BUILD.demo)&&!S.clean&&inRepArea(S.sel.lat,S.sel.lon)&&!(isMobile()&&!$("#panel").classList.contains("collapsed"));
  f.hidden=!show;if(!show)return;
  if(isMobile()){const pt=$("#panel").getBoundingClientRect().top;f.style.top="auto";f.style.bottom=`${Math.max(8,H-pt+10)}px`;f.style.left="var(--gut)"}
  else{
    const lg=$("#legend").getBoundingClientRect(),hit=(r,q)=>r.left<q.right&&q.left<r.right&&r.top<q.bottom&&q.top<r.bottom;
    const avoid=["#zoom","#layersFab","#panel"].map(q=>$(q)).filter(e=>e&&e.offsetParent).map(e=>e.getBoundingClientRect());
    const tries=[[H-lg.bottom,lg.right+12],[H-lg.top+10,lg.left]];
    for(const[b,l]of tries){f.style.top="auto";f.style.bottom=`${Math.max(8,b)}px`;f.style.left=`${l}px`;const r=f.getBoundingClientRect();if(!avoid.some(q=>hit(r,q)))return}
    f.hidden=true;
  }
}
$("#repFab").onclick=openRep;
new MutationObserver(positionFab).observe($("#panel"),{attributes:true,attributeFilter:["class"]});
if("ResizeObserver" in window){let fT=0;new ResizeObserver(()=>{cancelAnimationFrame(fT);fT=requestAnimationFrame(positionFab)}).observe($("#panel"))}

const TOUR_KEY="ventus-tour-v2";
const TOUR=[
  {sel:null,t:"¿Cómo quieres ver Ventus?",x:()=>`Elige cuánto detalle quieres. Puedes cambiarlo cuando quieras en Ajustes.<div class="tourprof">${Object.entries(PROFILES).map(([k,p])=>`<button type="button" data-tprof="${k}" aria-pressed="${(S.profile||"intermedio")===k}"><b>${p.n}</b><small>${p.d}</small></button>`).join("")}</div>`},
  {sel:"#panel",t:"El pronóstico del lugar",x:"Toca cualquier punto del mapa y aquí aparece su pronóstico: viento, lluvia, marea, rayos cercanos y avisos oficiales. En el celular, desliza la ficha hacia arriba; en la computadora puedes ocultarla con la tecla P."},
  {sel:"#todayBtn",t:"Hoy, en un vistazo",x:"Calor, UV, lluvia, marea, calidad del aire y lo que conviene hacer hoy en tu lugar, con consejos para cuidarte."},
  {sel:"#themeBtn",t:"Claro u oscuro",x:"Este botón cambia el tema: automático (sigue a tu celular o computadora), claro u oscuro. El oscuro descansa la vista de noche."},
  {sel:"#layers",t:"Elige qué ver",x:"Viento, ráfagas, lluvia, temperatura, oleaje, satélite y más."},
  {sel:"#timebar",t:"Muévete en el tiempo",x:"Arrastra la barra o toca ▶ para animar los próximos días."},
  {sel:"#zoom",t:"Acércate hasta tu calle",x:"Con + o pellizcando llegas a nivel de calle. El último botón te lleva a tu ubicación."},
  {sel:"#repFab",t:"Reporta el clima real",x:"¿Llueve, hace sol, hay viento? Tu reporte aparece en el mapa 90 minutos y ayuda a otros cerca de ti."},
  {sel:"#cyChip",t:"Ciclones y tormentas",x:"Cuando hay un ciclón activo aparece este botón. El icono y la línea punteada son el pronóstico oficial del NHC; el rombo azul es donde el modelo del mapa pone el centro, para que veas cuánto se separan. La costa coloreada marca vigilancias y avisos oficiales."},
  {sel:null,t:"Avisos en tu celular",x:()=>`Ventus puede avisarte aunque esté cerrado: ciclones que se acercan, rayos cerca de tu lugar, cambios bruscos del tiempo y un resumen del día. Tú eliges cuáles.<div class="tourprof"><button type="button" data-tpush="1"><b>Activar notificaciones</b><small>Abre la ventana para elegir los avisos. También está en el menú ⋯ → Notificaciones.</small></button></div>`},
  {sel:"#menuBtn",t:"Más opciones",x:"Notificaciones al celular (ciclones, rayos cerca, cambios bruscos), rayos por satélite, observaciones reales, isobaras, tu perfil y esta guía."}
];
let tourI=0,tourSteps=[];
const tourVisible=q=>{const e=$(q);if(!e||e.hidden||!e.offsetParent)return null;const r=e.getBoundingClientRect();return r.width>0&&r.height>0?r:null};
function tourPlace(){
  const st=tourSteps[tourI];if(!st)return;
  let r=st.sel?tourVisible(st.sel):null;
  if(st.sel==="#panel"&&r&&isMobile()){const h=$("#panel .head").getBoundingClientRect();r={left:r.left,top:r.top,width:r.width,height:h.height,right:r.right,bottom:h.bottom}}
  const hole=$("#tourHole"),card=$("#tourCard"),pad=6;
  if(r){const L=Math.max(4,r.left-pad),T=Math.max(4,r.top-pad),R=Math.min(innerWidth-4,r.right+pad),B=Math.min(innerHeight-4,r.bottom+pad);Object.assign(hole.style,{left:L+"px",top:T+"px",width:R-L+"px",height:B-T+"px"});hole.hidden=false}
  else hole.hidden=true;
  const cw=card.offsetWidth,ch=card.offsetHeight,W0=innerWidth,H0=innerHeight;let x,y;
  if(!r){x=(W0-cw)/2;y=(H0-ch)/2}
  else{
    const below=H0-r.bottom,above=r.top,right=W0-r.right,left=r.left;
    if(below>=ch+20){y=r.bottom+14;x=r.left+r.width/2-cw/2}
    else if(above>=ch+20){y=r.top-ch-14;x=r.left+r.width/2-cw/2}
    else if(left>=cw+20){x=r.left-cw-14;y=r.top+r.height/2-ch/2}
    else if(right>=cw+20){x=r.right+14;y=r.top+r.height/2-ch/2}
    else{x=(W0-cw)/2;y=Math.max(12,(H0-ch)/2)}
  }
  card.style.left=Math.max(12,Math.min(W0-cw-12,x))+"px";card.style.top=Math.max(12,Math.min(H0-ch-12,y))+"px";
}
function tourShow(){
  const st=tourSteps[tourI],n=tourSteps.length;
  $("#tourStep").innerHTML=`<div class="tnum">Guía rápida · ${tourI+1} de ${n}</div><h2 id="tourTitle">${st.t}</h2><div class="ttxt">${typeof st.x==="function"?st.x():st.x}</div>`;
  $("#tourDots").innerHTML=tourSteps.map((_,i)=>`<i class="${i===tourI?"on":""}"></i>`).join("");
  $("#tourNext").textContent=tourI===n-1?"Empezar":"Siguiente";$("#tourSkip").hidden=tourI===n-1;
  requestAnimationFrame(tourPlace);$("#tourNext").focus({preventScroll:true});
}
function openTour(){
  closeMenu();if(isMobile()&&!$("#panel").classList.contains("collapsed"))setSheet(false);
  setTimeout(()=>{tourSteps=TOUR.filter(s=>!s.sel||tourVisible(s.sel));if(!tourSteps.length)return;tourI=0;$("#tour").hidden=false;tourShow()},isMobile()?320:0);
}
function endTour(){store.set(TOUR_KEY,1);$("#tour").hidden=true}
$("#tourNext").onclick=()=>{if(tourI<tourSteps.length-1){tourI++;tourShow()}else endTour()};
$("#tourSkip").onclick=endTour;
$("#tourStep").addEventListener("click",e=>{if(e.target.closest("[data-tpush]")){endTour();setTimeout(()=>{if(typeof openPush==="function")openPush()},250);return}const b=e.target.closest("[data-tprof]");if(!b)return;setProfile(b.dataset.tprof);$$("#tourStep [data-tprof]").forEach(x=>x.setAttribute("aria-pressed",x===b))});
$("#tour").addEventListener("keydown",e=>{if(e.key==="Escape"){e.stopPropagation();endTour()}});
addEventListener("resize",()=>{if(!$("#tour").hidden)tourPlace()});
$("#mTour").onclick=openTour;
const TOUR_DISABLED=/[?&](debug=1|tour=0)\b/.test(location.search);
if(!store.get(TOUR_KEY)&&!TOUR_DISABLED)setTimeout(()=>{if(!document.querySelector("dialog[open]")&&$("#tour").hidden)openTour()},1800);
