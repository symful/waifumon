"""Original Kaldera scores. Each quoted bar is a line of eighth notes.

Numbers are scale degrees, a dash continues the previous note, and a dot rests.
The second strain develops the eight-bar theme with a new bass/response part.
"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Score:
    id: str
    name: str
    context: str
    bpm: int
    tonic: int              # MIDI pitch, close to the middle of the melody
    mode: str
    beats: int              # quarter notes per bar
    lead: str
    answer: str
    harmony: str
    groove: str
    chords: str             # scale degree of the root at each bar
    tune: str


SCORES = [
    Score("title", "Surat dari Kaldera", "Layar judul dan paspor trainer", 98, 62,
          "major", 4, "reed", "celesta", "string", "overture", "1 6 4 5 1 3 4 5",
          "3 - . 5 6 - 5 3 | 2 - 1 - . 3 2 - | 4 - 6 8 - 7 6 - | 5 - - 2 3 4 2 - | "
          "3 5 - 8 9 - 8 5 | 7 - 5 3 - - 2 3 | 4 6 5 - 2 - 4 3 | 2 - - 7 5 - . ."),
    Score("city", "Lonceng Alun-Alun", "Pusat kota, pasar, dan permukiman", 111, 60,
          "major", 4, "flute", "marimba", "guitar", "market", "1 4 2 5 3 6 2 5",
          ". 3 5 6 - 5 3 . | 4 - . 6 5 - 4 3 | 2 4 . 6 9 - 8 6 | 7 - 5 4 2 - . 2 | "
          "3 5 7 - . 9 7 5 | 6 - 8 6 3 - . 1 | 2 4 6 - 5 4 2 . | 5 - 2 7 5 - . ."),
    Score("city-night", "Lampu di Serambi", "Jalan dan pelabuhan setelah malam tiba", 80, 62,
          "dorian", 3, "vibra", "guitar", "felt", "waltz", "1 4 1 7 6 4 2 5",
          "3 - - . 5 6 | 4 - - 2 - . | 1 - 3 5 - . | 7 - - . 5 4 | "
          "6 - 5 . 3 - | 4 - - . 2 4 | 2 - 4 3 2 . | 5 - - . . ."),
    Score("coast", "Perahu Kertas", "Pantai, pelabuhan, dan tepi kanal", 96, 65,
          "mixolydian", 3, "panpipe", "guitar", "marimba", "sailing", "1 7 4 1 6 4 7 5",
          "5 - 3 2 3 - | 4 - . 2 - 1 | 4 6 8 6 - 4 | 5 - 3 1 - . | "
          "6 - 8 9 8 6 | 4 - 6 8 - . | 7 5 4 2 - . | 2 - - . 3 4"),
    Score("forest", "Jejak di Bawah Daun", "Hutan, kebun, rute dan air terjun", 104, 60,
          "dorian", 3, "marimba", "panpipe", "harp", "canopy", "1 4 3 7 1 6 4 5",
          ". 1 3 . 5 . | 6 - 4 2 . 4 | . 3 5 7 - . | 5 4 2 . 7 - | "
          "8 . 6 5 3 . | 6 4 3 . 1 3 | 4 - 2 . 6 5 | 2 - . 5 . ."),
    Score("highland", "Sisi Timur Punggung Angin", "Gunung, dataran tinggi dan tanah gersang", 96, 62,
          "pentMajor", 4, "reed", "mandolin", "guitar", "trek", "1 4 3 5 1 4 2 5",
          "1 - 3 . 4 - - 3 | 4 5 - . 4 3 - . | 3 - 4 6 - . 5 4 | 5 - - 2 . 3 2 . | "
          "6 - 5 4 3 - 1 . | 4 5 6 - . 4 3 . | 2 - 3 . 4 2 - . | 5 - - - . . 2 3"),
    Score("interior", "Cangkir di Ambang Jendela", "Rumah, butik, kios dan kantor pos", 83, 60,
          "major", 3, "felt", "guitar", "harp", "parlor", "1 3 4 5 6 3 2 5",
          "5 - 3 . 2 3 | 7 - 5 3 - . | 4 - 3 1 3 4 | 2 - - . 7 5 | "
          "6 - 5 3 1 - | 3 - 5 7 - . | 4 2 - 6 4 2 | 5 - 2 - . ."),
    Score("league", "Teras Para Penantang", "Distrik Liga, Balai Liga, dan antrean", 116, 60,
          "lydian", 4, "horn", "celesta", "string", "procession", "1 2 5 1 6 2 4 5",
          "1 - . 3 5 - 6 - | 4 - 2 4 6 - 8 . | 7 - 5 - . 2 3 5 | 8 - - 5 3 - . . | "
          "6 8 - . 9 - 8 6 | 4 6 9 - 6 - 4 . | 8 - 6 4 2 4 - . | 7 - - - 5 - . ."),
    Score("cave", "Suara di Balik Batu", "Teras akar, galeri fosil dan sungai bawah tanah", 72, 57,
          "minor", 4, "clay", "cavebell", "hollow", "grotto", "1 1 6 4 1 3 6 5",
          ". . 5 - . 3 . . | 2 - 1 - - . . . | . 6 - . 3 - 2 . | 4 - - . . 1 . . | "
          ". . 8 - 5 . 3 - | . 7 . 5 - . . . | 6 - 3 . 2 - . 1 | . . 5 - - . . ."),
    Score("ice", "Embun yang Membeku", "Domain Es di Gua Prisma", 77, 65,
          "lydian", 3, "celesta", "flute", "glass", "snow", "1 2 3 2 1 6 4 5",
          "3 . 5 - . 8 | . 6 4 - . . | 7 . 5 3 - . | 4 - 2 . . . | "
          "8 . 7 5 - 3 | 6 - . 8 5 . | 4 . 6 - . 4 | 2 - - . 5 ."),
    Score("ember", "Napas Tungku", "Domain Bara di bawah Kaldera", 90, 57,
          "phrygian", 5, "shawm", "clay", "hollow", "furnace", "1 2 1 4 6 2 4 5",
          "1 - . 2 1 . 5 - . . | 2 - 4 . 3 - 2 . . . | 1 . 0 1 - . 3 2 . . | 4 - . 2 1 - . 4 . . | "
          "6 - 5 3 . 1 - . . . | 2 3 . 4 - 2 . 1 . . | 4 - . 6 5 . 4 - 2 . | 5 - - . . 2 . 1 . ."),
    Score("crystal", "Pembiasan Ketujuh", "Kubah Prisma di lantai terdalam", 87, 63,
          "minor", 3, "vibra", "celesta", "glass", "prism", "1 3 6 4 1 7 6 5",
          "1 5 . 8 - . | 3 . 7 . 5 - | . 6 3 1 - . | 4 . 6 8 - . | "
          "8 . 10 5 . 8 | 7 . 5 2 - . | 6 8 . 3 - 2 | 5 - . . . ."),
    Score("battle-meadow", "Langkah Menantang", "Battle liar di rute, kebun, dan Hutan Rimbun", 148, 62,
          "dorian", 4, "pulse", "marimba", "pluck", "breaks", "1 4 7 1 3 4 2 5",
          "1 3 5 . 6 5 . 3 | 4 . 2 4 6 - 5 4 | 7 5 . 2 4 2 7 . | 8 - 5 3 2 . 1 . | "
          "3 5 7 - 9 7 5 . | 6 4 8 6 4 . 2 4 | 2 . 4 6 8 6 . 4 | 5 2 5 - 7 . 5 ."),
    Score("battle-coast", "Ombak Silang", "Battle di pesisir, kanal, pelabuhan, dan telaga", 138, 64,
          "mixolydian", 3, "panpipe", "pulse", "guitar", "surge", "1 7 4 5 6 4 7 5",
          "5 3 1 3 . 5 | 7 . 5 4 2 - | 4 6 8 . 6 4 | 5 - 2 4 3 . | "
          "6 8 9 8 . 6 | 4 . 6 8 9 8 | 7 - 5 4 2 . | 5 . 7 5 3 2"),
    Score("battle-highland", "Di Atas Garis Awan", "Battle di gunung, dataran dan Tanah Bara", 130, 59,
          "minor", 5, "horn", "mandolin", "string", "climb", "1 6 4 5 3 7 4 5",
          "1 - 3 5 . 6 5 . 3 . | 6 . 3 1 3 . 5 3 - . | 4 - 1 4 . 6 . 8 6 . | 5 2 5 . 7 . 5 - . . | "
          "3 5 7 . 9 7 . 5 3 . | 7 . 5 2 . 4 2 . 7 . | 8 . 6 4 - 2 4 . 6 . | 5 - 2 5 - . 7 5 . ."),
    Score("battle-cave", "Denting dari Lorong Barat", "Battle di Teras Akar, Galeri Fosil dan Sungai Bawah Tanah", 134, 57,
          "phrygian", 4, "clay", "pulse", "metal", "quarry", "1 2 1 7 4 2 6 5",
          ". 1 1 2 - . 5 3 | 2 . 4 2 . 1 2 . | . 1 3 5 - 3 . 1 | 7 . 4 2 . 4 2 . | "
          "4 1 . 4 6 . 8 6 | 2 - 4 3 2 . 1 . | 6 3 . 1 3 5 . 6 | 5 . 2 1 . . 0 2"),
    Score("battle-ice", "Retak di Bawah Kaki", "Battle di Domain Es", 150, 64,
          "minor", 3, "celesta", "pulse", "glass", "shards", "1 6 3 7 4 1 6 5",
          "8 . 5 3 5 . | 6 3 . 1 3 6 | 7 . 5 3 . 9 | 7 5 4 2 - . | "
          "4 6 . 8 6 4 | 8 5 3 . 2 3 | 6 . 8 6 . 3 | 5 7 5 2 . ."),
    Score("battle-ember", "Arena Basal", "Battle di Domain Bara", 153, 55,
          "phrygian", 4, "shawm", "horn", "metal", "hammer", "1 2 4 1 6 2 4 5",
          "1 1 . 5 3 2 . 1 | 2 4 . 2 1 - 2 . | 4 . 4 6 5 4 2 . | 1 3 5 - 3 . 1 . | "
          "6 6 3 . 5 6 . 5 | 2 . 4 6 4 2 1 . | 8 6 . 4 6 . 5 2 | 5 2 1 . 5 2 1 ."),
    Score("battle-crystal", "Spektrum Terbelah", "Battle di Kubah Prisma", 143, 61,
          "dorian", 4, "vibra", "pulse", "glass", "refraction", "1 2 7 4 3 6 2 5",
          "1 . 5 8 . 5 3 . | 2 6 . 9 . 6 4 . | 7 . 2 5 7 . 5 2 | 4 8 . 6 4 . 2 . | "
          "3 7 . 10 7 5 . 3 | 6 . 8 6 3 1 . 3 | 2 4 . 6 9 . 6 4 | 5 . 7 5 . 2 5 ."),
    Score("battle-trainer", "Janji Seorang Rival", "Tantangan trainer, alun-alun, dan duel di rumah", 149, 60,
          "minor", 4, "pulse", "horn", "string", "rival", "1 6 3 7 4 1 2 5",
          "5 - . 1 3 . 5 8 | 6 . 3 1 3 6 8 . | 7 - 5 3 . 7 9 . | 5 4 2 . 7 - . 5 | "
          "4 6 8 . 6 4 2 4 | 8 . 5 3 1 3 5 . | 2 4 6 8 . 6 4 . | 7 . 5 2 5 - . ."),
    Score("battle-league", "Delapan Kursi", "Duel liga, PvP, dan ronde turnamen", 155, 62,
          "minor", 4, "brass", "pulse", "string", "final", "1 4 6 5 3 7 4 5",
          "1 - 5 8 . 7 5 3 | 4 - 1 4 6 . 8 . | 6 8 10 - 8 6 3 . | 5 - . 2 5 7 5 . | "
          "3 5 7 . 9 - 7 5 | 7 . 4 2 4 5 7 . | 8 6 4 . 6 8 9 8 | 7 5 . 2 5 - - ."),
]
