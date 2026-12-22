import * as THREE from "three";
import type { Look } from "../game/looks.ts";
import { both, limb, sculpt, turned, type Lump } from "./clay.ts";
import { ball, box, join, mesh, painted, part, seeded, vinyl } from "./kit.ts";
import { once } from "./limbs.ts";

/** Everything here fits a head of 0.52 x 0.54 x 0.48 that looks at +z. */

/** Hair that covers the head, with the face cut out. */
const cap = (low = 0, thick = 0.06): Lump[] => [
  { at: [0, 0.13, -0.05], size: [0.52 + thick, 0.51 + thick, 0.48 + thick] },
  ...both((s): Lump[] => [
    { at: [s * 0.5, -0.02, -0.06], size: [0.1, 0.2, 0.18], blend: 0.1 },
  ]),
  // The face
  {
    at: [0, -0.2 + low, 0.5],
    size: [0.45, 0.5, 0.5],
    carve: true,
    blend: 0.05,
  },
  // The neck
  { at: [0, -0.62, 0.05], size: [0.7, 0.42, 0.7], carve: true, blend: 0.05 },
];
/** A fringe that is swept to one side. */
const fringe: Lump[] = [-0.24, -0.08, 0.08, 0.24].map((x, i) => ({
  from: [x * 0.7 + 0.08, 0.52, 0.27],
  to: [x - 0.03, 0.31 + Math.abs(x + 0.05) * -0.18, 0.44 - Math.abs(x) * 0.18],
  r: 0.1,
  end: 0.05 - i * 0.003,
  blend: 0.04,
}));

export const hair = once((style: Look["hair"]) => {
  switch (style) {
    case "none":
      return null;
    case "short":
      return sculpt([...cap(), ...fringe], 0.028);
    case "curls": {
      const random = seeded(8);
      const lumps: Lump[] = cap(0.02, 0.03);
      const COUNT = 74;
      for (let i = 0; i < COUNT; i++) {
        // Evenly over the head, but not over the face
        const y = 1 - (i / COUNT) * 1.45;
        const a = i * 2.39996;
        const r = Math.sqrt(1 - y * y);
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        if (z > 0.35 && y < 0.62) continue;
        lumps.push({
          at: [x * 0.58, 0.14 + y * 0.56, -0.05 + z * 0.53],
          size: 0.125 + random() * 0.035,
          blend: 0.02,
        });
      }
      return sculpt(lumps, 0.028);
    }
    case "bob":
      return sculpt(
        [
          { at: [0, 0.13, -0.05], size: [0.6, 0.57, 0.54] },
          ...both((s): Lump[] => [
            ...limb(
              [
                [s * 0.52, 0.1, 0.02, 0.16],
                [s * 0.58, -0.2, 0.03, 0.17],
                [s * 0.52, -0.42, 0.1, 0.1],
              ],
              0.12,
            ),
          ]),
          { at: [0, -0.2, -0.38], size: [0.5, 0.36, 0.2], blend: 0.15 },
          {
            at: [0, -0.24, 0.5],
            size: [0.43, 0.54, 0.52],
            carve: true,
            blend: 0.04,
          },
          { at: [0, -0.7, 0.1], size: [0.4, 0.3, 0.4], carve: true },
          ...[-0.27, -0.09, 0.09, 0.27].map((x): Lump => ({
            from: [x * 0.8, 0.5, 0.28],
            to: [x, 0.27, 0.46 - Math.abs(x) * 0.25],
            r: 0.1,
            end: 0.07,
            blend: 0.03,
          })),
        ],
        0.028,
      );
    case "bun":
      return sculpt(
        [
          ...cap(0.04),
          { at: [0, 0.78, -0.1], size: [0.23, 0.21, 0.22], blend: 0.03 },
          ...[0, 1, 2].map((i): Lump => ({
            at: [
              Math.cos(i * 2.1) * 0.13,
              0.82 + (i % 2) * 0.06,
              -0.1 + Math.sin(i * 2.1) * 0.13,
            ],
            size: 0.13,
            blend: 0.03,
          })),
        ],
        0.028,
      );
    case "tails":
      return sculpt(
        [
          ...cap(),
          ...fringe,
          ...both((s) =>
            limb(
              [
                [s * 0.5, 0.3, -0.1, 0.08],
                [s * 0.68, 0.36, -0.1, 0.13],
                [s * 0.84, 0.18, -0.08, 0.17],
                [s * 0.88, -0.1, -0.05, 0.15],
                [s * 0.96, -0.3, -0.02, 0.05],
              ],
              0.03,
            ),
          ),
        ],
        0.028,
      );
    case "mohawk":
      return sculpt(
        [
          // Shaved at the sides, just a shadow of hair
          ...cap(0.02, 0.012),
          ...Array.from({ length: 8 }, (_, i): Lump => {
            const a = 1.05 - i * 0.36;
            const [y, z] = [Math.cos(a), Math.sin(a)];
            return {
              from: [0, 0.1 + y * 0.5, -0.05 + z * 0.47],
              to: [0, 0.1 + y * 0.88 + 0.03, -0.08 + z * 0.75],
              r: 0.12,
              end: 0.045,
              blend: 0.03,
            };
          }),
        ],
        0.026,
      );
    case "spikes": {
      const random = seeded(23);
      const lumps: Lump[] = cap(0.02);
      for (let i = 0; i < 26; i++) {
        const y = 1 - (i / 26) * 1.15;
        const a = i * 2.39996 + 0.4;
        const r = Math.sqrt(1 - y * y);
        const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
        if (z > 0.5 && y < 0.6) continue;
        const long = 0.3 + random() * 0.12;
        lumps.push({
          from: [x * 0.46, 0.14 + y * 0.46, -0.05 + z * 0.42],
          to: [
            x * (0.52 + long),
            0.2 + y * (0.5 + long),
            -0.05 + z * (0.48 + long),
          ],
          r: 0.15,
          end: 0.02,
          blend: 0.03,
        });
      }
      return sculpt(lumps, 0.028);
    }
  }
});
/** These stand up, so under a hat there is short hair. */
export const underHat = (style: Look["hair"]): Look["hair"] =>
  style === "mohawk" || style === "spikes" || style === "bun" ? "short" : style;

