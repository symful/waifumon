use super::{Framebuffer, Vec2};

fn pixel(buf: &mut Framebuffer, x: i32, y: i32, c: u32) {
    if x < 0 || y < 0 || x >= buf.width as i32 || y >= buf.height as i32 {
        return;
    }
    let i = (y as usize * buf.width + x as usize) * 4;
    buf.pixels[i..i + 4].copy_from_slice(&[(c >> 16) as u8, (c >> 8) as u8, c as u8, 255]);
}

fn rect(buf: &mut Framebuffer, x: i32, y: i32, w: i32, h: i32, c: u32) {
    for j in y..y + h {
        for i in x..x + w {
            pixel(buf, i, j, c);
        }
    }
}

/// Rakit petugas menyeberangi tali katrol selama dek pemain masih terangkat.
pub fn river_raft(buf: &mut Framebuffer, x: i32, y: i32) {
    rect(buf, x - 3, y + 12, 22, 5, 0x514332);
    for board in 0..5 {
        rect(buf, x - 2 + board * 4, y + 11, 3, 6, 0xb28551);
    }
    rect(buf, x - 2, y + 13, 20, 1, 0xe0c58c);
}

fn stamp(buf: &mut Framebuffer, x: i32, y: i32, rows: &[&[u8]], colors: &[u32], flip: bool) {
    for (j, row) in rows.iter().enumerate() {
        for (i, &v) in row.iter().enumerate() {
            if v != b'.' {
                let dx = if flip { row.len() - 1 - i } else { i };
                pixel(
                    buf,
                    x + dx as i32,
                    y + j as i32,
                    colors[(v - b'0') as usize],
                );
            }
        }
    }
}

const TREE: &[&[u8]] = &[
    b"......0000......",
    b"....00122200....",
    b"...0122333220...",
    b"..012333233220..",
    b".01233223332320.",
    b".01223323322320.",
    b"0123322223322320",
    b"0122233222233220",
    b"0112232233222220",
    b".01122222221210.",
    b"..011111212110..",
    b"...0011111100...",
    b".....044450.....",
    b".....045450.....",
    b"....00445000....",
    b"...6666666666...",
];
const SHOP: &[&[u8]] = &[
    b"...0000000000...",
    b"..011111111110..",
    b".01122112211220.",
    b"0111221122112220",
    b"0111221122112220",
    b".01100110011000.",
    b"..033333333330..",
    b"..034400044330..",
    b"..034404044330..",
    b"..033304033330..",
    b"..022222222220..",
    b"..011111111110..",
    b"..033333333330..",
    b"..000000000000..",
];

pub fn tile(buf: &mut Framebuffer, col: usize, row: usize, t: u8, area: u8, tick: u32) {
    let (x, y) = ((col * 16) as i32, (row * 16) as i32);
    let cave = area >= 2;
    let seed = (col * 31 + row * 17 + col * row) as i32;
    let ground = if cave {
        0x637782
    } else if (col + row) % 3 == 0 {
        0x94c877
    } else {
        0x98ca79
    };
    let base = match t {
        2 => 0x9edce0,
        3 => 0x4ea7ac,
        4 => 0xe5c995,
        _ => ground,
    };
    rect(buf, x, y, 16, 16, base);
    for k in 0..3 {
        let dx = (seed + k * 7) % 13;
        let dy = (seed / 3 + k * 5) % 13;
        match t {
            2 => {
                rect(buf, x + dx, y + dy, 3, 1, 0xdaf3e9);
                pixel(buf, x + dx + 3, y + dy - 1, 0xc0edf0);
            }
            3 => {
                let dx = (dx + ((tick / 7) % 14) as i32) % 13;
                rect(buf, x + dx, y + dy, 3, 1, 0x9ee2ce);
                pixel(buf, x + dx + 2, y + dy - 1, 0x82ceb9);
            }
            4 => {
                rect(buf, x + dx, y + dy, 2, 1, 0xc7ad84);
            }
            _ => {
                let low = if cave { 0x526777 } else { 0x73ad64 };
                pixel(buf, x + dx, y + dy, low);
                pixel(buf, x + dx + 1, y + dy + 1, low);
            }
        }
    }
    match t {
        1 if !cave => stamp(
            buf,
            x,
            y,
            TREE,
            &[
                0x2c6359, 0x39816a, 0x589b69, 0x80b673, 0x855f51, 0xaf8058, 0x79ac67,
            ],
            false,
        ),
        1 => {
            rect(buf, x, y, 16, 16, 0x354a5c);
            rect(buf, x + 1, y + 2, 14, 8, 0x53697a);
            rect(buf, x + 2, y + 1, 11, 2, 0x81949a);
            rect(buf, x + 4, y + 10, 12, 4, 0x465b70);
            rect(buf, x, y + 12, 3, 2, 0x72868c);
        }
        2 => {
            rect(buf, x, y + 15, 16, 1, 0x84c9d2);
        }
        5 => stamp(
            buf,
            x,
            y,
            SHOP,
            &[0x40394b, 0xd86a4b, 0xffcd86, 0xf0daaa, 0x598386],
            false,
        ),
        6 | 7 => {
            rect(buf, x + 2, y + 2, 12, 12, 0x364e59);
            for k in 0..4 {
                let w = 4 + k * 2;
                rect(
                    buf,
                    x + 8 - w / 2,
                    y + 3 + k * 2,
                    w,
                    2,
                    if t == 6 { 0xffdc90 } else { 0xafd5d1 },
                );
            }
        }
        0 if !cave && seed % 5 == 0 => {
            let a = x + 8;
            let b = y + 8;
            rect(buf, a - 1, b - 2, 3, 5, 0xffeebe);
            rect(buf, a - 2, b - 1, 5, 3, 0xffeebe);
            pixel(buf, a, b, 0xde8c52);
        }
        _ => (),
    }
}

