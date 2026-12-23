// Builds every site folder into one self-contained HTML file in kesz/
import {build} from 'esbuild';
import fs from 'node:fs';import path from 'node:path';
const only=process.argv.slice(2);
const sites=fs.readdirSync('.',{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(d.name,'site.js'))).map(d=>d.name).filter(n=>!only.length||only.includes(n));
fs.mkdirSync('kesz',{recursive:true});
const kitCss=fs.readFileSync('_kit/kit.css','utf8');
// @font "Family" package weight  ->  inlined latin + latin-ext (Hungarian ő, ű) files
const RANGE={latin:'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD','latin-ext':'U+0100-02BA,U+1E00-1E9F,U+2C60-2C7F,U+A720-A7FF'};
const fonts=css=>css.replace(/^@font "([^"]+)" (\S+) (\d+);$/gm,(_,fam,pkg,w)=>Object.keys(RANGE).map(s=>{
  const f=`node_modules/@fontsource/${pkg}/files/${pkg}-${s}-${w}-normal.woff2`;
  return `@font-face{font-family:"${fam}";font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')}) format("woff2");unicode-range:${RANGE[s]}}`}).join('\n'));
await Promise.all(sites.map(async n=>{
  const r=await build({entryPoints:[`${n}/site.js`],bundle:true,minify:true,format:'iife',write:false,target:'es2020',legalComments:'inline',charset:'utf8'});
  const js=r.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
  const css=fonts(kitCss+'\n'+fs.readFileSync(`${n}/style.css`,'utf8'));
  const html=fs.readFileSync(`${n}/index.html`,'utf8').replace('<!--css-->',()=>`<style>\n${css}\n</style>`).replace('<!--js-->',()=>`<script>${js}</script>`);
  fs.writeFileSync(`kesz/${n}.html`,html);
  console.log(n,(html.length/1024|0)+' KB');
}));
