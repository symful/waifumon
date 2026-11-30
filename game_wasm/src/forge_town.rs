// Koordinat dunia 240 × 160 mengikuti gambar desa dari ForgeGUI.
pub fn terrain(x: f32, y: f32) -> u8 {
    if !(7.0..232.0).contains(&x) || !(6.0..151.0).contains(&y) {
        return 1;
    }
    if (190.0..219.0).contains(&x) && y < 28.0 {
        return 6;
    }
    if (32.0..72.0).contains(&x) && (19.0..54.0).contains(&y) {
        return 1;
    }
    if (39.0..53.0).contains(&x) && (54.0..69.0).contains(&y) {
        return 5;
    }
    for &(cx, cy, r) in &[
        (9., 7., 7.),
        (22., 8., 8.),
        (81., 7., 8.),
        (96., 8., 8.),
        (164., 7., 9.),
        (179., 9., 8.),
        (234., 27., 8.),
        (232., 45., 8.),
        (7., 50., 8.),
        (7., 118., 8.),
        (10., 144., 10.),
        (191., 150., 9.),
        (206., 148., 9.),
        (223., 147., 10.),
    ] {
        if (x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r {
            return 1;
        }
    }
    // Titik-titik ini mengikuti tepi atas dan bawah sungai pada ilustrasi.
    let banks = [
        (85., 160., 170.),
        (100., 145., 166.),
        (120., 129., 148.),
        (140., 105., 140.),
        (162., 99., 130.),
        (182., 98., 125.),
        (202., 88., 119.),
        (226., 86., 103.),
        (240., 86., 101.),
    ];
    for edge in banks.windows(2) {
        let [(ax, at, ab), (bx, bt, bb)] = [edge[0], edge[1]];
        if x >= ax && x < bx {
            let f = (x - ax) / (bx - ax);
            if y >= at + (bt - at) * f && y < ab + (bb - ab) * f {
                return 3;
            }
            break;
        }
    }
    if [
        (100., 146., 19., 56.),
        (15., 50., 93., 114.),
        (88., 136., 93., 120.),
        (88., 115., 120., 132.),
        (142., 174., 141., 151.),
    ]
    .iter()
    .any(|&(l, r, t, b)| x >= l && x < r && y >= t && y < b)
    {
        return 8;
    }
    if (68.0..84.0).contains(&y)
        || (59.0..78.0).contains(&x) && y >= 75.0
        || (199.0..214.0).contains(&x) && y < 72.0
    {
        return 4;
    }
    0
}
