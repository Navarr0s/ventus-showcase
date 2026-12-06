const TEL=(()=>{let on=true,id="";try{on=localStorage.getItem("ventus-telem")!=="0";id=localStorage.getItem("ventus-iid")||"";if(!/^[0-9a-f]{16}$/.test(id)){id=[...crypto.getRandomValues(new Uint8Array(8))].map(b=>b.toString(16).padStart(2,"0")).join("");localStorage.setItem("ventus-iid",id)}}catch(e){}return{on,id}})();
const ERRS={n:0,seen:new Set()};
function errEnv(){let pg="";try{pg=(typeof TD!=="undefined"&&TD.on)?"hoy":(typeof S!=="undefined"&&S.layer)||""}catch(e){}
  const h=document.documentElement.dataset;return{v:CFG.version,ui:h.ui||"",th:h.theme||"",vw:innerWidth,vh:innerHeight,ua:navigator.userAgent.slice(0,180),pg:String(pg),iid:TEL.on?TEL.id:""}}
function errSend(o){
  if(!BUILD.err||!TEL.on||ERRS.n>=5)return;
  if(/^(Script error\.?|ResizeObserver loop)/i.test(o.m))return;
  const key=o.m+"|"+o.s+"|"+o.l;if(ERRS.seen.has(key))return;ERRS.seen.add(key);ERRS.n++;
  try{fetch(BUILD.err,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign(errEnv(),o)),keepalive:true,cache:"no-store"}).catch(()=>{})}catch(e){}
}
addEventListener("error",e=>{if(!e||(e.target&&e.target!==window))return;errSend({m:String(e.message||"error"),s:String(e.filename||"").replace(location.origin,""),l:e.lineno|0,st:e.error&&e.error.stack?String(e.error.stack).replace(new RegExp(location.origin.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"g"),"").slice(0,600):""})});
addEventListener("unhandledrejection",e=>{const r=e.reason;errSend({m:"promesa: "+String((r&&r.message)||r||"rechazada"),s:"",l:0,st:r&&r.stack?String(r.stack).slice(0,600):""})});
