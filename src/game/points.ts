import { RUNWAY, sinkRate, type Plane } from "./plane.ts";
import type { Result } from "./landing.ts";

/** What a flight can earn points with, as shown on the result card. */
export type Reason =
  "line" | "finds" | "trouble" | "repairs" | "style" | "crew" | "landing";
export const REASONS: Record<Reason, string> = {
  line: "Staying on the line",
  finds: "Things caught",
  trouble: "Trouble handled",
  repairs: "Repairs",
  style: "Style",
  crew: "Working together",
  landing: "Landing",
};
export type Tally = Record<Reason, number>;
export const newTally = (): Tally => ({
  line: 0,
  finds: 0,
  trouble: 0,
  repairs: 0,
  style: 0,
  crew: 0,
  landing: 0,
});

export const MAX_COMBO = 5;
/** Two good things in a row are worth one step. */
export const comboFor = (streak: number) =>
  Math.min(MAX_COMBO, 1 + Math.floor(streak / 2));

/** Points for the landing itself. The combo does not count here. */
export function landingPoints(
  plane: Plane,
  { outcome }: Pick<Result, "outcome">,
  rest: { panic: number; timeLeft: number; clovers: number; gear: boolean },
) {
  if (outcome !== "runway" && outcome !== "grass") return 150;
  const share = (value: number) => Math.max(0, Math.min(1, value));
  const soft = 700 * share(1 - (sinkRate(plane) - 6) / 24);
  const middle =
    outcome === "runway"
      ? 900 * share(1 - Math.abs(plane.x) / RUNWAY.halfWidth)
      : 0;
  const total =
    (outcome === "runway" ? 1500 : 600) +
    soft +
    middle +
    (rest.gear ? 300 : 0) +
    rest.timeLeft * 8 +
    (100 - rest.panic) * 6 +
    rest.clovers * 150;
  return Math.round(total / 10) * 10;
}

const RANKS: [number, string][] = [
  [25000, "Legend of the tower"],
  [18000, "Goose whisperer"],
  [13000, "Real controller"],
  [9000, "Talented amateur"],
  [6000, "Good with buttons"],
  [3000, "Passenger with opinions"],
  [0, "Carpet salesman"],
];
export const rankFor = (points: number) =>
  RANKS.find(([least]) => points >= least)![1];

export const number = (value: number) => value.toLocaleString("en");
