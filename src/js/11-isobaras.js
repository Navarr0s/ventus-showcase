/* ---------- isobaras ---------- */
let ISO=null;const ISODEC=new WeakMap();
function isoDec(F){
  if(!F.lut)return{a:F.a,o:F.o};
  let d=ISODEC.get(F.a);if(d)return d;
  const n=F.g.nx*F.g.ny,a=new Float32Array(n),L=F.lut,src=F.a,o=F.o;for(let i=0;i<n;i++)a[i]=L[src[o+i]];
  d={a,o:0};ISODEC.set(F.a,d);return d;
}
function isoBuild(f,f1,fr,st,i0,i1,j0,j1){
  const g=f.g,nx=g.nx,ny=g.ny,cols=Math.floor((i1-i0)/st)+1,rows=Math.floor((j1-j0)/st)+1,Z=new Float32Array(cols*rows);
  const D0=isoDec(f),D1=f1?isoDec(f1):null;
  const blk=(Dd,i,j)=>{const A=Dd.a,o=Dd.o;let s=0,n=0;for(let q=0;q<st;q++){const jj=j+q;if(jj<0||jj>=ny)continue;const row=o+jj*nx;for(let p=0;p<st;p++){let ii=i+p;if(f.wrap)ii=((ii%nx)+nx)%nx;else if(ii<0||ii>=nx)continue;const v=A[row+ii];if(v===v){s+=v;n++}}}return n?s/n:NaN};
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const i=i0+c*st,j=j0+r*st;let v=blk(D0,i,j);
    if(D1){const v1=blk(D1,i,j);if(v1===v1)v=v===v?v+(v1-v)*fr:v1}
    Z[r*cols+c]=v;
  }
  const T=new Float32Array(Z.length);
  for(let pass=0;pass<(st<=2?2:1);pass++){
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const o=r*cols+c;if(Z[o]!==Z[o]){T[o]=NaN;continue}
      let s=0,n=0;
      for(let q=-1;q<=1;q++){const rr=r+q;if(rr<0||rr>=rows)continue;for(let p=-1;p<=1;p++){const cc=c+p;if(cc<0||cc>=cols)continue;const v=Z[rr*cols+cc];if(v===v){s+=v;n++}}}
      T[o]=s/n;
    }
    Z.set(T);
  }
  const LON=new Float64Array(cols),LAT=new Float64Array(rows);
  for(let c=0;c<cols;c++)LON[c]=g.lon0+(i0+c*st+(st-1)/2)*g.dlon;
  for(let r=0;r<rows;r++)LAT[r]=g.lat0+(j0+r*st+(st-1)/2)*g.dlat;
  const seg=[];
  for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){
    const a=Z[r*cols+c],b=Z[r*cols+c+1],d=Z[(r+1)*cols+c+1],e=Z[(r+1)*cols+c];
    if(a!==a||b!==b||d!==d||e!==e)continue;
    const lo=Math.min(a,b,d,e),hi=Math.max(a,b,d,e);
    for(let L=Math.ceil(lo/4)*4;L<=hi;L+=4){
      const ba=a>=L,bb=b>=L,bd=d>=L,be=e>=L;
      if(ba===bb&&bb===bd&&bd===be)continue;
      const x0=LON[c],x1=LON[c+1],y0=LAT[r],y1=LAT[r+1];
      const tX=ba!==bb?x0+(L-a)/(b-a)*(x1-x0):0,rY=bb!==bd?y0+(L-b)/(d-b)*(y1-y0):0,bX=be!==bd?x0+(L-e)/(d-e)*(x1-x0):0,lY=ba!==be?y0+(L-a)/(e-a)*(y1-y0):0;
      const cT=ba!==bb,cR=bb!==bd,cB=be!==bd,cL=ba!==be;
      if(cT&&cR&&cB&&cL){
        if(((a+b+d+e)/4>=L)===ba)seg.push(L,tX,y0,x1,rY,L,bX,y1,x0,lY);
        else seg.push(L,tX,y0,x0,lY,L,x1,rY,bX,y1);
      }else{
        let n=0,p0=0,q0=0,p1=0,q1=0;
        if(cT){p0=tX;q0=y0;n=1}
        if(cR){if(n){p1=x1;q1=rY}else{p0=x1;q0=rY}n++}
        if(cB){if(n){p1=bX;q1=y1}else{p0=bX;q0=y1}n++}
        if(cL){if(n){p1=x0;q1=lY}else{p0=x0;q0=lY}n++}
        if(n===2)seg.push(L,p0,q0,p1,q1);
      }
    }
  }
  const R=Math.max(2,Math.round(130/(st*Math.abs(g.dlon)*V.k))),ext=[];
  for(let r=R;r<rows-R;r++)for(let c=R;c<cols-R;c++){
    const v=Z[r*cols+c];if(v!==v)continue;
    let isMax=true,isMin=true;
    for(let q=-1;q<=1;q++)for(let p=-1;p<=1;p++){if(!p&&!q)continue;const w=Z[(r+q)*cols+c+p];if(w!==w){isMax=isMin=false}else{if(w>=v)isMax=false;if(w<=v)isMin=false}}
    if(!isMax&&!isMin)continue;
    let pre=true;for(let q=-2;q<=2&&pre;q++)for(let p=-2;p<=2;p++){if(!p&&!q)continue;const w=Z[(r+q)*cols+c+p];if(isMax?w>=v:w<=v){pre=false;break}}
    if(!pre)continue;
    let mx=-1e9,mn=1e9,ok=true;
    for(let q=-R;q<=R&&ok;q++)for(let p=-R;p<=R;p++){if(!p&&!q)continue;const w=Z[(r+q)*cols+c+p];if(w!==w){ok=false;break}if(w>mx)mx=w;if(w<mn)mn=w}
    if(!ok)continue;
    if(!((isMax&&v>mx&&v-mn>=2)||(isMin&&v<mn&&mx-v>=2)))continue;
    let bv=NaN,bi=0,bj=0;const ci=i0+c*st,cj=j0+r*st;
    for(let jj=cj-st;jj<=cj+2*st-1;jj++){if(jj<0||jj>=ny)continue;for(let ii0=ci-st;ii0<=ci+2*st-1;ii0++){let ii=ii0;if(f.wrap)ii=((ii%nx)+nx)%nx;else if(ii<0||ii>=nx)continue;
      let w=D0.a[D0.o+jj*nx+ii];if(D1){const w1=D1.a[D1.o+jj*nx+ii];if(w1===w1)w=w===w?w+(w1-w)*fr:w1}
      if(w===w&&(bv!==bv||(isMax?w>bv:w<bv))){bv=w;bi=ii0;bj=jj}}}
    if(bv===bv)ext.push(isMax?1:-1,g.lon0+bi*g.dlon,g.lat0+bj*g.dlat,bv);
    else ext.push(isMax?1:-1,LON[c],LAT[r],v);
  }
  return{seg,ext};
}
function isoData(){
  const fs=fieldsFor("pressure_msl",S.t);if(!fs.length)return null;
  const f=D.src==="gfs"&&viewBeyond()?(fs.find(x=>x.wrap)||fs[0]):fs[0],g=f.g;
  const fr=S.f>0&&S.t+1<D.times.length?S.f:0,f1=fr?fieldsFor("pressure_msl",S.t+1).find(x=>x.g===g)||null:null;
  const st=Math.max(1,Math.ceil(7/(Math.abs(g.dlon)*V.k))),zk=Math.round(Math.log2(V.k)*2);
  const ia=(xl(0)-g.lon0)/g.dlon,ib=(xl(W)-g.lon0)/g.dlon,ja=(yl(H)-g.lat0)/g.dlat,jb=(yl(0)-g.lat0)/g.dlat;
  const iA=Math.min(ia,ib),iB=Math.max(ia,ib),jA=Math.min(ja,jb),jB=Math.max(ja,jb);
  const C=ISO;
  if(C&&C.a===f.a&&C.o===f.o&&C.a1===(f1&&f1.a)&&C.fr===fr&&C.st===st&&C.zk===zk&&iA>=C.i0&&iB<=C.i1&&jA>=C.j0&&jB<=C.j1)return C;
  const pi=(iB-iA)*0.3+st*4,pj=(jB-jA)*0.3+st*4;
  const ri0=Math.floor(iA-pi),ri1=Math.ceil(iB+pi),rj0=Math.floor(jA-pj),rj1=Math.ceil(jB+pj);
  let i0=Math.floor(ri0/st)*st,i1=Math.ceil(ri1/st)*st,j0=Math.max(0,Math.floor(rj0/st)*st),j1=Math.min(g.ny-1,Math.ceil(rj1/st)*st);
  if(!f.wrap){i0=Math.max(0,i0);i1=Math.min(g.nx-1,i1)}
  if(i1-i0<st*2||j1-j0<st*2)return null;
  ISO={a:f.a,o:f.o,a1:f1&&f1.a,fr,st,zk,i0:ri0,i1:ri1,j0:rj0,j1:rj1,...isoBuild(f,f1,fr,st,i0,i1,j0,j1)};
  return ISO;
}
function drawIsobars(c){
  const d=isoData();if(!d)return;
  const sg=d.seg,iso=col("--iso");
  c.save();c.lineCap="round";c.lineJoin="round";
  for(const pass of[0,1])for(const major of[false,true]){
    c.beginPath();
    for(let k=0;k<sg.length;k+=5){if((sg[k]%20===0)!==major)continue;c.moveTo(lx(sg[k+1]),ly(sg[k+2]));c.lineTo(lx(sg[k+3]),ly(sg[k+4]))}
    c.strokeStyle=pass?iso:col("--iso-sh");c.lineWidth=(major?1.7:1.05)+(pass?0:2);c.stroke();
  }
  c.font=`600 10.5px ${col("--f-num")}`;c.textAlign="center";c.textBaseline="middle";c.lineWidth=3;c.strokeStyle=col("--halo");c.fillStyle=iso;
  const placed=[],used=new Set(),cell=190,sx=lx(S.sel.lon),sy=ly(S.sel.lat);
  for(let k=0;k<sg.length&&placed.length<80;k+=5){
    const x=(lx(sg[k+1])+lx(sg[k+3]))/2,y=(ly(sg[k+2])+ly(sg[k+4]))/2;
    if(x<24||y<70||x>W-24||y>H-70||Math.abs(x-sx)<28&&Math.abs(y-sy)<22)continue;
    const key=sg[k]+"|"+Math.floor(x/cell)+"|"+Math.floor(y/cell);if(used.has(key))continue;
    if(placed.some(p=>Math.abs(p[0]-x)<50&&Math.abs(p[1]-y)<22))continue;
    used.add(key);placed.push([x,y]);const s=String(sg[k]);c.strokeText(s,x,y);c.fillText(s,x,y);
  }
  const ex=d.ext;
  for(let k=0;k<ex.length;k+=4){
    const x=lx(ex[k+1]),y=ly(ex[k+2]);if(x<20||y<50||x>W-20||y>H-50)continue;
    const hi=ex[k]>0,ch=hi?"A":"B";
    c.font=`800 18px ${col("--f-ui")}`;c.lineWidth=4;c.strokeText(ch,x,y-6);c.fillStyle=col(hi?"--iso-a":"--iso-b");c.fillText(ch,x,y-6);
    c.font=`600 10px ${col("--f-num")}`;c.lineWidth=3;const s=String(Math.round(ex[k+3]));c.strokeText(s,x,y+10);c.fillText(s,x,y+10);
  }
  c.restore();
}
