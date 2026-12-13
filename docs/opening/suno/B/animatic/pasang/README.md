# Cahaya Kedua · Pasang

Revisi ketiga untuk **WaifuMon: Rival Kaldera** memakai [rekaman B](https://suno.com/song/32c1af96-8421-4003-81a9-2cc96a22b0f3). Durasi 90 detik, 2.160 frame progresif pada 24 fps. Ada 55 potongan gambar. Nomor frame dimulai dari nol.

- [Studi 100 video opening](gerak.md) memuat sumber, tahun, posisi cuplikan, dan pengamatan gerak per video.
- [Pembandingan dengan dua opening Kage no Jitsuryokusha](gaya.md) menguraikan pilihan garis, nilai terang, busana dan gerak.
- [Tinjauan visual](visual.md) memuat 119 butir dengan rentang frame.
- [Pengujian dan riwayat perbaikan](validasi.md) memuat 119 hasil gerak model dan 50 hasil pemeriksaan ekspor serta pemutar.

## Menonton

Buka `Tonton-Pasang.html` di samping `Cahaya-Kedua-Pasang.mp4`. Tekan F untuk layar penuh. Koma dan titik untuk mundur atau maju satu frame. Pilih takarir Jepang, Indonesia, atau keduanya dari kontrol video.

Di `Tinjau-Pasang.html`, pilih catatan untuk mengulang potongannya. Cari nama tokoh atau nomor V, atur kecepatan, gunakan tombol panah untuk melangkah satu frame dan spasi untuk jeda. Suara pada halaman tinjauan dimulai dalam keadaan mati.

## Arah adegan

| Detik | Frame | Adegan dan musik |
|---|---|---|
| 0–4,88 | 0–116 | Feri mendekati Kaldera di atas nada pembuka. Di menara, Ayame menarik tali lonceng lalu melihat ke laut. |
| 4,88–11,17 | 117–267 | MC mengangkat tangan di jendela. Pada pertanyaan pertama, Shizuku bernyanyi di geladak, Akari mengangkat lentera. |
| 11,17–17,13 | 268–410 | Di kabin, Furina mencicipi kue dan angin mengangkat peta. Lipatan kertas beralih ke benang yang direntangkan Maira. |
| 17,13–21,83 | 411–523 | Aruna menunjukkan rute kepada MC. Sudut pandang turun ke tulisan 待ってる. |
| 21,83–27,67 | 524–663 | Ayame mendahului MC. Potongan di tinggi sol sepatu kembali ke sudut lebar. Ayame menoleh kemudian melambai ketika lirik menyebut ujung jembatan. |
| 27,67–33,58 | 664–805 | Pukulan Kirana dan tarikan pita Laras mendahului hujan di jembatan. |
| 33,58–40,96 | 806–982 | Yuzuki berlindung di bawah daun. Frieren mengeringkan kaus kaki dan Sienna memunculkan kompas dengan membuka buku. |
| 40,96–47,42 | 983–1137 | Batu pecah, kaki MC kehilangan pijakan. Ayame membungkuk, meraih, lalu menarik MC pada reff pertama. |
| 47,42–50,04 | 1138–1200 | Ratih mengangkat lintasan bintang ke langit. Gerak melingkar menjadi jembatan ke empat musim. |
| 50,04–56,25 | 1201–1349 | Langkah berlanjut dari bunga ke salju. Ketika lirik berubah dari ingin menyalip ke ingin berlari bersama, MC mendekati Ayame. |
| 56,25–63,08 | 1350–1513 | Mio menggerakkan jarum jam, Mira melambungkan koin dan Reina menutup kipas lalu membungkuk. |
| 63,08–66,79 | 1514–1602 | Dua pelari berpapasan di pintu Liga. Kerumunan memisah. Bayangan bertemu lagi di atas kompas. |
| 66,79–73,33 | 1603–1759 | Peta di udara, ingatan tentang gua, lalu mata mereka bergantian. MC menangkap sudut peta dan mengulurkan tangan. |
| 73,33–78,46 | 1760–1882 | Ayame merespons lebih lambat. Jari menutup, lalu pandangan mereka bertemu. |
| 78,46–81,42 | 1883–1953 | MC dan Ayame menjawab dua frasa terakhir dari feri dan menara. |
| 81,42–85,25 | 1954–2045 | Di arena, dua gerak melempar beralih ke tatapan terbelah dan dua burung cahaya. |
| 85,25–90 | 2046–2159 | Burung kembali terlihat di laut. Ilustrasi akhir ditahan dari F2084, dengan judul, cahaya dan partikel bergerak. |

## Implementasi

`film.cjs` mengatur urutan. `cast.cjs` memutar dada terhadap pinggul. `studio.cjs` memecahkan sudut siku dan lutut dalam ruang tiga dimensi. `limbs.cjs` menggambar anggota tubuh dan tumpuan sepatu. `portrait.cjs`, `wardrobe.cjs` dan `costume.cjs` memisahkan wajah, beberapa lapis rambut, kerah, lengan, lipatan, dan ornamen. `portraits.cjs` mengatur akting dan benda masing-masing pemeran. `contact.cjs` menangani jari saat bersentuhan. `sprint.cjs`, `surge.cjs` dan `light.cjs` mengatur lari, arena, sayap burung dan pencahayaan.

Film memakai animasi prosedural 2D. Setiap frame dihitung ulang dari pose dan kurva gerak. Beberapa latar lukis, objek, dan efek lingkungan berasal dari produksi sebelumnya. Ilustrasi baru `malam.png` digunakan untuk kartu judul saja. [Arahan ilustrasi](arah.md) mengacu pada potret game. Tidak ada cuplikan anime referensi dalam film.

## Membangun dari folder ini

Gunakan Node.js dengan paket induk, FFmpeg dengan libx264 dan filter curves, Python dengan numpy, scipy dan playwright. Untuk pengujian, jalankan `python -m playwright install chromium` atau arahkan variabel CHROME ke Chrome lokal. Set FFMPEG bila program belum ada di PATH. Letakkan MP3 versi B satu tingkat di atas direktori ekspor. Berkas audio dan ekspor tetap lokal.

```powershell
$env:FILM = 'C:\WaifuMon-Opening\OP01-B\Pasang'
New-Item -ItemType Directory -Path $env:FILM -Force
npm ci --prefix ..
node audit.cjs
node player.cjs
node render.cjs
python verify.py
python ukur.py "$env:FILM\Cahaya-Kedua-Pasang.mp4"
```

Audit menyimpan `audit.json` dan `video.json` bersama hasil ekspor. Untuk memeriksa pose sebelum koreksi warna akhir, jalankan `node render.cjs stills 571 585 604`. Gunakan pemutar untuk menilai warna akhir dan takarir.
