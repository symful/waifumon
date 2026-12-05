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
    extract::{DefaultBodyLimit, State},
    http::{header, HeaderMap, HeaderValue, StatusCode},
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
const REQUEST_TIMEOUT: Duration = Duration::from_secs(15);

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

#[derive(Serialize)]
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
    world_time::init(&tx).expect("Inisialisasi jam Kaldera gagal");
    tx.commit().unwrap();

    let state = Arc::new(AppState {
        db: Mutex::new(conn),
        sessions: Mutex::new(HashMap::new()),
        auth_slots: Semaphore::new(2),
    });
    let app = Router::new()
        .route("/healthz", get(healthz))
        .route("/api/login", post(login))
        .route("/api/register", post(register))
        .route("/api/field-input", post(field_input::handle))
        .route("/api/voyage", get(voyage::get).post(voyage::set))
        .route("/api/save", post(save_progress))
        .route("/api/journeys", get(|| async { ([(axum::http::header::CONTENT_TYPE, "application/json")], include_str!(concat!(env!("OUT_DIR"), "/journeys.json"))) }))
        .route("/api/clock", get(world_time::read))
        .route("/api/sleep", post(world_time::sleep))
        .route(
            "/api/game",
            get(expedition::status).post(expedition::command),
        )
        // Batas ukuran dan waktu hanya untuk API; berkas statis tidak ikut dibatasi.
        .layer(DefaultBodyLimit::max(MAX_REQUEST_BODY))
        .layer(TimeoutLayer::new(REQUEST_TIMEOUT))
        .nest_service("/", ServeDir::new(&public_dir))
        .with_state(state);

    let addr = std::env::var("VALLEY_BIND").unwrap_or_else(|_| "0.0.0.0:3000".into());
    let listener = tokio::net::TcpListener::bind(&addr).await.unwrap();
    println!("Database SQLite: {}", db_path.display());
    println!("Folder statis: {}", public_dir.display());
    println!("Server berjalan di http://{addr}");
    axum::serve(listener, app).await.unwrap();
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
    conn.query_row(
        "SELECT id, password_hash FROM users WHERE username = ?1",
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
        let (id, hash) = user.ok_or_else(invalid)?;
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
    if req.username.trim().is_empty() || req.password.is_empty() {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Nama pengguna dan kata sandi wajib diisi.",
        ));
    }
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
    let Some(area) = expedition::world().areas.get(id as usize) else {
        return Err(api_error(StatusCode::BAD_REQUEST, "Lokasi tidak dikenal."));
    };
    if !(0.0..(area.size[0] * 8 - 16) as f32).contains(&req.pos_x)
        || !(0.0..(area.size[1] * 8 - 16) as f32).contains(&req.pos_y)
    {
        return Err(api_error(StatusCode::BAD_REQUEST, "Posisi di luar peta."));
    }
    let affected = conn.execute(
        "UPDATE player_saves SET pos_x=?1, pos_y=?2, map_id=COALESCE(?3,map_id), spotted_count=MAX(spotted_count,COALESCE(?4,0)), updated_at=CURRENT_TIMESTAMP WHERE user_id=?5",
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
