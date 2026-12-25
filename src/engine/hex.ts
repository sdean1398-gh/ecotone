import { DIRS, type HexCoord, type HexKey } from '../contracts';

export function keyOf(q: number, r: number): HexKey {
  return `${q},${r}`;
}

export function parseKey(k: HexKey): HexCoord {
  const [q, r] = k.split(',').map(Number);
  return [q, r];
}

export function hexDist(a: HexCoord, b: HexCoord): number {
  return Math.max(
    Math.abs(a[0] - b[0]),
    Math.abs(a[1] - b[1]),
    Math.abs(a[0] + a[1] - (b[0] + b[1])),
  );
}

export function buildHexList(radius: 2 | 3 | 4): HexCoord[] {
  const list: HexCoord[] = [];
  for (let q = -radius; q <= radius; q++) {
    for (let r = -radius; r <= radius; r++) {
      if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) <= radius) {
        list.push([q, r]);
      }
    }
  }
  return list;
}

export function neighborsOf(q: number, r: number, hexSet: ReadonlySet<HexKey>): [number, number, HexKey][] {
  const out: [number, number, HexKey][] = [];
  for (const [dq, dr] of DIRS) {
    const nq = q + dq;
    const nr = r + dr;
    const nk = keyOf(nq, nr);
    if (hexSet.has(nk)) out.push([nq, nr, nk]);
  }
  return out;
}

export function axialToPixel(q: number, r: number, size: number, cx: number, cy: number): [number, number] {
  return [cx + size * 1.5 * q, cy + size * Math.sqrt(3) * (r + q / 2)];
}

export function flatTopHexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const ang = (Math.PI / 180) * (60 * i);
    pts.push(`${(cx + r * Math.cos(ang)).toFixed(2)},${(cy + r * Math.sin(ang)).toFixed(2)}`);
  }
  return pts.join(' ');
}
