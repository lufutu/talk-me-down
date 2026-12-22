import * as THREE from "three";
import type { Game } from "../game/game.ts";
import type { SituationKey } from "../game/situations.ts";
import { buildCow, buildGoose, eyeball, place } from "./animals.ts";
import {
  bake,
  bend,
  both,
  clay,
  limb,
  line,
  press,
  sculpt,
  sheet,
  soft,
  turned,
  type Lump,
} from "./clay.ts";
import {
  ball,
  box,
  canvasTexture,
  damp,
  join,
  mesh,
  painted,
  part,
  pill,
  vinyl,
} from "./kit.ts";
import { once } from "./limbs.ts";

type Guest = {
  root: THREE.Group;
  /** Where it stands while it is there. It comes up from below. */
  home: THREE.Vector3;
  /** `mood` is 1 after a good ending, -1 after a bad one, 0 before it. */
  live: (clock: number, mood: number) => void;
};
type Scene = Pick<Game, "situation" | "ending" | "goose" | "disco">;

/** A thin arm with a foot out of sight, so that nothing hangs in the air. */
const stand = (from: number, color = "#39424f") =>
  mesh(
    sculpt(
      limb(
        bend(
          [
            [0, from, -0.02, 0.04],
            [0, from - 0.25, -0.1, 0.04],
            [0.03, from - 0.7, -0.04, 0.045],
            [0, from - 1.8, 0, 0.05],
          ],
          16,
        ),
      ),
      0.03,
    ),
    vinyl(color, { roughness: 0.6 }),
  );

function goose(): Guest {
  const { root, neck, live } = buildGoose();
  // It has a boarding pass, so somebody let it in
  const pass = canvasTexture(
    512,
    240,
    (ctx) => {
      ctx.fillStyle = "#fbf6e8";
      ctx.fillRect(0, 0, 512, 240);
      ctx.fillStyle = "#ff5a9d";
      ctx.fillRect(0, 0, 512, 62);
      ctx.fillStyle = "#fbf6e8";
      ctx.font = "700 40px 'Fredoka Variable', sans-serif";
      ctx.fillText("BOARDING PASS", 24, 46);
      ctx.fillStyle = "#23298c";
      ctx.font = "700 58px 'Fredoka Variable', sans-serif";
      ctx.fillText("MR GOOSE", 24, 136);
      ctx.font = "700 36px 'Fredoka Variable', sans-serif";
      ctx.fillText("SEAT 1A", 24, 198);
      for (let i = 0; i < 26; i++)
        ctx.fillRect(388 + i * 4, 84, i % 3 ? 2 : 3, 130);
      ctx.fillStyle = "#d8cdb4";
      for (let y = 72; y < 240; y += 16) ctx.fillRect(364, y, 4, 8);
    },
    true,
  );
  const paper = new THREE.MeshStandardMaterial({ map: pass, roughness: 0.9 });
  const card = sheet(
    (u, v) => [(u - 0.5) * 0.36, (v - 0.5) * 0.17, Math.sin(u * 3) * 0.02],
    0.004,
    12,
    2,
  );
  const uv = new Float32Array(card.getAttribute("position").count * 2);
  for (let k = 0; k < 2; k++)
    for (let j = 0; j <= 2; j++)
      for (let i = 0; i <= 12; i++)
        uv.set([i / 12, j / 2], (k * 39 + j * 13 + i) * 2);
  card.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  neck.add(mesh(card, paper, [0.07, 0.53, 0.46], [0.1, 0.1, -0.2], 0.85));
  return {
    root,
    home: new THREE.Vector3(0.12, 0.33, -0.42),
    live: (clock, mood) => live(clock, mood < 0 ? 1 : 0),
  };
}

