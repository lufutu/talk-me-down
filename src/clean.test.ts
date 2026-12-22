import assert from "node:assert/strict";
import { test } from "node:test";
import { clean } from "./clean.ts";

test("what a friend typed does not leave the browser", () => {
  const error = clean(
    '[CONVEX M(lobby:say)] ArgumentValidationError: Value does not match validator.\nPath: .text\nValue: "call me at my mom\'s"\nValidator: v.string()',
  );
  assert.match(error, /lobby:say/);
  assert.match(error, /v\.string/);
  assert.doesNotMatch(error, /mom/);
});

test("links lose the code of the flight and the token", () => {
  assert.equal(
    clean("Failed: https://talkmedown.lufutu.com/?crew=ABCDEF now"),
    "Failed: https://talkmedown.lufutu.com/ now",
  );
  assert.equal(
    clean("wss://streaming.assemblyai.com/v3/ws?token=abc&mode=x"),
    "wss://streaming.assemblyai.com/v3/ws",
  );
});

test("emails, quoted text and long keys go", () => {
  assert.equal(
    clean(`gary@carpets.com said "hello there" with ${"a1".repeat(16)}`),
    "[email] said [text] with [key]",
  );
});

test("a normal error stays as it is", () => {
  const error = "Cannot read properties of undefined (reading 'filter')";
  assert.equal(clean(error), error);
  assert.equal(clean("WebGL context lost"), "WebGL context lost");
});
