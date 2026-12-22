import type { Infer } from "convex/values";
import type { emoteValidator, lookValidator } from "../../convex/schema.ts";

export type Look = Infer<typeof lookValidator>;
export type Emote = Infer<typeof emoteValidator>;

/** Colors by the name that is saved. */
export const SKINS: Record<Look["skin"], string> = {
  peach: "#f6b592",
  tan: "#d9935f",
  brown: "#8d5637",
  pink: "#ff94c2",
  green: "#8edb57",
  blue: "#6cc3ff",
};
export const DYES: Record<Look["dye"], string> = {
  black: "#2f2a4a",
  brown: "#7d4526",
  blond: "#ffcb45",
  orange: "#f0702a",
  pink: "#ff5fa8",
  mint: "#4fdcbb",
};
export const TOPS: Record<Look["top"], string> = {
  red: "#f2434f",
  orange: "#ff8a1f",
  yellow: "#ffd23f",
  green: "#35c46b",
  blue: "#2f7ff0",
  purple: "#8a5cf0",
};
/** Names of the shapes, for people who cannot see the pictures. */
export const HAIRS: Record<Look["hair"], string> = {
  none: "Bald",
  short: "Short",
  curls: "Curls",
  bob: "Bob",
  bun: "Bun",
  tails: "Pigtails",
  mohawk: "Mohawk",
  spikes: "Spikes",
};
export const HATS: Record<Look["hat"], string> = {
  none: "No hat",
  party: "Party hat",
  chef: "Chef's hat",
  propeller: "Propeller cap",
  crown: "Crown",
  cone: "Traffic cone",
  duck: "Rubber duck",
  pot: "Cooking pot",
};
export const FACES: Record<Look["face"], string> = {
  none: "Nothing",
  glasses: "Glasses",
  stars: "Star shades",
  moustache: "Moustache",
  clown: "Clown nose",
  patch: "Eye patch",
  mask: "Diving mask",
};

/** Seconds that each move takes. */
export const EMOTES: Record<Emote, { name: string; long: number }> = {
  wave: { name: "Wave", long: 2.2 },
  dance: { name: "Dance", long: 4 },
  jump: { name: "Jump", long: 1.5 },
  spin: { name: "Spin", long: 1.3 },
  laugh: { name: "Laugh", long: 2.4 },
  faint: { name: "Faint", long: 3.2 },
};
export const ALL_EMOTES = Object.keys(EMOTES) as Emote[];
export const SEATS = 4;
export const LONGEST_NAME = 14;

const NAMES = [
  "Waffle",
  "Pickle",
  "Noodle",
  "Biscuit",
  "Muffin",
  "Turnip",
  "Pretzel",
  "Dumpling",
  "Pudding",
  "Radish",
  "Nugget",
  "Pancake",
  "Mustard",
  "Crouton",
  "Meatball",
  "Popcorn",
];

const one = <T>(from: T[], random: () => number) =>
  from[Math.floor(random() * from.length)];
const key = <T extends string>(of: Record<T, unknown>, random: () => number) =>
  one(Object.keys(of) as T[], random);

export const randomName = (random = Math.random) => one(NAMES, random);
export const randomLook = (random = Math.random): Look => ({
  skin: key(SKINS, random),
  hair: key(HAIRS, random),
  dye: key(DYES, random),
  hat: key(HATS, random),
  face: key(FACES, random),
  top: key(TOPS, random),
});

const SAVED = "me";
export type Self = { name: string; look: Look };
/** Whether something that was saved still fits the wardrobe of today. */
export const fits = (look: Partial<Look> | undefined): look is Look =>
  !!look &&
  look.skin! in SKINS &&
  look.hair! in HAIRS &&
  look.dye! in DYES &&
  look.hat! in HATS &&
  look.face! in FACES &&
  look.top! in TOPS;
/** The same person as last time, or somebody new. */
export function savedSelf(): Self {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED) ?? "") as Self;
    if (typeof saved.name === "string" && fits(saved.look)) return saved;
  } catch {
    // Nobody was here before
  }
  return { name: randomName(), look: randomLook() };
}
export const saveSelf = (self: Self) =>
  localStorage.setItem(SAVED, JSON.stringify(self));
