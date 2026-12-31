import { FINAL, MODS, PERKS, type ModId } from './config';
import { Sim, DT, hash, type Setup } from './sim';
import { Bot } from './bot'; import { Fx } from './fx'; import { Input } from './input'; import { Layout, lockOrient } from './layout'; import { Renderer } from './render'; import { Sound } from './audio'; import { Ui, el } from './ui';
import { embers, load, store, today, type Orient, type RunSave } from './save'; import { setLang, t } from './i18n';

const save = load(), fx = new Fx(), snd = new Sound(), bot = new Bot(.95);
type Mode = 'title' | 'play' | 'cards' | 'pause' | 'end' | 'dawn'; let mode: Mode = 'title';
let sim = attract(), acc = 0, last = 0, time = 0, shown = 0, daily = '', rolls = 0, used = 0, paid = 0, offer: string[] = [], wait = 0, back: () => void = () => { }, prompt: { prompt(): void } | null = null;
const cv = el<HTMLCanvasElement>('cv'), r = new Renderer(cv), layout = new Layout(cv, el('arena'), v => r.resize(v, sim));
const input = new Input(() => layout.v, { arena: el('arena'), dial: el('dial'), pads: [el('pad0'), el('pad1')] }), ui = new Ui(act);
const buzz = (p: number | number[]) => { if (save.opt.buzz && mode !== 'title') try { navigator.vibrate?.(p); } catch { /* tidak ada motor getar */ } };
const dailyMod = (d: string): ModId => MODS[hash(d) % MODS.length].id;

/** Layar judul: malam yang sudah berjalan beberapa detik, dimainkan bot. */
function attract() { const s = new Sim({ seed: Math.random() * 1e9 | 0, perks: {}, mods: [], wave: 3, ups: { buoy: 2, wide: 1 } }); for (let i = 0; i < 420; i++) s.step(bot.think(s)); s.ev.length = 0; return s; }
function setMode(m: Mode) { mode = m; input.enabled = m === 'play'; if (m !== 'play') input.reset(); document.body.dataset.mode = m; layout.fit(); }
function use(s: Sim) { sim = s; acc = 0; fx.reset(); shown = s.score; r.resize(layout.v, s); }
function apply() { const o = save.opt; Object.assign(snd.opt, { sfx: o.sfx, amb: o.amb, mute: o.mute }); snd.apply(); fx.shakeOn = o.shake; setLang(o.lang); document.body.classList.toggle('left', o.left); document.body.classList.toggle('nodial', !o.dial); ui.words(save); layout.fit(); store(save); }
function title() { use(attract()); setMode('title'); ui.tip(''); ui.title(save, today(), dailyMod(today()), !!prompt); }
function start(set: Setup, day: string, run?: RunSave) {
  daily = day; rolls = (day ? 0 : new Sim(set).s.rerolls) - (run?.rolls || 0); used = run?.rolls || 0; paid = run?.paid || 0; use(new Sim(set)); ui.hide(); ui.iris(); setMode('play'); if (!run) save.runs++;
  if (run?.pick) { sim.mode = 'cards'; sim.queue = []; choose(); } else keep(false);
  lockOrient(save.opt.orient === 'auto' ? 'auto' : save.opt.orient); try { if (history.state !== 'main') history.pushState('main', ''); } catch { /* bingkai terkunci */ }
}
const newRun = () => { settle(); start({ seed: Math.random() * 2 ** 32 >>> 0, perks: save.perks, mods: save.mods, tutorial: !save.tut }, ''); };
const newDaily = () => { settle(); const d = today(); start({ seed: hash('suar' + d), perks: {}, mods: [dailyMod(d)] }, d); };
/** Simpan titik lanjut di awal gelombang atau saat memilih kartu. */
function keep(pick: boolean) { save.run = { seed: sim.set.seed, wave: sim.wave, score: sim.score, hearts: sim.hearts, ups: sim.ups, mods: sim.set.mods, daily, rolls: used, paid, pick }; store(save); }
function resumeRun() { const q = save.run; if (!q) return newRun(); start({ seed: q.seed, perks: q.daily ? {} : save.perks, mods: q.mods, ups: q.ups, wave: q.wave, score: q.score, hearts: q.hearts }, q.daily, q); }
/** Catat rekor dan bayar bara; aman dipanggil berulang karena yang sudah dibayar dikurangkan. */
function record(s: Sim, dawn: boolean) {
  const best = s.score > save.best && save.best > 0, em = Math.max(0, embers(s, dawn || s.wave > FINAL) - paid); paid += em; save.embers += em; save.best = Math.max(save.best, s.score); save.bestWave = Math.max(save.bestWave, s.wave);
  if (daily) save.daily = { day: daily, best: Math.max(save.daily.day === daily ? save.daily.best : 0, s.score) }; return { best, em };
}
function settle() { // malam yang ditinggalkan tetap dibayar sesuai hasilnya
  const q = save.run; if (!q) return; daily = q.daily; paid = q.paid; record(new Sim({ seed: q.seed, perks: {}, mods: q.mods, wave: q.wave, score: q.score }), false); save.run = null; store(save);
}
function choose() { offer = sim.offer(used); setMode('cards'); ui.cards(offer, sim, rolls); }
function finish(dawn: boolean) { const { best, em } = record(sim, dawn); if (dawn) { save.dawns++; keep(true); } else save.run = null; store(save); setMode(dawn ? 'dawn' : 'end'); ui.tip(''); back = () => ui.end(sim, dawn, best, em); back(); }
function pause() { if (mode !== 'play') return; setMode('pause'); back = () => ui.pause(); back(); }

