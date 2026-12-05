use crate::{
    api_error, arena, ApiError,
    expedition::{bad, Profile, ResultGame},
    StatusCode,
};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    io::{BufRead, BufReader, Write},
    path::PathBuf,
    process::{Child, ChildStdin, ChildStdout, Command, Stdio},
    sync::{Mutex, OnceLock},
};

struct Worker {
    child: Child,
    input: ChildStdin,
    output: BufReader<ChildStdout>,
}
impl Drop for Worker {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}
impl Worker {
    fn start() -> std::io::Result<Self> {
        let script = std::env::var_os("VALLEY_SIMULATOR")
            .map(PathBuf::from)
            .unwrap_or_else(|| {
                [
                    PathBuf::from("simulator/bridge.cjs"),
                    PathBuf::from("server/simulator/bridge.cjs"),
                    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("simulator/bridge.cjs"),
                ]
                .into_iter()
                .find(|path| path.is_file())
                .unwrap_or_else(|| PathBuf::from("simulator/bridge.cjs"))
            });
        let mut child = Command::new("node")
            .arg(script)
            .arg("--stream")
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .spawn()?;
        // Pipa bisa saja tidak terbuka walau proses berhasil dijalankan; jangan
        // `unwrap()` di situ, dan jangan tinggalkan proses node yatim.
        let Some(input) = child.stdin.take() else {
            let _ = child.kill();
            let _ = child.wait();
            return Err(std::io::Error::other("stdin simulator tidak tersedia"));
        };
        let Some(output) = child.stdout.take() else {
            let _ = child.kill();
            let _ = child.wait();
            return Err(std::io::Error::other("stdout simulator tidak tersedia"));
        };
        Ok(Self {
            input,
            output: BufReader::new(output),
            child,
        })
    }
    fn call(&mut self, request: &Value) -> std::io::Result<Value> {
        serde_json::to_writer(&mut self.input, request)?;
        self.input.write_all(b"\n")?;
        self.input.flush()?;
        let mut line = String::new();
        self.output.read_line(&mut line)?;
        Ok(serde_json::from_str(&line)?)
    }
}
fn call(request: Value) -> ResultGame<Value> {
    static WORKER: OnceLock<Mutex<Option<Worker>>> = OnceLock::new();
    let mut slot = WORKER
        .get_or_init(|| Mutex::new(None))
        .lock()
        .map_err(|_| {
            api_error(
                StatusCode::INTERNAL_SERVER_ERROR,
                "Simulator sedang dimulai ulang.",
            )
        })?;
    for _ in 0..2 {
        if slot.is_none() {
            *slot = Worker::start().ok();
        }
        if let Some(w) = slot.as_mut() {
            match w.call(&request) {
                Ok(v) => {
                    if let Some(error) = v["error"].as_str() {
                        return bad(error);
                    }
                    return Ok(v);
                }
                Err(e) => eprintln!("Simulator: {e}"),
            }
        }
        *slot = None;
    }
    Err(api_error(
        StatusCode::BAD_GATEWAY,
        "Simulator pertarungan gagal dimulai. Periksa instalasi dependensi Node pada server.",
    ))
}

/// Data yang datang dari proses Node bukan milik server ini; bila bentuknya tidak
/// sesuai, jawab 502 alih-alih membiarkan `unwrap()` menjatuhkan request.
fn simulator_error(error: impl std::fmt::Display) -> ApiError {
    eprintln!("Simulator: {error}");
    api_error(
        StatusCode::BAD_GATEWAY,
        "Simulator pertarungan mengirim data yang tidak valid.",
    )
}

/// Indeks spesies pada satu unit JSON dari simulator, sudah dicek batasnya.
fn species_id(unit: &Value) -> ResultGame<usize> {
    let id = unit["species"]
        .as_u64()
        .ok_or_else(|| simulator_error("unit tanpa jenis Pokémon"))?;
    Ok(id as usize)
}

fn species_of(unit: &Value) -> ResultGame<&'static arena::Species> {
    let id = species_id(unit)?;
    arena::dex().get(id).ok_or_else(|| {
        api_error(
            StatusCode::BAD_GATEWAY,
            "Simulator mengirim jenis Pokémon yang tidak dikenal.",
        )
    })
}

fn speed_of(unit: &Value) -> ResultGame<u64> {
    if let Some(speed) = unit["speed"].as_u64() {
        return Ok(speed.max(1));
    }
    Ok((species_of(unit)?.speed.max(1) as u64).max(1))
}

