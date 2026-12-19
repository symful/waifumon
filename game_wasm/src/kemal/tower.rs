pub const EPS: f64 = 1e-6;
pub type Mat2 = [[f64; 2]; 2];
pub type Vec3 = [f64; 3];

pub fn is_subspace_under_samples(
    in_set: impl Fn(Vec3) -> bool,
    samples: &[Vec3],
    scalars: &[f64],
) -> bool {
    if scalars.iter().any(|s| !s.is_finite()) || !in_set([0.; 3]) {
        return false;
    }
    let mut anggota = Vec::<Vec3>::new();
    for &v in samples {
        if !in_set(v) {
            continue;
        }
        for &k in scalars {
            if !in_set(v.map(|x| x * k)) {
                return false;
            }
        }
        // Penjumlahan komutatif. Cukup cek satu kali per pasangan termasuk v + v.
        anggota.push(v);
        for u in &anggota {
            if !in_set([u[0] + v[0], u[1] + v[1], u[2] + v[2]]) {
                return false;
            }
        }
    }
    true
}

fn titik(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
fn satuan(v: Vec3) -> Option<Vec3> {
    let n = v[0].hypot(v[1]).hypot(v[2]);
    if n <= EPS || !n.is_finite() {
        return None;
    }
    Some(v.map(|x| x / n))
}
pub fn gram_schmidt_3d(v1: Vec3, v2: Vec3, v3: Vec3) -> Option<[Vec3; 3]> {
    // Gram-Schmidt klasik dengan satu langkah koreksi untuk arah ketiga.
    let p = satuan(v1)?;
    let proj = titik(v2, p);
    let q = satuan(std::array::from_fn(|i| v2[i] - proj * p[i]))?;
    let (x, y) = (titik(v3, p), titik(v3, q));
    let mut s = std::array::from_fn(|i| v3[i] - x * p[i] - y * q[i]);
    let (dx, dy) = (titik(s, p), titik(s, q));
    for i in 0..3 {
        s[i] -= dx * p[i] + dy * q[i];
    }
    Some([p, q, satuan(s)?])
}

pub fn apply_linear_transform(col0: [f64; 2], col1: [f64; 2], v: [f64; 2]) -> [f64; 2] {
    let [x, y] = v;
    [col0[0] * x + col1[0] * y, col0[1] * x + col1[1] * y]
}

pub fn apply_matrix_operator(a: Mat2, m: Mat2, b: Mat2) -> Mat2 {
    // Tiap baris dikalikan M dulu, lalu B.
    fn kanan([x, y]: [f64; 2], r: Mat2) -> [f64; 2] {
        [x * r[0][0] + y * r[1][0], x * r[0][1] + y * r[1][1]]
    }
    a.map(|row| kanan(kanan(row, m), b))
}

pub fn eigenvalues_2x2(a: Mat2) -> Option<(f64, f64)> {
    let [[p, q], [r, s]] = a;
    if !a.iter().flatten().all(|x| x.is_finite()) {
        return None;
    }
    let trace = p + s;
    let det = p.mul_add(s, -q * r);
    let disc = (p - s).mul_add(p - s, 4. * q * r);
    if !disc.is_finite() || !trace.is_finite() || disc < -EPS {
        return None;
    }
    if disc.abs() <= EPS {
        return Some((trace / 2., trace / 2.));
    }
    // Pilih akar bermagnitudo besar agar tidak mengurangkan dua bilangan hampir sama.
    // Hasil kali kedua akar sama dengan determinan.
    let utama = trace * 0.5 + disc.sqrt().copysign(trace) * 0.5;
    let lain = det / utama;
    if !lain.is_finite() || !utama.is_finite() {
        return None;
    }
    Some((utama.min(lain), utama.max(lain)))
}

pub fn eigenspace_basis_2x2(a: Mat2, lambda: f64) -> Option<[f64; 2]> {
    let (low, high) = eigenvalues_2x2(a)?;
    if !lambda.is_finite() || ((lambda - low).abs() > EPS && (lambda - high).abs() > EPS) {
        return None;
    }
    let [[p, q], [r, s]] = a;
    let rows = [[p - lambda, q], [r, s - lambda]];
    // Untuk persamaan ax + by = 0, pilih koefisien terbesar sebagai pembagi.
    let mut arah = [1., 0.];
    let mut besar = 0.;
    for [x, y] in rows {
        if x.abs() > besar {
            arah = [-y / x, 1.];
            besar = x.abs();
        }
        if y.abs() > besar {
            arah = [1., -x / y];
            besar = y.abs();
        }
    }
    verify_eigenvector(a, lambda, arah, EPS).then_some(arah)
}

pub fn verify_eigenvector(a: Mat2, lambda: f64, v: [f64; 2], tol: f64) -> bool {
    if tol < 0.
        || !tol.is_finite()
        || !lambda.is_finite()
        || a.iter().flatten().chain(&v).any(|x| !x.is_finite())
    {
        return false;
    }
    if v[0].hypot(v[1]) <= EPS {
        return false;
    }
    // Bagi dengan komponen terbesar sebelum menghitung residu relatif.
    let k = v[0].abs().max(v[1].abs());
    let [x, y] = v.map(|z| z / k);
    let [[p, q], [r, s]] = a;
    let rx = (p - lambda) * x + q * y;
    let ry = r * x + (s - lambda) * y;
    let relatif = rx.hypot(ry) / x.hypot(y);
    relatif.is_finite() && relatif <= tol
}

#[cfg(test)]
mod tests;

#[cfg(test)]
mod uji_perisai {
    use super::*;
    #[test]
    fn l3_perisai_menolak_pasangan_tertukar() {
        let a = [[4., 1.], [2., 3.]];
        let (kecil, besar) = eigenvalues_2x2(a).unwrap();
        assert_eq!((kecil, besar), (2., 5.));
        for (l, v) in [(kecil, [-2., 4.]), (besar, [3., 3.])] {
            assert!(verify_eigenvector(a, l, v, EPS));
            assert!(!verify_eigenvector(a, 7. - l, v, EPS));
        }
    }
    #[test]
    fn nilai_eigen_kecil_tidak_hilang() {
        let a = [[1e12, 0.], [0., 1e-5]];
        let (kecil, besar) = eigenvalues_2x2(a).unwrap();
        assert!((kecil - 1e-5).abs() < 1e-15);
        assert_eq!(besar, 1e12);
    }
}
