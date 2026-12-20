# WaifuMon: Rival Kaldera — catatan progres Kelompok 3

Kelas 2B-D4 · Praktikum Aljabar Linear


Repo ini berangkat dari commit starter *chore: publish Vector Valley student starter*. Pekerjaan dibagi menurut bidang: dunia dan eksplorasi, pertarungan dan liga, lalu antarmuka serta rilis. Jumlah dan tanggal commit dibaca langsung dari catatan git (`git shortlog -sne`, `git log --date=short --format='%ad %s'`), bukan dari dokumen ini.

Urutan pada setiap bagian mengikuti `git log --reverse --oneline`. Nomor di bawah adalah nomor dokumen.

Commit starter (RIZQI) tidak dihitung pada dua bagian di bawah. Kedua bagian memakai nomor dokumen, bukan nomor commit.

## Identitas penulis

| Nama | NIM | Email Git | Handle | Peran |
| --- | --- | --- | --- | --- |
| Muhammad Akhtar Khawarizmi | 251524055 | `exufrostnova@gmail.com` | `ExuNova` | dunia, eksplorasi, UI, dan rilis |
| Kemal Ardian | 251524053 | `careday17@gmail.com` | `symful` | battle, simulator, dan liga; antarmuka GBA serta perbaikan lanjutan |
| RIZQI | — | `lightxena@gmail.com` | — | commit starter Vector Valley |

Identitas penulis mengikuti konfigurasi git tiap anggota.

## Muhammad Akhtar Khawarizmi · 251524055 · `exufrostnova@gmail.com`

**33 commit.** Eksplorasi, dunia dan NPC, UI di luar pertarungan, karakter dan affection, musik latar eksplorasi, paspor, adegan, laporan, dan rilis game.

1. feat(vektor): Hitung arah pandang, normalisasi dan proyeksi pada dinding
2. art(trainer): Susun galeri konsep rival Kaldera dan karakter tamu
3. feat(dunia): Gambar peta Forge, arus, lantai es dan patroli di mesin WASM
4. feat(wilayah): Hubungkan bioma, rumah trainer, kios, butik dan Balai Liga
5. art(kota): Tata taman, kantor pos, petugas toko dan jalan Distrik Liga
6. feat(prisma): Bedakan ukuran, cabang labirin dan material tiap lantai dungeon
7. feat(waktu): Jalankan jam, pencahayaan malam, jadwal tidur dan ronda warga
8. fix(gerak): Haluskan langkah delapan arah dan pertahankan arah badan saat berbelok
9. feat(akun): Pisahkan login dan daftar, siapkan layar judul dan simpan posisi pemain
10. feat(kontrol): Pasang menu layar penuh, mode lari terkunci dan transisi teleport
11. feat(audio): Isi musik eksplorasi, suara pintu, percakapan dan ruang dengar
12. fix(audio): Lembutkan bunyi jalan dan lari menurut permukaan
13. feat(interaksi): Tandai trainer terdekat dan dokumentasikan pendekatan ke Sienna
14. feat(dialog): Tampilkan pembicara aktif, potret lawan bicara dan hati trainer
15. fix(potret): Pertahankan bingkai topi Sienna dan tubuh bagian atas lawan bicara
16. feat(affection): Atur hati tiap trainer dan pilihan waktu serta lantai dari server
17. art(ekspresi): Beri rival dan warga ekspresi sesuai sifat dalam percakapan
18. feat(hadiah): Buka toko gift, Dex Trainer dan respons untuk hadiah favorit
19. feat(penguji): Isi tas hadiah per akun dan simpan rancangan tutorial Tanda Pulang
20. fix(rute): Sambungkan perjalanan warga, jangkauan pintu dan tombol interaksi
21. feat(dermaga): Jadwalkan kapal, pekerja dan penumpang di Dermaga Layar Timur
22. feat(paspor): Simpan nama cerita dan penampilan MC sebelum adegan turun kapal
23. fix(titian): Atur jarak dan arah hadap penumpang saat naik atau turun kapal
24. art(terminal): Perbesar loket, lengkapi area tunggu dan variasikan warga dermaga
25. feat(atlas): Gambar perbatasan di pulau dan isi wilayah saat pertama dijelajahi
26. fix(kabin): Geser kamera sepanjang bangku dan pisahkan palet rambut dari kulit
27. art(mc): Tempatkan potret MC berdiri di depan panorama penumpang
28. fix(dialog): Hentikan semua peserta sampai obrolan selesai, termasuk saat jadwal berganti
29. feat(cheat-peta): Buka semua tujuan teleport untuk akun penguji
30. art(dialog): Sesuaikan ekspresi MC dan warga dengan percakapan dan palet pemain
31. feat(prolog): Animasikan penumpang tercebur dan teruskan pose akhir MC ke eksplorasi
32. build(rilis): Satukan aset eksplorasi, panduan main, layanan Debian dan HTTPS
33. docs(progres): Indeks commit Akhtar dan Kemal menurut bidang (commit yang menambahkan berkas ini).

