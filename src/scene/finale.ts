import * as THREE from "three";
import type { Extra } from "../game/endings.ts";
import type { Outcome } from "../game/landing.ts";
import { buildCow, buildGoose, salmon } from "./animals.ts";
import {
  ball,
  box,
  COLORS,
  join,
  mesh,
  painted,
  part,
  pill,
  seeded,
  vinyl,
  type Vec,
} from "./kit.ts";
import {
  arm,
  buildBalloon,
  buildBlimp,
  buildFlock,
  buildGrump,
  buildKraken,
  buildOther,
  buildPeak,
  buildShark,
  buildWhale,
  vee,
} from "./wild.ts";

/** Where the last picture is taken, in the coordinates of the plane. */
export type Setting = {
  /** On the ground the people stand next to the plane, else on its roof. */
  on: "land" | "rock" | "sea" | "air";
  /** Metres that everything is above the sea. */
  base: number;
  /** How high the middle of the plane is above that. */
  rest: number;
  /** Metres to the camera, from which side, and what it looks at. */
  far: number;
  orbit: number;
  aim: Vec;
  /** How far the nose points up. */
  nose: number;
};
const land: Setting = {
  on: "land",
  base: 0,
  rest: 3.1,
  far: 23,
  orbit: -0.62,
  aim: [0, 2.9, 0],
  nose: 0,
};
const sea: Setting = { ...land, on: "sea", rest: -0.75, nose: -0.045 };
const air: Setting = {
  ...land,
  on: "air",
  base: 40,
  rest: 0,
  far: 34,
  aim: [0, 1.5, 0],
};
export const SETTINGS: Record<Outcome, Setting> = {
  runway: land,
  grass: { ...land, nose: 0.05 },
  water: sea,
  fuel: sea,
  missed: sea,
  mountain: { ...land, on: "rock", far: 28, orbit: 0.56 },
  jet: { ...air, far: 36, aim: [-7, 1.5, 0] },
  flock: { ...air, far: 33, aim: [0, 1.8, -4] },
  peak: { ...air, base: 21.4, rest: 1.95, far: 35, aim: [0, -1.5, 0] },
  balloon: { ...air, far: 46, aim: [0, 9, -2], nose: 0.1 },
  blimp: { ...air, far: 41, orbit: 0.66, aim: [0, 1.5, -5] },
  whale: { ...sea, rest: 8.1, far: 46, aim: [0, 5.6, -4], nose: 0.04 },
  shark: { ...sea, rest: 0.9, far: 39, aim: [0, 4, 6], nose: 0.05 },
  kraken: { ...sea, rest: 1.6, far: 34, aim: [-3, 6, 0], nose: 0.03 },
  space: { ...air, base: 40, rest: 1.7, far: 34, aim: [0, 4, 0] },
  cloud: { ...air, far: 36, aim: [-5, 3, 0] },
};

type Prop = {
  root: THREE.Object3D;
  /** `after` is seconds since the plane came to rest. */
  live?: (clock: number, after: number) => void;
};
const group = (...parts: THREE.Object3D[]) => {
  const root = new THREE.Group();
  root.add(...parts);
  return root;
};
/** Puts a thing somewhere: at, turned around y, and how big. */
const put = <T extends THREE.Object3D>(
  thing: T,
  at: Vec,
  turn = 0,
  size = 1,
) => {
  thing.position.set(...at);
  thing.rotation.y = turn;
  thing.scale.setScalar(size);
  return thing;
};
const HALF = Math.PI / 2;

