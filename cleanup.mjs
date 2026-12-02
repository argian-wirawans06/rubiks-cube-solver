// Solution post-processing: shorten a move sequence without changing the cube it produces.
//
// Two facts do the work: turns of opposite faces (U/D, R/L, F/B) act on disjoint cubies, so they
// commute; and two turns of the same face merge into one (or cancel). Whenever an opposite-face turn
// sits between two turns of the same face, swapping it past one of them makes the pair adjacent so
// they can merge. Repeat to a fixed point. Deterministic, and the caller re-verifies the result
// still solves the cube before using it.

const face = (m) => (m / 3) | 0;
const quarters = (m) => [1, 2, 3][m % 3]; // quarter turns: clockwise 1, half 2, counter-clockwise 3
const fromQuarters = (f, q) => f * 3 + [1, 2, 3].indexOf(q);

export function cleanup(moves) {
  const mv = moves.slice();
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i + 1 < mv.length; i++) {
      if (face(mv[i]) === face(mv[i + 1])) {
        const q = (quarters(mv[i]) + quarters(mv[i + 1])) % 4;
        if (q === 0) mv.splice(i, 2);
        else mv.splice(i, 2, fromQuarters(face(mv[i]), q));
        changed = true;
        break;
      }
    }
    if (changed) continue;
    for (let i = 0; i + 2 < mv.length; i++) {
      if (face(mv[i]) === face(mv[i + 2]) && Math.abs(face(mv[i]) - face(mv[i + 1])) === 3) {
        const t = mv[i + 1];
        mv[i + 1] = mv[i + 2];
        mv[i + 2] = t;
        changed = true;
        break;
      }
    }
  }
  return mv;
}
