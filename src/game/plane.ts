import type { Amount, FlyAction } from "../voice/commands.ts";

/** The runway starts at z = 0 and runs towards -z. Everything is at sea level. */
export const RUNWAY = { halfWidth: 45, length: 2400 };
export const ISLAND = { halfWidth: 480, near: 750, far: -3200 };
/** Where the mountain behind the airport begins. It is higher than any plane. */
export const MOUNTAIN = -3050;

export type Plane = {
  x: number; // metres right of the runway line
  z: number; // metres before the runway
  altitude: number; // feet
  speed: number; // knots
  heading: number; // radians, clockwise, 0 is straight at the runway
  roll: number; // degrees, right wing down is positive
  pitch: number; // degrees, nose up is positive
  /** What Gary is holding the controls at. The plane moves towards it. */
  target: { roll: number; pitch: number; speed: number };
};

/** Degrees, degrees and knots that one order asks for. */
const STEP: Record<Amount, { roll: number; pitch: number; speed: number }> = {
  gentle: { roll: 11, pitch: 3.5, speed: 10 },
  normal: { roll: 24, pitch: 7, speed: 25 },
  hard: { roll: 42, pitch: 13, speed: 45 },
};
const RAD = Math.PI / 180;
const clamp = (value: number, low: number, high: number) =>
  Math.max(low, Math.min(high, value));

export function newPlane(random: () => number): Plane {
  const side = random() < 0.5 ? -1 : 1;
  return {
    x: side * (260 + random() * 240),
    z: 7600,
    altitude: 1700,
    speed: 140,
    heading: side * (0.08 + random() * 0.08),
    roll: side * 5,
    pitch: 0,
    target: { roll: side * 5, pitch: 0, speed: 140 },
  };
}

/**
 * A turn or a climb goes on until another order ends it. Asking for the same
 * thing again gives more of it. The nose moves from where it is now.
 */
export function steer({ target }: Plane, action: FlyAction, amount: Amount) {
  const by = STEP[amount];
  const push = (now: number, change: number, most: number) =>
    clamp(now * change > 0 ? now + change : change, -most, most);
  switch (action) {
    case "stop":
    case "level":
      target.roll = 0;
      target.pitch = 0;
      break;
    case "straight":
      target.roll = 0;
      break;
    case "left":
      target.roll = push(target.roll, -by.roll, 55);
      break;
    case "right":
      target.roll = push(target.roll, by.roll, 55);
      break;
    case "up":
      target.pitch = clamp(target.pitch + by.pitch, -18, 18);
      break;
    case "down":
      target.pitch = clamp(target.pitch - by.pitch, -18, 18);
      break;
    case "faster":
      target.speed = Math.min(200, target.speed + by.speed);
      break;
    case "slower":
      target.speed = Math.max(90, target.speed - by.speed);
      break;
  }
}

/** How high the plane should be right now to reach the start of the runway. */
export const idealAltitude = (z: number) => Math.max(0, (z + 350) * 0.2007);
export const turnRate = (plane: Plane) => Math.tan(plane.roll * RAD) * 0.15;
/** Feet per second, positive when going down. */
export const sinkRate = (plane: Plane) =>
  -Math.sin(plane.pitch * RAD) * plane.speed * 1.688;

/** Moves towards a goal: quick when far away, soft at the end. */
const approach = (now: number, goal: number, most: number, dt: number) =>
  now + clamp((goal - now) * 2.2, -most, most) * dt;

/** `grip` below 1 makes the plane slow to follow, like ice on the wings. */
export function step(plane: Plane, dt: number, grip = 1) {
  const { target } = plane;
  plane.roll = approach(plane.roll, target.roll, 20, dt * grip);
  plane.pitch = approach(plane.pitch, target.pitch, 6, dt * grip);
  plane.speed = approach(plane.speed, target.speed, 4, dt);
  plane.heading += turnRate(plane) * dt;

  plane.altitude = Math.min(5000, plane.altitude - sinkRate(plane) * dt);
  const metres = plane.speed * 0.514 * Math.cos(plane.pitch * RAD) * dt;
  plane.x += Math.sin(plane.heading) * metres;
  plane.z -= Math.cos(plane.heading) * metres;
}
