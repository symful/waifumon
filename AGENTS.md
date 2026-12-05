# AGENTS.md — aturan kerja untuk Kaldera

Berkas ini mengikat setiap perubahan pada lapisan web (`public/`) dan pada
dokumen. Isinya bukan saran gaya; ini batas antara "game" dan "dashboard yang
kebetulan punya sprite".

## 1. Sumber kebenaran visual

Antarmuka **bukan** karangan sendiri. Setiap bingkai, tombol, panah, dan angka
di layar harus bisa ditelusuri ke salah satu dari ini:

| Aset | Asal | Berkas |
| --- | --- | --- |
| Bingkai jendela sembilan-potong | `pret/pokeemerald` → `graphics/text_window/*.png` | `public/gba/frames/frame-0*.png` |
| Huruf bitmap | `pret/pokeemerald` → `graphics/fonts/latin_normal.png` + `latin_short.png` | `public/gba/fonts/KalderaGBA-*.ttf` |
| Sprite serangan | `pret/pokeemerald` → `graphics/battle_anims/sprites/*.png` | `public/gba/anim/*.png` |
| Panel pertarungan | `pret/pokeemerald` → `graphics/battle_interface/*.png` | `public/gba/battle/*.png` |
| Palet | konstanta GBA (`(56,56,56)` tinta, `(216,216,216)` bayangan, `(255,251,230)` kertas) | `public/gba/gba.css` |

Kalau sebuah elemen tidak bisa dipertanggungjawabkan ke tabel di atas, itu
"vibecode" dan harus diganti. Gradien lembut, sudut membulat, bayangan blur,
dan glassmorphism termasuk pelanggaran.

Repositori permainan lain hanya boleh dipakai untuk **membaca tekstur dan cara
pemakaiannya**. Jangan menyalin kode upstream WaifuMon dari repo mana pun; satu-
satunya sumber kode proyek ini adalah arsip Drive.

## 2. Skala piksel

- `--gba-px: 2px` adalah satu piksel GBA di layar. Jangan diubah menjadi nilai
  pecahan: huruf bitmap hanya tajam pada kelipatan bulat dari 16 unit em.
- Ukuran huruf hanya boleh `calc(var(--gba-px) * 8)` (16 px, huruf kecil),
  `* 16` (32 px, huruf normal), atau `* 24` (48 px, judul).
- Bingkai sembilan-potong memakai `border-image: url(...) 8 repeat` dengan
  lebar tepi `var(--gba-edge)` (16 px) untuk jendela besar dan
  `calc(var(--gba-px) * 4)` (8 px) untuk pelat kecil.
- `image-rendering: pixelated` wajib pada setiap gambar berskala.

## 3. Sedikit tembus pandang

Permintaan pemilik proyek: panel harus **sedikit** tembus pandang, bukan kaca
buram. Aturannya:

- isi panel `rgba(255,251,230,.86)` sampai `.92)`;
- di atas isi itu boleh ada satu lapis *dither* 1 px (`::after` dengan
  `background-size: 2px 2px`), tidak boleh gradien;
- tidak ada `backdrop-filter`, tidak ada `filter: blur()`;
- teks selalu `#383838` di atas kertas dan `#fffbe6` di atas tinta.

## 4. Huruf

- Huruf bitmap hanya dipakai untuk teks antarmuka. Untuk paragraf panjang
  (dokumen, README) pakai huruf sistem.
- Jangan memakai `font-synthesis`, `letter-spacing` pecahan, atau
  `text-transform` pada huruf bitmap: ketiganya merusak kisi piksel.
- Bayangan huruf ditulis manual: `text-shadow: 2px 2px 0 rgba(216,216,216,.85)`.
- Nama keluarga: `'Kaldera GBA'` (normal) dan `'Kaldera GBA Short'`.

## 5. Gerak

- Animasi pertarungan berjalan di kanvas 240×160 dengan langkah tetap 60 fps
  (`public/battle-anim.js`). Tidak ada animasi CSS untuk serangan.
- Setiap serangan memakai strip sprite vertikal: `cell = lebar`, `frames =
  tinggi / lebar`. Hitung ulang dari berkas, jangan dari angka hafalan.