/** Everything that stands around the plane at the end, made when needed. */
export function buildFinale(stage: THREE.Object3D, plane: THREE.Object3D) {
  const random = seeded(77);
  const scenes: Partial<Record<Outcome, () => Prop>> = {
    jet: () => {
      const other = put(buildOther(plane), [-17.6, 0.4, -0.5], Math.PI);
      return {
        root: group(other),
        live: (clock) => {
          other.position.y = 0.4 + Math.sin(clock * 1.2 + 2) * 0.35;
          other.rotation.z = Math.sin(clock * 0.9) * 0.05;
        },
      };
    },
    flock: () => {
      const { root, live } = buildFlock(
        // The plane has the place of one of them
        [...vee(9, 2.5), [-2.3, 1.5, -10.4], [2.5, 0.8, -12] as Vec],
      );
      return { root: put(root, [0, 0.8, -12.5], Math.PI, 1.5), live };
    },
    peak: () => {
      const rock = mesh(buildPeak(0), painted({ roughness: 0.95 }));
      rock.position.y = -22.9;
      rock.scale.set(2.4, 2.4, 2.4);
      const { root: goose, live } = buildGoose();
      put(goose, [0, 3.62, 7.3], -HALF, 1.5);
      return {
        root: group(rock, goose),
        live: (clock) => live(clock, 0),
      };
    },
    balloon: () => {
      const { root, live } = buildBalloon();
      return { root: group(put(root, [0, -1.2, -5.1], 0.5, 2.2)), live };
    },
    blimp: () => {
      const { root, live } = buildBlimp();
      return { root: group(put(root, [2, 2.4, -11.6], 0, 1.9)), live };
    },
    whale: () => {
      const { root, live } = buildWhale();
      const whale = put(root, [0, 0.9, -3.5], Math.PI, 3);
      return {
        root: group(whale),
        live: (clock) => {
          live(clock);
          whale.rotation.x = Math.sin(clock * 1.1) * 0.02;
          // It wants to be in the picture too
          whale.rotation.z = -0.32;
        },
      };
    },
    shark: () => {
      const { root, live } = buildShark();
      const shark = put(root, [0, 3.4, 16.2], Math.PI, 4.1);
      return {
        root: group(shark),
        live: (clock, after) => {
          shark.position.z = 16.2 + 12 * Math.max(0, 1 - after * 2.2) ** 2;
          shark.rotation.z = Math.sin(clock * 2.6) * 0.05;
          live(clock * 0.5, after > 0.45 ? 0.55 : 1);
        },
      };
    },
    kraken: () => {
      const { root: head, live } = buildKraken();
      put(head, [-8.6, 1.1, -1.4], HALF + 0.3, 2.3);
      const skin = painted({ roughness: 0.35 });
      const hugs = [-4.9, 2, 6.5].map((z, i) => {
        const r = z > 5 ? 1.4 : 2.05;
        const y = 1.6 + (z > 5 ? 0.6 : 0);
        return mesh(
          arm(
            [
              [-6, -4, z + 1, 0.85],
              [-4.4, 1, z + 0.4, 0.72],
              [-r * 0.8, y + r * 1.02, z, 0.56],
              [r * 0.8, y + r * 0.98, z - 0.2, 0.46],
              [r * 1.25, y - 0.4, z - 0.3, 0.36],
              [r * 0.8, y - r, z - 0.2 + i * 0.2, 0.22],
            ],
            [0, y, z],
          ),
          skin,
        );
      });
      const waves = [-1, 1].map((s) =>
        put(
          mesh(
            arm(
              [
                [0, -5, 0, 0.8],
                [s * 0.4, 0, 0, 0.66],
                [s * 1.4, 4, 0, 0.48],
                [s * 0.7, 7, 0, 0.32],
                [s * -0.9, 7.4, 0, 0.2],
                [s * -1, 6.2, 0, 0.1],
              ],
              [0, 4, 6],
            ),
            skin,
          ),
          [-4.5, 0, s > 0 ? 9.6 : -9.6],
          HALF,
        ),
      );
      return {
        root: group(head, ...hugs, ...waves),
        live: (clock) => {
          live(clock);
          head.scale.multiplyScalar(2.3);
          waves.forEach((wave, i) => {
            wave.rotation.z = Math.sin(clock * 1.8 + i * 2) * 0.12;
          });
        },
      };
    },
    space: () => {
      const dark = new THREE.Mesh(
        new THREE.SphereGeometry(900, 32, 20),
        new THREE.MeshBasicMaterial({
          color: "#1b1750",
          side: THREE.BackSide,
          fog: false,
          depthWrite: false,
        }),
      );
      dark.renderOrder = -0.5;
      const spots = new Float32Array(900);
      for (let i = 0; i < 300; i++) {
        const [a, b] = [random() * Math.PI * 2, Math.acos(2 * random() - 1)];
        spots.set(
          [
            Math.sin(b) * Math.cos(a) * 800,
            Math.cos(b) * 800,
            Math.sin(b) * Math.sin(a) * 800,
          ],
          i * 3,
        );
      }
      const sky = new THREE.BufferGeometry();
      sky.setAttribute("position", new THREE.BufferAttribute(spots, 3));
      const stars = new THREE.Points(
        sky,
        new THREE.PointsMaterial({
          color: "#fff6da",
          size: 4,
          sizeAttenuation: false,
          fog: false,
        }),
      );
      const R = 26;
      const up = new THREE.Vector3(0, 0, 1);
      const pits = Array.from({ length: 26 }, (_, i) => {
        const [a, b] = [i * 2.4, 0.24 + (i / 26) * 1.6];
        const way = new THREE.Vector3(
          Math.sin(b) * Math.cos(a),
          Math.cos(b),
          Math.sin(b) * Math.sin(a),
        );
        const { x, y, z } = new THREE.Euler().setFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(up, way),
        );
        const size = 0.9 + ((i * 7) % 5) * 0.42;
        const at = way.multiplyScalar(R).toArray();
        return [
          part(
            new THREE.TorusGeometry(size, size * 0.24, 10, 26),
            "#ffc4de",
            at,
            [x, y, z],
          ),
          part(ball(size, 18), "#c777b0", at, [x, y, z], [1, 1, 0.12]),
        ];
      });
      const moon = mesh(
        join([part(ball(R, 64), "#f39ccb"), ...pits.flat()]),
        painted({ roughness: 0.9 }),
        [0, -R, 0],
      );
      // Home, very small
      const blobs = [
        [0.5, 0.5, 0.7, 4.4],
        [-0.5, 0.2, 0.85, 3.6],
        [0.1, -0.6, 0.8, 4],
        [0.9, -0.1, 0.4, 3.4],
      ].map(([x, y, z, r]) => {
        const at = new THREE.Vector3(x, y, z).normalize().multiplyScalar(6.6);
        return part(ball(r, 20), "#6fd183", at.toArray());
      });
      const home = put(
        mesh(
          join([part(ball(10, 40), "#2f9bff"), ...blobs]),
          painted({ roughness: 0.6, fog: false }),
        ),
        [-70, 21, 26],
        HALF + 0.4,
      );
      return {
        root: group(dark, stars, moon, home),
        live: (clock) => {
          home.rotation.y = HALF + clock * 0.06;
        },
      };
    },
    cloud: () => {
      const { root: grump, live } = buildGrump();
      put(grump, [-10.5, 4.4, 0], HALF, 1.75);
      // It holds the plane with two soft hands
      const hands = [-4.4, 4.8].map((z) =>
        mesh(
          join(
            [
              [-3.6, -2.2, 0, 2],
              [-1.4, -2.7, 0.3, 1.9],
              [0.9, -2.7, 0, 1.6],
              [2.2, -2, 0.2, 1.15],
            ].map(([x, y, dz, r]) =>
              part(ball(r, 20), "#d5dbf0", [x, y, z + dz]),
            ),
          ),
          painted({ roughness: 0.9 }),
        ),
      );
      return {
        root: group(grump, ...hands),
        live: (clock) => {
          live(clock);
          grump.scale.multiplyScalar(1.75);
        },
      };
    },
  };

  const cows = (spots: [Vec, number][]): Prop => {
    const herd = spots.map(([at, turn]) => {
      const cow = buildCow();
      put(cow.root, at, turn, 1.5);
      return cow;
    });
    return {
      root: group(...herd.map(({ root }) => root)),
      live: (clock) => herd.forEach(({ live }, i) => live(clock + i * 1.3)),
    };
  };
  const roll = (color: string, at: Vec, turn: Vec = [HALF, 0, 0]) => [
    part(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 22), color, at, turn),
    part(new THREE.CylinderGeometry(0.44, 0.44, 0.25, 22), "#ffd23f", at, turn),
    part(new THREE.CylinderGeometry(0.2, 0.2, 3.24, 14), "#ffffff", at, turn),
  ];
  const extras: Record<Extra, (roof: boolean) => Prop> = {
    goose: () => {
      const { root, live } = buildGoose();
      // Very important, so it stands on something
      const box1 = mesh(
        box(1.7, 1.3, 1.7, 0.16),
        vinyl("#e0703a", { roughness: 0.7 }),
        [6.6, 0.65, -9.6],
      );
      put(root, [6.6, 2.42, -9.6], 1.2, 1.9);
      const hat = group(
        mesh(
          ball(0.2, 18),
          vinyl(COLORS.navy),
          [0, 0.86, 0.06],
          [0, 0, 0],
          [1, 0.6, 1],
        ),
        mesh(
          ball(0.13, 14),
          vinyl(COLORS.dark),
          [0, 0.8, 0.23],
          [0, 0, 0],
          [1.2, 0.2, 0.7],
        ),
        mesh(ball(0.045, 10), vinyl("#f0b437"), [0, 0.9, 0.25]),
      );
      root.children.at(-1)?.add(hat);
      return { root: group(root, box1), live: (clock) => live(clock, 0) };
    },
    herd: () =>
      cows([
        [[7.2, 0, -8.2], 1.4],
        [[1.6, 0, -11.4], 0.7],
        [[5.4, 0, -13], 1],
      ]),
    shark: () => {
      const { root, live } = buildShark();
      const shark = put(root, [0, 3.3, 0]);
      const legs = [-1, 1].map((s) => {
        const leg = mesh(
          join([
            part(pill(0.2, 1.7), "#7f95c9", [s * 0.4, 1.3, -0.5]),
            part(box(0.5, 0.36, 0.95, 0.16), "#ff5a9d", [s * 0.4, 0.2, -0.3]),
            part(box(0.54, 0.12, 1, 0.05), "#ffffff", [s * 0.4, 0.06, -0.3]),
          ]),
          painted({ roughness: 0.5 }),
        );
        return leg;
      });
      const walker = put(group(shark, ...legs), [2.6, 0, -10.6], 0.75, 1);
      return {
        root: group(walker),
        live: (clock) => {
          live(clock * 0.6, 0.6);
          shark.position.y = 3.3 + Math.abs(Math.sin(clock * 3)) * 0.16;
          legs.forEach((leg, i) => {
            leg.position.y =
              Math.max(0, Math.sin(clock * 3 + i * Math.PI)) * 0.3;
          });
        },
      };
    },
    fish: () => {
      const body = salmon(0);
      const many = Array.from({ length: 34 }, (_, i) => {
        const a = i * 2.4;
        const r = 4 + (i % 9) * 1.35;
        const one = mesh(body, painted({ roughness: 0.4 }));
        const at: Vec = [2 + Math.cos(a) * r, 0.3, -5 + Math.sin(a) * r];
        return { one: put(one, at, a, 2), turn: a, hop: (i * 0.37) % 1 };
      });
      return {
        root: group(...many.map(({ one }) => one)),
        live: (clock) => {
          for (const { one, hop } of many) {
            const t = (clock * 0.9 + hop) % 1;
            one.position.y =
              0.25 +
              Math.max(0, Math.sin(t * Math.PI * 4)) * (t < 0.25 ? 1.2 : 0);
            one.rotation.x = HALF + Math.sin(clock * 14 + hop * 9) * 0.35;
          }
        },
      };
    },
    smoke: () => {
      const puff = ball(1, 12);
      const grey = vinyl("#b4bad0", { roughness: 1 });
      const all = Array.from({ length: 20 }, () => mesh(puff, grey));
      return {
        root: group(...all),
        live: (clock) =>
          all.forEach((one, i) => {
            const t = (clock * 0.28 + i / 10) % 1;
            const side = i % 2 ? 3.9 : -3.9;
            one.position.set(
              side + Math.sin(i * 3 + clock) * 0.5 * t,
              2.9 + t * 7.5,
              -1.6 + t * 2.4,
            );
            one.scale.setScalar(Math.max(0.01, 0.35 + t * 1.5) * (1 - t ** 4));
          }),
      };
    },
    chute: () => {
      const cloth = new THREE.SphereGeometry(
        3.2,
        32,
        12,
        0,
        Math.PI * 2,
        0,
        1.25,
      );
      const stripes = part(cloth, "#ff5a9d");
      const colors = stripes.getAttribute("color");
      const at = stripes.getAttribute("position");
      const white = new THREE.Color("#ffffff");
      for (let i = 0; i < at.count; i += 3) {
        const a = Math.atan2(
          at.getZ(i) + at.getZ(i + 1) + at.getZ(i + 2),
          at.getX(i) + at.getX(i + 1) + at.getX(i + 2),
        );
        if (Math.floor(((a + Math.PI) / (Math.PI * 2)) * 8) % 2)
          for (let j = 0; j < 3; j++)
            colors.setXYZ(i + j, white.r, white.g, white.b);
      }
      const ropes = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const [x, z] = [Math.cos(a) * 3, Math.sin(a) * 3];
        const from = new THREE.Vector3(x, 1, z);
        const to = new THREE.Vector3(x * 0.1, -3.2, z * 0.1);
        const rope = new THREE.CylinderGeometry(
          0.03,
          0.03,
          from.distanceTo(to),
          5,
        );
        rope.applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            from.clone().sub(to).normalize(),
          ),
        );
        const middle = from.lerp(to, 0.5);
        return part(rope, "#ffffff", middle.toArray());
      });
      const captain = [
        part(pill(0.52, 0.8), "#f7f3f1", [0, -4.2, 0]),
        part(box(0.2, 0.75, 0.1, 0.04), COLORS.navy, [0, -4.1, 0.5]),
        part(ball(0.55, 22), COLORS.skinPilot, [0, -3, 0.05]),
        part(ball(0.14, 12), COLORS.nose, [0, -3.05, 0.6]),
        part(
          ball(0.6, 22),
          COLORS.navy,
          [0, -2.68, 0],
          [0, 0, 0],
          [1.05, 0.5, 1.05],
        ),
        part(
          ball(0.36, 16),
          COLORS.dark,
          [0, -2.82, 0.5],
          [0.2, 0, 0],
          [1.1, 0.16, 0.8],
        ),
        part(ball(0.12, 12), "#f0b437", [0, -2.62, 0.6]),
        ...[-1, 1].flatMap((s) => [
          part(
            pill(0.045, 0.2),
            "#4a2f22",
            [s * 0.21, -2.95, 0.52],
            [0, 0, HALF],
          ),
          part(
            pill(0.17, 0.7),
            "#f7f3f1",
            [s * 0.72, -4.3, 0],
            [0, 0, s * 0.35],
          ),
          part(ball(0.17, 12), COLORS.skinPilot, [s * 0.9, -4.85, 0]),
          part(
            pill(0.22, 0.8),
            COLORS.navy,
            [s * 0.28, -5.25, 0.1],
            [s * 0.15, 0, 0],
          ),
          part(box(0.36, 0.26, 0.62, 0.1), COLORS.dark, [s * 0.28, -5.85, 0.2]),
        ]),
      ];
      const jump = group(
        mesh(stripes, painted({ roughness: 0.7, side: THREE.DoubleSide })),
        mesh(join([...ropes, ...captain]), painted({ roughness: 0.7 })),
      );
      return {
        root: jump,
        live: (clock, after) => {
          jump.position.set(
            -4 + Math.sin(clock * 0.7) * 0.9,
            Math.max(8.6, 15 - after * 1.4),
            -5,
          );
          jump.rotation.set(0, 1, Math.sin(clock * 1.1) * 0.13);
        },
      };
    },
    disco: (roof) => {
      const mirror = mesh(
        new THREE.IcosahedronGeometry(1.25, 2),
        new THREE.MeshStandardMaterial({
          color: "#ffffff",
          metalness: 0.9,
          roughness: 0.18,
          flatShading: true,
          emissive: "#8a5cf0",
          emissiveIntensity: 0.25,
        }),
      );
      const beams = ["#ff4d8d", "#ffd23f", "#4fe0c0", "#8a5cf0"].map(
        (color, i) => {
          const cone = new THREE.ConeGeometry(1.5, 9, 20, 1, true);
          cone.translate(0, -4.5, 0);
          const beam = mesh(
            cone,
            new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity: 0.34,
              depthWrite: false,
              side: THREE.DoubleSide,
              fog: false,
            }),
          );
          beam.castShadow = false;
          beam.rotation.set(0, i * HALF, 0.75);
          return beam;
        },
      );
      const lights = group(...beams);
      const high = roof ? 8.6 : 8.4;
      const root = put(group(mirror, lights), [3, high, -4]);
      return {
        root,
        live: (clock) => {
          mirror.rotation.y = clock * 0.8;
          lights.rotation.y = -clock * 1.3;
          root.position.y = high + Math.sin(clock * 2.4) * 0.2;
        },
      };
    },
    bees: () => {
      const bee = join([
        part(ball(0.26, 14), "#ffd23f", [0, 0, 0], [0, 0, 0], [0.8, 0.8, 1.15]),
        part(
          ball(0.265, 14),
          COLORS.dark,
          [0, 0, -0.06],
          [0, 0, 0],
          [0.8, 0.8, 0.22],
        ),
        part(ball(0.13, 12), COLORS.dark, [0, 0.02, 0.27]),
        ...[-1, 1].map((s) =>
          part(
            ball(0.2, 12),
            "#ffffff",
            [s * 0.2, 0.24, 0],
            [0, 0, s * 0.6],
            [0.5, 1, 0.35],
          ),
        ),
      ]);
      const skin = painted({ roughness: 0.5 });
      const all = Array.from({ length: 16 }, () => mesh(bee, skin));
      return {
        root: group(...all),
        live: (clock) =>
          all.forEach((one, i) => {
            const a = clock * (1.4 + (i % 4) * 0.25) + i * 0.8;
            const r = 2.2 + (i % 5) * 0.55;
            one.position.set(
              9.5 + Math.cos(a) * r,
              3.2 + Math.sin(a * 1.7 + i) * 1.5,
              -3 + Math.sin(a) * r,
            );
            one.rotation.y = -a;
          }),
      };
    },
    carpets: () => ({
      root: group(
        mesh(
          join([
            ...roll("#e23c79", [5.6, 0.42, -9.6]),
            ...roll("#2f86f6", [6.55, 0.42, -9.6]),
            ...roll("#8a5cf0", [6.08, 1.16, -9.6]),
            ...roll("#12b886", [7.6, 0.42, -9.2], [HALF, 0.3, 0]),
            // One to stand on
            part(box(4.4, 0.08, 3.2, 0.03), "#e23c79", [10, 0.05, -2.9]),
            part(box(3.8, 0.09, 2.6, 0.03), "#ffd23f", [10, 0.06, -2.9]),
            part(box(3.3, 0.1, 2.1, 0.03), "#8a5cf0", [10, 0.07, -2.9]),
          ]),
          painted({ roughness: 0.95 }),
        ),
      ),
    }),
    cameras: () => {
      const flashes: THREE.Mesh[] = [];
      const stands = (
        [
          [[12.2, 0, -6.9], -2.2],
          [[11, 0, -9.4], -2.5],
          [[9, 0, -12.2], -2.9],
        ] as [Vec, number][]
      ).map(([at, turn]) => {
        const flash = mesh(
          ball(0.3, 12),
          new THREE.MeshBasicMaterial({ color: "#ffffff" }),
          [0, 2.85, 0.15],
        );
        flash.castShadow = false;
        flashes.push(flash);
        // They look at Gary, so their back is to us
        const stand = mesh(
          join([
            ...[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return part(
                pill(0.05, 1.9),
                "#5a628f",
                [Math.cos(a) * 0.36, 0.95, Math.sin(a) * 0.36],
                [Math.sin(a) * -0.36, 0, Math.cos(a) * 0.36],
              );
            }),
            part(box(0.95, 0.68, 0.5, 0.12), COLORS.dark, [0, 2.2, 0]),
            part(box(0.36, 0.2, 0.3, 0.06), COLORS.dark, [0, 2.6, 0]),
            part(
              new THREE.CylinderGeometry(0.24, 0.27, 0.42, 20),
              "#8b93a0",
              [0, 2.18, 0.4],
              [HALF, 0, 0],
            ),
          ]),
          painted({ roughness: 0.5 }),
        );
        return put(group(stand, flash), at, turn, 1);
      });
      return {
        root: group(...stands),
        live: (clock) =>
          flashes.forEach((flash, i) => {
            const t = (clock * 0.8 + i * 0.37) % 1;
            flash.scale.setScalar(t < 0.09 ? 1.5 : 0.001);
          }),
      };
    },
    balloons: () => {
      const tints = ["#ff4d8d", "#ffd23f", "#2f86f6", "#12b886", "#8a5cf0"];
      const knot = new THREE.Vector3(0, 0, 0);
      const pieces = Array.from({ length: 13 }, (_, i) => {
        const a = i * 2.4;
        const r = 0.45 + Math.sqrt(i) * 0.62;
        const at = new THREE.Vector3(
          Math.cos(a) * r,
          3.1 + 1.5 * Math.cos(r * 0.6) + (i % 3) * 0.3,
          Math.sin(a) * r,
        );
        const rope = new THREE.CylinderGeometry(0.025, 0.025, at.length(), 5);
        rope.applyQuaternion(
          new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            at.clone().normalize(),
          ),
        );
        return [
          part(
            ball(0.78, 20),
            tints[i % 5],
            at.toArray(),
            [0, 0, 0],
            [1, 1.18, 1],
          ),
          part(rope, "#ffffff", knot.clone().lerp(at, 0.5).toArray()),
        ];
      });
      const bunch = put(
        mesh(join(pieces.flat()), painted({ roughness: 0.25 })),
        [0.6, 4.4, -4.4],
      );
      return {
        root: bunch,
        live: (clock) => {
          bunch.rotation.set(
            Math.sin(clock * 0.9) * 0.09,
            0,
            Math.sin(clock * 1.2) * 0.08,
          );
        },
      };
    },
    // The world has one of these already
    saucer: () => ({ root: new THREE.Group() }),
  };

  const made = new Map<string, Prop>();
  const get = (name: string, make: () => Prop) => {
    let prop = made.get(name);
    if (!prop) {
      prop = make();
      made.set(name, prop);
      stage.add(prop.root);
    }
    return prop;
  };
  return {
    /** Shows the picture of this ending and nothing of the others. */
    show(outcome: Outcome, wanted: Extra[], clock: number, after: number) {
      for (const { root } of made.values()) root.visible = false;
      const scene = scenes[outcome];
      const roof = SETTINGS[outcome].on !== "land";
      const now = [
        ...(scene ? [get(outcome, scene)] : []),
        ...wanted.map((name) => get(`+${name}`, () => extras[name](roof))),
      ];
      for (const { root, live } of now) {
        root.visible = true;
        live?.(clock, after);
      }
    },
  };
}
