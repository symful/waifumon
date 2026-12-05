# Panduan Instalasi Prasyarat - Vector Valley

Sebelum mulai mengerjakan **WaifuMon: Rival Kaldera** (turunan Starter Kit Bab 3 Vector Valley), pastikan seluruh perangkat lunak wajib di bawah ini sudah terpasang di laptopmu.

---

## Ringkasan Prasyarat

| Kategori | Nama Perangkat Lunak | Status | Kegunaan |
| :--- | :--- | :--- | :--- |
| **Build Tools C/C++** | MSVC Build Tools (Windows) / Xcode CLT (macOS) / `build-essential` (Linux) | **Wajib** | Penautan program Rust dan kompilasi SQLite dengan fitur `bundled` pada `rusqlite` |
| **Toolchain Rust** | **Rustup (`rustc` & `cargo`)** | **Wajib** | Menjalankan uji dengan `cargo test` dan server dengan `cargo run` |
| **Target Kompilasi** | **`wasm32-unknown-unknown`** (via `rustup`) | **Wajib** | Target kompilasi kode Rust menjadi WebAssembly (`.wasm`) |
| **Pengemas WASM** | **`wasm-pack`** | **Wajib** | Mengemas hasil kompilasi Rust menjadi modul JavaScript dan WASM untuk peramban |
| **Runtime Node.js** | **Node.js 18 atau lebih baru** | **Wajib** | `server/build.rs` menjalankan `node journeys.mjs` dan `node habitats.mjs` saat kompilasi; `server/src/simulation.rs` menjalankan `server/simulator/bridge.cjs` untuk simulator Showdown. Batas versi ada di `server/simulator/package.json` (`"node": ">=18"`) |
| **Kontrol Versi** | **Git** | **Wajib** | Mengkloning repositori proyek Kaldera (bukan starter `kyeiki/25ti2103-alin`) |
| **Peramban** | Chrome / Edge / Firefox / Safari versi terbaru | **Wajib** | Menjalankan game WebAssembly di `http://localhost:3000` |
| **Editor Kode** | **VS Code** + ekstensi `rust-analyzer` | **Disarankan** | Pelengkapan otomatis, pemeriksaan tipe data, dan deteksi kesalahan Rust |
| **Penampil Basis Data** | **DB Browser for SQLite** (atau ekstensi VS Code *SQLite Viewer*) | **Opsional** | Memeriksa isi tabel `users` dan `player_saves` di `server/game.db` |

> **Komponen yang tidak perlu diunduh secara manual**
> - **SQLite:** SQLite dikompilasi secara otomatis karena server memakai `rusqlite` dengan fitur `bundled`.
> - **Pustaka Rust (`axum`, `tokio`, `wasm-bindgen`, `serde`, `rusqlite`) & `wasm-opt`:** Akan diunduh otomatis oleh Cargo dan `wasm-pack` saat kompilasi pertama. **Pastikan koneksi internet aktif.**

---

## Node.js (wajib)

Node dipanggil dari dua berkas Rust, bukan dari peramban:

- `server/build.rs` menjalankan `node journeys.mjs` dan `node habitats.mjs` untuk menyusun `journeys.json` dan `habitats.json` di `OUT_DIR`. Tanpa Node, `cargo build` di `server/` berhenti dengan pesan `Jadwal perjalanan Kaldera` atau `Node.js diperlukan untuk atlas habitat`.
- `server/src/simulation.rs` menjalankan `node` dengan `server/simulator/bridge.cjs --stream` saat pertarungan dimulai. Tanpa Node, battle gagal dengan pesan `Simulator pertarungan gagal dimulai.`

