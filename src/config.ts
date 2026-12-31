// Semua angka keseimbangan game ada di sini supaya mudah diubah.
export const W = 22;            // lebar dunia (petak)
export const OFF = 6;           // baris air terbuka di atas dasar laut
export const ZONE = 60;         // tinggi tiap bioma (petak)
export const ZONES = 5;
export const H = OFF + ZONE * ZONES + 3;
export const DOCKX = 11;
export const M = 2;             // 1 petak = 2 meter

export const EMPTY = 0, SOFT = 1, MED = 2, HARD = 3, BOULDER = 4, MAGMA = 5, MINE = 6, CHEST = 7,
  RELIC = 8, BUBBLE = 9, VENT = 10, BEDROCK = 11, STATION = 12, HEART = 13, KELP = 14, ICE = 15, ORE = 20;

export const biomeAt = (y: number) => Math.max(0, Math.min(ZONES - 1, Math.floor((y - OFF) / ZONE)));
export const depthM = (y: number) => Math.max(0, Math.round((y - OFF + 1) * M));
export const isSolid = (t: number) => t !== EMPTY && t !== BUBBLE && t !== STATION;

export interface Biome {
  name: string; hint: string;
  soft: string; med: string; hard: string; back: string; dark: string; accent: string; hardName: string;
}
export const BIOMES: Biome[] = [
  { name: 'Shallow Reef', hint: 'Watch for falling rocks', soft: '#efc678', med: '#e58a5c', hard: '#b5486a', back: '#1b7d8f', dark: '#063c4c', accent: '#ff8f70', hardName: 'brain coral' },
  { name: 'Ship Graveyard', hint: 'The old mines still work', soft: '#7f9c7c', med: '#a06a3c', hard: '#5c7683', back: '#21504f', dark: '#04211f', accent: '#ffd36b', hardName: 'iron plate' },
  { name: 'Crystal Caves', hint: 'Geysers erupt on a rhythm', soft: '#5d74b8', med: '#4a56a0', hard: '#a04fae', back: '#1d2a5c', dark: '#080c2b', accent: '#6ff0ff', hardName: 'geode' },
  { name: 'Magma Trench', hint: 'Ember worms tunnel through rock', soft: '#7a4a48', med: '#5c3a40', hard: '#372b3c', back: '#3b1519', dark: '#170405', accent: '#ff7a2e', hardName: 'obsidian' },
  { name: 'Sunken City', hint: 'Not every light is friendly', soft: '#3f9184', med: '#2f716f', hard: '#c4d6bd', back: '#0d3437', dark: '#010e12', accent: '#b8ffcf', hardName: 'ancient marble' },
];
export const GRADE = [1, 1.7, 2.8, 4.5, 7];        // kekerasan & bahaya tiap bioma
export const HARD_REQ = [1, 1, 2, 3, 4];           // level bor minimum untuk blok keras

