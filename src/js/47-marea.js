/* ---------- marea pronosticada ---------- */
const TIDE={key:null,at:0,busy:false,v:null};
function seaWithin(lat,lon,km){
  if(!inLand(lat,lon))return true;const c=Math.max(.2,Math.cos(lat*D2R)),rmax=km/111.2;
  for(let r=.03;r<=rmax+1e-9;r+=.03)for(let k=0;k<16;k++){const a=k/16*2*Math.PI;if(!inLand(lat+r*Math.sin(a),lon+r*Math.cos(a)/c))return true}
  return false;
}
function tideKey(){return S.sel?`${S.sel.lat.toFixed(2)},${S.sel.lon.toFixed(2)}`:null}
async function loadTide(){
  const key=tideKey();if(!key||!BUILD.tide)return;
  if(TIDE.busy||(TIDE.key===key&&Date.now()-TIDE.at<3600e3))return;
  if(!seaWithin(S.sel.lat,S.sel.lon,28)){TIDE.key=key;TIDE.at=Date.now();TIDE.v={none:true,why:"lejos del mar"};renderTide();return}
  TIDE.busy=true;loadIoc();
  try{const r=await fetch(`${BUILD.tide}?lat=${S.sel.lat.toFixed(2)}&lon=${S.sel.lon.toFixed(2)}`);if(!r.ok)throw new Error("HTTP "+r.status);
    const j=await r.json();if(tideKey()!==key)return;TIDE.v=j;TIDE.key=key;TIDE.at=Date.now()}
  catch(e){if(tideKey()===key){TIDE.v={err:e.message};TIDE.key=key;TIDE.at=Date.now()-3000e3}}
  finally{TIDE.busy=false;renderTide();if(typeof TD!=="undefined"&&TD.on)renderToday()}
}
function tideOk(){const v=TIDE.v;return v&&!v.none&&!v.err&&Array.isArray(v.t)&&v.t.length>24&&TIDE.key===tideKey()?v:null}
const tideRound=ms=>Math.round(ms/600e3)*600e3;
function tideWhen(ms){
  const d=new Date(ms),o=k=>d.toLocaleDateString("es-MX",{timeZone:TZ,[k]:k==="weekday"?"short":"numeric"});
  const day=x=>new Date(x).toLocaleDateString("en-CA",{timeZone:TZ});
  const dd=(Date.parse(day(ms))-Date.parse(day(Date.now())))/864e5;
  const lab=dd===0?"hoy":dd===1?"mañana":`${o("weekday").replace(".","")} ${o("day")}`;
  return`${lab} ${tdHM(tideRound(ms))}`;
}
const tideM=h=>`${h>0?"+":h<0?"−":""}${fmt(Math.abs(h),2)} m`;
function tideState(v,now){
  now=now||Date.now();const ext=v.ext.filter(e=>e[0]*1000>now);const nx=ext[0];if(!nx)return null;
  return{rising:nx[2]==="H",next:nx,after:ext.slice(0,4)};
}
function tideMidnight(ms){const[h,m,s]=new Intl.DateTimeFormat("en-GB",{timeZone:TZ,hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:false}).format(new Date(ms)).split(":").map(Number);return ms-((h%24)*3600+m*60+s)*1000}
function tideWin(day){const now=Date.now();if(day==null||day<0)return[now-3*3600e3,now+33*3600e3];const m=tideMidnight(now)+day*864e5;return[m,m+864e5]}
function tideSvg(v,now,win){
  now=now||Date.now();const W0=320,H0=112,P=8,[t0,t1]=win||tideWin(-1);
  const pts=[];for(let i=0;i<v.t.length;i++){const ms=v.t[i]*1000,h=v.h[i];if(ms<t0-3600e3||ms>t1+3600e3||h==null)continue;pts.push([ms,h])}
  if(pts.length<6)return"";
  let lo=Infinity,hi=-Infinity;for(const[,h]of pts){if(h<lo)lo=h;if(h>hi)hi=h}const pad=Math.max(.05,(hi-lo)*.18);lo-=pad;hi+=pad;
  const B0=H0-32,X=ms=>P+(ms-t0)/(t1-t0)*(W0-2*P),Y=h=>B0-(h-lo)/(hi-lo)*(B0-18);
  const line=pts.map(([m,h],i)=>`${i?"L":"M"}${X(m).toFixed(1)},${Y(h).toFixed(1)}`).join("");
  const area=`${line}L${X(pts[pts.length-1][0]).toFixed(1)},${H0-14}L${X(pts[0][0]).toFixed(1)},${H0-14}Z`;
  let marks="";for(const[s,h,k]of v.ext){const ms=s*1000;if(ms<t0||ms>t1)continue;const x=X(ms),y=Y(h),up=k==="H";
    marks+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" class="${up?"th":"tl"}"/><text x="${x.toFixed(1)}" y="${(up?y-7:y+14).toFixed(1)}" text-anchor="middle">${tdHM(tideRound(ms))}</text>`}
  const nx=now>=t0&&now<=t1?X(now):-99;
  let ticks="";{const d=new Date(t0);d.setUTCMinutes(0,0,0);for(let ms=d.getTime();ms<=t1;ms+=3600e3){const hh=+new Date(ms).toLocaleTimeString("en-GB",{timeZone:TZ,hour:"2-digit",hour12:false});if(hh%6)continue;const x=X(ms);if(x<P+12||x>W0-P-12)continue;ticks+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${H0-14}" y2="${H0-10}"/><text x="${x.toFixed(1)}" y="${H0-1}" text-anchor="middle">${hh===0?"0 h":hh+" h"}</text>`}}
  return`<svg class="tidesvg" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Curva de marea de las próximas 33 horas"><path class="ta" d="${area}"/><path class="tline" d="${line}"/><g class="tax">${ticks}</g><line class="tnow" x1="${nx.toFixed(1)}" x2="${nx.toFixed(1)}" y1="4" y2="${H0-14}"/><g class="tmk">${marks}</g></svg>`;
}
function tideHtml(v,brief){
  const st=tideState(v);if(!st)return"";
  const nm=k=>k==="H"?"Pleamar":"Bajamar";
  const day=brief?-1:(TIDE.day??-1),win=tideWin(day);
  let h=`<p class="tidenow"><b>${st.rising?"Subiendo":"Bajando"}</b> · ${nm(st.next[2]).toLowerCase()} ${tideWhen(st.next[0]*1000)}</p>`;
  if(!brief){const last=v.t[v.t.length-1]*1000,mid=tideMidnight(Date.now());let chips=`<button type="button" data-tday="-1" aria-pressed="${day<0}">Ahora</button>`;
    for(let k=0;k<7;k++){if(mid+k*864e5+12*3600e3>last)break;const d=new Date(mid+k*864e5+12*3600e3);chips+=`<button type="button" data-tday="${k}" aria-pressed="${day===k}">${k===0?"Hoy":k===1?"Mañana":d.toLocaleDateString("es-MX",{timeZone:TZ,weekday:"short",day:"numeric"}).replace(".","")}</button>`}
    h+=`<div class="tidedays" role="group" aria-label="Día de la marea">${chips}</div>`}
  h+=tideSvg(v,null,win);
  const rows=day<0?st.after:v.ext.filter(e=>e[0]*1000>=win[0]&&e[0]*1000<win[1]);
  h+=`<ul class="tidelist">${rows.map(e=>`<li><span class="tk ${e[2]==="H"?"th":"tl"}">${nm(e[2])}</span><span class="num">${tideWhen(e[0]*1000)}</span><span class="num">${v.cal?`${fmt(e[1],2)} m`:tideM(e[1])}</span></li>`).join("")}</ul>`;
  const now=Date.now()/1000;let ib=-Infinity;if(v.ib)for(let i=0;i<v.t.length;i++){if(v.t[i]<now||v.t[i]>now+72*3600)continue;const x=v.ib[i];if(x!=null&&x>ib)ib=x}
  if(!brief)h+=tideObsHtml(v);
  if(!brief&&S.sel){const sn=semarNear(S.sel.lat,S.sel.lon,40);if(sn)h+=`<p class="tidelink"><a href="${esc(sn.s.url)}" target="_blank" rel="noopener">Ver el mareógrafo de SEMAR en ${esc(sn.s.n)} (gráfica oficial de 24 h) ↗</a></p>`}
  if(ib>=.08)h+=`<p class="tidesurge">La baja presión subirá el nivel del mar unos <b class="num">${Math.round(ib*100)} cm</b> extra en los próximos 3 días. El viento puede subirlo más.</p>`;
  if(!brief)h+=`<p class="fine">Pronóstico del modelo Copernicus Marine (MeteoFrance SMOC) vía Open-Meteo, en su celda de mar más cercana${v.km>=1?`, a ${fmt(v.km)} km`:""}. ${v.cal&&v.cal.kind==="semar"?`Ajustado automáticamente a la predicción oficial del mareógrafo de SEMAR en ${esc(v.cal.name)}: horas corregidas (${v.cal.dt_min>=0?"+":"−"}${Math.abs(v.cal.dt_min)} min) y alturas sobre la bajamar media inferior (BMI), con diferencia típica de ${Math.round((v.cal.rms||0)*100)} cm en las últimas 24 h.`:v.cal?`Calibrado con la tabla oficial del CICESE para ${esc(v.cal.name)}: horas corregidas (+${v.cal.dt_min} min; diferencia típica menor a 30 min) y alturas sobre la bajamar media inferior (BMI), igual que en las tablas. Las tablas del CICESE vienen en hora del centro (UTC−6); aquí ya están en hora de Mazatlán, por eso algunos sitios muestran la marea una hora más tarde.`:`Alturas respecto al nivel medio del mar, no al nivel de referencia de las tablas oficiales. Las horas son aproximadas: en una prueba contra el mareógrafo de Puerto Vallarta se desviaron hasta 40 min.`} No incluye el oleaje. No sirve para navegar.</p>`;
  return h;
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-tday]");if(!b||!b.closest("#tide"))return;TIDE.day=+b.dataset.tday;renderTide()});
function renderTide(){
  const sect=$("#tideSect"),nav=$("#pnavTide");if(!sect)return;
  const v=tideOk();const html=v?tideHtml(v,false):"";
  sect.hidden=!html;if(nav)nav.hidden=!html;
  if(html)$("#tide").innerHTML=html;
}
function tdTideCard(){
  const v=tideOk();if(!v)return"";const html=tideHtml(v,true);if(!html)return"";
  return`<div class="tdcard tdtide"><div class="tdh">Marea</div>${html}<p class="tdnote">${v.cal&&v.cal.kind==="semar"?`Modelo Copernicus Marine ajustado a la predicción de SEMAR en ${esc(v.cal.name)}; alturas sobre BMI.`:v.cal?`Modelo Copernicus Marine calibrado con la tabla del CICESE (±30 min); alturas sobre BMI.`:`Modelo Copernicus Marine vía Open-Meteo. Horas aproximadas (±40 min).`} No sirve para navegar.</p></div>`;
}
const IOC={v:null,at:0,busy:false};
async function loadIoc(){
  if((!BUILD.ioc&&!BUILD.semar)||IOC.busy||(IOC.v&&Date.now()-IOC.at<600e3))return;IOC.busy=true;
  try{const get=u=>u?fetch(u,{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null):null;
    const[a,b]=await Promise.all([get(BUILD.ioc),get(BUILD.semar)]);
    const st=[...(b&&Array.isArray(b.st)?b.st.map(x=>({...x,src:"semar"})):[]),...(a&&Array.isArray(a.st)?a.st.map(x=>({...x,src:"ioc"})):[])];
    if(st.length){IOC.v={st,ts:Date.now()};IOC.at=Date.now()}else IOC.at=Date.now()-300e3}
  finally{IOC.busy=false;renderTide();if(typeof TD!=="undefined"&&TD.on)renderToday();if(S.obs)drawTop()}
}
const tgLive=s=>Array.isArray(s.h)&&s.h.length>36&&Date.now()/1000-s.last<6*3600;
function tgDist(s,lat,lon){return Math.hypot((s.la-lat)*111.2,(s.lo-lon)*111.2*Math.cos(lat*D2R))}
function iocNear(lat,lon,km){
  const v=IOC.v;if(!v)return null;let best=null;km=km||40;
  for(const s of v.st){if(!tgLive(s))continue;const d=tgDist(s,lat,lon)+(s.src==="semar"?0:5);if(d<=km&&(!best||d<best.d))best={s,d:tgDist(s,lat,lon)}}
  return best;
}
function semarNear(lat,lon,km){
  const v=IOC.v;if(!v)return null;let best=null;
  for(const s of v.st){if(s.src!=="semar"||!s.url)continue;const d=tgDist(s,lat,lon);if(d<=(km||40)&&(!best||d<best.d))best={s,d}}
  return best;
}
function tgSelf(s){
  if(!Array.isArray(s.p))return null;const P=[];
  for(let i=0;i<s.h.length;i++){const ts=s.t0+i*s.dt,o=s.h[i],m=s.p[i];if(ts<s.last-24*3600||o==null||m==null)continue;P.push([ts,o,m])}
  if(P.length<60)return null;
  const mo=P.reduce((a,p)=>a+p[1],0)/P.length,mm=P.reduce((a,p)=>a+p[2],0)/P.length;for(const p of P){p[1]-=mo;p[2]-=mm}
  const rec=P.filter(p=>p[0]>=s.last-7200);if(rec.length<6)return null;
  const rms=Math.sqrt(P.reduce((a,p)=>a+(p[1]-p[2])**2,0)/P.length);
  return{P,res:rec.reduce((a,p)=>a+p[1]-p[2],0)/rec.length,last:s.last,off:true,tol:Math.max(.1,2*rms)};
}
function tideAt(v,ts){
  const t=v.t;if(!t.length||ts<t[0]||ts>t[t.length-1])return NaN;
  let lo=0,hi=t.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(t[m]<=ts)lo=m;else hi=m}
  const a=v.h[lo],b=v.h[hi];if(a==null||b==null)return NaN;const f=t[hi]===t[lo]?0:(ts-t[lo])/(t[hi]-t[lo]);return a+(b-a)*f;
}
function tideObs(v,near){
  const s=near.s;{const o=tgSelf(s);if(o)return o}const from=s.last-24*3600,P=[];
  for(let i=0;i<s.h.length;i++){const ts=s.t0+i*s.dt,o=s.h[i];if(ts<from||o==null)continue;const m=tideAt(v,ts);if(m===m)P.push([ts,o,m])}
  if(P.length<60)return null;
  const mo=P.reduce((a,p)=>a+p[1],0)/P.length,mm=P.reduce((a,p)=>a+p[2],0)/P.length;
  for(const p of P){p[1]-=mo;p[2]-=mm}
  const rec=P.filter(p=>p[0]>=s.last-7200);if(rec.length<6)return null;
  const res=rec.reduce((a,p)=>a+p[1]-p[2],0)/rec.length;
  return{P,res,last:s.last};
}
function tideObsSvg(o){
  const W0=320,H0=70,P=6,t0=o.P[0][0],t1=o.P[o.P.length-1][0];let lo=Infinity,hi=-Infinity;
  for(const p of o.P){lo=Math.min(lo,p[1],p[2]);hi=Math.max(hi,p[1],p[2])}const pad=(hi-lo)*.1+.02;lo-=pad;hi+=pad;
  const X=t=>P+(t-t0)/(t1-t0||1)*(W0-2*P),Y=h=>H0-P-(h-lo)/(hi-lo)*(H0-2*P);
  const path=k=>o.P.map((p,i)=>`${i?"L":"M"}${X(p[0]).toFixed(1)},${Y(p[k]).toFixed(1)}`).join("");
  return`<svg class="tidesvg tideobs" viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Marea medida contra pronosticada, últimas 24 horas"><path class="tmod" d="${path(2)}"/><path class="tline" d="${path(1)}"/></svg>`;
}
function tideObsHtml(v){
  const sel=S.sel;if(!sel)return"";const near=iocNear(sel.lat,sel.lon);if(!near)return"";const o=tideObs(v,near);if(!o)return"";
  const cm=Math.round(Math.abs(o.res)*100);
  const sem=near.s.src==="semar",ref=o.off?"la predicción oficial de SEMAR":"lo pronosticado";
  const msg2=Math.abs(o.res)<(o.tol||.1)?`coincide con ${ref} (diferencia menor a ${Math.round((o.tol||.1)*100)} cm)`:`está <b class="num">${cm} cm ${o.res>0?"arriba":"abajo"}</b> de ${ref}`;
  return`<div class="tideobsbox"><p class="tidenow">Medido en el mareógrafo ${sem?"de SEMAR ":""}de <b>${esc(near.s.n)}</b>${near.d>=1?` (a ${fmt(near.d)} km)`:""}, ${agoStr(o.last*1000)}: el mar ${msg2} en las últimas 2 h.${near.s.sst!=null?` Agua a <b class="num">${fmt(near.s.sst,1)} °C</b>.`:""}</p>${tideObsSvg(o)}<div class="tdlegend"><span><i class="tobs"></i>Medido</span><span><i class="tmodl"></i>${o.off?"Predicción SEMAR":"Pronóstico"}</span></div><p class="fine">${sem?`Mareógrafo de la Secretaría de Marina, dato crudo cada minuto (promedios de 10 min). ${o.off?"La diferencia con la predicción astronómica oficial es el efecto del viento y la presión (marea de tormenta). ":""}`:"Mareógrafo de la red IOC/VLIZ, datos sin control de calidad. "}Se compara la forma de las últimas 24 h, sin el nivel de referencia.</p></div>`;
}
