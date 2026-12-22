import * as THREE from "three";
import { both, limb, sculpt, turned } from "./clay.ts";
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
} from "./kit.ts";
import { PAIRS, ROW, type Place } from "./friends.ts";
import { buildGary, buildPilot, type Mood, type PilotMood } from "./people.ts";
import { buildProps } from "./props.ts";
import type { Sky } from "./skies.ts";

const roundedRect = (
  path: THREE.Path,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
) => {
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0);
  path.quadraticCurveTo(x1, y0, x1, y0 + r);
  path.lineTo(x1, y1 - r);
  path.quadraticCurveTo(x1, y1, x1 - r, y1);
  path.lineTo(x0 + r, y1);
  path.quadraticCurveTo(x0, y1, x0, y1 - r);
  path.lineTo(x0, y0 + r);
  path.quadraticCurveTo(x0, y0, x0 + r, y0);
};

/** The curved ceiling, as a strip pushed back along z. */
function arch(
  width: number,
  bottom: number,
  top: number,
  corner: number,
  thick: number,
  depth: number,
) {
  const shape = new THREE.Shape();
  shape.moveTo(-width - thick, bottom);
  shape.lineTo(-width - thick, top - corner);
  shape.quadraticCurveTo(
    -width - thick,
    top + thick,
    -width + corner,
    top + thick,
  );
  shape.lineTo(width - corner, top + thick);
  shape.quadraticCurveTo(
    width + thick,
    top + thick,
    width + thick,
    top - corner,
  );
  shape.lineTo(width + thick, bottom);
  shape.lineTo(width, bottom);
  shape.lineTo(width, top - corner);
  shape.quadraticCurveTo(width, top, width - corner, top);
  shape.lineTo(-width + corner, top);
  shape.quadraticCurveTo(-width, top, -width, top - corner);
  shape.lineTo(-width, bottom);
  return new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    curveSegments: 20,
  });
}

/** The door behind the seats. Gary did not read the sign. */
function buildDoor() {
  const sign = canvasTexture(
    512,
    200,
    (ctx) => {
      ctx.fillStyle = "#fbf6e8";
      ctx.fillRect(0, 0, 512, 200);
      ctx.strokeStyle = "#d8432f";
      ctx.lineWidth = 14;
      ctx.strokeRect(14, 14, 484, 172);
      ctx.fillStyle = "#d8432f";
      ctx.font = "700 74px 'Fredoka Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PILOTS ONLY", 256, 126, 430);
    },
    true,
  );
  return [
    // Somebody's suitcase between the seats. Visitors like to stand on it.
    mesh(
      join([
        part(box(0.5, 1.5, 0.46, 0.09), "#ff8a1f", [0.1, -1.05, -0.45]),
        ...[-0.13, 0.13].flatMap((x) => [
          part(box(0.07, 1.52, 0.48, 0.03), "#c9520c", [0.1 + x, -1.05, -0.45]),
          part(box(0.09, 0.1, 0.03, 0.012), "#e0b04a", [0.1 + x, -0.55, -0.2]),
        ]),
        part(
          new THREE.TorusGeometry(0.075, 0.02, 10, 20),
          "#f2c14a",
          [0.1, -0.72, -0.215],
        ),
      ]),
      painted({ roughness: 0.55 }),
    ),
    mesh(
      join([
        part(box(1.62, 3.9, 0.08, 0.04), COLORS.doorDark, [0.1, -0.72, -2.28]),
        part(box(1.42, 3.7, 0.1, 0.05), COLORS.door, [0.1, -0.76, -2.25]),
        part(box(1.12, 1.5, 0.06, 0.03), COLORS.doorDark, [0.1, -1.1, -2.2]),
        part(box(1.05, 1.43, 0.06, 0.03), COLORS.door, [0.1, -1.1, -2.185]),
        // Handle, hinges
        part(box(0.1, 0.34, 0.05, 0.02), "#8b93a0", [0.66, -0.35, -2.18]),
        part(
          pill(0.026, 0.2, 12),
          "#c9ced6",
          [0.6, -0.33, -2.12],
          [0, 0, Math.PI / 2],
        ),
        ...[0.7, -1.2].map((y) =>
          part(pill(0.035, 0.2, 12), "#8b93a0", [-0.63, y, -2.18]),
        ),
        part(box(0.9, 0.38, 0.04, 0.02), "#fbf6e8", [0.1, 0.62, -2.18]),
      ]),
      painted({ roughness: 0.7 }),
    ),
    mesh(
      new THREE.PlaneGeometry(0.86, 0.336),
      new THREE.MeshStandardMaterial({ map: sign, roughness: 0.7 }),
      [0.1, 0.62, -2.155],
    ),
  ];
}

