// Each exchange follows the trainer, the player, then the trainer again.
const trainerLines = {
  1: ['Tolong tahan ujung petanya. Kemarin aku menggambar jalan tembus di sini.', 'Terus, tadi kamu tembus ke mana?', 'Ke tembok. Pinjam pensil, dong. Aku mau gambar tembok yang bagus sekali.'],
  2: ['Coba tepuk tangan sesudah ketukan ketiga. Satu, dua, tiga…', 'Sekarang?', 'Nah! Infernape sampai ikut menghentakkan kaki. Sekali lagi, ya?'],
  3: ['Pegang pita ini setinggi bahumu. Lihat ujungnya?', 'Tadi ke barat. Sekarang malah turun.', 'Makanya kita tunggu. Garchomp boleh berani, tapi dia juga perlu angin.'],
  4: ['Dua bintang di sana kunamai Sendok dan Panci.', 'Kemarin kamu bilang itu tanduk Tauros.', 'Iya. Kemarin aku belum lapar.'],
  5: ['Sebentar, pegang gulungannya. Yang merah jangan ditarik.', 'Kok benangnya malah balik sendiri?', 'Itu dia! Whimsicott suka pura-pura jadi layangan kalau aku sibuk.'],
  6: ['Dengar? Ada dua bunyi lonceng, padahal aku memukulnya sekali.', 'Yang satu dari kapal?', 'Betul. Nakhodanya suka membalas. Aku hafal bunyi kapalnya sebelum hafal wajahnya.'],
  7: ['Lihat daun paling kecil, yang pinggirnya masih melipat.', 'Yang itu? Aku hampir melewatkannya.', 'Geser sedikit ke sini. Dari sisiku kelihatan tetes air di dalamnya.'],
  8: ['Aku menyembunyikan seekor burung di lukisan lentera ini.', 'Di antara kelopak merah itu?', 'Coba putar lenteranya. Nah, sekarang lihat bayangannya.'],
  9: ['Tutup mata sebentar. Dua jam ini bunyinya sama, ya?', 'Yang satu seperti tersandung tiap beberapa detik.', 'Akhirnya ada yang dengar! Rotom sudah tiga kali dituduh mengerjai jarumnya.'],
  10: ['Begitu kipasku menutup, masuk dari kiri. Anggap saja ini panggung.', 'Kalau aku lupa harus bilang apa?', 'Bungkuk saja. Itu caraku menyembunyikan tawa kalau aku lupa dialog.'],
  11: ['Aku latihan satu bait lagi. Boleh dengarkan dari situ?', 'Di ujung tadi suaramu jadi pelan. Itu disengaja?', 'Iya. Aku membayangkan menyanyikannya untuk satu orang. Ternyata sampai juga, ya.'],
  12: ['Kau datang tepat saat aku hendak memutuskan sesuatu yang penting.', 'Penting sampai perlu penonton?', 'Tentu. Kue yang terakhir ini harus dibagi dengan adil. Duduklah, kupotongkan separuh.'],
  13: ['Sebelum aku balik halamannya, coba ingat bentuk segel yang tadi.', 'Lingkaran kecilnya terbuka di kiri. Sengaja aku perhatikan.', 'Bagus. Catatan lama ini menggambarnya terbalik. Sini, kuberi ruang supaya kau bisa membandingkan.'],
  14: ['Aku menemukan mantra untuk mengeringkan satu kaus kaki.', 'Cuma satu? Kalau sepasang bagaimana?', 'Ya dibaca dua kali. Mantra ini sudah menyelamatkan banyak pagiku.'],
  15: ['Kalau kembali lewat lorong yang sama, tandanya harus kelihatan dari arah sebaliknya.', 'Pantas kamu menggambar panah di kedua sisi batu.', 'Dulu aku cuma menggambar satu. Aku sendiri yang tersesat.'],
};
const residentVoices = {
  'Pak Wira': [3,'Kapan saat yang enak untuk melempar kail?'],
  'Bu Mira': [4,'Yang sebelah sini sudah kebagian air, Bu?'],
  'Bu Leli': [5,'Bu, hari ini sempat istirahat di mana?'],
  'Gilang': [6,'Kamu lagi lihat apa, Gilang?'],
  'Nenek Rumi': [7,'Aku boleh duduk sebentar di sebelah Nenek?'],
  'Mas Aji': [8,'Mas, masih jauh rute antaranmu?'],
  'Pak Bima, satpam': [9,'Malam, Pak. Bagaimana keadaan jalur di depan?'],
  'Bu Lintang, satpam': [10,'Bu Lintang, malam ini yang perlu kuperhatikan apa?'],
  'Danu, kurir': [11,'Danu, kirimannya mau dibawa ke mana?'],
  'Pak Sabar': [12,'Pak, bagaimana kabar kiriman hari ini?'],
  'Ibu Tika': [13,'Bu Tika, sedang cari sesuatu?'],
  'Nino': [14,'Apa yang paling menarik di sini, Nino?'],
};
const staffGreetings = {
  boutique: [0,'Aku mau coba pakaian yang bisa kupakai keliling Kaldera.'],
  shop: [1,'Pak, aku mau lihat bekal yang bisa kubawa.'],
  hall: [2,'Aku mau lihat pertandingan yang bisa kuikuti.'],
};

