import * as THREE from "three";
import { eyeball, place } from "./animals.ts";
import {
  bake,
  bend,
  both,
  clay,
  limb,
  line,
  sculpt,
  turned,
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
import { once } from "./limbs.ts";

/**
 * Everything that is in the way or after the plane. Animals look at +z, and
 * stand or swim at y = 0. The sizes are small, the scenes make them big.
 */
const INK = COLORS.dark;

/** Paints a shape face by face, so that the edges of the paint are sharp. */
function tint(
  geometry: THREE.BufferGeometry,
  color: (x: number, y: number, z: number) => string,
) {
  const piece = part(geometry, "#ffffff");
  const at = piece.getAttribute("position");
  const colors = piece.getAttribute("color");
  const known = new Map<string, THREE.Color>();
  for (let i = 0; i < at.count; i += 3) {
    const middle = (get: "getX" | "getY" | "getZ") =>
      (at[get](i) + at[get](i + 1) + at[get](i + 2)) / 3;
    const name = color(middle("getX"), middle("getY"), middle("getZ"));
    let paint = known.get(name);
    if (!paint) known.set(name, (paint = new THREE.Color(name)));
    for (let j = 0; j < 3; j++) colors.setXYZ(i + j, paint.r, paint.g, paint.b);
  }
  return piece;
}

/** The same plane, painted by another airline. */
export function buildOther(plane: THREE.Object3D) {
  const other = plane.clone(true);
  const [pink, blue] = [COLORS.hot, "#2f86f6"].map((c) => new THREE.Color(c));
  other.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const { geometry } = object as THREE.Mesh;
    if (!geometry.getAttribute("color")) return;
    const copy = geometry.clone();
    const colors = copy.getAttribute("color");
    for (let i = 0; i < colors.count; i++)
      if (
        Math.abs(colors.getX(i) - pink.r) < 0.01 &&
        Math.abs(colors.getY(i) - pink.g) < 0.01
      )
        colors.setXYZ(i, blue.r, blue.g, blue.b);
    (object as THREE.Mesh).geometry = copy;
  });
  other.visible = true;
  other.position.set(0, 0, 0);
  other.rotation.set(0, 0, 0);
  return other;
}

/** A goose on its way south, with sunglasses. About 2 long. */
const flying = once((_: 0) => {
  const orange = "#ee8322";
  const body = join([
    part(
      sculpt(
        [
          { at: [0, 0, -0.1], size: [0.34, 0.3, 0.62] },
          ...limb(
            bend([
              [0, 0.02, 0.3, 0.22],
              [0, 0.1, 0.65, 0.12],
              [0, 0.16, 1, 0.1],
            ]),
            0.12,
          ),
          { at: [0, 0.2, 1.12], size: [0.15, 0.14, 0.18], blend: 0.08 },
          ...[-1, 0, 1].map((i): Lump => ({
            from: [i * 0.08, 0.04, -0.6],
            to: [i * 0.2, 0.08, -1 + Math.abs(i) * 0.06],
            r: 0.11,
            end: 0.05,
            blend: 0.05,
          })),
        ],
        0.045,
      ),
      "#fbf7ee",
    ),
    part(
      sculpt(
        [
          { at: [0, 0.17, 1.28], size: [0.09, 0.06, 0.12] },
          { at: [0, 0.14, 1.4], size: [0.07, 0.035, 0.12], blend: 0.05 },
        ],
        0.03,
      ),
      orange,
    ),
    ...[-1, 1].flatMap((s) => [
      part(box(0.03, 0.1, 0.15, 0.015), INK, [s * 0.145, 0.25, 1.16]),
      part(pill(0.035, 0.3), orange, [s * 0.12, -0.24, -0.62], [1.4, 0, 0]),
    ]),
    part(box(0.26, 0.05, 0.04, 0.015), INK, [0, 0.27, 1.25]),
  ]);
  const wing = (s: number) =>
    part(
      sculpt(
        [
          { at: [s * 0.45, 0, 0.08], size: [0.5, 0.055, 0.26] },
          ...[0, 1, 2, 3, 4].map((i): Lump => ({
            from: [s * (0.35 + i * 0.16), 0, 0.02],
            to: [s * (0.62 + i * 0.22), 0, -0.5 + i * 0.12],
            r: 0.07,
            end: 0.035,
            blend: 0.03,
          })),
        ],
        0.045,
      ),
      "#7f88b5",
    );
  return { body, wings: [wing(-1), wing(1)] };
});

