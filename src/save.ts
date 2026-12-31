import type { Lang } from './i18n';
import { GadKey, M, MATS, MAT_MAX, MODS, ZONE, ModId, ORES, RELICS, SHIPS, ShipId, UpKey, DOCKX, H, W } from './config';

export type ControlMode = 'stick' | 'dpad' | 'tap';
export type ContractKind = 'ore' | 'chest' | 'fever' | 'kill' | 'depth';
export interface Contract { kind: ContractKind; arg: number; need: number; have: number; pay: number }
export type StatKey = 'boss' | 'alpha' | 'kill' | 'fever';
export interface Save {
  v: 1; money: number; lv: Record<UpKey, number>; gad: Record<GadKey, number>;
  relics: number[]; stations: number[]; best: number; tier: number; won: boolean;
  clock: number; dives: number; earned: number; contracts: Contract[]; done: number;
  lvs: Partial<Record<ShipId, Record<UpKey, number>>>; bought: number; // level kapal yang sedang ditambat (`lv` milik kapal yang dipakai), jumlah upgrade yang pernah dibeli
  ship: ShipId; ships: Record<ShipId, number>; mods: Partial<Record<ModId, number>>; on: ModId[]; // Mark tiap kapal (0 = belum punya), tingkat modul, modul terpasang
  stat: Record<StatKey, number>; seen: string[]; quest: string[]; pin: string; // misi selesai dan misi yang dilacak
  tide: { day: number; zone: number; at: number; done: boolean }; mat: number[]; // pasang dan acara hari ini, stok bahan
  seed: number; grid: string; cargo: number[];
  p: { x: number; y: number; hp: number; o2: number };
  tips: string[];
  set: { mode: ControlMode; lang: Lang; lefty: boolean; sfx: boolean; music: boolean; vibe: boolean; pace: number };
}
const KEY = 'palung-save-v1';

export const fresh = (): Save => ({
  v: 1, money: 0,
  lv: { drill: 0, oxy: 0, hull: 0, cargo: 0, engine: 0, lamp: 0 },
  gad: { bomb: 2, buoy: 1, sonar: 1, shield: 1, can: 1 },
  relics: [], stations: [], best: 0, tier: 0, won: false, clock: 0, dives: 0, earned: 0, contracts: [], done: 0,
  lvs: {}, bought: 0, ship: 'goldfin', ships: { goldfin: 1, narwhal: 0, hermit: 0, manta: 0, lantern: 0, octo: 0 }, mods: {}, on: [], stat: { boss: 0, alpha: 0, kill: 0, fever: 0 }, seen: [], quest: [], pin: '',
  tide: { day: -1, zone: -1, at: 0, done: false }, mat: MATS.map(() => 0),
  seed: (Math.random() * 1e9) | 0, grid: '', cargo: ORES.map(() => 0),
  p: { x: DOCKX, y: 1, hp: -1, o2: -1 }, tips: [],
  set: { mode: 'stick', lang: 'en', lefty: false, sfx: true, music: true, vibe: true, pace: 1 },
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
  for (const q of SHIPS) f.ships[q.id] = Math.floor(num(o.ships?.[q.id], q.id === 'goldfin' ? 1 : 0, 3, f.ships[q.id]));
  if (SHIPS.some(q => q.id === o.ship) && f.ships[o.ship as ShipId]) f.ship = o.ship;
  const keys = Object.keys(f.lv) as UpKey[], sum = keys.reduce((a, k) => a + f.lv[k], 0);
  // Simpanan lama memakai level bersama: semua kapal yang sudah dimiliki tetap di level itu
  for (const q of SHIPS) if (f.ships[q.id] && q.id !== f.ship) { const l = { ...f.lv }; if (o.lvs?.[q.id]) for (const k of keys) l[k] = Math.floor(num(o.lvs[q.id][k], 0, 5, 0)); f.lvs[q.id] = l; }
  f.bought = Math.floor(num(o.bought, 0, 1e6, sum));
  for (const m of MODS) { const r = Math.floor(num(o.mods?.[m.id], 0, 3, 0)); if (r) f.mods[m.id] = r; }
  if (Array.isArray(o.on)) f.on = [...new Set<ModId>(o.on)].filter(m => f.mods[m]).slice(0, 5);
  for (const k of Object.keys(f.stat) as StatKey[]) f.stat[k] = Math.floor(num(o.stat?.[k], 0, 1e9, 0));
  if (Array.isArray(o.seen)) f.seen = o.seen.filter((t: any) => typeof t === 'string').slice(0, 60);
  if (Array.isArray(o.quest)) f.quest = [...new Set<string>(o.quest)].filter(t => typeof t === 'string' && /^\d\.\d$/.test(t)).slice(0, 60);
  if (typeof o.pin === 'string') f.pin = o.pin.slice(0, 4);
  if (Array.isArray(o.contracts)) f.contracts = o.contracts.slice(0, 3)
    .filter((c: any) => c && ['ore', 'chest', 'fever', 'kill', 'depth'].includes(c.kind))
    .map((c: any) => ({ kind: c.kind, arg: Math.floor(num(c.arg, 0, ORES.length - 1, 0)), need: num(c.need, 1, 1e5, 1), have: num(c.have, 0, 1e5, 0), pay: num(c.pay, 0, 1e9, 0) }));
  if (o.tide && typeof o.tide === 'object') f.tide = { day: Math.floor(num(o.tide.day, -1, 1e9, -1)), zone: Math.floor(num(o.tide.zone, -1, 3, -1)), at: num(o.tide.at, 0, 1, 0), done: !!o.tide.done };
  // Simpanan lama sudah melewati zonanya tanpa sempat mengumpulkan bahan: beri sedikit modal
  f.mat = MATS.map((_, i) => Math.floor(num(o.mat?.[i], 0, MAT_MAX, !o.mat && f.best >= (i + 1) * ZONE * M ? 2 : 0)));
  f.seed = Math.floor(num(o.seed, 0, 2 ** 31, f.seed)); f.grid = typeof o.grid === 'string' ? o.grid : '';
  f.cargo = ORES.map((_, i) => Math.floor(num(o.cargo?.[i], 0, 99, 0)));
  f.p = { x: Math.floor(num(o.p?.x, 0, W - 1, DOCKX)), y: Math.floor(num(o.p?.y, 0, H - 1, 1)), hp: num(o.p?.hp, -1, 1e4, -1), o2: num(o.p?.o2, -1, 1e4, -1) };
  f.tips = Array.isArray(o.tips) ? o.tips.filter((t: any) => typeof t === 'string').slice(0, 40) : [];
  if (o.set && typeof o.set === 'object') {
    if (['stick', 'dpad', 'tap'].includes(o.set.mode)) f.set.mode = o.set.mode;
    if (o.set.lang === 'id') f.set.lang = 'id';
    if ([0, 1, 2].includes(o.set.pace)) f.set.pace = o.set.pace;
    for (const k of ['lefty', 'sfx', 'music', 'vibe'] as const) if (typeof o.set[k] === 'boolean') f.set[k] = o.set[k];
  }
  return f;
}
export const load = (): Save | null => { try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; } };
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const encode = (s: Save) => btoa(JSON.stringify(s));
export const decode = (code: string) => { try { return sanitize(JSON.parse(atob(code.trim()))); } catch { return null; } };
