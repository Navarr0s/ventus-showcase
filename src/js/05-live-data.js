/* ---------- live data ---------- */
class FetchError extends Error{constructor(msg,status){super(msg);this.status=status}}
async function getJSON(url){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),30000);
  try{
    const r=await fetch(url,{signal:ac.signal,headers:{Accept:"application/json"}});
    if(!r.ok){let body="";try{body=(await r.text()).slice(0,200)}catch(e){}throw new FetchError(`HTTP ${r.status} ${body}`.trim(),r.status)}
    return await r.json();
  }catch(e){if(e.name==="AbortError")throw new FetchError("Tiempo de espera agotado (30 s)",0);if(e instanceof FetchError)throw e;throw new FetchError(e.message||"Error de red",0)}
  finally{clearTimeout(to)}
}
async function getBin(url){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),60000);
  try{const r=await fetch(url,{signal:ac.signal});if(!r.ok)throw new FetchError(`HTTP ${r.status}`,r.status);return new Uint8Array(await r.arrayBuffer())}
  catch(e){if(e.name==="AbortError")throw new FetchError("Tiempo de espera agotado (60 s)",0);if(e instanceof FetchError)throw e;throw new FetchError(e.message||"Error de red",0)}
  finally{clearTimeout(to)}
}
const modelBase=m=>`${BUILD.gfs}${m==="ecmwf"?"ecmwf/":""}`;
async function loadGfs(cur,model){
  if(D&&D.src==="gfs"&&D.model===model&&D.run===cur.run&&!D.stale)return{ts:D.ts,same:true};
  if(cur.version!==2||!cur.sets||!cur.sets.a)throw new FetchError("Formato de pronóstico no reconocido.",0);
  setGrid(cur.sets.a.grid);TL.init(cur,modelBase(model));
  return{times:cur.times,ts:cur.ts,live:true,marine:true,stale:Date.now()-cur.run_ts>(model==="ecmwf"?30:20)*3600e3,dt:cur.dt||3,src:"gfs",model,modelName:cur.model||"GFS",run:cur.run,runTs:cur.run_ts,toff:0};
}
async function loadData(){
  if(BUILD.gfs){
    let cur=null,model=S.model;
    if(model==="ecmwf"){try{cur=await getJSON(`${modelBase("ecmwf")}current.json`)}catch(e){model="gfs";S.model="gfs";savePrefs();syncModelUI();toast("ECMWF todavía no está disponible; se muestra GFS.",4500)}}
    if(!cur){try{cur=await getJSON(`${modelBase("gfs")}current.json`)}catch(e){if(!BUILD.data||e.status!==404)throw e}}
    if(cur)return loadGfs(cur,model);
  }
  const r=await getJSON(BUILD.data);
  const g=r.grid||{};
  if(!(g.nx>1&&g.ny>1&&g.dlat>0&&g.dlon>0))throw new FetchError("El archivo de pronóstico no tiene una malla válida.",0);
  for(const k in r.v)if(r.v[k].length!==r.times.length*g.nx*g.ny)throw new FetchError("El archivo de pronóstico está incompleto.",0);
  setGrid(g);
  const v={};for(const k in r.v){const a=r.v[k],f=new Float32Array(a.length);for(let i=0;i<a.length;i++){const x=a[i];f[i]=x==null?NaN:x}v[k]=f}
  const stale=Date.now()-r.ts>(CFG.refreshHours*2+1)*3600e3;
  TL.init(null);
  return{times:r.times,v,ts:r.ts,live:true,marine:!!r.marine&&!!v.wave_height,stale,dt:1,src:"om",toff:0};
}
async function loadStatus(){
  if(!BUILD.status)return null;
  try{return await getJSON(BUILD.status)}catch(e){return null}
}
