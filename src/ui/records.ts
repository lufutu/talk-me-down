import { isEnding, type EndingKey } from "../game/endings.ts";
import { earned, STICKERS, type StickerKey } from "../game/stickers.ts";
import type { Game } from "../game/game.ts";

/** What this browser remembers about its player. */
export type Records = {
  flights: number;
  best: number;
  stickers: StickerKey[];
  /** The ways a flight has ended, the one of the last flight at the end. */
  endings: EndingKey[];
};
const KEY = "records";

export function readRecords(): Records {
  const none: Records = { flights: 0, best: 0, stickers: [], endings: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Records;
    if (!Array.isArray(saved.stickers)) return none;
    return {
      flights: Number(saved.flights) || 0,
      best: Number(saved.best) || 0,
      stickers: saved.stickers.filter((key) => key in STICKERS),
      // Players from before there were so many have none
      endings: (saved.endings ?? []).filter(isEnding),
    };
  } catch {
    return none;
  }
}

/** Adds a finished flight. Also says what is new about it. */
export function addFlight(game: Game) {
  const before = readRecords();
  const fresh = earned(game).filter((key) => !before.stickers.includes(key));
  const ending = game.result?.ending;
  const isNew = !!ending && !before.endings.includes(ending);
  const records: Records = {
    flights: before.flights + 1,
    best: Math.max(before.best, game.points),
    stickers: [...before.stickers, ...fresh],
    endings: ending
      ? [...before.endings.filter((key) => key !== ending), ending]
      : before.endings,
  };
  localStorage.setItem(KEY, JSON.stringify(records));
  return { records, fresh, isNew, isBest: game.points > before.best };
}
