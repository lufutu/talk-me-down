import assert from "node:assert/strict";
import { test } from "node:test";
import { Echo } from "./echo.ts";

const at = (text: string, start: number, step = 300) =>
  text.split(" ").map((word, i) => ({ text: word, at: start + i * step }));
const kept = (echo: Echo, words: { text: string; at: number }[]) =>
  echo
    .find(words)
    .flatMap((his, i) => (his ? [] : [words[i].text]))
    .join(" ");

test("drops what Gary says", () => {
  const echo = new Echo();
  echo.say("LEFT! It's happening!", 1000, 2000);
  assert.equal(kept(echo, at("Left, it's happening.", 1400)), "");
  assert.equal(kept(echo, at("Left", 1350)), "");
});

test("keeps the player who talks over him", () => {
  const echo = new Echo();
  echo.say("Going left! Say when!", 1000, 2200);
  assert.equal(kept(echo, at("Stop!", 1900)), "Stop!");
  assert.equal(
    kept(echo, at("Going left. Say when. Turn right", 1300)),
    "Turn right",
  );
});

test("keeps the same words later on", () => {
  const echo = new Echo();
  echo.say("Going left! Say when!", 1000, 2200);
  assert.equal(kept(echo, at("Going left", 4000)), "Going left");
});

test("a line that was cut off is not expected any more", () => {
  const echo = new Echo();
  echo.say("Pulling! Still pulling! Straight now!", 1000, 4000);
  echo.say("OK!", 1500, 1900);
  assert.equal(kept(echo, at("Straight", 3600)), "Straight");
});

test("keeps an order that shares one word with his line", () => {
  const echo = new Echo();
  echo.say("OK! I pulled it out!", 1000, 2600);
  for (let start = 1000; start < 3400; start += 100)
    assert.equal(kept(echo, at("Put it back.", start)), "Put it back.");
});

test("drops his line when a word of it was not heard", () => {
  const echo = new Echo();
  echo.say("Wheels are down! We have WHEELS!", 1000, 3000);
  const heard = [
    { text: "Wheels", at: 1330 },
    { text: "down.", at: 2000 },
  ];
  assert.equal(kept(echo, heard), "");
});
