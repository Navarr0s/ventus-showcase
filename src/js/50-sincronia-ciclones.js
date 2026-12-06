/* ---------- modelo frente al pronóstico oficial del NHC ---------- */
const MT={v:null,at:0,busy:false};
const MT_COL="#38c6ff",MT_COL_L="#0a78b5";
async function loadStormTracks(){
  if(!BUILD.stracks||MT.busy||Date.now()-MT.at<5*60e3)return;MT.busy=true;
  try{const r=await fetch(BUILD.stracks,{cache:"no-cache"});if(r.ok){MT.v=await r.json();MT.at=Date.now()}}catch(e){}
  finally{MT.busy=false;if(S.cyclones){drawTop();renderCyclones()}}
}
function mtPts(st,model){const r=MT.v&&MT.v.storms&&MT.v.storms[st.id];const m=r&&r[model||(D&&D.model)||"gfs"];return m&&m.pts&&m.pts.length?m:null}
function mtAt(pts,t){const s=t/1000;if(!pts.length||s<pts[0][0]-5400||s>pts[pts.length-1][0]+5400)return null;
  if(s<=pts[0][0])return{lat:pts[0][1],lon:pts[0][2],p:pts[0][3]};if(s>=pts[pts.length-1][0]){const q=pts[pts.length-1];return{lat:q[1],lon:q[2],p:q[3]}}
  for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];if(s>=a[0]&&s<=b[0]){const f=(s-a[0])/(b[0]-a[0]||1);return{lat:a[1]+(b[1]-a[1])*f,lon:a[2]+(b[2]-a[2])*f,p:a[3]+(b[3]-a[3])*f}}}
  return null}
