use super::*;
use serde_json::{json, Value};

pub const PIER: usize = 41;

#[derive(Clone, Default, Deserialize, Serialize)]
#[serde(default, deny_unknown_fields)]
pub struct Look {
    pub gender: u8,
    pub style: u8,
    pub hair: u8,
    pub coat: u8,
    pub trousers: u8,
    pub scarf: u8,
    pub skin: u8,
}
#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Choice {
    Embark { nickname: String, look: Look },
    Land,
}
pub(crate) fn read(db: &Connection, uid: i64) -> Result<Value, ApiError> {
    let (stage, nickname, look): (u8, String, Option<String>) = db.query_row(
        "SELECT COALESCE(v.stage,2),COALESCE(v.nickname,u.username),v.look FROM users u LEFT JOIN voyages v ON v.uid=u.id WHERE u.id=?1",
        [uid], |r| Ok((r.get(0)?,r.get(1)?,r.get(2)?))
    ).map_err(internal_error)?;
    let look: Look =
        serde_json::from_str(look.as_deref().unwrap_or("{}")).map_err(internal_error)?;
    Ok(json!({"stage":stage,"nickname":nickname,"look":look}))
}
pub async fn get(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<Json<Value>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let db = lock(&state.db)?;
    let mut passport=read(&db, uid)?;
    let mut query=db.prepare("SELECT area FROM atlas_visits WHERE uid=?1 ORDER BY area").map_err(internal_error)?;
    let visits=query.query_map([uid], |row| row.get::<_,u16>(0)).map_err(internal_error)?
        .collect::<Result<Vec<_>,_>>().map_err(internal_error)?;
    passport["visited"]=json!(visits);
    Ok(Json(passport))
}
pub async fn set(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(choice): Json<Choice>,
) -> Result<Json<Value>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let mut db = lock(&state.db)?;
    let tx = db.transaction().map_err(internal_error)?;
    let before = read(&tx, uid)?;
    match choice {
        Choice::Embark { nickname, look } if before["stage"] == 0 => {
            let name = nickname.trim();
            if name.is_empty()
                || name.chars().count() > 48
                || name.chars().any(char::is_control)
                || look.gender > 1
                || look.style > 2
                || look.skin > 5
                || [look.hair, look.coat, look.trousers, look.scarf]
                    .iter()
                    .any(|v| *v > 7)
            {
                return expedition::bad("Periksa nama dan pilihan penampilanmu.");
            }
            tx.execute(
                "UPDATE voyages SET stage=1,nickname=?1,look=?2 WHERE uid=?3",
                params![
                    name,
                    serde_json::to_string(&look).map_err(internal_error)?,
                    uid
                ],
            )
            .map_err(internal_error)?;
        }
        Choice::Land if before["stage"] == 1 => {
            let day=world_time::Clock::sample(&tx,uid)?.fractional_minute().div_euclid(1440.) as i64;
            let morning=day*1440+360;
            let ferry_time=(((morning+199)/200)*200+24).rem_euclid(1440) as u16;
            world_time::set_time(&tx,uid,ferry_time)?;
            let [x, y] = expedition::world().areas[PIER].spawn;
            tx.execute(
                "UPDATE player_saves SET map_id=?1,pos_x=?2,pos_y=?3 WHERE user_id=?4",
                params![PIER, x * 8 - 4, y * 8 - 9, uid],
            )
            .map_err(internal_error)?;
            tx.execute("UPDATE voyages SET stage=2 WHERE uid=?1", [uid])
                .map_err(internal_error)?;
        }
        Choice::Land if before["stage"] == 0 => {
            return expedition::bad("Lengkapi paspor terlebih dahulu.")
        }
        _ => {}
    }
    let result = read(&tx, uid)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}
