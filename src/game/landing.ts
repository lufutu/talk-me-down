import { ISLAND, RUNWAY, sinkRate, type Plane } from "./plane.ts";

export type Outcome =
  "runway" | "grass" | "water" | "fuel" | "missed" | "mountain";
export type Result = {
  outcome: Outcome;
  title: string;
  /** One line about what went wrong, or right. */
  note: string;
  score: number;
  grade: string;
  trust: number;
  hedges: number;
};

const GRADES: [number, string][] = [
  [95, "A+"],
  [88, "A"],
  [82, "A-"],
  [76, "B+"],
  [70, "B"],
  [62, "B-"],
  [50, "C"],
  [35, "D"],
  [0, "F"],
];
const over = (value: number, free: number) => Math.max(0, value - free);

export function judge(
  plane: Plane,
  panic: number,
  gearDown: boolean,
  broken: number,
  early?: "fuel" | "missed" | "mountain",
): Result {
  const trust = Math.round(100 - panic);
  const wet = (outcome: Outcome, title: string, note: string): Result => ({
    outcome,
    title,
    note,
    score: 0,
    grade: "F",
    trust,
    hedges: 0,
  });
  if (early === "fuel")
    return wet("fuel", "Out of fuel.", "The plane is a boat now.");
  if (early === "mountain")
    return wet(
      "mountain",
      "Parked. In a mountain.",
      "The runway was in front of it. All 2,400 metres.",
    );
  if (early === "missed")
    return wet("missed", "Wrong way.", "The airport was back there.");

  const { x, z, roll, heading } = plane;
  const onIsland =
    Math.abs(x) < ISLAND.halfWidth && z < ISLAND.near && z > ISLAND.far;
  if (!onIsland)
    return wet("water", "Landed. Wet.", "That was the sea, not the runway.");

  const sink = sinkRate(plane);
  const onRunway =
    Math.abs(x) < RUNWAY.halfWidth && z < 60 && z > -RUNWAY.length;
  const lost: [number, string][] = [
    [
      onRunway ? 0 : 14 + Math.min(26, over(Math.abs(x), 45) / 12),
      "The runway was right there. Next to you.",
    ],
    [
      Math.min(45, over(sink, 10) * 1.5),
      "It was more of a drop than a landing.",
    ],
    [
      Math.min(20, over(Math.abs(roll), 4) * 1.2),
      "One wing got there before the other.",
    ],
    [
      Math.min(12, over(Math.abs(heading) * 57.3, 4) * 0.8),
      "The plane was pointing somewhere else.",
    ],
    [gearDown ? 0 : 20, "You never told Gary about the wheels."],
    [Math.min(24, broken * 8), "Part of the plane is still on fire."],
    [panic * 0.12, "Gary will need a very long holiday."],
  ];
  const total = lost.reduce((sum, [points]) => sum + points, 0);
  const score = Math.max(0, Math.round(100 - total));
  const worst = lost.reduce((a, b) => (b[0] > a[0] ? b : a));
  const title =
    sink > 35
      ? "Landed. In pieces."
      : !onRunway
        ? "Landed. Nearby."
        : score >= 82
          ? "Landed. Really."
          : "Landed. Sort of.";
  return {
    outcome: onRunway ? "runway" : "grass",
    title,
    note: worst[0] < 8 ? "Gary is telling everyone he did it alone." : worst[1],
    score,
    grade: GRADES.find(([least]) => score >= least)![1],
    trust,
    hedges: onRunway ? 0 : 1 + Math.floor(Math.abs(x) / 120),
  };
}
