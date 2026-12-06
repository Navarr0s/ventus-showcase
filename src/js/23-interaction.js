/* ---------- interaction ---------- */
const ptrs=new Map();let drag=null,pinch=null,moved=0,ptrType="mouse";
const tapSlop=()=>ptrType==="mouse"?4:12,hitR=r=>ptrType==="mouse"?r:Math.max(r,24);
const topC=cv.top;
topC.addEventListener("pointerdown",e=>{ptrType=e.pointerType||"mouse";topC.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;closeMenu();
  if(ptrs.size===1)drag={x:e.clientX,y:e.clientY,lon:V.lon,my:V.my};
  if(ptrs.size===2){const[a,b]=[...ptrs.values()];pinch={d:Math.hypot(a.x-b.x,a.y-b.y),k:V.k};drag=null}});
topC.addEventListener("pointermove",e=>{
  if(ptrs.has(e.pointerId))ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptrs.size===2){const[a,b]=[...ptrs.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt((a.x+b.x)/2,(a.y+b.y)/2,pinch.k*d/pinch.d/V.k);moved+=10;return}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));if(moved>tapSlop()){topC.classList.add("dragging");$("#probe").hidden=true;V.lon=drag.lon-dx/V.k;V.my=drag.my+dy/V.k;clampView();scheduleRedraw()}}
  else if(e.pointerType==="mouse"&&D)probe(e.clientX,e.clientY);
});
const endPtr=e=>{const was=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;if(!ptrs.size){topC.classList.remove("dragging");if(was&&drag&&moved<=tapSlop()&&e.type==="pointerup")pick(e.clientX,e.clientY);drag=null}};
topC.addEventListener("pointerup",endPtr);topC.addEventListener("pointercancel",endPtr);
topC.addEventListener("pointerleave",()=>{$("#probe").hidden=true});
topC.addEventListener("wheel",e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*0.0018))},{passive:false});
topC.addEventListener("keydown",e=>{const s=60/V.k;const m={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,s],ArrowDown:[0,-s]}[e.key];
  if(m){V.lon+=m[0];V.my+=m[1];clampView();scheduleRedraw();e.preventDefault();e.stopPropagation()}
  else if(e.key==="Enter"){pick(W/2,H/2);e.preventDefault()}});
const kMin=()=>Math.max(1,W/360);
function clampView(){
  const hw=W/2/V.k,hh=H/2/V.k,MY=mY(84);
  V.lon=hw>=180?0:Math.max(-180+hw,Math.min(180-hw,V.lon));
  V.my=hh>=MY?0:Math.max(-MY+hh,Math.min(MY-hh,V.my));
}
function zoomAt(x,y,f){const lo=xl(x),my=V.my-(y-H/2)/V.k;V.k=Math.max(kMin(),Math.min(KMAX,V.k*f));V.lon=lo-(x-W/2)/V.k;V.my=my+(y-H/2)/V.k;clampView();scheduleRedraw()}
function centerOn(lat,lon){V.lon=lon+(isMobile()||S.clean||S.pnlHide?0:(376/2)/V.k);V.my=mY(lat)-(isMobile()&&!S.clean?(H*0.18)/V.k:0);clampView();redraw();writeHash()}
function select(sel,{center=false}={}){
  S.sel=sel;if(center)centerOn(sel.lat,sel.lon);else{drawLabels();drawTop()}updatePanel(true);if(typeof autoModel==="function")setTimeout(autoModel,1200);
  if(S.clean){if(D)toast(`${S.sel.name||coordStr(sel.lat,sel.lon)} · ${$("#miniwind").dataset.txt||""}`,4500)}
  else if(isMobile())setSheet(true);
}
function pick(x,y){
  if(RT.on&&RT.pick!=null){rtMapPick(yl(y),xl(x));return}
  const rp=repHit(x,y);if(rp){showRepCard(rp,x,y);return}
  const cm=typeof camHit==="function"?camHit(x,y):null,ob=obsHit(x,y);
  if(cm&&(!ob||cm.d<=ob.d)){const c=cm.c;if(c.cams){zoomAt(x,y,3);toast(`${c.cams.length} webcams aquí: acércate para elegir una.`,2600)}else openCam(c);return}
  if(ob){showObsCard(ob.o,x,y);return}
  hideObsCard();
  const hs=stormHit(x,y);if(hs){focusStorm(hs.id);return}
  const sp=stormPtHit(x,y);if(sp){showStormPt(sp,x,y);return}
  const la=yl(y),lo=xl(x);let best=null,bd=16;
  for(const s of SPOTS){const d=Math.hypot(lx(s.lon)-x,ly(s.lat)-y);if(d<bd){bd=d;best=s}}
  if(!best&&!inGrid(la,lo)&&!(D&&D.src==="gfs"&&Math.abs(la)<=85)){toast("Ese punto está fuera del área con datos.");return}
  select(best?{...best}:{lat:la,lon:lo,name:""});
}
function probe(x,y){
  const L=layer(),pr=$("#probe");const la=yl(y),lo=xl(x);
  if(L.sat){pr.hidden=true;return}
  let v=fsample(fieldsFor(L.v,S.t),la,lo);
  if(L.marine&&inLand(la,lo))v=NaN;
  if(v!==v){pr.hidden=true;return}
  let extra="";if(L.kind==="speed"){const u=fsample(fieldsFor("U",S.t),la,lo),vv=fsample(fieldsFor("V",S.t),la,lo);if(u===u)extra=` del ${card(dirFromUV(u,vv))}`}
  pr.innerHTML=`<b>${valFmt(L,v)}</b> ${unitOf(L)}${extra}`;pr.hidden=false;pr.style.left=x+"px";pr.style.top=y+"px";
}