Pasang Node.js 18 atau lebih baru dari [nodejs.org](https://nodejs.org/) (pilih LTS). Setelah itu pasang dependensi simulator dari akar proyek:

```bash
npm ci --prefix server/simulator --omit=optional --ignore-scripts
```

Periksa versi dengan `node --version`; angka mayor harus 18 atau lebih.

---

## Panduan Instalasi per Sistem Operasi

### 1. Windows (10 / 11 - 64-bit)

#### Langkah 1 - Microsoft C++ Build Tools (Wajib)
Rust di Windows dan pustaka `rusqlite` (`bundled`) membutuhkan linker MSVC dan Windows SDK.
1. Unduh **Build Tools for Visual Studio**: [visualstudio.microsoft.com/visual-cpp-build-tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
2. Jalankan installer, lalu centang beban kerja **"Desktop development with C++"** *(pastikan Windows 10/11 SDK ikut tercentang di panel kanan)*.
3. Klik **Install** dan tunggu hingga pemasangan selesai *(perlu ruang penyimpanan sekitar 4-6 GB)*.

*(Tips: Jika kamu langsung menjalankan `rustup-init.exe` sebelum memasang Build Tools, installer Rust akan menawarkan pemasangan Visual Studio C++ Build Tools secara otomatis).*

#### Langkah 2 - Rust & Cargo (`rustup`)
1. Unduh `rustup-init.exe` (64-bit) dari [rustup.rs](https://rustup.rs/).
2. Jalankan `rustup-init.exe`, lalu tekan `Enter` untuk memilih opsi default (**`1) Proceed with standard installation`**).
3. Setelah selesai, **tutup dan buka ulang Terminal** (PowerShell / Command Prompt / Git Bash).

#### Langkah 3 - Target WASM & `wasm-pack`
Buka terminal baru lalu jalankan:
```powershell
rustup target add wasm32-unknown-unknown
```
Lalu pasang **`wasm-pack`** (pilih salah satu cara):
- **Cara A (Installer resmi, cara tercepat):** Unduh dan jalankan `wasm-pack-init.exe` dari halaman resmi [wasm-bindgen.github.io/wasm-pack/installer/](https://wasm-bindgen.github.io/wasm-pack/installer/).
- **Cara B (Kompilasi melalui Cargo, sekitar 2-5 menit):**
  ```powershell
  cargo install wasm-pack
  ```

#### Langkah 4 - Git
Unduh dan pasang **Git for Windows** dari [git-scm.com/downloads](https://git-scm.com/downloads) (otomatis menyertakan **Git Bash**).

---

### 2. macOS (Apple Silicon M1/M2/M3/M4 & Intel)

1. **Xcode Command Line Tools (Wajib):**
   ```bash
   xcode-select --install
   ```
2. **Rust & Cargo (`rustup`):**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```
   Pilih opsi `1` (default), lalu muat ulang `PATH`:
   ```bash
   source "$HOME/.cargo/env"
   ```
3. **Target WASM & `wasm-pack`:**
   ```bash
   rustup target add wasm32-unknown-unknown
   curl https://wasm-bindgen.github.io/wasm-pack/installer/init.sh -sSf | sh
   ```
   *(Jika `init.sh` gagal karena arsitektur atau jaringan, gunakan `cargo install wasm-pack`)*.
4. **Git:** Biasanya sudah ikut terpasang bersama Xcode Command Line Tools (`git --version`), atau bisa diunduh di [git-scm.com/downloads](https://git-scm.com/downloads).

---

### 3. Linux (Ubuntu / Debian & WSL2)

1. **Kompilator C dan Dependensi Sistem (Wajib):**
   ```bash
   sudo apt update
   sudo apt install -y build-essential pkg-config curl git
   ```
   *(Jika nantinya memilih `cargo install wasm-pack` dari kode sumber, tambahkan juga `libssl-dev` pada perintah `apt install` di atas).*
2. **Rust & Cargo (`rustup`):**
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   source "$HOME/.cargo/env"
   ```
3. **Target WASM & `wasm-pack`:**
   ```bash
   rustup target add wasm32-unknown-unknown
   curl https://wasm-bindgen.github.io/wasm-pack/installer/init.sh -sSf | sh
   ```
   *(Alternatif untuk mengompilasi lewat Cargo: `cargo install wasm-pack`)*.

---

## Artefak WASM dan `public/pkg/`

`public/pkg/` masuk `.gitignore`, jadi hasil klon bersih tidak memuat `pkg/game_wasm.js` maupun `pkg/game_wasm_bg.wasm`. Berkas itu diimpor `public/app.js` tepat setelah login. Bangun sendiri dari `game_wasm/`:

```bash
cd game_wasm
cargo test
wasm-pack build --target web --out-dir ../public/pkg
```

Ulangi setiap kali kode di `game_wasm/` berubah. Bila target atau pengemas belum ada, `wasm-pack` gagal sebelum menulis `public/pkg/`; pasang `wasm32-unknown-unknown` dan `wasm-pack` lebih dulu seperti di bagian per sistem operasi.

---

## Variabel Lingkungan Server

Server membaca variabel berikut saat mulai. Semuanya opsional.

| Variabel | Nilai bawaan | Keterangan |
| :--- | :--- | :--- |
| `VALLEY_BIND` | `0.0.0.0:3000` | Alamat dan port dengar. Unit produksi memakai `127.0.0.1:8131` (`deploy/waifumon.service:10`). |
| `VALLEY_DATABASE` | `server/game.db` | Berkas SQLite untuk akun dan progres. |
| `VALLEY_PUBLIC` | `../public` | Akar berkas statis yang disajikan `ServeDir` (`server/src/main.rs`). |
| `VALLEY_SIMULATOR` | `server/simulator/bridge.cjs` (dicari juga di `simulator/bridge.cjs` dan sekitar `CARGO_MANIFEST_DIR`) | Skrip Node simulator Pokémon Showdown. |

Contoh PowerShell dari direktori `server`:

```powershell
$env:VALLEY_BIND='127.0.0.1:3000'
$env:VALLEY_PUBLIC='C:\WaifuMon\public'
cargo run --locked
```

---

## Perangkat Lunak Tambahan

1. **Visual Studio Code:** [code.visualstudio.com](https://code.visualstudio.com/)
   - Buka menu **Extensions** (`Ctrl+Shift+X` / `Cmd+Shift+X`), lalu pasang:
     - **rust-analyzer** (`rust-lang.rust-analyzer`) - membantu memeriksa kesalahan dan tipe data Rust sebelum kompilasi.
     - **SQLite Viewer** (`qwtel.sqlite-viewer`) - melihat isi berkas `server/game.db` langsung di VS Code.
2. **DB Browser for SQLite:** [sqlitebrowser.org/dl](https://sqlitebrowser.org/dl/)
   - Aplikasi GUI ringan untuk membuka berkas `server/game.db` dan memverifikasi hasil migrasi tabel `player_saves`.

---

## Verifikasi Instalasi

Buka **terminal baru**, lalu jalankan perintah berikut untuk memastikan semua komponen siap dipakai:

```bash
git --version
rustc --version
cargo --version
rustup target list --installed
wasm-pack --version
node --version
```

**Keluaran yang diharapkan**
- `git`, `rustc`, `cargo`, `wasm-pack`, dan `node` masing-masing menampilkan nomor versi tanpa kesalahan.
- `rustup target list --installed` menampilkan `wasm32-unknown-unknown` di dalam daftarnya.
- `node --version` menampilkan `v18` atau lebih tinggi.

---

## Pemeriksaan Awal Proyek

Cargo memerlukan koneksi internet untuk mengunduh dependensi saat pemeriksaan pertama. Klon repositori proyek Kaldera dari alamat yang diberikan pengelola, lalu jalankan perintah berikut dari akarnya. Jangan memakai starter `https://github.com/kyeiki/25ti2103-alin.git`; starter itu tidak memuat `deploy/`, `scripts/`, `tests/`, maupun `public/gba/`.

```bash
git clone <URL repositori proyek>
cd WaifuMon-Rival-Kaldera
cd game_wasm
cargo check --tests

cd ../server
cargo check
```

Jika kedua perintah `cargo check` selesai tanpa kesalahan, lingkungan kerjamu siap menjalankan server. Isi `game_wasm/src/linalg.rs` di repo ini sudah lengkap, jadi `cargo check --tests` hanya memastikan toolchain dan dependensi bekerja.

---

## Pemecahan Masalah Umum

- **`'cargo'` atau `'wasm-pack'` tidak dikenali di terminal:**
  Tutup semua jendela terminal dan VS Code, lalu buka lagi agar `PATH` terbaru terbaca. Di Windows pastikan folder `%USERPROFILE%\.cargo\bin` ada; di macOS/Linux pastikan `~/.cargo/bin` ada di `$PATH`.
- **Error `linker 'link.exe' not found` saat `cargo test` atau `cargo run` di Windows:**
  **Microsoft C++ Build Tools** belum terpasang atau beban kerja **"Desktop development with C++"** belum dicentang saat instalasi Visual Studio Build Tools.
- **Setelah menekan tombol Masuk, permainan tidak lanjut dan konsol peramban menyebut `./pkg/game_wasm.js` gagal dimuat:**
  `public/pkg/` belum dibangun (folder itu masuk `.gitignore`). Impor dinamis di `public/app.js` membutuhkannya. Bangun modulnya dari folder utama proyek.
  ```bash
  cd game_wasm
  wasm-pack build --target web --out-dir ../public/pkg
  ```
- **`cargo build` di `server/` berhenti dengan `Jadwal perjalanan Kaldera` atau `Node.js diperlukan untuk atlas habitat`:**
  `server/build.rs` tidak menemukan `node`. Pasang Node.js 18+ dan pastikan `node --version` berhasil di terminal yang sama.
- **Pesan `Simulator pertarungan gagal dimulai.` saat battle:**
  Dependensi simulator belum terpasang. Jalankan `npm ci --prefix server/simulator --omit=optional --ignore-scripts` dari akar proyek, lalu ulangi battle.
