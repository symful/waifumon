// One vessel uses the passenger berth at a time. Times are Kaldera minutes.
export const berth={x:52,y:48};
export const crossingMinutes=50;
export const fleet=[
  {name:'Feri Cakrawala',route:'Pulau Aster',kind:0,width:158,height:74},
  {name:'Mina Bahari',route:'Teluk Embun',kind:1,width:74,height:47},
  {name:'Lintas Niaga',route:'Gudang Kanal',kind:2,width:94,height:44},
  {name:'Sandeq Jingga',route:'Tanjung Angin',kind:3,width:76,height:53}
];
export function sailing(now){
  const slot=Math.floor(now/crossingMinutes),phase=now-slot*crossingMinutes;
  const boat=fleet[((slot%4)+4)%4];
  return {boat,phase,slot,arrival:slot*crossingMinutes+12,departure:slot*crossingMinutes+34};
}
export const dockPeople=[
 ['Bu Rini, petugas loket',23,42,[[7,9,12],[8,9,5]],'Daftar pelayaran hari ini ada di papan keberangkatan. Silakan duduk sambil menunggu.'],
 ['Pak Harun, kepala tambat',27,41,[[50,30,3],[50,44,5],[50,38],[50,29]],'Aku memeriksa tali haluan sebelum jembatannya dibuka.'],
 ['Nita, pengatur antrean',14,41,[[45,21,6],[48,27,4],[48,22]],'Penumpang yang turun lewat tengah. Tunggu di tepi pelataran dulu, ya.'],
 ['Rafi, kuli angkut',28,41,[[11,26,4],[17,31],[17,41,3],[17,30],[17,27],[31,26,4]],'Muatan yang berat kutaruh paling bawah supaya kapal tetap seimbang.'],
 ['Dian, awak kapal',30,41,[[77,24,5],[85,29],[85,41,4],[85,28]],'Aku sedang menghitung pelampung untuk pelayaran berikutnya.'],
 ['Bu Nuri, penjual sate',22,41,[[59,14,10],[61,14,3]],'Sate ikan baru matang. Asapnya selalu terbang ke arah laut.'],
 ['Mbak Sari, penjual es',19,41,[[71,14,9],[72,15,4]],'Es jeruk pesanan awak kapal sudah kubungkus.'],
 ['Pak Man, penjual bekal',29,41,[[82,14,10],[81,15,3]],'Daun pisangnya kulipat rapat supaya nasi tetap hangat sampai tujuan.'],
 ['Alya, penumpang',15,42,[[19,18,8],[18,11,3],[27,10,5]],'Aku memilih kursi dekat jendela supaya bisa melihat mercusuar.'],
 ['Raka, penumpang',10,41,[[37,19,4],[48,24],[49,28,5],[45,21]],'Itu kapal kita? Aku ingin jadi yang pertama melihatnya merapat!'],
 ['Ibu Asih',20,41,[[65,17,5],[62,19],[50,25,6],[58,20]],'Aku membeli bekal dulu. Perjalanan ke pulau cukup panjang.'],
 ['Bagas, pemusik keliling',18,41,[[27,17,5],[38,21,4],[44,25,7]],'Kalau klakson kapal berbunyi, aku berhenti bermain sebentar.'],
 ['Yudi, petugas keamanan',26,42,[[44,32,5],[48,26],[38,10,4]],'Lorong tengah untuk keluar masuk. Kalau ada barang tertinggal, lapor ke mejaku.'],
 ['Bu Lilis, pedagang asongan',24,42,[[8,32,4],[14,26,6],[24,19,4],[26,14,5]],'Arem-arem hangat! Yang bungkus daun kecil isinya lebih pedas.'],
 ['Damar, petugas bagasi',31,42,[[58,32,7],[53,26,4],[58,21,4]],'Tali koper perlu diikat sebelum masuk palka.'],
 ['Lina, petugas loket dua',21,42,[[17,9,14],[18,9,4]],'Nomor loket ada di atas jendela. Jadwal tujuan ada di sebelah timur.'],
 ['Tari, petugas informasi',17,42,[[30,16,6],[37,10,10]],'Kapal ke Pulau Aster memakai tambatan tengah.'],
 ['Dita dan bonekanya',9,42,[[7,18,10],[11,20,4]],'Boneka ini juga ikut naik kapal!'],
 ['Pak Darma',35,42,[[8,18,7],[11,19,6]],'Cucuku sudah menghitung tiga bunyi peluit sejak pagi.'],
 ['Nenek Sari',32,42,[[46,18,10],[41,19,3]],'Aku suka menunggu di sini. Dari jendela aku bisa melihat teluk.'],
 ['Oki, pelajar',16,42,[[56,25,10],[53,24,5]],'Aku sedang menggambar bentuk haluan kapal itu.'],
 ['Reva, pelajar',14,42,[[54,11,8],[49,12,4]],'Kapal berikutnya sudah tercatat di papan sebelah kanan.'],
 ['Bu Yanti',22,42,[[19,31,7],[15,29,4]],'Anakku paling senang melihat ikan dari atas kapal.'],
 ['Pak Idris',27,42,[[45,25,8],[43,27,5]],'Sesudah ombak reda, barulah kapal-kapal kecil menyusul.'],
 ['Iwan kecil',8,41,[[66,18,6],[69,19,4]],'Aku memilih bekal untuk dibawa ke kapal.'],
 ['Mila',13,41,[[39,18,6],[44,20,8]],'Pita rambutku hampir terbang waktu ferinya merapat!'],
 ['Pak Tanu',33,41,[[24,23,7],[32,24,5]],'Dulu dermaga ini cuma punya satu tambatan.']
];

