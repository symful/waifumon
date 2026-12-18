#[path = "../../game_wasm/src/markov.rs"]
mod markov;
#[path = "../../game_wasm/src/courtyard.rs"]
pub mod courtyard;
mod almanac;
mod trials;
mod tower;
mod passages;
#[path = "../../game_wasm/src/basis.rs"]
mod basis;
#[path = "../../game_wasm/src/vec2.rs"]
mod vec2;
#[path = "../../game_wasm/src/crossing.rs"]
mod crossing;
mod arena;
mod expedition;
mod field_input;
mod simulation;
mod world_time;
mod voyage;

use argon2::{
    password_hash::{
        Error as PasswordError, PasswordHash, PasswordHasher, PasswordVerifier, SaltString,
    },
    Argon2,
};
use axum::{
    body::Body,
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, HeaderValue, StatusCode},
    middleware,
    response::Response,
    routing::{get, post},
    Json, Router,
};
use rand_core::{OsRng, RngCore};
use rusqlite::{params, Connection, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    path::{Path, PathBuf},
    sync::{Arc, Mutex, MutexGuard},
    time::{Duration, Instant},
};
use tokio::sync::Semaphore;
use tower_http::{services::ServeDir, timeout::TimeoutLayer};

const SESSION_COOKIE: &str = "vector_valley_session";
const SESSION_TTL: Duration = Duration::from_secs(8 * 60 * 60);
const MAX_REQUEST_BODY: usize = 256 * 1024;
const REQUEST_TIMEOUT: Duration = Duration::from_secs(120);
const MIN_PASSWORD_CHARS: usize = 8;
const MAX_USERNAME_CHARS: usize = 32;
/// Hash Argon2id sungguhan untuk kata sandi sentinel. Login dengan nama yang
/// tidak terdaftar tetap memverifikasi hash ini, sehingga waktu tanggapnya sama
/// dengan login ke akun yang ada dan tidak membocorkan keberadaan akun.
const DUMMY_PASSWORD_HASH: &str = "$argon2id$v=19$m=19456,t=2,p=1$3eI4AKyq4tMj48h3cbTbGg$vjZCdnHqtWtFagbObupIscd5OkhV9ErrdHXCQe7beQ4";

type ApiError = (StatusCode, Json<ErrRes>);

struct AppState {
    db: Mutex<Connection>,
    sessions: Mutex<HashMap<String, Session>>,
    auth_slots: Semaphore,
}

struct Session {
    user_id: i64,
    expires_at: Instant,
    field_ticket: Option<(String, Instant)>,
}

#[derive(Deserialize)]
struct AuthReq {
    username: String,
    password: String,
}

#[derive(Serialize)]
struct AuthRes {
    user_id: i64,
    pos_x: f32,
    pos_y: f32,
    area: u8,
    spotted_count: u32,
    field_input: (&'static str, usize),
}

#[derive(Debug, Serialize)]
struct ErrRes {
    error: String,
}

#[derive(Deserialize)]
struct SaveReq {
    pos_x: f32,
    pos_y: f32,
    area: Option<u8>,
    spotted_count: Option<u32>,
}

fn api_error(status: StatusCode, message: &str) -> ApiError {
    (
        status,
        Json(ErrRes {
            error: message.to_string(),
        }),
    )
}

fn internal_error(error: impl std::fmt::Display) -> ApiError {
    eprintln!("{error}");
    api_error(
        StatusCode::INTERNAL_SERVER_ERROR,
        "Terjadi kesalahan server.",
    )
}

/// Alasan Indonesia untuk penolakan yang dibuat axum sendiri (bukan oleh
/// penangan permintaan), supaya amplopnya seragam dengan `api_error`.
fn rejection_reason(status: StatusCode) -> &'static str {
    match status {
        StatusCode::PAYLOAD_TOO_LARGE => "Badan permintaan terlalu besar.",
        StatusCode::BAD_REQUEST => "Permintaan tidak dapat dibaca.",
        StatusCode::UNSUPPORTED_MEDIA_TYPE => "Tipe konten harus application/json.",
        StatusCode::UNPROCESSABLE_ENTITY => "Isi permintaan tidak valid.",
        StatusCode::METHOD_NOT_ALLOWED => "Metode permintaan tidak didukung.",
        StatusCode::NOT_FOUND => "Alamat tidak ditemukan.",
        StatusCode::GATEWAY_TIMEOUT | StatusCode::REQUEST_TIMEOUT => {
            "Permintaan melebihi batas waktu."
        }
        _ => "Permintaan gagal.",
    }
}