/** Many geese in one go. `spots` are [x, y, z] in the size of a goose. */
export function buildFlock(spots: Vec[]) {
  const root = new THREE.Group();
  const parts = flying(0);
  const skin = () => painted({ roughness: 0.75 });
  const all = [parts.body, ...parts.wings].map((geometry) => {
    const many = new THREE.InstancedMesh(geometry, skin(), spots.length);
    many.frustumCulled = false;
    root.add(many);
    return many;
  });
  const matrix = new THREE.Matrix4();
  const flap = new THREE.Matrix4();
  const live = (clock: number) => {
    spots.forEach(([x, y, z], i) => {
      const beat = clock * 9 + i * 1.7;
      matrix.makeTranslation(
        x,
        y + Math.sin(beat) * 0.12 + Math.sin(clock * 0.9 + i) * 0.4,
        z,
      );
      all[0].setMatrixAt(i, matrix);
      for (const side of [0, 1]) {
        flap.makeRotationZ((side ? 1 : -1) * (0.15 + Math.sin(beat) * 0.75));
        flap.setPosition(side ? 0.2 : -0.2, 0.12, 0);
        all[side + 1].setMatrixAt(i, flap.premultiply(matrix));
      }
    });
    for (const many of all) many.instanceMatrix.needsUpdate = true;
  };
  live(0);
  return { root, live };
}
/** A V of geese that leads to +z. */
export const vee = (count: number, wide: number): Vec[] =>
  Array.from({ length: count }, (_, i) => {
    const row = Math.ceil(i / 2);
    return [(i % 2 ? 1 : -1) * row * wide, row * 0.12, -row * wide * 0.8];
  });

/** A thin rock in the sea, 10 high, with one tree and one flat place on top. */
export const buildPeak = once((_: 0) => {
  const rock = sculpt(
    [
      { from: [0, -1, 0], to: [0.2, 7, 0], r: 3.1, end: 1.35 },
      { from: [0.2, 6, 0], to: [0, 9.3, 0], r: 1.35, end: 0.8, blend: 0.8 },
      { from: [-2.4, -1, 0.6], to: [-1.6, 4.4, 0.3], r: 1.5, end: 0.6 },
      { from: [2.5, -1, -0.5], to: [1.7, 3.2, -0.2], r: 1.4, end: 0.6 },
      { from: [0.6, -1, 2.4], to: [0.5, 2.6, 1.4], r: 1.3, end: 0.6 },
      { from: [3.4, -1, 1.6], to: [3.3, 1, 1.4], r: 0.9, end: 0.4 },
      { from: [-3.6, -1, -1.4], to: [-3.4, 1.5, -1.2], r: 0.9, end: 0.4 },
    ].map((lump) => ({ ...lump, blend: 0.7 }) as Lump),
    0.2,
    // Cut flat at the top, so that something can stand there
    (_x, y) => y - 9.45,
  );
  const stone = ["#8d6249", "#a9795a", "#c39168", "#d3a87b"];
  const pieces = [
    tint(rock, (x, y, z) => {
      const layer = y * 1.1 + Math.sin(x * 0.8) * 0.5 + Math.sin(z * 0.9) * 0.4;
      return y > 8.95
        ? "#74ba55"
        : stone[((Math.floor(layer) % 4) + 4 + (y < 0.4 ? 1 : 0)) % 4];
    }),
    part(
      sculpt(
        [
          { at: [0, 9.35, 0], size: [0.95, 0.24, 0.95] },
          { at: [-0.75, 9, 0.3], size: [0.3, 0.45, 0.3], blend: 0.2 },
          { at: [0.6, 8.95, 0.5], size: [0.26, 0.5, 0.26], blend: 0.2 },
          { at: [-1.6, 4.75, 0.35], size: [0.62, 0.28, 0.6] },
          { at: [1.7, 3.55, -0.2], size: [0.6, 0.28, 0.6] },
          { at: [0.5, 2.95, 1.45], size: [0.6, 0.26, 0.55] },
        ],
        0.09,
      ),
      "#74ba55",
    ),
    // One tree that wanted to be alone
    part(pill(0.07, 0.8), "#7a5236", [-1.6, 5.3, 0.35], [0, 0, 0.25]),
    ...[
      [-1.85, 5.95, 0.35, 0.42],
      [-1.5, 6.1, 0.55, 0.36],
      [-1.75, 6.25, 0.1, 0.36],
    ].map(([x, y, z, r]) => part(ball(r, 14), "#5da447", [x, y, z])),
  ];
  return join(pieces);
});

