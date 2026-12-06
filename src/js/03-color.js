/* ---------- color ---------- */
function parseCol(c){
  if(c.startsWith("#")){const n=parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255,255]}
  const m=c.match(/[\d.]+/g).map(Number);return[m[0],m[1],m[2],Math.round((m[3]??1)*255)];
}
const isLight=()=>CS_ROOT.getPropertyValue("--scheme").trim()==="light";
function buildLuts(){for(const L of LAYERS){
  const st=((isLight()&&L.stopsLight)||L.stops).map(([v,c])=>[v,parseCol(c)]);L.min=st[0][0];L.max=st[st.length-1][0];
  const lut=new Uint8ClampedArray(256*4);
  for(let i=0;i<256;i++){
    const v=L.min+(L.max-L.min)*i/255;let a=st[0],b=st[st.length-1];
    for(let s=0;s<st.length-1;s++)if(v>=st[s][0]&&v<=st[s+1][0]){a=st[s];b=st[s+1];break}
    const f=b[0]===a[0]?0:(v-a[0])/(b[0]-a[0]);
    for(let c=0;c<4;c++)lut[i*4+c]=a[1][c]+(b[1][c]-a[1][c])*f;
  }
  L.lut=lut;L.css=L.stops[Math.floor(L.stops.length*0.6)][1];
}}
function lutColor(L,v){
  const li=Math.max(0,Math.min(255,Math.round((v-L.min)/(L.max-L.min)*255)))*4;
  const r=L.lut[li],g=L.lut[li+1],b=L.lut[li+2];
  const lin=c=>{c/=255;return c<=0.03928?c/12.92:Math.pow((c+0.055)/1.055,2.4)};
  const Lb=0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b),cDark=(Lb+0.05)/(0.0062+0.05),cLight=(0.9306+0.05)/(Lb+0.05);
  return{bg:`rgb(${r},${g},${b})`,fg:cDark>=cLight?"#07121a":"#f4f8fa"};
}
