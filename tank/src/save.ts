// Simpanan di localStorage, dengan pemeriksaan ketat karena berkas impor bisa berisi apa saja.
import { FORMS, GEARS, GLASS, LEVELS, MOD, MORPHS, PET, PET_SLOTS, SP, SPECIES, GEAR, type Form, type Gear, type Glass, type Mod, type PetId, type Sp } from './config';
import type { Lang } from './i18n';

export interface FishSave { sp: Sp; m: number; st: number; g: number; f: number; hp: number }
export interface Run { lvl: number; money: number; earned: number; time: number; wave: number; threat: number; eggs: number; relief: boolean; up: Record<Gear, number>; form: Form | ''; glass: Glass | ''; mods: Mod[]; pets: PetId[]; fish: FishSave[] }
export const STATS = ['coins', 'earned', 'kills', 'bosses', 'bred', 'fed', 'chain', 'time', 'dash'] as const;
export type Stat = typeof STATS[number];
export interface Save { v: 1; lang: Lang; sfx: number; music: number; mute: boolean; lvl: number; pets: PetId[]; load: PetId[]; codex: Record<Sp, number[]>; tips: string[]; stats: Record<Stat, number>; adv: Run | null; zen: Run | null }

const KEY = 'tide-tank-save';
const n = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
const int = (v: unknown, lo: number, hi: number, d: number) => Math.round(n(v, lo, hi, d));
const has = <K extends string>(list: readonly K[], v: unknown): v is K => typeof v === 'string' && (list as readonly string[]).includes(v);
const pick = <K extends string>(list: readonly K[], v: unknown, max = 99): K[] => Array.isArray(v) ? [...new Set(v.filter((x): x is K => has(list, x)))].slice(0, max) : [];
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];

export function fresh(lang: Lang = 'id'): Save {
  return { v: 1, lang, sfx: .8, music: .5, mute: false, lvl: 1, pets: [], load: [], codex: Object.fromEntries(SP.map(s => [s, []])) as unknown as Save['codex'], tips: [], stats: Object.fromEntries(STATS.map(s => [s, 0])) as Save['stats'], adv: null, zen: null };
}
function run(r: any): Run | null {
  if (!r || typeof r !== 'object') return null;
  return {
    lvl: int(r.lvl, 1, LEVELS.length, 1), money: n(r.money, 0, 1e12, 0), earned: n(r.earned, 0, 1e12, 0), time: n(r.time, 0, 1e9, 0), wave: int(r.wave, 0, 1e6, 0), threat: n(r.threat, 0, .7, 0), eggs: int(r.eggs, 0, 2, 0), relief: !!r.relief,
    up: Object.fromEntries(GEARS.map(g => [g, int(r.up?.[g], 0, GEAR[g].cost.length, 0)])) as Run['up'],
    form: has(keys(FORMS), r.form) ? r.form : '', glass: has(keys(GLASS), r.glass) ? r.glass : '', mods: pick(keys(MOD), r.mods, 4), pets: pick(PET, r.pets, PET_SLOTS),
    fish: (Array.isArray(r.fish) ? r.fish : []).filter((f: any) => f && has(SP, f.sp)).slice(0, 24).map((f: any) => { const st = int(f.st, 0, 3, 0); return { sp: f.sp, m: int(f.m, 0, MORPHS.length - 1, 0), st, g: n(f.g, 0, 1e4, 0), f: n(f.f, 0, 100, 80), hp: n(f.hp, 1, SPECIES[f.sp as Sp].hp[st], 1) }; }),
  };
}
export function sanitize(o: any): Save | null {
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const d = fresh(o.lang === 'en' ? 'en' : 'id');
  d.sfx = n(o.sfx, 0, 1, .8); d.music = n(o.music, 0, 1, .5); d.mute = !!o.mute; d.lvl = int(o.lvl, 1, LEVELS.length + 1, 1);
  d.pets = pick(PET, o.pets); d.load = pick(PET, o.load, PET_SLOTS).filter(p => d.pets.includes(p));
  for (const s of SP) d.codex[s] = Array.isArray(o.codex?.[s]) ? [...new Set<number>(o.codex[s].filter((m: any) => Number.isInteger(m) && m >= 0 && m < MORPHS.length))] : [];
  d.tips = Array.isArray(o.tips) ? o.tips.filter((t: any) => typeof t === 'string' && t.length < 20).slice(0, 60) : [];
  for (const s of STATS) d.stats[s] = n(o.stats?.[s], 0, 1e13, 0);
  d.adv = run(o.adv); d.zen = run(o.zen); return d;
}
export const load = (): Save | null => { try { return sanitize(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { return null; } };
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
export const parse = (txt: string): Save | null => { try { return sanitize(JSON.parse(txt)); } catch { return null; } };