/** Gary's phone, in the holder on the dashboard. */
function buildPhone(): Guest {
  const root = new THREE.Group();
  const screen = canvasTexture(
    384,
    640,
    (ctx) => {
      const back = ctx.createLinearGradient(0, 0, 0, 640);
      back.addColorStop(0, "#1b565e");
      back.addColorStop(1, "#0d2b30");
      ctx.fillStyle = back;
      ctx.fillRect(0, 0, 384, 640);
      const dot = (x: number, y: number, r: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 7);
        ctx.fill();
      };
      const stroke = (path: string, width: number, color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.stroke(new Path2D(path));
      };
      ctx.fillStyle = "#cfe6e2";
      ctx.font = "600 26px 'Fredoka Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("41 missed calls", 192, 62);
      // Mom: Gary's nose, Gary's eyebrows, and a lot of curls
      ctx.save();
      ctx.beginPath();
      ctx.arc(192, 222, 126, 0, 7);
      ctx.fillStyle = "#f8bd2f";
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = "#8a4f9e";
      ctx.beginPath();
      ctx.ellipse(192, 372, 112, 76, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = "#e59a78";
      ctx.fillRect(166, 270, 52, 48);
      for (const [x, y, r] of [
        [192, 132, 42],
        [142, 146, 36],
        [242, 146, 36],
        [112, 186, 34],
        [272, 186, 34],
        [112, 232, 30],
        [272, 232, 30],
      ])
        dot(x, y, r, "#d9d4cc");
      ctx.fillStyle = "#f3a883";
      ctx.beginPath();
      ctx.ellipse(192, 222, 72, 80, 0, 0, 7);
      ctx.fill();
      for (const [x, y, r] of [
        [160, 150, 28],
        [200, 144, 30],
        [234, 158, 24],
      ])
        dot(x, y, r, "#e6e1d9");
      for (const x of [162, 222]) {
        dot(x, 216, 21, "#ffffff");
        dot(x + 2, 218, 8, "#2d3441");
        stroke(
          `M${x - 21} 216a21 21 0 1 0 42 0a21 21 0 1 0 -42 0`,
          5,
          "#7b3f8f",
        );
        stroke(
          x < 192 ? "M142 190Q158 178 178 184" : "M206 184Q226 178 242 190",
          8,
          "#bdb6ab",
        );
      }
      stroke("M183 214Q192 208 201 214", 5, "#7b3f8f");
      dot(192, 244, 17, "#ee8f78");
      stroke("M164 270Q192 292 220 270", 7, "#b8403a");
      dot(126, 262, 8, "#ffffff");
      dot(258, 262, 8, "#ffffff");
      ctx.restore();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 78px 'Fredoka Variable', sans-serif";
      ctx.fillText("MOM", 192, 432);
      for (const [x, color, turn] of [
        [104, "#ff5a9d", 2.35],
        [280, "#6fc77b", 0],
      ] as const) {
        dot(x, 540, 54, color);
        ctx.save();
        ctx.translate(x, 540);
        ctx.rotate(turn);
        ctx.fillStyle = "#ffffff";
        ctx.fill(
          new Path2D(
            "M-20 -24q8 -6 13 2l6 10q3 6 -3 10l-3 3q6 12 18 18l3 -3q5 -6 11 -2l9 6q7 5 1 12q-10 12 -26 6q-30 -12 -38 -42q-3 -14 9 -20z",
          ),
        );
        ctx.restore();
      }
    },
    true,
  );
  const phone = new THREE.Group();
  phone.add(
    mesh(
      join([
        part(box(0.6, 0.98, 0.075, 0.07), "#ff5a9d"),
        part(box(0.55, 0.93, 0.03, 0.05), "#141a22", [0, 0, 0.03]),
        // Buttons on the side, and the hook of the holder
        part(box(0.02, 0.15, 0.035, 0.01), "#c9503e", [0.302, 0.2, 0]),
        part(box(0.02, 0.09, 0.035, 0.01), "#c9503e", [0.302, 0.03, 0]),
        ...[-1, 1].map((s) =>
          part(box(0.05, 0.3, 0.16, 0.024), "#39424f", [s * 0.322, -0.14, 0.0]),
        ),
        part(box(0.34, 0.05, 0.16, 0.024), "#39424f", [0, -0.505, 0]),
        part(box(0.5, 0.24, 0.05, 0.024), "#39424f", [0, -0.16, -0.06]),
      ]),
      painted({ roughness: 0.4 }),
    ),
    mesh(
      new THREE.PlaneGeometry(0.51, 0.85),
      new THREE.MeshBasicMaterial({ map: screen }),
      [0, 0, 0.0465],
    ),
  );
  root.add(phone, stand(-0.2));
  return {
    root,
    home: new THREE.Vector3(0.1, 0.5, 0.1),
    live(clock, mood) {
      const ring = mood ? 0 : Math.max(0, Math.sin(clock * 3)) * 0.09;
      phone.rotation.set(-0.05, -0.12, Math.sin(clock * 48) * ring);
    },
  };
}

const plate = () =>
  turned([
    [0, 0],
    [0.17, 0],
    [0.24, 0.02],
    [0.33, 0.065],
    [0.345, 0.078],
    [0.325, 0.082],
    [0.23, 0.042],
    [0, 0.03],
  ]);
