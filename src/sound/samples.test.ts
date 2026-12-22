import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";
import { ENDINGS, TUNES } from "./music.ts";
import { LOOPS, SAMPLES } from "./samples.ts";

test("every sound has a file, and every file is used", () => {
  const all = {
    sounds: [...Object.keys(SAMPLES), ...LOOPS],
    music: [...Object.keys(TUNES), ...ENDINGS],
  };
  for (const [folder, names] of Object.entries(all)) {
    const files = readdirSync(
      new URL(`../../public/${folder}/`, import.meta.url),
    );
    assert.deepEqual(files.sort(), names.map((name) => `${name}.mp3`).sort());
  }
});
