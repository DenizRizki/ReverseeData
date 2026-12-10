# ReverseeData

**ReverseeData** adalah basis data penggemar (*fan-made*) untuk game **Reverse: 1999**.
Proyek ini mengumpulkan informasi arcanist, material, dan stage ke dalam satu situs statis
yang cepat, responsif, dan mudah dicari.

Situs dibangun dengan **Vue 3 + Vite** dan dirancang untuk di-deploy sebagai situs statis
(Vercel atau Netlify).

---

## Ringkasan untuk Skripsi

- **Latar belakang:** informasi arcanist, material, dan stage Reverse: 1999 tersebar di
  wiki komunitas dan sulit dibandingkan dalam satu tampilan.
- **Tujuan:** membangun basis data web terpusat yang menyajikan roster arcanist, kebutuhan
  upgrade, persentase drop material, dan detail stage.
- **Metode:** pengambilan data melalui MediaWiki API (Reverse: 1999 Wiki), penggabungan
  aset dari proyek komunitas Kornblume, transformasi ke JSON, lalu disajikan sebagai
  *single-page application*.
- **Hasil:** 104 arcanist, 95 material, dan 105 stage terindeks (per Desember 2026).

---

## Fitur

### Arcanist
- Roster lengkap dengan pencarian dan filter **afflatus**, **rarity** (dropdown bintang),
  dan **damage type**.
- Urutan rilis terbaru → terlama; karakter NPC tidak dimasukkan.
- Halaman detail berisi:
  - splash art **Insight I / Insight II** dan seluruh skin;
  - overview, statistik, skill, dan voice actor;
  - material promotion Insight I–III;
  - **target level** Lv. 30 / 40 / 50 (dan 60 untuk 5★–6★) beserta total Dust,
    Sharpodonty, dan material yang dibutuhkan;
  - **target Resonance** 1 → 5, 1 → 10, dan 1 → 15 (5★–6★).

### Material
- Daftar material per item dengan ikon, rarity, kategori, dan deskripsi.
- **Resep crafting Wilderness**: bahan beserta jumlahnya, lalu hasil yang dibuat.
  Setiap bahan bisa diklik untuk membuka detail material tersebut.
- Stage yang menjatuhkan material tersebut, diurutkan berdasarkan **persentase drop**
  (bisa diubah ke terendah atau nama stage).
- Daftar arcanist yang memakai material tersebut.

### Stage
- Daftar stage beserta stamina, kategori, dan drop material terbanyak.
- Pencarian stage/material dan filter kategori.

### Lainnya
- Tema gelap dengan aksen emas, sidebar navigasi, dan layout responsif.
- Loading screen dan halaman error 404.
- Efek fokus kartu saat hover (kartu lain meredup).

---

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Framework | Vue 3 (Composition API, `<script setup>`) |
| Build tool | Vite 8 |
| Routing | Vue Router 5 |
| Bahasa | JavaScript (ES modules) |
| Styling | CSS murni dengan custom properties |
| Package manager | Bun |
| Deployment | Vercel / Netlify (static) |

---

## Struktur Proyek

```text
Reverseedata/
├── public/
│   ├── images/
│   │   ├── arcanists/       # portrait, insight art, skin
│   │   └── items/           # ikon material, border, background stage
│   ├── favicon.svg
│   └── _redirects           # fallback SPA untuk Netlify
├── scripts/
│   ├── scrape-arcanists.mjs # scraper data arcanist dari Fandom
│   └── scrape-recipes.mjs   # scraper resep crafting dari Fandom
├── src/
│   ├── components/          # ArcanistCard, MaterialIcon
│   ├── data/                # arcanists, items, stages, kornblume, recipes, levelExp
│   ├── views/               # ArcanistList, ArcanistDetail, MaterialList,
│   │                        # StageList, AboutView, ErrorView
│   ├── router.js
│   ├── items.js             # lookup ikon & border material
│   ├── materials.js         # agregasi material + stage + pengguna
│   ├── upgrades.js          # perhitungan target level & resonance
│   ├── stages.js            # background stage
│   ├── afflatus.js
│   ├── style.css
│   └── main.js
├── index.html
├── vercel.json              # rewrite SPA untuk Vercel
└── package.json
```

---

## Sumber Data & Atribusi

