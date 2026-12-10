use super::*;
use crate::courtyard::{WEATHER_STATES, WEATHER_TRANSITION};
use serde_json::{json, Value};

const INTERVAL: i64 = 180;
const FESTIVALS: [(&str, &str); 6] = [
    ("Tahun Baru", "01-01"),
    ("Hanami", "04-05"),
    ("Festival Laut", "07-20"),
    ("Panen", "09-22"),
    ("Halloween", "10-31"),
    ("Natal", "12-25"),
];
pub const WEATHER: [&str; 12] = [
    "Otomatis",
    "Cerah",
    "Berawan",
    "Hujan",
    "Gerimis",
    "Badai petir",
    "Kabut",
    "Angin kencang",
    "Salju",
    "Badai salju",
    "Hujan es",
    "Terik",
];

pub fn migrate(db: &Connection) -> rusqlite::Result<()> {
    if db.execute(
        "INSERT OR IGNORE INTO schema_migrations(name) VALUES ('03_weather_and_battle.sql')",
        [],
    )? == 1
    {
        db.execute_batch(include_str!("../../migrations/03_weather_and_battle.sql"))?;
    }
    Ok(())
}

fn invalid(msg: &str) -> ApiError {
    api_error(StatusCode::BAD_REQUEST, msg)
}

