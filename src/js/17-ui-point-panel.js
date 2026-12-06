/* ---------- UI: point panel ---------- */
function seriesAt(name,la,lo){const a=name in D?D[name]:D.v[name];if(!a)return null;const out=new Float32Array(D.times.length);for(let t=0;t<out.length;t++)out[t]=sample(a,t,la,lo);return out}
let SER=null,PT=null;const PCACHE=new Map();let pointAbort=null,pointTimer=0;
const r2=x=>Math.round(x*100)/100;
function pointKey(){return`${r2(S.sel.lat)},${r2(S.sel.lon)},${SER&&SER.mlat!=null?r2(SER.mlat)+","+r2(SER.mlon):""}`}
function setPsrc(kind,msg){
  const el=$("#psrc");el.className="psrc"+(kind==="exact"?" exact":kind==="load"?" load":"");
  el.querySelector("span").textContent=msg||(kind==="exact"?"Pronóstico de este punto exacto":kind==="load"?"Cargando el pronóstico de este punto…":"Pronóstico aproximado de la zona");
  el.title=kind==="exact"?"Consulta directa al modelo para estas coordenadas (Open-Meteo)":D&&D.src==="gfs"?`Interpolado del mapa ${D.model==="ecmwf"?"ECMWF":"GFS"} a 0.25° (unos 28 km)`:"Interpolado de la malla de 1.25°";
}
function loadPoint(){
  clearTimeout(pointTimer);if(pointAbort)pointAbort.abort();PT=null;
  if(!BUILD.point||!D||!D.live){renderModels();return}
  const key=pointKey(),q=new URLSearchParams({lat:r2(S.sel.lat),lon:r2(S.sel.lon)});
  if(SER.mlat!=null){q.set("mlat",r2(SER.mlat));q.set("mlon",r2(SER.mlon))}
  pointTimer=setTimeout(async()=>{
    const ac=new AbortController();pointAbort=ac;
    try{
      const r=await fetch(`${BUILD.point}?${q}`,{signal:ac.signal,headers:{Accept:"application/json"}});
      const j=await r.json().catch(()=>({}));
      if(!r.ok){setPsrc("grid",r.status===429?"Interpolado de la malla: se alcanzó el límite diario de pronósticos exactos":"Interpolado de la malla: el pronóstico exacto no respondió");renderModels(r.status===429?"Se alcanzó el límite diario de consultas exactas. La comparación vuelve mañana.":"No se pudo cargar la comparación de modelos.");return}
      PCACHE.set(key,j);if(PCACHE.size>60)PCACHE.delete(PCACHE.keys().next().value);
      if(key===pointKey())applyPoint(j,false);
    }catch(e){if(e.name!=="AbortError"){setPsrc("grid","Interpolado de la malla: sin conexión al pronóstico exacto");renderModels("No se pudo cargar la comparación de modelos.")}}
  },250);
}
function patchNowFromPT(){
  if(!PT||!PT.best||!PT.times||!SER||!SER.exact||!D)return;
  const np=localNowParts(),key=`${np.y}-${p2(np.m)}-${p2(np.d)}T${p2(np.h)}`,ci=PT.times.findIndex(x=>x.slice(0,13)>=key),t=S.now;
  if(ci<0||t<0||t>=D.times.length||D.times[t].slice(0,13)===PT.times[ci].slice(0,13))return;
  const b=PT.best,ok=x=>x!=null&&x===x;
  for(const k of["wind_gusts_10m","temperature_2m","pressure_msl","precipitation","cloud_cover","relative_humidity_2m","shortwave_radiation","direct_radiation","uv_index","wet_bulb_temperature_2m"]){const v=b[k]&&b[k][ci];if(SER[k]&&ok(v))SER[k][t]=v}
  const sp=b.wind_speed_10m&&b.wind_speed_10m[ci],dr=b.wind_direction_10m&&b.wind_direction_10m[ci];
  if(ok(sp)&&ok(dr)){const a=dr*D2R;SER.U[t]=-sp*Math.sin(a);SER.V[t]=-sp*Math.cos(a);SER.spd[t]=sp}
}
function applyPoint(j,silent){
  if(!j.at)j.at=Date.now();if(!j.times0)j.times0=j.times||[];j.times=relabel(j.times0);PT=j;const idx=new Map((j.times||[]).map((s,i)=>[s,i])),n=D.times.length;
  const map=D.times.map(s=>idx.has(s)?idx.get(s):-1);
  const pick=(arr,fallback)=>{if(!arr)return fallback;const o=new Float32Array(n);for(let t=0;t<n;t++){const i=map[t],x=i>=0?arr[i]:null;o[t]=x==null?(fallback?fallback[t]:NaN):x}return o};
  const b=j.best||{};
  const sp=pick(b.wind_speed_10m,null),dr=pick(b.wind_direction_10m,null);
  if(sp&&dr){const U=new Float32Array(n),V2=new Float32Array(n);for(let t=0;t<n;t++){if(sp[t]===sp[t]&&dr[t]===dr[t]){const a=dr[t]*D2R;U[t]=-sp[t]*Math.sin(a);V2[t]=-sp[t]*Math.cos(a)}else{U[t]=SER.U[t];V2[t]=SER.V[t]}}SER.U=U;SER.V=V2;SER.spd=U.map((u,i)=>Math.hypot(u,V2[i]))}
  for(const k of["wind_gusts_10m","temperature_2m","pressure_msl","precipitation","cloud_cover","relative_humidity_2m"])SER[k]=pick(b[k],SER[k]);
  for(const k of["shortwave_radiation","direct_radiation","uv_index","wet_bulb_temperature_2m","total_column_integrated_water_vapour","lifted_index","convective_inhibition","freezing_level_height"])SER[k]=b[k]?pick(b[k],null):null;
  const m=j.marine;
  if(m&&m.wave_height){SER.marine=true;for(const k of["wave_height","wave_period","swell_wave_height","sea_surface_temperature"])SER[k]=pick(m[k],SER[k]);
    const wd=pick(m.wave_direction,null);if(wd){SER.WX=wd.map(d=>-Math.sin(d*D2R));SER.WY=wd.map(d=>-Math.cos(d*D2R))}}
  SER.models={};for(const mk of["gfs","icon","ecmwf"]){const mm=(j.models||{})[mk]||{};SER.models[mk]={wind:pick(mm.wind_speed_10m,null),gust:pick(mm.wind_gusts_10m,null),temp:pick(mm.temperature_2m,null)}}
  SER.exact=true;patchNowFromPT();setPsrc("exact");
  renderHours();renderAlerts();renderMeteogram();renderModels();updatePanel(false);
}
const MODELS=[["gfs","GFS","--m1"],["icon","ICON","--m2"],["ecmwf","ECMWF","--m3"]];
function renderModels(msg){
  const box=$("#mcwrap");if(!box)return;
  if(!SER||!SER.models||!SER.exact){
    const t=msg||(!BUILD.point?"La comparación de modelos funciona en la versión instalada en tu servidor.":!D||!D.live?"Sin datos en vivo para comparar.":"Cargando GFS, ICON y ECMWF para este punto…");
    box.innerHTML=`<div class="mcempty">${esc(t)}</div>`;return}
  const k=U().k,from=S.now,to=Math.min(D.times.length,S.now+stepsOf(24));let sum=0,cnt=0;
  for(let t=from;t<to;t++){const v=MODELS.map(([m])=>SER.models[m].wind&&SER.models[m].wind[t]).filter(x=>x===x&&x!=null);if(v.length>=2){sum+=Math.max(...v)-Math.min(...v);cnt++}}
  const spread=cnt?sum/cnt:NaN;const lvl=spread<6?["alto",""]:spread<12?["medio","warn"]:["bajo","crit"];
  box.innerHTML=`<div class="mcagree">${spread===spread?`<span class="chip ${lvl[1]}">Acuerdo ${lvl[0]}</span><span>diferencia media de ${spd(spread)} ${U().l} en las próximas 24 h</span>`:`<span>Sin datos suficientes de los tres modelos.</span>`}</div>
  <svg class="mcchart" id="mcWind" role="img" aria-label="Viento según cada modelo"></svg>
  <svg class="mcchart" id="mcTemp" role="img" aria-label="Temperatura según cada modelo"></svg>
  <div class="mclegend" id="mcLegend"></div>`;
  drawModelChart($("#mcWind"),"wind",`viento ${U().l}`,v=>v*k,0);
  drawModelChart($("#mcTemp"),"temp","temperatura °C",v=>v,null);
  $$(".mcchart").forEach(svg=>scrubBind(svg,ev=>{const r=svg.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*svg._w;togglePlay(false);setT(Math.round((x-svg._pl)/(svg._w-svg._pl-svg._pr)*(D.times.length-1)))},()=>!!D));
  markModels();
}
function drawModelChart(svg,key,label,conv,floor){
  const cw=svg.clientWidth;if(!cw)return;
  const w=Math.max(280,cw),n=D.times.length,pl=30,pr=6,h=70,y0=14,Ht=y0+h+18;
  svg.setAttribute("viewBox",`0 0 ${w} ${Ht}`);svg.style.height=Ht+"px";
  const X=i=>pl+i/(n-1)*(w-pl-pr);
  const all=[];for(const[m]of MODELS){const a=SER.models[m][key];if(a)for(const x of a)if(x===x)all.push(conv(x))}
  if(!all.length){svg.innerHTML="";return}
  let lo=floor!==null?floor:Math.floor(Math.min(...all)-1),hi=Math.ceil(Math.max(...all)*1.08+(floor!==null?0:1));if(hi<=lo)hi=lo+1;
  const Y=v=>y0+h-(v-lo)/(hi-lo)*h;
  const fgM=col("--muted"),fg2=col("--fg2"),line=col("--line"),fN=col("--f-num"),fUI=col("--f-ui");
  let out=`<rect x="${X(0)}" y="${y0}" width="${Math.max(0,X(S.now)-X(0))}" height="${h}" fill="${col("--shade")}"/>`;
  for(const m of dayMarks()){if(m.mid>0)out+=`<line x1="${X(m.mid)}" x2="${X(m.mid)}" y1="${y0}" y2="${y0+h}" stroke="${line}"/>`;if(m.noon>=0&&m.noon<=n-1)out+=`<text x="${X(m.noon)}" y="${Ht-3}" fill="${fgM}" font-size="10.5" font-family="${fUI}" text-anchor="middle">${dowOf(m.o)} ${m.o.d}</text>`}
  out+=`<line x1="${pl}" x2="${w-pr}" y1="${y0+h}" y2="${y0+h}" stroke="${line}"/>`;
  out+=`<text x="${pl-4}" y="${y0+8}" fill="${fgM}" font-size="10" font-family="${fN}" text-anchor="end">${Math.round(hi)}</text><text x="${pl-4}" y="${y0+h}" fill="${fgM}" font-size="10" font-family="${fN}" text-anchor="end">${Math.round(lo)}</text>`;
  out+=`<text x="${pl}" y="${y0-4}" fill="${fg2}" font-size="10.5" font-family="${fUI}">${label}</text>`;
  for(const[m,,c]of MODELS){const a=SER.models[m][key];if(!a)continue;let d="",pen=false;a.forEach((v,i)=>{if(v!==v){pen=false;return}d+=(pen?"L":"M")+X(i).toFixed(1)+" "+Y(conv(v)).toFixed(1);pen=true});out+=`<path d="${d}" fill="none" stroke="${col(c)}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`}
  out+=`<line class="mcCur" x1="0" x2="0" y1="${y0}" y2="${y0+h}" stroke="${col("--fg")}" stroke-width="1.5"/>`;
  svg.innerHTML=out;svg._X=X;svg._w=w;svg._pl=pl;svg._pr=pr;
}
function markModels(){
  $$(".mcchart").forEach(svg=>{const c=svg.querySelector(".mcCur");if(c&&svg._X){const x=svg._X(S.t);c.setAttribute("x1",x);c.setAttribute("x2",x)}});
  const lg=$("#mcLegend");if(!lg||!SER||!SER.models)return;const t=S.t,o=tp(D.times[t]);
  lg.innerHTML=MODELS.map(([m,name,c])=>{const w=SER.models[m].wind,tt=SER.models[m].temp;const wv=w&&w[t]===w[t]?spd(w[t]):"–",tv=tt&&tt[t]===tt[t]?fmt(tt[t]):"–";return`<span><i style="background:var(${c})"></i>${name} <b>${wv}</b> ${U().l} · <b>${tv}</b>°</span>`}).join("")+`<span style="color:var(--muted)">${dowOf(o)} ${p2(o.h)}:00</span>`;
}
function nearestSea(lat,lon){
  const a=D.v.wave_height;if(!a)return null;const t=S.now,c=Math.cos(lat*D2R);
  for(let r=0.04;r<=0.8;r+=0.04){
    let best=null;
    for(let k=0;k<32;k++){const an=k/32*2*Math.PI,la=lat+r*Math.sin(an),lo=lon+r*Math.cos(an)/c;
      if(inLand(la,lo))continue;const w=sample(a,t,la,lo);if(w===w){best={lat:la,lon:lo,km:r*111.2};break}}
    if(best)return best;
  }
  return null;
}
const SKEYS=["cape","wind_gusts_10m","temperature_2m","pressure_msl","precipitation","cloud_cover","relative_humidity_2m","wave_height","wave_period","swell_wave_height","sea_surface_temperature","U","V","spd","WX","WY"];
function emptySER(){const n=D.times.length,o={mdist:0,exact:false,marine:false,mlat:null,mlon:null,pending:true};for(const k of SKEYS)o[k]=new Float32Array(n).fill(NaN);return o}
function afterSer(){
  const pk=pointKey();if(PCACHE.has(pk))applyPoint(PCACHE.get(pk),true);else{setPsrc(BUILD.point&&D.live?"load":"grid");loadPoint()}
  const mn=$("#mnote");mn.hidden=!(SER.marine&&SER.mdist>0);if(SER.marine&&SER.mdist>0)mn.textContent=`Este punto está en tierra. El oleaje y la temperatura del mar son del punto de mar más cercano con datos, a unos ${Math.max(1,Math.round(SER.mdist))} km.`;
}
let gfsSeq=0;
async function gfsPoint(lat,lon,retry=1){
  const my=retry?++gfsSeq:gfsSeq;
  try{
    const j=await getJSON(`${BUILD.gfsapi}series?lat=${r2(lat)}&lon=${r2(lon)}&model=${D.model}&run=${encodeURIComponent(D.run)}`);
    if(my!==gfsSeq||!D||j.run!==D.run)return;
    const off=D.toff||0,n=D.times.length,A=k=>{const sr=j.v[k],o=new Float32Array(n).fill(NaN);if(sr)for(let t=0;t<n;t++){const x=sr[t+off];if(x!=null)o[t]=x}return o};
    const sp=A("wind_speed_10m"),dr=A("wind_direction_10m");
    SER.U=sp.map((x,i)=>-x*Math.sin(dr[i]*D2R));SER.V=sp.map((x,i)=>-x*Math.cos(dr[i]*D2R));SER.spd=sp;
    for(const k of["wind_gusts_10m","temperature_2m","pressure_msl","precipitation","cloud_cover","relative_humidity_2m","cape"])SER[k]=A(k);
    SER.marine=!!j.marine;
    if(SER.marine){for(const k of["wave_height","wave_period","swell_wave_height","sea_surface_temperature"])SER[k]=A(k);const wd=A("wave_direction");SER.WX=wd.map(d=>-Math.sin(d*D2R));SER.WY=wd.map(d=>-Math.cos(d*D2R));SER.mlat=j.mlat;SER.mlon=j.mlon;SER.mdist=j.mdist||0}
    SER.pending=false;afterSer();renderHours();renderAlerts();renderMeteogram();renderModels();updatePanel(false);
  }catch(e){
    if(my!==gfsSeq)return;console.warn("Ventus: serie GFS",e);
    if(retry){setTimeout(()=>{if(my===gfsSeq)gfsPoint(lat,lon,0)},1500);return}
    SER.pending=false;afterSer();renderHours();updatePanel(false);
  }
}
function renderPcoord(){
  const{lat,lon}=S.sel,si=stateNear(lat,lon);
  if(S.state!=null&&si!==S.state&&S.sel.state!==S.state)S.state=null;
  const sid=si>=0?si:(S.sel.state??-1),st=ST[sid];
  $("#pcoord").innerHTML=(st?`<button class="stlink" data-st="${sid}" title="Ver resumen de ${esc(st.n)}">${esc(st.n)}${st.cc!=="MX"?`, ${esc(st.country)}`:""}</button> · `:"")+esc(coordStr(lat,lon));
}
function updatePanel(full){
  if(!D)return;const{lat,lon}=S.sel;
  if(full){setZone(zoneFor(lat,lon));
    if(D.src==="gfs"){SER=emptySER();setPsrc("load","Cargando pronóstico del punto…");gfsPoint(lat,lon)}else{
    let mlat=lat,mlon=lon;SER={U:seriesAt("U",lat,lon),V:seriesAt("V",lat,lon),mdist:0,exact:false};
    if(D.marine&&inLand(lat,lon)){const ns=nearestSea(lat,lon);if(ns){mlat=ns.lat;mlon=ns.lon;SER.mdist=ns.km}}
    const m=D.marine&&!inLand(mlat,mlon);
    SER.spd=SER.U.map((u,i)=>Math.hypot(u,SER.V[i]));
    for(const k of["wind_gusts_10m","temperature_2m","pressure_msl","precipitation","cloud_cover","relative_humidity_2m","cape"])SER[k]=seriesAt(k,lat,lon)||new Float32Array(D.times.length).fill(NaN);
    SER.marine=m&&SER.U&&seriesAt("wave_height",mlat,mlon).some(x=>x===x);
    if(SER.marine){for(const k of["wave_height","wave_period","swell_wave_height","sea_surface_temperature"])SER[k]=seriesAt(k,mlat,mlon);SER.WX=seriesAt("WX",mlat,mlon);SER.WY=seriesAt("WY",mlat,mlon)}
    SER.mlat=SER.marine?mlat:null;SER.mlon=SER.marine?mlon:null;
    afterSer()}
    $("#pname").textContent=S.sel.name||(S.sel.geo&&S.sel.geo.colonia)||"Punto en el mapa";
    renderPcoord();geoLoad(S.sel);
    renderState();
    syncSpots();syncFav();
    renderHours();renderAlerts();renderMeteogram();renderModels();renderCyclones();renderPrecision();renderReps();renderTide();loadTide();renderRayNear();renderWwNear();writeHash();
  }
  const t=S.t,u=SER.U[t],v=SER.V[t],s=Math.hypot(u,v),dir=dirFromUV(u,v);
  const ok=s===s;
  $("#hSpeed").innerHTML=`${ok?spd(s):"–"}<small>${U().l}</small>`;if(S.pnlHide)pnlTabSync();
  const[bn,bt]=beaufort(s);const sev=bn>=8?"crit":bn>=6?"warn":"";
  $("#hDir").innerHTML=ok?`<span class="wxl">Del ${card(dir)} · ${Math.round(dir)}°</span><span>Ráfaga <b>${spd(SER.wind_gusts_10m[t])}</b> · <span class="bft ${sev}" title="Escala Beaufort ${bn}">${bt}</span></span>`:`<span class="wxl">${SER.pending?"Cargando…":"Sin datos"}</span><span>&nbsp;</span>`;
  {const T=SER.temperature_2m[t],fl=feelsLike(T,SER.relative_humidity_2m[t],SER.spd[t]),hc=hiCat(fl),w=wxAt(t);
   const ds=D.times[t].slice(0,10);let mx=-Infinity,mn=Infinity;D.times.forEach((x,i)=>{if(x.slice(0,10)===ds){const v=SER.temperature_2m[i];if(v>mx)mx=v;if(v<mn)mn=v}});
   $("#hTemp").innerHTML=T===T?`${fmt(T)}<small>°C</small>`:"–";
   $("#hWxI").innerHTML=w?`<use href="#${w.icon}"/>`:"";$("#hWxI").style.visibility=w?"":"hidden";
   $("#hTempSub").innerHTML=`<span class="wxl">${w?esc(w.label):"&nbsp;"}</span><span>${mx>-Infinity?`Máx <b>${fmt(mx)}°</b> · Mín <b>${fmt(mn)}°</b>`:"&nbsp;"}</span>`;
   $("#hWhen").textContent=t===S.now?"Ahora":`${dowOf(tp(D.times[t]))} ${p2(tp(D.times[t]).h)}:00`;
   const wb=wbgtAt(SER,t),wc=wbgtCat(wb),uv=SER.uv_index?SER.uv_index[t]:NaN,uc=uvCat(uv),rh=SER.relative_humidity_2m[t],pr=SER.precipitation[t];
   const tile=(l,v,c,ttl)=>`<div class="wt"${c&&c.col?` style="--c:${c.col}"`:""}${ttl?` title="${esc(ttl)}"`:""}><span class="wl">${l}</span><b>${v}</b><span class="wc">${c?esc(c.n):"&nbsp;"}</span></div>`;
   $("#hFeel").innerHTML=(fl===fl?tile("Sensación",`${fmt(fl)}°`,hc||{n:"confortable"},hc&&hc.e):"")
     +(wb===wb?tile("Al sol",`${fmt(wb)}°`,wc||{n:"WBGT"},wc?`Calor al sol (WBGT). Si trabajas al sol, descansa al menos ${wc.r} min de cada hora`:"Temperatura de globo y bulbo húmedo (WBGT)"):"")
     +(uv===uv&&uv!=null?tile("UV",fmt(uv),uv>=0.5?uc:{n:"sin sol"}):"")
     +(rh===rh?tile("Humedad",`${fmt(rh)}%`,{n:pr>=0.1?`lluvia ${fmt(pr,1)} mm/h`:`nubes ${fmt(SER.cloud_cover[t])}%`}):"");
   renderTips();}
  $("#dialArrow").setAttribute("transform",`rotate(${ok?dir+180:0} 24 24)`);
  renderPeek(t,ok,s,dir);
  const rows=[
    ["Presión",`${fmt(SER.pressure_msl[t])} hPa`],
    ["Nubes",`${fmt(SER.cloud_cover[t])} %`],
    ["Lluvia",`${fmt(SER.precipitation[t],1)} mm/h`]
  ];
  if(SER.shortwave_radiation)rows.push(["Radiación solar",`${fmt(SER.shortwave_radiation[t])} W/m²`]);
  if(SER.lifted_index){const li=SER.lifted_index[t],pw=SER.total_column_integrated_water_vapour?SER.total_column_integrated_water_vapour[t]:NaN,ci=SER.convective_inhibition?SER.convective_inhibition[t]:NaN,fz=SER.freezing_level_height?SER.freezing_level_height[t]:NaN;
    const liT=li!==li?"":li>0?"estable":li>-3?"algo inestable":li>-6?"inestable":"muy inestable",pwT=pw!==pw?"":pw<30?"seca":pw<50?"húmeda":"muy húmeda";
    rows.push(["Agua precipitable",pw===pw?`${fmt(pw)} mm <small>${pwT}</small>`:"–"],["Índice de levantamiento",li===li?`${fmt(li,1)} <small>${liT}</small><i data-adv></i>`:"–"],["Inhibición (CIN)",ci===ci?`${fmt(ci)} J/kg<i data-adv></i>`:"–"],["Nivel de congelación",fz===fz?`${fmt(fz/1000,1)} km<i data-adv></i>`:"–"])}
  if(SER.marine){
    const wh=SER.wave_height[t],wd=dirFromUV(SER.WX[t],SER.WY[t]);
    rows.push(["Ola signif.",`${fmt(wh,1)} m`],["Periodo",`${fmt(SER.wave_period[t])} s`],["Ola del",wh===wh&&wd===wd?`${card(wd)} ${Math.round(wd)}°`:"–"],["Mar de fondo",`${fmt(SER.swell_wave_height[t],1)} m`],["Temp. mar",`${fmt(SER.sea_surface_temperature[t],1)} °C`],["Estado del mar",wh===wh?`${douglas(wh)[1]} <small>Douglas ${douglas(wh)[0]}</small>`:"–"]);
  }
  {const an=$("#atmNote");if(an)an.hidden=!SER.lifted_index}
  $("#vals").innerHTML=rows.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("");
}

