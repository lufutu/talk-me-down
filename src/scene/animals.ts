import * as THREE from "three";
import {
  bake,
  bend,
  both,
  clay,
  limb,
  line,
  press,
  round,
  sculpt,
  sheet,
  strap,
  turned,
  type Lump,
} from "./clay.ts";
import { ball, join, mesh, painted, part, vinyl } from "./kit.ts";
import { once } from "./limbs.ts";

const INK = "#2d3441";

/** An eye that looks at +z, with a lid that hangs `low` (0 open, 1 shut). */
export function eyeball(size: number, lid: string, low: number, tilt = 0) {
  return [
    part(ball(size, 24), "#ffffff"),
    part(ball(size * 0.56, 20), INK, [0, -size * 0.05, size * 0.56]),
    part(ball(size * 0.15, 12), "#ffffff", [
      size * 0.18,
      size * 0.2,
      size * 1.05,
    ]),
    part(
      new THREE.SphereGeometry(
        size * 1.1,
        24,
        12,
        0,
        Math.PI * 2,
        0,
        0.7 + low * 0.95,
      ),
      lid,
      [0, 0, 0],
      [0.25, 0, tilt],
    ),
  ];
}
/** Puts a group of painted parts somewhere, as one. */
export const place = (
  pieces: THREE.BufferGeometry[],
  at: [number, number, number],
  turn: [number, number, number] = [0, 0, 0],
) => {
  const move = new THREE.Matrix4().compose(
    new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
    new THREE.Vector3(1, 1, 1),
  );
  return pieces.map((piece) => piece.applyMatrix4(move));
};

