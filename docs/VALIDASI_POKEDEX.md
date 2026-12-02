# Cakupan Pokédex Kaldera

Daftar garis evolusi Bulbapedia memuat 1.025 nomor National Pokédex dalam 541 garis evolusi. Setelah setiap cabang ditelusuri sampai akhir, terdapat 575 nomor National yang memenuhi syarat. Pokémon yang sejak awal tidak berevolusi, seperti Mew dan Phione, termasuk di dalamnya. Eevee memberi delapan hasil akhir. [Tabel garis evolusi](https://bulbapedia.bulbagarden.net/w/index.php?title=List_of_Pok%C3%A9mon_by_evolutionary_line&oldid=4677955) · [Daftar nomor National](https://bulbapedia.bulbagarden.net/w/index.php?title=List_of_Pok%C3%A9mon_by_National_Pok%C3%A9dex_number&oldid=4533308)

Tabel tersebut membedakan 667 nama dan bentuk pada ujung cabang. Di Kaldera ada 666 entri yang bisa dikoleksi. Cangkang dan inti merah Minior adalah dua keadaan dari individu yang sama. Katalog mencakup bentuk regional dan variasi yang disebutkan pada ujung tabel, termasuk Floette Eternal Flower, dua Basculin yang tidak berevolusi, serta variasi musim Sawsbuck. Mega Evolution, Dynamax dan bentuk kosmetik tambahan di luar tabel tidak menambah nomor National baru.

## Cara pemeriksaan

1. Skrip membaca sel pada tiga tingkat evolusi di tiap baris. Sel gabungan vertikal diperluas dahulu agar cabang seperti evolusi Tyrogue dan Gimmighoul terbaca lengkap.
2. Nama setiap anggota garis dicocokkan dengan tabel nomor National yang diambil terpisah. Pemeriksaan gagal jika satu nomor hilang, terdapat celah, atau nama anggota tidak dikenal.
3. Sel terakhir pada setiap baris menjadi data pembanding untuk katalog. Semua spesies tanpa penerus di data PokéAPI wajib ada. Tujuh nomor dengan hasil yang bergantung pada bentuk diperiksa terpisah, termasuk Farfetch’d Kanto dan Linoone Hoenn.
4. Setiap entri memiliki statistik dasar, tipe, ability, tingkat tangkapan, identitas simulator dan dua sprite lokal. Nomor urut kesepuluh Pokémon lama dipertahankan agar tim dan tangkapan dari versi sebelumnya tetap dikenali.

Jalankan pemeriksaan cepat ini dari akar proyek untuk membandingkan setiap cabang dengan salinan data pembanding dan memeriksa aset lokal.

```console
node --test tests/pokedex-catalog.test.mjs
```

Untuk mengulang pencocokan dengan kedua halaman sumber, jalankan perintah berikut. Python membutuhkan `requests`, `beautifulsoup4` dan `Pillow`. Unduhan sumber disimpan pada direktori sementara sistem.

```console
python scripts/pokemon_catalog.py --check
```

Statistik dan pemetaan bentuk berasal dari data PokéAPI. Sepuluh pasang sprite awal berasal dari PokéAPI. Sprite tambahan menggunakan koleksi pixel art depan dan belakang Pokémon Showdown, termasuk karya proyek sprite komunitas Smogon. Aset dipasang lokal sehingga permainan tidak memerlukan akses jaringan ke penyedia sprite. [Data PokéAPI](https://github.com/PokeAPI/pokeapi/tree/de6760be38b60a3024f1d9054330ff265f0dc619/data/v2/csv) · [Sprite PokéAPI](https://github.com/PokeAPI/sprites) · [Arsip sprite Pokémon Showdown](https://play.pokemonshowdown.com/sprites/)

## Sprite Mega saat bertarung

Simulator menggunakan 96 bentuk Mega untuk koleksi Kaldera, termasuk Rayquaza serta variasi X, Y dan Z. Tiap bentuk memiliki sprite depan dan belakang sesuai orientasi arena. Sebanyak 72 pasang berasal dari Pokémon Showdown dan 24 pasang dari PokéAPI. Dua bentuk Mega Charizard, misalnya, memakai dua pasang gambar terpisah. Pokédex tetap mencatat satu nomor National untuk Charizard.

Setelah dependensi simulator terpasang, jalankan `python scripts/mega_sprites.py --check` untuk mencocokkan setiap hasil transformasi batu Mega dengan gambar lokal, termasuk pemeriksaan bahwa kedua sudut pandangnya berbeda. [Arsip sprite depan](https://play.pokemonshowdown.com/sprites/gen5/) · [Arsip sprite belakang](https://play.pokemonshowdown.com/sprites/gen5-back/) · [Versi sprite PokéAPI yang digunakan](https://github.com/PokeAPI/sprites/tree/97d1af6e69e0ca7b988526c1722d4e7f63ab5790/sprites/pokemon)