const GORES = ["#ff5a9d", "#ffffff", "#ffd23f", "#ffffff"];
/** The envelope is 10 wide, and the floor of the basket is at y = 0. */
export function buildBalloon() {
  const root = new THREE.Group();
  const shape = new THREE.LatheGeometry(
    bend(
      [
        [0.75, 3.1, 0, 1],
        [2.6, 5, 0, 1],
        [4.6, 7.8, 0, 1],
        [4.9, 10.4, 0, 1],
        [3.4, 13.2, 0, 1],
        [0.001, 14.4, 0, 1],
      ],
      30,
    ).map(([x, y]) => new THREE.Vector2(Math.max(0, x), y)),
    48,
  );
  const cloth = tint(shape, (x, _y, z) => {
    const a = Math.atan2(z, x) + Math.PI;
    return GORES[Math.floor((a / (Math.PI * 2)) * 16) % 4];
  });
  const ropes = [-1, 1].flatMap((x) =>
    [-1, 1].map((z) =>
      part(
        new THREE.CylinderGeometry(0.035, 0.035, 2.2, 6),
        "#7a5236",
        [x * 0.68, 2.2, z * 0.68],
        [z * 0.04, 0, x * -0.04],
      ),
    ),
  );
  const basket = [
    part(box(1.6, 1.1, 1.6, 0.18), "#c98a4b", [0, 0.6, 0]),
    part(box(1.78, 0.2, 1.78, 0.09), "#8d5a2e", [0, 1.2, 0]),
    part(box(1.66, 0.12, 1.66, 0.05), "#a86f3a", [0, 0.72, 0]),
    part(box(1.66, 0.12, 1.66, 0.05), "#a86f3a", [0, 0.36, 0]),
    part(box(0.5, 0.35, 0.5, 0.08), "#8b93a0", [0, 2.75, 0]),
    part(
      turned([
        [4.86, 9],
        [5, 9.6],
        [4.93, 10.4],
        [4.72, 11],
      ]),
      "#8a5cf0",
    ),
  ];
  // Two people who came for the cheese
  const guests = [-1, 1].flatMap((s) => [
    part(pill(0.27, 0.3), s > 0 ? "#2f86f6" : "#8ddb3c", [s * 0.36, 1.45, 0.2]),
    part(ball(0.27, 18), s > 0 ? "#f3a883" : "#a8683f", [s * 0.36, 2, 0.22]),
    ...place(eyeball(0.07, "#f3a883", 0), [s * 0.36 - 0.1, 2.05, 0.43]),
    ...place(eyeball(0.07, "#f3a883", 0), [s * 0.36 + 0.1, 2.05, 0.43]),
    part(ball(0.06, 10), INK, [s * 0.36, 1.88, 0.45]),
    part(
      new THREE.SphereGeometry(0.29, 18, 10, 0, Math.PI * 2, 0, 1.3),
      s > 0 ? "#ffd23f" : "#ff5a9d",
      [s * 0.36, 2.07, 0.2],
    ),
  ]);
  const cheese = part(
    new THREE.CylinderGeometry(0.28, 0.28, 0.2, 14, 1, false, 0, 5),
    "#ffcf3f",
    [0, 1.42, 0.7],
  );
  const flame = mesh(
    turned([
      [0, 0.9],
      [0.12, 0.5],
      [0.2, 0.15],
      [0.1, 0],
    ]),
    new THREE.MeshBasicMaterial({ color: "#ff9c2f" }),
    [0, 2.95, 0],
  );
  root.add(
    mesh(cloth, painted({ roughness: 0.6, side: THREE.DoubleSide })),
    mesh(
      join([...ropes, ...basket, ...guests, cheese]),
      painted({ roughness: 0.7 }),
    ),
    flame,
  );
  const live = (clock: number) => {
    flame.scale.y = 0.6 + Math.max(0, Math.sin(clock * 2)) * 1.1;
    root.rotation.z = Math.sin(clock * 0.7) * 0.04;
  };
  return { root, live };
}

