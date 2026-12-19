// Akhtar menangani brankas (B1) dan arah lift (B3).
pub use crate::akhtar::matrix_lab::cross_product_3d;
pub(crate) use crate::akhtar::matrix_lab::Matrix as SafeMatrix;

// Kemal menangani kalibrasi SPL (B2) dan rank, nulitas, serta transpos (B4).
pub use crate::kemal::matrix_lab::{
    solve_spl_homogen, solve_spl_non_homogen, HomogenSolution, Matrix, NonHomogenSolution, EPS,
};

#[cfg(test)]
mod tests;
