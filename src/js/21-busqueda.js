/* ---------- búsqueda ---------- */
const norm=x=>x.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const QIDX=[],QSEEN=new Map();
function qAdd(o){
  const key=`${norm(o.n)}|${o.lat==null?"":o.lat.toFixed(1)+"|"+o.lon.toFixed(1)}`,prev=QSEEN.get(key);
  if(prev){if(!prev.sub&&o.sub){prev.sub=o.sub;prev.qs=norm(o.sub)}return}QSEEN.set(key,o);
  if(o.sub==null&&o.lat!=null){const si=stateNear(o.lat,o.lon);o.sub=si>=0?ST[si].n:""}
  o.q=norm(o.n);o.qs=norm(o.sub||"");QIDX.push(o);
}
function addStatesToSearch(){
  ST.forEach(st=>qAdd({k:st.kind,cls:"st",r:0,n:st.n,sub:st.cc==="MX"?`Capital: ${st.cap}`:`${st.country}${st.cap?` · capital ${st.cap}`:""}`,go:()=>openState(st.i)}));
  ST.forEach(st=>{if(st.cap)qAdd({k:"Ciudad",r:1,n:st.cap,sub:`Capital de ${st.n}${st.cc==="MX"?"":`, ${st.country}`}`,lat:st.clat,lon:st.clon})});
}
SPOTS.forEach(sp=>qAdd({k:"Lugar",r:1,n:sp.name,sub:null,lat:sp.lat,lon:sp.lon}));
CITIES.forEach(c=>qAdd({k:"Ciudad",r:1,n:c[0],sub:null,lat:c[1],lon:c[2]}));
let placesState=BUILD.places?0:2;
function loadPlaces(){
  if(placesState)return;placesState=1;
  fetch(BUILD.places).then(r=>r.ok?r.json():Promise.reject(new Error("HTTP "+r.status))).then(j=>{
    for(const[c,cap,lat,lon]of j.c||[])qAdd({k:"País",cls:"st",r:0,n:c,sub:`Capital: ${cap}`,cap,lat,lon});
    for(const[n,lat,lon,ai,rk]of j.p)qAdd({k:rk>=2?"Ciudad":"Localidad",r:2,rk:rk||0,n,sub:j.a[ai]||"",lat,lon});
    placesState=2;if(document.activeElement===qIn&&qIn.value.trim())qRender();
  }).catch(e=>{placesState=0;console.warn("Ventus: localidades no disponibles",e)});
}
function qSearch(q){
  q=norm(q.trim()).replace(/\s+/g," ");if(!q)return[];
  const toks=q.split(" "),cl=xl(W/2),ca=yl(H/2),r=[];
  for(const o of QIDX){
    let i=o.q.indexOf(q),sc;
    if(i>=0)sc=i===0?0:o.q[i-1]===" "?1:2;
    else{if(toks.length<2)continue;const hay=o.q+" "+o.qs;if(!toks.every(t=>hay.includes(t)))continue;i=o.q.indexOf(toks[0]);if(i<0)continue;sc=3}
    if(sc===0&&o.q===q)sc=-1;
    const d=o.lat==null?0:Math.hypot(o.lat-ca,(o.lon-cl)*Math.cos(ca*D2R));
    r.push({s:sc*100+o.r*10-(o.rk||0)*4,d,o,i,l:o.q.indexOf(q)>=0?q.length:toks[0].length});
  }
  r.sort((a,b)=>a.s-b.s||a.d-b.d);
  return r.slice(0,8).map(x=>({...x.o,mi:x.i,ml:x.l}));
}
const qIn=$("#q"),qList=$("#qlist");let qRes=[],qSel=0;
function qClose(){qList.hidden=true;qIn.setAttribute("aria-expanded","false");qIn.removeAttribute("aria-activedescendant")}
function qRender(){
  if(!qIn.value.trim()){
    if(!FAVS.length){qRes=[];qClose();return}
    qRes=FAVS.map(f=>{const sub=favSub(f);return{k:"★",cls:"fav",n:f.name,mi:0,ml:0,sub:typeof sub==="string"?sub:sub.text,warn:typeof sub==="object",lat:f.lat,lon:f.lon,fav:true}});qSel=0;
    qList.innerHTML=`<li class="qhead" role="presentation">Favoritos</li>`+qRes.map((o,i)=>`<li class="favrow" role="option" id="qo${i}" aria-selected="${i===0}" data-i="${i}"><span class="k fav" aria-hidden="true">★</span><span class="n">${esc(o.n)}</span><span class="s${o.warn?" warn":""}">${esc(o.sub)}</span></li>`).join("");
    qList.hidden=false;qIn.setAttribute("aria-expanded","true");qIn.setAttribute("aria-activedescendant","qo0");return}
  qRes=qSearch(qIn.value);qSel=0;
  qList.innerHTML=qRes.length?qRes.map((o,i)=>`<li role="option" id="qo${i}" aria-selected="${i===0}" data-i="${i}"><span class="k ${o.cls||""}">${o.k}</span><span class="n">${esc(o.n.slice(0,o.mi))}<mark>${esc(o.n.slice(o.mi,o.mi+o.ml))}</mark>${esc(o.n.slice(o.mi+o.ml))}</span><span class="s">${esc(o.sub||"")}</span></li>`).join(""):`<li class="none" role="option" aria-disabled="true">${placesState===1?"Cargando localidades…":"Sin resultados. Prueba con otro nombre o agrega el estado, por ejemplo “El Rosario Sinaloa”."}</li>`;
  qList.hidden=false;qIn.setAttribute("aria-expanded","true");if(qRes.length)qIn.setAttribute("aria-activedescendant","qo0");else qIn.removeAttribute("aria-activedescendant");
}
function qGo(i){
  const o=qRes[i];if(!o)return;qIn.value="";qClose();qIn.blur();closeMenu();if(TD.back){TD.back=false;setTimeout(()=>setToday(true),0)}
  if(o.go){o.go();return}
  if(o.k==="País"){V.k=Math.max(kMin(),Math.min(V.k,55));select({lat:o.lat,lon:o.lon,name:o.cap},{center:true});return}
  if(o.fav){V.k=Math.max(V.k,110);select({lat:o.lat,lon:o.lon,name:o.n},{center:true});return}
  V.k=Math.max(V.k,o.k==="Localidad"?150:110);const sp=SPOTS.find(x=>x.name===o.n&&Math.abs(x.lat-o.lat)<0.01);
  select(sp?{...sp}:{lat:o.lat,lon:o.lon,name:o.n},{center:true});
}
qIn.addEventListener("input",()=>{loadPlaces();qRender()});
qIn.addEventListener("focus",()=>{loadPlaces();qRender()});
qIn.addEventListener("blur",()=>setTimeout(qClose,150));
qIn.addEventListener("keydown",e=>{
  if((e.key==="ArrowDown"||e.key==="ArrowUp")&&qRes.length){qSel=(qSel+(e.key==="ArrowDown"?1:-1)+qRes.length)%qRes.length;qList.querySelectorAll("li").forEach((li,i)=>li.setAttribute("aria-selected",i===qSel));qIn.setAttribute("aria-activedescendant","qo"+qSel);qList.children[qSel].scrollIntoView({block:"nearest"});e.preventDefault()}
  else if(e.key==="Enter"){if(!qRes.length&&qIn.value.trim())qRender();qGo(qSel);e.preventDefault()}
  else if(e.key==="Escape"){qIn.value="";qRes=[];qClose();qIn.blur();e.stopPropagation()}
});
qList.addEventListener("pointerdown",e=>{const li=e.target.closest("li[data-i]");if(li){e.preventDefault();qGo(+li.dataset.i)}});
