import * as THREE from "three";
import {
  bake,
  bend,
  both,
  clay,
  limb,
  sculpt,
  turned,
  type Lump,
} from "./clay.ts";
import { box, join, mesh, painted, part, vinyl } from "./kit.ts";

/** Clay takes a moment to bake, so every shape is made once and shared. */
export function once<K extends string | number, T>(make: (key: K) => T) {
  const made = new Map<K, T>();
  return (key: K) => {
    if (!made.has(key)) made.set(key, make(key));
    return made.get(key)!;
  };
}
type Side = -1 | 1;

/** A fist round something that stands up. The fingers close from outside. */
export const fist = once((side: Side) => {
  const lumps: Lump[] = [
    { at: [side * 0.07, 0.0, -0.05], size: [0.16, 0.2, 0.13] },
    { at: [side * 0.09, -0.07, -0.09], size: [0.13, 0.15, 0.13], blend: 0.08 },
  ];
  for (let i = 0; i < 4; i++) {
    const y = 0.132 - i * 0.089;
    const r = [0.054, 0.056, 0.053, 0.047][i];
    lumps.push(
      ...limb(
        [
          [side * 0.16, y, -0.01, r],
          [side * 0.125, y, 0.115, r * 1.06],
          [side * -0.015, y - 0.004, 0.16, r],
          [side * -0.115, y - 0.008, 0.1, r * 0.88],
        ],
        0.022,
      ),
    );
  }
  lumps.push(
    ...limb(
      [
        [side * 0.03, 0.09, -0.1, 0.075],
        [side * -0.11, 0.15, -0.03, 0.062],
        [side * -0.13, 0.175, 0.075, 0.048],
      ],
      0.05,
    ),
  );
  return sculpt(lumps, 0.017);
});

/** An open hand: fingers up, palm to +z. */
export const openHand = once((side: Side) => {
  const lumps: Lump[] = [
    { at: [0, 0.0, 0], size: [0.155, 0.18, 0.075] },
    { at: [-side * 0.09, -0.06, 0.025], size: 0.085, blend: 0.06 },
    ...limb(
      [
        [0, -0.08, -0.01, 0.11],
        [0, -0.24, -0.01, 0.115],
      ],
      0.08,
    ),
  ];
  [0.2, 0.235, 0.21, 0.155].forEach((long, i) => {
    const x = -side * (0.112 - i * 0.075);
    const y = [0.125, 0.145, 0.13, 0.09][i];
    const lean = -side * (0.26 - i * 0.18);
    const r = [0.047, 0.049, 0.047, 0.042][i];
    lumps.push(
      ...limb(
        [
          [x, y, 0, r],
          [x + lean * long * 0.5, y + long * 0.52, 0.002, r * 0.98],
          [x + lean * long, y + long, 0.035, r * 0.88],
        ],
        0.025,
      ),
    );
  });
  lumps.push(
    ...limb(
      [
        [-side * 0.09, -0.07, 0.03, 0.062],
        [-side * 0.2, 0.02, 0.055, 0.054],
        [-side * 0.255, 0.12, 0.06, 0.045],
      ],
      0.04,
    ),
  );
  return sculpt(lumps, 0.017);
});

/** The forearm, from the elbow at -0.317 to the wrist at 0.343. */
export const forearm = once((size: number) =>
  turned(
    [
      [0, -0.48],
      [0.11, -0.44],
      [0.163, -0.33],
      [0.186, -0.16],
      [0.168, 0.05],
      [0.128, 0.26],
      [0.115, 0.36],
      [0, 0.39],
    ].map(([x, y]) => [x * size, y]),
    28,
  ),
);
/** The part above the elbow that comes out of a sleeve. */
export const upperArm = once((size: number) =>
  turned(
    [
      [0.17, -0.3],
      [0.172, 0],
      [0.166, 0.22],
      [0.12, 0.36],
      [0, 0.41],
    ].map(([x, y]) => [x * size, y]),
    28,
  ),
);

