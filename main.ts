// Deterministic two-phase portfolio. Every cube first gets the house-style
// fallback; fixed search-node allowances then improve its length. See NOTICE.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { orientations, inverse, inverseMoves } from './orientations.mjs';

const input = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Rotations about the same phase-two axis mainly change traversal order.
// Use one representative of each of the three axes, in both directions.
const axes = [];
for (const orientation of orientations) {
  if (!axes.some(o => o.inverseFaces[0] % 3 === orientation.inverseFaces[0] % 3)) {
    axes.push(orientation);
  }
}

function writeSolution(id, moves) {
  mkdirSync(join(output, id), { recursive: true });
  writeFileSync(join(output, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}

initTables();
const instances = [];
for (const entry of readdirSync(input, { withFileTypes: true }).filter(e => e.isDirectory()).sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
  const id = entry.name;
  const cube = Cube.fromFacelets(readFileSync(join(input, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const fallback = solve(cube, { maxLength: 22, first: true }).moves;
  if (fallback === null || !cube.clone().apply(fallback).isSolved()) throw new Error(`No fallback for ${id}`);
  instances.push({ id, cube, best: fallback });
  writeSolution(id, fallback);
}

for (const instance of instances) {
  const { cube } = instance;
  const inverted = inverse(cube);
  const improve = (view, orientation, backwards, nodes, maxPhase2) => {
    // Short answers need no further portfolio passes. The stronger phase-one
    // bound lets the longer answers use smaller, fixed node allowances too.
    if (instance.best.length <= 16) return;
    const result = solve(orientation.transform(view), {
      maxLength: instance.best.length - 1, nodes, maxPhase2,
    });
    if (result.moves === null) return;
    let moves = orientation.restore(result.moves);
    if (backwards) moves = inverseMoves(moves);
    if (moves.length < instance.best.length && cube.clone().apply(moves).isSolved()) instance.best = moves;
  };
  // A broad phase-two pass complements the short phase-two tails below.
  improve(cube, orientations[0], false, 8_000_000, 18);
  for (const backwards of [false, true]) for (const orientation of axes) {
    improve(backwards ? inverted : cube, orientation, backwards, 5_000_000, 10);
  }
  writeSolution(instance.id, instance.best);
}
