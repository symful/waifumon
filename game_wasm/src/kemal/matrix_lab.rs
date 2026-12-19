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
        let size = self.rows.checked_mul(rhs.cols)?;
        let mut out = Matrix::new(self.rows, rhs.cols, vec![0.0; size]);
        // Baris hasil adalah kombinasi linear dari baris-baris rhs.
        for r in 0..self.rows {
            for k in 0..self.cols {
                let weight = self.get(r, k);
                for j in 0..rhs.cols {
                    out.data[r * rhs.cols + j] += weight * rhs.get(k, j);
                }
            }
        }
        Some(out)
    }

    pub fn transpose(&self) -> Matrix {
        let data = (0..self.cols)
            .flat_map(|c| (0..self.rows).map(move |r| self.get(r, c)))
            .collect();
        Self::new(self.cols, self.rows, data)
    }

    fn finite_square(&self) -> bool {
        self.rows == self.cols && self.data.iter().all(|n| n.is_finite())
    }

    pub fn det_obe(&self) -> Option<f64> {
        if !self.finite_square() {
            return None;
        }
        let f = Eselon::baru(self, None);
        if f.poros.len() != self.cols {
            return Some(0.0);
        }
        let mut det = f.tanda;
        for (i, &j) in f.poros.iter().enumerate() {
            det *= f.baris[i][j];
        }
        Some(det)
    }

    pub fn inverse_gauss_jordan(&self) -> Option<Matrix> {
        if !self.finite_square() {
            return None;
        }
        let n = self.rows;
        let mut identitas = Matrix::new(n, n, vec![0.; n.checked_mul(n)?]);
        for i in 0..n {
            identitas.set(i, i, 1.);
        }
        let mut f = Eselon::baru(self, Some(&identitas));
        if f.poros.len() != n {
            return None;
        }
        // Tahap mundur Gauss-Jordan. Setelah normalisasi, hapus entri di atas pivot.
        for k in (0..n).rev() {
            let (atas, sisa) = f.baris.split_at_mut(k);
            let utama = &mut sisa[0];
            let d = utama[k];
            for x in &mut utama[k..] {
                *x /= d;
            }
            for row in atas {
                let faktor = row[k];
                for j in k..2 * n {
                    row[j] -= faktor * utama[j];
                }
            }
        }
        let data = f
            .baris
            .into_iter()
            .flat_map(|row| row.into_iter().skip(n))
            .collect();
        Some(Matrix::new(n, n, data))
    }

    pub fn rank_and_nullity(&self) -> (usize, usize) {
        let r = Eselon::baru(self, None).poros.len();
        (r, self.cols - r)
    }
}

// Eliminasi maju tanpa menormalkan pivot. Sisi kanan ikut dikenai setiap OBE.
struct Eselon {
    baris: Vec<Vec<f64>>,
    poros: Vec<usize>,
    tanda: f64,
}

impl Eselon {
    fn baru(a: &Matrix, kanan: Option<&Matrix>) -> Self {
        let mut baris: Vec<Vec<f64>> = (0..a.rows)
            .map(|i| {
                let mut row = a.data[i * a.cols..(i + 1) * a.cols].to_vec();
                if let Some(b) = kanan {
                    row.extend_from_slice(&b.data[i * b.cols..(i + 1) * b.cols]);
                }
                row
            })
            .collect();
        let mut tanda = 1.;
        let mut poros = Vec::new();
        for col in 0..a.cols {
            let k = poros.len();
            if k == a.rows {
                break;
            }
            let mut pilih = k;
            for i in k + 1..a.rows {
                if baris[i][col].abs() > baris[pilih][col].abs() {
                    pilih = i;
                }
            }
            if baris[pilih][col].abs() <= EPS {
                continue;
            }
            if k != pilih {
                baris.swap(k, pilih);
                tanda = -tanda;
            }
            let (selesai, bawah) = baris.split_at_mut(k + 1);
            let pivot = &selesai[k];
            for row in bawah {
                let rasio = row[col] / pivot[col];
                row[col] = 0.;
                for j in col + 1..row.len() {
                    row[j] -= rasio * pivot[j];
                }
            }
            poros.push(col);
        }
        Self {
            baris,
            poros,
            tanda,
        }
    }

    fn substitusi(&self, n: usize, bebas: Option<usize>) -> Vec<f64> {
        let mut x = vec![0.; n];
        if let Some(free) = bebas {
            x[free] = 1.;
        }
        for (i, &k) in self.poros.iter().enumerate().rev() {
            let row = &self.baris[i];
            let mut s = row.get(n).copied().unwrap_or(0.);
            for j in k + 1..n {
                s -= row[j] * x[j];
            }
            x[k] = s / row[k];
        }
        x
    }
}

pub fn solve_spl_non_homogen(a: &Matrix, b: &[f64]) -> NonHomogenSolution {
    use NonHomogenSolution::*;
    if b.len() != a.rows || a.data.iter().chain(b).any(|t| !t.is_finite()) {
        return Inconsistent;
    }
    let rhs = Matrix::new(b.len(), 1, b.to_vec());
    let f = Eselon::baru(a, Some(&rhs));
    let rank = f.poros.len();
    if f.baris[rank..].iter().any(|row| row[a.cols].abs() > EPS) {
        Inconsistent
    } else if rank < a.cols {
        Infinite
    } else {
        Unique(f.substitusi(a.cols, None))
    }
}

pub fn solve_spl_homogen(a: &Matrix) -> HomogenSolution {
    let f = Eselon::baru(a, None);
    let mut bebas = vec![true; a.cols];
    for &k in &f.poros {
        bebas[k] = false;
    }
    match bebas.iter().rposition(|&v| v) {
        Some(j) => HomogenSolution::NonTrivial(f.substitusi(a.cols, Some(j))),
        None => HomogenSolution::TrivialOnly,
    }
}

pub fn cross_product_3d(a: [f64; 3], b: [f64; 3]) -> [f64; 3] {
    std::array::from_fn(|i| {
        let j = (i + 1) % 3;
        let k = (i + 2) % 3;
        a[j] * b[k] - a[k] * b[j]
    })
}

#[cfg(test)]
mod tests;

#[cfg(test)]
mod uji_skill {
    use super::*;

    #[test]
    fn b4_satu_pivot_dua_parameter_bebas() {
        let a = Matrix::new(2, 3, vec![1., 2., -1., 2., 4., -2.]);
        assert_eq!(a.rank_and_nullity(), (1, 2));
        assert_eq!(a.transpose().data, [1., 2., 2., 4., -1., -2.]);
        for v in [[-2., 1., 0.], [1., 0., 1.]] {
            let x = Matrix::new(3, 1, v.to_vec());
            assert_eq!(a.multiply(&x).unwrap().data, [0., 0.]);
        }
    }

    #[test]
    fn dua_pertukaran_baris_mempertahankan_tanda() {
        let a = Matrix::new(3, 3, vec![0., 0., 2., 3., 0., 0., 0., 4., 0.]);
        assert_eq!(a.det_obe(), Some(24.));
        let inv = a.inverse_gauss_jordan().unwrap();
        assert_eq!(
            a.multiply(&inv).unwrap().data,
            [1., 0., 0., 0., 1., 0., 0., 0., 1.]
        );
    }
}
