/* ---------- WebGL: capa de color del mapa ---------- */
const GLR=(()=>{
  const cnv=document.createElement("canvas");let gl=null;
  if(/[?&]gl=0\b/.test(location.search))return{ok:false};
  try{gl=cnv.getContext("webgl",{premultipliedAlpha:false,antialias:false,alpha:true})}catch(e){gl=null}
  if(!gl)return{ok:false};
  const VS="attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS=`precision highp float;
uniform vec2 uRes;uniform vec3 uView;uniform float uDpr,uF,uAlpha;
uniform sampler2D uLut,tA0,tA1,tG0,tG1;
uniform vec4 uGA,uGG;uniform vec2 uSA,uSG;uniform vec4 uHas;
const float D2R=0.017453292519943295,R2D=57.29577951308232;
vec2 samp(sampler2D t,vec4 g,vec2 sz,float wrap,float lat,float lon){
  float fi=(lon-g.x)/g.z,fj=(lat-g.y)/g.w;
  if(fj<0.||fj>sz.y-1.)return vec2(0.,-1.);
  if(wrap>.5){fi=mod(fi,sz.x);}else if(fi<0.||fi>sz.x-1.)return vec2(0.,-1.);
  float i0=floor(fi),j0=min(floor(fj),sz.y-2.);if(wrap<.5)i0=min(i0,sz.x-2.);
  float x=fi-i0,y=fj-j0,i1=wrap>.5?mod(i0+1.,sz.x):i0+1.;
  float a0=texture2D(t,vec2((i0+.5)/sz.x,(j0+.5)/sz.y)).r*255.,a1=texture2D(t,vec2((i1+.5)/sz.x,(j0+.5)/sz.y)).r*255.;
  float a2=texture2D(t,vec2((i0+.5)/sz.x,(j0+1.5)/sz.y)).r*255.,a3=texture2D(t,vec2((i1+.5)/sz.x,(j0+1.5)/sz.y)).r*255.;
  float w0=(1.-x)*(1.-y),w1=x*(1.-y),w2=(1.-x)*y,w3=x*y,s=0.,ws=0.;
  if(a0<254.5){s+=a0*w0;ws+=w0;}if(a1<254.5){s+=a1*w1;ws+=w1;}if(a2<254.5){s+=a2*w2;ws+=w2;}if(a3<254.5){s+=a3*w3;ws+=w3;}
  if(ws<.08)return vec2(0.,0.);
  return vec2(s/ws/254.,1.);
}
void main(){
  float x=gl_FragCoord.x/uDpr,y=uRes.y-gl_FragCoord.y/uDpr;
  float lon=(x-uRes.x*.5)/uView.z+uView.x,my=uView.y-(y-uRes.y*.5)/uView.z;
  float lat=(2.*atan(exp(my*D2R))-1.5707963267948966)*R2D;
  vec2 v0=vec2(0.,-1.),v1=vec2(0.,-1.);
  if(uHas.x>.5)v0=samp(tA0,uGA,uSA,0.,lat,lon);
  if(v0.y<0.&&uHas.z>.5)v0=samp(tG0,uGG,uSG,1.,lat,lon);
  if(uF>0.){if(uHas.y>.5)v1=samp(tA1,uGA,uSA,0.,lat,lon);if(v1.y<0.&&uHas.w>.5)v1=samp(tG1,uGG,uSG,1.,lat,lon);}
  float v;bool ok0=v0.y>.5,ok1=v1.y>.5;
  if(ok0&&ok1)v=mix(v0.x,v1.x,uF);else if(ok0)v=v0.x;else if(ok1&&uF>0.)v=v1.x;else discard;
  vec4 c=texture2D(uLut,vec2((v*255.+.5)/256.,.5));
  gl_FragColor=vec4(c.rgb,c.a*uAlpha);
}`;
  const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  let prog;
  try{prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,VS));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog))}
  catch(e){console.warn("Ventus: WebGL no disponible, se usa el modo clásico",e);return{ok:false}}
  gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const ap=gl.getAttribLocation(prog,"p");gl.enableVertexAttribArray(ap);gl.vertexAttribPointer(ap,2,gl.FLOAT,false,0,0);
  const U={};for(const n of["uRes","uView","uDpr","uF","uAlpha","uLut","tA0","tA1","tG0","tG1","uGA","uGG","uSA","uSG","uHas"])U[n]=gl.getUniformLocation(prog,n);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  const mkTex=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
  const lutTex=mkTex();let lutKey="";
  const dummy=mkTex();gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,1,1,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,new Uint8Array([255]));
  const texCache=new Map();
  function dataTex(f,L){
    const key=f.a;let per=texCache.get(key);const lk=`${L.id}|${L.min}|${L.max}`;
    if(per&&per.has(lk)){texCache.delete(key);texCache.set(key,per);return per.get(lk)}
    const span=L.max-L.min,map=new Uint8Array(256);
    for(let q=0;q<256;q++){const v=f.lut?f.lut[q]:NaN;map[q]=v===v?Math.max(0,Math.min(254,Math.round((v-L.min)/span*254))):255}
    const src=f.a,n=src.length,out=new Uint8Array(n);for(let i=0;i<n;i++)out[i]=map[src[i]];
    const t=mkTex();gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,f.g.nx,f.g.ny,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,out);
    if(!per){per=new Map();texCache.set(key,per)}per.set(lk,t);
    while(texCache.size>40){const[k0,m0]=texCache.entries().next().value;for(const tx of m0.values())gl.deleteTexture(tx);texCache.delete(k0)}
    return t;
  }
  function bind(unit,uni,tex){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(U[uni],unit)}
  cnv.className="layer";cnv.id="ovlgl";cnv.setAttribute("aria-hidden","true");cv.ovl.after(cnv);
  return{ok:true,canvas:cnv,
    clear(){gl.viewport(0,0,cnv.width,cnv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)},
    draw(L,fs,fs1,fr,alpha){
      const w=Math.round(W*DPR),h=Math.round(H*DPR);if(cnv.width!==w||cnv.height!==h){cnv.width=w;cnv.height=h}
      gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      const lk=`${L.id}|${isLight()}`;
      if(lk!==lutKey){gl.bindTexture(gl.TEXTURE_2D,lutTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(L.lut));lutKey=lk}
      const pick=(arr,wrap)=>(arr||[]).find(f=>!!f.wrap===wrap&&f.a instanceof Uint8Array)||null;
      const a0=pick(fs,false),g0=pick(fs,true),a1=fr>0?pick(fs1,false):null,g1=fr>0?pick(fs1,true):null;
      if(!a0&&!g0)return false;
      const xA0=a0?dataTex(a0,L):dummy,xA1=a1?dataTex(a1,L):dummy,xG0=g0?dataTex(g0,L):dummy,xG1=g1?dataTex(g1,L):dummy;
      bind(0,"uLut",lutTex);bind(1,"tA0",xA0);bind(2,"tA1",xA1);bind(3,"tG0",xG0);bind(4,"tG1",xG1);
      const ga=(a0||a1||{g:GRID}).g,gg=(g0||g1||{g:{lon0:-180,lat0:-90,dlon:.5,dlat:.5,nx:720,ny:361}}).g;
      gl.uniform2f(U.uRes,W,H);gl.uniform3f(U.uView,V.lon,V.my,V.k);gl.uniform1f(U.uDpr,DPR);gl.uniform1f(U.uF,fr>0?fr:0);gl.uniform1f(U.uAlpha,alpha);
      gl.uniform4f(U.uGA,ga.lon0,ga.lat0,ga.dlon,ga.dlat);gl.uniform2f(U.uSA,ga.nx,ga.ny);
      gl.uniform4f(U.uGG,gg.lon0,gg.lat0,gg.dlon,gg.dlat);gl.uniform2f(U.uSG,gg.nx,gg.ny);
      gl.uniform4f(U.uHas,a0?1:0,a1?1:0,g0?1:0,g1?1:0);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      return true;
    }};
})();
function drawOverlay(){
  const c=cx.ovl;c.clearRect(0,0,W,H);
  if(layer().sat){if(GLR.ok)GLR.clear();SAT.draw(c);return}
  if(!D){if(GLR.ok)GLR.clear();return}
  const L=layer();setWant();const fs=fieldsFor(L.v,S.t),fr=S.f,fs1=fr>0&&S.t+1<D.times.length?fieldsFor(L.v,S.t+1):null;if(S.playing){TL.quiet=true;try{fieldsFor(L.v,Math.min(D.times.length-1,S.t+(fr>0?2:1)))}finally{TL.quiet=false}}if(!fs.length){if(GLR.ok)GLR.clear();return}
  const zf=V.k>3000?Math.max(.42,1-Math.log2(V.k/3000)*.2):1,blend=fs1&&fs1.length,alpha=(L.marine?0.92:(isLight()?0.72:0.8))*zf*(stormMode()?0.78:1);
  if(GLR.ok&&D.src==="gfs"&&GLR.draw(L,fs,fs1,fr,alpha))return;
  if(GLR.ok)GLR.clear();
  const st=W>900?4:3,ow=Math.ceil(W/st),oh=Math.ceil(H/st);
  if(off.width!==ow||off.height!==oh){off.width=ow;off.height=oh}
  const img=offx.createImageData(ow,oh),px=img.data,t=S.t,span=L.max-L.min;
  const lons=new Float32Array(ow);for(let x=0;x<ow;x++)lons[x]=xl(x*st+st/2);
  for(let y=0;y<oh;y++){
    const la=yl(y*st+st/2);
    for(let x=0;x<ow;x++){
      let v=fsample(fs,la,lons[x]);if(blend){const v1=fsample(fs1,la,lons[x]);if(v1===v1)v=v===v?v+(v1-v)*fr:v1}if(v!==v)continue;
      const li=Math.max(0,Math.min(255,Math.round((v-L.min)/span*255)))*4,o=(y*ow+x)*4;
      px[o]=L.lut[li];px[o+1]=L.lut[li+1];px[o+2]=L.lut[li+2];px[o+3]=L.lut[li+3];
    }
  }
  offx.putImageData(img,0,0);
  c.save();c.globalAlpha=alpha;c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";c.drawImage(off,0,0,W,H);c.restore();
  if(L.marine){c.save();c.globalCompositeOperation="destination-out";landPath(c);c.fill("evenodd");c.restore()}
}
function panelLeftEdge(){return isMobile()||S.clean||S.pnlHide?W:W-376-16}
function drawTop(){
  const c=cx.top;c.clearRect(0,0,W,H);
  c.strokeStyle=col("--grat");c.lineWidth=1;c.beginPath();
  const g=V.k>160?1:V.k>40?2:V.k>15?5:V.k>6?10:30;
  const lo0=Math.ceil(xl(0)/g)*g,la0=Math.ceil(yl(H)/g)*g;
  for(let lo=lo0;lo<xl(W);lo+=g){const x=Math.round(lx(lo))+.5;c.moveTo(x,0);c.lineTo(x,H)}
  for(let la=la0;la<yl(0);la+=g){const y=Math.round(ly(la))+.5;c.moveTo(0,y);c.lineTo(W,y)}
  c.stroke();
  if(!tilesOk&&!vecActive()){c.strokeStyle=col("--coast");c.globalAlpha=.7;c.lineWidth=1;landPath(c);c.stroke();c.globalAlpha=1}
  c.font=`500 10px ${col("--f-num")}`;c.fillStyle=col("--grat-lbl");c.textBaseline="bottom";
  const mobile=isMobile(),gx=mobile?6:panelLeftEdge()-50;
  for(let la=la0;la<yl(0);la+=g){const y=ly(la);if(y<140||y>H-150)continue;c.fillText(la===0?"0°":`${Math.abs(la)}°${la>0?"N":"S"}`,gx,y-2)}
  c.textBaseline="top";
  for(let lo=lo0;lo<xl(W);lo+=g){const x=lx(lo);if(x<210||x>panelLeftEdge()-60)continue;c.fillText(lo===0||Math.abs(lo)===180?`${Math.abs(lo)}°`:`${Math.abs(lo)}°${lo<0?"O":"E"}`,x+3,mobile?H*0.42:H*0.12)}
  const lvl=V.k<60?1:V.k<100?2:V.k<170?3:4;
  c.textBaseline="middle";
  if(!tilesOk&&!vecActive()&&V.k>=12)for(const[n,la,lo,p]of CITIES){
    if(p>lvl)continue;const x=lx(lo),y=ly(la);if(x<0||x>W||y<0||y>H)continue;
    c.fillStyle=col("--fg");c.beginPath();c.arc(x,y,p===0?3.2:2.2,0,7);c.fill();
    c.font=`${p===0?700:500} ${p===0?13:11.5}px ${col("--f-ui")}`;
    const sx0=lx(S.sel.lon),sy0=ly(S.sel.lat),dx=Math.abs(x-sx0)<12&&Math.abs(y-sy0)<12?20:6;
    c.lineWidth=3;c.lineJoin="round";c.strokeStyle=col("--halo");c.strokeText(n,x+dx,y);c.fillStyle=p===0?col("--fg"):col("--city2");c.fillText(n,x+dx,y);
  }
  if(V.k<45){
    const x0=lx(GRID.lon0),x1=lx(GRID.lon0+(NX-1)*GRID.dlon),y0=ly(GRID.lat0+(NY-1)*GRID.dlat),y1=ly(GRID.lat0);
    c.save();c.setLineDash([5,4]);c.strokeStyle=col("--cov");c.lineWidth=1.2;c.strokeRect(x0,y0,x1-x0,y1-y0);c.setLineDash([]);
    c.font=`600 10.5px ${col("--f-ui")}`;c.fillStyle=col("--cov");c.textBaseline="bottom";c.fillText(D&&D.src==="gfs"?"DETALLE 0.25° · AMÉRICAS":"ZONA CON PRONÓSTICO",x0+2,y0-4);c.restore();
  }
  if(S.iso&&D)drawIsobars(c);
  if(S.wind==="arrows"&&D)drawArrows(c);
  if(S.state!=null){
    const s=ST[S.state];c.save();c.lineJoin="round";c.beginPath();
    for(const r of s.r){c.moveTo(lx(r[0]),ly(r[1]));for(let i=2;i<r.length;i+=2)c.lineTo(lx(r[i]),ly(r[i+1]));c.closePath()}
    c.strokeStyle=col("--halo");c.lineWidth=4;c.stroke();c.strokeStyle=col("--mark");c.lineWidth=1.8;c.stroke();c.restore();
  }
  if(S.obs)drawObs(c);
  if(S.rayos&&typeof drawRayos==="function")drawRayos(c);
  if(S.cams&&typeof drawCams==="function")drawCams(c);
  if(S.reps)drawReps(c);
  drawStorms(c);
  if(S.me&&Date.now()-S.me.t<1800000){const x=lx(S.me.lon),y=ly(S.me.lat),r=S.me.acc*V.k/(111320*Math.max(.2,Math.cos(S.me.lat*D2R)));
    c.save();if(r>8&&r<Math.max(W,H)){c.beginPath();c.arc(x,y,r,0,7);c.fillStyle="rgba(66,133,244,.15)";c.strokeStyle="rgba(66,133,244,.5)";c.lineWidth=1;c.fill();c.stroke()}
    c.beginPath();c.arc(x,y,6,0,7);c.fillStyle="#4285f4";c.strokeStyle="#fff";c.lineWidth=2.5;c.fill();c.stroke();c.restore()}
  rtDraw(c);
  if(!RT.on)drawPin(c,lx(S.sel.lon),ly(S.sel.lat));
}
function drawPin(c,x,y){
  const halo=col("--halo"),mk=col("--mark"),hy=y-22;
  c.save();c.lineJoin="round";
  c.beginPath();c.arc(x,y,3.2,0,7);c.fillStyle=mk;c.strokeStyle=halo;c.lineWidth=2;c.fill();c.stroke();
  c.beginPath();c.moveTo(x,y-6);c.bezierCurveTo(x-2.5,y-10,x-10,y-14,x-10,hy);c.arc(x,hy,10,Math.PI,0);c.bezierCurveTo(x+10,y-14,x+2.5,y-10,x,y-6);c.closePath();
  c.fillStyle=mk;c.strokeStyle=halo;c.lineWidth=2.5;c.stroke();c.fill();
  c.beginPath();c.arc(x,hy,3.8,0,7);c.fillStyle=halo;c.fill();
  c.restore();
}
function drawArrows(c){
  const step=46,FU=fieldsFor("U",S.t),FV=fieldsFor("V",S.t);c.strokeStyle=col("--arrow");c.lineWidth=1.3;c.beginPath();
  for(let y=step;y<H;y+=step)for(let x=step/2;x<W;x+=step){
    const la=yl(y),lo=xl(x),u=fsample(FU,la,lo),v=fsample(FV,la,lo);if(u!==u||v!==v)continue;
    const s=Math.hypot(u,v)||1e-6,len=Math.min(18,6+s*0.35),ux=u/s,vy=-v/s;
    const x2=x+ux*len/2,y2=y+vy*len/2,x1=x-ux*len/2,y1=y-vy*len/2;
    c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x2-ux*5-vy*3,y2-vy*5+ux*3);c.moveTo(x2,y2);c.lineTo(x2-ux*5+vy*3,y2-vy*5-ux*3);
  }
  c.stroke();
}
let rafRedraw=0;
function redraw(){drawBase();drawOverlay();drawLabels();drawTop();updPR();clearParticles()}
function scheduleRedraw(){if(!rafRedraw)rafRedraw=requestAnimationFrame(()=>{rafRedraw=0;redraw();writeHash()})}