const dinner = once((which: "chicken" | "fish") => {
  if (which === "chicken") {
    const meat = sculpt(
      [
        { at: [0, 0.15, -0.02], size: [0.17, 0.125, 0.2] },
        { at: [0, 0.2, 0.05], size: [0.13, 0.09, 0.12], blend: 0.08 },
        ...both((s) => [
          // Drumsticks and folded wings
          { at: [s * 0.14, 0.13, 0.09], size: 0.085, blend: 0.03 },
          {
            from: [s * 0.15, 0.13, 0.11],
            to: [s * 0.13, 0.21, 0.26],
            r: 0.075,
            end: 0.03,
            blend: 0.03,
          },
          ...limb(
            [
              [s * 0.14, 0.17, -0.1, 0.045],
              [s * 0.2, 0.12, -0.03, 0.036],
              [s * 0.17, 0.11, -0.15, 0.024],
            ],
            0.025,
          ),
        ]),
        {
          from: [0, 0.32, -0.1],
          to: [0, 0.31, 0.14],
          r: 0.012,
          carve: true,
          blend: 0.05,
        },
      ],
      0.02,
    );
    return join([
      part(plate(), "#fbf7ee"),
      part(meat, "#c06f2c"),
      ...[-1, 1].map((s) =>
        part(
          sculpt(
            [
              {
                from: [s * 0.13, 0.21, 0.26],
                to: [s * 0.122, 0.25, 0.325],
                r: 0.02,
              },
              { at: [s * 0.135, 0.262, 0.335], size: 0.026, blend: 0.02 },
              { at: [s * 0.105, 0.262, 0.335], size: 0.026, blend: 0.02 },
            ],
            0.012,
          ),
          "#ffffff",
        ),
      ),
      // Peas, and a leaf of salad
      ...Array.from({ length: 9 }, (_, i) =>
        part(ball(0.028, 12), i % 2 ? "#7cba55" : "#66a344", [
          0.2 + Math.cos(i * 2.4) * 0.045,
          0.07 + (i % 3) * 0.018,
          -0.12 + Math.sin(i * 2.4) * 0.05,
        ]),
      ),
      part(
        sheet(
          (u, v) => [
            -0.27 + u * 0.16,
            0.07 + Math.sin(v * 9) * 0.014 + Math.sin(u * 3) * 0.05,
            -0.2 + v * 0.22,
          ],
          0.012,
          8,
          18,
        ),
        "#8cc75f",
      ),
    ]);
  }
  const flesh = clay([
    ...limb(
      bend(
        [
          [-0.25, 0.13, 0.02, 0.055],
          [-0.12, 0.14, 0.02, 0.1],
          [0.06, 0.14, 0, 0.095],
          [0.24, 0.13, -0.03, 0.035],
        ],
        12,
      ),
    ),
  ]);
  return join([
    part(plate(), "#fbf7ee"),
    part(bake(flesh, 0.02), "#4a9ab4"),
    part(
      line(
        flesh,
        [
          [-0.13, 0.22, 0.09],
          [-0.105, 0.15, 0.13],
          [-0.13, 0.08, 0.1],
        ],
        0.009,
      ),
      "#2f7690",
    ),
    ...[1, -1].map((s) =>
      part(
        sheet(
          (u, v) => [
            0.22 + u * (0.16 - 0.05 * Math.sin(v * Math.PI)),
            0.13 + s * v * 0.13 * (0.3 + u * 0.8),
            -0.03 - u * 0.03,
          ],
          0.022,
          6,
          6,
        ),
        "#357f99",
      ),
    ),
    part(
      sheet(
        (u, v) => [
          -0.08 + u * 0.19 + v * 0.05,
          0.215 + v * 0.085 * Math.sin((u * 0.8 + 0.15) * Math.PI),
          0.01,
        ],
        0.02,
        8,
        4,
      ),
      "#357f99",
    ),
    ...place(eyeball(0.03, "#4a9ab4", 0.45), [-0.19, 0.165, 0.085]),
    // Two slices of lemon
    ...[0, 1].flatMap((i) => [
      part(
        new THREE.CylinderGeometry(0.075, 0.075, 0.018, 24),
        "#f6cf3a",
        [0.1 + i * 0.08, 0.075 + i * 0.012, 0.19 - i * 0.05],
        [0.25, 0, i * 0.2],
      ),
      part(
        new THREE.CylinderGeometry(0.06, 0.06, 0.022, 24),
        "#fdeea0",
        [0.1 + i * 0.08, 0.075 + i * 0.012, 0.19 - i * 0.05],
        [0.25, 0, i * 0.2],
      ),
    ]),
  ]);
});

/** Two dinners on the trolley. */
function buildMeal(): Guest {
  const root = new THREE.Group();
  const tray = new THREE.Group();
  const food = painted({ roughness: 0.5 });
  const chicken = mesh(dinner("chicken"), food, [-0.37, 0.03, 0]);
  const fish = mesh(dinner("fish"), food, [0.37, 0.03, 0]);
  tray.rotation.x = 0.42;
  tray.add(
    chicken,
    fish,
    mesh(
      join([
        part(box(1.58, 0.04, 0.86, 0.02), "#5b6b86", [0, 0, 0]),
        ...[-1, 1].flatMap((s) => [
          part(box(0.05, 0.08, 0.86, 0.024), "#6d7e9b", [s * 0.78, 0.03, 0]),
          part(box(1.58, 0.08, 0.05, 0.024), "#6d7e9b", [0, 0.03, s * 0.42]),
        ]),
      ]),
      painted({ roughness: 0.6 }),
    ),
  );
  root.add(
    tray,
    mesh(
      join([
        part(box(0.92, 1.7, 0.5, 0.05), "#c3cad4", [0, -1.08, -0.12]),
        ...[0, 1, 2].flatMap((i) => [
          part(box(0.8, 0.3, 0.03, 0.02), "#d7dde5", [
            0,
            -0.48 - i * 0.36,
            0.14,
          ]),
          part(box(0.24, 0.035, 0.05, 0.015), "#77818f", [
            0,
            -0.42 - i * 0.36,
            0.165,
          ]),
        ]),
      ]),
      painted({ metalness: 0.25, roughness: 0.45 }),
    ),
  );
  return {
    root,
    home: new THREE.Vector3(0.1, 0.2, 0.2),
    live(clock, mood) {
      chicken.position.y = 0.03 + Math.max(0, Math.sin(clock * 3)) * 0.05;
      fish.position.y = 0.03 + Math.max(0, Math.sin(clock * 3 + 3)) * 0.05;
      // The bad one jumps back up
      fish.rotation.z = mood < 0 ? Math.sin(clock * 30) * 0.2 : 0;
    },
  };
}

