// Semua angka keseimbangan game ada di sini supaya mudah diubah.
export const W = 22;            // lebar dunia (petak)
export const OFF = 6;           // baris air terbuka di atas dasar laut
export const ZONE = 60;         // tinggi tiap bioma (petak)
export const ZONES = 5;
export const H = OFF + ZONE * ZONES + 3;
export const DOCKX = 11;
export const M = 2;             // 1 petak = 2 meter

export const EMPTY = 0, SOFT = 1, MED = 2, HARD = 3, BOULDER = 4, MAGMA = 5, MINE = 6, CHEST = 7,
  RELIC = 8, BUBBLE = 9, VENT = 10, BEDROCK = 11, STATION = 12, HEART = 13, ORE = 20;

export const biomeAt = (y: number) => Math.max(0, Math.min(ZONES - 1, Math.floor((y - OFF) / ZONE)));
export const depthM = (y: number) => Math.max(0, Math.round((y - OFF + 1) * M));
export const isSolid = (t: number) => t !== EMPTY && t !== BUBBLE && t !== STATION;

export interface Biome {
  name: string; hint: string;
  soft: string; med: string; hard: string; back: string; dark: string; accent: string; hardName: string;
}
export const BIOMES: Biome[] = [
  { name: 'Terumbu Dangkal', hint: 'Awas batu jatuh', soft: '#efc678', med: '#e58a5c', hard: '#b5486a', back: '#1b7d8f', dark: '#063c4c', accent: '#ff8f70', hardName: 'karang otak' },
  { name: 'Kuburan Kapal', hint: 'Ranjau tua masih aktif', soft: '#7f9c7c', med: '#a06a3c', hard: '#5c7683', back: '#21504f', dark: '#04211f', accent: '#ffd36b', hardName: 'pelat besi' },
  { name: 'Gua Kristal', hint: 'Geyser menyembur berkala', soft: '#5d74b8', med: '#4a56a0', hard: '#a04fae', back: '#1d2a5c', dark: '#080c2b', accent: '#6ff0ff', hardName: 'geode' },
  { name: 'Palung Magma', hint: 'Cacing bara menembus tanah', soft: '#7a4a48', med: '#5c3a40', hard: '#372b3c', back: '#3b1519', dark: '#170405', accent: '#ff7a2e', hardName: 'obsidian' },
  { name: 'Kota Tenggelam', hint: 'Jangan percaya semua cahaya', soft: '#3f9184', med: '#2f716f', hard: '#c4d6bd', back: '#0d3437', dark: '#010e12', accent: '#b8ffcf', hardName: 'marmer kuno' },
];
export const GRADE = [1, 1.7, 2.8, 4.5, 7];        // kekerasan & bahaya tiap bioma
export const HARD_REQ = [1, 1, 2, 3, 4];           // level bor minimum untuk blok keras

export type Cat = 'laut' | 'logam' | 'permata' | 'artefak';
export interface Ore { name: string; val: number; col: string; shape: string; cat: Cat }
export const ORES: Ore[] = [
  { name: 'Kerang', val: 12, col: '#ffd9c7', shape: 'shell', cat: 'laut' },
  { name: 'Koral Merah', val: 20, col: '#ff4f5e', shape: 'branch', cat: 'laut' },
  { name: 'Mutiara', val: 38, col: '#f6f3ff', shape: 'pearl', cat: 'laut' },
  { name: 'Tembaga', val: 45, col: '#ff9a5a', shape: 'ingot', cat: 'logam' },
  { name: 'Perak', val: 65, col: '#dfeaf2', shape: 'ingot', cat: 'logam' },
  { name: 'Koin Emas', val: 110, col: '#ffd23f', shape: 'coin', cat: 'artefak' },
  { name: 'Ametis', val: 140, col: '#d78bff', shape: 'hex', cat: 'permata' },
  { name: 'Safir', val: 200, col: '#4aa8ff', shape: 'cut', cat: 'permata' },
  { name: 'Aurora', val: 330, col: '#6fffd8', shape: 'star', cat: 'permata' },
  { name: 'Mata Obsidian', val: 420, col: '#c9b8e8', shape: 'eye', cat: 'artefak' },
  { name: 'Rubi Api', val: 560, col: '#ff3b4e', shape: 'hex', cat: 'permata' },
  { name: 'Berlian Bara', val: 900, col: '#ffc48a', shape: 'cut', cat: 'permata' },
  { name: 'Orikalkum', val: 1200, col: '#ffb02e', shape: 'ingot', cat: 'logam' },
  { name: 'Tablet Kuno', val: 1700, col: '#a8f0c0', shape: 'tablet', cat: 'artefak' },
  { name: 'Air Mata Dewa', val: 2800, col: '#8ff4ff', shape: 'tear', cat: 'permata' },
];

