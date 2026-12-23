import assert from "node:assert/strict";
import { test } from "node:test";
import { looseOnes, restore, withFlight, type Entry } from "./records.ts";

const flown = (change: Partial<Entry> = {}) => ({
  flight: 1,
  ending: "really" as const,
  grade: "A",
  points: 9000,
  mode: "normal" as const,
  skies: ["fog" as const],
  trust: 80,
  combo: 3,
  slaps: 2,
  fixed: 1,
  crew: [],
  helped: false,
  stickers: ["landed" as const],
  ...change,
});

test("a passport from before still works", () => {
  const old = { flights: 7, best: 12000, stickers: ["cow", "nonsense"] };
  const records = restore(old as object);
  assert.equal(records.flights, 7);
  assert.equal(records.best, 12000);
  assert.deepEqual(records.stickers, ["cow"]);
  assert.deepEqual(looseOnes(records), [{ key: "cow", left: 1 }]);
  assert.deepEqual(records.log, []);
});

test("rubbish in the storage does no harm", () => {
  for (const bad of [
    {},
    { stickers: "x", log: 5, stuck: null, bests: null },
    { log: [null, { ending: "nope" }, { ending: "really", mode: "x" }] },
    { stickers: ["cow"], stuck: [null, { key: "cow", x: null, y: 1 }] },
  ]) {
    const records = restore(bad as object);
    assert.deepEqual(records.log, []);
    assert.deepEqual(records.stuck, []);
  }
});

test("a flight leaves a stamp, records and stickers", () => {
  const first = withFlight(restore({}), flown(), 2);
  assert.deepEqual(first.entry.fresh, ["landed"]);
  assert.ok(first.isNew && first.entry.isBest);
  assert.equal(first.records.log[0].no, 0);
  assert.deepEqual(first.records.bests, {
    ...{ combo: 3, slaps: 2, fixed: 1, trust: 80, dodged: 2, safe: 1 },
  });
  const next = flown({ flight: 2, points: 500, ending: "wet", trust: 99 });
  const second = withFlight(first.records, next);
  assert.deepEqual(second.entry.fresh, []);
  assert.ok(!second.entry.isBest);
  assert.equal(second.records.best, 9000);
  // Nobody trusts somebody who lands in the sea
  assert.equal(second.records.bests.trust, 80);
  assert.equal(second.records.bests.safe, 1);
  assert.equal(second.records.copies.landed, 2);
});

test("the same flight counts once", () => {
  const { records } = withFlight(restore({}), flown());
  const again = withFlight(records, flown());
  assert.equal(again.records, records);
  assert.equal(again.entry, records.log[0]);
  assert.ok(!again.isNew);
});

test("helping gives a stamp and stickers, but no records", () => {
  const { records, entry } = withFlight(
    restore({ best: 100 }),
    flown({ helped: true, crew: ["Mia"] }),
  );
  assert.ok(!entry.isBest);
  assert.equal(records.best, 100);
  assert.equal(records.flights, 0);
  assert.equal(records.stamps, 1);
  assert.deepEqual(records.stickers, ["landed"]);
});

test("old stamps fall out, and the numbers go on", () => {
  let records = restore({});
  for (let flight = 1; flight <= 70; flight++)
    ({ records } = withFlight(records, flown({ flight })));
  assert.equal(records.log.length, 60);
  assert.equal(records.log[0].no, 10);
  assert.equal(records.stamps, 70);
  assert.equal(records.copies.landed, 9);
});

test("a sticker on a page is not in the tray", () => {
  const { records } = withFlight(restore({}), flown());
  const stuck = [
    { id: 1, key: "landed" as const, page: "id", x: 1, y: 1, turn: 0, size: 1 },
  ];
  assert.deepEqual(looseOnes({ ...records, stuck }), []);
});
