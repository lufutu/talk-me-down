// Draws the stickers of the passport from the models of the game, with a white
// edge like the ones from a shop. The game does not load this file: it only
// loads the pictures in public/stickers. To make them again, run this in the
// console of the dev site:
//   (await import("/src/scene/stickers.ts")).drawStickers()
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Look } from "../game/looks.ts";
import type { StickerKey } from "../game/stickers.ts";
import { buildCow, buildGoose, salmon } from "./animals.ts";
import { buildFriend } from "./friends.ts";
import {
  ball,
  box,
  COLORS,
  join,
  mesh,
  painted,
  part,
  pill,
  tube,
  vinyl,
  type Vec,
} from "./kit.ts";
import { forearm, openHand } from "./limbs.ts";
import { buildMountain, buildPlane, buildSaucer } from "./outdoors.ts";
import { buildGary, buildPilot, type Mood } from "./people.ts";
import { buildTower } from "./tower.ts";
import { buildBalloon, buildGrump, buildShark } from "./wild.ts";

const SIZE = 384;
/** The white edge, in pixels. */
const EDGE = 13;
const { ink, hot, sun, green } = COLORS;
const [blue, mint, lilac, orange, sky] = [
  "#2f86f6",
  "#5fd6c4",
  "#8a5cf0",
  "#ff8a1f",
  "#7fd3ff",
];

type Picture = {
  model: () => THREE.Object3D;
  /** How the model is turned: up or down, and round. */
  turn?: [number, number];
  /** What is behind it. Without a shape the model is cut out. */
  back?: { shape: "round" | "burst" | "flag" | "heart"; color: string };
  /** Keeps only this part of the model, from the top. */
  crop?: number;
  /** How much of the sticker the model fills. */
  fill?: number;
  /** Moves the model down, as a part of the sticker. */
  low?: number;
  word?: string;
  paint?: string;
};

const put = (
  object: THREE.Object3D,
  at: Vec,
  turn: Vec = [0, 0, 0],
  scale = 1,
) => {
  object.position.set(...at);
  object.rotation.set(...turn);
  object.scale.setScalar(scale);
  return object;
};
const group = (...all: THREE.Object3D[]) => new THREE.Group().add(...all);
const plane = () => {
  const { plane } = buildPlane();
  return plane;
};
const friend = (look: Partial<Look>, level = 0.9) => {
  const { root, update } = buildFriend({
    skin: "peach",
    hair: "short",
    dye: "brown",
    hat: "none",
    face: "none",
    top: "blue",
    ...look,
  });
  for (let i = 0; i < 30; i++) update(0.05, 0, level, false);
  return root;
};
const gary = (mood: Partial<Mood>) => {
  const { root, update } = buildGary({ legs: false });
  for (let i = 0; i < 60; i++)
    update(0.05, {
      ...{ panic: 0, roll: 0, pitch: 0, hands: "on", look: "ahead" },
      ...{ talking: false, mouth: null, bank: 0, slap: null, helium: false },
      ...mood,
    });
  return root;
};
/** A flat shape with a soft edge. */
const slab = (path: string, color: string, deep = 0.3) => {
  const canvas = document.createElementNS("http://www.w3.org/2000/svg", "path");
  canvas.setAttribute("d", path);
  const long = canvas.getTotalLength();
  const points = Array.from({ length: 90 }, (_, i) => {
    const { x, y } = canvas.getPointAtLength((i / 90) * long);
    return new THREE.Vector2(x, -y);
  });
  return part(
    new THREE.ExtrudeGeometry(new THREE.Shape(points), {
      depth: deep,
      bevelSize: 0.12,
      bevelThickness: 0.12,
      bevelSegments: 5,
    }),
    color,
  );
};
const eyes = (x: number, y: number, z: number, size: number) =>
  [-1, 1].flatMap((s) => [
    part(ball(size), "#ffffff", [s * x, y, z]),
    part(ball(size * 0.45), COLORS.dark, [s * x * 0.86, y, z + size * 0.72]),
  ]);
const smile = (wide: number, y: number, z: number, thick = 0.05) =>
  part(
    tube(
      [
        [-wide, y, z],
        [0, y - wide * 0.55, z + 0.02],
        [wide, y, z],
      ],
      thick,
    ),
    COLORS.dark,
  );

