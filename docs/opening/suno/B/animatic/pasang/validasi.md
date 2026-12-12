# Pemeriksaan Pasang

Film yang diperiksa adalah `Cahaya-Kedua-Pasang.mp4` dengan SHA-256 `d858f46826e8d45fe40a878a5b2c9107408b11fbed0a56618f0b5776c6ed2a00`.

| Kelompok | Hasil | Cara memeriksa |
|---|---:|---|
| [Visual](visual.md) | 119 dari 119 | Penilaian pada rentang gambar. Bisa diulang melalui Tinjau-Pasang.html. |
| [Gerak model](audit.cjs) | 119 dari 119 | Posisi sendi, tangan, arah tatapan, langkah, keterlibatan tokoh dan alur. Lima syarat dasar diuji terpisah pada setiap tokoh. |
| [Hasil ekspor](verify.py) | 50 dari 50 | Dekode seluruh gambar, waktu presentasi, terang, ritme, sampel suara, takarir dan pemutaran di Chrome. |

Satu butir lulus berarti syarat spesifik yang tertulis terpenuhi. Hasil visual merupakan penilaian kreatif. [Pembanding Kage](gaya.md) mendokumentasikan perbedaannya. Daftar 100 video dipisahkan dari hitungan tes.

## Perbaikan yang diuji kembali

| Temuan | Perubahan | Bukti |
|---|---|---|
| Kepala terlalu besar dan sambungan bahu terbuka pada versi awal | Ulangi proporsi, tutup pangkal lengan dengan lipatan, pisahkan pakaian dari bentuk anggota tubuh. | F524–548, F1201–1291 |
| Laras menarik pita dengan dada nyaris tidak berubah posisi | Gerakkan sumbu bahu dan pinggang dulu, biarkan pita melewati bagian bawah wajah. | F723–772, rentang kemiringan 0,184733 radian |
| Dua pelari sempat mengulang fase langkah yang sama saat berdekatan | Geser fase Ayame pada lintasan empat musim dan pertahankan posisi pijakan relatif pada papan. | F1201–1291 |
| Jari Shizuku keluar kiri dan ujung daun melintas di mata Yuzuki | Pendekkan jangkauan tangan Shizuku. Pindahkan pangkal daun ke samping dan kecilkan bidang daun. | F205–217, F825–849 |
| Tangan MC menutupi awal pesan | Batasi jangkauan, rilekskan jari dan pertahankan ruang di kiri tulisan. | F505–523 |
| Tangan Ayame di luar gambar saat meraih | Naikkan posisi bahu dan ubah lintasan pergelangan. | F1044–1049 |
| Dua kepalan di gambar lebar tidak terbaca sebagai genggaman | Gunakan dua pergelangan hasil proyeksi untuk menempatkan satu gambar genggaman dengan jari saling menutup. | F1084–1137, jarak 67,999935 sampai 68,000058 unit |
| Bayangan awal tampak seperti dua silinder | Pakai pose lengkap untuk siluet dan pisahkan jalur kaki pelari. | F1514–1602 |
| Bidang putih sedikit dan peralihan aksi datar di uji pertama | Ubah kurva warna, cahaya dari pintu dan panggung, tambah potongan kaki, pertemuan tatapan dan lintasan burung. | F549–562, F1514–1577, F1994–2022 |
| Pemutar menyembunyikan daftar frasa saat jalur dimatikan | Aktifkan mode tersembunyi untuk menghitung isi setiap jalur, lalu pulihkan pilihan semula. | Tiga jalur masing-masing 20 frasa |

## Pengukuran

Dalam pengujian model ada 4570 perhitungan lengan dan 1916 perhitungan kaki. Pada rencana langkah jembatan terdapat 218 sampel kontak telapak dari 49 fase tumpuan, dengan galat pergeseran di bawah 0,001 unit. Ini mengukur pivot geometris, sehingga pemeriksaan ujung sepatu dan bayangannya tetap dilakukan secara visual. Satuan posisi merujuk ke kanvas kerja 1280 × 720 sebelum penggambaran 1920 × 1080.

Setelah pemotongan antarsudut kamera dikecualikan, perpindahan sendi lengan terbesar 95,83 unit terjadi di F546. Panjang acuan lengan bawah 194 unit. Perubahan rerata terang satu langkah terbesar dalam satu adegan adalah 27,23 pada skala 0–255. Pengujian ini menyaring lompatan teknis. Kealamian gerak tetap dinilai dari rangkaian pose.

