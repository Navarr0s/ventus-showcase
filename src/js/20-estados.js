/* ---------- estados ---------- */
const SCACHE=new Map();
function stateSamples(s){
  if(s._pts)return s._pts;
  const[w,so,e,n]=s.b,step=Math.max(0.04,Math.sqrt((e-w)*(n-so)/350)),pts=[];
  for(let la=so+step/2;la<n;la+=step)for(let lo=w+step/2;lo<e;lo+=step)if(inRings(s.r,la,lo))pts.push(la,lo);
  if(!pts.length)pts.push(s.clat,s.clon);
  return s._pts=pts;
}
function stateSummary(i){
  const key=`${i}|${D.ts}|${S.now}|${D.times.length}`;if(SCACHE.has(key))return SCACHE.get(key);
  const pts=stateSamples(ST[i]),np=pts.length/2,nt=D.times.length;
  const T=D.v.temperature_2m,G=D.v.wind_gusts_10m,Wd=D.v.wind_speed_10m,Pr=D.v.precipitation,Ca=D.v.cape;
  const days=[];let cur=null;
  for(let t=S.now;t<nt;t++){
    const o=tp(D.times[t]),dk=`${o.y}-${o.m}-${o.d}`;
    if(!cur||cur.k!==dk){cur={k:dk,o,h0:o.h,hours:0,tmin:Infinity,tmax:-Infinity,g:-Infinity,w:-Infinity,cape:-Infinity,storm:false,rs:new Float32Array(np)};days.push(cur)}
    cur.hours+=DT();
    for(let q=0;q<np;q++){
      const la=pts[2*q],lo=pts[2*q+1];
      const tt=sample(T,t,la,lo);if(tt<cur.tmin)cur.tmin=tt;if(tt>cur.tmax)cur.tmax=tt;
      const g=sample(G,t,la,lo);if(g>cur.g)cur.g=g;
      const w=sample(Wd,t,la,lo);if(w>cur.w)cur.w=w;
      const r=sample(Pr,t,la,lo);if(r===r)cur.rs[q]+=r*DT();
      if(Ca){const ca=sample(Ca,t,la,lo);if(ca>cur.cape)cur.cape=ca;if(ca>=2500&&r>=1)cur.storm=true}
    }
  }
  for(const d of days){let sum=0,mx=0;for(const v of d.rs){sum+=v;if(v>mx)mx=v}d.ravg=sum/np;d.rmax=mx;delete d.rs}
  const res={days:days.filter((d,k)=>!(k===0&&d.hours<4&&days.length>1)),np};
  SCACHE.set(key,res);if(SCACHE.size>40)SCACHE.delete(SCACHE.keys().next().value);
  return res;
}
const fin=x=>x===x&&Math.abs(x)!==Infinity;
const STC=new Map();
function renderState(){
  const box=$("#stSect");if(S.state==null||!D){box.hidden=true;return}
  const st=ST[S.state];box.hidden=false;
  if(D.src!=="gfs"){drawStateSum(st,stateSummary(S.state).days);return}
  const t0=S.now+(D.toff||0),k=`${D.model}|${D.run}|${st.id}|${t0}`;
  if(STC.has(k)){drawStateSum(st,STC.get(k));return}
  $("#stTitle2").textContent=st.n;$("#stHint").textContent="calculando…";
  $("#stSum").innerHTML=`<div class="ssum"><div class="cap"><span>Calculando el resumen de ${esc(st.n)}…</span></div></div>`;
  getJSON(`${BUILD.gfsapi}state?id=${encodeURIComponent(st.id)}&t0=${t0}&model=${D.model}&run=${encodeURIComponent(D.run)}`).then(j=>{
    const days=(j.days||[]).map(d=>({o:tp(`${d.date}T${p2(d.h0)}`),h0:d.h0,hours:d.hours,tmin:d.tmin??NaN,tmax:d.tmax??NaN,g:d.g??NaN,w:d.w??NaN,cape:d.cape??NaN,storm:!!d.storm,ravg:d.ravg??NaN,rmax:d.rmax??NaN}));
    STC.set(k,days);if(STC.size>40)STC.delete(STC.keys().next().value);if(S.state===st.i)drawStateSum(st,days);
  }).catch(()=>{if(S.state===st.i)$("#stSum").innerHTML=`<div class="ssum"><div class="cap"><span>No se pudo calcular el resumen del estado.</span></div></div>`});
}
function drawStateSum(st,days){
  $("#stTitle2").textContent=st.cc==="MX"?st.n:`${st.n} · ${st.country}`;$("#stHint").textContent=`resumen · ${days.length} días`;
  if(!days.length){$("#stSum").innerHTML="";return}
  const mx=k=>Math.max(...days.map(d=>d[k]).filter(fin));
  const gmax=mx("g"),rmax=mx("rmax"),tmax=mx("tmax"),storm=days.some(d=>d.storm),chips=[];
  if(gmax>=62)chips.push(["crit",`Ráfagas de hasta ${spd(gmax)} ${U().l}`]);else if(gmax>=50)chips.push(["warn",`Ráfagas de hasta ${spd(gmax)} ${U().l}`]);
  if(rmax>=50)chips.push(["crit",`Hasta ${fmt(rmax)} mm de lluvia en un día`]);else if(rmax>=20)chips.push(["warn",`Hasta ${fmt(rmax)} mm de lluvia en un día`]);
  if(storm)chips.push(["warn","Tormentas probables"]);
  if(tmax>=40)chips.push(["crit",`Calor de hasta ${fmt(tmax)} °C`]);else if(tmax>=36)chips.push(["warn",`Calor de hasta ${fmt(tmax)} °C`]);
  if(!chips.length)chips.push(["","Sin condiciones notables en el modelo"]);
  const gc=g=>g>=62?"c":g>=50?"w":"",rc=r=>r>=50?"c":r>=20?"w":"";
  const rows=days.map((d,k)=>`<tr><td>${k===0&&d.o.d===tp(D.times[S.now]).d?"hoy":`${dowOf(d.o)} ${d.o.d}`}${k===0&&d.h0>0?` <small>desde ${p2(d.h0)} h</small>`:""}</td><td>${fin(d.tmin)?`${fmt(d.tmin)}–${fmt(d.tmax)}`:"–"}</td><td class="${gc(d.g)}">${fin(d.g)?spd(d.g):"–"}</td><td class="${rc(d.rmax)}">${fmt(d.ravg,d.ravg<10?1:0)} <small>máx ${fmt(d.rmax)}</small></td></tr>`).join("");
  $("#stSum").innerHTML=`<div class="ssum"><div class="chips">${chips.map(([c,t])=>`<span class="chip ${c}">${esc(t)}</span>`).join("")}</div>
  <table><thead><tr><th>Día</th><th>Temp. °C</th><th>Ráfaga ${U().l}</th><th>Lluvia mm</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="cap"><span>${st.cap?`Capital: ${esc(st.cap)}`:esc(st.country)}</span>${S.sel.name===(st.cap||st.n)?"<span>pronóstico del punto abajo</span>":`<button data-cap="${st.i}">Ver ${esc(st.cap||"el centro")}</button>`}</div></div>
  <p class="fine">Mínima y máxima de todo el ${st.kind.toLowerCase().replace(".","")}; lluvia promedio y máxima en algún punto, sumadas por día. Calculado con ${D.src==="gfs"?(D.model==="ecmwf"?"ECMWF IFS a 0.25°":"el GFS a 0.25°"):"la malla de 1.25°, así que en estados pequeños es aproximado"}.</p>`;
}
function openState(i,fit=true){
  const st=ST[i];S.state=i;if(S.clean)setClean(false);
  if(fit){
    const[w,so,e,n]=st.b,mob=isMobile(),aw=W-(mob?40:376+16+230),ah=H-(mob?H*0.5:230);
    V.k=Math.max(kMin(),Math.min(420,Math.min(aw/(e-w),ah/(mY(n)-mY(so)))*0.9));
    V.lon=(w+e)/2+(mob?0:(376-214)/2/V.k);V.my=(mY(n)+mY(so))/2-(mob?(H*0.2)/V.k:-10/V.k);
    clampView();redraw();writeHash();
  }
  select({lat:st.clat,lon:st.clon,name:st.cap||st.n,state:i});
  $("#pscroll").scrollTop=0;
}
$("#stSect").addEventListener("click",e=>{const b=e.target.closest("[data-cap]");if(b){const st=ST[+b.dataset.cap];select({lat:st.clat,lon:st.clon,name:st.cap||st.n,state:st.i},{center:true})}});
$("#pcoord").addEventListener("click",e=>{const b=e.target.closest("[data-st]");if(b){e.stopPropagation();const i=+b.dataset.st;S.state=i;renderState();drawTop();$("#pscroll").scrollTop=0;if(isMobile())setSheet(true)}});
