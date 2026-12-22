import type { Game } from "./game.ts";
import { turnRate, type Plane } from "./plane.ts";
import { repairOrder } from "./repairs.ts";
import { SITUATIONS } from "./situations.ts";

/** How high the plane should be right now to reach the start of the runway. */
export const idealAltitude = (z: number) => Math.max(0, (z + 350) * 0.2007);

/** The heading that brings the plane back to the runway line. */
export const idealHeading = ({ x, speed }: Plane, wind: number) =>
  Math.max(-0.45, Math.min(0.45, -x / 1100)) - wind / (speed * 0.514);

/** What a real pilot does with the controls. */
export function flyWell(plane: Plane, wind: number) {
  const limit = (value: number, low: number, high: number) =>
    Math.max(low, Math.min(high, value));
  const off = idealHeading(plane, wind) - plane.heading - turnRate(plane) * 1.5;
  const high = plane.altitude - idealAltitude(plane.z);
  plane.target = {
    roll: limit(off * 140, -26, 26),
    pitch: limit(-3.4 - high * 0.025, -9, 4),
    speed: plane.z < 6500 ? 115 : plane.target.speed,
  };
}

const OPPOSITE: [RegExp, string][] = [
  [/left/, "right"],
  [/right/, "left"],
  [/Pull up/, "Push down"],
  [/Push down/, "Pull up"],
];

/** What to say to Gary next, or null for nothing. */
export function nextOrder(game: Game): string | null {
  const order = bestOrder(game);
  if (game.mode !== "opposite" || !order) return order;
  const swap = OPPOSITE.find(([word]) => word.test(order));
  return swap ? order.replace(...swap) : order;
}

/** Kind things to say, and the words in them that Gary remembers. */
const KIND: [string, string][] = [
  ["You're doing great", "great"],
  ["Good job", "good"],
  ["Well done", "well done"],
  ["You've got this", "got this"],
  ["That was perfect", "perfect"],
  ["Take a deep breath", "deep breath"],
  ["Nice flying", "nice"],
  ["You're amazing", "amazing"],
  ["You'll be fine", "be fine"],
  ["Excellent", "excellent"],
  ["Brilliant", "brilliant"],
  ["You're awesome", "awesome"],
];
/** Something kind that Gary has not heard yet. */
export const kindness = (game: Game) =>
  (KIND.find(([, words]) => !game.heard(words)) ?? KIND[0])[0];

/** The order an experienced controller would give next, or null for none. */
function bestOrder(game: Game): string | null {
  const { plane, panic, hands, hiding, gearDown, repair, situation } = game;
  const { target, z, roll, heading, altitude } = plane;
  if (hiding > 0) return kindness(game);
  if (hands === "yoke_out") return "Put it back";
  if (hands === "off") return "Hold the wheel";
  if (game.pilot.state === "awake") return null;
  if (repair) return repairOrder(repair);
  if (situation) {
    const { choices } = SITUATIONS[situation.key];
    return choices[Math.floor(z) % choices.length].say;
  }
  if (game.hiccups) return "Boo!";
  if (panic > 68) return kindness(game);

  const high = altitude - idealAltitude(z);
  const landing = altitude < 110 && z < 900;
  if (landing && target.pitch < -5) return "Pull up gently";
  // Past the start of the runway, and the mountain is coming
  if (z < -300 && altitude > 150 && target.pitch > -6) return "Push down";
  if (z < -300 && target.pitch > -2) return "Push down gently";

  // Look ahead a little: a spoken order takes a second or two to land.
  const off =
    idealHeading(plane, game.wind) - (heading + turnRate(plane) * 2.4);
  const turning = Math.abs(target.roll) > 2;
  if (turning && (roll * off < 0.02 * Math.abs(roll) || landing))
    return "Straighten out";
  if (!turning && !landing && Math.abs(off) > (z < 3000 ? 0.035 : 0.06))
    return `Turn ${off > 0 ? "right" : "left"}${Math.abs(off) < 0.22 ? " gently" : ""}`;

  if (!landing) {
    if (high > 170 && target.pitch > -6) return "Push down";
    if (high > 10 && target.pitch > -2) return "Push down gently";
    if (high < -120 && target.pitch < -1) return "Level off";
    if (high < 40 && target.pitch < -5) return "Pull up gently";
  }
  if (z < 3200 && !gearDown) return "Wheels down";
  if (z < 6500 && target.speed > 120) return "Slow down";
  return null;
}
