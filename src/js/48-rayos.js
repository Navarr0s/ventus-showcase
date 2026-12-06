/* ---------- rayos observados (GOES GLM) ---------- */
const RAY={v:null,at:0,busy:false};
async function loadRayos(force){
  if(!BUILD.rayos||RAY.busy||(!force&&RAY.v&&Date.now()-RAY.at<55e3))return;RAY.busy=true;
  try{const r=await fetch(BUILD.rayos,{cache:"no-cache"});if(!r.ok)throw new Error("HTTP "+r.status);const j=await r.json();if(j&&Array.isArray(j.f)){const prev=RAY.v;RAY.v=j;RAY.at=Date.now();rayPulse(prev)}}
  catch(e){console.warn("Ventus: rayos",e)}
  finally{RAY.busy=false;if(S.rayos)drawTop();renderRayNear();if(typeof renderTips==="function"&&D)renderTips();if(typeof TD!=="undefined"&&TD.on)renderToday()}
}
function rayPulse(prev){
  if(!S.rayos||reduceMotion||!prev||document.visibilityState!=="visible")return;
  const lag=Date.now()/1000-RAY.v.last,seen=new Set(prev.f.map(f=>f[0]+","+f[1]));
  const pts=RAY.v.f.filter(f=>lag+f[2]<=180&&!seen.has(f[0]+","+f[1])).slice(-60);if(!pts.length)return;
  const dur=1400,t0=performance.now();RAY.fx={pts,end:t0+dur,dur};
  const step=()=>{drawTop();if(performance.now()<RAY.fx.end)requestAnimationFrame(step);else{RAY.fx=null;drawTop()}};requestAnimationFrame(step);
}
function rayLag(){const v=RAY.v;return v?Date.now()/1000-v.last:Infinity}
function rayFresh(){return RAY.v&&rayLag()<15*60}
function rayAge(f){return rayLag()+f[2]}
const RAY_COL=[[300,"#fff3a6",3.2],[900,"#ffb547",2.6],[1800,"#ff6b5a",2.2]],RAY_COL_L=[[300,"#d9a400",3.2],[900,"#e06d00",2.6],[1800,"#cf2f22",2.2]];
function drawRayos(c){
  if(!RAY.v||!rayFresh())return;
  const halo=col("--halo"),k=V.k,sz=k<8?.75:k<30?1:k<120?1.25:1.5;
  c.save();c.lineCap="round";
  const P=typeof isLight==="function"&&isLight()?RAY_COL_L:RAY_COL,now=performance.now();
  const bolt=(x,y,s)=>{c.moveTo(x+1.2*s,y-4*s);c.lineTo(x-1.6*s,y+.4*s);c.lineTo(x+.3*s,y+.4*s);c.lineTo(x-1.2*s,y+4*s);c.lineTo(x+1.8*s,y-.8*s);c.lineTo(x-.1*s,y-.8*s);c.closePath()};
  for(let b=P.length-1;b>=0;b--){
    const[amax,cl,r0]=P[b],amin=b?P[b-1][0]:-1,s=r0*sz*.62;
    c.beginPath();
    for(const f of RAY.v.f){const a=rayAge(f);if(a<=amin||a>amax)continue;const x=lx(f[1]),y=ly(f[0]);if(x<-8||y<-8||x>W+8||y>H+8)continue;bolt(x,y,s)}
    c.lineJoin="round";c.strokeStyle=halo;c.lineWidth=2.4*sz;c.stroke();c.fillStyle=cl;c.fill();
  }
  if(RAY.fx&&now<RAY.fx.end){const p=1-(RAY.fx.end-now)/RAY.fx.dur;c.lineWidth=2;
    for(const f of RAY.fx.pts){const x=lx(f[1]),y=ly(f[0]);if(x<-30||y<-30||x>W+30||y>H+30)continue;c.beginPath();c.arc(x,y,4+p*22*sz,0,7);c.strokeStyle=`rgba(255,243,166,${(1-p)*.9})`;c.stroke()}}
  c.restore();
}
function rayNear(lat,lon){
  const v=RAY.v;if(!v||!rayFresh())return null;
  const cl=Math.cos(lat*D2R);let n15=0,n40=0,best=null;
  for(const f of v.f){const dy=(f[0]-lat)*111.2,dx=(f[1]-lon)*111.2*cl;if(Math.abs(dy)>45||Math.abs(dx)>45)continue;const d=Math.hypot(dx,dy);if(d>40)continue;
    n40++;if(d<=15)n15++;const a=rayAge(f);if(!best||a<best.a||(Math.abs(a-best.a)<60&&d<best.d))best={d,a}}
  return n40?{n15,n40,d:best.d,a:best.a}:{n15:0,n40:0};
}
function rayMsg(r){
  const mins=Math.max(1,Math.round(r.a/60)),km=Math.max(1,Math.round(r.d));
  const lvl=r.n15&&r.a<=900?"crit":"warn";
  return{lvl,title:r.n15&&r.a<=900?"Rayos muy cerca":"Rayos en la zona",
    body:`${r.n40} ${r.n40===1?"rayo":"rayos"} a menos de 40 km en los últimos ${Math.round(RAY.v.win/60)} min. El más reciente, a ${km} km, hace ${mins} min.`,
    tip:"Si oyes truenos estás al alcance de un rayo: entra a un edificio o a un vehículo con techo de metal, sal del agua y aléjate de árboles aislados. Espera 30 min después del último trueno."};
}
function renderRayNear(){
  const el=$("#rayNear");if(!el)return;
  const r=S.sel?rayNear(S.sel.lat,S.sel.lon):null;
  if(!r||!r.n40){el.hidden=true;el.innerHTML="";return}
  const m=rayMsg(r);el.hidden=false;el.className="raynear "+m.lvl;
  el.innerHTML=`<svg class="i" aria-hidden="true"><use href="#i-bolt"/></svg><div><b>${m.title}</b><p>${m.body}</p><p class="raytip">${m.tip}</p><p class="raysrc">Detectados por el satélite ${esc(RAY.v.src)}, ${agoStr(RAY.v.last*1000)}. Puede no registrar algunos rayos débiles.</p></div>`;
}
function tdRayCard(){
  const r=S.sel?rayNear(S.sel.lat,S.sel.lon):null;if(!r||!r.n40)return"";const m=rayMsg(r);
  return`<div class="tdcard tdray ${m.lvl}"><div class="tdh">${m.title}</div><p class="narbody">${m.body}</p><p class="narbody">${m.tip}</p><p class="tdnote">Satélite ${esc(RAY.v.src)} (NOAA), actualizado ${agoStr(RAY.v.last*1000)}.</p></div>`;
}
function setRayos(on){
  S.rayos=on;savePrefs();$("#mRayos").setAttribute("aria-checked",on);
  if(on){if(!BUILD.rayos)toast("Los rayos solo están en la versión instalada.");else{loadRayos(true);toast("Rayos detectados por satélite en los últimos 30 min: amarillo, menos de 5 min; naranja, menos de 15; rojo, hasta 30.",4800)}}
  drawTop();
}
$("#mRayos").onclick=()=>setRayos(!S.rayos);
$("#mRayos").setAttribute("aria-checked",S.rayos);
setInterval(()=>{if(document.visibilityState!=="visible"||!BUILD.rayos)return;
  const near=(()=>{try{const r=rayNear(S.sel.lat,S.sel.lon);return!!(r&&r.n40)}catch(e){return false}})();
  if(S.rayos||near||Date.now()-RAY.at>=115e3)loadRayos()},60e3);
if(BUILD.rayos)setTimeout(()=>loadRayos(true),1500);