| Pemeran | Frame aktor di luar montase F1514–1602 | Awal | Akhir | Rentang arah muka | Jarak tangan kiri | Jarak tangan kanan |
|---|---:|---:|---:|---:|---:|---:|
| Ayame | 607 | 66 | 2045 | 0,94 | 13596,7 | 12634,4 |
| MC | 600 | 117 | 2045 | 0,87 | 11592,3 | 11602,8 |
| Shizuku | 60 | 158 | 217 | 0,52 | 273,5 | 265,6 |
| Akari | 50 | 218 | 267 | 0,39 | 324,6 | 265,2 |
| Furina | 63 | 268 | 330 | 0,40 | 484,5 | 0,0 |
| Maira | 50 | 361 | 410 | 0,46 | 261,7 | 233,2 |
| Aruna | 59 | 411 | 469 | 0,40 | 191,7 | 194,6 |
| Kirana | 59 | 664 | 722 | 0,40 | 928,5 | 896,7 |
| Laras | 50 | 723 | 772 | 0,27 | 284,7 | 250,4 |
| Yuzuki | 59 | 806 | 864 | 0,31 | 119,6 | 271,4 |
| Frieren | 58 | 865 | 922 | 0,34 | 132,6 | 299,4 |
| Sienna | 60 | 923 | 982 | 0,34 | 35,8 | 214,0 |
| Ratih | 63 | 1138 | 1200 | 0,51 | 267,1 | 165,9 |
| Mio | 52 | 1350 | 1401 | 0,43 | 163,4 | 159,4 |
| Mira | 50 | 1402 | 1451 | 0,28 | 268,0 | 125,0 |
| Reina | 62 | 1452 | 1513 | 0,38 | 160,6 | 21,6 |

Awal dan akhir menunjukkan kemunculan pertama dan terakhir di luar montase. Beberapa tokoh muncul terputus. Rentang arah muka pada skala 0–1 dari depan ke profil. Jarak tangan dihitung terhadap badan dalam koordinat model. Lengan yang menjaga piring Furina berada pada posisi tetap relatif terhadap tubuh. Pergerakan terlihat dari perubahan postur dan tangan lain yang membawa sendok.

| Awal sampel | Selisih sampel | Korelasi dua detik |
|---:|---:|---:|
| 0 | 0 | 0,999979 |
| 524 | 0 | 0,999587 |
| 1075 | 0 | 0,999007 |
| 1476 | 0 | 0,999097 |
| 1879 | 0 | 0,999485 |
| 2084 | 0 | 0,999407 |

Audio AAC dan sumber diukur pada 48 kHz. Korelasi menguji enam jendela dua detik, termasuk masuk reff dan penutup. Seluruh 60 frasa dari tiga jalur diperiksa kembali terhadap SRT.

## Gerak model