function act(a: string, v?: string) {
  const [k, x] = a.split(':'); snd.wake(); if (k !== 'range') snd.tap(); const o = save.opt;
  switch (k) {
    case 'play': newRun(); break; case 'cont': resumeRun(); break; case 'daily': newDaily(); break;
    case 'again': case 'restart': if (daily) newDaily(); else newRun(); break;
    case 'pause': pause(); break; case 'resume': ui.hide(); setMode('play'); break; case 'quit': title(); break;
    case 'endless': choose(); break;
    case 'card': { const id = offer[+x]; if (mode !== 'cards' || !id) break; offer = []; sim.take(id); ui.hide(); setMode('play'); keep(false); break; }
    case 'reroll': if (mode === 'cards' && rolls > 0) { rolls--; used++; keep(true); choose(); } break;
    case 'shop': ui.shop(save); break; case 'risk': ui.risk(save); break; case 'set': ui.settings(save); break;
    case 'back': if (mode === 'title') ui.title(save, today(), dailyMod(today()), !!prompt); else back(); break;
    case 'buy': { const p = PERKS.find(q => q.id === x), n = save.perks[x] || 0; if (p && p.cost[n] && save.embers >= p.cost[n]) { save.embers -= p.cost[n]; save.perks = { ...save.perks, [x]: n + 1 }; store(save); snd.dock(n + 3); } ui.shop(save); break; }
    case 'mod': save.mods = MODS.map(m => m.id).filter(m => m === x ? !save.mods.includes(m) : save.mods.includes(m)); store(save); ui.risk(save); break;
    case 'mute': o.mute = !o.mute; apply(); break; case 'range': o[x as 'sfx' | 'amb'] = Number(v); snd.opt[x as 'sfx' | 'amb'] = Number(v); snd.apply(); store(save); break;
    case 'opt': { const q = x as 'mute' | 'buzz' | 'shake' | 'left' | 'dial' | 'ghost'; o[q] = !o[q]; apply(); ui.settings(save); break; }
    case 'orient': o.orient = x as Orient; apply(); lockOrient(o.orient); ui.settings(save); break; case 'lang': o.lang = x as 'id' | 'en'; apply(); ui.settings(save); break;
    case 'full': if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.()?.catch(() => { }); break;
    case 'tutor': save.tut = false; newRun(); break;
    case 'install': prompt?.prompt(); prompt = null; title(); break;
  }
}
input.onKey = k => {
  if (k === 'escape' || k === 'p') { if (mode === 'play') pause(); else if (mode === 'pause') act('resume'); else return false; return true; }
  if (k === 'm') { act('mute'); return true; } if (k === 'r' && (mode === 'play' || mode === 'end' || mode === 'pause')) { act('restart'); return true; }
  if (mode === 'cards' && '123'.includes(k)) { act('card:' + (+k - 1)); return true; } if (mode === 'title' && k === 'enter' && document.activeElement === document.body) { act(save.run ? 'cont' : 'play'); return true; }
  return false;
};