/// Penolakan `Json`/`DefaultBodyLimit` keluar sebagai teks polos. Klien hanya
/// membaca `{"error": ...}`, jadi setiap galat non-2xx yang belum JSON dibungkus
/// dengan bentuk yang sama seperti `api_error`.
async fn json_error_envelope(mut response: Response) -> Response {
    let status = response.status();
    if !(status.is_client_error() || status.is_server_error()) {
        return response;
    }
    let already_json = response
        .headers()
        .get(header::CONTENT_TYPE)
        .and_then(|value| value.to_str().ok())
        .is_some_and(|value| value.starts_with("application/json"));
    if already_json {
        return response;
    }
    let payload = serde_json::json!({ "error": rejection_reason(status) }).to_string();
    let headers = response.headers_mut();
    // Badan diganti, jadi panjang lama tidak berlaku lagi; biar hyper menghitung ulang.
    headers.remove(header::CONTENT_LENGTH);
    headers.insert(
        header::CONTENT_TYPE,
        HeaderValue::from_static("application/json"),
    );
    *response.body_mut() = Body::from(payload);
    response
}

/// Aturan yang sama dipakai `voyage.rs` untuk nama penjelajah: panjang dihitung
/// per karakter dan karakter kontrol selalu ditolak.
fn validate_credentials(
    username: &str,
    password: &str,
    registering: bool,
) -> Result<(), ApiError> {
    if username.is_empty() {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Nama pengguna wajib diisi.",
        ));
    }
    if registering {
        if username.chars().count() > MAX_USERNAME_CHARS {
            return Err(api_error(
                StatusCode::BAD_REQUEST,
                "Nama pengguna maksimal 32 karakter.",
            ));
        }
        if username.chars().any(char::is_control) {
            return Err(api_error(
                StatusCode::BAD_REQUEST,
                "Nama pengguna mengandung karakter kontrol.",
            ));
        }
    }
    if password.is_empty() {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Kata sandi wajib diisi.",
        ));
    }
    if registering && password.chars().count() < MIN_PASSWORD_CHARS {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Kata sandi minimal 8 karakter.",
        ));
    }
    Ok(())
}

fn lock<T>(mutex: &Mutex<T>) -> Result<MutexGuard<'_, T>, ApiError> {
    // A panic in one request must not take every later request down with it: the
    // data behind the mutex stays usable, so recover the guard instead of failing.
    match mutex.lock() {
        Ok(guard) => Ok(guard),
        Err(poisoned) => {
            eprintln!("Mutex ter-poison; memulihkan data dan melanjutkan.");
            Ok(poisoned.into_inner())
        }
    }
}

fn hash_password(password: &str) -> Result<String, PasswordError> {
    let salt = SaltString::generate(&mut OsRng);
    Ok(Argon2::default()
        .hash_password(password.as_bytes(), &salt)?
        .to_string())
}

/// Biaya verifikasi yang sama dengan login sungguhan, tanpa akun. Hasilnya
/// selalu diabaikan: satu-satunya tujuan adalah mengisi waktu.
fn verify_dummy_password(password: &str) -> Result<(), ApiError> {
    let parsed = PasswordHash::new(DUMMY_PASSWORD_HASH).map_err(internal_error)?;
    let _ = Argon2::default().verify_password(password.as_bytes(), &parsed);
    Ok(())
}

fn migrate_passwords(conn: &mut Connection) -> Result<(), Box<dyn std::error::Error>> {
    conn.pragma_update(None, "secure_delete", true)?;
    let tx = conn.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let legacy = tx.query_row(
        "SELECT EXISTS(SELECT 1 FROM pragma_table_info('users') WHERE name = 'password')",
        [],
        |row| row.get::<_, bool>(0),
    )?;
    if legacy {
        tx.execute_batch("ALTER TABLE users RENAME COLUMN password TO password_hash;")?;
        let accounts = {
            let mut stmt = tx.prepare("SELECT id, password_hash FROM users")?;
            let rows = stmt.query_map([], |row| {
                Ok((row.get::<_, i64>(0)?, row.get::<_, String>(1)?))
            })?;
            rows.collect::<Result<Vec<_>, _>>()?
        };
        for (id, password) in accounts {
            let hash = hash_password(&password).map_err(|error| error.to_string())?;
            tx.execute(
                "UPDATE users SET password_hash = ?1 WHERE id = ?2",
                params![hash, id],
            )?;
        }
    }
    tx.commit()?;
    Ok(())
}

fn user_version(conn: &Connection) -> rusqlite::Result<i64> {
    conn.query_row("PRAGMA user_version", [], |row| row.get(0))
}

fn has_column(conn: &Connection, table: &str, column: &str) -> rusqlite::Result<bool> {
    // Nama tabel di sini selalu literal dari kode, jadi tidak ada masukan pengguna.
    conn.query_row(
        &format!("SELECT EXISTS(SELECT 1 FROM pragma_table_info('{table}') WHERE name = ?1)"),
        [column],
        |row| row.get(0),
    )
}

