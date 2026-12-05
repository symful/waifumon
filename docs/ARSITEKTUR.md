# Arsitektur Kaldera

Peta lapis yang menjalankan WaifuMon: Rival Kaldera. Rujukan diperiksa pada
pohon kerja 2026-12-05.

## Tiga lapis

| Lapis | Teknologi | Letak | Tanggung jawab |
| --- | --- | --- | --- |
| Klien | JavaScript ES module, canvas, WASM | `public/` | Layar judul, login, paspor, gambar dunia, HUD, panel battle, audio |
| Server | Axum 0.7, Tokio, rusqlite (`bundled`) | `server/src/` | Akun, sesi, progres, jam dunia, voyage, aturan battle, turnamen |
| Simulator | Node 18+, Pokémon Showdown 0.11.11 | `server/simulator/` | Damage, akurasi, ability, item, status |

Kontrak antarlapis: HTTP JSON untuk klien-server, dan pipa JSON per baris antara
`server/src/simulation.rs` dan `server/simulator/bridge.cjs`.

## Rute HTTP

Didaftarkan di `Router` pada `server/src/main.rs` (`fn main`).

| Rute | Metode | Handler | Kegunaan |
| --- | --- | --- | --- |
| `/api/login` | POST | `login` | Verifikasi Argon2id, set cookie `vector_valley_session` (8 jam), kembalikan posisi dan `field_input` |
| `/api/register` | POST | `register` | Buat akun |
| `/api/field-input` | POST | `field_input::handle` | Tukar urutan masukan menjadi tiket, lalu kirim pilihan |
| `/api/voyage` | GET, POST | `voyage::get`, `voyage::set` | Status paspor; perintah `embark` dan `land` |
| `/api/save` | POST | `save_progress` | Simpan posisi, area, dan statistik |
| `/api/journeys` | GET | closure `include_str!` | `journeys.json` hasil `build.rs` |
| `/api/clock` | GET | `world_time::read` | Jam dunia |
| `/api/sleep` | POST | `world_time::sleep` | Majukan waktu sampai 06:00 |
| `/api/game` | GET, POST | `expedition::status`, `expedition::command` | Status dan perintah permainan (battle, toko, tim, liga) |
| `/` | GET | `ServeDir::new(public_dir)` | Seluruh berkas statis |

## Alur login ke battle

1. **Login.** `public/app.js` mengirim formulir ke `/api/login` atau
   `/api/register`. Server menyimpan sesi di memori (`AppState.sessions`),
   mengembalikan `field_input`, lalu klien menyiapkan tiket lewat
   `fieldKeyboard` (`public/field-input.js`).
2. **Muat aset.** Klien mengimpor `pkg/game_wasm.js` sambil memuat
   `roster.json`, `/api/game`, `world.json`, jadwal, item, dan `/api/voyage`.
   Impor WASM yang gagal menghentikan alur di titik ini.
3. **Paspor.** `stage` pada `/api/voyage`: `0` belum punya paspor, `1` sudah
   naik kapal, `2` sudah mendarat dan boleh menjelajah. `makePassport`
   (`public/voyage.js`) mengirim `embark`; adegan kedatangan diakhiri `land`
   di `public/app.js`.
4. **Eksplorasi.** Engine WASM 240×160 (`game_wasm/src/lib.rs`) menggambar dunia
   ke framebuffer; `public/app.js` mengurus input, kamera, dan panel. Posisi
   disimpan lewat `/api/save`, jam dibaca dari `/api/clock` dan dimajukan lewat
   `/api/sleep`, perjumpaan liar dan interaksi memakai `/api/field-input`.
5. **Battle.** Klien mengirim perintah ke `/api/game` (`encounter`, `lead`,
   `join`, `turn`, dan seterusnya). `server/src/expedition.rs` menyusun
   pertandingan, `server/src/arena.rs` menyimpan giliran, dan
   `server/src/simulation.rs` meneruskannya ke `bridge.cjs`. Hasilnya kembali
   sebagai keadaan battle; klien menggambarnya di `public/battle.js` dan
   `public/battle-anim.js`.

## Batas yang mudah dilanggar

- Jangan menambah rute tanpa mendaftarkannya di router `server/src/main.rs`.
- Migrasi dijalankan berurutan saat server mulai: `01_init.sql`, lalu
  `02_add_stats.sql` dan `03_seen.sql`, masing-masing dengan penanda
  `PRAGMA user_version` di `server/src/main.rs`. Jangan mengubah berkas migrasi
  yang sudah dipakai; tambah berkas baru.
- `server/build.rs` menjalankan Node saat kompilasi; `cargo build` di `server/`
  gagal tanpa `node` di `PATH`.
- `public/` adalah akar `ServeDir`, termasuk `gba-preview.html`. Saring berkas
  uji sebelum rilis.

## Berkas kunci

| Berkas | Peran |
| --- | --- |
| `public/index.html`, `public/app.js` | Kerangka layar dan loop permainan |
| `public/world.json`, `public/world.js` | Peta, NPC, jadwal, interaksi |
| `public/gba/gba.css`, `public/gba/gba.js` | Sistem desain GBA dan pencetak teks |
| `public/gba/gba-pages.css` | Tata halaman luar (`trainer`, `audio`, `compare`, `peta`) |
| `public/battle.js`, `public/battle-anim.js` | Panel battle dan animasi serangan |
| `server/src/main.rs` | Router, sesi, migrasi, `VALLEY_*` |
| `server/src/expedition.rs` | Perintah permainan, toko, tim, liga |
| `server/src/arena.rs` | Keadaan battle, giliran, dan penyelesaian serangan |
| `server/src/simulation.rs` | Jembatan ke Node/Showdown |
| `server/src/world_time.rs` | Jam dunia dan tidur |
| `server/src/voyage.rs` | Paspor dan tahap kedatangan |
| `server/build.rs`, `server/simulator/bridge.cjs` | Pemanggilan Node |
| `game_wasm/src/lib.rs`, `game_wasm/src/linalg.rs` | Engine WASM dan vektor |
| `migrations/*.sql` | Skema SQLite |
| `deploy/waifumon.service`, `deploy/waifumon.caddy` | Rilis produksi |
