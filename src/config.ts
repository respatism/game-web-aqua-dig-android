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
  { name: 'Tide Amber', val: 20, col: '#ffb52e', shape: 'amber', cat: 'laut' }, // datang bersama Pasang Emas, nilainya juga mengikuti kedalaman terbaik
];
export const MOON = 15;
export const TIDE = 16;
/** Pasang Emas: tiap pagi satu zona yang sudah dilewati mendapat ambar baru, hanya untuk hari itu. */
export const TIDE_VAL = [20, 70, 230, 620, 1700], TIDE_N = 12;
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
export const T_SPEED = [4, 4.5, 5, 5.6, 6.2, 7];
/** Pilihan pemain: santai, normal, cepat. Napas dan makhluk ikut melambat di mode santai supaya tetap adil. */
export const PACE = [.8, 1, 1.35];
/** Bonus mesin, kapal, dan modul saling mengali; di atas 6 petak/detik hasilnya diredam agar kapal tetap mudah diarahkan. */
export const calmSpeed = (v: number) => v > 6 ? 6 + (v - 6) * .4 : v;
/** Kabut air: di perairan dangkal warnanya biru toska terang, baru makin ke bawah menjadi gelap.
 *  Seberapa banyak cahaya matahari yang hilang di `d` petak di bawah dasar pantai (0 jernih, 1 gelap total): memudar pelan sampai dasar palung. */
const SUN = [[-6, 0], [0, .2], [12, .32], [30, .43], [60, .54], [90, .64], [120, .73], [180, .84], [240, .92], [300, .955]];
export const gloom = (d: number) => { if (d <= -6) return 0; for (let i = 1; i < SUN.length; i++) if (d < SUN[i][0]) { const [a, u] = SUN[i - 1], [b, v] = SUN[i]; return u + (v - u) * (d - a) / (b - a); } return .955; };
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
/** Perompak: kekuatannya mengikuti kapal pemain, jadi tetap seru di perairan dangkal. */
export const RAIDER: CreatureDef = { key: 'raider', name: 'Raider', hp: 1, dmg: 12, spd: 2.2, beh: 'hunt', zones: [], coin: 20 };

// ---------- Acara perairan dangkal ----------
export type EventId = 'wreck' | 'whale' | 'raid';
export interface SeaEvent { id: EventId; name: string; hint: string; col: string; n: number } // n: jumlah langkah sampai selesai
export const EVENTS: SeaEvent[] = [
  { id: 'wreck', name: 'Drifting Wreck', hint: 'Stay beside it to haul out the amber before it sinks.', col: '#ffcf7a', n: 8 },
  { id: 'whale', name: 'Whale Song', hint: 'A pod is passing near the surface. Swim along with it.', col: '#a5e8ff', n: 10 },
  { id: 'raid', name: 'Raiders', hint: 'Three thieves are hiding loot in the shallows. Drill them.', col: '#ff8d7a', n: 3 },
];
export const EVENT_TIME = 110, EVENT_PAY = [80, 350, 1200, 4000, 12000]; // detik bermain; hadiah menurut kedalaman terbaik

// ---------- Bahan ----------
/** Bahan `i` hanya ada di zona `i`. Sedikit saja yang diperlukan, dan sebagian besar terkumpul sambil lewat. */
export interface Mat { name: string; col: string }
export const MATS: Mat[] = [{ name: 'Living Coral', col: '#ff6f7d' }, { name: 'Old Brass', col: '#e0a83c' }, { name: 'Singing Crystal', col: '#62dcff' }];
export const MAT_MAX = 9, MAT_CHEST = .4, MAT_AMBER = .12;
export const MARK_MATS = [[1, 1, 0], [2, 1, 1]];
/** Modul tingkat 3 butuh satu bahan. */
export const modMats = (m: Mod, rank: number) => MATS.map((_, i) => rank === 2 && MODS.indexOf(m) % 3 === i ? 1 : 0);
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // atas, kanan, bawah, kiri

