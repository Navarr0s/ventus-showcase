/* ---------- favoritos ---------- */
const FAV_KEY="ventus-favs-v1",FAVSER=new Map();
let FAVS=(store.get(FAV_KEY)||[]).filter(f=>f&&typeof f.lat==="number"&&typeof f.lon==="number"&&isFinite(f.lat)&&isFinite(f.lon)).slice(0,20);
const favKey=o=>`${o.lat.toFixed(3)},${o.lon.toFixed(3)}`;
const isFav=o=>FAVS.some(f=>favKey(f)===favKey(o));
function toggleFav(){
  const o={name:S.sel.name||coordStr(S.sel.lat,S.sel.lon),lat:+S.sel.lat,lon:+S.sel.lon};
  if(isFav(o)){FAVS=FAVS.filter(f=>favKey(f)!==favKey(o));toast(`${o.name}: quitado de favoritos.`)}
  else{if(FAVS.length>=20){toast("Puedes guardar hasta 20 favoritos.");return}FAVS.unshift(o);toast(`${o.name}: guardado en favoritos. Aparecen al tocar la búsqueda.`,3800)}
  store.set(FAV_KEY,FAVS);syncFav();buildSpots();
}
function syncFav(){const b=$("#favBtn");if(!b)return;const on=isFav(S.sel);b.setAttribute("aria-pressed",on);const l=on?"Quitar de favoritos":"Guardar en favoritos";b.setAttribute("aria-label",l);b.title=`${l} (G)`}
$("#favBtn").onclick=e=>{e.stopPropagation();toggleFav()};
let favT=0;
function favSeries(f){
  if(!D||D.src!=="gfs"||!BUILD.gfsapi)return null;
  const k=`${D.model}|${D.run}|${favKey(f)}`,c=FAVSER.get(k);if(c)return c;
  const ent={pending:true};FAVSER.set(k,ent);
  getJSON(`${BUILD.gfsapi}series?lat=${r2(f.lat)}&lon=${r2(f.lon)}&model=${D.model}&run=${encodeURIComponent(D.run)}`).then(j=>{
    const off=D.toff||0,n=D.times.length,A=key=>{const sr=j.v&&j.v[key],o=new Float32Array(n).fill(NaN);if(sr)for(let t=0;t<n;t++){const x=sr[t+off];if(x!=null)o[t]=x}return o};
    const ser={spd:A("wind_speed_10m"),dir:A("wind_direction_10m"),wind_gusts_10m:A("wind_gusts_10m"),temperature_2m:A("temperature_2m"),precipitation:A("precipitation"),relative_humidity_2m:A("relative_humidity_2m"),marine:!!j.marine};
    if(ser.marine)ser.wave_height=A("wave_height");
    Object.assign(ent,{pending:false,ser});if(document.activeElement===qIn&&!qIn.value.trim())qRender();clearTimeout(favT);favT=setTimeout(buildSpots,300);
  }).catch(()=>{ent.pending=false;ent.err=true});
  return ent;
}
function favSub(f){
  const e=favSeries(f);if(!e)return coordStr(f.lat,f.lon);
  if(e.pending)return"Cargando…";if(e.err||!e.ser)return coordStr(f.lat,f.lon);
  const s=e.ser,t=S.now,A=alertList(s,S.now);
  const now=`${spd(s.spd[t])} ${U().l} del ${card(s.dir[t])} · ${fmt(s.temperature_2m[t])} °C${s.marine?` · ola ${fmt(s.wave_height[t],1)} m`:""}`;
  return A.length?{warn:true,text:`⚠ ${A[0].title.replace(/ \(.*\)$/,"")}: ${A[0].f(A[0].m)} el ${when(A[0].j)}`}:now;
}
function buildSpots(){
  let h=`<option value="">Ir a…</option>`,g=null;
  if(FAVS.length){h+=`<optgroup label="Favoritos">`+FAVS.map((f,i)=>{const e=D?favSeries(f):null,w=e&&e.ser&&alertList(e.ser,S.now)[0];return`<option value="f${i}">${w?"⚠":"★"} ${esc(f.name)}${w?` · ${ALERT_SHORT[w.key]||"aviso"}`:""}</option>`}).join("")+"</optgroup>"}
  SPOTS.forEach((sp,i)=>{if(sp.g!==g){if(g!==null)h+="</optgroup>";g=sp.g;h+=`<optgroup label="${esc(g)}">`}h+=`<option value="${i}">${esc(sp.name)}</option>`});
  spSel.innerHTML=h+"</optgroup>";syncSpots();
}
function syncSpots(){const fi=FAVS.findIndex(f=>favKey(f)===favKey(S.sel));const idx=SPOTS.findIndex(o=>o.name===S.sel.name);spSel.value=fi>=0?`f${fi}`:idx>=0?String(idx):""}
