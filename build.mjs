// Membangun dist/ (PWA) dan dist-single/index.html (satu berkas mandiri).
import { build, context } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';

const watch = process.argv.includes('--watch');
const base = { bundle: true, target: ['es2020', 'chrome90', 'safari15.4'], charset: 'utf8', logLevel: 'warning', loader: { '.woff2': 'file' }, assetNames: '[name]' };

async function pack() {
  const html = await readFile('src/index.html', 'utf8');
  await cp('public', 'dist', { recursive: true });
  await writeFile('dist/index.html', html
    .replace('<!--HEAD-->', '<link rel="manifest" href="manifest.json">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n<link rel="stylesheet" href="style.css">')
    .replace('<!--SCRIPT-->', '<script src="main.js"></script>'));
  // Service worker: versi berubah otomatis setiap isi berubah
  const files = (await readdir('dist')).filter(f => f !== 'sw.js' && !f.endsWith('.map') && !f.startsWith('.')).sort(), h = createHash('sha1');
  for (const f of files) h.update(await readFile('dist/' + f));
  const sw = await readFile('src/sw.js', 'utf8');
  await writeFile('dist/sw.js', sw.replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));
  await writeFile('dist/.nojekyll', '');
}
await rm('dist', { recursive: true, force: true }); await mkdir('dist');
const opts = { ...base, entryPoints: ['src/main.ts', 'src/style.css'], outdir: 'dist', minify: !watch, plugins: [{ name: 'pack', setup: b => b.onEnd(r => r.errors.length ? undefined : pack()) }] };
if (watch) { const c = await context(opts); await c.watch(); const { serve } = await import('./serve.mjs'); serve(); }
else {
  await build(opts);
  const one = async (e, loader) => (await build({ ...base, entryPoints: [e], write: false, outdir: 'x', loader })).outputFiles[0].text;
  const js = await one('src/main.ts', {}), css = await one('src/style.css', { '.woff2': 'dataurl' }), html = await readFile('src/index.html', 'utf8');
  await mkdir('dist-single', { recursive: true });
  await writeFile('dist-single/index.html', html.replace('<!--HEAD-->', () => `<style>\n${css}</style>`).replace('<!--SCRIPT-->', () => `<script>\n${js.replaceAll('</script', '<\\/script')}</script>`));
  console.log('Selesai: dist/ (PWA) dan dist-single/index.html');
}
