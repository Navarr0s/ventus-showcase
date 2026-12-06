/* ---------- synthetic demo (solo vista previa) ---------- */
function localNowParts(){
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value]));
  return{y:+p.year,m:+p.month,d:+p.day,h:+p.hour%24};
}
function makeDemo(){
  const n0=localNowParts(),times=[],nt=CFG.days*24;
  for(let t=0;t<nt;t++){const dt=new Date(Date.UTC(n0.y,n0.m-1,n0.d,t));times.push(dt.toISOString().slice(0,13)+":00")}
  const v={};for(const k of[...ATM,...MAR])v[k]=new Float32Array(nt*NN);
  const land=new Uint8Array(NN),elev=new Float32Array(NN),coastD=new Float32Array(NN);
  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const p=j*NX+i,la=GRID.lat0+j*GRID.dlat,lo=GRID.lon0+i*GRID.dlon;land[p]=inLand(la,lo)?1:0;
    const ridge=-105.6+(la-23)*-0.55;elev[p]=land[p]?Math.max(0,Math.min(1,(lo-ridge+1.6)/1.4)):0}
  for(let p=0;p<NN;p++){let best=9;const j=p/NX|0,i=p%NX;for(let q=0;q<NN;q++)if(land[q]!==land[p]){const dj=(q/NX|0)-j,di=q%NX-i;best=Math.min(best,Math.hypot(dj,di)*GRID.dlat)}coastD[p]=best}
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const noise=new Float32Array(NN).map(()=>rnd()-0.5);
  for(let t=0;t<nt;t++){
    const hr=t%24,day=Math.sin((hr-9)/24*2*Math.PI),aft=Math.max(0,Math.sin((hr-11)/9*Math.PI));
    const cLat=16.9+t*0.022,cLon=-110.6-t*0.045,pk=48+10*Math.sin(t/30);
    for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){
      const p=j*NX+i,q=t*NN+p,la=GRID.lat0+j*GRID.dlat,lo=GRID.lon0+i*GRID.dlon,L=land[p];
      let u=-6-1.5*(la-22)*0.3,vv=-9-0.6*(la-20);
      if(lo>-111&&la>23.5&&lo<-107+((la-23.5)*-0.6)){vv=-12;u=3}
      if(coastD[p]<1.3&&!L||L&&coastD[p]<1.6){const sb=7*aft;u+=sb*0.75;vv+=sb*0.25}
      if(L){u*=0.55;vv*=0.55;u+=-4*elev[p]*Math.max(0,-day)}
      const dx=(lo-cLon)*Math.cos(la*D2R),dy=la-cLat,r=Math.hypot(dx,dy)+1e-6,rm=1.15;
      const vt=pk*(r<rm?r/rm:Math.pow(rm/r,0.75))*(L?0.6:1);
      u+=-vt*dy/r;vv+=vt*dx/r;
      u+=noise[p]*3;vv+=noise[(p*7)%NN]*3;
      const s=Math.hypot(u,vv);
      v.wind_speed_10m[q]=s;v.wind_direction_10m[q]=(Math.atan2(-u,-vv)*R2D+360)%360;
      v.wind_gusts_10m[q]=s*(L?1.6:1.3)+4+aft*6*L;
      const g=Math.exp(-(r*r)/(2*2.2*2.2));
      v.temperature_2m[q]=L?(31-(la-21)*0.35-elev[p]*13+day*(4+3*elev[p])):(29.5-(la-21)*0.45+day*0.6);
      v.pressure_msl[q]=1008.5+0.55*(la-20)-9*g-0.8*Math.sin((hr-4)/12*Math.PI)*0.9;
      const conv=L?aft*elev[p]:0;
      v.cloud_cover[q]=Math.min(100,15+80*g+70*conv+noise[p]*12+(L?0:10));
      v.precipitation[q]=Math.max(0,(9*g*g)+conv*conv*6*(noise[(p*3)%NN]+0.6)-0.4);
      v.relative_humidity_2m[q]=Math.min(100,L?(62-day*18-elev[p]*8+conv*20):(76-day*6+15*g));
      v.cape[q]=Math.max(0,400+2600*conv+1800*g+noise[p]*300);v.visibility[q]=Math.max(800,24000-v.precipitation[q]*2500-g*9000);
      if(L){for(const k of MAR)v[k][q]=NaN}else{
        const fe=Math.min(1,coastD[p]/1.5),sw=1.1+0.25*Math.sin(t/14)+3.2*g;
        const ww=0.0022*s*s*fe+0.25;
        v.swell_wave_height[q]=sw*(la>24&&lo>-111?0.35:1);
        v.wave_height[q]=Math.hypot(v.swell_wave_height[q],ww);
        v.wave_direction[q]=g>0.25?v.wind_direction_10m[q]:205+(lo+108)*4;
        v.wave_period[q]=g>0.25?9:12+Math.sin(t/20)*1.5;
        v.sea_surface_temperature[q]=30.2-(la-18)*0.38+(la>24.5&&lo>-111?-0.6:0)+day*0.2;
      }
    }
  }
  TL.init(null);
  return{times,v,ts:Date.now(),live:false,marine:true,dt:1,src:"demo",toff:0};
}
