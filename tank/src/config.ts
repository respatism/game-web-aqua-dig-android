// Semua angka keseimbangan ada di sini. Satuan jarak = unit dunia, waktu = detik.
import type { Pair } from './i18n';

export const AREA = 420000;      // luas tangki tetap, sehingga potret dan lanskap sama adilnya
export const MAX_FISH = 24;
export const PELLET_COST = 5;

/* ---------- Koin ---------- */
export const COINS = [
  { name: ['Koin perak', 'Silver coin'] as Pair, v: 15, c: '#dfe8ee', d: '#8fa3b0' },
  { name: ['Koin emas', 'Gold coin'] as Pair, v: 40, c: '#ffd23f', d: '#c98512' },
  { name: ['Berlian', 'Diamond'] as Pair, v: 120, c: '#7fe9ff', d: '#2b8fc4' },
  { name: ['Mutiara', 'Pearl'] as Pair, v: 250, c: '#ffeef4', d: '#d79ab8' },
  { name: ['Kristal', 'Crystal'] as Pair, v: 600, c: '#d08bff', d: '#7a36c9' },
];

/* ---------- Ikan ---------- */
export type Sp = 'gupi' | 'pufo' | 'fang' | 'angel' | 'ray';
export interface Species { name: Pair; info: Pair; cost: number; hp: number[]; size: number[]; grow: number[]; drop: number[]; every: number; speed: number; hunger: number; meat?: boolean; lvl: number }
export const STAGES: Pair[] = [['Kecil', 'Small'], ['Dewasa', 'Adult'], ['Raksasa', 'Giant'], ['Emperor', 'Emperor']];
export const SPECIES: Record<Sp, Species> = {
  gupi: { name: ['Gupi', 'Guppy'], info: ['Pemakan pelet. Murah dan cepat besar.', 'Eats pellets. Cheap and grows fast.'], cost: 100, hp: [45, 70, 110, 160], size: [17, 25, 33, 41], grow: [3, 9, 24], drop: [-1, 0, 1, 2], every: 8, speed: 62, hunger: 2.5, lvl: 1 },
  pufo: { name: ['Pufo', 'Puffer'], info: ['Mengembang saat alien dekat dan melukainya.', 'Puffs up near aliens and hurts them.'], cost: 400, hp: [70, 120, 190, 280], size: [18, 26, 34, 42], grow: [4, 11, 26], drop: [-1, 1, 1, 2], every: 8.5, speed: 48, hunger: 2.3, lvl: 2 },
  fang: { name: ['Fang', 'Fang'], info: ['Karnivora: memangsa gupi kecil, bukan pelet.', 'Carnivore: hunts small guppies, not pellets.'], cost: 1200, hp: [110, 170, 240, 340], size: [23, 32, 41, 49], grow: [1, 4, 11], drop: [-1, 2, 2, 3], every: 9, speed: 80, hunger: 1.25, meat: true, lvl: 3 },
  angel: { name: ['Angel', 'Angelfish'], info: ['Anggun dan lapar. Menjatuhkan mutiara.', 'Graceful and hungry. Drops pearls.'], cost: 2800, hp: [70, 120, 170, 240], size: [20, 29, 37, 45], grow: [5, 14, 32], drop: [-1, 2, 3, 3], every: 11, speed: 50, hunger: 2.7, lvl: 5 },
  ray: { name: ['Pari Kaca', 'Glass Ray'], info: ['Termahal. Raksasanya menjatuhkan kristal.', 'The priciest. Giants drop crystals.'], cost: 7500, hp: [120, 190, 280, 400], size: [25, 35, 45, 54], grow: [6, 17, 38], drop: [-1, 3, 4, 4], every: 13, speed: 55, hunger: 2.6, lvl: 7 },
};
export const SP = Object.keys(SPECIES) as Sp[];

