/* ---------- reportes de la gente ---------- */

/* Catálogo ampliado: clave → [emoji, etiqueta, urgente?] */
const REP_KIND={
  /* cielo */
  despejado:["🌙","Despejado"],
  pocas:    ["🌤️","Pocas nubes"],
  sol:      ["☀️","Soleado"],
  nubes:    ["☁️","Nublado"],
  niebla:   ["🌫️","Niebla"],
  humo:     ["🏜️","Humo o polvo"],
  /* precipitación */
  chispea:  ["🌂","Chispea"],
  llovizna: ["🌦️","Llovizna"],
  lluvia:   ["🌧️","Lluvia fuerte"],
  tormenta: ["⛈️","Tormenta eléctrica"],
  granizo:  ["🧊","Granizo"],
  /* ambiente */
  viento:   ["💨","Mucho viento"],
  calor:    ["🔥","Calor extremo"],
  frio:     ["🥶","Frío intenso"],
  inundado: ["🚧","Calles inundadas"],
  mar:      ["🌊","Mar agitado"],
  corrientes:["⚠️","Corrientes peligrosas",true],
  /* extra visual */
  arcoiris: ["🌈","Arcoíris"],
  /* nortes / frentes fríos */
  norte:    ["💨","Norte en desarrollo"],
  frente:   ["🌬️","Frente frío"],
  /* ciclónica */
  ciclon:   ["🌀","Ciclón activo",true],
  marea:    ["🌊","Marea de tormenta",true],
};

/* Grupos fijos para configuración (Settings → "Tipos de reporte") */
const REP_GROUPS=[
  ["Cielo",        ["despejado","pocas","sol","nubes","niebla","humo"]],
  ["Precipitación",["chispea","llovizna","lluvia","tormenta","granizo"]],
  ["Ambiente",     ["viento","calor","frio","inundado","mar","corrientes","arcoiris"]],
  ["Nortes",       ["norte","frente"]],
  ["Ciclónica",    ["ciclon","marea"]],
];

const REPS={data:null,at:0,busy:false,hit:[],demo:[],loc:null,votes:store.get("ventus-repvotes-v1")||{}};
const REP_NEAR=15;
const repArea=()=>(REPS.data&&REPS.data.area)||{lat:23.22,lon:-106.42,km:40};

function inMexico(la,lo){
  if(!ST.length)return la>=14&&la<=33&&lo>=-118.6&&lo<=-86.5;
  const i=stateAt(la,lo);if(i>=0)return ST[i].cc==="MX";
  const c=Math.cos(la*D2R);
  for(const s of ST){if(s.cc!=="MX")continue;const b=s.b;if(lo<b[0]-.25||lo>b[2]+.25||la<b[1]-.25||la>b[3]+.25)continue;for(const r of s.r)for(let k=0;k<r.length;k+=6)if(Math.hypot((r[k]-lo)*c,r[k+1]-la)<=.25)return true}
  return false;
}
const inRepArea=(la,lo)=>{const a=repArea();return a.mx?inMexico(la,lo):kmBetween(la,lo,a.lat,a.lon)<=a.km};
const repAge=s=>{const m=Math.round(s/60);return m<1?"hace un momento":m<60?`hace ${m} min`:`hace ${Math.floor(m/60)} h ${m%60} min`};

/* ── franja horaria ─────────────────────────────────────── */
function repLocalHour(){
  try{return +new Intl.DateTimeFormat("es-MX",{timeZone:TZ,hour:"2-digit",hourCycle:"h23"}).format(new Date())}
  catch(e){return new Date().getHours()}
}
function repTimeSlot(){
  const h=repLocalHour();
  if(h>=5&&h<12)  return{slot:"mañana",  label:"Mañana",    emoji:"🌅"};
  if(h>=12&&h<19) return{slot:"tarde",   label:"Tarde",     emoji:"☀️"};
  if(h>=19&&h<23) return{slot:"noche",   label:"Noche",     emoji:"🌙"};
  return              {slot:"madrugada",label:"Madrugada", emoji:"🌃"};
}
const repIsNight=()=>{const h=repLocalHour();return h>=18||h<6};

