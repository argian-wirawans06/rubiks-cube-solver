# Rubik's Cube solver — multi-view two-phase entry

`main.ts` solves every instance in `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt`.

- **Engine**: Kociemba's two-phase algorithm (`cube.mjs`, `twophase.mjs` — cubie model, coordinates,
  move and pruning tables generated at startup; derived from cubejs under MIT, see `LICENSE`/`NOTICE`).
- **Improvement sweep**: the search is repeated over all 24 whole-cube rotations (`views.mjs`) and
  over the inverse cube, each attempt node-budgeted and asked only for a solution shorter than the
  best so far; the shortest verified solution wins.
- **Cleanup**: `cleanup.mjs` merges same-face turns made adjacent by commuting opposite-face turns.
- **Determinism**: budgets are counted in search nodes, never by the clock; no randomness, no clock
  reads, no network. Two runs write identical bytes.
