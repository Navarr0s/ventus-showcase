/* ---------- umbrales de avisos ---------- */
const TH_KEY="ventus-th-v1",TH_DEF={wind:39,gust:62,wave:2.5,rain:10,heat:38,feels:35,wbgt:31.1};
const TH_ST=store.get(TH_KEY)||{};if(TH_ST.feels===40&&TH_ST.fv!==2)TH_ST.feels=35;
let TH={...TH_DEF,...TH_ST};
for(const k in TH_DEF)if(!(typeof TH[k]==="number"&&isFinite(TH[k])&&TH[k]>0))TH[k]=TH_DEF[k];
function alertList(ser,from){
  const A=[],u=U().l;if(!ser)return A;
  const fo=(a,th)=>{if(!a)return -1;for(let t=from;t<a.length;t++)if(a[t]>=th)return t;return -1};
  const mx=a=>{let m=-Infinity,i=-1;for(let t=from;t<a.length;t++)if(a[t]>m){m=a[t];i=t}return[m,i]};
  const add=(key,a,th,c,title,f)=>{const i=fo(a,th);if(i<0)return false;const[m,j]=mx(a);A.push({key,c,title,i,j,m,f});return true};
  add("gust",ser.wind_gusts_10m,TH.gust,"var(--crit)",`Ráfagas de ${spd(TH.gust)} ${u} o más`,x=>`${spd(x)} ${u}`);
  add("wind",ser.spd,TH.wind,"var(--warn)",`Viento sostenido de ${spd(TH.wind)} ${u} o más`,x=>`${spd(x)} ${u}`);
  if(ser.marine&&!add("wave",ser.wave_height,Math.max(4,TH.wave*1.6),"var(--crit)",`Mar gruesa o mayor (ola de ${fmt(Math.max(4,TH.wave*1.6),1)} m o más)`,x=>`${fmt(x,1)} m`))add("wave",ser.wave_height,TH.wave,"var(--warn)",`Oleaje de ${fmt(TH.wave,1)} m o más`,x=>`${fmt(x,1)} m`);
  add("rain",ser.precipitation,TH.rain,"var(--warn)",`Lluvia intensa (${fmt(TH.rain,TH.rain<10?1:0)} mm/h o más)`,x=>`${fmt(x,1)} mm/h`);
  add("heat",ser.temperature_2m,TH.heat,"var(--warn)",`Calor (${fmt(TH.heat)} °C o más)`,x=>`${fmt(x,1)} °C`);
  const ws=wbgtSer(ser);if(ws){const[mw]=mx(ws.map(x=>x===x?x:-99)),wc=wbgtCat(mw);add("wbgt",ws.map(x=>x===x?x:-99),TH.wbgt,mw>=31.1?"var(--crit)":"var(--warn)",`Calor al sol (WBGT ${fmt(TH.wbgt,1)} °C o más)${wc?` · ${wc.n.toLowerCase()}, descansa ${wc.r} min de cada hora`:""}`,x=>`${fmt(x,1)} °C`)}
  const fs=feelsSer(ser);if(fs){const[mf]=mx(fs),hc=hiCat(mf);add("feels",fs,TH.feels,hc&&mf>=40?"var(--crit)":"var(--warn)",`Sensación térmica de ${fmt(TH.feels)} °C o más${hc?` · ${hc.n.toLowerCase()}`:""}`,x=>`${fmt(x)} °C`)}
  return A;
}
function renderAlerts(){
  if(!SER)return;
  const A=alertList(SER,S.now);
  $("#alerts").innerHTML=A.length?A.map(a=>`<div class="alert" style="--c:${a.c}"><div><b>${esc(a.title)}</b><br><span>Desde ${when(a.i)} · máximo ${a.f(a.m)} el ${when(a.j)}</span></div></div>`).join(""):`<div class="alert" style="--c:var(--ok)"><div><b>Sin avisos</b><br><span>Ningún umbral superado en lo que resta del pronóstico.</span></div></div>`;
}
function openTh(){
  const d=$("#thDlg"),f=$("#thForm");for(const k in TH)f.elements[k].value=TH[k];
  if(typeof d.showModal==="function"&&!d.open)d.showModal();
}
$("#thReset").onclick=()=>{const f=$("#thForm");for(const k in TH_DEF)f.elements[k].value=TH_DEF[k]};
$("#thDlg").addEventListener("close",()=>{
  if($("#thDlg").returnValue!=="ok")return;
  const f=$("#thForm"),n={};
  for(const k in TH_DEF){const v=parseFloat(String(f.elements[k].value).replace(",","."));n[k]=isFinite(v)&&v>0?v:TH_DEF[k]}
  TH=n;store.set(TH_KEY,{...TH,fv:2});FAVSER.clear();if(D){renderAlerts()}toast("Umbrales guardados.");
});
$("#thBtn").onclick=openTh;
$("#mTh").onclick=()=>{closeMenu();openTh()};
