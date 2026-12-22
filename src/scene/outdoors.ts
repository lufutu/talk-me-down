import * as THREE from "three";
import {
  both,
  clay,
  limb,
  press,
  sculpt,
  sheet,
  soft,
  turned,
  type Clay,
  type Lump,
} from "./clay.ts";
import {
  ball,
  box,
  canvasTexture,
  COLORS,
  join,
  mesh,
  painted,
  part,
  pill,
  vinyl,
  type Vec,
} from "./kit.ts";

const GLASS = "#2a4a8f";
const FRAME = "#c5d2ff";

/** A skin over rings that all have the same number of points, closed ends. */
function loft(rings: Vec[][]) {
  const count = rings[0].length;
  const points = rings.flat(2);
  const index: number[] = [];
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < count; j++) {
      const [a, b] = [i * count + j, i * count + ((j + 1) % count)];
      index.push(a - count, a, b, a - count, b, b - count);
    }
  for (const [ring, flip] of [
    [0, false],
    [rings.length - 1, true],
  ] as const) {
    const middle = points.length / 3;
    const sum = rings[ring].reduce(
      (at, p) => at.add(new THREE.Vector3(...p)),
      new THREE.Vector3(),
    );
    points.push(...sum.divideScalar(count).toArray());
    for (let j = 0; j < count; j++) {
      const [a, b] = [ring * count + j, ring * count + ((j + 1) % count)];
      index.push(middle, flip ? b : a, flip ? a : b);
    }
  }
  // Which way is out depends on how the rings turn.
  let volume = 0;
  const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  for (let i = 0; i < index.length; i += 3) {
    a.fromArray(points, index[i] * 3);
    b.fromArray(points, index[i + 1] * 3);
    c.fromArray(points, index[i + 2] * 3);
    volume += a.dot(b.cross(c));
  }
  if (volume < 0) index.reverse();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(points, 3),
  );
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

type Rib = {
  /** The front edge. */
  at: Vec;
  /** From the front edge to the back one, and how thick it is there. */
  long: number;
  thick: number;
};
/** A wing or a fin: round at the front, sharp at the back. */
const wing = (ribs: Rib[], upright = false) =>
  loft(
    ribs.map(({ at: [x, y, z], long, thick }) =>
      Array.from({ length: 22 }, (_, i): Vec => {
        const a = (i / 22) * Math.PI * 2;
        const u = 0.5 - 0.5 * Math.cos(a);
        const half =
          5 *
          (0.2969 * Math.sqrt(u) -
            0.126 * u -
            0.3516 * u ** 2 +
            0.2843 * u ** 3 -
            0.098 * u ** 4);
        const side = Math.sign(Math.sin(a)) * half * thick;
        return upright
          ? [x + side, y, z + u * long]
          : [x, y + side, z + u * long];
      }),
    ),
  );

/** Radius and height of the body, from the nose (-z) to the tail. */
const BODY: [z: number, r: number, y: number][] = [
  [-6.3, 0.02, -0.28],
  [-6.16, 0.42, -0.27],
  [-5.8, 0.82, -0.24],
  [-5.2, 1.2, -0.17],
  [-4.3, 1.53, -0.07],
  [-3.1, 1.72, 0],
  [-1.5, 1.78, 0],
  [1, 1.78, 0],
  [2.8, 1.7, 0.05],
  [4.4, 1.42, 0.25],
  [6, 0.98, 0.58],
  [7.4, 0.52, 0.9],
  [8.2, 0.2, 1.06],
  [8.35, 0.02, 1.08],
];
const bodyAt = (z: number) => {
  let i = 0;
  while (i < BODY.length - 2 && z > BODY[i + 1][0]) i++;
  const [a, b] = [BODY[i], BODY[i + 1]];
  const [before, after] = [BODY[i - 1] ?? a, BODY[i + 2] ?? b];
  const t = THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1);
  // A Hermite curve, with slopes that know the distance between the rings
  const value = (k: 1 | 2) => {
    const span = b[0] - a[0];
    const m = (p: typeof a, q: typeof a) =>
      q[0] === p[0] ? 0 : ((q[k] - p[k]) / (q[0] - p[0])) * span;
    const [m0, m1] = [m(before, b), m(a, after)];
    const [t2, t3] = [t * t, t * t * t];
    return (
      a[k] * (2 * t3 - 3 * t2 + 1) +
      m0 * (t3 - 2 * t2 + t) +
      b[k] * (3 * t2 - 2 * t3) +
      m1 * (t3 - t2)
    );
  };
  return { r: Math.max(0.01, value(1)), y: value(2) };
};
/** The body as clay, so that windows and doors can be pressed onto it. */
const hull: Clay = {
  field: (x, y, z) => {
    const { r, y: middle } = bodyAt(THREE.MathUtils.clamp(z, -6.3, 8.35));
    return Math.sqrt(x * x + (y - middle) ** 2) - r;
  },
  box: new THREE.Box3(),
  near: () => hull.field,
};

