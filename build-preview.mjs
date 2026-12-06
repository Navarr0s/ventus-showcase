import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
const read=(path)=>readFileSync(new URL('./src/'+path, import.meta.url),'utf8');
const cfg=JSON.parse(read('config.json'));
const land=JSON.parse(read('land.json'));
const icon='data:image/svg+xml;base64,'+Buffer.from(read('icon.svg')).toString('base64');
const unavailable='data status storms point tiles vmap places states gfs gfsapi sat obs obsx reports feedback feedbackimg err beta push route aq smn tide rayos ioc semar vlead cams land'.split(' ');
const preview={...Object.fromEntries(unavailable.map(k=>[k,null])),target:'preview',demo:true,sw:false,hash:false};
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c');
let html=read('app.html').replace(/^<!--@include ([^ ]+)-->$/gm,(_m,p)=>{
 if (!/^(?:css|js)\/[a-z0-9][a-z0-9._-]*\.(?:css|js)$/i.test(p)) throw Error('Unexpected include: '+p);
 return read(p);
});
for(const [k,v] of Object.entries({__ICON__:icon,__BUILD__:json(preview),__CFG__:json(cfg),__LOG__:json([]),__LAND__:json(land)})){
 if (html.split(k).length!==2) throw Error('Unexpected substitution count: '+k);
 html=html.replace(k,()=>v);
}
if (/<script\s+[^>]*src\s*=/i.test(html)) throw Error('External script in preview');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)];
if(script.length!==1) throw Error('Preview should contain exactly one inline script');
const hash=createHash('sha256').update(script[0][1]).digest('base64');
const csp=[
 "default-src 'none'", "script-src 'sha256-"+hash+"'", "style-src 'unsafe-inline'",
 "img-src data: blob:", "connect-src 'none'", "frame-src 'none'",
 "worker-src 'none'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"
].join('; ');
if (!html.includes('<!--HEAD-->')) throw Error('Missing head');
html=html.replace('<!--HEAD-->',()=>'<meta http-equiv="Content-Security-Policy" content="'+csp+'"><meta name="referrer" content="no-referrer"><title>Ventus · Synthetic preview</title>');
const out=new URL('./site/',import.meta.url);
mkdirSync(out,{recursive:true});
writeFileSync(new URL('index.html',out),'<!doctype html>\n<html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'+html+'\n</html>\n');
console.log('Generated site/index.html');
