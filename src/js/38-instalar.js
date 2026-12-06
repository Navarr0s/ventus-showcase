/* ---------- instalar como app ---------- */
{
  const KEY="ventus.inst",isStd=()=>matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
  const ua=navigator.userAgent||"",iOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
  let ev=null;
  const rd=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch(_){return{}}};
  const wr=o=>{try{localStorage.setItem(KEY,JSON.stringify({...rd(),...o}))}catch(_){}};
  const can=()=>!isStd();
  const sync=()=>{$("#mInstall").hidden=!can();if(!can())$("#instBar").hidden=true};
  async function go(){
    if(ev){const e=ev;ev=null;try{await e.prompt();const r=await e.userChoice;if(r&&r.outcome==="dismissed")wr({no:Date.now()})}catch(_){}sync();return}
    if(iOS)toast("Toca Compartir y luego «Agregar a inicio» para instalar Ventus.",7000);
    else toast("Abre el menú del navegador y elige «Instalar app» o «Agregar a pantalla de inicio».",7000);
  }
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();ev=e;sync();arm()});
  window.addEventListener("appinstalled",()=>{ev=null;wr({done:1});sync()});
  $("#mInstall").onclick=()=>{closeMenu();go()};
  $("#instGo").onclick=()=>{$("#instBar").hidden=true;go()};
  $("#instNo").onclick=()=>{$("#instBar").hidden=true;wr({no:Date.now()})};
  let armed=false;
  function arm(){
    if(armed||!can()||!(ev||iOS))return;const st=rd();if(st.done||(st.no&&Date.now()-st.no<30*864e5))return;
    armed=true;const n=(st.n||0)+1;wr({n});if(n<2)return;
    setTimeout(()=>{if(can()&&!document.hidden)$("#instBar").hidden=false},25e3);
  }
  window.installInfo=()=>`${isStd()?"app instalada":"navegador"}, ${ev?"instalación directa disponible":"sin evento de instalación"}`;
  sync();if(iOS)arm();
}
