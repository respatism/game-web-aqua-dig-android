// Membuat ikon PWA dari sprite game. Butuh Playwright: npx -y playwright install chromium
import { build } from 'esbuild';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const js = (await build({
  stdin: {
    resolveDir: 'src', loader: 'ts', contents: `import {sub} from './sprites';
  (window as any).icon=(n:number,mask:boolean)=>{const cv=document.createElement('canvas');cv.width=cv.height=n;const c=cv.getContext('2d')!;c.scale(n,n);
   if(!mask){c.beginPath();c.roundRect(0,0,1,1,.22);c.clip();}
   const g=c.createLinearGradient(0,0,0,1);g.addColorStop(0,'#3cc9cf');g.addColorStop(1,'#0b5a69');c.fillStyle=g;c.fillRect(0,0,1,1);
   c.fillStyle='rgba(235,255,245,.16)';for(const x of [.05,.5]){c.beginPath();c.moveTo(x,0);c.lineTo(x+.16,0);c.lineTo(x+.42,1);c.lineTo(x+.1,1);c.fill();}
   c.fillStyle='#e58a5c';c.beginPath();c.moveTo(0,1);c.lineTo(0,.8);c.quadraticCurveTo(.3,.7,.55,.83);c.quadraticCurveTo(.8,.93,1,.78);c.lineTo(1,1);c.fill();c.fillStyle='#ffd23f';c.beginPath();c.arc(.8,.9,.05,0,7);c.fill();
   c.strokeStyle='#fff';c.lineWidth=.014;for(const [x,y,r] of [[.16,.25,.045],[.27,.14,.028],[.1,.12,.02]]){c.beginPath();c.arc(x,y,r,0,7);c.stroke();}
   c.translate(mask?.48:.47,.49);c.rotate(.12);const s=mask?.7:.88;c.scale(s,s);sub(c,{drill:1,oxy:1,hull:0,cargo:1,engine:0,lamp:1},1,0,false);return cv.toDataURL();}` }, bundle: true, write: false
})).outputFiles[0].text;
const b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({ content: js });
for (const [f, n, m] of [['icon-192', 192, false], ['icon-512', 512, false], ['icon-maskable-512', 512, true]]) await writeFile(`public/${f}.png`, Buffer.from((await p.evaluate(([n, m]) => icon(n, m), [n, m])).split(',')[1], 'base64'));
await b.close(); console.log('Ikon tersimpan di public/');
