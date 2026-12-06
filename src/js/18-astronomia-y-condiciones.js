/* ---------- astronomía y condiciones ---------- */
const JD=ms=>ms/86400000+2440587.5,MSJ=j=>(j-2440587.5)*86400000;
function sunTimes(lat,lon,ms){
  const n=Math.round(JD(ms)-2451545+0.0008),Js=n-lon/360,M=((357.5291+0.98560028*Js)%360+360)%360,Mr=M*D2R;
  const C=1.9148*Math.sin(Mr)+0.02*Math.sin(2*Mr)+0.0003*Math.sin(3*Mr),lam=((M+C+180+102.9372)%360)*D2R;
  const Jt=2451545+Js+0.0053*Math.sin(Mr)-0.0069*Math.sin(2*lam),sd=Math.sin(lam)*Math.sin(23.4397*D2R),cd=Math.cos(Math.asin(sd));
  const cw=(Math.sin(-0.833*D2R)-Math.sin(lat*D2R)*sd)/(Math.cos(lat*D2R)*cd);
  if(cw>1)return{rise:null,set:null,polar:"noche"};if(cw<-1)return{rise:null,set:null,polar:"día"};
  const w=Math.acos(cw)*R2D;return{rise:MSJ(Jt-w/360),set:MSJ(Jt+w/360)};
}
function moonPhase(ms){
  const ph=(((JD(ms)-2451550.1)/29.530588853)%1+1)%1,ill=(1-Math.cos(2*Math.PI*ph))/2;
  const wax=ph<0.5,name=ill<0.03?"Luna nueva":ill>0.97?"Luna llena":ill>=0.45&&ill<=0.55?(wax?"Cuarto creciente":"Cuarto menguante"):ill>0.55?(wax?"Gibosa creciente":"Gibosa menguante"):(wax?"Luna creciente":"Luna menguante");
  return{ph,ill,name};
}
const SUNC=new Map();
function sunFor(dateStr){const k=`${r2(S.sel.lat)},${r2(S.sel.lon)},${dateStr}`;let v=SUNC.get(k);if(!v){v=sunTimes(S.sel.lat,S.sel.lon,localEpoch(`${dateStr}T12`));SUNC.set(k,v);if(SUNC.size>60)SUNC.delete(SUNC.keys().next().value)}return v}
function isDayAt(i){const s=D.times[i],st=sunFor(s.slice(0,10));if(st.polar)return st.polar==="día";const e=localEpoch(s)+DT()*1800e3*0;return e>=st.rise&&e<st.set}
function feelsLike(t,rh,kmh){
  if(!(t===t))return NaN;
  if(t<=10&&kmh>4.8){const v=Math.pow(kmh,0.16);return 13.12+0.6215*t-11.37*v+0.3965*t*v}
  if(t>=20&&rh===rh){
    const f=t*9/5+32,r=rh;let hi=0.5*(f+61+(f-68)*1.2+r*0.094);
    if((hi+f)/2>=80){hi=-42.379+2.04901523*f+10.14333127*r-0.22475541*f*r-0.00683783*f*f-0.05481717*r*r+0.00122874*f*f*r+0.00085282*f*r*r-0.00000199*f*f*r*r;
      if(r<13&&f>=80&&f<=112)hi-=((13-r)/4)*Math.sqrt((17-Math.abs(f-95))/17);
      else if(r>85&&f>=80&&f<=87)hi+=((r-85)/10)*((87-f)/5)}
    return Math.max(t,(hi-32)*5/9);
  }
  return t;
}
const HI_CAT=[[51.7,"Peligro extremo","#b5179e","Golpe de calor muy probable."],[40,"Peligro","var(--crit)","Calambres o agotamiento por calor probables, y golpe de calor posible, con exposición prolongada o actividad física."],[32.8,"Precaución extrema","#f2994a","Golpe de calor, calambres o agotamiento por calor posibles con exposición prolongada o actividad física."],[26.7,"Precaución","var(--warn)","Fatiga posible con exposición prolongada o actividad física."]];
function hiCat(c){if(!(c===c))return null;for(const[m,n,col,e]of HI_CAT)if(c>=m)return{n,col,e};return null}
function solarCosZ(lat,lon,ms){
  const d=(ms-Date.UTC(2000,0,1,12))/86400000,g=((357.529+0.98560028*d)%360)*D2R,q=(280.459+0.98564736*d)%360;
  const L=(q+1.915*Math.sin(g)+0.020*Math.sin(2*g))*D2R,e=(23.439-0.00000036*d)*D2R;
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/D2R,dec=Math.asin(Math.sin(e)*Math.sin(L)),gmst=(18.697374558+24.06570982441908*d)%24;
  const lha=(gmst*15+lon-ra)*D2R,la=lat*D2R;return Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(lha);
}
const wetBulbP=(t,rh)=>-5.806+0.672*t-0.006*t*t+(0.061+0.004*t+99e-6*t*t)*rh+(-33e-6-5e-6*t-1e-7*t*t)*rh*rh;
function wbgtCalc(t,rh,kmh,S,Sd,tw,cz){
  if(!(t===t)||!(rh===rh))return NaN;
  const u=Math.max(0.5,(kmh||0)/3.6*0.65);S=S>0?S:0;
  const ea=rh/100*6.112*Math.exp(17.67*t/(t+243.5)),eps=0.575*Math.pow(ea,1/7);let B;
  if(S>1&&cz>0){const c=Math.max(0.1,cz),fdb=Math.min(1,Math.max(0,(Sd||0)/S));B=S*(fdb/(4*5.67e-8*c)+1.2/5.67e-8*(1-fdb))+eps*t**4}else{S=0;B=eps*t**4}
  const C=0.315*Math.pow(u*3600,0.58)/5.3865e-8,tg=(B+C*t+7680000)/(C+256000);
  if(!(tw===tw)||tw==null)tw=wetBulbP(t,rh);
  return 0.7*(tw+0.001651*S-0.09555*u+0.13235*(t-tw)+0.20249)+0.2*tg+0.1*t;
}
const WBGT_CAT=[[32.2,"Extremo",45,"#b5179e"],[31.1,"Muy alto",40,"var(--crit)"],[29.4,"Alto",30,"#f2994a"],[26.7,"Moderado",15,"var(--warn)"]];
function wbgtCat(c){if(!(c===c))return null;for(const[m,n,r,col]of WBGT_CAT)if(c>=m)return{n,r,col};return null}
function uvCat(u){if(!(u===u)||u==null)return null;u=Math.round(u);return u>=11?{n:"extremo",col:"#b5179e"}:u>=8?{n:"muy alto",col:"var(--crit)"}:u>=6?{n:"alto",col:"#f2994a"}:u>=3?{n:"moderado",col:"var(--warn)"}:{n:"bajo",col:"var(--ok-text)"}}
function wbgtAt(ser,i){
  if(!ser||!ser.shortwave_radiation||!D)return NaN;
  const ms=localEpoch(D.times[i])-1800000;
  return wbgtCalc(ser.temperature_2m[i],ser.relative_humidity_2m[i],ser.spd[i],ser.shortwave_radiation[i],ser.direct_radiation?ser.direct_radiation[i]:0,ser.wet_bulb_temperature_2m?ser.wet_bulb_temperature_2m[i]:NaN,solarCosZ(S.sel.lat,S.sel.lon,ms));
}
function wbgtSer(ser){if(!ser||!ser.shortwave_radiation)return null;const n=ser.temperature_2m.length,a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=ser.shortwave_radiation[i]>1?wbgtAt(ser,i):NaN;return a}
function feelsSer(ser){if(!ser||!ser.temperature_2m||!ser.relative_humidity_2m)return null;const T=ser.temperature_2m,R=ser.relative_humidity_2m,W=ser.spd||[],a=new Float32Array(T.length);for(let i=0;i<T.length;i++)a[i]=feelsLike(T[i],R[i],W[i]);return a}
function wxAt(i){
  if(!SER)return null;const cc=SER.cloud_cover[i],pr=SER.precipitation[i],cape=SER.cape?SER.cape[i]:NaN;
  if(!(cc===cc)&&!(pr===pr))return null;const day=isDayAt(i);
  if(pr>=1&&cape>=1000)return{icon:"w-storm",label:"Tormenta",k:5};
  if(pr>=2.5)return{icon:"w-rain",label:"Lluvia fuerte",k:4};
  if(pr>=0.5)return{icon:"w-rain",label:"Lluvia",k:3};
  if(pr>=0.1)return{icon:"w-drizzle",label:"Llovizna",k:2};
  if(cc>=85)return{icon:"w-cloud",label:"Nublado",k:1};
  if(cc>=35)return{icon:day?"w-psun":"w-pmoon",label:cc>=60?"Mayormente nublado":"Parcialmente nublado",k:0.5};
  return{icon:day?"w-sun":"w-moon",label:day?"Soleado":"Despejado",k:0};
}
function dayStats(){
  const out=[],n=D.times.length,dt=DT();let cur=null;
  for(let i=S.now;i<n;i++){
    const ds=D.times[i].slice(0,10),o=tp(D.times[i]);
    if(!cur||cur.ds!==ds){cur={ds,o,i0:i,fmax:-Infinity,fi:i,tmax:-Infinity,tmin:Infinity,rain:0,wmax:-Infinity,wi:i,gmax:-Infinity,worst:null,cc:0,ccn:0,firstRain:-1,rmax:0};out.push(cur)}
    const t=SER.temperature_2m[i],w=SER.spd[i],g=SER.wind_gusts_10m[i],r=SER.precipitation[i],cc=SER.cloud_cover[i];
    if(t>cur.tmax)cur.tmax=t;if(t<cur.tmin)cur.tmin=t;{const fl=feelsLike(t,SER.relative_humidity_2m[i],w);if(fl>cur.fmax){cur.fmax=fl;cur.fi=i}}if(w>cur.wmax){cur.wmax=w;cur.wi=i}if(g>cur.gmax)cur.gmax=g;
    if(r===r){cur.rain+=r*dt;if(r>cur.rmax)cur.rmax=r;if(r>=0.5&&cur.firstRain<0)cur.firstRain=i}
    if(o.h>=7&&o.h<=19&&cc===cc){cur.cc+=cc;cur.ccn++}
    const x=wxAt(i);if(x&&x.k>=2&&(!cur.worst||x.k>cur.worst.k))cur.worst=x;
  }
  for(const d of out){
    const mcc=d.ccn?d.cc/d.ccn:NaN;
    d.wx=d.worst&&d.rain>=1?d.worst:mcc>=85?{icon:"w-cloud",label:"Nublado"}:mcc>=35?{icon:"w-psun",label:mcc>=60?"Mayormente nublado":"Parcialmente nublado"}:mcc===mcc?{icon:"w-sun",label:"Soleado"}:null;
    if(d.worst&&d.rain<1&&d.worst.k>=2&&!d.wx)d.wx=d.worst;
  }
  return out;
}
const lc=s=>s.charAt(0).toLowerCase()+s.slice(1);
function daySentence(d,label){
  if(!d||!d.wx)return"";const u=U().l,dir=card(dirFromUV(SER.U[d.wi],SER.V[d.wi]));
  let t=`<b>${label}:</b> ${lc(d.wx.label)}`;
  if(d.tmax>-Infinity&&label!=="Hoy")t+=label==="Esta noche"||d.tmax-d.tmin<1.5?`, alrededor de ${fmt((d.tmax+d.tmin)/2)} °C`:`, máxima de ${fmt(d.tmax)} °C y mínima de ${fmt(d.tmin)} °C`;
  t+=`. Viento del ${dir} de hasta ${spd(d.wmax)} ${u}`;
  if(d.gmax>=40)t+=`, con ráfagas de ${spd(d.gmax)} ${u}`;
  t+=".";
  if(d.rain>=1&&d.firstRain>=0){const h=tp(D.times[d.firstRain]).h;t+=` Lluvia ${d.firstRain===d.i0&&label==="Hoy"?"desde ahora":`a partir de las ${p2(h)} h`} (${fmt(d.rain,d.rain<10?1:0)} mm en el día).`}
  else if(d.rain>=0.2)t+=" Posibles lloviznas.";
  else t+=" Sin lluvia.";
  const hc=hiCat(d.fmax);if(hc&&d.fmax>=32.8)t+=` Sensación térmica de hasta <b>${fmt(d.fmax)} °C</b> hacia las ${p2(tp(D.times[d.fi]).h)} h (${hc.n.toLowerCase()}).`;
  return t;
}
function renderWx(){
  const box=$("#wx");if(!box||!D||!SER)return;
  const days=dayStats();
  if(!days.length||SER.pending){$("#wxSum").textContent=SER&&SER.pending?"Calculando pronóstico…":"";$("#days4").innerHTML="";$("#sunRow").innerHTML="";return}
  const today=days[0],tom=days[1];
  const sents=[];if(today&&today.wx)sents.push(daySentence(today,today.o.d===tp(D.times[S.now]).d&&tp(D.times[S.now]).h>=18?"Esta noche":"Hoy"));
  $("#wxSum").innerHTML=sents.join("<br>");
  const curDs=D.times[S.t].slice(0,10);
  $("#days4").innerHTML=days.slice(0,5).map((d,k)=>d.wx?`<button class="dcard" data-ds="${d.ds}" aria-current="${d.ds===curDs}" aria-label="${dowOf(d.o)} ${d.o.d}: ${d.wx.label}, máxima ${fmt(d.tmax)}, mínima ${fmt(d.tmin)}, sensación térmica hasta ${fmt(d.fmax)}"><span class="dn">${k===0?"hoy":dowOf(d.o)}</span><svg><use href="#${d.wx.icon}"/></svg><span class="tt">${fmt(d.tmax)}°<small> ${fmt(d.tmin)}°</small></span><span class="dr">${d.rain>=0.2?`${fmt(d.rain,d.rain<10?1:0)} mm`:"&nbsp;"}</span><span class="dw">${spd(d.wmax)} ${U().l}</span><span class="df" style="color:${d.fmax>=32.8?(hiCat(d.fmax)||{}).col:"var(--muted)"}" title="Sensación térmica máxima"><svg class="dft" aria-hidden="true"><use href="#i-therm"/></svg>${fmt(d.fmax)}°</span></button>`:"").join("");
  $$("#days4 .dcard").forEach(b=>b.onclick=()=>{const ds=b.dataset.ds;let best=-1,bd=99;D.times.forEach((s,i)=>{if(s.slice(0,10)===ds){const dd=Math.abs(tp(s).h-13);if(dd<bd){bd=dd;best=i}}});if(best>=0){togglePlay(false);setT(best)}});
  const ds=D.times[S.t].slice(0,10),st=sunFor(ds),mp=moonPhase(localEpoch(`${ds}T21`));
  const len=st.rise&&st.set?Math.round((st.set-st.rise)/60000):null;
  $("#sunRow").innerHTML=(st.polar?`<span>${st.polar==="día"?"Sol de medianoche":"Noche polar"}</span>`:`<span><svg class="i"><use href="#i-sunrise"/></svg>Amanecer <b>${clockStr(st.rise)}</b></span><span><svg class="i"><use href="#i-sunset"/></svg>Atardecer <b>${clockStr(st.set)}</b></span>${len?`<span>${Math.floor(len/60)} h ${len%60} min de luz</span>`:""}`)+`<span><svg class="i"><use href="#w-moon"/></svg>${mp.name} · ${Math.round(mp.ill*100)} %</span>`;
}
function syncHours(scroll){
  const box=$("#hours");if(!box)return;
  if(D){const ds=D.times[S.t].slice(0,10);$$("#days4 .dcard").forEach(b=>b.setAttribute("aria-current",b.dataset.ds===ds))}
  let cur=null;box.querySelectorAll(".hr").forEach(b=>{const on=+b.dataset.t===S.t;b.setAttribute("aria-current",on);if(on)cur=b});
  if(cur&&box.offsetParent){const first=box.querySelector(".hr"),lw=box.querySelector(".hlab").offsetWidth,rel=cur.offsetLeft-first.offsetLeft,vis=box.clientWidth-lw;if(scroll||rel<box.scrollLeft||rel+cur.offsetWidth>box.scrollLeft+vis)box.scrollTo({left:Math.max(0,rel-(scroll?0:vis/3)),behavior:scroll||reduceMotion?"auto":"smooth"})}
}

function when(t){const o=tp(D.times[t]);return`${dowOf(o)} ${p2(o.h)}:00`}