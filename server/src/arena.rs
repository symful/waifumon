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
    // `% 0` panic; kalau tidak ada batas, tidak ada undian yang bisa dihasilkan.
    if max == 0 {
        return 0;
    }
    OsRng.next_u32() % max
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Unit {
    pub species: usize,
    pub hp: i32,
    pub energy: u8,
}
impl Unit {
    /// `species` bisa datang dari simpanan pemain, perintah klien, atau simulator,
    /// jadi katalog dicek lebih dulu alih-alih mengindeks `dex()` mentah-mentah.
    pub fn try_new(species: usize) -> ResultGame<Self> {
        let entry = dex().get(species).ok_or_else(|| {
            api_error(StatusCode::BAD_REQUEST, "Pokémon ini tidak ada di katalog.")
        })?;
        Ok(Self {
            species,
            hp: entry.hp,
            energy: 2,
        })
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
    pub fn cpu(&mut self) {
        let targets: Vec<_> = self.sides[0]
            .team
            .iter()
            .enumerate()
            .filter(|(_, u)| u.hp > 0)
            .map(|(i, _)| i)
            .collect();
        self.sides[1].orders = Some(
            self.sides[1]
                .team
                .iter()
                .enumerate()
                .filter(|(_, u)| u.hp > 0)
                .map(|(i, u)| Order {
                    actor: i,
                    target: targets[roll(targets.len() as u32) as usize],
                    action: if u.energy > 0 && roll(2) == 1 {
                        Move::Skill
                    } else {
                        Move::Attack
                    },
                })
                .collect(),
        );
    }
    pub fn resolve(&mut self, profiles: &mut [Profile; 2]) {
        let mut sequence = Vec::new();
        for (side, team) in self.sides.iter_mut().enumerate() {
            for o in team.orders.take().unwrap_or_default() {
                let priority = match o.action {
                    Move::Run => 300,
                    Move::Potion | Move::Ball => 200,
                    _ => 0,
                };
                let speed = legacy_dex()[team.team[o.actor].species].speed;
                sequence.push((priority + speed, roll(10000), side, o));
            }
        }
        sequence.sort_by_key(|(speed, tie, _, _)| std::cmp::Reverse((*speed, *tie)));
        self.events.clear();
        for (_, _, s, o) in sequence {
            if self.winner.is_some() || self.sides[s].team[o.actor].hp <= 0 {
                continue;
            }
            let t = if o.action == Move::Potion { s } else { 1 - s };
            let target = if self.sides[t].team[o.target].hp > 0 {
                o.target
            } else if let Some(i) = self.sides[t].team.iter().position(|u| u.hp > 0) {
                i
            } else {
                continue;
            };
            let a = &legacy_dex()[self.sides[s].team[o.actor].species];
            let b = &legacy_dex()[self.sides[t].team[target].species];
            let (effect, text) = match o.action {
                Move::Run => {
                    if roll(100) < 80 {
                        self.winner = Some(1 - s);
                        self.reason = "escaped".into();
                        ("run", "Berhasil kabur.".into())
                    } else {
                        ("run", "Jalan keluar tertutup!".into())
                    }
                }
                Move::Potion => {
                    profiles[s].potions -= 1;
                    let u = &mut self.sides[t].team[target];
                    let heal = (b.hp - u.hp).min(42);
                    u.hp += heal;
                    ("heal", format!("{} pulih {} HP.", b.name, heal))
                }
                Move::Ball => {
                    profiles[s].balls -= 1;
                    let hp = self.sides[t].team[target].hp;
                    if hp * 3 <= b.hp || roll(100) < (30 + 50 * (b.hp - hp) / b.hp) as u32 {
                        let id = self.sides[t].team[target].species;
                        if !profiles[s].owned.contains(&id) {
                            profiles[s].owned.push(id);
                        }
                        self.winner = Some(s);
                        self.reason = "caught".into();
                        ("ball", format!("{} tertangkap!", b.name))
                    } else {
                        ("ball", format!("{} keluar dari Poké Ball.", b.name))
                    }
                }
                Move::Skill | Move::Attack => {
                    let u = &mut self.sides[s].team[o.actor];
                    let (power, label, fx) = if o.action == Move::Skill {
                        u.energy -= 1;
                        (
                            if a.strong == b.element { 46 } else { 32 },
                            a.skill.as_str(),
                            a.skill.as_str(),
                        )
                    } else {
                        u.energy = (u.energy + 1).min(2);
                        (21, "Serang", "hit")
                    };
                    let damage = power + roll(5) as i32;
                    let enemy = &mut self.sides[t].team[target];
                    enemy.hp = (enemy.hp - damage).max(0);
                    (
                        fx,
                        format!("{} → {} · {} (−{} HP)", a.name, b.name, label, damage),
                    )
                }
            };
            self.events.push(Event {
                side: s,
                actor: o.actor,
                target_side: t,
                target,
                effect: effect.into(),
                audio: None,
                text,
            });
            if self.sides[1 - s].team.iter().all(|u| u.hp == 0) {
                self.winner = Some(s);
                self.reason = "win".into();
            }
        }
        self.turn += 1;
        self.deadline = now() + 180;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn roll_handles_an_empty_ceiling() {
        assert_eq!(roll(0), 0);
        for _ in 0..512 {
            assert!(roll(7) < 7);
        }
    }
    #[test]
    fn unit_rejects_species_outside_the_roster() {
        assert!(Unit::try_new(dex().len()).is_err());
        assert!(Unit::try_new(usize::MAX).is_err());
        let unit = Unit::try_new(0).ok().unwrap();
        assert_eq!(unit.species, 0);
        assert_eq!(unit.hp, dex()[0].hp);
        assert_eq!(unit.energy, 2);
    }
}