export type Cat = 'laut' | 'logam' | 'permata' | 'artefak';
export interface Ore { name: string; val: number; col: string; shape: string; cat: Cat }
export const ORES: Ore[] = [
  { name: 'Seashell', val: 12, col: '#ffd9c7', shape: 'shell', cat: 'laut' },
  { name: 'Red Coral', val: 20, col: '#ff4f5e', shape: 'branch', cat: 'laut' },
  { name: 'Pearl', val: 38, col: '#f6f3ff', shape: 'pearl', cat: 'laut' },
  { name: 'Copper', val: 45, col: '#ff9a5a', shape: 'ingot', cat: 'logam' },
  { name: 'Silver', val: 65, col: '#dfeaf2', shape: 'ingot', cat: 'logam' },
  { name: 'Gold Coins', val: 110, col: '#ffd23f', shape: 'coin', cat: 'artefak' },
  { name: 'Amethyst', val: 140, col: '#d78bff', shape: 'hex', cat: 'permata' },
  { name: 'Sapphire', val: 200, col: '#4aa8ff', shape: 'cut', cat: 'permata' },
  { name: 'Aurora', val: 330, col: '#6fffd8', shape: 'star', cat: 'permata' },
  { name: 'Obsidian Eye', val: 420, col: '#c9b8e8', shape: 'eye', cat: 'artefak' },
  { name: 'Fire Ruby', val: 560, col: '#ff3b4e', shape: 'hex', cat: 'permata' },
  { name: 'Ember Diamond', val: 900, col: '#ffc48a', shape: 'cut', cat: 'permata' },
  { name: 'Orichalcum', val: 1200, col: '#ffb02e', shape: 'ingot', cat: 'logam' },
  { name: 'Ancient Tablet', val: 1700, col: '#a8f0c0', shape: 'tablet', cat: 'artefak' },
  { name: 'Tear of the Gods', val: 2800, col: '#8ff4ff', shape: 'tear', cat: 'permata' },
  { name: 'Moon Pearl', val: 40, col: '#cfe8ff', shape: 'moon', cat: 'laut' }, // hanya muncul malam, nilainya mengikuti kedalaman terbaik
];
export const MOON = 15;
export const MOON_VAL = [40, 120, 320, 850, 2200];

// ---------- Waktu ----------
export const DAY = 210;          // detik bermain per hari
export const SEASON_DAYS = 2;
export const NIGHT0 = .58, NIGHT1 = .97; // bagian hari yang dihitung malam
export interface Season { name: string; bad: string; good: string; col: string }
export const SEASONS: Season[] = [
  { name: 'Spring', bad: 'Kelp grows back into your tunnels.', good: 'Twice the air bubbles.', col: '#8ff08a' },
  { name: 'Summer', bad: 'Oxygen drains faster, geysers erupt more often.', good: 'All sale prices +15%.', col: '#ffd95c' },
  { name: 'Autumn', bad: 'Quakes shake rocks loose. Currents hit harder.', good: 'Chests hold 60% more.', col: '#ff9d4d' },
  { name: 'Winter', bad: 'The surface freezes over. Drill out to get home.', good: 'Gems sell for 25% more.', col: '#c4f0ff' },
];
export const seasonAt = (clock: number) => Math.floor(clock / (DAY * SEASON_DAYS)) % 4;
export const isNight = (clock: number) => { const k = clock % DAY / DAY; return k >= NIGHT0 && k < NIGHT1; };
/** 0 = siang penuh, 1 = malam penuh, dengan senja dan fajar yang halus. */
export const nightness = (clock: number) => { const k = clock % DAY / DAY; return Math.max(0, Math.min(1, k < .8 ? (k - NIGHT0 + .06) / .1 : (1 - k) / .06)); };

