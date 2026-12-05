# GBA UI — catatan teknis

Dokumen ini menjelaskan bagaimana lapisan web Kaldera dibuat ulang mengikuti
antarmuka Game Boy Advance, aset apa yang dipakai, dan bagaimana mengubahnya
tanpa merusak kisi piksel.

## Peta berkas

```
public/gba/
  gba.css          sistem desain: palet, jendela sembilan-potong, daftar, bar
  gba.js           pencetak huruf, kursor ▶, pengatur bar, penggambar strip
  frames/          8 bingkai text_window dari pokeemerald
  fonts/           KalderaGBA-Regular.ttf, KalderaGBA-Short.ttf
  battle/          15 panel battle_interface (latar hitam sudah transparan)
  anim/            84 strip sprite battle_anims
  manifest.json    indeks aset (nama, ukuran, jumlah bingkai, sel)
public/battle-anim.js   mesin animasi serangan 240x160
public/gba-preview.html ruang uji manual (bukan bagian rilis)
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
`charmap.txt` menunjuk satu sel. Huruf dibangun menjadi TTF oleh
`_incoming/build_font.py`:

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

## Menambah aset baru

```powershell
python _incoming/stage_gba.py
```

Skrip mengunduh dari `pret/pokeemerald`, membuat latar hitam menjadi
transparan, menulis ulang `public/gba/manifest.json`, dan melaporkan aset yang
404. Strip animasi selalu vertikal: `cell = lebar`, `frames = tinggi / lebar`.
