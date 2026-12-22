import * as THREE from "three";
import { ball, join, part, seeded } from "./kit.ts";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SHADES = ["#d9672a", "#cf5c22", "#e2753a"];

type Lock = {
  root: THREE.Vector3;
  /** Where it grows to, and where the tip bends to. */
  way: THREE.Vector3;
  bend: THREE.Vector3;
  /** The side the flat of the lock looks at. */
  facing: THREE.Vector3;
  long: number;
  wide: number;
};

/** One thick lock of clay hair: flat, bent, grooved, with a soft round tip. */
function lock({ root, way, bend, facing, long, wide }: Lock) {
  const STEPS = 9;
  const ROUND = 12;
  const points: number[] = [];
  const index: number[] = [];
  const direction = way.clone().normalize();
  const spine = (t: number) =>
    root
      .clone()
      .addScaledVector(direction, long * t)
      .addScaledVector(bend, long * t * t);
  for (let i = 0; i <= STEPS; i++) {
    // Rings sit closer together near the tip, so that it stays round.
    const t = 1 - (1 - i / STEPS) ** 1.6;
    const along = spine(t + 0.01)
      .sub(spine(t - 0.01))
      .normalize();
    const across = along.clone().cross(facing).normalize();
    const out = across.clone().cross(along).normalize();
    const belly = 0.62 + 0.38 * Math.sin(Math.min(1, t * 2.2) * (Math.PI / 2));
    const taper = 1 - 0.72 * t ** 1.4;
    const tip =
      Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.86) / 0.14) ** 2)) *
      Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - t / 0.1) ** 2));
    const width = wide * belly * taper * tip;
    const at = spine(t);
    for (let j = 0; j < ROUND; j++) {
      const a = (j / ROUND) * Math.PI * 2;
      const groove = 1 - 0.13 * (0.5 + 0.5 * Math.cos(a * 4)) * (1 - t * 0.6);
      const p = at
        .clone()
        .addScaledVector(across, Math.cos(a) * width)
        .addScaledVector(out, Math.sin(a) * width * 0.72 * groove);
      points.push(p.x, p.y, p.z);
      if (i === STEPS) continue;
      const [b, c] = [i * ROUND + j, i * ROUND + ((j + 1) % ROUND)];
      index.push(b, c, b + ROUND, c, c + ROUND, b + ROUND);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** The mass under the locks: a cap that sinks into the head at the front. */
function mass() {
  const geometry = ball(1, 40);
  const position = geometry.getAttribute("position");
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const back = 1 - THREE.MathUtils.smoothstep(p.z, -0.05, 0.4);
    const low = THREE.MathUtils.smoothstep(p.y, -0.55, -0.15);
    // Thick at the temples, so that the locks grow out of hair, not of skin
    const temple =
      THREE.MathUtils.smoothstep(Math.abs(p.x), 0.5, 0.8) *
      THREE.MathUtils.smoothstep(p.y, -0.3, 0.1);
    const front = 0.86 + 0.12 * temple;
    const size = front + (1 - front) * back * low;
    position.setXYZ(
      i,
      p.x * 0.555 * size,
      p.y * 0.675 * size,
      p.z * (p.z > 0 ? 0.34 : 0.55),
    );
  }
  geometry.computeVertexNormals();
  return part(geometry, "#c25420");
}

