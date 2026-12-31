// Membangun Suar Lambat ke dist/suar/ (PWA) dan dist-single/suar.html (satu berkas). Tidak menyentuh berkas Fathom di dist/.
import { build, context } from 'esbuild';
import { createHash } from 'node:crypto';
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), src = here + 'src/', out = here + '../dist/suar/', single = here + '../dist-single/', watch = process.argv.includes('--watch');
const base = { bundle: true, target: ['es2020', 'chrome90', 'safari15.4'], charset: 'utf8', logLevel: 'warning', loader: { '.woff2': 'file' }, assetNames: '[name]' };
async function pack() {
  const html = await readFile(src + 'index.html', 'utf8'); await cp(here + 'public', out, { recursive: true });
  await writeFile(out + 'index.html', html.replace('<!--HEAD-->', '<link rel="manifest" href="manifest.json">\n<link rel="icon" href="icon-192.png">\n<link rel="apple-touch-icon" href="icon-192.png">\n<link rel="stylesheet" href="style.css">').replace('<!--SCRIPT-->', '<script src="main.js"></script>'));
  const files = (await readdir(out)).filter(f => f !== 'sw.js').sort(), h = createHash('sha1'), sw = await readFile(src + 'sw.js', 'utf8'); h.update(sw); for (const f of files) h.update(await readFile(out + f));
  await writeFile(out + 'sw.js', sw.replace('__VERSION__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));
}
await rm(out, { recursive: true, force: true }); await mkdir(out, { recursive: true });
const opts = { ...base, entryPoints: [src + 'main.ts', src + 'style.css'], outdir: out, minify: !watch, plugins: [{ name: 'pack', setup: b => b.onEnd(r => r.errors.length ? undefined : pack()) }] };
if (watch) { await (await context(opts)).watch(); (await import('../serve.mjs')).serve('suar/'); }
else {
  await build(opts); const one = async (e, loader) => (await build({ ...base, entryPoints: [src + e], write: false, outdir: 'x', loader })).outputFiles[0].text;
  const js = await one('main.ts', {}), css = await one('style.css', { '.woff2': 'dataurl' }), html = await readFile(src + 'index.html', 'utf8'); await mkdir(single, { recursive: true });
  await writeFile(single + 'suar.html', html.replace('<!--HEAD-->', () => `<style>\n${css}</style>`).replace('<!--SCRIPT-->', () => `<script>\n${js.replaceAll('</script', '<\\/script')}</script>`)); console.log('Selesai: dist/suar/ (PWA) dan dist-single/suar.html');
}
