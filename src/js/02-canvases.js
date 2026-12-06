/* ---------- canvases ---------- */
const cv={base:$("#base"),ovl:$("#ovl"),lbl:$("#lbl"),part:$("#part"),top:$("#top")};
const cx={};for(const k in cv)cx[k]=cv[k].getContext("2d");
const off=document.createElement("canvas"),offx=off.getContext("2d");
const CS=getComputedStyle(document.documentElement),CS_ROOT=CS;
const col=n=>CS.getPropertyValue(n).trim();

function resize(){
  DPR=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;
  {const tb=document.getElementById("timebar");if(tb)document.documentElement.style.setProperty("--tbh",tb.offsetHeight+"px")}
  for(const k in cv){cv[k].width=Math.round(W*DPR);cv[k].height=Math.round(H*DPR);cx[k].setTransform(DPR,0,0,DPR,0,0)}
  initParticles();redraw();positionLayers();
}
