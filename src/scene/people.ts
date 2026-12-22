import * as THREE from "three";
import {
  bake,
  both,
  clay,
  cling,
  limb,
  line,
  round,
  press,
  sculpt,
  sheet,
  soft,
  strap,
  turned,
  wrapPrint,
  type Lump,
} from "./clay.ts";
import { eyebrow, hairRing, moustacheHalves } from "./hair.ts";
import {
  ball,
  box,
  canvasTexture,
  COLORS,
  damp,
  join,
  mesh,
  painted,
  part,
  pill,
  tube,
  vinyl,
  type Vec,
} from "./kit.ts";
import {
  buildYoke,
  fist,
  forearm,
  nose,
  once,
  openHand,
  sleeve,
  upperArm,
} from "./limbs.ts";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const INWARD = V(0, 0, -1);

function pineapples() {
  const texture = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = COLORS.shirt;
    ctx.fillRect(0, 0, 512, 512);
    const draw = (x: number, y: number, turn: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      ctx.fillStyle = "#fff3cf";
      ctx.beginPath();
      ctx.ellipse(0, 14, 25, 33, 0, 0, 7);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-8 + i * 3, -14);
        ctx.quadraticCurveTo(i * 9, -36, i * 15, -46 + Math.abs(i) * 8);
        ctx.quadraticCurveTo(i * 5 + 5, -28, 8 + i * 3, -14);
        ctx.fill();
      }
      ctx.strokeStyle = COLORS.shirt;
      ctx.lineWidth = 3.5;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-28, 14 + i * 14 - 12);
        ctx.lineTo(28, 14 + i * 14 + 12);
        ctx.moveTo(28, 14 + i * 14 - 12);
        ctx.lineTo(-28, 14 + i * 14 + 12);
        ctx.stroke();
      }
      ctx.restore();
    };
    for (const [x, y, turn] of [
      [96, 110, -0.25],
      [350, 90, 0.3],
      [226, 270, 0.1],
      [448, 300, -0.3],
      [70, 390, 0.35],
      [330, 440, -0.1],
    ])
      draw(x, y, turn);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** The big shapes of Gary: head, shirt, pillow, legs. */
const garyClay = once((_: 0) => {
  const head = clay([
    { at: [0, 0.07, -0.02], size: [0.485, 0.57, 0.5] },
    { at: [0, -0.27, 0.04], size: [0.49, 0.36, 0.44], blend: 0.18 },
    ...both((s) => [
      { at: [s * 0.27, -0.2, 0.25], size: 0.17, blend: 0.14 },
      { at: [s * 0.17, 0.3, 0.33], size: [0.15, 0.07, 0.1], blend: 0.12 },
    ]),
    // Two chins
    { at: [0, -0.47, 0.24], size: [0.2, 0.13, 0.17], blend: 0.09 },
    { at: [0, -0.62, 0.12], size: [0.31, 0.13, 0.24], blend: 0.05 },
    { from: [0, -0.45, -0.05], to: [0, -0.85, -0.05], r: 0.27, blend: 0.1 },
    ...both((s) => [
      {
        at: [s * 0.52, -0.04, -0.04],
        size: [0.07, 0.15, 0.11],
        turn: [0, s * -0.35, s * -0.12],
        blend: 0.05,
      },
      {
        at: [s * 0.565, -0.02, 0.025],
        size: [0.05, 0.085, 0.055],
        carve: true,
        blend: 0.04,
      },
      { at: [s * 0.54, -0.04, 0.0], size: [0.03, 0.045, 0.03], blend: 0.03 },
    ]),
  ]);
  const shirt = clay(
    [
      { at: [0, -1.66, 0.1], size: [0.87, 0.74, 0.76] },
      { at: [0, -1.1, 0.02], size: [0.7, 0.52, 0.5], blend: 0.35 },
      {
        from: [-0.5, -0.92, -0.02],
        to: [0.5, -0.92, -0.02],
        r: 0.25,
        blend: 0.25,
      },
      { at: [0, -0.68, -0.03], size: [0.33, 0.14, 0.27], blend: 0.12 },
      // Folds where the belly pulls at the cloth
      ...both((s): Lump[] => [
        {
          from: [s * 0.95, -1.2, 0.3],
          to: [s * 0.42, -1.02, 0.66],
          r: 0.035,
          end: 0.012,
          carve: true,
          blend: 0.09,
        },
        {
          from: [s * 1.0, -1.42, 0.1],
          to: [s * 0.62, -1.3, 0.66],
          r: 0.04,
          end: 0.012,
          carve: true,
          blend: 0.09,
        },
      ]),
    ],
    (_x, y, _z) => -2.27 - y,
  );
  return { head, shirt };
});
const garyParts = once((_: 0) => {
  const { head, shirt } = garyClay(0);
  const ring = Array.from({ length: 45 }, (_, i) => {
    const a = Math.PI * (0.21 + (i / 44) * 1.58);
    return { a, fat: 0.185 + 0.045 * Math.sin((i / 44) * Math.PI) };
  });
  const spot = (a: number, r: number, up: number): Vec => [
    Math.sin(a) * r,
    -0.53 - 0.12 * Math.cos(a) + up,
    Math.cos(a) * r * 0.98 + 0.02,
  ];
  return {
    head: bake(head, 0.034),
    shirt: wrapPrint(bake(shirt, 0.055), 1.3),
    pillow: sculpt(
      limb(
        ring.map(({ a, fat }) => [...spot(a, 0.48, 0), fat]),
        0.03,
      ),
      0.04,
    ),
    piping: tube(
      [
        ...[0.25, 0.32].map((up) => spot(Math.PI * 0.165, 0.46, up * 0.2)),
        ...ring.map(({ a, fat }) => spot(a, 0.48 + fat * 0.8, fat * 0.6)),
        ...[0.32, 0.25].map((up) => spot(Math.PI * 1.835, 0.46, up * 0.2)),
      ],
      0.016,
    ),
    chest: press(
      shirt,
      soft(
        [
          [-0.2, 0.2],
          [0.2, 0.2],
          [0.02, -0.26],
          [-0.02, -0.26],
        ],
        2,
      ),
      [0, -0.8, 1],
      [0, 0, 0],
      0.006,
    ),
    collar: both((s) => [{ at: [s, 0, 0], size: 1 }]).map((_, i) => {
      const s = i ? 1 : -1;
      return press(
        shirt,
        soft(
          [
            [s * 0.1, 0.2],
            [s * 0.36, 0.13],
            [s * 0.37, -0.1],
            [s * 0.15, -0.27],
            [s * 0.005, -0.27],
          ],
          2,
        ),
        [0, -0.8, 1],
        [0, 0, 0],
        0.035,
      );
    }),
    placket: strap(
      shirt,
      [
        [0.02, -1.06, 0.8],
        [0.02, -1.4, 0.95],
        [0.02, -1.8, 0.95],
        [0.02, -2.2, 0.8],
      ],
      0.13,
      0.014,
    ),
    buttons: [-1.14, -1.42, -1.7, -1.98].map((y) =>
      press(
        shirt,
        Array.from({ length: 20 }, (_, i) => {
          const a = (i / 20) * Math.PI * 2;
          return [Math.cos(a) * 0.036, Math.sin(a) * 0.036];
        }),
        [0.02, y, 1.1],
        [0, 0, 0],
        0.034,
      ),
    ),
    pocket: press(
      shirt,
      soft(
        [
          [-0.13, 0.12],
          [0.13, 0.12],
          [0.13, -0.08],
          [0, -0.15],
          [-0.13, -0.08],
        ],
        1,
      ),
      [0.4, -1.27, 1],
      [0, 0.45, 0],
      0.02,
    ),
    belt: strap(
      shirt,
      [
        [-0.5, -0.68, -0.12],
        [-0.46, -0.78, 0.32],
        [-0.2, -1.15, 0.66],
        [0.2, -1.55, 0.9],
        [0.62, -1.95, 0.68],
      ],
      0.17,
      0.03,
    ),
    shorts: sculpt(
      [
        { at: [0, -2.28, 0.03], size: [0.76, 0.34, 0.64] },
        ...both((s) =>
          limb(
            [
              [s * 0.36, -2.36, 0.02, 0.37],
              [s * 0.4, -2.85, 0.03, 0.36],
            ],
            0.08,
          ),
        ),
      ],
      0.045,
      (_x, y, _z) => -2.78 - y,
    ),
    leg: sculpt(
      limb(
        [
          [0, -2.6, 0, 0.21],
          [0, -2.88, 0.03, 0.19],
          [0, -3.05, -0.04, 0.19],
          [0, -3.4, 0, 0.115],
        ],
        0.05,
      ),
      0.035,
    ),
  };
});