const gooseParts = once((_: 0) => {
  const orange = "#ee8322";
  const body = sculpt(
    [
      { at: [0, 0.0, 0.12], size: [0.34, 0.32, 0.36] },
      { at: [0, 0.03, -0.18], size: [0.29, 0.27, 0.34], blend: 0.2 },
      { at: [0, 0.14, 0.3], size: [0.17, 0.2, 0.17], blend: 0.18 },
      // Tail feathers
      ...[-1, 0, 1].map((i) => ({
        from: [i * 0.06, 0.1, -0.38] as [number, number, number],
        to: [i * 0.13, 0.27 - Math.abs(i) * 0.03, -0.68] as [
          number,
          number,
          number,
        ],
        r: 0.11,
        end: 0.045,
        blend: i ? 0.02 : 0.1,
      })),
      // The legs start in fluffy trousers
      ...both((s) => [
        {
          from: [s * 0.15, -0.2, 0.02],
          to: [s * 0.15, -0.36, 0.03],
          r: 0.12,
          end: 0.055,
          blend: 0.08,
        },
      ]),
    ],
    0.032,
  );
  const foot = join([
    part(
      sculpt(
        limb(
          bend(
            [
              [0, -0.3, 0.03, 0.034],
              [0, -0.44, 0.0, 0.042],
              [0, -0.57, 0.02, 0.032],
            ],
            10,
          ),
        ),
        0.016,
      ),
      orange,
    ),
    part(
      sculpt(
        [
          { at: [0, -0.59, 0.11], size: [0.115, 0.016, 0.11] },
          ...[-1, 0, 1].flatMap((i) =>
            limb(
              [
                [0, -0.575, 0.01, 0.03],
                [i * 0.12, -0.585, 0.22 - Math.abs(i) * 0.03, 0.021],
              ],
              0.03,
            ),
          ),
          ...limb([
            [0, -0.575, 0.01, 0.028],
            [0, -0.585, -0.08, 0.018],
          ]),
        ],
        0.016,
      ),
      orange,
    ),
  ]);
  // A wing: short feathers on top of long ones
  const wing = (s: number) =>
    sculpt(
      [
        { at: [s * 0.03, -0.1, 0.06], size: [0.075, 0.17, 0.22] },
        ...[0, 1, 2, 3].map((i): Lump => ({
          from: [s * (0.04 + i * 0.006), -0.05 - i * 0.055, 0.0],
          to: [s * (0.045 + i * 0.006), 0.0 - i * 0.075, -0.46 + i * 0.075],
          r: 0.062,
          end: 0.04,
          blend: 0.012,
        })),
        ...[0, 1, 2].map((i): Lump => ({
          from: [s * 0.07, -0.05 - i * 0.07, 0.1],
          to: [s * 0.082, -0.04 - i * 0.08, -0.13 + i * 0.03],
          r: 0.062,
          end: 0.048,
          blend: 0.012,
        })),
      ],
      0.02,
    );
  const neck = clay([
    ...limb(
      bend([
        [0, -0.18, -0.12, 0.2],
        [0, 0.02, 0.02, 0.135],
        [0, 0.24, 0.07, 0.092],
        [0, 0.44, 0.02, 0.085],
        [0, 0.6, 0.05, 0.1],
      ]),
      0.04,
    ),
    { at: [0, 0.68, 0.08], size: [0.135, 0.13, 0.17], blend: 0.08 },
    { at: [0, 0.64, 0.17], size: [0.105, 0.09, 0.12], blend: 0.06 },
    ...both((s) => [{ at: [s * 0.09, 0.67, 0.13], size: 0.055, blend: 0.05 }]),
  ]);
  const upper = sculpt(
    [
      { at: [0, 0.655, 0.25], size: [0.082, 0.062, 0.1] },
      { at: [0, 0.625, 0.36], size: [0.066, 0.034, 0.12], blend: 0.06 },
      { at: [0, 0.71, 0.225], size: [0.045, 0.05, 0.05], blend: 0.05 },
      ...both((s): Lump[] => [
        {
          at: [s * 0.038, 0.672, 0.335],
          size: [0.012, 0.012, 0.024],
          carve: true,
          blend: 0.015,
        },
      ]),
    ],
    0.014,
  );
  const head = join([
    part(bake(neck, 0.028), "#fbf7ee"),
    part(upper, orange),
    // Cross eyebrows: it is always a little angry
    ...[-1, 1].flatMap((s) => [
      ...place(
        eyeball(0.036, "#fbf7ee", 0.35, s * 0.55),
        [s * 0.112, 0.725, 0.185],
        [0, s * 0.75, 0],
      ),
      part(
        line(
          neck,
          [
            [s * 0.05, 0.745, 0.24],
            [s * 0.1, 0.78, 0.2],
            [s * 0.14, 0.79, 0.13],
          ],
          0.014,
          0.012,
        ),
        INK,
      ),
    ]),
  ]);
  const lower = sculpt(
    [
      { at: [0, 0, 0.05], size: [0.062, 0.03, 0.08] },
      { at: [0, -0.002, 0.13], size: [0.05, 0.02, 0.09], blend: 0.04 },
    ],
    0.014,
  );
  return { body, foot, wings: [wing(-1), wing(1)], head, lower };
});

export function buildGoose() {
  const root = new THREE.Group();
  const parts = gooseParts(0);
  const orange = vinyl("#ee8322", { roughness: 0.45 });
  const feather = vinyl("#fbf7ee", { roughness: 0.75 });
  root.add(
    mesh(parts.body, feather),
    ...[-1, 1].map((s) =>
      mesh(
        parts.foot,
        painted({ roughness: 0.5 }),
        [s * 0.15, 0, 0],
        [0, s * 0.25, 0],
      ),
    ),
  );
  const wings = [-1, 1].map((side, i) => {
    const wing = new THREE.Group();
    wing.position.set(side * 0.285, 0.17, 0.02);
    wing.add(mesh(parts.wings[i], vinyl("#efe7d8", { roughness: 0.8 })));
    root.add(wing);
    return { wing, side };
  });
  const neck = new THREE.Group();
  neck.position.set(0, 0.18, 0.3);
  neck.add(mesh(parts.head, painted({ roughness: 0.7 })));
  const jaw = mesh(parts.lower, orange, [0, 0.585, 0.2]);
  neck.add(jaw);
  root.add(neck);
  /** `angry` from 0 to 1. */
  const live = (clock: number, angry: number) => {
    neck.rotation.set(
      Math.sin(clock * (angry ? 13 : 2.4)) * (angry ? 0.22 : 0.07),
      Math.sin(clock * 0.9) * 0.5 * (1 - angry),
      Math.sin(clock * 1.7) * 0.06,
    );
    jaw.rotation.x =
      0.08 + Math.max(0, Math.sin(clock * (angry ? 15 : 5))) * 0.4;
    for (const { wing, side } of wings)
      wing.rotation.set(
        0,
        side * -0.12,
        side * (angry ? 0.9 + Math.sin(clock * 21) * 0.5 : 0.08),
      );
  };
  return { root, neck, live };
}