/** The flying advert, 20 long from side to side, 7 high. */
export function buildBlimp() {
  const root = new THREE.Group();
  const skin = new THREE.LatheGeometry(
    Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const r = 3.5 * Math.sin(Math.PI * t ** 0.86) ** 0.62;
      return new THREE.Vector2(i % 40 ? r : 0.001, 10 - t * 20);
    }),
    48,
  ).rotateZ(-Math.PI / 2);
  const hull = tint(skin, (x) =>
    x > 8.2 || x < -7.4
      ? "#ffd23f"
      : x > 7.5 || x < -6.6
        ? "#ffffff"
        : "#8a5cf0",
  );
  const fins = [0, 1, 2, 3].map((i) => {
    const fin = sculpt(
      [
        { from: [0, 0, 0], to: [-1.4, 2.4, 0], r: 1.25, end: 0.7 },
        { from: [-1.6, 0, 0], to: [-2.2, 2.4, 0], r: 0.9, end: 0.6 },
      ],
      0.16,
    ).scale(1, 1, 0.2);
    return part(
      fin,
      "#ff5a9d",
      [-6.8, 0, 0],
      [(i * Math.PI) / 2, 0, 0],
    ).translate(0, [2, 0, -2, 0][i], [0, 2, 0, -2][i]);
  });
  const cabin = [
    part(box(4.4, 1.3, 1.7, 0.5), "#ffffff", [0.6, -3.85, 0]),
    ...[-1, 1].flatMap((s) =>
      [0, 1, 2, 3].map((i) =>
        part(box(0.7, 0.55, 0.08, 0.04), "#2a4a8f", [
          -0.9 + i * 1,
          -3.75,
          s * 0.85,
        ]),
      ),
    ),
  ];
  const advert = canvasTexture(
    768,
    288,
    (ctx) => {
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(0, 0, 768, 288);
      ctx.fillStyle = "#23298c";
      ctx.textAlign = "left";
      ctx.font = "700 118px 'Fredoka Variable', sans-serif";
      ctx.fillText("SOFAS", 340, 142);
      ctx.fillStyle = "#ff3f86";
      ctx.font = "700 74px 'Fredoka Variable', sans-serif";
      ctx.fillText("sit. nice.", 344, 226);
      // The sofa itself
      const soft = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fill();
      };
      ctx.fillStyle = "#23298c";
      soft(70, 214, 18, 40, 6);
      soft(236, 214, 18, 40, 6);
      ctx.fillStyle = "#e23c79";
      soft(62, 70, 200, 130, 34);
      ctx.fillStyle = "#ff5a9d";
      soft(30, 122, 62, 104, 28);
      soft(232, 122, 62, 104, 28);
      soft(78, 148, 82, 62, 18);
      soft(164, 148, 82, 62, 18);
    },
    true,
  );
  const boards = [1, -1].map((s) =>
    mesh(
      new THREE.PlaneGeometry(10.2, 3.82),
      new THREE.MeshStandardMaterial({ map: advert, roughness: 0.6 }),
      [0.3, 0, s * 3.72],
      [0, s > 0 ? 0 : Math.PI, 0],
    ),
  );
  const frames = [1, -1].map((s) =>
    part(box(10.7, 4.3, 0.3, 0.14), "#ffffff", [0.3, 0, s * 3.54]),
  );
  root.add(
    mesh(hull, painted({ roughness: 0.45 })),
    mesh(join([...fins, ...cabin, ...frames]), painted({ roughness: 0.5 })),
    ...boards,
  );
  const live = (clock: number) => {
    root.rotation.z = Math.sin(clock * 0.6) * 0.025;
  };
  return { root, live };
}

