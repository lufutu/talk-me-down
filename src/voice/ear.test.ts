import assert from "node:assert/strict";
import { test } from "node:test";
import { Ear } from "./ear.ts";

/** The blocks where somebody started to talk. */
const starts = (peaks: number[]) => {
  const ear = new Ear();
  return peaks.flatMap((peak, i) => (ear.hear(peak) ? [i] : []));
};
const quiet = Array<number>(20).fill(0.01);

test("the first loud block after a pause is the start", () => {
  assert.deepEqual(starts([...quiet, 0.4, 0.5, 0.3, ...quiet, 0.4]), [20, 43]);
});

test("a short gap inside a sentence is not a new start", () => {
  assert.deepEqual(starts([...quiet, 0.4, 0.02, 0.02, 0.4]), [20]);
});

test("a noisy room is not a voice, and a voice is still heard over it", () => {
  const rain = Array.from({ length: 60 }, (_, i) => 0.03 + (i % 3) * 0.005);
  assert.deepEqual(starts([...rain, 0.4]), [60]);
});
