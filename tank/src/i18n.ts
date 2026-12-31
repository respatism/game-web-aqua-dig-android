// Dua bahasa: setiap teks ditulis sebagai pasangan [Indonesia, English].
export type Pair = readonly [string, string];
export type Lang = 'id' | 'en';
let lang: Lang = 'id';
export const setLang = (l: Lang) => { lang = l; };
export const getLang = () => lang;
export const T = (p: Pair) => p[lang === 'id' ? 0 : 1];
export const L = (id: string, en: string) => lang === 'id' ? id : en;
export const num = (n: number) => Math.floor(n).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');
/** Angka ringkas untuk tombol sempit: 1500 -> 1.5k */
export const short = (n: number) => n < 1000 ? String(Math.round(n)) : n < 1e6 ? +(n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'k' : +(n / 1e6).toFixed(1) + 'M';