// ---------- Pencapaian yang membuka kapal dan modul ----------
export type GoalKey = 'depth' | 'relic' | 'job' | 'boss' | 'alpha' | 'kill' | 'fever' | 'heart' | 'sell' | 'up' | 'station' | 'fleet' | 'mod' | 'mark';
export interface Goal { k: GoalKey; n: number }

// ---------- Kapal ----------
export type ShipId = 'goldfin' | 'narwhal' | 'hermit' | 'manta' | 'lantern' | 'octo';
export interface Ship {
  id: ShipId; name: string; role: string; col: string; tease: string; weak: string;
  power: number; speed: number; hp: number; cap: number; o2: number; light: number; // pengali terhadap Goldfin
  skill: string; does: string; cd: number; marks: [string, string]; need?: Goal; cost: number;
}
export const SHIPS: Ship[] = [
  { id: 'goldfin', name: 'Goldfin', role: 'All-rounder', col: '#ffc933', tease: '', weak: 'No weakness, no speciality.', power: 1, speed: 1, hp: 1, cap: 1, o2: 1, light: 1, skill: 'Second Breath', does: 'Adds 15 seconds of oxygen at once. One use per dive.', cd: 1, marks: ['Second Breath works twice per dive.', 'Three uses per dive, and each repairs 30% hull.'], cost: 0 },
  { id: 'narwhal', name: 'Narwhal', role: 'Breaker', col: '#58aee6', tease: 'Divers keep finding perfectly straight tunnels. Nobody dug them.', weak: 'Thin hull.', power: 1.2, speed: 1.1, hp: .75, cap: .9, o2: .9, light: 1, skill: 'Lance Dash', does: 'Shoots 6 blocks straight ahead, through rock and creatures.', cd: 12, marks: ['Dash reaches 9 blocks.', 'Dash reaches 12 blocks and recharges in 8 seconds.'], need: { k: 'depth', n: 80 }, cost: 4000 },
  { id: 'hermit', name: 'Hermit', role: 'Hauler', col: '#e8694a', tease: 'That boulder by the reef has moved again. It has a window.', weak: 'The slowest ship.', power: .9, speed: .8, hp: 1.5, cap: 1.5, o2: 1, light: 1, skill: 'Shell Up', does: 'Nothing can hurt you for 4 seconds, not even falling rocks.', cd: 25, marks: ['The shell holds for 6 seconds.', 'The shell holds for 8 seconds and wounds anything that touches it.'], need: { k: 'job', n: 8 }, cost: 12000 },
  { id: 'manta', name: 'Manta', role: 'Runner', col: '#6b62e0', tease: 'A wide shadow, then nothing. The sonar was too slow.', weak: 'Small cargo hold.', power: .9, speed: 1.3, hp: .85, cap: .7, o2: 1.1, light: 1, skill: 'Slipstream', does: 'Twice the speed for 5 seconds. Currents and creatures lose their grip on you.', cd: 18, marks: ['Slipstream lasts 7 seconds.', 'Slipstream lasts 9 seconds and uses no oxygen.'], need: { k: 'depth', n: 240 }, cost: 20000 },
  { id: 'lantern', name: 'Lantern', role: 'Night explorer', col: '#8b3f86', tease: 'One light in the dark that the Nightmaw refuses to follow.', weak: 'Its lamp eats oxygen.', power: 1, speed: .95, hp: .9, cap: 1, o2: .85, light: 1.4, skill: 'Flare', does: 'Lights up the whole screen for 8 seconds, shows treasure and stuns creatures for 3.', cd: 30, marks: ['Creatures stay stunned for 5 seconds.', 'The flare also burns every creature it reaches.'], need: { k: 'boss', n: 3 }, cost: 0 },
  { id: 'octo', name: 'Octo', role: 'Collector', col: '#ef5a86', tease: 'Museum guards report tiny suction marks on every display case.', weak: 'The weakest drill.', power: .8, speed: .95, hp: 1, cap: 1.2, o2: .95, light: 1, skill: 'Grab', does: 'Pulls all treasure within 4 blocks into your hold, even out of solid rock.', cd: 20, marks: ['Reaches 5 blocks.', 'Reaches 7 blocks and opens chests too.'], need: { k: 'relic', n: 8 }, cost: 0 },
];
export const shipOf = (id: ShipId) => SHIPS.find(s => s.id === id)!;
export const INHERIT = 3, CATCH_UP = .4; // kapal baru mulai 3 level di bawah armada; mengejar level armada diskon 40%
export const MARK_COST = [15000, 90000], MARK_DEPTH = [200, 400]; // syarat Mark II dan III

