# WaifuMon: Rival Kaldera — catatan progres Kelompok 3

Kelas 2B-D4 · Praktikum Aljabar Linear

Repo ini berangkat dari commit starter `e2b62fd`. Sebanyak 60 commit berikutnya menyusun ulang kode, aset, perbaikan, dan pengujian dari proyek lokal. Kolom author mengikuti pembagian tanggung jawab kelompok. Tanggal commit menunjukkan waktu penyusunan. Untuk revisi potret, kabin, dermaga, dan suara langkah, catatan juga memakai salinan versi sebelumnya yang tersedia di komputer.

Urutan pada setiap bagian mengikuti catatan Git. Gunakan `git show <hash>` untuk melihat perubahan suatu tahap atau `git log --reverse --oneline` untuk membaca kedua bagian bersama.

## Muhammad Akhtar Khawarizmi · 251524055

**33 commit.** Eksplorasi, dunia dan NPC, UI di luar pertarungan, karakter dan affection, musik latar eksplorasi, paspor, adegan, laporan, dan rilis game.

1. `f0758f715f` · feat(vektor): Hitung arah pandang, normalisasi dan proyeksi pada dinding
2. `f7e8371cfb` · art(trainer): Susun galeri konsep rival Kaldera dan karakter tamu
3. `278a0b1fbb` · feat(dunia): Gambar peta Forge, arus, lantai es dan patroli di mesin WASM
4. `e434c7329a` · feat(wilayah): Hubungkan bioma, rumah trainer, kios, butik dan Balai Liga
5. `ffabccd095` · art(kota): Tata taman, kantor pos, petugas toko dan jalan Distrik Liga
6. `bbfe49a8e9` · feat(prisma): Bedakan ukuran, cabang labirin dan material tiap lantai dungeon
7. `0996af29bf` · feat(waktu): Jalankan jam, pencahayaan malam, jadwal tidur dan ronda warga
8. `3cb190de4d` · fix(gerak): Haluskan langkah delapan arah dan pertahankan arah badan saat berbelok
9. `6e68e6eb4e` · feat(akun): Pisahkan login dan daftar, siapkan layar judul dan simpan posisi pemain
10. `6cbafa5dc9` · feat(kontrol): Pasang menu layar penuh, mode lari terkunci dan transisi teleport
11. `3668cd4a78` · feat(audio): Isi musik eksplorasi, suara pintu, percakapan dan ruang dengar
12. `cb422bb020` · fix(audio): Lembutkan bunyi jalan dan lari menurut permukaan
13. `bc57ef60c8` · feat(interaksi): Tandai trainer terdekat dan dokumentasikan pendekatan ke Sienna
14. `d59e14c893` · feat(dialog): Tampilkan pembicara aktif, potret lawan bicara dan hati trainer
15. `1834a218c0` · fix(potret): Pertahankan bingkai topi Sienna dan tubuh bagian atas lawan bicara
16. `9038f73195` · feat(affection): Atur hati tiap trainer dan pilihan waktu serta lantai dari server
17. `2ffb21f32c` · art(ekspresi): Beri rival dan warga ekspresi sesuai sifat dalam percakapan
18. `241f8cf6a1` · feat(hadiah): Buka toko gift, Dex Trainer dan respons untuk hadiah favorit
19. `308c8de335` · feat(penguji): Isi tas hadiah per akun dan simpan rancangan tutorial Tanda Pulang
20. `dfd08d614b` · fix(rute): Sambungkan perjalanan warga, jangkauan pintu dan tombol interaksi
21. `b6ff18dbe0` · feat(dermaga): Jadwalkan kapal, pekerja dan penumpang di Dermaga Layar Timur
22. `0d83b3141a` · feat(paspor): Simpan nama cerita dan penampilan MC sebelum adegan turun kapal
23. `b5bf7eeecf` · fix(titian): Atur jarak dan arah hadap penumpang saat naik atau turun kapal
24. `e8c71eea43` · art(terminal): Perbesar loket, lengkapi area tunggu dan variasikan warga dermaga
25. `34b596cd0b` · feat(atlas): Gambar perbatasan di pulau dan isi wilayah saat pertama dijelajahi
26. `e135ca77b8` · fix(kabin): Geser kamera sepanjang bangku dan pisahkan palet rambut dari kulit
27. `384d2feb73` · art(mc): Tempatkan potret MC berdiri di depan panorama penumpang
28. `5dc2d1a093` · fix(dialog): Hentikan semua peserta sampai obrolan selesai, termasuk saat jadwal berganti
29. `69147afe4b` · feat(cheat-peta): Buka semua tujuan teleport untuk akun penguji
30. `cc7fad7705` · art(dialog): Sesuaikan ekspresi MC dan warga dengan percakapan dan palet pemain
31. `011f658547` · feat(prolog): Animasikan penumpang tercebur dan teruskan pose akhir MC ke eksplorasi
32. `f69e326cef` · build(rilis): Satukan aset eksplorasi, panduan main, layanan Debian dan HTTPS
33. docs(progres): Indeks commit Akhtar dan Kemal menurut bidang (commit yang menambahkan berkas ini).

