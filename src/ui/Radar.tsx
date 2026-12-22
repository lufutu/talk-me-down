import { useImperativeHandle, useRef, type Ref } from "react";
import { idealAltitude, idealHeading } from "../game/coach.ts";
import { MOUNTAIN, RUNWAY, turnRate, type Plane } from "../game/plane.ts";
import type { Cell, Find, FindKind } from "../game/situations.ts";

export type RadarHandle = {
  /** `wind` pushes sideways, `blind` shows nothing but noise. */
  draw: (
    plane: Plane,
    wind: number,
    blind: boolean,
    things: { finds: Find[]; cells: Cell[] },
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
    draw(plane, wind, blind, { finds, cells }) {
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
      const ideal = idealAltitude(plane.z);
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
      const turn = idealHeading(plane, wind) - plane.heading;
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
