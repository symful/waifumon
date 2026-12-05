# GBA UI — catatan teknis

Dokumen ini menjelaskan bagaimana lapisan web Kaldera dibuat ulang mengikuti
antarmuka Game Boy Advance, aset apa yang dipakai, dan bagaimana mengubahnya
tanpa merusak kisi piksel.

## Peta berkas

```
public/gba/
  gba.css          sistem desain: palet, jendela sembilan-potong, daftar, bar
  gba-pages.css    tata halaman luar permainan (trainer, audio, compare, peta)
  gba.js           pencetak huruf, kursor ▶, pengatur bar, penggambar strip
  frames/          8 bingkai text_window dari pokeemerald
  fonts/           KalderaGBA-Regular.ttf, KalderaGBA-Short.ttf
  battle/          15 panel battle_interface (latar hitam sudah transparan)
  anim/            84 strip sprite battle_anims
  manifest.json    indeks aset (nama, ukuran, jumlah bingkai, sel)
public/battle-anim.js   mesin animasi serangan 240x160
```

## Palet

| Token | Nilai | Asal |
| --- | --- | --- |
| `--gba-ink` | `#383838` | warna huruf GBA `(56,56,56)` |
| `--gba-shadow` | `#d8d8d8` | bayangan huruf `(216,216,216)` |
| `--gba-paper` | `#fffbe6` | kertas jendela `(255,251,230)` |
| `--gba-gold` | `#f2c464` | sorot pilihan |
| `--gba-rust` | `#b34831` | penanda aktif |
| `--gba-teal` | `#2c5f57` | tinta panel |
| `--gba-hp-*` | hijau / kuning / merah | ambang HP GBA |

## Jendela sembilan-potong

Setiap bingkai `frame-0N.png` berukuran 24×24 dengan potongan 8 px. Dipasang
sebagai `border-image` pada elemen semu `::before` selebar `--gba-edge`:

```css
.console::before{
  content:"";position:absolute;inset:0;
  border-style:solid;border-width:var(--gba-edge);
  border-image:url('/gba/frames/frame-04.png') 8 repeat;
  image-rendering:pixelated;pointer-events:none;
}
```

Isi jendela memakai `padding` yang lebih besar dari lebar tepi, karena bingkai
digambar **di dalam** kotak elemen.

## Huruf bitmap

`latin_normal.png` adalah atlas 16×16 sel berukuran 16 px. Setiap byte dari
`charmap.txt` menunjuk satu sel. Huruf dibangun menjadi TTF di luar repo; yang tersimpan di sini hanya hasilnya
(`public/gba/fonts/*.ttf`) dan `public/gba/manifest.json`.
Aturan bangun yang dipakai skrip tersebut:

- `unitsPerEm = 16`, satu piksel sel = satu unit;
- garis dasar dideteksi otomatis (12 untuk normal, 11 untuk short);
- setiap piksel gelap menjadi satu kotak penuh (bukan garis luar), sehingga
  huruf tetap berisi saat diperbesar;
- lebar maju diambil dari `gFontNormalLatinGlyphWidths[byte]`;
- **lsb pada `hmtx` harus sama dengan `xMin`** — bila tidak, peramban menggeser
  huruf sejauh lebar majunya dan huruf saling menimpa.

Karena itu ukuran huruf wajib kelipatan bulat 16 px. Pada 24 px atau 40 px,
kisi piksel pecahan membuat batang 1 unit hilang.

## Animasi serangan

`animateMove(field, source, target, effect, move)`:

1. memuat `manifest.json` dan strip yang dibutuhkan;
2. membuat kanvas `.move-fx` berukuran 240×160 di atas arena;
3. setiap 1/60 detik menggambar bingkai strip pada posisi interpolasi dari
   sumber ke sasaran;
4. menambahkan kilat dan getar pada sasaran, lalu menghapus kanvas.

Tabel `MOVE_TABLE` memilih strip per jurus (Flamethrower, Hydro Pump, Leaf
Storm, Moonblast, Stone Edge, dan seterusnya); `TYPE_TABLE` menjadi cadangan
berdasarkan tipe. Nama strip yang tidak ada di manifes akan dilewati, jadi
menambah serangan cukup dengan menambah baris tabel.

## Kursor dan pencetakan

- `printText(node, text, {framesPerGlyph})` mencetak satu huruf setiap dua
  bingkai (30 huruf/detik) dan mengembalikan fungsi untuk menyelesaikan teks
  seketika — itulah yang dipanggil saat pemain menekan A pada percakapan.
- `gbaCursor(container)` memindahkan ▶ mengikuti panah/WASD dan mengembalikan
  fungsi pelepas.
- `setBar(bar, value, max)` mengatur `transform:scaleX()` dan kelas warna pada
  ambang 50% dan 20%.

## Halaman luar

Halaman di luar `index.html` memakai dua lembar, bukan satu. Urutan pemuatan
penting karena `gba-pages.css` membaca token dari `gba.css`.