function fuselage() {
  const AROUND = 48;
  const zs = Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    // More rings where it bends
    return -6.3 + 14.65 * (t - Math.sin(t * Math.PI * 2) * 0.09);
  });
  const skin = loft(
    zs.map((z) => {
      const { r, y } = bodyAt(z);
      return Array.from({ length: AROUND }, (_, j): Vec => {
        const a = ((j + 0.5) / AROUND) * Math.PI * 2;
        return [Math.sin(a) * r, y + Math.cos(a) * r, z];
      });
    }),
  );
  // Painted face by face, so that the edges of the paint are sharp.
  const painting = part(skin, COLORS.paper);
  const color = painting.getAttribute("color");
  const at = painting.getAttribute("position");
  const [pink, gold] = [COLORS.hot, "#f8bd2f"].map((c) => new THREE.Color(c));
  for (let i = 0; i < at.count; i += 3) {
    const z = (at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2)) / 3;
    const x = (at.getX(i) + at.getX(i + 1) + at.getX(i + 2)) / 3;
    const y = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3;
    const body = bodyAt(THREE.MathUtils.clamp(z, -6.29, 8.34));
    const a = Math.atan2(Math.abs(x), y - body.y);
    const ring = Math.floor((a / Math.PI) * (AROUND / 2) + 0.5);
    const paint =
      z < -5.45 || ring >= 16 ? pink : ring === 15 ? gold : undefined;
    if (paint)
      for (let j = 0; j < 3; j++)
        color.setXYZ(i + j, paint.r, paint.g, paint.b);
  }
  return painting;
}

const pane = (w: number, h: number) =>
  soft(
    [
      [-w, h],
      [w, h],
      [w, -h],
      [-w, -h],
    ],
    3,
  );