/** Varian warna. w = bobot acak saat mutasi (kecil = langka). Kosmetik saja. */
export const MORPHS: { name: Pair; w: number; b?: string; f?: string; a?: string; p: '' | 'stripe' | 'spot' | 'koi' | 'star' | 'neon' | 'scale' }[] = [
  { name: ['Klasik', 'Classic'], w: 0, p: '' },
  { name: ['Karang', 'Coral'], w: 30, b: '#ff7d6b', f: '#ffc2a1', a: '#fff1df', p: 'stripe' },
  { name: ['Mint', 'Mint'], w: 26, b: '#5fe0b0', f: '#c9ffe0', a: '#12806f', p: 'spot' },
  { name: ['Koi', 'Koi'], w: 18, b: '#fff6ea', f: '#ffe3d0', a: '#f0492e', p: 'koi' },
  { name: ['Nila', 'Indigo'], w: 14, b: '#5866e8', f: '#a9b8ff', a: '#ffd23f', p: 'stripe' },
  { name: ['Emas', 'Gilded'], w: 7, b: '#ffc93c', f: '#fff0a8', a: '#d98a0b', p: 'scale' },
  { name: ['Galaksi', 'Galaxy'], w: 4, b: '#2b2566', f: '#8b5cf0', a: '#ffffff', p: 'star' },
  { name: ['Neon', 'Neon'], w: 2, b: '#12303b', f: '#25f5c8', a: '#ff4fa3', p: 'neon' },
];

/* ---------- Upgrade ---------- */
export type Gear = 'foodQ' | 'foodN' | 'drone' | 'laser' | 'magnet' | 'refiner';
export const GEAR: Record<Gear, { name: Pair; info: Pair[]; cost: number[]; lvl: number }> = {
  foodQ: { name: ['Mutu pelet', 'Pellet quality'], cost: [200, 700, 2500, 8000], lvl: 1, info: [['Pelet lebih bergizi: ikan tumbuh lebih cepat.', 'Richer pellets: fish grow faster.']] },
  foodN: { name: ['Jumlah pelet', 'Pellet count'], cost: [150, 450, 1400], lvl: 1, info: [['Lebih banyak pelet sekaligus di air.', 'More pellets in the water at once.']] },
  drone: { name: ['Drone pakan', 'Feeder drone'], cost: [800, 2500, 7000], lvl: 2, info: [['Memberi makan ikan terlapar. Ketuk drone untuk Feeding Burst.', 'Feeds the hungriest fish. Tap it for a Feeding Burst.']] },
  laser: { name: ['Laser', 'Laser'], cost: [250, 900, 2800, 8000, 18000], lvl: 1, info: [['Daya tembak naik. Tingkat 2 memilih bentuk senjata.', 'More power. Level 2 picks a weapon form.']] },
  magnet: { name: ['Magnet Pulse', 'Magnet Pulse'], cost: [600, 1800, 5000], lvl: 2, info: [['Gambar lingkaran di air untuk menarik koin.', 'Draw a circle in the water to pull coins.']] },
  refiner: { name: ['Coin Refiner', 'Coin Refiner'], cost: [1000, 3500, 9000], lvl: 3, info: [['Koin kecil bisa naik kelas saat jatuh.', 'Small coins may upgrade while falling.']] },
};
export const GEARS = Object.keys(GEAR) as Gear[];
export const FOOD = [ // nutrisi, tumbuh, peluang koin naik kelas
  { nut: 52, grow: 1, luck: 0, c: '#d98a4a' }, { nut: 60, grow: 1.5, luck: .05, c: '#ff8f5a' }, { nut: 68, grow: 2.1, luck: .1, c: '#8fe36b' }, { nut: 76, grow: 2.8, luck: .16, c: '#6bd8ff' }, { nut: 86, grow: 3.6, luck: .24, c: '#ff8bd8' },
];
export const PELLETS = [3, 5, 8, 12];
export const LASER = [6, 10, 15, 23, 34, 50];
export const DRONE = [0, 4.4, 3.1, 2]; // jeda pelet otomatis
export const MAGNET = [{ r: 0, cd: 0 }, { r: 190, cd: 12 }, { r: 270, cd: 9 }, { r: 380, cd: 7 }];
export const REFINE = [0, .14, .24, .36];