const BODY: &[&[u8]] = &[
    b"...000000...",
    b"..01111110..",
    b".0112222110.",
    b".0111111110.",
    b"..03333330..",
    b"..03433430..",
    b"...033330...",
    b"..0055500...",
    b".056665650..",
    b".036666630..",
    b"..0666660...",
    b"...077770...",
];
const BACK: &[&[u8]] = &[
    b"...000000...",
    b"..01111110..",
    b".0112222110.",
    b".0111111110.",
    b"..01111110..",
    b"..01111110..",
    b"...033330...",
    b"..0055500...",
    b".056222650..",
    b".036222630..",
    b"..0666660...",
    b"...077770...",
];
const SIDE: &[&[u8]] = &[
    b"....00000...",
    b"...0111110..",
    b"..012221110.",
    b".0111111110.",
    b"..033331110.",
    b"..04333110..",
    b"...033300...",
    b"...055550...",
    b"...0666550..",
    b"...0633650..",
    b"...0666650..",
    b"...077770...",
];

// Bob plum asimetris, syal jingga, jaket hijau laut, dan tas peta Aruna.
const ARUNA_FRONT: &[&[u8]] = &[
    b"....00000...",
    b"..00122110..",
    b".0122211110.",
    b".0112213310.",
    b".0113433430.",
    b".0113333310.",
    b"..013333010.",
    b"...0555550..",
    b"..066556660.",
    b"..036665630.",
    b"...0666550..",
    b"...0777550..",
];
const ARUNA_SIDE: &[&[u8]] = &[
    b"....00000...",
    b"...0122210..",
    b"..012211110.",
    b"..011331110.",
    b"..034331110.",
    b".0333331110.",
    b"..033301100.",
    b"...05555500.",
    b"...06665650.",
    b"...06336650.",
    b"...0666650..",
    b"...0777550..",
];
const ARUNA_BACK: &[&[u8]] = &[
    b"....00000...",
    b"..00122110..",
    b".0122211110.",
    b".0122112110.",
    b".0111121110.",
    b".0112111110.",
    b"..011111010.",
    b"...05555500.",
    b"..066655650.",
    b"..036556630.",
    b"...0556660..",
    b"...055770...",
];

pub fn trainer(buf: &mut Framebuffer, pos: Vec2, dir: Vec2, style: u8, step: u32) {
    let x = pos.x.round() as i32 + 2;
    let y = pos.y.round() as i32;
    let (hair, trim, shirt) = match style {
        1 => (0x583346, 0xa35670, 0x356469),
        2 => (0x594e47, 0x9ad5ba, 0x91664f),
        _ => (0x35465d, 0xffc77c, 0xd36b4e),
    };
    let mut colors = [
        0x293746, hair, trim, 0xedb887, 0x323447, 0xf3e1ba, shirt, 0x424c61,
    ];
    if style == 1 {
        colors[5] = 0xd77446;
        colors[7] = 0x413c48;
    }
    rect(buf, x + 1, y + 14, 10, 2, 0x5d8069);
    let phase = step % 4;
    let bob = if phase == 1 || phase == 3 { 1 } else { 0 };
    let side = dir.x.abs() > dir.y.abs();
    let body = if style == 1 {
        if side {
            ARUNA_SIDE
        } else if dir.y < 0.0 {
            ARUNA_BACK
        } else {
            ARUNA_FRONT
        }
    } else if side {
        SIDE
    } else if dir.y < 0.0 {
        BACK
    } else {
        BODY
    };
    stamp(buf, x, y + bob, body, &colors, side && dir.x > 0.0);
    if style == 1 {
        let bag_x = if side && dir.x > 0.0 { x + 2 } else { x + 8 };
        rect(buf, bag_x, y + 10 + bob, 2, 3, 0x895b40);
        pixel(buf, bag_x, y + 11 + bob, 0xe0ad6c);
    }
    for (offset, lift) in [(3, phase == 1), (7, phase == 3)] {
        let sole = y + 14 - lift as i32;
        rect(buf, x + offset, y + 12, 3, sole - y - 11, colors[7]);
        rect(buf, x + offset - 1, sole, 4, 1, colors[0]);
    }
}

