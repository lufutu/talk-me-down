import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCommands } from "../voice/commands.ts";
import { topicOf } from "./chatter.ts";
import { Game } from "./game.ts";

/** Says it like the page does, and returns which line Gary answers with. */
function hears(text: string, game = new Game(() => 0.5)) {
  const before = game.line.id;
  const used = parseCommands(text.split(" "), true).filter(
    ({ action, amount, said }) => game.order(action, amount, false, 0, said),
  );
  if (!used.length) game.mumble(text);
  return game.line.id === before ? "" : game.line.clip.replace(/-\d+$/, "");
}

test("Gary answers what silly talk is about", () => {
  const talk: Record<string, string> = {
    "What's your name?": "chat_name",
    "Who are you?": "chat_name",
    "How old are you, Gary?": "chat_age",
    "How are you?": "chat_how_are_you",
    "What’s up, Gary?": "chat_how_are_you",
    "Where are you from?": "chat_home",
    "Are you married?": "chat_wife",
    "I love you.": "chat_love",
    "Shut up!": "chat_rude",
    "You are an idiot.": "chat_rude",
    "Oh, f*** this.": "chat_swear",
    "You're fired!": "chat_fired",
    "Are we going to die?": "chat_die",
    "Do you like pizza?": "chat_food",
    "Hold my beer.": "chat_drink",
    "Do you have a carpet for me?": "chat_carpet",
    "Give me all your money!": "chat_money",
    "All right, tell me a joke.": "chat_joke",
    "Sing me a song.": "chat_music",
    "I need to pee.": "chat_toilet",
    "Do you have a dog?": "chat_animal",
    "My cat is faster than you.": "chat_animal",
    "Meow meow.": "chat_noise",
    "What is the meaning of life?": "chat_life",
    "Blah blah blah.": "chat_blah",
    "Hello!": "chat_hello",
    "Thank you, Gary.": "chat_thanks",
    "Why?": "chat_why",
    "Are you a robot?": "chat_robot",
    "Can you swim?": "chat_maybe",
    "I left my keys at the office.": "chat_you",
  };
  for (const [text, line] of Object.entries(talk))
    assert.equal(hears(text), line, text);
});

test("words about nothing he knows still confuse him", () => {
  assert.equal(topicOf("Purple elbows forever."), null);
  assert.equal(hears("Purple elbows forever."), "confused");
  assert.equal(hears("Hmm."), "");
});

test("an order is still an order", () => {
  assert.equal(hears("Turn left, you idiot!"), "left");
  assert.equal(hears("Gary, hold on!"), "hold");
  assert.equal(hears("Go faster!"), "faster");
  assert.equal(hears("Hit it!"), "nothing_to_fix");
});

test("a new topic is worth a little, the same one is not", () => {
  const game = new Game(() => 0.5);
  hears("Do you like pizza?", game);
  const { points } = game;
  assert.ok(points > 0);
  hears("I want more pizza.", game);
  assert.equal(game.points, points);
});
