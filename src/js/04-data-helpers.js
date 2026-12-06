/* ---------- data helpers ---------- */
function sample(arr,t,lat,lon){
  const fi=(lon-GRID.lon0)/GRID.dlon,fj=(lat-GRID.lat0)/GRID.dlat;
  if(!(fi>=0&&fj>=0&&fi<=NX-1&&fj<=NY-1))return NaN;
  const i0=Math.min(fi|0,NX-2),j0=Math.min(fj|0,NY-2),x=fi-i0,y=fj-j0,b=t*NN+j0*NX+i0;
  const a=[arr[b],arr[b+1],arr[b+NX],arr[b+NX+1]],w=[(1-x)*(1-y),x*(1-y),(1-x)*y,x*y];
  let s=0,ws=0;for(let q=0;q<4;q++)if(a[q]===a[q]){s+=a[q]*w[q];ws+=w[q]}
  return ws>0.08?s/ws:NaN;
}
function derive(){
  if(!D.v)return;
  const nt=D.times.length,n=nt*NN;
  D.U=new Float32Array(n);D.V=new Float32Array(n);D.WX=new Float32Array(n);D.WY=new Float32Array(n);
  const sp=D.v.wind_speed_10m,dr=D.v.wind_direction_10m,wh=D.v.wave_direction;
  for(let q=0;q<n;q++){
    const a=dr[q]*D2R;D.U[q]=-sp[q]*Math.sin(a);D.V[q]=-sp[q]*Math.cos(a);
    const b=wh?wh[q]*D2R:NaN;D.WX[q]=-Math.sin(b);D.WY[q]=-Math.cos(b);
  }
  const vis=D.v.visibility;if(vis){const k=new Float32Array(n);for(let q=0;q<n;q++)k[q]=vis[q]/1000;D.v.vis_km=k}
  const gu=D.v.wind_gusts_10m;if(gu){const gm=new Float32Array(n).fill(NaN);
    for(let p=0;p<NN;p++)for(let t=0;t<nt;t++){let m=-Infinity;const e=Math.min(nt,t+stepsOf(24));for(let u=t;u<e;u++){const x=gu[u*NN+p];if(x>m)m=x}gm[t*NN+p]=m===-Infinity?NaN:m}
    D.v.gust_max24=gm}
  const tt=D.v.temperature_2m,rr=D.v.relative_humidity_2m;if(tt&&rr){const a=new Float32Array(n);for(let q=0;q<n;q++){const t=tt[q],h=rr[q];a[q]=t===t&&h===h?feelsLike(t,h,0):NaN}D.v.heat_index=a}
  const pr=D.v.precipitation;if(pr){for(const[nm,h]of[["rain24",24],["rain72",72]]){const a=new Float32Array(n).fill(NaN),w=stepsOf(h),dt=DT();
    for(let p=0;p<NN;p++)for(let t=0;t<nt-1;t++){let sum=0,ok=0;const e=Math.min(nt-1,t+w);for(let u=t+1;u<=e;u++){const x=pr[u*NN+p];if(x===x){sum+=x*dt;ok++}}if(ok)a[t*NN+p]=sum}
    D.v[nm]=a}}
}
function inLand(lat,lon){
  let inside=false;
  for(const r of LAND){
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
      const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];
      if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;
    }
  }
  return inside;
}
function inRings(rings,lat,lon){
  let inside=false;
  for(const r of rings)for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    const xi=r[i],yi=r[i+1],xj=r[j],yj=r[j+1];
    if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
const KIND={MX:"Estado",US:"Estado",BR:"Estado",VE:"Estado",AR:"Provincia",CA:"Provincia",CU:"Provincia",DO:"Provincia",EC:"Provincia",PA:"Provincia",CR:"Provincia",CO:"Depto.",GT:"Depto.",HN:"Depto.",SV:"Depto.",NI:"Depto.",BO:"Depto.",PY:"Depto.",UY:"Depto.",HT:"Depto.",PE:"Región",CL:"Región"};
let ST=[];
function buildST(d){STATES=d;ST=d.s.map((s,i)=>{let w=180,so=90,e=-180,n=-90;for(const r of s.r)for(let k=0;k<r.length;k+=2){const x=r[k],y=r[k+1];if(x<w)w=x;if(x>e)e=x;if(y<so)so=y;if(y>n)n=y}return{i,n:s.n,id:s.id,cc:s.cc||"MX",country:s.k||"México",kind:KIND[s.cc||"MX"]||"Región",cap:s.c[0],clat:s.c[1],clon:s.c[2],r:s.r,b:[w,so,e,n]}})}
function stateAt(lat,lon){for(const s of ST){const b=s.b;if(lon<b[0]||lon>b[2]||lat<b[1]||lat>b[3])continue;if(inRings(s.r,lat,lon))return s.i}return -1}
function stateNear(lat,lon){
  const i=stateAt(lat,lon);if(i>=0)return i;
  const c=Math.cos(lat*D2R);
  for(let r=0.03;r<=0.15;r+=0.03)for(let k=0;k<16;k++){const a=k/16*2*Math.PI,j=stateAt(lat+r*Math.sin(a),lon+r*Math.cos(a)/c);if(j>=0)return j}
  return -1;
}
const DT=()=>D&&D.dt||1;
const stepsOf=h=>Math.max(1,Math.round(h/DT()));
const GNAME={vis_km:["visibility",0.001]};
const TL={cur:null,sets:{},nt:0,cache:new Map(),pend:new Set(),luts:new Map(),uvc:new Map(),gmc:new Map(),rcc:new Map(),hic:new Map(),loud:new Set(),quiet:false,want:{a:true,g:false},
  init(cur,base){
    this.cur=cur;this.base=base||BUILD.gfs;this.sets={};this.cache.clear();this.pend.clear();this.loud.clear();this.luts.clear();this.uvc.clear();this.gmc.clear();this.rcc.clear();this.hic.clear();
    if(!cur)return;this.nt=cur.times.length;
    for(const id in cur.sets){const st=cur.sets[id];this.sets[id]={id,grid:st.grid,vars:new Set(st.vars),wrap:!!st.wrap,size:st.grid.nx*st.grid.ny}}
  },
  lut(n,sc){const k=`${n}|${sc}`;let l=this.luts.get(k);if(!l){const[lo,hi,pw]=this.cur.q[n];l=new Float32Array(256);for(let i=0;i<255;i++)l[i]=(lo+Math.pow(i/254,pw)*(hi-lo))*sc;l[255]=NaN;this.luts.set(k,l)}return l},
  raw(sid,n,ft){
    const k=`${sid}|${n}|${ft}`,c=this.cache.get(k);
    if(c){this.cache.delete(k);this.cache.set(k,c);return c}
    if(this.pend.has(k)){if(!this.quiet)this.loud.add(k);return null}
    if(this.want[sid]&&ft>=0&&ft<this.nt){
      this.pend.add(k);const run=this.cur.path,size=this.sets[sid].size,quiet=this.quiet;
      getBin(`${this.base}${run}/${sid}/${n}/${ft}.bin`).then(b=>{
        if(!this.cur||this.cur.path!==run||b.length!==size)return;
        this.cache.set(k,b);while(this.cache.size>140)this.cache.delete(this.cache.keys().next().value);if(!quiet||this.loud.has(k))scheduleRedraw();
      }).catch(e=>console.warn("Ventus: mosaico",sid,n,ft,e.message)).finally(()=>{this.pend.delete(k);this.loud.delete(k)});
    }
    return null;
  },
  uv(sid,ft){
    const k=`${sid}|${ft}`,c=this.uvc.get(k);if(c)return c;
    const sp=this.raw(sid,"wind_speed_10m",ft),dr=this.raw(sid,"wind_direction_10m",ft);if(!sp||!dr)return null;
    const Ls=this.lut("wind_speed_10m",1),Ld=this.lut("wind_direction_10m",1),n=sp.length,U=new Float32Array(n),V=new Float32Array(n);
    for(let i=0;i<n;i++){const s=Ls[sp[i]],a=Ld[dr[i]]*D2R;U[i]=-s*Math.sin(a);V[i]=-s*Math.cos(a)}
    const o={U,V};this.uvc.set(k,o);while(this.uvc.size>6)this.uvc.delete(this.uvc.keys().next().value);return o;
  },
  gmax(sid,ft){
    const w=stepsOf(24),k=`${sid}|${ft}|${w}`,c=this.gmc.get(k);if(c)return c;
    const parts=[];for(let f=ft;f<Math.min(this.nt,ft+w);f++)parts.push(this.raw(sid,"wind_gusts_10m",f));
    if(!parts.length||parts.some(p=>!p))return null;
    const n=parts[0].length,m=new Uint8Array(n).fill(255);
    for(const p of parts)for(let i=0;i<n;i++){const q=p[i];if(q!==255&&(m[i]===255||q>m[i]))m[i]=q}
    this.gmc.set(k,m);while(this.gmc.size>4)this.gmc.delete(this.gmc.keys().next().value);return m;
  },
  racc(sid,ft,hours){
    const w=stepsOf(hours),k=`${sid}|${ft}|${w}`,c=this.rcc.get(k);if(c)return c;
    const e=Math.min(this.nt-1,ft+w);if(e<=ft)return null;
    const lut=this.lut("precipitation",1),parts=[];
    for(let f=ft+1;f<=e;f++)parts.push(this.raw(sid,"precipitation",f));
    if(parts.some(p=>!p))return null;
    const n=parts[0].length,m=new Float32Array(n),dt=DT();
    for(let i=0;i<n;i++){let sum=0,ok=0;for(const p of parts){const v=lut[p[i]];if(v===v){sum+=v*dt;ok++}}m[i]=ok?sum:NaN}
    this.rcc.set(k,m);while(this.rcc.size>4)this.rcc.delete(this.rcc.keys().next().value);return m;
  },
  hidx(sid,ft){
    const k=`${sid}|${ft}`,c=this.hic.get(k);if(c)return c;
    const a=this.raw(sid,"temperature_2m",ft),b=this.raw(sid,"relative_humidity_2m",ft);if(!a||!b)return null;
    const la=this.lut("temperature_2m",1),lb=this.lut("relative_humidity_2m",1),m=new Float32Array(a.length);
    for(let i=0;i<m.length;i++){const t=la[a[i]],h=lb[b[i]];m[i]=t===t&&h===h?feelsLike(t,h,0):NaN}
    this.hic.set(k,m);while(this.hic.size>4)this.hic.delete(this.hic.keys().next().value);return m;
  },
  field(sid,name,t){
    const st=this.sets[sid];if(!st||!D)return null;const ft=t+(D.toff||0);if(ft<0||ft>=this.nt)return null;
    const base={g:st.grid,o:0,wrap:st.wrap};
    if(name==="U"||name==="V"){if(!st.vars.has("wind_direction_10m"))return null;const uv=this.uv(sid,ft);return uv?{...base,a:name==="U"?uv.U:uv.V,lut:null}:null}
    if(name==="gust_max24"){if(sid!=="a")return null;const m=this.gmax(sid,ft);return m?{...base,a:m,lut:this.lut("wind_gusts_10m",1)}:null}
    if(name==="rain24"||name==="rain72"){if(sid!=="a"||!st.vars.has("precipitation"))return null;const m=this.racc(sid,ft,name==="rain24"?24:72);return m?{...base,a:m,lut:null}:null}
    if(name==="heat_index"){if(!st.vars.has("temperature_2m")||!st.vars.has("relative_humidity_2m"))return null;const m=this.hidx(sid,ft);return m?{...base,a:m,lut:null}:null}
    if(name==="WX"||name==="WY")return null;
    const[n,sc]=GNAME[name]||[name,1];if(!st.vars.has(n))return null;
    const r=this.raw(sid,n,ft);return r?{...base,a:r,lut:this.lut(n,sc)}:null;
  },
  fields(name,t){const out=[];for(const sid of["a","g"]){const f=this.field(sid,name,t);if(f)out.push(f)}return out}
};
function fieldsFor(name,t){
  if(!D)return[];
  if(D.src==="gfs")return TL.fields(name,t);
  const a=name in D?D[name]:D.v[name];return a?[{g:GRID,a,o:t*NN,lut:null,wrap:false}]:[];
}
function fval(f,lat,lon){
  const g=f.g;let fi=(lon-g.lon0)/g.dlon;const fj=(lat-g.lat0)/g.dlat;
  if(!(fj>=0&&fj<=g.ny-1))return undefined;
  if(f.wrap)fi=((fi%g.nx)+g.nx)%g.nx;else if(!(fi>=0&&fi<=g.nx-1))return undefined;
  const i0=f.wrap?Math.min(fi|0,g.nx-1):Math.min(fi|0,g.nx-2),j0=Math.min(fj|0,g.ny-2),x=fi-i0,y=fj-j0,i1=f.wrap?(i0+1)%g.nx:i0+1;
  const b0=f.o+j0*g.nx,b1=b0+g.nx,a=f.a,L=f.lut;
  let a0=a[b0+i0],a1=a[b0+i1],a2=a[b1+i0],a3=a[b1+i1];if(L){a0=L[a0];a1=L[a1];a2=L[a2];a3=L[a3]}
  const w0=(1-x)*(1-y),w1=x*(1-y),w2=(1-x)*y,w3=x*y;let sm=0,ws=0;
  if(a0===a0){sm+=a0*w0;ws+=w0}if(a1===a1){sm+=a1*w1;ws+=w1}if(a2===a2){sm+=a2*w2;ws+=w2}if(a3===a3){sm+=a3*w3;ws+=w3}
  return ws>0.08?sm/ws:NaN;
}
function fsample(fs,lat,lon){for(const f of fs){const v=fval(f,lat,lon);if(v!==undefined)return v}return NaN}
const inGrid=(la,lo)=>la>=GRID.lat0&&la<=GRID.lat0+(NY-1)*GRID.dlat&&lo>=GRID.lon0&&lo<=GRID.lon0+(NX-1)*GRID.dlon;