export type Form = 'twin' | 'chain' | 'rail';
export const FORMS: Record<Form, { name: Pair; info: Pair; c: string }> = {
  twin: { name: ['Twin Beam', 'Twin Beam'], info: ['Dua sinar. Yang kedua sering mencari titik lemah.', 'Two beams. The second often seeks the weak point.'], c: '#ff7a5c' },
  chain: { name: ['Chain Lightning', 'Chain Lightning'], info: ['Melompat ke 3 alien lain. Ampuh melawan kawanan.', 'Jumps to 3 more aliens. Great against swarms.'], c: '#7de8ff' },
  rail: { name: ['Charged Rail', 'Charged Rail'], info: ['Tahan di dekat alien, bidik, lepas. Menembus, crit x3.', 'Hold near an alien, aim, release. Pierces, x3 crit.'], c: '#ffe14d' },
};
export type Glass = 'prism' | 'thermal' | 'aegis';
export const GLASS: Record<Glass, { name: Pair; info: Pair; c: string }> = {
  prism: { name: ['Kaca Prisma', 'Prism Glass'], info: ['Cahaya membias pelangi. Nilai koin +12%.', 'Light splits into rainbows. Coins +12%.'], c: '#ff9bd2' },
  thermal: { name: ['Kaca Termal', 'Thermal Glass'], info: ['Air hangat. Ikan tumbuh +20%.', 'Warm water. Fish grow +20%.'], c: '#ffae5c' },
  aegis: { name: ['Kaca Aegis', 'Aegis Glass'], info: ['Kisi pelindung. Ancaman -20%, luka ikan -25%.', 'Shield lattice. Threat -20%, fish damage -25%.'], c: '#7de8ff' },
};
export const GLASS_LVL = 4, GLASS_COST = 1500, GLASS_SWAP = 500, BREED_LVL = 2;

export type Mod = 'bio' | 'coin' | 'over' | 'midas' | 'clock' | 'scale' | 'royal' | 'salvage';
export const MODS: { need: number; pick: [Mod, Mod] }[] = [
  { need: 800, pick: ['bio', 'coin'] }, { need: 4000, pick: ['over', 'midas'] }, { need: 14000, pick: ['clock', 'scale'] }, { need: 45000, pick: ['royal', 'salvage'] },
];
export const MOD: Record<Mod, { name: Pair; info: Pair; c: string }> = {
  bio: { name: ['Bio-Growth', 'Bio-Growth'], info: ['Tumbuh +30%, lapar 10% lebih lambat.', 'Growth +30%, hunger 10% slower.'], c: '#79db6a' },
  coin: { name: ['Coin-Yield', 'Coin-Yield'], info: ['Semua koin bernilai +20%.', 'All coins worth +20%.'], c: '#ffd23f' },
  over: { name: ['Pesta Pakan', 'Overfeed'], info: ['Ikan berkilau menjatuhkan koin 30% lebih cepat.', 'Sparkling fish drop coins 30% faster.'], c: '#ff9b5c' },
  midas: { name: ['Usapan Midas', 'Midas Sweep'], info: ['Bonus rantai swipe dua kali lipat, maks x3.', 'Swipe chain bonus doubled, up to x3.'], c: '#ffe14d' },
  clock: { name: ['Overclock', 'Overclock'], info: ['20% tembakan jadi crit. Rail terisi lebih cepat.', '20% of shots crit. Rail charges faster.'], c: '#ff6b6b' },
  scale: { name: ['Sisik Reaktif', 'Reactive Scales'], info: ['Ikan yang digigit menyetrum alien. Luka -30%.', 'Bitten fish shock the alien. Damage -30%.'], c: '#7de8ff' },
  royal: { name: ['Garis Raja', 'Royal Line'], info: ['Ikan jadi Emperor 35% lebih cepat.', 'Fish become Emperors 35% sooner.'], c: '#d08bff' },
  salvage: { name: ['Rongsok Alien', 'Alien Salvage'], info: ['Hadiah alien x2,5. HP boss -15%.', 'Alien loot x2.5. Boss HP -15%.'], c: '#9dff5c' },
};