/** 10 long, with a smile. It swims at y = 0. */
export function buildWhale() {
  const root = new THREE.Group();
  const [blue, pale] = ["#4f8df5", "#e9f2ff"];
  const body = clay([
    ...limb(
      bend([
        [0, 0.5, -4.4, 0.3],
        [0, 0.1, -3, 0.72],
        [0, 0, -1, 1.45],
        [0, 0, 1.3, 1.85],
        [0, -0.05, 3.2, 1.6],
        [0, -0.1, 4.2, 1.05],
      ]),
    ),
    { at: [0, -0.5, 3.2], size: [1.55, 1.1, 1.9], blend: 0.5 },
    {
      from: [0, 1.4, -1.5],
      to: [0, 1.9, -2.1],
      r: 0.35,
      end: 0.14,
      blend: 0.3,
    },
  ]);
  const skin = tint(bake(body, 0.13), (x, y, z) => {
    const edge = -0.35 + Math.max(0, z - 2) * 0.12 - Math.max(0, -z) * 0.35;
    if (y > edge || z < -2.6) return blue;
    // Folds under the chin
    return Math.abs(((x * 1.9 + 50) % 1) - 0.5) < 0.12 ? "#b9d0f5" : pale;
  });
  const fluke = sculpt(
    both((s) => [
      { from: [0, 0.55, -4.4], to: [s * 1.7, 0.75, -5.4], r: 0.4, end: 0.2 },
      { from: [0, 0.55, -4.7], to: [s * 1, 0.65, -5.4], r: 0.35, end: 0.2 },
    ]),
    0.1,
  );
  const fin = (s: number) =>
    sculpt(
      [
        {
          from: [s * 1.5, -0.7, 1.5],
          to: [s * 3.1, -1.1, 0.3],
          r: 0.42,
          end: 0.2,
        },
      ],
      0.1,
    );
  const face = [-1, 1].flatMap((s) => [
    ...place(eyeball(0.27, blue, 0.25), [s * 1.5, 0.42, 3.15], [0, s * 1.1, 0]),
    part(
      line(
        body,
        bend(
          [
            [s * 0.25, -0.12, 5, 1],
            [s * 1.1, -0.2, 4.4, 1],
            [s * 1.66, -0.12, 3.2, 1],
            [s * 1.75, 0.16, 2.6, 1],
          ],
          14,
        ).map(([x, y, z]): Vec => [x, y, z]),
        0.05,
        0.01,
      ),
      "#28407e",
    ),
  ]);
  const drops = Array.from({ length: 22 }, (_, i) =>
    mesh(ball(0.1 + (i % 3) * 0.05, 8), vinyl("#dff4ff", { roughness: 0.2 })),
  );
  const spout = new THREE.Group();
  spout.position.set(0, 1.75, 2);
  spout.add(...drops);
  root.add(
    mesh(
      join(
        [
          skin,
          part(fluke, blue),
          part(fin(-1), blue),
          part(fin(1), blue),
        ].concat(face),
      ),
      painted({ roughness: 0.4 }),
    ),
    spout,
  );
  const live = (clock: number) => {
    drops.forEach((drop, i) => {
      const t = (clock * 0.8 + i / drops.length) % 1;
      const a = i * 2.4;
      drop.position.set(
        Math.cos(a) * t * 1.1,
        5.4 * t * (1 - t) * 1.6,
        Math.sin(a) * t * 1.1,
      );
      drop.scale.setScalar(Math.max(0.01, 1 - t * 0.6));
    });
  };
  return { root, spout, live };
}

const teeth = (
  count: number,
  spread: number,
  spot: (a: number) => Vec,
  up: boolean,
) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((i + 0.5) / count - 0.5) * spread;
    return part(new THREE.ConeGeometry(0.1, 0.26, 8), "#ffffff", spot(a), [
      up ? 0 : Math.PI,
      0,
      0,
    ]);
  });
