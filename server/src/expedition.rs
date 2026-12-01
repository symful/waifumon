use super::*;
use crate::arena::{self, Battle, Order, Side, Unit};
use serde::de::DeserializeOwned;
use serde_json::{json, Value};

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
pub(crate) struct Area {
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
fn parse<T: DeserializeOwned>(s: String) -> ResultGame<T> {
    serde_json::from_str(&s).map_err(internal_error)
}
fn encode<T: Serialize>(s: &T) -> ResultGame<String> {
    serde_json::to_string(s).map_err(internal_error)
}
fn profile(db: &Connection, id: i64) -> ResultGame<Profile> {
    let mut p: Profile = parse(
        db.query_row(
            "SELECT expedition FROM player_saves WHERE user_id=?1",
            [id],
            |r| r.get(0),
        )
        .map_err(internal_error)?,
    )?;
    if p.aruna && !p.unlocked.contains(&1) {
        p.unlocked.push(1);
    }
    p.discover(p.owned.clone());
    Ok(p)
}
fn save(db: &Connection, id: i64, p: &Profile) -> ResultGame<()> {
    db.execute(
        "UPDATE player_saves SET expedition=?1 WHERE user_id=?2",
        params![encode(p)?, id],
    )
    .map_err(internal_error)?;
    Ok(())
}
#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case")]
pub enum Command {
    Equip {
        avatar: u8,
    },
    Team {
        members: Vec<usize>,
    },
    Buy {
        item: String,
    },
}
fn apply(db: &Connection, uid: i64, cmd: Command) -> ResultGame<()> {
    let mut p = profile(db, uid)?;
    match cmd {
        Command::Team { members } => {
            if members.len() != 2
                || members[0] == members[1]
                || !members.iter().all(|i| p.owned.contains(i))
            {
                return bad("Pilih dua Pokémon berbeda dari koleksi.");
            }
            p.team = members;
        }
        Command::Equip { avatar } => {
            at_counter(db, uid, "boutique")?;
            if usize::from(avatar) >= world().trainers.len() || !p.unlocked.contains(&avatar) {
                return bad("Menangkan duel melawan trainer ini untuk membuka karakternya.");
            }
            p.avatar = avatar;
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
    }
    save(db, uid, &p)
}

fn view(db: &Connection, uid: i64) -> ResultGame<Value> {
    let p = profile(db, uid)?;
    let mut data = json!({"profile":p});
    Ok(data)
}