/* ---------- Pet ---------- */
export type PetId = 'snail' | 'crab' | 'jelly' | 'octo' | 'shark' | 'clam' | 'horse' | 'whale';
export type Role = 'collect' | 'buff' | 'combat';
export const ROLES: Record<Role, { name: Pair; c: string }> = {
  collect: { name: ['Pengumpul', 'Collector'], c: '#ffd23f' }, buff: { name: ['Penyokong', 'Buffer'], c: '#7ee8b0' }, combat: { name: ['Petarung', 'Combat'], c: '#ff7a6b' },
};
export const PETS: Record<PetId, { name: Pair; role: Role; info: Pair; tap: Pair; cd: number; r: number }> = {
  snail: { name: ['Slurp si Siput', 'Slurp the Snail'], role: 'collect', info: ['Menyapu koin di dasar.', 'Sweeps coins off the floor.'], tap: ['Lari kencang 6 detik', 'Sprint for 6 seconds'], cd: 14, r: 24 },
  crab: { name: ['Kepiting Magnet', 'Magnet Crab'], role: 'collect', info: ['Memungut koin yang dilewatinya.', 'Grabs coins it walks over.'], tap: ['Shockwave penyedot koin', 'Coin-pulling shockwave'], cd: 15, r: 26 },
  jelly: { name: ['Ubur-Ubur Lentera', 'Lantern Jelly'], role: 'buff', info: ['Ikan di sekitarnya tumbuh dan diberi perisai.', 'Nearby fish grow and gain shields.'], tap: ['Perisai untuk semua ikan', 'Shield every fish'], cd: 20, r: 28 },
  octo: { name: ['Gurita Tinta', 'Ink Octopus'], role: 'combat', info: ['Menembakkan tinta: alien buta dan lambat.', 'Fires ink: aliens go blind and slow.'], tap: ['Semburan tinta ke semua alien', 'Ink every alien'], cd: 13, r: 28 },
  shark: { name: ['Hiu Mini', 'Mini Shark'], role: 'combat', info: ['Menggigit alien. Butuh camilan agar tidak ngambek.', 'Bites aliens. Needs snacks or it sulks.'], tap: ['Camilan $20, atau terjangan', 'Snack for $20, or a frenzy'], cd: 12, r: 30 },
  clam: { name: ['Kerang Nacre', 'Nacre the Clam'], role: 'collect', info: ['Menumbuhkan mutiara.', 'Grows pearls.'], tap: ['Ambil mutiara saat terbuka', 'Take the pearl when open'], cd: 26, r: 30 },
  horse: { name: ['Kuda Laut Medik', 'Medic Seahorse'], role: 'buff', info: ['Menjatuhkan pelet gratis untuk ikan lapar.', 'Drops free pellets for hungry fish.'], tap: ['Sembuhkan semua ikan', 'Heal every fish'], cd: 20, r: 26 },
  whale: { name: ['Bloop si Paus', 'Bloop the Whale'], role: 'combat', info: ['Ancaman naik 20% lebih lambat.', 'Threat builds 20% slower.'], tap: ['Sonar: semua alien pingsan', 'Sonar: stun every alien'], cd: 24, r: 40 },
};
export const PET = Object.keys(PETS) as PetId[];
export const PET_SLOTS = 3;
export type Perk = 'tidy' | 'guard' | 'hunt' | 'harmony';
export const PERKS: Record<Perk, { name: Pair; info: Pair; need: Role[] }> = {
  tidy: { name: ['Panen Rapi', 'Tidy Harvest'], info: ['Pengumpul + Penyokong: koin +15%', 'Collector + Buffer: coins +15%'], need: ['collect', 'buff'] },
  guard: { name: ['Barisan Penjaga', 'Guard Line'], info: ['Penyokong + Petarung: luka ikan -25%', 'Buffer + Combat: fish damage -25%'], need: ['buff', 'combat'] },
  hunt: { name: ['Pemburu Hadiah', 'Bounty Hunters'], info: ['Pengumpul + Petarung: hadiah alien +50%', 'Collector + Combat: alien loot +50%'], need: ['collect', 'combat'] },
  harmony: { name: ['Harmoni', 'Harmony'], info: ['Ketiga peran: Synergy terisi 2x', 'All three roles: Synergy fills 2x'], need: ['collect', 'buff', 'combat'] },
};
export const PERK = Object.keys(PERKS) as Perk[];

