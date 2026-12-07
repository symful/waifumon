use super::*;
use crate::crossing::{evaluate, ITEMS};

#[derive(Deserialize)]
pub struct Site {
    pub bridge: Option<[i32; 3]>,
    pub tree: Option<[i32; 2]>,
    #[serde(default)]
    pub items: Vec<[i32; 2]>,
    pub destination: usize,
}

pub fn migrate(db: &Connection) -> rusqlite::Result<()> {
    db.execute_batch("CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY)")?;
    const NAME: &str = "02b_player_vectors.sql";
    if db.execute(
        "INSERT OR IGNORE INTO schema_migrations(name) VALUES(?1)",
        [NAME],
    )? == 1
    {
        db.execute_batch(include_str!("../../migrations/02b_player_vectors.sql"))?;
    }
    Ok(())
}

#[derive(Serialize)]
pub struct Progress {
    mask: u8,
    cave: bool,
    lake: bool,
    cuts: u8,
}
fn progress(db: &Connection, uid: i64) -> rusqlite::Result<Progress> {
    db.query_row(
        "SELECT COALESCE((SELECT SUM(1 << item_id) FROM player_vectors WHERE user_id=?1),0),
        bridge_open,lake_bridge_open,forest_cuts FROM player_saves WHERE user_id=?1",
        [uid],
        |r| {
            Ok(Progress {
                mask: r.get(0)?,
                cave: r.get(1)?,
                lake: r.get(2)?,
                cuts: r.get(3)?,
            })
        },
    )
}
pub async fn get(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<Json<Progress>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let db = lock(&state.db)?;
    Ok(Json(progress(&db, uid).map_err(internal_error)?))
}
#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Action {
    Collect {
        item: u8,
    },
    Solve {
        a: u8,
        b: u8,
        first: f32,
        second: f32,
    },
    Cut {
        step: u8,
    },
}
#[derive(Deserialize)]
pub struct Request {
    area: usize,
    x: f32,
    y: f32,
    #[serde(flatten)]
    action: Action,
}

pub async fn act(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<Request>,
) -> Result<Json<Progress>, ApiError> {
    let uid = current_user(&state, &headers)?;
    let reject = |msg: &str| api_error(StatusCode::BAD_REQUEST, msg);
    let site = expedition::world()
        .areas
        .get(req.area)
        .and_then(|a| a.passage.as_ref())
        .ok_or_else(|| reject("Lokasi tidak memiliki rintangan."))?;
    let mut db = lock(&state.db)?;
    let tx = db.transaction().map_err(internal_error)?;
    let current: usize = tx
        .query_row(
            "SELECT CAST(map_id AS INTEGER) FROM player_saves WHERE user_id=?1",
            [uid],
            |r| r.get(0),
        )
        .map_err(internal_error)?;
    if current != req.area {
        return Err(reject("Lokasi pemain sudah berubah."));
    }
    let near = |[x, y]: [i32; 2], radius: f32| {
        (req.x + 8. - (x * 8 + 4) as f32).hypot(req.y + 13. - (y * 8 + 4) as f32) <= radius
    };
    match req.action {
        Action::Collect { item } => {
            let pos = site
                .items
                .get(item as usize)
                .ok_or_else(|| reject("Pelat tidak ada di sini."))?;
            if !near(*pos, 16.) {
                return Err(reject("Dekati pelat lebih dahulu."));
            }
            let (label, x, y) = ITEMS[item as usize];
            tx.execute("INSERT OR IGNORE INTO player_vectors(user_id,item_id,label,x,y) VALUES(?1,?2,?3,?4,?5)",params![uid,item,label,x,y]).map_err(internal_error)?;
        }
        Action::Solve {
            a,
            b,
            first,
            second,
        } => {
            let [x, y, width] = site
                .bridge
                .ok_or_else(|| reject("Jembatan tidak ada di sini."))?;
            if !near([x - 2, y], 23.) && !near([x + width + 1, y], 23.) {
                return Err(reject("Dekati katrol jembatan."));
            }
            if evaluate(
                progress(&tx, uid).map_err(internal_error)?.mask,
                a,
                b,
                first,
                second,
            ) != 3
            {
                return Err(reject("Periksa kembali basis dan koordinat."));
            }
            let sql = if req.area == 3 {
                "UPDATE player_saves SET bridge_open=1 WHERE user_id=?1"
            } else {
                "UPDATE player_saves SET lake_bridge_open=1 WHERE user_id=?1"
            };
            tx.execute(sql, [uid]).map_err(internal_error)?;
        }
        Action::Cut { step } => {
            let pos = site
                .tree
                .ok_or_else(|| reject("Pohon tidak ada di sini."))?;
            if !near(pos, 34.) || step >= 3 {
                return Err(reject("Dekati pohon dan periksa takiknya."));
            }
            if step > progress(&tx, uid).map_err(internal_error)?.cuts {
                return Err(reject("Selesaikan takik sebelumnya terlebih dahulu."));
            }
            tx.execute("UPDATE player_saves SET forest_cuts=forest_cuts+1 WHERE user_id=?1 AND forest_cuts=?2",params![uid,step]).map_err(internal_error)?;
        }
    }
    let result = progress(&tx, uid).map_err(internal_error)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}

pub fn check_departure(db: &Connection, uid: i64, from: usize, to: usize) -> Result<(), ApiError> {
    let from = if to == 22 && from != to { 21 } else { from };
    let Some(site) = expedition::world()
        .areas
        .get(from)
        .and_then(|a| a.passage.as_ref())
    else {
        return Ok(());
    };
    if site.destination != to {
        return Ok(());
    }
    // Players who previously charted this destination can still use their atlas.
    let known: bool = db
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM atlas_visits WHERE uid=?1 AND area=?2)",
            params![uid, to],
            |r| r.get(0),
        )
        .map_err(internal_error)?;
    if known {
        return Ok(());
    }
    let p = progress(db, uid).map_err(internal_error)?;
    if (site.tree.is_some() && p.cuts < 3) || (from == 3 && !p.cave) || (from == 21 && !p.lake) {
        return Err(api_error(
            StatusCode::BAD_REQUEST,
            "Jalur ini masih terhalang.",
        ));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn old_save_survives_passage_migration_and_restart() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        db.execute(
            "INSERT INTO users(username,password_hash) VALUES('uji','fixture')",
            [],
        )
        .unwrap();
        db.execute(
            "INSERT INTO player_saves(user_id,pos_x,pos_y) VALUES(1,40,72)",
            [],
        )
        .unwrap();
        for cycle in 0..2 {
            let tx = db.transaction().unwrap();
            migrate(&tx).unwrap();
            if cycle == 0 {
                let p = progress(&tx, 1).unwrap();
                assert_eq!((p.mask, p.cave, p.lake, p.cuts), (0, false, false, 0));
                tx.execute("INSERT INTO player_vectors VALUES(1,2,'C',1,1)", [])
                    .unwrap();
                tx.execute(
                    "UPDATE player_saves SET lake_bridge_open=1,forest_cuts=2 WHERE user_id=1",
                    [],
                )
                .unwrap();
            }
            tx.commit().unwrap();
        }
        let p = progress(&db, 1).unwrap();
        assert_eq!((p.mask, p.cave, p.lake, p.cuts), (4, false, true, 2));
        let xy: (f64, f64) = db
            .query_row(
                "SELECT pos_x,pos_y FROM player_saves WHERE user_id=1",
                [],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .unwrap();
        assert_eq!(xy, (40., 72.));
    }
}
