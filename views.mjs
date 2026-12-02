// Whole-cube reorientation views for the two-phase solver.
//
// The two-phase algorithm is not symmetric: its phase-1 subgroup privileges the U/D axis, so the
// length of the solution it finds depends on how the scrambled cube is oriented. This module builds
// the 24 spatial rotations of a cube at the facelet level. A rotation is applied by physically
// rotating every sticker in 3D and then renaming the colours so the centres sit on their home faces
// again (the facelet string always names centres canonically). The result is an ordinary cube that
// the solver can take as-is; a solution found for the rotated cube maps back to the original cube by
// sending each move's face through the inverse rotation (verified against the checker model: for all
// 24 rotations, mapping a solution back and replaying it on the original cube solves it).
//
// Pure geometry: no clock, no randomness — the views and their order are fixed.

const FACES = 'URFDLB';

// Each facelet gets a 3D cubie position and an outward normal. Face pictures follow cube.mjs's net:
// U is seen with F at the bottom, D with F at the top, R's left edge touches F, L's left edge touches
// B, and B is seen from behind (its left edge is the cube's +x side).
const FACE_DEFS = {
  U: { n: [0, 1, 0], pos: (r, c) => [c - 1, 1, r - 1] },
  R: { n: [1, 0, 0], pos: (r, c) => [1, 1 - r, 1 - c] },
  F: { n: [0, 0, 1], pos: (r, c) => [c - 1, 1 - r, 1] },
  D: { n: [0, -1, 0], pos: (r, c) => [c - 1, -1, 1 - r] },
  L: { n: [-1, 0, 0], pos: (r, c) => [-1, 1 - r, c - 1] },
  B: { n: [0, 0, -1], pos: (r, c) => [1 - c, 1 - r, -1] },
};

const DIR = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const LETTER_OF_DIR = new Map(Object.entries(DIR).map(([k, v]) => [v.join(','), k]));

const FACELETS = [];
for (const f of FACES) {
  for (let i = 0; i < 9; i++) FACELETS.push({ pos: FACE_DEFS[f].pos((i / 3) | 0, i % 3), n: FACE_DEFS[f].n });
}
const key = (p, n) => p.join(',') + '|' + n.join(',');
const INDEX_OF = new Map(FACELETS.map((fl, i) => [key(fl.pos, fl.n), i]));

/** A view built from a 3x3 rotation matrix M (M[i][j] = component i of the image of basis vector j). */
function makeView(M) {
  const fwd = (v) => [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2],
  ];
  const inv = (v) => [
    M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2],
    M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2],
    M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2],
  ];
  const rename = (ch) => LETTER_OF_DIR.get(fwd(DIR[ch]).join(','));
  const perm = new Array(54);
  for (let i = 0; i < 54; i++) perm[i] = INDEX_OF.get(key(fwd(FACELETS[i].pos), fwd(FACELETS[i].n)));
  return {
    /** The rotated + recoloured facelet string. */
    applyToString(s) {
      const out = new Array(54);
      for (let i = 0; i < 54; i++) out[perm[i]] = rename(s[i]);
      return out.join('');
    },
    /** Maps a move made on the rotated cube back to the original cube (inverse rotation of its face). */
    mapMoveBack(m) {
      const f = FACES[(m / 3) | 0];
      return FACES.indexOf(LETTER_OF_DIR.get(inv(DIR[f]).join(','))) * 3 + (m % 3);
    },
  };
}

/** All 24 rotation views, in a fixed order. */
export function allViews() {
  const axes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const views = [];
  for (const ix of axes) {
    for (const iy of axes) {
      if (ix.some((v, k) => v !== 0 && iy[k] !== 0)) continue; // images of x and y must be perpendicular
      const iz = [
        ix[1] * iy[2] - ix[2] * iy[1],
        ix[2] * iy[0] - ix[0] * iy[2],
        ix[0] * iy[1] - ix[1] * iy[0],
      ];
      views.push(makeView([
        [ix[0], iy[0], iz[0]],
        [ix[1], iy[1], iz[1]],
        [ix[2], iy[2], iz[2]],
      ]));
    }
  }
  return views;
}