/** A short, wide sleeve that is open at the end. */
export function sleeve(
  cloth: THREE.Material,
  hem: THREE.Material,
  size = 1,
  tile = 1.3,
) {
  const group = new THREE.Group();
  const shape = turned(
    [
      [0.02, -0.3],
      [0.16, -0.27],
      [0.235, -0.16],
      [0.255, 0.02],
      [0.272, 0.24],
      [0.262, 0.262],
      [0.235, 0.25],
      [0.2, 0.1],
    ].map(([x, y]) => [x * size, y]),
    32,
  );
  const uv = shape.getAttribute("uv");
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      uv.getX(i) * Math.round((1.6 * size) / tile + 0.3),
      (uv.getY(i) * 0.75) / tile,
    );
  group.add(
    mesh(shape, cloth),
    mesh(
      turned(
        [
          [0.266, 0.17],
          [0.28, 0.18],
          [0.286, 0.25],
          [0.27, 0.268],
          [0.25, 0.262],
        ].map(([x, y]) => [x * size, y]),
        32,
      ),
      hem,
    ),
  );
  return group;
}

/** A nose with two sides, for a face that points at +z. */
export const nose = once((kind: "round" | "long") =>
  kind === "round"
    ? sculpt(
        [
          { at: [0, 0, 0.06], size: [0.142, 0.13, 0.13] },
          ...both((s) => [
            {
              at: [s * 0.105, -0.045, 0.02],
              size: [0.062, 0.056, 0.07],
              blend: 0.035,
            },
          ]),
          { at: [0, 0.12, -0.03], size: [0.07, 0.12, 0.07], blend: 0.08 },
          ...both((s): Lump[] => [
            {
              at: [s * 0.052, -0.125, 0.075],
              size: [0.03, 0.03, 0.036],
              carve: true,
              blend: 0.025,
            },
          ]),
        ],
        0.02,
      )
    : sculpt(
        [
          ...limb([
            [0, 0.15, -0.06, 0.045],
            [0, 0.03, 0.02, 0.06],
            [0, -0.035, 0.065, 0.078],
          ]),
          ...both((s) => [
            {
              at: [s * 0.068, -0.055, 0.015],
              size: [0.042, 0.04, 0.052],
              blend: 0.03,
            },
          ]),
          ...both((s): Lump[] => [
            {
              at: [s * 0.036, -0.118, 0.05],
              size: [0.022, 0.024, 0.028],
              carve: true,
              blend: 0.02,
            },
          ]),
        ],
        0.014,
      ),
);

const bars = once((_: 0) =>
  bake(
    clay(
      both((s) =>
        limb(
          bend(
            [
              [s * 0.1, -0.21, 0, 0.066],
              [s * 0.3, -0.27, 0, 0.056],
              [s * 0.5, -0.27, 0, 0.056],
              [s * 0.61, -0.17, 0, 0.066],
              [s * 0.635, -0.05, 0, 0.082],
              [s * 0.628, 0.1, 0, 0.084],
              [s * 0.608, 0.24, 0.01, 0.082],
              [s * 0.592, 0.31, 0.015, 0.09],
            ],
            30,
          ),
          0.03,
        ),
      ),
    ),
    0.026,
  ),
);
/** The thing you steer with. The wheel turns, the yoke moves. */
export function buildYoke(dark: THREE.Material) {
  const yoke = new THREE.Group();
  const wheel = new THREE.Group();
  wheel.add(mesh(bars(0), dark));
  wheel.add(mesh(box(0.4, 0.3, 0.17, 0.08), dark, [0, -0.2, 0.01]));
  wheel.add(
    mesh(
      join([
        // The plate on the hub, and a switch on top of each handle
        part(box(0.27, 0.13, 0.03, 0.015), "#aab2be", [0, -0.17, 0.1]),
        part(box(0.2, 0.018, 0.035, 0.008), "#5d6675", [0, -0.15, 0.105]),
        part(box(0.2, 0.018, 0.035, 0.008), "#5d6675", [0, -0.19, 0.105]),
        part(
          new THREE.CylinderGeometry(0.042, 0.047, 0.05, 20),
          "#e5452f",
          [-0.592, 0.402, 0.03],
          [0.15, 0, 0],
        ),
        part(
          new THREE.CylinderGeometry(0.042, 0.047, 0.05, 20),
          "#f0b437",
          [0.592, 0.402, 0.03],
          [0.15, 0, 0],
        ),
      ]),
      painted({ roughness: 0.4 }),
    ),
  );
  // What is left of the column behind the hub
  wheel.add(
    mesh(
      new THREE.CylinderGeometry(0.085, 0.085, 0.16, 24),
      vinyl("#59626f", { metalness: 0.3, roughness: 0.6 }),
      [0, -0.27, 0.13],
      [Math.PI / 2, 0, 0],
    ),
  );
  yoke.add(wheel);
  return { yoke, wheel };
}