/** The place behind the pilots, higher at the back so that all can see. */
function buildCabin(paint: {
  wall: THREE.Material;
  wallDark: THREE.Material;
  trim: THREE.Material;
  seat: THREE.Material;
}) {
  const { wall, wallDark, trim, seat } = paint;
  const cabin = new THREE.Group();
  cabin.add(
    mesh(arch(2.6, 0.95, 4.4, 1.3, 0.2, 10), wall, [0, 0, -5.4]),
    mesh(new THREE.PlaneGeometry(6, 8), wallDark, [0, 1, -5.2]),
    ...[-0.9, 0.9].map((x) =>
      mesh(box(0.3, 0.06, 6, 0.03), trim, [x, 4.36, -1.5]),
    ),
  );
  for (const side of [-1, 1]) {
    // The wall goes on, with two round windows
    const shape = new THREE.Shape();
    roundedRect(shape, -5.3, -2.4, -2.5, 1.4, 0.05);
    for (const z of [-3.2, -4.5]) {
      const hole = new THREE.Path();
      hole.absellipse(z, 0.62, 0.36, 0.44, 0, Math.PI * 2, false, 0);
      shape.holes.push(hole);
      cabin.add(
        mesh(
          new THREE.TorusGeometry(0.4, 0.05, 12, 40),
          trim,
          [side * 2.57, 0.62, z],
          [0, Math.PI / 2, 0],
          [0.92, 1.12, 1],
        ),
      );
    }
    cabin.add(
      mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }),
        wall,
        [side * 2.62 + (side > 0 ? 0 : 0.12), 0, 0],
        [0, -Math.PI / 2, 0],
      ),
    );
  }
  // Lockers over the heads, one of them does not close any more
  const LOCKERS = 5;
  cabin.add(
    mesh(
      join(
        [-1, 1].flatMap((side) => [
          ...Array.from({ length: LOCKERS }, (_, i) => {
            const z = -4.3 + i * 1.42;
            const loose = side < 0 && i === 2;
            return [
              part(
                box(0.8, 0.72, 1.36, 0.16),
                "#ffffff",
                [side * 2.32, 2.62, z],
                [0, 0, side * (loose ? 0.32 : 0.14)],
              ),
              part(
                box(0.05, 0.09, 0.34, 0.02),
                "#23298c",
                [side * (loose ? 1.99 : 1.93), loose ? 2.42 : 2.5, z],
                [0, 0, side * 0.14],
              ),
            ];
          }).flat(),
          // A painted stripe under them
          part(box(0.04, 0.16, 9.6, 0.015), "#ffd23f", [side * 2.6, 1.9, -0.6]),
          part(box(0.04, 0.07, 9.6, 0.015), "#2f86f6", [
            side * 2.6,
            1.74,
            -0.6,
          ]),
        ]),
      ),
      painted({ roughness: 0.6 }),
    ),
  );
  const chair = join([
    part(
      box(1.14, 1.95, 0.32, 0.16),
      "#ffffff",
      [0, -1.35, -0.42],
      [-0.06, 0, 0],
    ),
    part(
      box(0.8, 0.56, 0.28, 0.13),
      "#ffffff",
      [0, -0.05, -0.5],
      [-0.04, 0, 0],
    ),
    part(box(1.14, 0.34, 1.05, 0.14), "#ffffff", [0, -2.36, 0.1]),
    ...[-1, 1].map((s) =>
      part(box(0.17, 0.2, 0.95, 0.08), "#ffffff", [s * 0.63, -1.75, 0.08]),
    ),
  ]);
  const seats = (places: Place[], floors: [number, number, number][]) => {
    const group = new THREE.Group();
    for (const { at, turn, size } of places)
      group.add(mesh(chair, seat, at, [0, turn, 0], [size, size, size]));
    // A step under each row
    for (const [high, from, to] of floors)
      group.add(
        mesh(box(5.3, high + 2.4, to - from, 0.04), wallDark, [
          0,
          (high - 2.4) / 2,
          (from + to) / 2,
        ]),
        mesh(box(5.3, 0.08, 0.1, 0.03), trim, [0, high, to]),
      );
    cabin.add(group);
    return group;
  };
  return {
    cabin,
    row: seats(ROW, [[-1.4, -5.2, -1.3]]),
    pairs: seats(PAIRS, [
      [-1.45, -5.2, -1.3],
      [0.05, -5.2, -2.9],
    ]),
  };
}

