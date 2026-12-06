/* ---------- ciclones (NHC) ---------- */
let STORMS={storms:[],outlook:[],ts:0};
const KT=1.852;
const stormW=s=>s.wind!=null?s.wind:({HU:70,TS:45,TD:30}[s.class]??null);
const wTxt=w=>w==null?"–":`${spd(w*KT)} ${U().l}`;
const catL=l=>l==="D"?"DT":l==="T"?"TT":l?"Cat "+l:"–";
const isoZ=u=>u?(/Z$|[+-]\d\d:?\d\d$/.test(u)?u:u+"Z"):"";
const SS=[[34,"D","#6fb6ff","Depresión tropical"],[64,"T","#3fd0c9","Tormenta tropical"],[83,"1","#ffe066","Categoría 1"],[96,"2","#ffc04d","Categoría 2"],[113,"3","#ff8f3a","Categoría 3"],[137,"4","#ff5a4a","Categoría 4"],[1e9,"5","#d63ad6","Categoría 5"]];
const ssOf=kt=>{if(kt==null)return["","#9aa7af","Sin dato"];for(const[lim,l,c,n]of SS)if(kt<lim)return[l,c,n];return SS[6].slice(1)};
const CLASS_ES={HU:"Huracán",MH:"Huracán mayor",TS:"Tormenta tropical",TD:"Depresión tropical",STS:"Tormenta subtropical",SD:"Depresión subtropical",STD:"Depresión subtropical",PTC:"Ciclón tropical potencial",PC:"Ciclón tropical potencial",PT:"Ciclón postropical",TY:"Tifón",STY:"Supertifón"};
const OUTLOOK_C={low:["rgba(240,200,60,.16)","#e3b62a","baja"],medium:["rgba(240,140,40,.2)","#e8862c","media"],high:["rgba(230,70,60,.22)","#e0463c","alta"],nearzero:["rgba(160,170,180,.12)","#9aa7af","casi nula"]};
const outlookStyle=c=>OUTLOOK_C[(c||"").toLowerCase()]||OUTLOOK_C.low;
function kmBetween(a,b,c,d){const p1=a*D2R,p2=c*D2R,dl=(d-b)*D2R,x=Math.sin((p2-p1)/2)**2+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)**2;return 6371*2*Math.asin(Math.min(1,Math.sqrt(x)))}
const CARD8=["norte","noreste","este","sureste","sur","suroeste","oeste","noroeste"];
function tzOffsetMin(t){const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return(Date.UTC(+p.year,+p.month-1,+p.day,+p.hour%24,+p.minute)-t)/60000}
function localEpoch(s){const o=tp(s),g=Date.UTC(o.y,o.m-1,o.d,o.h);return g-tzOffsetMin(g)*60000}
function fmtLocal(iso){const t=Date.parse(iso.replace("Z",":00Z"));const p=Object.fromEntries(new Intl.DateTimeFormat("es-MX",{timeZone:TZ,weekday:"short",day:"numeric",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date(t)).map(x=>[x.type,x.value]));return`${p.weekday.replace(".","")} ${p.day} ${p.hour}h`}
const stormEpoch=p=>p.t?Date.parse(p.t.replace("Z",":00Z")):NaN;
function stormAt(st,t){
  const tr=(st.track||[]).filter(p=>p.t);if(tr.length<2)return null;
  const e=tr.map(stormEpoch);if(t<e[0]||t>e[e.length-1])return null;
  for(let i=0;i<tr.length-1;i++)if(t>=e[i]&&t<=e[i+1]){const f=(t-e[i])/(e[i+1]-e[i]||1);const w=tr[i].wind!=null&&tr[i+1].wind!=null?tr[i].wind+(tr[i+1].wind-tr[i].wind)*f:tr[i].wind;return{lat:tr[i].lat+(tr[i+1].lat-tr[i].lat)*f,lon:tr[i].lon+(tr[i+1].lon-tr[i].lon)*f,wind:w}}
  return null;
}
async function loadStorms(){
  if(!BUILD.storms)return;
  try{const r=await fetch(BUILD.storms,{cache:"no-cache"});if(!r.ok)return;const j=await r.json();STORMS={storms:(j.storms||[]).filter(s=>!(s.source==="gdacs"&&s.wind==null&&s.updated&&Date.now()-Date.parse(isoZ(s.updated))>12*36e5)),outlook:j.outlook||[],ts:j.ts||0};if(typeof loadStormTracks==="function")loadStormTracks();renderCyclones();drawTop();if(typeof renderWwNear==="function")renderWwNear();if(typeof TD!=="undefined"&&TD.on&&typeof renderToday==="function")renderToday()}catch(e){console.warn("Ventus: ciclones no disponibles",e)}
}
function ringPath(c,ring){c.moveTo(lx(ring[0][0]),ly(ring[0][1]));for(let i=1;i<ring.length;i++)c.lineTo(lx(ring[i][0]),ly(ring[i][1]));c.closePath()}
function spiral(c,x,y,r,col){
  c.save();c.translate(x,y);c.lineCap="round";
  c.strokeStyle="rgba(10,14,18,.75)";c.lineWidth=6;c.beginPath();c.arc(0,0,r*.42,0,7);c.stroke();
  for(const rot of[0,Math.PI]){c.save();c.rotate(rot);c.beginPath();c.arc(0,-r*.42,r*.95,Math.PI*.5,Math.PI*1.18,false);c.strokeStyle="rgba(10,14,18,.75)";c.lineWidth=6;c.stroke();c.strokeStyle=col;c.lineWidth=3.2;c.stroke();c.restore()}
  c.fillStyle=col;c.beginPath();c.arc(0,0,r*.42,0,7);c.fill();c.lineWidth=1.5;c.strokeStyle="rgba(10,14,18,.8)";c.stroke();
  c.restore();
}
function drawStorms(c){
  if(!S.cyclones||!BUILD.storms)return;
  const light=isLight(),ink=light?"rgba(16,28,38,.85)":"rgba(240,244,247,.9)",halo=col("--halo");
  c.save();c.lineJoin="round";
  for(const a of STORMS.outlook){
    const[fill,stroke,lbl]=outlookStyle(a.c7);
    if(a.poly&&a.poly.length){c.beginPath();for(const r of a.poly)ringPath(c,r);c.fillStyle=fill;c.fill("evenodd");c.setLineDash([6,5]);c.strokeStyle=stroke;c.lineWidth=2;c.stroke();c.setLineDash([])}
    const ctr=a.point||(a.poly&&a.poly[0]&&[a.poly[0].reduce((s,v)=>s+v[0],0)/a.poly[0].length,a.poly[0].reduce((s,v)=>s+v[1],0)/a.poly[0].length]);
    if(ctr){const x=lx(ctr[0]),y=ly(ctr[1]);c.strokeStyle=stroke;c.lineWidth=3;c.beginPath();c.moveTo(x-7,y-7);c.lineTo(x+7,y+7);c.moveTo(x+7,y-7);c.lineTo(x-7,y+7);c.stroke();
      c.font=`600 11.5px ${col("--f-ui")}`;c.textBaseline="middle";c.lineWidth=3;c.strokeStyle=halo;const t=`${a.p7} en 7 días`;c.strokeText(t,x+12,y);c.fillStyle=ink;c.fillText(t,x+12,y)}
  }
  const tnow=D?localEpoch(D.times[S.t])+S.f*DT()*3600e3:Date.now();
  STORMS.hit=null;
  for(const st of STORMS.storms){
    if(st.lat==null)continue;const sel=S.storm===st.id;
    for(const r of st.cone||[]){c.beginPath();ringPath(c,r);c.fillStyle=light?"rgba(20,40,60,.10)":"rgba(255,255,255,.12)";c.fill();c.strokeStyle=light?"rgba(20,40,60,.55)":"rgba(255,255,255,.6)";c.lineWidth=sel?2:1.4;c.stroke()}
    for(const rad of(st.radii||[]).slice().sort((a,b)=>a.kt-b.kt)){c.beginPath();for(const r of rad.rings)ringPath(c,r);c.fillStyle=rad.kt>=64?"rgba(230,60,50,.28)":rad.kt>=50?"rgba(240,140,40,.24)":"rgba(240,210,60,.2)";c.fill("evenodd")}
    drawWW(c,st);
    const best=st.best||[];
    if(best.length>1){c.beginPath();best.forEach((p,i)=>{const x=lx(p.lon),y=ly(p.lat);i?c.lineTo(x,y):c.moveTo(x,y)});c.strokeStyle=ink;c.globalAlpha=.55;c.lineWidth=1.6;c.stroke();c.globalAlpha=1;
      for(const p of best){const[, cc]=ssOf(p.wind);c.beginPath();c.arc(lx(p.lon),ly(p.lat),2.6,0,7);c.fillStyle=cc;c.fill()}}
    const tr=st.track||[];
    if(tr.length>1){c.beginPath();tr.forEach((p,i)=>{const x=lx(p.lon),y=ly(p.lat);i?c.lineTo(x,y):c.moveTo(x,y)});c.setLineDash([7,5]);c.strokeStyle=ink;c.lineWidth=2;c.stroke();c.setLineDash([]);
      c.font=`600 10.5px ${col("--f-num")}`;c.textAlign="center";c.textBaseline="middle";
      tr.forEach((p,i)=>{if(i===0)return;const[l,cc]=ssOf(p.wind),x=lx(p.lon),y=ly(p.lat);c.beginPath();c.arc(x,y,8,0,7);c.fillStyle=cc;c.fill();c.lineWidth=1.5;c.strokeStyle="rgba(10,14,18,.8)";c.stroke();c.fillStyle="#11161a";c.fillText(l,x,y+.5);
        if(!sel&&p.t&&(i%2===0||i===tr.length-1)&&V.k>45){c.textAlign="left";c.font=`500 10.5px ${col("--f-ui")}`;c.lineWidth=3;c.strokeStyle=halo;const tt=fmtLocal(p.t);c.strokeText(tt,x+11,y);c.fillStyle=ink;c.fillText(tt,x+11,y);c.textAlign="center";c.font=`600 10.5px ${col("--f-num")}`}});
      c.textAlign="left"}
    const[l,cc]=ssOf(stormW(st)),x=lx(st.lon),y=ly(st.lat);
    spiral(c,x,y,sel?17:14,cc);
    if(sel){
      STORMS.hit=[];const boxes=[[x-22,y-34,150,46]];
      const place=(txt,px,py)=>{c.font=`500 10.5px ${col("--f-ui")}`;c.textAlign="left";const w=c.measureText(txt).width,bx=px+11,by=py-7;
        for(const b of boxes)if(bx<b[0]+b[2]+2&&bx+w>b[0]-2&&by<b[1]+b[3]+2&&by+14>b[1]-2)return;
        boxes.push([bx,by,w,14]);c.lineWidth=3;c.strokeStyle=halo;c.strokeText(txt,bx,py);c.fillStyle=ink;c.fillText(txt,bx,py)};
      const bp=(st.best||[]).filter(q=>q.t);
      bp.forEach((q,i)=>{const px=lx(q.lon),py=ly(q.lat);STORMS.hit.push([px,py,q,st,"past"]);
        if(i<bp.length-1&&(bp.length-1-i)%4===0&&V.k>=30)place(`${fmtLocal(q.t)} · ${wTxt(q.wind)}${q.p?` · ${q.p} hPa`:""}`,px,py)});
      (st.track||[]).forEach((q,i)=>{if(i===0)return;const px=lx(q.lon),py=ly(q.lat);STORMS.hit.push([px,py,q,st,"fc"]);
        if(q.t)place(`${fmtLocal(q.t)}${q.wind!=null?` · ${wTxt(q.wind)}`:""}`,px,py)});
      c.textAlign="left"}
    const ghost=stormAt(st,tnow);
    if(ghost&&Math.abs(tnow-Date.now())>2*3600e3){const gx=lx(ghost.lon),gy=ly(ghost.lat);c.setLineDash([3,3]);c.strokeStyle=ssOf(ghost.wind)[1];c.lineWidth=2.5;c.beginPath();c.arc(gx,gy,12,0,7);c.stroke();c.setLineDash([]);c.beginPath();c.arc(gx,gy,3,0,7);c.fillStyle=ssOf(ghost.wind)[1];c.fill()}
    if(st.source==="nhc"&&typeof drawModelTrack==="function")drawModelTrack(c,st,tnow);
    c.font=`700 12.5px ${col("--f-ui")}`;c.textBaseline="middle";c.lineWidth=3.5;c.strokeStyle=halo;
    const lab=`${(st.name||"").toUpperCase()} · ${l==="T"?"TT":l==="D"?"DT":l?"H"+l:"–"} · ${wTxt(st.wind)}`;
    c.strokeText(lab,x+20,y-14);c.fillStyle=ink;c.fillText(lab,x+20,y-14);
  }
  c.restore();
}
function stormHit(x,y){
  if(!S.cyclones)return null;
  for(const st of STORMS.storms){if(st.lat==null)continue;if(Math.hypot(lx(st.lon)-x,ly(st.lat)-y)<20)return st}
  return null;
}
function stormPtHit(x,y){
  if(!S.cyclones||!S.storm||!STORMS.hit)return null;let best=null,bd=11;
  for(const h of STORMS.hit){const d=Math.hypot(h[0]-x,h[1]-y);if(d<bd){bd=d;best=h}}
  return best;
}
function showStormPt(h,x,y){
  const[,,q,st,kind]=h,el=$("#obsCard"),[pl,pc,pn]=ssOf(q.wind),pname=S.sel.name||"el punto";el.dataset.rep="";
  const rows=[["Posición",coordStr(q.lat,q.lon)],["Viento",wTxt(q.wind)]];
  if(q.gust!=null)rows.push(["Ráfagas",wTxt(q.gust)]);
  if(q.p)rows.push(["Presión",`${q.p} hPa`]);
  rows.push(["Categoría",q.wind!=null?pn:"Sin dato"],["A "+pname,`${Math.round(kmBetween(S.sel.lat,S.sel.lon,q.lat,q.lon))} km`]);
  const src=kind==="past"?"Recorrido observado":st.source==="nhc"?"Pronóstico oficial del NHC":"Pronóstico de GDACS";
  el.innerHTML=`<button class="oc-x" aria-label="Cerrar"><svg class="i"><use href="#i-x"/></svg></button><h3>${esc(CLASS_ES[st.class]||"Ciclón")} ${esc(st.name)}</h3><div class="oc-sub">${src} · ${q.t?fmtLocal(q.t)+" (hora local)":"sin hora"}</div><dl>${rows.map(r=>`<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>`;
  el.hidden=false;placeObsCard(el,x,y);
  el.querySelector(".oc-x").onclick=hideObsCard;el.querySelector(".oc-x").focus({preventScroll:true});
}
function focusStorm(id,open=true){
  const st=STORMS.storms.find(s=>s.id===id);if(!st)return;
  S.storm=id;
  if(inView(st.lat,st.lon,8)){V.k=Math.max(30,Math.min(V.k,70));centerOn(st.lat,st.lon)}else toast(`${st.name} está fuera del área del mapa (${Math.abs(st.lat).toFixed(1)}°${st.lat>=0?"N":"S"}, ${Math.abs(st.lon).toFixed(1)}°${st.lon<0?"O":"E"}).`,4500);
  renderCyclones();redraw();
  if(open&&isMobile())setSheet(true);
  const el=document.querySelector(`.cy[data-id="${id}"]`);if(el)el.scrollIntoView({block:"nearest",behavior:reduceMotion?"auto":"smooth"});
}
function inView(lat,lon,pad){return lat>=GRID.lat0-pad&&lat<=GRID.lat0+(NY-1)*GRID.dlat+pad&&lon>=GRID.lon0-pad&&lon<=GRID.lon0+(NX-1)*GRID.dlon+pad}
const TRACK_KEY="ventus-track-v1";
function getTracked(){try{return new Set(JSON.parse(localStorage.getItem(TRACK_KEY)||"[]"))}catch{return new Set()}}
function setTracked(s){try{localStorage.setItem(TRACK_KEY,JSON.stringify([...s]))}catch{}}
function renderCyclones(){
  const sect=$("#cySect"),box=$("#cyclones"),chip=$("#cyChip");if(!sect)return;
  if(!BUILD.storms){sect.hidden=true;chip.hidden=true;return}
  const st=STORMS.storms,ol=STORMS.outlook.filter(a=>parseFloat(a.p7)>=20);
  sect.hidden=!S.cyclones;
  const near=st.filter(s=>s.lat!=null&&inView(s.lat,s.lon,15));
  chip.hidden=!S.cyclones||!st.length;
  if(st.length){const top=(near[0]||st[0]);chip.querySelector(".cyn").innerHTML=st.length===1?`<b>${esc(top.name)}</b> <small>${esc(ssOf(stormW(top))[2].toLowerCase())}</small>`:`<b>${st.length} ciclones</b>`;chip.querySelector("svg").style.color=ssOf(stormW(top))[1]}
  {const b=$("#pnavCy");if(b)b.hidden=!S.cyclones||!BUILD.storms}
  $("#cyHint").textContent=STORMS.ts?`NHC · ${agoStr(STORMS.ts)}`:"";
  if(!st.length&&!ol.length){box.innerHTML=`<p class="cynone">Sin ciclones activos en el Pacífico oriental ni en el Atlántico. Zonas de formación: ninguna con probabilidad relevante.</p>`;return}
  const{lat:pla,lon:plo}=S.sel,pname=S.sel.name||"el punto";
  const tracked=getTracked();
  let h="";
  for(const s of st.slice().sort((a,b)=>(inView(b.lat,b.lon,15)-inView(a.lat,a.lon,15))||(b.wind||0)-(a.wind||0))){
    const[l,cc,cat]=ssOf(stormW(s)),sel=S.storm===s.id,dist=s.lat!=null?kmBetween(pla,plo,s.lat,s.lon):NaN;
    const mov=s.dir!=null&&s.speed!=null?`al ${CARD8[Math.round((s.dir%360)/45)%8]}, ${Math.round(s.speed*1.609344)} km/h`:"–";
    let closest=null;for(const p of s.track||[]){const d=kmBetween(pla,plo,p.lat,p.lon);if(!closest||d<closest.d)closest={d,t:p.t}}
    const visible=inView(s.lat,s.lon,8);
    const isTrk=s.source==="nhc"&&tracked.has(s.id);
    h+=`<div class="cy${visible?"":" out"}" data-id="${esc(s.id)}" aria-current="${sel}">
      <div class="top"><span class="cat" style="background:${cc}">${l}</span><div class="nm"><b>${esc(CLASS_ES[s.class]||s.class||"Ciclón")} ${esc(s.name)}</b><span>${esc(cat)} · aviso #${esc(String(s.adv||"").replace(/^0+/,""))}${visible?"":" · fuera del mapa"}</span></div>${s.source==="nhc"?`<button class="cy-track${isTrk?" on":""}" data-track="${esc(s.id)}" title="${isTrk?"Dejar de seguir":"Recibir boletines de este ciclón"}">${isTrk?"★":"☆"}</button>`:""}<button class="go" data-go="${esc(s.id)}">${sel?"Centrado":"Ver"}</button></div>
      <dl class="facts"><div><dt>Viento</dt><dd>${wTxt(s.wind)}</dd></div><div><dt>Presión</dt><dd>${s.pressure!=null?s.pressure+" hPa":"–"}</dd></div><div><dt>Movimiento</dt><dd>${mov}</dd></div><div><dt>A ${esc(pname)}</dt><dd>${dist===dist?Math.round(dist)+" km":"–"}</dd></div><div class="wide"><dt>Posición</dt><dd>${s.lat!=null?coordStr(s.lat,s.lon):"–"}</dd></div><div class="wide"><dt>Actualizado</dt><dd>${s.updated?agoStr(Date.parse(isoZ(s.updated))):"–"} · ${s.source==="nhc"?"NHC (oficial)":"GDACS"}</dd></div></dl>${s.wind==null&&s.source==="gdacs"?`<p class="cynote">GDACS no publica el viento actual de este sistema.</p>`:""}`;
    if(typeof stormSyncHtml==="function")h+=stormSyncHtml(s);
    if(sel&&(s.track||[]).length){
      h+=`<table><thead><tr><th>Hora local</th><th>Intensidad</th><th>Viento</th><th>A ${esc(pname)}</th></tr></thead><tbody>${s.track.map(p=>{const[pl,pc,pn]=ssOf(p.wind);return`<tr><td>${p.t?fmtLocal(p.t):"–"}</td><td><i style="background:${pc}"></i>${pl==="D"?"DT":pl==="T"?"TT":"Cat "+pl}</td><td>${wTxt(p.wind)}</td><td>${Math.round(kmBetween(pla,plo,p.lat,p.lon))} km</td></tr>`}).join("")}</tbody></table>`;
      const bh=(s.best||[]).filter(p=>p.t).slice().reverse();
      if(bh.length)h+=`<details class="cyhist"><summary>Recorrido hasta ahora (${bh.length} posiciones)</summary><table><thead><tr><th>Hora local</th><th>Intensidad</th><th>Viento</th><th>Presión</th></tr></thead><tbody>${bh.map(p=>{const[pl,pc]=ssOf(p.wind);return`<tr><td>${fmtLocal(p.t)}</td><td><i style="background:${pc}"></i>${catL(pl)}</td><td>${wTxt(p.wind)}</td><td>${p.p?p.p+" hPa":"–"}</td></tr>`}).join("")}</tbody></table></details>`;
      if(closest)h+=`<p class="cynote">Paso más cercano a ${esc(pname)} según el pronóstico: ${Math.round(closest.d)} km${closest.t?`, ${fmtLocal(closest.t)}`:""}. El cono marca dónde podría estar el centro; lluvia, viento y oleaje pueden llegar mucho más lejos.</p>`;
    }
    const basin=(s.id||"").slice(0,2);
    if(s.source==="gdacs")h+=`<div class="links">${s.advisory_url?`<a href="${esc(s.advisory_url)}" target="_blank" rel="noopener">Reporte de GDACS</a>`:""}</div></div>`;
    else h+=`<div class="links">${s.advisory_url?`<a href="${esc(s.advisory_url)}" target="_blank" rel="noopener">Aviso del NHC</a>`:""}${s.graphics_url?`<a href="${esc(s.graphics_url)}" target="_blank" rel="noopener">Gráficos del NHC</a>`:""}<a href="https://smn.conagua.gob.mx/es/pronosticos/avisos/aviso-de-ciclon-tropical-en-el-oceano-${basin==="al"?"atlantico":"pacifico"}" target="_blank" rel="noopener">Aviso del SMN</a></div>${nhcBox(s)}</div>`;
  }
  for(const a of ol){const[,stroke,lvl]=outlookStyle(a.c7);
    h+=`<div class="cy" data-ol="${esc(a.basin)}-${esc(a.id)}"><div class="top"><span class="cat" style="background:${stroke}">✕</span><div class="nm"><b>${esc(a.title||"Zona de posible formación")}</b><span>Probabilidad ${esc(lvl)}: ${esc(a.p2||"?")} en 48 h · ${esc(a.p7||"?")} en 7 días</span></div><button class="go" data-ol-go="${esc(a.basin)}-${esc(a.id)}">Ver</button></div></div>`}
  h+=`<p class="cynote">Atlántico y Pacífico este: datos oficiales del National Hurricane Center (NOAA). Resto del mundo: GDACS (Comisión Europea y ONU), con trayectoria e intensidad simplificadas. No sustituyen los avisos del SMN ni de Protección Civil.</p>`;
  if(st.some(s=>s.ww&&s.ww.length)){const ks=new Set(st.flatMap(s=>(s.ww||[]).map(w=>w.k)));h+=`<p class="cynote wwleg"><b>Costa bajo alerta del NHC:</b> ${["HWR","HWA","TWR","TWA"].filter(k=>ks.has(k)).map(k=>`<span><i style="background:${WW_STYLE[k][0]}"></i>${({HWR:"aviso de huracán",HWA:"vigilancia de huracán",TWR:"aviso de tormenta tropical",TWA:"vigilancia de tormenta tropical"})[k]}</span>`).join("")}</p>`}
  if(st.length)h+=cycloneTip();
  box.innerHTML=h;
  box.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>focusStorm(b.dataset.go));
  box.querySelectorAll("[data-track]").forEach(b=>b.onclick=()=>{const t=getTracked();if(t.has(b.dataset.track))t.delete(b.dataset.track);else t.add(b.dataset.track);setTracked(t);renderCyclones();toast(t.has(b.dataset.track)?"Recibirás boletines del NHC para este ciclón":"Ya no seguirás este ciclón",2500)});
  box.querySelectorAll("[data-ol-go]").forEach(b=>b.onclick=()=>{const a=STORMS.outlook.find(o=>`${o.basin}-${o.id}`===b.dataset.olGo);if(!a)return;const pt=a.point||(a.poly[0]&&[a.poly[0].reduce((s,v)=>s+v[0],0)/a.poly[0].length,a.poly[0].reduce((s,v)=>s+v[1],0)/a.poly[0].length]);if(pt){V.k=Math.max(30,Math.min(V.k,60));centerOn(pt[1],pt[0])}});
}