```html
<link rel="stylesheet" href="/gba/gba.css">
<link rel="stylesheet" href="/gba/gba-pages.css">
```

| Halaman | Isi | Lembar |
| --- | --- | --- |
| `public/index.html` | permainan | `gba.css` saja |
| `public/trainer.html` | galeri sprite dan gerak | `gba.css` + `gba-pages.css` |
| `public/audio.html` | ruang dengar | `gba.css` + `gba-pages.css` |
| `public/compare.html` | perbandingan visual | `gba.css` + `gba-pages.css` |
| `public/peta.html` | atlas kawasan | `gba.css` + `gba-pages.css` |

`gba-pages.css` mengatur badan halaman, kepala papan tinta, kartu, tabel, dan
tombol untuk halaman luar. Jangan memuatnya di `index.html` dan jangan menyalin
aturannya ke `<style>` per halaman. Berkas uji manual bukan halaman rilis:
`public/` adalah akar `ServeDir` di `server/src/main.rs`, jadi berkas itu ikut
tersaji bila tidak dihapus sebelum rilis.

## Menambah aset baru

Aset GBA disusun di luar repo, lalu `public/gba/manifest.json` diperbarui dengan
tangan dan ikut di-commit bersama berkasnya.

Skrip mengunduh dari `pret/pokeemerald`, membuat latar hitam menjadi
transparan, menulis ulang `public/gba/manifest.json`, dan melaporkan aset yang
404. Bila skrip tidak tersedia, tambahkan berkas ke `frames/`, `battle/`, atau
`anim/` lalu tulis entri `manifest.json` dengan tangan; jumlah bingkai strip
dihitung dari berkas (`frames = tinggi / lebar`), bukan dari angka hafalan.

## Cara memverifikasi dengan server hidup

1. Bangun modul WASM bila `public/pkg/` kosong (folder itu `.gitignore`):
   `cd game_wasm && wasm-pack build --target web --out-dir ../public/pkg`.
2. Jalankan server dari `server/`: `cargo run --locked`. Port bawaan
   `0.0.0.0:3000` (variabel `VALLEY_BIND`); set `VALLEY_BIND=127.0.0.1:3000`
   bila ingin loopback saja.
3. Buka halaman uji komponen, lalu periksa jendela sembilan-potong,
   pelat HP, percakapan yang dicetak per huruf, dan satu serangan di kanvas
   240×160.
4. Buka DevTools → Network, muat ulang. Tidak boleh ada 404 untuk
   `/gba/manifest.json`, `/gba/frames/*`, `/gba/fonts/*.ttf`, `/gba/anim/*`, atau
   `/gba/battle/*`.
5. Buka `http://127.0.0.1:3000/trainer.html` dan `audio.html` untuk memastikan
   `gba-pages.css` termuat setelah `gba.css`.
6. Hapus atau blokir berkas uji sebelum menyalin `public/` ke `deploy/`.

## Sabuk perintah pertarungan

Tata letak battle diatur `public/battle.css`, bukan `style.css`, karena
`#menu` dipakai ulang sebagai sabuk perintah.

| Bagian | Aturan | Nilai |
| --- | --- | --- |
| Tinggi sabuk | `#game.in-battle{--command-h}` | `calc(var(--gba-px) * 84)` = 168 px, tetap |
| Konsol | `#game.in-battle .console` | satu kolom, latar transparan, tanpa `::before` |
| Susunan kotak | `#game.in-battle #panel` | flex baris, `align-items:stretch` |
| Kotak kiri (giliran) | `#panel > *:first-child` | `flex:1 1 auto`, melebar |
| Kotak kanan (jurus) | `#panel > *:last-child` | `flex:0 0 calc(var(--gba-px) * 200)` = 400 px |
| Bingkai | `.battle-copy::before`, `.battle-choices::before` | `frame-02`, irisan 8, tepi `calc(var(--gba-px) * 4)` |
| Latar arena | `#battlefield` | `background-repeat:no-repeat; background-size:cover` |

Empat hal yang mudah terulang dan harus dijaga:

1. Tinggi sabuk tidak boleh memakai `vh` atau persen. `app.js` pernah menulis
   `--command-h` dari `ResizeObserver`, dan CSS yang membaca variabel itu membuat
   panel tumbuh 12 px setiap pengamatan sampai 1.308 px. Penulisan dari JS sudah
   dihentikan; jangan dihidupkan lagi.
2. Latar battle dipasang mesin sebagai `background-image` pada `#battlefield`.
   Tanpa `no-repeat` + `cover`, gambar yang lebih kecil dari lapangan diulang
   tiga kali.
3. Penanda fokus tombol memakai `outline` global dengan `outline-offset` negatif.
   Di dalam `overflow:hidden` outline itu terpotong menjadi satu garis, jadi daftar
   jurus memakai `box-shadow` ke dalam.
4. Navigasi panah di `app.js` dulu melompat dua langkah karena sisa tata letak dua
   kolom. Sekarang satu langkah per tekan.