#[derive(Serialize, Deserialize)]
pub struct Match {
    pub size: usize,
    pub ready: [bool; 2],
    pub state: Option<Value>,
    pub teams: [Vec<Value>; 2],
    pub orders: [Option<Vec<Choice>>; 2],
    #[serde(default)]
    pub attempts: u32,
}
#[derive(Clone, Serialize, Deserialize)]
pub struct Choice {
    pub actor: usize,
    pub action: String,
    #[serde(default)]
    pub target: usize,
    pub target_side: Option<usize>,
    pub slot: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub gimmick: Option<String>,
}
impl Match {
    pub fn new(size: usize, wild: bool, cpu: bool) -> Self {
        Self {
            size,
            ready: [wild, cpu],
            state: None,
            teams: Default::default(),
            orders: Default::default(),
            attempts: 0,
        }
    }
    pub fn start(
        &mut self,
        kind: &str,
        sides: &[arena::Side; 2],
        profiles: &[Profile; 2],
    ) -> ResultGame<Vec<arena::Event>> {
        let teams: Vec<Vec<Value>> =
            sides
                .iter()
                .enumerate()
                .map(|(s, side)| {
                    side.team.iter().map(|u|
            json!({"species":u.species,"item":profiles[s].held.get(&u.species)})).collect()
                })
                .collect();
        let v = call(json!({"op":"start","kind":kind,"teams":teams}))?;
        self.update(&v)?;
        serde_json::from_value(v["events"].clone()).map_err(simulator_error)
    }
    fn update(&mut self, v: &Value) -> ResultGame<()> {
        if v["state"].is_null() {
            return Err(api_error(
                StatusCode::BAD_GATEWAY,
                "Simulator tidak mengirim status pertandingan.",
            ));
        }
        self.teams = serde_json::from_value(v["teams"].clone()).map_err(simulator_error)?;
        self.state = Some(v["state"].clone());
        Ok(())
    }
    fn normalized(orders: &[Choice]) -> Vec<Choice> {
        orders
            .iter()
            .cloned()
            .map(|mut o| {
                if matches!(o.action.as_str(), "great_ball" | "ultra_ball") {
                    o.action = "ball".into();
                }
                o
            })
            .collect()
    }
    pub fn submit(
        &mut self,
        side: usize,
        orders: Vec<Choice>,
        p: &Profile,
        kind: &str,
    ) -> ResultGame<()> {
        if self.state.is_none() || self.orders[side].is_some() {
            return bad("Pilihan sudah terkunci atau tim belum siap.");
        }
        let mut count = std::collections::HashMap::new();
        let alive = self.teams[side]
            .iter()
            .filter(|u| u["hp"].as_i64().unwrap_or(0) > 0 && u["canAct"] != false)
            .count();
        let mut actors = std::collections::HashSet::new();
        if orders.len() != alive {
            return bad("Pilih satu aksi per Pokémon aktif.");
        }
        for o in &orders {
            if !actors.insert(o.actor)
                || self.teams[side]
                    .get(o.actor)
                    .and_then(|u| u["hp"].as_i64())
                    .unwrap_or(0)
                    <= 0
            {
                return bad("Penyerang tidak tersedia.");
            }
            if o.action == "move" {
                continue;
            }
            if kind != "wild" {
                return bad("Tas dan kabur hanya tersedia saat melawan Pokémon liar.");
            }
            if o.action == "run" {
                if self.teams[side][o.actor]["canEscape"] == false {
                    return bad("Pokémon ini sedang terperangkap.");
                }
                continue;
            }
            let item = crate::expedition::item(&o.action)
                .filter(|i| i.kind != "held")
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Item tidak tersedia."))?;
            let n = count.entry(&o.action).or_insert(0u32);
            *n += 1;
            if p.quantity(&o.action) < *n {
                return bad("Jumlah item di tas tidak cukup.");
            }
            let target_side = if item.kind == "ball" { 1 - side } else { side };
            let Some(unit) = self.teams[target_side].get(o.target) else {
                return bad("Target tidak tersedia.");
            };
            if unit["hp"].as_i64().unwrap_or(0) <= 0 {
                return bad("Target sudah pingsan.");
            }
            if item.kind == "medicine" && o.action != "full_heal" && unit["hp"] == unit["maxhp"] {
                return bad("HP target masih penuh.");
            }
            if item.kind == "ball"
                && self.teams[1 - side]
                    .iter()
                    .filter(|u| u["hp"].as_i64().unwrap_or(0) > 0)
                    .count()
                    > 1
            {
                return bad("Sisakan satu Pokémon liar sebelum melempar Ball.");
            }
        }
        call(
            json!({"op":"validate","state":self.state,"side":side,"orders":Self::normalized(&orders)}),
        )?;
        self.orders[side] = Some(orders);
        Ok(())
    }
    pub fn step(&mut self, p: &mut [Profile; 2], b: &mut arena::Battle) -> ResultGame<()> {
        for (s, orders) in self.orders.iter().enumerate() {
            for o in orders.iter().flatten() {
                if o.action == "move" {
                    continue;
                }
                if o.action == "run" {
                    self.attempts += 1;
                    let Some(own) = self.teams[s].get(o.actor) else {
                        return bad("Penyerang tidak tersedia.");
                    };
                    let us = speed_of(own)?;
                    let mut them = 1u64;
                    for enemy in self.teams[1 - s]
                        .iter()
                        .filter(|u| u["hp"].as_i64().unwrap_or(0) > 0)
                    {
                        them = them.max(speed_of(enemy)?);
                    }
                    if own["guaranteedEscape"] == true
                        || us >= them
                        || u64::from(arena::roll(256))
                            < 128 * us / them + 30 * u64::from(self.attempts)
                    {
                        b.winner = Some(1 - s);
                        b.reason = "escaped".into();
                        b.events = vec![arena::Event {
                            side: s,
                            actor: o.actor,
                            target_side: s,
                            target: o.actor,
                            effect: "run".into(),
                            audio: Some("escape".into()),
                            text: "Berhasil meninggalkan pertarungan.".into(),
                        }];
                        return Ok(());
                    }
                    continue;
                }
                p[s].take_item(&o.action)?;
                if crate::expedition::item(&o.action).is_some_and(|i| i.kind == "ball") {
                    let Some(target) = self.teams[1 - s].get(o.target) else {
                        return bad("Target tidak tersedia.");
                    };
                    let species = species_of(target)?;
                    let id = species_id(target)?;
                    let mult = match o.action.as_str() {
                        "great_ball" => 1.5,
                        "ultra_ball" => 2.,
                        _ => 1.,
                    };
                    let status = match target["status"].as_str().unwrap_or("") {
                        "slp" | "frz" => 2.5,
                        "par" | "psn" | "tox" | "brn" => 1.5,
                        _ => 1.,
                    };
                    let max = target["maxhp"].as_f64().unwrap_or(0.);
                    let hp = target["hp"].as_f64().unwrap_or(0.);
                    if !(max.is_finite() && max > 0.) || !hp.is_finite() {
                        return Err(simulator_error("HP target tidak valid"));
                    }
                    let rate = (3. * max - 2. * hp) / (3. * max)
                        * species.capture_rate as f64
                        * mult
                        * status;
                    let limit = (65536. * (rate / 255.).min(1.).powf(0.1875)) as u32;
                    if (0..4).all(|_| arena::roll(65536) < limit) {
                        if !p[s].owned.contains(&id) {
                            p[s].owned.push(id);
                        }
                        b.winner = Some(s);
                        b.reason = "caught".into();
                        b.events = vec![arena::Event {
                            side: s,
                            actor: o.actor,
                            target_side: 1 - s,
                            target: o.target,
                            effect: "ball".into(),
                            audio: Some("caught".into()),
                            text: format!("{} tertangkap!", species.name),
                        }];
                        return Ok(());
                    }
                }
            }
        }
        let orders = self
            .orders
            .each_ref()
            .map(|o| o.as_ref().map(|x| Self::normalized(x)));
        let v = call(json!({"op":"turn","state":self.state,"orders":orders}))?;
        self.update(&v)?;
        // This revision must also advance across a tied league round and its rematch.
        b.turn += 1;
        b.winner = v["winner"].as_u64().map(|w| w as usize);
        if b.winner.is_some() {
            b.reason = "win".into();
        }
        b.events = serde_json::from_value(v["events"].clone()).map_err(simulator_error)?;
        if v["draw"] == true {
            if b.kind == "pvp" {
                self.state = None;
                self.ready = [false, false];
                b.reason = "rematch".into();
                b.events.push(arena::Event {
                    side: 0,
                    actor: 0,
                    target_side: 0,
                    target: 0,
                    effect: "draw".into(),
                    audio: None,
                    text: "Kedua tim pingsan. Pilih pembuka untuk tanding ulang.".into(),
                });
            } else {
                b.reason = "draw".into();
            }
        }
        self.orders = [None, None];
        b.deadline = arena::now() + 180;
        Ok(())
    }
}