## Kemal Ardian · 251524053

**27 commit.** Pokémon dan Pokédex, simulator dan aturan giliran, PvE, PvP, turnamen, arena, animasi dan suara pertarungan.

1. `f1860c0f04` · feat(roster): Siapkan sepuluh partner awal beserta sprite dan jurusnya
2. `5fe7a97be1` · feat(battle): Jalankan serangan Singles dan Doubles beserta target tiap partner
3. `79d1e19770` · feat(tim): Simpan koleksi, tim aktif, koin dan perlengkapan battle
4. `386ced7022` · feat(pve): Pilih aksi lawan dan selesaikan serangan, tangkapan serta upaya kabur
5. `ff0aca8fd6` · feat(perjumpaan): Pilih lawan liar sesuai habitat dan hitung hadiah duel trainer
6. `25345931b8` · feat(pvp): Bentuk duel privat dan braket Gym, Elite Four serta Masters Eight
7. `ff4d3e3245` · feat(katalog): Impor evolusi akhir sampai nomor National 0251
8. `63a62340d1` · data(katalog): Tambahkan 153 entri Hoenn dan Sinnoh beserta sprite depan dan belakang
9. `d7695599e5` · data(katalog): Lengkapi 140 entri evolusi akhir sampai Kalos
10. `bad22d0ddd` · data(katalog): Lengkapi bentuk regional dan koleksi 666 entri sampai Paldea
11. `8640f3ed12` · feat(pokedex): Simpan penemuan per akun dan tampilkan siluet sebelum bertemu
12. `4df06eac7d` · feat(simulator): Hubungkan Pokémon Showdown dan data jurus legal level 50
13. `db1e256479` · feat(target): Validasi sasaran jurus, status Commander dan perintah CPU di Doubles
14. `782ec2bbce` · feat(tas): Proses obat, lemparan bola dan upaya kabur dalam giliran simulator
15. `094adfdaa7` · feat(giliran): Kunci pembuka, terima perintah, perbarui target dan proses menyerah
16. `a7bdcdb8a6` · fix(wujud): Jaga item wajib bentuk khusus saat menyusun tim dan memulai duel
17. `cf8d96f305` · fix(pvp): Selesaikan duel setelah batas waktu dan pulihkan status saat tersambung lagi
18. `5d397671b8` · art(arena): Sediakan latar duel untuk tiap bioma, gedung dan domain Gua Prisma
19. `0ba8b339b6` · feat(ui-battle): Gambar kedua tim, bar HP dan animasi serangan di layar penuh
20. `251cb11450` · feat(perintah): Pilih jurus, sasaran dan item sebelum mengunci giliran
21. `75f48315dd` · feat(mega): Pasangkan Batu Mega dan tampilkan 96 bentuk dari kedua sisi arena
22. `24cf929524` · feat(audio-battle): Sinkronkan efek tiap jurus, tangkapan, Mega dan hasil duel
23. `0497a5a40c` · feat(ost-battle): Bedakan musik duel liar, trainer dan ronde liga
24. `1b63f4bac6` · test(giliran): Cocokkan 666 set, prioritas, Speed dan damage dengan Ninjask
25. `391d7334d1` · test(pvp): Uji giliran item, pilihan Mega dan pemulihan duel setelah muat ulang
26. `4b4b5e3aed` · test(doubles): Periksa Commander, PP habis dan aktivasi Struggle
27. `7d88b56a7b` · docs(battle): Catat urutan giliran, aturan damage dan harga perlengkapan

## Cakupan versi ini

Mega Evolution sudah bisa dipakai saat battle. Dynamax masih menunggu implementasi. Adegan kedatangan di dermaga sudah bisa dimainkan. Rangkaian tutorial Tanda Pulang masih berupa rancangan.
