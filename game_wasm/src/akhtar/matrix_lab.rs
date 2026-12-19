pub const EPS: f64 = 1e-6;

#[derive(Clone, Debug, PartialEq)]
pub struct Matrix {
    pub rows: usize,
    pub cols: usize,
    pub data: Vec<f64>,
}
#[derive(Clone, Debug, PartialEq)]
pub enum NonHomogenSolution {
    Unique(Vec<f64>),
    Infinite,
    Inconsistent,
}
#[derive(Clone, Debug, PartialEq)]
pub enum HomogenSolution {
    TrivialOnly,
    NonTrivial(Vec<f64>),
}

impl Matrix {
    pub fn new(rows: usize, cols: usize, data: Vec<f64>) -> Self {
        assert_eq!(rows.checked_mul(cols), Some(data.len()));
        Self { rows, cols, data }
    }
    pub fn get(&self, row: usize, col: usize) -> f64 {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col]
    }
    pub fn set(&mut self, row: usize, col: usize, value: f64) {
        assert!(row < self.rows && col < self.cols);
        self.data[row * self.cols + col] = value;
    }
    pub fn multiply(&self, rhs: &Matrix) -> Option<Matrix> {
        if self.cols != rhs.rows {
            return None;
        }
        // Tiap kolom kanan dibaca sebagai satu baris yang berurutan.
        let cols = rhs.transpose();
        let mut data = Vec::with_capacity(self.rows.checked_mul(rhs.cols)?);
        for i in 0..self.rows {
            let u = self.row(i);
            for j in 0..rhs.cols {
                data.push(u.iter().zip(cols.row(j)).map(|(a, b)| a * b).sum());
            }
        }
        Some(Self::new(self.rows, rhs.cols, data))
    }

    fn row(&self, i: usize) -> &[f64] {
        &self.data[i * self.cols..(i + 1) * self.cols]
    }

    pub fn transpose(&self) -> Matrix {
        let mut t = Matrix::new(self.cols, self.rows, vec![0.; self.data.len()]);
        for i in 0..self.rows {
            for j in 0..self.cols {
                t.set(j, i, self.get(i, j));
            }
        }
        t
    }

    fn augment(&self, extra: usize, value: impl Fn(usize, usize) -> f64) -> Matrix {
        let mut data = Vec::with_capacity(self.rows * (self.cols + extra));
        for i in 0..self.rows {
            data.extend_from_slice(self.row(i));
            data.extend((0..extra).map(|j| value(i, j)));
        }
        Matrix::new(self.rows, self.cols + extra, data)
    }

    // Gauss-Jordan dengan pivot parsial. Kolom tambahan ikut diubah,
    // tetapi hanya kolom koefisien yang boleh menjadi pivot.
    fn reduce(&mut self, variables: usize) -> (Vec<usize>, f64) {
        let mut pivots = vec![];
        let mut det = 1.;
        for col in 0..variables {
            let row = pivots.len();
            let Some(best) = (row..self.rows)
                .max_by(|&a, &b| self.get(a, col).abs().total_cmp(&self.get(b, col).abs()))
            else {
                break;
            };
            let p = self.get(best, col);
            if p.abs() <= EPS {
                continue;
            }
            if row != best {
                for j in 0..self.cols {
                    self.data.swap(row * self.cols + j, best * self.cols + j);
                }
                det = -det;
            }
            det *= p;
            let begin = row * self.cols;
            for x in &mut self.data[begin..begin + self.cols] {
                *x /= p;
            }
            // Setiap OBE juga berlaku di sisi kanan [A | I] atau [A | b].
            let (atas, rest) = self.data.split_at_mut(begin);
            let (pivot, bawah) = rest.split_at_mut(self.cols);
            for other in atas
                .chunks_exact_mut(self.cols)
                .chain(bawah.chunks_exact_mut(self.cols))
            {
                let k = other[col];
                if k == 0.0 {
                    continue;
                }
                for (x, &y) in other.iter_mut().zip(pivot.iter()) {
                    *x -= k * y;
                }
                other[col] = 0.0;
            }
            pivots.push(col);
        }
        (pivots, det)
    }

    pub fn det_obe(&self) -> Option<f64> {
        if self.rows != self.cols || !self.data.iter().all(|x| x.is_finite()) {
            return None;
        }
        let (p, d) = self.clone().reduce(self.cols);
        Some(if p.len() == self.cols { d } else { 0. })
    }

    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        let n = self.cols;
        if self.rows != n || !self.data.iter().all(|x| x.is_finite()) {
            return None;
        }
        let mut aug = self.augment(n, |i, j| if i == j { 1. } else { 0. });
        if aug.reduce(n).0.len() != n {
            return None;
        }
        let mut result = self.clone();
        for i in 0..n {
            for j in 0..n {
                result.set(i, j, aug.get(i, n + j));
            }
        }
        Some(result)
    }

    pub fn rank_and_nullity(&self) -> (usize, usize) {
        let rank = self.clone().reduce(self.cols).0.len();
        (rank, self.cols - rank)
    }
}

pub fn solve_spl_non_homogen(a: &Matrix, b: &[f64]) -> NonHomogenSolution {
    use NonHomogenSolution::*;
    if a.rows != b.len() || !a.data.iter().chain(b).all(|x| x.is_finite()) {
        return Inconsistent;
    }
    let mut aug = a.augment(1, |i, _| b[i]);
    let pivots = aug.reduce(a.cols).0;
    if (pivots.len()..a.rows).any(|i| aug.get(i, a.cols).abs() > EPS) {
        return Inconsistent;
    }
    if pivots.len() < a.cols {
        return Infinite;
    }
    Unique((0..a.cols).map(|i| aug.get(i, a.cols)).collect())
}

pub fn solve_spl_homogen(a: &Matrix) -> HomogenSolution {
    let mut reduced = a.clone();
    let pivots = reduced.reduce(a.cols).0;
    let Some(free) = (0..a.cols).find(|col| pivots.binary_search(col).is_err()) else {
        return HomogenSolution::TrivialOnly;
    };
    let mut x = vec![0.; a.cols];
    x[free] = 1.;
    for (i, &j) in pivots.iter().enumerate() {
        x[j] = -reduced.get(i, free);
    }
    HomogenSolution::NonTrivial(x)
}

pub fn cross_product_3d(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

#[cfg(test)]
mod tests;

#[cfg(test)]
mod uji_lift {
    use super::*;

    #[test]
    fn b3_normal_lift_tegak_lurus_bidang() {
        let a = [2., -1., 3.];
        let b = [1., 4., -2.];
        let arah = cross_product_3d(a, b);
        assert_eq!(arah, [-10., 7., 9.]);
        let bidang = Matrix::new(2, 3, [a, b].concat());
        let kolom = Matrix::new(3, 1, arah.to_vec());
        assert_eq!(bidang.multiply(&kolom).unwrap().data, vec![0., 0.]);
        assert_eq!(cross_product_3d(b, a), arah.map(|x| -x));
    }

    #[test]
    fn b2_variabel_bebas_di_kolom_pertama() {
        let a = Matrix::new(2, 3, vec![0., 2., -3., 0., 1., 1.]);
        assert_eq!(a.rank_and_nullity(), (2, 1));
        let HomogenSolution::NonTrivial(v) = solve_spl_homogen(&a) else {
            panic!()
        };
        assert!(v[0].abs() > EPS);
        assert!(v[1].abs() <= EPS && v[2].abs() <= EPS);
    }
}
