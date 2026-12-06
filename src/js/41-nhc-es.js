/* ---------- boletines del NHC traducidos ---------- */
const NHC_N="(\\d+(?:[.,]\\d+)?)";
const nhcNum=x=>parseFloat(String(x).replace(",","."));
const nhcR5=x=>x<20?Math.max(1,Math.round(x)):Math.round(x/5)*5;
const nhcMm=x=>nhcR5(nhcNum(x)*25.4);
const nhcRules=[[new RegExp(NHC_N+"\\s*MI\\.{2,3}\\s*"+NHC_N+"\\s*KM(?![/\\w])","gi"),(m,a,b)=>b+" km"],[new RegExp(NHC_N+"\\s*MPH\\.{2,3}\\s*"+NHC_N+"\\s*KM/H","gi"),(m,a,b)=>b+" km/h"],[new RegExp(NHC_N+"\\s*MB\\b","gi"),(m,a)=>a+" hPa"],[new RegExp(NHC_N+"\\s*(?:a|-|–|hasta)\\s*"+NHC_N+"\\s*pulgadas?\\s*\\(\\s*"+NHC_N+"\\s*(?:a|-|–)\\s*"+NHC_N+"\\s*mm\\s*\\)","gi"),(m,a,b,c,d)=>c+" a "+d+" mm"],[new RegExp(NHC_N+"\\s*(?:a|-|–|hasta)\\s*"+NHC_N+"\\s*pulgadas?","gi"),(m,a,b)=>nhcMm(a)+" a "+nhcMm(b)+" mm"],[new RegExp(NHC_N+"\\s*pulgadas?","gi"),(m,a)=>nhcMm(a)+" mm"],[new RegExp(NHC_N+"\\s*(?:a|-|–|hasta)\\s*"+NHC_N+"\\s*pies?\\b","gi"),(m,a,b)=>(nhcNum(a)*0.3048).toFixed(1)+" a "+(nhcNum(b)*0.3048).toFixed(1)+" m"],[new RegExp(NHC_N+"\\s*pies?\\b","gi"),(m,a)=>(nhcNum(a)*0.3048).toFixed(1)+" m"],[new RegExp(NHC_N+"\\s*millas?\\s*\\(\\s*"+NHC_N+"\\s*km\\s*\\)","gi"),(m,a,b)=>b+" km"],[new RegExp(NHC_N+"\\s*(?:MPH|millas por hora)","gi"),(m,a)=>nhcR5(nhcNum(a)*1.609)+" km/h"],[new RegExp(NHC_N+"\\s*millas?(?!\\s*náuticas)","gi"),(m,a)=>nhcR5(nhcNum(a)*1.609)+" km"]];
const nhcMetric=t=>nhcRules.reduce((s,[re,f])=>s.replace(re,f),String(t||""));
const NHCES={m:new Map()};
const nhcKey=s=>String(s&&s.id||"").toLowerCase().replace(/[^a-z0-9]/g,"");
function nhcBox(s){if(!s||s.source!=="nhc"||!nhcKey(s))return"";return`<div class="nhces" data-sid="${nhcKey(s)}" data-adv="${esc(String(s.adv||""))}"></div>`}
async function nhcLoad(k){
  const o=NHCES.m.get(k);if(o&&(o.busy||Date.now()-o.at<10*60e3))return o.v;
  NHCES.m.set(k,{at:Date.now(),busy:true,v:o?o.v:null});
  let v=null;try{const r=await fetch(`/data/ai/nhc_${k}.json`);if(r.ok)v=await r.json()}catch(_){}
  NHCES.m.set(k,{at:Date.now(),busy:false,v});return v;
}
async function nhcFill(){
  for(const el of document.querySelectorAll(".nhces:not([data-ok])")){
    const k=el.dataset.sid,v=await nhcLoad(k);
    if(!v||!v.texto||(el.dataset.adv&&v.adv&&String(v.adv)!==el.dataset.adv)){continue}
    el.dataset.ok="1";
    el.innerHTML=`<details><summary>Boletín del NHC en español</summary><p class="narbody nhctx">${esc(nhcMetric(v.texto))}</p><p class="tdnote">Traducción automática del aviso público núm. ${esc(String(v.adv||""))} del Centro Nacional de Huracanes, hecha por IA y revisada con reglas para no alterar cifras; Ventus muestra las distancias en km, los vientos en km/h y la lluvia en mm (conversión automática de las millas, mph y pulgadas del original). Si hay diferencia, vale el original en inglés${v.url?`: <a href="${esc(v.url)}" target="_blank" rel="noopener" aria-label="Ver aviso original del NHC en inglés">ver original</a>`:""}. No es un aviso oficial de Ventus.</p></details>`;
  }
}
{let t=0;new MutationObserver(()=>{clearTimeout(t);t=setTimeout(nhcFill,250)}).observe(document.body,{childList:true,subtree:true})}