/** A ring of something round the head. */
const TAU = Math.PI * 2;

const hatShapes = once((kind: Look["hat"]) => {
  switch (kind) {
    case "party":
      return join([
        ...[0, 1, 2, 3, 4].map((i) => {
          const at = (t: number): [number, number] => [0.34 * (1 - t), t * 0.8];
          return part(
            turned([at(i / 5), at((i + 0.999) / 5)], 40, false),
            i % 2 ? "#ffffff" : "#ff4d8d",
          );
        }),
        part(
          new THREE.TorusGeometry(0.335, 0.035, 12, 40),
          "#ffd23f",
          [0, 0.01, 0],
          [Math.PI / 2, 0, 0],
        ),
        part(
          sculpt(
            Array.from({ length: 14 }, (_, i): Lump => {
              const y = 1 - (i / 13) * 2;
              const r = Math.sqrt(1 - y * y) * 0.085;
              return {
                at: [Math.cos(i * 2.4) * r, y * 0.085, Math.sin(i * 2.4) * r],
                size: 0.05,
                blend: 0.01,
              };
            }),
            0.018,
          ),
          "#ffd23f",
          [0, 0.82, 0],
        ),
      ]);
    case "chef":
      return join([
        part(
          turned([
            [0.38, -0.04],
            [0.4, 0],
            [0.4, 0.24],
            [0.38, 0.28],
          ]),
          "#ffffff",
        ),
        part(
          sculpt(
            [
              { at: [0, 0.42, 0], size: [0.46, 0.22, 0.44] },
              ...Array.from({ length: 7 }, (_, i): Lump => ({
                at: [
                  Math.cos((i / 7) * TAU) * 0.33,
                  0.47 + (i % 2) * 0.05,
                  Math.sin((i / 7) * TAU) * 0.32,
                ],
                size: 0.2,
                blend: 0.05,
              })),
              { at: [0, 0.6, 0], size: [0.28, 0.17, 0.28], blend: 0.06 },
            ],
            0.035,
          ),
          "#ffffff",
        ),
      ]);
    case "propeller":
      return join([
        ...Array.from({ length: 6 }, (_, i) =>
          part(
            new THREE.SphereGeometry(
              0.47,
              8,
              14,
              (i / 6) * TAU,
              TAU / 6,
              0,
              Math.PI * 0.46,
            ),
            ["#ff4d4d", "#ffd23f", "#2f86f6"][i % 3],
            [0, -0.12, 0],
            [0, 0, 0],
            [1, 0.95, 1],
          ),
        ),
        part(
          sculpt(
            [
              {
                at: [0, -0.04, 0.42],
                size: [0.3, 0.035, 0.24],
                turn: [0.16, 0, 0],
              },
            ],
            0.025,
          ),
          "#ff4d4d",
        ),
        part(
          new THREE.CylinderGeometry(0.025, 0.025, 0.16, 12),
          "#23298c",
          [0, 0.38, 0],
        ),
      ]);
    case "crown": {
      const outline = new THREE.Shape();
      const POINTS = 7;
      const wide = TAU * 0.38;
      outline.moveTo(0, 0);
      outline.lineTo(wide, 0);
      for (let i = POINTS; i > 0; i--) {
        outline.lineTo(((i - 0.0) / POINTS) * wide, 0.2);
        outline.lineTo(((i - 0.5) / POINTS) * wide, 0.42);
      }
      outline.lineTo(0, 0.2);
      const band = new THREE.ExtrudeGeometry(outline, {
        depth: 0.03,
        bevelEnabled: false,
        curveSegments: 1,
      });
      // Rolled up into a ring. More corners first, so that it is round.
      const at = band.getAttribute("position");
      const ring: number[] = [];
      const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
      const cut = (
        p: THREE.Vector3,
        q: THREE.Vector3,
        r: THREE.Vector3,
        n: number,
      ) => {
        if (!n) {
          for (const v of [p, q, r]) {
            const turn = v.x / 0.38;
            const out = 0.38 + v.z + v.y * 0.18;
            ring.push(Math.sin(turn) * out, v.y, Math.cos(turn) * out);
          }
          return;
        }
        const [pq, qr, rp] = [
          p.clone().lerp(q, 0.5),
          q.clone().lerp(r, 0.5),
          r.clone().lerp(p, 0.5),
        ];
        cut(p, pq, rp, n - 1);
        cut(pq, q, qr, n - 1);
        cut(rp, qr, r, n - 1);
        cut(pq, qr, rp, n - 1);
      };
      for (let i = 0; i < at.count; i += 3)
        cut(
          a.fromBufferAttribute(at, i).clone(),
          b.fromBufferAttribute(at, i + 1).clone(),
          c.fromBufferAttribute(at, i + 2).clone(),
          3,
        );
      const rolled = new THREE.BufferGeometry();
      rolled.setAttribute(
        "position",
        new THREE.Float32BufferAttribute(ring, 3),
      );
      rolled.computeVertexNormals();
      return join([
        part(rolled, "#ffc21f"),
        ...Array.from({ length: POINTS }, (_, i) => {
          const turn = ((i + 0.5) / POINTS) * TAU;
          return part(ball(0.045, 14), "#ffe27a", [
            Math.sin(turn) * 0.475,
            0.43,
            Math.cos(turn) * 0.475,
          ]);
        }),
        ...Array.from({ length: POINTS }, (_, i) => {
          const turn = ((i + 0.5) / POINTS) * TAU;
          return part(
            ball(0.05, 14),
            ["#ff4d8d", "#2f86f6", "#35c46b"][i % 3],
            [Math.sin(turn) * 0.43, 0.13, Math.cos(turn) * 0.43],
          );
        }),
      ]);
    }
    case "cone":
      return join([
        part(box(0.86, 0.07, 0.86, 0.035), "#ff7a1a", [0, -0.02, 0]),
        ...[
          ["#ff7a1a", 0, 0.3],
          ["#ffffff", 0.3, 0.52],
          ["#ff7a1a", 0.52, 0.72],
          ["#ffffff", 0.72, 0.86],
          ["#ff7a1a", 0.86, 1],
        ].map(([color, from, to]) => {
          const at = (t: number): [number, number] => [
            0.33 - 0.27 * t,
            t * 0.85,
          ];
          return part(
            turned([at(from as number), at(to as number)], 36, false),
            color as string,
          );
        }),
        part(ball(0.06, 16), "#c9520c", [0, 0.85, 0], [0, 0, 0], [1, 0.25, 1]),
      ]);
    case "duck":
      return join([
        part(
          sculpt(
            [
              { at: [0, 0.14, -0.04], size: [0.3, 0.21, 0.35] },
              { at: [0, 0.24, -0.38], size: [0.12, 0.12, 0.13], blend: 0.14 },
              { at: [0, 0.46, 0.15], size: [0.2, 0.2, 0.2], blend: 0.1 },
              ...both((s): Lump[] => [
                {
                  at: [s * 0.28, 0.18, -0.08],
                  size: [0.07, 0.12, 0.2],
                  turn: [0.3, 0, 0],
                  blend: 0.03,
                },
              ]),
            ],
            0.025,
          ),
          "#ffd23f",
        ),
        part(
          sculpt(
            [
              {
                at: [0, 0.45, 0.36],
                size: [0.11, 0.035, 0.1],
                turn: [-0.2, 0, 0],
              },
              { at: [0, 0.41, 0.34], size: [0.09, 0.03, 0.08], blend: 0.01 },
            ],
            0.014,
          ),
          "#ff8a1f",
        ),
        ...[-1, 1].flatMap((s) => [
          part(ball(0.038, 14), "#23233a", [s * 0.115, 0.52, 0.3]),
          part(ball(0.012, 8), "#ffffff", [s * 0.115 + 0.012, 0.535, 0.333]),
        ]),
      ]);
    case "pot":
      return join([
        part(
          turned([
            [0.5, -0.12],
            [0.52, -0.1],
            [0.5, -0.06],
            [0.485, 0.0],
            [0.48, 0.3],
            [0.44, 0.37],
            [0.36, 0.39],
            [0, 0.39],
          ]),
          "#a9b4c6",
        ),
        ...[-1, 1].map((s) =>
          part(
            new THREE.TorusGeometry(0.1, 0.032, 12, 24, Math.PI),
            "#23298c",
            [s * 0.48, 0.12, 0],
            [Math.PI / 2, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2],
          ),
        ),
      ]);
    default:
      return null;
  }
});