// Speaker, player reply and closing beat of each trainer's original exchange.
const trainerMoods = [
  [], ['point','think','laugh'], ['wave','surprise','laugh'], ['point','think','resolve'],
  ['point','think','tease'], ['point','surprise','laugh'], ['think','think','relief'],
  ['point','surprise','point'], ['tease','point','point'], ['think','think','surprise'],
  ['point','shy','laugh'], ['shy','think','relief'], ['wave','tease','tease'],
  ['think','point','point'], ['think','surprise','tease'], ['point','think','shy'],
];
const residentMood = [
  'think','think','resolve','think','point','relief','surprise','think',
  'wave','resolve','point','wave','think','wave','shy',
];

export function affectionLevel(value) {
  return Number.isFinite(value) ? Math.max(0,Math.min(5,Math.trunc(value))) : 0;
}
export function trainerSpeaker(id,name,affection) {
  return {name, portrait:'trainer-'+id, trainer:id, hearts:affectionLevel(affection?.[id])};
}
export function playerSpeaker(name,avatar) {
  return {name,portrait:'trainer-'+avatar};
}
export function trainerConversation(player,target,guest) {
  if (guest && [target.trainer,guest.trainer].sort((a,b)=>a-b).join(',')==='2,10') {
    const kirana=target.trainer===2?target:guest;
    const reina=target.trainer===10?target:guest;
    return {cast:[player,kirana,reina],lines:[
      [target.trainer===2?1:2,0,target.trainer===2?'Pas sekali! Bantu hitung ketukanku, ya?':'Pas sekali! Aku butuh satu penonton untuk latihan ini.','wave'],
      [1,2,'Reina, kali ini kipasnya ditutup pas bunyi yang pendek. Dengar, tak… dung… tak!','point','think'],
      [2,1,'Nah! Tadi aku menutupnya pas bunyi panjang. Pantas kau tertawa.','shy','laugh'],
      [0,1,'Boleh aku yang tepuk ketukan pendeknya?','wave'],
      [1,0,'Ayo. Kalau kita kompak, satu pasar bisa ikut menari.','laugh'],
    ]};
  }
  const [first,reply,last]=trainerLines[target.trainer];
  const [a,b,c]=trainerMoods[target.trainer];
  return {cast:[player,target],lines:[[1,0,player.name+', '+first[0].toLowerCase()+first.slice(1),a],[0,1,reply,b],[1,0,last,c]]};
}
export function residentConversation(player,resident) {
  const [portrait,greeting]=residentVoices[resident.name] ??
    [([3,4,5,6,7,8,9,10][resident.path[0]]??[6,7,5,3,7][Math.floor((resident.path[0]-8)/6)]),'Sedang apa hari ini?'];
  const actor={name:resident.name,portrait:'town-'+portrait};
  if(resident.path[0]>=8){
    const id=resident.path[0]-8;
    actor.customPortrait='/art/port/residents/'+id+'.webp';
    actor.expressionSet='resident-'+id;
  }
  const words=resident.line.toLowerCase();
  const mood=/terbang|tertinggal|hampir|itu kapal kita/.test(words)?'surprise'
    :/bangku|istirahat|teduh/.test(words)&&!/pukul|jadwal/.test(words)?'relief'
    :/lihat|lewat|papan|loket|pukul|arah|tambatan|sebelah/.test(words)?'point'
    :/siap|menjaga|periksa|mengikat|menghitung/.test(words)?'resolve'
    :/senang|matang|bermain/.test(words)?'laugh':residentMood[portrait];
  return {cast:[player,actor],
    lines:[[0,1,greeting,'wave','relief'],[1,0,resident.line,mood,mood==='surprise'?'surprise':'think']]};
}
export function clerkConversation(player,service,clerk) {
  const [portrait,greeting]=staffGreetings[service];
  return {cast:[player,{name:clerk.name,portrait:'town-'+portrait}],
    lines:[[0,1,greeting,'wave'],[1,0,clerk.line,'point']]};
}

