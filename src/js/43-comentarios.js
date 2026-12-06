const FBK={file:null,kinds:[["idea","Idea o sugerencia"],["fallo","Algo no funciona"],["dato","Dato incorrecto"],["otro","Otro"]],k:"",busy:false};
function fbBuild(){$("#fbKinds").innerHTML=FBK.kinds.map(([k,n])=>`<button type="button" role="radio" aria-checked="${FBK.k===k}" data-k="${k}">${n}</button>`).join("")}
function fbSetFile(f){FBK.file=f;$("#fbFile").value="";const n=$("#fbFileName");n.hidden=$("#fbRm").hidden=!f;n.textContent=f?f.name.slice(0,28):""}
function fbShrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{URL.revokeObjectURL(u);let k=Math.min(1,1280/Math.max(im.naturalWidth,im.naturalHeight));
    const go=q=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext("2d").drawImage(im,0,0,c.width,c.height);
      c.toBlob(b=>{if(!b)return no(new Error("img"));if(b.size>380*1024){if(q>.45)return go(q-.12);if(k>.4){k*=.75;return go(.7)}return no(new Error("grande"))}ok(b)},"image/jpeg",q)};go(.72)};
  im.onerror=()=>{URL.revokeObjectURL(u);no(new Error("img"))};im.src=u})}
function fbOpen(){
  FBK.k="";fbSetFile(null);fbBuild();$("#fbMsg").value="";$("#fbCnt").textContent="0/1200";$("#fbErr").textContent="";
  closeMenu();const d=$("#fbDlg");if(typeof d.showModal==="function"&&!d.open)d.showModal();setTimeout(()=>$("#fbMsg").focus(),60);
}
$("#fbKinds").onclick=e=>{const b=e.target.closest("button[data-k]");if(!b)return;FBK.k=b.dataset.k;fbBuild();$("#fbErr").textContent=""};
$("#fbMsg").oninput=()=>{$("#fbCnt").textContent=$("#fbMsg").value.length+"/1200"};
$("#fbAtt").onclick=()=>$("#fbFile").click();
$("#fbFile").onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;if(!/^image\//.test(f.type)){$("#fbErr").textContent="El archivo debe ser una imagen.";return}$("#fbErr").textContent="";fbSetFile(f)};
$("#fbRm").onclick=()=>fbSetFile(null);
$("#fbClose").onclick=()=>$("#fbDlg").close();
$("#fbSend").onclick=async()=>{
  if(FBK.busy)return;const m=$("#fbMsg").value.trim(),err=$("#fbErr");
  if(!FBK.k){err.textContent="Elige el tipo de comentario.";return}
  if(m.length<5){err.textContent="Cuéntanos un poco más (mínimo 5 letras).";return}
  if(!BUILD.feedback){$("#fbDlg").close();toast("Vista previa: el comentario no se envía.");return}
  FBK.busy=true;$("#fbSend").disabled=true;err.textContent="";
  try{
    const res=await fetch(BUILD.feedback,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.assign(errEnv(),{k:FBK.k,m,c:$("#fbContact").value.trim().slice(0,120)})),cache:"no-store"});
    const j=await res.json().catch(()=>({}));
    if(!res.ok)throw new Error(j.message||(res.status===429?"Demasiados envíos. Intenta más tarde.":`No se pudo enviar (error ${res.status}).`));
    let extra="";
    if(FBK.file&&j.id&&BUILD.feedbackimg){
      try{const b=await fbShrink(FBK.file);const r2=await fetch(BUILD.feedbackimg+"?id="+encodeURIComponent(j.id),{method:"POST",headers:{"Content-Type":"image/jpeg"},body:b,cache:"no-store"});if(!r2.ok)throw new Error("up")}
      catch(e2){extra=" La captura no se pudo adjuntar."}
    }
    $("#fbDlg").close();toast("Gracias. Recibimos tu comentario."+extra,4800);
  }catch(e){err.textContent=e.message||"No se pudo enviar. Revisa tu conexión."}
  finally{FBK.busy=false;$("#fbSend").disabled=false}
};
$("#mFb").onclick=fbOpen;