/** What lies on top of the dashboard. */
function buildDashboard() {
  const chart = canvasTexture(512, 360, (ctx) => {
    ctx.fillStyle = "#a9d8e6";
    ctx.fillRect(0, 0, 512, 360);
    ctx.fillStyle = "#f3e3b5";
    ctx.fill(
      new Path2D(
        "M40 210C70 120 180 90 250 130S420 110 460 190S400 320 280 300S50 320 40 210Z",
      ),
    );
    ctx.fillStyle = "#a9cf86";
    ctx.fill(
      new Path2D(
        "M80 210C110 150 190 130 250 160S390 150 420 195S370 285 270 270S80 280 80 210Z",
      ),
    );
    ctx.strokeStyle = "#e5533f";
    ctx.lineWidth = 7;
    ctx.setLineDash([18, 12]);
    ctx.stroke(new Path2D("M20 40C120 20 210 60 200 130S260 230 300 215"));
    ctx.setLineDash([]);
    ctx.lineWidth = 11;
    ctx.stroke(new Path2D("M285 200l30 30M315 200l-30 30"));
    ctx.strokeStyle = "rgba(35,41,140,0.18)";
    ctx.lineWidth = 4;
    ctx.stroke(new Path2D("M128 0v360M256 0v360M384 0v360M0 180h512"));
  });
  const paper = new THREE.PlaneGeometry(0.95, 0.66, 32, 2);
  const at = paper.getAttribute("position");
  // It was folded four times, so it does not lie flat.
  for (let i = 0; i < at.count; i++) {
    const fold = Math.abs(((((at.getX(i) + 0.475) / 0.95) * 4) % 2) - 1);
    at.setZ(i, 0.015 + fold * 0.045);
  }
  paper.computeVertexNormals();
  const TOP = -1.15;
  return [
    mesh(
      join([
        // A soft dark edge against the light
        part(
          pill(0.055, 5, 20),
          COLORS.dashEdge,
          [0, TOP - 0.01, 1.36],
          [0, 0, Math.PI / 2],
        ),
        ...[-0.38, 1.05].map((x) =>
          part(
            turned([
              [0.17, 0],
              [0.19, 0.02],
              [0.175, 0.04],
              [0.14, 0.03],
              [0.13, -0.01],
              [0, -0.01],
            ]),
            COLORS.dashEdge,
            [x, TOP, 1.72],
          ),
        ),
        ...[-0.38, 1.05].flatMap((x) =>
          [-0.08, -0.027, 0.027, 0.08].map((z) =>
            part(
              box(0.23 - Math.abs(z) * 0.8, 0.014, 0.022, 0.006),
              COLORS.dashLight,
              [x, TOP + 0.022, 1.72 + z],
              [0.5, 0, 0],
            ),
          ),
        ),
      ]),
      painted({ roughness: 0.65 }),
    ),
    mesh(
      paper,
      new THREE.MeshStandardMaterial({
        map: chart,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      [1.72, TOP + 0.01, 1.78],
      [-Math.PI / 2, 0, 0.22],
    ),
  ];
}

/** A packet of peanuts, blown up a little by the thin air. */
function buildPacket() {
  const print = canvasTexture(
    384,
    480,
    (ctx) => {
      ctx.fillStyle = "#d8432f";
      ctx.fillRect(0, 0, 384, 480);
      ctx.fillStyle = "#f8bd2f";
      ctx.beginPath();
      ctx.ellipse(192, 292, 128, 112, 0, 0, 7);
      ctx.fill();
      ctx.save();
      ctx.translate(192, 292);
      ctx.rotate(-0.5);
      ctx.fillStyle = "#c98a3d";
      ctx.strokeStyle = "#8e5a22";
      ctx.lineWidth = 7;
      const nut = new Path2D(
        "M0 -84C40 -84 50 -42 34 -8C58 30 46 86 0 86S-58 30 -34 -8C-50 -42 -40 -84 0 -84Z",
      );
      ctx.fill(nut);
      ctx.stroke(nut);
      ctx.lineWidth = 5;
      ctx.stroke(
        new Path2D("M-14 -60v28M12 -56v30M-20 18v34M2 14v44M22 20v30"),
      );
      ctx.restore();
      ctx.fillStyle = "#fff6e2";
      ctx.font = "700 82px 'Fredoka Variable', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PEANUTS", 192, 138, 336);
      ctx.font = "700 32px 'Fredoka Variable', sans-serif";
      ctx.fillText("now with 9", 192, 448);
    },
    true,
  );
  const [NU, NV] = [20, 28];
  const skin = (side: number) => {
    const flat = new THREE.PlaneGeometry(0.34, 0.45, NU, NV);
    const at = flat.getAttribute("position");
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / 0.17;
      const v = at.getY(i) / 0.225;
      // Flat at the ends, where it is pressed together
      const inside = Math.max(0, 1 - (v / 0.84) ** 2);
      const full = Math.sqrt(Math.max(0, 1 - u * u)) ** 0.8 * inside ** 0.55;
      const crease = Math.sin(u * 14 + v * 3) * 0.004 * (1 - inside) * 2;
      at.setXYZ(
        i,
        at.getX(i) * (1 - 0.07 * inside),
        at.getY(i) + (Math.abs(v) > 0.99 ? (i % 2) * 0.012 * Math.sign(v) : 0),
        0.004 + full * 0.085 + crease,
      );
    }
    flat.computeVertexNormals();
    if (side < 0) flat.rotateY(Math.PI);
    return flat;
  };
  const foil = new THREE.MeshStandardMaterial({ map: print, roughness: 0.32 });
  const bag = new THREE.Group();
  bag.add(mesh(skin(1), foil), mesh(skin(-1), foil));
  return bag;
}

