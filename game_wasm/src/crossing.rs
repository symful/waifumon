use crate::{basis::coordinates_in_basis, vec2::Vec2};

pub const ITEMS: [(&str, f32, f32); 4] =
    [("A", 1., 2.), ("B", 2., 4.), ("C", 1., 1.), ("D", 1., -1.)];

// 0: missing plates, 1: dependent, 2: wrong coefficients, 3: bridge ready.
pub fn evaluate(mask: u8, a: u8, b: u8, first: f32, second: f32) -> u8 {
    if a >= 4 || b >= 4 || mask & (1 << a) == 0 || mask & (1 << b) == 0 {
        return 0;
    }
    let vector = |id: u8| {
        let (_, x, y) = ITEMS[id as usize];
        Vec2::new(x, y)
    };
    let Some(answer) = coordinates_in_basis(vector(a), vector(b), Vec2::new(4., 2.)) else {
        return 1;
    };
    if (answer.x - first).abs() <= 1e-4 && (answer.y - second).abs() <= 1e-4 {
        3
    } else {
        2
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn bridge_requires_collected_vectors_and_correct_coordinates() {
        assert_eq!(evaluate(3, 2, 3, 3., 1.), 0);
        assert_eq!(evaluate(15, 0, 1, 3., 1.), 1);
        assert_eq!(evaluate(15, 2, 3, 1., 1.), 2);
        assert_eq!(evaluate(15, 2, 3, 3., 1.), 3);
        assert_eq!(evaluate(15, 3, 2, 1., 3.), 3);
        assert_eq!(evaluate(15, 2, 3, f32::NAN, 1.), 2);
    }
}
