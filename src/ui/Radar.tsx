import { useImperativeHandle, useRef, type Ref } from "react";
import {
  course,
  HAZARDS,
  type ChaserKey,
  type HazardKind,
  type Spot,
  type Way,
} from "../game/hazards.ts";
import { MOUNTAIN, RUNWAY, turnRate, type Plane } from "../game/plane.ts";
import type { Cell, Find, FindKind } from "../game/situations.ts";

type Blip = Spot & { age: number; passed: boolean; way?: Way | null };
export type RadarHandle = {
  /** `wind` pushes sideways, `blind` shows nothing but noise. */
  draw: (
    plane: Plane,
    wind: number,
    blind: boolean,
    things: {
      finds: Find[];
      cells: Cell[];
      hazards: Blip[];
      chaser: { key: ChaserKey; near: number } | null;
    },
  ) => void;
};

const W = 168;
const H = 200;
const PAPER = "#ffffff";
const HOT = "#ff4d8d";
const GREEN = "#8fd694";

const STAR = new Path2D(
  "M0-7 2-2.400 7-1.900 3.300 1.400 4.300 6.300 0 3.800-4.300 6.300-3.300 1.400-7-1.900-2-2.400Z",
);
const CAN = new Path2D("M-5-3-2-6H1L2-4H5V6H-5Z");
const BOX = new Path2D("M-5.500-4H5.500V6H-5.500Z");
const RIBBON = new Path2D("M-1.200-4H1.200V6H-1.200ZM-4-7.500 0-4 4-7.500Z");
function drawFind(ctx: CanvasRenderingContext2D, kind: FindKind) {
  if (kind === "star") {
    ctx.fillStyle = "#ffcf3f";
    ctx.fill(STAR);
  } else if (kind === "fuel") {
    ctx.fillStyle = "#ff6fa6";
    ctx.fill(CAN);
  } else if (kind === "gift") {
    ctx.fillStyle = "#b79bf0";
    ctx.fill(BOX);
    ctx.fillStyle = "#ffcf3f";
    ctx.fill(RIBBON);
  } else {
    ctx.fillStyle = "#6fd183";
    ctx.beginPath();
    for (const [x, y] of [
      [-2.6, -2.6],
      [2.6, -2.6],
      [-2.6, 2.6],
      [2.6, 2.6],
    ]) {
      ctx.moveTo(x + 3.2, y);
      ctx.arc(x, y, 3.2, 0, 7);
    }
    ctx.fill();
  }
}

