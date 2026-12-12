use super::*;
use blake2::{Blake2s256, Digest};
use serde_json::{json, Value};

// The browser receives a short input leader to avoid collecting ordinary gameplay keystrokes.
pub const PATTERN: (&str, usize) = ("shi", 14);
const VERIFIER: &str = "9c66dadae900af211bdcad65923cb84f6aeae1b0116c500a8de8d743944070b3";

#[derive(Deserialize)]
#[serde(untagged)]
pub enum FieldInput {
    Sequence {
        sequence: String,
    },
    Selection {
        ticket: String,
        choice: u8,
        value: Option<u16>,
        date: Option<String>,
        trainer: Option<usize>,
    },
}

pub async fn handle(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(input): Json<FieldInput>,
) -> Result<Json<Value>, ApiError> {
    let denied = || api_error(StatusCode::FORBIDDEN, "Pilihan tidak tersedia.");
    let mut sessions = lock(&state.sessions)?;
    let session = session_token(&headers)
        .and_then(|key| sessions.get_mut(key))
        .filter(|s| s.expires_at > Instant::now())
        .ok_or_else(|| api_error(StatusCode::UNAUTHORIZED, "Silakan login kembali."))?;
    match input {
        FieldInput::Sequence { sequence } => {
            if sequence.len() != PATTERN.1
                || format!("{:x}", Blake2s256::digest(sequence.as_bytes())) != VERIFIER
            {
                return Err(denied());
            }
            let ticket = SaltString::generate(&mut OsRng).to_string();
            session.field_ticket =
                Some((ticket.clone(), Instant::now() + Duration::from_secs(600)));
            let uid = session.user_id;
            drop(sessions);
            let db = lock(&state.db)?;
            Ok(Json(
                json!({"title":"Menu cheat","ticket":ticket,"options":[
                    [1,"Buka semua Pokémon"],[2,"Buka semua karakter"],[3,"Isi dompet hingga 1.000 koin"],[4,"Isi tas hingga 99 Poké Ball dan 99 Potion"],
                    [5,"Atur jam Kaldera","time"],[6,"Teleport Gua Prisma",expedition::floor_options()],
                    [8,"Isi semua hadiah · 99 per jenis"],[9,"Buka semua wilayah peta"],
                    [10,"Tanggal Kaldera","date"],[11,"Cuaca",almanac::WEATHER.iter().enumerate().collect::<Vec<_>>()]
                ],"affection":expedition::affection_menu(&db,uid)?}),
            ))
        }
        FieldInput::Selection {
            ticket,
            choice,
            value,
            date,
            trainer,
        } => {
            if !session
                .field_ticket
                .as_ref()
                .is_some_and(|(expected, until)| *until > Instant::now() && expected == &ticket)
            {
                return Err(denied());
            }
            let uid = session.user_id;
            drop(sessions);
            let mut db = lock(&state.db)?;
            let tx = db.transaction().map_err(internal_error)?;
            let result = if matches!(choice, 10 | 11) {
                json!({"almanac":almanac::adjust(&tx,uid,choice,date,value)?,
                       "message":if choice==10 {"Tanggal diperbarui."}else{"Cuaca diperbarui."}})
            } else {
                expedition::field_choice(&tx, uid, choice, value, trainer)?
            };
            tx.commit().map_err(internal_error)?;
            Ok(Json(result))
        }
    }
}
