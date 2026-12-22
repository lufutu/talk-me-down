import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL_WEATHER, MODES, mix, rollSkies, type Mode } from "./modes.ts";
import { flights, report, seeded } from "./robot.ts";
import { ALL_TWISTS } from "./situations.ts";

const dry = (name: string, all: ReturnType<typeof flights>) => {
  const { count } = report(name.padEnd(20), all);
  const safe = (count.runway ?? 0) + (count.grass ?? 0);
  assert.ok(safe >= all.length * 0.78, `${name}: only ${safe} are dry`);
};

for (const mode of Object.keys(MODES) as Mode[])
  test(`${mode} can be landed`, () => dry(mode, flights(1.5, { mode })));

test("every weather can be landed", () => {
  for (const sky of ALL_WEATHER) dry(sky, flights(1.5, { skies: [sky] }, 50));
});

test("every twist can be landed", () => {
  for (const twist of ALL_TWISTS) dry(twist, flights(1.5, { twist }, 50));
});

test("the weather comes in all kinds of pairs", () => {
  const random = seeded(4);
  const seen = new Set<string>();
  for (let i = 0; i < 600; i++) {
    const skies = rollSkies(random, "normal", ["fog"]);
    assert.ok(skies.length > 0 && skies.length < 3);
    assert.ok(!skies.includes("fog"));
    if (skies.length > 1) assert.ok(!skies.includes("clear"));
    assert.ok(mix(skies).grip > 0.5);
    seen.add([...skies].sort().join());
  }
  assert.ok(seen.size > 15, `only ${seen.size}`);
});