/** How high each hat sits, how much it leans, and its size. */
const WORN: Record<Exclude<Look["hat"], "none">, [number, number, number]> = {
  party: [0.52, -0.16, 1],
  chef: [0.42, 0.06, 1.06],
  propeller: [0.36, 0, 1.24],
  crown: [0.47, -0.1, 0.92],
  cone: [0.67, 0.08, 0.9],
  duck: [0.6, 0.05, 0.95],
  pot: [0.42, 0.12, 1.14],
};

/** A hat, and the part of it that turns. */
export function buildHat(kind: Look["hat"]) {
  if (kind === "none") return null;
  const hat = new THREE.Group();
  const [high, lean, size] = WORN[kind];
  hat.position.set(0, high, -0.04);
  hat.rotation.set(-0.06, 0, lean);
  hat.scale.setScalar(size);
  hat.add(
    mesh(
      hatShapes(kind),
      painted({
        roughness: kind === "chef" ? 0.9 : 0.4,
        metalness: kind === "pot" ? 0.45 : kind === "crown" ? 0.35 : 0,
        side: THREE.DoubleSide,
      }),
    ),
  );
  let spinner: THREE.Object3D | null = null;
  if (kind === "propeller") {
    spinner = new THREE.Group();
    spinner.position.y = 0.46;
    spinner.add(
      mesh(
        join([
          ...[-1, 1].map((s) =>
            part(
              ball(1, 18),
              s > 0 ? "#ff4d8d" : "#35c46b",
              [s * 0.2, 0, 0],
              [s * 0.5, 0, 0],
              [0.22, 0.03, 0.085],
            ),
          ),
          part(ball(0.045, 14), "#ffd23f"),
        ]),
        painted({ roughness: 0.4 }),
      ),
    );
    hat.add(spinner);
  }
  return { hat, spinner };
}

