# Mager Gerak

Aplikasi gerak ringan untuk orang malas. Semua kode, gambar, dan font ada di `index.html`; tidak ada library atau proses build.

- **Coba cepat:** buka `index.html` di browser komputer.
- **Pakai di HP:** unggah seluruh folder ini ke hosting HTTPS statis (misalnya seret ke https://app.netlify.com/drop), lalu buka alamatnya di HP.
  - Android (Chrome): menu titik tiga → **Tambahkan ke layar utama**.
  - iPhone (Safari): **Bagikan** → **Tambah ke Layar Utama**.
- Buka sekali saat ada internet. `sw.js` menyimpan salinannya supaya selanjutnya bisa offline.

Riwayat tersimpan di `localStorage` browser itu saja. Pindah HP: **Catatan → Ekspor JSON**, lalu **Impor JSON** di HP baru.

`sw.js`, `manifest.webmanifest`, dan ikon hanya dibutuhkan untuk pemasangan dan mode offline di hosting. Font Fredoka ditanam di bawah lisensi SIL OFL 1.1.
