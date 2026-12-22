import { earned, STICKERS, type StickerKey } from "../game/stickers.ts";
import type { Game } from "../game/game.ts";

/** What this browser remembers about its player. */
export type Records = {
  flights: number;
  best: number;
  stickers: StickerKey[];
};
const KEY = "records";

export function readRecords(): Records {
  const none: Records = { flights: 0, best: 0, stickers: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Records;
    if (!Array.isArray(saved.stickers)) return none;
    return {
      flights: Number(saved.flights) || 0,
      best: Number(saved.best) || 0,
      stickers: saved.stickers.filter((key) => key in STICKERS),
    };
  } catch {
    return none;
  }
}

/** Adds a finished flight. Also says what is new about it. */
export function addFlight(game: Game) {
  const before = readRecords();
  const fresh = earned(game).filter((key) => !before.stickers.includes(key));
  const records: Records = {
    flights: before.flights + 1,
    best: Math.max(before.best, game.points),
    stickers: [...before.stickers, ...fresh],
  };
  localStorage.setItem(KEY, JSON.stringify(records));
  return { records, fresh, isBest: game.points > before.best };
}
