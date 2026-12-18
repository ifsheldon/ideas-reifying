import { expect, test } from "bun:test";
import {
  decodeRing,
  decodeTorus,
  FACES,
  horizontal,
  RING_SIZE,
  SIDE,
  vertical,
} from "../src/lib/diagrams/qec-decoding";

test("the ring corrects the minority pattern for every syndrome, including an unlit ring", () => {
  for (let mask = 0; mask < 1 << RING_SIZE; mask++) {
    const error = Uint8Array.from({ length: RING_SIZE }, (_, q) => (mask >> q) & 1);
    const { logical, correction, lit, pairs } = decodeRing(error);
    const majority = error.reduce((sum, bit) => sum + bit, 0) > RING_SIZE / 2;
    expect(logical).toBe(majority);
    expect(pairs.flat().sort()).toEqual([...lit].sort());
    for (const [q, bit] of error.entries()) {
      expect(correction.has(q)).toBe(Boolean(bit) !== majority);
    }
  }
});

function torusError(...edges: number[]) {
  const error = new Uint8Array(2 * FACES);
  for (const edge of edges) error[edge] ^= 1;
  return error;
}

test("the distance-five torus corrects every one- and two-qubit error, including across seams", () => {
  for (let a = 0; a < 2 * FACES; a++) {
    for (let b = a; b < 2 * FACES; b++) {
      const edges = a === b ? [a] : [a, b];
      const { correction, logical, lit } = decodeTorus(torusError(...edges));
      expect(logical).toBe(false);
      expect(correction.size).toBe(edges.length);
      expect(decodeTorus(torusError(...correction)).lit).toEqual(lit);
    }
  }
});

test("different paths with the same ends can leave a harmless vertex check or a logical loop", () => {
  const corner = decodeTorus(torusError(horizontal(2, 1), vertical(2, 2)));
  expect(corner.correction).toEqual(new Set([vertical(1, 2), horizontal(2, 2)]));
  expect(corner.logical).toBe(false);

  const long = decodeTorus(torusError(vertical(2, 1), vertical(2, 2), vertical(2, 3)));
  expect(long.correction).toEqual(new Set([vertical(2, 4), vertical(2, 0)]));
  expect(long.logical).toBe(true);
});

test("zero syndrome hides one winding but two parallel windings cancel", () => {
  for (const loop of [
    (i: number) => Array.from({ length: SIDE }, (_, j) => vertical(i, j)),
    (i: number) => Array.from({ length: SIDE }, (_, j) => horizontal(j, i)),
  ]) {
    const one = decodeTorus(torusError(...loop(0)));
    expect(one.lit).toEqual([]);
    expect(one.logical).toBe(true);
    const two = decodeTorus(torusError(...loop(0), ...loop(1)));
    expect(two.lit).toEqual([]);
    expect(two.logical).toBe(false);
  }
});

test("a globally shortest pairing can skip the nearest lit face", () => {
  const { lit, correction } = decodeTorus(torusError(horizontal(0, 0), horizontal(1, 0), horizontal(2, 1)));
  // Pairing 5 with 6 costs one edge but leaves 11 and 20 three edges apart.
  // Pairing 5 with 20 across the seam and 6 with 11 costs only three in total.
  expect(lit).toEqual([5, 6, 11, 20]);
  expect(correction.size).toBe(3);
  expect(decodeTorus(torusError(...correction)).lit).toEqual(lit);
});

test("a maximum-size syndrome pairs 24 faces with just 12 edges", () => {
  const edges = [horizontal(1, 4), horizontal(3, 4)];
  for (let i = 0; i < SIDE; i++) edges.push(vertical(i, 1), vertical(i, 3));
  const { lit, correction } = decodeTorus(torusError(...edges));
  expect(lit.length).toBe(24);
  expect(correction.size).toBe(12);
  expect(decodeTorus(torusError(...correction)).lit).toEqual(lit);
});
