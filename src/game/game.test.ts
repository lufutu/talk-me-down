import assert from "node:assert/strict";
import { test } from "node:test";
import { nextOrder } from "./coach.ts";
import { Game } from "./game.ts";
import type { Mode } from "./modes.ts";
import { MOUNTAIN } from "./plane.ts";
import { newRepair, repairOrder } from "./repairs.ts";
import { flights, report, seeded, tell } from "./robot.ts";
import { SITUATIONS, type SituationKey } from "./situations.ts";

/** A flight with nothing special about it. */
const quiet = (seed: number, mode: Mode = "normal") =>
  new Game(seeded(seed), { mode, skies: ["clear"], twist: "socks" });

test("following the coach lands the plane", () => {
  const quick = report("quick player", flights(1.2));
  const slow = report("slow player ", flights(2.4));
  // Some of it is luck now: things in the way, and who comes to chase them.
  assert.ok((quick.count.runway ?? 0) >= 72);
  assert.ok(quick.median >= 75);
  assert.ok((slow.count.runway ?? 0) + (slow.count.grass ?? 0) >= 65);
});

test("saying nothing never lands on the runway", () => {
  for (let seed = 0; seed < 20; seed++) {
    const game = new Game(seeded(seed));
    while (!game.result) game.step(1 / 30);
    assert.notEqual(game.result.outcome, "runway");
  }
});

test("pull the yoke: it comes out and steering does nothing", () => {
  const game = quiet(1);
  tell(game, "Pull the yoke!");
  assert.equal(game.hands, "yoke_out");
  tell(game, "Turn left");
  assert.equal(game.plane.target.roll, 0);
  tell(game, "Put it back");
  tell(game, "Turn left");
  assert.equal(game.plane.target.roll, -24);
});

test("calm down makes it worse, kind words help once", () => {
  const game = quiet(1);
  const before = game.panic;
  tell(game, "Calm down");
  assert.ok(game.panic > before);
  tell(game, "You're doing great");
  const after = game.panic;
  assert.ok(after < before);
  tell(game, "Good job");
  assert.ok(after - game.panic < 3);
});

test("a full panic makes Gary hide until someone is nice", () => {
  const game = quiet(1);
  game.panic = 99.99;
  game.step(0.1);
  assert.ok(game.hiding > 0);
  tell(game, "Turn left");
  assert.equal(game.plane.target.roll, 0);
  tell(game, "You're doing great");
  for (let i = 0; i < 20; i++) game.step(0.05);
  assert.equal(game.hiding, 0);
});

test("a panicking Gary does too much", () => {
  const game = quiet(1);
  game.panic = 80;
  tell(game, "Turn left gently");
  assert.equal(game.plane.target.roll, -24);
});

test("the same order again means more, a corrected one does not", () => {
  const game = quiet(1);
  game.order("left", "gentle");
  game.order("left", "gentle");
  assert.equal(game.plane.target.roll, -22);
  game.order("stop", "normal");
  game.order("left", "normal");
  game.order("left", "gentle", true);
  assert.equal(game.plane.target.roll, -11);
});

test("a slap wakes the pilot, he flies for a while, then he is gone", () => {
  const game = quiet(3);
  tell(game, "Slap the pilot");
  assert.equal(game.pilot.state, "asleep");
  for (let t = 0; t < 1; t += 0.05) game.step(0.05);
  assert.equal(game.pilot.state, "awake");
  const off = Math.abs(game.plane.x);
  tell(game, "Turn left");
  assert.ok(game.line.clip.startsWith("pilot_has_it"));
  for (let t = 0; t < 13; t += 0.05) game.step(0.05);
  assert.notEqual(game.pilot.state, "awake");
  assert.ok(Math.abs(game.plane.x) < off);
});

test("a slap with the yoke knocks him out", () => {
  const game = quiet(3);
  tell(game, "Pull the yoke!");
  tell(game, "Slap him");
  for (let t = 0; t < 1; t += 0.05) game.step(0.05);
  assert.equal(game.pilot.state, "out");
});

test("the manual is always right", () => {
  for (let seed = 0; seed < 300; seed++)
    for (const kind of ["wires", "buttons"] as const) {
      const game = quiet(seed);
      game.repair = newRepair(kind, seeded(seed));
      for (let i = 0; i < 3 && game.repair; i++)
        tell(game, repairOrder(game.repair));
      assert.equal(game.fixed, 1);
    }
});

test("a wrong wire hurts, and a missed repair costs points", () => {
  const game = quiet(1);
  game.repair = {
    kind: "wires",
    left: 5,
    wires: ["red", "blue", "green"],
    rule: "",
    answer: "blue",
    cut: [],
  };
  const before = game.panic;
  tell(game, "Cut the red wire");
  assert.ok(game.panic > before);
  assert.ok(game.repair);
  for (let t = 0; t < 6; t += 0.05) game.step(0.05);
  assert.equal(game.failed, 1);
});

test("on opposite day left is right", () => {
  const game = quiet(1, "opposite");
  tell(game, "Turn left");
  assert.ok(game.plane.target.roll > 20);
});

