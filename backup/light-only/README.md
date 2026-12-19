# Backup — portofolio mode terang saja (light-only)

Tanggal: 2026-12-19

## Kenapa folder ini ada

Permintaan: portofolio dibuat selalu tampil mode terang; mode gelap dimatikan sementara dan kodenya disimpan sebagai backup.

Hasil pemeriksaan kode: `index.html` dan `3d.html` **tidak punya tema gelap sendiri** — tidak ada `@media (prefers-color-scheme: dark)`, tidak ada tombol tema, `data-theme`, atau penyimpanan preferensi tema di `js/*.js`. Tampilan gelap yang muncul berasal dari mode gelap otomatis browser/OS (misalnya Chrome Auto Dark Theme di Android atau ekstensi browser).

Karena tidak ada kode tema gelap untuk dihapus, "mematikan mode gelap" dilakukan dengan menandai halaman sebagai hanya-terang:

- `<meta name="color-scheme" content="only light">` di `index.html` dan `3d.html`
- `color-scheme: only light;` di `:root` pada `css/three.css`

Penanda ini juga membuat Chrome Auto Dark Theme tidak menggelapkan halaman, jadi halaman tetap terang walau perangkat sedang mode gelap.

## Isi folder

`original/` berisi salinan file sebelum perubahan:

- `original/index.html`
- `original/3d.html`
- `original/css/three.css`

(Catatan: `3d.html` hanya berubah di bagian `<head>`, `css/three.css` hanya bertambah satu baris penanda.)

## Cara mengembalikan / menghidupkan mode gelap nanti

1. Cara cepat: hapus dua penanda di atas —
   - baris `<meta name="color-scheme" content="only light">` di `index.html` dan `3d.html`
   - baris `color-scheme: only light;` di `:root` `css/three.css`
2. Cara penuh: salin balik file dari `original/` ke lokasi aslinya.
3. Kalau nanti mau tema gelap sungguhan (bukan auto-dark browser), tambahkan blok
   `@media (prefers-color-scheme: dark) { :root { ... } }` di `css/three.css` berisi
   token warna gelap, lalu hapus `color-scheme: only light` supaya media query itu aktif.

Folder `backup/` tidak ikut ter-deploy ke GitHub Pages (workflow hanya menyalin `index.html`, `3d.html`, `gamedev.html`, `code.html`, `.nojekyll`, `css`, `js`, `assets`, `promo`).