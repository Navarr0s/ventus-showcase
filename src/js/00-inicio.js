(()=>{
"use strict";
window.__ventusOK=1;try{sessionStorage.removeItem("ventus-heal")}catch(e){}
const BUILD=__BUILD__;
const PREVIEW_GEOLOCATION=null;
const CFG=__CFG__;
const LOG=__LOG__;
let LAND=__LAND__;
const LANDP=BUILD.land?fetch(BUILD.land).then(r=>r.ok?r.json():null).then(a=>{if(Array.isArray(a)&&a.length)LAND=a}).catch(e=>console.warn("Ventus: contorno",e)):Promise.resolve();
let STATES={s:[],l:[]};
const SZ=CFG.tz;
let TZ=SZ;
let GRID=CFG.grid,NX=GRID.nx,NY=GRID.ny,NN=NX*NY;
function setGrid(g){GRID=g;NX=g.nx;NY=g.ny;NN=NX*NY}
const ATM=CFG.atm,MAR=CFG.mar;
const HOME={lat:23.2167,lon:-106.4167,name:"Mazatlán"};
const SPOTS=[
  {g:"Mazatlán y alrededores",name:"Mazatlán",lat:23.2167,lon:-106.4167},
  {g:"Mazatlán y alrededores",name:"Faro de Mazatlán",lat:23.172,lon:-106.427},
  {g:"Mazatlán y alrededores",name:"Isla de la Piedra",lat:23.19,lon:-106.39},
  {g:"Mazatlán y alrededores",name:"Teacapán",lat:22.54,lon:-105.75},
  {g:"Golfo de California",name:"Altata",lat:24.63,lon:-107.92},
  {g:"Golfo de California",name:"Topolobampo",lat:25.60,lon:-109.05},
  {g:"Golfo de California",name:"Guaymas",lat:27.92,lon:-110.90},
  {g:"Golfo de California",name:"Puerto Peñasco",lat:31.31,lon:-113.54},
  {g:"Golfo de California",name:"Bahía de los Ángeles",lat:28.95,lon:-113.56},
  {g:"Golfo de California",name:"Santa Rosalía",lat:27.34,lon:-112.27},
  {g:"Golfo de California",name:"Loreto",lat:26.01,lon:-111.35},
  {g:"Golfo de California",name:"La Paz",lat:24.14,lon:-110.31},
  {g:"Pacífico",name:"Ensenada",lat:31.85,lon:-116.62},
  {g:"Pacífico",name:"Cabo San Lucas",lat:22.89,lon:-109.91},
  {g:"Pacífico",name:"Islas Marías",lat:21.62,lon:-106.55},
  {g:"Pacífico",name:"San Blas",lat:21.54,lon:-105.29},
  {g:"Pacífico",name:"Puerto Vallarta",lat:20.65,lon:-105.23},
  {g:"Pacífico",name:"Manzanillo",lat:19.05,lon:-104.31},
  {g:"Pacífico",name:"Lázaro Cárdenas",lat:17.96,lon:-102.19},
  {g:"Pacífico",name:"Zihuatanejo",lat:17.64,lon:-101.55},
  {g:"Pacífico",name:"Acapulco",lat:16.85,lon:-99.88},
  {g:"Pacífico",name:"Puerto Escondido",lat:15.86,lon:-97.07},
  {g:"Pacífico",name:"Salina Cruz",lat:16.17,lon:-95.20},
  {g:"Golfo de México y Caribe",name:"Tampico",lat:22.25,lon:-97.86},
  {g:"Golfo de México y Caribe",name:"Veracruz",lat:19.20,lon:-96.13},
  {g:"Golfo de México y Caribe",name:"Coatzacoalcos",lat:18.14,lon:-94.45},
  {g:"Golfo de México y Caribe",name:"Ciudad del Carmen",lat:18.65,lon:-91.82},
  {g:"Golfo de México y Caribe",name:"Progreso",lat:21.28,lon:-89.66},
  {g:"Golfo de México y Caribe",name:"Cancún",lat:21.16,lon:-86.85},
  {g:"Golfo de México y Caribe",name:"Cozumel",lat:20.51,lon:-86.95},
  {g:"Golfo de México y Caribe",name:"Chetumal",lat:18.50,lon:-88.30},
  {g:"Centroamérica",name:"Belice",lat:17.50,lon:-88.20},
  {g:"Centroamérica",name:"Puerto Quetzal",lat:13.92,lon:-90.79},
  {g:"Centroamérica",name:"Acajutla",lat:13.57,lon:-89.83},
  {g:"Centroamérica",name:"Golfo de Fonseca",lat:13.30,lon:-87.70},
  {g:"Centroamérica",name:"Corinto",lat:12.48,lon:-87.17},
  {g:"Centroamérica",name:"Puntarenas",lat:9.98,lon:-84.83},
  {g:"Centroamérica",name:"Bluefields",lat:12.01,lon:-83.76},
  {g:"Centroamérica",name:"Ciudad de Panamá",lat:8.98,lon:-79.52},
  {g:"Interior",name:"Culiacán",lat:24.80,lon:-107.39},
  {g:"Interior",name:"Durango",lat:24.02,lon:-104.66},
  {g:"Interior",name:"Guadalajara",lat:20.67,lon:-103.35},
  {g:"Interior",name:"Ciudad de México",lat:19.43,lon:-99.13},
  {g:"Interior",name:"Monterrey",lat:25.67,lon:-100.31}
];
const CITIES=[
  ["Mazatlán",23.2167,-106.4167,0],["Culiacán",24.80,-107.39,1],["La Paz",24.14,-110.31,1],["Cabo San Lucas",22.89,-109.91,1],
  ["Los Mochis",25.79,-108.99,2],["Tepic",21.50,-104.89,2],["Puerto Vallarta",20.65,-105.23,1],["Durango",24.02,-104.66,2],
  ["Escuinapa",22.83,-105.78,3],["Altata",24.63,-107.92,3],["San Blas",21.54,-105.29,3],["Islas Marías",21.62,-106.55,2],
  ["Guaymas",27.92,-110.90,2],["Loreto",26.01,-111.35,3],["Guasave",25.57,-108.47,3],["Concordia",23.29,-106.07,4],
  ["Rosario",22.99,-105.86,4],["Cosalá",24.41,-106.69,4],["Manzanillo",19.05,-104.31,2],["Guadalajara",20.67,-103.35,1],["Ciudad de México",19.43,-99.13,1],["Monterrey",25.67,-100.31,1],["Tijuana",32.53,-117.04,1],["Hermosillo",29.07,-110.96,1],["Chihuahua",28.63,-106.07,2],["Veracruz",19.20,-96.13,1],["Mérida",20.97,-89.62,1],["Cancún",21.16,-86.85,1],["Acapulco",16.85,-99.88,1],["Oaxaca",17.07,-96.72,2],["Tampico",22.25,-97.86,2],["Ensenada",31.85,-116.62,2],["La Paz",24.14,-110.31,1],["Guatemala",14.63,-90.51,1],["San Salvador",13.69,-89.19,1],["Tegucigalpa",14.07,-87.19,1],["Managua",12.11,-86.24,1],["San José",9.93,-84.09,1],["Panamá",8.98,-79.52,1],["Belice",17.50,-88.20,2],["La Habana",23.11,-82.37,1]
];

const SPEED={kmh:{k:1,l:"km/h",d:0},kn:{k:1/1.852,l:"kn",d:0},ms:{k:1/3.6,l:"m/s",d:1}};
const UNITS=["kmh","kn","ms"];
const WSCALE=[[0,"#3a3f8f"],[8,"#2f6fb0"],[16,"#26a0a0"],[25,"#45b65a"],[35,"#c8c43a"],[45,"#e8962e"],[60,"#d9442b"],[80,"#a3247a"],[110,"#eadcf2"]];
const WAVES=[[0,"#1c3c6e"],[0.5,"#2a6fb0"],[1,"#26a0a0"],[1.5,"#7cc04a"],[2.5,"#e8c43a"],[4,"#e0622c"],[6,"#b02a6e"]];
const RACC24=[[0,"rgba(63,143,210,0)"],[0.5,"rgba(63,143,210,.2)"],[2,"rgba(63,143,210,.5)"],[5,"#3f8fd2"],[10,"#3ccfb0"],[20,"#e6d23a"],[40,"#e8682c"],[80,"#c42f8e"],[120,"#5a1a6e"]];
const RACC72=[[0,"rgba(63,143,210,0)"],[1,"rgba(63,143,210,.2)"],[5,"rgba(63,143,210,.5)"],[15,"#3f8fd2"],[30,"#3ccfb0"],[60,"#e6d23a"],[120,"#e8682c"],[200,"#c42f8e"],[250,"#5a1a6e"]];
const LAYERS=[
  {id:"temp",g:"Atmósfera",name:"Temperatura",v:"temperature_2m",u:"°C",d:0,stops:[[8,"#3b4cc0"],[15,"#4a8fd6"],[20,"#3fb5a6"],[24,"#9ccc4a"],[27,"#f0c93a"],[30,"#ef8a2e"],[33,"#d8432d"],[38,"#8e1f3c"]]},
  {id:"hi",g:"Atmósfera",name:"Sensación de calor",v:"heat_index",u:"°C",d:0,ticks:[27,33,40,52],stops:[[24,"rgba(60,110,160,0)"],[27,"#9ccc4a"],[33,"#f0c93a"],[40,"#ef8a2e"],[46,"#d8432d"],[52,"#8e1b4a"]]},
  {id:"rain",g:"Atmósfera",name:"Lluvia",v:"precipitation",u:"mm/h",d:1,stops:[[0,"rgba(30,60,90,0)"],[0.1,"#2c5f8a"],[1,"#3f8fd2"],[3,"#3ccfb0"],[7,"#e6d23a"],[15,"#e8682c"],[30,"#c42f8e"]]},
  {id:"cape",g:"Atmósfera",name:"Energía para tormentas",v:"cape",u:"J/kg",d:0,stops:[[0,"rgba(40,70,100,0)"],[300,"rgba(60,110,160,.35)"],[800,"#4a8fd6"],[1500,"#3fb5a6"],[2500,"#f0c93a"],[3500,"#e8682c"],[5000,"#c42f8e"]]},
  {id:"wind",g:"Atmósfera",name:"Viento",v:"wind_speed_10m",kind:"speed",stops:WSCALE},
  {id:"gust",g:"Atmósfera",name:"Ráfagas",v:"wind_gusts_10m",kind:"speed",stops:WSCALE},
  {id:"r24",g:"Atmósfera",name:"Lluvia acumulada 24 h",v:"rain24",u:"mm",d:0,ticks:[0,40,80,120],stops:RACC24},
  {id:"cloud",g:"Atmósfera",name:"Nubosidad",v:"cloud_cover",u:"%",d:0,stops:[[0,"#0e1a22"],[30,"#3a4a55"],[70,"#8a98a2"],[100,"#e2e7ea"]],stopsLight:[[0,"rgba(120,135,145,0)"],[30,"rgba(110,125,135,.3)"],[70,"rgba(85,100,112,.62)"],[100,"rgba(60,74,86,.85)"]]},
  {id:"rh",g:"Atmósfera",name:"Humedad",v:"relative_humidity_2m",u:"%",d:0,stops:[[20,"#a5642c"],[45,"#c9a75a"],[65,"#5aa58a"],[85,"#2f73a8"],[100,"#2b3f8f"]]},
  {id:"pres",g:"Atmósfera",name:"Presión",v:"pressure_msl",u:"hPa",d:0,stops:[[996,"#6b3fa0"],[1003,"#3d6fb6"],[1008,"#3fa3a0"],[1011,"#8fbf6a"],[1014,"#d8b74a"],[1020,"#d9762f"]]},
  {id:"gmax",off:1,g:"Atmósfera",name:"Ráfaga máx. 24 h",v:"gust_max24",kind:"speed",stops:WSCALE},
  {id:"r72",off:1,g:"Atmósfera",name:"Lluvia acumulada 72 h",v:"rain72",u:"mm",d:0,ticks:[0,50,100,150,200,250],stops:RACC72},
  {id:"vis",off:1,g:"Atmósfera",name:"Visibilidad",v:"vis_km",u:"km",d:0,stops:[[0,"#c42f8e"],[1,"#e8682c"],[3,"#f0c93a"],[6,"#7cc04a"],[10,"rgba(70,130,150,.35)"],[24,"rgba(70,130,150,0)"]]},
  {id:"waves",g:"Mar",name:"Oleaje",v:"wave_height",u:"m",d:1,marine:1,stops:WAVES},
  {id:"sst",g:"Mar",name:"Temp. del mar",v:"sea_surface_temperature",u:"°C",d:1,marine:1,stops:[[22,"#2b5fa8"],[25,"#2fa3a0"],[27,"#9cc94a"],[29,"#f0b43a"],[31,"#d8432d"]]},
  {id:"swell",off:1,g:"Mar",name:"Mar de fondo",v:"swell_wave_height",u:"m",d:1,marine:1,stops:WAVES},
  {id:"sat",g:"Satélite",name:"Vista satélite",sat:1,stops:[[0,"#3b4a57"],[1,"#5f7486"],[2,"#c9d4dc"]]}
];
if(!BUILD.sat)LAYERS.splice(LAYERS.findIndex(l=>l.sat),1);
const BEAUFORT=[[1,"Calma"],[6,"Ventolina"],[12,"Flojito"],[20,"Flojo"],[29,"Bonancible"],[39,"Fresquito"],[50,"Fresco"],[62,"Frescachón"],[75,"Temporal"],[89,"Temporal fuerte"],[103,"Temporal duro"],[118,"Temporal muy duro"],[1e9,"Temporal huracanado"]];
const DOUGLAS=[[0.0001,"Calma"],[0.1,"Rizada"],[0.5,"Marejadilla"],[1.25,"Marejada"],[2.5,"Fuerte marejada"],[4,"Gruesa"],[6,"Muy gruesa"],[9,"Arbolada"],[14,"Montañosa"],[1e9,"Enorme"]];
const CARD=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSO","SO","OSO","O","ONO","NO","NNO"];
const DOW=["dom","lun","mar","mié","jue","vie","sáb"];
const PREF_KEY="ventus-prefs-v1";
try{localStorage.removeItem("ventus-data-v1")}catch(e){}

const $=s=>document.querySelector(s);
const $$=s=>document.querySelectorAll(s);
const store={get(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
const S={model:"gfs",layer:"wind",t:0,f:0,now:0,units:"kmh",inicio:"auto",wind:reduceMotion?"arrows":"parts",parts:!reduceMotion,playing:false,sel:{...HOME},mode:"load",theme:"auto",cyclones:true,storm:null,borders:true,vector:true,ovl:1,state:null,clean:false,iso:false,obs:false,rayos:true,profile:"intermedio",reps:true,prevLayer:"wind",ui:"auto",off:LAYERS.filter(l=>l.off).map(l=>l.id),repOff:["humo","granizo"]};
const FIRST_RUN=!store.get(PREF_KEY);
{const p=store.get(PREF_KEY)||{};if(p.units&&SPEED[p.units])S.units=p.units;if(["auto","fav","home"].includes(p.inicio))S.inicio=p.inicio;if(p.layer&&LAYERS.some(l=>l.id===p.layer))S.layer=p.layer;if(["parts","arrows","none"].includes(p.wind))S.wind=p.wind;else if(p.parts===false)S.wind="arrows";if(reduceMotion&&S.wind==="parts")S.wind="arrows";S.parts=S.wind==="parts";if(["auto","light","dark"].includes(p.theme))S.theme=p.theme;if(typeof p.cyclones==="boolean")S.cyclones=p.cyclones;if(typeof p.borders==="boolean")S.borders=p.borders;if(typeof p.ovl==="number"&&p.ovl>=.2&&p.ovl<=1)S.ovl=p.ovl;if(typeof p.iso==="boolean")S.iso=p.iso;if(typeof p.obs==="boolean")S.obs=p.obs;if(typeof p.rayos==="boolean")S.rayos=p.rayos;S.cams=p.cams===true;if(["basico","intermedio","avanzado"].includes(p.profile))S.profile=p.profile;if(typeof p.reps==="boolean")S.reps=p.reps;if(["auto","ios","android","classic"].includes(p.ui))S.ui=p.ui;if(Array.isArray(p.off))S.off=p.off.filter(x=>LAYERS.some(l=>l.id===x));if(Array.isArray(p.repOff))S.repOff=p.repOff.filter(x=>typeof x==="string");if(p.model==="ecmwf")S.model="ecmwf";S.modelMode=["auto","gfs","ecmwf"].includes(p.mm)?p.mm:"auto";if(p.view==="today")S.view="today"}
const savePrefs=()=>store.set(PREF_KEY,{units:S.units,inicio:S.inicio,layer:S.layer,wind:S.wind,theme:S.theme,ui:S.ui,cyclones:S.cyclones,borders:S.borders,ovl:S.ovl,model:S.model,mm:S.modelMode,iso:S.iso,obs:S.obs,rayos:S.rayos,cams:S.cams,profile:S.profile,reps:S.reps,off:S.off,repOff:S.repOff,view:S.view||"map"});
const isMobile=()=>innerWidth<=820||innerHeight<=560;
const isStrip=()=>isMobile()||innerWidth<=1100;

let D=null;
