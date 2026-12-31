// Membuat ikon PWA dari sprite game. Butuh Playwright.
import { build } from 'esbuild';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), at = p => fileURLToPath(new URL(p, import.meta.url));
const js = (await build({ stdin: { resolveDir: at('../src'), loader: 'ts', contents: `import {fish,coin} from './draw';
(window as any).icon=(n:number,mask:boolean)=>{const v=document.createElement('canvas');v.width=v.height=n;const c=v.getContext('2d')!;c.scale(n,n);if(!mask){c.beginPath();c.roundRect(0,0,1,1,.22);c.clip();}
const g=c.createLinearGradient(0,0,0,1);g.addColorStop(0,'#4fd8d2');g.addColorStop(1,'#0f6a95');c.fillStyle='#ffe9c4';c.fillRect(0,0,1,1);c.fillStyle=g;c.beginPath();c.moveTo(0,.2);c.quadraticCurveTo(.25,.12,.5,.19);c.quadraticCurveTo(.75,.26,1,.17);c.lineTo(1,1);c.lineTo(0,1);c.fill();
c.fillStyle='#f4d79a';c.beginPath();c.moveTo(0,1);c.lineTo(0,.88);c.quadraticCurveTo(.4,.8,1,.9);c.lineTo(1,1);c.fill();const s=mask?.23:.29;c.save();c.translate(mask?.55:.56,.56);c.rotate(-.1);fish(c,'gupi',0,3,s,.9);c.restore();c.save();c.translate(mask?.3:.2,.8);coin(c,1,.075,0);c.restore();return v.toDataURL();}` }, bundle: true, write: false })).outputFiles[0].text;
await mkdir(at('../public'), { recursive: true }); const b = await chromium.launch(), p = await b.newPage(); await p.addScriptTag({ content: js });
for (const [f, n, m] of [['icon-192', 192, false], ['icon-512', 512, false], ['icon-maskable-512', 512, true]]) await writeFile(at(`../public/${f}.png`), Buffer.from((await p.evaluate(([n, m]) => icon(n, m), [n, m])).split(',')[1], 'base64')); await b.close();
