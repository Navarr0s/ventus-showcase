/* ---------- mareógrafos en la capa de observaciones y estaciones cercanas en Hoy ---------- */
const resCm=(r,o)=>{if(o&&Math.abs(r)<o.tol)return"normal";const c=Math.round(r*100);return c===0?"0 cm":`${c>0?"+":"−"}${Math.abs(c)} cm`};
function tgLabel(s){const o=tgSelf(s);if(o)return Math.abs(o.res)<o.tol?"":resCm(o.res);return s.sst!=null?`${fmt(s.sst,1)}°`:""}
function drawTg(c,used,cell){
  if(!IOC.v||Date.now()-IOC.at>600e3)loadIoc();if(!IOC.v)return;
  const halo=col("--halo"),fg=col("--fg"),showT=V.k>=45;
  c.save();c.font=`600 10px ${col("--f-num")}`;c.textBaseline="middle";
  for(const s of IOC.v.st){
    const x=lx(s.lo),y=ly(s.la);if(x<-8||y<-8||x>W+8||y>H+8)continue;
    if(!showT&&!tgLive(s))continue;
    const key="m"+Math.floor(x/cell)+","+Math.floor(y/cell);if(used.has(key))continue;used.add(key);
    const live=tgLive(s),o=live?tgSelf(s):null,r=o&&Math.abs(o.res)>=o.tol?Math.abs(o.res):0;
    const cl=!live?"rgba(150,160,170,.85)":r>=.3?"#e0622c":r>=.15?"#e8c43a":"#2a9fd6";
    OBS.hit.push([x,y,{s:"m",tg:s}]);
    c.beginPath();c.moveTo(x,y-6);c.lineTo(x+5.5,y+4);c.lineTo(x-5.5,y+4);c.closePath();
    c.lineWidth=1.6;c.strokeStyle=halo;c.fillStyle=live?cl:"transparent";c.fill();c.stroke();
    if(!live){c.strokeStyle=cl;c.lineWidth=1.4;c.stroke()}
    if(showT&&live){const t=tgLabel(s);if(t){c.lineWidth=3;c.strokeStyle=halo;c.strokeText(t,x+7,y+7);c.fillStyle=fg;c.fillText(t,x+7,y+7)}}
  }
  c.restore();
}
function tgSpark(s){
  const W0=300,H0=60,P=4,t1=s.last,t0=t1-24*3600,pts=[];
  for(let i=0;i<s.h.length;i++){const ts=s.t0+i*s.dt;if(ts>=t0&&s.h[i]!=null)pts.push([ts,s.h[i]])}
  if(pts.length<20)return"";let lo=Infinity,hi=-Infinity;for(const p of pts){lo=Math.min(lo,p[1]);hi=Math.max(hi,p[1])}const pad=(hi-lo)*.1+.02;lo-=pad;hi+=pad;
  const X=t=>P+(t-t0)/(t1-t0)*(W0-2*P),Y=h=>H0-P-(h-lo)/(hi-lo)*(H0-2*P);
  return`<svg class="tidesvg tideobs" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Nivel del mar medido, últimas 24 horas"><path class="tline" d="${pts.map((p,i)=>`${i?"L":"M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join("")}"/></svg>`;
}
function showTgCard(s,x,y){
  const el=$("#obsCard"),live=tgLive(s),o=live?tgSelf(s):null,sem=s.src==="semar";el.dataset.rep="";
  const rows=[];
  if(o)rows.push(["Nivel vs. predicción",Math.abs(o.res)<o.tol?`dentro de lo normal (±${Math.round(o.tol*100)} cm)`:`${resCm(o.res)} (últimas 2 h)`]);
  if(live&&s.sst!=null)rows.push(["Temp. del agua",`${fmt(s.sst,1)} °C`]);
  const svg=live?(o?tideObsSvg(o)+`<div class="tdlegend"><span><i class="tobs"></i>Medido</span><span><i class="tmodl"></i>Predicción SEMAR</span></div>`:tgSpark(s)):"";
  const why=o?"La diferencia con la predicción astronómica oficial es el efecto del viento y la presión: más de 30 cm indica marea de tormenta.":live?"Nivel relativo, sin referencia; muestra la forma de la marea de las últimas 24 h.":"Esta estación no publica datos descargables recientes; su gráfica oficial puede estar disponible.";
  el.innerHTML=`<button class="oc-x" aria-label="Cerrar"><svg class="i"><use href="#i-x"/></svg></button><h3>Mareógrafo ${esc(s.n)}</h3><div class="oc-sub">${sem?"SEMAR":"IOC/VLIZ"}${live?` · medido ${agoStr(s.last*1000)}`:" · sin datos recientes"} · ${coordStr(s.la,s.lo)}</div>${rows.length?`<dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl>`:""}${svg}<div class="oc-v">${why}${sem?" Dato crudo de la Secretaría de Marina, sin control de calidad.":" Red IOC/VLIZ, sin control de calidad."}</div>${s.url?`<p class="tidelink"><a href="${esc(s.url)}" target="_blank" rel="noopener">Gráfica oficial de SEMAR ↗</a></p>`:""}`;
  el.hidden=false;placeObsCard(el,x,y);
  el.querySelector(".oc-x").onclick=hideObsCard;el.querySelector(".oc-x").focus({preventScroll:true});
}
function staNear(lat,lon){
  const out=[],cl=Math.cos(lat*D2R),dist=(la,lo)=>Math.hypot((la-lat)*111.2,(lo-lon)*111.2*cl);
  if(OBS.data&&OBS.data.obs){const now=Date.now()/1000;for(const k of["m","e","b"]){let best=null;
    for(const o of OBS.data.obs){const kind=o.s==="e"?"e":o.s==="b"?"b":"m";if(kind!==k||now-o.t>3*3600)continue;const d=dist(o.la,o.lo);if(d<=(k==="b"?150:40)&&(!best||d<best.d))best={o,d}}
    if(best)out.push({k,...best})}}
  const tg=iocNear(lat,lon,60);if(tg)out.push({k:"t",o:tg.s,d:tg.d});
  return out.sort((a,b)=>a.d-b.d);
}
function tdStaCard(){
  if(!S.sel)return"";if(BUILD.obs&&!OBS.data)loadObs();if(!IOC.v)loadIoc();
  const L=staNear(S.sel.lat,S.sel.lon);if(!L.length)return"";const u=U().l;
  const li=L.map(({k,o,d})=>{const km=d<1?"aquí":`a ${fmt(d)} km`;
    if(k==="t"){const r=tgSelf(o),v=[r?(Math.abs(r.res)<r.tol?"mar como lo predicho":`mar ${resCm(r.res)} vs. predicción`):"nivel en vivo",o.sst!=null?`agua ${fmt(o.sst,1)} °C`:""].filter(Boolean).join(" · ");
      return`<li><b>Mareógrafo ${esc(o.n)}</b><span>${o.src==="semar"?"SEMAR":"IOC"} · ${km} · ${agoStr(o.last*1000)}</span><span>${v}</span></li>`}
    const nm=k==="e"?`Estación ${esc(o.nm||o.id)}`:k==="b"?`Boya ${esc(o.id)}`:`Aeropuerto ${esc(o.id)}`;
    const v=[o.T!=null?`${fmt(o.T)}°`:"",o.w!=null?(o.w<2?"calma":`viento ${spd(o.w)} ${u}${o.d!=null?` del ${card(o.d)}`:""}`):"",o.g!=null?`ráfagas ${spd(o.g)}`:"",o.h!=null?`oleaje ${fmt(o.h,1)} m`:"",o.sst!=null?`mar ${fmt(o.sst,1)} °C`:""].filter(Boolean).join(" · ");
    return`<li><b>${nm}</b><span>${k==="e"?"SEMAR":k==="b"?"NOAA":"METAR"} · ${km} · ${agoStr(o.t*1000)}</span><span>${v||"sin dato"}</span></li>`}).join("");
  return`<div class="tdcard tdsta"><div class="tdh">Estaciones cercanas</div><ul class="tdstal">${li}</ul><button type="button" class="ghost sm" id="tdSta">Ver estaciones en el mapa</button><p class="tdnote">Mediciones reales, no pronóstico: aeropuertos (METAR), estaciones y mareógrafos de la Secretaría de Marina, boyas de NOAA y la red IOC.</p></div>`;
}
$("#today").addEventListener("click",e=>{if(e.target.closest("#tdSta")){setToday(false);if(!S.obs)setObs(true)}});
if(/[?&]debug=1\b/.test(location.search))window.__T={S,IOC,OBS,TDO,get CAMS(){return CAMS},openCam,setCams,setZone,autoModel,autoPick,get AUTO(){return AUTO},syncModelUI,get TZ(){return TZ},get D(){return D},get SER(){return SER},updatePanel,setToday,setObs,drawTop,showTgCard,hideObsCard,openPush,lx:x=>lx(x),ly:y=>ly(y)};