/** The plane from outside. Its nose points at -z. */
export function buildPlane() {
  const plane = new THREE.Group();
  const turn = Math.PI / 2;
  const body: THREE.BufferGeometry[] = [fuselage()];
  const onHull = (
    outline: [number, number][],
    at: Vec,
    turned: Vec,
    color: string,
    thick: number,
  ) => body.push(part(press(hull, outline, at, turned, thick), color));
  for (const s of [-1, 1]) {
    // Two panes in front, one at the side, all in one frame
    const front: [number, number][] = [
      [s * 0.07, 0.31],
      [s * 0.62, 0.27],
      [s * 0.86, -0.22],
      [s * 0.07, -0.3],
    ];
    const grow = (size: number) =>
      front.map(([x, y]): [number, number] => [
        s * 0.45 + (x - s * 0.45) * size,
        y * size,
      ]);
    const look: Vec = [0.5, Math.PI, 0];
    onHull(soft(grow(1.2), 2), [0, 2.75, -8], look, FRAME, 0.02);
    onHull(soft(grow(1), 2), [0, 2.75, -8], look, GLASS, 0.045);
    const side: Vec = [0, s * turn, 0];
    const beside = (w: number, h: number): [number, number][] =>
      soft(
        [
          [-w * s, h * 0.72],
          [w * s, h],
          [w * s, -h],
          [-w * 1.25 * s, -h],
        ].map(([x, y]): [number, number] => [-x, y]),
        2,
      );
    onHull(beside(0.42, 0.36), [s * 4, 0.62, -3.75], side, FRAME, 0.02);
    onHull(beside(0.34, 0.28), [s * 4, 0.62, -3.75], side, GLASS, 0.045);
    for (let i = 0; i < 6; i++) {
      const at: Vec = [s * 4, 0.45, -2.35 + i * 0.95];
      onHull(pane(0.25, 0.34), at, side, FRAME, 0.02);
      onHull(pane(0.19, 0.28), at, side, GLASS, 0.045);
    }
    // The door is at the back, with a handle
    onHull(pane(0.47, 0.92), [s * 4, 0.12, 3.75], side, FRAME, 0.016);
    onHull(pane(0.42, 0.87), [s * 4, 0.12, 3.75], side, COLORS.paper, 0.03);
    onHull(pane(0.13, 0.17), [s * 4, 0.5, 3.75], side, GLASS, 0.05);
    onHull(
      pane(0.09, 0.035),
      [s * 4, 0.02, 3.75 - 0.25],
      side,
      "#8b93a0",
      0.06,
    );

    const ribs = (from: number, to: number): Rib[] => {
      const rib = (x: number): Rib => {
        const t = (x - 1) / 7.6;
        return {
          at: [s * x, -0.72 + t * 0.55, -1.75 + t * 0.75],
          long: 3.1 - t * 1.55,
          thick: 0.42 - t * 0.2,
        };
      };
      return Array.from({ length: 7 }, (_, i) =>
        rib(from + ((to - from) * i) / 6),
      );
    };
    const tip = ribs(8.5, 8.6)[6];
    body.push(
      part(wing(ribs(0.6, 6.9)), COLORS.paper),
      part(
        wing([
          ...ribs(6.9, 8.5),
          // A small tip that bends up
          {
            at: [s * 8.95, 0.0, tip.at[2] + 0.35],
            long: 1.1,
            thick: 0.17,
          },
          {
            at: [s * 9.15, 0.55, tip.at[2] + 0.8],
            long: 0.62,
            thick: 0.1,
          },
        ]),
        COLORS.hot,
      ),
      part(
        wing([
          { at: [s * 0.2, 0.92, 5.75], long: 2, thick: 0.24 },
          { at: [s * 3.1, 1.08, 6.5], long: 1.15, thick: 0.13 },
          { at: [s * 3.35, 1.1, 6.8], long: 0.7, thick: 0.05 },
        ]),
        COLORS.paper,
      ),
      // Engine, with a dark ring where the air goes in
      part(
        turned([
          [0.44, -1.36],
          [0.5, -1.38],
          [0.6, -1.2],
          [0.68, -0.6],
          [0.64, 0.1],
          [0.48, 1.0],
          [0.2, 1.9],
          [0.02, 2.3],
        ]),
        COLORS.hot,
        [s * 3.9, -0.72, -1.1],
        [turn, 0, 0],
      ),
      part(
        new THREE.CylinderGeometry(0.47, 0.47, 0.06, 32),
        COLORS.dark,
        [s * 3.9, -0.72, -2.42],
        [turn, 0, 0],
      ),
      part(ball(0.09, 14), s > 0 ? "#6fc77b" : "#e5452f", [
        s * 8.95,
        0.02,
        tip.at[2] + 0.35,
      ]),
    );
  }
  const fin = (t: number): Rib => ({
    at: [0, 1.2 + t * 3.1, 4.35 + 2.75 * t ** 0.8],
    long: 3.45 - t * 1.95,
    thick: 0.34 - t * 0.16,
  });
  const some = (from: number, to: number) =>
    Array.from({ length: 5 }, (_, i) => fin(from + ((to - from) * i) / 4));
  body.push(
    part(wing(some(0, 0.55), true), COLORS.hot),
    part(wing(some(0.55, 0.72), true), "#fff6e2"),
    part(
      wing(
        [...some(0.72, 1), { at: [0, 4.4, 7.35], long: 1.05, thick: 0.1 }],
        true,
      ),
      COLORS.hot,
    ),
  );
  plane.add(mesh(join(body), painted({ roughness: 0.4, clearcoat: 0.6 })));

  const wheels = mesh(
    join(
      (
        [
          [-3.9, -0.6],
          [3.9, -0.6],
          [0, -4.2],
        ] as const
      ).flatMap(([x, z]) => [
        part(
          turned([
            [0.3, -0.2],
            [0.5, -0.21],
            [0.6, -0.13],
            [0.62, 0],
            [0.6, 0.13],
            [0.5, 0.21],
            [0.3, 0.2],
          ]),
          COLORS.dark,
          [x, -2.48, z],
          [0, 0, turn],
        ),
        part(
          turned([
            [0, -0.2],
            [0.12, -0.2],
            [0.16, -0.14],
            [0.32, -0.17],
            [0.32, 0.17],
            [0.16, 0.14],
            [0.12, 0.2],
            [0, 0.2],
          ]),
          "#cfd5dc",
          [x, -2.48, z],
          [0, 0, turn],
        ),
        // A leg next to the wheel, and the flap it folds behind
        part(pill(0.09, 1.2, 14), "#9aa3b0", [x + 0.34, -1.85, z]),
        part(
          pill(0.07, 0.42, 12),
          "#9aa3b0",
          [x + 0.17, -2.48, z],
          [0, 0, turn],
        ),
        part(box(0.05, 0.75, 0.62, 0.02), COLORS.hot, [x + 0.47, -1.62, z]),
      ]),
    ),
    painted(),
  );
  plane.add(wheels);

  const blade = sheet(
    (u, v) => {
      const r = 0.12 + u * 1.45;
      const wide = 0.2 * Math.sin(0.5 + u * 2.35) ** 0.6 + 0.02;
      const twist = 0.9 - u * 0.55;
      const across = (v - 0.5) * 2 * wide;
      return [across * Math.cos(twist), r, -across * Math.sin(twist)];
    },
    0.05,
    14,
    4,
  );
  const propeller = join([
    ...[0, 1, 2].flatMap((i) => {
      const a = (i / 3) * Math.PI * 2;
      return [
        part(blade, "#39424f", [0, 0, 0], [0, 0, a]),
        // Yellow tips
        part(
          box(0.2, 0.2, 0.05, 0.02),
          "#f8bd2f",
          [-Math.sin(a) * 1.5, Math.cos(a) * 1.5, 0],
          [0, 0.45, a],
        ),
      ];
    }),
    part(
      turned([
        [0.34, 0],
        [0.33, 0.12],
        [0.24, 0.36],
        [0.1, 0.52],
        [0, 0.55],
      ]),
      "#fff6e2",
      [0, 0, 0.12],
      [-turn, 0, 0],
    ),
  ]);
  const props = [-1, 1].map((s) => {
    const prop = mesh(propeller, painted({ roughness: 0.4 }), [
      s * 3.9,
      -0.72,
      -2.6,
    ]);
    plane.add(prop);
    return prop;
  });
  return { plane, wheels, props };
}