/** A messy ring of hair round a bald top. Fits a 0.5 x 0.64 x 0.5 head. */
export function hairRing() {
  const random = seeded(41);
  const wobble = (size: number) => (random() - 0.5) * 2 * size;
  const locks: THREE.BufferGeometry[] = [mass()];
  // Rows from the temples to the back of the head.
  const rows = [
    { z: 0.15, from: 8, to: 44, count: 4, long: 0.2 },
    { z: 0.03, from: 2, to: 66, count: 6, long: 0.27 },
    { z: -0.12, from: -14, to: 90, count: 8, long: 0.32 },
    { z: -0.28, from: -24, to: 90, count: 8, long: 0.36 },
  ];
  rows.forEach(({ z, from, to, count, long }, row) => {
    const reach = Math.sqrt(1 - (z / 0.56) ** 2);
    for (const side of [-1, 1])
      for (let i = 0; i < count; i++) {
        const share = (i + 0.5 + wobble(0.3)) / count;
        const angle = THREE.MathUtils.degToRad(from + (to - from) * share);
        const up = Math.sin(angle);
        const outward = V(side * Math.cos(angle), up, 0);
        // Short on top, long and wild over the ears.
        const size = long * (1 - 0.45 * Math.max(0, up) ** 2);
        // The first rows are combed back, flat against the head.
        const flat = row < 1;
        const deep = flat ? 1.08 : 0.97;
        const root = V(
          outward.x * 0.47 * reach * deep,
          outward.y * 0.58 * reach * deep,
          z + wobble(0.02),
        );
        // Neighbours lean the same way, with a few that do not.
        const swirl = V(-outward.y * side, outward.x * side, 0);
        const lean = random() < 0.2 ? -0.35 : 0.45;
        locks.push(
          part(
            lock({
              root,
              way: outward
                .clone()
                .addScaledVector(swirl, lean + wobble(0.2))
                .add(V(0, 0, (flat ? -1.7 : -0.3) + wobble(0.2))),
              bend: outward
                .clone()
                .multiplyScalar(0.15)
                .addScaledVector(swirl, -0.4 + wobble(0.25)),
              facing: flat ? outward : V(outward.x * 0.35, 0.25, 1),
              long: size * (0.85 + random() * 0.35),
              wide: 0.088 + random() * 0.026,
            }),
            SHADES[(row + i) % SHADES.length],
          ),
        );
      }
  });
  // The back of the head, combed down in rows like roof tiles
  for (const { up, count, wide } of [
    { up: -34, count: 6, wide: 62 },
    { up: -8, count: 8, wide: 72 },
    { up: 18, count: 8, wide: 72 },
    { up: 42, count: 7, wide: 78 },
    { up: 64, count: 6, wide: 95 },
  ])
    for (let i = 0; i < count; i++) {
      const rad = THREE.MathUtils.degToRad;
      const a = rad(((i + 0.5) / count - 0.5) * 2 * wide + wobble(7));
      const e = rad(up + wobble(6));
      const out = V(
        Math.sin(a) * Math.cos(e),
        Math.sin(e),
        -Math.cos(a) * Math.cos(e),
      );
      const down = V(out.x * 0.5, -1, out.z * 0.2)
        .addScaledVector(out, out.y * 0.9)
        .normalize();
      locks.push(
        part(
          lock({
            root: V(out.x * 0.49, out.y * 0.6, out.z * 0.53),
            way: out.clone().multiplyScalar(0.38).add(down),
            bend: out.clone().multiplyScalar(-0.1 + wobble(0.2)),
            facing: out,
            long: 0.3 + random() * 0.1,
            wide: 0.125 + random() * 0.02,
          }),
          SHADES[(i + count) % SHADES.length],
        ),
      );
    }
  return join(locks);
}

/** A bushy eyebrow. It lies along y, with the outer end at -y * side. */
export function eyebrow(side: number) {
  const random = seeded(side > 0 ? 7 : 19);
  const locks = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8;
    return part(
      lock({
        root: V(side * (-0.15 + t * 0.17), -0.02 + (i % 3) * 0.016, 0.005),
        way: V(side, 0.34 - t * 0.72, -0.12),
        bend: V(0, -0.22, -0.18),
        facing: V(0, 0.15, 1),
        long: 0.13 + random() * 0.04,
        wide: 0.036 - t * 0.008,
      }),
      SHADES[i % 2],
    );
  });
  return join(locks).rotateZ(-Math.PI / 2);
}

/** Two bushy halves that sweep out from under the nose. */
export function moustacheHalves() {
  const random = seeded(12);
  const locks: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      locks.push(
        part(
          lock({
            root: V(
              side * (0.015 + t * 0.11),
              -0.2 + t * 0.012,
              0.525 - t * 0.012 + (i % 2) * 0.012,
            ),
            way: V(side * (0.45 + t * 0.9), -0.75 + t * 0.5, 0.05 - t * 0.22),
            bend: V(side * 0.12, -0.32, -0.12),
            facing: V(side * 0.35, 0.15, 1),
            long: 0.13 + t * 0.09 + random() * 0.015,
            wide: 0.05,
          }),
          SHADES[i % 2],
        ),
      );
    }
  return join(locks);
}
