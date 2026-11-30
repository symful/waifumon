const characters = [
  {
    "file": "aruna-v1",
    "name": "Aruna",
    "kind": "approved",
    "role": "Kartografer dungeon",
    "partner": "Tyranitar",
    "nature": "Aruna paling senang saat lorong buntu membuktikan petanya keliru. Dia akan mencoret rute lama, tertawa, lalu menantang orang pertama yang menemukan jalan keluar.",
    "habit": "Sebelum berduel, ia melipat peta sampai hanya satu persimpangan yang terlihat.",
    "line": "Kalau aku kalah, kamu yang gambar jalan pulangnya."
  },
  {
    "file": "03-kirana-v1",
    "name": "Kirana",
    "kind": "approved",
    "role": "Penabuh kendang festival",
    "partner": "Infernape",
    "nature": "Kirana menganggap duel sebagai ajakan bermain musik. Kalau lawan menemukan irama yang lebih bagus, dialah orang pertama yang bersorak meski sedang kalah.",
    "habit": "Ia mengetuk empat hitungan di paha. Ketukan keempat adalah aba-aba untuk Infernape.",
    "line": "Satu, dua, tiga… nah, giliranmu!"
  },
  {
    "file": "05-laras-v1",
    "name": "Laras",
    "kind": "approved",
    "role": "Pilot layang tebing",
    "partner": "Garchomp",
    "nature": "Laras cepat mengambil keputusan dan jarang mengulang perintah. Yang paling sulit baginya justru menunggu partner yang belum yakin untuk terbang.",
    "habit": "Ia melepas pita kuning di pergelangan tangan untuk membaca arah angin.",
    "line": "Pita ke barat. Kita punya satu kesempatan."
  },
  {
    "file": "06-ratih-v1",
    "name": "Ratih",
    "kind": "approved",
    "role": "Penjaga observatorium",
    "partner": "Sylveon",
    "nature": "Ratih memberi nama rasi buatannya sendiri dengan wajah begitu serius sampai pengunjung percaya. Ia menyukai duel malam karena penonton mau tinggal mendengar cerita.",
    "habit": "Telunjuknya menghubungkan dua bintang sebelum ia memberi isyarat kepada Sylveon.",
    "line": "Lihat dua bintang itu? Kemarin namanya berbeda. Hari ini mereka membawa keberuntunganmu."
  },
  {
    "file": "10-maira-v1",
    "name": "Maira",
    "kind": "approved",
    "role": "Penenun layang-layang",
    "partner": "Whimsicott",
    "nature": "Maira suka mengubah arah layang-layang tepat saat orang mengira benangnya kusut. Ia cepat akrab, tetapi perlu belajar bahwa beberapa lawan benar-benar ingin menang.",
    "habit": "Setiap kali menyusun siasat, ia membuat satu simpul kecil di pita merahnya.",
    "line": "Pegang ujungnya sebentar. Eh, kamu lihat Whimsicott pergi ke mana?"
  },
  {
    "file": "ayame-v1",
    "name": "Ayame",
    "kind": "new",
    "role": "Penjaga lonceng mercusuar",
    "partner": "Toxapex",
    "nature": "Ayame mendengarkan kapal datang sebelum lampunya terlihat. Dia bicara pelan, lalu membalas gurauan orang dengan satu kalimat yang tepat sasaran.",
    "habit": "Ia menahan bandul lonceng sampai angin berhenti, lalu membunyikannya satu kali.",
    "line": "Dengar bunyi kedua itu? Kapalnya sudah dekat."
  },
  {
    "file": "yuzuki-v1",
    "name": "Yuzuki",
    "kind": "new",
    "role": "Perakit terarium",
    "partner": "Venusaur",
    "nature": "Yuzuki bisa menceritakan isi satu terarium sepanjang perjalanan. Begitu kuncup mulai membuka, dia tiba-tiba diam dan memberi orang di sampingnya tempat terbaik untuk melihat.",
    "habit": "Ia mengusap satu bidang kaca dengan ujung lengan sebelum menunjukkan tanaman kesayangannya.",
    "line": "Sebentar. Kalau kamu berkedip, kita harus menunggu sampai besok."
  },
  {
    "file": "akari-v1",
    "name": "Akari",
    "kind": "new",
    "role": "Pelukis lentera festival",
    "partner": "Charizard",
    "nature": "Akari suka menyembunyikan gambar burung di antara ratusan lentera festival. Anak-anak desa menganggapnya lomba tahunan, dan Akari selalu membiarkan petunjuk terakhir terlalu mudah.",
    "habit": "Ia memutar lentera sekali untuk melihat bayangan motifnya sebelum mulai melukis.",
    "line": "Ketemu burungnya? Sekarang lihat bayangannya di jalan."
  },
  {
    "file": "mio-v1",
    "name": "Mio",
    "kind": "new",
    "role": "Pembuat jam kanal",
    "partner": "Rotom Wash",
    "nature": "Mio bersikeras dua jam yang berdetak serempak terdengar berbeda. Dia tenang menghadapi perbaikan sulit, tetapi menyimpan catatan waktu untuk setiap duel yang nyaris ia menangkan.",
    "habit": "Ia mendekatkan burung mekanis buatannya ke telinga untuk memeriksa detaknya.",
    "line": "Tiga detik lebih cepat dari kemarin. Rotom, kau dengar juga?"
  },
  {
    "file": "reina-v1",
    "name": "Reina",
    "kind": "new",
    "role": "Pemain teater pelabuhan",
    "partner": "Incineroar",
    "nature": "Reina membungkuk sempurna bahkan saat berlatih tanpa penonton. Di belakang tirai, ia sering gagal menceritakan lelucon karena sudah lebih dulu tertawa.",
    "habit": "Ia menutup kipas putihnya untuk memberi aba-aba kepada penata lampu.",
    "line": "Tunggu lampunya. Aku ingin mereka melihat langkahmu juga."
  },
  {
    "file": "shizuku-v1",
    "name": "Shizuku Hinomori",
    "kind": "guest",
    "role": "Project SEKAI",
    "description": "Kostum idol MORE MORE JUMP! dari profil NOW. Pita leher gelap, bros rambut, manset, dan rok berlapis menjadi acuan sprite.",
    "label": "Profil karakter SEGA",
    "url": "https://www.colorfulstage.com/characters/moremorejump/shizuku/"
  },
  {
    "file": "furina-v1",
    "name": "Furina",
    "kind": "guest",
    "role": "Genshin Impact",
    "description": "Wujud Ousia pada ilustrasi Wish, dengan rambut pendek, topi miring, jas berekor biru tua, dan celana pendek hitam.",
    "label": "Ilustrasi karakter dalam game",
    "url": "https://enka.network/ui/UI_Gacha_AvatarImg_Furina.png"
  },
  {
    "file": "sienna-v1",
    "name": "Sienna Merdein",
    "kind": "guest",
    "role": "Damn Reincarnation",
    "description": "Sienna dewasa pada ilustrasi gagrim. Topi ungu bertambal, anting bintang, dasi merah, dan ikat pinggang silang membedakannya dari Mer.",
    "label": "Ilustrasi gagrim",
    "url": "https://www.zerochan.net/4162224"
  },
  {
    "file": "frieren-v1",
    "name": "Frieren",
    "kind": "guest",
    "role": "Sōsō no Frieren",
    "description": "Pakaian perjalanan pada model anime dengan buku. Mantel putih bertepi emas, kaus bergaris, anting merah, dan sepatu bot cokelat menjadi acuan sprite.",
    "label": "Model karakter anime",
    "url": "https://frieren-anime.jp/character/chara_group1/1-1/"
  },
  {
    "file": "02-nadira-v1",
    "name": "Nadira",
    "kind": "archive",
    "role": "Juru selam teluk",
    "partner": "Toxapex",
    "nature": "Nadira membiarkan lawan bicara sampai selesai. Dia sama sabarnya saat menjaga karang, tetapi sekali ada yang menginjak tunas baru, suaranya terdengar sampai ke dermaga.",
    "habit": "Tiga ketukan jari di papan selam menandai hitungannya sebelum turun.",
    "line": "Coba dengarkan. Ombaknya baru saja berbalik."
  },
  {
    "file": "04-sekar-v1",
    "name": "Sekar",
    "kind": "archive",
    "role": "Perawat kebun dataran tinggi",
    "partner": "Venusaur",
    "nature": "Sekar mengingat tanaman titipan orang sekampung. Ia lembut dengan bibit dan keras kepala saat panitia gym memintanya menebang pohon demi memperlebar arena.",
    "habit": "Sepulang duel, ia mengepres satu daun jatuh di halaman buku berisi tanggal pertandingan.",
    "line": "Kita main sampai selesai. Lewat jalan setapak, ya. Ada bibit di sebelah kirimu."
  },
  {
    "file": "07-nala-v1",
    "name": "Nala",
    "kind": "archive",
    "role": "Penjaga jalur kaldera",
    "partner": "Charizard",
    "nature": "Nala akan menghentikan duel untuk menolong pendaki yang salah jalur. Di lintasan yang sudah aman, ia ingin lawan mengerahkan seluruh kemampuannya.",
    "habit": "Ia menguji simpul tali oranye dengan satu tarikan sebelum memulai.",
    "line": "Jalur turun aman. Sekarang aku bisa serius."
  },
  {
    "file": "08-vela-v1",
    "name": "Vela",
    "kind": "archive",
    "role": "Teknisi turbin air",
    "partner": "Rotom Wash",
    "nature": "Vela bisa mengenali bantalan turbin aus dari suaranya. Ketika asyik bekerja, dia sering meminta Rotom mencari pensil yang terselip di telinganya sendiri.",
    "habit": "Ia memutar baling-baling kecil dan mendekatkannya ke telinga kiri.",
    "line": "Bunyi itu normal. Kalau berubah nada, baru kita lari."
  },
  {
    "file": "09-ratri-v1",
    "name": "Ratri",
    "kind": "archive",
    "role": "Pegulat arena pelabuhan",
    "partner": "Incineroar",
    "nature": "Ratri sanggup membuat satu tribun meneriakkan namanya. Seusai duel, ia menunggu sampai lorong sepi untuk meminta tanda tangan lawannya.",
    "habit": "Ia merapikan kedua manset dua kali sebelum masuk panggung.",
    "line": "Kasih mereka penutup yang layak. Setelah ini… boleh aku minta foto?"
  }
];