function buildButton(): Guest {
  const root = new THREE.Group();
  const label = canvasTexture(
    512,
    170,
    (ctx) => {
      ctx.fillStyle = "#ffd23f";
      ctx.fillRect(0, 0, 512, 170);
      ctx.fillStyle = "#23298c";
      for (let x = -60; x < 560; x += 60)
        for (const y of [0, 144])
          ctx.fill(new Path2D(`M${x} ${y}h30l26 26h-30z`));
      ctx.font = "700 66px 'Fredoka Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("DO NOT TOUCH", 256, 108, 480);
    },
    true,
  );
  const red = vinyl("#e5352b", {
    roughness: 0.25,
    clearcoat: 1,
    emissive: "#e5352b",
  });
  const knob = mesh(
    turned([
      [0.3, -0.1],
      [0.3, 0.05],
      [0.285, 0.12],
      [0.22, 0.18],
      [0.1, 0.205],
      [0, 0.21],
    ]),
    red,
    [0, 0.12, 0.02],
  );
  const steel = vinyl("#c9ced6", { metalness: 0.6, roughness: 0.3 });
  root.add(
    // One box with a slanted front, so that the sign is part of it
    mesh(
      join([
        part(box(1.02, 0.26, 0.82, 0.08), "#4a5565", [0, -0.12, 0]),
        part(box(1.02, 0.42, 0.62, 0.08), "#4a5565", [0, -0.28, 0.08]),
      ]),
      painted({ roughness: 0.5 }),
    ),
    mesh(
      turned([
        [0.3, 0],
        [0.4, 0],
        [0.4, 0.035],
        [0.375, 0.06],
        [0.33, 0.065],
        [0.31, 0.03],
      ]),
      steel,
      [0, 0.0, 0.02],
    ),
    knob,
    mesh(
      new THREE.PlaneGeometry(0.88, 0.29),
      new THREE.MeshStandardMaterial({ map: label, roughness: 0.6 }),
      [0, -0.265, 0.415],
    ),
    ...[-1, 1].flatMap((x) =>
      [-1, 1].map((z) =>
        mesh(
          turned([
            [0.042, -0.01],
            [0.042, 0.01],
            [0.03, 0.02],
            [0, 0.022],
          ]),
          steel,
          [x * 0.43, 0.005, z * 0.32],
        ),
      ),
    ),
    stand(-0.35),
  );
  return {
    root,
    home: new THREE.Vector3(0.1, 0.35, 0.05),
    live(clock, mood) {
      root.rotation.x = 0.4;
      red.emissiveIntensity = 0.15 + Math.max(0, Math.sin(clock * 7)) * 0.6;
      knob.position.y = mood ? 0.03 : 0.12;
    },
  };
}

