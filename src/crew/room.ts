import type { FunctionReturnType } from "convex/server";
import type { Infer } from "convex/values";
import type { api } from "../../convex/_generated/api";
import type { motionValidator } from "../../convex/schema";

/** A flight that friends can join. The key says that it is ours. */
export type Room = { code: string; hostKey: string };
export type Board = NonNullable<
  NonNullable<FunctionReturnType<typeof api.rooms.view>>["now"]
>;
type Ending = NonNullable<Board["ending"]>;
/** A flight that is over, with a last scene to show. */
export type Ended = Board & {
  ending: Ending & { show: NonNullable<Ending["show"]> };
};
export const hasEnded = (board: Board | null): board is Ended =>
  board?.phase === "over" && !!board.ending?.show;

/** A friend on board. */
export type Member = FunctionReturnType<typeof api.crew.list>[number];
export type Motion = Infer<typeof motionValidator>;

const PARAM = "crew";
export const linkFor = ({ code }: Room) =>
  `${location.origin}/?${PARAM}=${code}`;
/** The code of the flight in the address of this page, if it has one. */
export const codeHere = () => {
  const code = new URLSearchParams(location.search).get(PARAM);
  return code && /^[a-z]{5}$/i.test(code) ? code.toUpperCase() : null;
};

const ROOM = "room";
/** Shorter than the server keeps a room, in milliseconds. */
const ROOM_LIFE = 10 * 60 * 60 * 1000;
export function saveRoom(room: Room) {
  sessionStorage.setItem(ROOM, JSON.stringify({ ...room, at: Date.now() }));
}
/** The room from before this page was loaded again. */
export function savedRoom(): Room | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ROOM) ?? "") as Room & {
      at: number;
    };
    if (Date.now() - saved.at > ROOM_LIFE) return null;
    return { code: saved.code, hostKey: saved.hostKey };
  } catch {
    return null;
  }
}

/** A random key that this browser keeps for one flight. */
export function crewKey(code: string) {
  const name = `crew-${code}`;
  const saved = sessionStorage.getItem(name);
  if (saved) return saved;
  const key = crypto.randomUUID();
  sessionStorage.setItem(name, key);
  return key;
}