export type Mood = {
  panic: number; // 0 to 100
  roll: number; // -1 to 1, how far the yoke is turned
  pitch: number; // -1 to 1, pulled is positive
  hands: "on" | "off" | "yoke_out" | "hiding" | "cheer";
  look: "ahead" | "left" | "right" | "out";
  talking: boolean;
  /** How loud the voice is right now, 0 to 1, or null without sound. */
  mouth: number | null;
  /** Degrees the plane leans, so that he can lean against it. */
  bank: number;
  /** Seconds since he lifted his hand to slap the pilot, or null. */
  slap: number | null;
  /** Helium makes his head big and light. */
  helium: boolean;
};

export type PilotMood = {
  state: "asleep" | "awake" | "out" | "gone";
  /** Counts the slaps that landed, so that each one throws his head. */
  hits: number;
  roll: number;
  mouth: number | null;
  talking: boolean;
  bank: number;
};

/** Up, across and back. 0 is at rest, 1 is on the pilot's cheek. */
export function swing(since: number) {
  const ease = (t: number) => t * t * (3 - 2 * t);
  const part = (from: number, to: number) =>
    ease(THREE.MathUtils.clamp((since - from) / (to - from), 0, 1));
  return {
    up: part(0, 0.16) * (1 - part(0.2, 0.3)),
    across: part(0.2, 0.3) * (1 - part(0.45, 0.8)),
  };
}

