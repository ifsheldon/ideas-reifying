// Each decoder sees only lit checks. The figure compares its correction with the
// actual flips afterwards to distinguish a stabilizer from a logical operator.
export const RING_SIZE = 9;
export const SIDE = 5;
export const FACES = SIDE * SIDE;

type Pair = [number, number];

export function decodeRing(error: Uint8Array) {
  const lit = Array.from(error.keys()).filter((i) => error[i] !== error[(i + 1) % RING_SIZE]);
  // In cyclic order there are two ways to pair adjacent endpoints.
  function pairing(offset: number) {
    const pairs: Pair[] = [];
    const correction = new Set<number>();
    for (let i = 0; i < lit.length; i += 2) {
      const a = lit[i + offset];
      const b = lit[(i + offset + 1) % lit.length];
      pairs.push([a, b]);
      // c_a lies just after qubit a. Walk clockwise through qubit b.
      for (let q = a; q !== b; ) {
        q = (q + 1) % RING_SIZE;
        correction.add(q);
      }
    }
    return { pairs, correction };
  }

  const first = pairing(0);
  const second = pairing(1);
  const best = first.correction.size <= second.correction.size ? first : second;
  // Equal syndromes leave either no flips or a flip on every qubit.
  const logical = Boolean(error[0]) !== best.correction.has(0);
  return { layout: "ring" as const, lit, ...best, logical };
}

const wrap = (x: number) => (x + SIDE) % SIDE;
// Every face owns its top and left edges. The bottom and right boundaries
// repeat the neighbours on the opposite side of the torus.
export const horizontal = (r: number, c: number) => wrap(r) * SIDE + wrap(c);
export const vertical = (r: number, c: number) => FACES + horizontal(r, c);

function shortestPath(from: number, to: number): number[] {
  const edges: number[] = [];
  let r = Math.floor(from / SIDE);
  let c = from % SIDE;
  const targetRow = Math.floor(to / SIDE);
  const targetCol = to % SIDE;
  // Break ties consistently by moving horizontally first.
  while (c !== targetCol) {
    const right = wrap(targetCol - c) <= SIDE / 2;
    edges.push(vertical(r, right ? c + 1 : c));
    c = wrap(c + (right ? 1 : -1));
  }
  while (r !== targetRow) {
    const down = wrap(targetRow - r) <= SIDE / 2;
    edges.push(horizontal(down ? r + 1 : r, c));
    r = wrap(r + (down ? 1 : -1));
  }
  return edges;
}

// Exact minimum-weight perfect matching on this fixed 5 x 5 board.
// Each edge changes two faces, so at most 24 faces are lit and the subset
// always fits into a single bit mask.
function matchFaces(lit: number[]) {
  const paths = lit.map((a) => lit.map((b) => shortestPath(a, b)));
  const memo = new Map<number, { cost: number; partner: number }>();
  const firstBit = (mask: number) => 31 - Math.clz32(mask & -mask);

  function solve(mask: number, count: number): number {
    if (!mask) return 0;
    const cached = memo.get(mask);
    if (cached) return cached.cost;
    const i = firstBit(mask);
    const rest = mask ^ (1 << i);
    let cost = Infinity;
    let partner = -1;
    for (let choices = rest; choices; choices &= choices - 1) {
      const j = firstBit(choices);
      const total = paths[i][j].length + solve(rest ^ (1 << j), count - 2);
      if (total < cost) {
        cost = total;
        partner = j;
        if (cost === count / 2) break; // Every pair needs at least one edge.
      }
    }
    memo.set(mask, { cost, partner });
    return cost;
  }

  const correction = new Set<number>();
  let mask = (1 << lit.length) - 1;
  solve(mask, lit.length);
  while (mask) {
    const i = firstBit(mask);
    const match = memo.get(mask);
    if (!match || match.partner < 0) throw new Error("Missing partner for a lit toric-code face");
    const j = match.partner;
    for (const edge of paths[i][j]) {
      if (!correction.delete(edge)) correction.add(edge);
    }
    mask ^= (1 << i) | (1 << j);
  }
  return correction;
}

export function decodeTorus(error: Uint8Array) {
  const lit: number[] = [];
  for (let r = 0; r < SIDE; r++) {
    for (let c = 0; c < SIDE; c++) {
      const top = horizontal(r, c);
      const bottom = horizontal(r + 1, c);
      const left = vertical(r, c);
      const right = vertical(r, c + 1);
      if (error[top] ^ error[bottom] ^ error[left] ^ error[right]) lit.push(r * SIDE + c);
    }
  }
  const correction = matchFaces(lit);
  // A closed residual chain is logical iff it crosses either seam an odd number of times.
  const residual = (q: number) => error[q] ^ Number(correction.has(q));
  let x = 0;
  let y = 0;
  for (let i = 0; i < SIDE; i++) {
    x ^= residual(vertical(i, 0));
    y ^= residual(horizontal(0, i));
  }
  return { layout: "torus" as const, lit, correction, logical: Boolean(x || y) };
}
