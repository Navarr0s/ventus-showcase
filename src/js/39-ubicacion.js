/* ---------- colonia / ubicación precisa ---------- */
const GEO={m:new Map(),timer:0,seq:0};
const geoKey=(la,lo)=>la.toFixed(4)+","+lo.toFixed(4);
function geoText(g,name){if(!g)return"";const c=g.colonia||"",y=g.ciudad||"",same=name&&y&&String(name).toLowerCase()===y.toLowerCase();if(name&&c&&String(name).toLowerCase()===c.toLowerCase())return same?"":y;if(c&&y&&!same&&c.toLowerCase()!==y.toLowerCase())return`${c} · ${y}`;return c||(same?"":y)}
function geoApply(){
  const g=S.sel&&S.sel.geo,acc=S.me&&S.sel&&S.sel.name==="Mi ubicación"&&S.me.acc>0?`GPS ±${Math.round(S.me.acc)} m`:"";
  let t=geoText(g,(S.sel&&S.sel.name)||(g&&(g.colonia||g.ciudad))||"");if(acc)t=t?`${t} · ${acc}`:acc;
  const el=$("#pgeo");
  if(el){el.textContent=t;el.hidden=!t}
  if(!S.sel.name&&g&&(g.colonia||g.ciudad)){$("#pname").textContent=g.colonia||g.ciudad}
  const tg=document.querySelector("#today .tdgeo");if(tg){tg.textContent=t;tg.hidden=!t}
  const th=document.querySelector("#today .tdplace h2");if(th&&!S.sel.name&&g&&(g.colonia||g.ciudad))th.textContent=g.colonia||g.ciudad;
}
function geoLoad(sel){
  clearTimeout(GEO.timer);
  if(!sel||!isFinite(sel.lat)||!isFinite(sel.lon))return;
  const k=geoKey(sel.lat,sel.lon),hit=GEO.m.get(k);
  if(hit!==undefined){sel.geo=hit||null;geoApply();return}
  sel.geo=null;geoApply();
  const my=++GEO.seq;
  GEO.timer=setTimeout(async()=>{
    try{
      const r=await fetch(`/api/geo?lat=${sel.lat.toFixed(4)}&lon=${sel.lon.toFixed(4)}`);
      if(!r.ok)throw new Error("HTTP "+r.status);
      const j=await r.json();GEO.m.set(k,(j.colonia||j.ciudad)?j:null);
      if(my===GEO.seq&&S.sel===sel){sel.geo=GEO.m.get(k);geoApply()}
    }catch(_){}
  },450);
}

/* ---------- pista de desplazamiento de la tira de capas ---------- */
{
  const lay=$("#layers");
  const mk=()=>{
    const over=lay.scrollWidth-lay.clientWidth>6;
    lay.classList.toggle("more-r",over&&lay.scrollWidth-lay.clientWidth-lay.scrollLeft>6);
    lay.classList.toggle("more-l",over&&lay.scrollLeft>6);
    if(!over){lay.querySelectorAll("button.edge-cut-l,button.edge-cut-r").forEach(b=>b.classList.remove("edge-cut-l","edge-cut-r"));return}
    const r=lay.getBoundingClientRect(),left=r.left+8,right=r.right-8;
    lay.querySelectorAll("button").forEach(b=>{
      const br=b.getBoundingClientRect();
      b.classList.toggle("edge-cut-l",br.left<left&&br.right>left);
      b.classList.toggle("edge-cut-r",br.right>right&&br.left<right);
    });
  };
  lay.addEventListener("scroll",mk,{passive:true});addEventListener("resize",mk);
  new MutationObserver(mk).observe(lay,{childList:true});setTimeout(mk,600);
}
