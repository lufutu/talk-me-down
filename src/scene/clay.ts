import * as THREE from "three";
import type { Vec } from "./kit.ts";

/**
 * Clay: shapes that melt into each other, instead of balls stuck into balls.
 * A field says how far a point is from the surface, below 0 is inside.
 */
export type Field = (x: number, y: number, z: number) => number;

type Shape =
  | { at: Vec; size: Vec | number; turn?: Vec }
  | { from: Vec; to: Vec; r: number; end?: number }
  /** Many points in a row, each with its own thickness: x, y, z, r. */
  | { chain: Bead[] };
type Bead = [number, number, number, number];
export type Lump = Shape & {
  /** How far it melts into what is there already. */
  blend?: number;
  /** Takes clay away instead of adding it. */
  carve?: boolean;
};

const V = (v: Vec) => new THREE.Vector3(...v);

function egg(at: Vec, size: Vec, turn: Vec): Field {
  const m = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(...turn))
    .transpose().elements;
  const [a, b, c] = size;
  const small = Math.min(a, b, c);
  return (px, py, pz) => {
    const x = px - at[0];
    const y = py - at[1];
    const z = pz - at[2];
    const u = (m[0] * x + m[4] * y + m[8] * z) / a;
    const v = (m[1] * x + m[5] * y + m[9] * z) / b;
    const w = (m[2] * x + m[6] * y + m[10] * z) / c;
    const near = Math.sqrt(u * u + v * v + w * w);
    const [p, q, r] = [u / a, v / b, w / c];
    const slope = Math.sqrt(p * p + q * q + r * r);
    return slope < 1e-6 ? -small : (near * (near - 1)) / slope;
  };
}

