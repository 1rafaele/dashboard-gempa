# Dashboard Gempa Dunia

Dashboard web yang menampilkan data gempa bumi dunia secara hampir real-time dari open API USGS.

- **API:** https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson
- **Teknologi:** HTML, CSS, TypeScript (tanpa framework), Leaflet untuk peta
- **Demo:** (isi link GitHub Pages)

## Fitur
- Ambil data dengan `fetch` + `async/await`, ada status loading dan pesan error
- Pilih rentang data (1 jam, 24 jam, M2.5+, M4.5+ 7 hari)
- Cari lokasi, filter magnitudo minimum, urutkan
- Kartu ringkasan: total, gempa terkuat, rata-rata magnitudo
- Peta sebaran gempa (ukuran/warna titik mengikuti magnitudo)
- Detail gempa dalam dialog, auto-refresh tiap 5 menit

## Menjalankan
```bash
npm install
npm run build      # compile src/*.ts -> dist/*.js
npx serve .        # atau Live Server di VS Code
```
> Buka lewat server lokal (bukan klik dua kali file), karena memakai ES module.

## Deploy ke GitHub Pages
Commit folder `dist/`, lalu Settings > Pages > Deploy from a branch > `main` / `(root)`.