- Animasi dihormati `prefers-reduced-motion`: bila aktif, efek langsung
  dilewati dan hanya hasil akhirnya yang tampil.

## 6. Bunyi dan masukan

- Tombol wajib bisa dijangkau `Tab`, `Enter`, dan `Space`; kursor ▶ hanya
  penanda visual, bukan satu-satunya penunjuk fokus.
- D-pad dan tombol A/B memakai `keybinds.js`; jangan menambah pendengar global
  baru di berkas lain.

## 7. Batas teknis

- Toolchain Rust **tersedia** di mesin kerja ini: `cargo 1.96.0` dan
  `rustc 1.96.0` di `C:\Users\user\.cargo\bin`. `cargo test` di `game_wasm/` dan
  `cargo build`/`cargo run` di `server/` boleh dipakai.
- Target `wasm32-unknown-unknown` **belum terpasang** (`rustup target list
  --installed` hanya memuat `x86_64-pc-windows-msvc`) dan `wasm-pack` belum ada.
  Jangan menjanjikan build WASM sebelum keduanya dipasang dengan
  `rustup target add wasm32-unknown-unknown` lalu memasang `wasm-pack`.
- `public/pkg/` masuk `.gitignore`, tetapi `public/app.js` mengimpor
  `./pkg/game_wasm.js` tepat setelah login. Klon bersih karena itu tidak bisa
  langsung dimainkan: bangun ulang dengan `wasm-pack build --target web
  --out-dir ../public/pkg` dari `game_wasm/`, dan jangan menghapus artefak yang
  sudah ada.
- `server/build.rs` memanggil `node journeys.mjs` dan `node habitats.mjs`, dan
  `server/src/simulation.rs` menjalankan `server/simulator/bridge.cjs`. Node 18+
  wajib ada sebelum `cargo build`/`cargo run` di `server/`.
- Aset GBA disusun di luar repo. `public/gba/manifest.json` adalah indeks yang
  di-commit; tambahkan entri dengan tangan bila ada berkas baru, dan jangan
  mengarang jumlah bingkai.

## 8. Sebelum commit

1. Tidak ada berkas uji (`font-test.html`, `*-preview.html`) di dalam `public/`.
   `public/` adalah akar `ServeDir` di `server/src/main.rs`, jadi berkas uji ikut
   tersaji di produksi.
2. Pesan commit memakai bentuk `area(lingkup): kalimat perintah`, ditulis dalam
   bahasa Indonesia.

## 9. Halaman luar permainan

Halaman di luar `index.html` — `trainer.html`, `audio.html`, `compare.html`,
`peta.html` — memuat dua lembar dengan urutan ini:

```html
<link rel="stylesheet" href="/gba/gba.css">
<link rel="stylesheet" href="/gba/gba-pages.css">
```

`gba.css` menyediakan token, jendela, dan komponen; `gba-pages.css` menyediakan
tata halaman (kepala papan tinta, kartu, tabel, tombol). Jangan menyalin aturan
itu ke `<style>` halaman, jangan memuat `gba-pages.css` di `index.html`, dan
jangan menambah berkas CSS halaman baru selama dua lembar ini cukup.

## 10. Sabuk perintah pertarungan

- Tinggi sabuk hanya boleh `calc(var(--gba-px) * 84)` lewat `--command-h` di
  `public/battle.css`. Jangan memakai `vh`, persen layar, atau `max-height` yang
  mengikuti isi.
- Jangan menulis `--command-h` dari JavaScript. `app.js` pernah melakukannya lewat
  `ResizeObserver` dan panel battle tumbuh 12 px setiap pengamatan sampai melewati
  tinggi layar.
- Kotak kiri dan kanan diatur berdasarkan posisi (`#panel > *:first-child` dan
  `:last-child`), bukan nama kelas, supaya kotak kiri tetap melebar dan kotak kanan
  tetap 400 px di sudut kanan.
- Latar arena memakai `background-repeat:no-repeat` dan `background-size:cover`
  pada `#battlefield`; tanpa itu gambar diulang.
- Penanda fokus memakai `box-shadow` ke dalam, bukan `outline`, karena
  `overflow:hidden` memotong outline menjadi garis.
