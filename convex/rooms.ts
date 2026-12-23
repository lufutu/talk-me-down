import { v } from "convex/values";
import { components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  internalMutation,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { Presence } from "@convex-dev/presence";
import { rateLimiter } from "./limits";
import { boardValidator } from "./schema";

/** No vowels, so that a code is never a word, and nothing that looks alike. */
const LETTERS = "BCDFGHJKMNPQRSTVWXZ";
const CODE_LENGTH = 5;
const LONGEST_KEY = 64;
/** A room is swept away this long after it was opened. */
const ROOM_LIFE = 12 * 60 * 60 * 1000;
const SWEEP = 100;

export const roomOf = (ctx: QueryCtx, code: string) =>
  ctx.db
    .query("rooms")
    .withIndex("by_code", (q) => q.eq("code", code))
    .unique();

/** The room, but only for the player who opened it. */
export async function hostRoom(ctx: QueryCtx, code: string, hostKey: string) {
  const room = await roomOf(ctx, code);
  return room?.hostKey === hostKey ? room : null;
}

export const boardOf = (ctx: QueryCtx, roomId: Id<"rooms">) =>
  ctx.db
    .query("boards")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .unique();

/** Opens a flight for friends and returns the code for the link. */
export const open = mutation({
  args: { hostKey: v.string() },
  returns: v.union(v.null(), v.string()),
  handler: async (ctx, { hostKey }) => {
    if (hostKey.length < 32 || hostKey.length > LONGEST_KEY) return null;
    const { ok } = await rateLimiter.limit(ctx, "rooms");
    if (!ok) return null;
    for (let i = 0; i < 5; i++) {
      const code = Array.from(
        { length: CODE_LENGTH },
        () => LETTERS[Math.floor(Math.random() * LETTERS.length)],
      ).join("");
      if (await roomOf(ctx, code)) continue;
      await ctx.db.insert("rooms", { code, hostKey });
      return code;
    }
    return null;
  },
});

/** The flight as the crew sees it. `now` is null before the first one. */
export const view = query({
  args: { code: v.string() },
  returns: v.union(
    v.null(),
    v.object({ now: v.union(v.null(), boardValidator) }),
  ),
  handler: async (ctx, { code }) => {
    const room = await roomOf(ctx, code);
    if (!room) return null;
    return { now: (await boardOf(ctx, room._id))?.now ?? null };
  },
});

/** The player's game says what is going on. */
export const sync = mutation({
  args: { code: v.string(), hostKey: v.string(), now: boardValidator },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, now }) => {
    const room = await hostRoom(ctx, code, hostKey);
    const small =
      now.clip.length < 40 &&
      now.skies.length <= 8 &&
      now.finds.length <= 30 &&
      now.cells.length <= 30 &&
      (now.hazards?.length ?? 0) <= 10 &&
      (now.ending?.show?.ending?.length ?? 0) < 20 &&
      (now.ending?.show?.stickers?.length ?? 0) <= 40 &&
      (now.ending?.show?.stickers ?? []).every((key) => key.length < 20) &&
      now.care.length <= 4 &&
      (now.situation?.round.length ?? 0) < 20 &&
      (now.ending?.grade.length ?? 0) < 4 &&
      (now.ending?.show?.title.length ?? 0) < 80 &&
      (now.ending?.show?.note.length ?? 0) < 160;
    if (!room || !small) return null;
    const board = await boardOf(ctx, room._id);
    if (board) await ctx.db.patch("boards", board._id, { now });
    else await ctx.db.insert("boards", { roomId: room._id, now });
    return null;
  },
});

const presence = new Presence(components.presence);

/** Deletes a part of a room. False when there is more left. */
async function sweepRoom(ctx: MutationCtx, roomId: Id<"rooms">) {
  const acts = await ctx.db
    .query("acts")
    .withIndex("by_room_and_flight_and_state", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of acts) await ctx.db.delete("acts", _id);
  const votes = await ctx.db
    .query("votes")
    .withIndex("by_room_and_round_and_crew", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of votes) await ctx.db.delete("votes", _id);
  const chats = await ctx.db
    .query("chats")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of chats) await ctx.db.delete("chats", _id);
  const signals = await ctx.db
    .query("signals")
    .withIndex("by_room_and_to", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of signals) await ctx.db.delete("signals", _id);
  if ([acts, votes, chats, signals].some((rows) => rows.length === SWEEP))
    return false;
  const calls = await ctx.db
    .query("calls")
    .withIndex("by_room_and_crew", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of calls) await ctx.db.delete("calls", _id);
  const crew = await ctx.db
    .query("crew")
    .withIndex("by_room_and_name", (q) => q.eq("roomId", roomId))
    .take(SWEEP);
  for (const { _id } of crew) await ctx.db.delete("crew", _id);
  const board = await boardOf(ctx, roomId);
  if (board) await ctx.db.delete("boards", board._id);
  return true;
}

/** Throws old rooms away, one at a time, until there are none. */
export const sweep = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const room = await ctx.db
      .query("rooms")
      .withIndex("by_creation_time", (q) =>
        q.lt("_creationTime", Date.now() - ROOM_LIFE),
      )
      .first();
    if (!room) return null;
    if (await sweepRoom(ctx, room._id)) {
      await presence.removeRoom(ctx, room.code);
      await ctx.db.delete("rooms", room._id);
    }
    await ctx.scheduler.runAfter(0, internal.rooms.sweep, {});
    return null;
  },
});