/** Gary faces +z. His right hand is on -x. */
export function buildGary(options: { legs: boolean }) {
  const root = new THREE.Group();
  const upper = new THREE.Group();
  root.add(upper);

  const skin = vinyl(COLORS.skin, { roughness: 0.48 });
  const dark = vinyl(COLORS.dark, { roughness: 0.45 });
  const pillow = vinyl(COLORS.pillow, { roughness: 0.95 });
  const print = pineapples();
  const shirt = new THREE.MeshStandardMaterial({ map: print, roughness: 0.85 });
  const plain = vinyl("#fbc94c", { roughness: 0.85 });
  const belt = vinyl("#3b4453", { roughness: 0.8 });

  const { head: skullClay } = garyClay(0);
  const parts = garyParts(0);

  // Body
  const cream = vinyl("#fff6df");
  upper.add(
    mesh(parts.shirt, shirt),
    mesh(parts.chest, skin),
    mesh(parts.placket, shirt),
    mesh(parts.pocket, plain),
    ...parts.collar.map((half) => mesh(half, plain)),
    ...parts.buttons.map((button) => mesh(button, cream)),
  );
  const buckle = vinyl("#aab2be", { metalness: 0.5, roughness: 0.35 });
  if (!options.legs)
    upper.add(
      mesh(parts.belt, belt),
      mesh(
        box(0.24, 0.2, 0.06, 0.03),
        buckle,
        [0.46, -1.8, 0.83],
        [-0.15, 0.5, -0.75],
      ),
    );

  // Neck pillow, with a seam
  upper.add(
    mesh(parts.pillow, pillow),
    mesh(parts.piping, vinyl("#6a3fd0", { roughness: 0.9 })),
  );

  // Head
  const head = new THREE.Group();
  head.position.set(0, -0.42, 0.04);
  upper.add(head);
  const face = new THREE.Group();
  face.position.y = 0.6;
  head.add(face);
  face.add(mesh(parts.head, skin));
  face.add(mesh(nose("round"), vinyl(COLORS.nose), [0, -0.05, 0.47]));

  // Hair: a wild ring around a bald top
  face.add(mesh(hairRing(), painted({ roughness: 0.62 })));
  const moustache = mesh(moustacheHalves(), painted({ roughness: 0.62 }));
  face.add(moustache);

  // Eyes, lids and brows
  const white = vinyl("#ffffff", {
    roughness: 0.2,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
  });
  const black = vinyl("#15161a", { roughness: 0.2, clearcoat: 1 });
  const pupils: THREE.Object3D[] = [];
  const lids: THREE.Object3D[] = [];
  const brows: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.175, 0.13, 0.4);
    eye.add(mesh(ball(0.142), white));
    const pupil = new THREE.Group();
    pupil.add(mesh(ball(0.042), black, [0, 0, 0.125], [0, 0, 0], [1, 1, 0.5]));
    pupil.add(mesh(ball(0.012), white, [0.016, 0.018, 0.14]));
    eye.add(pupil);
    pupils.push(pupil);
    const lid = mesh(
      new THREE.SphereGeometry(0.158, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      skin,
    );
    // The bag under the eye
    eye.add(
      mesh(
        new THREE.SphereGeometry(0.153, 32, 10, 0, Math.PI * 2, 2.25, 0.89),
        skin,
        [0, -0.002, 0.002],
        [-0.25, 0, 0],
      ),
    );
    eye.add(lid);
    lids.push(lid);
    face.add(eye);
    const brow = mesh(
      eyebrow(side),
      painted({ roughness: 0.62 }),
      [side * 0.2, 0.36, 0.45],
      [0, side * 0.35, Math.PI / 2],
    );
    face.add(brow);
    brows.push(brow);
  }

  // Mouth, painted on the face like a sticker with some depth
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.36, 0.455);
  mouth.rotation.x = 0.32;
  mouth.add(
    mesh(
      ball(1, 32),
      vinyl("#6b1f22", { roughness: 0.8 }),
      [0, 0, 0],
      [0, 0, 0],
      [0.19, 0.13, 0.055],
    ),
  );
  const teeth = mesh(
    join([
      ...[-1, 1].flatMap((side) => [
        part(
          box(0.062, 0.085, 0.03, 0.014),
          "#fffaf0",
          [side * 0.036, 0.055, 0.045],
          [0.1, side * 0.1, 0],
        ),
        part(
          box(0.052, 0.06, 0.03, 0.013),
          "#fbf1df",
          [side * 0.098, 0.066, 0.034],
          [0.1, side * 0.35, 0],
        ),
      ]),
    ]),
    painted({ roughness: 0.35 }),
  );
  mouth.add(teeth);
  mouth.add(
    mesh(
      ball(1, 20),
      vinyl("#e8757a"),
      [0, -0.065, 0.025],
      [0, 0, 0],
      [0.11, 0.05, 0.045],
    ),
  );
  face.add(mouth);

  // Headset: one ear cup, so that the other ear can listen to the engine. The
  // band goes over the top and ends in a pad above the other ear.
  const band = (u: number, r: number): [number, number] => {
    const a = THREE.MathUtils.lerp(-1.52, 1.0, u);
    return [Math.sin(a) * 0.6 * r, 0.02 + Math.cos(a) * 0.72 * r];
  };
  const over = (from: number, to: number, r: number, wide: number) =>
    sheet(
      (u, v) => {
        const [x, y] = band(from + (to - from) * u, r);
        return [x, y, -0.05 - u * 0.1 + (0.5 - v) * wide];
      },
      0.035,
      40,
      4,
    );
  const rubber = vinyl("#3b4453", { roughness: 0.85 });
  const steel = vinyl("#aab2be", { metalness: 0.5, roughness: 0.35 });
  const [px, py] = band(1, 0.97);
  face.add(
    mesh(over(0, 1, 1, 0.1), dark),
    mesh(over(0.32, 0.8, 0.965, 0.13), rubber),
    mesh(ball(1, 20), rubber, [px, py, -0.15], [0, 0, 0.6], [0.05, 0.12, 0.09]),
  );
  const cup = new THREE.Group();
  cup.position.set(-0.535, -0.03, 0);
  cup.rotation.z = Math.PI / 2;
  cup.add(
    mesh(
      turned([
        [0.1, -0.02],
        [0.19, -0.025],
        [0.215, 0.02],
        [0.19, 0.065],
        [0.12, 0.07],
      ]),
      rubber,
    ),
    mesh(
      turned([
        [0.17, 0.05],
        [0.2, 0.07],
        [0.2, 0.12],
        [0.165, 0.165],
        [0.09, 0.18],
        [0, 0.182],
      ]),
      vinyl(COLORS.green),
    ),
    mesh(
      turned([
        [0.085, 0.17],
        [0.092, 0.195],
        [0.07, 0.205],
        [0, 0.2],
      ]),
      steel,
    ),
  );
  // The fork that holds the cup, and the arm of the microphone
  face.add(
    cup,
    mesh(
      tube(
        [
          [-0.6, 0.12, -0.02],
          [-0.655, 0.2, -0.03],
          [-0.62, 0.32, -0.04],
          [-0.585, 0.38, -0.05],
        ],
        0.024,
      ),
      steel,
    ),
    mesh(
      tube(
        [
          [-0.66, -0.1, 0.02],
          [-0.66, -0.24, 0.08],
          [-0.6, -0.4, 0.26],
          [-0.44, -0.47, 0.48],
          [-0.3, -0.44, 0.59],
        ],
        0.019,
      ),
      dark,
    ),
    mesh(
      sculpt(
        [{ at: [0, 0, 0], size: [0.082, 0.058, 0.058], turn: [0, -0.4, 0.12] }],
        0.02,
      ),
      vinyl("#262c37", { roughness: 1 }),
      [-0.265, -0.43, 0.6],
    ),
  );

  // Sweat
  const water = new THREE.MeshPhysicalMaterial({
    color: "#d8f3ff",
    roughness: 0.05,
    clearcoat: 1,
    transparent: true,
    opacity: 0.85,
  });
  const drops = [
    [-0.32, 0.36],
    [0.36, 0.28],
    [-0.4, 0.12],
    [0.42, 0.02],
    [-0.14, 0.5],
    [0.2, 0.48],
  ].map(([x, y], i) => {
    const drop = mesh(
      join([
        part(ball(0.034, 14), "#fff"),
        part(new THREE.ConeGeometry(0.029, 0.07, 14), "#fff", [0, 0.04, 0]),
      ]),
      water,
    );
    face.add(drop);
    return { drop, x, y, phase: i * 0.37 };
  });

  // Arms: two bones each, bent to reach the target
  const LIMB = 0.66;
  const arms = [-1, 1].map((side) => {
    const cloth = sleeve(shirt, plain);
    const elbowSkin = mesh(upperArm(1), skin);
    const fore = mesh(forearm(1), skin);
    const hand = mesh(fist(side as 1), skin);
    const palm = mesh(openHand(side as 1), skin);
    palm.visible = false;
    upper.add(cloth, elbowSkin, fore, hand, palm);
    return {
      side,
      cloth,
      elbowSkin,
      fore,
      hand,
      palm,
      target: V(side * 0.6, -1.2, 0.9),
    };
  });
  const shoulder = V(0, 0, 0);
  const elbow = V(0, 0, 0);
  const pole = V(0, 0, 0);
  const between = (
    object: THREE.Object3D,
    from: THREE.Vector3,
    to: THREE.Vector3,
    along: number,
  ) => {
    object.position.lerpVectors(from, to, along);
    object.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
  };
  const reach = (arm: (typeof arms)[number]) => {
    shoulder.set(arm.side * 0.74, -0.98, 0.02);
    const to = arm.target.clone().sub(shoulder);
    const length = Math.min(to.length(), LIMB * 1.98);
    to.setLength(length);
    const wrist = shoulder.clone().add(to);
    pole.set(arm.side * 1.1, -0.75, -0.25);
    pole.addScaledVector(to, -pole.dot(to) / to.lengthSq()).normalize();
    elbow
      .copy(shoulder)
      .addScaledVector(to, 0.5)
      .addScaledVector(
        pole,
        Math.sqrt(Math.max(0, LIMB * LIMB - (length * length) / 4)),
      );
    between(arm.cloth, shoulder, elbow, 0.38);
    between(arm.elbowSkin, shoulder, elbow, 0.62);
    between(arm.fore, elbow, wrist, 0.48);
    arm.hand.position.copy(wrist);
  };

  const { yoke, wheel } = buildYoke(dark);
  upper.add(yoke);

  if (options.legs) {
    root.add(mesh(parts.shorts, vinyl("#2fbdb0", { roughness: 0.9 })));
    const sock = vinyl("#fbf7ee", { roughness: 0.95 });
    const stripe = vinyl(COLORS.hot, { roughness: 0.95 });
    const leather = vinyl("#7a4a2c", { roughness: 0.6 });
    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      leg.position.x = side * 0.4;
      leg.rotation.y = side * 0.18;
      leg.add(mesh(parts.leg, skin));
      // Socks in sandals: he is on holiday
      leg.add(
        mesh(
          sculpt(
            [
              ...limb(
                [
                  [0, -3.09, -0.03, 0.195],
                  [0, -3.36, 0, 0.15],
                  [0, -3.44, 0.04, 0.15],
                  [0, -3.46, 0.3, 0.135],
                ],
                0.06,
              ),
            ],
            0.035,
            (_x, y, _z) => Math.max(y + 3.08, -3.55 - y),
          ),
          sock,
        ),
        ...[-3.13, -3.19].map((y) =>
          mesh(
            turned([
              [0.185, y - 0.018],
              [0.203, y - 0.012],
              [0.203, y + 0.012],
              [0.185, y + 0.018],
            ]),
            stripe,
            [0, 0, -0.03],
          ),
        ),
        mesh(
          sculpt(
            [
              { at: [0, -3.57, 0.02], size: [0.19, 0.06, 0.2] },
              { at: [0, -3.57, 0.28], size: [0.21, 0.06, 0.22], blend: 0.12 },
            ],
            0.03,
          ),
          leather,
        ),
        ...[
          [0.1, 0.06, -3.4],
          [0.3, 0.1, -3.42],
        ].map(([z, wide, y]) =>
          mesh(
            sheet(
              (u, v) => {
                const a = (u - 0.5) * 2.9;
                return [
                  Math.sin(a) * 0.19,
                  y - 0.06 + Math.cos(a) * (0.17 - z * 0.06),
                  z + (0.5 - v) * wide * 2,
                ];
              },
              0.03,
              24,
              4,
            ),
            leather,
          ),
        ),
      );
      root.add(leg);
    }
  }

  let clock = 0;
  let blink = 2;
  let open = 0.4;
  let gaze = 0;
  const calmSkin = new THREE.Color(COLORS.skin);
  const redSkin = new THREE.Color("#f0805f");
  const now = { roll: 0, pitch: 0, bank: 0, panic: 30, out: 0, size: 1 };

  const update = (dt: number, mood: Mood) => {
    clock += dt;
    now.roll = damp(now.roll, mood.roll, 9, dt);
    now.pitch = damp(now.pitch, mood.pitch, 7, dt);
    now.bank = damp(now.bank, mood.bank, 3, dt);
    now.panic = damp(now.panic, mood.panic, 3, dt);
    const fear = now.panic / 100;
    const cheer = mood.hands === "cheer";
    const shake = cheer ? 0 : Math.max(0, fear - 0.35) * 0.05;
    skin.color.lerpColors(calmSkin, redSkin, Math.max(0, fear - 0.3) * 1.3);

    const { up, across } = swing(mood.slap ?? 9);
    now.size = damp(now.size, mood.helium ? 1.24 : 1, 3, dt);
    head.scale.setScalar(
      now.size + (mood.helium ? Math.sin(clock * 2.1) * 0.02 : 0),
    );

    // Lean and breathe
    const breath = Math.sin(clock * (2 + fear * 5)) * (0.012 + fear * 0.012);
    upper.position.y =
      breath + (cheer ? Math.abs(Math.sin(clock * 5)) * 0.25 : 0);
    upper.rotation.z = -now.bank * 0.0045 - across * 0.16 + up * 0.07;
    upper.position.x = across * 0.62 - up * 0.1;
    head.rotation.z = -now.bank * 0.006 + Math.sin(clock * 31) * shake;
    head.rotation.x = -now.pitch * 0.12 + Math.sin(clock * 27) * shake * 0.6;
    const lookTo =
      mood.look === "left"
        ? 1
        : mood.look === "right"
          ? -1
          : mood.look === "out"
            ? -0.8
            : Math.sin(clock * 0.7) * 0.18;
    gaze = damp(gaze, up + across > 0.05 ? 1 : lookTo, 8, dt);
    head.rotation.y = gaze * 0.6;

    // Face
    blink -= dt;
    if (blink < -0.13) blink = 1.2 + Math.random() * 2.6;
    const shut = blink < 0 || mood.hands === "hiding";
    for (const lid of lids)
      lid.rotation.x = damp(
        lid.rotation.x,
        shut ? 1.35 : cheer ? -0.4 : -0.7 - fear * 0.7,
        30,
        dt,
      );
    for (const pupil of pupils) {
      pupil.rotation.y = gaze * 0.55 + Math.sin(clock * 13) * fear * 0.06;
      pupil.rotation.x = -0.02 + Math.sin(clock * 1.3) * 0.06;
      const size = 1.15 - fear * 0.4;
      pupil.scale.set(size, size, 1);
    }
    brows.forEach((brow, i) => {
      const side = i ? 1 : -1;
      brow.position.y = damp(
        brow.position.y,
        0.335 + fear * 0.07 + (cheer ? 0.05 : 0),
        8,
        dt,
      );
      brow.rotation.z =
        Math.PI / 2 + side * (cheer ? -0.25 : -0.12 - fear * 0.3);
    });
    const talk =
      0.35 + Math.abs(Math.sin(clock * 11) * Math.sin(clock * 6.3)) * 0.95;
    open = damp(
      open,
      mood.mouth !== null
        ? 0.1 + mood.mouth * 1.25
        : mood.talking
          ? talk
          : cheer
            ? 1
            : 0.18 + fear * 0.5,
      mood.mouth !== null ? 32 : 22,
      dt,
    );
    mouth.scale.set(cheer ? 1.15 : 1.05 - open * 0.2, 0.25 + open * 0.95, 1);
    mouth.position.y = -0.335 - open * 0.03;
    moustache.position.y = open * 0.015;
    drops.forEach(({ drop, x, y, phase }, i) => {
      const t = (clock * (0.25 + fear * 0.35) + phase) % 1;
      const down = y - t * 0.34;
      cling(skullClay.field, drop.position.set(x, down, 0.55), INWARD);
      drop.position.z += 0.012;
      drop.scale.setScalar(
        fear * 1.25 > i / 6 && !cheer ? Math.sin(t * Math.PI) ** 0.5 : 0.001,
      );
    });

    // Yoke and hands
    const out = mood.hands === "yoke_out" || cheer;
    now.out = damp(now.out, out ? 1 : 0, 10, dt);
    if (cheer) {
      // Held up high by one end, like a trophy
      yoke.position.set(1.62, 0.02 + Math.sin(clock * 5) * 0.08, 0.35);
      yoke.rotation.set(-0.2, 0, 0.35);
    } else {
      yoke.position.set(
        0,
        -1.14 + now.out * 0.42,
        0.98 - now.pitch * 0.16 - now.out * 0.02,
      );
      yoke.rotation.x = -now.out * 0.35;
      // With the yoke in his hands, that is what he hits with.
      yoke.position.x = now.out * (across * 1.15 - up * 0.3);
      yoke.position.y += now.out * (up * 0.75 + across * 0.45);
      yoke.rotation.z = now.out * (up * 0.5 - across * 1.1);
    }
    wheel.rotation.z =
      now.roll * 0.75 +
      now.out * Math.sin(clock * 5) * 0.12 +
      Math.sin(clock * 29) * shake * 0.5;
    upper.updateMatrixWorld();
    for (const arm of arms) {
      const goal = V(arm.side * 0.63, 0.06, 0);
      if (mood.hands === "off")
        goal.set(
          arm.side * (1.0 + Math.sin(clock * 9 + arm.side) * 0.06),
          0.12,
          0.55,
        );
      else if (mood.hands === "hiding") goal.set(arm.side * 0.2, 0.12, 0.7);
      else if (cheer && arm.side < 0)
        goal.set(-1.15, 0.05 + Math.sin(clock * 5 + 1) * 0.12, 0.3);
      else {
        if (cheer) goal.x = -0.63;
        goal.applyMatrix4(wheel.matrix).applyMatrix4(yoke.matrix);
      }
      const slaps = arm.side > 0 && !out && up + across > 0;
      if (slaps)
        goal.lerp(V(1.25, 0.35, 0.55), up).lerp(V(1.95, -0.2, 0.42), across);
      const speed = slaps ? 60 : mood.hands === "on" || out ? 26 : 11;
      const { palm } = arm;
      const flat = slaps || mood.hands === "off" || mood.hands === "hiding";
      arm.hand.visible = !flat;
      palm.visible = flat;
      arm.target.x = damp(arm.target.x, goal.x, speed, dt);
      arm.target.y = damp(arm.target.y, goal.y, speed, dt);
      arm.target.z = damp(arm.target.z, goal.z, speed, dt);
      reach(arm);
      palm.position.copy(arm.hand.position);
      // Palm on the cheek, over the eyes, or up in the air
      if (slaps) palm.rotation.set(0.1, 1.07, 0.25 - across * 0.75);
      else if (mood.hands === "hiding")
        palm.rotation.set(0.05, Math.PI, arm.side * -0.32);
      else
        palm.rotation.set(
          0,
          arm.side * -0.25,
          arm.side * -0.2 + Math.sin(clock * 9 + arm.side) * 0.12,
        );
      arm.hand.rotation.z =
        mood.hands === "on" || out
          ? wheel.rotation.z
          : mood.hands === "hiding"
            ? arm.side * 0.5
            : arm.side * -0.35;
      wheel.updateMatrix();
      yoke.updateMatrix();
    }
  };

  return { root, update };
}