/** One palm. Its trunk leans, and its leaves hang down. */
export function palmTree() {
  const lean = (t: number): Vec => [
    Math.sin(t * 1.5) * 1.3 - 0.35,
    t * 12,
    Math.sin(t * 2.4) * 0.25,
  ];
  const parts = [
    part(
      loft(
        Array.from({ length: 13 }, (_, i) => {
          const [x, y, z] = lean(i / 12);
          // Rings, where the old leaves were
          const r = 0.34 + 0.34 * (1 - i / 12) ** 3 + (i % 2 ? 0.07 : -0.02);
          return Array.from({ length: 8 }, (_, j): Vec => {
            const a = (j / 8) * Math.PI * 2;
            return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
          });
        }),
      ),
      "#b98c5c",
    ),
  ];
  const [x, y, z] = lean(1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + (i % 2) * 0.12;
    const [long, up] = i % 2 ? [4.3, 1.1] : [4.9, 0.55];
    parts.push(
      part(
        sheet(
          (u, v) => {
            const notch = Math.round(u * 12) % 2 ? 0.62 : 1;
            const wide = 0.95 * Math.sin(0.35 + u * 2.65) * notch;
            const across = (v - 0.5) * 2;
            return [
              u * long * (1 - 0.18 * u),
              up * Math.sin(u * 2.2) * 1.4 -
                u * u * 3.4 -
                Math.abs(across) * wide * 0.55,
              across * wide + Math.abs(across) * notch * 0.05,
            ];
          },
          0.05,
          12,
          2,
        ),
        ["#4f9d4f", "#66b35a", "#5aa853"][i % 3],
        [x, y - 0.1, z],
        [0, a, 0],
      ),
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    parts.push(
      part(ball(0.42, 10), "#7a5230", [
        x + Math.cos(a) * 0.5,
        y - 0.55,
        z + Math.sin(a) * 0.5,
      ]),
    );
  }
  return join(parts);
}

/** The terminal and the tower. */
export function buildAirport() {
  const airport = new THREE.Group();
  const white = "#fff6e2";
  const glass = "#4c8fae";
  /** A piece of a round roof, flat underneath. */
  const roof = (r: number, long: number, z: number, color: string) => {
    const arc = new THREE.Shape();
    const half = Math.acos((6.6 + 8.6) / r);
    arc.absarc(0, 0, r, Math.PI / 2 - half, Math.PI / 2 + half, false);
    return part(
      new THREE.ExtrudeGeometry(arc, {
        depth: long,
        bevelEnabled: false,
        curveSegments: 40,
      }),
      color,
      [0, -8.6, z - long / 2],
    );
  };
  const buildings = [
    part(box(44, 7, 14, 0.8), COLORS.paper, [0, 3.5, 0]),
    // The roof, with an edge that hangs over
    roof(23.4, 15, 0, white),
    roof(24, 1.1, 7.4, COLORS.hot),
    roof(24, 1.1, -7.4, COLORS.hot),
    // Glass front behind thin posts
    part(box(39, 4.4, 0.4, 0.15), glass, [0, 2.9, 7.1]),
    ...Array.from({ length: 11 }, (_, i) =>
      part(box(0.34, 4.6, 0.5, 0.1), white, [(i - 5) * 3.9, 2.9, 7.25]),
    ),
    part(box(40, 0.4, 0.7, 0.12), white, [0, 5.2, 7.25]),
    part(box(40, 0.5, 0.8, 0.12), "#d5c19a", [0, 0.6, 7.25]),
    // The way in
    part(box(8.4, 0.5, 4.2, 0.2), COLORS.hot, [0, 4.6, 9.2]),
    ...[-3.7, 3.7].map((x) =>
      part(new THREE.CylinderGeometry(0.2, 0.2, 4.4, 12), white, [
        x,
        2.2,
        10.8,
      ]),
    ),
    part(box(5.6, 3.7, 0.5, 0.15), "#2f6f8c", [0, 1.95, 7.35]),
    part(box(0.2, 3.7, 0.6, 0.08), white, [0, 1.95, 7.4]),
    // Tower
    part(
      turned([
        [3.6, 0],
        [3, 1.2],
        [2.35, 7],
        [2.1, 13],
        [2.3, 16.2],
        [4.1, 17.9],
        [4.4, 18.3],
        [4.4, 18.8],
        [0, 18.8],
      ]),
      COLORS.paper,
      [31, 0, -2],
    ),
    part(new THREE.CylinderGeometry(4.5, 3.6, 3, 10, 1), glass, [31, 20.3, -2]),
    ...Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      return part(
        new THREE.CylinderGeometry(0.15, 0.15, 3.15, 8).rotateX(-0.29),
        white,
        [31 + Math.sin(a) * 4.07, 20.3, -2 + Math.cos(a) * 4.07],
        [0, a, 0],
      );
    }),
    ...Array.from({ length: 3 }, (_, i) =>
      part(box(0.5, 1.1, 0.3, 0.1), glass, [
        31,
        4.5 + i * 3.4,
        0.35 - i * 0.12,
      ]),
    ),
    part(
      turned([
        [4.6, 21.7],
        [5, 21.8],
        [5, 22.2],
        [3.4, 23],
        [0.6, 23.5],
        [0, 23.5],
      ]),
      COLORS.hot,
      [31, 0, -2],
    ),
    part(
      new THREE.CylinderGeometry(0.1, 0.14, 4.6, 8),
      "#8b93a0",
      [31, 25.6, -2],
    ),
    part(ball(0.34, 14), "#e5452f", [31, 28, -2]),
    part(
      sheet(
        (u, v) => {
          const r = Math.sqrt(u) * 1.1;
          const a = v * Math.PI * 2;
          return [Math.cos(a) * r, Math.sin(a) * r, r * r * 0.35];
        },
        0.12,
        5,
        20,
      ),
      white,
      [33, 24.3, -1.4],
      [-0.5, 0.5, 0],
    ),
  ];
  const sign = canvasTexture(
    1024,
    160,
    (ctx) => {
      ctx.fillStyle = "#23298c";
      ctx.fillRect(0, 0, 1024, 160);
      ctx.fillStyle = "#fff6e2";
      ctx.font = "700 104px 'Fredoka Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ARRIVALS, MOSTLY", 512, 116);
    },
    true,
  );
  airport.add(
    mesh(join(buildings), painted({ roughness: 0.7 })),
    mesh(box(18.6, 3.1, 0.5, 0.25), vinyl(COLORS.ink), [0, 8.6, 7.9]),
    mesh(
      new THREE.PlaneGeometry(17.6, 2.75),
      new THREE.MeshStandardMaterial({ map: sign, roughness: 0.7 }),
      [0, 8.6, 8.17],
    ),
  );
  return airport;
}