// ---------- Modul Lab ----------
export type ModId = 'echo' | 'ram' | 'gill' | 'patch' | 'clock' | 'idol' | 'turbo' | 'eyes' | 'thermal' | 'hunter' | 'storm' | 'midas' | 'press' | 'abyss' | 'phoenix';
export interface Mod { id: ModId; name: string; desc: string; v: [number, number, number]; col: string; need: Goal; cost: number }
/** `desc` memakai {0} untuk nilai tingkat yang sedang ditampilkan. */
export const MODS: Mod[] = [
  { id: 'echo', name: 'Echo Drill', desc: 'Digging up treasure also frees {0} matching pieces touching it.', v: [2, 4, 7], col: '#ff8f70', need: { k: 'depth', n: 40 }, cost: 600 },
  { id: 'ram', name: 'Ram Plating', desc: 'Your drill hurts creatures {0}% more.', v: [40, 80, 150], col: '#d9543c', need: { k: 'kill', n: 25 }, cost: 1000 },
  { id: 'gill', name: 'Gill Filter', desc: 'Every treasure returns {0} seconds of oxygen.', v: [.5, 1, 1.5], col: '#17a3bd', need: { k: 'depth', n: 100 }, cost: 1200 },
  { id: 'patch', name: 'Auto Patch', desc: 'After 5 safe seconds, repairs {0}% hull per second.', v: [1, 2, 4], col: '#17a57c', need: { k: 'depth', n: 160 }, cost: 2500 },
  { id: 'clock', name: 'Quick Coil', desc: 'Ship skills recharge {0}% faster.', v: [15, 30, 45], col: '#f0862b', need: { k: 'fever', n: 10 }, cost: 3000 },
  { id: 'idol', name: 'Lucky Idol', desc: '{0}% chance that treasure counts double.', v: [8, 16, 25], col: '#5fae3a', need: { k: 'relic', n: 5 }, cost: 4000 },
  { id: 'turbo', name: 'Twin Turbo', desc: 'Swim {0}% faster.', v: [8, 16, 25], col: '#3d7fd9', need: { k: 'depth', n: 200 }, cost: 5000 },
  { id: 'eyes', name: 'Night Eyes', desc: 'See {0}% farther and earn that much more from creatures at night.', v: [20, 40, 70], col: '#4a4f9c', need: { k: 'boss', n: 1 }, cost: 5000 },
  { id: 'hunter', name: 'Trophy Rack', desc: 'Every defeated creature gives {0} seconds of oxygen.', v: [2, 4, 7], col: '#a5562e', need: { k: 'alpha', n: 5 }, cost: 8000 },
  { id: 'thermal', name: 'Thermal Skin', desc: 'Magma and geysers do {0}% less damage.', v: [40, 70, 100], col: '#c93a24', need: { k: 'depth', n: 280 }, cost: 9000 },
  { id: 'storm', name: 'Storm Coil', desc: 'Every 12 blocks, lightning strikes {0} nearby targets.', v: [1, 2, 4], col: '#7a52d6', need: { k: 'depth', n: 340 }, cost: 14000 },
  { id: 'midas', name: 'Midas Cell', desc: 'All treasure sells for {0}% more.', v: [10, 20, 35], col: '#d99a13', need: { k: 'job', n: 20 }, cost: 20000 },
  { id: 'press', name: 'Cargo Press', desc: 'Cargo hold is {0}% larger.', v: [20, 40, 60], col: '#8a6238', need: { k: 'depth', n: 440 }, cost: 26000 },
  { id: 'abyss', name: 'Abyss Core', desc: 'Drill power +{0}%.', v: [20, 40, 70], col: '#0f7f8c', need: { k: 'depth', n: 540 }, cost: 40000 },
  { id: 'phoenix', name: 'Phoenix Cell', desc: 'Once per dive, you come back from destruction with {0}% hull.', v: [30, 60, 100], col: '#e0457b', need: { k: 'heart', n: 1 }, cost: 60000 },
];
export const modOf = (id: ModId) => MODS.find(m => m.id === id)!;
export const RANK_COST = [1, 3, 8];           // pengali biaya tingkat 1 sampai 3
export const SLOT_AT: Goal[] = [{ k: 'depth', n: 240 }, { k: 'depth', n: 480 }, { k: 'heart', n: 1 }]; // slot ke-3, 4, 5