/* ── temporadas activas según mes ──────────────────────── */
function repSeasons(){
  const m=new Date().getMonth()+1; // 1-12
  const seasons=[];
  if(m>=6&&m<=11) seasons.push({key:"ciclon",  label:"Temporada ciclónica",   emoji:"🌀"});
  if(m>=10||m<=2) seasons.push({key:"nortes",  label:"Nortes · Otoño-Invierno",emoji:"🌬️"});
  if(m>=3&&m<=5)  seasons.push({key:"calor",   label:"Calor · Primavera",      emoji:"🔆"});
  return seasons;
}

/* ── secciones contextuales para el diálogo ────────────── */
function repEntriesForDialog(){
  const{slot}=repTimeSlot();
  const night=slot==="noche"||slot==="madrugada";
  const seasons=repSeasons();
  const off=new Set(S.repOff||[]);
  const hasCiclon=seasons.some(s=>s.key==="ciclon");
  const hasNortes=seasons.some(s=>s.key==="nortes");

  const ok=k=>REP_KIND[k]&&!off.has(k);

  const sections=[];
  const seen=new Set();
  const take=ks=>ks.filter(k=>ok(k)&&!seen.has(k)).map(k=>(seen.add(k),k));

  /* Sección principal: varía por franja horaria */
  const mainKeys=["nubes","viento","mar"];
  if(slot==="mañana"||slot==="madrugada") mainKeys.unshift("niebla");
  if(!night) mainKeys.unshift("sol"); else mainKeys.unshift("despejado");
  if(slot==="tarde"||slot==="mañana") mainKeys.splice(3,0,"calor");
  sections.push([`Condiciones de la ${slot}`, take(mainKeys)]);

  /* Precipitación siempre presente */
  const precip=take(["chispea","llovizna","lluvia","tormenta","granizo"]);
  if(precip.length) sections.push(["Precipitación", precip]);

  /* Temporada de nortes */
  if(hasNortes){
    const nKeys=take(["norte","frente","frio","inundado"]);
    if(nKeys.length) sections.push(["Nortes y frentes", nKeys]);
  }

  /* Temporada ciclónica — urgentes */
  if(hasCiclon){
    const cKeys=take(["ciclon","marea"]);
    if(cKeys.length) sections.push(["Ciclónica ⚡ urgente", cKeys, true]);
  }

  /* Fenómenos adicionales */
  const extra=take(["arcoiris","humo","corrientes","inundado"]);
  if(extra.length) sections.push(["Fenómenos adicionales", extra]);

  return sections.filter(([,ks])=>ks.length);
}

/* ── cargar / dibujar reportes ─────────────────────────── */
async function loadReps(force){
  if(!BUILD.reports){if(BUILD.demo){REPS.data=demoReps();REPS.at=Date.now();drawTop();renderReps()}return}
  if(REPS.busy||(!force&&REPS.data&&Date.now()-REPS.at<120000))return;
  REPS.busy=true;
  try{const r=await fetch(BUILD.reports,{cache:"no-store"});if(r.ok){REPS.data=await r.json();REPS.at=Date.now();drawTop();renderReps();renderPrecision()}}
  catch(e){console.warn("Ventus: reportes",e)}
  finally{REPS.busy=false}
}
function demoReps(){const now=Date.now()/1000|0;REPS.demo=REPS.demo.filter(r=>now-r.t<5400);return{enabled:true,area:repArea(),ttl:5400,now,reports:REPS.demo.filter(r=>r.down<r.up+2).map(r=>({...r,age:now-r.t}))}}

