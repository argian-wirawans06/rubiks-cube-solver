// Rubik's Cube solver entry: a two-phase (Kociemba) solver searched over every view of the cube.
//
// Strategy, per cube:
//   1. Solve the cube as-is with the two-phase engine (cube.mjs + twophase.mjs, the Kociemba
//      coordinates / move tables / pruning tables as in cubejs, MIT — see NOTICE) and keep that
//      first solution (at most 22 moves) as a guaranteed fallback.
//   2. Improvement sweep: for each of the 24 whole-cube rotations (views.mjs) and for the inverse
//      cube, run the two-phase search again with a fixed node budget, asking only for a solution
//      strictly shorter than the best so far. A solution found in a rotated frame is mapped back
//      move by move; a solution of the inverse cube is reversed and each move inverted. Keep the
//      shortest verified solution.
//   3. Post-process with cleanup.mjs (merge same-face turns made adjacent by commuting
//      opposite-face turns) and keep the result only if it still solves the cube.
//
// Determinism: the search is budgeted in search nodes, never by the clock — this file reads no
// clock, no randomness and nothing but the instance files, so two runs write identical bytes.
// The node budget is sized so the whole 10-cube set finishes well inside the 60-second wall on
// one CPU (measured ~20 s including table generation on the practice set).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { allViews } from './views.mjs';
import { cleanup } from './cleanup.mjs';

const INPUT_DIR = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Search nodes granted to each (view, inverse) attempt of the improvement sweep. */
const NODES_PER_VIEW = 700000;

/** The inverse of a cubie cube: the state that undoes it. */
function inverseCube(cube) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[cube.cp[i]] = i;
    inv.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[cube.ep[i]] = i;
    inv.eo[cube.ep[i]] = cube.eo[i];
  }
  return inv;
}

/** Undoes a solution of the inverse cube: reverse it and invert every move. */
const unmapInverse = (moves) => moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + [2, 1, 0][m % 3]);

const solves = (facelets, moves) => {
  const c = Cube.fromFacelets(facelets);
  return c !== null && c.apply(moves).isSolved();
};

function solveCube(facelets, views) {
  const start = Cube.fromFacelets(facelets);
  if (start === null) throw new Error('cube.txt names no cube');
  const first = solve(start, { maxLength: 22, first: true });
  if (first.moves === null) throw new Error('no solution found for a valid cube');
  let best = first.moves;

  for (const view of views) {
    for (const inverse of [false, true]) {
      if (best.length <= 15) break;
      let viewCube = Cube.fromFacelets(view.applyToString(facelets));
      if (inverse) viewCube = inverseCube(viewCube);
      const r = solve(viewCube, { maxLength: best.length - 1, nodes: NODES_PER_VIEW });
      if (r.moves === null) continue;
      let mapped = r.moves.map((m) => view.mapMoveBack(m));
      if (inverse) mapped = unmapInverse(mapped);
      if (mapped.length < best.length && solves(facelets, mapped)) best = mapped;
    }
  }

  const tidied = cleanup(best);
  if (tidied.length < best.length && solves(facelets, tidied)) best = tidied;
  return best;
}

initTables();
const views = allViews();
for (const id of readdirSync(INPUT_DIR).sort()) {
  const facelets = readFileSync(join(INPUT_DIR, id, 'cube.txt'), 'utf8').trim();
  const moves = solveCube(facelets, views);
  mkdirSync(join(OUTPUT_DIR, id), { recursive: true });
  writeFileSync(join(OUTPUT_DIR, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