const shouting = () => {
  const tower = buildTower();
  tower.cheer(9);
  tower.talk(9);
  for (let i = 0; i < 40; i++) tower.update(0.033, 0.7, false);
  return group(...tower.scene.children.filter((one) => !isLight(one)));
};
/** All of them, and the photo of the player. */
const PICTURES: Record<StickerKey | "photo", Picture> = {
  photo: {
    model: shouting,
    turn: [0, 0.1],
    back: { shape: "flag", color: sky },
    crop: 0.5,
    fill: 0.92,
    low: 0.045,
  },
  landed: {
    model: plane,
    turn: [0.32, Math.PI + 0.55],
    back: { shape: "round", color: green },
    word: "LANDED!",
    paint: sun,
  },
  butter: {
    model: () =>
      mesh(
        join([
          part(box(3.4, 1.5, 1.6, 0.3), "#ffe27a"),
          part(box(4.4, 0.24, 2.4, 0.1), blue, [0, -0.86, 0]),
          part(box(0.9, 0.3, 1.1, 0.12), "#fff3b8", [0.75, 0.82, 0]),
          ...eyes(0.55, 0.2, 0.75, 0.27),
          smile(0.34, -0.2, 0.86, 0.06),
        ]),
        painted({ roughness: 0.3 }),
      ),
    turn: [0.35, -0.35],
    word: "SMOOTH",
    paint: "#ffffff",
  },
  swimmer: {
    model: () =>
      friend({ face: "mask", hat: "duck", hair: "short", top: "orange" }, 0),
    turn: [0.05, 0.3],
    back: { shape: "round", color: sky },
    crop: 0.56,
    low: 0.03,
    word: "GLUG",
    paint: sun,
  },
  mountain: {
    model: () => buildMountain(9).mountain,
    turn: [0.22, 0],
    word: "OOPS",
    paint: sun,
  },
  goose: {
    model: () => {
      const { root, live } = buildGoose();
      live(1.1, 0);
      return root;
    },
    turn: [0.1, 0.65],
    back: { shape: "round", color: hot },
    low: 0.05,
    word: "HONK",
    paint: sun,
  },
  cow: {
    model: () => {
      const { root, live } = buildCow();
      live(0.3);
      return root;
    },
    turn: [0.12, 0.75],
    word: "MOO",
    paint: hot,
  },
  eject: {
    model: () => {
      const pilot = put(buildPilotAwake(), [0, -3.6, 0.6], [0, 0.2, 0.08], 2);
      const cloth = new THREE.SphereGeometry(3, 48, 16, 0, 7, 0, 1.3);
      const dome = part(cloth, "#ffffff");
      const [at, colors] = [
        dome.getAttribute("position"),
        dome.getAttribute("color"),
      ];
      const paints = [hot, sun].map((color) => new THREE.Color(color));
      for (let i = 0; i < at.count; i++) {
        const middle = i - (i % 3);
        const sum = (get: "getX" | "getZ") =>
          at[get](middle) + at[get](middle + 1) + at[get](middle + 2);
        const a = Math.atan2(sum("getZ"), sum("getX")) + Math.PI;
        const { r, g, b } = paints[Math.floor((a / Math.PI) * 5) % 2];
        colors.setXYZ(i, r, g, b);
      }
      const ropes = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const [x, z] = [Math.cos(a) * 2.86, Math.sin(a) * 2.86];
        return part(
          tube(
            [
              [x, 0.85, z],
              [x * 0.2, -3.6, z * 0.2],
            ],
            0.05,
          ),
          ink,
        );
      });
      return group(
        mesh(
          join([dome, ...ropes]),
          painted({ side: THREE.DoubleSide, roughness: 0.6 }),
        ),
        pilot,
      );
    },
    turn: [-0.06, 0],
    word: "BYE!",
    paint: sun,
  },
  disco: {
    model: () =>
      group(
        mesh(
          new THREE.IcosahedronGeometry(1, 4),
          new THREE.MeshStandardMaterial({
            color: "#cfd8ff",
            metalness: 0.85,
            roughness: 0.18,
            flatShading: true,
          }),
        ),
        mesh(
          join([
            part(pill(0.2, 0.1), "#5a628f", [0, 1.02, 0]),
            // It has been a long night
            ...[-1, 1].flatMap((s) => [
              part(box(0.62, 0.42, 0.16, 0.1), hot, [s * 0.38, 0.18, 0.93]),
              part(box(0.46, 0.28, 0.1, 0.08), ink, [s * 0.38, 0.18, 1.0]),
            ]),
            part(box(0.3, 0.09, 0.1, 0.04), hot, [0, 0.24, 1]),
            smile(0.3, -0.26, 1, 0.05),
          ]),
          painted({ roughness: 0.25 }),
        ),
      ),
    turn: [0.08, -0.2],
    back: { shape: "burst", color: lilac },
    fill: 0.62,
    word: "BOOGIE",
    paint: sun,
  },
  ufo: {
    model: () => buildSaucer().saucer,
    turn: [0.22, 0.2],
    word: "HELLO?",
    paint: green,
  },
  mom: {
    model: () =>
      friend({
        ...{ hair: "bun", dye: "pink", face: "glasses", top: "purple" },
      }),
    turn: [0.05, -0.25],
    back: { shape: "heart", color: hot },
    crop: 0.5,
    fill: 0.74,
    low: 0.03,
    word: "MOM",
    paint: sun,
  },
  fish: {
    model: () => {
      const skin = painted({ roughness: 0.4 });
      const fish = (at: Vec, turn: number) =>
        mesh(salmon(0), skin, at, [0, 0, turn], 2.1);
      const slices = Array.from({ length: 8 }, (_, i) =>
        part(
          new THREE.SphereGeometry(
            1.7,
            8,
            14,
            (i / 8) * Math.PI * 2,
            Math.PI / 4,
            0,
            1.35,
          ),
          i % 2 ? "#ffffff" : blue,
          [0, 0, 0],
          [0, 0, 0],
          [1, 0.72, 1],
        ),
      );
      const stick = part(
        tube(
          [
            [0, 1.4, 0],
            [0, -1.5, 0],
            [0.2, -1.8, 0],
            [0.46, -1.5, 0],
          ],
          0.08,
        ),
        sun,
      );
      return group(
        put(
          mesh(
            join([...slices, stick]),
            painted({ side: THREE.DoubleSide, roughness: 0.5 }),
          ),
          [0, 0, 0],
          [0.15, 0.2, -0.16],
        ),
        fish([-1.25, 1.75, 0.3], 0.9),
        fish([1.15, 1.7, 0.2], 2.2),
        fish([1.75, 0.1, 0.6], 1.3),
      );
    },
    turn: [0.1, 0],
    word: "PLOP",
    paint: "#ffffff",
  },
  bees: {
    model: () => {
      const bee = (at: Vec, turn: Vec, size: number) =>
        put(
          mesh(
            join([
              part(ball(0.5), sun, [0, 0, 0], [0, 0, 0], [0.86, 0.86, 1.2]),
              ...[-0.28, 0.08].map((z) =>
                part(ball(0.507), ink, [0, 0, z], [0, 0, 0], [
                  z ? 0.87 - Math.abs(z) * 0.32 : 0.87,
                  0.87 - Math.abs(z) * 0.32,
                  0.17,
                ] as Vec),
              ),
              part(ball(0.33), sun, [0, 0.06, 0.56]),
              part(ball(0.15), "#ffffff", [-0.13, 0.14, 0.79]),
              part(ball(0.15), "#ffffff", [0.13, 0.14, 0.79]),
              part(ball(0.066), COLORS.dark, [-0.09, 0.13, 0.91]),
              part(ball(0.066), COLORS.dark, [0.09, 0.13, 0.91]),
              // Very angry
              ...[-1, 1].map((s) =>
                part(pill(0.032, 0.17), ink, [s * 0.14, 0.32, 0.82], [
                  0,
                  0,
                  Math.PI / 2 + s * 0.45,
                ] as Vec),
              ),
              ...[-1, 1].map((s) =>
                part(
                  ball(0.36),
                  "#d9f3ff",
                  [s * 0.34, 0.5, -0.08],
                  [0, 0, -s * 0.6],
                  [0.5, 1, 0.3],
                ),
              ),
              part(
                new THREE.ConeGeometry(0.1, 0.3, 12),
                ink,
                [0, 0, -0.7],
                [-Math.PI / 2, 0, 0],
              ),
            ]),
            painted({ roughness: 0.4 }),
          ),
          at,
          turn,
          size,
        );
      return group(
        bee([0, 0, 0], [0.1, 0.5, 0.1], 1.25),
        bee([-1.15, 0.85, -0.6], [0.2, -0.5, -0.2], 0.72),
        bee([1.15, 0.95, -0.6], [0, -0.7, 0.25], 0.66),
      );
    },
    word: "BZZZ",
    paint: sun,
  },
  carpet: {
    model: () => {
      const roll = (color: string, trim: string, at: Vec, turn: Vec) =>
        put(
          mesh(
            join([
              part(
                new THREE.CylinderGeometry(0.42, 0.42, 3.2, 32),
                color,
                [0, 0, 0],
              ),
              ...[-1.35, -1.1, 1.1, 1.35].map((y) =>
                part(new THREE.CylinderGeometry(0.43, 0.43, 0.1, 32), trim, [
                  0,
                  y,
                  0,
                ]),
              ),
              ...[-0.5, 0, 0.5].map((y) =>
                part(box(0.34, 0.34, 0.1, 0.04), trim, [0, y, 0.4], [
                  0,
                  0,
                  Math.PI / 4,
                ] as Vec),
              ),
              ...[0.3, 0.18].map((r, i) =>
                part(
                  new THREE.TorusGeometry(r, 0.05, 8, 28),
                  i ? trim : "#ffffff",
                  [0, 1.61, 0],
                  [Math.PI / 2, 0, 0],
                ),
              ),
            ]),
            painted({ roughness: 0.9 }),
          ),
          at,
          turn,
        );
      return group(
        roll(hot, sun, [-0.75, 0, 0], [0.2, 0.2, 0.28]),
        roll(lilac, mint, [0.75, -0.05, -0.1], [0.2, -0.2, -0.28]),
        roll(blue, sun, [0, 0.1, 0.5], [0.2, 0, 0]),
      );
    },
    turn: [0.25, 0],
    word: "SOLD!",
    paint: sun,
  },
  lucky: {
    model: () => {
      const leaf =
        "M0 0C-1.500-.5-1.700-1.900-.9-2.200-.4-2.400 0-2.100 0-1.700 0-2.100 .4-2.400 .9-2.200 1.700-1.900 1.500-.5 0 0Z";
      const pieces = [0, 1, 2, 3].map((i) => {
        const piece = slab(leaf, i % 2 ? "#35c46b" : "#4fd67e");
        piece.rotateZ((i * Math.PI) / 2 + Math.PI / 4);
        // Leaves that lie on each other never share a surface
        piece.translate(0, 0, (i % 2) * 0.05);
        return piece;
      });
      return mesh(
        join([
          ...pieces,
          part(
            tube(
              [
                [0, -0.2, 0],
                [0.3, -1.6, 0],
                [0.1, -2.7, 0],
              ],
              0.13,
            ),
            "#1f9c52",
          ),
          ...eyes(0.42, 0.25, 0.42, 0.3),
          smile(0.3, -0.25, 0.5, 0.06),
        ]),
        painted({ roughness: 0.35 }),
      );
    },
    turn: [0, 0.15],
    word: "PHEW",
    paint: sun,
  },
  combo: {
    model: () =>
      mesh(
        join([
          slab(
            "M0 2C-2 2-2.600 .6-2.100-.9-1.800-1.900-1.200-1.900-1.100-2.900 .2-2.500 .3-3.500 .1-4.200 1.500-3.500 1.300-2.300 1.500-1.700 1.900-1.900 1.800-2.400 1.700-2.700 2.600-1.600 2.900 2 0 2Z",
            "#ff5a2f",
            0.5,
          ),
          slab(
            "M0 1.600C-1.300 1.600-1.600 .6-1.200-.3-.9-1-.5-1.100-.4-1.900 .5-1.500 .8-.9 .9-.4 1.500 .2 1.200 1.600 0 1.600Z",
            sun,
            0.75,
          ),
          ...eyes(0.42, -0.25, 0.86, 0.29),
          part(ball(0.24), COLORS.dark, [0, -0.85, 0.8], [0, 0, 0], [
            1.2, 0.8, 0.4,
          ] as Vec),
        ]),
        painted({ roughness: 0.3 }),
      ),
    turn: [0, -0.2],
    word: "×5",
    paint: "#ffffff",
  },
  handy: {
    model: () =>
      put(
        mesh(
          join([
            slab(
              "M-.42 2.600-.42-1.100C-1.500-1.500-1.700-2.900-.7-3.600L-.55-2.300 .55-2.300 .7-3.600C1.700-2.900 1.500-1.500 .42-1.100L.42 2.600C.42 3.200-.42 3.200-.42 2.600Z",
              "#7fb2ff",
              0.35,
            ),
            part(box(0.62, 2.3, 0.75, 0.2), hot, [0, -1.7, 0.18]),
            ...eyes(0.36, 1.62, 0.45, 0.28),
            smile(0.2, 1.22, 0.5, 0.05),
          ]),
          painted({ roughness: 0.25 }),
        ),
        [0, 0, 0],
        [0, 0, -0.6],
      ),
    word: "FIXED",
    paint: sun,
  },
  hands: {
    model: () => {
      const skin = vinyl(COLORS.skin, { roughness: 0.45 });
      return put(
        group(mesh(openHand(1), skin, [0, 0.42, 0]), mesh(forearm(0.88), skin)),
        [0, 0, 0],
        [0, 0, 0.35],
      );
    },
    turn: [0, 0.25],
    back: { shape: "burst", color: hot },
    fill: 0.74,
    word: "SLAP!",
    paint: sun,
  },
  weather: {
    model: () => {
      const { root } = buildGrump();
      const bows = [hot, sun, green, blue].map((color, i) =>
        part(
          new THREE.TorusGeometry(6.6 - i * 0.75, 0.42, 12, 60, Math.PI),
          color,
          [0, -0.6, -3.5],
        ),
      );
      const rays = Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return part(
          new THREE.ConeGeometry(0.5, 1.2, 8),
          orange,
          [-5.2 + Math.cos(a) * 2.7, 5 + Math.sin(a) * 2.7, -3],
          [0, 0, a - Math.PI / 2],
        );
      });
      return group(
        root,
        mesh(
          join([...bows, part(ball(2.1), sun, [-5.2, 5, -3]), ...rays]),
          painted({ roughness: 0.5 }),
        ),
      );
    },
    word: "ALL OF IT",
    paint: sun,
  },
  slalom: {
    model: () => buildBalloon().root,
    turn: [0.05, 0.4],
    word: "MISSED ME",
    paint: sun,
  },
  chased: {
    model: () => {
      const { root, live } = buildShark();
      live(0.17, 1);
      return root;
    },
    turn: [0.02, 0.6],
    back: { shape: "round", color: sky },
    word: "NOPE",
    paint: hot,
  },
  calm: {
    model: () => gary({ hands: "cheer" }),
    turn: [0.02, 0.1],
    back: { shape: "round", color: mint },
    low: 0.08,
    word: "FRIEND",
    paint: sun,
  },
  alone: {
    model: () => gary({ panic: 96, hands: "yoke_out", talking: true }),
    turn: [0.02, -0.15],
    back: { shape: "flag", color: lilac },
    low: 0.06,
    word: "ME?!",
    paint: sun,
  },
  rich: {
    model: shouting,
    turn: [0, -0.1],
    back: { shape: "burst", color: sun },
    crop: 0.44,
    fill: 0.86,
    low: 0.02,
    word: "LEGEND",
    paint: "#ffffff",
  },
};
const isLight = (one: THREE.Object3D) => one instanceof THREE.Light;
function buildPilotAwake() {
  const { root, update } = buildPilot();
  for (let i = 0; i < 30; i++)
    update(0.05, {
      ...{ state: "awake", hits: 0, roll: 0, mouth: 0.9, talking: true },
      bank: 0,
    });
  return root;
}

