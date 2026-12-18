//! Status panel terikat pada sesi dan terpisah dari duel Markov di /api/tower.
use super::*;

pub fn migrate(db: &Connection) -> rusqlite::Result<()> {
    db.execute("UPDATE schema_migrations SET name = '04_basement_matrix_lab.sql' WHERE name = '04_lab.sql'",[])?;
    for (name, sql) in [
        (
            "04_basement_matrix_lab.sql",
            include_str!("../../migrations/04_basement_matrix_lab.sql"),
        ),
        (
            "05_tower_summit.sql",
            include_str!("../../migrations/05_tower_summit.sql"),
        ),
    ] {
        if db.execute(
            "INSERT OR IGNORE INTO schema_migrations(name) VALUES(?1)",
            [name],
        )? == 1
        {
            db.execute_batch(sql)?;
        }
    }
    Ok(())
}

#[derive(Serialize, Debug)]
pub struct Progress {
    username: String,
    lab: [bool; 4],
    summit: [bool; 3],
    accepted: Option<bool>,
}

fn load(db: &Connection, id: i64, accepted: Option<bool>) -> Result<Progress, ApiError> {
    db.query_row(
        "SELECT username,vault_unlocked,spl_calibrated,lift_activated,skill_rank_verified,
        subspace_verified AND ortho_gate_unlocked,mirror_puzzle_solved,tower_boss_defeated
        FROM player_saves JOIN users ON users.id=player_saves.user_id WHERE user_id=?1",
        [id],
        |r| {
            Ok(Progress {
                username: r.get(0)?,
                lab: [r.get(1)?, r.get(2)?, r.get(3)?, r.get(4)?],
                summit: [r.get(5)?, r.get(6)?, r.get(7)?],
                accepted,
            })
        },
    )
    .map_err(internal_error)
}

pub(crate) fn check_entrance(
    db: &Connection,
    id: i64,
    to: usize,
) -> Result<(), ApiError> {
    let from: usize = db
        .query_row(
            "SELECT CAST(map_id AS INTEGER) FROM player_saves WHERE user_id=?1",
            [id],
            |r| r.get(0),
        )
        .map_err(internal_error)?;
    if from == to {
        return Ok(());
    }
    let door = super::expedition::world()
        .areas
        .get(from)
        .and_then(|area| area.exits.iter().find(|exit| exit.to == to))
        .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Masuk lewat pintu Babel Tower."))?;
    if let Some(n) = door.requires {
        let progress = load(db, id, None)?;
        let mut flags = progress.lab.iter().chain(&progress.summit);
        if n == 0 || flags.nth(n - 1) != Some(&true) {
            return Err(api_error(
                StatusCode::BAD_REQUEST,
                "Pintu ini masih terkunci.",
            ));
        }
    }
    Ok(())
}

