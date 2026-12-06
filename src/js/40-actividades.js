/* ---------- consejos por actividad ---------- */
const ACT=[
  {k:"run",n:"Correr o caminar",e:"run",f:{heat:[29,35],gust:[40,60],rain:2,uv:[8,11],aq:[101,151],storm:2}},
  {k:"bike",n:"Bicicleta",e:"bike",f:{heat:[30,36],wind:[25,38],gust:[30,45],rain:2,uv:[8,11],aq:[101,151],storm:2}},
  {k:"beach",n:"Playa",e:"beach",f:{heat:[35,40],wind:[30,45],wave:[1.5,2.5],rain:2,uv:[8,11],storm:2}},
  {k:"sea",n:"Pesca o navegación",e:"sea",f:{wind:[28,39],gust:[45,60],wave:[1.5,2.5],rain:2,storm:2,night:1}},
  {k:"work",n:"Trabajo a la intemperie",e:"work",f:{heat:[32,38],wbgt:[26.7,31.1],uv:[8,11],gust:[45,65],rain:1,aq:[151,201],storm:2}},
  {k:"kids",n:"Niños y mascotas",e:"kids",f:{heat:[30,36],uv:[6,8],rain:2,aq:[101,151],storm:2}}
];
const ACT_TXT={
  heat:["Calor: sensación de {v} °C","Calor peligroso: sensación de {v} °C"],
  wbgt:["Calor al sol (WBGT {v} °C): descansa 15 min por hora","Calor extremo al sol (WBGT {v} °C): aumenta los descansos"],
  wind:["Viento de {v} km/h","Viento fuerte de {v} km/h"],
  gust:["Ráfagas de {v} km/h","Ráfagas fuertes de {v} km/h"],
  wave:["Oleaje de {v} m","Oleaje alto de {v} m"],
  rain:["Posible lluvia ({v}%)","Lluvia probable o intensa ({v}%)"],
  uv:["Índice UV {v}: usa protección","Índice UV {v}: evita el sol directo"],
  aq:["Aire con calidad regular (AQI {v})","Aire dañino (AQI {v})"],
  storm:["","Posibles tormentas eléctricas"],
  night:["De noche hay poca visibilidad",""]
};
const ACT_TIPS={
  heat:"Bebe agua antes de tener sed y busca sombra.",wbgt:"Alterna trabajo y descanso a la sombra, con agua.",
  uv:"Usa bloqueador FPS 30 o más, gorra y lentes.",wind:"Asegura lo que pueda volar y evita zonas expuestas.",gust:"Cuidado con objetos sueltos y con el equilibrio.",
  wave:"Pregunta por las corrientes antes de entrar al mar.",rain:"Lleva impermeable y calzado con agarre.",aq:"Reduce el esfuerzo intenso al aire libre.",
  storm:"Si oyes truenos, refúgiate en un lugar cerrado.",night:"Lleva luz y ropa reflectante."
};
function actHourLevels(a,HS,i,aqv){
  const f=a.f,g=k=>{const x=HS[k]&&HS[k][i];return x==null||x!==x?NaN:x};
  const kmh=x=>x*3.6,out=[];
  const lvl=(key,val,th)=>{if(!(val===val)||!th)return;const l=val>=th[1]?2:val>=th[0]?1:0;if(l)out.push({key,l,val})};
  lvl("heat",g("FL"),f.heat);lvl("wbgt",g("WBG"),f.wbgt);lvl("wind",kmh(g("W")),f.wind);lvl("gust",kmh(g("G")),f.gust);lvl("wave",g("WV"),f.wave);lvl("uv",g("UV"),f.uv);lvl("aq",aqv,f.aq);
  if(f.rain){const pp=g("PP"),pr=g("PR"),l=(pr>=2.5||pp>=80)?2:(pr>=0.3||pp>=50)?1:0;if(l)out.push({key:"rain",l:Math.min(l,f.rain),val:pp===pp?Math.round(pp):NaN})}
  if(f.storm&&g("CP")>=1500&&(g("PP")>=40||g("PR")>=0.5))out.push({key:"storm",l:2,val:0});
  if(f.night){const ts=HS.times[i],st=sunFor(ts.slice(0,10)),e=localEpoch(ts.slice(0,13));if(!st.polar&&(e<st.rise||e>=st.set))out.push({key:"night",l:1,val:0})}
  return out;
}
function actEval(a,HS,aqv){
  const n=Math.min(HS.n,HS.i0+24),res=[];
  for(let i=HS.i0;i<n;i++){const fs=actHourLevels(a,HS,i,aqv),l=fs.reduce((m,x)=>Math.max(m,x.l),0);res.push({i,l,fs})}
  const now=res[0];let win=null;
  for(let s=0;s<res.length;s++){if(res[s].l>0)continue;let e=s;while(e+1<res.length&&res[e+1].l===0)e++;if(e-s+1>=2&&(!win||e-s>win.e-win.s))win={s,e};s=e}
  if(win&&now.l===0&&win.s===0)win=null;
  return{now,res,win};
}
function actWhen(HS,i){const o=tp(HS.times[i]);return`${p2(o.h)} h`}
function actHtml(){
  const HS=hrSeries();if(!HS)return"";
  const aqv=TD.aq&&!TD.aq.err&&TD.aq.current?Math.round(TD.aq.current.us_aqi):NaN;
  const a=ACT.find(x=>x.k===TD.act)||ACT[0],ev=actEval(a,HS,aqv),now=ev.now;
  const L=["Buen momento","Con precauciones","Mejor evítalo"],C=["var(--ok-text)","var(--warn-text)","var(--crit)"];
  const worst=now.fs.slice().sort((x,y)=>y.l-x.l)[0];
  const rs=now.fs.filter(x=>ACT_TXT[x.key][x.l-1]).sort((x,y)=>y.l-x.l).slice(0,3).map(x=>ACT_TXT[x.key][x.l-1].replace(" ({v}%)",x.val===x.val?" ({v}%)":"").replace("{v}",x.key==="wind"||x.key==="gust"?Math.round(x.val):x.key==="wave"?fmt(x.val,1):x.key==="uv"||x.key==="aq"||x.key==="rain"?Math.round(x.val):fmt(x.val,1)));
  let when="";
  if(now.l>0){const nx=ev.res.find(r=>r.i>HS.i0&&r.l===0);when=nx?`Mejor desde las ${actWhen(HS,nx.i)}.`:"No hay mejor hora en las próximas 24 h."}
  else{const bad=ev.res.find(r=>r.l>0);when=bad?`Se complica a partir de las ${actWhen(HS,bad.i)}.`:"Se mantiene bien las próximas 24 h."}
  const tip=worst&&ACT_TIPS[worst.key]?ACT_TIPS[worst.key]:"";
  return`<div class="tdcard tdact"><div class="tdh">Consejos por actividad</div><div class="actchips" role="group" aria-label="Actividad">${ACT.map(x=>`<button type="button" data-act="${x.k}" aria-pressed="${x.k===a.k}">${x.n}</button>`).join("")}</div>
<p class="actlvl" style="--c:${C[now.l]}"><b>${L[now.l]}</b> ahora para ${a.n.toLowerCase()}. ${esc(when)}</p>${rs.length?`<ul class="actwhy">${rs.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}${tip?`<p class="actip">${esc(tip)}</p>`:""}
<div class="actbar" role="img" aria-label="Condición hora por hora">${ev.res.map(r=>`<i style="background:${C[r.l]}" title="${actWhen(HS,r.i)}: ${L[r.l]}"></i>`).join("")}</div><div class="actax"><span>ahora</span><span>+12 h</span><span>+24 h</span></div>
<p class="tdnote">Criterios: índice de calor del NWS, UV de la OMS, WBGT, escala Beaufort y AQI de la EPA aplicados al pronóstico del lugar. Orientativo; no sustituye avisos oficiales ni el criterio de quien está en campo.</p></div>`;
}
document.addEventListener("click",e=>{
  const b=e.target.closest&&e.target.closest("#today [data-act]");if(!b)return;
  TD.act=b.dataset.act;try{localStorage.setItem("ventus.act",TD.act)}catch(_){}
  const c=b.closest(".tdact");if(c){const t=document.createElement("div");t.innerHTML=actHtml();c.replaceWith(t.firstElementChild);document.querySelector('#today [data-act][aria-pressed="true"]')?.focus()}
});
try{const v=localStorage.getItem("ventus.act");if(v&&ACT.some(x=>x.k===v))TD.act=v}catch(_){}