export type UpKey = 'drill' | 'oxy' | 'hull' | 'cargo' | 'engine' | 'lamp';
export interface Upgrade { key: UpKey; name: string; tiers: string[]; perks: string[]; cost: number[] }
export const UPGRADES: Upgrade[] = [
  {
    key: 'drill', name: 'Drill', cost: [90, 650, 4200, 21000, 78000],
    tiers: ['Bronze', 'Steel', 'Titanium', 'Diamond', 'Plasma', 'Abyssal'],
    perks: ['', 'Cuts through brain coral and iron plate', 'Cuts geodes and uses less O₂ while drilling', 'Pierce: the block behind breaks too', 'Cuts marble, and magma no longer burns', 'Wide bit: digs 3 blocks at once'],
  },
  {
    key: 'oxy', name: 'O₂ Tank', cost: [70, 520, 3300, 17000, 62000],
    tiers: ['Single Tank', 'Twin Tanks', 'Rebreather', 'Mechanical Gills', 'Reserve Lung', 'Ocean Heart'],
    perks: ['', 'Stay down longer', 'Swimming uses 30% less O₂', 'Natural bubbles give twice as much', 'Once per dive: refills 30% when you run out', 'Maximum capacity'],
  },
  {
    key: 'hull', name: 'Hull', cost: [80, 580, 3700, 19000, 70000],
    tiers: ['Tin Can', 'Welded Steel', 'Coral Spikes', 'Titanium', 'Heat Ceramic', 'Leviathan Scale'],
    perks: ['', 'Withstands Ship Graveyard pressure', 'Spikes hurt anything that rams you', 'Withstands Magma Trench pressure', 'Heat and geysers do 60% less damage', 'Immune to pressure at any depth'],
  },
  {
    key: 'cargo', name: 'Cargo', cost: [80, 550, 3500, 18000, 65000],
    tiers: ['Net', 'Wooden Crate', 'Magnet Crate', 'Trade Hold', 'Gem Vault', 'Artifact Gallery'],
    perks: ['', 'More room', 'A magnet pulls in loot and bubbles', 'Sea finds and metals sell for 20% more', 'Gems sell for 25% more', 'Artifacts sell for 60% more'],
  },
  {
    key: 'engine', name: 'Engine', cost: [60, 460, 2900, 14500, 54000],
    tiers: ['Pedals', 'Diesel', 'Stabilizer', 'Water Jet', 'Ascent Turbo', 'Supercavitation'],
    perks: ['', 'Swim faster', 'Currents no longer slow you', 'Swim faster', 'Rise 50% faster', 'Top speed'],
  },
  {
    key: 'lamp', name: 'Lamp', cost: [50, 370, 2200, 11000, 42000],
    tiers: ['Lantern', 'Halogen', 'Seeker', 'Twin Beams', 'X-Ray', 'Pocket Sun'],
    perks: ['', 'See farther', 'Nearby treasure glints through the dark', 'See farther', 'Mines and relics show through the dark', 'Drives back the dark of the deepest trench'],
  },
];
export const T_DRILL = [1, 1.7, 2.8, 4.4, 6.8, 10];
export const T_O2 = [50, 75, 105, 140, 185, 240];
export const T_HP = [60, 90, 130, 180, 240, 320];
export const T_SAFE = [66, 126, 186, 246, 296, 999]; // baris aman dari tekanan (dihitung dari dasar laut)
export const T_CARGO = [8, 12, 18, 26, 36, 50];
export const T_SPEED = [4.2, 5, 5.9, 6.9, 8, 9.5];
export const T_LIGHT = [2.7, 3.4, 4.2, 5, 6, 7.5];

export type GadKey = 'bomb' | 'buoy' | 'sonar' | 'shield' | 'can';
export interface Gadget { key: GadKey; name: string; desc: string; cost: number }
export const GADGETS: Gadget[] = [
  { key: 'bomb', name: 'Depth Charge', desc: 'Blasts a wide area and sets its treasure afloat. Back away first.', cost: 60 },
  { key: 'buoy', name: 'Emergency Buoy', desc: 'Shoots you up to the dock with all your cargo.', cost: 120 },
  { key: 'sonar', name: 'Sonar', desc: 'Reveals treasure, mines and the way to a relic for 12 seconds.', cost: 50 },
  { key: 'shield', name: 'Bubble Shield', desc: 'Blocks every attack for 8 seconds.', cost: 90 },
  { key: 'can', name: 'Spare Tank', desc: 'Restores 60% oxygen instantly.', cost: 70 },
];
export const GAD_MAX = 9;

