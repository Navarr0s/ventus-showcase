/* ---------- formatting ---------- */
const layer=()=>LAYERS.find(l=>l.id===S.layer);
const WIND=LAYERS.find(l=>l.id==="wind");
const U=()=>SPEED[S.units];
const spd=x=>x===x?(x*U().k).toFixed(U().d):"–";
const fmt=(x,d=0)=>x===x?x.toFixed(d):"–";
const card=d=>CARD[Math.round(((d%360)+360)%360/22.5)%16];
const beaufort=k=>{for(let i=0;i<BEAUFORT.length;i++)if(k<BEAUFORT[i][0])return[i,BEAUFORT[i][1]];return[12,"Temporal huracanado"]};
const douglas=h=>{for(let i=0;i<DOUGLAS.length;i++)if(h<DOUGLAS[i][0])return[i,DOUGLAS[i][1]];return[9,"Enorme"]};
const unitOf=L=>L.kind==="speed"?U().l:L.u;
const valFmt=(L,x)=>L.kind==="speed"?spd(x):fmt(x,L.d);
const coordStr=(la,lo)=>`${Math.abs(la).toFixed(2)}°${la>=0?"N":"S"} ${Math.abs(lo).toFixed(2)}°${lo>=0?"E":"O"}`;
const dirFromUV=(u,v)=>(Math.atan2(-u,-v)*R2D+360)%360;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