/** A round bed of daisies in the middle of the grass. */
export function flowerBed() {
  const pieces = [
    part(
      turned([
        [3.7, 0],
        [3.75, 0.3],
        [3.62, 0.58],
        [3.3, 0.6],
        [3.15, 0.42],
        [0, 0.5],
      ]),
      "#e9dcc2",
    ),
    part(ball(3.2, 24), "#5e8f45", [0, 0.3, 0], [0, 0, 0], [1, 0.14, 1]),
  ];
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4;
    const r = Math.sqrt((i + 0.5) / 24) * 2.8;
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const high = 1.15 + (i % 3) * 0.17 - r * 0.08;
    const out = 0.16 * (r / 2.8);
    pieces.push(
      part(new THREE.CylinderGeometry(0.035, 0.05, high, 5), "#4b8a3f", [
        x,
        high / 2,
        z,
      ]),
      part(
        ball(0.13, 8),
        "#ffe08a",
        [x, high + 0.03, z],
        [0, 0, 0],
        [1, 0.7, 1],
      ),
      ...[0, 1].map((j) =>
        part(
          ball(0.2, 6),
          "#5fa34d",
          [
            x + Math.cos(a + 2 + j * 3) * 0.17,
            high * 0.55,
            z + Math.sin(a + 2 + j * 3) * 0.17,
          ],
          [0, -(a + 2 + j * 3), 0.6],
          [1, 0.18, 0.45],
        ),
      ),
    );
    for (let j = 0; j < 7; j++) {
      const b = (j / 7) * Math.PI * 2;
      pieces.push(
        part(
          ball(0.17, 6),
          ["#f58fae", "#fffaf0", "#ff5a9d"][i % 3],
          [
            x + Math.cos(b) * 0.24,
            high + Math.cos(b - a) * -out,
            z + Math.sin(b) * 0.24,
          ],
          [0, -b, 0.15],
          [1, 0.3, 0.62],
        ),
      );
    }
  }
  return join(pieces);
}

