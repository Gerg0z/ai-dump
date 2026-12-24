import fs from 'node:fs';
const dim=n=>{for(const d of['google','stock']){const f=`_foto/${d}/${n}.jpg`;if(!fs.existsSync(f))continue;const b=fs.readFileSync(f);let i=2;while(i<b.length){if(b[i]!==255){i++;continue}const m=b[i+1];if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return[b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+b.readUInt16BE(i+2)}}return[4,3]};
export const img=(n,alt,attr='')=>{const[w,h]=dim(n);return `<img src="{{foto:${n}}}" alt="${alt}" width="${w}" height="${h}" decoding="async" ${attr}>`};
export const sel=(l,n,o,s=0)=>`<label>${l}<select name="${n}" id="f-${n}">${o.map((x,i)=>`<option${i===s?' selected':''}>${x}</option>`).join('')}</select></label>`;
export const inp=(l,n,a='')=>`<label>${l}<input name="${n}" id="f-${n}" ${a}></label>`;
export const area=(l,n)=>`<label class="full">${l}<textarea name="${n}" rows="3"></textarea></label>`;
export const nev=l=>inp(l,'nev','autocomplete="name"');
export const form=({subject='',title,fields,tel,telText,mail=true,copy='Szöveg másolása'})=>`<form id="form" class="form" data-subject="${subject}">${fields}<div class="msg full"><h3>${title}</h3><p data-out></p></div><p class="row full">${mail?'<button class="btn" type="submit">Megnyitás e-mailben</button>':`<a class="btn" href="tel:${tel}">Hívás: ${telText}</a>`}<button class="btn line" type="button" data-copy>${copy}</button></p><p class="full say" data-say role="status"></p></form>`;
export const rate=(v,n)=>`<p class="rate"><b>${v}</b> a Google-on, ${n} értékelés alapján</p>`;