async function repPost(vote,body){
  if(!BUILD.reports){
    if(vote){const r=REPS.demo.find(x=>x.id===body.id);if(!r)throw new Error("El reporte ya expiró.");const o=REPS.votes[body.id];if(o===body.v)return{report:r};if(o)r[o>0?"up":"down"]--;r[body.v>0?"up":"down"]++;return{report:r}}
    const r={id:Math.random().toString(36).slice(2,10),k:body.k,lat:Math.round(body.lat*100)/100,lon:Math.round(body.lon*100)/100,t:Date.now()/1000|0,up:0,down:0,own:1};REPS.demo.push(r);return{report:r}}
  const res=await fetch(BUILD.reports+(vote?"/vote":""),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign({},body,TEL.on&&!vote?{iid:TEL.id}:{})),cache:"no-store"});
  const j=await res.json().catch(()=>({}));if(!res.ok)throw new Error(j.message||(res.status===429?"Demasiados reportes seguidos. Intenta en unos minutos.":`No se pudo enviar (error ${res.status}).`));return j;
}

function drawReps(c){
  REPS.hit=[];if(!REPS.data){loadReps();return}
  if(Date.now()-REPS.at>120000)loadReps();
  const list=REPS.data.reports||[],ttl=REPS.data.ttl||5400;if(!list.length)return;
  const cell=26,groups=new Map();
  for(const r of [...list].sort((a,b)=>a.age-b.age)){const x=lx(r.lon),y=ly(r.lat);if(x<-12||y<-12||x>W+12||y>H+12)continue;const key=Math.floor(x/cell)+","+Math.floor(y/cell);const g=groups.get(key);if(g)g.n++;else groups.set(key,{r,x,y,n:1})}
  c.save();c.textAlign="center";c.textBaseline="middle";
  const halo=col("--line2"),bg=col("--panel-solid"),fg=col("--fg");
  for(const{r,x,y,n}of groups.values()){
    c.globalAlpha=Math.max(.35,1-.65*r.age/ttl);
    c.fillStyle=bg;c.strokeStyle=halo;c.lineWidth=2;c.beginPath();c.arc(x,y,12,0,7);c.fill();c.stroke();
    c.font=`14px ${col("--f-ui")}`;c.fillStyle=fg;c.fillText((REP_KIND[r.k]||["?"])[0],x,y+1);
    if(n>1){c.font=`700 9.5px ${col("--f-num")}`;c.fillStyle=col("--accent");c.beginPath();c.arc(x+10,y-9,7,0,7);c.fill();c.fillStyle=col("--accent-ink");c.fillText(n,x+10,y-8.5)}
    REPS.hit.push([x,y,r]);
  }
  c.restore();
}
function repHit(x,y){if(!S.reps)return null;let best=null,bd=15;for(const[hx,hy,r]of REPS.hit){const d=Math.hypot(hx-x,hy-y);if(d<bd){bd=d;best=r}}return best}
const voteBtns=r=>{const v=REPS.votes[r.id];return`<button type="button" data-rv="1" data-id="${esc(r.id)}" aria-pressed="${v===1}" aria-label="Confirmar: así está">👍 ${r.up}</button><button type="button" data-rv="-1" data-id="${esc(r.id)}" aria-pressed="${v===-1}" aria-label="Desmentir: no es así">👎 ${r.down}</button>`};

async function voteRep(id,v){
  try{const j=await repPost(true,{id,v});REPS.votes[id]=v;const ks=Object.keys(REPS.votes);if(ks.length>200)delete REPS.votes[ks[0]];store.set("ventus-repvotes-v1",REPS.votes);
    const r=(REPS.data.reports||[]).find(x=>x.id===id);if(r&&j.report){r.up=j.report.up;r.down=j.report.down}toast(v>0?"Gracias por confirmar.":"Gracias. Si más personas lo desmienten, el reporte se oculta.");}
  catch(e){toast(e.message)}
  if(!BUILD.reports)REPS.data=demoReps();renderReps();drawTop();
  const card=$("#obsCard");if(!card.hidden&&card.dataset.rep===id){const r=(REPS.data.reports||[]).find(x=>x.id===id);if(r)card.querySelector(".oc-votes").innerHTML=voteBtns(r);else hideObsCard()}
}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-rv]");if(b){e.stopPropagation();voteRep(b.dataset.id,+b.dataset.rv)}});