const layer = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  return { canvas, ctx: canvas.getContext("2d")! };
};
function drawBack({ shape, color }: NonNullable<Picture["back"]>) {
  const { canvas, ctx } = layer();
  const [c, r] = [SIZE / 2, SIZE / 2 - EDGE * 2.2];
  const path = new Path2D();
  if (shape === "round") path.arc(c, c, r, 0, 7);
  else if (shape === "flag")
    path.roundRect(c - r, c - r * 0.86, r * 2, r * 1.72, 46);
  else if (shape === "burst")
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      const far = r * (0.93 + 0.07 * Math.cos(a * 14));
      path.lineTo(c + Math.cos(a) * far, c + Math.sin(a) * far);
    }
  else
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      const y =
        13 * Math.cos(a) -
        5 * Math.cos(2 * a) -
        2 * Math.cos(3 * a) -
        Math.cos(4 * a);
      path.lineTo(
        c + 16 * Math.sin(a) ** 3 * (r / 16),
        c - (y + 2.5) * (r / 14.8),
      );
    }
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // Rays from the middle, like on a box of fireworks
  ctx.fillStyle = "rgb(255 255 255 / 22%)";
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, r * 1.5, a, a + Math.PI / 9);
    ctx.fill();
  }
  ctx.restore();
  return canvas;
}