/** What is in the way, seen from above, about 20 pixels wide. */
const SHAPES: Record<HazardKind, [Path2D, string][]> = {
  jet: [
    [
      new Path2D(
        "M0 11 2 6V2L11-2V-4.500L2-3V-7L5-9.500V-11L0-10-5-11V-9.500L-2-7V-3L-11-4.500V-2L-2 2V6Z",
      ),
      "#2f86f6",
    ],
  ],
  flock: [
    [
      new Path2D(
        "M0 7-3 3 0 4.500 3 3ZM-7 2-10-2-7-.500-4-2ZM7 2 4-2 7-.500 10-2ZM-14-3-17-7-14-5.500-11-7ZM14-3 11-7 14-5.500 17-7Z",
      ),
      "#ffffff",
    ],
  ],
  peak: [
    [new Path2D("M-12 9-3-10 1-5 4-8 12 9Z"), "#a9795a"],
    [
      new Path2D("M-5.500-4-3-10 1-5 4-8 6.500-2 3-3.500 0-1-3-3.500Z"),
      "#ffffff",
    ],
  ],
  balloon: [
    [
      new Path2D("M-8-3A8 8 0 0 1 8-3C8 2 3 5 2.500 7H-2.500C-3 5-8 2-8-3Z"),
      "#ff8a1f",
    ],
    [
      new Path2D("M-2.500-11C-5-6-4 2-1.500 7H1.500C4 2 5-6 2.500-11Z"),
      "#ffd23f",
    ],
    [new Path2D("M-2.500 8.500H2.500V12H-2.500Z"), "#a9795a"],
  ],
  blimp: [
    [new Path2D("M-13-5-9-3V3L-13 5Z"), "#8a5cf0"],
    [new Path2D("M-11 0C-8-7 9-7 13 0 9 7-8 7-11 0Z"), "#b79bf0"],
  ],
  whale: [
    [
      new Path2D(
        "M0 11C-3 8-3 3-1.500-1-5-2-10-3-11-9-7-8-2-8 0-5 2-8 7-8 11-9 10-3 5-2 1.500-1 3 3 3 8 0 11Z",
      ),
      "#63b8ff",
    ],
  ],
};
/** Who is behind the plane. */
const HUNTERS: Record<ChaserKey, [Path2D, string]> = {
  shark: [new Path2D("M-9 7C-6 0-2-7 6-9 3-3 5 2 9 7Z"), "#9fc4ff"],
  kraken: [
    new Path2D("M-7 0A7 8 0 0 1 7 0L10 8 5 5 3 10 0 5-3 10-5 5-10 8Z"),
    "#ff8a1f",
  ],
  space: [
    new Path2D(
      "M-5-1A5 6 0 0 1 5-1C10 0 12 2 12 3 8 7-8 7-12 3-12 2-10 0-5-1Z",
    ),
    "#8ddb3c",
  ],
  cloud: [
    new Path2D(
      "M-7 6A5 5 0 0 1-8-3 6 6 0 0 1 2-7 5 5 0 0 1 9-2 4.500 4.500 0 0 1 8 6Z",
    ),
    "#cfd6ea",
  ],
};
const paint = (
  ctx: CanvasRenderingContext2D,
  [path, color]: [Path2D, string],
) => {
  ctx.lineWidth = 3.4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#23298c";
  ctx.stroke(path);
  ctx.fillStyle = color;
  ctx.fill(path);
};

