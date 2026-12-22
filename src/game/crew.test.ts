import assert from "node:assert/strict";
import { test } from "node:test";
import { kindness, nextOrder } from "./coach.ts";
import {
  ALL_JOBS,
  ALL_PLACES,
  ALL_THINGS,
  crewEnding,
  prankText,
  pushOf,
  type Job,
} from "./crew.ts";
import { Game } from "./game.ts";
import { newRepair } from "./repairs.ts";
import { seeded, tell } from "./robot.ts";
import { SITUATIONS } from "./situations.ts";

const quiet = (seed: number) =>
  new Game(seeded(seed), { mode: "normal", skies: ["clear"], twist: "socks" });

/** The coach comforts Gary all day long. A player also has to fly. */
let comforted = 0;
function think(game: Game) {
  if (game.clock < comforted) comforted = 0;
  const text = nextOrder(game);
  if (text !== kindness(game) || game.hiding > 0) return text;
  if (game.clock - comforted > 7) {
    comforted = game.clock;
    return text;
  }
  const { panic } = game;
  game.panic = 50;
  const order = nextOrder(game);
  game.panic = panic;
  return order;
}

/** Flies with the coach while a crew works, or does not. */
function fly(
  seed: number,
  jobs: Job[],
  {
    workEvery = 0,
    prankEvery = 0,
  }: { workEvery?: number; prankEvery?: number },
) {
  const random = seeded(seed + 1000);
  const any = <T>(list: readonly T[]) =>
    list[Math.floor(random() * list.length)];
  const game = new Game(seeded(seed));
  game.hire(jobs);
  let [order, work, prank] = [1.2, 3, 8];
  while (!game.result) {
    game.step(1 / 30);
    if (game.clock > order) {
      const text = think(game);
      order = game.clock + 1.4;
      if (text && game.repair?.kind !== "gauge") tell(game, text);
      else if (game.repair) game.lendHand("hit");
    }
    if (workEvery && game.clock > work) {
      work = game.clock + workEvery;
      for (const job of jobs) game.work(job, random() < 0.85);
    }
    if (prankEvery && game.clock > prank) {
      prank = game.clock + prankEvery;
      game.prank(any(ALL_THINGS), any(ALL_PLACES));
    }
  }
  return game;
}
const many = (
  ...rest: Parameters<typeof fly> extends [number, ...infer R] ? R : never
) => Array.from({ length: 60 }, (_, seed) => fly(seed, ...rest));
const safe = (all: Game[]) =>
  all.filter(({ result }) => result!.outcome === "runway").length;

test("a crew that works together gets home, saboteurs do not", () => {
  const good = many(ALL_JOBS, { workEvery: 5 });
  const spy = many(ALL_JOBS, { workEvery: 5, prankEvery: 16 });
  const war = many(ALL_JOBS, { prankEvery: 2.5 });
  const mean = (all: Game[]) =>
    Math.round(all.reduce((sum, { points }) => sum + points, 0) / all.length);
  for (const prankEvery of [2, 3, 4, 6, 9]) {
    const count: Record<string, number> = {};
    for (const { result } of many(ALL_JOBS, { prankEvery }))
      count[result!.outcome] = (count[result!.outcome] ?? 0) + 1;
    console.log(`a prank every ${prankEvery}s, no work`, JSON.stringify(count));
  }
  console.log(
    `crew of 60 flights: good ${safe(good)} (${mean(good)}), one spy ${safe(spy)} (${mean(spy)}), war ${safe(war)} (${mean(war)})`,
    new Set(war.map(({ result }) => result!.outcome)),
  );
  assert.ok(safe(good) >= 48);
  assert.ok(safe(spy) >= 25);
  assert.ok(safe(war) < safe(spy) && safe(war) <= 30);
});

test("a flight without friends has no jobs and nothing to gain from them", () => {
  const game = quiet(1);
  for (let i = 0; i < 600; i++) game.step(1 / 30);
  assert.equal(game.care.size, 0);
  assert.equal(game.united, false);
  assert.equal(game.tally.crew, 0);
});

