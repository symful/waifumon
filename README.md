# WaifuMon: Rival Kaldera

RPG Pokémon bergilir untuk praktikum aljabar linear. Pemain membuat karakter, lalu turun dari kapal di Dermaga Layar Timur bersama Charizard dan Venusaur. Setiap Pokémon memakai statistik tetap dan pulih saat memulai pertandingan. Di Gua Prisma, enam lantai berurutan memiliki labirin bercabang dengan teras batu, fosil, sungai, es, lava, dan kristal.

### Jalur Jembatan Vektor

Dari Kebun Embun, ambil jalan utara ke Telaga Tirai. Pungut empat pelat kuningan di sepanjang tepi danau, lalu ikuti jalan timur menuju Dataran Aster. Tekan tombol interaksi di katrol dan susun dua vektor hingga ujungnya mencapai bendera (4, 2). Dataran Aster masuk ke peta teleportasi setelah pemain tiba.

Di Hutan Rimbun, periksa batang tumbang di depan mulut Gua Prisma. Potong dari ujung berdaun menuju pangkal dan tarik gergaji saat jarumnya masuk ke bagian bergaris. Di lantai 2, Galeri Fosil, ada katrol lain sebelum tangga ke lantai 3. Kedua katrol memakai isi tas yang sama dan menyimpan status jembatan masing-masing.

### Babel Tower · Sprint 04 dan 05

Dari Pusat Kota Kaldera, ambil jalan timur ke **Distrik Liga**. Lewati papan latihan dan lingkaran Mira ke utara. Cari menara beratap biru dengan jam emas di sebelah barat Balai Liga. Dekati pintu dan tekan **E**. Gunakan kontrol eksplorasi biasa di dalam menara. **E** mengaktifkan tangga, panel, atau lift. **Esc** menutup soal. Tombol mengikuti pengaturan kontrol pemain.

- **Sprint 04.** Gunakan tangga **LAB B1** di kiri lobi. Buka brankas dengan determinan dan invers, kalibrasi tiga SPL, gerakkan lift dengan perkalian silang, lalu periksa rank, nulitas, dan transpos. Setelah B4, gunakan lift ke lobi.
- **Sprint 05.** Tangga **LT 1** di kanan lobi bisa diakses sejak awal. Selaraskan kristal dengan basis ortonormal, arahkan laser ke reseptor, lalu coba serangan biasa pada Metagross. Pecahkan perisainya dengan dua pasangan eigen untuk memicu tiga pukulan.

Selesaikan panel tengah untuk membuka tangga atau lift di kanan. Lampu berubah dari merah ke hijau. Untuk kembali ke ruangan sebelumnya atau keluar dari lobi, berjalanlah ke pintu selatan.

Masukkan nilai matriks per baris dan gunakan titik desimal. Modul di `game_wasm/src/matrix_lab.rs` dan `game_wasm/src/tower.rs` dipakai bersama oleh WebAssembly dan server. Kedua jalur memakai satu akun WaifuMon. Periksa status **4/4 panel** dan **3/3 tingkat** di lobi setelah login ulang. Progres ini terpisah dari duel Mira.

### Bermain di Windows

Dari akar proyek, jalankan perintah berikut setelah memasang Rust (`cargo` dan `rustc`), target `wasm32-unknown-unknown`, `wasm-pack`, dan **Node.js 18 atau lebih baru**. Node dipanggil di dua tempat: `server/build.rs` menyusun `journeys.json` dan `habitats.json` saat kompilasi, dan `server/src/simulation.rs` menjalankan `server/simulator/bridge.cjs` saat battle. `server/simulator/package.json` mensyaratkan `node >= 18`.

```powershell
npm ci --prefix server/simulator --omit=optional --ignore-scripts
rustup target add wasm32-unknown-unknown
cd game_wasm
cargo test
wasm-pack build --target web --out-dir ../public/pkg
cd ../server
cargo run --locked
```

`public/pkg/` masuk `.gitignore`, jadi klon bersih belum punya `pkg/game_wasm.js` maupun `pkg/game_wasm_bg.wasm`. `public/app.js` mengimpor modul itu tepat setelah login; tanpa langkah `wasm-pack` di atas, permainan berhenti di layar masuk. Bila `rustup target list --installed` belum memuat `wasm32-unknown-unknown` atau `wasm-pack --version` gagal, pasang keduanya lebih dulu.

