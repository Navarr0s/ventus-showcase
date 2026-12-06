/* ---------- URL (vista compartible) ---------- */
let hashT=0;const LASTHASH_KEY="ventus-lasthash";
function writeHash(now){
  if(!BUILD.hash)return;
  const f=()=>{const h=`#${S.sel.lat.toFixed(3)},${S.sel.lon.toFixed(3)},${Math.round(V.k)},${S.layer}`;if(location.hash!==h)history.replaceState(null,"",h);store.set(LASTHASH_KEY,h)};
  clearTimeout(hashT);if(now)f();else hashT=setTimeout(f,400);
}
function readHash(){
  if(!BUILD.hash)return false;
  const m=location.hash.slice(1).split(",");if(m.length<2)return false;
  const la=+m[0],lo=+m[1],k=+m[2],ly2=m[3];
  if(!(la===la&&lo===lo)||Math.abs(la)>85||Math.abs(lo)>180)return false;
  const spot=SPOTS.find(s=>Math.abs(s.lat-la)<0.002&&Math.abs(s.lon-lo)<0.002);
  S.sel=spot?{...spot}:{lat:la,lon:lo,name:""};
  if(k>=1&&k<=KMAX)V.k=k;
  if(ly2&&LAYERS.some(l=>l.id===ly2))S.layer=ly2;
  return true;
}