const genieParts = once((_: 0) => {
  const blue = "#4a9edc";
  const light = "#5fb0ea";
  const ink = "#1c3f66";
  const gold = "#f0b437";
  const chest = clay([
    { at: [0, 0.12, 0], size: [0.33, 0.24, 0.2] },
    {
      from: [-0.3, 0.24, -0.01],
      to: [0.3, 0.24, -0.01],
      r: 0.125,
      blend: 0.12,
    },
    ...limb(
      bend([
        [0, -0.02, 0, 0.21],
        [0.05, -0.3, 0.01, 0.17],
        [0.1, -0.48, 0.02, 0.12],
        [-0.04, -0.62, 0.04, 0.085],
        [-0.07, -0.72, 0.05, 0.058],
        [0.02, -0.8, 0.05, 0.03],
      ]),
      0.12,
    ),
    // Curls of smoke
    ...limb(
      bend(
        [
          [-0.05, -0.36, 0.04, 0.06],
          [-0.24, -0.42, 0.06, 0.045],
          [-0.27, -0.32, 0.06, 0.034],
          [-0.2, -0.3, 0.07, 0.022],
        ],
        14,
      ),
      0.08,
    ),
    ...limb(
      bend(
        [
          [0.08, -0.56, 0.04, 0.05],
          [0.23, -0.6, 0.06, 0.036],
          [0.25, -0.51, 0.06, 0.026],
          [0.2, -0.5, 0.06, 0.018],
        ],
        14,
      ),
      0.06,
    ),
    { from: [0, 0.3, 0], to: [0, 0.45, 0.02], r: 0.12, blend: 0.08 },
  ]);
  const arms = sculpt(
    [
      ...both((s) =>
        limb(
          [
            [s * 0.36, 0.22, 0.0, 0.115],
            [s * 0.37, -0.02, 0.13, 0.095],
          ],
          0.05,
        ),
      ),
      ...limb(
        [
          [-0.37, -0.02, 0.13, 0.095],
          [0.06, 0.0, 0.3, 0.075],
          [0.17, 0.03, 0.29, 0.068],
        ],
        0.015,
      ),
      ...limb(
        [
          [0.37, -0.02, 0.13, 0.095],
          [0.0, 0.1, 0.33, 0.075],
          [-0.13, 0.13, 0.32, 0.07],
        ],
        0.015,
      ),
      // Four fingers of the hand on top
      ...[0, 1, 2, 3].flatMap((i) =>
        limb(
          [
            [-0.14, 0.175 - i * 0.036, 0.34, 0.026],
            [-0.24, 0.17 - i * 0.034, 0.3, 0.021],
          ],
          0.012,
        ),
      ),
    ],
    0.024,
  );
  const head = clay([
    { at: [0, 0.62, 0.02], size: [0.205, 0.225, 0.21] },
    { at: [0, 0.48, 0.07], size: [0.2, 0.135, 0.165], blend: 0.1 },
    ...both((s) => [
      { at: [s * 0.1, 0.69, 0.17], size: [0.09, 0.035, 0.06], blend: 0.05 },
      ...limb(
        [
          [s * 0.19, 0.58, 0.0, 0.045],
          [s * 0.29, 0.66, -0.04, 0.016],
        ],
        0.04,
      ),
    ]),
    ...limb(
      [
        [0, 0.66, 0.2, 0.03],
        [0, 0.58, 0.25, 0.052],
      ],
      0.04,
    ),
  ]);
  return {
    top: join([
      part(bake(chest, 0.032), blue),
      part(arms, light),
      part(bake(head, 0.025), light),
      ...[-1, 1].flatMap((s) => [
        ...place(
          eyeball(0.052, light, 0.3, s * -0.15),
          [s * 0.092, 0.635, 0.19],
          [0, s * 0.3, 0],
        ),
        // One eyebrow is always up
        part(
          line(
            head,
            [
              [s * 0.035, 0.7 + (s > 0 ? 0.02 : 0), 0.25],
              [s * 0.1, 0.735 + (s > 0 ? 0.035 : 0), 0.23],
              [s * 0.17, 0.71 + (s > 0 ? 0.02 : 0), 0.18],
            ],
            0.02,
            0.008,
          ),
          ink,
        ),
        part(
          line(
            head,
            [
              [s * 0.01, 0.53, 0.28],
              [s * 0.08, 0.522, 0.25],
              [s * 0.15, 0.555, 0.2],
            ],
            0.016,
            0.008,
          ),
          ink,
        ),
        part(
          new THREE.TorusGeometry(0.036, 0.011, 10, 24),
          gold,
          [s * 0.215, 0.515, 0.02],
          [0, 0.5, 0],
        ),
      ]),
      // A big grin
      part(
        press(
          head,
          soft(
            [
              [-0.105, 0.03],
              [0, 0.008],
              [0.105, 0.03],
              [0.06, -0.05],
              [-0.06, -0.05],
            ],
            2,
          ),
          [0, 0.475, 0.5],
          [0, 0, 0],
          0.006,
        ),
        "#fffaf0",
      ),
      part(
        line(
          head,
          [
            [-0.11, 0.51, 0.25],
            [0, 0.482, 0.27],
            [0.11, 0.51, 0.25],
          ],
          0.011,
          0.008,
        ),
        ink,
      ),
      // Beard and a ponytail in a gold ring
      part(
        sculpt(
          limb(
            bend(
              [
                [0, 0.39, 0.17, 0.05],
                [0, 0.31, 0.24, 0.035],
                [0, 0.27, 0.31, 0.022],
                [0, 0.3, 0.35, 0.011],
              ],
              14,
            ),
          ),
          0.016,
        ),
        ink,
      ),
      part(
        turned([
          [0.06, 0],
          [0.085, 0.01],
          [0.085, 0.055],
          [0.06, 0.065],
        ]),
        gold,
        [0, 0.825, -0.01],
      ),
      part(
        sculpt(
          limb(
            bend([
              [0, 0.86, -0.01, 0.055],
              [0.01, 0.99, -0.02, 0.1],
              [0.12, 1.06, -0.06, 0.08],
              [0.26, 0.98, -0.1, 0.05],
              [0.31, 0.84, -0.1, 0.015],
            ]),
          ),
          0.024,
        ),
        ink,
      ),
      // Cuffs
      part(
        new THREE.CylinderGeometry(0.088, 0.092, 0.075, 28),
        gold,
        [-0.04, 0.11, 0.325],
        [0.0, 0.1, 1.33],
      ),
    ]),
    lamp: join([
      part(
        turned([
          [0, -0.16],
          [0.13, -0.16],
          [0.135, -0.14],
          [0.06, -0.115],
          [0.07, -0.1],
          [0.2, -0.05],
          [0.235, 0.0],
          [0.2, 0.055],
          [0.1, 0.09],
          [0.09, 0.1],
          [0, 0.1],
        ]),
        gold,
        [0, 0, 0],
        [0, 0, 0],
        [1.15, 1, 0.95],
      ),
      part(
        sculpt(
          limb(
            bend([
              [0.17, -0.02, 0, 0.075],
              [0.33, 0.0, 0, 0.05],
              [0.42, 0.08, 0, 0.034],
              [0.5, 0.11, 0, 0.042],
            ]),
          ),
          0.02,
        ),
        gold,
      ),
      part(
        sculpt(
          limb(
            bend([
              [-0.22, 0.03, 0, 0.024],
              [-0.34, 0.12, 0, 0.024],
              [-0.41, 0.02, 0, 0.024],
              [-0.33, -0.07, 0, 0.022],
              [-0.22, -0.04, 0, 0.02],
            ]),
          ),
          0.014,
        ),
        "#d99a22",
      ),
    ]),
  };
});
function buildGenie(): Guest {
  const root = new THREE.Group();
  const parts = genieParts(0);
  const top = mesh(parts.top, painted({ roughness: 0.45 }));
  root.add(
    top,
    mesh(
      parts.lamp,
      painted({ metalness: 0.45, roughness: 0.28 }),
      [0, -0.88, 0.05],
    ),
  );
  root.scale.setScalar(0.76);
  return {
    root,
    home: new THREE.Vector3(0.12, 0.5, -0.35),
    live(clock) {
      // He leans on his tail, so the end of it stays in the lamp.
      top.rotation.z = Math.sin(clock * 1.6) * 0.05;
      top.position.set(
        Math.sin(clock * 1.6) * -0.04,
        Math.sin(clock * 2) * 0.02,
        0,
      );
      top.rotation.y = Math.sin(clock * 0.8) * 0.15;
    },
  };
}

