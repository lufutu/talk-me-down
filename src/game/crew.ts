import type { Outcome } from "./landing.ts";
import type { LineKey } from "./lines.ts";

/** What friends look after when they come along. */
export const JOBS = {
  engine: { name: "Engineer", about: "Keep the engine cool" },
  cabin: { name: "Cabin crew", about: "Feed the passengers" },
  radar: { name: "Navigator", about: "Get the bugs off the radar" },
  gary: { name: "Gary's friend", about: "Be nice to Gary" },
} as const;
export type Job = keyof typeof JOBS;
export const ALL_JOBS = Object.keys(JOBS) as Job[];

/** Seconds from a full bar to an empty one when nobody does anything. */
export const NEGLECT = 48;
/** Below this the plane feels it. */
export const LOW = 30;
/** With every bar above this, everybody works together. */
export const HIGH = 55;
export const GOOD_WORK = 20;
export const BAD_WORK = -8;

/** What a prank does. Numbers are added at once, and most of them hurt. */
export type Push = {
  /** Degrees, to either side. */
  roll?: number;
  /** Metres. */
  climb?: number;
  /** Knots. */
  speed?: number;
  panic?: number;
  /** Seconds without radar. */
  blind?: number;
  /** Seconds of fuel. */
  fuel?: number;
  /** Seconds of disco. */
  disco?: number;
};

/** Things to throw. `power` is for the place it lands on, `also` comes extra. */
export const THINGS = {
  goose: {
    a: "A goose",
    the: "the goose",
    power: 1.2,
    also: { panic: 4 },
  },
  soap: { a: "Soap", the: "the soap", power: 1, also: { roll: 9 } },
  magnet: { a: "A magnet", the: "the magnet", power: 0.8, also: { blind: 2 } },
  cheese: { a: "Cheese", the: "the cheese", power: 0.8, also: { panic: 3 } },
  pepper: {
    a: "Pepper",
    the: "the pepper",
    power: 1,
    also: { roll: 5, blind: 1 },
  },
  disco: {
    a: "A disco ball",
    the: "the disco ball",
    power: 0.6,
    also: { disco: 6 },
  },
  icecream: {
    a: "Ice cream",
    the: "the ice cream",
    power: 0.7,
    also: { panic: -5 },
  },
  robot: { a: "A robot", the: "the robot", power: 1.5, also: {} },
  balloon: {
    a: "A balloon",
    the: "the balloon",
    power: 0.6,
    also: { climb: 45 },
  },
  bees: { a: "Bees", the: "the bees", power: 1, also: { panic: 8 } },
  cake: {
    a: "A cake",
    the: "the cake",
    power: 0.7,
    also: { climb: -18, panic: -3 },
  },
  egg: { a: "An egg", the: "the egg", power: 0.8, also: { blind: 1.5 } },
  suitcase: {
    a: "A suitcase",
    the: "the suitcase",
    power: 1,
    also: { climb: -40 },
  },
  coffee: {
    a: "Coffee",
    the: "the coffee",
    power: 1,
    also: { speed: 10, panic: 4 },
  },
} as const satisfies Record<
  string,
  { a: string; the: string; power: number; also: Push }
>;
export type Thing = keyof typeof THINGS;
export const ALL_THINGS = Object.keys(THINGS) as Thing[];

/** Where to put them. `after` is what the report says when it is over. */
export const PLACES = {
  engine: {
    name: "Engine",
    where: "in the engine",
    job: "engine",
    push: { fuel: -2.5, speed: -6, panic: 3 },
    line: "break_gauge",
    after: "The engine still smells of {it}.",
  },
  yoke: {
    name: "Steering",
    where: "on the steering wheel",
    job: "radar",
    push: { roll: 22 },
    line: "buttery",
    after: "Gary could steer around everything except {it}.",
  },
  radar: {
    name: "Radar",
    where: "on the radar",
    job: "radar",
    push: { blind: 5 },
    line: null,
    after: "The radar only ever showed {it}.",
  },
  gary: {
    name: "Gary",
    where: "in Gary's hat",
    job: "gary",
    push: { panic: 13 },
    line: null,
    after: "Gary still wears {it}. He says it suits him.",
  },
  captain: {
    name: "Captain",
    where: "on the captain",
    job: "gary",
    push: { panic: 7, roll: 8 },
    line: null,
    after: "The captain slept through {it}.",
  },
  wing: {
    name: "Wing",
    where: "on the wing",
    job: "engine",
    push: { roll: 17, climb: -12 },
    line: "idle_tilted",
    after: "Somebody has to climb out and get {it} off the wing.",
  },
  cabin: {
    name: "Row 9",
    where: "in row 9",
    job: "cabin",
    push: { panic: 10 },
    line: "joke_bad",
    after: "Row 9 wants its money back because of {it}.",
  },
  toilet: {
    name: "Toilet",
    where: "in the toilet",
    job: "cabin",
    push: { climb: -34, panic: 4 },
    line: "button_toilets",
    after: "Nobody can explain {it} in the toilet.",
  },
  tires: {
    name: "Tires",
    where: "on the tires",
    job: "engine",
    push: { speed: 9, climb: -10 },
    line: null,
    after: "The tires bounced twice. The second time was {it}.",
  },
} as const satisfies Record<
  string,
  {
    name: string;
    where: string;
    job: Job;
    push: Push;
    line: LineKey | null;
    after: string;
  }
