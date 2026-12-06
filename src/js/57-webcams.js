/* ---------- webcams en vivo (YouTube, modo de privacidad mejorada) ---------- */
const CAMS={v:null,at:0,busy:false,hit:[]};
async function loadCams(force){
  if(!BUILD.cams||CAMS.busy||(!force&&CAMS.v&&Date.now()-CAMS.at<1800e3))return;CAMS.busy=true;
  try{const r=await fetch(BUILD.cams,{cache:"no-cache"});if(r.ok){const j=await r.json();if(j&&Array.isArray(j.cams)){CAMS.v=j;CAMS.at=Date.now()}}}catch(e){}
  finally{CAMS.busy=false;if(S.cams)drawTop();if(typeof TD!=="undefined"&&TD.on)renderToday()}
}
const camList=()=>CAMS.v?CAMS.v.cams.filter(c=>c.ok):[];
function drawCams(c){
  CAMS.hit=[];if(!CAMS.v){loadCams();return}
  const halo=col("--halo"),acc=col("--accent")||"#ffb547",ink=col("--accent-ink")||"#1d1405",showT=V.k>=90,G=[];
  for(const cam of camList()){
    const x=lx(cam.lo),y=ly(cam.la);if(x<-12||y<-12||x>W+12||y>H+12)continue;
    const g=G.find(g=>Math.hypot(g.x-x,g.y-y)<26);if(g){g.cams.push(cam)}else G.push({x,y,cams:[cam]});
  }
  c.save();c.font=`600 11px ${col("--f-ui")||"sans-serif"}`;c.textBaseline="middle";
  for(const g of G){
    const{x,y}=g,n=g.cams.length;CAMS.hit.push([x,y,n>1?g:g.cams[0]]);
    c.beginPath();c.arc(x,y,11,0,7);c.fillStyle=halo;c.fill();c.lineWidth=2;c.strokeStyle=acc;c.stroke();
    c.fillStyle=acc;c.beginPath();c.roundRect?c.roundRect(x-6,y-4,8,8,2):c.rect(x-6,y-4,8,8);c.fill();
    c.beginPath();c.moveTo(x+2,y-1);c.lineTo(x+6,y-3.5);c.lineTo(x+6,y+3.5);c.lineTo(x+2,y+1);c.closePath();c.fill();
    if(n>1){c.beginPath();c.arc(x+10,y-9,7.5,0,7);c.fillStyle=acc;c.fill();c.lineWidth=1.5;c.strokeStyle=halo;c.stroke();c.fillStyle=ink;c.textAlign="center";c.font=`700 9.5px ${col("--f-ui")||"sans-serif"}`;c.fillText(n>9?"9+":String(n),x+10,y-8.5);c.font=`600 11px ${col("--f-ui")||"sans-serif"}`;c.textAlign="start"}
    else if(showT){const t=g.cams[0].n;c.textAlign="center";c.lineWidth=3;c.strokeStyle=halo;c.strokeText(t,x,y+20);c.fillStyle=col("--fg");c.fillText(t,x,y+20);c.textAlign="start"}
  }
  c.restore();
}
function camHit(x,y){if(!S.cams)return null;let best=null,bd=hitR(16);for(const[hx,hy,cam]of CAMS.hit){const d=Math.hypot(hx-x,hy-y);if(d<bd){bd=d;best=cam}}return best?{c:best,d:bd}:null}
function openCam(cam){
  if(cam&&cam.page&&/^https:\/\//.test(cam.page)){window.open(cam.page,"_blank","noopener");return}
  if(!cam||!/^[\w-]{11}$/.test(cam.v))return;closeMenu();if(typeof hideObsCard==="function")hideObsCard();
  $("#camTitle").textContent=cam.n;
  camFrame(cam,0);
  $("#camNote").innerHTML=`Transmisión en vivo de ${esc(cam.ch||"un tercero")} en YouTube. Ventus no controla la cámara; puede estar caída o mostrar una toma grabada.`;
  $("#camAlt").onclick=()=>camFrame(cam,1);
  $("#camYt").href=`https://www.youtube.com/watch?v=${cam.v}`;
  const d=$("#camDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal();
}
const CAM_HOST=["https://www.youtube-nocookie.com","https://www.youtube.com"];
function camFrame(cam,k){
  $("#camWrap").innerHTML=`<iframe src="${CAM_HOST[k]}/embed/${cam.v}?autoplay=1&mute=1&playsinline=1&rel=0" title="Webcam en vivo: ${esc(cam.n)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  $("#camAlt").hidden=k===1;$("#camHint").hidden=k===1;
}
function closeCam(){const d=$("#camDlg");$("#camWrap").innerHTML="";if(d.open)d.close()}
$("#camClose").onclick=closeCam;$("#camDlg").addEventListener("close",()=>{$("#camWrap").innerHTML=""});
function setCams(on){S.cams=on;savePrefs();$("#mCams").setAttribute("aria-checked",on);if(on){if(!BUILD.cams)toast("Las webcams solo están en la versión instalada.");else{loadCams(true);toast("Webcams en vivo: toca un ícono de cámara para ver la transmisión.",3800)}}drawTop()}
$("#mCams").onclick=()=>setCams(!S.cams);$("#mCams").setAttribute("aria-checked",S.cams);
function camNear(lat,lon,km){let best=null;for(const cam of camList()){const d=Math.hypot((cam.la-lat)*111.2,(cam.lo-lon)*111.2*Math.cos(lat*D2R));if(d<=(km||80)&&(!best||d<best.d))best={cam,d}}return best}
function tdCamCard(){
  if(!S.sel)return"";if(!CAMS.v){loadCams();return""}
  const n=camNear(S.sel.lat,S.sel.lon,80);if(!n)return"";const cam=n.cam;
  if(cam.page)return`<div class="tdcard tdcam"><div class="tdh">Webcams en vivo</div><p class="narbody"><b>${esc(cam.n)}</b>${n.d>=1?` · a ${fmt(n.d)} km`:""}</p><p class="tdnote">Transmisiones de ${esc(cam.ch||"un tercero")} en su sitio. A veces están fuera de línea.</p><a class="tdcamlink" href="${esc(cam.page)}" target="_blank" rel="noopener">Ver cámaras ↗</a></div>`;
  return`<div class="tdcard tdcam"><div class="tdh">Webcam en vivo</div><button type="button" class="tdcamb" data-cam="${esc(cam.id)}" aria-label="Ver en vivo: ${esc(cam.n)}"><img src="https://i.ytimg.com/vi/${cam.v}/hqdefault.jpg" alt="" loading="lazy" referrerpolicy="no-referrer"><span class="tdcamplay" aria-hidden="true">▶</span></button><p class="narbody"><b>${esc(cam.n)}</b>${n.d>=1?` · a ${fmt(n.d)} km`:""}</p><p class="tdnote">Transmisión de ${esc(cam.ch||"un tercero")} en YouTube. Mira el cielo y el mar en este momento.</p></div>`;
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-cam]");if(!b||!CAMS.v)return;const cam=CAMS.v.cams.find(c=>c.id===b.dataset.cam);if(cam)openCam(cam)});
if(BUILD.cams)setTimeout(()=>loadCams(),2500);
