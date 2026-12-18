# Portofolio 3D — Abubakar Hadun

Situs portofolio 3D generalist yang terang, interaktif, dan cepat (HTML, CSS, dan JavaScript statis tanpa build tool).

**Live:** https://abubakarhadun.github.io/my_porto_3d/

## Halaman

- `index.html` — beranda: hero interaktif, profil ala Instagram, feed bertumpuk, proyek klien, kubus 3D, dunia 3D, karakter, gaya render, fashion CLO3D, aset game, arsitektur, catur, dan kontak.
- `3d.html` — arsip 60 karya 3D dengan filter kategori, grid, dan modal detail.
- `gamedev.html`, `code.html` — halaman lama yang tetap dipertahankan dengan gaya aslinya.

## Struktur

```
index.html, 3d.html, gamedev.html, code.html
css/
  three.css   desain baru (beranda + arsip 3D)
  font.css    Bricolage Grotesque + Familjen Grotesk (lokal)
  menu.css    menu lipat responsif
  style.css   gaya lama untuk gamedev.html dan code.html
js/
  three.js    interaksi: modal karya, tilt 3D, kubus, filter, switcher, slider, simpan/bagikan
  fan.js      komponen fan hero
  menu.js     menu lipat
assets/       gambar .webp, video .mp4, dan dokumen
```

## Menjalankan lokal

Buka langsung `index.html`, atau jalankan server statis:

```sh
python -m http.server 8080
```

Lalu buka `http://localhost:8080/`.

## Kontak

- WhatsApp: 0838-5346-2238
- Instagram: [@abubakarhdn](https://instagram.com/abubakarhdn)
- GitHub: [abubakarhadun](https://github.com/abubakarhadun)

## Deploy

Setiap push ke branch `main` otomatis dideploy ke GitHub Pages lewat workflow `.github/workflows/deploy-pages.yml`.