>;
export type Place = keyof typeof PLACES;
export const ALL_PLACES = Object.keys(PLACES) as Place[];

/** Some things do something else in some places, and some even help. */
export type Surprise =
  | "goose"
  | "sneeze"
  | "wake"
  | "faint"
  | "slip"
  | "party"
  | "cool"
  | "sweet"
  | "gear";
const SURPRISES: Partial<Record<`${Thing} ${Place}`, Surprise>> = {
  "goose cabin": "goose",
  "goose captain": "wake",
  "pepper gary": "sneeze",
  "pepper captain": "wake",
  "coffee captain": "wake",
  "robot captain": "wake",
  "suitcase captain": "faint",
  "egg captain": "faint",
  "soap yoke": "slip",
  "magnet yoke": "slip",
  "disco cabin": "party",
  "disco gary": "party",
  "icecream engine": "cool",
  "coffee engine": "cool",
  "cake gary": "sweet",
  "icecream gary": "sweet",
  "magnet tires": "gear",
  "robot tires": "gear",
};
export const surpriseOf = (thing: Thing, place: Place) =>
  SURPRISES[`${thing} ${place}`] ?? null;

/** Everything one thing does in one place. */
export function pushOf(thing: Thing, place: Place): Push {
  const { power, also } = THINGS[thing];
  const push: Push = { ...also };
  for (const [name, value] of Object.entries(PLACES[place].push)) {
    const key = name as keyof Push;
    push[key] = (push[key] ?? 0) + value * power;
  }
  return push;
}

export const prankText = (thing: Thing, place: Place) =>
  `${THINGS[thing].a} ${PLACES[place].where}`;

/** What the crew did to the end of a flight. */
export type Verdict = {
  thing: Thing | null;
  place: Place | null;
  /** Share of the flight that everybody worked together, 0 to 1. */
  together: number;
};

const most = <T extends string>(list: T[]): T | null => {
  const counts = new Map<T, number>();
  for (const item of list) counts.set(item, (counts.get(item) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
export const verdictOf = (
  pranks: { thing: Thing; place: Place }[],
  together: number,
): Verdict => ({
  thing: most(pranks.map(({ thing }) => thing)),
  place: most(pranks.map(({ place }) => place)),
  together,
});

const TITLES: Record<Outcome, string> = {
  runway: "Landed. With {it}.",
  grass: "Nearby. So was {it}.",
  water: "Wet. {It} can swim.",
  fuel: "No fuel. Only {it}.",
  missed: "Lost. {It} had the map.",
  mountain: "Parked. Blame {it}.",
  jet: "Two planes. One was {it}.",
  flock: "Geese, Gary and {it}.",
  peak: "Balanced. By {it}.",
  balloon: "Hot air. And {it}.",
  blimp: "Sponsored by {it}.",
  whale: "The whale ate {it}.",
  shark: "Lunch. With {it}.",
  kraken: "Hugged. So was {it}.",
  space: "They took {it} too.",
  cloud: "Time out for {it}.",
};
const HONEST: Record<Outcome, [title: string, note: string]> = {
  runway: ["Landed. Together.", "Nobody touched anything they should not."],
  grass: ["Nearby. Together.", "The whole crew pushed it to the airport."],
  water: ["Wet. Together.", "The whole crew is rowing."],
  fuel: ["Out of fuel. Together.", "Everybody thought it was the other one."],
  missed: ["Lost. Together.", "The crew sang all the way."],
  mountain: ["Parked. Together.", "Great teamwork. Great big mountain."],
  jet: ["Two planes. Together.", "Both crews are having coffee now."],
  flock: ["A V of friends.", "The geese say you fly better than Gary."],
  peak: ["Balanced. Together.", "Everybody leans the same way. Good."],
  balloon: ["Up there. Together.", "At least the view is good."],
  blimp: ["Advertised. Together.", "The whole crew is on the poster."],
  whale: ["Whale riders.", "The whole crew has a season ticket."],
  shark: ["Lunch. Together.", "It could not finish all of you."],
  kraken: ["Group hug.", "One arm for everybody."],
  space: ["Lost in space. Together.", "The crew plans to redecorate."],
  cloud: ["Time out. For everyone.", "Nobody wants to say sorry first."],
};

/** The last words on a flight with friends. */
export function crewEnding(outcome: Outcome, verdict: Verdict) {
  const { thing, place, together } = verdict;
  if (!thing || !place) {
    if (together < 0.3) return null;
    const [title, note] = HONEST[outcome];
    return { title, note };
  }
  const it = THINGS[thing].the;
  const It = it[0].toUpperCase() + it.slice(1);
  const fill = (text: string) => text.replace("{it}", it).replace("{It}", It);
  return { title: fill(TITLES[outcome]), note: fill(PLACES[place].after) };
}