/* ---------- Alien ---------- */
export type Al = 'gulp' | 'pod' | 'leech' | 'mirror' | 'mini' | 'maw' | 'hive' | 'lord' | 'prism' | 'void';
export const ALIENS: Record<Al, { name: Pair; hint: Pair; hp: number; r: number; speed: number; bite: number; look: 'gulp' | 'pod' | 'leech' | 'mirror' | 'mini'; boss?: boolean; c: string; d: string }> = {
  gulp: { name: ['Gulp', 'Gulp'], hint: ['Inti lemah ada di punggungnya.', 'Its weak core is on its back.'], hp: 150, r: 44, speed: 66, bite: 26, look: 'gulp', c: '#b46bff', d: '#4a1f8a' },
  pod: { name: ['Swarm Pod', 'Swarm Pod'], hint: ['Pecah jadi bola kecil. Siapkan tembakan cepat.', 'Bursts into small balls. Shoot fast.'], hp: 130, r: 42, speed: 42, bite: 16, look: 'pod', c: '#ff9b4a', d: '#96340f' },
  leech: { name: ['Leech', 'Leech'], hint: ['Menyedot koin. Kalahkan agar koin kembali.', 'Sucks up coins. Beat it to get them back.'], hp: 140, r: 38, speed: 82, bite: 0, look: 'leech', c: '#ff6b8f', d: '#8a1740' },
  mirror: { name: ['Mirror Shell', 'Mirror Shell'], hint: ['Cangkang depan memantulkan laser. Tembak punggungnya!', 'The front shell reflects lasers. Shoot its back!'], hp: 170, r: 46, speed: 52, bite: 28, look: 'mirror', c: '#ff8fc0', d: '#7b2b5c' },
  mini: { name: ['Bola kecil', 'Podling'], hint: ['', ''], hp: 20, r: 17, speed: 105, bite: 9, look: 'mini', c: '#ffc04a', d: '#a34a10' },
  maw: { name: ['Maw si Penerjang', 'Maw the Charger'], hint: ['Setelah menerjang ia pusing: tembak mulutnya!', 'It is dizzy after a charge: shoot its mouth!'], hp: 900, r: 82, speed: 50, bite: 38, look: 'gulp', boss: true, c: '#e0508f', d: '#5c1244' },
  hive: { name: ['Ratu Sarang', 'Hive Queen'], hint: ['Intinya terbuka setelah melahirkan kawanan.', 'Its core opens after it spawns a swarm.'], hp: 850, r: 80, speed: 30, bite: 24, look: 'pod', boss: true, c: '#ffb13c', d: '#8a3208' },
  lord: { name: ['Raja Leech', 'Leech Lord'], hint: ['Koin menyembuhkannya. Rebut koin lebih dulu!', 'Coins heal it. Grab them first!'], hp: 900, r: 74, speed: 58, bite: 24, look: 'leech', boss: true, c: '#ff5c5c', d: '#7a0f2a' },
  prism: { name: ['Kaisar Cermin', 'Mirror Kaiser'], hint: ['Hanya punggungnya yang bisa ditembus.', 'Only its back can be pierced.'], hp: 800, r: 84, speed: 44, bite: 34, look: 'mirror', boss: true, c: '#7fd0ff', d: '#1f4a8a' },
  void: { name: ['Emperor Hampa', 'Void Emperor'], hint: ['Menerjang dan memanggil kawanan. Tembak saat pusing!', 'Charges and calls swarms. Strike while dizzy!'], hp: 1000, r: 92, speed: 52, bite: 40, look: 'gulp', boss: true, c: '#5c5cff', d: '#0c0c3a' },
};

