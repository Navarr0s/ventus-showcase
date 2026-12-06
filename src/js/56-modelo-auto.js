/* ---------- modelo automático: el que menos se equivocó cerca, según las mediciones de 7 días ---------- */
const AUTO_VARS=[["T","temperatura",x=>`${fmt(x,1)} °C`],["w","viento",x=>`${spd(x)} ${U().l}`],["p","presión",x=>`${fmt(x,1)} hPa`],["F","sensación térmica",x=>`${fmt(x,1)} °C`],["h","oleaje",x=>`${fmt(x,2)} m`]];
function verifPool(lat,lon,R){
  const acc={};let ns=0;if(!OBS.data||!OBS.data.obs)return{acc,ns};
  for(const o of OBS.data.obs){if(!o.v)continue;if(R){const d=Math.hypot(o.la-lat,(o.lo-lon)*Math.cos(lat*D2R))*111;if(d>R)continue}else if(!(o.la>=14&&o.la<=33&&o.lo>=-118.5&&o.lo<=-86.5))continue;ns++;
    for(const m in o.v)for(const k in o.v[m]){if(k==="R")continue;const[a,,n]=o.v[m][k];const t=((acc[k]||={})[m]||=[0,0]);t[0]+=a*n;t[1]+=n}}
  return{acc,ns};
}
function autoPick(lat,lon){
  let P=verifPool(lat,lon,250),scope="en las estaciones a 250 km a la redonda";
  const enough=p=>p.ns>=3&&AUTO_VARS.some(([k])=>p.acc[k]&&p.acc[k].gfs&&p.acc[k].gfs[1]>=60);
  if(!enough(P)){P=verifPool(lat,lon,0);scope="en las estaciones de México"}
  if(!enough(P))return null;
  let s=0,wsum=0;const parts=[];
  for(const[k,name,f]of AUTO_VARS){const a=P.acc[k];if(!a||!a.gfs||!a.ecmwf||a.gfs[1]<30||a.ecmwf[1]<30)continue;
    const g=a.gfs[0]/a.gfs[1],e=a.ecmwf[0]/a.ecmwf[1];if(!(g>0&&e>0))continue;const w=Math.min(a.gfs[1],a.ecmwf[1]);s+=Math.log(e/g)*Math.sqrt(w);wsum+=Math.sqrt(w);parts.push({name,g,e,f})}
  if(!wsum)return null;let score=s/wsum;
  const LP=typeof leadPool==="function"&&VLEAD.v?leadPool(lat,lon):null,ls=LP?leadScore(LP):null;if(ls!=null){score=(score+ls)/2;scope+=" y en el historial por plazo"}
  return{m:score<-0.03?"ecmwf":score>0.03?"gfs":null,score,scope,ns:P.ns,parts};
}
function autoWhy(r){if(!r)return"";const best=r.m||S.model,nm=best==="ecmwf"?"ECMWF":"GFS";
  const ps=r.parts.slice(0,2).map(p=>`${p.name} ±${p.f(best==="ecmwf"?p.e:p.g)} contra ±${p.f(best==="ecmwf"?p.g:p.e)}`).join("; ");
  return r.m?`${nm} se equivocó menos ${r.scope} en los últimos 7 días (${ps}).`:`GFS y ECMWF empatan ${r.scope} en los últimos 7 días; se mantiene ${nm}.`}