- [x] **G001** Aruna punya setidaknya 40 frame di luar montase siluet
- [x] **G002** Aruna menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G003** Aruna berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G004** Aruna menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G005** Aruna melewati minimal satu kedipan
- [x] **G006** Kirana punya setidaknya 40 frame di luar montase siluet
- [x] **G007** Kirana menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G008** Kirana berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G009** Kirana menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G010** Kirana melewati minimal satu kedipan
- [x] **G011** Laras punya setidaknya 40 frame di luar montase siluet
- [x] **G012** Laras menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G013** Laras berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G014** Laras menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G015** Laras melewati minimal satu kedipan
- [x] **G016** Ratih punya setidaknya 40 frame di luar montase siluet
- [x] **G017** Ratih menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G018** Ratih berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G019** Ratih menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G020** Ratih melewati minimal satu kedipan
- [x] **G021** Maira punya setidaknya 40 frame di luar montase siluet
- [x] **G022** Maira menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G023** Maira berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G024** Maira menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G025** Maira melewati minimal satu kedipan
- [x] **G026** Ayame punya setidaknya 40 frame di luar montase siluet
- [x] **G027** Ayame menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G028** Ayame berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G029** Ayame menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G030** Ayame melewati minimal satu kedipan
- [x] **G031** Yuzuki punya setidaknya 40 frame di luar montase siluet
- [x] **G032** Yuzuki menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G033** Yuzuki berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G034** Yuzuki menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G035** Yuzuki melewati minimal satu kedipan
- [x] **G036** Akari punya setidaknya 40 frame di luar montase siluet
- [x] **G037** Akari menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G038** Akari berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G039** Akari menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G040** Akari melewati minimal satu kedipan
- [x] **G041** Mio punya setidaknya 40 frame di luar montase siluet
- [x] **G042** Mio menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G043** Mio berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G044** Mio menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G045** Mio melewati minimal satu kedipan
- [x] **G046** Reina punya setidaknya 40 frame di luar montase siluet
- [x] **G047** Reina menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G048** Reina berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G049** Reina menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G050** Reina melewati minimal satu kedipan
- [x] **G051** Shizuku punya setidaknya 40 frame di luar montase siluet
- [x] **G052** Shizuku menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G053** Shizuku berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G054** Shizuku menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G055** Shizuku melewati minimal satu kedipan
- [x] **G056** Furina punya setidaknya 40 frame di luar montase siluet
- [x] **G057** Furina menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G058** Furina berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G059** Furina menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G060** Furina melewati minimal satu kedipan
- [x] **G061** Sienna punya setidaknya 40 frame di luar montase siluet
- [x] **G062** Sienna menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G063** Sienna berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G064** Sienna menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G065** Sienna melewati minimal satu kedipan
- [x] **G066** Frieren punya setidaknya 40 frame di luar montase siluet
- [x] **G067** Frieren menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G068** Frieren berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G069** Frieren menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G070** Frieren melewati minimal satu kedipan
- [x] **G071** MC punya setidaknya 40 frame di luar montase siluet
- [x] **G072** MC menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G073** MC berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G074** MC menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G075** MC melewati minimal satu kedipan
- [x] **G076** Mira punya setidaknya 40 frame di luar montase siluet
- [x] **G077** Mira menggerakkan tangan relatif terhadap dada lebih dari 90 unit
- [x] **G078** Mira berganti arah wajah sedikitnya 0,15 pada skala rotasi
- [x] **G079** Mira menggerakkan sumbu tubuh di luar perubahan posisi kamera
- [x] **G080** Mira melewati minimal satu kedipan
- [x] **G081** Semua panjang lengan tetap
- [x] **G082** Semua panjang kaki tetap
- [x] **G083** Pergelangan dan ujung betis terhubung
- [x] **G084** Minimal 40 siklus penopang
- [x] **G085** Minimal 150 kontak telapak
- [x] **G086** Pivot kaki menapak bergerak kurang dari 0,25 piksel
- [x] **G087** Tinggi pijakan berjarak di bawah 0,25 unit
- [x] **G088** Ada fase kedua kaki terangkat
- [x] **G089** Kaki berayun tidak masuk ke lantai
- [x] **G090** Ujung kaki memutar sewaktu mulai melayang
- [x] **G091** Tidak ada koordinat non-finit
- [x] **G092** Batas potongan kronologis
- [x] **G093** Tidak ada loncatan satu lengan utuh dalam satu frame
- [x] **G094** Perubahan laju siku dan pergelangan di bawah sepertiga lengan bawah per frame kuadrat
- [x] **G095** Kelopak melalui posisi antara sebelum menutup
- [x] **G096** Arah kepala Ayame berputar dari profil ke depan
- [x] **G097** Dua tokoh melintasi pintu arena dengan arah berlawanan
- [x] **G098** Peran berbalik. MC yang mengulurkan tangan setelah kilas balik
- [x] **G099** Kedua tokoh tetap terpisah di depan kamera setelah meraih tangan
- [x] **G100** Kelopak MC dan Ayame tidak menutup serempak pada adegan akhir
- [x] **G101** Arah langkah mengikuti titik pijak di sepanjang jembatan
- [x] **G102** Seluruh 2160 frame diperiksa
- [x] **G103** Ayame mengawali adegan karakter
- [x] **G104** Aruna muncul di bagian peta
- [x] **G105** Penyelamat di gua adalah Ayame
- [x] **G106** Bidang burung cahaya bebas dari lapisan aktor
- [x] **G107** Dua tokoh saja pada aksi akhir
- [x] **G108** F205–217 siluet telapak dan jari Shizuku berada di dalam bidang
- [x] **G109** F622–663 siluet telapak dan jari Ayame berada di dalam bidang
- [x] **G110** F1934–1953 siluet telapak dan jari Ayame berada di dalam bidang
- [x] **G111** F151–157 siluet telapak dan jari MC berada di dalam bidang
- [x] **G112** F1917–1923 siluet telapak dan jari MC berada di dalam bidang
- [x] **G113** F1754–1759 siluet telapak dan jari MC berada di dalam bidang
- [x] **G114** F1044–1049 siluet telapak dan jari Ayame berada di dalam bidang
- [x] **G115** Pegangan kedua pergelangan di gua tidak putus
- [x] **G116** Pergelangan tangan terangkat ketika Ayame menarik MC
- [x] **G117** Jarak ke Ayame berkurang sepanjang keempat musim
- [x] **G118** Arah ayunan kaki dua pelari tidak disalin pada fase yang sama
- [x] **G119** Arah gerak kedua tangan Kirana bergantian ketika memukul