/** The inside of the plane, seen from the dashboard looking back at Gary. */
export function buildCockpit() {
  const scene = new THREE.Scene();
  const gary = buildGary({ legs: false });
  gary.root.position.set(-1.08, 0.2, 0);
  const pilot = buildPilot();
  pilot.root.position.set(1.28, 0.12, -0.1);
  const props = buildProps();
  scene.add(gary.root, pilot.root, props.group);

  const wall = vinyl(COLORS.wall, {
    roughness: 0.8,
    side: THREE.DoubleSide,
  });
  const wallDark = vinyl(COLORS.wallDark, { roughness: 0.85 });
  const trim = vinyl(COLORS.trim, { roughness: 0.6 });
  const seat = vinyl(COLORS.seat, { roughness: 0.6 });

  // Side walls with one big window each
  for (const side of [-1, 1]) {
    const shape = new THREE.Shape();
    roundedRect(shape, -2.6, -2.4, 4.5, 1.35, 0.05);
    const hole = new THREE.Path();
    roundedRect(hole, -1.35, -0.85, 2.4, 0.78, 0.35);
    shape.holes.push(hole);
    const panel = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      curveSegments: 14,
    });
    const at = mesh(
      panel,
      wall,
      [side * 2.62 + (side > 0 ? 0 : 0.12), 0, 0],
      [0, -Math.PI / 2, 0],
    );
    scene.add(at);
    const rim = tube(
      [
        [-1.42, -0.55, 0],
        [-1.42, 0.5, 0],
        [-1.1, 0.85, 0],
        [2, 0.85, 0],
        [2.4, 0.4, 0],
        [2.4, -0.5, 0],
        [2.05, -0.92, 0],
        [-1.05, -0.92, 0],
      ],
      0.06,
      true,
    );
    scene.add(mesh(rim, trim, [side * 2.55, 0, 0], [0, -Math.PI / 2, 0]));
    scene.add(mesh(box(0.22, 0.12, 6, 0.05), trim, [side * 2.5, -1.12, 1]));
  }
  const [suitcase, ...door] = buildDoor();
  scene.add(suitcase);
  // Closed behind the pilots, for a flight without friends
  const shut = new THREE.Group();
  shut.add(
    mesh(arch(2.6, 0.95, 1.82, 0.9, 0.2, 7), wall, [0, 0, -2.4]),
    mesh(arch(1.95, -2.4, 1.55, 0.95, 0.9, 0.16), wall, [0, 0, -1.75]),
    mesh(new THREE.PlaneGeometry(5.6, 5), wallDark, [0, 0, -2.3]),
    mesh(box(1.5, 0.06, 2.4, 0.03), trim, [0, 1.795, 0.2]),
    ...door,
  );
  const { cabin, row, pairs } = buildCabin({ wall, wallDark, trim, seat });
  cabin.visible = false;
  scene.add(shut, cabin);
  // Floor, so that the sea does not show between the seats
  scene.add(mesh(box(5.4, 0.1, 4, 0.03), wallDark, [0, -2.3, -0.5]));

  for (const x of [-1.08, 1.28]) {
    scene.add(
      mesh(box(1.72, 2.3, 0.42, 0.2), seat, [x, -1.0, -0.72], [-0.08, 0, 0]),
    );
    scene.add(
      mesh(box(1.15, 0.72, 0.36, 0.17), seat, [x, 0.62, -0.78], [-0.05, 0, 0]),
    );
    // Two posts under the headrest, and a seam round the back
    scene.add(
      mesh(
        join(
          [-1, 1].map((s) =>
            part(pill(0.035, 0.4, 12), "#9aa3b0", [x + s * 0.3, 0.2, -0.78]),
          ),
        ),
        painted({ metalness: 0.6, roughness: 0.3 }),
      ),
      mesh(
        tube(
          [
            [x - 0.66, -1.4, -0.52],
            [x - 0.66, -0.12, -0.5],
            [x - 0.52, 0.02, -0.5],
            [x + 0.52, 0.02, -0.5],
            [x + 0.66, -0.12, -0.5],
            [x + 0.66, -1.4, -0.52],
          ],
          0.018,
        ),
        vinyl(COLORS.seam, { roughness: 0.6 }),
      ),
    );
    for (const s of [-1, 1])
      scene.add(
        mesh(box(0.3, 1.5, 0.5, 0.14), seat, [x + s * 0.8, -1.1, -0.55]),
      );
  }

  // Dashboard, its back towards us
  const dash = vinyl(COLORS.dash, { roughness: 0.6 });
  scene.add(mesh(box(7, 3.6, 0.9, 0.3), dash, [0, -2.95, 1.63], [0.12, 0, 0]));
  scene.add(...buildDashboard());
  const steel = vinyl("#9aa3b0", { metalness: 0.7, roughness: 0.3 });
  const socket = new THREE.Group();
  socket.position.set(-1.08, -1.16, 1.42);
  socket.add(mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 28), steel));
  const coil: [number, number, number][] = Array.from(
    { length: 34 },
    (_, i) => [
      Math.cos(i * 0.75) * 0.085,
      0.06 + i * 0.008,
      Math.sin(i * 0.75) * 0.085,
    ],
  );
  const spring = mesh(tube(coil, 0.016), steel);
  socket.add(spring);
  const column = mesh(
    new THREE.CylinderGeometry(0.075, 0.09, 0.6, 20),
    vinyl(COLORS.dark),
    [-1.08, -1.2, 1.2],
    [0.6, 0, 0],
  );
  scene.add(socket, column);

  // Loose things that fly around when the plane leans
  const cup = mesh(
    join([
      part(
        turned([
          [0, -0.18],
          [0.104, -0.18],
          [0.112, -0.17],
          [0.147, 0.17],
          [0.156, 0.18],
        ]),
        "#fff8ea",
      ),
      // The lid: a rim, a step and a hole to drink from
      part(
        turned([
          [0.15, 0.165],
          [0.165, 0.17],
          [0.166, 0.192],
          [0.152, 0.2],
          [0.142, 0.238],
          [0.132, 0.243],
          [0.12, 0.226],
          [0, 0.224],
        ]),
        "#39424f",
      ),
      part(
        ball(0.02, 12),
        "#161c26",
        [0, 0.229, 0.085],
        [0, 0, 0],
        [1.5, 0.25, 0.7],
      ),
      // A cardboard sleeve, with a heart from the airport café
      part(
        turned([
          [0.121, -0.105],
          [0.13, -0.1],
          [0.147, 0.075],
          [0.138, 0.08],
        ]),
        "#c1915a",
      ),
      part(
        sculpt(
          both((s) => [
            {
              from: [0, -0.045, 0.132],
              to: [s * 0.022, 0.0, 0.137],
              r: 0.013,
              end: 0.022,
              blend: 0.008,
            },
          ]),
          0.007,
        ),
        "#e5533f",
      ),
    ]),
    painted({ roughness: 0.6 }),
  );
  const bag = buildPacket();
  const nut = sculpt(
    limb(
      [
        [-0.045, 0, 0, 0.042],
        [0, 0.004, 0, 0.026],
        [0.043, 0, 0, 0.037],
      ],
      0.03,
    ),
    0.012,
  );
  const shell = vinyl("#dfa85a", { roughness: 0.8 });
  const nuts = Array.from({ length: 7 }, (_, i) => {
    const one = new THREE.Group();
    one.add(mesh(nut, shell, [0, 0, 0], [0.4 * i, i * 1.9, 0]));
    return one;
  });
  const loose = [cup, bag, ...nuts].map((object, i) => {
    scene.add(object);
    return {
      object,
      home: new THREE.Vector3(
        0.1 + (i > 1 ? 0.35 + (i % 4) * 0.09 : i * 0.42),
        i > 1 ? -1.08 : -0.94,
        i > 1 ? 1.75 + (i % 3) * 0.08 : 1.75,
      ),
      phase: i * 1.7,
    };
  });

  // The hole that the captain leaves in the roof
  const hole = new THREE.Group();
  hole.position.set(1.28, 1.46, -0.1);
  const edge = new THREE.Shape();
  const inner = new THREE.Path();
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = i % 2 ? 0.52 : 0.66;
    const at = [Math.cos(a) * r, Math.sin(a) * r * 0.4] as const;
    if (i) inner.lineTo(...at);
    else inner.moveTo(...at);
  }
  edge.absellipse(0, 0, 0.8, 0.34, 0, Math.PI * 2, false, 0);
  hole.add(
    new THREE.Mesh(
      new THREE.CircleGeometry(0.72, 32).scale(1, 0.42, 1),
      new THREE.MeshBasicMaterial({ color: "#bfe6fa" }),
    ),
  );
  edge.holes.push(inner);
  hole.add(
    mesh(
      new THREE.ExtrudeGeometry(edge, { depth: 0.05, bevelEnabled: false }),
      vinyl(COLORS.dark),
      [0, 0, 0.02],
    ),
  );
  hole.visible = false;
  scene.add(hole);

  // Light
  const daylight = new THREE.HemisphereLight("#fffaf2", "#ffaecb", 1.25);
  scene.add(daylight);
  // A small warm lamp on the ceiling, for the night
  const lamp = new THREE.PointLight("#ffb765", 0, 9, 1.4);
  lamp.position.set(0.1, 1.5, 1.5);
  scene.add(lamp);
  const sun = new THREE.DirectionalLight("#fff4e0", 2.5);
  sun.position.set(-2.6, 3.4, 6.5);
  sun.target.position.set(0, -0.4, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, {
    left: -4,
    right: 4,
    top: 3,
    bottom: -3.4,
    near: 1,
    far: 14,
  });
  const rim = new THREE.DirectionalLight("#bfe3ff", 1.1);
  rim.position.set(4, 2, -1.2);
  scene.add(sun, sun.target, rim);

  // Smoke and sparks out of the dashboard, while something is broken
  const smokeMaterial = new THREE.MeshLambertMaterial({
    color: "#8b929c",
  });
  const smoke = Array.from({ length: 12 }, () => {
    const puff = new THREE.Mesh(ball(0.16, 12), smokeMaterial);
    scene.add(puff);
    return puff;
  });
  const sparkMaterial = new THREE.MeshBasicMaterial({ color: "#ffd95c" });
  const sparks = Array.from({ length: 26 }, () => {
    const spark = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.03, 0.03),
      sparkMaterial,
    );
    spark.visible = false;
    scene.add(spark);
    return { spark, speed: new THREE.Vector3(), left: 0 };
  });
  const BROKEN = new THREE.Vector3(0.05, -1.05, 1.7);
  /** Throws sparks: a few by itself, many when Gary does something wrong. */
  const spray = (count: number) => {
    for (const item of sparks) {
      if (item.left > 0 || count-- <= 0) continue;
      item.left = 0.4 + Math.random() * 0.5;
      item.spark.position.copy(BROKEN);
      item.speed.set(
        (Math.random() - 0.5) * 3.4,
        1.6 + Math.random() * 2.4,
        (Math.random() - 0.7) * 1.6,
      );
    }
  };

  let clock = 0;
  let flight = 0;
  let fall = 0;
  let mess = 0;
  let burning = 0;
  let nextSpark = 0;
  let flicker = 1;
  const update = (
    dt: number,
    mood: Mood,
    captain: PilotMood,
    scenery: {
      look: Sky;
      flash: number;
      broken: boolean;
      trouble: Parameters<typeof props.update>[1];
      /** 1 right after a hiccup or a scare. */
      jump: number;
    },
  ) => {
    clock += dt;
    gary.update(dt, mood);
    gary.root.position.y = 0.2 + scenery.jump * 0.22;
    pilot.update(dt, captain);
    props.update(dt, scenery.trouble);
    // Out through the roof, and back down with a bump
    const gone = captain.state === "gone";
    if (gone) {
      flight = Math.max(flight, 0.001) * (1 + dt * 9) + dt * 1.5;
      fall = 0;
    } else if (flight > 0) {
      fall += 14 * dt;
      flight = Math.max(0, Math.min(flight, 5) - fall * dt);
    }
    pilot.root.position.y = 0.12 + Math.min(flight, 6);
    pilot.root.rotation.y = flight > 0 ? flight * 1.4 : 0;
    pilot.root.visible = flight < 5.5;
    hole.visible = gone || flight > 0;

    const { look, flash, broken } = scenery;
    burning = damp(burning, broken ? 1 : 0, broken ? 4 : 1.5, dt);
    if (broken && (nextSpark -= dt) < 0) {
      nextSpark = 0.35 + Math.random() * 0.8;
      spray(4);
      flicker = 0.55;
    }
    flicker = damp(flicker, 1, 9, dt);
    const dim = props.dim();
    daylight.intensity = 1.25 * look.inside * flicker * dim + flash * 1.1;
    sun.intensity = 2.5 * look.inside * look.sun * flicker * dim + flash * 2;
    rim.intensity = 1.1 * Math.max(0.35, look.inside) * dim + flash * 2;
    lamp.intensity = look.lamp * 9 * flicker;
    smoke.forEach((puff, i) => {
      const t = (clock * 0.42 + i / smoke.length) % 1;
      puff.visible = burning > 0.03;
      puff.position.set(
        BROKEN.x + Math.sin(i * 2.1 + clock) * 0.14 * (0.4 + t),
        BROKEN.y + t * 2.5,
        BROKEN.z - t * 0.5,
      );
      puff.scale.setScalar(burning * Math.sin(t * Math.PI) * (0.7 + t * 1.6));
    });
    for (const item of sparks) {
      item.left -= dt;
      item.spark.visible = item.left > 0;
      item.speed.y -= 8 * dt;
      item.spark.position.addScaledVector(item.speed, dt);
      item.spark.rotation.x += dt * 9;
    }
    const out = mood.hands === "yoke_out";
    column.visible = !out;
    socket.visible = out;
    spring.scale.y = 1 + Math.sin(clock * 9) * 0.12;
    const wild =
      mood.helium || Math.abs(mood.bank) > 30 || Math.abs(mood.pitch) > 0.72
        ? 1
        : 0;
    mess = damp(mess, wild, wild ? 2.2 : 1.6, dt);
    for (const { object, home, phase } of loose) {
      object.position.set(
        home.x +
          mess * (Math.sin(clock * 0.9 + phase) * 0.4 - mood.bank * 0.006),
        home.y + mess * (1.75 + Math.sin(clock * 1.3 + phase * 2) * 0.35),
        home.z - mess * 0.6,
      );
      object.rotation.set(
        mess * clock * (0.6 + (phase % 1)),
        0,
        mess * Math.sin(clock + phase) * 1.4,
      );
    }
  };
  /** Opens the back of the plane for friends. */
  const open = (friends: boolean, tall: boolean) => {
    if (cabin.visible !== friends) {
      cabin.visible = friends;
      shut.visible = !friends;
      hole.position.y = friends ? 4.1 : 1.46;
      sun.shadow.camera.top = friends ? 5 : 3;
      sun.shadow.camera.updateProjectionMatrix();
    }
    row.visible = !tall;
    pairs.visible = tall;
  };
  return { scene, update, spray, open };
}
