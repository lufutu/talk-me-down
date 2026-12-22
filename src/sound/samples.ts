import type { Thing } from "../game/crew.ts";
import type { ChaserKey, HazardKind } from "../game/hazards.ts";
import type { Outcome } from "../game/landing.ts";
import type { Emote } from "../game/looks.ts";
import type { Weather } from "../game/modes.ts";

/** The recordings in public/sounds, and how loud each one plays. */
export const SAMPLES = {
  baby: 0.8,
  backfire: 1.2,
  balloon: 0.9,
  bees: 0.9,
  boing: 0.8,
  bonk: 1.3,
  break: 1.1,
  cheer: 1.1,
  chime: 0.9,
  clang: 0.8,
  clunk: 1,
  cow: 1.1,
  crash: 1.5,
  disco: 0.9,
  egg: 1,
  eject: 1.4,
  faint: 0.8,
  falling: 0.5,
  fanfare: 1,
  fish: 1.2,
  foghorn: 0.8,
  gear: 1,
  glug: 1,
  goose: 1.2,
  grass: 1.2,
  gust: 0.8,
  hiccup: 1.1,
  honk: 1,
  lamp: 0.8,
  laugh: 0.8,
  magnet: 1,
  owl: 0.6,
  phone: 0.8,
  pop: 1.2,
  robot: 0.9,
  scream: 0.6,
  slap: 1.4,
  sleighbells: 0.7,
  slip: 0.8,
  sneeze: 1.2,
  snip: 1,
  snore: 0.35,
  sparkle: 0.7,
  spill: 0.9,
  spin: 0.8,
  splash: 1.4,
  splat: 1.3,
  suitcase: 1.2,
  tap: 0.35,
  thunder: 1.3,
  tires: 0.9,
  trombone: 0.9,
  turbo: 1.1,
  ufo: 0.7,
  zap: 0.9,
} as const;
export type Sample = keyof typeof SAMPLES;

/** These run through the whole flight. */
export const LOOPS = ["engine", "wind", "rain"] as const;
export type Loop = (typeof LOOPS)[number];

/** What each kind of weather sounds like when it comes. */
export const WEATHER_SAMPLES: Record<Weather, Sample | null> = {
  clear: null,
  storm: "thunder",
  fog: "foghorn",
  wind: "gust",
  snow: "sleighbells",
  night: "owl",
  fish: "fish",
  rainbow: "sparkle",
};

/** What a friend's mischief sounds like, and how high. */
export const PRANK_SAMPLES: Record<Thing, [sample: Sample, rate: number][]> = {
  goose: [["goose", 1]],
  soap: [["slip", 1]],
  magnet: [
    ["magnet", 1],
    ["clang", 1],
  ],
  cheese: [["splat", 0.9]],
  pepper: [["sneeze", 1.15]],
  disco: [["disco", 1]],
  icecream: [["splat", 1.2]],
  robot: [["robot", 1]],
  balloon: [["balloon", 1]],
  bees: [["bees", 1]],
  cake: [["splat", 0.75]],
  egg: [["egg", 1]],
  suitcase: [["suitcase", 1]],
  coffee: [["spill", 1]],
};

/** Waving is quiet. */
export const EMOTE_SAMPLES: Record<Emote, Sample | null> = {
  wave: null,
  dance: "disco",
  jump: "boing",
  spin: "spin",
  laugh: "laugh",
  faint: "faint",
};

type Noise = [sample: Sample, rate: number];
/** What is in the way, once it can be heard. */
export const HAZARD_SAMPLES: Record<HazardKind, Noise[]> = {
  jet: [["turbo", 1.2]],
  flock: [
    ["goose", 1.1],
    ["goose", 0.9],
  ],
  peak: [["clang", 0.7]],
  balloon: [["balloon", 1]],
  blimp: [["foghorn", 1.2]],
  whale: [
    ["foghorn", 0.6],
    ["splash", 0.8],
  ],
};
/** Who is after the plane. */
export const CHASER_SAMPLES: Record<ChaserKey, Noise[]> = {
  shark: [["splash", 1.1]],
  kraken: [["slip", 0.6]],
  space: [["ufo", 1]],
  cloud: [
    ["gust", 0.9],
    ["thunder", 1.1],
  ],
};
/** How the flight ends when it ends somewhere else. */
export const END_SAMPLES: Partial<Record<Outcome, Noise[]>> = {
  jet: [
    ["clang", 0.8],
    ["honk", 1],
  ],
  flock: [
    ["goose", 1],
    ["goose", 1.2],
    ["cheer", 1],
  ],
  peak: [
    ["crash", 1],
    ["boing", 0.8],
  ],
  balloon: [
    ["balloon", 0.8],
    ["cheer", 1.1],
  ],
  blimp: [
    ["boing", 0.7],
    ["foghorn", 1.2],
  ],
  whale: [
    ["splash", 0.8],
    ["foghorn", 0.6],
  ],
  shark: [
    ["splash", 1],
    ["clunk", 0.6],
    ["scream", 1],
  ],
  kraken: [
    ["splash", 0.9],
    ["slip", 0.6],
    ["boing", 0.7],
  ],
  space: [
    ["ufo", 0.8],
    ["sparkle", 1],
  ],
  cloud: [
    ["thunder", 1],
    ["gust", 0.8],
  ],
};
