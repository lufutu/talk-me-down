import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_ENDINGS, ENDINGS } from "./endings.ts";
import { Game } from "./game.ts";
import {
  ALL_HAZARDS,
  CHASERS,
  HAZARDS,
  highLine,
  lowLine,
  plan,
  type Hazard,
  type HazardKind,
} from "./hazards.ts";
import { play, seeded } from "./robot.ts";

/** A flight with one thing in the way and no other trouble. */
function meet(kind: HazardKind, seed: number) {
  const game = new Game(seeded(seed), { skies: ["clear"], twist: "socks" });
  const { plane } = game;
  const { tall, run } = HAZARDS[kind];
  game.clovers = 0;
  Object.assign(plane, { x: 0, z: 5000, heading: 0, roll: 0, altitude: 1200 });
  const spot: Hazard = {
    kind,
    x: 0,
    // 14 seconds away, about when the camera in the nose shows it
    z: 5000 - 14 * (72 + run),
    low: tall ? 1100 - tall : 0,
    high: tall ? 1100 + tall : 1400,
    drift: 0,
    age: 0,
    passed: false,
    fate: "waits",
    way: null,
  };
  game.hazards.push(spot);
  return { game, spot };
}

test("the things in the way are other ones every time, with room between", () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 40; seed++) {
    const list = plan(seeded(seed), 4);
    assert.equal(new Set(list.map(({ kind }) => kind)).size, 4);
    for (let i = 1; i < list.length; i++)
      assert.ok(list[i - 1].z - list[i].z >= 1000);
    seen.add(list.map(({ kind }) => kind).join());
  }
  assert.ok(seen.size > 25);
});

test("everything in the way is seen in time, and saying dodge helps", () => {
  for (const kind of ALL_HAZARDS) {
    let missed = 0;
    for (let seed = 0; seed < 20; seed++) {
      const { game, spot } = meet(kind, seed);
      for (let t = 0; !spot.passed && !game.result && t < 900; t++) {
        // Somebody who only ever says this, every two seconds
        if (t % 40 === 20 && game.threat) game.order("dodge", "normal");
        game.step(0.05);
      }
      if (spot.fate === "missed") missed++;
    }
    assert.ok(missed >= 12, `${kind}: ${missed} of 20`);
  }
});

test("nobody does anything, and it hits", () => {
  const ends = new Set<string>();
  for (const kind of ALL_HAZARDS)
    for (let seed = 0; seed < 12; seed++) {
      const { game, spot } = meet(kind, seed);
      Object.assign(spot, { low: 0, high: 3000, z: 4600 });
      for (let t = 0; !spot.passed && t < 300 && !game.result; t++)
        game.step(0.05);
      assert.equal(spot.fate, "hit");
      if (game.result) ends.add(game.result.outcome);
    }
  assert.deepEqual([...ends].sort(), [...ALL_HAZARDS].sort());
});

test("too low or too high for too long, and somebody comes", () => {
  for (const zone of ["low", "high"] as const) {
    const caught = new Set<string>();
    for (let seed = 0; seed < 12; seed++) {
      const game = new Game(seeded(seed), { twist: "socks" });
      const { plane } = game;
      const stay = () => {
        plane.z = 4000;
        plane.altitude =
          zone === "low" ? lowLine(4000) - 60 : highLine(4000) + 100;
      };
      for (let t = 0; t < 60 && !game.chaser; t++) {
        stay();
        game.step(0.05);
      }
      assert.equal(game.chaser && CHASERS[game.chaser.key], zone);
      if (seed % 2) {
        // Back to where a plane should be, and it gives up.
        for (let t = 0; t < 200 && game.chaser; t++) {
          plane.z = 4000;
          plane.altitude = (lowLine(4000) + highLine(4000)) / 2;
          game.step(0.05);
        }
        assert.equal(game.chaser, null);
        continue;
      }
      for (let t = 0; t < 1200 && !game.result; t++) {
        stay();
        game.clovers = 0;
        game.timeLeft = 60;
        game.step(0.05);
      }
      assert.ok(game.result);
      caught.add(game.result.outcome);
    }
    assert.ok([...caught].every((key) => key in CHASERS));
  }
});

test("twenty flights in a row hardly ever end the same way", () => {
  const known = new Set<string>();
  const last: string[] = [];
  for (let seed = 0; seed < 20; seed++) {
    const { ending, outcome } = play(500 + seed, 1.6, { known });
    assert.equal(ENDINGS[ending].of, outcome);
    assert.notEqual(ending, last.at(-1));
    known.delete(ending);
    known.add(ending);
    last.push(ending);
  }
  assert.ok(known.size >= 12, `${known.size}: ${last.join()}`);
});

test("every ending has its own title and a hint", () => {
  const titles = ALL_ENDINGS.map((key) => ENDINGS[key].title);
  assert.equal(new Set(titles).size, titles.length);
  for (const key of ALL_ENDINGS) assert.ok(ENDINGS[key].hint);
});