/** Two visitors in a saucer with a glass roof. */
export function buildSaucer() {
  const saucer = new THREE.Group();
  const lamps = vinyl("#ffe14d", {
    emissive: "#ffe14d",
    emissiveIntensity: 1.2,
    fog: false,
  });
  saucer.add(
    mesh(
      join([
        part(
          turned([
            [0, -0.95],
            [0.6, -0.92],
            [0.95, -0.72],
            [1.5, -0.5],
            [2.35, -0.22],
            [2.75, -0.06],
          ]),
          "#8f9bad",
        ),
        part(
          turned([
            [2.72, -0.09],
            [2.86, 0],
            [2.78, 0.1],
            [2.2, 0.26],
            [1.6, 0.44],
            [1.42, 0.56],
            [1.3, 0.56],
            [1.24, 0.42],
            [0, 0.4],
          ]),
          "#d3dae4",
        ),
        part(
          new THREE.TorusGeometry(1.42, 0.075, 12, 48),
          "#ff5a9d",
          [0, 0.55, 0],
          [Math.PI / 2, 0, 0],
        ),
        // Sockets for the lamps
        ...Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return part(ball(0.2, 14), "#6d788a", [
            Math.cos(a) * 2.3,
            -0.23,
            Math.sin(a) * 2.3,
          ]);
        }),
      ]),
      painted({ metalness: 0.4, roughness: 0.3, fog: false }),
    ),
    mesh(
      join(
        Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return part(ball(0.155, 14), "#ffffff", [
            Math.cos(a) * 2.38,
            -0.36,
            Math.sin(a) * 2.38,
          ]);
        }),
      ),
      lamps,
    ),
  );
  const skin = "#7fd66b";
  const head = clay([
    { at: [0, 1.02, 0], size: [0.5, 0.46, 0.42] },
    { at: [0, 0.74, 0.08], size: [0.25, 0.24, 0.24], blend: 0.2 },
    ...both((s) => [{ at: [s * 0.24, 0.76, 0.17], size: 0.12, blend: 0.12 }]),
  ]);
  const crew = [-1, 1].map((side) => {
    const eye = (s: number, r: number) =>
      Array.from({ length: 24 }, (_, i): [number, number] => {
        const a = (i / 24) * Math.PI * 2;
        const [x, y] = [Math.cos(a) * r * 0.68, Math.sin(a) * r * 1.15];
        const t = s * -0.45;
        return [
          s * 0.2 + x * Math.cos(t) - y * Math.sin(t),
          x * Math.sin(t) + y * Math.cos(t),
        ];
      });
    const alien = mesh(
      join([
        part(
          sculpt(
            [
              { at: [0, 1.02, 0], size: [0.5, 0.46, 0.42] },
              { at: [0, 0.74, 0.08], size: [0.25, 0.24, 0.24], blend: 0.2 },
              ...both((s) => [
                { at: [s * 0.24, 0.76, 0.17], size: 0.12, blend: 0.12 },
              ]),
              ...limb(
                [
                  [0, 0.6, 0, 0.12],
                  [0, 0.36, 0, 0.2],
                  [0, 0.05, 0, 0.26],
                ],
                0.08,
              ),
              // One arm waves, the other one leans on the edge
              ...limb(
                [
                  [side * 0.16, 0.4, 0, 0.075],
                  [side * 0.48, 0.42, 0.12, 0.06],
                  [side * 0.62, 0.74, 0.16, 0.055],
                ],
                0.05,
              ),
              ...[-1, 0, 1].flatMap((i) =>
                limb(
                  [
                    [side * 0.62, 0.74, 0.16, 0.05],
                    [side * 0.63 + i * 0.09, 0.93, 0.17, 0.034],
                  ],
                  0.02,
                ),
              ),
              ...limb(
                [
                  [side * -0.16, 0.4, 0, 0.075],
                  [side * -0.33, 0.2, 0.2, 0.055],
                ],
                0.05,
              ),
              ...limb(
                [
                  [0, 1.42, 0, 0.034],
                  [side * 0.06, 1.68, 0, 0.026],
                ],
                0.05,
              ),
            ],
            0.045,
          ),
          skin,
        ),
        ...[-1, 1].flatMap((s) => [
          part(
            press(head, eye(s, 0.155), [0, 0.99, 2], [0, 0, 0], 0.02),
            "#1d2a20",
          ),
          part(ball(0.03, 10), "#ffffff", [s * 0.17, 1.06, 0.44]),
        ]),
        part(
          press(
            head,
            soft(
              [
                [-0.1, 0.03],
                [0, 0.01],
                [0.1, 0.03],
                [0, -0.05],
              ],
              2,
            ),
            [0, 0.71, 2],
            [0, 0, 0],
            0.012,
          ),
          "#2f6b34",
        ),
        part(ball(0.085, 14), "#ff5a9d", [side * 0.07, 1.74, 0]),
      ]),
      painted({ roughness: 0.4, fog: false }),
      [side * 0.6, 0.4, 0.25],
      [0, 0, 0],
      0.78,
    );
    saucer.add(alien);
    return alien;
  });
  const dome = mesh(
    new THREE.SphereGeometry(1.4, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: "#d9f3ff",
      transparent: true,
      opacity: 0.24,
      roughness: 0.08,
      depthWrite: false,
      fog: false,
    }),
    [0, 0.5, 0],
    [0, 0, 0],
    [1, 1.12, 1],
  );
  dome.castShadow = false;
  saucer.add(dome);
  return { saucer, crew, lamps };
}

