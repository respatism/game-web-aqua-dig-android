# Fathom: Deep Sea Digger

**Main di sini / play here: https://zaleralexi.github.io/game-web-aqua-dig-android/**

Game menggali dasar laut untuk Android, terinspirasi *Aqua Dig*. HTML5 Canvas + TypeScript, tanpa library saat berjalan, tanpa berkas gambar atau suara (semuanya prosedural).

## Main di PC

Buka alamat yang sama di Chrome, Edge, atau Firefox. Klik satu titik untuk ke sana, atau kemudikan dengan WASD/tombol panah. `1`–`5` alat, `H` pulang, `Enter` tombol utama, `Esc` jeda, `M` bisu, `F` layar penuh. Progres tersimpan per browser; pindahkan dari HP lewat Settings > Move or erase progress.

## Main di Android

### Lewat GitHub Pages (bisa dipasang sebagai aplikasi)
1. Setiap push ke branch `main` menjalankan deploy otomatis.
2. Di repositori: **Settings → Pages → Source: GitHub Actions**. Repo privat butuh paket GitHub berbayar; di paket gratis, jadikan repo publik dulu.
3. Buka tab **Actions**, jalankan ulang "Deploy ke GitHub Pages" bila proses pertama gagal karena langkah 2 belum aktif.
4. Buka `https://zaleralexi.github.io/game-web-aqua-dig-android/` di Chrome Android.
5. Ketuk **Install app** di layar judul, atau menu ⋮ → **Tambahkan ke Layar Utama**. Setelah itu game bisa dimainkan tanpa internet.

### Host lain
```
npm install
npm run deploy:netlify      # atau deploy:vercel, deploy:cloudflare
```
Tanpa terminal: seret folder `dist/` ke https://app.netlify.com/drop

### Wi-Fi yang sama (tes cepat)
```
npm install
npm start
```
Buka alamat "Di HP" yang tercetak, misalnya `http://192.168.1.5:8080`. Alamat `http://` cukup untuk bermain, tetapi pemasangan dan mode offline butuh HTTPS.

## Cara bermain
- Tabrakkan bor ke blok untuk menggali. Naik ke kapal induk untuk menjual, mengisi oksigen, dan upgrade.
- Enam kapal dengan skill sendiri, dibuka bertahap lewat kedalaman, pekerjaan, Nightmaw, dan relik. Kapal terkunci hanya tampak sebagai siluet di Hangar. Ketuk kapal sendiri (atau Spasi di PC) untuk memakai skill.
- Tiap kapal bisa naik ke Mark II (200 m) dan Mark III (400 m). Lab berisi 15 modul bertingkat 3 yang terbuka lewat pencapaian, dengan 2 sampai 5 slot.
- Kontrol: joystick mengambang, D-pad, atau tap tujuan (kapal mencari jalan sendiri ke titik yang disentuh dan berhenti bila ada bahaya) (ganti di menu Jeda, begitu juga bahasa Inggris/Indonesia). Keyboard: panah/WASD, `1`-`5` untuk alat, `Esc` untuk jeda.
- Bor adalah senjata: hadapkan ke makhluk untuk melawannya.
- Batu bulat jatuh bila bawahnya kosong. Pancing makhluk ke bawahnya.
- Harta beruntun mengisi bar Fever.
- Stasiun di tiap batas bioma menjadi titik turun permanen.
- Siang/malam bergantian tiap beberapa menit. Malam lebih gelap dan makhluknya lebih ganas (Ink Phantom, Alpha, Nightmaw), tetapi hadiahnya berlipat dan mutiara bulan hanya muncul malam. Di dermaga kamu bisa tidur sampai pagi atau menunggu malam.
- Musim berganti tiap 2 hari: Spring (rumput laut menutup terowongan, gelembung lebih banyak), Summer (O₂ boros, geyser sering, harga jual naik), Autumn (gempa dan arus kuat, isi peti lebih banyak), Winter (permukaan membeku, permata lebih mahal).
- Tujuan akhir: Jantung Palung di 600 m. Setelahnya terbuka perairan yang lebih ganas.

## Pengembangan
| Perintah | Guna |
| --- | --- |
| `npm run dev` | Build otomatis + server lokal |
| `npm run build` | Cek tipe, lalu hasil di `dist/` dan `dist-single/index.html` (satu berkas) |
| `npm test` | Simulasi keseimbangan + uji browser (butuh Playwright) |
| `npm run icons` | Membuat ulang ikon dari sprite |

Angka keseimbangan (harga, kekerasan, bahaya, bonus relik) ada di `src/config.ts`, teks Inggris/Indonesia di `src/i18n.ts`. Progres tersimpan di `localStorage` per alamat situs; pindahkan lewat Paused → Move or erase progress.
