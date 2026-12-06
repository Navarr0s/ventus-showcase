/* ---------- particles ---------- */
let P=[],PCOL="rgba(244,248,250,.8)";
const PR={x0:0,y0:0,x1:1,y1:1,f:1,FU:[],FV:[],FU1:[],FV1:[]};
function setWant(){if(!D||D.src!=="gfs")return;const g=GRID,inA=!(xl(W)<g.lon0||xl(0)>g.lon0+(g.nx-1)*g.dlon||yl(0)<g.lat0||yl(H)>g.lat0+(g.ny-1)*g.dlat);TL.want.a=inA;TL.want.g=viewBeyond()}
function viewBeyond(){return xl(0)<GRID.lon0||xl(W)>GRID.lon0+(NX-1)*GRID.dlon||yl(H)<GRID.lat0||yl(0)>GRID.lat0+(NY-1)*GRID.dlat}
function updPR(){
  setWant();PR.FU=fieldsFor("U",S.t);PR.FV=fieldsFor("V",S.t);
  const t1=S.f>0&&S.t+1<D.times.length?S.t+1:-1;PR.FU1=t1>=0?fieldsFor("U",t1):[];PR.FV1=t1>=0?fieldsFor("V",t1):[];
  if(PR.FU.some(f=>f.wrap)){PR.x0=0;PR.y0=0;PR.x1=W;PR.y1=H;PR.f=1;return}
  PR.x0=Math.max(0,lx(GRID.lon0));PR.x1=Math.min(W,lx(GRID.lon0+(NX-1)*GRID.dlon));
  PR.y0=Math.max(0,ly(GRID.lat0+(NY-1)*GRID.dlat));PR.y1=Math.min(H,ly(GRID.lat0));
  PR.f=Math.max(0,PR.x1-PR.x0)*Math.max(0,PR.y1-PR.y0)/(W*H||1);
}
function spawn(p){p.x=PR.x0+Math.random()*Math.max(1,PR.x1-PR.x0);p.y=PR.y0+Math.random()*Math.max(1,PR.y1-PR.y0);p.age=Math.random()*70|0;return p}
function initParticles(){const n=Math.round(Math.min(4500,W*H/360));P=Array.from({length:n},()=>spawn({}))}
function clearParticles(){cx.part.clearRect(0,0,W,H)}
function stepParticles(){
  if(!S.parts||!D)return;
  const c=cx.part;
  c.globalCompositeOperation="destination-in";c.fillStyle="rgba(0,0,0,0.9)";c.fillRect(0,0,W,H);c.globalCompositeOperation="source-over";
  if(!D||!S.parts)return;
  const kk=Math.min(V.k,900),h=0.05*Math.pow(100/kk,0.55);
  c.strokeStyle=PCOL;c.lineWidth=1.15;c.beginPath();
  if(!PR.FU.length||!PR.FU[0].a)updPR();
  const np=PR.FU.length?Math.ceil(P.length*Math.max(.06,Math.min(1,PR.f))):0,FU=PR.FU,FV=PR.FV,bl=S.f>0&&PR.FU1.length>0;
  for(let q=0;q<np;q++){const p=P[q];
    if(++p.age>80){spawn(p);p.age=0;continue}
    const la=yl(p.y),lo=xl(p.x);let u=fsample(FU,la,lo);
    if(u!==u){spawn(p);p.age=0;continue}
    let v=fsample(FV,la,lo);if(bl){const u1=fsample(PR.FU1,la,lo),v1=fsample(PR.FV1,la,lo);if(u1===u1&&v1===v1){u+=(u1-u)*S.f;v+=(v1-v)*S.f}}
    const g=kk*h/(111*Math.max(0.2,Math.cos(la*D2R)));
    if(v!==v){spawn(p);p.age=0;continue}
    const nx=p.x+u*g,ny=p.y-v*g;
    c.moveTo(p.x,p.y);c.lineTo(nx,ny);p.x=nx;p.y=ny;
    if(nx<0||ny<0||nx>W||ny>H){spawn(p);p.age=0}
  }
  c.stroke();
}
function loop(){if(!document.hidden&&!TD.on)stepParticles();requestAnimationFrame(loop)}
