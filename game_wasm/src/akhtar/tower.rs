pub const EPS: f64 = 1e-6;
pub type Mat2 = [[f64; 2]; 2];
pub type Vec3 = [f64; 3];

/// Hanya menguji ketertutupan pada sampel yang menjadi anggota.
pub fn is_subspace_under_samples(
    in_set: impl Fn(Vec3) -> bool,
    samples: &[Vec3],
    scalars: &[f64],
) -> bool {
    if !in_set([0.; 3]) || scalars.iter().any(|s| !s.is_finite()) {
        return false;
    }
    let members: Vec<_> = samples.iter().copied().filter(|&v| in_set(v)).collect();
    members.iter().all(|&u| {
        scalars.iter().all(|s| in_set(u.map(|x| x * s)))
            && members
                .iter()
                .all(|v| in_set(std::array::from_fn(|j| u[j] + v[j])))
    })
}

pub fn gram_schmidt_3d(v1: Vec3, v2: Vec3, v3: Vec3) -> Option<[Vec3; 3]> {
    let mut basis = [[0.; 3]; 3];
    for (i, mut v) in [v1, v2, v3].into_iter().enumerate() {
        if !v.iter().all(|x| x.is_finite()) {
            return None;
        }
        // Koreksi kedua menghilangkan sisa proyeksi akibat pembulatan.
        for _ in 0..2 {
            for e in &basis[..i] {
                let proj: f64 = v.iter().zip(e).map(|(x, y)| x * y).sum();
                for (x, &y) in v.iter_mut().zip(e) {
                    *x -= proj * y;
                }
            }
        }
        let norm = v[0].hypot(v[1]).hypot(v[2]);
        if !norm.is_finite() || norm <= EPS {
            return None;
        }
        basis[i] = v.map(|x| x / norm);
    }
    Some(basis)
}

pub fn apply_linear_transform(col0: [f64; 2], col1: [f64; 2], v: [f64; 2]) -> [f64; 2] {
    std::array::from_fn(|i| col0[i] * v[0] + col1[i] * v[1])
}

pub fn apply_matrix_operator(a: Mat2, m: Mat2, b: Mat2) -> Mat2 {
    // Ikuti tiap kolom B. Tindakan pertama M, lalu A.
    let apply = |matrix: Mat2, v| {
        apply_linear_transform(
            [matrix[0][0], matrix[1][0]],
            [matrix[0][1], matrix[1][1]],
            v,
        )
    };
    let col = |j: usize| apply(a, apply(m, [b[0][j], b[1][j]]));
    let [u, v] = [col(0), col(1)];
    [[u[0], v[0]], [u[1], v[1]]]
}

pub fn eigenvalues_2x2(a: Mat2) -> Option<(f64, f64)> {
    if !a.iter().flatten().all(|x| x.is_finite()) {
        return None;
    }
    let [[x, b], [c, y]] = a;
    let disc = (x - y) * (x - y) + 4. * b * c;
    if disc < -EPS || !disc.is_finite() {
        return None;
    }
    let mid = x / 2. + y / 2.;
    let offset = if disc.abs() <= EPS {
        0.
    } else {
        disc.sqrt() / 2.
    };
    Some((mid - offset, mid + offset))
}

pub fn eigenspace_basis_2x2(a: Mat2, lambda: f64) -> Option<[f64; 2]> {
    let (lo, hi) = eigenvalues_2x2(a)?;
    if !lambda.is_finite() || (lambda - lo).abs().min((lambda - hi).abs()) > EPS {
        return None;
    }
    let [[x, b], [c, y]] = a;
    // Pilih baris terpanjang dari A - λI, kemudian ambil arah tegak lurusnya.
    let (u, v) = if (x - lambda).hypot(b) >= c.hypot(y - lambda) {
        (x - lambda, b)
    } else {
        (c, y - lambda)
    };
    let length = u.hypot(v);
    let e = if length <= EPS {
        [1., 0.]
    } else {
        [-v / length, u / length]
    };
    verify_eigenvector(a, lambda, e, EPS).then_some(e)
}

pub fn verify_eigenvector(a: Mat2, lambda: f64, v: [f64; 2], tol: f64) -> bool {
    if tol < 0.
        || !tol.is_finite()
        || !lambda.is_finite()
        || !a.iter().flatten().chain(&v).all(|x| x.is_finite())
        || v[0].hypot(v[1]) <= EPS
    {
        return false;
    }
    // Skala yang sama pada kedua ruas mencegah luapan pada vektor besar.
    let scale = v[0].abs().max(v[1].abs());
    let [x, y] = v.map(|n| n / scale);
    let [u, w] = a.map(|r| r[0] * x + r[1] * y);
    let err = (u - lambda * x).hypot(w - lambda * y);
    err.is_finite() && err <= tol * x.hypot(y)
}

#[cfg(test)]
mod tests;

#[cfg(test)]
mod uji_menara {
    use super::*;

    #[test]
    fn l2_laser_bergerak_ke_kanan() {
        let av = apply_linear_transform([2., 1.], [1., 2.], [2., -1.]);
        assert_eq!(av, [3., 0.]);
        assert_eq!(
            apply_linear_transform([2., 1.], [1., 2.], [-2., 1.]),
            [-3., 0.]
        );
    }

    #[test]
    fn l1_kristal_hampir_sejajar_tetap_ortonormal() {
        let [a, b, c] = gram_schmidt_3d([1., 1., 0.], [1., 1.00002, 0.], [1., 1., 2.]).unwrap();
        for (p, q) in [(a, b), (b, c), (a, c)] {
            assert!(p.iter().zip(q).map(|(x, y)| x * y).sum::<f64>().abs() < 1e-12);
            assert!((q[0].hypot(q[1]).hypot(q[2]) - 1.).abs() < 1e-12);
        }
    }
}
