/* ---------- consejos de ciclones, CAPE y confianza del pronóstico ---------- */
function fcConf(k){return k<=2?{c:"ok",n:"Confiable"}:k<=4?{c:"mid",n:"Puede cambiar"}:{c:"low",n:"Solo tendencia"}}
function fcConfNote(nDays){
  if(nDays<4)return"";
  return`<p class="tdnote fcnote">En general: los días 1–3 son confiables; en los días 4–5 la temperatura y el viento suelen sostenerse, pero la lluvia y las tormentas pueden moverse de hora o de lugar; los días 6–7 son solo tendencia, no la hora exacta. Vuelve a revisar conforme se acerque el día. Ante un ciclón manda el pronóstico oficial del NHC y el SMN.</p>`;
}
const CAPE_TXT="CAPE es la energía que tiene el aire para subir y formar tormentas eléctricas, en J/kg. Menos de 1,000: poca; de 1,000 a 2,500: moderada; más de 2,500: alta, con tormentas fuertes posibles. Sirve para tormentas locales de la tarde. En un ciclón casi todo el trópico tiene CAPE alto, así que no lo distingue: ahí usa Viento y Lluvia.";
function stormTipList(){
  return[
    {t:"Viento: la capa para ver un ciclón",x:"El ojo se ve como un giro con calma en el centro y el viento más fuerte alrededor. Cámbiate a Ráfagas para ver el impacto en tierra."},
    {t:"Lluvia: las bandas que traen el agua",x:"La capa Lluvia muestra las bandas espirales. La Lluvia acumulada 24 h te dice cuánto cae donde pasa, que es lo que más anticipa inundaciones."},
    {t:"Presión: la pista de la intensidad",x:"El centro de un ciclón es el punto de menor presión. Mientras más baja, más intenso. Úsala junto con el viento sostenido."},
    {t:"Temp. del mar: su combustible",x:"Un ciclón se alimenta de mar a más de 26–27 °C. Si va hacia agua más fría o hacia tierra, tiende a debilitarse."},
    {t:"La trayectoria no es el tamaño",x:"La línea marca por dónde va el centro, pero el viento y la lluvia se sienten a cientos de kilómetros alrededor. No esperes a que el centro pase sobre ti para tomar precauciones."},
    {t:"¿Qué es CAPE?",x:CAPE_TXT},
    {t:"Lo oficial manda",x:"Ventus muestra el pronóstico de modelos y los avisos del NHC; no decide evacuaciones ni suspensión de clases. Revisa siempre Protección Civil y el SMN."}
  ];
}
function generalTipList(){
  return[
    {t:"Mareógrafos: el mar medido en vivo",x:"Activa Observaciones reales en el menú: los triángulos son mareógrafos de la Secretaría de Marina y de la red IOC. Si el nivel medido supera en más de 30 cm la predicción oficial, el viento y la baja presión están empujando el mar hacia la costa (marea de tormenta)."},
    {t:"Rayos: si truena, ya estás al alcance",x:"Los rayos pueden caer a más de 10 km de la tormenta. En el mapa, los rayos amarillos son descargas de los últimos 5 minutos; si aparecen cerca, entra a un edificio o a un vehículo cerrado y espera 30 min después del último trueno."},
    {t:"Marea: pleamar más oleaje",x:"La sección Marea de la ficha te dice cuándo sube y baja el mar. Con oleaje fuerte, la pleamar es el peor momento para estar en el malecón o en la playa."},
    {t:"Ráfaga no es viento sostenido",x:"El viento es el promedio; la ráfaga es el golpe más fuerte de unos segundos. Para lanchas, toldos y lonas, la que importa es la ráfaga."},
    {t:"Sensación térmica y WBGT",x:"Con mucha humedad el cuerpo no se enfría al sudar. La sensación térmica es a la sombra; el WBGT incluye el sol y es el que se usa para decidir descansos al trabajar afuera."},
    {t:"Índice UV: no depende del calor",x:"En días nublados o frescos el UV puede ser alto. Con 8 o más, busca sombra entre las 11 y las 16 h."},
    {t:"Agua precipitable",x:"Es el agua que habría si toda la humedad del aire cayera de golpe. Con más de 50 mm y aire inestable, los aguaceros pueden ser muy fuertes en poco tiempo."},
    {t:"Días 6 y 7: solo tendencia",x:"Mientras más lejos el día, más cambia el pronóstico. Usa los días 6 y 7 para planear en grande y revísalos de nuevo un par de días antes."},
    {t:"Compara modelos",x:"Si GFS, ICON y ECMWF coinciden, el pronóstico es más confiable. Si se separan mucho, espera cambios y revisa más seguido."}
  ];
}
const TIP_KEY="ventus-tip";
function tipList(){const st=BUILD.storms&&STORMS&&STORMS.storms&&STORMS.storms.some(s=>s.source==="nhc");return st?stormTipList().concat(generalTipList()):generalTipList()}
function tipNext(force){const o=store.get(TIP_KEY)||{i:-1,at:0};if(force||Date.now()-o.at>20*60e3){o.i=(o.i+1)%1e6;o.at=Date.now();store.set(TIP_KEY,o)}return o.i}
function dayTip(){const l=tipList(),o=store.get(TIP_KEY);let i=o&&o.i>=0?o.i:Math.floor(Date.now()/864e5);return l[i%l.length]}
function cycloneTip(){
  return`<p class="cynote cytip"><b>Tip:</b> para ver mejor un ciclón usa <b>Viento</b> (estructura y ojo), <b>Lluvia</b> (bandas) y <b>Presión</b> (intensidad). <b>CAPE</b> sirve para tormentas locales, no para ciclones.</p>`;
}
function capeHint(){
  if(S._capeHint)return;S._capeHint=1;
  toast(CAPE_TXT,9000);
}
function tdCycloneCard(){
  if(!BUILD.storms||!STORMS||!STORMS.storms||!STORMS.storms.length)return"";
  const{lat:pla,lon:plo}=S.sel,pname=esc(S.sel.name||"tu lugar");
  const list=STORMS.storms.filter(s=>s.lat!=null).slice().sort((a,b)=>(inView(b.lat,b.lon,15)-inView(a.lat,a.lon,15))||(stormW(b)||0)-(stormW(a)||0)).slice(0,3);
  if(!list.length)return"";
  const rows=list.map(s=>{const[,cc,cat]=ssOf(stormW(s)),d=Math.round(kmBetween(pla,plo,s.lat,s.lon));
    return`<button type="button" class="tdcy" data-storm="${esc(s.id)}" style="--c:${cc}"><span class="tdcyn"><b>${esc(CLASS_ES[s.class]||"Ciclón")} ${esc(s.name)}</b><small>${esc(cat)} · viento ${wTxt(stormW(s))} · a ${d.toLocaleString("es-MX")} km de ${pname}</small></span><i>Ver en el mapa ›</i></button>`}).join("");
  return`<div class="tdcard tdcyc"><div class="tdh">Ciclones activos</div>${rows}${cycloneTip()}</div>`;
}
function tdTipCard(){
  const t=dayTip();
  return`<div class="tdcard tdtipc"><div class="tdh">Tip</div><p class="tiph"><b>${esc(t.t)}</b></p><p class="tdnote">${esc(t.x)}</p><button type="button" class="ghost sm" id="tipNextBtn">Otro tip</button></div>`;
}
$("#today").addEventListener("click",e=>{
  if(e.target.closest("#tipNextBtn")){tipNext(true);renderToday();return}
  if(e.target.closest("#tdRoute")){setToday(false);rtOpen();return}
  const b=e.target.closest(".tdcy");if(!b)return;
  const id=b.dataset.storm;setToday(false);
  if(!S.cyclones)setCyclones(true);
  setLayer("wind");focusStorm(id);
});