export type UpKey = 'drill' | 'oxy' | 'hull' | 'cargo' | 'engine' | 'lamp';
export interface Upgrade { key: UpKey; name: string; tiers: string[]; perks: string[]; cost: number[] }
export const UPGRADES: Upgrade[] = [
  {
    key: 'drill', name: 'Bor', cost: [90, 650, 4200, 21000, 78000],
    tiers: ['Perunggu', 'Baja', 'Titanium', 'Intan', 'Plasma', 'Abisal'],
    perks: ['', 'Menembus karang otak dan pelat besi', 'Menembus geode, hemat O₂ saat mengebor', 'Tembus: blok di belakang ikut pecah', 'Menembus marmer, magma tak lagi membakar', 'Mata bor lebar: menggali 3 blok sekaligus'],
  },
  {
    key: 'oxy', name: 'Tangki O₂', cost: [70, 520, 3300, 17000, 62000],
    tiers: ['Tabung Tunggal', 'Tabung Ganda', 'Rebreather', 'Insang Mekanis', 'Paru Cadangan', 'Jantung Laut'],
    perks: ['', 'Napas lebih panjang', 'Berenang memakai 30% lebih sedikit O₂', 'Gelembung alami memberi dua kali lipat', 'Sekali tiap selam: O₂ terisi 30% saat habis', 'Kapasitas maksimum'],
  },
  {
    key: 'hull', name: 'Lambung', cost: [80, 580, 3700, 19000, 70000],
    tiers: ['Kaleng', 'Baja Las', 'Duri Karang', 'Titanium', 'Keramik Panas', 'Sisik Leviathan'],
    perks: ['', 'Tahan tekanan Kuburan Kapal', 'Duri melukai makhluk yang menabrak', 'Tahan tekanan Palung Magma', 'Panas dan geyser melukai 60% lebih sedikit', 'Kebal tekanan di kedalaman mana pun'],
  },
  {
    key: 'cargo', name: 'Kargo', cost: [80, 550, 3500, 18000, 65000],
    tiers: ['Jaring', 'Peti Kayu', 'Peti Magnet', 'Palka Dagang', 'Brankas Permata', 'Galeri Artefak'],
    perks: ['', 'Lebih banyak ruang', 'Magnet menarik barang dan gelembung', 'Hasil laut dan logam laku 20% lebih mahal', 'Permata laku 25% lebih mahal', 'Artefak laku 60% lebih mahal'],
  },
  {
    key: 'engine', name: 'Mesin', cost: [60, 460, 2900, 14500, 54000],
    tiers: ['Kayuh', 'Diesel', 'Stabilisator', 'Jet Air', 'Turbo Naik', 'Superkavitasi'],
    perks: ['', 'Berenang lebih cepat', 'Arus tak lagi menghambat', 'Berenang lebih cepat', 'Melesat 50% lebih cepat ke atas', 'Kecepatan maksimum'],
  },
  {
    key: 'lamp', name: 'Lampu', cost: [50, 370, 2200, 11000, 42000],
    tiers: ['Lentera', 'Halogen', 'Pengendus', 'Sorot Ganda', 'Sinar-X', 'Matahari Mini'],
    perks: ['', 'Jarak pandang lebih jauh', 'Harta di sekitar berkilau menembus gelap', 'Jarak pandang lebih jauh', 'Ranjau dan relik terlihat menembus gelap', 'Mengusir gelap di palung terdalam'],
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
  { key: 'bomb', name: 'Bom Kedalaman', desc: 'Meledakkan area luas, harta di dalamnya jadi melayang. Menjauh dulu.', cost: 60 },
  { key: 'buoy', name: 'Pelampung Darurat', desc: 'Langsung melesat ke dermaga bersama seluruh kargo.', cost: 120 },
  { key: 'sonar', name: 'Sonar', desc: 'Menampakkan harta, ranjau, dan arah relik selama 12 detik.', cost: 50 },
  { key: 'shield', name: 'Perisai Gelembung', desc: 'Kebal dari semua serangan selama 8 detik.', cost: 90 },
  { key: 'can', name: 'Tabung Cadangan', desc: 'Mengisi 60% oksigen seketika.', cost: 70 },
];
export const GAD_MAX = 9;

export type BonusKey = 'speed' | 'armor' | 'bubble' | 'cargo' | 'fever' | 'contract' | 'drill' | 'light' | 'gem' | 'hp' | 'chest' | 'attack' | 'sell' | 'o2';
export interface Relic { name: string; lore: string; bonus: string; k: BonusKey; v: number }
export const RELICS: Relic[] = [
  { name: 'Kompas Kapten', lore: 'Jarumnya selalu menunjuk ke bawah.', bonus: 'Berenang 6% lebih cepat', k: 'speed', v: .06 },
  { name: 'Topeng Karang', lore: 'Tumbuh, bukan dipahat.', bonus: 'Kerusakan diterima −8%', k: 'armor', v: .08 },
  { name: 'Terompet Kerang', lore: 'Ditiup, gelembung menjawab.', bonus: 'Gelembung O₂ +50%', k: 'bubble', v: .5 },
  { name: 'Roda Kemudi', lore: 'Masih berputar melawan badai lama.', bonus: 'Kapasitas kargo +3', k: 'cargo', v: 3 },
  { name: 'Lonceng Kapal', lore: 'Berdentang sekali sebelum karam.', bonus: 'Fever 2 detik lebih lama', k: 'fever', v: 2 },
  { name: 'Botol Pesan', lore: 'Isinya: "jangan gali lebih dalam".', bonus: 'Hadiah kontrak +25%', k: 'contract', v: .25 },
  { name: 'Garpu Tala', lore: 'Seluruh gua ikut bernyanyi.', bonus: 'Tenaga bor +8%', k: 'drill', v: .08 },
  { name: 'Lentera Geode', lore: 'Menyala tanpa pernah diisi.', bonus: 'Jarak cahaya +15%', k: 'light', v: .15 },
  { name: 'Prisma Kembar', lore: 'Dua kristal, satu bayangan.', bonus: 'Harga permata +15%', k: 'gem', v: .15 },
  { name: 'Palu Vulkan', lore: 'Gagangnya masih hangat.', bonus: 'Tenaga bor +10%', k: 'drill', v: .1 },
  { name: 'Telur Naga', lore: 'Kadang terdengar detak dari dalam.', bonus: 'Lambung +15%', k: 'hp', v: .15 },
  { name: 'Kunci Obsidian', lore: 'Cocok di semua peti.', bonus: 'Isi peti +50%', k: 'chest', v: .5 },
  { name: 'Trisula Penjaga', lore: 'Makhluk laut mengenalinya.', bonus: 'Bor melukai makhluk dua kali lipat', k: 'attack', v: 1 },
  { name: 'Mahkota Raja Palung', lore: 'Rajanya tak pernah ditemukan.', bonus: 'Semua harga jual +10%', k: 'sell', v: .1 },
  { name: 'Jam Pasir Abadi', lore: 'Pasirnya jatuh ke atas.', bonus: 'Kapasitas O₂ +15%', k: 'o2', v: .15 },
];

export type Beh = 'drift' | 'patrol' | 'hunt' | 'worm';
export interface CreatureDef { key: string; name: string; hp: number; dmg: number; spd: number; beh: Beh; zones: number[]; coin: number }
export const CREATURES: CreatureDef[] = [
  { key: 'jelly', name: 'Ubur-ubur', hp: .5, dmg: 9, spd: .9, beh: 'drift', zones: [0, 0, 2], coin: 8 },
  { key: 'fish', name: 'Ikan Buas', hp: .7, dmg: 13, spd: 2.1, beh: 'patrol', zones: [0, 1], coin: 14 },
  { key: 'eel', name: 'Belut Listrik', hp: .8, dmg: 15, spd: 2.3, beh: 'hunt', zones: [1, 4], coin: 20 },
  { key: 'crab', name: 'Kepiting Kristal', hp: 1.6, dmg: 17, spd: 1.2, beh: 'patrol', zones: [2, 2, 3], coin: 26 },
  { key: 'worm', name: 'Cacing Bara', hp: 1.5, dmg: 20, spd: 1.25, beh: 'worm', zones: [3, 3], coin: 34 },
  { key: 'angler', name: 'Ikan Lentera', hp: 1.4, dmg: 24, spd: 2.6, beh: 'hunt', zones: [4, 4], coin: 40 },
];
export const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // atas, kanan, bawah, kiri
