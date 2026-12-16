use super::*;
use crate::courtyard::Game;
use serde_json::{json, Value};

// Slots 0 and 4 use the two Kaldera starters. The other slots are wild encounters.
const PARTNERS: [usize; 5] = [0, 11, 18, 9, 1];
const OPPONENTS: [usize; 4] = [10, 11, 18, 9];
const POSTS: [[i64; 2]; 4] = [[34, 22], [28, 19], [40, 18], [41, 25]];

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Action {
    Start {
        encounter: u8,
        partner: usize,
    },
    Turn {
        id: String,
        turn: u32,
        action: String,
        guess: Option<u16>,
    },
    Leave {
        id: String,
    },
}

fn bad(msg: &str) -> ApiError {
    api_error(StatusCode::BAD_REQUEST, msg)
}
fn snapshot(game: &Game) -> Value {
    serde_json::from_str(&game.snapshot()).expect("JSON dari mesin latihan")
}

fn view(db: &Connection, uid: i64) -> Result<Value, ApiError> {
    let mut get_catches = db
        .prepare("SELECT catch_id FROM player_catches WHERE user_id=?1 ORDER BY catch_id")
        .map_err(internal_error)?;
    let catches = get_catches
        .query_map([uid], |r| r.get::<_, usize>(0))
        .map_err(internal_error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(internal_error)?;
    let mut stmt=db.prepare("SELECT battle_id,turn_no,encounter,action,enemy_action,player_hp,enemy_hp,outcome FROM battle_logs WHERE user_id=?1 ORDER BY id DESC LIMIT 40").map_err(internal_error)?;
    let turns = stmt
        .query_map([uid], |r| {
            Ok(json!({
                "id":r.get::<_,String>(0)?,"turn":r.get::<_,u32>(1)?,"encounter":r.get::<_,u8>(2)?,
                "action":r.get::<_,String>(3)?,"enemy":r.get::<_,String>(4)?,
                "hp":r.get::<_,u8>(5)?,"foe":r.get::<_,u8>(6)?,"outcome":r.get::<_,String>(7)?
            }))
        })
        .map_err(internal_error)?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(internal_error)?;
    let duel = db
        .query_row(
            "SELECT battle_id,game,score,attempts FROM tower_duels WHERE user_id=?1",
            [uid],
            |r| {
                Ok((
                    r.get::<_, String>(0)?,
                    r.get::<_, String>(1)?,
                    r.get::<_, u32>(2)?,
                    r.get::<_, u32>(3)?,
                ))
            },
        )
        .optional()
        .map_err(internal_error)?;
    let mut state = json!({"partners":PARTNERS,"opponents":OPPONENTS,"posts":POSTS,"catches":catches,"turns":turns,"matrix":courtyard::ENEMY_TRANSITION});
    if let Some((id, body, score, attempts)) = duel {
        let game: Game = serde_json::from_str(&body).map_err(internal_error)?;
        state["duel"] = json!({"id":id,"state":snapshot(&game),"max":game.max_hp(),"score":score,"attempts":attempts});
    }
    Ok(state)
}
pub async fn read(State(s): State<Arc<AppState>>, h: HeaderMap) -> Result<Json<Value>, ApiError> {
    let uid = current_user(&s, &h)?;
    let db = lock(&s.db)?;
    Ok(Json(view(&db, uid)?))
}

fn apply(db: &Connection, uid: i64, a: Action) -> Result<(), ApiError> {
    let mut p = expedition::profile(db, uid)?;
    if p.battle.is_some() || p.league.is_some() {
        return Err(bad("Selesaikan duel liga terlebih dahulu."));
    }
    match a {
        Action::Start { encounter, partner } => {
            let [x, y] = *POSTS
                .get(encounter as usize)
                .ok_or_else(|| bad("Lawan tidak tersedia."))?;
            let (area, px, py): (i64, f64, f64) = db
                .query_row(
                    "SELECT CAST(map_id AS INTEGER),pos_x,pos_y FROM player_saves WHERE user_id=?1",
                    [uid],
                    |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
                )
                .map_err(internal_error)?;
            if area != 11 || (px + 4.0 - (x * 8) as f64).hypot(py + 9.0 - (y * 8) as f64) > 25.0 {
                return Err(bad("Dekati lawan di Pelataran Babel Tower."));
            }
            let slot = PARTNERS
                .iter()
                .position(|id| *id == partner)
                .filter(|_| p.owned.contains(&partner))
                .ok_or_else(|| bad("Pilih partner yang kamu miliki."))?;
            let owned = (1..=3)
                .filter(|&i| p.owned.contains(&PARTNERS[i as usize]))
                .collect();
            let mut game = Game::new(OsRng.next_u32(), 0, owned);
            if !game.select_slime(slot as u8) || !game.begin(encounter) {
                return Err(bad("Partner tidak tersedia."));
            }
            let id = SaltString::generate(&mut OsRng).to_string();
            let foe = OPPONENTS[encounter as usize];
            if !p.seen.contains(&foe) {
                p.seen.push(foe);
                expedition::save(db, uid, &p)?;
            }
            db.execute("INSERT INTO tower_duels(user_id,battle_id,game) VALUES(?1,?2,?3) ON CONFLICT(user_id) DO NOTHING",params![uid,id,serde_json::to_string(&game).map_err(internal_error)?]).map_err(internal_error)?;
        }
        Action::Leave { id } => {
            db.execute(
                "DELETE FROM tower_duels WHERE user_id=?1 AND battle_id=?2",
                params![uid, id],
            )
            .map_err(internal_error)?;
        }
        Action::Turn {
            id,
            turn,
            action,
            guess,
        } => {
            let raw: String = db
                .query_row(
                    "SELECT game FROM tower_duels WHERE user_id=?1 AND battle_id=?2",
                    params![uid, id],
                    |r| r.get(0),
                )
                .optional()
                .map_err(internal_error)?
                .ok_or_else(|| bad("Duel sudah berakhir."))?;
            let mut game: Game = serde_json::from_str(&raw).map_err(internal_error)?;
            let before = snapshot(&game);
            if before["turn_no"] == turn && turn > 0 {
                return Ok(());
            }
            if turn == 0 || before["turn_no"] != turn - 1 || guess.is_some_and(|v| v > 1000) {
                return Err(bad("Periksa giliran dan prediksimu."));
            }
            let outcome = game.act(&action);
            if outcome.is_empty() {
                return Err(bad("Aksi tidak berlaku pada giliran ini."));
            }
            let row: Value = serde_json::from_str(&outcome).map_err(internal_error)?;
            let encounter = row["encounter"].as_u64().unwrap() as usize;
            let predicted = guess.is_some() && encounter == 0;
            let percent =
                (snapshot(&game)["probabilities"][0].as_f64().unwrap() * 1000.).round() as u16;
            let correct = predicted && guess == Some(percent);
            let count=db.execute("INSERT INTO battle_logs(user_id,battle_id,turn_no,encounter,action,enemy_action,player_hp,enemy_hp,outcome)
                VALUES(?1,?2,?3,?4,?5,?6,?7,?8,?9) ON CONFLICT(user_id,battle_id,turn_no) DO NOTHING",
                params![uid,id,turn,encounter,action,row["enemy_action"].as_str(),row["player_hp"].as_i64(),row["enemy_hp"].as_i64(),row["outcome"].as_str()]).map_err(internal_error)?;
            if count == 0 {
                return Ok(());
            }
            if row["outcome"] == "captured" {
                let species = OPPONENTS[encounter];
                db.execute(
                    "INSERT OR IGNORE INTO player_catches(user_id,catch_id) VALUES(?1,?2)",
                    params![uid, species],
                )
                .map_err(internal_error)?;
                if !p.owned.contains(&species) {
                    p.owned.push(species);
                    expedition::save(db, uid, &p)?;
                }
            }
            db.execute("UPDATE tower_duels SET game=?1,score=score+?2,attempts=attempts+?3 WHERE user_id=?4",params![serde_json::to_string(&game).map_err(internal_error)?,correct,predicted,uid]).map_err(internal_error)?;
        }
    }
    Ok(())
}

pub async fn act(
    State(s): State<Arc<AppState>>,
    h: HeaderMap,
    Json(action): Json<Action>,
) -> Result<Json<Value>, ApiError> {
    let uid = current_user(&s, &h)?;
    let mut db = lock(&s.db)?;
    let tx = db.transaction().map_err(internal_error)?;
    apply(&tx, uid, action)?;
    let result = view(&tx, uid)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}