function events() {
  const quiet = mode === 'title';
  for (const e of sim.ev) {
    fx.on(e, t); if (quiet) continue;
    if (e.t === 'dock') { snd.dock(e.combo); buzz(12); } else if (e.t === 'kill') { snd.kill(e.far); buzz(e.far ? 22 : 10); } else if (e.t === 'hit') snd.hit(e.far); else if (e.t === 'wreck' || e.t === 'tower') { snd.wreck(); buzz([40, 30, 60]); } else if (e.t === 'echo') snd.echo(); else if (e.t === 'dry') snd.dry();
    else if (e.t === 'spawn' && e.k === 'angler') { snd.boss(); fx.shake(.5); fx.say(0, -90, t('f_boss'), '#ffb02e', .7); }
    else if (e.t === 'clear') { snd.clear(); wait = .75; if (sim.wave !== FINAL) keep(true); } else if (e.t === 'over') { snd.over(); wait = 1; save.run = null; store(save); }
  }
  sim.ev.length = 0; if (quiet) fx.trauma = fx.freeze = fx.flash = 0;
}
let slowN = 0;
function frame(now: number) {
  requestAnimationFrame(frame); const raw = Math.min(.1, (now - last) / 1000 || 0); last = now; time += raw;
  // Turunkan resolusi bila HP kewalahan
  if (raw > .024 && raw < .1 && mode === 'play') { if (++slowN > 90 && layout.cap > 1) { layout.cap = Math.max(1, Math.min(layout.cap, devicePixelRatio) - .5); slowN = 0; layout.fit(); } } else slowN = Math.max(0, slowN - .5);
  if (mode === 'play' || mode === 'title') {
    let dt = fx.gate(raw); if (wait > 0) { wait -= raw; dt *= .45; if (wait <= 0) { if (sim.mode === 'over') finish(false); else if (sim.mode === 'cards') { if (sim.wave === FINAL) finish(true); else choose(); } } }
    acc += dt; const was = sim.tut;
    while (acc >= DT && (mode === 'play' || mode === 'title')) { acc -= DT; sim.step(mode === 'title' ? bot.think(sim) : input.read(DT)); events(); if (fx.freeze > 0) { acc = Math.min(acc, DT); break; } }
    if (mode === 'title') { if (sim.mode === 'cards') { sim.take(sim.offer()[0]); if (sim.wave > 8) use(attract()); } else if (sim.mode === 'over') use(attract()); }
    else { if (was !== sim.tut && !sim.tut) { save.tut = true; keep(false); } ui.tip(sim.tut === 1 ? t('coach1') : sim.tut === 2 ? t('coach2') : ''); }
  }
  fx.update(raw); snd.mood = sim.combo; snd.shine(mode === 'play' ? sim.hue : -1, sim.hue < 0 ? 0 : 1 + Math.abs(sim.oil / sim.s.tank));
  if (mode !== 'title') { shown += (sim.score - shown) * Math.min(1, raw * 12); if (Math.abs(sim.score - shown) < 3) shown = sim.score; ui.hud(sim, input.hue, Math.round(shown)); }
  const play = mode !== 'title'; r.draw({ sim, fx, alpha: Math.min(1, acc / DT), time, ghost: save.opt.ghost && play, aim: play, hue: sim.hue >= 0 ? sim.hue : input.hue, coach: play && sim.tut > 0 });
}

apply(); title(); requestAnimationFrame(frame);
addEventListener('pointerdown', () => snd.wake(), true); addEventListener('keydown', () => snd.wake(), true);
document.addEventListener('visibilitychange', () => { snd.hide(document.hidden); if (document.hidden) { pause(); store(save); } }); addEventListener('blur', () => { if (!document.hasFocus()) pause(); });
addEventListener('popstate', () => { if (mode === 'play') pause(); }); // tombol kembali Android = jeda
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e as unknown as { prompt(): void }; if (mode === 'title' && ui.panel.querySelector('.home')) ui.title(save, today(), dailyMod(today()), true); });
if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js').catch(() => { });
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { suar: { get sim() { return sim; }, get mode() { return mode; }, save, input, layout, r, fx, act, use, Sim, Bot, store } });