/** Grows a little too big, then settles. */
const pop = (age: number) => {
  const t = Math.min(1, age / 0.45) - 1;
  return Math.max(0, 1 + 2.7 * t * t * t + 1.7 * t * t);
};
/** A ring that runs outwards, so that new things are seen. */
function ping(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  age: number,
) {
  if (age > 1.4) return;
  const t = (age % 0.7) / 0.7;
  ctx.strokeStyle = PAPER;
  ctx.globalAlpha = 1 - t;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, 8 + t * 16, 0, 7);
  ctx.stroke();
  ctx.globalAlpha = 1;
}
/** Two small arrows that run towards the place to be. */
function thatWay(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
) {
  const step = (performance.now() / 700) % 1;
  ctx.strokeStyle = "#ffd23f";
  ctx.lineWidth = 3;
  ctx.lineCap = ctx.lineJoin = "round";
  for (const i of [0, 1]) {
    const far = (i + step) * 7;
    ctx.globalAlpha = Math.sin(((i + step) / 2) * Math.PI);
    const [cx, cy] = [x + dx * far, y + dy * far];
    ctx.beginPath();
    ctx.moveTo(cx - dx * 4 - dy * 5, cy - dy * 4 - dx * 5);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx - dx * 4 + dy * 5, cy - dy * 4 + dx * 5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
/** How the foot of the mountain runs from left to right, in pixels. */
const FOOT = [2, -4, 1, 5, -2, 3, -5, 0, 4, -3, 2, -1];

/** The controller's own view: the runway on top, the plane coming up to it. */
export function Radar({ ref }: { ref: Ref<RadarHandle> }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const words = useRef<HTMLParagraphElement>(null);
  const view = useRef({ range: 9000, side: 700 });

  useImperativeHandle(ref, () => ({
    draw(plane, wind, blind, { finds, cells, hazards, chaser }) {
      const element = canvas.current;
      if (!element) return;
      const ratio = Math.min(devicePixelRatio, 2);
      if (element.width !== W * ratio) {
        element.width = W * ratio;
        element.height = H * ratio;
      }
      const ctx = element.getContext("2d")!;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (blind) {
        for (let y = 0; y < H; y += 5)
          for (let x = 0; x < W; x += 6) {
            ctx.fillStyle = `rgba(251,241,220,${Math.random() ** 3 * 0.8})`;
            ctx.fillRect(x, y, 6, 3);
          }
        if (words.current) words.current.textContent = "No signal";
        return;
      }

      const zoom = view.current;
      zoom.range += (Math.max(2600, plane.z + 900) - zoom.range) * 0.06;
      const side = Math.max(170, Math.abs(plane.x) * 1.7, zoom.range * 0.075);
      zoom.side += (side - zoom.side) * 0.06;
      const middle = (W - 26) / 2;
      const px = (x: number) => middle + (x / zoom.side) * (middle - 8);
      // The runway stays at the top until the plane is about to pass it.
      const from = Math.min(0, plane.z - zoom.range * 0.25);
      const py = (z: number) => 34 + ((z - from) / zoom.range) * (H - 44);

      // Way in
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = "rgba(251,241,220,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px(0), py(0));
      ctx.lineTo(px(0), H);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(251,241,220,0.4)";
      for (let mile = 1; mile < 6; mile++)
        ctx.fillRect(px(0) - 9, py(mile * 1609) - 1, 18, 2);

      // Runway
      const half = Math.max(5, px(RUNWAY.halfWidth) - px(0));
      const top = Math.max(-40, py(-RUNWAY.length));
      ctx.fillStyle = PAPER;
      ctx.fillRect(px(0) - half, top, half * 2, py(0) - top);
      ctx.fillStyle = "#23298c";
      for (let y = py(0) - 9; y > Math.max(0, top); y -= 11)
        ctx.fillRect(px(0) - 1, y, 2, 6);

      // The mountain behind it
      const foot = py(MOUNTAIN);
      if (foot > -4) {
        ctx.fillStyle = "#a9795a";
        ctx.beginPath();
        ctx.moveTo(-4, -4);
        for (const [i, bump] of FOOT.entries())
          ctx.lineTo((i / (FOOT.length - 1)) * (W - 26), foot + bump);
        ctx.lineTo(W - 22, -4);
        ctx.fill();
        ctx.fillStyle = PAPER;
        for (let x = 16; x < W - 30; x += 34) {
          ctx.beginPath();
          ctx.moveTo(x - 9, foot - 9);
          ctx.lineTo(x, foot - 24);
          ctx.lineTo(x + 9, foot - 9);
          ctx.fill();
        }
      }

      // Small storms to stay out of, and things to catch
      const spin = performance.now() / 500;
      for (const cell of cells) {
        const [x, y] = [px(cell.x), py(cell.z)];
        if (y > H + 30 || y < 0) continue;
        const size = pop(cell.age);
        const wide = (px(cell.radius) - px(0)) * size;
        const tall = Math.max(9, py(cell.radius) - py(0)) * size;
        ctx.fillStyle = "rgba(255,77,141,0.3)";
        ctx.beginPath();
        ctx.ellipse(x, y, wide, tall, 0, 0, 7);
        ctx.fill();
        ctx.strokeStyle = "#ff8fbd";
        ctx.lineWidth = 2;
        for (const start of [spin, spin + Math.PI]) {
          ctx.beginPath();
          ctx.ellipse(x, y, wide * 0.6, tall * 0.6, 0, start, start + 2);
          ctx.stroke();
        }
        ping(ctx, x, y, cell.age);
      }
      for (const hazard of hazards) {
        const [x, y] = [px(hazard.x), py(hazard.z)];
        if (hazard.passed || y > H + 20 || y < -20) continue;
        const size = pop(hazard.age);
        // As wide as it really is, so that the way around it can be seen
        const wide = Math.max(9, px(HAZARDS[hazard.kind].wide) - px(0)) * size;
        const beat = 0.24 + Math.sin(performance.now() / 130) * 0.1;
        ctx.fillStyle = HOT;
        ctx.globalAlpha = beat;
        ctx.beginPath();
        ctx.roundRect(x - wide, y - 12, wide * 2, 24, 12);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = HOT;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(size, size);
        for (const shape of SHAPES[hazard.kind]) paint(ctx, shape);
        ctx.restore();
        ping(ctx, x, y, hazard.age);
      }
      for (const find of finds) {
        const y = py(find.z);
        // Behind the plane it is too late
        if (find.taken || y > H || find.z > plane.z + 90) continue;
        ctx.save();
        ctx.translate(px(find.x), y);
        const size = 1.1 * pop(find.age);
        ctx.scale(size, size);
        drawFind(ctx, find.kind);
        ctx.restore();
        ping(ctx, px(find.x), y, find.age);
      }

      // Where the plane is about to go
      const ghost = { x: plane.x, z: plane.z, heading: plane.heading };
      ctx.strokeStyle = HOT;
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px(ghost.x), py(ghost.z));
      const seconds = Math.min(16, zoom.range / 260);
      let ahead = { x: 0, y: 0 };
      for (let i = 0; i < 24; i++) {
        const dt = seconds / 24;
        ghost.heading += turnRate(plane) * dt;
        ghost.x += (Math.sin(ghost.heading) * plane.speed * 0.514 + wind) * dt;
        ghost.z -= Math.cos(ghost.heading) * plane.speed * 0.514 * dt;
        ctx.lineTo(px(ghost.x), py(ghost.z));
        if (!i) ahead = { x: px(ghost.x), y: py(ghost.z) };
      }
      ctx.globalAlpha = 0.6;
      ctx.stroke();
      ctx.globalAlpha = 1;

      if (chaser) {
        ctx.save();
        const far = 17 + (1 - Math.min(1, chaser.near)) * 26;
        ctx.translate(
          px(plane.x) + Math.sin(performance.now() / 160) * 2,
          Math.min(H - 8, py(plane.z) + far),
        );
        paint(ctx, HUNTERS[chaser.key]);
        ctx.restore();
      }

      // Plane
      ctx.save();
      ctx.translate(px(plane.x), py(plane.z));
      ctx.rotate(Math.atan2(ahead.x - px(plane.x), py(plane.z) - ahead.y));
      ctx.fillStyle = HOT;
      ctx.strokeStyle = "#23298c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 8);
      ctx.lineTo(0, 4);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();

      // Height: the mark should sit on the line in the middle
      const goal = course(plane, wind, hazards);
      const ideal = goal.altitude;
      const off = plane.altitude - ideal;
      const room = Math.max(110, ideal * 0.4);
      const place = Math.max(-1, Math.min(1, off / room));
      ctx.fillStyle = "rgba(251,241,220,0.2)";
      ctx.beginPath();
      ctx.roundRect(W - 18, 12, 10, H - 24, 5);
      ctx.fill();
      ctx.fillStyle = PAPER;
      ctx.fillRect(W - 23, H / 2 - 1.5, 20, 3);
      const good = Math.abs(place) < 0.45;
      ctx.fillStyle = good ? GREEN : HOT;
      ctx.beginPath();
      ctx.arc(W - 13, H / 2 - place * (H / 2 - 20), 7, 0, 7);
      ctx.fill();
      if (!good)
        thatWay(
          ctx,
          W - 13,
          H / 2 - place * (H / 2 - 20) + Math.sign(place) * 13,
          0,
          Math.sign(place),
        );
      const turn = goal.heading - plane.heading;
      if (Math.abs(turn) > 0.09 && plane.z > 0)
        thatWay(
          ctx,
          px(plane.x) + Math.sign(turn) * 17,
          py(plane.z),
          Math.sign(turn),
          0,
        );
      if (words.current)
        words.current.textContent = plane.z < -900 ? "Mountain!" : "";
    },
  }));

  return (
    <section
      aria-label="Radar"
      className="flex w-fit flex-col items-center rounded-3xl bg-ink p-2 text-paper"
    >
      <canvas ref={canvas} className="aspect-[168/200] w-26 big:w-42" />
      <p
        ref={words}
        className="pb-1 text-sm leading-tight font-bold empty:hidden big:text-lg"
      />
    </section>
  );
}