test("work fills a bar, and only for a job that somebody has", () => {
  const game = quiet(1);
  game.hire(["engine"]);
  for (let i = 0; i < 900; i++) game.step(1 / 30);
  const before = game.care.get("engine")!;
  assert.ok(before < 25);
  assert.equal(game.work("engine", true), true);
  assert.ok(game.care.get("engine")! > before);
  assert.equal(game.work("cabin", true), false);
  const left = game.care.get("engine");
  game.hire([]);
  assert.equal(game.care.size, 0);
  game.hire(["engine"]);
  assert.equal(game.care.get("engine"), left);
});

test("every thing in every place does something of its own", () => {
  const texts = new Set<string>();
  for (const thing of ALL_THINGS)
    for (const place of ALL_PLACES) {
      const game = quiet(3);
      for (let i = 0; i < 90; i++) game.step(1 / 30);
      const picture = () =>
        JSON.stringify([
          game.plane,
          game.panic,
          game.blind,
          game.timeLeft,
          game.disco,
          game.hands,
          game.pilot,
          game.situation,
        ]);
      const before = picture();
      assert.equal(game.prank(thing, place), true);
      const changed = picture() !== before;
      assert.ok(changed, `${thing} ${place}`);
      assert.ok(Object.keys(pushOf(thing, place)).length > 0);
      texts.add(prankText(thing, place));
    }
  assert.equal(texts.size, 126);
});

test("no pranks when the ground is close or the flight is over", () => {
  const game = quiet(1);
  game.plane.z = 600;
  assert.equal(game.prank("goose", "engine"), false);
  game.plane.z = 4000;
  game.plane.altitude = 90;
  assert.equal(game.prank("goose", "engine"), false);
  assert.equal(game.pranks.length, 0);
});

test("friends can repair what is broken", () => {
  for (const kind of ["wires", "buttons", "gauge"] as const) {
    const game = quiet(5);
    const repair = newRepair(kind, seeded(4));
    game.repair = repair;
    const parts =
      repair.kind === "wires"
        ? [repair.answer]
        : repair.kind === "buttons"
          ? [...repair.order]
          : ["hit", "hit"];
    for (const part of parts) assert.equal(game.lendHand(part), true);
    assert.equal(game.repair, null);
    assert.equal(game.fixed, 1);
    assert.equal(game.lendHand("hit"), false);
  }
});

test("friends vote for what Gary does when nobody answers", () => {
  const { choices } = SITUATIONS.goose;
  const wanted = choices[1];
  for (let seed = 0; seed < 12; seed++) {
    const game = quiet(seed);
    game.prank("goose", "cabin");
    assert.equal(game.situation?.key, "goose");
    game.votes = [wanted.pick, wanted.pick, choices[0].pick];
    while (game.situation) game.step(1 / 30);
    const lines = wanted.outcomes.map(({ line }) => line);
    assert.ok(lines.some((line) => game.done.has(line)));
  }
});

test("the endings are all different and have no holes", () => {
  const endings = new Set<string>();
  const outcomes = [
    "runway",
    "grass",
    "water",
    "fuel",
    "missed",
    "mountain",
  ] as const;
  for (const outcome of outcomes) {
    for (const thing of ALL_THINGS)
      for (const place of ALL_PLACES) {
        const { title, note } = crewEnding(outcome, {
          thing,
          place,
          together: 0,
        })!;
        assert.ok(!/[{}]/.test(title + note));
        assert.ok(title.length < 40, title);
        endings.add(title + note);
      }
    const nice = { thing: null, place: null, together: 0.6 };
    endings.add(crewEnding(outcome, nice)!.title);
  }
  assert.equal(endings.size, 762);
  const alone = { thing: null, place: null, together: 0 };
  assert.equal(crewEnding("runway", alone), null);
});