test("every choice does something, and Gary decides when nobody does", () => {
  for (const key of Object.keys(SITUATIONS) as SituationKey[])
    for (const { say } of SITUATIONS[key].choices)
      for (let seed = 0; seed < 25; seed++) {
        const game = quiet(seed);
        game.situation = { key, left: 9 };
        const { id } = game.line;
        tell(game, say);
        assert.equal(game.situation, null, say);
        assert.ok(game.line.id > id);
        assert.ok(game.points > 0 || game.streak === 0);
      }
  const game = quiet(1);
  game.situation = { key: "goose", left: 0.1 };
  game.step(0.2);
  assert.equal(game.situation, null);
  assert.equal(game.points, 0);
});

test("a clover turns bad luck into good luck", () => {
  for (let seed = 0; seed < 40; seed++) {
    const game = quiet(seed);
    game.situation = { key: "phone", left: 9 };
    tell(game, "Answer it");
    assert.equal(game.line.clip, "mom_good-0");
  }
});

test("the combo grows, and a bad ending breaks it", () => {
  const game = quiet(1);
  game.streak = 4;
  assert.equal(game.combo, 3);
  game.clovers = 0;
  for (let i = 0; i < 40 && game.streak; i++) {
    game.situation = { key: "meal", left: 9 };
    tell(game, "Give them the fish");
  }
  assert.equal(game.combo, 1);
});

test("the same kind words do not work twice", () => {
  const game = quiet(1);
  game.panic = 60;
  tell(game, "Good job");
  assert.equal(game.panic, 44);
  for (let t = 0; t < 7; t += 0.1) game.step(0.1);
  const before = game.panic;
  tell(game, "Good job");
  assert.ok(before - game.panic <= 3);
});

test("no two flights bring the same trouble", () => {
  const stories = new Set<string>();
  for (const { game } of flights(1.5, {}, 40))
    stories.add([...game.done.keys()].join());
  assert.equal(stories.size, 40);
});

test("fuel from the sky never makes a flight too long for the radio", () => {
  for (const { game } of flights(1.5, {}, 60)) assert.ok(game.clock < 196);
});

test("steering well and repeating one kind sentence is not enough", () => {
  let runway = 0;
  for (let seed = 0; seed < 60; seed++) {
    const game = new Game(seeded(seed));
    let next = 0;
    while (!game.result) {
      game.step(1 / 30);
      if (game.clock < next) continue;
      // This player does not even look at the trouble.
      const { situation, repair, hiccups } = game;
      Object.assign(game, { situation: null, repair: null, hiccups: false });
      const steering = nextOrder(game);
      const nice = game.hiding > 0 || game.panic > 68;
      Object.assign(game, { situation, repair, hiccups });
      if (!steering) continue;
      tell(game, nice ? "You're doing great" : steering);
      next = game.clock + 1.9;
    }
    if (game.result.outcome === "runway") runway++;
  }
  assert.ok(runway < 30, `${runway} of 60 found the runway`);
});

test("flying past the airport ends in the mountain, after a warning", () => {
  const game = quiet(1);
  Object.assign(game.plane, { x: 0, z: -500, altitude: 900, heading: 0 });
  Object.assign(game.plane, { roll: 0, target: { ...game.plane.target } });
  game.plane.target.roll = 0;
  let warned = 0;
  while (!game.result) {
    game.step(1 / 30);
    if (!warned && game.line.clip === "mountain_ahead-0") warned = game.clock;
  }
  assert.equal(game.result.outcome, "mountain");
  assert.ok(game.plane.z < MOUNTAIN);
  assert.ok(warned && game.clock - warned > 15, "too late to do anything");
});

test("trouble comes in both halves of the flight, at no fixed time", () => {
  const starts: number[] = [];
  const firsts = new Set<number>();
  for (let seed = 0; seed < 40; seed++) {
    const game = new Game(seeded(seed), { skies: ["clear"], twist: "socks" });
    let before = false;
    let first = true;
    let next = 0;
    while (!game.result) {
      game.step(1 / 30);
      const now = !!(game.situation || game.repair);
      if (now && !before) {
        starts.push(game.plane.z);
        if (first) firsts.add(Math.round(game.clock));
        first = false;
      }
      before = now;
      const text = game.clock > next && nextOrder(game);
      if (!text) continue;
      tell(game, text);
      next = game.clock + 1.8;
    }
  }
  const late = starts.filter((z) => z < 3800).length / starts.length;
  assert.ok(late > 0.35 && late < 0.65, `${late} of the trouble is late`);
  assert.ok(firsts.size > 8, "the first one always comes at the same time");
});

test("the radar starts empty, and nothing comes up in a heap", () => {
  for (let seed = 0; seed < 40; seed++) {
    const game = quiet(seed);
    assert.equal(game.finds.length + game.cells.length, 0);
    while (!game.result) {
      const known = game.finds.length + game.cells.length;
      game.step(1 / 30);
      if (game.finds.length + game.cells.length === known) continue;
      const waiting = game.finds.filter(({ taken }) => !taken);
      const [last, ...rest] = [...waiting, ...game.cells].sort(
        (a, b) => a.age - b.age,
      );
      assert.ok(last.z < game.plane.z - 800, "it came up too close");
      for (const other of rest) assert.ok(Math.abs(other.z - last.z) > 400);
    }
  }
});