fn add_column(conn: &Connection, table: &str, column: &str, ddl: &str) -> rusqlite::Result<()> {
    if !has_column(conn, table, column)? {
        conn.execute_batch(ddl)?;
    }
    Ok(())
}

/// Migrasi 02 aman diulang: kolom ditambahkan hanya bila belum ada, tabel dan
/// indeks memakai `IF NOT EXISTS` di dalam berkas SQL-nya.
fn migration_02(conn: &Connection) -> rusqlite::Result<()> {
    add_column(
        conn,
        "player_saves",
        "spotted_count",
        "ALTER TABLE player_saves ADD COLUMN spotted_count INTEGER NOT NULL DEFAULT 0",
    )?;
    add_column(
        conn,
        "player_saves",
        "expedition",
        "ALTER TABLE player_saves ADD COLUMN expedition TEXT NOT NULL DEFAULT '{}'",
    )?;
    conn.execute_batch(include_str!("../../migrations/02_add_stats.sql"))
}

fn resolve_paths() -> (PathBuf, PathBuf) {
    if Path::new("../public").is_dir() {
        (PathBuf::from("game.db"), PathBuf::from("../public"))
    } else {
        let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
        (manifest_dir.join("game.db"), manifest_dir.join("../public"))
    }
}

#[tokio::main]
async fn main() {
    let (db_path, public_dir) = resolve_paths();
    let db_path = std::env::var_os("VALLEY_DATABASE")
        .map(PathBuf::from)
        .unwrap_or(db_path);
    let public_dir = std::env::var_os("VALLEY_PUBLIC")
        .map(PathBuf::from)
        .unwrap_or(public_dir);
    let mut conn = Connection::open(&db_path).expect("Gagal membuka game.db");
    // Setelan ini harus dipasang sebelum transaksi pertama dibuka.
    conn.pragma_update(None, "foreign_keys", true)
        .expect("PRAGMA foreign_keys");
    conn.pragma_update(None, "journal_mode", "WAL")
        .expect("PRAGMA journal_mode");
    conn.pragma_update(None, "busy_timeout", 5000)
        .expect("PRAGMA busy_timeout");
    conn.execute_batch("CREATE TEMP TABLE trainer_conversations (uid INTEGER PRIMARY KEY, trainer INTEGER, area INTEGER, x REAL, y REAL, expires INTEGER)").expect("Percakapan trainer");
    let init_sql = include_str!("../../migrations/01_init.sql");
    conn.execute_batch(init_sql)
        .expect("Gagal menjalankan migrasi SQLite");
    migrate_passwords(&mut conn).expect("Gagal menjalankan migrasi kata sandi");
    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .unwrap();
    // Versi dibaca ulang setelah tiap blok: blok yang gagal separuh jalan tidak
    // boleh membuat blok berikutnya memakai versi yang sudah basi.
    let mut version = user_version(&tx).expect("Versi skema database");
    if version < 2 {
        migration_02(&tx).expect("Migrasi petualangan gagal");
        tx.pragma_update(None, "user_version", 2).unwrap();
        version = user_version(&tx).expect("Versi skema database");
    }
    if version < 3 {
        // The old coordinates described a single screen. Each saved area keeps its identity.
        for (id, area) in expedition::world().areas.iter().enumerate() {
            tx.execute(
                "UPDATE player_saves SET pos_x=?1,pos_y=?2 WHERE CAST(map_id AS INTEGER)=?3",
                params![
                    (area.spawn[0] * 8) as i64 - 4,
                    (area.spawn[1] * 8) as i64 - 9,
                    id
                ],
            )
            .unwrap();
        }
        tx.pragma_update(None, "user_version", 3).unwrap();
        version = user_version(&tx).expect("Versi skema database");
    }
    if version < 4 {
        tx.execute_batch(include_str!("../../migrations/03_seen.sql"))
            .expect("Migrasi jurnal Pokédex gagal");
        tx.pragma_update(None, "user_version", 4).unwrap();
        // Blok terakhir pun dibaca ulang: memastikan penulisan versi benar-benar mendarat.
        let _ = user_version(&tx).expect("Versi skema database");
    }
    tx.execute_batch("CREATE TABLE IF NOT EXISTS voyages(uid INTEGER PRIMARY KEY REFERENCES users(id),stage INTEGER NOT NULL DEFAULT 0,nickname TEXT,look TEXT)").expect("Paspor Kaldera");
    tx.execute_batch("CREATE TABLE IF NOT EXISTS atlas_visits(uid INTEGER NOT NULL REFERENCES users(id), area INTEGER NOT NULL, PRIMARY KEY(uid,area));
        CREATE TRIGGER IF NOT EXISTS atlas_arrival AFTER UPDATE OF map_id ON player_saves
        BEGIN INSERT OR IGNORE INTO atlas_visits VALUES(NEW.user_id,CAST(NEW.map_id AS INTEGER)); END;
        INSERT OR IGNORE INTO atlas_visits SELECT ps.user_id,CAST(ps.map_id AS INTEGER) FROM player_saves ps
        LEFT JOIN voyages v ON v.uid=ps.user_id WHERE COALESCE(v.stage,2)=2").expect("Atlas penjelajahan");
    passages::migrate(&tx).expect("Migrasi Jembatan Vektor");
    almanac::migrate(&tx).expect("Migrasi Sprint 3");
    trials::migrate(&tx).expect("Migrasi lab dan puncak menara");
    world_time::init(&tx).expect("Inisialisasi jam Kaldera gagal");
    tx.commit().unwrap();

    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        sessions: Mutex::new(HashMap::new()),
        auth_slots: Semaphore::new(2),
    });
    let app = build_router(state, &public_dir);

    let addr = std::env::var("VALLEY_BIND").unwrap_or_else(|_| "0.0.0.0:3000".into());
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("Database SQLite: {}", db_path.display());
    println!("Folder statis: {}", public_dir.display());
    println!("Server berjalan di http://{addr}");
    axum::serve(listener, app).await.unwrap();
}

