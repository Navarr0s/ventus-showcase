/* ---------- clima en ruta ---------- */
const RT_KEY="ventus-routes-v1",RT_FORM="ventus-route-form-v1";
const RT_LV=["Sin problemas","Precaución","Cuidado","Peligro"],RT_CV=["--ok","--warn","--heat","--crit"];
const RT_STOPS=[0,15,30,45,60,90,120,180];
const RT={on:false,pts:[null,null],stops:[],res:null,dep:0,base:0,busy:false,pick:null,scan:null,ev:null,hl:-1,names:[],err:null,saved:store.get(RT_KEY)||[]};
(()=>{const f=store.get(RT_FORM);if(f&&Array.isArray(f.pts)&&f.pts.length>=2){RT.pts=f.pts.map(p=>p&&typeof p.lat==="number"?p:null);RT.stops=(f.stops||[]).slice(0,RT.pts.length-2)}})();
const rtFmt=new Intl.DateTimeFormat("es-MX",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const rtDay=new Intl.DateTimeFormat("es-MX",{timeZone:TZ,weekday:"short",day:"numeric"});
const rtDayKey=new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit"});
const rtHM=e=>rtFmt.format(new Date(e*1000));
function rtWhen(e){const k=rtDayKey.format(new Date(e*1000)),n=Date.now()/1000,t0=rtDayKey.format(new Date(n*1000)),t1=rtDayKey.format(new Date((n+86400)*1000));return`${k===t0?"Hoy":k===t1?"Mañana":rtDay.format(new Date(e*1000)).replace(".","")} ${rtHM(e)}`}
const rtDur=s=>{const m=Math.round(s/60);return m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${p2(m%60)}`:""}`};
function rtSaveForm(){store.set(RT_FORM,{pts:RT.pts,stops:RT.stops})}
function rtNear(lat,lon){
  let best=null,bs=1e9;
  for(const o of QIDX){if(o.lat==null||o.cls==="st")continue;const dk=kmBetween(lat,lon,o.lat,o.lon);if(dk>35)continue;const sc=dk-(o.rk||0)*2.5-(o.k==="Ciudad"?5:0);if(sc<bs){bs=sc;best=o}}
  return best?best.n:"";
}
function rtAt(w,times,e){
  const n=times.length;if(!n||e<times[0]-3*3600||e>times[n-1])return null;
  let k=times.findIndex(t=>t>=e);if(k<0)k=n-1;const k0=Math.max(0,k-1);
  const f=k===k0||times[k]===times[k0]?0:Math.max(0,Math.min(1,(e-times[k0])/(times[k]-times[k0])));
  const lin=nm=>{const a=w[nm]||[],x0=a[k0],x1=a[k];return x0==null?(x1==null?null:x1):x1==null?x0:x0+(x1-x0)*f};
  const st=nm=>{const a=w[nm]||[];return a[k]==null?null:a[k]};
  const T=lin("temperature_2m"),rh=lin("relative_humidity_2m");
  return{T,rh,ws:lin("wind_speed_10m"),wd:lin("wind_direction_10m"),wg:lin("wind_gusts_10m"),pr:st("precipitation"),cape:st("cape"),vis:lin("visibility"),cc:lin("cloud_cover"),hi:T!=null&&rh!=null?feelsLike(T,rh,0):null};
}
function rtLevel(x){
  if(!x)return[0,[]];let lv=0;const why=[];const pr=x.pr||0,cape=x.cape||0,wg=x.wg||0;
  if(pr>=1&&cape>=1000){lv=3;why.push("Tormenta posible")}
  else if(pr>=7.6){lv=3;why.push(`Lluvia fuerte ${Math.round(pr)} mm/h`)}
  else if(pr>=2.5){lv=Math.max(lv,2);why.push(`Lluvia moderada ${Math.round(pr)} mm/h`)}
  else if(pr>=0.4){lv=Math.max(lv,1);why.push("Lluvia ligera")}
  if(wg>=75){lv=3;why.push(`Ráfagas ${Math.round(wg)} km/h`)}else if(wg>=55){lv=Math.max(lv,2);why.push(`Ráfagas ${Math.round(wg)} km/h`)}else if(wg>=40){lv=Math.max(lv,1);why.push(`Ráfagas ${Math.round(wg)} km/h`)}
  if(x.vis!=null){if(x.vis<1000){lv=3;why.push("Niebla densa")}else if(x.vis<3000){lv=Math.max(lv,2);why.push("Visibilidad baja")}}
  if(x.hi!=null&&x.hi>=40){lv=Math.max(lv,x.hi>=51.7?2:1);why.push(`Sensación ${Math.round(x.hi)} °C`)}
  return[lv,why];
}
function rtEval(res,dep){
  const out=[];let score=0;const S_=res.samples,end=S_[S_.length-1].t||1;
  S_.forEach((s,i)=>{const x=rtAt(s.w,res.times,dep+s.t),[lv,why]=rtLevel(x),nx=i+1<S_.length?S_[i+1].t:s.t;score+=lv*lv*Math.max(60,nx-s.t);out.push({lv,why,x,eta:dep+s.t})});
  return{rows:out,score:score/end,max:Math.max(0,...out.map(r=>r.lv)),miss:out.some(r=>!r.x)};
}
function rtRange(){
  const r=RT.res;if(!r)return null;const now=Date.now()/1000,base=Math.ceil(now/1800)*1800,last=r.times[r.times.length-1]-r.total;
  return{base,steps:Math.max(0,Math.min(Math.floor((last-base)/1800),96))};
}
function rtScan(){
  const rg=rtRange();if(!rg)return null;const out=[];
  for(let i=0;i<=Math.min(rg.steps,72);i++){const d=rg.base+i*1800,e=rtEval(RT.res,d);out.push({dep:d,score:e.score,max:e.max})}
  return out;
}
function rtBest(scan){if(!scan||!scan.length)return null;let b=scan[0];for(const s of scan)if(s.score<b.score-1e-9)b=s;return b}
function rtRefresh(){
  if(!RT.res)return;RT.ev=rtEval(RT.res,RT.dep);RT.scan=rtScan();rtRenderRes();drawTop();
}
function rtFit(){
  const g=RT.res&&RT.res.geom;if(!g||!g.length)return;let w=180,e=-180,s=90,n=-90;for(const[la,lo]of g){w=Math.min(w,lo);e=Math.max(e,lo);s=Math.min(s,la);n=Math.max(n,la)}
  const mob=isMobile(),aw=W-(mob?40:376+16+90),ah=H-(mob?H*0.62+60:200);
  V.k=Math.max(kMin(),Math.min(24000,Math.min(aw/Math.max(.02,e-w),ah/Math.max(.02,mY(n)-mY(s)))*0.85));
  V.lon=(w+e)/2+(mob?0:(376+16)/2/V.k);V.my=(mY(n)+mY(s))/2-(mob?(H*0.3)/V.k:0);clampView();redraw();writeHash();
}
function rtDraw(c){
  const r=RT.res;if(!RT.on||!r)return;const g=r.geom,ev=RT.ev,smp=r.samples;
  c.save();c.lineJoin=c.lineCap="round";c.beginPath();g.forEach(([la,lo],i)=>i?c.lineTo(lx(lo),ly(la)):c.moveTo(lx(lo),ly(la)));
  c.strokeStyle=col("--halo");c.lineWidth=9;c.stroke();
  let si=0;const segCol=i=>col(RT_CV[ev?ev.rows[i].lv:0]);
  const kmAt=[];let acc=0;g.forEach(([la,lo],i)=>{if(i)acc+=kmBetween(g[i-1][0],g[i-1][1],la,lo);kmAt.push(acc)});const scale=acc>0&&r.km?r.km/acc:1;
  c.lineWidth=5;c.beginPath();c.strokeStyle=segCol(0);c.moveTo(lx(g[0][1]),ly(g[0][0]));
  for(let i=1;i<g.length;i++){
    const km=kmAt[i]*scale;let nsi=si;while(nsi+1<smp.length&&smp[nsi+1].km<=km)nsi++;
    c.lineTo(lx(g[i][1]),ly(g[i][0]));
    if(nsi!==si){c.stroke();si=nsi;c.beginPath();c.strokeStyle=segCol(Math.min(si,smp.length-1));c.moveTo(lx(g[i][1]),ly(g[i][0]))}
  }
  c.stroke();
  smp.forEach((s,i)=>{const x=lx(s.lon),y=ly(s.lat);if(x<-20||x>W+20||y<-20||y>H+20)return;const big=s.k!=="way",lv=ev?ev.rows[i].lv:0,rad=big?8:(i===RT.hl?6.5:4.2);
    c.beginPath();c.arc(x,y,rad,0,7);c.fillStyle=big?col("--panel-solid"):col(RT_CV[lv]);c.strokeStyle=big?col(RT_CV[lv]):col("--halo");c.lineWidth=big?3:2;c.fill();c.stroke();
    if(big){c.fillStyle=col("--fg");c.font=`700 10px ${col("--f-ui")}`;c.textAlign="center";c.textBaseline="middle";c.fillText(s.k==="start"?"A":s.k==="end"?"B":String(s.si),x,y+.5)}
    if(i===RT.hl){c.beginPath();c.arc(x,y,rad+5,0,7);c.strokeStyle=col("--mark");c.lineWidth=2;c.stroke()}
  });
  c.restore();
}
function rtLabel(i){return i===0?"A":i===RT.pts.length-1?"B":String(i)}
function rtPlaceholder(i){return i===0?"Origen":i===RT.pts.length-1?"Destino":`Parada ${i}`}
function rtRenderForm(){
  const f=$("#rtForm");
  f.innerHTML=RT.pts.map((p,i)=>`<div class="rfield" data-i="${i}"><span class="rdot">${rtLabel(i)}</span><div class="rin"><input type="text" autocomplete="off" spellcheck="false" placeholder="${rtPlaceholder(i)}" aria-label="${rtPlaceholder(i)}" value="${p?esc(p.name):""}"><ul class="rlist" role="listbox" hidden></ul></div>${i>0&&i<RT.pts.length-1?`<select class="rstop" aria-label="Tiempo en la parada ${i}">${RT_STOPS.map(m=>`<option value="${m}"${(RT.stops[i-1]??15)===m?" selected":""}>${m?rtDur(m*60):"sin parar"}</option>`).join("")}</select><button type="button" class="rx" data-rm="${i}" aria-label="Quitar parada ${i}"><svg class="i"><use href="#i-x"/></svg></button>`:`<span></span>`}</div>`).join("")+
  `<div class="rrow"><button type="button" class="ghost sm" id="rtAdd"${RT.pts.length>=6?" disabled":""}>+ Agregar parada</button><button type="button" class="ghost sm" id="rtSwap" aria-label="Invertir origen y destino">⇅ Invertir</button></div>`;
}
function rtOptions(i,q){
  const opts=[];
  if(!q){
    if(S.me&&Date.now()-S.me.t<1800000)opts.push({n:"Mi ubicación",sub:"GPS",lat:S.me.lat,lon:S.me.lon});else opts.push({n:"Mi ubicación",sub:"Usar GPS",gps:true});
    if(S.sel&&S.sel.lat!=null)opts.push({n:S.sel.name||`${S.sel.lat.toFixed(3)}, ${S.sel.lon.toFixed(3)}`,sub:"Punto seleccionado en el mapa",lat:S.sel.lat,lon:S.sel.lon});
    opts.push({n:"Elegir en el mapa",sub:"Toca el mapa después",map:true});
    for(const f of FAVS.slice(0,4))opts.push({n:f.name,sub:"Favorito",lat:f.lat,lon:f.lon});
    return opts;
  }
  return qSearch(q).filter(o=>o.lat!=null&&o.k!=="País").map(o=>({n:o.n,sub:o.sub||o.k,lat:o.lat,lon:o.lon}));
}
function rtShowList(fld){
  const i=+fld.dataset.i,inp=fld.querySelector("input"),ul=fld.querySelector(".rlist"),q=inp.value.trim();
  const isSet=RT.pts[i]&&RT.pts[i].name===q;const opts=rtOptions(i,isSet?"":q);fld._opts=opts;fld._sel=0;
  ul.innerHTML=opts.length?opts.map((o,k)=>`<li role="option" data-k="${k}" aria-selected="${k===0}"><span class="n">${esc(o.n)}</span><span class="s">${esc(o.sub||"")}</span></li>`).join(""):`<li class="none" aria-disabled="true">${placesState===1?"Cargando localidades…":"Sin resultados"}</li>`;
  ul.hidden=false;
}
function rtSet(i,p){RT.pts[i]=p;rtSaveForm();rtRenderForm();RT.res=null;RT.err=null;rtRenderRes();drawTop();if(RT.pts.every(Boolean))rtCalc()}
function rtChoose(fld,k){
  const i=+fld.dataset.i,o=fld._opts&&fld._opts[k];if(!o)return;fld.querySelector(".rlist").hidden=true;
  if(o.map){RT.pick=i;toast(`Toca el mapa para elegir ${rtPlaceholder(i).toLowerCase()}.`,6000);if(isMobile())rtMini(true);return}
  if(o.gps){
    if(!PREVIEW_GEOLOCATION){toast("Este navegador no permite obtener tu ubicación.");return}
    toast("Buscando tu ubicación…",8000);
    PREVIEW_GEOLOCATION.getCurrentPosition(p=>{$("#toast").hidden=true;S.me={lat:p.coords.latitude,lon:p.coords.longitude,acc:p.coords.accuracy||0,t:Date.now()};rtSet(i,{name:"Mi ubicación",lat:S.me.lat,lon:S.me.lon})},
      err=>toast(err.code===1?"Permiso de ubicación denegado.":"No se pudo obtener tu ubicación."),{enableHighAccuracy:true,timeout:10000,maximumAge:300000});
    return}
  rtSet(i,{name:o.n,lat:o.lat,lon:o.lon});
}
function rtMapPick(la,lo){
  const i=RT.pick;RT.pick=null;rtMini(false);
  rtSet(i,{name:rtNear(la,lo)||`${la.toFixed(3)}, ${lo.toFixed(3)}`,lat:+la.toFixed(5),lon:+lo.toFixed(5)});
}
async function rtCalc(){
  if(RT.busy)return;const pts=RT.pts;if(!pts.every(Boolean)){toast("Elige origen y destino.");return}
  RT.busy=true;RT.err=null;rtRenderRes();
  try{
    let res;
    if(BUILD.route){
      const r=await fetch(BUILD.route,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({pts:pts.map(p=>[p.lat,p.lon]),stops:RT.stops.slice(0,pts.length-2).map(x=>x??15),model:S.model}),cache:"no-store"});
      const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||(r.status===429?"Demasiadas solicitudes; intenta en unos minutos.":`Error ${r.status}`));res=j;
    }else res=rtDemo(pts,RT.stops);
    rtRenderForm();RT.res=res;RT.names=res.samples.map((s,i)=>s.k==="start"?pts[0].name:s.k==="end"?pts[pts.length-1].name:s.k==="stop"?pts[s.si].name:rtNear(s.lat,s.lon));
    const rg=rtRange();if(!RT.dep||RT.dep<rg.base||RT.dep>rg.base+rg.steps*1800)RT.dep=rg.base;
    RT.hl=-1;rtRefresh();rtFit();
  }catch(e){RT.res=null;RT.err=e.message||String(e);rtRenderRes();drawTop()}
  finally{RT.busy=false;rtRenderRes()}
}
function rtDemo(pts,stops){
  const now=Math.floor(Date.now()/3600e3)*3600,times=[];for(let k=-1;k<33;k++)times.push(now+k*3*3600);
  const geom=[],samples=[];let t=0,km=0,prev=null,si=0;
  for(let L=0;L<pts.length-1;L++){const a=pts[L],b=pts[L+1],n=40;for(let j=L?1:0;j<=n;j++){const f=j/n,bend=Math.sin(f*Math.PI)*0.12;geom.push([a.lat+(b.lat-a.lat)*f+bend*(b.lon-a.lon)*0.2,a.lon+(b.lon-a.lon)*f-bend*(b.lat-a.lat)*0.2])}}
  geom.forEach(([la,lo],i)=>{if(prev){const d=kmBetween(prev[0],prev[1],la,lo);km+=d;t+=d/75*3600}prev=[la,lo];geom[i].push(t,km)});
  const legEnd=[];for(let L=1;L<pts.length-1;L++)legEnd.push(L*40);
  let off=0,last=0;
  geom.forEach((g,i)=>{const st=legEnd.indexOf(i);const tt=g[2]+off;
    if(i===0)samples.push({lat:g[0],lon:g[1],t:0,km:0,k:"start"});
    else if(i===geom.length-1)samples.push({lat:g[0],lon:g[1],t:Math.round(tt),km:+g[3].toFixed(1),k:"end"});
    else if(st>=0){si++;samples.push({lat:g[0],lon:g[1],t:Math.round(tt),km:+g[3].toFixed(1),k:"stop",si,wait:stops[st]??15});off+=(stops[st]??15)*60;last=tt+(stops[st]??15)*60}
    else if(tt-last>=1200){samples.push({lat:g[0],lon:g[1],t:Math.round(tt),km:+g[3].toFixed(1),k:"way"});last=tt}});
  for(const s of samples){const w={};const ph=s.lat*3+s.lon;
    w.temperature_2m=times.map(e=>{const h=new Date(e*1000).getUTCHours()-7;return 27+6*Math.sin((h-9)/24*2*Math.PI)+Math.sin(ph)});
    w.relative_humidity_2m=times.map(()=>60+15*Math.cos(ph));
    w.precipitation=times.map((e,k)=>{const d=Math.abs(k-6-Math.round((s.lon+107)*2));return d<2?(2-d)*4.5:0});
    w.cape=times.map((e,k)=>k%8===6?1400:300);
    w.wind_gusts_10m=times.map((e,k)=>25+18*Math.max(0,Math.sin(k/3+ph)));
    w.wind_speed_10m=w.wind_gusts_10m.map(x=>x*0.55);w.wind_direction_10m=times.map(()=>300);w.visibility=times.map(()=>20000);w.cloud_cover=times.map(()=>50);s.w=w}
  const total=samples[samples.length-1].t;
  return{km:+km.toFixed(1),drive:Math.round(total-RT.stops.reduce((a,b)=>a+(b??15)*60,0)),total,stops,geom:geom.map(g=>[g[0],g[1]]),samples,model:"demo",run:"demo",dt:3,times,demo:true};
}
function rtRenderRes(){
  const box=$("#rtRes");
  if(RT.busy){box.innerHTML=`<p class="rnote">Calculando la ruta y el clima en el camino…</p>`;return}
  if(RT.err){box.innerHTML=`<p class="rnote err">${esc(RT.err)}</p>`;return}
  const r=RT.res;$("#rtSub").textContent=r&&RT.ev?`${RT_LV[RT.ev.max]} · sales ${rtWhen(RT.dep)} · llegas ${rtHM(RT.dep+r.total)}`:"El clima a la hora en que pasas por cada tramo";
  if(!r){box.innerHTML=`<p class="rnote">Elige origen y destino. Ventus calcula el camino por carretera y el clima que te tocará en cada tramo, a la hora en que vas a pasar.</p>${rtSavedHtml()}`;return}
  const ev=RT.ev,rg=rtRange(),best=rtBest(RT.scan),lv=ev.max;
  const why=rtWhySum(ev.rows);
  const arr=RT.dep+r.total;
  let h=`<div class="rsum lv${lv}"><div class="rbig"><b>${RT_LV[lv]}</b><span>${why.length?esc(why.join(" · ")):"Sin lluvia fuerte, tormentas ni viento peligroso"}</span></div>
  <div class="rkpi num"><span><small>Distancia</small>${Math.round(r.km)} km</span><span><small>Manejo</small>${rtDur(r.drive)}</span><span><small>Llegada</small>${rtHM(arr)}</span></div></div>`;
  h+=`<div class="rdep"><label for="rtDep">Salida <b class="num" id="rtDepLbl">${rtWhen(RT.dep)}</b></label><input type="range" id="rtDep" min="0" max="${rg.steps}" step="1" value="${Math.round((RT.dep-rg.base)/1800)}" aria-describedby="rtDepLbl">`;
  if(RT.scan&&RT.scan.length>1){
    const mx=Math.max(.05,...RT.scan.map(s=>s.score));
    h+=`<div class="rscan" role="group" aria-label="Clima en el camino según la hora de salida">${RT.scan.map(s=>`<button type="button" data-dep="${s.dep}" class="lv${s.max}${s.dep===RT.dep?" on":""}" style="--h:${Math.round(18+82*Math.sqrt(s.score/mx))}%" title="${rtWhen(s.dep)} · ${RT_LV[s.max]}" aria-label="Salir ${rtWhen(s.dep)}: ${RT_LV[s.max]}"></button>`).join("")}</div>
    <div class="rscanlbl num"><span>${rtWhen(RT.scan[0].dep)}</span><span>${rtWhen(RT.scan[RT.scan.length-1].dep)}</span></div>`;
    if(best&&best.dep!==RT.dep&&best.score<ev.score*0.7)h+=`<button type="button" class="rbest" data-dep="${best.dep}">Mejor salida: <b>${rtWhen(best.dep)}</b> · ${RT_LV[best.max].toLowerCase()}</button>`;
    else if(best&&best.dep===RT.dep)h+=`<p class="rok">Es la mejor hora para salir en las próximas ${Math.round((RT.scan.length-1)/2)} h.</p>`;
  }
  h+=`</div><div class="sect"><span>En el camino</span><span class="hint">${esc(zoneLabel())}</span></div><ol class="rtl">`;
  r.samples.forEach((s,i)=>{const row=ev.rows[i],x=row.x;const nm=RT.names[i]||"";
    h+=`<li class="lv${row.lv}${i===RT.hl?" on":""}" data-s="${i}"><span class="rt num">${rtHM(row.eta)}</span><span class="rp"><b>${s.k==="start"?"Salida · ":s.k==="end"?"Llegada · ":s.k==="stop"?`Parada ${s.si} · `:""}${esc(nm||`km ${Math.round(s.km)}`)}</b><small>km ${Math.round(s.km)}${s.k==="stop"&&s.wait?` · ${rtDur(s.wait*60)} de parada`:""}</small>${row.why.length?`<span class="rwhy">${row.why.map(w=>`<i>${esc(w)}</i>`).join("")}</span>`:""}</span><span class="rw num">${x?`${Math.round(x.T)}°${x.hi!=null&&x.hi>=27&&Math.round(x.hi)>Math.round(x.T)?`<small>sens. ${Math.round(x.hi)}°</small>`:""}${(x.pr||0)>=0.4?`<small class="rr">${(x.pr).toFixed(x.pr<10?1:0)} mm/h</small>`:""}${(x.wg||0)>=30?`<small>ráf. ${Math.round(x.wg)}</small>`:""}`:"<small>sin datos</small>"}</span></li>`});
  h+=`</ol>`;
  if(ev.miss)h+=`<p class="fine">Parte del viaje queda después del último dato del pronóstico; esos tramos dicen “sin datos”.</p>`;
  h+=`<div class="rsave">${BUILD.route?`<button type="button" id="rtSaveBtn">Avisarme antes de salir</button><p class="fine">Te llega una notificación unas 2 horas antes de la salida, y otra si el clima del camino empeora. Se borra sola después del viaje.</p>`:`<p class="fine">Los avisos de ruta funcionan en la versión instalada.</p>`}</div>`;
  h+=rtSavedHtml();
  h+=`<p class="fine">${r.demo?"Datos simulados de vista previa. ":""}Pronóstico ${r.model==="ecmwf"?"ECMWF":"GFS"} en malla de 0.25° cada 3 h, interpolado a la hora en que pasas. Rutas por carretera con OSRM y datos de © OpenStreetMap. Criterios de lluvia: ligera &lt; 2.5 mm/h, moderada 2.5–7.6, fuerte &gt; 7.6. No sustituye avisos oficiales ni el estado real del camino.</p>`;
  box.innerHTML=h;
}
function rtWhySum(rows){
  const rank=["Lluvia ligera","Lluvia moderada","Lluvia fuerte","Tormenta posible"],out=new Map();let rain=-1;
  for(const r of rows)for(const w of r.why){const b=w.replace(/ \d.*$/,"");const k=rank.indexOf(b);if(k>=0){rain=Math.max(rain,k);continue}if(!out.has(b))out.set(b,1)}
  return[...(rain>=0?[rank[rain]]:[]),...out.keys()].slice(0,3);
}
function rtSavedHtml(){
  if(!RT.saved.length)return"";
  return`<div class="sect"><span>Rutas con aviso</span></div><ul class="rsaved">${RT.saved.map(s=>`<li data-id="${esc(s.id)}"><span><b>${esc(s.name)}</b><small>${rtWhen(s.dep)}${s.lvl!=null?` · ${RT_LV[s.lvl]}`:""}</small></span><button type="button" class="ghost sm" data-del="${esc(s.id)}">Quitar</button></li>`).join("")}</ul>`;
}
async function rtLoadSaved(){
  RT.saved=RT.saved.filter(s=>s.dep+86400>Date.now()/1000);store.set(RT_KEY,RT.saved);
  if(!BUILD.route||!RT.saved.length)return;
  try{const j=await(await fetch(`${BUILD.route}/saved?ids=${RT.saved.map(s=>s.id).join(",")}`,{cache:"no-store"})).json();
    const m=new Map((j.routes||[]).map(r=>[r.id,r]));RT.saved=RT.saved.filter(s=>m.has(s.id)).map(s=>({...s,lvl:m.get(s.id).lvl}));store.set(RT_KEY,RT.saved);if(RT.on)rtRenderRes()}catch(e){}
}
async function rtSave(){
  const sub=await pushSub();
  if(!sub||!store.get(PUSH_KEY)){toast("Primero activa las notificaciones en este dispositivo.",4500);openPush();return}
  const b=$("#rtSaveBtn");if(b)b.disabled=true;
  try{
    const pts=RT.pts,name=`${pts[0].name.split(",")[0]} → ${pts[pts.length-1].name.split(",")[0]}`.slice(0,60);
    const r=await fetch(`${BUILD.route}/save`,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({pts:pts.map(p=>[p.lat,p.lon]),stops:RT.stops.slice(0,pts.length-2).map(x=>x??15),model:S.model,dep:RT.dep,tz:RT.pts[0]?zoneFor(RT.pts[0].lat,RT.pts[0].lon):TZ,name,names:RT.names,endpoint:sub.endpoint})});
    const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.message||`Error ${r.status}`);
    RT.saved=[{id:j.id,name:j.name,dep:j.dep,lvl:j.lvl},...RT.saved.filter(s=>s.id!==j.id)].slice(0,3);store.set(RT_KEY,RT.saved);
    toast(`Listo. Te aviso antes de salir (${rtWhen(j.dep)}).`,4500);rtRenderRes();
  }catch(e){toast("No se pudo guardar: "+e.message,5000)}finally{if(b)b.disabled=false}
}
async function rtDelete(id){
  const sub=await pushSub();
  try{if(sub)await fetch(`${BUILD.route}/delete`,{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({id,endpoint:sub.endpoint})})}catch(e){}
  RT.saved=RT.saved.filter(s=>s.id!==id);store.set(RT_KEY,RT.saved);rtRenderRes();
}
function rtOpen(){
  closeMenu();if(S.clean)setClean(false);RT.on=true;$("#app").classList.add("routing");$("#route").hidden=false;loadPlaces();
  if(!RT.pts[0]&&S.sel&&S.sel.lat!=null)RT.pts[0]={name:S.sel.name||rtNear(S.sel.lat,S.sel.lon)||"Punto del mapa",lat:S.sel.lat,lon:S.sel.lon};
  rtRenderForm();rtRenderRes();rtLoadSaved();positionFab();
  if(RT.res){RT.ev=rtEval(RT.res,RT.dep);rtRenderRes();rtFit()}else if(RT.pts.every(Boolean))rtCalc();
  else setTimeout(()=>{const e=[...$$("#rtForm input")].find((x,i)=>!RT.pts[i]);if(e&&!isMobile())e.focus()},50);
  drawTop();
}
function rtClose(){RT.on=false;RT.pick=null;$("#app").classList.remove("routing");$("#route").hidden=true;rtMini(false);positionFab();drawTop()}
function rtMini(on){$("#route").classList.toggle("mini",on);$("#rtMin").setAttribute("aria-expanded",!on);$("#rtMin").setAttribute("aria-label",on?"Ver la ruta":"Ver el mapa");$("#rtMin use").setAttribute("href",on?"#i-plus":"#i-minus")}
$("#rtMin").onclick=()=>rtMini(!$("#route").classList.contains("mini"));
$("#rtHead").onclick=()=>{if(isMobile())rtMini(!$("#route").classList.contains("mini"))};
$("#mRoute").onclick=rtOpen;$("#zroute").onclick=()=>RT.on?rtClose():rtOpen();$("#rtClose").onclick=rtClose;
$("#rtForm").addEventListener("input",e=>{const fld=e.target.closest(".rfield");if(fld&&e.target.tagName==="INPUT")rtShowList(fld)});
$("#rtForm").addEventListener("focusin",e=>{const fld=e.target.closest(".rfield");if(fld&&e.target.tagName==="INPUT"){e.target.select();rtShowList(fld)}});
$("#rtForm").addEventListener("focusout",e=>{const fld=e.target.closest(".rfield");if(fld&&e.target.tagName==="INPUT")setTimeout(()=>{const ul=fld.querySelector(".rlist");if(ul)ul.hidden=true;const i=+fld.dataset.i,inp=fld.querySelector("input");if(inp&&RT.pts[i]&&inp.value!==RT.pts[i].name)inp.value=RT.pts[i].name},160)});
$("#rtForm").addEventListener("keydown",e=>{const fld=e.target.closest(".rfield");if(!fld||e.target.tagName!=="INPUT")return;const ul=fld.querySelector(".rlist"),n=(fld._opts||[]).length;
  if((e.key==="ArrowDown"||e.key==="ArrowUp")&&n){fld._sel=(fld._sel+(e.key==="ArrowDown"?1:-1)+n)%n;ul.querySelectorAll("li").forEach((li,k)=>li.setAttribute("aria-selected",k===fld._sel));e.preventDefault()}
  else if(e.key==="Enter"){if(n)rtChoose(fld,fld._sel||0);e.preventDefault()}
  else if(e.key==="Escape"){ul.hidden=true;e.stopPropagation()}});
