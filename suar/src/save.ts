// Penyimpanan otomatis di localStorage. Data dari luar selalu diperiksa bentuknya.
import { CARDS, MODS, PERKS, modMult, type ModId } from './config';
import type { Sim } from './sim';
export type Orient = 'auto' | 'portrait' | 'landscape';
export interface RunSave { seed: number; wave: number; score: number; hearts: number; ups: Record<string, number>; mods: ModId[]; daily: string; rolls: number; paid: number; pick: boolean }
export interface Save {
  best: number; bestWave: number; dawns: number; runs: number; embers: number; perks: Record<string, number>; mods: ModId[]; tut: boolean; daily: { day: string; best: number }; run: RunSave | null;
  opt: { sfx: number; amb: number; mute: boolean; buzz: boolean; shake: boolean; left: boolean; dial: boolean; ghost: boolean; orient: Orient; lang: 'id' | 'en' };
}
const KEY = 'suar-save-v1';
const lang = () => typeof navigator !== 'undefined' && /^(id|ms|jv|su)/i.test(navigator.language) ? 'id' : 'en';
export const fresh = (): Save => ({ best: 0, bestWave: 0, dawns: 0, runs: 0, embers: 0, perks: {}, mods: [], tut: false, daily: { day: '', best: 0 }, run: null, opt: { sfx: .8, amb: .5, mute: false, buzz: true, shake: true, left: false, dial: true, ghost: true, orient: 'auto', lang: lang() } });
const num = (v: unknown, d: number, max = 1e9) => typeof v === 'number' && isFinite(v) && v >= 0 ? Math.min(v, max) : d;
const obj = (v: unknown): Record<string, unknown> => v && typeof v === 'object' ? v as Record<string, unknown> : {};
const mods = (v: unknown) => MODS.map(m => m.id).filter(id => Array.isArray(v) && v.includes(id));
const counts = (v: unknown, l: { id: string; max: number }[]) => { const o = obj(v), r: Record<string, number> = {}; for (const e of l) { const n = Math.floor(num(o[e.id], 0, e.max)); if (n) r[e.id] = n; } return r; };
export function sanitize(raw: unknown): Save {
  const s = fresh(), r = obj(raw), o = obj(r.opt), d = obj(r.daily);
  for (const k of ['best', 'bestWave', 'dawns', 'runs', 'embers'] as const) s[k] = Math.floor(num(r[k], 0));
  s.perks = counts(r.perks, PERKS.map(p => ({ id: p.id, max: p.cost.length }))); s.mods = mods(r.mods); s.tut = r.tut === true; s.daily = { day: typeof d.day === 'string' ? d.day : '', best: Math.floor(num(d.best, 0)) };
  s.opt.sfx = num(o.sfx, .8, 1); s.opt.amb = num(o.amb, .5, 1);
  for (const k of ['mute', 'buzz', 'shake', 'left', 'dial', 'ghost'] as const) if (typeof o[k] === 'boolean') s.opt[k] = o[k] as boolean;
  if (o.orient === 'portrait' || o.orient === 'landscape') s.opt.orient = o.orient; if (o.lang === 'id' || o.lang === 'en') s.opt.lang = o.lang;
  const q = obj(r.run); if (num(q.wave, 0) >= 1 && num(q.hearts, 0) >= 1) s.run = { seed: num(q.seed, 1, 2 ** 32), wave: Math.floor(num(q.wave, 1, 999)), score: Math.floor(num(q.score, 0)), hearts: Math.floor(num(q.hearts, 1, 12)), ups: counts(q.ups, CARDS), mods: mods(q.mods), daily: typeof q.daily === 'string' ? q.daily : '', rolls: Math.floor(num(q.rolls, 0, 9)), paid: Math.floor(num(q.paid, 0)), pick: q.pick === true };
  return s;
}
export const load = (): Save => { try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return fresh(); } };
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* penyimpanan penuh atau diblokir: tetap bisa main */ } };
/** Bara yang didapat dari satu malam. */
export const embers = (s: Sim, dawn: boolean) => Math.round((s.score / 260 + (s.wave - 1) * 3 + (dawn ? 30 : 0)) * modMult(s.set.mods));
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