// ---------- Misi utama ----------
/** Tiap bab menampilkan semua misinya sekaligus; bab berikutnya terbuka setelah semuanya selesai. `pay` per misi, bonus bab dua kalinya. */
export interface Chapter { name: string; story: string; end: string; pay: number; goals: Goal[] }
export const STORY: Chapter[] = [
  { name: 'First Breath', story: 'An old captain left you a small yellow sub and half a map. The map only says: go down.', end: 'You are ready for deeper water.', pay: 60, goals: [{ k: 'depth', n: 30 }, { k: 'sell', n: 150 }, { k: 'up', n: 3 }, { k: 'job', n: 2 }, { k: 'depth', n: 80 }] },
  { name: 'The Lost Convoy', story: 'Three ships vanished on one calm night. Their wrecks begin just past the reef.', end: 'Every wreck pointed the same way: down.', pay: 350, goals: [{ k: 'station', n: 1 }, { k: 'relic', n: 2 }, { k: 'kill', n: 15 }, { k: 'fleet', n: 2 }, { k: 'up', n: 10 }] },
  { name: 'Crystal Song', story: 'Crystals hum in the dark. Something large hums back at night.', end: 'The song has words now. It is a warning.', pay: 1800, goals: [{ k: 'station', n: 2 }, { k: 'mod', n: 3 }, { k: 'relic', n: 5 }, { k: 'fever', n: 8 }, { k: 'alpha', n: 2 }] },
  { name: 'Fire Below', story: 'The water boils here. Whoever built the city below kept this fire burning on purpose.', end: 'Past the fire, you see lights that are not fish.', pay: 6000, goals: [{ k: 'station', n: 3 }, { k: 'boss', n: 1 }, { k: 'fleet', n: 3 }, { k: 'job', n: 12 }, { k: 'up', n: 20 }] },
  { name: 'The Sleeping City', story: 'Streets, towers, and one great door. Everything points at a single light.', end: 'The door is open. The light is a heartbeat.', pay: 15000, goals: [{ k: 'station', n: 4 }, { k: 'relic', n: 10 }, { k: 'mark', n: 2 }, { k: 'alpha', n: 8 }, { k: 'depth', n: 560 }] },
  { name: 'Heart of the Abyss', story: 'The last line of the map, in the old captain’s hand: it was waiting for you.', end: 'You finished the map. The sea is still bigger than it.', pay: 40000, goals: [{ k: 'heart', n: 1 }, { k: 'up', n: 26 }, { k: 'relic', n: 13 }, { k: 'mod', n: 10 }] },
  { name: 'Legend of the Deep', story: 'No map left to follow. Now the other captains follow you.', end: 'Harbors tell your story. Nothing is left to prove.', pay: 80000, goals: [{ k: 'fleet', n: 6 }, { k: 'relic', n: 15 }, { k: 'mod', n: 15 }, { k: 'mark', n: 3 }, { k: 'kill', n: 400 }, { k: 'heart', n: 2 }] },
];
export const questId = (ch: number, i: number) => `${ch}.${i}`;
