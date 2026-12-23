import { ENDINGS, isEnding, type EndingKey } from "../game/endings.ts";
import type { Game } from "../game/game.ts";
import { LONGEST_NAME, randomName } from "../game/looks.ts";
import { MODES, WEATHER, type Mode, type Weather } from "../game/modes.ts";
import { earned, STICKERS, type StickerKey } from "../game/stickers.ts";

/** One stamp in the passport. */
export type Entry = {
  /** Which flight this is. Friends on the same flight have the same number. */
  flight: number;
  /** Its place in the passport, from 0. */
  no: number;
  ending: EndingKey;
  grade: string;
  points: number;
  mode: Mode;
  skies: Weather[];
  trust: number;
  combo: number;
  slaps: number;
  fixed: number;
  /** Who else was on board. */
  crew: string[];
  /** It was somebody else's flight, and this player helped. */
  helped: boolean;
  /** Nobody in this browser had more points until then. */
  isBest: boolean;
  stickers: StickerKey[];
  /** The ones that this player did not have before. */
  fresh: StickerKey[];
};
/** A sticker on a page. The numbers are shares of the page, in percent. */
export type Stuck = {
  id: number;
  key: StickerKey;
  page: string;
  x: number;
  y: number;
  /** Degrees. */
  turn: number;
  /** 1 is a third of the page. */
  size: number;
};
/** The most of everything in one flight, but `safe` counts flights. */
export type Bests = Record<
  "combo" | "slaps" | "fixed" | "trust" | "dodged" | "safe",
  number
>;
/** What this browser remembers about its player. */
export type Records = {
  name: string;
  /** Flights as the tower. */
  flights: number;
  best: number;
  bests: Bests;
  stickers: StickerKey[];
  /** How many of each sticker there are. */
  copies: Partial<Record<StickerKey, number>>;
  stuck: Stuck[];
  /** The ways a flight has ended, the one of the last flight at the end. */
  endings: EndingKey[];
  log: Entry[];
  /** How many stamps there ever were. Old ones fall out of the passport. */
  stamps: number;
};
const KEY = "records";
/** As many stamps as the passport has room for. */
const LONGEST_LOG = 60;
/** Nobody needs more than this of the same sticker. */
const MOST_COPIES = 9;
export const isSticker = (key: string): key is StickerKey =>
  Object.hasOwn(STICKERS, key);

const count = (value: unknown) => Math.max(0, Number(value) || 0);
const list = <T>(value: T[] | undefined) =>
  Array.isArray(value) ? value.filter((one) => one !== null) : [];

/** Makes sense of what was saved, maybe by an older version of the game. */
export function restore(saved: Partial<Records>): Records {
  const stickers = list(saved.stickers).filter(isSticker);
  const best = count(saved.best);
  const log = list(saved.log).flatMap((entry) =>
    isEnding(entry.ending) && entry.mode in MODES
      ? [
          {
            ...entry,
            skies: list(entry.skies).filter((sky) => sky in WEATHER),
            crew: list(entry.crew),
            stickers: list(entry.stickers).filter(isSticker),
            fresh: list(entry.fresh).filter(isSticker),
          },
        ]
      : [],
  );
  const bests = (saved.bests ?? {}) as Partial<Bests>;
  return {
    name: typeof saved.name === "string" ? saved.name : "",
    flights: count(saved.flights),
    best,
    bests: {
      combo: count(bests.combo),
      slaps: count(bests.slaps),
      fixed: count(bests.fixed),
      trust: count(bests.trust),
      dodged: count(bests.dodged),
      safe: count(bests.safe),
    },
    stickers,
    // Players from before the passport have one of each
    copies: Object.fromEntries(
      stickers.map((key) => [key, count(saved.copies?.[key]) || 1]),
    ),
    stuck: list(saved.stuck).filter(
      ({ key, x, y, turn, size }) =>
        stickers.includes(key) &&
        [x, y, turn, size].every((value) => Number.isFinite(value)),
    ),
    // And players from before there were so many endings have none
    endings: list(saved.endings).filter(isEnding),
    log,
    stamps: Math.max(count(saved.stamps), log.length),
  };
}
export function readRecords(): Records {
  try {
    return restore(
      JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Records>,
    );
  } catch {
    return restore({});
  }
}
function save(records: Records) {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    // No room, or not allowed. The game goes on without a memory.
  }
  return records;
}
/** Changes only this. Another tab may have added a flight in the meantime. */
export const keep = (change: Partial<Pick<Records, "name" | "stuck">>) =>
  save({ ...readRecords(), ...change });

/** A passport needs a name. Until somebody writes one, it is a funny one. */
export const cleanName = (name: string) =>
  name.trim().slice(0, LONGEST_NAME) || randomName();

/** What a flight leaves behind, before it has a place in the passport. */
type Flown = Omit<Entry, "no" | "isBest" | "fresh">;

/** Puts a stamp in the passport. The same flight only counts once. */
export function withFlight(before: Records, flown: Flown, dodged = 0) {
  const { ending, points, helped, stickers } = flown;
  const known = before.log.find(({ flight }) => flight === flown.flight);
  if (known) return { records: before, entry: known, isNew: false };
  const fresh = stickers.filter((key) => !before.stickers.includes(key));
  const isNew = !before.endings.includes(ending);
  const isBest = !helped && points > before.best;
  const entry: Entry = { ...flown, no: before.stamps, isBest, fresh };
  const copies = { ...before.copies };
  for (const key of stickers)
    copies[key] = Math.min(MOST_COPIES, (copies[key] ?? 0) + 1);
  const { of } = ENDINGS[ending];
  const safe = of === "runway" || of === "grass";
  const { bests } = before;
  const records: Records = {
    ...before,
    flights: before.flights + (helped ? 0 : 1),
    best: isBest ? points : before.best,
    bests: helped
      ? bests
      : {
          combo: Math.max(bests.combo, flown.combo),
          slaps: Math.max(bests.slaps, flown.slaps),
          fixed: Math.max(bests.fixed, flown.fixed),
          trust: Math.max(bests.trust, safe ? flown.trust : 0),
          dodged: Math.max(bests.dodged, dodged),
          safe: bests.safe + (safe ? 1 : 0),
        },
    stickers: [...before.stickers, ...fresh],
    copies,
    endings: [...before.endings.filter((key) => key !== ending), ending],
    log: [...before.log, entry].slice(-LONGEST_LOG),
    stamps: before.stamps + 1,
  };
  return { records, entry, isNew };
}

/** Adds the player's own flight. Also says what is new about it. */
export function addFlight(game: Game, flight: number, crew: string[]) {
  const { mode, points, combo, slaps, fixed } = game.report;
  const { ending, grade, trust } = game.result!;
  const added = withFlight(
    readRecords(),
    {
      ...{ flight, ending, grade, points, mode, trust, combo, slaps, fixed },
      ...{ skies: [...game.seen], crew, helped: false, stickers: earned(game) },
    },
    game.done.get("dodged") ?? 0,
  );
  save(added.records);
  return added;
}
/** Adds a flight that this player helped with, or ruined. */
export function addRide(flown: Omit<Flown, "helped">) {
  const added = withFlight(readRecords(), { ...flown, helped: true });
  save(added.records);
  return added;
}

/** Stickers that are not on a page yet, the newest kind first. */
export const looseOnes = ({ stickers, copies, stuck }: Records) =>
  stickers
    .toReversed()
    .map((key) => ({
      key,
      left: (copies[key] ?? 1) - stuck.filter((one) => one.key === key).length,
    }))
    .filter(({ left }) => left > 0);