/** 6 long, and all of it wants lunch. */
export function buildShark() {
  const root = new THREE.Group();
  const [back, belly] = ["#7f95c9", "#f2f6ff"];
  const body = clay([
    ...limb(
      bend([
        [0, 0, -3, 0.18],
        [0, 0, -1.8, 0.5],
        [0, 0.05, 0, 0.98],
        [0, 0.18, 1.5, 0.98],
        [0, 0.42, 2.7, 0.5],
        [0, 0.46, 3.1, 0.22],
      ]),
    ),
    ...both((s) => [{ at: [s * 0.62, 0.62, 1.55], size: 0.3, blend: 0.25 }]),
    {
      at: [0, -0.55, 2.35],
      size: [0.74, 0.72, 1.15],
      carve: true,
      blend: 0.08,
    },
  ]);
  const skin = tint(bake(body, 0.085), (_x, y, z) =>
    y > -0.12 + Math.max(0, z - 1) * 0.24 ? back : belly,
  );
  const fin = (from: Vec, to: Vec, r: number, end: number) =>
    sculpt([{ from, to, r, end }], 0.08);
  const fins = [
    part(
      fin([0, 0.7, 0.1], [0, 1.95, -0.75], 0.5, 0.12),
      back,
      [0, 0, 0],
      [0, 0, 0],
      [0.3, 1, 1],
    ),
    part(
      fin([0, 0, -2.8], [0, 1.2, -3.7], 0.34, 0.1),
      back,
      [0, 0, 0],
      [0, 0, 0],
      [0.4, 1, 1],
    ),
    part(
      fin([0, 0, -2.8], [0, -0.7, -3.5], 0.28, 0.1),
      back,
      [0, 0, 0],
      [0, 0, 0],
      [0.4, 1, 1],
    ),
    ...[-1, 1].map((s) =>
      part(
        fin([s * 0.7, 0, 0.7], [s * 1.9, 0, -0.1], 0.4, 0.12),
        back,
        [0, -0.35, 0],
        [0, 0, s * -0.3],
        [1, 0.35, 1],
      ),
    ),
  ];
  const throat = part(
    ball(1, 22),
    "#d12f5e",
    [0, -0.4, 1.45],
    [0, 0, 0],
    [0.7, 0.6, 0.72],
  );
  const upper = teeth(
    9,
    2.5,
    (a) => [
      Math.sin(a) * 0.62,
      0.02 + Math.cos(a) * 0.05,
      1.95 + Math.cos(a) * 0.72,
    ],
    false,
  );
  const eyes = [-1, 1].flatMap((s) => [
    ...place(
      eyeball(0.24, back, 0.3, s * 0.5),
      [s * 0.6, 0.86, 1.78],
      [0, s * 0.4, 0],
    ),
    // Gills
    ...[0, 1, 2].map((i) =>
      part(
        line(
          body,
          [
            [s * 0.95, 0.25, 0.75 - i * 0.24],
            [s * 1, -0.05, 0.68 - i * 0.24],
            [s * 0.9, -0.3, 0.72 - i * 0.24],
          ],
          0.03,
          0.01,
        ),
        "#4c5f92",
      ),
    ),
  ]);
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.5, 1.2);
  jaw.add(
    mesh(
      join([
        part(
          sculpt(
            [
              { at: [0, -0.2, 0.75], size: [0.7, 0.26, 0.95] },
              { at: [0, 0.02, 0.8], size: [0.5, 0.2, 0.75], carve: true },
            ],
            0.07,
          ),
          belly,
        ),
        part(
          ball(1, 16),
          "#ff8fb1",
          [0, -0.12, 0.75],
          [0, 0, 0],
          [0.45, 0.12, 0.62],
        ),
        ...teeth(
          8,
          2.5,
          (a) => [Math.sin(a) * 0.58, 0.03, 0.8 + Math.cos(a) * 0.76],
          true,
        ),
      ]),
      painted({ roughness: 0.4 }),
    ),
  );
  root.add(
    mesh(
      join([skin, ...fins, throat, ...upper, ...eyes]),
      painted({ roughness: 0.4 }),
    ),
    jaw,
  );
  /** `open` is how wide the mouth is, 0 to 1. */
  const live = (clock: number, open: number) => {
    jaw.rotation.x = open * 0.75 * (0.75 + Math.sin(clock * 9) * 0.25);
  };
  return { root, live };
}