$("#rtForm").addEventListener("pointerdown",e=>{const li=e.target.closest(".rlist li[data-k]");if(li){e.preventDefault();rtChoose(li.closest(".rfield"),+li.dataset.k)}});
$("#rtForm").addEventListener("change",e=>{if(e.target.classList.contains("rstop")){const i=+e.target.closest(".rfield").dataset.i;RT.stops[i-1]=+e.target.value;rtSaveForm();if(RT.pts.every(Boolean))rtCalc()}});
$("#rtForm").addEventListener("click",e=>{
  if(e.target.closest("#rtAdd")){if(RT.pts.length>=6)return;RT.pts.splice(RT.pts.length-1,0,null);RT.stops.splice(RT.pts.length-3,0,15);rtSaveForm();rtRenderForm();RT.res=null;rtRenderRes();drawTop();const ins=$$("#rtForm input");ins[ins.length-2].focus();return}
  if(e.target.closest("#rtSwap")){RT.pts.reverse();RT.stops.reverse();rtSaveForm();rtRenderForm();if(RT.pts.every(Boolean))rtCalc();return}
  const rm=e.target.closest("[data-rm]");if(rm){const i=+rm.dataset.rm;RT.pts.splice(i,1);RT.stops.splice(i-1,1);rtSaveForm();rtRenderForm();if(RT.pts.every(Boolean))rtCalc();else{RT.res=null;rtRenderRes();drawTop()}}
});
$("#rtRes").addEventListener("input",e=>{if(e.target.id==="rtDep"){const rg=rtRange();RT.dep=rg.base+(+e.target.value)*1800;$("#rtDepLbl").textContent=rtWhen(RT.dep);RT.ev=rtEval(RT.res,RT.dep);drawTop();clearTimeout(RT.t);RT.t=setTimeout(()=>{const y=$("#rtScroll").scrollTop;rtRenderRes();$("#rtScroll").scrollTop=y;const s=$("#rtDep");if(s)s.focus()},180)}});
$("#rtRes").addEventListener("click",e=>{
  const d=e.target.closest("[data-dep]");if(d){RT.dep=+d.dataset.dep;const y=$("#rtScroll").scrollTop;rtRefresh();$("#rtScroll").scrollTop=y;return}
  const li=e.target.closest("li[data-s]");if(li){const i=+li.dataset.s,s=RT.res.samples[i];RT.hl=RT.hl===i?-1:i;$$("#rtRes li[data-s]").forEach(x=>x.classList.toggle("on",+x.dataset.s===RT.hl));if(RT.hl>=0){V.k=Math.max(V.k,220);if(isMobile())rtMini(true);centerOn(s.lat,s.lon);redraw()}else drawTop();return}
  if(e.target.closest("#rtSaveBtn")){rtSave();return}
  const del=e.target.closest("[data-del]");if(del)rtDelete(del.dataset.del);
});
