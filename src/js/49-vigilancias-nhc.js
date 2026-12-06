/* ---------- vigilancias y avisos costeros del NHC ---------- */
const WW_STYLE={HWR:["#e8203a",7,4],HWA:["#f08fc8",6,3],TWR:["#2f6fe0",6,2],TWA:["#f2c400",5,1]};
const WW_TXT={HWR:"Se esperan condiciones de huracán en 36 h o menos.",HWA:"Son posibles condiciones de huracán en 48 h o menos.",TWR:"Se esperan condiciones de tormenta tropical en 36 h o menos.",TWA:"Son posibles condiciones de tormenta tropical en 48 h o menos."};
function drawWW(c,st){
  const ww=st.ww;if(!ww||!ww.length)return;const halo=col("--halo");
  c.save();c.lineCap="round";c.lineJoin="round";
  for(const seg of ww.slice().sort((a,b)=>WW_STYLE[a.k][2]-WW_STYLE[b.k][2])){
    const[cl,w]=WW_STYLE[seg.k]||["#fff",4];c.beginPath();seg.c.forEach((p,i)=>{const x=lx(p[0]),y=ly(p[1]);i?c.lineTo(x,y):c.moveTo(x,y)});
    c.strokeStyle=halo;c.lineWidth=w+3;c.stroke();c.strokeStyle=cl;c.lineWidth=w;c.stroke();
  }
  c.restore();
}
function wwAt(lat,lon,kmMax=25){
  if(!BUILD.storms||!STORMS||!STORMS.storms)return null;let best=null;const cl=Math.cos(lat*D2R);
  for(const st of STORMS.storms)for(const seg of st.ww||[]){const c=seg.c;let hit=false;
    for(let i=0;i<c.length-1&&!hit;i++)for(let f=0;f<=8;f++){const x=c[i][0]+(c[i+1][0]-c[i][0])*f/8,y=c[i][1]+(c[i+1][1]-c[i][1])*f/8;if(Math.hypot((y-lat)*111.2,(x-lon)*111.2*cl)<=kmMax){hit=true;break}}
    if(hit&&(!best||WW_STYLE[seg.k][2]>WW_STYLE[best.seg.k][2]))best={seg,st}}
  return best;
}
function wwMsg(w){const nm=`${CLASS_ES[w.st.class]||"Ciclón"} ${w.st.name}`;return{title:`${w.seg.n} por ${nm}`,body:`${WW_TXT[w.seg.k]||""} Emitida por el NHC en su aviso #${String(w.st.adv||"").replace(/^0+/,"")} para esta franja de costa. Sigue las indicaciones de Protección Civil y del SMN.`}}
function renderWwNear(){
  const el=$("#wwNear");if(!el)return;const w=S.sel?wwAt(S.sel.lat,S.sel.lon):null,pw=$("#pwarn");
  if(pw){pw.hidden=!w;if(w){pw.style.setProperty("--ww",WW_STYLE[w.seg.k][0]);pw.textContent=`${w.seg.n} · NHC`}}
  if(!w){el.hidden=true;el.innerHTML="";return}
  const m=wwMsg(w),[cl]=WW_STYLE[w.seg.k];el.hidden=false;el.style.setProperty("--ww",cl);
  el.innerHTML=`<svg class="i" aria-hidden="true"><use href="#i-cyclone"/></svg><div><b>${esc(m.title)}</b><p>${esc(m.body)}</p></div>`;
}
function tdWwCard(){
  const w=S.sel?wwAt(S.sel.lat,S.sel.lon):null;if(!w)return"";const m=wwMsg(w),[cl]=WW_STYLE[w.seg.k];
  return`<div class="tdcard tdww" style="--ww:${cl}"><div class="tdh">${esc(m.title)}</div><p class="narbody">${esc(m.body)}</p><p class="tdnote">Vigilancias y avisos oficiales del NHC (NOAA). En México, las alertas de Protección Civil son las que deciden.</p></div>`;
}
