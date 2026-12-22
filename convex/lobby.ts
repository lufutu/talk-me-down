import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import {
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { memberOf } from "./crew";
import { rateLimiter } from "./limits";
import { roomOf } from "./rooms";
import { emoteValidator } from "./schema";

const LONGEST = 120;
/** Lines that somebody sees who has just sat down. */
const RECENT = 30;
/** A call of six people needs two of these for each pair. */
const LONGEST_SDP = 16_000;

/** Somebody in the room: a friend, or the player when there is no crewId. */
async function personIn(ctx: QueryCtx, code: string, key: string) {
  const room = await roomOf(ctx, code);
  if (!room) return null;
  if (room.hostKey === key) return { roomId: room._id, crewId: undefined };
  const member = await memberOf(ctx, room._id, key);
  return member && { roomId: room._id, crewId: member._id };
}
type Person = NonNullable<Awaited<ReturnType<typeof personIn>>>;

/** "tower" for the player, or null for a friend who is gone. */
async function nameOf(ctx: QueryCtx, crewId: Id<"crew"> | undefined) {
  if (!crewId) return "tower";
  return (await ctx.db.get("crew", crewId))?.name ?? null;
}

async function mayTalk(ctx: MutationCtx, code: string, person: Person) {
  const each = await rateLimiter.limit(ctx, "chatsEach", {
    key: person.crewId ?? person.roomId,
  });
  if (!each.ok) return false;
  return (await rateLimiter.limit(ctx, "chats", { key: code })).ok;
}

const who = { code: v.string(), key: v.string() };

/** A line of text for everybody in the cockpit. */
export const say = mutation({
  args: { ...who, text: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { code, key, text }) => {
    const person = await personIn(ctx, code, key);
    const clean = [...text.slice(0, 1000).replace(/\p{Cc}/gu, " ")]
      .slice(0, LONGEST)
      .join("")
      .trim();
    if (!person || !clean || !(await mayTalk(ctx, code, person))) return false;
    await ctx.db.insert("chats", { ...person, text: clean });
    return true;
  },
});

/** Waving, dancing and so on. */
export const emote = mutation({
  args: { ...who, emote: emoteValidator },
  returns: v.boolean(),
  handler: async (ctx, { code, key, emote }) => {
    const person = await personIn(ctx, code, key);
    if (!person || !(await mayTalk(ctx, code, person))) return false;
    await ctx.db.insert("chats", { ...person, emote });
    return true;
  },
});

/** The last lines and moves, oldest first. Only for people in the room. */
export const recent = query({
  args: who,
  returns: v.array(
    v.object({
      id: v.id("chats"),
      from: v.string(),
      text: v.optional(v.string()),
      emote: v.optional(emoteValidator),
    }),
  ),
  handler: async (ctx, { code, key }) => {
    const person = await personIn(ctx, code, key);
    if (!person) return [];
    const rows = await ctx.db
      .query("chats")
      .withIndex("by_room", (q) => q.eq("roomId", person.roomId))
      .order("desc")
      .take(RECENT);
    const lines = await Promise.all(
      rows.reverse().map(async ({ _id, crewId, text, emote }) => {
        const from = await nameOf(ctx, crewId);
        return from === null ? [] : [{ id: _id, from, text, emote }];
      }),
    );
    return lines.flat();
  },
});

const callOf = (ctx: QueryCtx, { roomId, crewId }: Person) =>
  ctx.db
    .query("calls")
    .withIndex("by_room_and_crew", (q) =>
      q.eq("roomId", roomId).eq("crewId", crewId),
    )
    .unique();

/** Turns the microphone on, or says that it is muted. */
export const call = mutation({
  args: { ...who, session: v.string(), muted: v.boolean() },
  returns: v.boolean(),
  handler: async (ctx, { code, key, session, muted }) => {
    const person = await personIn(ctx, code, key);
    if (!person || session.length !== 36) return false;
    const now = await callOf(ctx, person);
    if (now) await ctx.db.patch("calls", now._id, { session, muted });
    else await ctx.db.insert("calls", { ...person, session, muted });
    return true;
  },
});

export const hangUp = mutation({
  args: { ...who, session: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, session }) => {
    const person = await personIn(ctx, code, key);
    const now = person && (await callOf(ctx, person));
    if (now?.session === session) await ctx.db.delete("calls", now._id);
    return null;
  },
});

/** Everybody with a microphone. */
export const calls = query({
  args: who,
  returns: v.array(
    v.object({ name: v.string(), session: v.string(), muted: v.boolean() }),
  ),
  handler: async (ctx, { code, key }) => {
    const person = await personIn(ctx, code, key);
    if (!person) return [];
    const rows = await ctx.db
      .query("calls")
      .withIndex("by_room_and_crew", (q) => q.eq("roomId", person.roomId))
      .take(12);
    const all = await Promise.all(
      rows.map(async ({ crewId, session, muted }) => {
        const name = await nameOf(ctx, crewId);
        return name === null ? [] : [{ name, session, muted }];
      }),
    );
    return all.flat();
  },
});

const kind = v.union(v.literal("offer"), v.literal("answer"));

/** Hands a call description to one other browser. */
export const signal = mutation({
  args: { ...who, to: v.string(), kind, sdp: v.string() },
  returns: v.null(),
  handler: async (ctx, { code, key, to, kind, sdp }) => {
    const person = await personIn(ctx, code, key);
    const mine = person && (await callOf(ctx, person));
    if (!mine || to.length !== 36 || sdp.length > LONGEST_SDP) return null;
    const { ok } = await rateLimiter.limit(ctx, "signals", { key: code });
    if (ok)
      await ctx.db.insert("signals", {
        roomId: mine.roomId,
        from: mine.session,
        to,
        kind,
        sdp,
      });
    return null;
  },
});

/** What other browsers sent to this one, for its own session only. */
export const inbox = query({
  args: { ...who, session: v.string() },
  returns: v.array(
    v.object({ id: v.id("signals"), from: v.string(), kind, sdp: v.string() }),
  ),
  handler: async (ctx, { code, key, session }) => {
    const person = await personIn(ctx, code, key);
    const mine = person && (await callOf(ctx, person));
    if (mine?.session !== session) return [];
    const rows = await ctx.db
      .query("signals")
      .withIndex("by_room_and_to", (q) =>
        q.eq("roomId", mine.roomId).eq("to", session),
      )
      .take(40);
    return rows.map(({ _id, from, kind, sdp }) => ({
      id: _id,
      from,
      kind,
      sdp,
    }));
  },
});
