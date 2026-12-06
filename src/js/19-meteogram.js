/* ---------- meteogram ---------- */
function renderMeteogram(){
  const svg=$("#mgram"),cw=svg.clientWidth;if(!cw)return;
  const w=Math.max(280,cw),n=D.times.length,pl=30,pr=6;
  const hasM=SER.marine;
  const bands=[["wind",16,74],["temp",112,58],["wave",192,40]].filter(b=>b[0]!=="wave"||hasM);
  const last=bands[bands.length-1],Ht=last[1]+last[2]+20;
  svg.setAttribute("viewBox",`0 0 ${w} ${Ht}`);svg.style.height=Ht+"px";
  const X=i=>pl+i/(n-1)*(w-pl-pr);
  const k=U().k;let out="";
  const fgM=col("--muted"),fg2=col("--fg2"),line=col("--line"),fUI=col("--f-ui"),fN=col("--f-num");
  const T=(x,y,s,o={})=>`<text x="${x}" y="${y}" fill="${o.fill||fgM}" font-size="${o.size||10}" font-family="${o.f||fN}"${o.anchor?` text-anchor="${o.anchor}"`:""}${o.w?` font-weight="${o.w}"`:""}>${s}</text>`;
  const lab=(y,items)=>{let x=pl;let s="";for(const[c,txt]of items){s+=`<rect x="${x}" y="${y-7}" width="10" height="3" rx="1.5" fill="${c}"/>`;s+=T(x+14,y-2,txt,{f:fUI,fill:fg2,size:10.5});x+=14+txt.length*5.4+12}return s};
  for(const m of dayMarks()){if(m.mid>0)out+=`<line x1="${X(m.mid)}" x2="${X(m.mid)}" y1="4" y2="${Ht-16}" stroke="${line}"/>`;if(m.noon>=0&&m.noon<=n-1)out+=T(X(m.noon),Ht-3,`${dowOf(m.o)} ${m.o.d}`,{f:fUI,anchor:"middle",size:10.5})}
  out+=`<rect x="${X(0)}" y="4" width="${Math.max(0,X(S.now)-X(0))}" height="${Ht-20}" fill="${col("--shade")}"/>`;
  const path=(arr,Y)=>{let d="",pen=false;arr.forEach((v,i)=>{if(v!==v){pen=false;return}d+=(pen?"L":"M")+X(i).toFixed(1)+" "+Y(v).toFixed(1);pen=true});return d};
  const fin=a=>Array.from(a).filter(x=>x===x);
  for(const[b,y0,h]of bands){
    out+=`<line x1="${pl}" x2="${w-pr}" y1="${y0+h}" y2="${y0+h}" stroke="${line}"/>`;
    if(b==="wind"){
      const g=SER.wind_gusts_10m,mx=Math.max(30,...fin(g))*1.1,Y=v=>y0+h-v/mx*h;
      let area=`M${X(0)} ${y0+h}`;g.forEach((v,i)=>{area+=`L${X(i).toFixed(1)} ${Y(v===v?v:0).toFixed(1)}`});area+=`L${X(n-1)} ${y0+h}Z`;
      out+=`<path d="${area}" fill="rgba(255,181,71,.16)"/>`;
      out+=`<path d="${path(SER.spd,Y)}" fill="none" stroke="${col("--accent")}" stroke-width="2"/>`;
      for(let i=stepsOf(3);i<n;i+=stepsOf(6)){const u=SER.U[i],v=SER.V[i];if(u!==u)continue;const d=dirFromUV(u,v)+180;out+=`<g transform="translate(${X(i).toFixed(1)} ${y0+8}) rotate(${d.toFixed(0)})"><path d="M0 -5 L3 3 L0 1.5 L-3 3Z" fill="${fg2}"/></g>`}
      out+=T(pl-4,y0+8,Math.round(mx*k),{anchor:"end"})+T(pl-4,y0+h,0,{anchor:"end"});
      out+=lab(y0-2,[[col("--accent"),`viento ${U().l}`],["rgba(255,181,71,.45)","ráfaga"]]);
    }else if(b==="temp"){
      const Tv=fin(SER.temperature_2m),lo=Tv.length?Math.floor(Math.min(...Tv)-1):0,hi=Tv.length?Math.ceil(Math.max(...Tv)+1):30,Y=v=>y0+h-(v-lo)/(hi-lo)*h;
      const pr2=SER.precipitation,pm=Math.max(4,...fin(pr2));
      const bw=Math.max(1.5,(w-pl-pr)/n-0.8);
      pr2.forEach((v,i)=>{if(v>0.05){const bh=Math.max(1.5,v/pm*h*0.85);out+=`<rect x="${(X(i)-bw/2).toFixed(1)}" y="${(y0+h-bh).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" fill="${col("--rain")}" opacity=".85"/>`}});
      out+=`<path d="${path(SER.temperature_2m,Y)}" fill="none" stroke="${col("--heat")}" stroke-width="1.8"/>`;
      out+=T(pl-4,y0+8,`${hi}°`,{anchor:"end"})+T(pl-4,y0+h,`${lo}°`,{anchor:"end"});
      out+=lab(y0-2,[[col("--heat"),"temperatura °C"],[col("--rain"),`lluvia (máx ${fmt(pm,0)} mm/h)`]]);
    }else{
      const A=SER.wave_height,mx=Math.max(2,...fin(A))*1.1,Y=v=>y0+h-v/mx*h;
      let area=`M${X(0)} ${y0+h}`;A.forEach((v,i)=>{area+=`L${X(i).toFixed(1)} ${Y(v===v?v:0).toFixed(1)}`});area+=`L${X(n-1)} ${y0+h}Z`;
      out+=`<path d="${area}" fill="rgba(60,188,176,.28)"/><path d="${path(A,Y)}" fill="none" stroke="${col("--swell")}" stroke-width="1.6"/>`;
      out+=T(pl-4,y0+8,mx.toFixed(1),{anchor:"end"})+T(pl-4,y0+h,0,{anchor:"end"});
      out+=lab(y0-2,[[col("--swell"),"oleaje m"]]);
    }
  }
  out+=`<line x1="${X(S.now)}" x2="${X(S.now)}" y1="4" y2="${Ht-16}" stroke="${col("--accent")}" stroke-opacity=".6" stroke-dasharray="2 3"/>`;
  out+=`<line id="mgCur" x1="0" x2="0" y1="4" y2="${Ht-16}" stroke="${col("--fg")}" stroke-width="1.5"/>`;
  svg.innerHTML=out;svg._X=X;svg._w=w;svg._pl=pl;svg._pr=pr;markMeteogram();
}
function markMeteogram(){const svg=$("#mgram"),c=svg.querySelector("#mgCur");if(c&&svg._X){const x=svg._X(S.t);c.setAttribute("x1",x);c.setAttribute("x2",x)}}
function mgPick(e){
  const svg=$("#mgram");if(!svg._w)return;const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*svg._w;
  const i=Math.round((x-svg._pl)/(svg._w-svg._pl-svg._pr)*(D.times.length-1));togglePlay(false);setT(i);
}