/* ---------- Level ---------- */
export type Theme = 'lagoon' | 'kelp' | 'dusk' | 'abyss';
export const LEVELS: { name: Pair; theme: Theme; egg: number; boss: Al; pet: PetId; pool: Al[] }[] = [
  { name: ['Laguna Pagi', 'Morning Lagoon'], theme: 'lagoon', egg: 450, boss: 'maw', pet: 'snail', pool: ['gulp'] },
  { name: ['Karang Dangkal', 'Shallow Reef'], theme: 'lagoon', egg: 1300, boss: 'hive', pet: 'crab', pool: ['gulp', 'pod'] },
  { name: ['Hutan Kelp', 'Kelp Forest'], theme: 'kelp', egg: 3000, boss: 'lord', pet: 'jelly', pool: ['gulp', 'pod', 'leech'] },
  { name: ['Kebun Alga', 'Algae Garden'], theme: 'kelp', egg: 6000, boss: 'prism', pet: 'octo', pool: ['pod', 'leech', 'mirror'] },
  { name: ['Teluk Senja', 'Dusk Bay'], theme: 'dusk', egg: 11000, boss: 'maw', pet: 'shark', pool: ['gulp', 'leech', 'mirror', 'pod'] },
  { name: ['Istana Karam', 'Sunken Palace'], theme: 'dusk', egg: 18000, boss: 'hive', pet: 'clam', pool: ['gulp', 'pod', 'leech', 'mirror'] },
  { name: ['Palung Kaca', 'Glass Trench'], theme: 'abyss', egg: 29000, boss: 'prism', pet: 'horse', pool: ['gulp', 'pod', 'leech', 'mirror'] },
  { name: ['Mulut Kehampaan', 'Mouth of the Void'], theme: 'abyss', egg: 45000, boss: 'void', pet: 'whale', pool: ['gulp', 'pod', 'leech', 'mirror'] },
];

/* ---------- Cuaca tangki ---------- */
export type Ev = 'current' | 'surge' | 'storm';
export const EVENTS: Record<Ev, { name: Pair; info: Pair; t: number; c: string }> = {
  current: { name: ['Current Shift', 'Current Shift'], info: ['Arus mendorong koin ke satu sisi.', 'The current pushes coins to one side.'], t: 15, c: '#7de8ff' },
  surge: { name: ['Bioluminescent Surge', 'Bioluminescent Surge'], info: ['Nilai koin x1,5!', 'Coins are worth x1.5!'], t: 16, c: '#7dffb8' },
  storm: { name: ['Bubble Storm', 'Bubble Storm'], info: ['Pecahkan gelembung untuk buff.', 'Pop bubbles for buffs.'], t: 14, c: '#ffd0ee' },
};
export type Buff = 'cash' | 'frenzy' | 'over' | 'shield';
export const BUFFS: Record<Buff, { name: Pair; c: string }> = {
  cash: { name: ['Hujan koin', 'Coin rain'], c: '#ffd23f' }, frenzy: { name: ['Pakan gratis 10 dtk', 'Free food 10s'], c: '#ff9b5c' },
  over: { name: ['Laser x2 15 dtk', 'Laser x2 15s'], c: '#ff6b6b' }, shield: { name: ['Perisai semua ikan', 'Shields for all fish'], c: '#7de8ff' },
};
