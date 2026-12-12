# Cahaya Kedua · Ayame

Ayame mengajak MC berlomba. Setiap kali dia unggul, dia malah menunggu. Di Gua Prisma kita mengerti alasannya. Di arena, MC punya kesempatan untuk membalas.

**[Lagu B](https://suno.com/song/32c1af96-8421-4003-81a9-2cc96a22b0f3) · 90 detik · 24 fps · 1920 × 1080**
[Catatan visual untuk 109 opening dan empat studi gerak](referensi.md) · [Lima lembar latar dan arahan gambar](latar/README.md) · [Teks Jepang dan Indonesia](../../B-ja-id.srt)

## Menonton

Buka `Tonton-Ayame.html` di folder hasil ekspor bersama `Cahaya-Kedua-Ayame.mp4`. Tekan **F** untuk layar penuh. Saat menjeda, gunakan koma untuk mundur satu frame dan titik untuk maju satu frame. Pemutar menyalakan teks dwibahasa saat dibuka. Kontrol video juga menyediakan pilihan Indonesia, Jepang, atau tanpa teks.

## Urutan versi Ayame

Batas akhir mengikuti awal rentang berikutnya. Nomor frame dimulai dari nol. Aruna membawakan peta. Pada versi ini Ayame menjadi rival yang paling dekat dengan MC.

| Frame | Mulai | Gerak utama |
|---|---|---|
| 0–116 | 00:00,000 | Feri melewati teluk. Ayame menurunkan berat tubuh ketika menarik lonceng, lalu menoleh ke laut. |
| 117–267 | 00:04,875 | MC mengangkat telapak ke jendela. Shizuku menyanyi di geladak. Akari mengayun lentera dan bayang burung melintas. |
| 268–360 | 00:11,167 | Furina mencicipi kue. Sudut peta bergerak di meja. |
| 361–523 | 00:15,042 | Maira menarik benang. Aruna menyerahkan peta kepada MC. Tangannya mengikuti tulisan 待ってる. |
| 524–663 | 00:21,833 | Ayame mendahului MC, menoleh saat berlari, lalu melambai di ujung jembatan. |
| 664–805 | 00:27,667 | Kirana bergantian memukul drum. Laras mengangkat pita saat angin berubah. Kedua pelari memasuki hujan. |
| 806–982 | 00:33,583 | Yuzuki menahan air dengan daun lebar. Frieren mengeringkan kaus kaki. Sienna membuka segel dari buku. |
| 983–1137 | 00:40,958 | Tepi batu runtuh. Ayame mencondongkan badan dan mengulurkan tangan. Jari mengunci pada aksen reff, lalu ia menarik MC naik. |
| 1138–1200 | 00:47,417 | Ratih mengangkat dan memutar cakram bintang. |
| 1201–1349 | 00:50,042 | Musim berganti di F1226, F1251 dan F1276. Langkah keduanya berlanjut melintasi potongan. MC mengejar sampai sejajar. |
| 1350–1513 | 00:56,250 | Mio menyetel jam, Mira melontarkan keping perunggu, Reina menutup kipas lalu membungkuk. |
| 1514–1759 | 01:03,083 | Dua bayangan bertemu di pintu arena. Lembaran peta dan ingatan tentang gua menyela tatapan mereka. |
| 1760–1882 | 01:13,333 | Saat musik menipis, MC membuka tangan dan menunggu. Ayame mendekat. Jemari menutup sebelum kedua tangan terangkat bersama. |
| 1883–1953 | 01:18,458 | MC mengucapkan ただいま. Ayame menjawab おかえり dari menara. |
| 1954–2159 | 01:21,417 | Keduanya mengarahkan serangan ke tengah arena. Dua lintasan berpilin, disusul cahaya mercusuar dan judul di atas teluk. |

## Cara gambar bergerak

- [film.cjs](film.cjs) mengurutkan adegan. [ensemble.cjs](ensemble.cjs) mengatur aksi tiap pemeran pendukung.
- [motion.cjs](motion.cjs) menghitung letak sendi, menekuk jari dan menggambar ulang pakaian. Saat berlari, satu siklus berlangsung 16 frame. Kedua kaki bergantian setelah delapan frame. Posisi telapak dihitung terhadap papan yang melintas.
- [face.cjs](face.cjs) menggambar wajah, arah mata, garis kelopak, mulut, rambut dan aksesori. [ink.cjs](ink.cjs) memuat palet dan fungsi gambar.
- [objects.cjs](objects.cjs) mengatur kapal, lonceng, papan jembatan, dua adegan genggaman dan lintasan serangan.
- [render.cjs](render.cjs) membaca 20 lukisan latar baru dan sebagian lembar 14 versi awal. Latar diambil pada ukuran tetap. Gambar tokoh dibuat di resolusi ekspor setiap frame. Latar baru bersumber dari panel sekitar 836 × 470 piksel sehingga teksturnya lebih lembut daripada garis karakter.

Gerak bibir kedua salam mengikuti waktu suku kata secara manual. Tangan dan sudut pandang tubuh masih merupakan penyederhanaan dua dimensi. Bentuk dasar wajah dan tubuh dipakai bersama, sementara warna, rambut, aksesori, pakaian, ekspresi dan geraknya bervariasi.

## Render lokal

Gunakan Node.js, FFmpeg dengan libx264, Georgia dan Yu Gothic. Letakkan berkas audio asli `Nidome-no-Hikari-B.mp3` satu folder di atas direktori ekspor. MP3 dan MP4 untuk tinjauan lokal disimpan di luar Git. Dari folder ini jalankan perintah berikut di PowerShell.

```powershell
npm.cmd ci --prefix ..
$env:FILM = 'C:/WaifuMon-Opening/OP01-B/Ayame'
New-Item -ItemType Directory -Force -Path $env:FILM
node test.cjs
node render.cjs
node player.cjs
```

Bila perlu, isi `$env:FFMPEG` dengan path lengkap FFmpeg. Untuk meninjau langkah, jalankan dua perintah ini dan buka `checks/board.jpg` di folder ekspor.

```powershell
node render.cjs stills (1201..1216)
node review.cjs (1201..1216)
```
