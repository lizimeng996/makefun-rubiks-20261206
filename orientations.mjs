// Proper cube rotations: rotate both sticker positions and colour names.
// This fixes the solved state and maps clockwise face turns to clockwise turns.
import { Cube } from './cube.mjs';

const normals = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
const faces = 'URFDLB';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const stickers = [];
for (let f = 0; f < 6; f++) for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
  const positions = [[c - 1, 1, r - 1], [1, 1 - r, 1 - c], [c - 1, 1 - r, 1],
    [c - 1, -1, 1 - r], [-1, 1 - r, c - 1], [1 - c, 1 - r, -1]];
  stickers.push({ normal: normals[f], position: positions[f] });
}
const key = (n, p) => n.join(',') + ':' + p.join(',');
const lookup = new Map(stickers.map((s, i) => [key(s.normal, s.position), i]));

export const orientations = [];
for (const up of normals) for (const front of normals) {
  if (dot(up, front) !== 0) continue;
  const right = cross(up, front);
  const rotate = (v) => [0, 1, 2].map(i => right[i] * v[0] + up[i] * v[1] + front[i] * v[2]);
  const faceMap = normals.map(n => normals.findIndex(t => dot(t, rotate(n)) === 1));
  const inverseFaces = [];
  for (let f = 0; f < 6; f++) inverseFaces[faceMap[f]] = f;
  const permutation = stickers.map(s => lookup.get(key(rotate(s.normal), rotate(s.position))));
  orientations.push({
    faceMap, inverseFaces, permutation,
    transform(cube) {
      const source = cube.toFacelets();
      const target = new Array(54);
      for (let i = 0; i < 54; i++) target[permutation[i]] = faces[faceMap[faces.indexOf(source[i])]];
      const result = Cube.fromFacelets(target.join(''));
      if (result === null) throw new Error('Invalid cube rotation');
      return result;
    },
    restore(moves) {
      return moves.map(m => inverseFaces[(m / 3) | 0] * 3 + m % 3);
    },
  });
}
// Keep the unrotated cube first, so its cheap solution matches the house view.
const identity = orientations.findIndex(o => o.faceMap.every((f, i) => f === i));
[orientations[0], orientations[identity]] = [orientations[identity], orientations[0]];

export function inverse(cube) {
  const result = new Cube();
  for (let i = 0; i < 8; i++) {
    result.cp[cube.cp[i]] = i;
    result.co[cube.cp[i]] = (3 - cube.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    result.ep[cube.ep[i]] = i;
    result.eo[cube.ep[i]] = cube.eo[i];
  }
  return result;
}

export function inverseMoves(moves) {
  return moves.slice().reverse().map(m => ((m / 3) | 0) * 3 + 2 - m % 3);
}
