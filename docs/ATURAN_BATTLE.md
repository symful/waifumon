# Pertarungan di WaifuMon: Rival Kaldera

## Memulai pertandingan

Di rumput dan gua, dekati tanda **!** lalu tekan **E** untuk menyelidiki. Pokémon pertama dalam tim aktif turun menghadapi Pokémon liar. Membuka pertempuran tidak memberi serangan gratis kepada salah satu pihak. Saat menantang trainer, pilih Pokémon yang akan diturunkan melalui layar persiapan. Pada pertandingan PvP, masing-masing pemain mengunci pilihannya sendiri.

Semua Pokémon bertanding pada level 50 dengan nature netral dan tanpa investasi stat. Spesies yang berbeda tetap memiliki HP, Attack, Defense, Sp. Atk, Sp. Def, dan Speed yang berbeda. Setiap Pokémon membawa hingga empat jurus dari learnset-nya. Ditto hanya mempelajari Transform dan Unown hanya mempelajari Hidden Power. Saat Ditto menyalin lawan, jurus yang tersedia ikut berubah.

Kaldera memakai mod Champions dari Pokémon Showdown 0.11.11. Katalog yang lebih luas memakai learnset National Dex untuk spesies yang belum dirilis dalam mod tersebut. Kombinasi jurus, ability dan item wajib setiap wujud diperiksa dengan validator Showdown sebelum level disetarakan. Ninjask menggunakan Showdown sebagai simulator rujukan untuk menguji aturan kompetitif Champions. [Simulator Pokémon Showdown](https://github.com/smogon/pokemon-showdown/tree/master/sim) · [Ninjask](https://github.com/dcabatin/Ninjask)

## Urutan aksi

1. Pilih satu aksi untuk setiap Pokémon aktif yang dapat bergerak. Pilihan target, membuka tas, membaca catatan, dan mengoreksi perintah sebelum dikirim tidak memakai giliran.
2. Saat menghadapi Pokémon liar, menggunakan obat, melempar bola, atau mencoba kabur memakai aksi. Item tas diterapkan sebelum jurus. Jika bola gagal menangkap atau usaha kabur gagal, lawan tetap mendapat aksi. Pertandingan trainer memakai jurus dan held item.
3. Di antara jurus, prioritas tertinggi berlangsung dahulu. Dengan demikian Sylveon bisa memakai Quick Attack sebelum Infernape memakai Flare Blitz meski Infernape lebih cepat. Pada prioritas yang sama, Speed efektif menentukan urutan. Trick Room membalik urutan Speed dalam kelompok prioritas yang sama. Jika keduanya seri, simulator mengundi urutannya. [Bulbapedia tentang prioritas](https://bulbapedia.bulbagarden.net/wiki/Priority)
4. Mesin menjalankan akurasi, efek jurus, ability, perubahan stat dan efek akhir giliran. Pokémon yang tumbang sebelum sempat bergerak kehilangan aksinya. Jurus memiliki PP. Saat semuanya habis, pilihan berubah menjadi Struggle. [Aturan simulator](https://github.com/smogon/pokemon-showdown/tree/master/data/mods/champions)

## Kerusakan, target, dan ability

Jurus fisik umumnya membandingkan Attack penyerang dengan Defense target. Jurus spesial umumnya membandingkan Sp. Atk dengan Sp. Def. Nilai dasar mengikuti level, rasio stat, dan kekuatan jurus. Hasilnya mengalami pembulatan bertahap serta pengali untuk variasi acak, tipe, STAB, cuaca, kritik, ability, dan kondisi lain yang berlaku. [Bulbapedia tentang damage](https://bulbapedia.bulbagarden.net/wiki/Damage)

Contoh dalam build ini menggunakan Charizard dengan Sp. Atk 129, Venusaur dengan Sp. Def 120, dan Flamethrower berkekuatan 90. Nilai dasar serangannya 44. Setelah variasi acak 85–100%, bonus tipe yang sama dan kelemahan Venusaur terhadap api, pukulan langsung menghasilkan **110–132 HP** dalam duel tunggal tanpa cuaca, item, kritik, atau perubahan stat. Luka bakar yang mungkin timbul dihitung tersendiri pada akhir giliran.

Pada dua pertarungan pembanding, Ninjask 0.4.0 dan Kaldera menghasilkan nilai Speed, urutan Quick Attack dan Flare Blitz, serta rentang Flamethrower yang sama. Setelah Garchomp terkena Intimidate di Doubles, keduanya juga menghasilkan empat kemungkinan kerusakan Earthquake terhadap Toxapex, yaitu 50, 54, 56, atau 60 HP. Rotom Wash di sisinya menerima 0 HP kerusakan. [Kasus pembanding](../tests/ninjask-reference.json)

Pada Doubles, Heat Wave membidik kedua lawan. Earthquake dapat mengenai kedua lawan sekaligus rekan di dekat pengguna. Jika jurus menyasar beberapa Pokémon, pengali kerusakan umumnya 0,75. Rotom Wash dengan Levitate dapat berdampingan dengan Garchomp yang memakai Earthquake tanpa terkena serangan Ground tersebut. Intimidate milik Incineroar menurunkan Attack lawan yang terdampak saat ia masuk. Tailwind dan Sleep Powder memberi contoh jurus status yang mengubah jalannya giliran. [Bulbapedia tentang Doubles](https://bulbapedia.bulbagarden.net/wiki/Double_Battle) · [Data dan mekanik Champions](https://github.com/smogon/pokemon-showdown/tree/master/data/mods/champions)

## Barang di Kaldera

Harga berikut menggunakan koin hasil petualangan di Kaldera. Obat dan bola dipilih dari **Tas** saat menghadapi Pokémon liar. Held item dipasangkan ke Pokémon sebelum bertanding dan bekerja ketika syaratnya terpenuhi. [Bulbapedia tentang Potion](https://bulbapedia.bulbagarden.net/wiki/Potion) · [Bulbapedia tentang held item](https://bulbapedia.bulbagarden.net/wiki/Held_item)

| Barang | Koin | Kegunaan |
| --- | ---: | --- |
| Poké Ball | 15 | Pengali tangkap dasar ×1 |
| Great Ball | 30 | Pengali tangkap ×1,5 |
| Ultra Ball | 60 | Pengali tangkap ×2 |
| Potion | 25 | Memulihkan hingga 20 HP |
| Super Potion | 45 | Memulihkan hingga 60 HP |
| Hyper Potion | 85 | Memulihkan hingga 120 HP |
| Max Potion | 120 | Mengembalikan seluruh HP Pokémon yang masih bertarung |
| Full Heal | 40 | Menyembuhkan kondisi status utama dan kebingungan |
| Sitrus Berry | 70 | Ketika HP tinggal separuh atau kurang, memulihkan seperempat HP maksimum |
| Focus Sash | 160 | Dari HP penuh, dapat bertahan dengan 1 HP setelah satu pukulan fatal |
| Leftovers | 180 | Memulihkan 1/16 HP maksimum pada akhir giliran |
| Choice Scarf | 220 | Speed ×1,5 dan pilihan jurus terkunci pada jurus pertama yang dipakai |
| Life Orb | 220 | Memperkuat serangan sekitar 30% dengan biaya HP setelah serangan yang mengenai sasaran |
| Mega Stone | 350 | Pemegang yang cocok dapat memakai Mega Evolution. Setiap pihak mendapat satu Mega Evolution per pertandingan |

Lemahkan Pokémon liar untuk meningkatkan peluang tangkap. Kaldera memakai catch rate spesies, perbandingan HP saat ini dengan HP maksimum, jenis bola, dan status target. Tidur dan beku memberi bonus lebih besar daripada lumpuh, terbakar, atau keracunan. [Bulbapedia tentang catch rate](https://bulbapedia.bulbagarden.net/wiki/Catch_rate)

Dialga Origin, Palkia Origin, Giratina Origin, serta tiga wujud Ogerpon bertopeng memasuki battle dengan item khusus wujudnya. Misalnya, Ogerpon Wellspring membawa Wellspring Mask.

## Tampilan giliran

Layar pertarungan memakai satu bidang penuh. Latar arena menutupi seluruh jendela,
dua Pokémon berdiri di atasnya bersama pelat nama dan HP, lalu sabuk perintah di
bawah setinggi 168 px.

Kotak kiri menampilkan giliran ke berapa, format pertandingan, pertanyaan
"apa yang akan dilakukan", dan catatan giliran sebelumnya bila ada. Kotak kanan
menampilkan empat perintah utama pada giliran biasa (Bertarung, Tas, Pokémon,
Kabur) atau daftar jurus beserta sisa PP saat memilih serangan. Panah ▶ berkedip di
kiri tombol yang sedang disorot.

Tombol panah memindahkan sorotan satu tombol, `Z` atau `Enter` memilih, `X` atau
`Escape` kembali. Di layar persiapan tim, daftar Pokémon muncul sebagai kisi kartu
dan pilihan dikunci dengan tombol "Kunci pilihan".