## Kemal Ardian · 251524053 · `careday17@gmail.com`

**27 commit pada bagian ini.** Pokémon dan Pokédex, simulator dan aturan giliran, PvE, PvP, turnamen, arena, animasi dan suara pertarungan.

1. feat(roster): Siapkan sepuluh partner awal beserta sprite dan jurusnya
2. feat(battle): Jalankan serangan Singles dan Doubles beserta target tiap partner
3. feat(tim): Simpan koleksi, tim aktif, koin dan perlengkapan battle
4. feat(pve): Pilih aksi lawan dan selesaikan serangan, tangkapan serta upaya kabur
5. feat(perjumpaan): Pilih lawan liar sesuai habitat dan hitung hadiah duel trainer
6. feat(pvp): Bentuk duel privat dan braket Gym, Elite Four serta Masters Eight
7. feat(katalog): Impor evolusi akhir sampai nomor National 0251
8. data(katalog): Tambahkan 153 entri Hoenn dan Sinnoh beserta sprite depan dan belakang
9. data(katalog): Lengkapi 140 entri evolusi akhir sampai Kalos
10. data(katalog): Lengkapi bentuk regional dan koleksi 666 entri sampai Paldea
11. feat(pokedex): Simpan penemuan per akun dan tampilkan siluet sebelum bertemu
12. feat(simulator): Hubungkan Pokémon Showdown dan data jurus legal level 50
13. feat(target): Validasi sasaran jurus, status Commander dan perintah CPU di Doubles
14. feat(tas): Proses obat, lemparan bola dan upaya kabur dalam giliran simulator
15. feat(giliran): Kunci pembuka, terima perintah, perbarui target dan proses menyerah
16. fix(wujud): Jaga item wajib bentuk khusus saat menyusun tim dan memulai duel
17. fix(pvp): Selesaikan duel setelah batas waktu dan pulihkan status saat tersambung lagi
18. art(arena): Sediakan latar duel untuk tiap bioma, gedung dan domain Gua Prisma
19. feat(ui-battle): Gambar kedua tim, bar HP dan animasi serangan di layar penuh
20. feat(perintah): Pilih jurus, sasaran dan item sebelum mengunci giliran
21. feat(mega): Pasangkan Batu Mega dan tampilkan 96 bentuk dari kedua sisi arena
22. feat(audio-battle): Sinkronkan efek tiap jurus, tangkapan, Mega dan hasil duel
23. feat(ost-battle): Bedakan musik duel liar, trainer dan ronde liga
24. test(giliran): Cocokkan 666 set, prioritas, Speed dan damage dengan Ninjask
25. test(pvp): Uji giliran item, pilihan Mega dan pemulihan duel setelah muat ulang
26. test(doubles): Periksa Commander, PP habis dan aktivasi Struggle
27. docs(battle): Catat urutan giliran, aturan damage dan harga perlengkapan

## Pekerjaan antarmuka GBA · `symful`

Commit lanjutan mencakup antarmuka GBA, pengujian, perbaikan server, dan dokumen.