function autoModel(force){
  loadVlead();
  if(S.modelMode!=="auto"||!S.sel)return;
  if(!OBS.data){if(BUILD.obs)loadObs();return}
  const k=`${Math.round(S.sel.lat)},${Math.round(S.sel.lon)}`;if(!force&&AUTO.last===k&&Date.now()-AUTO.at<10*60e3)return;
  AUTO.last=k;AUTO.at=Date.now();
  const r=autoPick(S.sel.lat,S.sel.lon);AUTO.why=autoWhy(r);syncModelUI();
  if(r&&r.m&&r.m!==S.model){applyModel(r.m);toast(`Modelo automático: ${AUTO.why}`,5200)}
}
const VLEAD={v:null,at:0,busy:false};
const LEAD_LBL={"0-12":"Próximas 12 h","12-24":"12 a 24 h","24-48":"1 a 2 días","48-72":"2 a 3 días","72-120":"3 a 5 días","120-168":"5 a 7 días"};
async function loadVlead(){
  if(!BUILD.vlead||VLEAD.busy||(VLEAD.v&&Date.now()-VLEAD.at<1800e3))return;VLEAD.busy=true;
  try{const r=await fetch(BUILD.vlead,{cache:"no-cache"});if(r.ok){VLEAD.v=await r.json();VLEAD.at=Date.now();if(typeof renderPrecision==="function")renderPrecision()}}catch(e){}finally{VLEAD.busy=false}
}
function leadPool(lat,lon){
  const v=VLEAD.v;if(!v||!v.st)return null;
  const pool=R=>{const acc={};let ns=0;for(const sid in v.st){const s=v.st[sid];if(R){const d=Math.hypot(s.la-lat,(s.lo-lon)*Math.cos(lat*D2R))*111;if(d>R)continue}ns++;
    for(const m in s.m)for(const b in s.m[m])for(const k in s.m[m][b]){const[mae,bias,n]=s.m[m][b][k];const t=(((acc[m]||={})[b]||={})[k]||=[0,0,0]);t[0]+=mae*n;t[1]+=bias*n;t[2]+=n}}return{acc,ns}};
  let P=pool(250),scope="a 250 km a la redonda";
  const n=P=>Object.values(P.acc.gfs||{}).reduce((s,b)=>s+((b.T||[0,0,0])[2]),0);
  if(P.ns<2||n(P)<80){P=pool(0);scope="en México"}
  return n(P)?{...P,scope}:null;
}
function leadScore(P){
  let s=0,w=0;for(const b of["0-12","12-24","24-48","48-72"])for(const k of["T","w","p"]){const g=P.acc.gfs&&P.acc.gfs[b]&&P.acc.gfs[b][k],e=P.acc.ecmwf&&P.acc.ecmwf[b]&&P.acc.ecmwf[b][k];
    if(!g||!e||g[2]<30||e[2]<30)continue;const gm=g[0]/g[2],em=e[0]/e[2];if(!(gm>0&&em>0))continue;const ww=Math.sqrt(Math.min(g[2],e[2]));s+=Math.log(em/gm)*ww;w+=ww}
  return w?s/w:null;
}
function leadHtml(lat,lon){
  const v=VLEAD.v;if(!v)return BUILD.vlead?`<p class="pnote">Cargando historial por plazo…</p>`:"";
  const P=leadPool(lat,lon);
  if(!P)return`<p class="pnote"><b>Error por plazo:</b> el historial empezó a guardarse; en unas horas aparecen los primeros resultados y se acumula hasta 90 días.</p>`;
  const u=U().l,row=b=>{const c=(m,k,f)=>{const t=P.acc[m]&&P.acc[m][b]&&P.acc[m][b][k];if(!t||!t[2])return"<td>–</td>";const mae=t[0]/t[2],o=P.acc[m==="gfs"?"ecmwf":"gfs"],ot=o&&o[b]&&o[b][k],best=!ot||!ot[2]||mae<=ot[0]/ot[2];return`<td class="${best?"best":""}">${f(mae)}</td>`};
    const n=Math.max(...["gfs","ecmwf"].map(m=>(P.acc[m]&&P.acc[m][b]&&P.acc[m][b].T||[0,0,0])[2]));
    return n?`<tr><td>${LEAD_LBL[b]}<small>${n} casos</small></td>${c("gfs","T",x=>`±${fmt(x,1)}°`)}${c("ecmwf","T",x=>`±${fmt(x,1)}°`)}${c("gfs","w",x=>`±${spd(x)}`)}${c("ecmwf","w",x=>`±${spd(x)}`)}</tr>`:""};
  const rows=v.buckets.map(row).join("");if(!rows)return"";
  return`<h4 class="ph4">Error según el plazo del pronóstico</h4><table class="ptable plead2"><thead><tr><th>Plazo</th><th>GFS °C</th><th>ECMWF °C</th><th>GFS ${u}</th><th>ECMWF ${u}</th></tr></thead><tbody>${rows}</tbody></table><p class="pnote">Lo que cada corrida pronosticó para estaciones ${P.scope}, comparado con lo que midieron a esa hora. Historial de ${v.days} ${v.days===1?"día":"días"}${v.first?` desde el ${v.first.slice(8,10)}/${v.first.slice(5,7)}`:""}; se acumula hasta 90. Temperatura y viento.</p>`;
}