const star = (r: number) => {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU + Math.PI / 2;
    const d = i % 2 ? r * 0.56 : r;
    if (i) shape.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    else shape.moveTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  shape.closePath();
  return shape;
};

/** What is worn on the face. The eyes are at (±0.18, 0.06, 0.4). */
export function buildFace(kind: Look["face"], dye: string) {
  const sticks = (color: string) =>
    [-1, 1].map((s) =>
      part(
        new THREE.CylinderGeometry(0.016, 0.016, 0.5, 10),
        color,
        [s * 0.445, 0.07, 0.27],
        [Math.PI / 2, 0, s * 0.38],
      ),
    );
  switch (kind) {
    case "glasses":
      return [
        mesh(
          join([
            ...[-1, 1].map((s) =>
              part(
                new THREE.TorusGeometry(0.165, 0.025, 12, 36),
                "#23233a",
                [s * 0.19, 0.06, 0.53],
                [0, s * 0.22, 0],
              ),
            ),
            part(box(0.1, 0.03, 0.03, 0.012), "#23233a", [0, 0.09, 0.55]),
            ...sticks("#23233a"),
          ]),
          painted({ roughness: 0.3 }),
        ),
      ];
    case "stars": {
      const shape = new THREE.ExtrudeGeometry(star(0.23), {
        depth: 0.03,
        bevelEnabled: true,
        bevelSize: 0.02,
        bevelThickness: 0.015,
      });
      const lens = new THREE.ExtrudeGeometry(star(0.165), {
        depth: 0.01,
        bevelEnabled: false,
      });
      return [
        mesh(
          join([
            ...[-1, 1].flatMap((s) => [
              part(shape, "#ff4d8d", [s * 0.2, 0.06, 0.52], [0, s * 0.2, 0]),
              part(lens, "#3a1f6b", [s * 0.208, 0.06, 0.562], [0, s * 0.2, 0]),
            ]),
            part(box(0.1, 0.035, 0.03, 0.012), "#ff4d8d", [0, 0.08, 0.55]),
            ...sticks("#ff4d8d"),
          ]),
          painted({ roughness: 0.25 }),
        ),
      ];
    }
    case "moustache":
      return [
        mesh(
          sculpt(
            both((s) =>
              limb(
                [
                  [s * 0.03, -0.155, 0.5, 0.055],
                  [s * 0.13, -0.18, 0.49, 0.06],
                  [s * 0.24, -0.16, 0.44, 0.042],
                  [s * 0.31, -0.08, 0.41, 0.022],
                  [s * 0.29, -0.03, 0.42, 0.012],
                ],
                0.02,
              ),
            ),
            0.016,
          ),
          vinyl(dye, { roughness: 0.6 }),
        ),
      ];
    case "clown":
      return [
        mesh(
          ball(0.125, 26),
          vinyl("#ff3b46", { roughness: 0.15, clearcoat: 1 }),
          [0, -0.05, 0.53],
        ),
      ];
    case "patch":
      return [
        mesh(
          join([
            part(
              ball(1, 26),
              "#23233a",
              [0.18, 0.05, 0.45],
              [0, 0.3, 0],
              [0.165, 0.155, 0.1],
            ),
            part(
              new THREE.TorusGeometry(0.52, 0.018, 10, 60),
              "#23233a",
              [0, 0.11, -0.01],
              [Math.PI / 2 - 0.05, 0.3, 0],
              [1.03, 0.97, 1],
            ),
          ]),
          painted({ roughness: 0.5 }),
        ),
      ];
    case "mask": {
      const outline = (rx: number, ry: number) => {
        const shape = new THREE.Shape();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * TAU;
          const x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.6 * rx;
          const y = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * ry;
          if (i) shape.lineTo(x, y);
          else shape.moveTo(x, y);
        }
        return shape;
      };
      const frame = outline(0.4, 0.22);
      frame.holes.push(outline(0.33, 0.155));
      return [
        mesh(
          join([
            part(
              new THREE.ExtrudeGeometry(frame, {
                depth: 0.14,
                bevelEnabled: true,
                bevelSize: 0.02,
                bevelThickness: 0.02,
              }),
              "#ff8a1f",
              [0, 0.06, 0.41],
            ),
            part(
              new THREE.TorusGeometry(0.53, 0.03, 10, 60, Math.PI + 1).rotateZ(
                Math.PI - 0.5,
              ),
              "#23298c",
              [0, 0.07, -0.02],
              [Math.PI / 2, 0, 0],
              [1.02, 0.95, 1.6],
            ),
            // The pipe to breathe through
            part(
              sculpt(
                limb(
                  [
                    [0.2, -0.3, 0.5, 0.035],
                    [0.45, -0.3, 0.42, 0.038],
                    [0.62, -0.1, 0.25, 0.038],
                    [0.66, 0.4, 0.14, 0.038],
                    [0.66, 0.78, 0.1, 0.038],
                  ],
                  0.03,
                ),
                0.02,
              ),
              "#ffd23f",
            ),
            part(
              new THREE.CylinderGeometry(0.052, 0.052, 0.12, 18),
              "#ff4d4d",
              [0.66, 0.78, 0.1],
            ),
          ]),
          painted({ roughness: 0.35 }),
        ),
        mesh(
          new THREE.ShapeGeometry(outline(0.34, 0.165)),
          new THREE.MeshStandardMaterial({
            color: "#bfeaff",
            transparent: true,
            opacity: 0.28,
            roughness: 0.05,
          }),
          [0, 0.06, 0.545],
        ),
      ];
    }
    default:
      return [];
  }
}
