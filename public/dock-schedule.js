// One vessel uses the passenger berth at a time. Times are Kaldera minutes.
export const berth={x:52,y:48};
export const crossingMinutes=50;
export const fleet=[
  {name:'Feri Cakrawala',route:'Pulau Aster',kind:0,width:110,height:57},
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
 ['Bu Rini, petugas loket',2,42,[[10,8,5],[14,8,3]],'Daftar pelayaran hari ini ada di papan keberangkatan. Silakan duduk sambil menunggu.'],
 ['Pak Harun, kepala tambat',5,41,[[51,30,3],[51,45,5],[53,42],[53,29]],'Aku memeriksa tali haluan sebelum jembatannya dibuka.'],
 ['Nita, pengatur antrean',2,41,[[46,21,6],[51,27,4],[53,22]],'Penumpang yang turun lewat tengah. Tunggu di tepi pelataran dulu, ya.'],
 ['Rafi, kuli angkut',5,41,[[11,26,4],[17,31],[17,41,3],[17,30],[17,27],[31,26,4]],'Muatan yang berat kutaruh paling bawah supaya kapal tetap seimbang.'],
 ['Dian, awak kapal',6,41,[[77,24,5],[85,29],[85,41,4],[85,28]],'Aku sedang menghitung pelampung untuk pelayaran berikutnya.'],
 ['Bu Nuri, penjual sate',2,41,[[59,14,10],[61,14,3]],'Sate ikan baru matang. Asapnya selalu terbang ke arah laut.'],
 ['Mbak Sari, penjual es',2,41,[[71,14,9],[72,15,4]],'Es jeruk pesanan awak kapal sudah kubungkus.'],
 ['Pak Man, penjual bekal',0,41,[[82,14,10],[81,15,3]],'Daun pisangnya kulipat rapat supaya nasi tetap hangat sampai tujuan.'],
 ['Alya, penumpang',4,42,[[21,10,8],[15,8,3],[18,17,5]],'Aku memilih kursi dekat jendela supaya bisa melihat mercusuar.'],
 ['Raka, penumpang',3,41,[[37,19,4],[48,24],[49,28,5],[45,21]],'Itu kapal kita? Aku ingin jadi yang pertama melihatnya merapat!'],
 ['Ibu Asih',2,41,[[65,17,5],[62,19],[50,25,6],[58,20]],'Aku membeli bekal dulu. Perjalanan ke pulau cukup panjang.'],
 ['Bagas, pemusik keliling',4,41,[[27,17,5],[38,21,4],[44,25,7]],'Kalau klakson kapal berbunyi, aku berhenti bermain sebentar.']
];

