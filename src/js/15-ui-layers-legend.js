/* ---------- UI: layers, legend ---------- */
const layersOn=()=>LAYERS.filter(l=>l.id===S.layer||!S.off.includes(l.id));
const LAYER_PIN=["temp","hi","rain","wind","waves"];
const LAYER_SHORT={temp:"Temp.",hi:"Calor",rain:"Lluvia",wind:"Viento",gust:"Ráfagas",r24:"Lluvia 24 h",cape:"Tormentas",cloud:"Nubes",rh:"Humedad",pres:"Presión",gmax:"Ráf. máx.",r72:"Lluvia 72 h",vis:"Visib.",waves:"Mar",sst:"Temp. mar",swell:"M. fondo",sat:"Satélite"};
const pinMode=()=>isStrip()&&(S.profile||"intermedio")!=="avanzado";
function buildLayers(){
  const nav=$("#layers");let g="";nav.innerHTML="";
  const pin=pinMode();nav.classList.toggle("pin",pin);nav.dataset.built=pin?"pin":"all";
  if(pin){
    const on=layersOn();let ids=LAYER_PIN.filter(id=>on.some(l=>l.id===id));
    if(!ids.includes(S.layer)){ids=ids.slice(0,LAYER_PIN.length-1);ids.push(S.layer)}
    ids.forEach(id=>{
      const L=LAYERS.find(l=>l.id===id);if(!L)return;
      const b=document.createElement("button");b.type="button";b.dataset.id=L.id;
      b.innerHTML=`<i style="background:${L.css}"></i><span>${esc(LAYER_SHORT[L.id]||L.name)}</span>`;
      b.setAttribute("aria-label",L.name);b.setAttribute("aria-pressed",L.id===S.layer);b.onclick=()=>setLayer(L.id);nav.appendChild(b);
    });
    const m=document.createElement("button");m.type="button";m.id="layersMore";m.setAttribute("aria-haspopup","dialog");
    m.innerHTML='<i></i><span>Más</span>';m.setAttribute("aria-label","Más capas del mapa");m.onclick=openLayersSheet;nav.appendChild(m);
    buildLayersSheet();return;
  }
  layersOn().forEach((L,idx)=>{
    if(L.g!==g){g=L.g;const d=document.createElement("div");d.className="grp";d.textContent=g;nav.appendChild(d)}
    const b=document.createElement("button");b.dataset.id=L.id;
    b.innerHTML=`<i style="background:${L.css}"></i><span>${esc(L.name)}</span><kbd>${L.sat?"S":idx<10?(idx+1)%10:""}</kbd>`;
    b.setAttribute("aria-pressed",L.id===S.layer);b.onclick=()=>{setLayer(L.id);if(!isStrip())closeLayersPanel()};nav.appendChild(b);
  });
}
function buildLayersSheet(){
  const box=$("#layersSheetBody");if(!box)return;let g="",h="";
  layersOn().forEach(L=>{
    if(L.g!==g){g=L.g;h+=`<h3 class="lsg">${esc(g)}</h3>`}
    h+=`<button type="button" data-id="${L.id}" aria-pressed="${L.id===S.layer}"><i style="background:${L.css}"></i><span>${esc(L.name)}</span></button>`;
  });
  box.innerHTML=h;
}
function openLayersSheet(){const d=$("#layersSheet");if(!d)return;buildLayersSheet();if(typeof d.showModal==="function"&&!d.open)d.showModal();const b=$("#layersSheetBody");if(b)b.scrollTop=0}
(function(){
  const d=$("#layersSheet");if(!d)return;
  $("#layersSheetBody").addEventListener("click",e=>{const b=e.target.closest("button[data-id]");if(!b)return;setLayer(b.dataset.id);if(S.layer===b.dataset.id)d.close()});
  $("#layersSheetX").onclick=()=>d.close();
  d.addEventListener("click",e=>{if(e.target===d)d.close()});
})();
addEventListener("resize",()=>{const n=$("#layers");if(n&&(n.dataset.built==="pin")!==pinMode())buildLayers()});
function setLayer(id){
  if(!LAYERS.some(l=>l.id===id))return;
  const L=LAYERS.find(l=>l.id===id);
  if(L.marine&&D&&!D.marine){toast("Sin datos de oleaje en esta actualización.");return}
  if(!L.sat)S.prevLayer=id;else SAT.load();
  if(S.layer==="sat"&&!L.sat)SAT.stop();
  if(id==="cape")capeHint();
  S.layer=id;savePrefs();if(pinMode())buildLayers();syncLayerUI();drawOverlay();writeHash();schedulePrefetch();
  if(D&&D.model==="ecmwf"&&(L.v==="vis_km"||L.v==="swell_wave_height"))toast(`${L.name}: ECMWF no publica esta variable en sus datos abiertos. Cambia a GFS para verla.`,4500);
  const b=$(`#layers button[data-id="${id}"]`);if(b&&isStrip())b.scrollIntoView({inline:"center",block:"nearest",behavior:reduceMotion?"auto":"smooth"});
}
function updateLayersFab(){
  const fab=$("#layersFab");if(!fab)return;
  fab.hidden=isStrip();
  if(fab.hidden)return;
  const L=layer();
  const dot=$("#layersFabDot");if(dot)dot.style.background=L.css;
  const nm=$("#layersFabName");if(nm)nm.textContent=L.name;
}
function positionLayers(){
  const nav=$("#layers"),side=$("#mapside");if(!nav||!side)return;
  // New desktop layout: overlay panel instead of permanent sidebar
  $("#app").classList.remove("side");
  updateLayersFab();
  if(isStrip()){nav.style.top="";nav.style.maxHeight="";nav.style.transform="";return}
  // Desktop: compute position for the overlay panel
  const bn=$("#banner"),br=$(".brand"),tb=$("#timebar");
  let top=(br?br.getBoundingClientRect().bottom:70)+12;
  if(bn&&!bn.hidden&&bn.offsetParent)top=Math.max(top,bn.getBoundingClientRect().bottom+12);
  const lg=$("#legend");
  let bottom=(tb&&tb.offsetParent?tb.getBoundingClientRect().top:H-90)-12;
  if(lg&&lg.offsetParent)bottom=Math.min(bottom,lg.getBoundingClientRect().top-12);
  const fab=$("#layersFab");
  let ptop=top;
  if(fab){fab.style.top=Math.round(top)+"px";fab.style.transform="none";ptop=top+(fab.offsetHeight||34)+8}
  nav.style.top=Math.round(ptop)+"px";nav.style.transform="none";nav.style.maxHeight=Math.max(160,Math.round(bottom-ptop))+"px";
  layerFade();
}
function layerFade(){
  const nav=$("#layers");if(!nav||isStrip())return;
  nav.classList.toggle("fade-t",nav.scrollTop>4);
  nav.classList.toggle("fade-b",nav.scrollTop+nav.clientHeight<nav.scrollHeight-4);
}
$("#layers").addEventListener("scroll",layerFade,{passive:true});
addEventListener("resize",()=>requestAnimationFrame(positionLayers));
function syncLayerUI(){
  requestAnimationFrame(positionLayers);setTimeout(positionLayers,60);
  $$("#layers button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.id===S.layer));
  if(!isStrip()){const b=$(`#layers button[data-id="${S.layer}"]`);if(b){const n=$("#layers"),bt=b.offsetTop-n.offsetTop;if(bt<n.scrollTop||bt+b.offsetHeight>n.scrollTop+n.clientHeight)n.scrollTop=bt-n.clientHeight/2}}
  const L=layer(),bar=$("#lgBar"),c=bar.getContext("2d"),bw=bar.width,bh=bar.height;
  $("#legend").classList.toggle("sat",!!L.sat);$("#satAttr").hidden=!L.sat;
  if(L.sat){$("#lgName").textContent=L.name;$("#lgUnit").textContent="GOES Este · Oeste";bar.hidden=true;SAT.ui();return}
  bar.hidden=false;
  $("#lgName").textContent=L.name;$("#lgUnit").textContent=unitOf(L);
  const img=c.createImageData(bw,bh);for(let x=0;x<bw;x++){const li=Math.round(x/(bw-1)*255)*4;for(let y=0;y<bh;y++){const o=(y*bw+x)*4;img.data[o]=L.lut[li];img.data[o+1]=L.lut[li+1];img.data[o+2]=L.lut[li+2];img.data[o+3]=Math.max(L.lut[li+3],40)}}
  c.putImageData(img,0,0);
  const tk=[L.min,L.min+(L.max-L.min)/3,L.min+2*(L.max-L.min)/3,L.max];
  const lt=$("#lgTicks");lt.classList.toggle("abs",!!L.ticks);
  if(L.ticks)lt.innerHTML=L.ticks.map(v=>{const p=(v-L.min)/(L.max-L.min)*100;return`<span style="left:${p.toFixed(1)}%${p<4?";transform:none":p>96?";transform:translateX(-100%)":""}">${fmt(v,0)}</span>`}).join("");
  else lt.innerHTML=tk.map(v=>`<span>${L.kind==="speed"?spd(v):fmt(v,L.max-L.min<10?1:0)}</span>`).join("");
}

// Desktop layers overlay toggle
function closeLayersPanel(){$("#app").classList.remove("layers-open");const f=$("#layersFab");if(f){f.setAttribute("aria-expanded","false");f.setAttribute("aria-label","Capas del mapa")}}
function openLayersPanel(){$("#app").classList.add("layers-open");const f=$("#layersFab");if(f){f.setAttribute("aria-expanded","true");f.setAttribute("aria-label","Cerrar capas del mapa")}positionLayers()}
(function(){
  const fab=$("#layersFab");
  if(!fab)return;
  fab.addEventListener("click",e=>{e.stopPropagation();$("#app").classList.contains("layers-open")?closeLayersPanel():openLayersPanel()});
  // Close on outside click
  document.addEventListener("click",e=>{
    if(!$("#app").classList.contains("layers-open"))return;
    if(e.target.closest("#layers")||e.target.closest("#layersFab"))return;
    closeLayersPanel();
  },{passive:true});
  // Close on Escape
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&$("#app").classList.contains("layers-open")){closeLayersPanel();e.stopPropagation()}
  });
})();

