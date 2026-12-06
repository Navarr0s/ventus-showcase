/* ---------- satélite: NASA GIBS, GOES GeoColor ---------- */
function satTimes(x,from){
  const m=/<Domain>([^<]*)<\/Domain>/.exec(x||""),out=[];if(!m)return out;
  for(const p of m[1].split(",")){
    const q=p.split("/"),a=Date.parse(q[0]),b=Date.parse(q[1]||q[0]),per=/PT(\d+)M/.exec(q[2]||""),st=(per?+per[1]:10)*60000;
    if(!(b>=from))continue;
    for(let t=Math.max(a,Math.ceil(from/st)*st);t<=b;t+=st)out.push(t);
  }
  return out.sort((u,v)=>u-v);
}
const satPick=(arr,t)=>{let best=0;for(const x of arr)if(x<=t&&x>t-1800000)best=x;return best};
const satIso=t=>new Date(t).toISOString().replace(".000Z","Z");
const SAT={frames:[],i:-1,at:0,busy:false,playing:false,timer:0,raf:0,wait:0,tiles:new Map(),N:10,STEP:20*60000,SEAM:-100,EMAX:20,
  async load(force){
    if(!BUILD.sat||this.busy||(!force&&this.frames.length&&Date.now()-this.at<300000))return;
    this.busy=true;
    try{
      const now=Date.now(),day=k=>new Date(now+k*864e5).toISOString().slice(0,10),rg=`${day(-1)}--${day(1)}`;
      const[w,e]=await Promise.all(["w","e"].map(s=>fetch(`${BUILD.sat}times/${s}/${rg}.xml`).then(x=>x.ok?x.text():"").catch(()=>"")));
      const from=now-5*3600000,tw=satTimes(w,from),te=satTimes(e,from),lw=tw.at(-1)||0,le=te.at(-1)||0,last=lw&&le?Math.min(lw,le):lw||le;
      if(!last||last>now+600000)throw new Error("sin tiempos");
      const fr=[];
      for(let k=this.N-1;k>=0;k--){const t=last-k*this.STEP,pw=satPick(tw,t),pe=satPick(te,t);if(pw||pe)fr.push({t:satIso(t),w:pw?satIso(pw):null,e:pe?satIso(pe):null})}
      if(!fr.length)throw new Error("sin tiempos");
      const changed=!this.frames.length||fr.at(-1).t!==this.frames.at(-1).t;
      this.frames=fr;this.at=now;if(changed&&!this.playing||this.i<0||this.i>=fr.length)this.i=fr.length-1;
    }catch(err){this.at=Date.now()-240000;if(!this.frames.length&&layer().sat)toast("No se pudo obtener la imagen de satélite. Reintento en un minuto.")}
    finally{this.busy=false;if(layer().sat){this.ui();drawOverlay()}}
  },
  url(s,t,z,x,y){return`${BUILD.sat}${s}/${t}/${z}/${y}/${x}.png?c=2`},
  ok(im){return!!(im&&im.complete&&im.naturalWidth&&!im._err)},
  tile(s,t,z,x,y,quiet){
    const k=`${s}/${t}/${z}/${x}/${y}`;let im=this.tiles.get(k);
    if(im){this.tiles.delete(k);this.tiles.set(k,im);return im}
    im=new Image();im.decoding="async";
    im.onload=()=>{if(!quiet&&layer().sat&&!this.raf)this.raf=requestAnimationFrame(()=>{this.raf=0;drawOverlay()})};
    im.onerror=()=>{im._err=1;setTimeout(()=>{if(this.tiles.get(k)===im){this.tiles.delete(k);if(!quiet&&layer().sat&&!this.playing)drawOverlay()}},8000)};
    im.src=this.url(s,t,z,x,y);this.tiles.set(k,im);
    const cap=Math.max(160,Math.min(DPR>1?320:480,Math.ceil((W/181+2)*(H/181+2)*(this.playing?this.N:3))));if(this.tiles.size>cap){let n=this.tiles.size-Math.round(cap*.85);for(const kk of this.tiles.keys()){this.tiles.delete(kk);if(--n<=0)break}}
    return im;
  },
  visit(z,cb){
    const n=2**z,tx0=Math.floor((xl(0)+180)/360*n),tx1=Math.floor((xl(W)+180)/360*n);
    const myTop=V.my+(H/2)/V.k,myBot=V.my-(H/2)/V.k;
    const ty0=Math.max(0,Math.floor((1-myTop*D2R/Math.PI)/2*n)),ty1=Math.min(n-1,Math.floor((1-myBot*D2R/Math.PI)/2*n));
    const inE=(a,b)=>b>this.SEAM&&a<this.EMAX,allE=(a,b)=>a>=this.SEAM&&b<=this.EMAX;
    for(let ty=ty0;ty<=ty1;ty++)for(let tx=tx0;tx<=tx1;tx++){
      const xx=((tx%n)+n)%n,a=xx/n*360-180,b=(xx+1)/n*360-180;
      if(!allE(a,b))cb("w",tx,xx,ty);
      if(inE(a,b))cb("e",tx,xx,ty);
    }
  },
  zoom(){return Math.max(1,Math.min(7,tileZ()))},
  ready(F){let ok=true;const z=this.zoom();this.visit(z,(s,tx,xx,ty)=>{if(F[s]){const im=this.tile(s,F[s],z,xx,ty,true);if(!this.ok(im)&&!im._err)ok=false}});return ok},
  draw(c){
    if(!this.frames.length||Date.now()-this.at>300000)this.load();
    if(!this.frames.length)return;
    const F=this.frames[this.i],P=this.prevF,z=this.zoom(),n=2**z;
    const ex=tx=>Math.round(lx(tx/n*360-180)),ey=ty=>Math.round(H/2-((1-2*ty/n)*180-V.my)*V.k);
    const clipE=()=>{c.beginPath();for(let w=-1;w<=1;w++){const xa=lx(this.SEAM+w*360),xb=lx(this.EMAX+w*360);c.rect(xa,0,xb-xa,H)}c.clip()};
    const put=(s,tx,xx,ty)=>{
      const t=F[s];if(!t)return;
      const x0=ex(tx),y0=ey(ty),w=ex(tx+1)-x0,h=ey(ty+1)-y0,im=this.tile(s,t,z,xx,ty);
      if(this.ok(im)){c.drawImage(im,x0,y0,w,h);return}
      const pv=P&&P[s]&&this.tiles.get(`${s}/${P[s]}/${z}/${xx}/${ty}`);if(this.ok(pv)){c.drawImage(pv,x0,y0,w,h);return}
      if(im._err){for(let q=1;q<this.frames.length;q++)for(const j of[this.i-q,this.i+q]){const G=this.frames[j],o=G&&G[s]&&this.tiles.get(`${s}/${G[s]}/${z}/${xx}/${ty}`);if(this.ok(o)){c.drawImage(o,x0,y0,w,h);return}}}
      for(let d=1;d<=4&&z-d>=0;d++){
        const pz=z-d,px=xx>>d,py=ty>>d,pim=this.tiles.get(`${s}/${t}/${pz}/${px}/${py}`);
        if(this.ok(pim)){const f=256/2**d;c.drawImage(pim,(xx-(px<<d))*f,(ty-(py<<d))*f,f,f,x0,y0,w,h);return}
      }
    };
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
    this.visit(z,(s,tx,xx,ty)=>{if(s==="w")put(s,tx,xx,ty)});
    clipE();this.visit(z,(s,tx,xx,ty)=>{if(s==="e")put(s,tx,xx,ty)});
    c.restore();
    const BL=4,ST=6;
    for(let k=1;k<ST;k++){
      const a0=this.SEAM-BL+(k-1)*BL/ST,a1=a0+BL/ST;
      c.save();c.globalAlpha=k/ST;c.beginPath();for(let w=-1;w<=1;w++){const xa=lx(a0+w*360),xb=lx(a1+w*360);c.rect(xa,0,xb-xa,H)}c.clip();
      this.visit(z,(s,tx,xx,ty)=>{const lo0=xx/n*360-180,lo1=(xx+1)/n*360-180;if(s==="w"&&lo1>this.SEAM-BL&&lo0<this.SEAM)put("e",tx,xx,ty)});
      c.restore();
    }
    if(z>1){const pz=Math.max(1,z-3);this.visit(pz,(s,tx,xx,ty)=>{if(F[s])this.tile(s,F[s],pz,xx,ty,true)})}
  },
  ui(){
    const box=$("#lgTicks");if(!box)return;
    if(!this.frames.length){box.innerHTML=`<span>${BUILD.sat?"Cargando imagen…":"No disponible"}</span>`;return}
    const t=new Date(this.frames[this.i].t),ago=Math.max(0,Math.round((Date.now()-t)/60000));
    const hh=t.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit",hour12:false});
    const agoS=ago<60?`hace ${ago} min`:`hace ${Math.floor(ago/60)} h ${String(ago%60).padStart(2,"0")} min`;
    if(!box.querySelector(".satbtn"))box.innerHTML=`<button class="satbtn" id="satPlay" type="button"></button><span id="satT" aria-live="off"></span>`;
    const b=$("#satPlay");b.innerHTML=`<svg class="i"><use href="#i-${this.playing?"pause":"play"}"/></svg>`;
    b.setAttribute("aria-label",this.playing?"Detener animación del satélite":"Animar las últimas 3 horas");b.title=b.getAttribute("aria-label");
    b.onclick=()=>this.playing?this.stop():this.play();
    $("#satT").textContent=`${hh} · ${agoS}${this.playing?` · ${this.i+1}/${this.frames.length}`:""}`;
  },
  play(){
    if(!this.frames.length)return;
    this.playing=true;this.i=0;this.wait=0;this.ui();drawOverlay();
    for(const t of this.frames)this.ready(t);
    clearInterval(this.timer);
    this.timer=setInterval(()=>{
      const last=this.i===this.frames.length-1;
      if(last&&++this.wait<3)return;
      const ni=last?0:this.i+1;
      if(!this.ready(this.frames[ni])&&++this.wait<8)return;
      this.wait=0;this.prevF=this.frames[this.i];this.i=ni;this.ui();drawOverlay();
    },reduceMotion?1200:550);
  },
  stop(){
    if(!this.playing)return;
    clearInterval(this.timer);this.playing=false;this.i=this.frames.length-1;this.prevF=null;this.ui();if(layer().sat)drawOverlay();
  }
};
if(/[?&]debug=1\b/.test(location.search))window.__V={positionLayers:()=>positionLayers(),get ISO(){return ISO},resetIso(){ISO=null},drawTop,drawOverlay,S,SAT,LAYERS,V,get OBS(){return OBS},get REPS(){return REPS},get SER(){return SER},updatePanel:(f)=>updatePanel(f),select:(...a)=>select(...a),showObsCard:(...a)=>showObsCard(...a),lx:(...a)=>lx(...a),ly:(...a)=>ly(...a),get TD(){return TD},setToday:(o)=>setToday(o),setPT:(j)=>{PT=j},renderToday:()=>renderToday(),get RT(){return RT},rtCalc:()=>rtCalc(),rtOpen:()=>rtOpen(),rtEval:(...a)=>rtEval(...a)};