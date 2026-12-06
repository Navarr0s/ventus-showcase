/* ---------- acerca de ---------- */
function openAbout(){
  const d=$("#about");
  $("#aboutBody").innerHTML=`<p><b>Ventus ${esc(CFG.version)}</b> · pronóstico de viento, oleaje, lluvia y ciclones para las Américas, alojado en un servidor propio.</p>
<h3>Datos</h3><ul>
<li>Mapa: <a href="https://registry.opendata.aws/noaa-gfs-bdp-pds" target="_blank" rel="noopener">NOAA GFS y GFS-Wave</a> (dominio público) y <a href="https://www.ecmwf.int/en/forecasts/datasets/open-data" target="_blank" rel="noopener">ECMWF IFS</a> (CC BY 4.0).${D&&D.run?` Corrida en uso: ${esc(runLabel())}.`:""}</li>
${window.installInfo?`<li><b>Instalación:</b> ${esc(window.installInfo())}.</li>`:""}${freshInfo()?`<li><b>Frescura (${esc(modelName())}):</b> corrida ${esc(runLabel())}, procesada ${esc(agoStr(D.ts))} (${esc(freshInfo().lagTxt)} después del inicio de la corrida). ${esc(freshLine())} La hora esperada es una estimación con ese mismo retraso, no una promesa del proveedor.</li>`:""}
<li>Pronóstico por punto y comparación de modelos: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0).</li>
<li>Ciclones: <a href="https://www.nhc.noaa.gov/" target="_blank" rel="noopener">NOAA NHC</a> y <a href="https://www.gdacs.org/" target="_blank" rel="noopener">GDACS</a>.</li>
<li>Satélite: NOAA GOES vía <a href="https://nasa-gibs.github.io/gibs-api-docs/" target="_blank" rel="noopener">NASA GIBS</a>.</li>
<li>Observaciones: <a href="https://aviationweather.gov/" target="_blank" rel="noopener">AviationWeather.gov</a> (METAR) y <a href="https://www.ndbc.noaa.gov/" target="_blank" rel="noopener">NOAA NDBC</a> (boyas).</li>
<li>Mapa base © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a>. Costas y límites: <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth</a>. Localidades: <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0).</li>
</ul>
<h3>Privacidad</h3><p>Sin cuentas, cookies ni rastreo. Tus favoritos, umbrales y preferencias se guardan solo en este dispositivo. Los reportes del clima guardan solo el tipo, la hora y la ubicación redondeada a ~1 km, y desaparecen del mapa a los 90 minutos; para evitar abusos, el servidor usa una huella de tu conexión que cambia cada día. Si activas notificaciones, se guarda la dirección de envío que da tu navegador, los temas elegidos y el lugar de los avisos redondeado a ~1 km; al desactivarlas se borra. Para mostrar la colonia, el servidor consulta OpenStreetMap con coordenadas redondeadas a ~110 m y las guarda en caché sin relacionarlas contigo. Detalle completo en el <a href="/privacidad.html">aviso de privacidad</a> y los <a href="/terminos.html">términos de uso</a>.</p>
<h3>Aviso</h3><p>Pronóstico numérico sin revisión humana. No sustituye los avisos del SMN-CONAGUA, de Protección Civil ni de la Capitanía de Puerto, ni las cartas náuticas.</p>
<p>Atajos de teclado: tecla <kbd>?</kbd>. <button class="hintbtn" type="button" id="aboutLog">Novedades de esta versión</button></p>`;
  const lg=$("#aboutLog");if(lg)lg.onclick=()=>{d.close();openChangelog()};
  if(typeof d.showModal==="function"&&!d.open)d.showModal();
}
const mdInline=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/`([^`]+)`/g,"<code>$1</code>");
function openChangelog(){
  const d=$("#logDlg");
  $("#logBody").innerHTML=LOG.map((v,i)=>`<h3>${i===0?"Versión actual · ":""}${esc(v.v)}${v.date?` <span class="ldate">${esc(v.date)}</span>`:""}</h3>${v.note?`<p>${mdInline(v.note)}</p>`:""}${v.s.map(x=>`${x.h?`<h4>${esc(x.h)}</h4>`:""}<ul>${x.i.map(t=>`<li>${mdInline(t)}</li>`).join("")}</ul>`).join("")}`).join("");
  if(typeof d.showModal==="function"&&!d.open)d.showModal();
  $("#logBody").scrollTop=0;
}
$("#logClose").onclick=()=>$("#logDlg").close();
$("#mAbout").onclick=()=>{closeMenu();openAbout()};
$("#footAbout").onclick=openAbout;
{const st=$("#status");st.style.cursor="pointer";st.onclick=openAbout}
$("#aboutClose").onclick=()=>$("#about").close();

buildSpots();
spSel.onchange=()=>{const v=spSel.value;if(v==="")return;if(v[0]==="f"){const f=FAVS[+v.slice(1)];if(f)select({lat:f.lat,lon:f.lon,name:f.name},{center:true});return}select({...SPOTS[+v]},{center:true})};
scrubBind($("#mgram"),mgPick,()=>!!D);
let rzT=0;addEventListener("resize",()=>{clearTimeout(rzT);rzT=setTimeout(()=>{resize();if(D){renderMeteogram();renderModels();syncHours(true);fitDays()}positionFab()},80)});
let hiddenAt=0;
document.addEventListener("visibilitychange",()=>{
  if(document.hidden){hiddenAt=Date.now();togglePlay(false);return}
  if(D&&hiddenAt&&Date.now()-hiddenAt>10*60e3){const n=nowIndex();S.now=n;if(S.t!==n){buildTimeline();setT(n);renderHours();renderState()}}
  hiddenAt=0;maybeRefresh();
});

document.addEventListener("keydown",e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(!$("#tour").hidden)return;
  const tag=(e.target.tagName||"").toLowerCase();
  if(tag==="input"&&e.target.type!=="range"||tag==="select"||tag==="textarea")return;
  if(document.querySelector("dialog[open]"))return;
  if(e.key==="?"){openKeys();e.preventDefault();return}
  if(e.key==="Escape"&&TD.on){setToday(false);return}
  if(e.key==="Escape"&&RT.on){if(RT.pick!=null){RT.pick=null;rtMini(false);return}rtClose();return}
  if(e.key==="Escape"){closeMenu();if(!$("#obsCard").hidden){hideObsCard();return}if(S.clean)setClean(false);else if(isMobile())setSheet(false);return}
  if(e.key==="/"){qIn.focus();e.preventDefault();return}
  if(!D)return;
  if(e.target===$("#tslider")&&(e.key==="ArrowLeft"||e.key==="ArrowRight"))return;
  if(e.key===" "&&tag!=="button"){togglePlay();e.preventDefault();return}
  if(e.key==="ArrowRight"||e.key==="ArrowLeft"){if(tag==="button"&&e.target.closest("#menu"))return;togglePlay(false);setT(S.t+(e.key==="ArrowRight"?1:-1)*(e.shiftKey?stepsOf(24):1));e.preventDefault();return}
  const k=e.key.toLowerCase();
  if(k==="n"){togglePlay(false);setT(S.now)}
  else if(k==="p")cycleWind();
  else if(k==="k")openRep();
  else if(k==="v")RT.on?rtClose():rtOpen();
  else if(k==="h")setToday(!TD.on);
  else if(k==="c")setCyclones(!S.cyclones);
  else if(k==="l"){openLearn();e.preventDefault();return}
  else if(k==="e")setBorders(!S.borders);
  else if(k==="i")setIso(!S.iso);
  else if(k==="o")setObs(!S.obs);
  else if(k==="g")toggleFav();
  else if(k==="s"&&BUILD.sat)setLayer(S.layer==="sat"?S.prevLayer||"wind":"sat");
  else if(k==="f")setClean(!S.clean);
  else if(k==="m")setModel(S.modelMode==="auto"?"gfs":S.modelMode==="gfs"?"ecmwf":"auto");
  else if(k==="t"){const nt=THEMES[(THEMES.indexOf(S.theme)+1)%3];setTheme(nt);toast(`Tema: ${{auto:"automático",light:"claro",dark:"oscuro"}[nt]}`)}
  else if(k==="r")refresh(true,true);
  else if(k==="u")setUnits(UNITS[(UNITS.indexOf(S.units)+1)%UNITS.length]);
  else if(k==="+"||k==="=")zoomAt(W/2,H/2,1.3);
  else if(k==="-")zoomAt(W/2,H/2,1/1.3);
  else if(/^[0-9]$/.test(k)){const i=k==="0"?9:+k-1;const vl=layersOn();if(vl[i])setLayer(vl[i].id)}
});