function buildSettingsLists(){
  const box=$("#setLayers");if(box){
    let g="",h="";
    for(const L of LAYERS){
      if(L.g!==g){g=L.g;h+=`<div class="chkg">${esc(g)}</div>`}
      const on=!S.off.includes(L.id),cur=L.id===S.layer;
      h+=`<label class="chk2${cur?" lock":""}"><input type="checkbox" data-lid="${L.id}"${on?" checked":""}${cur?" disabled":""}><span>${esc(L.name)}</span>${cur?"<em>en uso</em>":""}</label>`;
    }
    box.innerHTML=h;
    box.onchange=e=>{
      const i=e.target.closest("input[data-lid]");if(!i)return;
      const id=i.dataset.lid;S.off=S.off.filter(x=>x!==id);if(!i.checked)S.off.push(id);
      savePrefs();buildLayers();syncLayerUI();
    };
  }
  const rb=$("#setReps");if(rb&&typeof REP_KIND!=="undefined"){
    const groups=typeof REP_GROUPS!=="undefined"?REP_GROUPS:[["Tipos",Object.keys(REP_KIND)]];
    rb.innerHTML=groups.map(([g,ks])=>`<div class="chkg">${esc(g)}</div>`+ks.filter(k=>REP_KIND[k]).map(k=>{const[em,n]=REP_KIND[k];return`<label class="chk2"><input type="checkbox" data-rk="${k}"${S.repOff.includes(k)?"":" checked"}><span><span aria-hidden="true">${em}</span> ${esc(n)}</span></label>`}).join("")).join("");
    rb.onchange=e=>{
      const i=e.target.closest("input[data-rk]");if(!i)return;
      const k=i.dataset.rk;S.repOff=S.repOff.filter(x=>x!==k);if(!i.checked)S.repOff.push(k);
      if(Object.keys(REP_KIND).length-S.repOff.length<4){S.repOff=S.repOff.filter(x=>x!==k);i.checked=true;toast("Deja al menos 4 tipos de reporte.");return}
      savePrefs();
    };
  }
}
