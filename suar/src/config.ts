// Semua angka keseimbangan ada di sini. Satuan jarak "u": luas arena selalu ±330×330 u, berapa pun rasio layarnya.
export const AREA = 330, TOWER = 26, DOCK = 36, EMIT = 2 /* satu paket cahaya tiap 2 langkah */, SEG = 5;
export const FINAL = 10; // gelombang terakhir sebelum fajar

export interface Stats {
  c: number; width: number; dmg: number; mature: number; call: number; tank: number; regen: number; cost: number;
  hearts: number; buoys: number; fork: number; burn: number; slow: number; nova: number; gold: number; extra: number; rerolls: number;
}
export const BASE: Stats = {
  c: 165, width: .125, dmg: 3, mature: 1.85, call: 1, tank: 100, regen: 13, cost: 1,
  hearts: 5, buoys: 0, fork: 0, burn: 0, slow: 0, nova: 0, gold: 1, extra: 0, rerolls: 0,
};

export type Branch = 'lens' | 'sea' | 'harbor' | 'curse';
export interface Card { id: string; max: number; from: number; branch: Branch; apply(s: Stats, n: number): void }
export const CARDS: Card[] = [
  { id: 'wide', max: 3, from: 1, branch: 'lens', apply: (s, n) => { s.width *= 1 + .25 * n; } },
  { id: 'focus', max: 4, from: 1, branch: 'lens', apply: (s, n) => { s.dmg *= 1 + .35 * n; } },
  { id: 'mature', max: 3, from: 1, branch: 'lens', apply: (s, n) => { s.mature *= 1 + .4 * n; } },
  { id: 'fork', max: 1, from: 3, branch: 'lens', apply: s => { s.fork = 1; } },
  { id: 'burn', max: 3, from: 2, branch: 'lens', apply: (s, n) => { s.burn = 5 * n; } },
  { id: 'buoy', max: 3, from: 1, branch: 'sea', apply: (s, n) => { s.buoys += n; } },
  { id: 'cold', max: 2, from: 2, branch: 'sea', apply: (s, n) => { s.slow = .25 * n; } },
  { id: 'call', max: 3, from: 1, branch: 'harbor', apply: (s, n) => { s.call *= 1 + .25 * n; } },
  { id: 'tank', max: 3, from: 1, branch: 'harbor', apply: (s, n) => { s.tank += 30 * n; s.regen += 2 * n; } },
  { id: 'thrift', max: 3, from: 1, branch: 'harbor', apply: (s, n) => { s.cost *= Math.pow(.82, n); } },
  { id: 'nova', max: 2, from: 2, branch: 'harbor', apply: (s, n) => { s.nova = n; } },
  { id: 'mend', max: 99, from: 2, branch: 'harbor', apply: () => { } },
  { id: 'dense', max: 1, from: 3, branch: 'curse', apply: s => { s.c *= .76; s.dmg *= 1.6; } },
  { id: 'gold', max: 2, from: 3, branch: 'curse', apply: (s, n) => { s.gold *= 1 + .6 * n; s.extra += 2 * n; } },
  { id: 'glass', max: 1, from: 4, branch: 'curse', apply: s => { s.dmg *= 1.9; s.hearts -= 2; } },
];
export const card = (id: string) => CARDS.find(c => c.id === id)!;

export interface Perk { id: string; cost: number[]; apply(s: Stats, n: number): void }
export const PERKS: Perk[] = [
  { id: 'p-tank', cost: [30, 70, 140], apply: (s, n) => { s.tank += 12 * n; } },
  { id: 'p-lens', cost: [40, 90, 180], apply: (s, n) => { s.width *= 1 + .08 * n; } },
  { id: 'p-heart', cost: [80, 220], apply: (s, n) => { s.hearts += n; } },
  { id: 'p-reroll', cost: [50, 130], apply: (s, n) => { s.rerolls += n; } },
  { id: 'p-buoy', cost: [260], apply: (s, n) => { s.buoys += n; } },
];

export type ModId = 'fog' | 'surge' | 'lean';
export const MODS: { id: ModId; bonus: number }[] = [{ id: 'fog', bonus: .5 }, { id: 'surge', bonus: .3 }, { id: 'lean', bonus: .3 }];
export const modMult = (m: ModId[]) => 1 + MODS.reduce((n, x) => n + (m.includes(x.id) ? x.bonus : 0), 0);

export function stats(ups: Record<string, number>, perks: Record<string, number>, mods: ModId[]): Stats {
  const s = { ...BASE };
  for (const p of PERKS) if (perks[p.id]) p.apply(s, perks[p.id]);
  for (const c of CARDS) if (ups[c.id]) c.apply(s, ups[c.id]);
  if (mods.includes('lean')) { s.tank *= .65; s.regen *= .85; }
  s.hearts = Math.max(1, s.hearts);
  return s;
}

export type MobKind = 'shade' | 'eel' | 'hunter' | 'diver' | 'gulper' | 'angler';
export const MOBS: Record<MobKind, { hp: number; spd: number; rad: number; from: number; cost: number; score: number }> = {
  shade: { hp: 22, spd: 31, rad: 15, from: 1, cost: 1, score: 20 },
  eel: { hp: 26, spd: 12, rad: 14, from: 2, cost: 1.3, score: 30 },
  hunter: { hp: 24, spd: 42, rad: 14, from: 3, cost: 1.6, score: 40 },
  diver: { hp: 26, spd: 33, rad: 15, from: 4, cost: 1.7, score: 45 },
  gulper: { hp: 95, spd: 19, rad: 22, from: 6, cost: 3, score: 90 },
  angler: { hp: 420, spd: 4.5, rad: 34, from: 99, cost: 0, score: 600 },
};
// k: 0 perahu, 1 kapal besar (lambat, mahal), 2 kurir (cepat terbawa arus)
export const SHIPS = [{ rad: 13, call: 66, drift: 1, val: 100 }, { rad: 18, call: 44, drift: .75, val: 250 }, { rad: 11, call: 88, drift: 1.6, val: 160 }];
