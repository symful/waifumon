use super::*;
use crate::expedition::{bad, Profile, ResultGame};
use std::sync::OnceLock;

#[derive(Deserialize, Serialize)]
pub struct Species {
    pub name: String,
    pub element: String,
    pub skill: String,
    pub hp: i32,
    pub speed: i32,
    pub strong: String,
    #[serde(default, rename = "captureRate")]
    pub capture_rate: u32,
    #[serde(default)]
    pub types: Vec<String>,
}
pub fn dex() -> &'static [Species] {
    static DEX: OnceLock<Vec<Species>> = OnceLock::new();
    DEX.get_or_init(|| {
        serde_json::from_str(include_str!("../../public/roster.json")).expect("Katalog Pokémon")
    })
}
pub fn legacy_dex() -> &'static [Species] {
    static DEX: OnceLock<Vec<Species>> = OnceLock::new();
    DEX.get_or_init(|| {
        serde_json::from_str(include_str!("legacy-roster.json")).expect("Katalog duel tersimpan")
    })
}
pub fn roll(max: u32) -> u32 {
    OsRng.next_u32() % max
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Unit {
    pub species: usize,
    pub hp: i32,
    pub energy: u8,
}
impl Unit {
    pub fn new(species: usize) -> Self {
        Self {
            species,
            hp: dex()[species].hp,
            energy: 2,
        }
    }
}
#[derive(Serialize, Deserialize, Clone, Copy, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Move {
    Attack,
    Skill,
    Potion,
    Ball,
    Run,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Order {
    pub actor: usize,
    pub action: Move,
    pub target: usize,
}
#[derive(Serialize, Deserialize)]
pub struct Side {
    pub uid: i64,
    pub name: String,
    pub team: Vec<Unit>,
    pub orders: Option<Vec<Order>>,
}
#[derive(Serialize, Deserialize)]
pub struct Event {
    pub side: usize,
    pub actor: usize,
    pub target_side: usize,
    pub target: usize,
    pub effect: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub audio: Option<String>,
    pub text: String,
}
#[derive(Serialize, Deserialize)]
pub struct Battle {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub modern: Option<crate::simulation::Match>,
    pub kind: String,
    #[serde(default)]
    pub area: Option<usize>,
    pub sides: [Side; 2],
    pub turn: u32,
    pub winner: Option<usize>,
    pub reason: String,
    pub events: Vec<Event>,
    pub league: Option<i64>,
    pub deadline: u64,
}
pub fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs()
}
impl Battle {
    pub fn new(kind: &str, sides: [Side; 2], league: Option<i64>, area: usize) -> Self {
        Self {
            modern: None,
            kind: kind.into(),
            area: Some(area),
            sides,
            turn: 1,
            winner: None,
            reason: String::new(),
            events: vec![],
            league,
            deadline: now() + 180,
        }
    }
    pub fn submit(&mut self, side: usize, orders: Vec<Order>, p: &Profile) -> ResultGame<()> {
        let own = &self.sides[side];
        let enemy = &self.sides[1 - side];
        if own.orders.is_some() {
            return bad("Perintahmu sudah diterima.");
        }
        let alive = own.team.iter().filter(|u| u.hp > 0).count();
        if orders.len() != alive {
            return bad("Pilih aksi setiap Pokémon yang masih bertarung.");
        }
        let (mut seen, mut potions, mut balls) = (vec![false; own.team.len()], 0, 0);
        for o in &orders {
            if o.actor >= seen.len() || seen[o.actor] || own.team[o.actor].hp <= 0 {
                return bad("Pokémon penyerang tidak tersedia.");
            }
            seen[o.actor] = true;
            let target = if o.action == Move::Potion { own } else { enemy };
            if !target.team.get(o.target).is_some_and(|u| u.hp > 0) {
                return bad("Target tidak tersedia.");
            }
            match o.action {
                Move::Potion => potions += 1,
                Move::Ball if self.kind == "wild" => balls += 1,
                Move::Ball => return bad("Poké Ball hanya untuk Pokémon liar."),
                Move::Run if self.kind != "wild" => {
                    return bad("Gunakan menyerah untuk mengakhiri duel trainer.")
                }
                Move::Skill if own.team[o.actor].energy == 0 => {
                    return bad("Gunakan serangan biasa untuk memulihkan energi.")
                }
                _ => (),
            }
        }
        if potions > p.potions || balls > p.balls {
            return bad("Persediaan item kurang.");
        }
        self.sides[side].orders = Some(orders);
        Ok(())
    }
}