fn build_router(state: Arc<AppState>, public_dir: &Path) -> Router {
    Router::new()
        .route("/healthz", get(healthz))
        .route("/api/login", post(login))
        .route("/api/register", post(register))
        .route("/api/field-input", post(field_input::handle))
        .route("/api/voyage", get(voyage::get).post(voyage::set))
        .route("/api/trials", get(trials::progress))
        .route("/api/lab", post(trials::lab))
        .route("/api/summit", post(trials::summit))
        .route("/api/passages", get(passages::get).post(passages::act))
        .route("/api/save", post(save_progress))
        .route("/api/journeys", get(|| async { ([(axum::http::header::CONTENT_TYPE, "application/json")], include_str!(concat!(env!("OUT_DIR"), "/journeys.json"))) }))
        .route("/api/almanac", get(almanac::read).post(almanac::change))
        .route("/api/tower", get(tower::read).post(tower::act))
        .route("/api/clock", get(world_time::read))
        .route("/api/sleep", post(world_time::sleep))
        .route(
            "/api/game",
            get(expedition::status).post(expedition::command),
        )
        // Batas ukuran dan waktu hanya untuk API; berkas statis tidak ikut dibatasi.
        .layer(DefaultBodyLimit::max(MAX_REQUEST_BODY))
        .layer(TimeoutLayer::new(REQUEST_TIMEOUT))
        // Lapisan terluar: apa pun penolakan yang keluar dari rute di atas tetap
        // berbentuk JSON. `ServeDir` ditambahkan sesudah ini, jadi berkas statis
        // tidak ikut dibungkus.
        .layer(middleware::map_response(json_error_envelope))
        .nest_service("/", ServeDir::new(public_dir))
        .with_state(state)
}

async fn healthz() -> Json<serde_json::Value> {
    Json(serde_json::json!({ "ok": true }))
}

fn session_token(headers: &HeaderMap) -> Option<&str> {
    headers
        .get_all(header::COOKIE)
        .iter()
        .filter_map(|value| value.to_str().ok())
        .flat_map(|cookies| cookies.split(';'))
        .filter_map(|cookie| cookie.trim().split_once('='))
        .find_map(|(name, value)| (name == SESSION_COOKIE).then_some(value))
}

fn find_user(conn: &Connection, username: &str) -> rusqlite::Result<Option<(i64, String)>> {
    // Nama trainer tidak peka huruf besar/kecil: "Kemal" dan "kemal" akun yang sama.
    conn.query_row(
        "SELECT id, password_hash FROM users WHERE LOWER(username) = LOWER(?1)",
        [username],
        |row| Ok((row.get(0)?, row.get(1)?)),
    )
    .optional()
}