export async function drawStickers(only?: (keyof typeof PICTURES)[]) {
  await document.fonts.load("700 80px 'Fredoka Variable'");
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  const BIG = 1400;
  renderer.setSize(BIG, BIG, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const light = new THREE.DirectionalLight("#ffffff", 2.4);
  light.position.set(-2, 3, 5);
  scene.add(light);
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 2000);
  const pictures: Record<string, string> = {};

  for (const key of only ??
    (Object.keys(PICTURES) as (keyof typeof PICTURES)[])) {
    const {
      model,
      turn = [0, 0],
      back,
      fill,
      low = 0,
      crop = 1,
      word,
      paint,
    } = PICTURES[key];
    const inner = group(model());
    inner.rotation.y = turn[1];
    const holder = group(inner);
    holder.rotation.x = turn[0];
    scene.add(holder);
    const sphere = new THREE.Box3()
      .setFromObject(holder, true)
      .getBoundingSphere(new THREE.Sphere());
    camera.position.copy(sphere.center);
    camera.position.z += sphere.radius * 6.4;
    camera.lookAt(sphere.center);
    renderer.render(scene, camera);
    holder.removeFromParent();

    // Cuts away what is empty round the model
    const big = document.createElement("canvas");
    big.width = big.height = BIG;
    const raw = big.getContext("2d", { willReadFrequently: true })!;
    raw.drawImage(renderer.domElement, 0, 0);
    const { data } = raw.getImageData(0, 0, BIG, BIG);
    let [x0, y0, x1, y1] = [BIG, BIG, 0, 0];
    for (let y = 0; y < BIG; y += 2)
      for (let x = 0; x < BIG; x += 2)
        if (data[(y * BIG + x) * 4 + 3] > 40) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
        }

    y1 = y0 + (y1 - y0) * crop;

    const { canvas, ctx } = layer();
    ctx.imageSmoothingQuality = "high";
    const room = (SIZE - EDGE * 2.6) * (fill ?? (back ? 0.78 : 0.97));
    const tall = back || !word ? room : room * 0.9;
    const scale = Math.min(room / (x1 - x0), tall / (y1 - y0));
    const [w, h] = [(x1 - x0) * scale, (y1 - y0) * scale];
    const under = SIZE * low + (back || !word ? 0 : -SIZE * 0.05);
    if (back) ctx.drawImage(drawBack(back), 0, 0);
    if (back && low > 0) {
      // Somebody who is cut off at the bottom stays inside of the badge
      const cut = layer();
      cut.ctx.imageSmoothingQuality = "high";
      cut.ctx.drawImage(
        ...([big, x0, y0, x1 - x0, y1 - y0] as const),
        ...([(SIZE - w) / 2, (SIZE - h) / 2 + under, w, h] as const),
      );
      const half = layer();
      half.ctx.drawImage(drawBack(back), 0, 0);
      half.ctx.fillRect(0, 0, SIZE, SIZE / 2);
      cut.ctx.globalCompositeOperation = "destination-in";
      cut.ctx.drawImage(half.canvas, 0, 0);
      ctx.drawImage(cut.canvas, 0, 0);
    } else
      ctx.drawImage(
        ...([big, x0, y0, x1 - x0, y1 - y0] as const),
        ...([(SIZE - w) / 2, (SIZE - h) / 2 + under, w, h] as const),
      );
    if (word) {
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      let size = 104;
      do ctx.font = `700 ${size--}px 'Fredoka Variable'`;
      while (ctx.measureText(word).width > SIZE * 0.76);
      ctx.save();
      ctx.translate(SIZE / 2, SIZE - EDGE * 3);
      ctx.rotate(-0.07);
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(16, size * 0.24);
      ctx.strokeText(word, 0, 0);
      ctx.fillStyle = paint ?? sun;
      ctx.fillText(word, 0, 0);
      ctx.restore();
    }

    // The white edge: the same shape in white, a little further each way
    const white = layer();
    white.ctx.drawImage(canvas, 0, 0);
    white.ctx.globalCompositeOperation = "source-in";
    white.ctx.fillStyle = "#ffffff";
    white.ctx.fillRect(0, 0, SIZE, SIZE);
    const done = layer();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      for (const far of [EDGE, EDGE * 0.5])
        done.ctx.drawImage(white.canvas, Math.cos(a) * far, Math.sin(a) * far);
    }
    done.ctx.drawImage(canvas, 0, 0);
    pictures[key] = done.canvas.toDataURL("image/webp", 0.86);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return pictures;
}
