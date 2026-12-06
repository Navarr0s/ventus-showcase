/* ---------- pronóstico oficial del SMN (municipal) ---------- */
const SMN={d:null,key:null,at:0,busy:false};
async function loadSmn(){
  if(!BUILD.smn)return;
  const key=`${S.sel.lat.toFixed(1)},${S.sel.lon.toFixed(1)}`;
  if((SMN.key===key&&Date.now()-SMN.at<600e3)||SMN.busy)return;
  SMN.busy=true;
  try{
    const r=await fetch(`${BUILD.smn}?lat=${S.sel.lat.toFixed(2)}&lon=${S.sel.lon.toFixed(2)}`);
    if(!r.ok)throw new Error("HTTP "+r.status);
    SMN.d=await r.json();SMN.key=key;SMN.at=Date.now();
  }catch(e){SMN.d={err:e.message};SMN.key=key;SMN.at=Date.now()-300e3}
  finally{SMN.busy=false;if(TD.on)renderToday()}
}
function smnDayLabel(x,k){
  if(!x.date)return`Día ${x.n}`;
  const d=new Date(x.date+"T12:00:00");
  if(Number.isNaN(d.getTime()))return`Día ${x.n}`;
  const t=d.toLocaleDateString("es-MX",{weekday:"short",day:"numeric"}).replace(".","");
  return k===0?"Hoy":t;
}
function tdSmnCard(){
  const d=SMN.d;
  if(!BUILD.smn||!d||d.err||!d.available||!d.daily||!d.daily.length)return"";
  const m=d.municipality,pla=S.sel.name?esc(S.sel.name):"tu lugar";
  const rows=d.daily.slice(0,4).map((x,k)=>{
    const rain=Number.isFinite(x.rain)&&x.rain>=0.1;
    return`<div class="tdday"><span class="smnd">${esc(smnDayLabel(x,k))}${x.sky?`<small class="smnsky">${esc(x.sky)}</small>`:""}</span><b class="num">${Number.isFinite(x.tmax)?fmt(x.tmax):"–"}° <small>${Number.isFinite(x.tmin)?fmt(x.tmin):"–"}°</small></b><span class="num rr${rain?"":" nil"}">${rain?`${fmt(x.rain,x.rain<10?1:0)}&nbsp;mm`:"–"}</span><span class="num fs">${Number.isFinite(x.pop)?`${fmt(x.pop)} %`:"–"}</span></div>`}).join("");
  const near=m.dist_km>25?` · a ${fmt(m.dist_km)} km de ${pla}`:"";
  return`<div class="tdcard tdsmn"><div class="tdh">Pronóstico oficial del SMN</div><div class="tddays">${rows}</div><p class="tdnote">Municipio de ${esc(m.name)}, ${esc(m.state)}${near}. Fuente: Servicio Meteorológico Nacional (CONAGUA). Es el pronóstico del municipio completo, no de un punto exacto, y no es el pronóstico de Ventus.</p></div>`;
}