fn authenticate(
    db: &Mutex<Connection>,
    req: AuthReq,
    registering: bool,
) -> Result<AuthRes, ApiError> {
    let username = req.username.trim();
    let user_id = if registering {
        let hash = hash_password(&req.password).map_err(internal_error)?;
        let mut conn = lock(db)?;
        let tx=conn.transaction().map_err(internal_error)?;
        // Keunikan dicek tanpa peduli huruf besar/kecil; indeks UNIQUE di SQLite
        // masih peka huruf, jadi pemeriksaan ini yang menegakkan aturannya.
        let taken: bool = tx
            .query_row(
                "SELECT EXISTS(SELECT 1 FROM users WHERE LOWER(username) = LOWER(?1))",
                [username],
                |row| row.get(0),
            )
            .map_err(internal_error)?;
        if taken {
            return Err(api_error(
                StatusCode::CONFLICT,
                "Nama trainer sudah digunakan.",
            ));
        }
        let added = tx.execute(
            "INSERT INTO users (username, password_hash) VALUES (?1, ?2) ON CONFLICT(username) DO NOTHING",
            params![username, hash],
        ).map_err(internal_error)?;
        if added == 0 {
            return Err(api_error(
                StatusCode::CONFLICT,
                "Nama trainer sudah digunakan.",
            ));
        }
        let uid=tx.last_insert_rowid();
        tx.execute("INSERT INTO voyages(uid) VALUES(?1)",[uid]).map_err(internal_error)?;
        tx.commit().map_err(internal_error)?;
        uid
    } else {
        let invalid = || {
            api_error(
                StatusCode::UNAUTHORIZED,
                "Nama trainer atau kata sandi salah.",
            )
        };
        let user = {
            let conn = lock(db)?;
            find_user(&conn, username).map_err(internal_error)?
        };
        let (id, hash) = match user {
            Some(found) => found,
            None => {
                // Akun tidak ada, tetapi verifikasi Argon2 tetap dijalankan atas
                // hash sentinel supaya waktu tanggapnya tidak membedakan akun
                // yang ada dari yang tidak.
                verify_dummy_password(&req.password)?;
                return Err(invalid());
            }
        };
        let parsed = PasswordHash::new(&hash).map_err(internal_error)?;
        Argon2::default()
            .verify_password(req.password.as_bytes(), &parsed)
            .map_err(|e| match e {
                PasswordError::Password => invalid(),
                other => internal_error(other),
            })?;
        id
    };

    let conn = lock(db)?;
    conn.execute(
        "INSERT OR IGNORE INTO player_saves (user_id,pos_x,pos_y) VALUES (?1,?2,?3)",
        params![
            user_id,
            expedition::world().areas[0].spawn[0] * 8 - 4,
            expedition::world().areas[0].spawn[1] * 8 - 9
        ],
    )
    .map_err(internal_error)?;
    let (pos_x, pos_y, area, spotted_count) = conn
        .query_row(
            "SELECT pos_x, pos_y, CAST(map_id AS INTEGER), spotted_count FROM player_saves WHERE user_id = ?1",
            [user_id],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
        )
        .map_err(internal_error)?;
    Ok(AuthRes {
        user_id,
        pos_x,
        pos_y,
        area,
        spotted_count,
        field_input: field_input::PATTERN,
    })
}

async fn login(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<AuthReq>,
) -> Result<(HeaderMap, Json<AuthRes>), ApiError> {
    open_session(state, headers, req, false).await
}
async fn register(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<AuthReq>,
) -> Result<(HeaderMap, Json<AuthRes>), ApiError> {
    open_session(state, headers, req, true).await
}
async fn open_session(
    state: Arc<AppState>,
    headers: HeaderMap,
    req: AuthReq,
    registering: bool,
) -> Result<(HeaderMap, Json<AuthRes>), ApiError> {
    validate_credentials(req.username.trim(), &req.password, registering)?;
    let auth_state = Arc::clone(&state);
    let response = tokio::task::spawn_blocking(move || {
        let _permit = auth_state.auth_slots.try_acquire().map_err(|_| {
            api_error(
                StatusCode::SERVICE_UNAVAILABLE,
                "Server sedang sibuk. Coba login lagi.",
            )
        })?;
        authenticate(&auth_state.db, req, registering)
    })
    .await
    .map_err(internal_error)??;

    let mut random = [0; 32];
    OsRng.try_fill_bytes(&mut random).map_err(internal_error)?;
    let token = SaltString::encode_b64(&random)
        .map_err(internal_error)?
        .to_string();
    let mut response_headers = HeaderMap::new();
    // Di balik reverse proxy, HTTPS terlihat dari header ini; di HTTP lokal tetap tanpa
    // `Secure` supaya cookie sesi masih terkirim.
    let secure = headers
        .get("x-forwarded-proto")
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.split(',').next())
        .is_some_and(|proto| proto.trim().eq_ignore_ascii_case("https"));
    let cookie = format!(
        "{SESSION_COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age={}{}",
        SESSION_TTL.as_secs(),
        if secure { "; Secure" } else { "" },
    );
    response_headers.insert(
        header::SET_COOKIE,
        HeaderValue::from_str(&cookie).map_err(internal_error)?,
    );
    response_headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));

    let mut sessions = lock(&state.sessions)?;
    let now = Instant::now();
    sessions.retain(|_, session| session.expires_at > now);
    if let Some(previous) = session_token(&headers) {
        sessions.remove(previous);
    }
    sessions.insert(
        token,
        Session {
            user_id: response.user_id,
            expires_at: now + SESSION_TTL,
            field_ticket: None,
        },
    );
    Ok((response_headers, Json(response)))
}

fn current_user(state: &AppState, headers: &HeaderMap) -> Result<i64, ApiError> {
    let sessions = lock(&state.sessions)?;
    session_token(headers)
        .and_then(|token| sessions.get(token))
        .filter(|session| session.expires_at > Instant::now())
        .map(|session| session.user_id)
        .ok_or_else(|| {
            api_error(
                StatusCode::UNAUTHORIZED,
                "Sesi berakhir. Silakan login kembali.",
            )
        })
}

