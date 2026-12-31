import type { Lang } from './i18n';
import { GadKey, ORES, RELICS, UpKey, DOCKX, H, W } from './config';

export type ControlMode = 'stick' | 'dpad' | 'tap';
export type ContractKind = 'ore' | 'chest' | 'fever' | 'kill' | 'depth';
export interface Contract { kind: ContractKind; arg: number; need: number; have: number; pay: number }
export interface Save {
  v: 1; money: number; lv: Record<UpKey, number>; gad: Record<GadKey, number>;
  relics: number[]; stations: number[]; best: number; tier: number; won: boolean;
  clock: number; dives: number; earned: number; contracts: Contract[]; done: number;
  seed: number; grid: string; cargo: number[];
  p: { x: number; y: number; hp: number; o2: number };
  tips: string[];
  set: { mode: ControlMode; lang: Lang; lefty: boolean; sfx: boolean; music: boolean; vibe: boolean };
}
const KEY = 'palung-save-v1';

export const fresh = (): Save => ({
  v: 1, money: 0,
  lv: { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 },
  gad: { bomb: 2, buoy: 1, sonar: 1, shield: 1, can: 1 },
  relics: [], stations: [], best: 0, tier: 0, won: false, clock: 0, dives: 0, earned: 0, contracts: [], done: 0,
  seed: (Math.random() * 1e9) | 0, grid: '', cargo: ORES.map(() => 0),
  p: { x: DOCKX, y: 1, hp: -1, o2: -1 }, tips: [],
  set: { mode: 'stick', lang: 'en', lefty: false, sfx: true, music: true, vibe: true },
});

const num = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d;

/** Menerima data apa pun dan mengembalikan simpanan yang pasti sah. */
export function sanitize(o: any): Save | null {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const f = fresh();
  f.money = Math.floor(num(o.money, 0, 1e12, 0));
  for (const k of Object.keys(f.lv) as UpKey[]) f.lv[k] = Math.floor(num(o.lv?.[k], 0, 5, 0));
  for (const k of Object.keys(f.gad) as GadKey[]) f.gad[k] = Math.floor(num(o.gad?.[k], 0, 9, 0));
  const ints = (a: any, max: number): number[] => Array.isArray(a) ? [...new Set<number>(a.filter((n: any) => Number.isInteger(n) && n >= 0 && n < max))] : [];
  f.relics = ints(o.relics, RELICS.length); f.stations = ints(o.stations, 5);
  f.best = num(o.best, 0, 1e5, 0); f.tier = Math.floor(num(o.tier, 0, 99, 0)); f.won = !!o.won;
  f.clock = num(o.clock, 0, 1e9, 0);
  f.dives = num(o.dives, 0, 1e9, 0); f.earned = num(o.earned, 0, 1e13, 0); f.done = num(o.done, 0, 1e9, 0);
  if (Array.isArray(o.contracts)) f.contracts = o.contracts.slice(0, 3)
    .filter((c: any) => c && ['ore', 'chest', 'fever', 'kill', 'depth'].includes(c.kind))
    .map((c: any) => ({ kind: c.kind, arg: Math.floor(num(c.arg, 0, ORES.length - 1, 0)), need: num(c.need, 1, 1e5, 1), have: num(c.have, 0, 1e5, 0), pay: num(c.pay, 0, 1e9, 0) }));
  f.seed = Math.floor(num(o.seed, 0, 2 ** 31, f.seed)); f.grid = typeof o.grid === 'string' ? o.grid : '';
  f.cargo = ORES.map((_, i) => Math.floor(num(o.cargo?.[i], 0, 99, 0)));
  f.p = { x: Math.floor(num(o.p?.x, 0, W - 1, DOCKX)), y: Math.floor(num(o.p?.y, 0, H - 1, 1)), hp: num(o.p?.hp, -1, 1e4, -1), o2: num(o.p?.o2, -1, 1e4, -1) };
  f.tips = Array.isArray(o.tips) ? o.tips.filter((t: any) => typeof t === 'string').slice(0, 40) : [];
  if (o.set && typeof o.set === 'object') {
    if (['stick', 'dpad', 'tap'].includes(o.set.mode)) f.set.mode = o.set.mode;
    if (o.set.lang === 'id') f.set.lang = 'id';
    for (const k of ['lefty', 'sfx', 'music', 'vibe'] as const) if (typeof o.set[k] === 'boolean') f.set[k] = o.set[k];
  }
  return f;
}
export const load = (): Save | null => { try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; } };
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const encode = (s: Save) => btoa(JSON.stringify(s));
export const decode = (code: string) => { try { return sanitize(JSON.parse(atob(code.trim()))); } catch { return null; } };
