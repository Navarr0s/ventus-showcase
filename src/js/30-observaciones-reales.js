/* ---------- observaciones reales ---------- */
const OBS={data:null,at:0,busy:false,hit:[]};
async function loadObs(force){
  if(!BUILD.obs||OBS.busy||(!force&&OBS.data&&Date.now()-OBS.at<600000))return;
  OBS.busy=true;
  try{
    const[r,rx]=await Promise.all([fetch(BUILD.obs,{cache:"no-cache"}),BUILD.obsx?fetch(BUILD.obsx,{cache:"no-cache"}).catch(()=>null):null]);
    if(r.ok){const d=await r.json();
      if(rx&&rx.ok){try{const x=await rx.json(),lim=Date.now()/1000-10800;
        if(x&&Array.isArray(x.obs)&&Date.now()-x.ts<3600000)d.obs=d.obs.concat(x.obs.filter(o=>o.t>=lim&&o.s==="e"))}catch(_){}}
      OBS.data=d;OBS.ord=null;OBS.at=Date.now();if(S.obs)drawTop();renderPrecision();if(typeof autoModel==="function")autoModel()}}
  catch(e){console.warn("Ventus: observaciones",e)}
  finally{OBS.busy=false}
}
function setObs(on){
  S.obs=on;savePrefs();$("#mObs").setAttribute("aria-checked",on);
  if(on){if(!BUILD.obs){toast("Las observaciones solo están en la versión instalada.");}loadObs();toast("Observaciones: aeropuertos (METAR), boyas (NDBC), estaciones de SEMAR y mareógrafos (triángulos). Toca una estación para ver el dato.",4800)}else hideObsCard();
  drawTop();
}
$("#mObs").onclick=()=>setObs(!S.obs);
$("#mObs").setAttribute("aria-checked",S.obs);
function drawObs(c){
  OBS.hit=[];if(!OBS.data||!OBS.data.obs){loadObs();return}
  if(Date.now()-OBS.at>600000)loadObs();
  const L0=LAYERS.find(l=>l.id==="wind"),cell=V.k<12?30:V.k<40?26:V.k<120?24:18,used=new Set(),showT=V.k>=45;
  const ord=OBS.ord||(OBS.ord=[...OBS.data.obs].sort((a,b)=>(a.s===b.s?0:a.s==="b"?-1:1)));
  c.save();c.lineCap="round";c.font=`600 10px ${col("--f-num")}`;c.textBaseline="middle";
  const halo=col("--halo"),fg=col("--fg");
  for(const o of ord){
    const x=lx(o.lo),y=ly(o.la);if(x<-8||y<-8||x>W+8||y>H+8)continue;
    const key=Math.floor(x/cell)+","+Math.floor(y/cell);if(used.has(key))continue;used.add(key);OBS.hit.push([x,y,o]);
    const w=o.w,cl=w!=null?lutColor(L0,w).bg:"rgba(150,160,170,.9)";
    if(w!=null&&w>=2&&o.d!=null){const a=(o.d+180)*D2R,len=7+Math.min(w,80)/5,ex=x+Math.sin(a)*len,ey=y-Math.cos(a)*len;
      c.strokeStyle=halo;c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke();
      c.strokeStyle=cl;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()}
    c.fillStyle=cl;c.strokeStyle=halo;c.lineWidth=1.6;c.beginPath();
    if(o.s==="b"){c.moveTo(x,y-5);c.lineTo(x+5,y);c.lineTo(x,y+5);c.lineTo(x-5,y);c.closePath()}else if(o.s==="e"){c.rect(x-4,y-4,8,8)}else c.arc(x,y,4,0,7);
    c.fill();c.stroke();
    if(showT){const t=o.s==="b"&&o.h!=null?`${fmt(o.h,1)} m`:o.T!=null?`${fmt(o.T)}°`:"";if(t){c.lineWidth=3;c.strokeStyle=halo;c.strokeText(t,x+7,y+7);c.fillStyle=fg;c.fillText(t,x+7,y+7)}}
  }
  c.restore();
  if(typeof drawTg==="function")drawTg(c,used,cell);
}
function obsHit(x,y){if(!S.obs)return null;let best=null,bd=hitR(14);for(const[hx,hy,o]of OBS.hit){const d=Math.hypot(hx-x,hy-y);if(d<bd){bd=d;best=o}}return best?{o:best,d:bd}:null}
const verifTxt=(v,k,f)=>{const g=v&&v.gfs&&v.gfs[k],e=v&&v.ecmwf&&v.ecmwf[k];if(!g&&!e)return"";const p=x=>x?`±${f(x[0])}`:"–";return`${p(g)} GFS · ${p(e)} ECMWF`};
function obsPlace(o){let b=null,bd=40;for(const c of CITIES){const d=Math.hypot(c[1]-o.la,(c[2]-o.lo)*Math.cos(o.la*D2R))*111;if(d<bd){bd=d;b=c[0]}}return b}
function showObsCard(o,x,y){
  if(o.s==="m"){showTgCard(o.tg,x,y);return}
  const el=$("#obsCard"),age=Math.round((Date.now()/1000-o.t)/60),u=U().l;el.dataset.rep="";
  const rows=[];
  if(o.w!=null)rows.push(["Viento",o.w<2?"Calma":`${spd(o.w)} ${u}${o.d!=null?` del ${card(o.d)}`:""}`]);
  if(o.g!=null)rows.push(["Ráfaga",`${spd(o.g)} ${u}`]);
  if(o.T!=null)rows.push(["Temperatura",`${fmt(o.T,1)} °C`]);
  if(o.r!=null)rows.push(["Humedad",`${fmt(o.r)} %`]);
  if(o.F!=null)rows.push(["Sensación térmica",`${fmt(o.F)} °C`]);
  if(o.p!=null)rows.push(["Presión",`${fmt(o.p,1)} hPa`]);
  if(o.h!=null)rows.push(["Oleaje",`${fmt(o.h,1)} m`]);
  if(o.sst!=null)rows.push(["Temp. del mar",`${fmt(o.sst,1)} °C`]);
  const v=o.v,vw=verifTxt(v,"w",x=>`${spd(x)} ${u}`),vt=verifTxt(v,"T",x=>`${fmt(x,1)} °C`),vh=verifTxt(v,"h",x=>`${fmt(x,2)} m`),vf=verifTxt(v,"F",x=>`${fmt(x,1)} °C`);
  const nn=v?Math.max(...Object.values(v).flatMap(m=>Object.values(m).map(a=>a[2]))):0;
  el.innerHTML=`<button class="oc-x" aria-label="Cerrar"><svg class="i"><use href="#i-x"/></svg></button><h3>${o.s==="e"?`Estación ${esc(o.nm||o.id)}`:(o.s==="b"?`Boya ${esc(o.id)}`:(()=>{const pl=obsPlace(o);return pl?`Aeropuerto de ${esc(pl)} <span class="oc-id">${esc(o.id)}</span>`:`Aeropuerto ${esc(o.id)}`})())}</h3><div class="oc-sub">${o.s==="e"?"SEMAR":o.s==="b"?"NOAA NDBC":"METAR"} · medido ${age<1?"hace un momento":age<60?`hace ${age} min`:`hace ${Math.floor(age/60)} h ${age%60} min`} · ${coordStr(o.la,o.lo)}</div><dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")||"<dt>Sin datos</dt><dd></dd>"}</dl>${vw||vt||vh?`<div class="oc-v"><b>Error medio del pronóstico aquí</b> (${nn} ${nn===1?"comparación":"comparaciones"}, 7 días)${vw?`<br>Viento: ${vw}`:""}${vt?`<br>Temperatura: ${vt}`:""}${vf?`<br>Sensación térmica: ${vf}`:""}${vh?`<br>Oleaje: ${vh}`:""}</div>`:o.s==="e"?`<div class="oc-v">Estación oficial de la Secretaría de Marina. Dato con control de calidad de Ventus; aún no se compara contra los modelos.</div>`:`<div class="oc-v">Todavía no hay suficientes datos para medir la precisión de los modelos aquí.</div>`}${o.raw?`<div class="oc-raw">${esc(o.raw)}</div>`:""}`;
  el.hidden=false;
  placeObsCard(el,x,y);
  el.querySelector(".oc-x").onclick=hideObsCard;el.querySelector(".oc-x").focus({preventScroll:true});
}
function placeObsCard(el,x,y){
  if(isMobile()){const pt=$("#panel").getBoundingClientRect().top;el.style.left="12px";el.style.top="auto";el.style.bottom=`${Math.max(8,H-pt+8)}px`}
  else{const w=el.offsetWidth,h=el.offsetHeight;el.style.bottom="auto";el.style.left=Math.max(12,Math.min(x+14,panelLeftEdge()-w-12))+"px";el.style.top=Math.max(70,Math.min(y-h/2,H-h-110))+"px"}
}
function hideObsCard(){$("#obsCard").hidden=true}
function renderPrecision(){
  const box=$("#prec");if(!box)return;if(typeof loadVlead==="function")loadVlead();
  if(!BUILD.obs){box.innerHTML=`<div class="mcempty">Disponible en la versión instalada.</div>`;return}
  if(!OBS.data){box.innerHTML=`<div class="mcempty">Cargando observaciones…</div>`;return}
  const{lat,lon}=S.sel,R=150,acc={};let ns=0;
  for(const o of OBS.data.obs){if(!o.v)continue;const dk=Math.hypot(o.la-lat,(o.lo-lon)*Math.cos(lat*D2R))*111;if(dk>R)continue;ns++;
    for(const m in o.v)for(const k in o.v[m]){const v=o.v[m][k];
      if(k==="R"){const[a,pod,n,nr]=v;const t=((acc.R||={})[m]||=[0,0,0,0]);t[0]+=a*n;t[1]+=(pod||0)*nr;t[2]+=n;t[3]+=nr;continue}
      const[a,b,n]=v;const t=((acc[k]||={})[m]||=[0,0,0]);t[0]+=a*n;t[1]+=b*n;t[2]+=n}}
  const rv=REPS.data&&REPS.data.verif,repTxt=rv&&rv.n?`<div class="pcomm"><b>Reportes de la gente</b> · en ${rv.days} días el pronóstico coincidió con <b>${Math.round(100*rv.agree/rv.n)} %</b> de ${rv.n} ${rv.n===1?"reporte":"reportes"} en México.</div>`:(BUILD.reports||BUILD.demo)&&inRepArea(lat,lon)?`<div class="pcomm"><b>Reportes de la gente</b> · cada reporte se compara con lo que decía el pronóstico en ese lugar y hora; cuando haya reportes, aquí verás qué tanto coincide.</div>`:"";
  if(!ns){box.innerHTML=`<div class="mcempty">No hay estaciones con datos a menos de ${R} km de este punto.</div>${typeof leadHtml==="function"?leadHtml(lat,lon):""}${repTxt}`;$("#precHint").textContent="últimos 7 días";return}
  const u=U().l,rows=[["w","Viento",x=>`±${spd(x)} ${u}`],["g","Ráfagas",x=>`±${spd(x)} ${u}`],["T","Temperatura",x=>`±${fmt(x,1)} °C`],["F","Sensación térmica",x=>`±${fmt(x,1)} °C`],["r","Humedad",x=>`±${fmt(x)} %`],["p","Presión",x=>`±${fmt(x,1)} hPa`],["h","Oleaje",x=>`±${fmt(x,2)} m`]].filter(r=>acc[r[0]]);
  const cell=(k,m,f)=>{const t=acc[k]&&acc[k][m];if(!t||!t[2])return"<td>–</td>";const mae=t[0]/t[2],other=acc[k][m==="gfs"?"ecmwf":"gfs"],best=!other||!other[2]||mae<=other[0]/other[2];return`<td class="${best?"best":""}">${f(mae)}</td>`};
  const rcell=m=>{const t=acc.R&&acc.R[m];if(!t||!t[2])return"<td>–</td>";const a=t[0]/t[2],o=acc.R[m==="gfs"?"ecmwf":"gfs"],best=!o||!o[2]||a>=o[0]/o[2];return`<td class="${best?"best":""}">${Math.round(a*100)} %${t[3]?`<small>detectó ${Math.round(100*t[1]/t[3])} % de ${t[3]} h con lluvia</small>`:""}</td>`};
  const nObs=Object.values(acc).reduce((s,o)=>Math.max(s,...Object.values(o).map(t=>t[2])),0);
  box.innerHTML=`<p class="plead">Comparamos el pronóstico con lo que realmente midieron ${ns} ${ns===1?"estación":"estaciones"} a menos de ${R} km (aeropuertos y boyas): ${nObs} ${nObs===1?"comparación":"comparaciones"} en 7 días.${nObs<30?" Aún hay pocos datos; la cifra se vuelve confiable con unos días.":""}</p>
  <table class="ptable"><thead><tr><th>Error medio</th><th>GFS</th><th>ECMWF</th></tr></thead><tbody>${rows.map(([k,n,f])=>`<tr><td>${n}</td>${cell(k,"gfs",f)}${cell(k,"ecmwf",f)}</tr>`).join("")}${acc.R?`<tr><td>Acierto de lluvia<small>si llovió o no, por hora</small></td>${rcell("gfs")}${rcell("ecmwf")}</tr>`:""}</tbody></table>
  <p class="pnote">Error medio: diferencia promedio entre lo pronosticado en las primeras horas de cada corrida y lo medido; menos es mejor. Acierto de lluvia: porcentaje de horas en que el modelo acertó si llovía o no, y cuántas horas con lluvia real detectó. Las ráfagas solo se comparan cuando la estación reporta ráfaga. En verde, el modelo que más se acercó.</p>${typeof leadHtml==="function"?leadHtml(lat,lon):""}${S.modelMode==="auto"&&AUTO.why?`<p class="pnote"><b>Modelo automático:</b> ${esc(AUTO.why)}</p>`:""}${repTxt}`;
  $("#precHint").textContent="últimos 7 días";
}
if("IntersectionObserver" in window&&$("#prec"))new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)&&!OBS.data)loadObs()}).observe($("#prec"));