fn valid_date(db: &Connection, date: &str) -> Result<(), ApiError> {
    let ok: bool = db
        .query_row(
            "SELECT date(?1,'+0 days') IS ?1 AND ?1 BETWEEN '0001-01-01' AND '9998-12-31'",
            [date],
            |r| r.get(0),
        )
        .map_err(internal_error)?;
    if !ok {
        return Err(invalid("Tanggal kalender tidak valid."));
    }
    Ok(())
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Change {
    Advance { seed: u32 },
    Festival { name: String, date: String },
}

fn forecast(now: usize) -> [f64; 3] {
    markov::advance(WEATHER_STATES[now], WEATHER_TRANSITION)
}

fn report(db: &Connection, uid: i64, action: Option<Change>) -> Result<Value, ApiError> {
    let minutes = world_time::Clock::sample(db, uid)?.minute();
    let day = minutes.div_euclid(1440);
    let tick = minutes.div_euclid(INTERVAL);
    db.execute("UPDATE player_saves SET calendar_origin=date('now','+7 hours',printf('%+d days',-?1)),weather_tick=?2,weather_seed=?3
                WHERE user_id=?4 AND calendar_origin IS NULL",params![day,tick,OsRng.next_u32(),uid]).map_err(internal_error)?;
    let (date,mut current,last,mut seed,mut source,mut forced,mut wet_until):(String,usize,i64,u32,usize,Option<String>,i64)=db.query_row(
        "SELECT date(calendar_origin,printf('%+d days',?1)),current_weather,weather_tick,weather_seed,forecast_source,weather_override,wet_until FROM player_saves WHERE user_id=?2",
        params![day,uid],|r|Ok((r.get(0)?,r.get(1)?,r.get(2)?,r.get(3)?,r.get(4)?,r.get(5)?,r.get(6)?))).map_err(internal_error)?;
    let manual = match action {
        Some(Change::Advance { seed: expected }) => expected == seed,
        Some(Change::Festival { name, date }) => {
            if !FESTIVALS.iter().any(|(n, _)| *n == name) {
                return Err(invalid("Pilih acara kalender."));
            }
            valid_date(db, &date)?;
            db.execute("INSERT INTO holidays VALUES(?1,?2,?3) ON CONFLICT(user_id,festival) DO UPDATE SET month_day=excluded.month_day",params![uid,name,&date[5..]]).map_err(internal_error)?;
            false
        }
        None => false,
    };
    let automatic = if forced.is_none() {
        (tick - last).max(0)
    } else {
        0
    };
    if manual {
        forced = None;
    }
    for step in 0..automatic + i64::from(manual) {
        source = current;
        (current, seed) = markov::sample(forecast(source), seed);
        if source == 2 {
            let when = if step == automatic {
                minutes
            } else {
                (last + step + 1) * INTERVAL
            };
            wet_until = when + 90;
        }
    }
    if tick != last || manual {
        db.execute("UPDATE player_saves SET current_weather=?1,weather_tick=?2,weather_seed=?3,forecast_source=?4,weather_override=?5,wet_until=?6 WHERE user_id=?7",
          params![current,tick,seed,source,forced,wet_until,uid]).map_err(internal_error)?;
    }
    let mut festivals = serde_json::to_value(std::collections::BTreeMap::from(FESTIVALS))
        .map_err(internal_error)?;
    let mut stmt = db
        .prepare("SELECT festival,month_day FROM holidays WHERE user_id=?1")
        .map_err(internal_error)?;
    let rows = stmt
        .query_map([uid], |r| {
            Ok((r.get::<_, String>(0)?, r.get::<_, String>(1)?))
        })
        .map_err(internal_error)?;
    for row in rows {
        let (name, md) = row.map_err(internal_error)?;
        festivals[name] = json!(md);
    }
    Ok(
        json!({"date":date,"day":day,"tick":tick,"current":current,"seed":seed,"forced":forced,"wetUntil":wet_until,
        "from":source,"last":forecast(source),"forecast":forecast(current),"festivals":festivals}),
    )
}

pub fn adjust(
    db: &Connection,
    uid: i64,
    choice: u8,
    date: Option<String>,
    option: Option<u16>,
) -> Result<Value, ApiError> {
    let previous = report(db, uid, None)?;
    let minutes = world_time::Clock::sample(db, uid)?.minute();
    if choice == 10 {
        let date = date.ok_or_else(|| invalid("Isi tanggal."))?;
        valid_date(db, &date)?;
        db.execute("UPDATE player_saves SET calendar_origin=date(?1,printf('%+d days',-?2)) WHERE user_id=?3",
            params![date,minutes.div_euclid(1440),uid]).map_err(internal_error)?;
    } else {
        let index = option.ok_or_else(|| invalid("Pilih cuaca."))? as usize;
        let label = WEATHER
            .get(index)
            .ok_or_else(|| invalid("Cuaca tidak tersedia."))?;
        let base = match index {
            0 => previous["current"].as_u64().unwrap() as usize,
            1 | 11 => 0,
            2 | 6 | 7 => 1,
            _ => 2,
        };
        let drying = if previous["current"] == 2 && base != 2 {
            minutes + 90
        } else {
            previous["wetUntil"].as_i64().unwrap()
        };
        db.execute("UPDATE player_saves SET current_weather=?1,forecast_source=?1,weather_override=?2,weather_tick=?3,wet_until=?4 WHERE user_id=?5",
            params![base,(index!=0).then_some(label),minutes.div_euclid(INTERVAL),drying,uid]).map_err(internal_error)?;
    }
    report(db, uid, None)
}

async fn update(
    state: Arc<AppState>,
    headers: HeaderMap,
    action: Option<Change>,
) -> Result<Json<Value>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let mut db = lock(&state.db)?;
    let tx = db.transaction().map_err(internal_error)?;
    let result = report(&tx, uid, action)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}
pub async fn read(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, ApiError> {
    update(s, h, None).await
}
pub async fn change(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(a): Json<Change>,
) -> Result<Json<Value>, ApiError> {
    update(s, h, Some(a)).await
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn gregorian_leap_years_and_weather_columns() {
        let db = Connection::open_in_memory().unwrap();
        for day in ["2000-02-29", "2028-02-29", "2100-02-28"] {
            assert!(valid_date(&db, day).is_ok());
        }
        for day in ["1900-02-29", "2026-02-29", "2100-02-29", "2027-04-31"] {
            assert!(valid_date(&db, day).is_err());
        }
        assert_eq!(forecast(1), [0.25, 0.50, 0.25]);
    }

    #[test]
    fn calendar_rollover_manual_retries_and_personal_festivals() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(
            "CREATE TABLE player_saves(user_id INTEGER PRIMARY KEY);
            CREATE TABLE schema_migrations(name TEXT PRIMARY KEY);
            INSERT INTO player_saves VALUES(1),(2);",
        )
        .unwrap();
        migrate(&db).unwrap();
        migrate(&db).unwrap();
        world_time::init(&db).unwrap();
        adjust(&db, 1, 10, Some("2028-02-28".into()), None)
            .ok()
            .unwrap();
        let initial = adjust(&db, 1, 11, None, Some(2)).ok().unwrap();
        let seed = initial["seed"].as_u64().unwrap() as u32;
        let step = || report(&db, 1, Some(Change::Advance { seed })).ok().unwrap();
        let weather = step();
        assert_eq!(weather["last"], json!([0.25, 0.5, 0.25]));
        assert!(weather["forced"].is_null());
        assert_eq!(step(), weather);
        let leap = Change::Festival {
            name: "Panen".into(),
            date: "2028-02-29".into(),
        };
        report(&db, 1, Some(leap)).ok().unwrap();
        assert_eq!(
            report(&db, 2, None).ok().unwrap()["festivals"]["Panen"],
            "09-22"
        );
        // Jump one game day, including all eight automatic weather transitions.
        db.execute("UPDATE world_clocks SET origin_ms=origin_ms-1440*700", [])
            .unwrap();
        let next = report(&db, 1, None).ok().unwrap();
        assert_eq!(next["date"], "2028-02-29");
        assert_eq!(next["festivals"]["Panen"], "02-29");
        let mut state = weather["current"].as_u64().unwrap() as usize;
        let mut seed = weather["seed"].as_u64().unwrap() as u32;
        for _ in 0..8 {
            (state, seed) = markov::sample(forecast(state), seed);
        }
        assert_eq!(next["current"], state);
        assert_eq!(next["seed"], seed);
        adjust(&db, 1, 11, None, Some(9)).ok().unwrap();
        db.execute("UPDATE world_clocks SET origin_ms=origin_ms-1440*700", [])
            .unwrap();
        let march = report(&db, 1, None).ok().unwrap();
        assert_eq!(march["date"], "2028-03-01");
        assert_eq!(march["forced"], "Badai salju");
        assert_eq!(march["seed"], seed);
    }
}
