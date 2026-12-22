import type { LineKey } from "./lines.ts";

/** Words that answer a situation, each good for one choice. */
export const PICKS = [
  "feed",
  "shoo",
  "chicken",
  "fish",
  "answer",
  "ignore",
  "touch",
  "leave",
  "bless",
  "pinch",
  "wave",
  "hide",
  "sing",
  "joke",
  "fuel",
  "sunshine",
  "luck",
  "honk",
  "jump",
  "boo",
] as const;
export type Pick = (typeof PICKS)[number];

/** What an outcome does to the flight, besides points and panic. */
export type Effect =
  | "jerk"
  | "goose"
  | "turbo"
  | "disco"
  | "eject"
  | "tow"
  | "blind"
  | "sunny"
  | "fishy"
  | "fuel"
  | "clovers"
  | "hop";

export type Outcome = {
  /** Chance, compared to the other outcomes of the same choice. */
  odds: number;
  good: boolean;
  points: number;
  panic: number;
  line: LineKey;
  effect?: Effect;
};
export type Choice = { say: string; pick: Pick; outcomes: Outcome[] };
export type SituationKey =
  | "goose"
  | "meal"
  | "phone"
  | "button"
  | "sneeze"
  | "ufo"
  | "baby"
  | "lamp"
  | "cow";

const good = (
  odds: number,
  points: number,
  panic: number,
  line: LineKey,
  effect?: Effect,
): Outcome => ({ odds, good: true, points, panic, line, effect });
const bad = (
  odds: number,
  panic: number,
  line: LineKey,
  effect?: Effect,
): Outcome => ({ odds, good: false, points: 0, panic, line, effect });

/** Nobody knows how a choice ends. That is the point. */
export const SITUATIONS: Record<
  SituationKey,
  { title: string; seconds: number; line: LineKey; choices: Choice[] }
> = {
  goose: {
    title: "A goose got in",
    seconds: 10,
    line: "sit_goose",
    choices: [
      {
        say: "Feed it",
        pick: "feed",
        outcomes: [
          good(65, 400, -12, "goose_friend", "goose"),
          bad(35, 8, "goose_bites", "jerk"),
        ],
      },
      {
        say: "Shoo it away",
        pick: "shoo",
        outcomes: [
          good(50, 300, 0, "goose_leaves"),
          bad(50, 6, "goose_angry", "goose"),
        ],
      },
    ],
  },
  meal: {
    title: "The cabin is hungry",
    seconds: 10,
    line: "sit_meal",
    choices: (["chicken", "fish"] as const).map((pick) => ({
      say: pick === "chicken" ? "Give them the chicken" : "Give them the fish",
      pick,
      outcomes: [
        good(50, 400, -6, "meal_good"),
        bad(50, 8, "meal_bad", "jerk"),
      ],
    })),
  },
  phone: {
    title: "Gary's mom is calling",
    seconds: 10,
    line: "sit_phone",
    choices: [
      {
        say: "Answer it",
        pick: "answer",
        outcomes: [good(60, 250, -22, "mom_good"), bad(40, 12, "mom_bad")],
      },
      {
        say: "Ignore it",
        pick: "ignore",
        outcomes: [
          good(50, 350, 2, "mom_ignored"),
          bad(50, 10, "mom_everywhere"),
        ],
      },
    ],
  },
  button: {
    title: "“Do not touch”",
    seconds: 10,
    line: "sit_button",
    choices: [
      {
        say: "Touch it",
        pick: "touch",
        outcomes: [
          good(26, 500, 5, "button_turbo", "turbo"),
          good(26, 500, -10, "button_disco", "disco"),
          good(24, 500, 6, "button_eject", "eject"),
          bad(24, 10, "button_toilets", "jerk"),
        ],
      },
      {
        say: "Leave it alone",
        pick: "leave",
        outcomes: [
          good(60, 200, -4, "button_strong"),
          good(25, 300, 4, "button_elbow", "disco"),
          bad(15, 8, "button_elbow", "eject"),
        ],
      },
    ],
  },
  sneeze: {
    title: "Gary has to sneeze",
    seconds: 7,
    line: "sit_sneeze",
    choices: [
      {
        say: "Bless you",
        pick: "bless",
        outcomes: [
          good(60, 300, -6, "sneeze_gone"),
          bad(40, 3, "sneeze", "jerk"),
        ],
      },
      {
        say: "Pinch your nose",
        pick: "pinch",
        outcomes: [
          good(50, 450, 2, "sneeze_ears"),
          bad(50, 4, "sneeze", "jerk"),
        ],
      },
    ],
  },
  ufo: {
    title: "Visitors",
    seconds: 10,
    line: "sit_ufo",
    choices: [
      {
        say: "Wave at them",
        pick: "wave",
        outcomes: [
          good(60, 600, -4, "ufo_tow", "tow"),
          bad(40, 9, "ufo_sandwich", "blind"),
        ],
      },
      {
        say: "Hide!",
        pick: "hide",
        outcomes: [
          good(55, 350, 0, "ufo_leaves"),
          bad(45, 6, "ufo_parks", "jerk"),
        ],
      },
    ],
  },
  baby: {
    title: "A baby is crying",
    seconds: 10,
    line: "sit_baby",
    choices: [
      {
        say: "Sing something",
        pick: "sing",
        outcomes: [good(50, 450, -8, "song_good"), bad(50, 8, "song_bad")],
      },
      {
        say: "Tell a joke",
        pick: "joke",
        outcomes: [good(50, 450, -8, "joke_good"), bad(50, 7, "joke_bad")],
      },
    ],
  },
  lamp: {
    title: "One wish",
    seconds: 11,
    line: "sit_lamp",
    choices: [
      {
        say: "Wish for fuel",
        pick: "fuel",
        outcomes: [
          good(80, 200, -4, "wish_fuel", "fuel"),
          good(20, 300, 3, "wish_misheard", "fishy"),
        ],
      },
      {
        say: "Wish for sunshine",
        pick: "sunshine",
        outcomes: [
          good(75, 200, -8, "wish_sun", "sunny"),
          good(25, 300, 3, "wish_misheard", "fishy"),
        ],
      },
      {
        say: "Wish for luck",
        pick: "luck",
        outcomes: [
          good(75, 200, -4, "wish_luck", "clovers"),
          good(25, 300, 3, "wish_misheard", "fishy"),
        ],
      },
    ],
  },
  cow: {
    title: "A cow on the runway",
    seconds: 8,
    line: "sit_cow",
    choices: [
      {
        say: "Honk at it",
        pick: "honk",
        outcomes: [good(65, 500, -2, "cow_moves"), bad(35, 7, "cow_friends")],
      },
      {
        say: "Jump over it",
        pick: "jump",
        outcomes: [
          good(55, 900, 3, "cow_jump", "hop"),
          bad(45, 9, "cow_jumps", "hop"),
        ],
      },
    ],
  },
};
/** Everything that can come up along the way. The cow waits at the end. */
export const ON_THE_WAY = (Object.keys(SITUATIONS) as SituationKey[]).filter(
  (key) => key !== "cow",
);