const babyParts = once((_: 0) => {
  const skin = "#f6bd97";
  const wool = "#8fd0ef";
  const head = clay([
    { at: [0, 0.15, -0.02], size: [0.37, 0.34, 0.35] },
    { at: [0, -0.04, 0.04], size: [0.34, 0.22, 0.3], blend: 0.14 },
    ...both((s): Lump[] => [
      { at: [s * 0.2, -0.05, 0.2], size: 0.14, blend: 0.1 },
      { at: [s * 0.38, 0.07, 0], size: [0.05, 0.095, 0.07], blend: 0.04 },
      {
        at: [s * 0.42, 0.08, 0.035],
        size: [0.035, 0.05, 0.035],
        carve: true,
        blend: 0.03,
      },
    ]),
    { at: [0, 0.05, 0.35], size: [0.055, 0.045, 0.05], blend: 0.03 },
  ]);
  const suit = clay([
    { at: [0, -0.4, 0.02], size: [0.27, 0.27, 0.22] },
    ...both((s) => [
      ...limb(
        [
          [s * 0.17, -0.28, 0.02, 0.105],
          [s * 0.36, -0.3, 0.14, 0.09],
          [s * 0.43, -0.17, 0.24, 0.075],
        ],
        0.06,
      ),
      ...limb(
        [
          [s * 0.13, -0.56, 0.08, 0.125],
          [s * 0.23, -0.55, 0.32, 0.1],
          [s * 0.22, -0.64, 0.46, 0.08],
        ],
        0.07,
      ),
      { at: [s * 0.225, -0.6, 0.53], size: [0.08, 0.12, 0.07], blend: 0.05 },
    ]),
  ]);
  const smile = (up: number, tilt: number) =>
    join(
      [-1, 1].map((s) =>
        part(
          line(
            head,
            [
              [s * 0.07, 0.16 - tilt, 0.4],
              [s * 0.14, 0.16 + up, 0.38],
              [s * 0.22, 0.16 + tilt, 0.33],
            ],
            0.02,
            0.006,
          ),
          "#2d3441",
        ),
      ),
    );
  const brow = (tilt: number) =>
    join(
      [-1, 1].map((s) =>
        part(
          line(
            head,
            [
              [s * 0.07, 0.29 + tilt, 0.35],
              [s * 0.14, 0.29 + tilt * 0.4, 0.33],
              [s * 0.2, 0.28 - tilt * 0.7, 0.3],
            ],
            0.016,
            0.004,
          ),
          "#a8714a",
        ),
      ),
    );
  return {
    body: join([
      part(bake(head, 0.028), skin),
      part(bake(suit, 0.03), wool),
      ...[-1, 1].map((s) =>
        part(
          sculpt(
            [
              { at: [s * 0.445, -0.1, 0.28], size: 0.066 },
              ...[0, 1, 2].map((i) => ({
                at: [s * (0.41 + i * 0.034), -0.085 + i * 0.006, 0.34] as [
                  number,
                  number,
                  number,
                ],
                size: 0.026,
                blend: 0.015,
              })),
            ],
            0.016,
          ),
          skin,
        ),
      ),
      // One curl
      part(
        sculpt(
          limb(
            bend([
              [0, 0.46, 0.06, 0.034],
              [-0.02, 0.56, 0.08, 0.034],
              [0.06, 0.62, 0.1, 0.028],
              [0.11, 0.56, 0.1, 0.022],
              [0.06, 0.53, 0.1, 0.012],
            ]),
          ),
          0.014,
        ),
        "#a8714a",
      ),
      // Bib with a duck-yellow star
      part(
        press(
          suit,
          soft(
            [
              [-0.16, 0.12],
              [0.16, 0.12],
              [0.17, -0.06],
              [0, -0.15],
              [-0.17, -0.06],
            ],
            2,
          ),
          [0, -0.34, 0.6],
          [-0.1, 0, 0],
          0.022,
        ),
        "#fffaf0",
      ),
      part(
        press(
          suit,
          Array.from({ length: 10 }, (_, i): [number, number] => {
            const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
            const r = i % 2 ? 0.035 : 0.075;
            return [Math.cos(a) * r, Math.sin(a) * r];
          }),
          [0, -0.36, 0.6],
          [-0.1, 0, 0],
          0.036,
        ),
        "#f8bd2f",
      ),
    ]),
    seat: join([
      part(
        sculpt(
          [
            { at: [0, -0.38, -0.16], size: [0.54, 0.72, 0.42] },
            {
              at: [0, -0.18, 0.16],
              size: [0.45, 0.72, 0.44],
              carve: true,
              blend: 0.1,
            },
            { at: [0, -0.9, 0.05], size: [0.42, 0.09, 0.4], blend: 0.14 },
          ],
          0.035,
          (_x, y, _z) => -0.95 - y,
        ),
        "#d8604e",
      ),
      part(
        sculpt(
          [
            { at: [0, -0.35, -0.1], size: [0.5, 0.68, 0.41] },
            {
              at: [0, -0.12, 0.2],
              size: [0.4, 0.68, 0.44],
              carve: true,
              blend: 0.12,
            },
          ],
          0.035,
        ),
        "#fbe9cf",
      ),
      part(
        sculpt(
          limb(
            bend([
              [-0.52, -0.42, -0.12, 0.05],
              [-0.6, 0.1, -0.2, 0.045],
              [-0.42, 0.56, -0.28, 0.045],
              [0, 0.7, -0.3, 0.052],
              [0.42, 0.56, -0.28, 0.045],
              [0.6, 0.1, -0.2, 0.045],
              [0.52, -0.42, -0.12, 0.05],
            ]),
          ),
          0.03,
        ),
        "#4a5565",
      ),
    ]),
    cry: smile(-0.045, 0.012),
    laugh: smile(0.045, -0.005),
    sad: brow(0.045),
    glad: brow(0),
  };
});
function buildBaby(): Guest {
  const root = new THREE.Group();
  const parts = babyParts(0);
  const soft = painted({ roughness: 0.65 });
  const child = new THREE.Group();
  child.add(mesh(parts.body, soft));
  const sad = [parts.cry, parts.sad].map((piece) => mesh(piece, soft));
  const glad = [parts.laugh, parts.glad].map((piece) => mesh(piece, soft));
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.105, 0.31);
  mouth.rotation.x = 0.2;
  mouth.add(
    mesh(ball(1), vinyl("#8c2f2a"), [0, 0, 0], [0, 0, 0], [0.125, 0.1, 0.04]),
    mesh(
      ball(1),
      vinyl("#e8757a"),
      [0, -0.045, 0.02],
      [0, 0, 0],
      [0.08, 0.045, 0.034],
    ),
    // His only tooth
    mesh(
      box(0.045, 0.05, 0.03, 0.014),
      vinyl("#fffaf0"),
      [0.012, 0.066, 0.035],
    ),
  );
  child.add(...sad, ...glad, mouth);
  root.add(child, mesh(parts.seat, soft));
  const water = vinyl("#7fd0f5", { roughness: 0.15 });
  const tears = Array.from({ length: 10 }, () => {
    const tear = mesh(ball(0.04, 14), water);
    child.add(tear);
    return tear;
  });
  return {
    root,
    home: new THREE.Vector3(0.12, 0.64, -0.42),
    live(clock, mood) {
      const happy = mood > 0;
      for (const piece of sad) piece.visible = !happy;
      for (const piece of glad) piece.visible = happy;
      mouth.scale.set(1, happy ? 0.6 : 0.85 + Math.sin(clock * 11) * 0.25, 1);
      child.rotation.z = Math.sin(clock * (happy ? 5 : 9)) * 0.06;
      child.position.y = happy ? Math.abs(Math.sin(clock * 5)) * 0.04 : 0;
      tears.forEach((tear, i) => {
        const side = i % 2 ? 1 : -1;
        const t = (clock * 1.3 + i / tears.length) % 1;
        tear.visible = !happy;
        tear.position.set(
          side * (0.2 + t * 0.5),
          0.15 + t * 0.55 - t * t * 1.4,
          0.33 + t * 0.1,
        );
        // Longer the faster it falls
        tear.scale.set(1, 1 + Math.abs(0.55 - t * 2.8) * 0.4, 1);
      });
    },
  };
}

