pub mod akhtar {
    pub mod matrix_lab;
    pub mod tower;
}
pub mod kemal {
    pub mod matrix_lab;
    pub mod tower;
}

pub mod matrix_lab;
pub mod tower;
pub mod lab_panel;
pub mod summit_panel;
pub mod markov;
pub mod courtyard;
mod basis;
mod crossing;
mod vec2;
mod art;
mod forge_town;
mod linalg;

use linalg::{trainer_can_see, Vec2};
use wasm_bindgen::prelude::*;

const WIDTH: usize = 240;
const HEIGHT: usize = 160;
const FIRST_RESIDENT: u8 = 19;
const RESIDENT_STYLES: u8 = 8;
const TRAINER_SIGHT: f32 = 72.;
type TileMap = [[u8; 15]; 10];

struct Framebuffer {
    pixels: Vec<u8>,
    width: usize,
    height: usize,
}

// 0 rumput, 1 tembok, 2 es, 3 arus, 4 jalan, 5 kios, 6 tangga naik, 7 jalan pulang
const MAP: TileMap = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 2, 2, 2, 1, 2, 2, 2, 0, 0, 6, 1],
    [1, 0, 1, 2, 2, 1, 2, 2, 2, 1, 2, 2, 0, 0, 1],
    [1, 0, 0, 2, 2, 1, 2, 1, 2, 2, 2, 2, 0, 0, 1],
    [1, 2, 2, 2, 0, 2, 2, 1, 2, 1, 2, 0, 0, 0, 1],
    [1, 0, 1, 2, 1, 2, 3, 3, 3, 3, 2, 2, 0, 0, 1],
    [1, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 2, 0, 0, 1],
    [1, 0, 0, 1, 2, 1, 2, 2, 1, 2, 2, 2, 0, 0, 1],
    [1, 7, 0, 0, 2, 2, 2, 1, 2, 2, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const TOWN: TileMap = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 6, 1],
    [1, 0, 0, 5, 0, 0, 0, 0, 0, 1, 0, 0, 0, 4, 1],
    [1, 0, 0, 4, 0, 1, 0, 0, 0, 0, 0, 0, 0, 4, 1],
    [1, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 1],
    [1, 0, 0, 4, 0, 0, 0, 3, 3, 3, 3, 0, 0, 0, 1],
    [1, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 4, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 1],
    [1, 0, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

const ROUTE: TileMap = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 6, 1],
    [1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 3, 3, 3, 3, 3, 0, 0, 0, 1],
    [1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 3, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 3, 0, 0, 0, 1],
    [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    [1, 7, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

struct Patrol {
    pos: Vec2,
    dir: Vec2,
    stops: Vec<Vec2>,
    goal: usize,
    fov: f32,
    rest: u16,
    stride: f32,
    idle: bool,
    guided_walk: Option<bool>,
    working_pose: bool,
    seated: bool,
}

/// Turn through the nearest stored sprite facings before allowing a step.
fn turn_toward(facing: &mut Vec2, travel: Vec2) -> bool {
    if travel.norm() < 0.0001 { return true; }
    let octant = |v: Vec2| (v.y.atan2(v.x) / std::f32::consts::FRAC_PI_4).round() as i32;
    let old = octant(*facing);
    let wanted = octant(travel);
    let difference = (wanted - old + 4).rem_euclid(8) - 4;
    if difference == 0 || facing.norm() < 0.001 {
        *facing = travel.normalize();
        return true;
    }
    let angle = (old + difference.signum()) as f32 * std::f32::consts::FRAC_PI_4;
    *facing = Vec2::new(angle.cos(), angle.sin());
    false
}

impl Patrol {
    fn new(a: Vec2, b: Vec2, fov: f32) -> Self {
        Self {
            pos: a,
            dir: b.sub(a).normalize(),
            stops: if a == b { vec![a] } else { vec![a, b] },
            goal: usize::from(a != b),
            fov,
            rest: 0,
            stride: 0.,
            idle: false,
            guided_walk: None,
            working_pose: false,
            seated: false,
        }
    }
    fn advance(&mut self) {
        // Rute dua titik tetap berjalan sendiri; `guided_walk` hanya memberi pose
        // untuk aktor yang posisinya disetir jalur dari klien.
        if self.stops.len() > 1 {
            self.patrol_step();
            return;
        }
        if self.guided_walk.is_some() {
            return;
        }
        self.dir = Vec2::new(-1., 0.);
    }

    fn patrol_step(&mut self) {
        if self.stops.len() < 2 {
            return;
        }
        if self.rest > 0 {
            self.rest -= 1;
            return;
        }
        let previous = self.pos;
        let offset = self.stops[self.goal].sub(self.pos);
        if !turn_toward(&mut self.dir, offset) { return; }
        let step = 0.42;
        if offset.norm() <= step {
            self.pos = self.stops[self.goal];
            self.goal = (self.goal + 1) % self.stops.len();
            self.rest = 100;
        } else {
            self.pos = self.pos.add(self.dir.scale(step));
        }
        self.stride = (self.stride + self.pos.sub(previous).norm() / 19.).fract();
    }
}

struct ActorAlert {
    slot: usize,
    start: u32,
    last_draw: u32,
}

#[wasm_bindgen]
pub struct GameEngine {
    buffer: Framebuffer,
    player_pos: Vec2,
    player_vel: Vec2,
    player_stride: f32,
    player_stepping: bool,
    facing: Vec2,
    patrols: Vec<Patrol>,
    npc_styles: Vec<u8>,
    terrain_cells: Vec<u8>,
    scene_art: Vec<u8>,
    scenery_depth: Vec<u16>,
    trainers: Vec<u8>,
    resident_atlas: Vec<u8>,
    motion_atlas: Vec<u8>,
    map_id: u8,
    input_mask: u8,
    tick: u32,
    avatar: u8,
    cols: usize,
    rows: usize,
    marker: Option<Vec2>,
    actor_alert: Option<ActorAlert>,
    conversation_slot: Option<usize>,
    village_art: Option<Vec<u8>>,
}

#[wasm_bindgen]
impl GameEngine {
    #[wasm_bindgen(constructor)]
    pub fn new(pos_x: f32, pos_y: f32) -> Self {
        let mut game = Self {
            buffer: Framebuffer {
                pixels: vec![0; WIDTH * HEIGHT * 4],
                width: WIDTH,
                height: HEIGHT,
            },
            player_pos: Vec2::new(pos_x, pos_y),
            player_vel: Vec2::new(0.0, 0.0),
            player_stride: 0.,
            player_stepping: false,
            facing: Vec2::new(0.0, 1.0),
            npc_styles: vec![1, 15],
            terrain_cells: vec![],
            scene_art: vec![],
            scenery_depth: vec![],
            trainers: vec![],
            resident_atlas: vec![],
            motion_atlas: vec![],
            patrols: vec![
                Patrol::new(Vec2::new(80.0, 96.0), Vec2::new(160.0, 96.0), 62.0),
                Patrol::new(Vec2::new(192.0, 32.0), Vec2::new(192.0, 96.0), 100.0),
            ],
            map_id: 0,
            input_mask: 0,
            tick: 0,
            avatar: 0,
            cols: 30,
            rows: 20,
            marker: None,
            actor_alert: None,
            conversation_slot: None,
            village_art: None,
        };
        game.render();
        game
    }
    pub fn load_area(&mut self, map_id: u8, x: f32, y: f32) {
        self.map_id = map_id;
        self.actor_alert = None;
        self.marker = None;
        self.player_pos = if x.is_finite() && y.is_finite() && !self.hits_wall(x, y) {
            Vec2::new(x, y)
        } else {
            Vec2::new(32.0, 128.0)
        };
        self.player_vel = Vec2::new(0.0, 0.0);
        self.player_stride = 0.;
        self.player_stepping = false;
        self.input_mask = 0;
        self.render();
    }
    /// Cells and patrol endpoints come from the same scene used to paint the framebuffer.
    pub fn configure_scene(
        &mut self,
        cols: usize,
        rows: usize,
        cells: &[u8],
        rgba: &[u8],
        routes: &[u8],
    ) {
        if cols == 0
            || rows == 0
            || cols > 200
            || rows > 200
            || cells.len() != cols * rows
            || rgba.len() != cols * rows * 256
        {
            return;
        }
        self.cols = cols;
        self.rows = rows;
        self.terrain_cells = cells.to_vec();
        self.scene_art = rgba.to_vec();
        self.set_trainer_routes(routes);
    }
    pub fn set_trainer_routes(&mut self, routes: &[u8]) {
        self.conversation_slot = None;
        self.actor_alert = None;
        self.npc_styles.clear();
        self.patrols.clear();
        for (i, path) in routes.chunks_exact(5).enumerate() {
            let point = |x: u8, y: u8| Vec2::new(x as f32 * 8. - 4., y as f32 * 8. - 9.);
            self.patrols.push(Patrol::new(
                point(path[1], path[2]),
                point(path[3], path[4]),
                if i == 0 { 62. } else { 100. },
            ));
            self.npc_styles.push(path[0]);
        }
    }
    pub fn set_scenery_depth(&mut self, depth: &[u16]) {
        self.scenery_depth.clear();
        if depth.len() == self.cols * self.rows * 64 {
            self.scenery_depth.extend_from_slice(depth);
        }
    }
    pub fn replace_backdrop(&mut self, rgba: &[u8]) {
        if self.scene_art.len() == rgba.len() {
            self.scene_art.copy_from_slice(rgba);
        }
    }
    pub fn refresh_cast(&mut self, trainers: &[u8], residents: &[u8]) {
        let styles = std::mem::take(&mut self.npc_styles);
        let old = std::mem::take(&mut self.patrols);
        self.set_trainer_routes(trainers);
        self.set_residents(residents);
        for (style, actor) in styles.into_iter().zip(old) {
            if actor.guided_walk.is_some() {
                continue;
            }
            if let Some((_, replacement)) = self
                .npc_styles
                .iter()
                .zip(self.patrols.iter_mut())
                .find(|(s, p)| **s == style && p.stops == actor.stops[..actor.stops.len().min(2)])
            {
                *replacement = actor;
            }
        }
    }
    pub fn set_trainer_atlas(&mut self, pixels: &[u8]) {
        if pixels.len() == 440 * 2432 * 4 {
            self.trainers = pixels.to_vec();
        }
    }
    pub fn set_resident_atlas(&mut self, pixels: &[u8]) {
        if pixels.len() == 440 * 32 * 4 * 4 * RESIDENT_STYLES as usize {
            self.resident_atlas = pixels.to_vec();
        }
    }
    pub fn set_motion_atlas(&mut self, pixels: &[u8]) {
        if [24, 54].contains(&(pixels.len() / (680 * 160 * 4))) && pixels.len() % (680 * 160 * 4) == 0 {
            self.motion_atlas = pixels.to_vec();
        }
    }
    pub fn set_residents(&mut self, routes: &[u8]) {
        let start = self.resident_start();
        self.patrols.truncate(start);
        self.npc_styles.truncate(start);
        let point = |x: u8, y: u8| Vec2::new(x as f32 * 8. - 4., y as f32 * 8. - 9.);
        for route in routes.chunks_exact(5) {
            if route[0] >= RESIDENT_STYLES + 30 {
                continue;
            }
            self.patrols.push(Patrol::new(
                point(route[1], route[2]),
                point(route[3], route[4]),
                0.,
            ));
            self.npc_styles.push(FIRST_RESIDENT + route[0]);
        }
    }
    pub fn nearby_resident(&self) -> i8 {
        let first = self.resident_start();
        self.closest_in(first..self.patrols.len(), false)
            .map_or(-1, |i| (i - first) as i8)
    }
    pub fn set_resident_circuit(&mut self, resident: usize, coordinates: &[u8]) {
        let i = self.resident_start() + resident;
        self.set_actor_circuit(i, coordinates);
    }
    pub fn set_actor_circuit(&mut self, i: usize, coordinates: &[u8]) {
        if coordinates.len() < 6 || coordinates.len() % 2 != 0 {
            return;
        }
        if let Some(patrol) = self.patrols.get_mut(i) {
            let stops: Vec<_> = coordinates
                .chunks_exact(2)
                .map(|p| Vec2::new(p[0] as f32 * 8. - 4., p[1] as f32 * 8. - 9.))
                .collect();
            if patrol.stops == stops {
                return;
            }
            patrol.stops = stops;
            patrol.pos = patrol.stops[0];
            patrol.goal = 1;
            patrol.rest = 0;
        }
    }
    pub fn set_idle_trainers(&mut self, indices: &[u8]) {
        for (i, p) in self.patrols.iter_mut().enumerate() {
            p.idle = indices.contains(&(i as u8));
        }
    }
    /// Sample an actor's itinerary at the current world time, also after entering a new area.
    pub fn place_scheduled_actor(
        &mut self,
        slot: usize,
        x: f32,
        y: f32,
        dx: f32,
        dy: f32,
        stride: f32,
        walking: bool,
    ) {
        if let Some(p) = self.patrols.get_mut(slot) {
            p.pos = Vec2::new(x * 8. - 4., y * 8. - 9.);
            p.dir = Vec2::new(dx, dy);
            p.stride = stride;
            p.guided_walk = Some(walking);
        }
    }
    pub fn set_actor_working(&mut self, slot: usize, working: bool) {
        if let Some(actor) = self.patrols.get_mut(slot) {
            actor.working_pose = working;
        }
    }
    pub fn set_actor_seated(&mut self, slot: usize, seated: bool) {
        if let Some(p)=self.patrols.get_mut(slot){p.seated=seated;}
    }
    pub fn face_speaker(&mut self, slot: i32) {
        self.conversation_slot = usize::try_from(slot)
            .ok()
            .filter(|i| *i < self.patrols.len());
    }
    pub fn land_from_scene(&mut self, x: f32, y: f32, dx: f32, dy: f32) {
        if self.can_stand(x,y) && dx.is_finite() && dy.is_finite() {
            self.player_pos = Vec2::new(x,y);
            self.facing = Vec2::new(dx,dy);
            self.player_vel = Vec2::new(0.,0.);
            self.player_stepping = false;
            self.input_mask = 0;
            self.render();
        }
    }
    pub fn facing_x(&self) -> f32 {
        self.facing.x
    }
    pub fn facing_y(&self) -> f32 {
        self.facing.y
    }
    pub fn update_passage_tiles(&mut self, tiles: &[u8]) {
        if tiles.len() == self.terrain_cells.len() {
            self.terrain_cells.copy_from_slice(tiles);
        }
    }

    pub fn evaluate_bridge(&self, mask: u8, a: u8, b: u8, c1: f32, c2: f32) -> u8 {
        crossing::evaluate(mask, a, b, c1, c2)
    }

    pub fn can_stand(&self, x: f32, y: f32) -> bool {
        x.is_finite() && y.is_finite() && !self.hits_wall(x, y)
    }
    pub fn set_avatar(&mut self, value: u8) {
        if self.avatar != value {
            self.avatar = value;
            self.render();
        }
    }
    pub fn set_village_art(&mut self, rgba: &[u8]) {
        self.village_art = (rgba.len() == WIDTH * HEIGHT * 4).then(|| rgba.to_vec());
    }
    pub fn mark_wild(&mut self, x: f32, y: f32) {
        self.marker = if x >= 0. && y >= 0. {
            Some(Vec2::new(x, y))
        } else {
            None
        };
    }
    pub fn camera_x(&self) -> i32 {
        Self::camera(self.player_pos.x + 8., self.cols * 8, self.buffer.width)
    }
    pub fn camera_y(&self) -> i32 {
        Self::camera(self.player_pos.y + 9., self.rows * 8, self.buffer.height)
    }

    pub fn set_viewport(&mut self, width: usize, height: usize) {
        if self.scene_art.is_empty() || !(1..=640).contains(&width) || !(1..=640).contains(&height)
        {
            return;
        }
        if (width, height) != (self.buffer.width, self.buffer.height) {
            self.buffer.pixels.resize(width * height * 4, 0);
            self.buffer.width = width;
            self.buffer.height = height;
            self.render();
        }
    }

    pub fn set_input(&mut self, mask: u8) {
        self.input_mask = mask;
    }
    pub fn get_buffer_ptr(&self) -> *const u8 {
        self.buffer.pixels.as_ptr()
    }
    pub fn get_pos_x(&self) -> f32 {
        self.player_pos.x
    }
    pub fn get_pos_y(&self) -> f32 {
        self.player_pos.y
    }
    pub fn is_spotted(&self) -> bool {
        self.spotted_trainer() >= 0
    }
    pub fn spotted_trainer(&self) -> i8 {
        let trainers = self.npc_styles.iter().take_while(|&&s| s < 16).count();
        self.closest_in(0..trainers, false).map_or(-1, |i| i as i8)
    }
    pub fn nearest_actor(&self, at_counter: bool) -> i32 {
        self.closest_in(0..self.patrols.len(), at_counter)
            .map_or(-1, |i| i as i32)
    }
    pub fn can_join_dialogue(&self, first: usize, other: usize) -> bool {
        let (Some(a), Some(b)) = (self.patrols.get(first), self.patrols.get(other)) else {
            return false;
        };
        first != other && a.pos.sub(b.pos).norm() <= 48. && self.clear_sightline(b.pos)
    }
    pub fn draw_actor_alert(&mut self, slot: usize, animate: bool) {
        if let Some(actor) = self.patrols.get(slot) {
            let x = actor.pos.x.round() as i32 + 8 - self.camera_x();
            let y = actor.pos.y.round() as i32 - 16 - self.camera_y();
            let alert = self.actor_alert.get_or_insert(ActorAlert {
                slot,
                start: self.tick,
                last_draw: self.tick,
            });
            if alert.slot != slot || self.tick.wrapping_sub(alert.last_draw) > 1 {
                alert.slot = slot;
                alert.start = self.tick;
            }
            alert.last_draw = self.tick;
            let age = if animate {
                self.tick.wrapping_sub(alert.start)
            } else {
                12
            };
            art::actor_alert(&mut self.buffer, x, y, age);
        }
    }
    pub fn terrain(&self) -> u8 {
        self.tile_at(
            self.player_pos.x + 8.0,
            self.player_pos.y
                + if self.terrain_cells.is_empty() {
                    8.0
                } else {
                    13.0
                },
        )
    }
    pub fn update(&mut self) {
        let mask = self.input_mask;
        let input = Vec2::new(
            ((mask & 8 != 0) as i8 - (mask & 4 != 0) as i8) as f32,
            ((mask & 2 != 0) as i8 - (mask & 1 != 0) as i8) as f32,
        );
        let speed = if mask & 16 != 0 { 2.15 } else { 1.35 };
        let target = input.normalize().scale(speed);
        match self.terrain() {
            2 => {
                if input.norm() > 0.0 {
                    self.player_vel = self.player_vel.add(target.sub(self.player_vel).scale(0.10));
                }
            }
            3 => {
                self.player_vel = target.add(Vec2::new(0.78, 0.0));
            }
            _ => self.player_vel = target,
        }
        let mut next = self.player_pos.add(self.player_vel);
        if self.hits_wall(next.x, self.player_pos.y) {
            self.player_vel = self.player_vel.slide_along_wall(Vec2::new(1.0, 0.0));
            next.x = self.player_pos.x;
        }
        if self.hits_wall(next.x, next.y) {
            self.player_vel = self.player_vel.slide_along_wall(Vec2::new(0.0, 1.0));
            next.y = self.player_pos.y;
        }
        let displacement = next.sub(self.player_pos);
        let heading = if displacement.norm() > 0.0001 { displacement } else { input };
        let aligned = turn_toward(&mut self.facing, heading);
        self.player_stepping = aligned && displacement.norm() > 0.0001;
        if self.player_stepping {
            let stride_length = if mask & 16 != 0 { 43. } else { 36. };
            self.player_stride = (self.player_stride + displacement.norm() / stride_length).fract();
            self.player_pos = next;
        }
        self.advance_world();
    }
    /// A menu holds the trainer in place while patrols, water and ambient poses keep moving.
    pub fn update_ambient(&mut self) {
        self.player_stepping = false;
        self.input_mask = 0;
        self.player_vel = Vec2::new(0., 0.);
        self.advance_world();
    }
}

impl GameEngine {
    fn advance_world(&mut self) {
        self.tick = self.tick.wrapping_add(1);
        for (i, p) in self.patrols.iter_mut().enumerate() {
            if self.conversation_slot == Some(i) {
                let toward = self.player_pos.sub(p.pos);
                p.dir = if toward.norm() > 0.1 {
                    toward.normalize()
                } else {
                    self.facing.scale(-1.)
                };
            } else {
                p.advance();
            }
        }
        self.render();
    }
}

impl GameEngine {
    fn closest_in(&self, slots: std::ops::Range<usize>, at_counter: bool) -> Option<usize> {
        slots
            .filter_map(|i| {
                let actor = &self.patrols[i];
                let style = self.npc_styles[i];
                let distance = actor.pos.sub(self.player_pos).norm();
                let in_reach = if style < 16 {
                    distance <= 27.
                        || trainer_can_see(
                            actor.pos,
                            actor.dir,
                            self.player_pos,
                            TRAINER_SIGHT,
                            actor.fov,
                        )
                } else {
                    distance <= 23.
                };
                let across_counter = (16..FIRST_RESIDENT).contains(&style) && at_counter;
                (across_counter || (in_reach && self.clear_sightline(actor.pos)))
                    .then_some((i, distance))
            })
            .min_by(|a, b| a.1.total_cmp(&b.1))
            .map(|(i, _)| i)
    }
    fn resident_start(&self) -> usize {
        self.npc_styles
            .iter()
            .position(|&style| style >= FIRST_RESIDENT)
            .unwrap_or(self.npc_styles.len())
    }
    fn clear_sightline(&self, from: Vec2) -> bool {
        let diff = self.player_pos.sub(from);
        let steps = (diff.norm() / 4.).ceil() as usize;
        (1..steps).all(|k| {
            let along = from.add(diff.scale(k as f32 / steps as f32));
            self.tile_at(along.x + 8., along.y + 13.) != 1
        })
    }
    fn cell(&self, x: usize, y: usize) -> u8 {
        match self.map_id {
            0 => TOWN[y][x],
            1 => ROUTE[y][x],
            floor => {
                // Letak pilar bergeser antarlantai. Kedua jalur patroli tetap terbuka.
                if y == 3 && (7..=10).contains(&x) {
                    if x == 7 + (floor as usize % 4) {
                        1
                    } else {
                        2
                    }
                } else {
                    MAP[y][x]
                }
            }
        }
    }
    fn tile_at(&self, x: f32, y: f32) -> u8 {
        if !(0.0..(self.cols * 8) as f32).contains(&x)
            || !(0.0..(self.rows * 8) as f32).contains(&y)
        {
            return 1;
        }
        if !self.terrain_cells.is_empty() {
            return self.terrain_cells[(y as usize / 8) * self.cols + x as usize / 8];
        }
        if self.map_id == 0 && self.village_art.is_some() {
            forge_town::terrain(x, y)
        } else {
            self.cell(x as usize / 16, y as usize / 16)
        }
    }
    fn hits_wall(&self, x: f32, y: f32) -> bool {
        if !self.terrain_cells.is_empty() {
            return !(0.0..(self.cols * 8 - 16) as f32).contains(&x)
                || !(0.0..(self.rows * 8 - 16) as f32).contains(&y)
                || [(5., 11.), (11., 11.), (5., 14.), (11., 14.)]
                    .iter()
                    .any(|(dx, dy)| self.tile_at(x + dx, y + dy) == 1);
        }
        [(2., 3.), (13., 3.), (2., 14.), (13., 14.)]
            .iter()
            .any(|(dx, dy)| self.tile_at(x + dx, y + dy) == 1)
    }
    fn camera(center: f32, world: usize, screen: usize) -> i32 {
        if world <= screen {
            return (world as i32 - screen as i32) / 2;
        }
        (center.round() as i32 - screen as i32 / 2).clamp(0, (world - screen) as i32)
    }
    fn render(&mut self) {
        let cx = self.camera_x();
        let cy = self.camera_y();
        if !self.scene_art.is_empty() {
            let w = (self.cols * 8) as i32;
            let h = (self.rows * 8) as i32;
            let width = self.buffer.width;
            for (y, row) in self.buffer.pixels.chunks_exact_mut(width * 4).enumerate() {
                let sy = y as i32 + cy;
                if w < width as i32 || sy < 0 || sy >= h {
                    for px in row.chunks_exact_mut(4) {
                        px.copy_from_slice(&[28, 34, 42, 255]);
                    }
                }
                if sy < 0 || sy >= h {
                    continue;
                }
                let left = cx.max(0);
                let right = (cx + width as i32).min(w);
                let src = ((sy * w + left) * 4) as usize;
                let dest = ((left - cx) * 4) as usize;
                let len = ((right - left) * 4) as usize;
                row[dest..dest + len].copy_from_slice(&self.scene_art[src..src + len]);
            }
            art::ripples(
                &mut self.buffer,
                &self.terrain_cells,
                self.cols,
                self.rows,
                cx,
                cy,
                self.tick,
            );
        } else if let Some(village) = self.village_art.as_ref().filter(|_| self.map_id == 0) {
            self.buffer.pixels.copy_from_slice(village);
        } else {
            for y in 0..10 {
                for x in 0..15 {
                    let tile = self.cell(x, y);
                    art::tile(&mut self.buffer, x, y, tile, self.map_id, self.tick);
                }
            }
        }
        let moving = self.player_stepping;
        let running = moving && self.input_mask & 16 != 0;
        let motion_ready = !self.motion_atlas.is_empty();
        let player_frame = if !moving {
            0
        } else if motion_ready {
            gait_frame(self.player_stride, running)
        } else if running {
            [4, 0, 5, 0][(self.tick / 5 % 4) as usize]
        } else {
            [0, 1, 2, 3][(self.tick / 8 % 4) as usize]
        };
        // The nearer actor occludes the farther one as the player walks past a trainer.
        let mut actors = Vec::with_capacity(self.patrols.len() + 1);
        actors.push((
            self.player_pos,
            self.facing,
            self.avatar,
            player_frame,
            motion_ready,
        ));
        for (i, p) in self.patrols.iter().enumerate() {
            let working = p
                .guided_walk
                .map_or(p.stops.len() == 1 || p.rest > 0, |walking| !walking);
            let style = self.npc_styles[i];
            let speaking = self.conversation_slot == Some(i);
            let seated = style == FIRST_RESIDENT + 4 && p.working_pose;
            let islander = style >= FIRST_RESIDENT + RESIDENT_STYLES;
            let use_motion = motion_ready && !seated
                && (islander || speaking || !p.working_pose)
                && (p.stops.len() > 1 || p.guided_walk.is_some())
                && (style < 16 || (FIRST_RESIDENT..FIRST_RESIDENT + RESIDENT_STYLES + 30).contains(&style));
            let frame = if islander && p.seated {
                9
            } else if speaking {
                0
            } else if use_motion {
                if working {
                    0
                } else {
                    gait_frame(p.stride, false)
                }
            } else if style >= FIRST_RESIDENT && p.working_pose {
                match style - FIRST_RESIDENT {
                    0 | 1 | 4 => (self.tick as usize / 48 + i) % 4,
                    _ => 0,
                }
            } else if style >= FIRST_RESIDENT && working {
                if p.rest > 0 {
                    2
                } else {
                    (self.tick as usize / 26 + i) % 4
                }
            } else if working && p.idle {
                0
            } else if working {
                9 + (self.tick as usize / 45 + i) % 2
            } else {
                (self.tick / 11 % 4) as usize
            };
            actors.push((p.pos, if seated || p.seated { Vec2::new(0.,1.) } else { p.dir }, style, frame, use_motion));
        }
        actors.sort_by(|a, b| a.0.y.total_cmp(&b.0.y));
        let active = &actors;
        for &(pos, dir, style, frame, motion) in active.iter() {
            if matches!(self.map_id, 3 | 21) && self.tile_at(pos.x + 8., pos.y + 13.) == 1 {
                art::river_raft(&mut self.buffer, pos.x as i32 - cx, pos.y as i32 - cy);
            }
            let pos = Vec2::new(pos.x - cx as f32, pos.y - cy as f32);
            let (atlas, style) = if motion {
                (
                    &self.motion_atlas,
                    if style >= FIRST_RESIDENT {
                        style - FIRST_RESIDENT + 16
                    } else {
                        style
                    },
                )
            } else if style >= FIRST_RESIDENT {
                (&self.resident_atlas, style - FIRST_RESIDENT)
            } else {
                (&self.trainers, style)
            };
            if atlas.is_empty() {
                art::trainer(&mut self.buffer, pos, dir, style, frame as u32);
            } else {
                art::atlas_trainer(
                    &mut self.buffer,
                    atlas,
                    pos,
                    dir,
                    style,
                    frame,
                    motion,
                    &self.scenery_depth,
                    self.cols * 8,
                    (cx, cy),
                );
            }
        }
        if let Some(p) = self.marker {
            let at = Vec2::new(
                p.x - cx as f32 - 8.,
                p.y - cy as f32 - 5. - ((self.tick / 12) % 2) as f32,
            );
            art::wild_sign(&mut self.buffer, at, self.tick);
        }
    }
}

fn gait_frame(stride: f32, running: bool) -> usize {
    1 + usize::from(running) * 8 + (stride * 8.) as usize
}

#[cfg(test)]
mod motion_tests {
    use super::*;

    #[test]
    fn nearest_actor_compares_trainers_residents_and_the_clerk() {
        let mut g = GameEngine::new(100., 87.);
        g.configure_scene(
            32,
            32,
            &[0; 1024],
            &vec![0; 32 * 32 * 256],
            &[13, 17, 12, 17, 12, 1, 16, 12, 16, 12, 17, 12, 9, 12, 9],
        );
        g.set_residents(&[0, 14, 12, 14, 12]);
        g.update();
        assert_eq!(g.nearest_actor(true), 3);
        g.load_area(0, 128., 87.);
        assert_eq!(g.nearest_actor(false), 0); // Equal distance, stable scene order
        g.load_area(0, 125., 87.);
        assert_eq!(g.nearest_actor(false), 1);
        g.load_area(0, 80., 84.);
        assert_eq!(g.nearest_actor(true), 2);
        assert_eq!(g.nearest_actor(false), 1);
    }

    #[test]
    fn conversation_turns_trainers_residents_and_clerks_toward_the_player() {
        let mut g = GameEngine::new(112., 87.);
        g.configure_scene(32, 32, &[0; 1024], &vec![0; 32 * 32 * 256], &[12,16,12,16,12,17,16,12,16,12]);
        g.set_residents(&[5,16,12,16,12]);
        for i in 0..3 {
            for (dx,dy) in [(0.,-12.),(10.,-10.),(12.,0.),(10.,10.),(0.,12.),(-10.,10.),(-12.,0.),(-10.,-10.)] {
                g.place_scheduled_actor(i,16.,12.,0.,1.,0.4,true);
                let start=g.patrols[i].pos;
                g.player_pos=start.add(Vec2::new(dx,dy));
                g.face_speaker(i as i32);
                g.update_ambient();
                assert_eq!(g.patrols[i].pos,start);
                assert!(g.patrols[i].dir.dot(Vec2::new(dx,dy).normalize())>0.999);
            }
        }
        g.face_speaker(-1);
        assert!(g.conversation_slot.is_none());
    }

    #[test]
    fn a_seated_reader_keeps_her_chair_when_addressed() {
        let mut g = GameEngine::new(90., 87.);
        g.configure_scene(32, 32, &[0;1024], &vec![0;32*32*256], &[]);
        g.set_residents(&[4,16,12,16,12]);
        g.place_scheduled_actor(0,16.,12.,0.,1.,0.,false);
        g.set_actor_working(0,true);
        g.motion_atlas=vec![0;4];
        g.resident_atlas=vec![0;440*4*32*8*4];
        let chair=[164,112,67,255];
        for frame in 0..4 {
            let at=((4*4*32+23)*440+frame*40+16)*4;
            g.resident_atlas[at..at+4].copy_from_slice(&chair);
        }
        for speaker in [-1,0,-1] {
            g.face_speaker(speaker);
            g.update_ambient();
            assert!(g.buffer.pixels.chunks_exact(4).any(|px| px==chair));
        }
    }

    #[test]
    fn control_resumes_at_the_exact_last_pose() {
        let mut g=GameEngine::new(48.,48.);
        g.configure_scene(104,67,&vec![0;104*67],&vec![0;104*67*256],&[]);
        g.land_from_scene(412.,199.,0.,-1.);
        let camera=(g.camera_x(),g.camera_y());
        for _ in 0..4 {g.update();}
        assert_eq!(g.player_pos,Vec2::new(412.,199.));
        assert_eq!(g.facing,Vec2::new(0.,-1.));
        assert_eq!(camera,(g.camera_x(),g.camera_y()));
    }

    #[test]
    fn trainer_sight_includes_72_pixels_and_stops_at_walls() {
        let mut g = GameEngine::new(60., 87.);
        let mut tiles = [0; 1024];
        g.configure_scene(
            32,
            32,
            &tiles,
            &vec![0; 32 * 32 * 256],
            &[13, 17, 12, 17, 12],
        );
        g.update();
        assert_eq!(g.nearest_actor(false), 0);
        g.load_area(0, 59., 87.);
        assert_eq!(g.nearest_actor(false), -1);
        g.load_area(0, 170., 87.);
        assert_eq!(g.nearest_actor(false), -1);
        tiles[12 * 32 + 13] = 1;
        g.configure_scene(
            32,
            32,
            &tiles,
            &vec![0; 32 * 32 * 256],
            &[13, 17, 12, 17, 12],
        );
        g.load_area(0, 60., 87.);
        g.update();
        assert_eq!(g.nearest_actor(false), -1);
    }

    #[test]
    fn reversal_pivots_before_walking_and_ice_faces_actual_motion() {
        let mut g = GameEngine::new(80.,80.);
        for tile in [0,2,3] {
            g.configure_scene(32,32,&vec![tile;1024],&vec![0;32*32*256],&[]);
            g.load_area(0,80.,80.);
            g.facing=Vec2::new(-1.,0.);
            g.set_input(8);
            g.update();
            assert_eq!(g.player_pos,Vec2::new(80.,80.));
            for mask in [8,4,1,2,6,9,0] {
                g.set_input(mask);
                for _ in 0..25 {
                    let before=g.player_pos;
                    g.update();
                    let delta=g.player_pos.sub(before);
                    if delta.norm()>0.001 {
                        assert!(g.facing.dot(delta.normalize())>0.999);
                    }
                }
            }
        }
    }

    #[test]
    fn footsteps_follow_distance_and_pause_at_a_wall() {
        let mut g = GameEngine::new(64., 64.);
        g.configure_scene(32, 32, &[0; 32 * 32], &vec![0; 32 * 32 * 256], &[]);
        g.load_area(0, 64., 64.);
        g.set_input(8);
        for _ in 0..12 {
            g.update();
        }
        assert!((g.player_stride - (g.player_pos.x - 64.) / 36.).abs() < 0.0001);
        g.load_area(0, 64., 64.);
        g.set_input(9);
        for _ in 0..12 {
            g.update();
        }
        assert!((g.player_stride - g.player_pos.sub(Vec2::new(64.,64.)).norm() / 36.).abs() < 0.0001);
        g.load_area(0, 0., 64.);
        g.set_input(4);
        g.update();
        assert_eq!(g.player_stride, 0.);
    }

    #[test]
    fn a_two_point_patrol_walks_even_when_the_client_guides_it() {
        let mut patrol = Patrol::new(Vec2::new(0., 0.), Vec2::new(3., 4.), 60.);
        patrol.guided_walk = Some(false);
        for _ in 0..12 {
            patrol.advance();
        }
        assert_eq!(patrol.pos, Vec2::new(3., 4.));
        assert_eq!(patrol.goal, 0, "setelah sampai, tujuan berpindah balik ke titik awal");
    }

    #[test]
    fn a_patrol_keeps_its_gait_until_it_reaches_its_stop() {
        let mut patrol = Patrol::new(Vec2::new(0., 0.), Vec2::new(3., 4.), 60.);
        for _ in 0..12 {
            patrol.advance();
        }
        assert_eq!(patrol.pos, Vec2::new(3., 4.));
        assert!((patrol.stride - 5. / 19.).abs() < 0.0001);
        let stride = patrol.stride;
        patrol.advance();
        assert_eq!(patrol.stride, stride);
        for frame in 0..8 {
            assert_eq!(gait_frame(frame as f32 / 8., false), 1 + frame);
            assert_eq!(gait_frame(frame as f32 / 8., true), 9 + frame);
        }
    }
}