export type BonusKey = 'speed' | 'armor' | 'bubble' | 'cargo' | 'fever' | 'contract' | 'drill' | 'light' | 'gem' | 'hp' | 'chest' | 'attack' | 'sell' | 'o2';
export interface Relic { name: string; lore: string; bonus: string; k: BonusKey; v: number }
export const RELICS: Relic[] = [
  { name: "Captain's Compass", lore: 'The needle always points down.', bonus: 'Swim 6% faster', k: 'speed', v: .06 },
  { name: 'Coral Mask', lore: 'Grown, not carved.', bonus: 'Take 8% less damage', k: 'armor', v: .08 },
  { name: 'Conch Horn', lore: 'Blow it, and the bubbles answer.', bonus: 'O₂ bubbles +50%', k: 'bubble', v: .5 },
  { name: "Ship's Wheel", lore: 'Still turning against an old storm.', bonus: 'Cargo capacity +3', k: 'cargo', v: 3 },
  { name: "Ship's Bell", lore: 'It rang once before she sank.', bonus: 'Fever lasts 2 seconds longer', k: 'fever', v: 2 },
  { name: 'Message in a Bottle', lore: 'It reads: "dig no deeper".', bonus: 'Job rewards +25%', k: 'contract', v: .25 },
  { name: 'Tuning Fork', lore: 'The whole cave sings along.', bonus: 'Drill power +8%', k: 'drill', v: .08 },
  { name: 'Geode Lantern', lore: 'It burns without ever being filled.', bonus: 'Light range +15%', k: 'light', v: .15 },
  { name: 'Twin Prism', lore: 'Two crystals, one shadow.', bonus: 'Gem prices +15%', k: 'gem', v: .15 },
  { name: "Vulcan's Hammer", lore: 'The handle is still warm.', bonus: 'Drill power +10%', k: 'drill', v: .1 },
  { name: 'Dragon Egg', lore: 'Sometimes it ticks.', bonus: 'Hull +15%', k: 'hp', v: .15 },
  { name: 'Obsidian Key', lore: 'Fits every chest.', bonus: 'Chest contents +50%', k: 'chest', v: .5 },
  { name: "Guardian's Trident", lore: 'Sea creatures know it on sight.', bonus: 'Drill hurts creatures twice as much', k: 'attack', v: 1 },
  { name: 'Crown of the Trench King', lore: 'The king was never found.', bonus: 'All sale prices +10%', k: 'sell', v: .1 },
  { name: 'Eternal Hourglass', lore: 'Its sand falls upward.', bonus: 'O₂ capacity +15%', k: 'o2', v: .15 },
];

export type Beh = 'drift' | 'patrol' | 'hunt' | 'worm';
export interface CreatureDef { key: string; name: string; hp: number; dmg: number; spd: number; beh: Beh; zones: number[]; coin: number; night?: boolean }
export const CREATURES: CreatureDef[] = [
  { key: 'jelly', name: 'Jellyfish', hp: .5, dmg: 9, spd: .9, beh: 'drift', zones: [0, 0, 2], coin: 8 },
  { key: 'fish', name: 'Razorfish', hp: .7, dmg: 13, spd: 2.1, beh: 'patrol', zones: [0, 1], coin: 14 },
  { key: 'eel', name: 'Electric Eel', hp: .8, dmg: 15, spd: 2.3, beh: 'hunt', zones: [1, 4], coin: 20 },
  { key: 'crab', name: 'Crystal Crab', hp: 1.6, dmg: 17, spd: 1.2, beh: 'patrol', zones: [2, 2, 3], coin: 26 },
  { key: 'worm', name: 'Ember Worm', hp: 1.5, dmg: 20, spd: 1.25, beh: 'worm', zones: [3, 3], coin: 34 },
  { key: 'angler', name: 'Anglerfish', hp: 1.4, dmg: 24, spd: 2.6, beh: 'hunt', zones: [4, 4], coin: 40 },
  { key: 'squid', name: 'Ink Phantom', hp: .9, dmg: 11, spd: 2.2, beh: 'hunt', zones: [0, 1, 1, 2, 2, 3, 4], coin: 30, night: true },
];
/** Pemburu besar, muncul sekali tiap malam. */
export const BOSS: CreatureDef = { key: 'maw', name: 'Nightmaw', hp: 4.2, dmg: 22, spd: 2.1, beh: 'worm', zones: [], coin: 170, night: true };
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // atas, kanan, bawah, kiri