const cowParts = once((_: 0) => {
  const white = "#fbf7ee";
  const pink = "#f0a197";
  const body = clay([
    {
      from: [0, 1.34, -0.5],
      to: [0, 1.32, 0.42],
      r: 0.5,
      end: 0.49,
    },
    { at: [0, 1.15, 0.0], size: [0.54, 0.5, 0.72], blend: 0.2 },
    ...both((s) => [
      // Hips, and legs that bend the way a cow's legs do
      { at: [s * 0.24, 1.6, -0.72], size: [0.2, 0.18, 0.2], blend: 0.2 },
      ...limb(
        bend(
          [
            [s * 0.3, 1.1, -0.68, 0.27],
            [s * 0.33, 0.78, -0.6, 0.17],
            [s * 0.33, 0.55, -0.72, 0.118],
            [s * 0.33, 0.16, -0.66, 0.105],
          ],
          14,
        ),
        0.16,
      ),
      ...limb(
        bend(
          [
            [s * 0.29, 1.12, 0.52, 0.25],
            [s * 0.31, 0.8, 0.55, 0.155],
            [s * 0.31, 0.52, 0.56, 0.13],
            [s * 0.31, 0.16, 0.55, 0.1],
          ],
          14,
        ),
        0.16,
      ),
    ]),
    ...limb(
      [
        [0, 1.42, 0.62, 0.38],
        [0, 1.72, 1.02, 0.25],
      ],
      0.2,
    ),
    { at: [0, 1.12, 0.8], size: [0.12, 0.28, 0.2], blend: 0.2 },
  ]);
  const spot = (
    at: [number, number, number],
    turn: [number, number, number],
    w: number,
    h: number,
    wobble: number,
  ) => part(press(body, round(w, h, wobble), at, turn, 0.016), INK);
  const side = Math.PI / 2;
  const skull = clay([
    { at: [0, 0.1, -0.02], size: [0.28, 0.29, 0.31] },
    ...limb(
      [
        [0, 0.08, 0.12, 0.23],
        [0, -0.12, 0.34, 0.185],
      ],
      0.14,
    ),
    ...both((s) => [{ at: [s * 0.2, 0.14, 0.14], size: 0.11, blend: 0.1 }]),
  ]);
  const muzzle = clay([
    { at: [0, -0.17, 0.42], size: [0.235, 0.165, 0.19] },
    ...both((s): Lump[] => [
      { at: [s * 0.1, -0.12, 0.51], size: [0.1, 0.09, 0.1], blend: 0.06 },
      {
        at: [s * 0.1, -0.09, 0.605],
        size: [0.032, 0.026, 0.04],
        turn: [0, 0, s * 0.5],
        carve: true,
        blend: 0.03,
      },
    ]),
  ]);
  const ear = (s: number) =>
    [
      part(
        sculpt(
          [
            {
              at: [s * 0.42, 0.15, -0.04],
              size: [0.19, 0.085, 0.055],
              turn: [0.3, 0, s * -0.25],
            },
            {
              at: [s * 0.44, 0.145, 0.03],
              size: [0.13, 0.05, 0.05],
              turn: [0.3, 0, s * -0.25],
              carve: true,
              blend: 0.03,
            },
          ],
          0.02,
        ),
        INK,
      ),
      part(
        ball(1, 18),
        pink,
        [s * 0.43, 0.145, -0.025],
        [0.3, 0, s * -0.25],
        [0.13, 0.05, 0.02],
      ),
    ] as THREE.BufferGeometry[];
  return {
    body: join([
      part(bake(body, 0.06), white),
      spot([2, 1.52, 0.18], [0, side, 0], 0.34, 0.25, 0.16),
      spot([2, 1.2, -0.62], [0, side, 0.6], 0.2, 0.24, 0.14),
      spot([-2, 1.45, -0.42], [0, -side, 0], 0.36, 0.27, 0.16),
      spot([-2, 1.2, 0.42], [0, -side, 0.5], 0.2, 0.17, 0.14),
      spot([0.1, 3, -0.3], [-side, 0, 0], 0.2, 0.24, 0.16),
      // Udder
      part(
        sculpt(
          [
            { at: [0, 0.76, -0.32], size: [0.22, 0.17, 0.24] },
            ...both((s) =>
              [-0.4, -0.22].map((z) => ({
                from: [s * 0.09, 0.66, z] as [number, number, number],
                to: [s * 0.1, 0.55, z] as [number, number, number],
                r: 0.045,
                end: 0.028,
                blend: 0.04,
              })),
            ),
          ],
          0.03,
        ),
        pink,
      ),
      ...[-1, 1].flatMap((x) =>
        [-0.66, 0.55].flatMap((z) => [
          part(
            turned([
              [0.1, 0.17],
              [0.118, 0.15],
              [0.14, 0.02],
              [0.13, 0],
              [0, 0],
            ]),
            "#4a4038",
            [x * (z > 0 ? 0.31 : 0.33), 0, z + 0.015],
            [0, 0, 0],
            [1, 1, 1.15],
          ),
        ]),
      ),
      // A red collar for the bell
      part(
        strap(
          body,
          Array.from({ length: 25 }, (_, i) => {
            const a = (i / 24) * Math.PI * 2;
            return [
              Math.sin(a) * 0.32,
              1.6 - Math.cos(a) * 0.26,
              0.86 + Math.cos(a) * 0.2,
            ];
          }),
          0.1,
          0.03,
        ),
        "#d8432f",
      ),
      part(
        turned([
          [0, 0.2],
          [0.05, 0.19],
          [0.075, 0.13],
          [0.09, 0.03],
          [0.115, 0],
          [0.09, 0.005],
        ]),
        "#f0b437",
        [0, 1.13, 1.14],
        [-0.15, 0, 0],
      ),
      part(ball(0.035, 14), "#a8751a", [0, 1.13, 1.145]),
    ]),
    tail: join([
      part(
        sculpt(
          limb(
            bend([
              [0, 0, 0, 0.055],
              [0, 0.02, -0.13, 0.05],
              [0, -0.25, -0.22, 0.038],
              [0, -0.62, -0.2, 0.032],
            ]),
          ),
          0.025,
        ),
        white,
      ),
      part(
        sculpt(
          [-1, 0, 1].flatMap((i) =>
            limb(
              [
                [0, -0.58, -0.2, 0.05],
                [i * 0.035, -0.72, -0.2, 0.062],
                [i * 0.05, -0.9 + Math.abs(i) * 0.05, -0.18, 0.018],
              ],
              0.012,
            ),
          ),
          0.022,
        ),
        INK,
      ),
    ]),
    head: join([
      part(bake(skull, 0.034), white),
      part(bake(muzzle, 0.026), pink),
      part(
        press(
          skull,
          round(0.15, 0.17, 0.16),
          [0.2, 0.16, 1],
          [0, 0.45, 0],
          0.012,
        ),
        INK,
      ),
      ...ear(-1),
      ...ear(1),
      ...[-1, 1].flatMap((s) => [
        // It has seen a lot of planes
        ...place(
          eyeball(0.075, s > 0 ? INK : white, 0.62),
          [s * 0.185, 0.17, 0.235],
          [0, s * 0.42, 0],
        ),
        part(
          sculpt(
            limb(
              bend(
                [
                  [s * 0.13, 0.33, -0.04, 0.06],
                  [s * 0.25, 0.42, -0.04, 0.05],
                  [s * 0.28, 0.58, 0.02, 0.018],
                ],
                12,
              ),
            ),
            0.018,
          ),
          "#e6cf9a",
        ),
      ]),
      // A tuft between the horns
      part(
        sculpt(
          [-1, 0, 1].flatMap((i) =>
            limb(
              [
                [i * 0.05, 0.38, 0.0, 0.06],
                [i * 0.075, 0.33 - Math.abs(i) * 0.02, 0.17, 0.05],
                [i * 0.085, 0.22, 0.25, 0.018],
              ],
              0.012,
            ),
          ),
          0.02,
        ),
        INK,
      ),
    ]),
    jaw: join([
      part(
        sculpt([{ at: [0, -0.29, 0.36], size: [0.17, 0.09, 0.17] }], 0.026),
        pink,
      ),
      // Grass
      part(
        sculpt(
          limb(
            bend(
              [
                [0.08, -0.25, 0.45, 0.012],
                [0.2, -0.26, 0.6, 0.012],
                [0.3, -0.36, 0.64, 0.007],
              ],
              10,
            ),
          ),
          0.008,
        ),
        "#6fb04a",
      ),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return part(
          ball(1, 12),
          "#ffffff",
          [0.31 + Math.cos(a) * 0.045, -0.38 + Math.sin(a) * 0.045, 0.65],
          [0, 0, a],
          [0.036, 0.023, 0.012],
        );
      }),
      part(ball(0.024, 14), "#f8bd2f", [0.31, -0.38, 0.658]),
    ]),
  };
});