/** The camera on the nose of the plane shows what stands on the runway. */
function buildScreen(): Guest {
  const root = new THREE.Group();
  const view = canvasTexture(
    560,
    400,
    (ctx) => {
      const sky = ctx.createLinearGradient(0, 0, 0, 170);
      sky.addColorStop(0, "#7cc3ea");
      sky.addColorStop(1, "#cfeaf5");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 560, 174);
      ctx.fillStyle = "#3f9fc4";
      ctx.fillRect(0, 158, 560, 16);
      ctx.fillStyle = "#97c86b";
      ctx.fillRect(0, 172, 560, 228);
      ctx.fillStyle = "#7f8894";
      ctx.fill(new Path2D("M252 172H308L500 400H60Z"));
      ctx.fillStyle = "#fbf6e8";
      ctx.fill(
        new Path2D(
          "M277 184h6l3 24h-12zM273 226h14l5 44h-24zM266 296h28l8 74h-44zM254 172h4L76 400H60zM302 172h4L500 400h-16z",
        ),
      );
      ctx.font = "700 30px 'Fredoka Variable', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("NOSE CAM", 26, 44);
      ctx.fillStyle = "#e5352b";
      ctx.beginPath();
      ctx.arc(516, 34, 11, 0, 7);
      ctx.fill();
    },
    true,
  );
  const cow = buildCow();
  cow.root.scale.setScalar(0.24);
  cow.root.position.set(0, -0.35, 0.02);
  cow.root.rotation.y = 0.5;
  const shell = [-1, 1].flatMap((side) => [
    part(box(0.1, 0.98, 0.42, 0.045), "#4a5565", [side * 0.6, 0, 0.03]),
    part(box(1.3, 0.1, 0.42, 0.045), "#4a5565", [0, side * 0.44, 0.03]),
  ]);
  root.add(
    mesh(
      new THREE.PlaneGeometry(1.14, 0.82),
      new THREE.MeshBasicMaterial({ map: view }),
      [0, 0, -0.12],
    ),
    mesh(
      join([
        ...shell,
        part(box(1.3, 0.98, 0.08, 0.04), "#3b4453", [0, 0, -0.17]),
        part(box(1.3, 0.2, 0.42, 0.045), "#4a5565", [0, -0.56, 0.03]),
        // Knobs under the picture
        ...[0, 1, 2].map((i) =>
          part(
            new THREE.CylinderGeometry(0.05, 0.055, 0.06, 24),
            i ? "#8d97a6" : "#d8432f",
            [0.26 + i * 0.14, -0.575, 0.26],
            [Math.PI / 2, 0, 0],
          ),
        ),
        ...[0, 1, 2, 3, 4].map((i) =>
          part(box(0.36, 0.014, 0.02, 0.006), "#2d3441", [
            -0.34,
            -0.615 + i * 0.024,
            0.242,
          ]),
        ),
      ]),
      painted({ roughness: 0.5 }),
    ),
    stand(-0.55),
    cow.root,
  );
  return {
    root,
    home: new THREE.Vector3(0.1, 0.5, 0.1),
    live(clock, mood) {
      cow.live(clock);
      cow.root.position.y =
        -0.35 + (mood ? Math.abs(Math.sin(clock * 7)) * 0.22 : 0);
      if (mood > 0) cow.root.position.x = Math.sin(clock * 4) * 0.2;
    },
  };
}