pub fn ripples(
    buf: &mut Framebuffer,
    cells: &[u8],
    cols: usize,
    rows: usize,
    cx: i32,
    cy: i32,
    tick: u32,
) {
    for y in
        (cy.max(0) as usize / 8)..(((cy + buf.height as i32).max(0) as usize / 8 + 1).min(rows))
    {
        for x in
            (cx.max(0) as usize / 8)..(((cx + buf.width as i32).max(0) as usize / 8 + 1).min(cols))
        {
            let i = y * cols + x;
            if cells[i] == 3 && i % 4 == 0 {
                let phase = (tick / 10 + i as u32) % 12;
                if phase < 6 {
                    rect(
                        buf,
                        (x * 8) as i32 - cx + phase as i32,
                        (y * 8 + 4) as i32 - cy,
                        2,
                        1,
                        0xb2e5d5,
                    );
                }
            }
        }
    }
}

pub fn wild_sign(buf: &mut Framebuffer, p: Vec2, tick: u32) {
    let x = p.x as i32;
    let y = p.y as i32;
    let spread = ((tick / 8) % 4) as i32;
    rect(buf, x + 2 - spread, y + 4, 3, 1, 0xf1d189);
    rect(buf, x + 12 + spread, y + 3, 3, 1, 0xf1d189);
    alert(buf, p);
}
pub fn alert(buf: &mut Framebuffer, p: Vec2) {
    let x = p.x as i32 + 5;
    let y = p.y as i32 - 8;
    rect(buf, x, y, 7, 8, 0xffebcf);
    rect(buf, x + 3, y + 1, 2, 3, 0xc64b45);
    pixel(buf, x + 3, y + 6, 0xc64b45);
}

/// The tip sits just above the actor's sprite, including its tallest walking frame.
pub fn actor_alert(buf: &mut Framebuffer, x: i32, tip: i32, age: u32) {
    const GLYPH: [&[u8; 13]; 14] = [
        b" ########### ",
        b"#...........#",
        b"#....!!!....#",
        b"#....!!!....#",
        b"#....!!!....#",
        b"#....!!!....#",
        b"#...........#",
        b"#....!!!....#",
        b"#....!!!....#",
        b"#...........#",
        b" ########### ",
        b"    #####    ",
        b"     ###     ",
        b"      #      ",
    ];
    const ENTRANCE: [(i32, i32); 12] = [
        (2, 7),
        (4, 6),
        (7, 5),
        (10, 3),
        (12, 2),
        (14, 0),
        (15, -1),
        (15, -2),
        (14, -2),
        (14, -1),
        (14, -1),
        (14, 0),
    ];
    let (height, offset) = ENTRANCE.get(age as usize).copied().unwrap_or((14, 0));
    for row in 0..height {
        for (col, &dot) in GLYPH[(row * 14 / height) as usize].iter().enumerate() {
            let color = match dot {
                b'#' => 0x3c2632,
                b'.' => 0xfff5df,
                b'!' => 0xc52839,
                _ => continue,
            };
            pixel(
                buf,
                x - 6 + col as i32,
                tip + offset + 1 - height + row,
                color,
            );
        }
    }
}

fn luminance(rgb: &[u8]) -> i32 {
    (54 * i32::from(rgb[0]) + 183 * i32::from(rgb[1]) + 19 * i32::from(rgb[2])) >> 8
}

fn glaze(rgb: &mut [u8], tint: [u8; 3], amount: u16) {
    for (channel, target) in rgb[..3].iter_mut().zip(tint) {
        *channel = ((u16::from(*channel) * (256 - amount) + u16::from(target) * amount) >> 8) as u8;
    }
}

/// South, north, west, southwest and northwest occupy the five stored views.
fn motion_direction(dir: Vec2) -> (usize, bool) {
    let octant = std::f32::consts::SQRT_2 - 1.;
    if dir.x.abs() <= dir.y.abs() * octant {
        (usize::from(dir.y < 0.), false)
    } else if dir.y.abs() <= dir.x.abs() * octant {
        (2, dir.x > 0.)
    } else {
        (if dir.y > 0. { 3 } else { 4 }, dir.x > 0.)
    }
}