Buka [game lokal](http://localhost:3000) — port bawaan `VALLEY_BIND` adalah `0.0.0.0:3000`, ditetapkan di `server/src/main.rs` — tekan layar judul, lalu pilih **Masuk** untuk akun lama atau **Daftar** untuk membuat akun. Gunakan panah atau WASD untuk berjalan, Shift sekali untuk mengganti mode jalan atau lari, dan E untuk memasuki gedung atau memakai konter. Melintasi gerbang jalan akan memindahkan pemain ke kawasan tetangga. Klik minimap atau tekan **M** untuk membuka peta, lalu pilih kawasan yang sudah dikunjungi untuk teleport. Tekan **M** lagi untuk menutupnya. Tombol **Simpan ke SQLite** mencatat posisi serta statistik. Perjalanan antarlokasi dan perubahan inventaris, karakter serta pertandingan tersimpan otomatis.

Klik potret atau tekan **F** untuk membuka menu. Ikon kompas mengganti orientasi minimap antara utara tetap di atas dan mengikuti arah hadap pemain. Di kanan atas, **C** membuka Dex Trainer, **B** membuka Tas, **T** membuka Tim, dan **K** membuka Pokédex. Klik cuaca untuk membuka kalender. Pintasan bisa diubah di **Kontrol**.

Empat belas kawasan luar terhubung ke Pusat Kota Kaldera. Kamera mengikuti pemain melalui pantai, lereng, tanah gersang, kebun dan telaga air terjun. Temukan Butik Pita di Kampung Tenun, Kios Kenanga di Pasar Bunga dan Balai Liga di Distrik Liga. Pintu Gua Prisma berada di Hutan Rimbun. [Denah dan konsep lokasi](docs/PETA_KALDERA.md) · [Atlas interaktif](http://localhost:3000/peta.html).

Setiap trainer memiliki rumah pribadi. Tekan **E** untuk berbicara dengan penghuni atau petugas, kemudian pilih aksi. Di alam liar, tanda **!** menandai gerakan setempat. Dekati dan tekan **E** untuk menyelidiki atau lanjutkan berjalan sampai tanda itu menghilang. Posisi dari peta lama dipindahkan satu kali ke titik masuk kawasan yang sama saat basis data diperbarui.

Jam digital memakai format 24 jam. Sepuluh menit permainan berlalu setiap tujuh detik nyata dan malam berganti pagi secara alami. Dekati kasur di rumah, tekan **E**, lalu pilih **Tidur sampai 06:00** untuk memajukan waktu petualanganmu. Jam dan jadwal trainer lain tetap berjalan sendiri. Pagi dimulai pukul 06:00, siang 11:00, sore 16:00, dan malam 19:00. Saat malam, Pak Bima meronda di pusat kota dan Bu Lintang di Pasar Bunga.

Saat peta, menu atau percakapan terbuka, jam, patroli, dan animasi lingkungan tetap berjalan. Di enam kawasan berpenghuni, lentera dan lampu jalan menyala selepas pukul 19:00. Trainer memiliki jam tidur sendiri. Yuzuki sudah tidur pukul 20:30, sedangkan Sienna sesekali menjelajah Domain Bara hingga lewat tengah malam. Kirana terkadang memainkan kendang di alun-alun pada pagi hari. Di pusat kota kamu juga bisa memasuki Kantor Pos Merpati.

Karakter dapat berjalan dan berlari dalam delapan arah. Pada [galeri sprite](http://localhost:3000/trainer.html) kamu bisa memilih trainer dan melihat geraknya dari depan, belakang, samping dan diagonal. [Perbandingan langkah lama dan baru](docs/langkah-kaldera.gif).

### Musik dan efek suara

Musik dan efek suara mulai aktif setelah input pertama di layar judul. Gunakan tombol **♫** untuk mengheningkan game. Di **Menu → Audio**, slider **Volume langkah** mengatur bunyi jalan dan lari. Geser ke 0% jika ingin mendengar musik dan efek lain saja. [Ruang dengar Kaldera](http://localhost:3000/audio.html) dapat dibuka sebelum login. Pilih OST, efek situasi, atau nama jurus untuk memutar rekaman, mengulang, mengunduh, dan menyimpan catatan per audio di browser yang digunakan.

### Pertarungan dan liga

Susun dua Pokémon di menu Tim. Melawan Pokémon liar, anggota pertama langsung turun di Singles dan kedua anggota turun di Doubles. Cari tanda gerakan di rumput tinggi, gua atau medan liar lainnya. Dekati tanda itu atau tekan **E** untuk bertarung. Saat menantang trainer atau masuk ronde liga, pilih pembuka dari koleksimu. Kedua pemain PvP mengunci pilihan sebelum lawan melihat tim mereka.

Simulator Pokémon Showdown menjalankan aturan Champions di server dengan koleksi National Kaldera. Jurus memakai PP. Prioritas, Speed, kategori jurus, tipe, ability, item pegangan dan kondisi lapangan memengaruhi jalannya pertandingan. Obat, upaya tangkap dan upaya kabur memakai giliran di alam liar. Kios Kenanga menjual perlengkapan dengan harga koin Kaldera. Kemenangan memberi 20 koin dari Pokémon liar, 45 dari trainer NPC, dan 60 dari PvP. [Aturan battle dan harga item](docs/ATURAN_BATTLE.md).

Menu **Pokédex** memuat 666 entri dari 575 nomor National. Bentuk yang belum ditemui tampil sebagai siluet dengan nama **???**. Bertemu Pokémon membuka entri, menangkapnya menambahkan tanda kepemilikan. [Sumber, cakupan dan hasil pencocokan](docs/VALIDASI_POKEDEX.md).

Untuk duel privat, satu pemain membuat kode di konter Balai Liga dan lawannya memasukkan kode dari akun serta sesi browser lain. Gym memakai dua peserta, Elite Four empat, dan Masters Eight delapan. Server membentuk braket gugur ketika divisi dan format yang sama penuh. Peserta yang putus koneksi dapat login kembali. Setiap giliran PvP memiliki batas tiga menit. Saat waktu habis, pemain yang sudah mengirim aksi menang. Jika keduanya melewatkan giliran, peserta pertama pada pasangan lolos.

Aruna, Kirana, Laras, Ratih dan Maira sudah mendapat persetujuan desain. Lima trainer baru dan empat karakter tamu menggunakan lembar konsep yang tersedia. Lima desain arsip tersimpan di galeri. Kalahkan trainer dalam duel PvE untuk membuka penampilannya, kemudian berganti di konter **Butik Pita**. Profil lama yang telah membuka Aruna tetap dapat memakainya. [Galeri konsep](https://github.com/symful/waifumon/tree/main/docs/concepts) · [Pratinjau sprite dan animasi](http://localhost:3000/trainer.html).

### Tampilan dunia dan arena

Aset desa ForgeGUI dipadukan dengan tekstur bioma, enam belas rumah pribadi, interior layanan dan sprite baru yang dibuat tim. Latar battle mengikuti lokasi awal pertarungan. Setiap kawasan memiliki beberapa komposisi, dan setiap lantai Gua Prisma memiliki seri arena sendiri. Kedua peserta PvP melihat arena Balai Liga yang sama. [Pratinjau latar battle](docs/arena-kaldera.jpg). Tautan `?visual=forge` dan `?visual=codex` memilih latar battle tertentu. Perbandingan aset desa awal serta kedua arena tersedia di [galeri visual](http://localhost:3000/compare.html).

### Antarmuka GBA

Layar permainan memakai aset `pret/pokeemerald` yang disalin ke `public/gba/`: 8 bingkai jendela sembilan-potong (`frames/`), 15 panel battle (`battle/`), 84 strip animasi serangan (`anim/`), dan 2 huruf bitmap TTF (`fonts/`). Lembar `public/gba/gba.css` menyediakan palet, bingkai, dan komponen; `public/gba/gba.js` menyediakan `printText`, `gbaCursor`, `setBar`, dan `drawStrip`. Halaman di luar permainan (`trainer.html`, `audio.html`, `compare.html`, `peta.html`) menambah `public/gba/gba-pages.css`. Rincian aturan dan cara menambah aset ada di [catatan teknis GBA](docs/GBA_UI.md); peta lapis kode ada di [arsitektur](docs/ARSITEKTUR.md). Halaman uji komponen dijalankan dari luar `public/`, bukan halaman rilis.

### Menjalankan pada VPS Linux

Game publik tersedia di [WaifuMon: Rival Kaldera](https://waifumon.kataakhtarnamatimnyaapayah.my.id/). Di VPS Debian, layanan `waifumon` menjalankan rilis dari `/opt/waifumon/current` dan menyimpan akun serta progres di `/var/lib/waifumon/game.db`. Proses game memakai port loopback 8131 (`VALLEY_BIND=127.0.0.1:8131`, [unit systemd](deploy/waifumon.service) baris 10), berbeda dari port lokal bawaan 3000. Caddy mengelola HTTPS untuk subdomain ini. Konfigurasi yang digunakan tersedia di [unit systemd](deploy/waifumon.service) dan [konfigurasi situs Caddy](deploy/waifumon.caddy).

Pasang dependensi simulator dan bangun WASM seperti di atas, lalu jalankan `cargo build --release --locked` dari direktori `server`. Sertakan direktori `public` dan `server/simulator` dalam struktur yang sama di VPS. Untuk menjalankan biner dari direktori lain, tetapkan `VALLEY_PUBLIC` ke jalur absolut folder `public`, `VALLEY_SIMULATOR` ke jalur absolut `server/simulator/bridge.cjs` dan `VALLEY_DATABASE` ke berkas SQLite pada penyimpanan persisten. Gunakan `VALLEY_BIND=127.0.0.1:3000` jika reverse proxy HTTPS berada di mesin yang sama. Semua peserta menggunakan alamat server yang sama melalui browser Windows.

Unit systemd mengeksekusi `/opt/waifumon/current/bin/waifumon` (`deploy/waifumon.service:10`), sedangkan `server/Cargo.toml` menamai paket dan biner `server`. Samakan nama lewat langkah penyalinan berikut; jangan mengubah unit di repo.

```bash
cargo build --release --locked
install -m 755 target/release/server /opt/waifumon/current/bin/waifumon
```

Sprite Pokémon berasal dari koleksi PokéAPI dan Pokémon Showdown. [Atribusi dan sumber per koleksi](docs/VALIDASI_POKEDEX.md). Latar arena dan lembar konsep dibuat tim. Mesin Rust menggambar bagian dunia yang terlihat kamera, riak arus, kegiatan trainer serta tanda perjumpaan ke framebuffer yang mengikuti ukuran layar.

## Vector Valley - Starter Kit Aljabar Linear (Bab 3)

Proyek pembelajaran berbasis proyek (*Project-Based Learning*) menggunakan game RPG bergaya Game Boy Advance ($240 \times 160$ piksel) yang berjalan di peramban dengan **Rust + WebAssembly (WASM)** dan menggunakan **Axum + SQLite** di sisi server.

Mahasiswa bertugas mengimplementasikan fondasi matematika **Bab 3: Ruang Vektor Euclidean** (*Elementary Linear Algebra* - Howard Anton), memodifikasi mekanik game berbasis vektor, serta memperbarui skema basis data SQLite untuk menyimpan progres permainan.

| Atribut | Keterangan |
| :--- | :--- |
| **Mata Kuliah** | Aljabar Linear (Praktikum) / *Linear Algebra (Practicum)* |
| **Kode / SKS / Sifat** | `25TI2103` • 1 SKS • Wajib • Semester III (Kelompok: Multimedia) |
| **Bentuk & Metode** | Tutorial, Praktik • *Problem-Based Learning, Project-Based Learning* |
| **Media** | Luring atau daring (pengembangan lokal dengan Cargo dan `rust-analyzer`) |
| **Program Studi / Jurusan** | Sarjana Terapan (D4) Teknik Informatika - Teknik Komputer & Informatika |
| **Penyusun** | Muhammad Rizqi Sholahuddin |
| **Repositori Proyek** | **`WaifuMon-Rival-Kaldera`** (branch `main`; kode Kaldera, bukan starter kelas `kyeiki/25ti2103-alin`) |
| **Pengumpulan & Penilaian** | **Microsoft Teams (Assignments - LMS Kampus)** |

---

## 1. Prasyarat dan Perangkat Lunak yang Diperlukan

Pasang perangkat lunak berikut sebelum mulai. Petunjuk untuk Windows, macOS, dan Linux tersedia di [panduan instalasi](docs/PANDUAN_INSTALASI.md).

### Perangkat Lunak Wajib
1. **C/C++ Build Tools** *(untuk menautkan program Rust dan mengompilasi SQLite dengan fitur `bundled`)*:
   - **Windows:** [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (centang beban kerja **"Desktop development with C++"**).
   - **macOS:** Xcode Command Line Tools (`xcode-select --install`).
   - **Linux (Ubuntu/Debian):** `sudo apt update && sudo apt install -y build-essential pkg-config curl`.
2. **Rust & Cargo:** Unduh melalui [rustup.rs](https://rustup.rs/) (`rustup-init.exe` di Windows, atau skrip `curl` di macOS/Linux).
3. **Target WebAssembly (`wasm32-unknown-unknown`):**
   ```bash
   rustup target add wasm32-unknown-unknown
   ```
4. **`wasm-pack`:** Unduh installer (`wasm-pack-init.exe` untuk Windows atau skrip `init.sh` untuk macOS dan Linux) dari [wasm-bindgen.github.io/wasm-pack/installer/](https://wasm-bindgen.github.io/wasm-pack/installer/), atau pasang melalui Cargo dengan perintah berikut.
   ```bash
   cargo install wasm-pack
   ```
5. **Node.js 18 atau lebih baru:** Unduh di [nodejs.org](https://nodejs.org/). Wajib karena `server/build.rs` memanggil `node journeys.mjs` dan `node habitats.mjs`, dan `server/src/simulation.rs` menjalankan `server/simulator/bridge.cjs` untuk Pokémon Showdown. Setelah Node terpasang, jalankan `npm ci --prefix server/simulator --omit=optional --ignore-scripts`.
6. **Git:** Unduh di [git-scm.com/downloads](https://git-scm.com/downloads) untuk mengkloning repositori proyek Kaldera. Jangan memakai starter kelas `kyeiki/25ti2103-alin`; starter itu tidak memuat `deploy/`, `scripts/`, `tests/`, maupun `public/gba/`.
7. **Peramban modern** (Chrome, Edge, Firefox, atau Safari) dan **koneksi internet saat kompilasi pertama** agar crate Rust dan `wasm-opt` dapat diunduh secara otomatis.

### Disarankan / Opsional
- **Visual Studio Code** ([code.visualstudio.com](https://code.visualstudio.com/)) + ekstensi **`rust-analyzer`** (untuk pelengkapan otomatis dan pemeriksaan kesalahan pada kode Rust).
- **DB Browser for SQLite** ([sqlitebrowser.org/dl](https://sqlitebrowser.org/dl/)) atau ekstensi **SQLite Viewer** di VS Code untuk memeriksa isi berkas `server/game.db`.
- SQLite dikompilasi bersama server melalui fitur `bundled` di `server/Cargo.toml`. Simulator battle Rival Kaldera berjalan di Node.js 18+ (butir 5 di atas).

---

## 2. Struktur Proyek

```text
WaifuMon-Rival-Kaldera/
├── deploy/                  unit systemd dan situs Caddy
├── game_wasm/               crate Rust -> WASM (engine 240x160, linalg)
│   ├── Cargo.toml
│   └── src/
│       ├── linalg.rs        # [AREA KERJA UTAMA] Implementasi dan uji unit Bab 3
│       └── lib.rs           # Engine GBA 240x160 (boleh dimodifikasi untuk tantangan)
├── migrations/              01_init.sql, 02_add_stats.sql, 03_seen.sql
├── public/                  klien statis yang disajikan ServeDir
│   ├── app.js               # loop permainan di peramban
│   ├── world.json           # peta, NPC, jadwal
│   ├── gba/                 # gba.css, gba-pages.css, gba.js, frames/, battle/, anim/, fonts/, manifest.json
│   └── pkg/                 # hasil wasm-pack (masuk .gitignore)
├── scripts/                 pokemon_catalog.py, mega_sprites.py, audio/
├── server/                  Axum + SQLite
│   ├── build.rs             # memanggil node untuk journeys.json dan habitats.json
│   ├── simulator/           bridge.cjs (Showdown) + package.json (node >= 18)
│   └── src/                 main.rs, expedition.rs, arena.rs, simulation.rs, world_time.rs, voyage.rs, field_input.rs
├── tests/                   uji node --test (*.test.mjs)
└── docs/
    ├── PANDUAN_INSTALASI.md           # Panduan instalasi (Windows, macOS, Linux)
    ├── GBA_UI.md                      # Catatan teknis antarmuka GBA
    ├── ARSITEKTUR.md                  # Peta lapis klien, server, simulator
    ├── JOBSHEET_BAB3_VECTOR_VALLEY.docx  # Templat lembar kerja (tidak diubah)
    └── JOBSHEET_BAB3_VECTOR_VALLEY_053_055.docx  # Lembar kerja terisi, 18 halaman, bukti di docs/bukti/
```

---

## 3. Alur Kerja & Cara Menjalankan

### Langkah 0: Klon repositori proyek

Klon repositori proyek Kaldera dari alamat yang diberikan pengelola kelas, lalu masuk ke akar proyek — folder yang memuat `server/`, `game_wasm/`, `public/`, `deploy/`, `scripts/`, dan `tests/`.

```bash
git clone <URL repositori proyek>
cd WaifuMon-Rival-Kaldera
```

Jangan memakai `https://github.com/kyeiki/25ti2103-alin.git`; itu starter tugas, bukan kode Kaldera.

### Langkah 1: Implementasikan dan Uji Fungsi Vektor (`cargo test`)

Buka `game_wasm/src/linalg.rs`. Di repo ini keenam fungsi sudah terisi dan tidak ada `todo!()` tersisa, jadi langkah ini hanya menjalankan uji unitnya. Jalankan perintah berikut untuk menguji implementasimu.

```bash
cd game_wasm
cargo test
```

Pastikan seluruh uji unit berstatus **`ok`** sebelum melanjutkan.

### Langkah 2: Kompilasi ke WebAssembly

Kompilasi kode Rust ke folder `public/pkg`:

```bash
wasm-pack build --target web --out-dir ../public/pkg
```

*(Ulangi perintah ini setiap kali kamu mengubah kode di dalam folder `game_wasm/`).*

### Langkah 3: Jalankan Server dengan SQLite

```bash
cd ../server
cargo run
```

Buka **`http://localhost:3000`** di peramban laptop. Untuk mencoba tombol arah virtual di ponsel, akses alamat IP lokal laptop dari jaringan Wi-Fi yang sama.

Isi nama pengguna dan kata sandi akun uji, misalnya `uji-vector` dan `Vector-Uji-2026!`. Kedua kolom wajib diisi. SQLite menyimpan hash kata sandi yang dihasilkan dengan Argon2id. Klik **Simpan ke SQLite**, nyalakan ulang server, lalu login kembali dengan kredensial yang sama untuk memulai sesi baru dan memuat posisi terakhir.

### Lingkungan server (`VALLEY_*`)

Server membaca empat variabel lingkungan. Semuanya opsional; nilai bawaan berlaku bila variabel tidak diset.

| Variabel | Nilai bawaan | Isi |
| --- | --- | --- |
| `VALLEY_BIND` | `0.0.0.0:3000` (`server/src/main.rs`) | Alamat dan port dengar. |
| `VALLEY_DATABASE` | `server/game.db` (atau `game.db` bila dijalankan dari `server/`) | Berkas SQLite akun dan progres. |
| `VALLEY_PUBLIC` | `../public` relatif terhadap direktori kerja atau crate | Akar berkas statis untuk `ServeDir`. |
| `VALLEY_SIMULATOR` | `server/simulator/bridge.cjs` (dicari juga di `simulator/bridge.cjs` dan sekitar `CARGO_MANIFEST_DIR`) | Skrip Node simulator Pokémon Showdown. |

Contoh menjalankan biner hasil `cargo build` dari direktori lain:

```powershell
$env:VALLEY_BIND='127.0.0.1:3000'
$env:VALLEY_DATABASE='C:\WaifuMon\data\game.db'
$env:VALLEY_PUBLIC='C:\WaifuMon\public'
$env:VALLEY_SIMULATOR='C:\WaifuMon\server\simulator\bridge.cjs'
.\server\target\debug\server.exe
```

---

## 4. Daftar Tugas Wajib (Sprint 1 - Bab 3)

> Catatan repo ini: pekerjaan pada bagian 4 dan 5 sudah terisi. `game_wasm/src/linalg.rs` tidak lagi memuat `todo!()`, `migrations/02_add_stats.sql` dan `migrations/03_seen.sql` sudah ada, dan uji unit Rust berjumlah 12. Bagian di bawah dipertahankan sebagai lembar tugas asal.

### Bagian A: Implementasi Vektor (`game_wasm/src/linalg.rs`)

Lengkapi enam fungsi berikut sesuai materi Bab 3 buku Howard Anton:

1. `Vec2::dot` - Menghitung hasil kali titik (*dot product*) $\mathbf{u} \cdot \mathbf{v}$.
2. `Vec2::norm` - Menghitung norma Euclidean $\|\mathbf{v}\|$.
3. `Vec2::normalize` - Menghasilkan vektor satuan $\frac{\mathbf{v}}{\|\mathbf{v}\|}$ (kembalikan `(0, 0)` jika norma vektor $< 10^{-6}$).
4. `Vec2::project_onto` - Menghitung proyeksi ortogonal $\text{proj}_{\mathbf{a}}\mathbf{u} = \frac{\mathbf{u} \cdot \mathbf{a}}{\|\mathbf{a}\|^2}\mathbf{a}$.
5. `Vec2::slide_along_wall` - Menghitung vektor kecepatan sejajar dinding dengan mengurangi komponen yang sejajar dengan vektor normal dinding ($\mathbf{v} - \text{proj}_{\mathbf{n}}\mathbf{v}$).
6. `trainer_can_see` - Menentukan apakah pemain berada dalam jangkauan dan sudut pandang Trainer. Gunakan norma vektor untuk jarak dan hasil kali titik untuk memperoleh $\cos\theta$.

Di lantai es (tile 2), pemain mempertahankan kecepatan saat tombol arah dilepas. Saat tombol arah ditekan, kecepatan diinterpolasi menuju nilai target.

### Bagian B: Pembaruan Skema SQLite (`migrations/` & `server/`)

1. Buat berkas migrasi baru `migrations/02_add_stats.sql` untuk menambahkan minimal **1 kolom baru** di tabel `player_saves` (contoh: `spotted_count INTEGER DEFAULT 0` untuk mencatat berapa kali pemain terdeteksi oleh Trainer, atau `distance_walked REAL DEFAULT 0.0`).
2. Perbarui `server/src/main.rs` dan `public/index.html` agar nilai kolom baru ikut disimpan saat tombol **Simpan ke SQLite** ditekan dan dimuat kembali saat pengguna login kembali.

---

## 5. Tantangan Modifikasi Vektor (Pilih Minimal 1)

Modifikasi `game_wasm/src/lib.rs` (dan/atau `public/index.html`) dengan menambahkan minimal **satu** fitur gameplay baru berbasis konsep vektor:

* **Opsi 1 - Wind Zone / Arus Sungai:** Tambahkan *tile* baru (`3`) pada `MAP` yang memberikan vektor gaya dorong konstan $\mathbf{w} = (w_x, w_y)$ ke kecepatan pemain setiap frame.
* **Opsi 2 - NPC Trainer Patroli:** Buat NPC Trainer bergerak bolak-balik antara dua posisi $\mathbf{p}_1$ dan $\mathbf{p}_2$, lalu perbarui `trainer_dir` secara dinamis mengikuti vektor satuan arah geraknya.
* **Opsi 3 - Custom Map & Obstacle:** Rancang ulang `MAP` menjadi puzzle lantai es (momentum dan interpolasi kecepatan) yang memuat rintangan dinding (proyeksi ortogonal) dan minimal dua NPC Trainer yang memiliki sudut pandang berbeda.
* **Opsi 4 - Visualisasi Vektor / Sprite AI (Bonus):** Ganti kotak warna dengan *spritesheet* 16×16 yang dibuat dengan AI, atau gambar garis vektor arah hadap Trainer langsung di *framebuffer*.


### Penjelasan modifikasi yang dikerjakan

Empat opsi dikerjakan sekaligus. Arus sungai menambahkan tile `3` yang menjumlahkan
vektor dorong tetap $\mathbf{w}=(0{,}78\,;\,0)$ ke kecepatan pemain setiap langkah,
jadi pemain hanyut ke kanan walau tidak menekan tombol. Lantai es memakai interpolasi
$\mathbf{v} + 0{,}10(\mathbf{u}-\mathbf{v})$ sehingga kecepatan berubah bertahap dan
momentum bertahan setelah tombol dilepas, sementara tabrakan dinding membuang komponen
normal lewat $\mathbf{v}-\mathrm{proj}_{\mathbf{n}}(\mathbf{v})$ agar pemain meluncur
sepanjang dinding. Patroli trainer berjalan bolak-balik antara dua titik dengan arah
satuan $\mathbf{d}/\lVert\mathbf{d}\rVert$, dan badan NPC berputar lewat delapan oktan
sebelum melangkah sehingga sprite menghadap arah geraknya. Pengujian: `cargo test` di
`game_wasm/` lulus 13 kasus, termasuk kasus patroli dua titik, momentum es, dan delapan
oktan arah sprite.

---

## 6. Rubrik Penilaian (Microsoft Teams)

Penilaian dilakukan melalui **Microsoft Teams (Assignments)** berdasarkan 4 komponen berikut:

| Kriteria | Bobot | Indikator Penilaian |
| --- | --- | --- |
| **Kebenaran Matematika (`linalg.rs`)** | **40%** | Seluruh uji unit lulus saat `cargo test` dijalankan dengan kode pengujian asli. Rumus sesuai dengan Bab 3 buku Howard Anton. |
| **Fungsionalitas Game (WASM)** | **20%** | Game berhasil dikompilasi ke WASM, karakter bergerak mulus dan meluncur di lantai es, serta tanda `!` muncul saat Trainer mendeteksi pemain. |
| **Pembaruan dan Persistensi SQLite** | **20%** | Berkas migrasi baru valid. Hash kata sandi dan nilai kolom baru tersimpan di `game.db`. Progres dapat dimuat setelah server dinyalakan ulang dan pengguna login kembali. |
| **Modifikasi Kreatif Berbasis Vektor** | **20%** | Minimal satu modifikasi berfungsi dan konsep vektornya dijelaskan di `README.md` serta lembar kerja mahasiswa. |

---

## 7. Ketentuan Pengumpulan (Microsoft Teams)

Pengumpulan dan penilaian tugas dilakukan melalui **Microsoft Teams (tab Assignments)** *(tidak menggunakan GitHub Classroom ataupun Pull Request ke repositori kelas)*.

Unggah hasil pekerjaanmu pada penugasan di **Microsoft Teams** dengan menyertakan:

1. **Arsip proyek kode sumber** (`.zip` berisi `game_wasm/`, `server/`, `public/`, `migrations/`, dan `README.md`). **Kecualikan folder `game_wasm/target/` dan `server/target/`** agar arsip lebih kecil. *(Opsional: kamu boleh mencantumkan tautan repositori GitHub pribadimu di catatan pengumpulan MS Teams atau Jobsheet jika menyimpan arsip kode di GitHub.)*
2. **Berkas `server/game.db`** hasil pengujianmu sendiri di dalam paket pengumpulan (berisi minimal satu akun dengan nama atau NIM-mu, serta kolom baru hasil migrasi SQLite). *(Catatan: apabila kamu juga meng-commit ke Git pribadi, file `.db` ada di `.gitignore`, sehingga perlu ditambahkan eksplisit dengan `git add -f server/game.db`.)*
3. **Penjelasan singkat (3-5 kalimat)** di bagian bawah `README.md` (dan pada Isian 5.1 di Jobsheet) mengenai **modifikasi vektor** yang kamu buat.
4. **Berkas [`docs/JOBSHEET_BAB3_VECTOR_VALLEY_053_055.docx`](docs/JOBSHEET_BAB3_VECTOR_VALLEY_053_055.docx)** yang telah diisi lengkap (potongan kode, tangkapan layar yang menunjukkan terminal, peramban, dan isi `game.db`, serta jawaban analisis).

## Implementasi keempat tantangan vektor

**Opsi 1 — Arus sungai.** Pada tile 3, setiap langkah simulasi menjumlahkan kecepatan kendali dengan vektor arus (0,78 piksel ke kanan, 0 piksel vertikal), sehingga pemain tetap hanyut ketika melepas tombol.

**Opsi 2 — Trainer patroli.** Dua trainer memperbarui arah dengan menormalisasi selisih antara tujuan dan posisi, lalu berbalik saat mencapai ujung lintasan.

Dua tantangan yang kami pilih adalah **Opsi 1 (arus sungai)** dan **Opsi 3 (lantai es + sliding dinding)**. Pada arus, kecepatan pemain tidak diset langsung tetapi `target + (0,78 , 0)`, sehingga pemain tetap hanyut ke kanan walau tombol dilepas, dan riak air digambar ulang tiap beberapa frame. Pada es, kecepatan diinterpolasi `v + (target - v) * 0,10` hanya ketika ada masukan, jadi momentum bertahan; saat menabrak dinding, komponen normal dibuang lewat proyeksi ortogonal `v - (v·n̂)n̂` sehingga pemain meluncur sejajar dinding, bukan berhenti. Keduanya diuji lewat `cargo test` (12 lulus) dan diamati langsung di Gua Prisma.

**Opsi 3 — Puzzle lantai es.** Di Gua Prisma, es mempertahankan momentum dan menginterpolasi kecepatan menuju arah masukan, tabrakan membuang proyeksi kecepatan pada normal dinding, dan dua penjaga dengan sudut pandang 62° serta 100° mendeteksi pemain melalui dot product.

**Opsi 4 — Sprite AI.** Orientasi vektor gerak memilih baris depan, belakang, kiri atau kanan pada spritesheet. Kolom animasi mengikuti fase langkah, lari, dan kegiatan karakter.

### Antarmuka pertarungan

Pertarungan memakai satu layar penuh: latar arena mengisi seluruh jendela, Pokémon
dan pelat HP berdiri di atasnya, lalu sabuk perintah di bawah. Sabuk itu tingginya
tetap, `calc(var(--gba-px) * 84)` = 168 px, bukan persentase layar. Di dalamnya ada
dua kotak: kotak kiri berisi giliran, catatan, dan keterangan jurus; kotak kanan
berisi daftar perintah. Kotak kiri melebar mengisi sisa ruang, kotak kanan selebar
`calc(var(--gba-px) * 200)` = 400 px dan menempel sudut kanan.

Kedua kotak memakai bingkai yang sama, `frame-02` dengan irisan 8 px, dan isi
kertas `rgba(255,251,230,.9)`. Panah pilihan berkedip di kiri tiap tombol, dan
penanda fokus digambar dengan `box-shadow` ke dalam supaya tidak terpotong
`overflow:hidden`. Tombol panah memindahkan pilihan satu langkah, bukan dua.
