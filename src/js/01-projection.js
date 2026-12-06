/* ---------- projection ---------- */
const R2D=180/Math.PI,D2R=Math.PI/180;
const mY=lat=>Math.log(Math.tan(Math.PI/4+lat*D2R/2))*R2D;
const iY=my=>(2*Math.atan(Math.exp(my*D2R))-Math.PI/2)*R2D;
let W=0,H=0,DPR=1;
const V={lon:HOME.lon-0.2,my:mY(HOME.lat-0.4),k:90};
const lx=lon=>(lon-V.lon)*V.k+W/2;
const ly=lat=>H/2-(mY(lat)-V.my)*V.k;
const xl=x=>(x-W/2)/V.k+V.lon;
const yl=y=>iY(V.my-(y-H/2)/V.k);
