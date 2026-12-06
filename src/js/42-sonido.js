const SND={on:false,ctx:null,master:null,L:{},timer:0,thTimer:0,noise:null,pink:null};
SND.want=false;
function sndBtn(){
  const on=SND.on;
  return `<button type="button" class="ghost sm tdsnd" id="tdSnd" aria-pressed="${on}" aria-label="Sonido ambiente ${on?"activado":"desactivado"}" title="Sonido ambiente según el clima"><svg class="i" aria-hidden="true"><use href="#${on?"i-sound":"i-mute"}"/></svg><span>${on?"Sonido":"Silencio"}</span></button>`;
}
function sndBuf(ctx,kind){
  const n=ctx.sampleRate*3,b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);
  if(kind==="white"){for(let i=0;i<n;i++)d[i]=Math.random()*2-1}
  else{let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;b0=.99886*b0+w*.0555179;b1=.99332*b1+w*.0750759;b2=.969*b2+w*.153852;b3=.8665*b3+w*.3104856;b4=.55*b4+w*.5329522;b5=-.7616*b5-w*.016898;d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11;b6=w*.115926}}
  // cruce suave para que el bucle no haga clic
  const f=Math.floor(ctx.sampleRate*.05);for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k)}
  return b;
}
function sndSrc(ctx,buf){const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.start(0,Math.random()*2);return s}
function sndInit(){
  if(SND.ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  const ctx=new AC();SND.ctx=ctx;
  SND.white=sndBuf(ctx,"white");SND.pink=sndBuf(ctx,"pink");
  const m=ctx.createGain();m.gain.value=0;SND.master=m;const out=ctx.createGain();SND.out=out;m.connect(out);
  if(sndIOS()&&ctx.createMediaStreamDestination){try{const md=ctx.createMediaStreamDestination(),a=document.createElement("audio");a.setAttribute("playsinline","");a.srcObject=md.stream;a.style.display="none";document.body.appendChild(a);out.connect(md);SND.el=a}catch(e){SND.el=null}}
  if(!SND.el)out.connect(ctx.destination);
  const L=SND.L;
  {const s=sndSrc(ctx,SND.white),hp=ctx.createBiquadFilter(),lp=ctx.createBiquadFilter(),g=ctx.createGain(),rb=ctx.createGain(),lf=ctx.createOscillator(),ld=ctx.createGain();hp.type="highpass";hp.frequency.value=1500;lp.type="lowpass";lp.frequency.value=7000;g.gain.value=0;rb.gain.value=1;lf.frequency.value=.8;ld.gain.value=0;lf.connect(ld).connect(rb.gain);lf.start();s.connect(hp).connect(lp).connect(rb).connect(g).connect(m);L.rain=g;SND.F={hp,lp,ld}}
  {const s=sndSrc(ctx,SND.pink),bp=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();SND.F.bp=bp;bp.type="bandpass";bp.frequency.value=420;bp.Q.value=.6;g.gain.value=0;lfo.frequency.value=.13;lg.gain.value=.35;lfo.connect(lg);const base=ctx.createGain();base.gain.value=.65;s.connect(bp).connect(base).connect(g).connect(m);lg.connect(base.gain);lfo.start();L.wind=g}
  {const s=sndSrc(ctx,SND.pink),lp=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain(),base=ctx.createGain();lp.type="lowpass";lp.frequency.value=650;base.gain.value=.5;lfo.frequency.value=.09;lg.gain.value=.5;lfo.connect(lg).connect(base.gain);g.gain.value=0;s.connect(lp).connect(base).connect(g).connect(m);lfo.start();L.sea=g}
  {const o=ctx.createOscillator(),g=ctx.createGain(),am=ctx.createOscillator(),ag=ctx.createGain(),gate=ctx.createOscillator(),gg=ctx.createGain(),base=ctx.createGain();o.type="sine";o.frequency.value=4300;am.frequency.value=33;ag.gain.value=.5;base.gain.value=.5;am.connect(ag).connect(base.gain);gate.type="square";gate.frequency.value=2.3;gg.gain.value=.5;const gb=ctx.createGain();gb.gain.value=.5;gate.connect(gg).connect(gb.gain);o.connect(base).connect(gb).connect(g).connect(m);g.gain.value=0;o.start();am.start();gate.start();L.cri=g}
  {const s=sndSrc(ctx,SND.pink),lp=ctx.createBiquadFilter(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain(),base=ctx.createGain();lp.type="lowpass";lp.frequency.value=480;base.gain.value=.6;lfo.frequency.value=.07;lg.gain.value=.4;lfo.connect(lg).connect(base.gain);g.gain.value=0;s.connect(lp).connect(base).connect(g).connect(m);lfo.start();L.air=g}
  return true;
}
function sndIOS(){const u=navigator.userAgent||"";return/iP(hone|ad|od)/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)}
function sndSession(on){try{if(navigator.audioSession)navigator.audioSession.type=on?"playback":"auto"}catch(e){}}
function sndPlayEl(){if(SND.el){const p=SND.el.play();if(p&&p.catch)p.catch(()=>{})}}
function sndBlip(){
  const ctx=SND.ctx;if(!ctx)return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();
  o.type="sine";o.frequency.setValueAtTime(523,t);o.frequency.setValueAtTime(784,t+.11);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.35,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.34);
  o.connect(g).connect(SND.out);o.start(t);o.stop(t+.4);
}
function sndRain(e){
  const mm=e.pr>0?e.pr:0,pp=e.pp>=0?e.pp:NaN,sky=e.sky||"";
  let g=0;
  if(mm>=.05)g=.06+.5*(1-Math.exp(-mm/4));
  else if(/rain|storm/.test(sky)&&(pp>=60||pp!==pp))g=.045;
  if(g>0&&pp===pp)g*=.6+.4*Math.min(1,pp/100);
  const k=Math.min(1,mm/8);
  return{g:Math.min(.55,g),hp:2200-1600*k,lp:6500+2500*k,drop:g>0?.4*(1-k):0};
}
function sndTarget(){
  const e=TD.env;if(!e)return{rain:0,wind:0,sea:0,cri:0,air:.07,th:false,rr:sndRain({})};
  const sky=e.sky||"",w=e.w>0?e.w:0,rr=sndRain(e),rainy=rr.g>0;
  return{
    rain:rr.g,rr,
    wind:w>=10?Math.min(.5,(w-6)/90):0,
    sea:e.wv>=.6?Math.min(.35,.08+e.wv*.07):0,
    cri:/^night-(clear|cloud)$/.test(sky)&&e.t>=18&&!rainy&&w<20?.045:0,
    air:w>=10?.04:.07,
    th:sky==="storm"&&e.pr>=.3
  };
}
function sndSync(){
  if(!SND.on||!TD.on){return}
  if(!sndInit())return;
  const ctx=SND.ctx,t=ctx.currentTime,tg=sndTarget();
  for(const k of["rain","wind","sea","cri","air"])SND.L[k].gain.setTargetAtTime(tg[k],t,1.2);
  SND.master.gain.setTargetAtTime(.55,t,.8);
  {const F=SND.F,rr=tg.rr;if(F){F.hp.frequency.setTargetAtTime(rr.hp,t,1.5);F.lp.frequency.setTargetAtTime(rr.lp,t,1.5);F.ld.gain.setTargetAtTime(rr.drop,t,1.5);if(F.bp)F.bp.frequency.setTargetAtTime(Math.min(900,260+(TD.env&&TD.env.w>0?TD.env.w:0)*9),t,2)}}
  SND.th=tg.th;
  clearTimeout(SND.thTimer);
  if(tg.th&&!(FX&&FX.raf))SND.thTimer=setTimeout(function f(){sndThunder(1+Math.random()*7);if(SND.th&&SND.on&&TD.on)SND.thTimer=setTimeout(f,15000+Math.random()*28000)},8000+Math.random()*9000);
}
function sndThunder(d){
  if(!SND.on||!SND.ctx||!TD.on||!SND.th||SND.ctx.state!=="running")return;
  if(!(d>0))d=1+Math.random()*7;
  const ctx=SND.ctx,t0=ctx.currentTime+d/.343,dur=2.5+d*.55+Math.random()*1.5,lvl=Math.min(1,1.1/(1+d/2.5)+.15);
  const s=ctx.createBufferSource();s.buffer=SND.pink;s.loop=true;
  const lp=ctx.createBiquadFilter(),g=ctx.createGain();lp.type="lowpass";lp.frequency.setValueAtTime(Math.max(120,420-d*30),t0);lp.frequency.exponentialRampToValueAtTime(55,t0+dur);
  g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(lvl,t0+(d<3?.03:.15));g.gain.exponentialRampToValueAtTime(lvl*.4,t0+.9+d*.1);g.gain.setTargetAtTime(0,t0+1+d*.1,dur/4);
  s.connect(lp).connect(g).connect(SND.master);s.start(t0,Math.random()*2);s.stop(t0+dur+1.5);
}
function sndStop(){
  clearTimeout(SND.thTimer);sndSession(false);setTimeout(()=>{if(!SND.on){try{if(SND.el)SND.el.pause()}catch(e){}if(SND.ctx&&SND.ctx.state==="running")SND.ctx.suspend().catch(()=>{})}},1800);
  if(SND.ctx&&SND.master){const t=SND.ctx.currentTime;SND.master.gain.cancelScheduledValues(t);SND.master.gain.setTargetAtTime(0,t,.25)}
}
function sndToggle(){
  SND.on=!SND.on;
  if(SND.on){sndSession(true);if(sndInit()){sndPlayEl();if(SND.ctx.state!=="running")SND.ctx.resume().catch(()=>{});sndSync();sndBlip()}}else sndStop();
  const b=$("#tdSnd");if(b){b.outerHTML=sndBtn()}
  if(typeof toast==="function")toast(SND.on?"Sonido ambiente activado":"Sonido ambiente desactivado");
}
document.addEventListener("click",e=>{if(e.target.closest("#tdSnd"))sndToggle()});
document.addEventListener("visibilitychange",()=>{if(!SND.ctx)return;if(document.hidden)SND.ctx.suspend().catch(()=>{});else if(SND.on&&TD.on){sndSession(true);sndPlayEl();SND.ctx.resume().then(sndSync).catch(()=>{})}});
document.addEventListener("pointerdown",()=>{if(SND.on&&SND.ctx&&SND.ctx.state!=="running"){sndPlayEl();SND.ctx.resume().catch(()=>{})}},{passive:true});
setInterval(()=>{if(SND.on&&TD.on&&!document.hidden)sndSync()},60000);
