use super::*;
use crate::arena::{self, Battle, Order, Side, Unit};
use serde::de::DeserializeOwned;
use serde_json::{json, Value};
use std::collections::BTreeMap;

pub type ResultGame<T> = Result<T, ApiError>;
#[derive(Deserialize)]
pub struct ShopItem {
    pub id: String,
    pub price: u32,
    pub kind: String,
}
fn items() -> &'static Vec<ShopItem> {
    static ITEMS: std::sync::OnceLock<Vec<ShopItem>> = std::sync::OnceLock::new();
    ITEMS.get_or_init(|| {
        let mut stock: Vec<ShopItem> =
            serde_json::from_str(include_str!("../../public/items.json"))
                .expect("Katalog item Kaldera");
        stock.extend(
            serde_json::from_str::<Vec<ShopItem>>(include_str!("../../public/mega-stones.json"))
                .expect("Batu Mega"),
        );
        stock
    })
}
#[derive(Deserialize)]
struct Gift {
    id: String,
    price: u32,
    trainer: usize,
}
fn gifts() -> &'static [Gift] {
    static GIFTS: std::sync::OnceLock<Vec<Gift>> = std::sync::OnceLock::new();
    GIFTS.get_or_init(|| {
        serde_json::from_str(include_str!("../../public/gifts.json")).expect("Katalog hadiah")
    })
}
fn gift(id: &str) -> ResultGame<&'static Gift> {
    gifts()
        .iter()
        .find(|gift| gift.id == id)
        .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Hadiah tidak tersedia."))
}
#[derive(Deserialize)]
struct PartnerBuild {
    #[serde(default, rename = "requiredItem")]
    required_item: Option<String>,
}
fn builds() -> &'static Vec<PartnerBuild> {
    static BUILDS: std::sync::OnceLock<Vec<PartnerBuild>> = std::sync::OnceLock::new();
    BUILDS.get_or_init(|| {
        serde_json::from_str(include_str!("../../public/battle-data.json"))
            .expect("Perlengkapan wajib partner")
    })
}
pub fn item(id: &str) -> Option<&'static ShopItem> {
    items().iter().find(|v| v.id == id)
}
pub fn bad<T>(msg: &str) -> ResultGame<T> {
    Err(api_error(StatusCode::BAD_REQUEST, msg))
}

#[derive(Deserialize)]
pub(crate) struct World {
    pub areas: Vec<Area>,
    trainers: Vec<(String, usize)>,
}
#[derive(Deserialize)]
pub(crate) struct AreaExit {
    pub to: usize,
    pub requires: Option<usize>,
}
#[derive(Deserialize)]
pub(crate) struct Area {
    pub babel: Option<usize>,
    pub exits: Vec<AreaExit>,
    pub passage: Option<crate::passages::Site>,
    name: String,
    #[serde(rename = "type")]
    kind: String,
    pub size: [usize; 2],
    pub spawn: [usize; 2],
    counter: Option<[usize; 2]>,
    habitat: Vec<usize>,
    bed: Option<[usize; 2]>,
}
pub(crate) fn world() -> &'static World {
    static WORLD: std::sync::OnceLock<World> = std::sync::OnceLock::new();
    WORLD.get_or_init(|| {
        serde_json::from_str(include_str!("../../public/world.json")).expect("data wilayah Kaldera")
    })
}
type HabitatMap = Vec<Vec<Vec<[usize; 2]>>>;
fn habitat_map() -> &'static HabitatMap {
    static MAP: std::sync::OnceLock<HabitatMap> = std::sync::OnceLock::new();
    MAP.get_or_init(|| {
        serde_json::from_str(include_str!(concat!(env!("OUT_DIR"), "/habitats.json")))
            .expect("Atlas habitat")
    })
}
fn in_habitat(area: usize, x: f64, y: f64) -> bool {
    let col = ((x + 8.) / 8.).floor() as usize;
    let row = ((y + 13.) / 8.).floor() as usize;
    habitat_map()
        .get(area)
        .and_then(|a| a.get(row))
        .is_some_and(|r| r.iter().any(|&[a, b]| (a..=b).contains(&col)))
}
fn wild_pools() -> &'static Vec<Vec<usize>> {
    static POOLS: std::sync::OnceLock<Vec<Vec<usize>>> = std::sync::OnceLock::new();
    POOLS.get_or_init(|| {
        let affinities = &[
            (1, "normal flying"),
            (2, "ground bug"),
            (3, "rock ghost"),
            (4, "water poison"),
            (5, "ice"),
            (6, "fire steel"),
            (7, "dragon psychic fairy"),
            (8, "grass fairy"),
            (9, "bug grass dark"),
            (18, "water flying"),
            (19, "rock fighting dragon"),
            (20, "ground fire dark"),
            (21, "water electric"),
            (22, "normal electric flying"),
        ];
        let mut pools: Vec<_> = world().areas.iter().map(|a| a.habitat.clone()).collect();
        for (id, species) in arena::dex().iter().enumerate() {
            let candidates: Vec<_> = affinities
                .iter()
                .filter(|(area, types)| {
                    habitat_map()
                        .get(*area)
                        .is_some_and(|rows| rows.iter().any(|r| !r.is_empty()))
                        && types
                            .split_whitespace()
                            .any(|t| species.types.iter().any(|v| v == t))
                })
                .collect();
            let target = candidates
                .get(id % candidates.len().max(1))
                .map_or(2, |v| v.0);
            if let Some(pool) = pools.get_mut(target) {
                if !pool.contains(&id) {
                    pool.push(id);
                }
            }
        }
        pools
    })
}

