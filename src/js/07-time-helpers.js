/* ---------- time helpers ---------- */
const tp=s=>({y:+s.slice(0,4),m:+s.slice(5,7),d:+s.slice(8,10),h:+s.slice(11,13)});
const dowOf=o=>DOW[new Date(Date.UTC(o.y,o.m-1,o.d)).getUTCDay()];
const p2=n=>String(n).padStart(2,"0");
function nowIndex(){
  const n=localNowParts(),key=`${n.y}-${p2(n.m)}-${p2(n.d)}T${p2(n.h)}`;
  let i=-1;for(let k=0;k<D.times.length;k++){if(D.times[k].slice(0,13)<=key)i=k;else break}
  return Math.max(0,i);
}
const clockStr=ts=>new Date(ts).toLocaleTimeString("es-MX",{timeZone:TZ,hour:"2-digit",minute:"2-digit",hour12:false});
function agoStr(ts){const m=Math.round((Date.now()-ts)/60e3);if(m<1)return"hace un momento";if(m<60)return`hace ${m} min`;const h=Math.floor(m/60);return`hace ${h} h${m%60?` ${m%60} min`:""}`}
const ZFMT=new Map();
function zfmt(z){let f=ZFMT.get(z);if(!f){f=new Intl.DateTimeFormat("en-CA",{timeZone:z,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});ZFMT.set(z,f)}return f}
function zparts(ms,z){const p={};for(const x of zfmt(z).formatToParts(new Date(ms)))p[x.type]=x.value;return{y:+p.year,m:+p.month,d:+p.day,h:+p.hour%24,mi:+p.minute}}
function zoff(ms,z){const o=zparts(ms,z);return(Date.UTC(o.y,o.m-1,o.d,o.h,o.mi)-Math.floor(ms/6e4)*6e4)/6e4}
function tzOk(z){try{zfmt(z);return true}catch(e){return false}}
function szEpoch(s){const g=Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10),+s.slice(11,13),+s.slice(14,16)||0);const e1=g-zoff(g,SZ)*6e4;return g-zoff(e1,SZ)*6e4}
function zstr(ms,z,tail){const o=zparts(ms,z);return`${o.y}-${p2(o.m)}-${p2(o.d)}T${p2(o.h)}:${p2(o.mi)}${tail||""}`}
function relabel(arr){if(!arr)return arr;if(TZ===SZ)return arr.slice();return arr.map(s=>zstr(szEpoch(s),TZ,s.slice(16)))}
const MX_TZ={"MX-BCN":"America/Tijuana","MX-BCS":"America/Mazatlan","MX-SIN":"America/Mazatlan","MX-NAY":"America/Mazatlan","MX-SON":"America/Hermosillo","MX-CHH":"America/Chihuahua","MX-ROO":"America/Cancun","MX-YUC":"America/Merida","MX-CAM":"America/Merida","MX-NLE":"America/Monterrey","MX-COA":"America/Monterrey","MX-TAM":"America/Monterrey"};
const CC_TZ={GT:"America/Guatemala",BZ:"America/Belize",SV:"America/El_Salvador",HN:"America/Tegucigalpa",NI:"America/Managua",CR:"America/Costa_Rica",PA:"America/Panama",CU:"America/Havana",JM:"America/Jamaica",HT:"America/Port-au-Prince",DO:"America/Santo_Domingo",PR:"America/Puerto_Rico",BS:"America/Nassau",KY:"America/Cayman",CO:"America/Bogota",EC:"America/Guayaquil",VE:"America/Caracas",PE:"America/Lima"};
const US_TZ={"US-CA":"America/Los_Angeles","US-NV":"America/Los_Angeles","US-OR":"America/Los_Angeles","US-WA":"America/Los_Angeles","US-AZ":"America/Phoenix","US-NM":"America/Denver","US-CO":"America/Denver","US-UT":"America/Denver","US-WY":"America/Denver","US-MT":"America/Denver","US-ID":"America/Boise","US-TX":"America/Chicago","US-OK":"America/Chicago","US-KS":"America/Chicago","US-LA":"America/Chicago","US-AR":"America/Chicago","US-MS":"America/Chicago","US-AL":"America/Chicago","US-MO":"America/Chicago","US-FL":"America/New_York","US-GA":"America/New_York","US-SC":"America/New_York","US-NC":"America/New_York","US-HI":"Pacific/Honolulu"};
function zoneOfState(s,lat,lon){
  if(!s)return null;const id=s.id||"";
  if(s.cc==="MX"){
    if(id==="MX-NAY"&&lat<20.95&&lon>-105.56)return"America/Bahia_Banderas";
    if(id==="MX-CHH"&&lat>=30.9&&lon<-105.6)return"America/Ciudad_Juarez";
    if(id==="MX-CHH"&&lat>=29.0&&lon>=-104.9)return"America/Ojinaga";
    if((id==="MX-TAM"&&lat>=25.55)||(id==="MX-NLE"&&lat>=27.15)||(id==="MX-COA"&&lat>=28.25&&lon>=-101.6))return"America/Matamoros";
    return MX_TZ[id]||"America/Mexico_City"}
  if(s.cc==="US"){if(id==="US-TX"&&lon<-104.9)return"America/Denver";if(id==="US-FL"&&lon<-85.0)return"America/Chicago";return US_TZ[id]||null}
  return CC_TZ[s.cc]||null;
}
function zoneFor(lat,lon){
  let z=null;
  if(ST.length){const i=stateAt(lat,lon);if(i>=0)z=zoneOfState(ST[i],lat,lon);
    else{let best=null,bd=2.2;for(const s of ST){const b=s.b;if(lon<b[0]-bd||lon>b[2]+bd||lat<b[1]-bd||lat>b[3]+bd)continue;const c=Math.cos(lat*D2R);for(const r of s.r){for(let k=0;k<r.length;k+=8){const d=Math.hypot((r[k]-lon)*c,r[k+1]-lat);if(d<bd){bd=d;best=s}}}}
      if(best)z=zoneOfState(best,lat,lon)}}
  if(!z){const h=Math.round(-lon/15);z=h===7?SZ:`Etc/GMT${h>=0?"+":"-"}${Math.abs(h)}`}
  return tzOk(z)?z:SZ;
}
const ZNAME={"America/Tijuana":"hora del noroeste","America/Mazatlan":"hora del Pacífico","America/Hermosillo":"hora de Sonora","America/Mexico_City":"hora del centro","America/Monterrey":"hora del centro","America/Merida":"hora del centro","America/Chihuahua":"hora del centro","America/Bahia_Banderas":"hora del centro","America/Matamoros":"hora de la frontera noreste","America/Ojinaga":"hora de Ojinaga","America/Ciudad_Juarez":"hora de Ciudad Juárez","America/Cancun":"hora del sureste"};
function utcLabel(z){const m=zoff(Date.now(),z),h=Math.trunc(m/60),mi=Math.abs(m%60);return`UTC${m<0?"−":"+"}${Math.abs(h)}${mi?":"+p2(mi):""}`}
function zoneLabel(z){z=z||TZ;return`${ZNAME[z]||"hora local"} (${utcLabel(z)})`}
function setZone(z){
  if(!z||z===TZ||!tzOk(z))return false;TZ=z;
  if(D&&D.times0){D.times=relabel(D.times0);S.now=nowIndex();if(typeof SCACHE!=="undefined")SCACHE.clear();buildTimeline();syncTime()}
  if(typeof PT!=="undefined"&&PT&&PT.times0)PT.times=relabel(PT.times0);
  if(typeof TD!=="undefined"&&TD.on&&typeof renderToday==="function")setTimeout(renderToday,0);
  return true;
}