#[cfg(test)]
mod motion_tests {
    use super::*;

    #[test]
    fn facings_keep_all_eight_octants() {
        for (x, y, row, mirrored) in [
            (0., 1., 0, false),
            (0., -1., 1, false),
            (-1., 0., 2, false),
            (1., 0., 2, true),
            (-1., 1., 3, false),
            (1., 1., 3, true),
            (-1., -1., 4, false),
            (1., -1., 4, true),
        ] {
            assert_eq!(motion_direction(Vec2::new(x, y)), (row, mirrored));
        }
        assert_eq!(motion_direction(Vec2::new(-3., 1.)), (2, false));
        assert_eq!(motion_direction(Vec2::new(1., -3.)), (1, false));
    }
}

pub fn atlas_trainer(
    buf: &mut Framebuffer,
    atlas: &[u8],
    pos: Vec2,
    dir: Vec2,
    style: u8,
    frame: usize,
    motion: bool,
    depth: &[u16],
    stride: usize,
    camera: (i32, i32),
) {
    let legacy_row = if dir.x.abs() > dir.y.abs() {
        if dir.x < 0. {
            2
        } else {
            3
        }
    } else if dir.y < 0. {
        1
    } else {
        0
    };
    const W: usize = 40;
    const H: usize = 32;
    let (row, mirror, rows, width) = if motion {
        let (row, mirror) = motion_direction(dir);
        (row, mirror, 5, 680)
    } else {
        (legacy_row, false, 4, 440)
    };
    let strip = width * 4;
    let sx = frame * W;
    let sy = (usize::from(style) * rows + row) * H;
    if sx + W > width || (sy + H) * strip > atlas.len() {
        return;
    }
    let ox = pos.x.round() as isize - 12;
    let oy = pos.y.round() as isize - 15;
    if ox >= buf.width as isize
        || oy >= buf.height as isize
        || ox + W as isize <= 0
        || oy + H as isize <= 0
    {
        return;
    }
    let foot = pos.y + camera.1 as f32 + 13.;
    let occluded = |dx: isize, dy: isize| {
        if depth.is_empty() {
            return false;
        }
        let gx = dx + camera.0 as isize;
        let gy = dy + camera.1 as isize;
        gx >= 0
            && gy >= 0
            && (gx as usize) < stride
            && depth
                .get(gy as usize * stride + gx as usize)
                .is_some_and(|edge| f32::from(*edge) > foot)
    };
    let source =
        |x: usize, y: usize| (sy + y) * strip + (sx + if mirror { W - 1 - x } else { x }) * 4;
    for y in 0..H {
        for x in 0..W {
            let (dx, dy) = (ox + x as isize, oy + y as isize);
            if dx < 0
                || dy < 0
                || dx >= buf.width as isize
                || dy >= buf.height as isize
                || occluded(dx, dy)
            {
                continue;
            }
            let src = source(x, y);
            let dst = (dy as usize * buf.width + dx as usize) * 4;
            let pixel = &mut buf.pixels[dst..dst + 4];
            if atlas[src + 3] >= 96 {
                pixel[..3].copy_from_slice(&atlas[src..src + 3]);
                pixel[3] = 255;
                continue;
            }
            // A small contact shadow stays under the feet throughout the stride.
            let from_center = x.abs_diff(20);
            if (28..=30).contains(&y) && from_center < 9 - 2 * y.abs_diff(29) {
                let opacity = if y == 29 && from_center < 6 { 98 } else { 56 };
                glaze(pixel, [33, 34, 43], opacity);
            }
            // Only extend the visible silhouette. Leaves and roofs still mask every pass.
            let mut edge = None;
            for (nx, ny) in [
                (x.wrapping_sub(1), y),
                (x + 1, y),
                (x, y.wrapping_sub(1)),
                (x, y + 1),
            ] {
                if nx >= W || ny >= H {
                    continue;
                }
                let adjacent = source(nx, ny);
                if atlas[adjacent + 3] >= 160 && !occluded(ox + nx as isize, oy + ny as isize) {
                    edge = Some(luminance(&atlas[adjacent..adjacent + 3]));
                    break;
                }
            }
            if let Some(edge) = edge {
                let ground = luminance(pixel);
                let gap = (ground - edge).abs();
                if gap < 84 {
                    let tint = if ground + edge < 228 {
                        [225, 224, 199]
                    } else {
                        [28, 36, 48]
                    };
                    glaze(pixel, tint, (2 * (84 - gap) + 14) as u16);
                }
            }
        }
    }
}