/* hourly strip */
const ALERT_SHORT={gust:"Ráfagas",wind:"Viento",wave:"Oleaje",rain:"Lluvia",heat:"Calor",feels:"Sensación",wbgt:"Calor al sol"};
let PEEK=null;
function renderPeek(t,ok,s,dir){
  const el=$("#miniwind");
  if(!ok){el.textContent=SER.pending?"Cargando pronóstico…":"Sin datos para este punto";el.dataset.txt=el.textContent;return}
  const w=wxAt(t),T=SER.temperature_2m[t],A=alertList(SER,S.now),a=A[0],g=SER.wind_gusts_10m[t];
  const fl=feelsLike(T,SER.relative_humidity_2m[t],s),hc=hiCat(fl),wb=wbgtAt(SER,t),wc=wbgtCat(wb);
  const uv=SER.uv_index?SER.uv_index[t]:NaN,uc=uvCat(uv),pr=SER.precipitation[t],pp=SER.precipitation_probability?SER.precipitation_probability[t]:NaN;
  const c=(l,v,col,sub)=>`<span class="pk-c"${col?` style="--c:${col}"`:""}><i>${l}</i><b>${v}</b>${sub?`<em>${sub}</em>`:""}</span>`;
  const R=[];
  if(a)R.push(`<span class="pk-c pk-al" style="--c:${a.c}"><i>Aviso</i><b>⚠ ${ALERT_SHORT[a.key]||"Aviso"}</b></span>`);
  R.push(c("Viento",`${spd(s)} ${U().l}`,null,`del ${card(dir)}`));
  if(g===g)R.push(c("Ráfaga",`${spd(g)} ${U().l}`,beaufort(g)[0]>=8?"var(--crit)":beaufort(g)[0]>=6?"var(--warn)":null));
  if(fl===fl)R.push(c("Sensación",`${fmt(fl)}°`,hc&&hc.col,hc?hc.n:null));
  if(wb===wb)R.push(c("Al sol",`${fmt(wb,1)}°`,wc&&wc.col,wc?wc.n:"WBGT"));
  if(uv===uv&&uv!=null&&uv>=0.5)R.push(c("UV",fmt(uv),uc&&uc.col,uc&&uc.n));
  R.push(pp===pp&&pp!=null?c("Lluvia",`${fmt(pp)} %`,pp>=60?"#2a78d6":null,pr>=0.1?`${fmt(pr,1)} mm/h`:null):c("Lluvia",pr>=0.1?`${fmt(pr,1)} mm/h`:"no",pr>=2?"#2a78d6":null));
  if(SER.marine&&SER.wave_height[t]===SER.wave_height[t])R.push(c("Ola",`${fmt(SER.wave_height[t],1)} m`,SER.wave_height[t]>=2.5?"var(--warn)":null));
  if(SER.relative_humidity_2m[t]===SER.relative_humidity_2m[t])R.push(c("Humedad",`${fmt(SER.relative_humidity_2m[t])} %`));
  PEEK={i:w?`<svg class="pk-i" aria-hidden="true"><use href="#${w.icon}"/></svg>`:"",T:fmt(T),R};if(S.pnlHide)pnlTabSync();
  el.innerHTML=`<span class="pk-h">${w?`<svg class="pk-i" role="img" aria-label="${w.label}"><title>${w.label}</title><use href="#${w.icon}"/></svg>`:""}<span class="pk-t">${fmt(T)}°<small>${w?esc(w.label):"&nbsp;"}</small></span></span><span class="pk-r" role="list" tabindex="0" aria-label="Resumen de la hora; toca para abrir la ficha">${R.map(x=>x.replace('<span class="pk-c','<span role="listitem" class="pk-c')).join("")}</span>`;
  el.dataset.txt=`${w?w.label+" · ":""}${fmt(T)} °C (sensación ${fmt(fl)} °C) · ${spd(s)} ${U().l} del ${card(dir)} · ráfaga ${spd(g)} ${U().l}${a?` · aviso: ${(ALERT_SHORT[a.key]||"").toLowerCase()}`:""}`;
}
function hrSeries(){
  if(!SER||!D)return null;
  const A=(a,i)=>a&&a[i]!=null?a[i]:NaN;
  const np=localNowParts(),key=`${np.y}-${p2(np.m)}-${p2(np.d)}T${p2(np.h)}`,b=PT&&PT.best,tt=PT&&PT.times;
  let times,i0,get,hasSW,hasUV;
  const KM={T:"temperature_2m",RH:"relative_humidity_2m",W:"wind_speed_10m",G:"wind_gusts_10m",DIR:"wind_direction_10m",PR:"precipitation",PP:"precipitation_probability",CC:"cloud_cover",CP:"cape",SW:"shortwave_radiation",DR:"direct_radiation",UV:"uv_index",WB:"wet_bulb_temperature_2m",P:"pressure_msl"};
  if(SER.exact&&b&&tt&&b.temperature_2m&&(i0=tt.findIndex(t=>t.slice(0,13)>=key))>=0){
    times=tt;const m=PT.marine&&PT.marine.wave_height?PT.marine:null;
    get=(k,i)=>k==="WV"?A(m&&m.wave_height,i):A(b[KM[k]],i);hasSW=!!b.shortwave_radiation;hasUV=!!b.uv_index;
  }else{
    times=D.times;i0=S.now;const SK={T:"temperature_2m",RH:"relative_humidity_2m",W:"spd",G:"wind_gusts_10m",PR:"precipitation",CC:"cloud_cover",CP:"cape",SW:"shortwave_radiation",DR:"direct_radiation",UV:"uv_index",WB:"wet_bulb_temperature_2m",P:"pressure_msl"};
    get=(k,i)=>k==="DIR"?dirFromUV(SER.U[i],SER.V[i]):k==="WV"?(SER.marine?A(SER.wave_height,i):NaN):A(SER[SK[k]],i);hasSW=!!SER.shortwave_radiation;hasUV=!!SER.uv_index;
  }
  const n=times.length,o={n,i0,times,hasSW,hasUV,FL:new Array(n),WBG:new Array(n)};
  for(const k of Object.keys(KM).concat("WV"))o[k]=new Array(n);
  for(let i=0;i<n;i++){
    for(const k of Object.keys(KM).concat("WV"))o[k][i]=get(k,i);
    o.FL[i]=feelsLike(o.T[i],o.RH[i],o.W[i]);
    o.WBG[i]=hasSW&&o.SW[i]>1?wbgtCalc(o.T[i],o.RH[i],o.W[i],o.SW[i],o.DR[i]||0,o.WB[i],solarCosZ(S.sel.lat,S.sel.lon,localEpoch(times[i])-1800000)):NaN;
  }
  o.hasWV=o.WV.some(v=>v===v);
  return o;
}
function renderTips(){
  const box=$("#tips"),HS=hrSeries();if(!box||!HS)return;
  const i0=HS.i0,o0=tp(HS.times[i0]),hour=o0.h,night=hour>=19,ds0=HS.times[i0].slice(0,10);
  let target=ds0;if(night){for(let i=i0;i<HS.n;i++){const ds=HS.times[i].slice(0,10);if(ds!==ds0){target=ds;break}}}
  const idx=[];for(let i=i0;i<HS.n;i++)if(HS.times[i].slice(0,10)===target)idx.push(i);
  let hm=-1,hi=-1,wm=-1,wi=-1,um=-1,ri=-1,storm=false,gm=-1,gi=-1,wv=-1;
  for(const i of idx){
    const f=HS.FL[i];if(f>hm){hm=f;hi=i}
    const w=HS.WBG[i];if(w>wm){wm=w;wi=i}
    const u=HS.UV[i];if(u>um)um=u;
    if(ri<0&&HS.PR[i]>=0.3)ri=i;
    if(HS.PR[i]>=1&&HS.CP[i]>=1000)storm=true;
    if(HS.G[i]>gm){gm=HS.G[i];gi=i}
    if(HS.hasWV&&HS.WV[i]>wv)wv=HS.WV[i];
  }
  const H=i=>p2(tp(HS.times[i]).h),hot=hm>=32.8||wm>=29.4,wc=wbgtCat(wm),hc=hiCat(hm),tips=[];
  const rayObs=(()=>{try{const r=rayNear(S.sel.lat,S.sel.lon);return!!(r&&r.n40)}catch(e){return false}})();
  if(night){
    if(hot)tips.push(`Mañana el calor aprieta hacia las ${H(hi)} h (sensación ${fmt(hm,1)} °C): deja listo el agua y, si puedes, programa el trabajo pesado temprano.`);
    if(storm)tips.push("Mañana hay tormentas: revisa el pronóstico antes de salir y ubica dónde refugiarte.");else if(ri>=0)tips.push(`Mañana llueve desde las ${H(ri)} h: lleva impermeable y maneja con precaución.`);
    if(um>=8)tips.push("UV muy alto mañana: prepara protector solar, sombrero y camisa de manga larga.");
    {const fn=HS.FL[i0];if(fn>=32.8)tips.push(`Noche calurosa (sensación ${fmt(fn)} °C): bebe agua antes de dormir y ventila.`)}
  }else{
    if(hot){
      if(hour<11&&tp(HS.times[hi]).h>hour+1)tips.push(`El calor más fuerte llega hacia las ${H(hi)} h: si puedes, adelanta el trabajo pesado.`);
      else if(hour<=16)tips.push(`Ahora son las horas más pesadas: toma agua seguido aunque no tengas sed${wc?` y descansa al menos ${wc.r} min de cada hora a la sombra`:""}${hour<=15?"; en jornadas de 2 h o más, también bebidas con electrolitos":""}.`);
      else tips.push("Sigue el calor hasta el anochecer: mantente hidratado y descansa a la sombra.");
      if(hour<16)tips.push("Ropa clara y holgada con sombrero.");
    }
    if(hm>=40)tips.push("Si sientes mareo, confusión o te desmayas, deja la actividad y busca ayuda; en emergencia llama al 911.");
    if(um>=3&&hour<16)tips.push(`UV ${uvCat(um).n}: protector solar y sombrero${um>=8&&hour<13?"; evita el sol del mediodía":""}.`);
    if(storm){if(!rayObs)tips.push("Si escuchas truenos, busca refugio en un edificio o vehículo y aléjate de estructuras metálicas altas.")}else if(ri>=0)tips.push(`Lluvia desde las ${H(ri)} h: lleva impermeable; calles resbalosas.`);
    if(gm>=40)tips.push(`Ráfagas de ${spd(gm)} ${U().l} hacia las ${H(gi)} h: asegura objetos sueltos y extrema precaución en trabajos en altura.`);
    if(wv>=2)tips.push(`Oleaje de hasta ${fmt(wv,1)} m: precaución en el mar y en la playa.`);
  }
  if(!tips.length){box.hidden=true;return}
  const when=night?"Mañana":hour<12?"Hoy":"Lo que resta del día";
  const head=hot?`${when}: sensación de hasta ${fmt(hm,1)} °C a las ${H(hi)} h${hc?` (${hc.n.toLowerCase()})`:""}${wm===wm&&wm>0?`, al sol ${fmt(wm,1)} °C`:""}.`:storm?`${when}: tormentas posibles.`:ri>=0?`${when}: lluvia desde las ${H(ri)} h.`:um>=3?`${when}: índice UV de hasta ${fmt(um)}.`:`${when}:`;
  box.style.setProperty("--c",hm>=40||wm>=31.1||storm?"var(--crit)":"var(--warn)");
  box.innerHTML=`<b>Cuídate</b> · ${head}<ul>${tips.slice(0,4).map(t=>`<li>${t}</li>`).join("")}</ul>`;box.hidden=false;
}
function renderHours(){
  const box=$("#hours"),n=D.times.length,from=Math.max(0,S.now);
  const lab=`<div class="hlab" aria-hidden="true"><span>Hora</span><span>Cielo</span><span>Dir.</span><span>${U().l}</span><span>Ráfaga</span><span>Sens.</span><span>Lluvia</span><span>${SER.marine?"Ola m":""}</span></div>`;
  let html=lab,hasDay=false;
  const ppm={};{const b=PT&&PT.best,tt=PT&&PT.times;if(b&&tt&&b.precipitation_probability)tt.forEach((t,k)=>{const v=b.precipitation_probability[k];if(v===v&&v!=null)ppm[t.slice(0,13)]=v})}
  for(let i=from;i<n;i++){
    const o=tp(D.times[i]),s=SER.spd[i],u=SER.U[i],v=SER.V[i];
    const c=s===s?lutColor(WIND,s):{bg:"transparent",fg:"var(--muted)"};
    const dir=dirFromUV(u,v)+180;
    const day=i>from&&D.times[i-1].slice(0,10)!==D.times[i].slice(0,10);if(day)hasDay=true;
    html+=`<button class="hr${day?" day":""}" data-t="${i}"${day?` data-day="${dowOf(o)} ${o.d}"`:""} aria-label="${dowOf(o)} ${o.d} ${p2(o.h)}:00, viento ${spd(s)} ${U().l}">`
      +`<span class="hh"${i===S.now?' style="color:var(--accent-text);font-weight:600"':""}>${i===S.now?"ya":p2(o.h)}</span>`
      +(()=>{const w=wxAt(i);return w?`<svg class="wicon" aria-label="${w.label}"><title>${w.label}</title><use href="#${w.icon}"/></svg>`:"<span></span>"})()
      +(s===s?`<svg viewBox="0 0 16 16" aria-hidden="true"><g transform="rotate(${dir.toFixed(0)} 8 8)"><path d="M8 2 L11.5 12 L8 10 L4.5 12 Z" fill="currentColor"/></g></svg>`:`<span></span>`)
      +`<span class="ws" style="background:${c.bg};color:${c.fg}">${spd(s)}</span>`
      +`<span class="gs">${spd(SER.wind_gusts_10m[i])}</span>`
      +(()=>{const fl=feelsLike(SER.temperature_2m[i],SER.relative_humidity_2m[i],s),hc=fl>=32.8?hiCat(fl):null;return`<span class="fs"${hc?` style="color:${hc.col};font-weight:600"`:""}>${fmt(fl)}°</span>`})()
      +(()=>{const q=ppm[D.times[i].slice(0,13)];return q==null?`<span class="pq nil">–</span>`:`<span class="pq${q>=50?" hi":""}" aria-label="probabilidad de lluvia ${q}%">${Math.round(q)}%</span>`})()
      +`<span class="wv">${SER.marine?fmt(SER.wave_height[i],1):""}</span></button>`;
  }
  box.innerHTML=html;box.classList.toggle("has-days",hasDay);
  box.querySelectorAll(".hr").forEach(b=>b.onclick=()=>{togglePlay(false);setT(+b.dataset.t)});
  syncHours(true);renderWx();if(TD.on)renderToday();
}
function scrubBind(el,pick,ok){
  let id=null;
  const end=e=>{if(id===null||(e&&e.pointerId!==id))return;try{el.releasePointerCapture(id)}catch(_){}id=null};
  el.addEventListener("pointerdown",e=>{if(e.button>0||id!==null||(ok&&!ok()))return;id=e.pointerId;try{el.setPointerCapture(id)}catch(_){}pick(e)});
  el.addEventListener("pointermove",e=>{if(e.pointerId===id)pick(e)});
  for(const t of["pointerup","pointercancel","lostpointercapture"])el.addEventListener(t,end);
}
