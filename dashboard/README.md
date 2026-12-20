# Dasbor Milktea Sentiment Benchmark

Sumber dasbor yang dilayani dari folder `site` di akar repositori. Dibangun dengan Vite, React 19, dan TypeScript. Grafik memakai Apache ECharts dan gelas 3D memakai Three.js.

## Perintah

Jalankan dari akar repositori dengan Node.js 22.12 atau lebih baru.

| Perintah | Kegunaan |
| --- | --- |
| `npm ci --prefix dashboard` | Memasang dependensi sesuai `package-lock.json` |
| `npm run dev --prefix dashboard` | Server pengembangan dengan hot reload |
| `npm run typecheck --prefix dashboard` | Pemeriksaan TypeScript |
| `npm run lint --prefix dashboard` | ESLint |
| `npm run build --prefix dashboard` | Membangun ke `../site/index.html` dan `../site/app/` |

Saat pengembangan, Vite menyajikan isi `site` sebagai berkas statis dan meneruskan `/api/results` serta `/predict` ke `dashboard.py`. Jalankan `python dashboard.py --port 8892` di terminal lain, atau setel `DASHBOARD_API` ke alamat lain. Tanpa server Python, dasbor tetap memakai `site/aggregate.json`.

Build tidak menghapus berkas lain di `site`. Hanya folder `site/app` yang dibersihkan sebelum setiap build. Setelah build, jalankan ulang `dashboard.py` karena layanan membaca daftar berkas saat mulai.

## Struktur

| Folder | Isi |
| --- | --- |
| `src/lib` | Tipe data, pemuatan hasil dengan urutan cadangan yang sama dengan versi asli, format angka Indonesia |
| `src/styles` | Token desain (warna, tipografi, jarak, gerak), gaya dasar, dan komponen umum |
| `src/components` | Kepala halaman, kaki halaman, dialog Cara membaca, ikon |
| `src/tester` | Formulir uji ulasan, mesin prediksi (M02 di peramban lewat `site/svm.mjs`, model lokal, atau Space daring), gelas 3D |
| `src/workspace` | Ruang analisis: tab, kontrol, tile, tabel, ekspor CSV, dan model tiap tampilan di `views/` |
| `src/charts` | Pembungkus ECharts dan pembentuk opsi grafik |
| `src/sections` | Dua bagian halaman: Uji ulasan dan Bandingkan 11 model |

Ruang analisis dan gelas 3D dimuat terpisah sehingga bundel awal tetap kecil.

## Aturan tampilan

- Komponen memakai token di `src/styles/tokens.css`, bukan nilai warna atau jarak langsung.
- Warna seri grafik dipakai dalam urutan tetap dan sudah diperiksa untuk buta warna. Warna sentimen selalu disertai label teks.
- Palet bertema teh susu gula aren: krem teh susu untuk hero, cokelat teh untuk tombol utama, dan oranye gula aren khusus untuk pilihan aktif. Judul memakai Bricolage Grotesque, teks memakai Onest.
- Gerak memakai kurva `--ease-out`, di bawah 300 ms untuk interaksi, dan berhenti total saat pengguna memilih pengurangan gerak.
- Gerak memakai `transform` dan `opacity` dengan durasi di bawah 300 ms, dan dimatikan saat pengguna memilih pengurangan gerak.
- Teks antarmuka dan pesan galat memakai Bahasa Indonesia yang sama dengan versi asli.
