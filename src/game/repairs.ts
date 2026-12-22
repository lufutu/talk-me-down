/** The three things that break. The player has the manual, Gary has the hands. */

export const COLORS = ["red", "blue", "yellow", "green"] as const;
export type Color = (typeof COLORS)[number];

/** Buttons nobody ever labelled, and how the manual describes them. */
export const BUTTONS = {
  star: "the one you make a wish on",
  moon: "the one wolves sing to",
  duck: "the one that quacks",
  banana: "the one monkeys want",
  cactus: "the one that hurts to hug",
  crown: "the one a king would wear",
} as const;
export type Button = keyof typeof BUTTONS;

type Common = { left: number };
export type Repair =
  | (Common & {
      kind: "wires";
      wires: Color[];
      rule: string;
      answer: Color;
      cut: Color[];
    })
  | (Common & {
      kind: "buttons";
      panel: Button[];
      order: Button[];
      done: number;
    })
  | (Common & {
      kind: "gauge";
      clock: number;
      /** Middle of the green part, 0 to 1. */
      green: number;
      hits: number;
      /** Seconds the needle still waits for the word after a voice. */
      held: number;
    });
export type RepairKind = Repair["kind"];

export const REPAIR_SECONDS = 24;
export const GREEN_HALF = 0.15;
export const HITS_NEEDED = 2;
const SWEEP = 3.4;

/** Where the needle is, 0 to 1. */
export const needle = (clock: number) =>
  0.5 - Math.cos((clock / SWEEP) * Math.PI * 2) / 2;

/** Nobody can talk the moment they see green, so this many seconds are free. */
const REACTION = 0.35;

/** The last moment before `clock` when the needle was in the green, if any. */
export function lastGreen(clock: number, green: number) {
  let best: number | undefined;
  for (let back = 0; back <= REACTION; back += 0.05) {
    const at = Math.max(0, clock - back);
    if (Math.abs(needle(at) - green) > GREEN_HALF) continue;
    if (
      best === undefined ||
      Math.abs(needle(at) - green) < Math.abs(needle(best) - green)
    )
      best = at;
  }
  return best;
}

export const RULES: {
  text: string;
  answer: (wires: Color[]) => Color;
}[] = [
  {
    text: "If two wires have the same color, cut that color. If not, cut the last one.",
    answer: (wires) =>
      wires.find((c, i) => wires.indexOf(c) !== i) ?? wires.at(-1)!,
  },
  {
    text: "If there are 3 wires, cut the middle one. If there are 4, cut the first one.",
    answer: (wires) => (wires.length === 3 ? wires[1] : wires[0]),
  },
  {
    text: "If there is a blue wire, cut the first one. If not, cut the last one.",
    answer: (wires) => (wires.includes("blue") ? wires[0] : wires.at(-1)!),
  },
  {
    text: "If the first wire is red or green, cut the second one. If not, cut the last one.",
    answer: (wires) =>
      wires[0] === "red" || wires[0] === "green" ? wires[1] : wires.at(-1)!,
  },
];

function shuffled<T>(items: readonly T[], random: () => number) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function newRepair(kind: RepairKind, random: () => number): Repair {
  const left = REPAIR_SECONDS;
  if (kind === "gauge")
    return {
      kind,
      left,
      clock: 0,
      green: 0.3 + random() * 0.4,
      hits: 0,
      held: 0,
    };
  if (kind === "buttons") {
    const panel = shuffled(Object.keys(BUTTONS) as Button[], random);
    return {
      kind,
      left,
      panel,
      order: shuffled(panel, random).slice(0, 3),
      done: 0,
    };
  }
  const wires = shuffled(COLORS, random).slice(0, random() < 0.5 ? 3 : 4);
  // Now and then two wires look the same.
  if (random() < 0.5) wires[wires.length - 1] = wires[0];
  const rule = RULES[Math.floor(random() * RULES.length)];
  return {
    kind,
    left,
    wires,
    rule: rule.text,
    answer: rule.answer(wires),
    cut: [],
  };
}

/** What the manual would tell the player to say next. */
export function repairOrder(repair: Repair): string {
  if (repair.kind === "wires") return `Cut the ${repair.answer} wire`;
  if (repair.kind === "buttons")
    return `Press the ${repair.order[repair.done]}`;
  return "Hit it";
}
