/* ---------- drawing ---------- */
function landPath(c){c.beginPath();for(const r of LAND){c.moveTo(lx(r[0]),ly(r[1]));for(let i=2;i<r.length;i+=2)c.lineTo(lx(r[i]),ly(r[i+1]));c.closePath()}}
const TILES=new Map();let tilesOk=false,rafTiles=0;
function tileStyles(){return isLight()?["light_nolabels","light_only_labels"]:["dark_nolabels","dark_only_labels"]}
const KMAX=94000;
function tileCap(){const vis=(W/181+2)*(H/181+2)*2;return Math.max(110,Math.min(DPR>1?300:420,Math.ceil(vis*(DPR>1?1.3:1.7))))}
function tileZ(){return Math.max(0,Math.min(18,Math.round(Math.log2(V.k*360/256))))}
function getTile(style,z,x,y){
  const key=`${style}/${z}/${x}/${y}`;let im=TILES.get(key);
  if(im){TILES.delete(key);TILES.set(key,im);return im}
  im=new Image();im.decoding="async";
  im.onload=()=>{if(!rafTiles)rafTiles=requestAnimationFrame(()=>{rafTiles=0;drawBase();drawLabels()})};
  im.onerror=()=>{im._err=1;setTimeout(()=>{if(TILES.get(key)===im)TILES.delete(key)},4000+Math.random()*4000)};
  im.src=`${BUILD.tiles}/${style}/${z}/${x}/${y}${DPR>1?"@2x":""}.png?c=2`;
  TILES.set(key,im);
  const cap=tileCap();if(TILES.size>cap){let n=TILES.size-Math.round(cap*.8);for(const k of TILES.keys()){TILES.delete(k);if(--n<=0)break}}
  return im;
}
function drawTiles(c,style){
  const z=tileZ(),n=2**z;
  const tx0=Math.floor((xl(0)+180)/360*n),tx1=Math.floor((xl(W)+180)/360*n);
  const myTop=V.my+(H/2)/V.k,myBot=V.my-(H/2)/V.k;
  const ty0=Math.max(0,Math.floor((1-myTop*D2R/Math.PI)/2*n)),ty1=Math.min(n-1,Math.floor((1-myBot*D2R/Math.PI)/2*n));
  const ex=tx=>Math.round(lx(tx/n*360-180)),ey=ty=>Math.round(H/2-((1-2*ty/n)*180-V.my)*V.k);
  for(let ty=ty0;ty<=ty1;ty++){
    const y0=ey(ty),y1=ey(ty+1);
    for(let tx=tx0;tx<=tx1;tx++){
      const xx=((tx%n)+n)%n,im=getTile(style,z,xx,ty),x0=ex(tx);
      if(im.complete&&im.naturalWidth&&!im._err){c.drawImage(im,x0,y0,ex(tx+1)-x0,y1-y0);continue}
      if(z>=3)getTile(style,z-2,xx>>2,ty>>2);
      for(let d=1;d<=4&&z-d>=0;d++){const pz=z-d,px=xx>>d,py=ty>>d,pim=TILES.get(`${style}/${pz}/${px}/${py}`);
        if(pim&&pim.complete&&pim.naturalWidth&&!pim._err){const f=pim.naturalWidth/2**d;c.drawImage(pim,(xx-(px<<d))*f,(ty-(py<<d))*f,f,f,x0,y0,ex(tx+1)-x0,y1-y0);break}}
    }
  }
}
function drawBase(){
  const c=cx.base;c.fillStyle=col("--sea");c.fillRect(0,0,W,H);
  c.fillStyle=col("--land");landPath(c);c.fill("evenodd");
  if(vecActive())vecSync();
  else if(tilesOk)drawTiles(c,tileStyles()[0]);
}
const stormMode=()=>!!(S.cyclones&&S.storm);
function drawBorders(c){
  const w=V.k>220?1.3:V.k>60?1:.8,sm=stormMode(),light=isLight();
  c.save();c.lineJoin="round";c.beginPath();
  for(const l of STATES.l){c.moveTo(lx(l[0]),ly(l[1]));for(let i=2;i<l.length;i+=2)c.lineTo(lx(l[i]),ly(l[i+1]))}
  if(sm){c.strokeStyle=light?"rgba(255,255,255,.7)":"rgba(5,10,14,.7)";c.lineWidth=w*1.5+2.4;c.stroke();c.strokeStyle=light?"rgba(20,34,46,.9)":"rgba(240,246,250,.92)";c.lineWidth=w*1.5}
  else{c.strokeStyle=col("--st-line");c.lineWidth=w}
  c.stroke();c.restore();
}
function drawLabels(){
  const c=cx.lbl;c.clearRect(0,0,W,H);
  if(tilesOk&&!vecActive())drawTiles(c,tileStyles()[1]);
  if(S.borders||stormMode())drawBorders(c);
  if(!tilesOk&&!vecActive()&&!S.borders&&!stormMode())return;
  const sx=lx(S.sel.lon),sy=ly(S.sel.lat);if(sx<-40||sx>W+40||sy<-40||sy>H+40)return;
  const hy=sy-22,g=c.createRadialGradient(sx,hy,9,sx,hy,17);g.addColorStop(0,"rgba(0,0,0,.92)");g.addColorStop(1,"rgba(0,0,0,0)");
  c.save();c.globalCompositeOperation="destination-out";c.fillStyle=g;c.beginPath();c.arc(sx,hy,17,0,7);c.fill();c.restore();
}