1. `feat(gba): bangun aset, sistem desain, dan pertarungan berbingkai` — aset bingkai/panel/strip/huruf, `gba.css`, pencetak huruf dan kursor, kanvas animasi 240×160, `effects.js`, pelat HP, dan perintah dua kolom.
2. `style(gba): samakan dialog, menu, layar judul, dan urutan lembar gaya` — kotak teks GBA, menu/HUD/peta, layar judul, dan urutan pemuatan `gba.css`.
3. `docs(gba): catat aturan visual dan teknis` — aturan visual di `AGENTS.md`, catatan teknis `GBA_UI.md`, dan ruang uji komponen.
4. `style(halaman): samakan paspor, halaman luar, dan ruang uji` — perbaikan layar judul, halaman dengar/atlas/banding/galeri, uji HUD, skala huruf, paspor, halaman luar, dan perbaikan ruang uji.
5. `fix(tahan): batasi permintaan klien dan pulihkan mutex server` — batas waktu permintaan di klien dan pemulihan mutex serta penolakan masukan di luar batas pada server.
6. `docs(panduan): selaraskan panduan dengan kode` — `PANDUAN_INSTALASI.md`, jalur aset, impor `pathlib`, dan rujukan nomor urut.

## Cakupan versi ini

Mega Evolution sudah bisa dipakai saat battle. Dynamax masih menunggu implementasi. Adegan kedatangan di dermaga sudah bisa dimainkan. Rangkaian tutorial Tanda Pulang masih berupa rancangan.

## Lembar kerja dan berkas yang dipakai

Lembar kerja yang dikumpulkan adalah
`docs/JOBSHEET_BAB3_VECTOR_VALLEY_053_055.docx`. Berkas itu dibangun dari templat
`docs/JOBSHEET_BAB3_VECTOR_VALLEY.docx` yang tidak diubah, lalu diisi dengan
keluaran perintah nyata dan enam belas tangkapan layar di `docs/bukti/`. Versi
sebelumnya, `JOBSHEET_BAB3_VECTOR_VALLEY_Progress_053_055.docx`, sudah dihapus dan
diganti berkas baru ini.

Perbaikan antarmuka terakhir yang menyertai berkas tersebut: sabuk perintah battle
dibuat setinggi tetap 168 px, kotak kiri melebar sementara kotak kanan 400 px di
sudut, bingkai kedua kotak disamakan, latar arena berhenti berulang, penanda fokus
tidak lagi terpotong menjadi garis, dan navigasi panah kembali satu langkah.
Rinciannya ada di `docs/GBA_UI.md`.

## Sprint 04 dan 05

Pembagian pekerjaan mengikuti jobsheet individu masing-masing anggota.

- Muhammad Akhtar Khawarizmi: B1 (brankas: `multiply`, `det_obe`, `inverse_gauss_jordan`), B3 (lift: `cross_product_3d`), L1 (subruang dan kristal: `is_subspace_under_samples`, `gram_schmidt_3d`), dan L2 (laser: `apply_linear_transform`, `apply_matrix_operator`).
- Kemal Ardian: B2 (kalibrasi SPL: `solve_spl_non_homogen`, `solve_spl_homogen`), B4 (rank, nulitas, transpos: `rank_and_nullity`, `transpose`), dan L3 (Guardian Eigen: `eigenvalues_2x2`, `eigenspace_basis_2x2`, `verify_eigenvector`).

Implementasi tiap anggota ada di `game_wasm/src/akhtar/` dan `game_wasm/src/kemal/`. Modul `game_wasm/src/matrix_lab.rs` dan `game_wasm/src/tower.rs` mengekspor ulang fungsi sesuai pembagian di atas. Jobsheet individu ada di `docs/Akhtar/` dan `docs/Kemal/`.

Jobsheet gabungan tersimpan di `docs/JOBSHEET_SPRINT04_VECTOR_VALLEY_053_055.docx` dan `docs/JOBSHEET_SPRINT05_VECTOR_VALLEY_053_055.docx`. Bagian Panel dan perhitungan manual memuat jawaban Akhtar lalu Kemal di bawahnya; bagian lain tetap mengikuti jobsheet asli.