async fn save_progress(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<SaveReq>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let user_id = current_user(&state, &headers)?;
    let conn = lock(&state.db)?;
    let id = match req.area {
        Some(id) => id,
        None => conn
            .query_row(
                "SELECT CAST(map_id AS INTEGER) FROM player_saves WHERE user_id=?1",
                [user_id],
                |r| r.get(0),
            )
            .map_err(internal_error)?,
    };
    if matches!(id, 2 | 4 | 22) {
        let from: usize = conn.query_row("SELECT CAST(map_id AS INTEGER) FROM player_saves WHERE user_id=?1", [user_id], |r| r.get(0)).map_err(internal_error)?;
        passages::check_departure(&conn,user_id,from,id as usize)?;
    }
    let Some(area) = expedition::world().areas.get(id as usize) else {
        return Err(api_error(StatusCode::BAD_REQUEST, "Lokasi tidak dikenal."));
    };
    if area.babel.is_some() {
        trials::check_entrance(&conn, user_id, id as usize)?;
    }
    if !(0.0..(area.size[0] * 8 - 16) as f32).contains(&req.pos_x)
        || !(0.0..(area.size[1] * 8 - 16) as f32).contains(&req.pos_y)
    {
        return Err(api_error(StatusCode::BAD_REQUEST, "Posisi di luar peta."));
    }
    let affected = conn.execute(
        // Nilai terakhir dari klien yang menang: hitungan boleh turun bila klien
        // mengoreksi catatannya. Kolomnya NOT NULL, jadi COALESCE tidak bisa
        // menghasilkan NULL.
        "UPDATE player_saves SET pos_x=?1, pos_y=?2, map_id=COALESCE(?3,map_id), spotted_count=COALESCE(?4,spotted_count), updated_at=CURRENT_TIMESTAMP WHERE user_id=?5",
        params![req.pos_x, req.pos_y, req.area, req.spotted_count, user_id],
    ).map_err(internal_error)?;
    if affected == 0 {
        return Err(api_error(
            StatusCode::NOT_FOUND,
            "Progres tersimpan untuk akun ini tidak ditemukan.",
        ));
    }
    Ok(Json(serde_json::json!({ "ok": true })))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn migration_02_can_run_twice_on_the_same_database() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        migration_02(&db).unwrap();
        // Versi skema belum dinaikkan: blok yang sama harus tetap aman diulang.
        migration_02(&db).unwrap();
        assert!(has_column(&db, "player_saves", "spotted_count").unwrap());
        assert!(has_column(&db, "player_saves", "expedition").unwrap());
        let tables: i64 = db
            .query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name IN ('battles','leagues')",
                [],
                |row| row.get(0),
            )
            .unwrap();
        assert_eq!(tables, 2);
        assert_eq!(user_version(&db).unwrap(), 0);
    }

    fn test_state() -> Arc<AppState> {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        migration_02(&db).unwrap();
        db.execute_batch("CREATE TABLE voyages(uid INTEGER PRIMARY KEY REFERENCES users(id),stage INTEGER NOT NULL DEFAULT 0,nickname TEXT,look TEXT)")
            .unwrap();
        Arc::new(AppState {
            db: Mutex::new(db),
            sessions: Mutex::new(HashMap::new()),
            auth_slots: Semaphore::new(2),
        })
    }

    struct Reply {
        status: u16,
        content_type: String,
        cookie: Option<String>,
        body: String,
    }

    fn json_headers() -> Vec<(String, String)> {
        vec![("Content-Type".to_string(), "application/json".to_string())]
    }

    /// Server sungguhan di porta acak: yang diuji adalah tumpukan axum-nya
    /// (batas badan, penolakan, amplop galat), bukan hanya fungsi basis data.
    async fn start(state: Arc<AppState>) -> String {
        let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
        let addr = listener.local_addr().unwrap().to_string();
        let app = build_router(state, Path::new("../public"));
        tokio::spawn(async move {
            let _ = axum::serve(listener, app).await;
        });
        addr
    }

    async fn http(
        addr: &str,
        method: &str,
        path: &str,
        headers: Vec<(String, String)>,
        body: String,
    ) -> Reply {
        let addr = addr.to_string();
        let method = method.to_string();
        let path = path.to_string();
        tokio::task::spawn_blocking(move || {
            use std::io::{Read, Write};
            let mut stream = std::net::TcpStream::connect(&addr).expect("koneksi uji");
            stream
                .set_read_timeout(Some(std::time::Duration::from_secs(20)))
                .unwrap();
            let mut request = format!(
                "{method} {path} HTTP/1.1\r\nHost: {addr}\r\nConnection: close\r\nContent-Length: {}\r\n",
                body.len()
            );
            for (name, value) in &headers {
                request.push_str(&format!("{name}: {value}\r\n"));
            }
            request.push_str("\r\n");
            // Badan raksasa boleh terputus di tengah: server menolak sebelum
            // seluruh badan selesai dibaca. Jangan half-close di sini — FIN yang
            // tiba bersama permintaan membuat hyper menutup koneksi tanpa jawaban.
            let _ = stream.write_all(request.as_bytes());
            let _ = stream.write_all(body.as_bytes());
            let _ = stream.flush();
            let mut raw = Vec::new();
            let mut chunk = [0u8; 8192];
            loop {
                match stream.read(&mut chunk) {
                    Ok(0) => break,
                    Ok(read) => raw.extend_from_slice(&chunk[..read]),
                    Err(error) if error.kind() == std::io::ErrorKind::Interrupted => continue,
                    // Koneksi diputus paksa sesudah penolakan: pakai byte yang sudah tiba.
                    Err(_) => break,
                }
            }
            let text = String::from_utf8_lossy(&raw).into_owned();
            let (head, body) = text.split_once("\r\n\r\n").unwrap_or((text.as_str(), ""));
            let status = head
                .lines()
                .next()
                .and_then(|line| line.split_whitespace().nth(1))
                .and_then(|code| code.parse().ok())
                .unwrap_or(0);
            let mut content_type = String::new();
            let mut cookie = None;
            for line in head.lines() {
                if let Some((name, value)) = line.split_once(':') {
                    match name.to_ascii_lowercase().as_str() {
                        "content-type" => content_type = value.trim().to_string(),
                        "set-cookie" => {
                            if let Some((cookie_name, rest)) = value.trim().split_once('=') {
                                let token = rest.split(';').next().unwrap_or("");
                                cookie = Some(format!("{cookie_name}={token}"));
                            }
                        }
                        _ => {}
                    }
                }
            }
            Reply {
                status,
                content_type,
                cookie,
                body: body.to_string(),
            }
        })
        .await
        .expect("thread klien uji")
    }

    async fn register(addr: &str, username: &str, password: &str) -> Reply {
        let body = serde_json::json!({ "username": username, "password": password }).to_string();
        http(addr, "POST", "/api/register", json_headers(), body).await
    }

    #[test]
    fn dummy_password_hash_is_a_valid_phc_string() {
        // Kalau konstanta ini rusak, jalur "akun tidak ditemukan" akan gagal
        // sebelum verifikasi dan justru membocorkan akun lewat galat 500.
        assert!(PasswordHash::new(DUMMY_PASSWORD_HASH).is_ok());
        assert!(matches!(
            Argon2::default().verify_password(b"apa saja", &PasswordHash::new(DUMMY_PASSWORD_HASH).unwrap()),
            Err(PasswordError::Password)
        ));
    }

    #[tokio::test]
    async fn register_requires_at_least_eight_password_characters() {
        let addr = start(test_state()).await;
        let short = register(&addr, "kemal", "123").await;
        assert_eq!(short.status, 400);
        assert!(short.content_type.starts_with("application/json"));
        assert_eq!(short.body, r#"{"error":"Kata sandi minimal 8 karakter."}"#);

        let accepted = register(&addr, "kemal", "rahasia1").await;
        assert!(
            accepted.status == 200 || accepted.status == 201,
            "kata sandi 8 karakter harus diterima, dapat {}",
            accepted.status
        );
    }

    #[tokio::test]
    async fn register_rejects_username_longer_than_32_characters() {
        let addr = start(test_state()).await;
        let long = register(&addr, &"a".repeat(33), "rahasia123").await;
        assert_eq!(long.status, 400);
        assert!(long.content_type.starts_with("application/json"));
        assert!(long.body.contains("error"));
        assert!(long.body.contains("32"));

        // Batasnya inklusif: 32 karakter masih boleh.
        let edge = register(&addr, &"b".repeat(32), "rahasia123").await;
        assert!(edge.status == 200 || edge.status == 201);
    }

    #[tokio::test]
    async fn register_rejects_control_characters_in_username() {
        let addr = start(test_state()).await;
        let broken = register(&addr, "kemal\nbaru", "rahasia123").await;
        assert_eq!(broken.status, 400);
        assert!(broken.content_type.starts_with("application/json"));
        assert!(broken.body.contains("karakter kontrol"));
    }

    #[tokio::test]
    async fn register_treats_username_case_insensitively() {
        let addr = start(test_state()).await;
        let first = register(&addr, "kemal", "rahasia123").await;
        assert!(first.status == 200 || first.status == 201);
        let second = register(&addr, "KEMAL", "rahasia123").await;
        assert_eq!(second.status, 409);
        assert_eq!(second.body, r#"{"error":"Nama trainer sudah digunakan."}"#);
    }

    #[tokio::test]
    async fn login_accepts_any_letter_case_for_the_username() {
        let addr = start(test_state()).await;
        assert!(register(&addr, "Kemal", "rahasia123").await.status == 200);
        let body = serde_json::json!({ "username": "KEMAL", "password": "rahasia123" }).to_string();
        let reply = http(&addr, "POST", "/api/login", json_headers(), body).await;
        assert_eq!(reply.status, 200, "badan: {}", reply.body);
        assert!(reply.cookie.is_some());
        assert!(reply.body.contains("\"user_id\""));
    }

    #[tokio::test]
    async fn unknown_account_still_pays_the_argon2_cost() {
        let addr = start(test_state()).await;
        register(&addr, "kemal", "rahasia123").await;

        let started = Instant::now();
        let missing = serde_json::json!({ "username": "tidak-ada", "password": "rahasia123" })
            .to_string();
        let reply = http(&addr, "POST", "/api/login", json_headers(), missing).await;
        let unknown_elapsed = started.elapsed();
        assert_eq!(reply.status, 401);
        assert_eq!(reply.body, r#"{"error":"Nama trainer atau kata sandi salah."}"#);

        let started = Instant::now();
        let wrong = serde_json::json!({ "username": "kemal", "password": "salah-sekali" }).to_string();
        let reply = http(&addr, "POST", "/api/login", json_headers(), wrong).await;
        let known_elapsed = started.elapsed();
        assert_eq!(reply.status, 401);

        // Selisih kedua jalur harus di kisaran derau, bukan satu orde besaran.
        let slower = unknown_elapsed.max(known_elapsed).as_secs_f64();
        let faster = unknown_elapsed.min(known_elapsed).as_secs_f64();
        assert!(
            faster * 3.0 > slower,
            "waktu login akun tak dikenal {unknown_elapsed:?} terlalu jauh dari akun nyata {known_elapsed:?}"
        );
    }

    #[tokio::test]
    async fn spotted_count_follows_the_last_value_written() {
        let state = test_state();
        let addr = start(Arc::clone(&state)).await;
        let registered = register(&addr, "kemal", "rahasia123").await;
        let cookie = registered.cookie.expect("cookie sesi");
        let mut headers = json_headers();
        headers.push(("Cookie".to_string(), cookie));

        for (x, count) in [(40.0, 9), (48.0, 2)] {
            let body = serde_json::json!({
                "pos_x": x,
                "pos_y": 112.0,
                "spotted_count": count,
            })
            .to_string();
            let reply = http(&addr, "POST", "/api/save", headers.clone(), body).await;
            assert_eq!(reply.status, 200, "badan: {}", reply.body);
        }

        let conn = lock(&state.db).ok().expect("kunci basis data");
        let stored: u32 = conn
            .query_row("SELECT spotted_count FROM player_saves", [], |row| row.get(0))
            .unwrap();
        assert_eq!(stored, 2, "hitungan harus bisa turun ke nilai terakhir");
    }

    #[tokio::test]
    async fn oversized_body_is_rejected_as_json() {
        let addr = start(test_state()).await;
        let padding = "a".repeat(300 * 1024);
        let body = serde_json::json!({ "username": "kemal", "password": padding }).to_string();
        assert!(body.len() > MAX_REQUEST_BODY);
        let reply = http(&addr, "POST", "/api/register", json_headers(), body).await;
        assert_eq!(reply.status, 413, "badan: {}", reply.body);
        assert!(
            reply.content_type.starts_with("application/json"),
            "content-type: {}",
            reply.content_type
        );
        assert!(reply.body.contains("\"error\""), "badan: {}", reply.body);
    }

    #[tokio::test]
    async fn broken_json_is_rejected_as_json() {
        let addr = start(test_state()).await;
        let reply = http(
            &addr,
            "POST",
            "/api/register",
            json_headers(),
            "{bukan json".to_string(),
        )
        .await;
        assert_eq!(reply.status, 400);
        assert!(reply.content_type.starts_with("application/json"));
        assert!(reply.body.contains("\"error\""), "badan: {}", reply.body);
    }

    #[test]
    fn connection_pragmas_are_accepted_by_sqlite() {
        let db = Connection::open_in_memory().unwrap();
        db.pragma_update(None, "foreign_keys", true).unwrap();
        db.pragma_update(None, "journal_mode", "WAL").unwrap();
        db.pragma_update(None, "busy_timeout", 5000).unwrap();
        let foreign_keys: i64 = db
            .query_row("PRAGMA foreign_keys", [], |row| row.get(0))
            .unwrap();
        let busy_timeout: i64 = db
            .query_row("PRAGMA busy_timeout", [], |row| row.get(0))
            .unwrap();
        assert_eq!(foreign_keys, 1);
        assert_eq!(busy_timeout, 5000);
    }
}