/** A soft arm with cups on the side that looks at `inside`. */
export function arm(points: [number, number, number, number][], inside: Vec) {
  const beads = bend(points, 34);
  const middle = new THREE.Vector3(...inside);
  const cups = beads.slice(3, -2).flatMap(([x, y, z, r], i) => {
    if (i % 2) return [];
    const at = new THREE.Vector3(x, y, z);
    const way = middle.clone().sub(at).normalize();
    at.addScaledVector(way, r * 0.92);
    return [part(ball(r * 0.3, 10), "#ffd9c2", [at.x, at.y, at.z])];
  });
  const thick = Math.min(...points.map((point) => point[3]));
  return join([
    part(sculpt(limb(beads), Math.max(0.05, thick * 0.6)), "#ff8a1f"),
    ...cups,
  ]);
}
/** The head is 5 high. The arms belong to the scene it is in. */
export function buildKraken() {
  const root = new THREE.Group();
  const orange = "#ff8a1f";
  const head = clay([
    { at: [0, 3.1, -0.3], size: [1.9, 2.1, 1.9] },
    { at: [0, 1.3, 0.1], size: [1.55, 1.2, 1.45], blend: 0.8 },
    ...both((s) => [{ at: [s * 0.8, 1.75, 0.95], size: 0.6, blend: 0.4 }]),
    { from: [0, 0.6, 0], to: [0, -1, 0], r: 1.2, end: 1.6, blend: 0.6 },
  ]);
  const spots: [number, number, number, number][] = [
    [0.7, 4.7, 0.5, 0.3],
    [-0.9, 4.3, 0.9, 0.24],
    [0, 4.1, 1.55, 0.2],
    [1.5, 3.6, 0.7, 0.26],
    [-1.6, 3.3, 0.6, 0.3],
    [-0.3, 5.1, -0.1, 0.24],
  ];
  root.add(
    mesh(
      join([
        part(bake(head, 0.12), orange),
        ...spots.map(([x, y, z, r]) =>
          part(ball(r, 14), "#ffb35c", [x, y, z], [0, 0, 0], [1, 1, 0.45]),
        ),
        ...[-1, 1].flatMap((s) => [
          ...place(
            eyeball(0.58, orange, 0.12),
            [s * 0.82, 1.85, 1.2],
            [0, s * 0.18, 0],
          ),
          part(
            ball(0.24, 14),
            "#ff6f8f",
            [s * 1.18, 0.98, 1.12],
            [0, 0, 0],
            [1, 0.6, 0.5],
          ),
        ]),
        part(
          line(
            head,
            bend(
              [
                [-0.42, 1, 1.6, 1],
                [0, 0.78, 1.7, 1],
                [0.42, 1, 1.6, 1],
              ],
              10,
            ).map(([x, y, z]): Vec => [x, y, z]),
            0.06,
            0.01,
          ),
          "#7a2f12",
        ),
      ]),
      painted({ roughness: 0.35 }),
    ),
  );
  const live = (clock: number) => {
    root.rotation.z = Math.sin(clock * 1.4) * 0.05;
    root.scale.set(
      1 + Math.sin(clock * 2.2) * 0.02,
      1 - Math.sin(clock * 2.2) * 0.02,
      1,
    );
  };
  return { root, live };
}

/** About 12 wide, and in a bad mood. */
export function buildGrump() {
  const root = new THREE.Group();
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 3.4],
    [-3.2, -0.6, -0.2, 2.5],
    [3.2, -0.5, -0.2, 2.6],
    [-1.6, 2, -0.5, 2.4],
    [1.7, 2.3, -0.5, 2.5],
    [-5, -1.2, -0.3, 1.6],
    [5.1, -1.2, -0.3, 1.6],
    [0, -1.6, 0, 2.6],
    [-2.2, -1.9, 0.4, 1.8],
    [2.2, -1.9, 0.4, 1.8],
  ];
  const body = clay(
    puffs.map(([x, y, z, r]) => ({ at: [x, y, z], size: r, blend: 0.5 })),
  );
  const cloud = tint(bake(body, 0.24), (_x, y) =>
    y < -2.2 ? "#a9b2d6" : y < -1 ? "#bcc5e4" : "#d5dbf0",
  );
  const face = join([
    ...[-1, 1].flatMap((s) => [
      ...place(
        eyeball(0.72, "#a9b2d6", 0.35, s * 0.55),
        [s * 1.25, 0.65, 2.95],
        [0, s * 0.2, 0],
      ),
      part(
        pill(0.17, 1.25),
        "#5a628f",
        [s * 1.3, 1.75, 3.35],
        [0, 0, Math.PI / 2 + s * 0.42],
      ),
      part(
        ball(0.4, 16),
        "#ff9cc6",
        [s * 2.5, -0.35, 2.55],
        [0, s * 0.6, 0],
        [1, 0.6, 0.4],
      ),
    ]),
    part(
      sculpt(
        limb(
          bend(
            [
              [-0.75, -1.05, 3.05, 0.13],
              [0, -0.6, 3.3, 0.15],
              [0.75, -1.05, 3.05, 0.13],
            ],
            12,
          ),
        ),
        0.05,
      ),
      "#5a628f",
    ),
  ]);
  root.add(
    mesh(cloud, painted({ roughness: 0.9 })),
    mesh(face, painted({ roughness: 0.4 })),
  );
  const live = (clock: number) => {
    root.rotation.z = Math.sin(clock * 1.6) * 0.05;
    root.scale.setScalar(1 + Math.sin(clock * 3) * 0.02);
  };
  return { root, live };
}
