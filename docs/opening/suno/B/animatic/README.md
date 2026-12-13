# Cahaya Kedua · Animatic B

**[Pasang · Revisi ketiga](pasang/README.md)** · [Studi 100 video](pasang/gerak.md) · [Tinjauan adegan](pasang/visual.md)

[Arsip revisi kedua dengan Ayame](ayame/README.md). Catatan berikut khusus untuk animatic pertama.

Potongan pertama berdurasi **90 detik di 24 fps**. Gambar dan efek disusun untuk [rekaman B](https://suno.com/song/32c1af96-8421-4003-81a9-2cc96a22b0f3) berdasarkan [papan cerita 57 shot](../README.md). Video ini untuk tinjauan pribadi. MP3 dan hasil ekspor disimpan di luar repositori.

## Menonton

Buka `Tonton-B.html` di folder hasil ekspor. Pilih subtitle dwibahasa, Indonesia, atau Jepang dari kontrol video. Tombol F membuka layar penuh. Koma dan titik menjeda lalu menggeser waktu satu frame. File `Cahaya-Kedua-B.mp4` juga memuat ketiga trek subtitle yang dapat dipilih di pemutar yang mendukungnya.

## Isi potongan

| Waktu | Adegan | Gerak yang bisa ditinjau |
|---|---|---|
| 00:00–00:11 | Panggilan dari laut | Pantulan, lonceng Ayame, Shizuku mengangkat wajah dari partitur. |
| 00:11–00:28 | Peta dan jembatan | Benang merah, tulisan 待ってる, Aruna melambaikan tangan. |
| 00:28–00:44 | Hujan menuju Gua Prisma | Ketukan Kirana, pita Laras, efek hujan dan batu runtuh. |
| 00:44–00:56 | Tarikan tangan dan lomba | Pergelangan tertangkap, sembilan pose lari melewati empat musim. |
| 00:56–01:12 | Pintu kedua | Mio dan Mira, kipas Reina menutup, pertemuan di tengah arena. |
| 01:12–01:21 | Tangan MC dan salam | Kamera tenang, Aruna menjawab uluran tangan, salam melalui kaca. |
| 01:21–01:30 | Pertarungan ganda | Kedua rival berdampingan, lintasan air dan api, teluk, lalu judul. |

Sebagian adegan memakai pose yang ditahan dengan gerak kamera dan efek. Detail tangan, wajah, aksesori serta sinkronisasi bibir masih bisa berubah dalam pengerjaan gambar antara. Tiap panel sumber disiapkan pada 544 × 306 sebelum komposisi 1920 × 1080. Detail paling halus masih terlihat lunak saat gambar diperbesar.

## Sumber

- [Arahan gambar dan 17 lembar ilustrasi](arahan.md) memuat prompt ImageGen bawaan beserta acuan desain dari proyek.
- [plan.cjs](plan.cjs) menentukan waktu masuk, pose dan pembingkaian. Nomor cel 155 misalnya berarti lembar 15, gambar 5.
- [stage.cjs](stage.cjs) mengatur kamera, waktu gerak, pergantian musim dan penyatuan lapisan. F1201–1291 memakai latar lembar 14 dan pose terpisah pada lembar 12.
- [effects.cjs](effects.cjs) menggambar partikel, hujan, burung dan lintasan energi. [letters.cjs](letters.cjs) menambahkan pesan di peta serta judul.
- [render.cjs](render.cjs) menyiapkan panel dan mengekspor video dengan FFmpeg. [player.cjs](player.cjs) memasukkan tiga pilihan subtitle ke pemutar untuk browser.

## Render ulang

Gunakan Node.js, npm, FFmpeg dengan libx264, serta font Georgia dan Yu Gothic. Dari direktori ini jalankan perintah PowerShell berikut. Letakkan salinan asli rekaman B bernama `Nidome-no-Hikari-B.mp3` di direktori induk folder ekspor. Variabel `FILM` menentukan folder hasil. Variabel `FFMPEG` dapat diisi dengan lokasi lengkap berkas yang dapat dieksekusi bila perintah `ffmpeg` tidak tersedia di PATH.

```powershell
npm.cmd ci
$env:FILM = 'C:/WaifuMon-Opening/OP01-B/Film'
New-Item -ItemType Directory -Force -Path $env:FILM
node render.cjs
node player.cjs
```

Jalankan `node render.cjs stills 1075 1201 1476 1837 1936` untuk memeriksa frame tertentu dalam subfolder `checks`. Ekspor video memakai laju asli audio, menambah hening 80 milidetik di ujung dan menyimpan gambar F0 hingga F2159.
