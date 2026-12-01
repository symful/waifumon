use super::*;
use std::time::{SystemTime, UNIX_EPOCH};

const MINUTE_MS: i64 = 700;
const DAY: i64 = 1440;
const DAWN: i64 = 360;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as i64
}

pub fn init(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS world_clocks (owner INTEGER PRIMARY KEY, origin_ms INTEGER NOT NULL)")?;
    // Owner zero supplies the common clock until a trainer first sleeps.
    db.execute(
        "INSERT OR IGNORE INTO world_clocks VALUES (0, ?1)",
        [now_ms()],
    )?;
    Ok(())
}

#[derive(Serialize)]
pub struct Clock {
    origin_ms: i64,
    server_ms: i64,
    minute_ms: i64,
}
impl Clock {
    pub fn sample(db: &Connection, uid: i64) -> Result<Self, ApiError> {
        let origin_ms = db.query_row("SELECT origin_ms FROM world_clocks WHERE owner IN (0,?1) ORDER BY owner DESC LIMIT 1",
            [uid], |r| r.get(0)).map_err(internal_error)?;
        Ok(Self {
            origin_ms,
            server_ms: now_ms(),
            minute_ms: MINUTE_MS,
        })
    }
    pub(crate) fn minute(&self) -> i64 {
        DAWN + (self.server_ms - self.origin_ms).div_euclid(MINUTE_MS)
    }
    pub fn fractional_minute(&self) -> f64 {
        DAWN as f64 + (self.server_ms - self.origin_ms) as f64 / MINUTE_MS as f64
    }
    #[cfg(test)]
    pub fn phase(&self) -> &'static str {
        match self.minute().rem_euclid(DAY) {
            360..660 => "morning",
            660..960 => "day",
            960..1140 => "evening",
            _ => "night",
        }
    }
    fn wake(&mut self) {
        let minute = self.minute();
        let today = minute.div_euclid(DAY) * DAY + DAWN;
        let dawn = if today > minute { today } else { today + DAY };
        self.origin_ms = self.server_ms - (dawn - DAWN) * MINUTE_MS;
    }
}
pub async fn read(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<Json<Clock>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let db = lock(&state.db)?;
    Ok(Json(Clock::sample(&db, uid)?))
}
#[derive(Deserialize)]
pub struct BedRequest {
    origin_ms: i64,
}
pub fn set_time(db: &Connection, uid: i64, time: u16) -> Result<Clock, ApiError> {
    if time >= 1440 {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Jam harus berada antara 00:00 dan 23:59.",
        ));
    }
    let mut clock = Clock::sample(db, uid)?;
    let minute = clock.minute().div_euclid(DAY) * DAY + i64::from(time);
    clock.origin_ms = clock.server_ms - (minute - DAWN) * MINUTE_MS;
    db.execute("INSERT INTO world_clocks VALUES(?1,?2) ON CONFLICT(owner) DO UPDATE SET origin_ms=excluded.origin_ms",
        params![uid,clock.origin_ms]).map_err(internal_error)?;
    Ok(clock)
}
pub async fn sleep(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<BedRequest>,
) -> Result<Json<Clock>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let mut db = lock(&state.db)?;
    let tx = db.transaction().map_err(internal_error)?;
    expedition::at_bed(&tx, uid)?;
    let mut clock = Clock::sample(&tx, uid)?;
    // A retried request or a second open tab cannot skip another day.
    if req.origin_ms == clock.origin_ms {
        clock.wake();
        tx.execute("INSERT INTO world_clocks VALUES(?1,?2) ON CONFLICT(owner) DO UPDATE SET origin_ms=excluded.origin_ms",params![uid,clock.origin_ms]).map_err(internal_error)?;
    }
    tx.commit().map_err(internal_error)?;
    Ok(Json(clock))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn cycles_and_wakes_at_the_next_dawn() {
        for (at, phase, next) in [
            (359, "night", 360),
            (360, "morning", 1800),
            (660, "day", 1800),
            (960, "evening", 1800),
            (1140, "night", 1800),
            (1440, "night", 1800),
            (1800, "morning", 3240),
        ] {
            let mut clock = Clock {
                origin_ms: 0,
                server_ms: (at - DAWN) * MINUTE_MS + 200,
                minute_ms: MINUTE_MS,
            };
            assert_eq!(clock.phase(), phase);
            clock.wake();
            assert_eq!(clock.minute(), next);
            assert_eq!(clock.phase(), "morning");
        }
    }
}
