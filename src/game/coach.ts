import type { Game } from "./game.ts";
import { course, eta, nextUp, onCourse, zoneOf } from "./hazards.ts";
import type { Spot, Way } from "./hazards.ts";
import { turnRate, type Plane } from "./plane.ts";
import { repairOrder } from "./repairs.ts";
import { SITUATIONS } from "./situations.ts";

/** What a real pilot does with the controls. He sees what is in the way, too. */
export function flyWell(
  plane: Plane,
  wind: number,
  spots: readonly (Spot & { way: Way | null })[] = [],
) {
  const limit = (value: number, low: number, high: number) =>
    Math.max(low, Math.min(high, value));
  const { heading, altitude, way } = course(plane, wind, spots);
  const off = heading - plane.heading - turnRate(plane) * 1.5;
  const high = plane.altitude - altitude;
  plane.target = {
    roll: limit(off * 140, -26, 26),
    pitch: limit(-3.4 - high * 0.025, -9, way ? 9 : 4),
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
  const { plane, panic, hands, hiding, repair, situation } = game;
  if (hiding > 0) return kindness(game);
  if (hands === "yoke_out") return "Put it back";
  if (hands === "off") return "Hold the wheel";
  if (game.pilot.state === "awake") return null;
  // First the thing that is about to hit the plane, then the rest.
  const spot = nextUp(plane, game.hazards);
  const soon =
    (spot && eta(plane, spot) < 11 && onCourse(plane, game.wind, spot)) ||
    (game.chaser && zoneOf(plane));
  const steering = soon ? steer(game) : null;
  if (steering) return steering;
  if (repair) return repairOrder(repair);
  if (situation) {
    const { choices } = SITUATIONS[situation.key];
    return choices[Math.floor(plane.z) % choices.length].say;
  }
  if (game.hiccups) return "Boo!";
  if (panic > 68) return kindness(game);
  return steer(game);
}

function steer({ plane, wind, hazards, gearDown }: Game): string | null {
  const { target, z, roll, heading, altitude } = plane;
  const goal = course(plane, wind, hazards);
  const zone = zoneOf(plane);
  const high = altitude - goal.altitude;
  const landing = altitude < 110 && z < 900;
  if (landing && target.pitch < -5) return "Pull up gently";
  // Past the start of the runway, and the mountain is coming
  if (z < -300 && altitude > 150 && target.pitch > -6) return "Push down";
  if (z < -300 && target.pitch > -2) return "Push down gently";
  if (zone === "low" && target.pitch < 4) return "Pull up";
  if (zone === "high" && target.pitch > -6) return "Push down";
  if (goal.way === "over" && high < -30 && target.pitch < 5) return "Pull up";
  if (goal.way === "under" && high > 30 && target.pitch > -6)
    return "Push down";

  // Look ahead a little: a spoken order takes a second or two to land.
  const off = goal.heading - (heading + turnRate(plane) * 2.4);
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
