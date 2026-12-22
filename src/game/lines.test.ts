import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parseCommands } from "../voice/commands.ts";
import { LINES } from "./lines.ts";

const all = Object.entries(LINES).flatMap(([key, lines]) =>
  lines.map((text, i) => ({ key, text, clip: `${key}-${i}` })),
);

test("Gary never says somebody else's order", () => {
  for (const { key, text } of all) {
    const words = text.split(" ");
    for (let end = 1; end <= words.length; end++)
      for (const final of [false, true])
        for (const { action } of parseCommands(words.slice(0, end), final))
          assert.equal(action, key, `"${text}" would be heard as ${action}`);
  }
});

test("every line is recorded", () => {
  const folder = new URL("../../public/gary/", import.meta.url);
  const made = JSON.parse(
    readFileSync(new URL("lines.json", folder), "utf8"),
  ) as Record<string, string>;
  for (const { clip, text } of all) {
    assert.equal(made[clip], text, `Run "npm run gary" for ${clip}`);
    assert.ok(existsSync(new URL(`${clip}.mp3`, folder)), clip);
  }
});
