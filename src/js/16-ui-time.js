/* ---------- UI: time ---------- */
function dayMarks(){
  const out=[],dt=DT();let prev="";
  D.times.forEach((s,i)=>{const o=tp(s),k=s.slice(0,10);if(k!==prev){out.push({i,mid:i-o.h/dt,noon:i+(12-o.h)/dt,o});prev=k}});
  return out;
}
const trackPos=i=>`calc(8px + (100% - 16px) * ${i/(D.times.length-1)})`;
function buildTimeline(){
  const days=$("#days"),tks=$("#tks");days.innerHTML="";tks.innerHTML="";const n=D.times.length;
  const marks=dayMarks(),starts=new Set(marks.map(m=>m.i)),dt=DT();
  for(const m of marks){
    if(m.mid<0&&m.o.h>12)continue;
    const sp=document.createElement("span");sp.style.left=`${Math.max(0,m.mid)/(n-1)*100}%`;sp.innerHTML=`${dowOf(m.o)}<em> ${m.o.d}</em>`;
    {const k=marks.indexOf(m),cf=fcConf(k);if(k>=5){sp.classList.add("far");sp.title=cf.n}}
    if(m.i+stepsOf(24)<=S.now)sp.classList.add("past");days.appendChild(sp);
  }
  D.times.forEach((s,i)=>{const o=tp(s);if(!starts.has(i)&&(dt>=3||o.h%6===0)){const b=document.createElement("b");b.style.left=`${i/(n-1)*100}%`;tks.appendChild(b)}});
  $("#tslider").max=n-1;
  $("#nowmark").style.left=trackPos(S.now);
  requestAnimationFrame(fitDays);
}
function fitDays(){
  const sp=[...$("#days").children];
  sp.forEach(e=>{e.classList.remove("tight");if(e.dataset.full)e.innerHTML=e.dataset.full;else e.dataset.full=e.innerHTML});
  const over=k=>k<sp.length-1&&sp[k].offsetLeft+sp[k].scrollWidth+2>sp[k+1].offsetLeft;
  for(let k=0;k<sp.length;k++)if(over(k))sp[k].textContent=sp[k].textContent.trim().charAt(0);
  for(let k=0;k<sp.length;k++)if(over(k))sp[k].classList.add("tight");
}
function tLabel(){
  const o=tp(D.times[S.t]);if(!S.f)return{o,hh:`${p2(o.h)}:00`};
  const d=new Date(Date.UTC(o.y,o.m-1,o.d,o.h)+Math.round(S.f*DT()*60)*60000);
  return{o:{y:d.getUTCFullYear(),m:d.getUTCMonth()+1,d:d.getUTCDate(),h:d.getUTCHours()},hh:`${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`};
}
function syncTime(){
  const{o,hh}=tLabel();$("#tDay").textContent=`${dowOf(o)} ${p2(o.d)}/${p2(o.m)}`;
  $("#tHour").textContent=hh;
  const dh=Math.round((S.t+S.f-S.now)*DT());$("#tRel").textContent=dh===0?"ahora":dh>0?`dentro de ${dh} h`:`hace ${-dh} h`;
  $("#tslider").value=S.t;
  $("#tslider").setAttribute("aria-valuetext",`${dowOf(o)} ${o.d}, ${p2(o.h)}:00`);
  $("#nowbtn").setAttribute("aria-disabled",dh===0);
  {const pb=$('#pnav [data-go="pTop"]');if(pb)pb.textContent=dh===0?"Ahora":`${dowOf(o)} ${hh}`}
  syncHours();
}
function setT(t){if(!D)return;S.t=Math.max(0,Math.min(D.times.length-1,t));S.f=0;syncTime();drawOverlay();drawTop();updPR();updatePanel(false);markMeteogram();markModels();schedulePrefetch()}
let prefTimer=0;
function schedulePrefetch(){clearTimeout(prefTimer);prefTimer=setTimeout(prefetchAhead,S.playing?60:400)}
function prefetchAhead(){
  if(!D||D.src!=="gfs"||document.hidden)return;
  const L=layer(),n=D.times.length;TL.quiet=true;
  const ahead=isMobile()?1:3;
  try{for(let k=1;k<=ahead;k++){const t=S.t+k;if(t>=n)break;if(!L.sat)fieldsFor(L.v,t);if(S.wind!=="none")fieldsFor("U",t);if(S.iso)fieldsFor("pressure_msl",t)}}
  finally{TL.quiet=false}
}
let playTimer=null;
function togglePlay(on){
  if(!D)return;
  S.playing=on??!S.playing;
  $("#play").innerHTML=`<svg class="i"><use href="#i-${S.playing?"pause":"play"}"/></svg>`;
  $("#play").setAttribute("aria-label",S.playing?"Pausar":"Reproducir");
  clearInterval(playTimer);
  if(!S.playing&&S.f){S.f=0;syncTime();drawOverlay();drawTop();updPR()}
  if(S.playing){const sub=Math.max(1,DT()*2);playTimer=setInterval(()=>{
    if(S.t+1>=D.times.length){setT(S.now);return}
    const nf=S.f+1/sub;
    if(nf>=0.999){setT(S.t+1);return}
    S.f=nf;syncTime();drawOverlay();drawTop();updPR();
  },reduceMotion?650:Math.round(650/sub))}
}
