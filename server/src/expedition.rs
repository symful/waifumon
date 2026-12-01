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

