// Walking speed is two 8-pixel tiles per game minute. The third coordinate is time spent at the stop.
export const errands=[
  {name:"Mas Aji", style:5, start:360, end:1140, legs:[
    {"area":39,"points":[[28,10,20],[22,11],[20,15]],"line":"Cap pelabuhan dulu, baru surat untuk jalan timur. Sebentar lagi aku keluar membawa kantong pertama."},
    {"area":0,"points":[[29,17],[33,19],[44,19],[54,22],[59,23,35],[53,26],[43,36],[32,34],[22,30],[17,28],[17,27]],"line":"Rotinya wangi sekali, tapi aku harus menyerahkan paket toko dulu. Surat berikutnya untuk Rumah Pelintas."},
    {"area":23,"points":[[16,20],[14,16,39],[16,20]],"line":"Ada kiriman untuk tamu yang baru datang. Aku menunggu tanda terima di ruang depan."},
    {"area":0,"points":[[17,27],[18,31],[27,27],[33,19],[29,17]],"line":"Tanda terimanya sudah lengkap. Aku kembali lewat air mancur untuk mengambil kantong berikutnya."},
    {"area":39,"points":[[20,15],[25,10,117],[30,10,40],[20,15]],"line":"Aku mencocokkan alamat dengan Pak Sabar. Selepas makan, ada pengantaran untuk warga gang selatan."},
    {"area":0,"points":[[29,17],[33,19],[27,27],[18,33],[13,41],[11,42,42],[14,40],[19,34],[26,30],[32,34],[36,39],[28,49]],"line":"Kiriman untuk rumah gandeng ada di dasar tas. Aku mampir ke ujung gang, lalu mengantar surat ke pelabuhan."},
    {"area":13,"points":[[32,2],[32,10],[22,17],[20,26],[32,32],[41,41],[44,42,48],[37,37],[32,32],[22,24],[32,10],[32,2]],"line":"Petugas dermaga akan menjemput kantong surat ini sebelum air pasang."},
    {"area":0,"points":[[28,49],[34,42],[43,36],[51,30],[44,19],[33,19],[29,17]],"line":"Surat kapal sudah tercatat. Tinggal mengembalikan kantong kosong ke kantor."},
    {"area":39,"points":[[20,15],[29,11]],"line":"Semua surat kapal sudah terkirim. Aku menutup buku kiriman sebelum kantor sepi."},
  ]},
  {name:"Danu, kurir", style:5, start:420, end:1140, legs:[
    {"area":1,"points":[[53,25,40],[66,22,15],[63,27],[62,44],[61,50]],"line":"Aku menunggu surat untuk liga di tikungan Kenanga. Setelah itu aku turun ke selatan."},
    {"area":11,"points":[[52,2],[46,5],[29,5],[26,10],[26,19],[22,30],[36,32,36],[48,27],[51,18]],"line":"Lewat jalan batu biru lalu ke pintu Balai Liga. Daftar tanding ini ditunggu Reno."},
    {"area":17,"points":[[28,30],[24,24],[17,26],[14,27,116],[27,29],[28,30]],"line":"Reno sedang memeriksa daftar tanding. Aku menunggu tanda tangannya di sisi meja."},
    {"area":11,"points":[[51,18],[48,27],[36,32],[22,30],[15,23],[2,20]],"line":"Bukti pendaftaran ini harus kembali ke kantor pos. Aku akan keluar dari gerbang barat."},
    {"area":0,"points":[[73,20],[61,24,48],[52,24],[43,36,35],[32,34],[27,27],[33,19],[29,17]],"line":"Aji mengurus jalur kapal hari ini. Aku mengantar salinan bagan liga dan mengembalikan tas ke kantor."},
    {"area":39,"points":[[20,15],[14,10]],"line":"Salinan bagan liga sudah kusimpan di rak. Aku menyiapkan rute Kenanga untuk besok."},
  ]},
  {name:"Pak Sabar", style:5, start:360, end:960, legs:[
    {"area":39,"points":[[31,10,155],[18,9,169],[28,11,80],[16,10]],"line":"Kartu pos di rak timur sudah dicap. Aku menyortir kiriman berikutnya sesuai jalur kapal."},
  ]},
  {name:"Bu Leli", style:2, start:375, end:1130, legs:[
    {"area":0,"points":[[59,23,34],[52,24],[43,36],[32,34],[25,30],[19,34],[13,41],[11,42,120],[14,40],[19,34],[26,30],[33,40],[34,42],[39,47],[42,48,159],[39,47],[39,41],[43,36],[51,33],[55,34],[59,36],[61,37]],"line":"Aku mampir ke toko roti, lalu membawa sarapan melewati taman menuju rumah."},
  ]},
  {name:"Gilang", style:3, start:660, end:1130, legs:[
    {"area":0,"points":[[11,42,25],[14,40],[18,34],[27,31],[32,34],[37,37],[30,45,62],[35,42],[39,47],[42,48,91],[39,47],[39,41],[43,36],[51,33],[55,34],[60,38]],"line":"Aku menghitung perahu dari jalan selatan. Ibu menunggu di bangku sebelum kami pulang."},
  ]},
  {name:"Ibu Tika", style:2, start:360, end:1115, legs:[
    {"area":10,"points":[[50,27,55],[39,24],[44,21]],"line":"Kami sedang melihat benang di depan butik. Habis itu kami ke pasar bunga bersama."},
    {"area":15,"points":[[19,21],[23,17,113],[19,21]],"line":"Aku mengambil contoh kain di butik. Nino sedang melihat warna di sampingku."},
    {"area":10,"points":[[44,21],[38,23],[34,33],[23,37],[18,46]],"line":"Contoh kainnya sudah didapat. Ayo, Nino, pasar ada di selatan kampung."},
    {"area":12,"points":[[18,2],[24,20],[33,23,45],[46,20],[50,25],[51,31],[41,35,66],[30,33],[24,20],[18,2]],"line":"Nino ingin memilih bunga sendiri. Aku menunggu di dekat pedagang sebelum membeli bekal."},
    {"area":10,"points":[[18,46],[23,37],[34,33],[38,23],[51,26],[52,27]],"line":"Sekarang kami pulang. Benang biru dan bunga sudah ada di keranjang."},
  ]},
  {name:"Nino", style:3, start:361, end:1115, legs:[
    {"area":10,"points":[[51,28,55],[40,24],[44,21]],"line":"Bu, benang birunya panjang sekali! Bolehkah aku melihat kain di dalam butik?"},
    {"area":15,"points":[[19,21],[24,18,113],[19,21]],"line":"Kainnya berkilau kalau dilihat dari sini. Ibu sedang memilih potongan kecil."},
    {"area":10,"points":[[44,21],[38,24],[35,33],[24,37],[18,46]],"line":"Aku tahu jalan ke pasar. Ikuti saja jalan yang melewati kebun!"},
    {"area":12,"points":[[18,2],[25,20],[34,24,45],[47,21],[50,25],[52,31],[42,35,66],[31,33],[26,23],[25,20],[18,2]],"line":"Aku ingin bunga yang bisa diselipkan di antara lipatan kain."},
    {"area":10,"points":[[18,46],[24,37],[35,33],[39,24],[52,27],[53,28]],"line":"Aku mau memperlihatkan bunga ini di rumah."},
  ]},
];