function showRepCard(r,x,y){
  const el=$("#obsCard"),[em,name]=REP_KIND[r.k]||["?","Reporte"],dk=kmBetween(r.lat,r.lon,S.sel.lat,S.sel.lon);
  el.dataset.rep=r.id;
  el.innerHTML=`<button class="oc-x" aria-label="Cerrar"><svg class="i"><use href="#i-x"/></svg></button><h3>${em} ${esc(name)}</h3><div class="oc-sub">Reporte de una persona · ${repAge(r.age)} · a ${dk<1?"menos de 1":fmt(dk)} km del punto elegido</div><div class="oc-v">¿Estás cerca? Confirma si así está o desmiéntelo.</div><div class="oc-votes">${voteBtns(r)}</div>`;
  el.hidden=false;
  if(isMobile()){const pt=$("#panel").getBoundingClientRect().top;el.style.left="12px";el.style.top="auto";el.style.bottom=`${Math.max(8,H-pt+8)}px`}
  else{const w=el.offsetWidth,h=el.offsetHeight;el.style.bottom="auto";el.style.left=Math.max(12,Math.min(x+14,panelLeftEdge()-w-12))+"px";el.style.top=Math.max(70,Math.min(y-h/2,H-h-110))+"px"}
  el.querySelector(".oc-x").onclick=hideObsCard;el.querySelector(".oc-x").focus({preventScroll:true});
}

function renderReps(){
  const box=$("#reps");if(!box)return;positionFab();
  if(!BUILD.reports&&!BUILD.demo){box.innerHTML=`<div class="mcempty">Disponible en la versión instalada.</div>`;return}
  if(!REPS.data){box.innerHTML=`<div class="mcempty">Cargando reportes…</div>`;loadReps();return}
  const{lat,lon}=S.sel;
  if(!inRepArea(lat,lon)){box.innerHTML=`<div class="mcempty">Por ahora los reportes funcionan solo en México y sus costas.</div>`;return}
  const near=(REPS.data.reports||[]).map(r=>({r,d:kmBetween(lat,lon,r.lat,r.lon)})).filter(o=>o.d<=REP_NEAR).sort((a,b)=>a.r.age-b.r.age).slice(0,6);
  if(!near.length){box.innerHTML=`<div class="mcempty">Nadie ha reportado a menos de ${REP_NEAR} km en la última hora y media. Si estás aquí, reporta cómo está el clima.</div>`;return}
  box.innerHTML=near.map(({r,d})=>{const[em,name]=REP_KIND[r.k]||["?","Reporte"];return`<div class="rrow"><span class="re" aria-hidden="true">${em}</span><span class="rt">${esc(name)}<small>${repAge(r.age)} · a ${d<1?"menos de 1":fmt(d)} km</small></span><span class="rv">${voteBtns(r)}</span></div>`}).join("");
}

function repWhereTxt(){
  const l=REPS.loc;
  $("#repWhere").innerHTML=`${l?`<span>${l.gps?"Tu ubicación":"Punto elegido"}: <b>${esc(l.name||coordStr(l.lat,l.lon))}</b></span>`:`<span>El punto elegido está fuera de México. Usa tu ubicación o elige un lugar de México en el mapa.</span>`}${PREVIEW_GEOLOCATION&&!(l&&l.gps)?`<button type="button" id="repGeo">Usar mi ubicación</button>`:""}`;
  const g=$("#repGeo");if(g)g.onclick=repGeo;
}

function repGeo(){
  if(!PREVIEW_GEOLOCATION)return;
  $("#repGeo").textContent="Buscando…";
  PREVIEW_GEOLOCATION.getCurrentPosition(
    p=>{const la=p.coords.latitude,lo=p.coords.longitude;if(!inRepArea(la,lo)){toast("Tu ubicación está fuera de México; por ahora los reportes solo funcionan ahí.",4500);repWhereTxt();return}REPS.loc={lat:la,lon:lo,gps:1};S.me={lat:la,lon:lo,acc:p.coords.accuracy||0,t:Date.now()};drawTop();repWhereTxt()},
    ()=>{toast("No se pudo obtener tu ubicación. Elige el punto en el mapa.");repWhereTxt()},
    {enableHighAccuracy:false,timeout:10000,maximumAge:300000}
  );
}