/** The one from the runway. */
export function buildCow() {
  const root = new THREE.Group();
  const parts = cowParts(0);
  const hide = painted({ roughness: 0.75 });
  const head = new THREE.Group();
  head.position.set(0, 1.82, 1.1);
  const jaw = mesh(parts.jaw, hide);
  head.add(mesh(parts.head, hide), jaw);
  const tail = mesh(parts.tail, hide, [0, 1.62, -0.96]);
  root.add(mesh(parts.body, hide), head, tail);
  const live = (clock: number) => {
    // It never stops chewing
    jaw.position.set(
      Math.sin(clock * 5) * 0.035,
      Math.min(0, Math.cos(clock * 5)) * 0.03,
      0,
    );
    head.rotation.set(
      0.05 + Math.sin(clock * 2.5) * 0.03,
      Math.sin(clock * 0.8) * 0.25,
      Math.sin(clock * 1.2) * 0.04,
    );
    tail.rotation.z = Math.sin(clock * 2.1) * 0.35;
  };
  return { root, live };
}

/** One salmon, small enough to rain. */
export const salmon = once((_: 0) =>
  join([
    part(
      sculpt(
        limb(
          bend(
            [
              [-0.33, 0, 0, 0.06],
              [-0.18, 0.01, 0, 0.115],
              [0.05, 0.01, 0, 0.12],
              [0.3, 0, 0, 0.045],
            ],
            10,
          ),
        ),
        0.05,
      ),
      "#f08468",
      [0, 0, 0],
      [0, 0, 0],
      [1, 1.15, 0.7],
    ),
    part(
      sculpt([{ at: [-0.1, -0.055, 0], size: [0.25, 0.075, 0.08] }], 0.05),
      "#fbe3d3",
    ),
    ...[1, -1].flatMap((s) => [
      part(
        sheet(
          (u, v) => [
            0.28 + u * (0.2 - 0.06 * Math.sin(v * Math.PI)),
            s * (0.01 + v * 0.18) * (0.35 + u * 0.75),
            0,
          ],
          0.03,
          4,
          4,
        ),
        "#d9654b",
      ),
      part(ball(0.036, 8), "#ffffff", [-0.25, 0.045, s * 0.062]),
      part(ball(0.021, 6), INK, [-0.258, 0.047, s * 0.09]),
    ]),
    part(
      sheet(
        (u, v) => [
          -0.08 + u * 0.2 + v * 0.08,
          0.1 + v * 0.11 * (1 - u * 0.6),
          0,
        ],
        0.03,
        4,
        3,
      ),
      "#d9654b",
    ),
  ]),
);