## Hasil ekspor

- [x] **E001** Dekode penuh menghasilkan 2160 gambar
- [x] **E002** Video H.264 1920 × 1080
- [x] **E003** Ruang warna BT.709 dan 4:2:0
- [x] **E004** Laju nominal 24 fps
- [x] **E005** Frame pertama pada waktu nol
- [x] **E006** Seluruh jarak antargambar tepat 1/24 detik
- [x] **E007** Tidak ada bidang kosong atau sepenuhnya putih
- [x] **E008** Tidak ada dua gambar berturutan identik setelah dekode
- [x] **E009** Akhir menahan judul tanpa padam
- [x] **E010** Waktu potong dari frame 0 sampai frame 2159
- [x] **E011** Bahkan potongan tercepat menyediakan minimal 8 frame
- [x] **E012** Keempat musim bertemu di jembatan
- [x] **E013** Pemisah reff dan jawaban tangan tercatat pada garis waktu
- [x] **E014** Tidak ada perubahan rerata terang melebihi seperempat skala dalam satu frame di dalam shot
- [x] **E015** Tanpa satu gambar menyimpang yang seketika kembali ke gambar sebelumnya
- [x] **E016** Kejar-kejaran lebih aktif dari momen uluran tangan
- [x] **E017** Lari melintas arena lebih aktif dari tatap muka
- [x] **E018** Potongan burung bergerak lebih cepat daripada tatapan sebelum pelepasan
- [x] **E019** Gerak mereda saat judul
- [x] **E020** Pintu putih memberi kontras terhadap bayangan lintasan
- [x] **E021** Gua lebih gelap dari jalur jembatan di bawah matahari
- [x] **E022** Rerata kontras lokal keseluruhan minimal 40 tingkat abu
- [x] **E023** Audio stereo 48 kHz dalam AAC
- [x] **E024** Waktu awal audio tidak bergeser
- [x] **E025** SHA-256 cocok dengan master B
- [x] **E026** Audio berdurasi 90 detik dalam toleransi padding satu blok AAC
- [x] **E027** Sinyal audio stereo terisi pada kedua kanal
- [x] **E028** Sinkron rekaman di F0 dalam satu sampel dan korelasi >0,94
- [x] **E029** Sinkron rekaman di F524 dalam satu sampel dan korelasi >0,94
- [x] **E030** Sinkron rekaman di F1075 dalam satu sampel dan korelasi >0,94
- [x] **E031** Sinkron rekaman di F1476 dalam satu sampel dan korelasi >0,94
- [x] **E032** Sinkron rekaman di F1879 dalam satu sampel dan korelasi >0,94
- [x] **E033** Sinkron rekaman di F2084 dalam satu sampel dan korelasi >0,94
- [x] **E034** Isi dan waktu takarir ja-id sama dengan master
- [x] **E035** Terdapat 20 frasa pada jalur ja-id
- [x] **E036** Isi dan waktu takarir id sama dengan master
- [x] **E037** Terdapat 20 frasa pada jalur id
- [x] **E038** Isi dan waktu takarir ja sama dengan master
- [x] **E039** Terdapat 20 frasa pada jalur ja
- [x] **E040** Seluruh tes gerak model lolos
- [x] **E041** Pemutar membuka ekspor yang tepat
- [x] **E042** Durasi pemutar 90 detik
- [x] **E043** Tiga jalur pemutar masing-masing berisi 20 frasa
- [x] **E044** Pemutar menuju F1089
- [x] **E045** Pemutar menuju F1214
- [x] **E046** Pemutar menuju F1936
- [x] **E047** Pemutar menuju F2120
- [x] **E048** Langkah satu frame dengan Period
- [x] **E049** Langkah satu frame dengan Comma
- [x] **E050** Pemutar tanpa galat JavaScript
