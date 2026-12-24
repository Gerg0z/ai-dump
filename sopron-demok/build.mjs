// Builds every site folder (oldal.js + site.js + style.css) into one self-contained HTML file in kesz/
import {build} from 'esbuild';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';
const only=process.argv.slice(2);
const sites=fs.readdirSync('.',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(d.name,'oldal.js'))).map(d=>d.name).filter(n=>!only.length||only.includes(n));
fs.mkdirSync('kesz',{recursive:true});
const kitCss=fs.readFileSync('_kit/kit.css','utf8');
const RANGE={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02BA,U+1E00-1E9F,U+2C60-2C7F,U+A720-A7FF'};
const fonts=css=>css.replace(/^@font "([^"]+)" (\S+) (\d+);$/gm,(_,fam,pkg,w)=>Object.keys(RANGE).map(s=>`@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${pkg}/files/${pkg}-${s}-${w}-normal.woff2`).toString('base64')}) format("woff2");unicode-range:${RANGE[s]}}`).join('\n'));
// {{foto:name}} -> data URI. _foto/google holds the businesses' own listing photos and is not in the repository.
const foto=s=>s.replace(/\{\{foto:([\w-]+)\}\}/g,(_,n)=>{for(const d of['google','stock'])for(const e of['jpg','png']){const f=`_foto/${d}/${n}.${e}`;if(fs.existsSync(f))return `data:image/${e==='jpg'?'jpeg':'png'};base64,${fs.readFileSync(f).toString('base64')}`}
  console.warn('hiányzó fotó:',n);return 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23bbb%22/%3E%3C/svg%3E'});
await Promise.all(sites.map(async n=>{
  const o=(await import(pathToFileURL(path.resolve(n,'oldal.js')))).default;
  const r=await build({entryPoints:[`${n}/site.js`],bundle:true,minify:true,format:'iife',write:false,target:'es2020',charset:'utf8'});
  const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const html=foto(`<!DOCTYPE html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${o.title} – bemutató terv</title><meta name="description" content="${o.desc}"><meta name="robots" content="noindex"><meta name="theme-color" content="${o.theme}">
<style>
${fonts(kitCss+'\n'+fs.readFileSync(`${n}/style.css`,'utf8'))}
</style></head><body>
<div class="demo-bar">Bemutató terv, nem ${o.az} hivatalos oldala. Készítette: Hype Harbor</div>
${o.body}
<footer class="foot"><div class="wrap"><p>${o.foot}</p><p class="cr">${o.sajat} A többi kép illusztráció (Unsplash), az éles oldalon saját fotók kerülnek a helyükre. Értékelés: Google, 2026. december.</p></div></footer>
<script>${js}</script></body></html>`);
  fs.writeFileSync(`kesz/${n}.html`,html);console.log(n,(html.length/1024|0)+' KB');
}));