const pilotClay = once((_: 0) => {
  const head = clay([
    { at: [0, 0.06, -0.03], size: [0.405, 0.48, 0.42] },
    { at: [0, -0.25, 0.04], size: [0.36, 0.27, 0.36], blend: 0.16 },
    // A square chin with a dimple, and cheekbones
    { at: [0, -0.41, 0.2], size: [0.17, 0.12, 0.17], blend: 0.12 },
    {
      from: [0, -0.4, 0.42],
      to: [0, -0.47, 0.4],
      r: 0.012,
      carve: true,
      blend: 0.05,
    },
    ...both((s) => [
      { at: [s * 0.27, -0.33, 0.02], size: [0.11, 0.13, 0.16], blend: 0.12 },
      { at: [s * 0.24, -0.08, 0.25], size: [0.12, 0.09, 0.13], blend: 0.12 },
      { at: [s * 0.15, 0.2, 0.31], size: [0.14, 0.055, 0.09], blend: 0.1 },
      {
        at: [s * 0.43, -0.04, -0.03],
        size: [0.055, 0.125, 0.09],
        turn: [0, s * -0.35, s * -0.1],
        blend: 0.04,
      },
      {
        at: [s * 0.47, -0.02, 0.025],
        size: [0.04, 0.07, 0.045],
        carve: true,
        blend: 0.03,
      },
    ]),
    { from: [0, -0.35, -0.06], to: [0, -0.75, -0.04], r: 0.21, blend: 0.08 },
  ]);
  const shirt = clay([
    { at: [0, -1.78, 0.04], size: [0.68, 0.62, 0.55] },
    { at: [0, -1.25, 0.03], size: [0.68, 0.45, 0.46], blend: 0.3 },
    { from: [-0.55, -0.98, 0], to: [0.55, -0.98, 0], r: 0.21, blend: 0.22 },
    { at: [0, -0.78, -0.02], size: [0.32, 0.16, 0.25], blend: 0.14 },
    ...both((s): Lump[] => [
      {
        from: [s * 0.8, -1.3, 0.25],
        to: [s * 0.42, -1.12, 0.52],
        r: 0.03,
        end: 0.01,
        carve: true,
        blend: 0.07,
      },
    ]),
  ]);
  return { head, shirt };
});
const pilotParts = once((_: 0) => {
  const { head, shirt } = pilotClay(0);
  const pocket = (s: number) => ({
    at: [s * 0.32, -1.24, 1] as Vec,
    turn: [0, s * 0.3, 0] as Vec,
  });
  return {
    head: bake(head, 0.031),
    shirt: bake(shirt, 0.055),
    placket: strap(
      shirt,
      [
        [0, -0.95, 0.6],
        [0, -1.4, 0.7],
        [0, -2, 0.7],
      ],
      0.13,
      0.014,
    ),
    white: [-1, 1].flatMap((s) => {
      const { at, turn } = pocket(s);
      return [
        // Collar, pocket and the flap on it
        press(
          shirt,
          soft(
            [
              [s * 0.015, 0.05],
              [s * 0.1, 0.17],
              [s * 0.25, 0.22],
              [s * 0.27, 0.02],
              [s * 0.17, -0.17],
              [s * 0.07, -0.06],
            ],
            2,
          ),
          [0, -0.79, 0.5],
          [-0.75, 0, 0],
          0.035,
        ),
        press(
          shirt,
          soft(
            [
              [-0.13, 0.07],
              [0.13, 0.07],
              [0.13, -0.13],
              [-0.13, -0.13],
            ],
            2,
          ),
          at,
          turn,
          0.02,
        ),
        press(
          shirt,
          soft(
            [
              [-0.142, 0.125],
              [0.142, 0.125],
              [0.142, 0.04],
              [0, 0.0],
              [-0.142, 0.04],
            ],
            2,
          ),
          at,
          turn,
          0.045,
        ),
      ];
    }),
    tie: [
      press(
        shirt,
        soft(
          [
            [-0.055, 0.02],
            [0.055, 0.02],
            [0.095, -0.62],
            [0, -0.76],
            [-0.095, -0.62],
          ],
          1,
        ),
        [0, -0.97, 1],
        [0, 0, 0],
        0.045,
      ),
      // The knot: wide on top, and thicker than the rest
      press(
        shirt,
        soft(
          [
            [-0.085, 0.075],
            [0.085, 0.075],
            [0.05, -0.075],
            [-0.05, -0.075],
          ],
          2,
        ),
        [0, -0.94, 1],
        [0, 0, 0],
        0.075,
      ),
    ],
    gold: [
      press(
        shirt,
        soft(
          [
            [-0.1, 0.018],
            [0.1, 0.018],
            [0.1, -0.018],
            [-0.1, -0.018],
          ],
          1,
        ),
        [0, -1.38, 1],
        [0, 0, 0],
        0.062,
      ),
      ...[-1, 1].map((s) => {
        const { at, turn } = pocket(s);
        return press(shirt, round(0.022), [at[0], -1.21, 1], turn, 0.055);
      }),
      // Pilot wings, over the pocket that the belt does not cover
      press(shirt, round(0.045), [-0.36, -1.03, 1], [0, -0.3, 0], 0.04),
      ...[-1, 1].map((s) =>
        press(
          shirt,
          soft(
            [
              [s * 0.03, 0.025],
              [s * 0.1, 0.045],
              [s * 0.19, 0.03],
              [s * 0.13, -0.015],
              [s * 0.03, -0.025],
            ],
            2,
          ),
          [-0.36, -1.03, 1],
          [0, -0.3, 0],
          0.025,
        ),
      ),
      ...[-1, 1].flatMap((s) =>
        [0.44, 0.51, 0.58].map((x) =>
          strap(
            shirt,
            [
              [s * x, -0.79, 0.105],
              [s * x, -0.76, 0],
              [s * x, -0.79, -0.105],
            ],
            0.034,
            0.046,
          ),
        ),
      ),
    ],
    boards: [-1, 1].map((s) =>
      strap(
        shirt,
        [
          [s * 0.33, -0.7, 0],
          [s * 0.5, -0.76, 0],
          [s * 0.68, -0.83, 0],
        ],
        0.22,
        0.034,
      ),
    ),
    belt: strap(
      shirt,
      [
        [0.42, -0.72, -0.08],
        [0.4, -0.84, 0.28],
        [0.24, -1.1, 0.5],
        [-0.08, -1.45, 0.62],
        [-0.46, -1.85, 0.5],
      ],
      0.15,
      0.03,
    ),
    hair: sculpt(
      [
        { at: [0, 0.1, -0.07], size: [0.44, 0.46, 0.43] },
        ...both((s) => [
          ...limb(
            [
              [s * 0.385, 0.18, 0.06, 0.06],
              [s * 0.4, 0.02, 0.07, 0.035],
            ],
            0.05,
          ),
        ]),
        // The face stays free, and so do the ears
        {
          at: [0, -0.05, 0.42],
          size: [0.36, 0.42, 0.42],
          carve: true,
          blend: 0.05,
        },
        ...both((s): Lump[] => [
          {
            at: [s * 0.46, -0.06, -0.03],
            size: [0.1, 0.15, 0.12],
            carve: true,
            blend: 0.04,
          },
        ]),
        {
          at: [0, -0.52, -0.1],
          size: [0.6, 0.3, 0.6],
          carve: true,
          blend: 0.06,
        },
      ],
      0.03,
    ),
    lids: [-1, 1].map((s) =>
      line(
        head,
        [
          [s * 0.075, 0.115, 0.45],
          [s * 0.115, 0.062, 0.45],
          [s * 0.17, 0.045, 0.45],
          [s * 0.225, 0.062, 0.44],
          [s * 0.255, 0.112, 0.42],
        ],
        0.021,
        0.005,
      ),
    ),
    print: join([
      part(
        press(
          head,
          round(0.07, 0.08),
          [-0.6, -0.12, 0.42],
          [0, -0.95, 0],
          0.012,
        ),
        "#e2543f",
      ),
      ...[0, 1, 2, 3].map((i) =>
        part(
          press(
            head,
            round(0.019, 0.055, 0, 20).map(([x, y]) => [
              x - 0.056 + i * 0.037 + y * (i - 1.5) * 0.16,
              y + 0.125 - Math.abs(i - 1.6) * 0.014,
            ]),
            [-0.6, -0.12, 0.42],
            [0, -0.95, 0],
            0.012,
          ),
          "#e2543f",
        ),
      ),
      part(
        press(
          head,
          round(0.018, 0.05, 0, 20).map(([x, y]) => [
            x + 0.095 + y * 0.6,
            y + 0.01,
          ]),
          [-0.6, -0.12, 0.42],
          [0, -0.95, 0],
          0.012,
        ),
        "#e2543f",
      ),
    ]),
  };
});

