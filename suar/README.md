# Suar Lambat (Slowlight)

Kamu penjaga mercusuar di laut yang cahayanya merambat sangat pelan. Sorotan yang diputar sekarang baru tiba di tepi peta sekitar 2 detik lagi, jadi kamu membidik *masa depan* target. Cahaya yang merambat lebih jauh juga lebih kuat.

## Cara bermain
- **Ambar (Panggil)** menarik kapal pulang, tetapi juga mempercepat monster. **Toska (Tolak)** mendorong kapal menjauh dan membakar monster.
- Lingkaran putus-putus menandai titik temu: tempat target berada saat cahaya yang dipancarkan sekarang tiba.
- Arus menyeret kapal memutar. Karang memblokir cahaya dan menghancurkan kapal.
- Monster yang dibunuh cahaya "tua" bernilai ganda. Kapal dan tembakan jauh beruntun menaikkan pengali konvoi.
- Tiap jam (gelombang) selesai, pilih 1 dari 3 kartu. Bertahan sampai fajar di jam ke-10, lalu boleh lanjut tanpa akhir.
- Bara dari tiap malam dipakai di Bengkel. Risiko menaikkan skor dan bara. Malam harian memakai benih yang sama untuk semua orang, tanpa bonus Bengkel.

| Perangkat | Kontrol |
| --- | --- |
| Sentuh, dua jempol | Roda bidik + tombol warna |
| Sentuh, satu jari | Tahan di arena untuk membidik dan menyorot dengan warna terpilih |
| Tetikus | Arahkan; kiri ambar, kanan toska |
| Papan ketik | A/D putar, J ambar, K toska, 1-3 kartu, Esc jeda, R ulang, M bisu |

## Menjalankan
Dari folder utama repo:
```
npm install
npm run suar        # build + server; buka alamat "Di HP (Wi-Fi)" dari HP di jaringan yang sama
npm run suar:dev    # build ulang otomatis
npm run suar:test   # uji keseimbangan + uji browser (butuh Playwright)
npm run suar:icons  # membuat ulang ikon
```
Alamat `http://` cukup untuk bermain. Pemasangan PWA dan mode offline butuh HTTPS.

## Deploy
- **GitHub Pages**: workflow yang ada sudah ikut membangun game ini. Setelah masuk `main`: https://zaleralexi.github.io/game-web-aqua-dig-android/suar/
- **Suar Lambat saja di domain sendiri**: `npm run build`, lalu salah satu:
```
npx vercel deploy --prod dist/suar
npx wrangler pages deploy dist/suar --project-name=suar-lambat
npx netlify-cli deploy --prod --dir=dist/suar
```
- **Tanpa terminal**: seret folder `dist/suar/` ke https://app.netlify.com/drop, atau kirim `dist-single/suar.html` (satu berkas mandiri).

Lalu di Chrome Android: **Pasang aplikasi** di layar judul, atau menu ⋮ → **Tambahkan ke layar utama**.

## Berkas
| Berkas | Isi |
| --- | --- |
| `src/sim.ts` | Simulasi murni dan deterministik: paket cahaya, kapal, monster, gelombang |
| `src/config.ts` | Semua angka keseimbangan, kartu, bengkel, risiko |
| `src/render.ts`, `src/fx.ts` | Gambar prosedural, partikel, guncangan, hit-stop |
| `src/layout.ts`, `src/style.css` | Susunan portrait/landscape |
| `src/input.ts` | Multi-sentuh, tetikus, papan ketik, input buffering |
| `src/audio.ts` | Suara sintetis Web Audio |
| `src/ui.ts`, `src/i18n.ts`, `src/save.ts` | HUD dan panel, teks Indonesia/Inggris, autosave |
| `src/bot.ts` | Pemain otomatis untuk layar judul dan uji keseimbangan |