/* ── chips de contexto (hora + temporadas) ─────────────── */
function repContextChips(){
  const{label,emoji}=repTimeSlot();
  const seasons=repSeasons();
  const chips=[`<span class="repchip repchip-time">${emoji} ${label}</span>`];
  for(const s of seasons) chips.push(`<span class="repchip repchip-season">${s.emoji} ${s.label}</span>`);
  return chips.join("");
}

/* ── abrir diálogo de reporte ───────────────────────────── */
function openRep(){
  if(!BUILD.reports&&!BUILD.demo){toast("Los reportes solo están en la versión instalada.");return}
  closeMenu();hideObsCard();
  if(!inRepArea(S.sel.lat,S.sel.lon)&&!PREVIEW_GEOLOCATION){toast("Por ahora los reportes funcionan solo en México y sus costas.",4000);return}
  REPS.loc=inRepArea(S.sel.lat,S.sel.lon)?{lat:S.sel.lat,lon:S.sel.lon,name:S.sel.name}:null;
  repWhereTxt();
  if(navigator.permissions&&PREVIEW_GEOLOCATION)navigator.permissions.query({name:"geolocation"}).then(r=>{if(r.state==="granted"&&!(REPS.loc&&REPS.loc.gps)&&$("#repGeo"))repGeo()}).catch(()=>{});

  /* chips de contexto */
  const chipsEl=$("#repChips");
  if(chipsEl) chipsEl.innerHTML=repContextChips();

  /* tip de franja horaria */
  const{slot}=repTimeSlot();
  const night=slot==="noche"||slot==="madrugada";
  const modeEl=$("#repMode");
  if(modeEl) modeEl.textContent=night
    ?"Modo noche: usa «Despejado» en lugar de «Soleado»."
    :"Si el cielo está limpio de día, puedes usar «Soleado» o «Despejado».";

  /* grid adaptativo */
  $("#repGrid").innerHTML=repEntriesForDialog().map(([g,ks,urgent])=>{
    const safe=g.replace(/\W+/g,"").toLowerCase();
    return`<section class="repgrp${urgent?" repgrp-urgent":""}" aria-labelledby="repgrp-${safe}"><h3 id="repgrp-${safe}">${esc(g)}</h3><div>${ks.map(k=>{const[em,name,,isUrgent]=REP_KIND[k];return`<button type="button" data-rk="${k}"${isUrgent?` class="repbtn-urgent"`:""}><span class="re" aria-hidden="true">${em}</span>${esc(name)}</button>`}).join("")}</div></section>`;
  }).join("");

  $$("#repGrid button").forEach(b=>b.onclick=()=>sendRep(b.dataset.rk));
  const d=$("#repDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal();const rb=$("#repBody");if(rb)rb.scrollTop=0;
}

async function sendRep(k){
  const l=REPS.loc;if(!l){toast("Primero usa tu ubicación o elige un lugar de México.",4000);return}
  const name=REP_KIND[k][1].toLowerCase();
  $("#repDlg").close();
  toast(`Enviando tu reporte (${name})…`,2500);
  try{
    await repPost(false,{k,lat:l.lat,lon:l.lon});
    if(!S.reps)setReps(true);
    toast(`Listo. Tu reporte (${name}) se verá 90 minutos.`,4000);
    REPS.at=0;await loadReps(true);
  }
  catch(e){toast(`No se envió tu reporte: ${e.message} Vuelve a intentarlo.`,5500)}
}

function setReps(on){S.reps=on;savePrefs();positionFab();$("#mReps").setAttribute("aria-checked",on);if(on)loadReps();else hideObsCard();drawTop()}
$("#mReps").onclick=()=>setReps(!S.reps);
$("#mReps").setAttribute("aria-checked",S.reps);
$("#mRep").onclick=openRep;$("#repBtn").onclick=openRep;$("#repClose").onclick=()=>$("#repDlg").close();$("#repCloseTop").onclick=()=>$("#repDlg").close();
setInterval(()=>{if(!document.hidden&&S.reps)loadReps()},120000);