/** A limb with a round end on both sides, thicker on one of them. */
function cone(from: Vec, to: Vec, r1: number, r2: number): Field {
  const [bx, by, bz] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const l2 = bx * bx + by * by + bz * bz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  if (a2 <= 0) {
    const [at, r] = r1 > r2 ? [from, r1] : [to, r2];
    return (x, y, z) =>
      Math.sqrt((x - at[0]) ** 2 + (y - at[1]) ** 2 + (z - at[2]) ** 2) - r;
  }
  const il2 = 1 / l2;
  return (px, py, pz) => {
    const x = px - from[0];
    const y = py - from[1];
    const z = pz - from[2];
    const along = x * bx + y * by + z * bz;
    const rest = along - l2;
    const cx = x * l2 - bx * along;
    const cy = y * l2 - by * along;
    const cz = z * l2 - bz * along;
    const x2 = cx * cx + cy * cy + cz * cz;
    const y2 = along * along * l2;
    const z2 = rest * rest * l2;
    const k = Math.sign(rr) * rr * rr * x2;
    if (Math.sign(rest) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
    if (Math.sign(along) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
    return (Math.sqrt(x2 * a2 * il2) + along * rr) * il2 - r1;
  };
}

/** A limb through many points. */
export const limb = (chain: Bead[], blend = 0.02): Lump[] => [{ chain, blend }];

/** Puts more points on a limb, so that it bends without corners. */
export function bend(points: [number, number, number, number][], count = 24) {
  const path = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    "centripetal",
  );
  const p = new THREE.Vector3();
  return Array.from(
    { length: count + 1 },
    (_, i): [number, number, number, number] => {
      const t = i / count;
      const at = t * (points.length - 1);
      const j = Math.min(points.length - 2, Math.floor(at));
      const r = THREE.MathUtils.smootherstep(at - j, 0, 1);
      path.getPoint(t, p);
      return [p.x, p.y, p.z, points[j][3] * (1 - r) + points[j + 1][3] * r];
    },
  );
}

/** The same lumps on both sides: `side` is -1 and 1. */
export const both = (make: (side: number) => Lump[]) => [
  ...make(-1),
  ...make(1),
];

export type Clay = {
  field: Field;
  box: THREE.Box3;
  /** The same field with only what matters near a point, so it is faster. */
  near: (x: number, y: number, z: number, reach: number) => Field;
};
type Part = {
  field: Field;
  k: number;
  carve?: boolean;
  /** The pieces of a chain. */
  links?: Field[];
  /** The distance to an egg is only a good guess, so look a bit further. */
  loose?: boolean;
};

const least =
  (fields: Field[]): Field =>
  (x, y, z) => {
    let d = 1e3;
    for (let i = 0; i < fields.length; i++) {
      const e = fields[i](x, y, z);
      if (e < d) d = e;
    }
    return d;
  };
const melt =
  (parts: Part[], cut?: Field): Field =>
  (x, y, z) => {
    let d = 1e3;
    for (let i = 0; i < parts.length; i++) {
      const { field, k, carve } = parts[i];
      const e = carve ? -field(x, y, z) : field(x, y, z);
      const h = Math.max(k - Math.abs(d - e), 0) / k;
      d = carve
        ? Math.max(d, e) + h * h * k * 0.25
        : Math.min(d, e) - h * h * k * 0.25;
    }
    if (cut) {
      // A cut with a soft edge, for hems
      const e = cut(x, y, z);
      const h = Math.max(0.08 - Math.abs(d - e), 0) / 0.08;
      d = Math.max(d, e) + h * h * 0.02;
    }
    return d;
  };

export function clay(lumps: Lump[], cut?: Field): Clay {
  const box = new THREE.Box3();
  const grow = (at: Vec, reach: Vec) => {
    box.expandByPoint(V(at).sub(V(reach)));
    box.expandByPoint(V(at).add(V(reach)));
  };
  const parts = lumps.map((lump): Part => {
    const rest = { k: lump.blend ?? 0.05, carve: lump.carve };
    if ("at" in lump) {
      const size: Vec =
        typeof lump.size === "number"
          ? [lump.size, lump.size, lump.size]
          : lump.size;
      const far = lump.turn ? Math.max(...size) : 0;
      if (!lump.carve) grow(lump.at, size.map((s) => Math.max(s, far)) as Vec);
      return {
        ...rest,
        field: egg(lump.at, size, lump.turn ?? [0, 0, 0]),
        loose: true,
      };
    }
    const chain: Bead[] =
      "chain" in lump
        ? lump.chain
        : [
            [...lump.from, lump.r],
            [...lump.to, lump.end ?? lump.r],
          ];
    if (!lump.carve)
      for (const [x, y, z, r] of chain) grow([x, y, z], [r, r, r]);
    const links = chain
      .slice(1)
      .map(([x, y, z, end], i) =>
        cone(chain[i].slice(0, 3) as Vec, [x, y, z], chain[i][3], end),
      );
    return { ...rest, field: least(links), links };
  });
  const near: Clay["near"] = (x, y, z, reach) => {
    const far = parts.map(({ field }) => field(x, y, z));
    const closest = Math.min(...far.filter((_, i) => !parts[i].carve));
    const kept = parts.flatMap((part, i): Part[] => {
      const wide = reach * (part.loose ? 3 : 2.1);
      const limit = part.carve ? wide : closest + wide;
      if (far[i] > limit + part.k) return [];
      if (!part.links || part.links.length < 4) return [part];
      const links = part.links.filter(
        (link) => link(x, y, z) <= limit + part.k,
      );
      return [{ ...part, field: least(links) }];
    });
    return melt(kept, cut);
  };
  return { field: melt(parts, cut), box, near };
}

const E = 0.0015;
/** Four looks at the field are enough to know which way is out. */
export function normalAt(field: Field, p: THREE.Vector3, out: THREE.Vector3) {
  const a = field(p.x + E, p.y - E, p.z - E);
  const b = field(p.x - E, p.y - E, p.z + E);
  const c = field(p.x - E, p.y + E, p.z - E);
  const d = field(p.x + E, p.y + E, p.z + E);
  return out.set(a - b - c + d, c + d - a - b, b + d - a - c).normalize();
}

/** Moves a point to the surface: straight to it, or along `way`. */
export function cling(field: Field, p: THREE.Vector3, way?: THREE.Vector3) {
  const n = new THREE.Vector3();
  for (let i = 0; i < 14; i++) {
    const d = field(p.x, p.y, p.z);
    if (Math.abs(d) < 0.0005) break;
    p.addScaledVector(way ?? normalAt(field, p, n), way ? d * 0.9 : -d);
  }
  return p;
}

const CORNERS = Array.from({ length: 8 }, (_, i) => [
  i & 1,
  (i >> 1) & 1,
  i >> 2,
]);
const EDGES = CORNERS.flatMap((_, a) =>
  [1, 2, 4].filter((bit) => !(a & bit)).map((bit) => [a, a | bit]),
);

/** Turns clay into a mesh (surface nets). `cell` is the size of its detail. */
export function bake({ field, box, near }: Clay, cell: number) {
  const from = box.min.clone().subScalar(cell * 2.5);
  const size = box.max
    .clone()
    .addScalar(cell * 2.5)
    .sub(from);
  const BLOCK = 3;
  const cells = [size.x, size.y, size.z].map(
    (s) => Math.ceil(s / cell / BLOCK) * BLOCK,
  );
  const [nx, ny, nz] = cells.map((n) => n + 1);
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const values = new Float32Array(nx * ny * nz).fill(NaN);
  const vertex = new Int32Array(nx * ny * nz).fill(-1);
  const points: number[] = [];
  const active: [number, number, number, Field][] = [];
  const reach = cell * BLOCK * 0.87 * 1.8;
  // Most of the box is far from the surface, so look at it in blocks first.
  for (let k = 0; k < cells[2]; k += BLOCK)
    for (let j = 0; j < cells[1]; j += BLOCK)
      for (let i = 0; i < cells[0]; i += BLOCK) {
        const half = BLOCK / 2;
        const middle = [
          from.x + (i + half) * cell,
          from.y + (j + half) * cell,
          from.z + (k + half) * cell,
        ] as const;
        if (Math.abs(field(...middle)) > reach) continue;
        const here = near(...middle, cell * BLOCK * 0.87);
        active.push([i, j, k, here]);
        for (let c = 0; c <= BLOCK; c++)
          for (let b = 0; b <= BLOCK; b++)
            for (let a = 0; a <= BLOCK; a++) {
              const id = at(i + a, j + b, k + c);
              if (Number.isNaN(values[id]))
                values[id] = here(
                  from.x + (i + a) * cell,
                  from.y + (j + b) * cell,
                  from.z + (k + c) * cell,
                );
            }
      }
  const corner = new Float32Array(8);
  const steps = CORNERS.map(([a, b, c]) => at(a, b, c));
  const p = new THREE.Vector3();
  const inBlocks = (
    visit: (i: number, j: number, k: number, here: Field) => void,
  ) => {
    for (const [i, j, k, here] of active)
      for (let c = 0; c < BLOCK; c++)
        for (let b = 0; b < BLOCK; b++)
          for (let a = 0; a < BLOCK; a++) visit(i + a, j + b, k + c, here);
  };
  const normals: number[] = [];
  const n = new THREE.Vector3();
  inBlocks((i, j, k, here) => {
    let inside = 0;
    const id = at(i, j, k);
    for (let n = 0; n < 8; n++) {
      corner[n] = values[id + steps[n]];
      if (corner[n] < 0) inside++;
    }
    if (inside === 0 || inside === 8) return;
    let count = 0;
    p.set(0, 0, 0);
    for (const [a, b] of EDGES) {
      if (corner[a] < 0 === corner[b] < 0) continue;
      const t = corner[a] / (corner[a] - corner[b]);
      const [s, e] = [CORNERS[a], CORNERS[b]];
      p.x += s[0] + (e[0] - s[0]) * t;
      p.y += s[1] + (e[1] - s[1]) * t;
      p.z += s[2] + (e[2] - s[2]) * t;
      count++;
    }
    p.divideScalar(count);
    p.set(
      from.x + (i + p.x) * cell,
      from.y + (j + p.y) * cell,
      from.z + (k + p.z) * cell,
    );
    // Onto the real surface, not just near it
    normalAt(here, p, n);
    const d = here(p.x, p.y, p.z);
    p.addScaledVector(n, -Math.max(-cell / 2, Math.min(cell / 2, d)));
    vertex[at(i, j, k)] = points.length / 3;
    points.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
  });
  const index: number[] = [];
  inBlocks((i, j, k) => {
    const here = values[at(i, j, k)] < 0;
    const quad = (
      a: number,
      b: number,
      c: number,
      d: number,
      flip: boolean,
    ) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (flip) index.push(a, c, b, a, d, c);
      else index.push(a, b, c, a, c, d);
    };
    const v = (a: number, b: number, c: number) => vertex[at(a, b, c)];
    if (j && k && here !== values[at(i + 1, j, k)] < 0)
      quad(
        v(i, j - 1, k - 1),
        v(i, j, k - 1),
        v(i, j, k),
        v(i, j - 1, k),
        !here,
      );
    if (i && k && here !== values[at(i, j + 1, k)] < 0)
      quad(
        v(i - 1, j, k - 1),
        v(i - 1, j, k),
        v(i, j, k),
        v(i, j, k - 1),
        !here,
      );
    if (i && j && here !== values[at(i, j, k + 1)] < 0)
      quad(
        v(i - 1, j - 1, k),
        v(i, j - 1, k),
        v(i, j, k),
        v(i - 1, j, k),
        !here,
      );
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

export const sculpt = (lumps: Lump[], cell = 0.03, cut?: Field) =>
  bake(clay(lumps, cut), cell);

/** Wraps a print round a body. One tile of it is `tile` wide and high. */
export function wrapPrint(geometry: THREE.BufferGeometry, tile: number) {
  const flat = geometry.toNonIndexed();
  const position = flat.getAttribute("position");
  const around = Math.PI * 2;
  let girth = 0;
  for (let i = 0; i < position.count; i++)
    girth = Math.max(girth, Math.hypot(position.getX(i), position.getZ(i)));
  const repeats = Math.max(1, Math.round((girth * 0.9 * around) / tile));
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 3) {
    let first = 0;
    for (let j = 0; j < 3; j++) {
      let a = Math.atan2(position.getX(i + j), position.getZ(i + j)) / around;
      // Keep a triangle that crosses the back seam in one piece.
      if (j) a -= Math.round(a - first);
      else first = a;
      uv.set([a * repeats, position.getY(i + j) / tile], (i + j) * 2);
    }
  }
  flat.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return flat;
}

/** Cuts the corners of an outline until it is soft. */
export function soft(points: [number, number][], times = 3) {
  let now = points;
  for (let i = 0; i < times; i++)
    now = now.flatMap(([x, y], j) => {
      const [u, v] = now[(j + 1) % now.length];
      return [
        [x * 0.75 + u * 0.25, y * 0.75 + v * 0.25],
        [x * 0.25 + u * 0.75, y * 0.25 + v * 0.75],
      ] as [number, number][];
    });
  return now;
}
export const round = (
  rx: number,
  ry = rx,
  wobble = 0,
  count = 40,
): [number, number][] =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    const r = 1 + wobble * (Math.sin(a * 2 + 1) * 0.6 + Math.sin(a * 3) * 0.5);
    return [Math.cos(a) * rx * r, Math.sin(a) * ry * r];
  });

