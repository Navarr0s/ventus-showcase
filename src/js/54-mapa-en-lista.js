/* ---------- mapa en lista: alternativa accesible al canvas ---------- */
function mapListRows(){
  const L=layer();if(!D||!L||L.sat)return[];
  const out=[];
  for(const[n,la,lo,r]of CITIES){if(r>2)continue;
    let v=fsample(fieldsFor(L.v,S.t),la,lo);if(L.marine&&inLand(la,lo))v=NaN;
    let dir="";if(L.kind==="speed"){const u=fsample(fieldsFor("U",S.t),la,lo),vv=fsample(fieldsFor("V",S.t),la,lo);if(u===u)dir=card(dirFromUV(u,vv))}
    out.push({n,la,lo,v,dir})}
  return out;
}
function renderMapList(){
  const L=layer(),box=$("#listBody");if(!box)return;
  if(!D||!L){box.innerHTML="<p>Cargando pronóstico…</p>";return}
  if(L.sat){box.innerHTML="<p>La capa de satélite es una imagen; elige otra capa para ver valores.</p>";return}
  const{o,hh}=tLabel(),rows=mapListRows();
  $("#listSub").textContent=`${L.name} · ${dowOf(o)} ${o.d}, ${hh} · ${zoneLabel()}`;
  box.innerHTML=`<table class="maptbl"><caption class="srlive">${esc(L.name)} en ciudades principales, ${dowOf(o)} ${o.d} a las ${hh}</caption><thead><tr><th scope="col">Lugar</th><th scope="col">${esc(L.name)} (${esc(unitOf(L))})</th>${L.kind==="speed"?'<th scope="col">Dirección</th>':""}<th scope="col"><span class="srlive">Acción</span></th></tr></thead><tbody>${rows.map((r,i)=>`<tr><th scope="row">${esc(r.n)}</th><td class="num">${r.v===r.v?valFmt(L,r.v):"–"}</td>${L.kind==="speed"?`<td>${r.dir?"del "+r.dir:"–"}</td>`:""}<td><button type="button" class="ghost sm" data-li="${i}">Pronóstico</button></td></tr>`).join("")}</tbody></table>`;
  box.querySelectorAll("[data-li]").forEach(b=>b.onclick=()=>{const r=rows[+b.dataset.li];$("#listDlg").close();select({lat:r.la,lon:r.lo,name:r.n},{center:true})});
}
function openMapList(){closeMenu();renderMapList();const d=$("#listDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal()}
$("#mList").onclick=openMapList;$("#listClose").onclick=()=>$("#listDlg").close();
$("#skipList").onclick=e=>{e.preventDefault();openMapList()};
document.addEventListener("keydown",e=>{if((e.key==="a"||e.key==="A")&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target.tagName||""))&&!document.querySelector("dialog[open]")){e.preventDefault();openMapList()}});
