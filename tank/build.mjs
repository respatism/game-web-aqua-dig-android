// Membangun tank/dist/ (PWA) dan tank/dist-single/index.html (satu berkas). --watch = server pengembangan.
import { build, context } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '../serve.mjs';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const watch = process.argv.includes('--watch');
const base = { absWorkingDir: process.cwd(), bundle: true, target: ['es2020', 'chrome90', 'safari15.4'], charset: 'utf8', logLevel: 'warning', loader: { '.woff2': 'file' }, assetNames: '[name]' };
async function pack() {
  const html = await readFile('index.html', 'utf8'); await cp('public', 'dist', { recursive: true });
  await writeFile('dist/index.html', html.replace('<!--HEAD-->', '<link rel="manifest" href="manifest.json">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n<link rel="stylesheet" href="style.css">').replace('<!--SCRIPT-->', '<script src="main.js"></script>'));
  const files = (await readdir('dist')).filter(f => f !== 'sw.js').sort(), h = createHash('sha1'); for (const f of files) h.update(await readFile('dist/' + f));
  await writeFile('dist/sw.js', (await readFile('sw.js', 'utf8')).replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));
}
await rm('dist', { recursive: true, force: true }); await mkdir('dist');
const opts = { ...base, entryPoints: ['./src/main.ts', './style.css'], outdir: 'dist', entryNames: '[name]', minify: !watch, define: { SINGLE: 'false' }, plugins: [{ name: 'pack', setup: b => b.onEnd(r => r.errors.length ? undefined : pack()) }] };
if (watch) { await (await context(opts)).watch(); serve('./tank/dist'); }
else {
  await build(opts); const one = async (e, loader) => (await build({ ...base, define: { SINGLE: 'true' }, entryPoints: [e], write: false, outdir: 'x', loader })).outputFiles[0].text;
  const js = await one('./src/main.ts', {}), css = await one('./style.css', { '.woff2': 'dataurl' }), html = await readFile('index.html', 'utf8'); await mkdir('dist-single', { recursive: true });
  await writeFile('dist-single/index.html', html.replace('<!--HEAD-->', () => `<style>\n${css}</style>`).replace('<!--SCRIPT-->', () => `<script>\n${js.replaceAll('</script', '<\\/script')}</script>`)); console.log('Selesai: tank/dist/ (PWA) dan tank/dist-single/index.html');
  if (process.argv.includes('--serve')) serve('./tank/dist');
}