- **Data arcanist, skill, voice actor, dan material:**  
  [Reverse: 1999 Wiki (Fandom)](https://reverse1999.fandom.com) melalui MediaWiki API.
- **Ikon material, frame rarity, background stage, data Resonance, dan tabel EXP level:**  
  [Kornblume](https://github.com/windbow27/kornblume) oleh windbow27.
- **GIF loading & error:** Tenor (Vila R99 dan Vertin Reverse 1999).
- **Reverse: 1999** © Bluepoch. Proyek ini tidak berafiliasi dengan Bluepoch maupun wiki.

---

## Pipeline Data

### Scraper arcanist

```bash
bun run scrape
```

Skrip `scripts/scrape-arcanists.mjs`:

1. Mengambil daftar arcanist dari kategori wiki.
2. Mengecualikan NPC / karakter yang belum rilis.
3. Mengambil detail profil, statistik, material Insight, skill, skin, dan voice actor.
4. Mengunduh portrait, splash Insight, dan skin ke `public/images/arcanists/`.
5. Menulis hasil ke `src/data/arcanists.json`.

Gambar yang sudah ada tidak diunduh ulang, sehingga scraper aman dijalankan berulang.
Fandom API membutuhkan `User-Agent` dan `Referer` saat mengunduh gambar.

### Scraper resep crafting

```bash
bun run scrape:recipes
```

Skrip `scripts/scrape-recipes.mjs`:

1. Mengambil seluruh halaman material dari kategori wiki.
2. Membaca baris `Craft in the Wilderness` pada infobox tiap item.
3. Menyimpan daftar bahan dan jumlahnya ke `src/data/recipes.json`.

Resep dipakai panel material untuk menampilkan komposisi crafting: ikon bahan
beserta jumlah, lalu hasil yang dibuat. Setiap bahan bisa diklik untuk membuka
detail material tersebut.

### Data pendukung

- `src/data/items.json` — daftar material Kornblume (Id, nama, rarity, kategori).
- `src/data/stages.json` — snapshot drop stage 3.3.
- `src/data/kornblume.json` — material promotion Insight dan Resonance per arcanist.
- `src/data/recipes.json` — resep crafting Wilderness (bahan + jumlah) per material.
- `src/data/levelExp.json` — total Dust/Sharpodonty per rarity dan Insight.

---

## Menjalankan Secara Lokal

Prasyarat: **Bun** (disarankan) atau Node.js 20+.

```bash
bun install
bun run dev
```

Buka alamat yang ditampilkan Vite (biasanya `http://localhost:5173`).

### Build produksi

```bash
bun run build
bun run preview
```

Hasil build ada di folder `dist/`.

---

## Deploy ke Vercel

1. Import repositori GitHub ini di [vercel.com/new](https://vercel.com/new).
2. Vercel akan mendeteksi Vite secara otomatis. Jika tidak:
   - **Framework preset:** Vite
   - **Build command:** `bun run build` (atau `npm run build`)
   - **Output directory:** `dist`
3. Deploy. `vercel.json` sudah berisi rewrite ke `index.html`, sehingga rute seperti
   `/arcanist/evelyn`, `/materials`, dan `/stages` tetap bekerja saat dibuka langsung.

Untuk Netlify, `public/_redirects` sudah menyediakan fallback SPA yang setara.

---

## Batasan yang Diketahui

- Data bersifat **statis** (snapshot), bukan sinkronisasi real-time dengan game.
- **Bozzetto** dan **Ògail** belum memiliki portrait, splash Insight, atau data Resonance
  di sumber data; kartunya memakai fallback monogram.
- **Holy Mithril** belum memiliki ikon material.
- Stage yang tersedia berasal dari snapshot **3.3**; stage terbaru belum tentu tercakup.
- Material yang lebih baru dari dataset Kornblume masuk kategori **Other** dan belum
  memiliki deskripsi.
- Sistem Frequency dan Euphoria belum diambil; Resonance sudah tersedia.
- Proyek ini adalah karya penggemar dan tidak berafiliasi dengan Bluepoch.

---

## Lisensi

Kode sumber dibuat untuk keperluan akademik dan portofolio. Aset game, data wiki, dan
aset komunitas tetap menjadi milik pemiliknya masing-masing. Silakan hubungi pemilik
repositori sebelum menggunakan ulang aset secara komersial.

---

## Penulis

**Deniz Rizki**  
GitHub: [@DenizRizki](https://github.com/DenizRizki)
