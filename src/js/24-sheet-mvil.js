/* ---------- sheet (móvil) ---------- */
function setSheet(open){
  const p=$("#panel");p.classList.toggle("collapsed",!open);
  $("#app").classList.toggle("sheetopen",open&&isMobile());
  $("#sheetToggle").setAttribute("aria-expanded",open);
  $("#sheetToggle").setAttribute("aria-label",open?"Ocultar pronóstico detallado":"Mostrar pronóstico detallado");
  if(open&&D){renderMeteogram();renderModels();syncHours(true)}
}

function setPanelHidden(on,save=true){
  S.pnlHide=on&&!isMobile();$("#app").classList.toggle("pnlhide",S.pnlHide);$("#pnlTab").hidden=!S.pnlHide;
  if(save)store.set("ventus-pnlhide",on?1:0);
  if(S.pnlHide)pnlTabSync();else if(D){renderMeteogram();renderModels()}
  if(typeof positionFab==="function")positionFab();redraw();
}
function pnlChips(){
  const prof=S.profile||"intermedio",R=PEEK.R;
  if(prof==="avanzado")return{simple:false,html:R.slice(0,6).join("")};
  const has=l=>R.find(c=>c.includes(`<i>${l}</i>`)),out=[],al=has("Aviso");
  if(al)out.push(al);
  for(const l of prof==="basico"?["Sensación","Viento"]:["Viento","Sensación","Al sol","Ráfaga"]){const c=has(l);if(c)out.push(c)}
  return{simple:true,html:out.slice(0,prof==="basico"?2:4).join("")};
}
function pnlTabSync(){
  if(!S.pnlHide||!SER||!SER.U)return;const t=S.t,s=Math.hypot(SER.U[t],SER.V[t]);
  $("#pnlTabName").textContent=$("#pname").textContent;
  const v=$("#pnlTabVal");
  if(PEEK&&s===s){const pc=pnlChips();$("#pnlTab").classList.toggle("simple",pc.simple);v.innerHTML=`<span class="pt-t">${PEEK.i}${PEEK.T}°</span>${pc.simple?`<span class="pt-g">${pc.html}</span>`:pc.html}`;$("#pnlTab").setAttribute("aria-label",`Mostrar la ficha de ${$("#pname").textContent}: ${$("#miniwind").dataset.txt||""}`)}
  else v.textContent=s===s?`${spd(s)} ${U().l}`:"";
}
$("#pnlHide").onclick=()=>setPanelHidden(true);
$("#pnlTab").onclick=()=>setPanelHidden(false);
addEventListener("keydown",e=>{if((e.key==="p"||e.key==="P")&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement&&document.activeElement.tagName||"")&&!document.querySelector("dialog[open]")&&!isMobile())setPanelHidden(!S.pnlHide)});
addEventListener("resize",()=>{if(S.pnlHide&&isMobile())setPanelHidden(false,false)});
$("#miniwind").addEventListener("click",()=>{if($("#panel").classList.contains("collapsed"))setSheet(true)});
$("#flowMap").onclick=e=>{e.stopPropagation();setSheet(false);if(S.view==="today")setToday(false)};
$("#flowToday").onclick=e=>{e.stopPropagation();setToday(true)};
$("#flowRep").onclick=e=>{e.stopPropagation();openRep()};