pub async fn progress(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> Result<Json<Progress>, ApiError> {
    let user = current_user(&state, &headers)?;
    let db = lock(&state.db)?;
    Ok(Json(load(&db, user, None)?))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Attempt {
    #[serde(default)]
    room: Option<u8>,
    #[serde(default)]
    floor: Option<u8>,
    attempt_id: String,
    submitted_result: String,
    is_correct: bool,
}

pub async fn lab(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<Attempt>,
) -> Result<Json<Progress>, ApiError> {
    submit(state, headers, req, false).await
}

pub async fn summit(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(req): Json<Attempt>,
) -> Result<Json<Progress>, ApiError> {
    submit(state, headers, req, true).await
}

async fn submit(
    state: Arc<AppState>,
    headers: HeaderMap,
    req: Attempt,
    upper: bool,
) -> Result<Json<Progress>, ApiError> {
    let id = current_user(&state, &headers)?;
    tokio::task::spawn_blocking(move || {
        let mut db = lock(&state.db)?;
        persist(&mut db, id, &req, upper)
    })
    .await
    .map_err(internal_error)?
    .map(Json)
}

fn persist(db: &mut Connection, id: i64, req: &Attempt, upper: bool) -> Result<Progress, ApiError> {
    let invalid = || api_error(StatusCode::BAD_REQUEST, "Format jawaban tidak valid.");
    let (n, code, flags) = match (upper, req.room, req.floor) {
        (false, Some(1), None) => (1, "B1_INVERSE", "vault_unlocked=1"),
        (false, Some(2), None) => (2, "B2_SPL", "spl_calibrated=1"),
        (false, Some(3), None) => (3, "B3_CROSS", "lift_activated=1"),
        (false, Some(4), None) => (4, "B4_RANK", "skill_rank_verified=1"),
        (true, None, Some(1)) => (
            1,
            "T1_SUBSPACE_ORTONORMAL",
            "subspace_verified=1, ortho_gate_unlocked=1",
        ),
        (true, None, Some(2)) => (2, "T2_TRANSFORM", "mirror_puzzle_solved=1"),
        (true, None, Some(3)) => (3, "T3_EIGEN", "tower_boss_defeated=1"),
        _ => return Err(invalid()),
    };
    if req.attempt_id.trim().is_empty()
        || req.attempt_id.len() > 128
        || req.submitted_result.len() > 4096
    {
        return Err(invalid());
    }
    let inputs: Vec<String> = serde_json::from_str(&req.submitted_result).map_err(|_| invalid())?;
    if inputs.is_empty() || inputs.len() > 32 || inputs.iter().any(|v| v.len() > 256) {
        return Err(invalid());
    }
    let (table, col) = if upper {
        ("tower_audit_logs", "floor")
    } else {
        ("spl_audit_logs", "room")
    };
    let tx = db
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(internal_error)?;
    let status = load(&tx, id, None)?;
    let prior_sql = format!(
        "SELECT {col}, submitted_result, reported_correct, is_correct FROM {table}
         WHERE user_id=? AND attempt_id=?"
    );
    let prev: Option<(usize, String, bool, bool)> = tx
        .query_row(&prior_sql, params![id, req.attempt_id], |r| {
            Ok((r.get(0)?, r.get(1)?, r.get(2)?, r.get(3)?))
        })
        .optional()
        .map_err(internal_error)?;
    if let Some((panel, data, reported, accepted)) = prev {
        if panel != n || data != req.submitted_result || reported != req.is_correct {
            return Err(api_error(
                StatusCode::CONFLICT,
                "Percobaan ini sudah dipakai untuk jawaban lain.",
            ));
        }
        return Ok(Progress {
            accepted: Some(accepted),
            ..status
        });
    }
    let completed: &[bool] = if upper { &status.summit } else { &status.lab };
    if !completed[..n - 1].iter().all(|&b| b) {
        return Err(api_error(
            StatusCode::CONFLICT,
            "Selesaikan panel sebelumnya dulu.",
        ));
    }
    let verify = if upper {
        game_wasm::summit_panel::tower_check
    } else {
        game_wasm::lab_panel::lab_check
    };
    let ok = verify(n as u32, &req.submitted_result) && req.is_correct;
    let insert_sql = format!(
        "INSERT INTO {table}(user_id, {col}, puzzle_code, attempt_id, submitted_result,
         reported_correct, is_correct) VALUES(?,?,?,?,?,?,?)"
    );
    tx.execute(
        &insert_sql,
        params![
            id,
            n,
            code,
            req.attempt_id,
            req.submitted_result,
            req.is_correct,
            ok
        ],
    )
    .map_err(internal_error)?;
    if ok && !completed[n - 1] {
        tx.execute(
            &format!(
                "UPDATE player_saves SET {flags},updated_at=CURRENT_TIMESTAMP WHERE user_id=?"
            ),
            [id],
        )
        .map_err(internal_error)?;
    }
    let updated = load(&tx, id, Some(ok))?;
    tx.commit().map_err(internal_error)?;
    Ok(updated)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn babel_requires_a_connected_door_and_the_correct_progress() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        passages::migrate(&db).unwrap();
        migrate(&db).unwrap();
        db.execute_batch(
            "INSERT INTO users(username,password_hash) VALUES ('a','x');
             INSERT INTO player_saves (user_id,map_id) VALUES(1,0);",
        )
        .unwrap();
        let set_area = |area: usize| {
            db.execute("UPDATE player_saves SET map_id=?1 WHERE user_id=1", [area])
                .unwrap();
        };
        let enter = |to| check_entrance(&db, 1, to);
        assert!(enter(43).is_err());
        set_area(11);
        enter(43).unwrap();
        assert!(enter(44).is_err());
        set_area(43);
        enter(44).unwrap();
        enter(48).unwrap();
        assert!(enter(47).is_err());
        assert!(enter(50).is_err());
        set_area(44);
        enter(44).unwrap();
        enter(43).unwrap();
        assert!(enter(45).is_err());
        db.execute("UPDATE player_saves SET vault_unlocked=1", [])
            .unwrap();
        enter(45).unwrap();
        assert!(enter(46).is_err());
    }

    #[test]
    fn restart_order_account_isolation_and_retries() {
        let mut db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        passages::migrate(&db).unwrap();
        db.execute_batch("INSERT INTO users(username,password_hash) VALUES ('a','x'),('b','x'); INSERT INTO player_saves (user_id) VALUES(1),(2);").unwrap();
        migrate(&db).unwrap();
        let mut a = Attempt {
            room: Some(2),
            floor: None,
            attempt_id: "first".into(),
            submitted_result: "[\"false\"]".into(),
            is_correct: true,
        };
        assert_eq!(
            persist(&mut db, 1, &a, false).unwrap_err().0,
            StatusCode::CONFLICT
        );
        a.room = Some(1);
        assert_eq!(
            persist(&mut db, 1, &a, false).unwrap().accepted,
            Some(false)
        );
        a.submitted_result =
            serde_json::json!(["-2", "-1.5", "1", "0", "0.5", "0", "0", "-0.5", "0", "1"])
                .to_string();
        assert!(persist(&mut db, 1, &a, false).is_err());
        a.attempt_id = "verified".into();
        for _ in 0..2 {
            assert!(persist(&mut db, 1, &a, false).unwrap().lab[0]);
        }
        assert_eq!(
            db.query_row("SELECT count(*) FROM spl_audit_logs", [], |r| r
                .get::<_, i64>(0))
                .unwrap(),
            2
        );
        a.room = None;
        a.floor = Some(1);
        a.submitted_result = serde_json::json!([
            "ya", "tidak", "tidak", "0.6", "0.8", "0", "0.8", "-0.6", "0", "0", "0", "1"
        ])
        .to_string();
        assert!(persist(&mut db, 1, &a, true).unwrap().summit[0]);
        a.floor = Some(2);
        a.attempt_id = "mirror".into();
        a.submitted_result = serde_json::json!(["3", "0", "7", "4", "5", "5"]).to_string();
        assert!(persist(&mut db, 1, &a, true).unwrap().summit[1]);
        a.floor = Some(3);
        a.attempt_id = "swapped".into();
        a.submitted_result = serde_json::json!(["2", "5", "3", "3", "-2", "4"]).to_string();
        assert!(!persist(&mut db, 1, &a, true).unwrap().summit[2]);
        a.attempt_id = "scaled".into();
        a.submitted_result = serde_json::json!(["2", "5", "-2", "4", "3", "3"]).to_string();
        assert!(persist(&mut db, 1, &a, true).unwrap().summit[2]);
        migrate(&db).unwrap();
        let first = load(&db, 1, None).unwrap();
        assert!(first.lab[0] && first.summit.iter().all(|&ok| ok));
        let other = load(&db, 2, None).unwrap();
        assert!(!other.lab[0] && !other.summit[0]);
    }
}