function offAvg(m,from,to){const v=m.pts.filter(p=>p[0]*1000>=from&&p[0]*1000<=to&&p[4]!=null).map(p=>p[4]);return v.length?v.reduce((a,b)=>a+b,0)/v.length:NaN}
function officialAt(st,t){if(Math.abs(t-Date.now())<=2*3600e3&&st.lat!=null)return{lat:st.lat,lon:st.lon};return stormAt(st,t)}
function drawModelTrack(c,st,tnow){
  if(!D||D.src!=="gfs")return;const m=mtPts(st);if(!m)return;
  const cl=isLight()?MT_COL_L:MT_COL,halo=col("--halo"),pts=m.pts;
  c.save();c.lineJoin="round";c.lineCap="round";
  c.beginPath();pts.forEach((p,i)=>{const x=lx(p[2]),y=ly(p[1]);i?c.lineTo(x,y):c.moveTo(x,y)});
  c.setLineDash([2,5]);c.strokeStyle=halo;c.lineWidth=4;c.stroke();c.strokeStyle=cl;c.lineWidth=2;c.stroke();c.setLineDash([]);
  {const e=mtEnd(st,m);if(e){const x=lx(e[2]),y=ly(e[1]);c.beginPath();c.moveTo(x-5,y-5);c.lineTo(x+5,y+5);c.moveTo(x+5,y-5);c.lineTo(x-5,y+5);c.strokeStyle=halo;c.lineWidth=4;c.stroke();c.strokeStyle=cl;c.lineWidth=2;c.stroke();
    if(V.k>=25){c.font=`600 10.5px ${col("--f-ui")}`;c.textAlign="left";c.textBaseline="middle";c.lineWidth=3;c.strokeStyle=halo;const t=`Fin del centro en ${D.model==="ecmwf"?"ECMWF":"GFS"} · ${mtWhen(e[0])}`;c.strokeText(t,x+9,y);c.fillStyle=cl;c.fillText(t,x+9,y)}}}
  const mp=mtAt(pts,tnow),op=officialAt(st,tnow);
  if(mp){const x=lx(mp.lon),y=ly(mp.lat);
    if(op){const d=kmBetween(mp.lat,mp.lon,op.lat,op.lon);if(d>=25){const ox=lx(op.lon),oy=ly(op.lat);c.beginPath();c.moveTo(ox,oy);c.lineTo(x,y);c.setLineDash([4,4]);c.strokeStyle=cl;c.lineWidth=1.6;c.stroke();c.setLineDash([]);
      const t=`${Math.round(d)} km`,mx=(ox+x)/2,my=(oy+y)/2;c.font=`700 11px ${col("--f-num")}`;c.textAlign="center";c.textBaseline="middle";c.lineWidth=3.5;c.strokeStyle=halo;c.strokeText(t,mx+14,my);c.fillStyle=cl;c.fillText(t,mx+14,my)}}
    c.beginPath();c.moveTo(x,y-9);c.lineTo(x+9,y);c.lineTo(x,y+9);c.lineTo(x-9,y);c.closePath();c.fillStyle=halo;c.fill();c.lineWidth=2.5;c.strokeStyle=cl;c.stroke();
    c.beginPath();c.arc(x,y,2.6,0,7);c.fillStyle=cl;c.fill();
    c.font=`600 10.5px ${col("--f-ui")}`;c.textAlign="left";c.textBaseline="middle";c.lineWidth=3;c.strokeStyle=halo;const lab=`Centro en ${D.model==="ecmwf"?"ECMWF":"GFS"} · ${Math.round(mp.p)} hPa`;c.strokeText(lab,x+12,y+12);c.fillStyle=cl;c.fillText(lab,x+12,y+12)}
  c.restore();
}
const mtWhen=s=>new Date(s*1000).toLocaleString("es-MX",{timeZone:TZ,weekday:"short",day:"numeric",hour:"2-digit",hourCycle:"h23"}).replace(".","")+" h";
function mtEnd(st,m){const tr=(st.track||[]).filter(p=>p.t),lastOff=tr.length?Date.parse(tr[tr.length-1].t.replace("Z",":00Z"))/1000:0,last=m.pts[m.pts.length-1];return last&&lastOff>last[0]+6*3600?last:null}
function stormSyncHtml(st){
  if(!D||D.src!=="gfs"||st.source!=="nhc")return"";const cur=D.model==="ecmwf"?"ecmwf":"gfs",oth=cur==="gfs"?"ecmwf":"gfs",nm={gfs:"GFS",ecmwf:"ECMWF"};
  const a=mtPts(st,cur),b=mtPts(st,oth);if(!a)return"";
  const now=Date.now(),mp=mtAt(a.pts,now),op=officialAt(st,now);
  const dNow=mp&&op?Math.round(kmBetween(mp.lat,mp.lon,op.lat,op.lon)):null;
  const ea=offAvg(a,now,now+24*3600e3),eb=b?offAvg(b,now,now+24*3600e3):NaN;
  let h=`<p class="cynote cysync"><b>Mapa contra pronóstico oficial.</b> `;
  h+=dNow!=null?`Ahora, ${nm[cur]} pone el centro a <b class="num">${dNow} km</b> de donde lo espera el NHC (rombo azul y línea punteada). `:`${nm[cur]} no muestra un centro claro en este momento. `;
  if(ea===ea)h+=`En las próximas 24 h se separa en promedio ${Math.round(ea)} km${eb===eb?`; ${nm[oth]}, ${Math.round(eb)} km`:""}. `;
  {const ends=[[cur,a],[oth,b]].filter(([,m])=>m).map(([k,m])=>{const e=mtEnd(st,m);return e?`${nm[k]} deja de mostrar un centro claro el ${mtWhen(e[0])}`:""}).filter(Boolean);
   if(ends.length)h+=`${ends.join("; ")} (en el modelo el ciclón se debilita o se deshace, normalmente al entrar a tierra), por eso su línea azul termina antes que la oficial. `}
  h+=`Los colores del mapa son del modelo; la posición y la trayectoria oficiales son las del NHC.`;
  if(eb===eb&&ea===ea&&eb+25<ea)h+=` <button type="button" class="hintbtn" data-swmodel="${oth}">Ver ${nm[oth]}, más cercano al NHC</button>`;
  return h+`</p>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-swmodel]");if(!b)return;if(typeof setModel==="function")setModel(b.dataset.swmodel)});