/**
 * The mountain behind the airport, with a plane-sized dent in it. The plane
 * comes from +z and stops with its nose in the rock.
 */
export function buildMountain(height: number) {
  const mountain = new THREE.Group();
  const lumps: Lump[] = [
    // Three tops, and the ridges that run down from them
    { from: [-5, 0, -25], to: [-6, 29, -26], r: 17, end: 2.2 },
    { from: [17, 0, -27], to: [18, 19, -27], r: 13, end: 2.4, blend: 3 },
    { from: [-27, 0, -24], to: [-26, 20, -25], r: 13, end: 2.6, blend: 3 },
    { from: [1, 0, -15.5], to: [-4, 21, -23], r: 11.5, end: 3, blend: 2.5 },
    { from: [13, 0, -17], to: [16, 13, -25], r: 7.5, end: 2.5, blend: 2 },
    { from: [-15, 0, -15], to: [-9, 20, -24], r: 7, end: 2.5, blend: 2 },
    { from: [-30, 0, -14], to: [-27, 11, -23], r: 6, end: 2.4, blend: 2 },
    { from: [28, 0, -19], to: [21, 12, -26], r: 6.5, end: 2.4, blend: 2 },
    // A ledge with a view
    { at: [7.8, height + 0.6, -10], size: [5.4, 1.5, 4.6], blend: 1.6 },
    // Stones at the foot
    { at: [9, 0, -5], size: [2.6, 1.9, 2.2], blend: 0.8 },
    { at: [-11, 0, -6], size: [3.4, 2.4, 2.6], blend: 0.8 },
    { at: [20, 0, -9], size: [3, 1.8, 2.4], blend: 0.8 },
  ];
  const dent: Lump = {
    from: [0, height, 4],
    to: [0, height - 0.2, -8],
    r: 2.35,
    end: 1.9,
    blend: 0.5,
    carve: true,
  };
  const rock = sculpt([...lumps, dent], 0.62);
  const spots = rock.getAttribute("position");
  const shades = new Float32Array(spots.count * 3);
  const [low, high, pale, mixed] = [
    "#8d6249",
    "#b98962",
    "#d3a87b",
    "#ffffff",
  ].map((color) => new THREE.Color(color));
  for (let i = 0; i < spots.count; i++) {
    const [x, y, z] = [spots.getX(i), spots.getY(i), spots.getZ(i)];
    // Layers of stone, a little crooked
    const layer = Math.sin(y * 0.95 + Math.sin(x * 0.16) * 1.6 + z * 0.12);
    mixed.lerpColors(low, high, THREE.MathUtils.smoothstep(y, -4, 17));
    mixed.lerp(pale, THREE.MathUtils.smoothstep(layer, 0.25, 0.8) * 0.45);
    mixed.toArray(shades, i * 3);
  }
  rock.setAttribute("color", new THREE.BufferAttribute(shades, 3));

  // Snow lies on it like icing, with drips
  const thicker = lumps.slice(0, 6).map((lump): Lump => {
    if (!("from" in lump)) return lump;
    // Only the upper half, because the rest has no snow anyway
    const { from, to, r, end = r } = lump;
    const half = (p: number, q: number) => (p + q) / 2;
    return {
      ...lump,
      from: [half(from[0], to[0]), half(from[1], to[1]), half(from[2], to[2])],
      r: half(r, end) + 0.6,
      end: end + 0.7,
    };
  });
  const snow = sculpt(thicker, 0.36, (x, y, z) => {
    const drips =
      Math.sin(x * 0.7 + z * 0.2) * 1.1 + Math.sin(x * 0.29 - z * 0.35) * 1.2;
    // Less steep than the real distance, so the edge comes out round
    return (17.2 + drips - y) * 0.7;
  });

  // Broken stone around the hole
  const chips: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2;
    const r = 2.45 + (i % 3) * 0.22;
    const size = 0.42 + ((i * 7) % 5) * 0.11;
    chips.push(
      part(
        new THREE.IcosahedronGeometry(size, 0),
        ["#b98962", "#9b6e50", "#d3a87b"][i % 3],
        [
          Math.cos(a) * r,
          height + Math.sin(a) * r,
          -4 - Math.max(0, Math.sin(a)) * 1.7 - (i % 4) * 0.2,
        ],
        [i, i * 2, i * 3],
        [1, 0.75, 1.1],
      ),
    );
  }
  const post = [
    part(new THREE.CylinderGeometry(0.13, 0.15, 3.4, 12), "#7a5236", [
      10.2,
      height + 3.4,
      -8.3,
    ]),
    part(box(4.6, 1.7, 0.22, 0.12), "#7a5236", [10.2, height + 4.5, -8.15]),
  ];
  const words = canvasTexture(
    512,
    180,
    (ctx) => {
      ctx.fillStyle = "#fff6e2";
      ctx.fillRect(0, 0, 512, 180);
      ctx.fillStyle = "#23298c";
      ctx.textAlign = "center";
      ctx.font = "700 82px 'Fredoka Variable', sans-serif";
      ctx.fillText("NICE VIEW", 256, 88);
      ctx.font = "600 46px 'Fredoka Variable', sans-serif";
      ctx.fillText("please do not park", 256, 150);
    },
    true,
  );
  const sign = new THREE.Group();
  sign.add(
    mesh(join(post), painted({ roughness: 0.8 })),
    mesh(
      new THREE.PlaneGeometry(4.3, 1.45),
      new THREE.MeshStandardMaterial({ map: words, roughness: 0.8 }),
      [10.2, height + 4.5, -8.02],
    ),
  );
  const broken = mesh(
    join(chips),
    painted({ roughness: 0.95, flatShading: true }),
  );
  mountain.add(
    mesh(rock, painted({ roughness: 0.95 })),
    mesh(snow, vinyl("#f7fbff", { roughness: 0.6 })),
    broken,
    sign,
  );
  return { mountain, broken };
}