/** The thing that is special about this flight. */
export type Twist =
  "coffee" | "socks" | "light" | "vip" | "butter" | "hiccups" | "heavy";
export const TWISTS: Record<Twist, { name: string; about: string }> = {
  coffee: {
    name: "Six coffees",
    about: "Gary overdoes it",
  },
  socks: { name: "Lucky socks", about: "2 extra clovers" },
  light: {
    name: "Light sleeper",
    about: "Slaps last longer",
  },
  vip: {
    name: "Famous passenger",
    about: "Points ×1.5, more panic",
  },
  butter: {
    name: "Buttery hands",
    about: "Say “hold the wheel”",
  },
  hiccups: {
    name: "Hiccups",
    about: "Say “boo!”",
  },
  heavy: {
    name: "40 carpets on board",
    about: "The plane sinks faster",
  },
};
export const ALL_TWISTS = Object.keys(TWISTS) as Twist[];

/** Things in the sky that only the radar shows. */
export type FindKind = "star" | "clover" | "fuel" | "gift";
export type Find = {
  kind: FindKind;
  x: number;
  z: number;
  taken: boolean;
  /** Seconds since it came up on the radar. */
  age: number;
};
/** A small storm that moves over the radar. */
export type Cell = {
  x: number;
  z: number;
  radius: number;
  drift: number;
  /** Closest the plane came to its edge, in metres. */
  closest: number;
  passed: boolean;
  age: number;
};
export const REACH = 70;
/** Metres between two things on the radar, so that they never come in a heap. */
const APART = 420;

/** Something new for the radar, somewhere ahead of the plane. */
export function appear(
  random: () => number,
  from: number,
  stormy: boolean,
  there: { x: number; z: number }[],
): { find: Find } | { cell: Cell } | null {
  for (let i = 0; i < 8; i++) {
    const z = from - 850 - random() * 1000;
    // Nothing that pulls the plane away right before the runway
    if (z < (stormy ? 1300 : 250)) continue;
    if (there.some((other) => Math.abs(other.z - z) < APART)) continue;
    const side = random() < 0.5 ? -1 : 1;
    if (stormy) {
      const cell = {
        x: side * random() * 240,
        z,
        radius: 105 + random() * 45,
        drift: (random() - 0.5) * 9,
        closest: 9999,
        passed: false,
        age: 0,
      };
      return { cell };
    }
    const roll = random();
    const kind =
      roll < 0.42
        ? "star"
        : roll < 0.62
          ? "clover"
          : roll < 0.76
            ? "fuel"
            : "gift";
    const x = side * (55 + random() * Math.min(250, 20 + z * 0.09));
    return { find: { kind, x, z, taken: false, age: 0 } };
  }
  return null;
}
