# Tide Tank

Akuarium + pertahanan alien, terinspirasi *Insaniquarium*. HTML5 Canvas + TypeScript, tanpa library saat berjalan, tanpa berkas gambar atau suara (semuanya prosedural). Android, iOS, dan desktop; potret dan lanskap.

## Menjalankan
Dari folder utama repo:

| Perintah | Guna |
| --- | --- |
| `npm install` | Sekali di awal |
| `npm run tank` | Build + server. Buka alamat "Di HP" yang tercetak dari HP di Wi-Fi yang sama |
| `npm run tank:dev` | Build ulang otomatis saat berkas berubah |
| `npm run tank:build` | Produksi: `tank/dist/` (PWA) dan `tank/dist-single/index.html` (satu berkas) |
| `npm run tank:test` | Simulasi keseimbangan + uji browser (butuh Playwright) |

## Deploy
- **GitHub Pages**: push ke `main`. Fathom tetap di alamat utama, Tide Tank di `/tank/`.
- **Netlify**: seret `tank/dist/` ke https://app.netlify.com/drop, atau `npx netlify-cli deploy --prod --dir=tank/dist`
- **Vercel / Cloudflare**: `npx vercel deploy --prod tank/dist` atau `npx wrangler pages deploy tank/dist --project-name=tide-tank`
- **itch.io**: zip isi `tank/dist/`, unggah sebagai HTML game.

Pemasangan sebagai aplikasi dan mode offline butuh HTTPS.

## Kontrol
| Sentuh / mouse | Aksi |
| --- | --- |
| Ketuk air | Jatuhkan pelet ($5) |
| Usap koin | Panen; rantai cepat menaikkan pengali |
| Gambar lingkaran | Magnet Pulse |
| Ketuk / tahan alien | Tembak; dengan Rail: tahan, bidik, lepas |
| Ketuk ikan kenyang 3x | Happy Dash |
| Ketuk pet / drone | Kemampuan pet / Feeding Burst |
| Tahan tombol toko | Penjelasan barang |

| Tombol | Aksi |
| --- | --- |
| `1`-`5` | Beli ikan |
| `Q` `W` `E` | Mutu pelet, jumlah pelet, drone |
| `R` `T` `Y` `U` | Laser, magnet, refiner, kaca |
| `B` `G` | Silang, pecahan telur |
| `F` `C` `Z` `Spasi` | Feeding Burst, Magnet Pulse di kursor, kemampuan pet, Synergy |
| `M` `X` `P`/`Esc` | Mod, bisu, jeda |

Untuk tes, buka dengan `?debug`: `Shift+M` +$5000, `Shift+A` alien, `Shift+G` tumbuhkan ikan, `Shift+E` cuaca, `Shift+S` isi Synergy.

## Kode
| Berkas | Isi |
| --- | --- |
| `src/config.ts` | Semua angka dan data: ikan, upgrade, mod, pet, alien, level, cuaca, varian |
| `src/game.ts` | Simulasi, tanpa DOM |
| `src/input.ts` | Gestur dan hotkey |
| `src/draw.ts`, `src/render.ts` | Sprite dan tangki |
| `src/ui.ts` | HUD, toko, panel |
| `src/save.ts`, `src/audio.ts`, `src/i18n.ts` | Simpanan, suara, bahasa |

Progres tersimpan di `localStorage`; pindahkan lewat Jeda → Data simpanan.