/** A flat piece of clay pressed onto a surface: pockets, spots, badges. */
export function press(
  { field }: Clay,
  outline: [number, number][],
  at: Vec,
  turn: Vec,
  thick = 0.02,
) {
  const frame = new THREE.Matrix4().compose(
    V(at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
    new THREE.Vector3(1, 1, 1),
  );
  const way = new THREE.Vector3(0, 0, -1).transformDirection(frame);
  const area = outline.reduce((sum, [x, y], i) => {
    const [u, v] = outline[(i + 1) % outline.length];
    return sum + x * v - u * y;
  }, 0);
  if (area < 0) outline = [...outline].reverse();
  const middle = outline
    .reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0])
    .map((v) => v / outline.length);
  const RINGS: [number, number][] = [
    [0, 1],
    [0.25, 1],
    [0.5, 1],
    [0.72, 1],
    [0.88, 1],
    [0.96, 0.9],
    [1, 0.55],
    [1.005, -0.6],
  ];
  const count = outline.length;
  const points: number[] = [];
  const index: number[] = [];
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const drop = ([x, y]: [number, number], t: number) => {
    p.set(
      middle[0] + (x - middle[0]) * t,
      middle[1] + (y - middle[1]) * t,
      0,
    ).applyMatrix4(frame);
    for (let i = 0; i < 24; i++) {
      const d = field(p.x, p.y, p.z);
      if (Math.abs(d) < 0.0005) return true;
      p.addScaledVector(way, d * 0.95);
    }
    return Math.abs(field(p.x, p.y, p.z)) < 0.004;
  };
  // Where the outline hangs over the side, pull it in.
  const size = outline.map((point) => {
    let t = 1;
    while (
      t > 0.2 &&
      !(drop(point, t) && normalAt(field, p, n).dot(way) < -0.25)
    )
      t -= 0.06;
    return t;
  });
  const fit = size.map((_, i) =>
    Math.min(...[-2, -1, 0, 1, 2].map((j) => size.at((i + j) % count)!)),
  );
  RINGS.forEach(([t, high], ring) => {
    outline.forEach((point, i) => {
      drop(point, t * fit[i]);
      p.addScaledVector(normalAt(field, p, n), thick * high);
      points.push(p.x, p.y, p.z);
      if (!ring) return;
      const [a, b] = [ring * count + i, ring * count + ((i + 1) % count)];
      index.push(a - count, a, b, a - count, b, b - count);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  // The first ring is one point many times over, so give it one normal.
  const normal = geometry.getAttribute("normal");
  for (let i = 0; i < count; i++)
    normal.setXYZ(
      i,
      normal.getX(count + i),
      normal.getY(count + i),
      normal.getZ(count + i),
    );
  return geometry;
}

/** A strap that lies on a surface: seat belts, plackets, epaulettes. */
export function strap(
  { field }: Clay,
  path: Vec[],
  width: number,
  thick = 0.025,
) {
  const curve = new THREE.CatmullRomCurve3(path.map(V), false, "centripetal");
  const steps = Math.max(12, Math.round(curve.getLength() / 0.05));
  const ACROSS: [number, number][] = [
    [-0.5, -0.8],
    [-0.5, 0.5],
    [-0.46, 1],
    [-0.2, 1],
    [0.2, 1],
    [0.46, 1],
    [0.5, 0.5],
    [0.5, -0.8],
  ];
  const middle = Array.from({ length: steps + 1 }, (_, i) =>
    cling(field, curve.getPoint(i / steps)),
  );
  const points: number[] = [];
  const index: number[] = [];
  const n = new THREE.Vector3();
  const along = new THREE.Vector3();
  middle.forEach((at, i) => {
    along
      .copy(middle[Math.min(steps, i + 1)])
      .sub(middle[Math.max(0, i - 1)])
      .normalize();
    const across = along
      .clone()
      .cross(normalAt(field, at, n))
      .normalize();
    const low = i === 0 || i === steps ? -0.8 : 9;
    ACROSS.forEach(([s, high], j) => {
      const p = cling(field, at.clone().addScaledVector(across, s * width));
      p.addScaledVector(normalAt(field, p, n), thick * Math.min(high, low));
      points.push(p.x, p.y, p.z);
      if (!i || !j) return;
      const a = i * ACROSS.length + j;
      const b = a - ACROSS.length;
      index.push(b - 1, a, a - 1, b - 1, b, a);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** A thin line drawn on a surface: closed eyes, smiles, seams. */
export function line({ field }: Clay, path: Vec[], r: number, lift = 0) {
  const n = new THREE.Vector3();
  const points = new THREE.CatmullRomCurve3(path.map(V), false, "centripetal")
    .getPoints(18)
    .map((p) => {
      cling(field, p);
      return p.addScaledVector(normalAt(field, p, n), lift);
    });
  return bake(
    clay(
      limb(
        points.map((p, i) => {
          // Thin at both ends, like a brush
          const t = i / (points.length - 1);
          return [
            p.x,
            p.y,
            p.z,
            r * (0.45 + 0.55 * Math.sin(t * Math.PI) ** 0.6),
          ];
        }),
        0.005,
      ),
    ),
    r * 0.6,
  );
}

/** Turned on a lathe: [radius, height] from the bottom to the top. */
export function turned(
  profile: [number, number][],
  around = 40,
  smooth = true,
) {
  const points = profile.map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(
    smooth
      ? new THREE.SplineCurve(points).getPoints(points.length * 6)
      : points,
    around,
  );
}

/** A thin sheet: `shape` gives a point for u and v, both from 0 to 1. */
export function sheet(
  shape: (u: number, v: number) => Vec,
  thick: number,
  nu = 24,
  nv = 8,
) {
  const points: number[] = [];
  const index: number[] = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const p = new THREE.Vector3();
  const half = (nu + 1) * (nv + 1);
  for (const side of [1, -1])
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [u, v] = [i / nu, j / nv];
        const e = 0.01;
        const [u0, u1] = [Math.max(0, u - e), Math.min(1, u + e)];
        const [v0, v1] = [Math.max(0, v - e), Math.min(1, v + e)];
        a.set(...shape(u1, v)).sub(p.set(...shape(u0, v)));
        b.set(...shape(u, v1)).sub(p.set(...shape(u, v0)));
        // Thinner at the edges, so that they look rounded
        const edge = Math.min(u, 1 - u, v, 1 - v) < 1e-6 ? 0.35 : 1;
        p.set(...shape(u, v)).addScaledVector(
          a.cross(b).normalize(),
          (side * thick * edge) / 2,
        );
        points.push(p.x, p.y, p.z);
      }
  const id = (i: number, j: number) => j * (nu + 1) + i;
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const [q, r, s, t] = [
        id(i, j),
        id(i + 1, j),
        id(i + 1, j + 1),
        id(i, j + 1),
      ];
      index.push(q, r, s, q, s, t);
      index.push(q + half, s + half, r + half, q + half, t + half, s + half);
    }
  const rim = [
    ...Array.from({ length: nu }, (_, i) => id(i, 0)),
    ...Array.from({ length: nv }, (_, j) => id(nu, j)),
    ...Array.from({ length: nu }, (_, i) => id(nu - i, nv)),
    ...Array.from({ length: nv }, (_, j) => id(0, nv - j)),
  ];
  rim.forEach((q, i) => {
    const r = rim[(i + 1) % rim.length];
    index.push(q, q + half, r, r, q + half, r + half);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