/** Everything that visits the cockpit, plus the lights of the disco. */
export function buildProps() {
  const group = new THREE.Group();
  const makers: Partial<Record<SituationKey, () => Guest>> = {
    phone: buildPhone,
    button: buildButton,
    meal: buildMeal,
    goose,
    lamp: buildGenie,
    baby: buildBaby,
    cow: buildScreen,
  };
  // Making all of them takes a while, so they are not made at the start but
  // one after the other, or right when one of them walks in.
  const list = (Object.keys(makers) as SituationKey[]).map((key) => ({
    key,
    guest: null as Guest | null,
    up: 0,
    speed: 0,
  }));
  const invite = (visitor: (typeof list)[number]) => {
    const guest = makers[visitor.key]!();
    guest.root.visible = false;
    group.add(guest.root);
    visitor.guest = guest;
    return guest;
  };
  let wait = 1.2;

  // The mirror ball
  const disco = new THREE.Group();
  const mirror = mesh(
    new THREE.IcosahedronGeometry(0.3, 3),
    new THREE.MeshStandardMaterial({
      color: "#dfe6f2",
      metalness: 0.9,
      roughness: 0.15,
      flatShading: true,
    }),
  );
  disco.add(
    mirror,
    mesh(pill(0.02, 0.7, 8), vinyl("#39424f"), [0, 0.6, 0]),
    mesh(
      turned([
        [0.1, 0],
        [0.09, 0.05],
        [0.03, 0.07],
        [0, 0.07],
      ]),
      vinyl("#8b93a0", { metalness: 0.5, roughness: 0.35 }),
      [0, 0.27, 0],
    ),
  );
  group.add(disco);
  const lights = ["#ff4fa0", "#42e0ff", "#ffe14d"].map((color) => {
    const light = new THREE.PointLight(color, 0, 7, 1.2);
    group.add(light);
    return light;
  });

  let clock = 0;
  let party = 0;
  const update = (dt: number, scene: Scene) => {
    clock += dt;
    const { situation, ending, goose } = scene;
    if ((wait -= dt) < 0) {
      wait = 0.7;
      const next = list.find((visitor) => !visitor.guest);
      if (next) invite(next);
    }
    for (const visitor of list) {
      const { key } = visitor;
      const ended = ending?.key === key && ending.since < 2;
      const stays = key === "goose" && !!goose && (!situation || ended);
      const here = situation?.key === key || ended || stays;
      const guest = visitor.guest ?? (here ? invite(visitor) : null);
      if (!guest) continue;
      // A spring, so that it jumps into the picture
      const pull = ((here ? 1 : 0) - visitor.up) * (here ? 190 : 120);
      const step = Math.min(dt, 0.03);
      visitor.speed += (pull - visitor.speed * (here ? 13 : 20)) * step;
      visitor.up += visitor.speed * step;
      guest.root.visible = visitor.up > 0.02;
      if (!guest.root.visible) continue;
      const mood = ended
        ? ending.good
          ? 1
          : -1
        : stays
          ? goose === "angry"
            ? -1
            : 0.5
          : 0;
      const jump = mood === 1 ? Math.abs(Math.sin(clock * 9)) * 0.14 : 0;
      const shake = mood === -1 ? Math.sin(clock * 40) * 0.025 : 0;
      guest.root.position.set(
        guest.home.x + shake,
        guest.home.y + jump - (1 - visitor.up) * 2.3,
        guest.home.z,
      );
      guest.live(clock, mood);
    }

    party = damp(party, scene.disco > 0 ? 1 : 0, 4, dt);
    disco.visible = party > 0.02;
    disco.position.set(0.12, 0.95 + (1 - party) * 1.6, 0.2);
    mirror.rotation.y = clock * 1.8;
    lights.forEach((light, i) => {
      const a = clock * 2.6 + (i * Math.PI * 2) / 3;
      light.position.set(Math.sin(a) * 2, 0.8, 1.4 + Math.cos(a) * 0.6);
      light.intensity = party * (7 + Math.sin(clock * 12 + i * 2) * 5);
    });
  };
  /** Turns the other lights down while the disco is on. */
  const dim = () => 1 - party * 0.72;
  return { group, update, dim };
}
