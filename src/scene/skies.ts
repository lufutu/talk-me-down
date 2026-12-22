import * as THREE from "three";
import type { Weather } from "../game/modes.ts";

/** How each weather looks, outside and in the cockpit. */
type Look = {
  horizon: string;
  top: string;
  cloud: string;
  sea: string;
  fogNear: number;
  fogFar: number;
  /** Sun and sky light outside, as a share of a sunny day. */
  sun: number;
  sky: number;
  /** Light in the cockpit, as a share of a sunny day. */
  inside: number;
  lamp: number;
  stars: number;
  rain: number;
  snow: number;
  fish: number;
  rainbow: number;
};

export const LOOKS: Record<Weather, Look> = {
  clear: {
    horizon: "#cfeaf5",
    top: "#3f9fe0",
    cloud: "#ffffff",
    sea: "#ffffff",
    fogNear: 2500,
    fogFar: 15000,
    sun: 1,
    sky: 1,
    inside: 1,
    lamp: 0,
    stars: 0,
    rain: 0,
    snow: 0,
    fish: 0,
    rainbow: 0,
  },
  storm: {
    horizon: "#8496a6",
    top: "#33404f",
    cloud: "#76818f",
    sea: "#6f8798",
    fogNear: 500,
    fogFar: 6500,
    sun: 0.3,
    sky: 0.62,
    inside: 0.66,
    lamp: 0.5,
    stars: 0,
    rain: 1,
    snow: 0,
    fish: 0,
    rainbow: 0,
  },
  fog: {
    horizon: "#e3e7e6",
    top: "#cfd8da",
    cloud: "#ffffff",
    sea: "#cfdcdd",
    fogNear: 10,
    fogFar: 620,
    sun: 0.45,
    sky: 1.05,
    inside: 0.86,
    lamp: 0,
    stars: 0,
    rain: 0,
    snow: 0,
    fish: 0,
    rainbow: 0,
  },
  wind: {
    horizon: "#f3dcb4",
    top: "#5aa3c9",
    cloud: "#fff6e6",
    sea: "#d3ecec",
    fogNear: 1800,
    fogFar: 12000,
    sun: 1.05,
    sky: 0.9,
    inside: 0.98,
    lamp: 0,
    stars: 0,
    rain: 0,
    snow: 0,
    fish: 0,
    rainbow: 0,
  },
  snow: {
    horizon: "#dfe8f0",
    top: "#93acc4",
    cloud: "#f4f8fc",
    sea: "#a9c3d4",
    fogNear: 250,
    fogFar: 4200,
    sun: 0.5,
    sky: 1,
    inside: 0.88,
    lamp: 0.1,
    stars: 0,
    rain: 0,
    snow: 1,
    fish: 0,
    rainbow: 0,
  },
  night: {
    horizon: "#2c4a78",
    top: "#0b1530",
    cloud: "#5a6f9c",
    sea: "#3d5a8c",
    fogNear: 1800,
    fogFar: 11000,
    sun: 0.2,
    sky: 0.34,
    inside: 0.34,
    lamp: 1,
    stars: 1,
    rain: 0,
    snow: 0,
    fish: 0,
    rainbow: 0,
  },
  fish: {
    horizon: "#bfe3dc",
    top: "#3c8d9c",
    cloud: "#e2f2ee",
    sea: "#c2ece2",
    fogNear: 1500,
    fogFar: 11000,
    sun: 0.8,
    sky: 0.95,
    inside: 0.92,
    lamp: 0,
    stars: 0,
    rain: 0,
    snow: 0,
    fish: 1,
    rainbow: 0,
  },
  rainbow: {
    horizon: "#ffe3ea",
    top: "#58aee8",
    cloud: "#fff3f8",
    sea: "#eaf6ff",
    fogNear: 2200,
    fogFar: 14000,
    sun: 1.05,
    sky: 1.05,
    inside: 1,
    lamp: 0,
    stars: 0,
    rain: 0,
    snow: 0,
    fish: 0,
    rainbow: 1,
  },
};

const PAINTS = ["horizon", "top", "cloud", "sea"] as const;
type Paint = (typeof PAINTS)[number];
type Amount = Exclude<keyof Look, Paint>;
const AMOUNTS = (Object.keys(LOOKS.clear) as (keyof Look)[]).filter(
  (key): key is Amount => !(PAINTS as readonly string[]).includes(key),
);

/** How much each one decides about the colors when they come together. */
const WEIGHTS: Partial<Record<Weather, number>> = {
  night: 5,
  storm: 2,
  fog: 1.5,
  rainbow: 0.4,
};
const DARKER = ["sun", "sky", "inside"] as const;
const NEARER = ["fogNear", "fogFar"] as const;

type Mixed = Record<Paint, THREE.Color> & Record<Amount, number>;

/** One look for all the weather there is at once. */
function blend(skies: Weather[]): Mixed {
  const looks = skies.map((name) => LOOKS[name]);
  const total = skies.reduce((sum, name) => sum + (WEIGHTS[name] ?? 1), 0);
  const paint = (key: Paint) => {
    const color = new THREE.Color(0);
    skies.forEach((name) =>
      color.add(
        new THREE.Color(LOOKS[name][key]).multiplyScalar(
          (WEIGHTS[name] ?? 1) / total,
        ),
      ),
    );
    return color;
  };
  const amount = (key: Amount) => {
    const all = looks.map((look) => look[key]);
    if ((DARKER as readonly string[]).includes(key))
      return Math.max(
        0.2,
        all.reduce((product, value) => product * value, 1),
      );
    if ((NEARER as readonly string[]).includes(key)) return Math.min(...all);
    return Math.max(...all);
  };
  return Object.fromEntries([
    ...PAINTS.map((key) => [key, paint(key)]),
    ...AMOUNTS.map((key) => [key, amount(key)]),
  ]) as Mixed;
}

/** The look right now. It glides from one weather to the next. */
export function buildSky() {
  const now = blend(["clear"]);
  let goal = now;
  let current = "";
  let left = 0;
  return {
    now,
    /** Returns true while something changes. */
    update(skies: Weather[], dt: number) {
      const name = skies.join();
      if (name !== current) {
        // The first one is there at once.
        left = current ? 2.5 : 0.0001;
        current = name;
        goal = blend(skies);
      }
      if (left <= 0) return false;
      const share = Math.min(1, dt / left);
      left -= dt;
      for (const key of PAINTS) now[key].lerp(goal[key], share);
      for (const key of AMOUNTS) now[key] += (goal[key] - now[key]) * share;
      return true;
    },
  };
}
export type Sky = ReturnType<typeof buildSky>["now"];
