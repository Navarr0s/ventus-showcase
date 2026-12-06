/* ---------- vista Hoy ---------- */
const TD={ai:{},on:false,aq:null,aqKey:null,aqBusy:false,nar:null,narBusy:false,narAt:0,skyPhoto:{},skyBusy:{},skyFail:{},tipsOpen:false};
const AQ_CAT=[[301,"Peligrosa","#7e0023"],[201,"Muy dañina a la salud","#8f3f97"],[151,"Dañina a la salud","var(--crit)"],[101,"Dañina para grupos sensibles","#f2994a"],[51,"Moderada","var(--warn)"],[0,"Buena","var(--ok)"]];
const aqCat=v=>{if(!(v===v)||v==null)return null;for(const[m,n,c]of AQ_CAT)if(v>=m)return{n,c};return null};
function dewPoint(t,rh){if(!(t===t)||!(rh===rh)||rh<=0)return NaN;const a=17.625,b=243.04,g=Math.log(rh/100)+a*t/(b+t);return b*g/(a-g)}
async function loadAQ(){
  const key=`${S.sel.lat.toFixed(1)},${S.sel.lon.toFixed(1)}`;if((TD.aqKey===key&&Date.now()-(TD.aqAt||0)<3600e3)||TD.aqBusy)return;TD.aqBusy=true;
  try{
    if(BUILD.aq){const r=await fetch(`${BUILD.aq}?lat=${S.sel.lat.toFixed(2)}&lon=${S.sel.lon.toFixed(2)}`);if(!r.ok)throw new Error("HTTP "+r.status);TD.aq=await r.json()}
    else{const now=new Date(),times=[],v={us_aqi:[],pm2_5:[],pm10:[],ozone:[]};for(let h=0;h<48;h++){const d=new Date(now.getTime()+h*3600e3);times.push(d.toISOString().slice(0,13)+":00");v.us_aqi.push(28+18*Math.sin(h/5));v.pm2_5.push(7+4*Math.sin(h/5));v.pm10.push(18+6*Math.sin(h/4));v.ozone.push(55+20*Math.sin(h/6))}TD.aq={times,v,current:{us_aqi:v.us_aqi[0],pm2_5:v.pm2_5[0],pm10:v.pm10[0],ozone:v.ozone[0]},src:"Datos simulados"}}
    TD.aqKey=key;TD.aqAt=Date.now();
  }catch(e){TD.aq={err:e.message};TD.aqKey=key;TD.aqAt=Date.now()-3000e3}
  finally{TD.aqBusy=false;if(TD.on)renderToday()}
}
async function loadAi(kind){
  const o=TD.ai[kind]||(TD.ai[kind]={at:0,busy:false,v:null});
  if(o.busy||Date.now()-o.at<5*60e3)return;o.busy=true;
  try{const r=await fetch(`/data/ai/${kind}.json`);if(!r.ok)throw new Error("HTTP "+r.status);o.v=await r.json()}
  catch(e){o.v=null}
  finally{o.busy=false;o.at=Date.now();if(TD.on)renderToday()}
}
function aiFresh(kind,hours){const v=TD.ai[kind]&&TD.ai[kind].v;return v&&v.texto&&v.ts&&Date.now()-Date.parse(v.ts)<hours*3600e3?v:null}
async function loadNarrative(){
  if(TD.narBusy||Date.now()-TD.narAt<5*60e3)return;TD.narBusy=true;
  try{const r=await fetch("/data/narrative.json");if(!r.ok)throw new Error("HTTP "+r.status);TD.nar=await r.json();TD.narAt=Date.now()}
  catch(e){if(!TD.nar)TD.nar={err:e.message};TD.narAt=Date.now()}
  finally{TD.narBusy=false;if(TD.on)renderToday()}
}
const SKY_CITIES=new Set(["mazatlan","culiacan","la-paz","los-mochis","guaymas","hermosillo","tijuana","ensenada","puerto-vallarta","guadalajara","ciudad-de-mexico","monterrey","acapulco","cancun","cabo-san-lucas","veracruz","merida","oaxaca","durango","tepic"]);
const SKY_PEOPLE=/person|people|\bman\b|\bmen\b|woman|women|\bboy|\bgirl|child|face|hand|selfie|crowd|couple|portrait|model\b|text|sign\b|logo/i;
const SKY_GROUND=/palm|tree|forest|building|house|city|street|road|window|bridge|boat|ship|silhouette|roof|tower|field|hill|mountain|car\b|truck|bird|lake|sea\b|ocean|beach|umbrella|flower/i;
const SKY_OUT=/city|skyline|aerial|building|street|bridge|cathedral|church|beach|sea\b|ocean|sunset|sky|harbor|port\b|mountain|view|downtown|plaza|monument|lighthouse|coast|bay|palm|town|landscape/i;
const SKY_IN=/\bcar\b|room|furniture|food|plate|indoor|kitchen|table|bed\b|chair|shop|store|cup|bottle/i;
const SKY_GOOD=/sky|cloud|star|lightning|storm|moon|milky|sunset|sunrise|galaxy|rain|weather|aurora/i;
const slugOf=n=>String(n||"").normalize("NFD").replace(/[^\x00-\x7f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
function pickSky(list,city){
  const txt=x=>`${x.alt_description||""} ${x.description||""}`;
  let c=list.filter(x=>x&&x.urls&&x.urls.regular&&!SKY_PEOPLE.test(txt(x)));
  if(city){c=c.filter(x=>SKY_OUT.test(x.alt_description||"")&&!SKY_IN.test(x.alt_description||""));if(c.length<5)return null}
  else{const g=c.filter(x=>!SKY_GROUND.test(txt(x)));const gg=g.filter(x=>SKY_GOOD.test(txt(x)));c=gg.length?gg:g}
  if(!c.length)return null;
  return c[Math.floor(Date.now()/(6*3600e3))%c.length];
}
async function loadSkyPhoto(pk,sk,slug){
  if(TD.skyBusy[pk])return;
  const p=TD.skyPhoto[pk];
  if(p&&Date.now()-p.at<(p.url?6*3600e3:10*60e3))return;
  TD.skyBusy[pk]=true;let ok=false;
  try{
    const city=pk.startsWith("c:");
    const r=await fetch(city?`/api/skycity/${slug}`:`/api/sky/${sk}`);
    if(!r.ok)throw new Error(r.status);
    const d=await r.json();
    const x=pickSky(d&&d.results||[],city);
    if(x){
      const u=(x.user&&x.user.links&&x.user.links.html)||"https://unsplash.com";
      const w=innerWidth>900?1600:1080;
      TD.skyPhoto[pk]={url:x.urls.regular.replace(/([?&])w=\d+/,`$1w=${w}`),author:x.user&&x.user.name||"",link:u+"?utm_source=ventus&utm_medium=referral",at:Date.now(),id:x.id,dl:x.links&&x.links.download_location||"",pinged:false};
      ok=true;
    }else if(city)TD.skyFail[slug]=true;
  }catch(e){}
  finally{
    if(!ok)TD.skyPhoto[pk]={url:"",at:Date.now()};
    TD.skyBusy[pk]=false;if(ok&&TD.on)renderToday();else if(!ok&&pk.startsWith("c:")&&TD.on)renderToday();
  }
}
function skyPing(p){
  if(!p||p.pinged||!p.id||!p.dl)return;p.pinged=true;
  try{const ix=new URL(p.dl).searchParams.get("ixid")||"";fetch(`/api/skydl?id=${encodeURIComponent(p.id)}&ixid=${encodeURIComponent(ix)}`,{keepalive:true}).catch(()=>{})}catch(e){}
}

const FX={k:"",raf:0,ps:[],t0:0,flash:0,nextBolt:0,bolt:null,w:0,h:0,dpr:1};
function fxBolt(t){
  const d=1+Math.random()*7,n=Math.random()<.32?1:Math.min(10,2+Math.round(-Math.log(1-Math.random())*3));
  const st=[];let at=0;
  for(let i=0;i<n;i++){
    if(i)at+=Math.min(470,Math.exp(Math.log(57)+1.8*(Math.random()+Math.random()+Math.random()-1.5)));
    st.push({at,amp:i===0?1:.45+Math.random()*.5});
  }
  FX.bolt={t0:t,st,k:.5+.5*(1-(d-1)/7)};
  if(typeof sndThunder==="function")sndThunder(d);
}
function fxBoltAlpha(t){
  const b=FX.bolt;if(!b)return 0;const el=t-b.t0;let a=0;
  for(const s of b.st){const x=el-s.at;if(x>=0)a=Math.max(a,s.amp*Math.exp(-x/38))}
  if(el>b.st[b.st.length-1].at+400){FX.bolt=null;return 0}
  return a*.3*b.k;
}
function fxMotionOK(){try{return!matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return true}}
function fxStop(){if(FX.raf)cancelAnimationFrame(FX.raf);FX.raf=0;const c=$("#tdfx");if(c){const g=c.getContext("2d");g.clearRect(0,0,c.width,c.height)}}
function fxSize(){const c=$("#tdfx");if(!c)return;FX.dpr=Math.min(devicePixelRatio||1,2);const r=$("#tdbg").getBoundingClientRect();FX.w=r.width;FX.h=r.height;c.style.width=r.width+"px";c.style.height=r.height+"px";c.width=Math.round(r.width*FX.dpr);c.height=Math.round(r.height*FX.dpr)}
function fxInit(k){
  const n=Math.round(Math.min(FX.w*FX.h/9000,90));FX.ps=[];
  if(k==="day-rain"||k==="night-rain"||k==="storm"){const m=k==="storm"?1.5:1;for(let i=0;i<Math.round(n*m);i++)FX.ps.push({x:Math.random()*FX.w,y:Math.random()*FX.h,l:10+Math.random()*14,v:520+Math.random()*340})}
  else if(k==="night-clear"||k==="night-cloud"){for(let i=0;i<Math.round(n*(k==="night-clear"?.9:.35));i++)FX.ps.push({x:Math.random()*FX.w,y:Math.random()*FX.h*.7,r:.4+Math.random()*1.1,p:Math.random()*6.28,f:.6+Math.random()*1.6})}
  else if(k==="day-cloud"||k==="day-clear"||k==="dusk"){const m=k==="day-cloud"?5:2;for(let i=0;i<m;i++)FX.ps.push({x:Math.random()*FX.w,y:FX.h*(.05+Math.random()*.4),w:FX.w*(.35+Math.random()*.4),v:5+Math.random()*9,a:.05+Math.random()*.06})}
  FX.nextBolt=performance.now()+7000+Math.random()*9000;FX.flash=0;
}
function fxFrame(t){
  FX.raf=0;if(!TD.on||document.hidden||!FX.k)return;
  const c=$("#tdfx");if(!c)return;const g=c.getContext("2d");const dt=Math.min((t-(FX.t0||t))/1000,.05);FX.t0=t;
  g.setTransform(FX.dpr,0,0,FX.dpr,0,0);g.clearRect(0,0,FX.w,FX.h);const k=FX.k;
  if(k==="day-rain"||k==="night-rain"||k==="storm"){
    g.strokeStyle="rgba(210,225,245,.38)";g.lineWidth=1.1;g.beginPath();
    for(const p of FX.ps){p.y+=p.v*dt;p.x-=p.v*dt*.18;if(p.y>FX.h){p.y=-p.l;p.x=Math.random()*(FX.w+80)}g.moveTo(p.x,p.y);g.lineTo(p.x+p.l*.18,p.y-p.l)}
    g.stroke();
    if(k==="storm"){if(t>FX.nextBolt){fxBolt(t);FX.nextBolt=t+14000+Math.random()*26000}
      const a=fxBoltAlpha(t);if(a>.004){g.fillStyle=`rgba(235,240,255,${a.toFixed(3)})`;g.fillRect(0,0,FX.w,FX.h)}}
  }else if(k==="night-clear"||k==="night-cloud"){
    for(const p of FX.ps){const a=.35+.65*(.5+.5*Math.sin(t/1000*p.f+p.p));g.fillStyle=`rgba(255,255,255,${(a*.85).toFixed(2)})`;g.beginPath();g.arc(p.x,p.y,p.r,0,6.3);g.fill()}
  }else{
    for(const p of FX.ps){p.x+=p.v*dt;if(p.x-p.w*.5>FX.w)p.x=-p.w*.8;const gr=g.createRadialGradient(p.x,p.y,0,p.x,p.y,p.w*.5);gr.addColorStop(0,`rgba(255,255,255,${p.a})`);gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.save();g.translate(p.x,p.y);g.scale(1,.28);g.translate(-p.x,-p.y);g.beginPath();g.arc(p.x,p.y,p.w*.5,0,6.3);g.fill();g.restore()}
    if(k==="day-clear"){const gr=g.createRadialGradient(FX.w*.82,-20,0,FX.w*.82,-20,FX.w*.7);const a=.16+.05*Math.sin(t/2400);gr.addColorStop(0,`rgba(255,236,170,${a.toFixed(3)})`);gr.addColorStop(1,"rgba(255,236,170,0)");g.fillStyle=gr;g.fillRect(0,0,FX.w,FX.h)}
  }
  FX.raf=requestAnimationFrame(fxFrame);
}
function fxSet(k){
  const c=$("#tdfx");if(!c)return;
  if(!fxMotionOK()||!k){FX.k="";fxStop();c.classList.add("off");return}
  c.classList.remove("off");
  if(k!==FX.k||!FX.ps.length){FX.k=k;fxSize();fxInit(k)}
  fxScrollHook();
  if(!FX.raf&&TD.on&&!document.hidden){FX.t0=0;FX.raf=requestAnimationFrame(fxFrame)}
}
FX.vw=innerWidth;FX.vh=innerHeight;
addEventListener("resize",()=>{clearTimeout(FX.rt);FX.rt=setTimeout(()=>{const dw=Math.abs(innerWidth-FX.vw),dh=Math.abs(innerHeight-FX.vh);if(dw<2&&dh<160)return;FX.vw=innerWidth;FX.vh=innerHeight;if(FX.k){fxSize();fxInit(FX.k)}},180)});
function fxScrollHook(){
  const el=$("#today");if(!el||el._fxs)return;el._fxs=1;
  el.addEventListener("scroll",()=>{
    if(FX.raf){cancelAnimationFrame(FX.raf);FX.raf=0;FX.paused=1}
    clearTimeout(FX.st);FX.st=setTimeout(()=>{if(FX.paused){FX.paused=0;if(FX.k&&TD.on&&!document.hidden&&!FX.raf){FX.t0=0;FX.raf=requestAnimationFrame(fxFrame)}}},140);
  },{passive:true});
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)fxStop();else if(FX.k)fxSet(FX.k)});
function paintSkyBg(sky,p){
  const bg=$("#tdbg"),cr=$("#tdcredit");if(!bg)return;
  bg.dataset.sky=sky;fxSet(sky);{const t=$("#today");if(t)t.dataset.sky=sky}
  if(p&&p.url){bg.style.setProperty("--sky-bg",`url("${p.url}")`);skyPing(p)}else bg.style.removeProperty("--sky-bg");
  if(cr){if(p&&p.url&&p.author){cr.hidden=false;const a=$("#tdcrA");a.href=p.link;a.textContent=p.author}else cr.hidden=true}
}
function skyKey(icon,rise,set){
  const now=Date.now();
  if(rise&&set&&(Math.abs(now-rise)<25*60e3||Math.abs(now-set)<25*60e3))return"dusk";
  if(icon==="w-storm")return"storm";
  const day=rise&&set?(now>=rise&&now<set):true;
  if(icon==="w-rain"||icon==="w-drizzle")return day?"day-rain":"night-rain";
  if(icon==="w-cloud"||icon==="w-pmoon")return day?"day-cloud":"night-cloud";
  if(icon==="w-psun")return"day-cloud";
  return day?"day-clear":"night-clear";
}
function tdWx(cc,pr,cape,day){
  if(!(cc===cc)&&!(pr===pr))return null;
  if(pr>=1&&cape>=1000)return{icon:"w-storm",label:"Tormenta"};if(pr>=2.5)return{icon:"w-rain",label:"Lluvia fuerte"};if(pr>=0.5)return{icon:"w-rain",label:"Lluvia"};if(pr>=0.1)return{icon:"w-drizzle",label:"Llovizna"};
  if(cc>=85)return{icon:"w-cloud",label:"Nublado"};if(cc>=35)return{icon:day?"w-psun":"w-pmoon",label:cc>=60?"Mayormente nublado":"Parcialmente nublado"};return{icon:day?"w-sun":"w-moon",label:day?"Soleado":"Despejado"};
}
function tdSpark(ser){
  const n=ser.length;if(n<3)return"";
  const W=n*66-6,Hh=64,pad=12;
  const all=ser.flatMap(o=>[o.t,o.f]).filter(v=>v===v);if(!all.length)return"";
  const lo=Math.min(...all),hi=Math.max(...all),rg=Math.max(hi-lo,1);
  const X=i=>i*66+30,Y=v=>pad+(Hh-2*pad)*(1-(v-lo)/rg);
  const line=k=>ser.map((o,i)=>o[k]===o[k]?`${X(i).toFixed(1)},${Y(o[k]).toFixed(1)}`:null).filter(Boolean).join(" ");
  return`<svg class="tdspark" width="${W}" height="${Hh}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Temperatura y sensación en las próximas horas"><polyline class="sf" points="${line("f")}"/><polyline class="st" points="${line("t")}"/><text x="2" y="${Y(hi)-3}">${fmt(hi)}°</text><text x="2" y="${Y(lo)+11}">${fmt(lo)}°</text></svg>`;
}
function tdHours(){
  const ser=[];
  const wrap=html=>`<div class="tdhin" style="width:${ser.length*66-6}px"><div class="tdhrow">${html}</div>${tdSpark(ser)}</div>`;
  const cell=(lab,w,t,f,r,hh,pp)=>{ser.push({t,f});const fc=f>=32.8?hiCat(f):null;return`<div class="tdhr"${hh!=null?` data-h="${hh}"`:""}><span class="hh">${lab}</span>${w?`<svg class="wicon"><title>${w.label}</title><use href="#${w.icon}"/></svg>`:"<span></span>"}<b class="num">${fmt(t)}°</b><span class="num fs"${fc?` style="color:${fc.col}"`:""}>${fmt(f)}°</span><span class="num pp${pp>=0?"":" nil"}" style="--p:${pp>=0?Math.min(100,Math.round(pp)):0}%" title="Probabilidad de lluvia">${pp>=0?`${Math.round(pp)}%`:"–"}</span><span class="num rr">${r>=0.1?`${fmt(r,r<10?1:0)} mm`:""}</span></div>`};
  const b=PT&&PT.best,tt=PT&&PT.times;
  if(b&&tt&&b.temperature_2m){
    const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
    const nowK=`${p.year}-${p.month}-${p.day}T${p.hour}`;let i0=tt.findIndex(t=>t.slice(0,13)>=nowK);
    if(i0>=0){let out="";for(let i=i0;i<Math.min(tt.length,i0+25);i++){const g=k=>{const a=b[k];return a&&a[i]!=null?a[i]:NaN};const ts=tt[i],st=sunFor(ts.slice(0,10)),e=localEpoch(ts.slice(0,13)),day=st.polar?st.polar==="día":e>=st.rise&&e<st.set;
      const t=g("temperature_2m"),f=feelsLike(t,g("relative_humidity_2m"),g("wind_speed_10m"));out+=cell(i===i0?"Ahora":`${ts.slice(11,13)} h`,tdWx(g("cloud_cover"),g("precipitation"),g("cape"),day),t,f,g("precipitation"),ts.slice(11,13),g("precipitation_probability"))}
      return wrap(out)}
  }
  const i0=S.now,n=D.times.length,T=SER.temperature_2m,fs=feelsSer(SER);let out="";
  for(let i=i0;i<Math.min(n,i0+Math.ceil(24/DT())+1);i++)out+=cell(i===i0?"Ahora":`${p2(tp(D.times[i]).h)} h`,wxAt(i),T[i],fs?fs[i]:NaN,SER.precipitation[i],p2(tp(D.times[i]).h));
  return wrap(out);
}
function tdHM(ms){return new Date(ms).toLocaleTimeString("es-MX",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hour12:false})}
function renderToday(){
  if(!TD.on)return;const box=$("#todayBody");
  if(!D||!SER||!SER.temperature_2m){box.innerHTML=`<p class="tdnote">Cargando el pronóstico…</p>`;return}
  loadAQ();loadSmn();loadTide();loadNarrative();loadAi("changes");
  const HS=hrSeries();if(!HS){box.innerHTML=`<p class="tdnote">Cargando el pronóstico…</p>`;return}
  const i0=HS.i0,t0=HS.T[i0],fl0=HS.FL[i0],ds0=HS.times[i0].slice(0,10),days=dayStats();
  let wbMax=-1,wbI=-1,uvMax=-1,flMax=-1,flI=-1,tmax=-Infinity,tmin=Infinity;
  for(let i=0;i<HS.n;i++){
    if(HS.times[i].slice(0,10)!==ds0)continue;
    const t=HS.T[i];if(t>tmax)tmax=t;if(t<tmin)tmin=t;
    if(i<i0)continue;
    if(HS.WBG[i]>wbMax){wbMax=HS.WBG[i];wbI=i}if(HS.UV[i]>uvMax)uvMax=HS.UV[i];if(HS.FL[i]>flMax){flMax=HS.FL[i];flI=i}
  }
  for(const d of days){let mx=-Infinity,mn=Infinity,fm=-Infinity,c=0,rs=0;for(let i=0;i<HS.n;i++){if(HS.times[i].slice(0,10)!==d.ds)continue;c++;if(HS.PR[i]>0)rs+=HS.PR[i];if(HS.T[i]>mx)mx=HS.T[i];if(HS.T[i]<mn)mn=HS.T[i];if(HS.FL[i]>fm)fm=HS.FL[i]}if(c>=18&&mx>-Infinity){d.tmax=mx;d.tmin=mn;d.fmax=fm;d.rain=rs}else if(c>0&&!(d.rain>0))d.rain=rs}
  const d0={tmax:tmax>-Infinity?tmax:(days[0]||{}).tmax,tmin:tmin<Infinity?tmin:(days[0]||{}).tmin};
  const ws=HS.hasSW,hc=hiCat(flMax>-1?flMax:fl0),wc=wbgtCat(wbMax),uc=uvMax>=0?uvCat(uvMax):null;
  const stN=sunFor(ds0),eN=localEpoch(HS.times[i0].slice(0,13)),dayN=stN.polar?stN.polar==="día":eN>=stN.rise&&eN<stN.set;
  const wx0=tdWx(HS.CC[i0],HS.PR[i0],HS.CP[i0],dayN);
  const aq=TD.aq&&!TD.aq.err?TD.aq:null,aqv=aq?Math.round(aq.current.us_aqi):NaN,ac=aqCat(aqv);
  const st=sunFor(ds0),mp=moonPhase(Date.now());
  const sky=wx0?skyKey(wx0.icon,st.rise,st.set):"day-clear";
  const slug=slugOf(S.sel.name),useCity=SKY_CITIES.has(slug)&&!TD.skyFail[slug]&&!sky.startsWith("night")&&sky!=="storm";
  const pk=useCity?"c:"+slug:sky;
  loadSkyPhoto(pk,sky,slug);
  let sp=TD.skyPhoto[pk];
  if(useCity&&!(sp&&sp.url)){loadSkyPhoto(sky,sky,slug);const f=TD.skyPhoto[sky];if(f&&f.url)sp=f}
  paintSkyBg(sky,sp);
  TD.env={sky,pr:HS.PR[i0],pp:HS.PP?HS.PP[i0]:NaN,w:HS.W[i0],g:HS.G[i0],t:t0,wv:HS.hasWV?HS.WV[i0]:0};
  const gt=geoText(S.sel.geo,S.sel.name||(S.sel.geo&&(S.sel.geo.colonia||S.sel.geo.ciudad))||""),place=esc(S.sel.name||(S.sel.geo&&(S.sel.geo.colonia||S.sel.geo.ciudad))||`${S.sel.lat.toFixed(2)}, ${S.sel.lon.toFixed(2)}`);
  const chip=(lab,val,cat,col,sub,hh)=>`<div class="tdchip"${hh!=null?` data-hh="${hh}" role="button" tabindex="0" title="Ver en Próximas horas"`:""} style="--c:${col||"var(--line2)"}"><small>${lab}</small><b class="num">${val}</b><span>${cat||""}</span>${sub?`<em>${sub}</em>`:""}</div>`;
  let h=`<div class="tdhero"><div class="tdplace"><h2>${place}</h2><span class="tdbtns">${typeof sndBtn==="function"?sndBtn():""}<button type="button" class="ghost sm" id="tdChange">Cambiar lugar</button></span></div><div class="tdgeo"${gt?"":" hidden"}>${esc(gt)}</div>
  <div class="tdnow"><svg class="tdicon" aria-hidden="true"><use href="#${wx0?wx0.icon:"w-psun"}"/></svg><div class="tdtemp num">${fmt(t0)}<sup>°C</sup></div>
  <div class="tdmeta"><div class="num">${fmt(d0.tmax)}° <span>/ ${fmt(d0.tmin)}°</span></div><div>${esc(wx0?wx0.label:"")}</div><div>Sensación <b class="num">${fmt(fl0)}°</b></div></div></div><p class="tdupd">${PT&&PT.at?`Pronóstico del lugar consultado a las ${tdHM(PT.at)}`:D&&D.ts?`Datos del modelo de las ${tdHM(D.ts)}`:""} · ${esc(zoneLabel())}</p></div>`;
  h+=`<div class="tdchips">`+chip("Sensación máx.",`${fmt(flMax>-1?flMax:fl0)}°`,hc?hc.n:"Agradable",hc?hc.col:"var(--ok)",flI>=0?`${p2(tp(HS.times[flI]).h)} h`:"",flI>=0?p2(tp(HS.times[flI]).h):null)
    +chip("Al sol (WBGT)",wbMax>0?`${fmt(wbMax)}°`:"–",wc?wc.n:(wbMax>0?"Bajo":ws?"Sin sol el resto del día":"Sin datos"),wc?wc.col:"var(--ok)",(wbI>=0?`${p2(tp(HS.times[wbI]).h)} h`:"")+(wc&&wc.r?` · pausa ${wc.r} min/h`:""))
    +chip("Índice UV",uvMax>=0?fmt(uvMax):"–",uc?uc.n:(HS.hasUV?"Bajo":"Sin datos"),uc?uc.col:"var(--line2)","máximo hoy")
    +chip("Calidad del aire",aq?String(aqv):"–",ac?ac.n:(TD.aq&&TD.aq.err?"Sin datos":"Cargando…"),ac?ac.c:"var(--line2)","AQI de EE. UU.")+`</div>`;
  const C={};const tips=$("#tips");if(tips&&!tips.hidden&&tips.innerHTML.trim())C.tips=`<div class="tdcard tdtips${TD.tipsOpen?" open":""}">${tips.innerHTML}<button type="button" class="tdtipsbtn" id="tdTipsT" aria-expanded="${TD.tipsOpen}">${TD.tipsOpen?"Ocultar recomendaciones":"Ver recomendaciones"}</button></div>`;
  h+=tdWwCard();
  h+=tdCycloneCard();
  h+=tdRayCard();
  C.ai="";
  const nearMzt=Math.hypot((S.sel.lat-23.22)*111,(S.sel.lon+106.42)*102)<35;
  if(nearMzt&&TD.nar&&!TD.nar.err&&TD.nar.ts&&Date.now()-Date.parse(TD.nar.ts)<12*3600e3){const nt=TD.nar.ts?tdHM(Date.parse(TD.nar.ts)):"";C.ai+=`<div class="tdcard"><div class="tdh">Panorama de hoy</div><p class="narttl">${esc(TD.nar.title)}</p><p class="narbody">${esc(TD.nar.body)}</p><p class="tdnote">Redactado con IA a las ${nt}, ${agoStr(Date.parse(TD.nar.ts))}, a partir del pronóstico. No es un aviso oficial.</p></div>`}
  {const cv=TD.ai.changes&&TD.ai.changes.v,its=cv&&Array.isArray(cv.items)?cv.items:[],age=cv&&(cv.its||cv.ts)?Date.now()-Date.parse(cv.its||cv.ts):1e12;
   if(nearMzt&&its.length&&age<18*3600e3){const lead=aiFresh("changes",18);C.ai+=`<div class="tdcard"><div class="tdh">Cambios recientes</div>${lead?`<p class="narbody">${esc(lead.texto)}</p>`:""}<ul class="tdchg">${its.map(x=>`<li><b>${esc(x.title)}</b><span>${esc(x.msg)}</span></li>`).join("")}</ul><p class="tdnote">Eventos detectados en el pronóstico en las últimas 24 h${lead?"; el resumen lo redacta una IA":""}. No es un aviso oficial.</p></div>`}}
  C.hours=`<div class="tdcard tdwide"><div class="tdh">Próximas horas</div><div class="tdhours" tabindex="0" role="group" aria-label="Próximas horas; desplázate para ver más">`+tdHours()+`</div><div class="tdlegend"><span><i></i>Temperatura</span><span><i class="f"></i>Sensación</span><span><b class="ppk">%</b>Probabilidad de lluvia</span></div></div>`;
  C.days=`<div class="tdcard"><div class="tdh">Próximos días</div><div class="tddays">`+days.slice(0,10).map((d,k)=>{if(k===0&&!d.wx&&wx0)d.wx=wx0;const cf=fcConf(k);return`<div class="tdday"><span>${k===0?"Hoy":`${dowOf(d.o)} ${d.o.d}`}<i class="cf ${cf.c}" role="img" title="${cf.n}" aria-label="${cf.n}"></i></span>${d.wx?`<svg class="wicon"><title>${d.wx.label}</title><use href="#${d.wx.icon}"/></svg>`:"<span></span>"}<b class="num">${fmt(d.tmax)}° <small>${fmt(d.tmin)}°</small></b><span class="num rr${d.rain>=0.1?"":" nil"}">${d.rain>=0.1?`${fmt(d.rain,d.rain<10?1:0)}&nbsp;mm`:"–"}</span><span class="num fs${d.fmax>=32.8?" hot":""}">${Number.isFinite(d.fmax)?`sens.&nbsp;${fmt(d.fmax)}°`:"–"}</span></div>`}).join("")+`</div>${fcConfNote(days.length)}</div>`;
  C.smn=tdSmnCard();
  C.tide=tdTideCard();
  C.sta=typeof tdStaCard==="function"?tdStaCard():"";
  C.cam=typeof tdCamCard==="function"?tdCamCard():"";
  C.tip=tdTipCard();
  const g=HS.G[i0],dir=card(HS.DIR[i0]),dp=dewPoint(t0,HS.RH[i0]);
  const cell=(lab,val)=>`<div><dt>${lab}</dt><dd class="num">${val}</dd></div>`;
  if(BUILD.route||BUILD.demo)C.route=`<div class="tdcard tdroute"><div class="tdh">¿Vas a salir?</div><p class="narbody">Revisa el clima en tu camino: de tu casa al trabajo, a otra ciudad o con paradas. Te dice lluvia, viento y tormentas a la hora en que pasarás por cada tramo, y puedes guardar el trayecto para que te avise.</p><button type="button" class="ghost sm" id="tdRoute">Clima en mi camino</button></div>`;
  C.act=actHtml();
  C.det=`<div class="tdcard"><div class="tdh">Detalle de ahora</div><dl class="tdgrid">`
    +cell("Viento",`${spd(HS.W[i0])} ${U().l} del ${dir}`)+cell("Ráfagas",`${spd(g)} ${U().l}`)+cell("Humedad",`${fmt(HS.RH[i0])} %`)+cell("Punto de rocío",`${fmt(dp)} °C`)
    +cell("Presión",`${fmt(HS.P[i0])} hPa`)+cell("Nubes",`${fmt(HS.CC[i0])} %`)
    +(HS.hasSW?cell("Radiación solar",`${fmt(HS.SW[i0])} W/m²`):"")
    +(HS.hasWV?cell("Oleaje",`${fmt(HS.WV[i0],1)} m`):"")+`</dl></div>`;
  if(aq){const pm=aq.current;C.aq=`<div class="tdcard"><div class="tdh">Calidad del aire</div><div class="tdaq"><b class="num" style="color:${ac?ac.c:"inherit"}">${aqv}</b><span>${ac?ac.n:""}</span></div><dl class="tdgrid">`
    +cell("PM2.5",`${fmt(pm.pm2_5,1)} µg/m³`)+cell("PM10",`${fmt(pm.pm10,1)} µg/m³`)+cell("Ozono",`${fmt(pm.ozone)} µg/m³`)+`</dl><p class="tdnote">${esc(aq.src||"")}: modelo CAMS global de ~45 km, no una estación de medición. Escala AQI de la EPA: 0–50 buena, 51–100 moderada, 101–150 dañina para grupos sensibles, 151–200 dañina, 201–300 muy dañina, más de 300 peligrosa.</p></div>`}
  const dl=st.rise&&st.set?Math.round((st.set-st.rise)/60000):null;
  C.sky=`<div class="tdcard tdsky"><div class="tdh">Sol y luna</div><div class="tdsun"><div><small>Amanecer</small><b class="num">${st.rise?tdHM(st.rise):"–"}</b></div><div><small>Horas de luz</small><b class="num">${dl!=null?`${Math.floor(dl/60)} h ${p2(dl%60)} min`:"–"}</b></div><div><small>Atardecer</small><b class="num">${st.set?tdHM(st.set):"–"}</b></div><div><small>Luna</small><b>${mp.name}</b><span class="num">${Math.round(mp.ill*100)} %</span></div></div></div>`;
  const nhcBase="https://www.nhc.noaa.gov",smn="https://smn.conagua.gob.mx",conagua="https://www.conagua.gob.mx";
  const activeStorms=BUILD.storms&&STORMS.storms&&STORMS.storms.filter(s=>s.source==="nhc");
  const stormLinks=activeStorms&&activeStorms.length?activeStorms.map(s=>`<a href="${s.advisory_url||nhcBase+"/cyclones/"}" target="_blank" rel="noopener" class="tdrep-link storm"><b>${CLASS_ES[s.class]||s.class} ${esc(s.name)}</b><small>Aviso #${String(s.adv||"").replace(/^0+/,"")} · ${ssOf(s.wind)[2]}${Date.parse(s.updated)?` · ${agoStr(Date.parse(s.updated))}`:""}</small></a>`).join(""):"";
  C.reps=`<div class="tdcard tdreps"><div class="tdh">Reportes oficiales</div><div class="tdrep-grid">
    ${stormLinks?`<div class="tdrep-sub">Ciclones activos</div>${stormLinks}${activeStorms.map(nhcBox).join("")}`:""}
<details class="tdrep-more"${stormLinks?"":" open"}><summary>Fuentes oficiales</summary><div class="tdrep-grid">
    <a href="${nhcBase}" target="_blank" rel="noopener" class="tdrep-link"><b>National Hurricane Center</b><small>NOAA · ciclones Pacífico y Atlántico</small></a>
    <a href="${smn}/es/pronosticos/avisos/aviso-de-ciclon-tropical-en-el-oceano-pacifico" target="_blank" rel="noopener" class="tdrep-link"><b>Aviso de ciclón SMN</b><small>Pacífico mexicano</small></a>
    <a href="${smn}/es/pronosticos/avisos/aviso-de-ciclon-tropical-en-el-oceano-atlantico" target="_blank" rel="noopener" class="tdrep-link"><b>Aviso de ciclón SMN</b><small>Atlántico / Golfo de México</small></a>
    <a href="${smn}/es/pronosticos/maritimos-y-costeros/pronostico-maritimo" target="_blank" rel="noopener" class="tdrep-link"><b>Pronóstico marítimo SMN</b><small>Costas de México</small></a>
    <a href="${conagua}/Noticias/Avisos/AvisosHidrologicos.aspx" target="_blank" rel="noopener" class="tdrep-link"><b>Avisos hidrológicos</b><small>CONAGUA · lluvias y ríos</small></a>
    <a href="${nhcBase}/gtwo/" target="_blank" rel="noopener" class="tdrep-link"><b>Perspectiva de formación</b><small>NHC · próximos 7 días</small></a>
  </div></details></div><p class="tdnote">Son avisos oficiales de organismos gubernamentales. Ventus no los elabora ni los certifica.</p></div>`;
  for(const k of tdOrder())if(!TDO.off.includes(k)&&C[k])h+=C[k].replace(/^<div class="tdcard/,`<div data-tdk="${k}" class="tdcard`);
  h+=`<div class="tdfoot"><button type="button" id="tdMap">Ver en el mapa</button><button type="button" class="ghost sm" id="tdOrd">Ordenar tarjetas</button><button type="button" class="ghost sm" id="tdRoute">Clima en ruta</button></div><p class="tdnote">Pronóstico del punto con el mejor modelo de Open-Meteo, en ${esc(zoneLabel())}. Sensación térmica a la sombra (índice de calor del NWS); WBGT al sol (método del NWS). No es aviso oficial.</p>`;
  if(typeof MINI!=="undefined"&&MINI)h+=miniFoot();
  box.innerHTML=h;
  if(typeof sndSync==="function")sndSync();
  try{const lv=$('#tdlive'),tx=`${S.sel.name||'Punto elegido'}: ${fmt(t0)}°, ${wx0?wx0.label:''}, sensación ${fmt(fl0)}°`;if(lv&&tx!==TD.live){TD.live=tx;lv.textContent=tx}}catch(e){}
}
function setToday(on){
  TD.on=on;S.view=on?"today":"map";savePrefs();$("#app").classList.toggle("todayon",on);$("#today").hidden=!on;if(!on){fxStop();FX.k="";FX.ps=[];FX.bolt=null;{const c=$("#tdfx");if(c){c.width=1;c.height=1}}if(typeof sndStop==="function")sndStop()}$("#todayBtn").setAttribute("aria-pressed",on);{const b=$("#todayBtn");b.querySelector(".tdl").textContent=on?"Mapa":"Hoy";b.querySelector("use").setAttribute("href",on?"#i-map":"#i-today");b.title=on?"Volver al mapa (H)":"Vista Hoy (H)";b.setAttribute("aria-label",on?"Volver al mapa":"Vista Hoy")}
  if(on){closeMenu();if(RT.on)rtClose();$("#today").scrollTop=0;tdFresh();if(typeof tipNext==="function")tipNext(false);renderToday()}
  positionFab();
}
function tdFresh(){
  if(typeof maybeRefresh==="function")maybeRefresh();
  if(BUILD.point&&D&&D.live&&SER&&(!PT||Date.now()-(PT.at||0)>30*60e3)){PCACHE.delete(pointKey());loadPoint()}
}
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&TD.on){tdFresh();renderToday()}});
$("#todayBtn").onclick=()=>setToday(!TD.on);
$("#mToday").onclick=()=>setToday(true);
$("#today").addEventListener("click",e=>{
  if(e.target.closest("#tdMap")){setToday(false);return}
  if(e.target.closest("#tdOrd")){openTdOrd();return}
  if(e.target.closest("#tdRoute")){setToday(false);rtOpen();return}
  if(e.target.closest("#tdChange")){TD.back=true;setToday(false);qIn.focus();return}
  if(e.target.closest("#tdTipsT")){TD.tipsOpen=!TD.tipsOpen;renderToday();return}
  const ch=e.target.closest(".tdchip[data-hh]");
  if(ch){const c=$(`.tdhr[data-h="${ch.dataset.hh}"]`);if(c){c.scrollIntoView({behavior:reduceMotion?"auto":"smooth",inline:"center",block:"nearest"});c.classList.add("flash");setTimeout(()=>c.classList.remove("flash"),1800)}}
});
$("#today").addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches(".tdchip[data-hh]")){e.preventDefault();e.target.click()}});
