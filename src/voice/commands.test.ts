import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCommands, TurnTracker } from "./commands.ts";

const say = (text: string, final = true) =>
  parseCommands(text.split(" "), final)
    .map((c) => (c.amount === "normal" ? c.action : `${c.action}:${c.amount}`))
    .join(" ");

const cases: [string, string][] = [
  ["Turn the wheel left. Gently!", "left:gentle"],
  ["Turn the wheel left gently", "left:gentle"],
  ["Hard right!", "right:hard"],
  ["Slap the pilot!", "slap"],
  ["Slap him. Hard!", "slap"],
  ["Hit him", "slap"],
  ["Hit it!", "hit"],
  ["Cut the red wire", "cut_red"],
  ["The blue one", "cut_blue"],
  ["Yellow", "cut_yellow"],
  ["There are two red wires, so cut the green one", "cut_green"],
  ["Don't cut the red wire", ""],
  ["Press the duck, then the moon", "press_duck press_moon"],
  ["Push the star", "press_star"],
  ["Shoo it away!", "pick_shoo"],
  ["Give them the chicken", "pick_chicken"],
  ["Pinch your nose", "pick_pinch"],
  ["I wish for sunshine", "pick_sunshine"],
  ["Press the dock.", "press_duck"],
  ["Pull the yoke!", "pull_out"],
  ["Pull it back a little", "up:gentle"],
  ["Slow down", "slower"],
  ["Calm down, Gary", "calm_down"],
  ["Speed up and turn right", "faster right"],
  ["Right, now pull up", "up"],
  ["That's right", ""],
  ["Right.", "right"],
  ["You have two minutes left", ""],
  ["Don't pull up", ""],
  ["Do not turn left, turn right", "right"],
  ["Stop turning left", "stop"],
  ["Stop! Level off", "stop level"],
  ["Left, left, left!", "left"],
  ["Turn left then gently push the nose down", "left down:gentle"],
  ["Bring the nose up", "up"],
  ["Are you all right?", ""],
  ["What a constructor", ""],
  ["Pull the yoke back", "up"],
  ["Pull the wheel gently", "up:gentle"],
  ["Put the yoke back on", "put_back"],
  ["Let go of the wheel", "let_go"],
  ["Hold the wheel", "hold"],
  ["Straighten out", "straight"],
  ["Level the wings", "straight"],
  ["Don't panic", "calm_down"],
  ["Look left", "look_left"],
  ["Put the wheels down", "gear"],
  ["Lower the landing gear", "gear"],
  ["You're doing great, Gary. Turn left", "comfort left"],
  ["That's not good", ""],
  ["Wake up the pilot", "wake"],
  ["Up! Up! Up!", "up"],
];
for (const [text, expected] of cases)
  test(text, () => assert.equal(say(text), expected));

test("bare words wait for the end of the sentence", () => {
  assert.equal(say("Right", false), "");
  assert.equal(say("Pull", false), "");
  assert.equal(say("Pull the yoke. Now", false), "pull_out");
  assert.equal(say("Turn right", false), "right");
});

test("a growing sentence runs each order once", () => {
  const tracker = new TurnTracker();
  const read = (text: string, final = false, turn = 0) =>
    tracker.read(turn, text.split(" "), final).map((c) => c.action + c.amount);
  assert.deepEqual(read("Turn"), []);
  assert.deepEqual(read("Turn left"), ["leftnormal"]);
  assert.deepEqual(read("Turn left"), []);
  assert.deepEqual(read("Turn left gently"), ["leftgentle"]);
  assert.deepEqual(read("Turn left gently and pull up"), ["upnormal"]);
  assert.deepEqual(read("Turn left gently and pull up.", true), []);
  assert.deepEqual(read("Turn left", false, 1), ["leftnormal"]);
});

test("a corrected transcript corrects the order", () => {
  const tracker = new TurnTracker();
  tracker.read(0, ["turn", "left"], false);
  assert.equal(tracker.read(0, ["turn", "right"], true)[0].action, "right");
});

test("an order is timed from the word that completes it", () => {
  const word = (text: string) => parseCommands(text.split(" "), true)[0].word;
  assert.equal(word("Turn left now"), 1);
  assert.equal(word("Turn left gently"), 2);
  assert.equal(word("Gently turn left"), 2);
});

test("words added in front do not repeat the orders after them", () => {
  const tracker = new TurnTracker();
  const read = (text: string, times: number[], final = false) =>
    tracker
      .read(0, text.split(" "), final, times)
      .map((command) => command.action);
  assert.deepEqual(read("Wheels down", [700, 1000]), ["gear"]);
  assert.deepEqual(read("Wheels down slow down", [700, 1000, 3700, 4000]), [
    "slower",
  ]);
  // Gary's "Wheels are down" turns up late, between the two orders.
  assert.deepEqual(
    read(
      "Wheels down wheels down slow down",
      [700, 1000, 2000, 2300, 3700, 4050],
      true,
    ),
    [],
  );
});

test("an order can come back after another one", () => {
  const tracker = new TurnTracker();
  const times = [300, 600, 2000, 2300, 4000, 4300];
  const read = (text: string, final = false) =>
    tracker.read(0, text.split(" "), final, times).map(({ action }) => action);
  assert.deepEqual(read("turn left"), ["left"]);
  assert.deepEqual(read("turn left pull up"), ["up"]);
  assert.deepEqual(read("turn left pull up turn left", true), ["left"]);
});