#[derive(Deserialize)]
struct JourneyData {
    actors: Vec<JourneyActor>,
    paths: Vec<Vec<[f64; 4]>>,
}
#[derive(Deserialize)]
struct JourneyActor {
    trainer: Option<usize>,
    period: f64,
    spans: Vec<JourneySpan>,
}
#[derive(Deserialize)]
struct JourneySpan {
    start: f64,
    end: f64,
    area: usize,
    pose: String,
    route: usize,
    repeat: f64,
}
fn journeys() -> &'static JourneyData {
    static DATA: std::sync::OnceLock<JourneyData> = std::sync::OnceLock::new();
    DATA.get_or_init(|| {
        serde_json::from_str(include_str!(concat!(env!("OUT_DIR"), "/journeys.json")))
            .expect("Rute penghuni Kaldera")
    })
}
fn actor_position(actor: &JourneyActor, minutes: f64) -> Option<(usize, f64, f64)> {
    let at = minutes.rem_euclid(actor.period);
    let span = actor
        .spans
        .get(actor.spans.partition_point(|span| span.end <= at))?;
    if at < span.start || matches!(span.pose.as_str(), "off" | "sleep" | "rise" | "lie") {
        return None;
    }
    let path = &journeys().paths[span.route];
    let time =
        (((at - span.start) / (span.end - span.start)) * span.repeat).fract() * path.last()?[2];
    let i = path.partition_point(|p| p[2] <= time).min(path.len() - 1);
    let (a, b) = (path[i.saturating_sub(1)], path[i]);
    let f = if b[2] > a[2] {
        (time - a[2]) / (b[2] - a[2])
    } else {
        0.
    };
    Some((
        span.area,
        (a[0] + (b[0] - a[0]) * f) * 8. - 4.,
        (a[1] + (b[1] - a[1]) * f) * 8. - 9.,
    ))
}
fn trainer_in_reach(
    db: &Connection,
    uid: i64,
    trainer: usize,
    allow_conversation: bool,
) -> ResultGame<(usize, f64, f64)> {
    let (area, x, y): (usize, f64, f64) = db
        .query_row(
            "SELECT CAST(map_id AS INTEGER),pos_x,pos_y FROM player_saves WHERE user_id=?1",
            [uid],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .map_err(internal_error)?;
    if allow_conversation {
        let meeting:bool=db.query_row("SELECT EXISTS(SELECT 1 FROM trainer_conversations WHERE uid=?1 AND trainer=?2 AND area=?3 AND abs(x-?4)<8 AND abs(y-?5)<8 AND expires>=unixepoch())", params![uid,trainer,area,x,y],|r|r.get(0)).map_err(internal_error)?;
        if meeting {
            return Ok((area, x, y));
        }
    }
    let minute = world_time::Clock::sample(db, uid)?.fractional_minute();
    if let Some((map, tx, ty)) = journeys()
        .actors
        .iter()
        .find(|a| a.trainer == Some(trainer))
        .and_then(|a| actor_position(a, minute))
    {
        if map == area && (tx - x).hypot(ty - y) <= 80. {
            return Ok((area, x, y));
        }
    }
    bad("Dekati trainer ini untuk berinteraksi.")
}
pub fn at_bed(db: &Connection, uid: i64) -> ResultGame<()> {
    let p = profile(db, uid)?;
    if p.battle.is_some() || p.league.is_some() {
        return bad("Selesaikan duel atau antrean lebih dulu.");
    }
    let (id, x, y): (usize, f32, f32) = db
        .query_row(
            "SELECT CAST(map_id AS INTEGER),pos_x,pos_y FROM player_saves WHERE user_id=?1",
            [uid],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .map_err(internal_error)?;
    if world()
        .areas
        .get(id)
        .and_then(|a| a.bed)
        .is_some_and(|[cx, cy]| {
            (x + 8. - (cx * 8 + 4) as f32).abs() <= 10.
                && (y + 13. - (cy * 8 + 4) as f32).abs() <= 10.
        })
    {
        Ok(())
    } else {
        bad("Dekati sisi tempat tidur untuk beristirahat.")
    }
}
fn at_counter(db: &Connection, uid: i64, service: &str) -> ResultGame<()> {
    let (id, x, y): (usize, f32, f32) = db
        .query_row(
            "SELECT CAST(map_id AS INTEGER),pos_x,pos_y FROM player_saves WHERE user_id=?1",
            [uid],
            |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
        )
        .map_err(internal_error)?;
    let at_desk = world()
        .areas
        .get(id)
        .filter(|area| area.kind == service)
        .and_then(|area| area.counter)
        .is_some_and(|[col, row]| {
            (x + 8. - (col * 8 + 4) as f32).abs() <= 12.
                && (y + 13. - (row * 8 + 4) as f32).abs() <= 12.
        });
    if at_desk {
        Ok(())
    } else {
        bad("Dekati konter di dalam gedung untuk memakai layanan ini.")
    }
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(default)]
pub struct Profile {
    pub coins: u32,
    pub balls: u32,
    pub potions: u32,
    pub seen: Vec<usize>,
    pub bag: HashMap<String, u32>,
    pub held: HashMap<usize, String>,
    pub owned: Vec<usize>,
    pub team: Vec<usize>,
    pub wins: u32,
    pub aruna: bool,
    pub unlocked: Vec<u8>,
    pub affection: BTreeMap<usize, u8>,
    pub avatar: u8,
    pub titles: Vec<String>,
    pub battle: Option<i64>,
    pub league: Option<i64>,
}
impl Default for Profile {
    fn default() -> Self {
        Self {
            coins: 80,
            balls: 5,
            potions: 3,
            seen: vec![],
            bag: HashMap::new(),
            held: HashMap::new(),
            owned: vec![0, 1],
            team: vec![0, 1],
            wins: 0,
            aruna: false,
            unlocked: vec![0],
            affection: BTreeMap::new(),
            avatar: 0,
            titles: vec![],
            battle: None,
            league: None,
        }
    }
}
impl Profile {
    pub fn quantity(&self, id: &str) -> u32 {
        match id {
            "ball" => self.balls,
            "potion" => self.potions,
            _ => self.bag.get(id).copied().unwrap_or(0),
        }
    }
    fn quantity_mut(&mut self, id: &str) -> &mut u32 {
        match id {
            "ball" => &mut self.balls,
            "potion" => &mut self.potions,
            _ => self.bag.entry(id.to_owned()).or_default(),
        }
    }
    pub fn take_item(&mut self, id: &str) -> ResultGame<()> {
        let count = self.quantity_mut(id);
        *count = count
            .checked_sub(1)
            .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Tas tidak memiliki item ini."))?;
        Ok(())
    }
    fn discover(&mut self, ids: impl IntoIterator<Item = usize>) {
        for id in ids {
            if !self.seen.contains(&id) {
                self.seen.push(id);
            }
        }
    }
}
#[derive(Serialize, Deserialize)]
struct League {
    division: String,
    format: usize,
    code: String,
    entrants: Vec<i64>,
    rounds: Vec<Vec<i64>>,
    champion: Option<i64>,
}
impl League {
    fn capacity(&self) -> usize {
        match self.division.as_str() {
            "elite" => 4,
            "masters" => 8,
            _ => 2,
        }
    }
}
fn parse<T: DeserializeOwned>(s: String) -> ResultGame<T> {
    serde_json::from_str(&s).map_err(internal_error)
}
fn encode<T: Serialize>(s: &T) -> ResultGame<String> {
    serde_json::to_string(s).map_err(internal_error)
}
pub(crate) fn profile(db: &Connection, id: i64) -> ResultGame<Profile> {
    let mut p: Profile = parse(
        db.query_row(
            "SELECT expedition FROM player_saves WHERE user_id=?1",
            [id],
            |r| r.get(0),
        )
        .map_err(internal_error)?,
    )?;
    if p.avatar==15 {p.avatar=0;}
    p.unlocked.retain(|id|*id!=15);
    p.affection.remove(&15);
    if p.aruna && !p.unlocked.contains(&1) {
        p.unlocked.push(1);
    }
    p.discover(p.owned.clone());
    Ok(p)
}
pub(crate) fn save(db: &Connection, id: i64, p: &Profile) -> ResultGame<()> {
    db.execute(
        "UPDATE player_saves SET expedition=?1 WHERE user_id=?2",
        params![encode(p)?, id],
    )
    .map_err(internal_error)?;
    Ok(())
}
pub fn floor_options() -> Vec<(usize, &'static str)> {
    world()
        .areas
        .iter()
        .enumerate()
        .filter(|(_, a)| a.kind == "cave")
        .map(|(i, a)| (i, a.name.as_str()))
        .collect()
}
pub fn affection_menu(db: &Connection, uid: i64) -> ResultGame<Value> {
    let trainers: Vec<_> = world()
        .trainers
        .iter()
        .enumerate()
        .skip(1)
        .map(|(id, (name, _))| (id, name))
        .collect();
    Ok(json!({"choice":7,"trainers":trainers,"levels":profile(db, uid)?.affection}))
}
pub fn field_choice(
    db: &Connection,
    uid: i64,
    choice: u8,
    value: Option<u16>,
    trainer: Option<usize>,
) -> ResultGame<Value> {
    let mut p = profile(db, uid)?;
    if p.battle.is_some() || p.league.is_some() {
        return bad("Selesaikan pertandingan atau antrean lebih dulu.");
    }
    let message = match choice {
        1 => {
            p.owned = (0..arena::dex().len()).collect();
            p.seen = p.owned.clone();
            "Semua Pokémon sudah ada di koleksi.".to_owned()
        }
        2 => {
            p.unlocked = (0..world().trainers.len()).map(|id| id as u8).collect();
            p.aruna = true;
            "Semua karakter sudah tersedia di butik.".to_owned()
        }
        3 => {
            p.coins = p.coins.max(1000);
            "Dompet sudah terisi.".to_owned()
        }
        4 => {
            p.balls = p.balls.max(99);
            p.potions = p.potions.max(99);
            "Tas sudah terisi.".to_owned()
        }
        5 => {
            let time =
                value.ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Pilih jam tujuan."))?;
            let clock = world_time::set_time(db, uid, time)?;
            return Ok(
                json!({"state":view(db,uid)?,"clock":clock,"message":format!("Jam Kaldera diatur ke {:02}:{:02}.",time/60,time%60)}),
            );
        }
        6 => {
            let id = value
                .map(usize::from)
                .filter(|&i| world().areas.get(i).is_some_and(|a| a.kind == "cave"))
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Pilih lantai Gua Prisma."))?;
            let floor = &world().areas[id];
            let [x, y] = floor.spawn.map(|n| (n * 8) as i32);
            db.execute("UPDATE player_saves SET map_id=?1,pos_x=?2,pos_y=?3,updated_at=CURRENT_TIMESTAMP WHERE user_id=?4",params![id,x-4,y-9,uid]).map_err(internal_error)?;
            return Ok(
                json!({"state":view(db,uid)?,"arrival":[id,x-4,y-9],"message":format!("Tiba di {}.",floor.name)}),
            );
        }
        7 => {
            let Some(id) = trainer.filter(|&id| (1..world().trainers.len()).contains(&id)) else {
                return bad("Pilih trainer yang ada di daftar affection.");
            };
            let Some(hearts @ 0..=5) = value else {
                return bad("Pilih jumlah hati dari 0 sampai 5.");
            };
            if hearts == 0 {
                p.affection.remove(&id);
            } else {
                p.affection.insert(id, hearts as u8);
            }
            format!(
                "Affection {} sekarang {hearts} hati.",
                world().trainers[id].0
            )
        }
        8 => {
            for present in gifts() {
                let count = p.quantity_mut(&present.id);
                *count = (*count).max(99);
            }
            format!(
                "Semua {} jenis hadiah sudah tersedia di tas.",
                gifts().len()
            )
        }
        9 => {
            let areas: Vec<usize> = (0..world().areas.len()).collect();
            let mut add = db.prepare("INSERT OR IGNORE INTO atlas_visits(uid,area) VALUES(?1,?2)").map_err(internal_error)?;
            for area in &areas {
                add.execute(params![uid, area]).map_err(internal_error)?;
            }
            return Ok(json!({"state":view(db,uid)?,"visited":areas,"message":"Semua wilayah di peta sudah terbuka."}));
        }
        _ => return bad("Pilihan tidak tersedia."),
    };
    save(db, uid, &p)?;
    Ok(json!({"state":view(db,uid)?,"message":message}))
}
fn name(db: &Connection, id: i64) -> ResultGame<String> {
    db.query_row("SELECT username FROM users WHERE id=?1", [id], |r| r.get(0))
        .map_err(internal_error)
}
fn fight(db: &Connection, id: i64) -> ResultGame<Battle> {
    parse(
        db.query_row("SELECT data FROM battles WHERE id=?1", [id], |r| r.get(0))
            .map_err(internal_error)?,
    )
}
fn league(db: &Connection, id: i64) -> ResultGame<League> {
    parse(
        db.query_row("SELECT data FROM leagues WHERE id=?1", [id], |r| r.get(0))
            .map_err(internal_error)?,
    )
}
fn save_league(db: &Connection, id: i64, l: &League, phase: &str) -> ResultGame<()> {
    db.execute(
        "UPDATE leagues SET data=?1,phase=?2 WHERE id=?3",
        params![encode(l)?, phase, id],
    )
    .map_err(internal_error)?;
    Ok(())
}
fn player_side(db: &Connection, uid: i64, format: usize) -> ResultGame<Side> {
    let p = profile(db, uid)?;
    Ok(Side {
        uid,
        name: name(db, uid)?,
        orders: None,
        team: p
            .team
            .into_iter()
            .take(format)
            .map(Unit::try_new)
            .collect::<ResultGame<Vec<_>>>()?,
    })
}
fn start(
    db: &Connection,
    kind: &str,
    sides: [Side; 2],
    league_id: Option<i64>,
    area: usize,
) -> ResultGame<i64> {
    let mut b = Battle::new(kind, sides, league_id, area);
    let mut game =
        crate::simulation::Match::new(b.sides[0].team.len(), kind == "wild", kind != "pvp");
    if kind == "wild" {
        let ps = profiles(db, &b)?;
        b.events = game.start(kind, &b.sides, &ps)?;
    }
    b.modern = Some(game);
    db.execute("INSERT INTO battles(data) VALUES (?1)", [encode(&b)?])
        .map_err(internal_error)?;
    let battle_id = db.last_insert_rowid();
    for uid in b.sides.iter().map(|s| s.uid).filter(|i| *i > 0) {
        let mut p = profile(db, uid)?;
        if kind == "wild" {
            p.discover(b.sides[1].team.iter().map(|u| u.species));
        }
        p.battle = Some(battle_id);
        save(db, uid, &p)?;
    }
    Ok(battle_id)
}
fn round(db: &Connection, id: i64, l: &mut League, players: &[i64]) -> ResultGame<()> {
    let mut matches = Vec::new();
    for pair in players.chunks_exact(2) {
        matches.push(start(
            db,
            "pvp",
            [
                player_side(db, pair[0], l.format)?,
                player_side(db, pair[1], l.format)?,
            ],
            Some(id),
            17, // All league rounds take place in Balai Liga.
        )?);
    }
    l.rounds.push(matches);
    save_league(db, id, l, "playing")
}
fn advance(db: &Connection, id: i64) -> ResultGame<()> {
    let mut l = league(db, id)?;
    // Ronda terakhir bisa saja belum dibuat (mis. undian liga yang terputus);
    // itu bukan alasan untuk panic.
    let Some(current) = l.rounds.last().cloned() else {
        return bad("Ronde liga ini belum dimulai.");
    };
    let mut winners = Vec::new();
    for &bid in &current {
        let b = fight(db, bid)?;
        let Some(w) = b.winner else { return Ok(()) };
        let Some(side) = b.sides.get(w) else {
            return Err(api_error(
                StatusCode::BAD_GATEWAY,
                "Data duel liga tidak konsisten.",
            ));
        };
        winners.push(side.uid);
    }
    if winners.len() > 1 {
        return round(db, id, &mut l, &winners);
    }
    let Some(champ) = winners.first().copied() else {
        return bad("Tidak ada peserta yang lolos dari ronde ini.");
    };
    l.champion = Some(champ);
    if l.division != "duel" {
        let mut p = profile(db, champ)?;
        p.coins += 50 * l.capacity() as u32;
        p.titles.push(l.division.clone());
        save(db, champ, &p)?;
    }
    save_league(db, id, &l, "done")
}
fn settle(db: &Connection, id: i64, b: &Battle, mut players: [Profile; 2]) -> ResultGame<()> {
    db.execute(
        "UPDATE battles SET data=?1 WHERE id=?2",
        params![encode(b)?, id],
    )
    .map_err(internal_error)?;
    if let Some(w) = b.winner {
        if b.sides[w].uid > 0 && b.reason != "caught" && b.reason != "escaped" {
            players[w].wins += 1;
            players[w].coins += match b.kind.as_str() {
                "wild" => 20,
                "trainer" => 45,
                _ => 60,
            };
            if b.kind == "trainer" {
                if let Some(id) = world()
                    .trainers
                    .iter()
                    .position(|(name, _)| *name == b.sides[1].name)
                {
                    if !players[w].unlocked.contains(&(id as u8)) {
                        players[w].unlocked.push(id as u8);
                    }
                    players[w].aruna |= id == 1;
                }
            }
        }
    }
    for (s, p) in b.sides.iter().zip(players.iter()) {
        if s.uid > 0 {
            save(db, s.uid, p)?;
        }
    }
    if let (Some(_), Some(lid)) = (b.winner, b.league) {
        advance(db, lid)?;
    }
    Ok(())
}
fn profiles(db: &Connection, b: &Battle) -> ResultGame<[Profile; 2]> {
    Ok([
        profile(db, b.sides[0].uid)?,
        if b.sides[1].uid > 0 {
            profile(db, b.sides[1].uid)?
        } else {
            Profile::default()
        },
    ])
}
fn finish_turn(
    db: &Connection,
    uid: i64,
    p: &Profile,
    id: i64,
    turn: u32,
    orders: Option<Vec<serde_json::Value>>,
) -> ResultGame<()> {
    if p.battle != Some(id) {
        return bad("Duel ini sudah berakhir.");
    }
    let mut b = fight(db, id)?;
    if b.turn != turn || b.winner.is_some() || b.reason == "draw" {
        return bad("Giliran sudah berubah.");
    }
    let side = usize::from(b.sides[1].uid == uid);
    let mut ps = profiles(db, &b)?;
    if let Some(commands) = orders {
        if let Some(mut game) = b.modern.take() {
            let orders = serde_json::from_value(Value::Array(commands))
                .map_err(|_| api_error(StatusCode::BAD_REQUEST, "Perintah battle tidak valid."))?;
            game.submit(side, orders, &ps[side], &b.kind)?;
            if b.kind != "pvp" || game.orders.iter().all(Option::is_some) {
                game.step(&mut ps, &mut b)?;
            }
            b.modern = Some(game);
        } else {
            let orders: Vec<Order> = serde_json::from_value(Value::Array(commands))
                .map_err(|_| api_error(StatusCode::BAD_REQUEST, "Perintah tidak tersedia."))?;
            b.submit(side, orders, &ps[side])?;
            if b.kind != "pvp" {
                b.cpu();
            }
            if b.sides.iter().all(|s| s.orders.is_some()) {
                b.resolve(&mut ps);
            }
        }
    } else {
        b.winner = Some(1 - side);
        b.reason = "forfeit".into();
        b.events.clear();
    }
    settle(db, id, &b, ps)
}
fn join(
    db: &Connection,
    uid: i64,
    p: &mut Profile,
    division: String,
    format: usize,
    code: Option<String>,
) -> ResultGame<()> {
    if !matches!(division.as_str(), "duel" | "gym" | "elite" | "masters") {
        return bad("Divisi tidak tersedia.");
    }
    let found = if let Some(code) = code {
        let id = db
            .query_row(
                "SELECT id FROM leagues WHERE invite=?1 AND phase='open' AND division='duel'",
                [code.trim().to_uppercase()],
                |r| r.get(0),
            )
            .optional()
            .map_err(internal_error)?;
        if id.is_none() {
            return bad("Kode duel tidak ditemukan atau sudah digunakan.");
        }
        id
    } else if division != "duel" {
        db.query_row("SELECT id FROM leagues WHERE division=?1 AND format=?2 AND phase='open' ORDER BY id LIMIT 1",params![division,format],|r|r.get(0)).optional().map_err(internal_error)?
    } else {
        None
    };
    let (id, mut l) = if let Some(id) = found {
        (id, league(db, id)?)
    } else {
        let code = format!("{:08X}", OsRng.next_u32());
        let l = League {
            division: division.clone(),
            format,
            code: code.clone(),
            entrants: vec![],
            rounds: vec![],
            champion: None,
        };
        db.execute(
            "INSERT INTO leagues(division,format,invite,data) VALUES (?1,?2,?3,?4)",
            params![division, format, code, encode(&l)?],
        )
        .map_err(internal_error)?;
        (db.last_insert_rowid(), l)
    };
    l.entrants.push(uid);
    p.league = Some(id);
    save(db, uid, p)?;
    if l.entrants.len() == l.capacity() {
        let entrants = l.entrants.clone();
        round(db, id, &mut l, &entrants)
    } else {
        save_league(db, id, &l, "open")
    }
}
/// Wilayah tanpa Pokémon menghasilkan pool kosong; itu jawaban 400, bukan modulo nol.
fn encounter_team(pool: &[usize], offset: usize, format: usize) -> ResultGame<Vec<Unit>> {
    if pool.is_empty() {
        return bad("Belum ada Pokémon yang bisa ditemukan di wilayah ini.");
    }
    let mut team = Vec::with_capacity(format);
    for i in 0..format {
        let index = offset.wrapping_add(i) % pool.len();
        let species = *pool.get(index).ok_or_else(|| {
            api_error(StatusCode::INTERNAL_SERVER_ERROR, "Pool Pokémon tidak konsisten.")
        })?;
        team.push(Unit::try_new(species)?);
    }
    Ok(team)
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Command {
    Lead {
        id: i64,
        members: Vec<usize>,
    },
    Hold {
        species: usize,
        item: Option<String>,
    },
    Equip {
        avatar: u8,
    },
    Team {
        members: Vec<usize>,
    },
    Buy {
        item: String,
    },
    BuyGift {
        item: String,
    },
    TalkTo {
        trainer: usize,
    },
    GiveGift {
        trainer: usize,
        item: String,
    },
    Encounter {
        kind: String,
        format: usize,
        #[serde(default)]
        npc: usize,
        trainer: Option<usize>,
    },
    Join {
        division: String,
        format: usize,
        code: Option<String>,
    },
    Leave,
    Turn {
        id: i64,
        turn: u32,
        orders: Vec<Value>,
    },
    Forfeit {
        id: i64,
        turn: u32,
    },
    Continue,
}
fn apply(db: &Connection, uid: i64, cmd: Command) -> ResultGame<()> {
    let mut p = profile(db, uid)?;
    match cmd {
        Command::Lead { id, members } => {
            if p.battle != Some(id) {
                return bad("Duel ini tidak aktif.");
            }
            let mut b = fight(db, id)?;
            if b.winner.is_some() {
                return bad("Duel sudah selesai.");
            }
            let side = usize::from(b.sides[1].uid == uid);
            let Some(mut game) = b.modern.take() else {
                return bad("Duel sudah dimulai.");
            };
            if game.state.is_some() || game.ready[side] {
                return bad("Pilihan pembuka sudah terkunci.");
            }
            if members.len() != game.size
                || members.iter().any(|i| !p.owned.contains(i))
                || members.windows(2).any(|m| m[0] == m[1])
            {
                return bad("Pilih partner pembuka yang berbeda dari koleksi.");
            }
            b.sides[side].team = members
                .into_iter()
                .map(Unit::try_new)
                .collect::<ResultGame<Vec<_>>>()?;
            game.ready[side] = true;
            let mut ps = profiles(db, &b)?;
            if game.ready.iter().all(|v| *v) {
                b.events = game.start(&b.kind, &b.sides, &ps)?;
                b.reason.clear();
                b.deadline = arena::now() + 180;
                for (s, prof) in ps.iter_mut().enumerate() {
                    prof.discover(b.sides[1 - s].team.iter().map(|u| u.species));
                }
            }
            b.modern = Some(game);
            return settle(db, id, &b, ps);
        }
        Command::Turn { id, turn, orders } => {
            return finish_turn(db, uid, &p, id, turn, Some(orders))
        }
        Command::Forfeit { id, turn } => return finish_turn(db, uid, &p, id, turn, None),
        Command::Continue => {
            if let Some(id) = p.battle {
                let b = fight(db, id)?;
                if b.winner.is_none() && b.reason != "draw" {
                    return bad("Duel masih berlangsung.");
                }
                if let Some(lid) = p.league {
                    if b.winner.is_none_or(|w| b.sides[w].uid != uid)
                        || league(db, lid)?.champion.is_some()
                    {
                        p.league = None;
                    }
                }
                p.battle = None;
            }
        }
        Command::Leave => {
            let Some(id) = p.league else {
                return bad("Kamu belum terdaftar.");
            };
            let mut l = league(db, id)?;
            if !l.rounds.is_empty() {
                return bad("Kompetisi sudah dimulai.");
            }
            l.entrants.retain(|&i| i != uid);
            p.league = None;
            save_league(
                db,
                id,
                &l,
                if l.entrants.is_empty() {
                    "closed"
                } else {
                    "open"
                },
            )?;
        }
        _ if p.battle.is_some() || p.league.is_some() => {
            return bad("Selesaikan duel atau keluar dari antrean dulu.")
        }
        Command::Team { members } => {
            if members.len() != 2
                || members[0] == members[1]
                || !members.iter().all(|i| p.owned.contains(i))
            {
                return bad("Pilih dua Pokémon berbeda dari koleksi.");
            }
            p.team = members;
        }
        Command::Hold {
            species,
            item: next,
        } => {
            if !p.owned.contains(&species) {
                return bad("Pokémon belum dimiliki.");
            }
            let build = builds()
                .get(species)
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Bentuk ini belum terdaftar."))?;
            if let Some(locked) = &build.required_item {
                return bad(&format!("Bentuk ini memakai {locked}."));
            }
            if p.held.get(&species) == next.as_ref() {
                return Ok(());
            }
            if let Some(id) = &next {
                if !item(id).is_some_and(|i| i.kind == "held") {
                    return bad("Item tidak dapat dipegang.");
                }
                p.take_item(id)?;
            }
            if let Some(previous) = p.held.remove(&species) {
                *p.quantity_mut(&previous) += 1;
            }
            if let Some(id) = next {
                p.held.insert(species, id);
            }
        }
        Command::Equip { avatar } => {
            at_counter(db, uid, "boutique")?;
            if usize::from(avatar) >= world().trainers.len() || !p.unlocked.contains(&avatar) {
                return bad("Menangkan duel melawan trainer ini untuk membuka karakternya.");
            }
            p.avatar = avatar;
        }
        Command::BuyGift { item } => {
            at_counter(db, uid, "giftshop")?;
            let present = gift(&item)?;
            p.coins = p
                .coins
                .checked_sub(present.price)
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Koin belum cukup."))?;
            let quantity = p.quantity_mut(&item);
            *quantity = quantity
                .checked_add(1)
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Tas hadiah sudah penuh."))?;
        }
        Command::TalkTo { trainer } => {
            let (area, x, y) = trainer_in_reach(db, uid, trainer, false)?;
            db.execute("INSERT OR REPLACE INTO trainer_conversations VALUES(?1,?2,?3,?4,?5,unixepoch()+300)",params![uid,trainer,area,x,y]).map_err(internal_error)?;
            return Ok(());
        }
        Command::GiveGift { trainer, item } => {
            let present = gift(&item)?;
            trainer_in_reach(db, uid, trainer, true)?;
            let current = *p.affection.get(&trainer).unwrap_or(&0);
            if current >= 5 {
                return bad("Affection sudah penuh. Hadiah masih ada di tas.");
            }
            p.take_item(&item)?;
            p.affection.insert(
                trainer,
                (current + if present.trainer == trainer { 2 } else { 1 }).min(5),
            );
        }
        Command::Buy { item: id } => {
            at_counter(db, uid, "shop")?;
            let price = item(&id)
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Item tidak tersedia."))?
                .price;
            if p.coins < price {
                return bad("Koin belum cukup.");
            }
            p.coins -= price;
            *p.quantity_mut(&id) += 1;
        }
        Command::Encounter {
            kind,
            format,
            npc,
            trainer,
        } => {
            if !(1..=2).contains(&format) || !matches!(kind.as_str(), "wild" | "trainer") {
                return bad("Format duel tidak tersedia.");
            }
            let (area, x, y): (usize, f64, f64) = db
                .query_row(
                    "SELECT CAST(map_id AS INTEGER),pos_x,pos_y FROM player_saves WHERE user_id=?1",
                    [uid],
                    |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
                )
                .map_err(internal_error)?;
            let place = world()
                .areas
                .get(area)
                .ok_or_else(|| api_error(StatusCode::BAD_REQUEST, "Lokasi tidak dikenal."))?;
            if kind == "wild" && !in_habitat(area, x, y) {
                return bad("Masuki rumput tinggi atau medan liar untuk mencari Pokémon.");
            }
            let mut trainer_team = [0; 2];
            let mut opponent = "Pokémon liar";
            let pool: &[usize] = if kind == "wild" {
                &wild_pools()[area]
            } else {
                let id = match trainer {
                    Some(id) => id,
                    None => {
                        let at = world_time::Clock::sample(db, uid)?.fractional_minute();
                        journeys()
                            .actors
                            .iter()
                            .filter(|a| {
                                a.trainer.is_some()
                                    && actor_position(a, at).is_some_and(|pos| pos.0 == area)
                            })
                            .nth(npc)
                            .and_then(|a| a.trainer)
                            .ok_or_else(|| {
                                api_error(StatusCode::BAD_REQUEST, "Trainer sudah berangkat.")
                            })?
                    }
                };
                trainer_in_reach(db, uid, id, true)?;
                let (name, partner) = &world().trainers[id];
                opponent = name;
                trainer_team[0] = *partner;
                trainer_team[1] = place
                    .habitat
                    .iter()
                    .copied()
                    .find(|i| i != partner)
                    .unwrap_or((partner + 1) % arena::dex().len());
                &trainer_team
            };
            let offset = if kind == "wild" {
                arena::roll(pool.len() as u32) as usize
            } else {
                0
            };
            let team = encounter_team(pool, offset, format)?;
            let cpu = Side {
                uid: 0,
                name: opponent.into(),
                team,
                orders: None,
            };
            start(db, &kind, [player_side(db, uid, format)?, cpu], None, area)?;
            return Ok(());
        }
        Command::Join {
            division,
            format,
            code,
        } => {
            if !(1..=2).contains(&format) {
                return bad("Format duel tidak tersedia.");
            }
            at_counter(db, uid, "hall")?;
            return join(db, uid, &mut p, division, format, code);
        }
    }
    save(db, uid, &p)
}

fn view(db: &Connection, uid: i64) -> ResultGame<Value> {
    let p = profile(db, uid)?;
    let mut data = json!({"profile":p});
    if let Some(id) = p.league {
        let l = league(db, id)?;
        let names = l
            .entrants
            .iter()
            .map(|i| name(db, *i))
            .collect::<ResultGame<Vec<_>>>()?;
        let mut bracket = Vec::new();
        for round in &l.rounds {
            let mut games = Vec::new();
            for &fid in round {
                let b = fight(db, fid)?;
                games.push(json!({"players":[b.sides[0].name,b.sides[1].name],"winner":b.winner}));
            }
            bracket.push(games);
        }
        data["league"] = json!({"division":l.division,"code":l.code,"players":names,"rounds":bracket,"capacity":l.capacity(),"format":l.format,"champion":l.champion.map(|i|name(db,i)).transpose()?});
    }
    if let Some(id) = p.battle {
        let b = fight(db, id)?;
        let s = usize::from(b.sides[1].uid == uid);
        let mut looks = [Value::Null,Value::Null];
        let mut labels = [b.sides[0].name.clone(),b.sides[1].name.clone()];
        let mut avatars = [None; 2];
        for (index, side) in b.sides.iter().enumerate() {
            avatars[index] = if side.uid > 0 {
                let passport=voyage::read(db,side.uid)?;
                let avatar=profile(db,side.uid)?.avatar;
                if avatar==0 {looks[index]=passport["look"].clone();}
                if b.kind!="pvp" {labels[index]=passport["nickname"].as_str().unwrap_or(&side.name).into();}
                Some(avatar)
            } else if b.kind == "trainer" {
                world()
                    .trainers
                    .iter()
                    .position(|(name, _)| name == &side.name)
                    .map(|n| n as u8)
            } else {
                None
            };
        }
        data["battle"] = json!({"id":id,"kind":b.kind,"area":b.area,"turn":b.turn,"side":s,"waiting":b.sides[s].orders.is_some(),
            "names":labels,"looks":looks,"teams":[b.sides[0].team,b.sides[1].team],"avatars":avatars,
            "winner":b.winner,"reason":b.reason,"events":b.events,"deadline":b.deadline});
        if b.modern.is_none() {
            data["battle"]["legacy"] = json!(arena::legacy_dex());
        }
        if let Some(mut game) = b.modern {
            let v = &mut data["battle"];
            v["modern"] = json!(true);
            v["format"] = json!(game.size);
            v["preview"] = json!(game.state.is_none());
            v["waiting"] = json!(if game.state.is_none() {
                game.ready[s]
            } else {
                game.orders[s].is_some()
            });
            // The other player's chosen leads remain hidden until both players lock in.
            if game.state.is_none() {
                v["teams"] = json!([[], []]);
            } else {
                for u in &mut game.teams[1 - s] {
                    if let Some(fields) = u.as_object_mut() {
                        fields.retain(|k, _| {
                            matches!(
                                k.as_str(),
                                "species" | "hp" | "maxhp" | "status" | "form" | "types"
                            )
                        });
                    }
                }
                v["teams"] = json!(game.teams);
            }
        }
    }
    Ok(data)
}

fn expire(db: &Connection, id: i64) -> ResultGame<()> {
    let mut b = fight(db, id)?;
    if b.kind == "pvp" && b.winner.is_none() && arena::now() > b.deadline {
        // Jika keduanya diam, pemain unggulan awal memenangi tie-break.
        let second_ready = b.modern.as_ref().map_or(b.sides[1].orders.is_some(), |g| {
            if g.state.is_none() {
                g.ready[1]
            } else {
                g.orders[1].is_some()
            }
        });
        b.winner = Some(usize::from(second_ready));
        b.reason = "timeout".into();
        b.events.clear();
        let ps = profiles(db, &b)?;
        settle(db, id, &b, ps)?;
    }
    Ok(())
}
pub async fn status(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
) -> ResultGame<Json<Value>> {
    let uid = current_user(&state, &headers)?;
    let mut conn = lock(&state.db)?;
    let tx = conn.transaction().map_err(internal_error)?;
    let p = profile(&tx, uid)?;
    // Status dari peserta lain juga membuka ronde berikutnya setelah lawannya terputus.
    if let Some(id) = p.league {
        let l = league(&tx, id)?;
        if l.champion.is_none() {
            if let Some(round) = l.rounds.last() {
                for bid in round {
                    expire(&tx, *bid)?;
                }
            }
        }
    }
    let result = view(&tx, uid)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}
pub async fn command(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(cmd): Json<Command>,
) -> ResultGame<Json<Value>> {
    let uid = current_user(&state, &headers)?;
    let mut conn = lock(&state.db)?;
    let tx = conn.transaction().map_err(internal_error)?;
    if let Some(id) = profile(&tx, uid)?.battle {
        expire(&tx, id)?;
    }
    tx.commit().map_err(internal_error)?;
    let tx = conn.transaction().map_err(internal_error)?;
    apply(&tx, uid, cmd)?;
    let result = view(&tx, uid)?;
    tx.commit().map_err(internal_error)?;
    Ok(Json(result))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn every_collectible_lives_in_encounter_terrain() {
        let mut found = vec![false; arena::dex().len()];
        for (area, species) in wild_pools().iter().enumerate() {
            if !habitat_map()[area].iter().any(|row| !row.is_empty()) {
                continue;
            }
            for &id in species {
                found[id] = true;
            }
        }
        assert!(found.iter().all(|v| *v));
        assert!(!in_habitat(17, 32., 32.));
        assert!(!in_habitat(0, 268., 255.));
        assert!(in_habitat(2, 116., 47.));
    }
    #[test]
    fn affection_changes_only_the_selected_trainer_on_the_current_save() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        crate::migration_02(&db).unwrap();
        for uid in [1, 2] {
            db.execute(
                "INSERT INTO users(id,username,password_hash) VALUES(?1,?1,'')",
                [uid],
            )
            .unwrap();
            db.execute(
                "INSERT INTO player_saves(user_id,expedition) VALUES(?1,'{\"coins\":77}')",
                [uid],
            )
            .unwrap();
        }
        assert!(profile(&db, 1).ok().unwrap().affection.is_empty());
        for (id, hearts) in [(1, 2), (13, 5), (13, 3)] {
            assert!(field_choice(&db, 1, 7, Some(hearts), Some(id)).is_ok());
        }
        for (id, hearts) in [(0, 5), (world().trainers.len(), 3), (13, 6)] {
            assert!(field_choice(&db, 1, 7, Some(hearts), Some(id)).is_err());
        }
        let p = profile(&db, 1).ok().unwrap();
        assert_eq!(p.affection, BTreeMap::from([(1, 2), (13, 3)]));
        assert_eq!(p.coins, 77);
        assert!(profile(&db, 2).ok().unwrap().affection.is_empty());
        assert!(field_choice(&db, 1, 7, Some(0), Some(13)).is_ok());
        assert_eq!(
            profile(&db, 1).ok().unwrap().affection,
            BTreeMap::from([(1, 2)])
        );
    }
    #[test]
    fn all_gifts_refills_only_the_current_bag_without_reducing_existing_stock() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        crate::migration_02(&db).unwrap();
        for uid in [1, 2] {
            db.execute(
                "INSERT INTO users(id,username,password_hash) VALUES(?1,?1,'')",
                [uid],
            )
            .unwrap();
            db.execute("INSERT INTO player_saves(user_id) VALUES(?1)", [uid])
                .unwrap();
        }
        let mut before = profile(&db, 1).ok().unwrap();
        before.bag.insert(gifts()[0].id.clone(), 120);
        before.bag.insert("ether".into(), 3);
        before.affection.insert(13, 2);
        assert!(save(&db, 1, &before).is_ok());
        for _ in 0..2 {
            assert!(field_choice(&db, 1, 8, None, None).is_ok());
            let after = profile(&db, 1).ok().unwrap();
            for present in gifts() {
                assert_eq!(
                    after.quantity(&present.id),
                    before.quantity(&present.id).max(99)
                );
            }
            assert_eq!(after.quantity("ether"), 3);
            assert_eq!(after.coins, before.coins);
            assert_eq!(after.affection, before.affection);
        }
        assert!(profile(&db, 2).ok().unwrap().bag.is_empty());
    }
    #[test]
    fn old_sightings_are_personal_and_do_not_replace_ownership() {
        let db = Connection::open_in_memory().unwrap();
        db.execute_batch(include_str!("../../migrations/01_init.sql"))
            .unwrap();
        crate::migration_02(&db).unwrap();
        for id in [1, 2, 3] {
            db.execute(
                "INSERT INTO users(id,username,password_hash) VALUES(?1,?1,'')",
                [id],
            )
            .unwrap();
            db.execute("INSERT INTO player_saves(user_id,expedition) VALUES(?1,'{\"owned\":[0,1],\"coins\":77}')",[id]).unwrap();
        }
        for (uid, opponent) in [(1, 3), (1, 5), (2, 6)] {
            let entry = json!({"sides":[{"uid":uid,"team":[{"species":1}]},{"uid":0,"team":[{"species":opponent}]}]});
            db.execute("INSERT INTO battles(data) VALUES(?1)", [entry.to_string()])
                .unwrap();
        }
        db.execute_batch(include_str!("../../migrations/03_seen.sql"))
            .unwrap();
        for (id, expected) in [(1, vec![0, 1, 3, 5]), (2, vec![0, 1, 6]), (3, vec![0, 1])] {
            let mut p = profile(&db, id).ok().unwrap();
            p.seen.sort();
            assert_eq!(p.seen, expected);
            assert_eq!(p.owned, [0, 1]);
            assert_eq!(p.coins, 77);
        }
    }
    #[test]
    fn encounter_pool_and_roster_guards_report_errors_instead_of_panicking() {
        // Pool kosong dulu membagi nol pada `(offset + i) % pool.len()`.
        assert!(encounter_team(&[], 0, 1).is_err());
        // Spesies di luar roster dulu mengindeks `dex()` mentah-mentah.
        assert!(Unit::try_new(arena::dex().len()).is_err());
        assert!(encounter_team(&[arena::dex().len()], 0, 1).is_err());
        let team = encounter_team(&[3, 5], 1, 2).ok().unwrap();
        assert_eq!(team.iter().map(|u| u.species).collect::<Vec<_>>(), [5, 3]);
        assert!(team.iter().all(|u| u.hp > 0 && u.energy == 2));
    }
}
