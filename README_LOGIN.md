# README_LOGIN

Panduan alur login, cara menjalankan, dan konfigurasi uji coba proyek **WaifuMon: Rival Kaldera** (Sprint 04 dan 05).

## 1. Cara menjalankan program

Prasyarat: Rust dan Cargo, target `wasm32-unknown-unknown`, `wasm-pack`, dan Node.js 18 atau lebih baru. Jalankan dari akar folder proyek (`WaifuMon-Rival-Kaldera`):

```powershell
npm ci --prefix server/simulator --omit=optional --ignore-scripts
rustup target add wasm32-unknown-unknown
cd game_wasm
cargo test
wasm-pack build --target web --out-dir ../public/pkg
cd ../server
cargo run --locked
```

Server membuat atau membaca basis data SQLite `server/game.db` dan menjalankan migrasi secara otomatis saat mulai. Setelah muncul `Server berjalan di http://0.0.0.0:3000`, buka <http://localhost:3000> di peramban.

Arsip proyek tidak menyertakan folder `target/`, `public/pkg/`, dan `server/simulator/node_modules/` agar ukurannya ringan. Ketiganya dibentuk oleh perintah di atas. Berkas `server/game.db` sudah disertakan dalam keadaan bersih: skema tersedia, tetapi belum ada akun pengguna.

## 2. Alur login

1. Buka alamat server, lalu pada layar judul pilih **Masuk** untuk akun yang sudah ada atau **Daftar** untuk membuat akun lokal baru.
2. Formulir mengirim `POST /api/register` atau `POST /api/login` ke origin yang sama dengan badan JSON `{"username": "...", "password": "..."}`. Tidak ada endpoint login pihak ketiga, OAuth, atau layanan autentikasi eksternal.
3. Pendaftaran membuat akun lokal. Nama pengguna maksimal 32 karakter, tanpa karakter kontrol, dan unik tanpa membedakan huruf besar/kecil. Kata sandi minimal 8 karakter. Kata sandi disimpan sebagai hash Argon2id pada kolom `users.password_hash` di SQLite, bukan teks biasa. Login memverifikasi hash yang sama.
4. Setelah login berhasil, server membuat sesi di memori dan mengirim cookie `vector_valley_session` dengan atribut `HttpOnly`, `SameSite=Strict`, dan `Max-Age` 8 jam. Atribut `Secure` ditambahkan bila permintaan datang melalui HTTPS/reverse proxy. Semua API permainan memakai sesi ini; permintaan tanpa sesi yang sah ditolak dengan status 401.
5. Login yang berhasil membuka permainan. Tombol **Simpan ke SQLite** menyimpan posisi dan statistik. Progres perjalanan, inventaris, karakter, pertandingan, serta panel Babel Tower tersimpan otomatis ke `game.db`.
6. Sesi disimpan di memori server. Menyalakan ulang server membuat pengguna perlu login kembali, sedangkan akun dan progres tetap tersimpan di `game.db`.

## 3. Akun uji coba

Tidak ada akun bawaan atau kredensial yang ditulis di kode. Basis data `server/game.db` yang disertakan juga belum berisi pengguna. Buat akun uji melalui tombol **Daftar**, misalnya nama `uji-sprint45` dengan kata sandi minimal 8 karakter pilihan sendiri, lalu login dengan akun tersebut.

Akun `Akhtar_055` dan `Kemal_053` yang disebut pada jobsheet adalah akun yang dipakai saat pengujian dan tidak disertakan di basis data arsip ini.

## 4. Konfigurasi server (opsional)

| Variabel | Bawaan | Fungsi |
| --- | --- | --- |
| `VALLEY_BIND` | `0.0.0.0:3000` | Alamat dan port server. |
| `VALLEY_DATABASE` | `game.db` relatif terhadap direktori kerja (`server/game.db` bila dijalankan dari `server/`) | Berkas SQLite akun dan progres. |
| `VALLEY_PUBLIC` | `../public` | Folder berkas statis. |
| `VALLEY_SIMULATOR` | `simulator/bridge.cjs`, `server/simulator/bridge.cjs`, atau di sekitar `CARGO_MANIFEST_DIR` | Skrip Node simulator pertarungan. |

Proyek tidak memerlukan berkas `.env` atau kredensial eksternal. Konfigurasi di folder `deploy/` hanya contoh unit systemd dan Caddy tanpa rahasia.

## 5. Jobsheet individu yang disertakan

- `docs/Akhtar/Sprint04_251524055_MuhammadAkhtarKhawarizmi.docx`
- `docs/Akhtar/Sprint05_251524055_MuhammadAkhtarKhawarizmi.docx`
- `docs/Kemal/Sprint04_251524053_KemalArdian.docx`
- `docs/Kemal/Sprint05_251524053_KemalArdian.docx`

Implementasi per anggota tersimpan di `game_wasm/src/akhtar/` dan `game_wasm/src/kemal/`.
