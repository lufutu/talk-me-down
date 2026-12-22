import assert from "node:assert/strict";
import { test } from "node:test";
import { Game } from "./game.ts";
import { GREEN_HALF, needle, newRepair } from "./repairs.ts";
import { seeded } from "./robot.ts";

const FRAME = 1 / 60;
const isGreen = (game: Game) => {
  const { repair } = game;
  return (
    repair?.kind === "gauge" &&
    Math.abs(needle(repair.clock) - repair.green) <= GREEN_HALF
  );
};
function coughing(seed: number) {
  const game = new Game(seeded(seed), {
    mode: "normal",
    skies: ["clear"],
    twist: "socks",
  });
  game.repair = newRepair("gauge", seeded(seed));
  return game;
}
const hits = (game: Game) => {
  assert.equal(game.repair?.kind, "gauge");
  return game.repair?.kind === "gauge" ? game.repair.hits : 0;
};
const wait = (game: Game, seconds: number) => {
  for (let t = 0; t < seconds; t += FRAME) game.step(FRAME);
};
/** Waits for the needle to come into (or leave) the green. */
const until = (game: Game, green: boolean) => {
  for (let i = 0; i < 600 && isGreen(game) !== green; i++) game.step(FRAME);
  assert.equal(isGreen(game), green);
};

test("a shout in the green counts, however late the word arrives", () => {
  for (let seed = 0; seed < 20; seed++)
    for (const late of [0.3, 0.8, 1.4, 1.9]) {
      const game = coughing(seed);
      until(game, false);
      until(game, true);
      wait(game, 0.2);
      game.voice();
      wait(game, late);
      // The speech service is often wrong about when the word was said.
      game.order("hit", "normal", false, late - 0.9);
      assert.equal(hits(game), 1, `seed ${seed}, ${late} s late`);
    }
});

test("the needle stops for a shout in the green, and goes on without a word", () => {
  const game = coughing(3);
  until(game, false);
  until(game, true);
  game.voice();
  const stopped = game.repair?.kind === "gauge" && game.repair.clock;
  wait(game, 1);
  assert.equal(game.repair?.kind === "gauge" && game.repair.clock, stopped);
  wait(game, 1.5);
  assert.notEqual(game.repair?.kind === "gauge" && game.repair.clock, stopped);
});

test("a shout far from the green still misses", () => {
  const game = coughing(3);
  until(game, true);
  until(game, false);
  wait(game, 0.45);
  assert.equal(isGreen(game), false);
  game.voice();
  wait(game, 0.6);
  game.order("hit", "normal", false, 0.6);
  assert.equal(hits(game), 0);
});

test("one shout is one hit, even when it says it twice", () => {
  const game = coughing(5);
  until(game, true);
  game.voice();
  wait(game, 0.7);
  game.order("hit", "normal", false, 0.7);
  game.order("hit", "normal", false, 0.2);
  assert.equal(hits(game), 1);
});

test("while the needle waits, a misheard word is a hit", () => {
  const game = coughing(5);
  game.mumble("Peep peep!");
  assert.equal(hits(game), 0);
  until(game, false);
  until(game, true);
  game.voice();
  wait(game, 0.7);
  game.mumble("Peep peep!");
  assert.equal(hits(game), 1);
});
