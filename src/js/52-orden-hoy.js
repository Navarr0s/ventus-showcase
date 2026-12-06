/* ---------- orden y visibilidad de las tarjetas de Hoy ---------- */
const TD_CARDS=[["tips","Recomendaciones"],["ai","Panorama y cambios (IA)"],["hours","Próximas horas"],["days","Próximos días"],["smn","Pronóstico oficial del SMN"],["tide","Marea"],["sta","Estaciones cercanas"],["cam","Webcam en vivo"],["tip","Tip del día"],["route","¿Vas a salir?"],["act","Actividades"],["det","Detalle de ahora"],["aq","Calidad del aire"],["sky","Sol y luna"],["reps","Reportes oficiales"]];
const TDO_KEY="ventus-tdord-v1";
const TDO=(()=>{const d={o:TD_CARDS.map(c=>c[0]),off:[]};try{const v=store.get(TDO_KEY);if(v&&Array.isArray(v.o)&&Array.isArray(v.off))return{o:v.o.filter(k=>TD_CARDS.some(c=>c[0]===k)),off:v.off.filter(k=>TD_CARDS.some(c=>c[0]===k))}}catch(e){}return d})();
function tdOrder(){const o=TDO.o.slice();for(const[k]of TD_CARDS)if(!o.includes(k)){const i=TD_CARDS.findIndex(c=>c[0]===k);o.splice(Math.min(i,o.length),0,k)}return o}
function tdoSave(){try{store.set(TDO_KEY,{o:TDO.o,off:TDO.off})}catch(e){}if(typeof TD!=="undefined"&&TD.on)renderToday()}
function renderTdOrd(focus){
  const el=$("#setTd");if(!el)return;const o=tdOrder(),lab=k=>(TD_CARDS.find(c=>c[0]===k)||[k,k])[1];
  el.innerHTML=o.map((k,i)=>`<li data-k="${k}"><label><input type="checkbox" ${TDO.off.includes(k)?"":"checked"} data-tdon="${k}"><span>${esc(lab(k))}</span></label><span class="tdomv"><button type="button" class="ghost sm" data-tdmv="-1" aria-label="Subir ${esc(lab(k))}"${i?"":" disabled"}>↑</button><button type="button" class="ghost sm" data-tdmv="1" aria-label="Bajar ${esc(lab(k))}"${i<o.length-1?"":" disabled"}>↓</button></span></li>`).join("");
  if(focus){const b=el.querySelector(`li[data-k="${focus[0]}"] [data-tdmv="${focus[1]}"]`);(b&&!b.disabled?b:el.querySelector(`li[data-k="${focus[0]}"] input`)).focus()}
}
function openTdOrd(){buildSettingsLists();setPane("hoy");const d=$("#setDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal();renderTdOrd();const h=$("#setTdT");if(h)h.scrollIntoView({block:"start"})}
$("#setTd").addEventListener("click",e=>{
  const b=e.target.closest("[data-tdmv]");if(!b)return;const k=b.closest("li").dataset.k,d=+b.dataset.tdmv,o=tdOrder(),i=o.indexOf(k),j=i+d;
  if(j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];TDO.o=o;tdoSave();renderTdOrd([k,d]);
});
$("#setTd").addEventListener("change",e=>{const k=e.target.dataset.tdon;if(!k)return;TDO.off=e.target.checked?TDO.off.filter(x=>x!==k):[...TDO.off,k];tdoSave()});
$("#setTdReset").onclick=()=>{TDO.o=TD_CARDS.map(c=>c[0]);TDO.off=[];tdoSave();renderTdOrd();toast("Orden de Hoy restablecido.")};
renderTdOrd();
function setPane(k){
  const tabs=[...$$("#setDlg [data-spane]")];if(!tabs.some(b=>b.dataset.spane===k))k="gen";
  tabs.forEach(b=>{const on=b.dataset.spane===k;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1});
  $$("#setDlg .spane").forEach(p=>p.hidden=p.dataset.pane!==k);
  try{store.set("ventus-setpane",k)}catch(e){}
  const b=$("#setDlg .setbody");if(b)b.scrollTop=0;
}
$$("#setDlg [data-spane]").forEach(b=>b.onclick=()=>setPane(b.dataset.spane));
$("#setDlg .settabs").addEventListener("keydown",e=>{if(e.key!=="ArrowRight"&&e.key!=="ArrowLeft")return;const t=[...$$("#setDlg [data-spane]")],i=t.findIndex(b=>b.getAttribute("aria-selected")==="true"),n=t[(i+(e.key==="ArrowRight"?1:t.length-1))%t.length];setPane(n.dataset.spane);n.focus();e.preventDefault()});
$("#setX").onclick=()=>$("#setDlg").close();
$("#setVer").textContent=`Ventus ${CFG.version}`;
setPane((()=>{try{return store.get("ventus-setpane")||"gen"}catch(e){return"gen"}})());
