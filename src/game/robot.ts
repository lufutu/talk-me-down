/** A player made of code, for the tests. */
import { parseCommands } from "../voice/commands.ts";
import { nextOrder } from "./coach.ts";
import { Game, type GameOptions } from "./game.ts";
import { needle } from "./repairs.ts";

export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function tell(game: Game, text: string, ago = 0) {
  const orders = parseCommands(text.split(" "), true);
  if (!orders.length) throw new Error(`Gary does not understand "${text}"`);
  for (const { action, amount, said } of orders)
    game.order(action, amount, false, ago, said);
}

/** Plays by following the coach, with the delay of thinking and speaking. */
export function play(
  seed: number,
  delay: number,
  options?: Partial<GameOptions>,
) {
  const game = new Game(seeded(seed), options);
  let pending: { text: string; at: number } | null = null;
  let time = 0;
  let rest = 0;
  while (!game.result) {
    game.step(1 / 30);
    time += 1 / 30;
    if (pending && time >= pending.at) {
      tell(game, pending.text, delay);
      pending = null;
      rest = time + 0.4;
    }
    if (!pending && time >= rest) {
      const text = nextOrder(game);
      const { repair } = game;
      const wait =
        repair?.kind === "gauge" &&
        Math.abs(needle(repair.clock) - repair.green) > 0.1;
      if (text && !wait) pending = { text, at: time + delay };
    }
  }
  return { ...game.result, time, orders: game.orders, panic: game.panic, game };
}

export const flights = (
  delay: number,
  options?: Partial<GameOptions>,
  count = 100,
) => Array.from({ length: count }, (_, seed) => play(seed, delay, options));
export const report = (name: string, all: ReturnType<typeof flights>) => {
  const scores = all.map((f) => f.score).sort((a, b) => a - b);
  const points = all.map((f) => f.game.points).sort((a, b) => a - b);
  const count: Record<string, number> = {};
  for (const f of all) count[f.outcome] = (count[f.outcome] ?? 0) + 1;
  const mean = (pick: (f: (typeof all)[0]) => number) =>
    Math.round(all.reduce((sum, f) => sum + pick(f), 0) / all.length);
  console.log(
    name,
    JSON.stringify(count),
    `score ${scores[10]}/${scores[50]}/${scores[90]}`,
    `time ${mean((f) => f.time)}s orders ${mean((f) => f.orders)} panic ${mean((f) => f.panic)}`,
    `points ${points[10]}/${points[50]}/${points[90]}`,
  );
  return { count, median: scores[50] };
};