/** The pilot. He is no help at all, until somebody slaps him. */
export function buildPilot() {
  const root = new THREE.Group();
  const skin = vinyl(COLORS.skinPilot);
  const shirt = vinyl("#e9e4e4", { roughness: 0.85 });
  const navy = vinyl(COLORS.navy, { roughness: 0.7 });
  const gold = vinyl("#f0b437", { roughness: 0.35 });
  const brown = vinyl("#6b4028", { roughness: 0.8 });
  const dark = vinyl(COLORS.dark);

  const parts = pilotParts(0);
  const crisp = vinyl("#f7f3f1", { roughness: 0.85 });
  const strapping = vinyl("#3b4453", { roughness: 0.8 });
  const body = new THREE.Group();
  body.add(
    mesh(parts.shirt, shirt),
    mesh(parts.placket, crisp),
    ...parts.white.map((piece) => mesh(piece, crisp)),
    ...parts.tie.map((piece) => mesh(piece, navy)),
    ...parts.boards.map((piece) => mesh(piece, navy)),
    ...parts.gold.map((piece) => mesh(piece, gold)),
    mesh(parts.belt, strapping),
  );
  root.add(body);
  const resting: THREE.Object3D[] = [];
  for (const side of [-1, 1] as const) {
    const cloth = sleeve(shirt, crisp, 0.86);
    cloth.position.set(side * 0.75, -1.22, 0.02);
    cloth.rotation.set(-0.12, 0, Math.PI + side * 0.16);
    const lap = new THREE.Group();
    lap.position.set(side * 0.83, -1.68, 0.28);
    lap.rotation.set(2.15, 0, side * 0.12);
    const hand = mesh(openHand(side), skin, [0, 0.42, 0], [-0.35, Math.PI, 0]);
    lap.add(mesh(forearm(0.88), skin), hand);
    resting.push(lap);
    root.add(cloth, lap);
  }

  const white = vinyl("#ffffff", { roughness: 0.2 });
  const eyes: {
    side: number;
    shut: THREE.Object3D;
    eye: THREE.Object3D;
    cross: THREE.Object3D;
    brow: THREE.Mesh;
  }[] = [];
  const head = new THREE.Group();
  head.position.set(0, -0.68, 0);
  root.add(head);
  const face = new THREE.Group();
  face.position.y = 0.54;
  head.add(face);
  face.add(
    mesh(parts.head, skin),
    mesh(parts.hair, brown),
    mesh(nose("long"), vinyl("#d98a68"), [0, -0.03, 0.4]),
  );
  for (const side of [-1, 1]) {
    const shut = mesh(parts.lids[side > 0 ? 1 : 0], dark);
    const eye = new THREE.Group();
    eye.position.set(side * 0.155, 0.08, 0.32);
    eye.add(
      mesh(ball(0.118), white),
      mesh(ball(0.045), dark, [0, 0, 0.103], [0, 0, 0], [1, 1, 0.5]),
      mesh(ball(0.012), white, [0.016, 0.02, 0.122]),
      // Awake, but only just
      mesh(
        new THREE.SphereGeometry(0.128, 28, 10, 0, Math.PI * 2, 0, 1.25),
        skin,
        [0, 0, 0],
        [-0.12, 0, 0],
      ),
    );
    // Knocked out: a cross on each eye
    const cross = new THREE.Group();
    cross.position.set(side * 0.165, 0.09, 0.4);
    cross.rotation.y = side * 0.38;
    for (const turn of [-1, 1])
      cross.add(
        mesh(pill(0.017, 0.13), dark, [0, 0, 0], [0, 0, (turn * Math.PI) / 4]),
      );
    const brow = mesh(
      sculpt(
        limb([
          [0, 0.09, -0.02, 0.018],
          [0.012, 0.02, 0.008, 0.032],
          [0, -0.09, -0.012, 0.026],
        ]),
        0.014,
      ),
      brown,
      [side * 0.17, 0.225, 0.4],
      [0, side * 0.4, Math.PI / 2 + side * -0.15],
    );
    if (side < 0) brow.scale.y = -1;
    eyes.push({ side, shut, eye, cross, brow });
    face.add(shut, eye, cross, brow);
  }
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.27, 0.4);
  mouth.rotation.x = 0.28;
  mouth.add(
    mesh(
      ball(1, 24),
      vinyl("#5d1c1f", { roughness: 0.8 }),
      [0, 0, 0],
      [0, 0, 0],
      [0.12, 0.12, 0.05],
    ),
  );
  mouth.add(
    mesh(
      ball(1, 18),
      vinyl("#e0757a"),
      [0, -0.05, 0.022],
      [0, 0, 0],
      [0.075, 0.05, 0.04],
    ),
  );
  face.add(mouth);

  // Cap
  const cap = new THREE.Group();
  cap.position.set(0, 0.35, -0.02);
  cap.rotation.x = -0.1;
  const profile = [
    [0, 0.32],
    [0.3, 0.31],
    [0.52, 0.24],
    [0.55, 0.17],
    [0.44, 0.06],
    [0.43, -0.06],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  cap.add(
    mesh(
      new THREE.LatheGeometry(
        new THREE.SplineCurve(profile).getPoints(30).reverse(),
        48,
      ),
      vinyl(COLORS.navy, { side: THREE.DoubleSide, roughness: 0.7 }),
    ),
  );
  const band = (r: number, y0: number, y1: number, bulge: number) =>
    turned([
      [r - 0.01, y0],
      [r + bulge, y0 + 0.012],
      [r + bulge, y1 - 0.012],
      [r - 0.01, y1],
    ]);
  cap.add(
    mesh(band(0.44, -0.075, 0.05, 0.012), vinyl("#1c2338", { roughness: 0.8 })),
    mesh(band(0.452, -0.045, 0.022, 0.012), gold),
    // The edge of the crown
    mesh(
      new THREE.TorusGeometry(0.552, 0.014, 10, 64),
      vinyl("#3a4a70", { roughness: 0.6 }),
      [0, 0.185, 0],
      [Math.PI / 2, 0, 0],
    ),
    mesh(
      sheet(
        (u, v) => {
          const a = (u - 0.5) * 2.5;
          const reach = 0.24 * Math.max(0, Math.cos(a * 1.24)) ** 0.7;
          const r = 0.435 + v * reach;
          return [
            Math.sin(a) * r,
            -0.045 - v * reach * 0.42 - v * v * reach * 0.35,
            Math.cos(a) * r,
          ];
        },
        0.025,
        40,
        8,
      ),
      vinyl("#1a1f2b", { roughness: 0.22, clearcoat: 1 }),
    ),
  );
  for (const side of [-1, 1])
    cap.add(
      mesh(ball(0.026, 14), gold, [side * 0.4, -0.012, 0.235]),
      // Wings of the badge
      mesh(
        sculpt(
          [0, 1, 2].flatMap((i) =>
            limb(
              [
                [side * 0.03, 0.02 - i * 0.016, 0, 0.018],
                [side * (0.16 - i * 0.035), 0.045 - i * 0.032, -0.03, 0.011],
              ],
              0.006,
            ),
          ),
          0.009,
        ),
        gold,
        [0, 0.115, 0.505],
        [-0.42, 0, 0],
      ),
    );
  cap.add(
    mesh(
      sculpt(
        [
          { at: [0, 0.01, 0], size: [0.05, 0.06, 0.028] },
          { at: [0, -0.04, 0], size: [0.028, 0.04, 0.02], blend: 0.03 },
        ],
        0.011,
      ),
      gold,
      [0, 0.115, 0.512],
      [-0.42, 0, 0],
    ),
    mesh(
      ball(0.022, 14),
      vinyl("#d8432f", { roughness: 0.25 }),
      [0, 0.125, 0.538],
    ),
  );
  face.add(cap);

  const bubble = mesh(
    ball(1, 24),
    new THREE.MeshPhysicalMaterial({
      color: "#dff4ff",
      transparent: true,
      opacity: 0.45,
      roughness: 0.02,
      clearcoat: 1,
    }),
    [0.09, -0.08, 0.6],
  );
  bubble.castShadow = false;
  face.add(bubble);

  // What a slap leaves behind, on the cheek next to Gary
  const print = mesh(parts.print, painted({ roughness: 0.6 }));
  print.visible = false;
  face.add(print);

  // Stars that go round his head when he is out
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? 0.045 : 0.1;
    if (i) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const starGeometry = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.03,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    bevelSegments: 2,
  });
  const yellow = vinyl("#ffd23f", {
    roughness: 0.35,
    emissive: "#b97a00",
    emissiveIntensity: 0.4,
  });
  const halo = new THREE.Group();
  halo.position.y = 1.18;
  const stars = Array.from({ length: 5 }, () => {
    const star = mesh(starGeometry, yellow);
    star.castShadow = false;
    halo.add(star);
    return star;
  });
  head.add(halo);

  // His own yoke comes up from behind the dashboard while he flies
  const { yoke, wheel } = buildYoke(dark);
  for (const side of [-1, 1]) {
    wheel.add(
      mesh(fist(side as 1), skin, [side * 0.63, 0.06, 0]),
      mesh(forearm(0.88), skin, [side * 0.72, -0.17, -0.25], [0.82, 0, 0]),
    );
  }
  yoke.scale.setScalar(0.92);
  root.add(yoke);

  let clock = 0;
  let hits = 0;
  let sinceHit = 9;
  let awake = 0;
  let open = 0.5;
  const update = (dt: number, mood: PilotMood) => {
    clock += dt;
    sinceHit += dt;
    if (mood.hits !== hits) {
      if (mood.hits > hits) sinceHit = 0;
      hits = mood.hits;
    }
    print.visible = hits > 0;
    const up = mood.state === "awake";
    const out = mood.state === "out";
    awake = damp(awake, up ? 1 : 0, up ? 7 : 4, dt);
    const breath = (Math.sin(clock * 1.7) + 1) / 2;
    body.scale.set(1 + breath * 0.02, 1, 1 + breath * 0.05);

    // The head flies away from the hand, and swings back
    const whip = Math.exp(-sinceHit * 5) * Math.cos(sinceHit * 17);
    const slump = out ? 0.3 : 0;
    head.rotation.set(
      damp(
        head.rotation.x,
        up ? -0.05 : out ? 0.24 : -0.22 + breath * 0.05,
        6,
        dt,
      ),
      0.35 - awake * 0.45 + whip * 1.1,
      damp(
        head.rotation.z,
        up ? -mood.bank * 0.004 : -0.32 - slump - mood.bank * 0.012,
        up ? 9 : 3,
        dt,
      ),
    );
    face.position.x = whip * 0.14;
    face.scale.set(1 - Math.abs(whip) * 0.12, 1 + Math.abs(whip) * 0.08, 1);

    // The cap jumps, turns once and lands crooked
    const hop = Math.min(1, sinceHit / 0.75);
    cap.position.y = 0.35 + Math.sin(hop * Math.PI) * 0.5;
    cap.rotation.y = hop < 1 ? hop * Math.PI * 2 : 0;
    cap.rotation.z = hits ? -0.2 : 0;

    for (const { side, shut, eye, cross, brow } of eyes) {
      const surprised = sinceHit < 1.4;
      shut.visible = !up && !out;
      eye.visible = up;
      cross.visible = out;
      eye.scale.setScalar(surprised ? 1.25 : 1);
      // He gets sleepy again near the end
      brow.position.y = 0.215 + (up ? (surprised ? 0.035 : 0.02) : 0);
      brow.rotation.z = Math.PI / 2 + side * (up && !surprised ? 0.2 : -0.15);
    }
    open = damp(
      open,
      mood.mouth !== null
        ? 0.1 + mood.mouth * 1.3
        : mood.talking
          ? 0.3 + Math.abs(Math.sin(clock * 12)) * 0.8
          : up
            ? sinceHit < 0.6
              ? 1.1
              : 0.12
            : 0.35 + breath * 0.65,
      24,
      dt,
    );
    mouth.scale.set(0.9 + breath * 0.15, 0.12 + open * 0.95, 1);
    const size = 0.03 + (1 - breath) * 0.12;
    bubble.visible = !up && !out && sinceHit > 1;
    bubble.scale.setScalar(size);
    bubble.position.y = -0.1 - size * 0.4;
    bubble.position.z = 0.55 + size;

    halo.visible = out;
    stars.forEach((star, i) => {
      const a = clock * 3.2 + (i / stars.length) * Math.PI * 2;
      star.position.set(
        Math.cos(a) * 0.62,
        Math.sin(clock * 5 + i) * 0.05,
        Math.sin(a) * 0.45,
      );
      star.rotation.y = clock * 4 + i;
    });

    yoke.visible = awake > 0.02;
    for (const lap of resting) lap.visible = awake < 0.5;
    yoke.position.set(0, -1.12 - (1 - awake) * 1.1, 0.95);
    wheel.rotation.z = damp(wheel.rotation.z, mood.roll * 0.75, 9, dt);
  };
  return { root, update };
}
