import { Presence } from "@convex-dev/presence";
import { v, type Infer } from "convex/values";
import { components } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query, type QueryCtx } from "./_generated/server";
import { rateLimiter } from "./limits";
import { boardOf, hostRoom, roomOf } from "./rooms";
import {
  doingValidator,
  jobValidator,
  lookValidator,
  placeValidator,
  thingValidator,
} from "./schema";

/** Seats in the cockpit for friends. */
const SEATS = [0, 1, 2, 3];
const LONGEST_NAME = 14;
/** Milliseconds before a seat of somebody who is not here can be taken. */
const SETTLE_IN = 30_000;
/** What crews from before there was a wardrobe look like. */
const PLAIN: Infer<typeof lookValidator> = {
  skin: "peach",
  hair: "short",
  dye: "brown",
  hat: "none",
  face: "none",
  top: "red",
};
const presence = new Presence(components.presence);

/** A name that fits on a sign and that nobody else has. */
function nameFor(wish: string, taken: string[]) {
  const clean = wish
    .normalize("NFC")
    .replace(/\p{C}/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const short = [...clean].slice(0, LONGEST_NAME).join("").trim();
  const used = new Set(["tower", ...taken.map((name) => name.toLowerCase())]);
  const base = short || "Waffle";
  for (let i = 1; ; i++) {
    const name =
      i === 1
        ? base
        : `${[...base]
            .slice(0, LONGEST_NAME - 2)
            .join("")
            .trim()} ${i}`;
    if (!used.has(name.toLowerCase())) return name;
  }
}

const JOBS = ["engine", "cabin", "radar", "gary"] as const;

export const memberOf = (ctx: QueryCtx, roomId: Id<"rooms">, key: string) =>
  ctx.db
    .query("crew")
    .withIndex("by_room_and_key", (q) => q.eq("roomId", roomId).eq("key", key))
    .unique();
const everyoneIn = (ctx: QueryCtx, roomId: Id<"rooms">) =>
  ctx.db
    .query("crew")
    .withIndex("by_room_and_name", (q) => q.eq("roomId", roomId))
    .take(SEATS.length);

/** Who this browser is on this flight, when it was here before. */
export const me = query({
  args: { code: v.string(), key: v.string() },
  returns: v.union(
    v.null(),
    v.object({ open: v.literal(false) }),
    v.object({ open: v.literal(true), name: v.string(), look: lookValidator }),
  ),
  handler: async (ctx, { code, key }) => {
    const room = await roomOf(ctx, code);
    if (!room) return { open: false as const };
    const member = await memberOf(ctx, room._id, key);
    if (!member) return null;
    const { name, look } = member;
    return { open: true as const, name, look: look ?? PLAIN };
  },
});

/** Sits down with a name and a look, or changes them. */
export const join = mutation({
  args: {
    code: v.string(),
    key: v.string(),
    name: v.string(),
    look: lookValidator,
  },
  returns: v.union(
    v.object({ ok: v.literal(true), name: v.string() }),
    v.object({
      ok: v.literal(false),
      reason: v.union(v.literal("no_room"), v.literal("full")),
    }),
  ),
  handler: async (ctx, { code, key, name: wish, look }) => {
    const room = await roomOf(ctx, code);
    if (!room || key.length < 32 || key.length > 64)
      return { ok: false as const, reason: "no_room" as const };
    const known = await memberOf(ctx, room._id, key);
    const { ok } = await rateLimiter.limit(ctx, "joins", { key: code });
    if (!ok) return { ok: false as const, reason: "full" as const };
    let others = await everyoneIn(ctx, room._id);
    others = others.filter((x) => x._id !== known?._id);
    if (!known && others.length >= SEATS.length) {
      // Somebody who closed the page does not need the seat any more.
      const here = await presence.listRoom(ctx, code, true);
      const gone = others.find(
        (x) =>
          x._creationTime < Date.now() - SETTLE_IN &&
          here.every(({ userId }) => userId !== x.name),
      );
      if (!gone) return { ok: false as const, reason: "full" as const };
      await ctx.db.delete("crew", gone._id);
      others = others.filter((x) => x !== gone);
    }
    const name = nameFor(
      wish.slice(0, 200),
      others.map((x) => x.name),
    );
    if (known) {
      await ctx.db.patch("crew", known._id, { name, look });
      if (name !== known.name)
        await presence.removeRoomUser(ctx, code, known.name);
      return { ok: true as const, name };
    }
    const seat = SEATS.find((i) => others.every((x) => x.seat !== i)) ?? 0;
    const count = (job: Doc<"crew">["job"]) =>
      others.filter((x) => x.job === job).length;
    // The job that the fewest have
    const job = JOBS.reduce((a, b) => (count(b) < count(a) ? b : a));
    await ctx.db.insert("crew", {
      roomId: room._id,
      key,
      name,
      job,
      look,
      seat,
    });
    return { ok: true as const, name };
  },
});

export const list = query({
  args: { code: v.string() },
  returns: v.array(
    v.object({
      name: v.string(),
      job: jobValidator,
      look: lookValidator,
      seat: v.number(),
    }),
  ),
  handler: async (ctx, { code }) => {
    const room = await roomOf(ctx, code);
    if (!room) return [];
    const all = await everyoneIn(ctx, room._id);
    return all.map(({ name, job, look, seat }) => ({
      name,
      job,
      look: look ?? PLAIN,
      seat: seat ?? 0,
    }));
  },
});

export const takeJob = mutation({
  args: { code: v.string(), key: v.string(), job: jobValidator },
  returns: v.null(),
  handler: async (ctx, { code, key, job }) => {
    const room = await roomOf(ctx, code);
    const member = room && (await memberOf(ctx, room._id, key));
    if (member && member.job !== job)
      await ctx.db.patch("crew", member._id, { job });
    return null;
  },
});

/** Work, repairs and pranks. The player's game decides what comes of them. */
export const act = mutation({
  args: { code: v.string(), key: v.string(), doing: doingValidator },
  returns: v.object({
    ok: v.boolean(),
    /** Milliseconds until it can work again. */
    wait: v.number(),
  }),
  handler: async (ctx, { code, key, doing }) => {
    const room = await roomOf(ctx, code);
    const member = room && (await memberOf(ctx, room._id, key));
    if (!room || !member) return { ok: false, wait: 0 };
    const now = (await boardOf(ctx, room._id))?.now;
    if (now?.phase !== "flying") return { ok: false, wait: 0 };
    const prank = doing.do === "prank";
    if (prank && now.closed) return { ok: false, wait: 0 };
    const each = await rateLimiter.limit(
      ctx,
      prank ? "pranksEach" : "worksEach",
      { key: member._id },
    );
    if (!each.ok) return { ok: false, wait: Math.ceil(each.retryAfter) };
    const all = await rateLimiter.limit(ctx, prank ? "pranks" : "works", {
      key: code,
    });
    if (!all.ok) return { ok: false, wait: Math.ceil(all.retryAfter) };
    await ctx.db.insert("acts", {
      roomId: room._id,
      flight: now.flight,
      crewId: member._id,
      job: member.job,
      doing,
      state: "sent",
    });
    return { ok: true, wait: prank ? 9000 : 0 };
  },
});

/**
 * What the game has not looked at yet, for the player only. It does not say
 * who did it: that stays a secret until the flight is over.
 */
export const incoming = query({
  args: { code: v.string(), hostKey: v.string(), flight: v.number() },
  returns: v.array(
    v.object({ id: v.id("acts"), job: jobValidator, doing: doingValidator }),
  ),
  handler: async (ctx, { code, hostKey, flight }) => {
    const room = await hostRoom(ctx, code, hostKey);
    if (!room) return [];
    const rows = await ctx.db
      .query("acts")
      .withIndex("by_room_and_flight_and_state", (q) =>
        q.eq("roomId", room._id).eq("flight", flight).eq("state", "sent"),
      )
      .take(30);
    return rows.map(({ _id, job, doing }) => ({ id: _id, job, doing }));
  },
});

/** The game says what became of them. */
export const settle = mutation({
  args: {
    code: v.string(),
    hostKey: v.string(),
    results: v.array(v.object({ id: v.id("acts"), worked: v.boolean() })),
  },
  returns: v.null(),
  handler: async (ctx, { code, hostKey, results }) => {
    const room = await hostRoom(ctx, code, hostKey);
    if (!room) return null;
    for (const { id, worked } of results.slice(0, 30)) {
      const row = await ctx.db.get("acts", id);
      if (row?.roomId !== room._id || row.state !== "sent") continue;
      const good = row.doing.do === "prank" ? "landed" : "worked";
      await ctx.db.patch("acts", id, { state: worked ? good : "missed" });
    }
    return null;
  },
});

/** The last pranks of this flight, newest first, without names. */
export const pranks = query({
  args: { code: v.string(), flight: v.number() },
  returns: v.array(
    v.object({
      id: v.id("acts"),
      thing: thingValidator,
      place: placeValidator,
    }),
  ),
  handler: async (ctx, { code, flight }) => {
    const room = await roomOf(ctx, code);
    if (!room) return [];
    const rows = await ctx.db
      .query("acts")
      .withIndex("by_room_and_flight_and_state", (q) =>
        q.eq("roomId", room._id).eq("flight", flight).eq("state", "landed"),
      )
      .order("desc")
      .take(4);
    return rows.flatMap(({ _id, doing }) =>
      doing.do === "prank"
        ? [{ id: _id, thing: doing.thing, place: doing.place }]
        : [],
    );
  },
});

/** Who did what. Nobody gets to know before the flight is over. */
export const blame = query({
  args: { code: v.string(), flight: v.number() },
  returns: v.array(
    v.object({
      name: v.string(),
      job: jobValidator,
      work: v.number(),
      pranks: v.number(),
    }),
  ),
  handler: async (ctx, { code, flight }) => {
    const room = await roomOf(ctx, code);
    if (!room) return [];
    const now = (await boardOf(ctx, room._id))?.now;
    if (now?.flight !== flight || now.phase !== "over") return [];
    // The limits of a room keep one flight below these numbers.
    const rows = async (state: "worked" | "landed", most: number) =>
      await ctx.db
        .query("acts")
        .withIndex("by_room_and_flight_and_state", (q) =>
          q.eq("roomId", room._id).eq("flight", flight).eq("state", state),
        )
        .take(most);
    const counts = new Map<Id<"crew">, { work: number; pranks: number }>();
    const add = (id: Id<"crew">, what: "work" | "pranks") => {
      const now = counts.get(id) ?? { work: 0, pranks: 0 };
      now[what]++;
      counts.set(id, now);
    };
    for (const { crewId } of await rows("worked", 900)) add(crewId, "work");
    for (const { crewId } of await rows("landed", 150)) add(crewId, "pranks");
    const all = await everyoneIn(ctx, room._id);
    return all
      .flatMap(({ _id, name, job }) => {
        const count = counts.get(_id);
        return count ? [{ name, job, ...count }] : [];
      })
      .sort((a, b) => b.pranks - a.pranks || b.work - a.work);
  },
});

/** One vote for each friend in each decision. It can still be changed. */
export const vote = mutation({
  args: {
    code: v.string(),
    key: v.string(),
    round: v.string(),
    pick: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, { code, key, round, pick }) => {
    const room = await roomOf(ctx, code);
    const member = room && (await memberOf(ctx, room._id, key));
    if (!member || pick.length > 12) return null;
    const now = (await boardOf(ctx, room._id))?.now;
    if (now?.situation?.round !== round) return null;
    const mine = await ctx.db
      .query("votes")
      .withIndex("by_room_and_round_and_crew", (q) =>
        q.eq("roomId", room._id).eq("round", round).eq("crewId", member._id),
      )
      .unique();
    if (mine) {
      if (mine.pick !== pick) await ctx.db.patch("votes", mine._id, { pick });
    } else
      await ctx.db.insert("votes", {
        roomId: room._id,
        round,
        crewId: member._id,
        pick,
      });
    return null;
  },
});

export const votes = query({
  args: { code: v.string(), round: v.string() },
  returns: v.array(v.string()),
  handler: async (ctx, { code, round }) => {
    const room = await roomOf(ctx, code);
    if (!room) return [];
    const rows = await ctx.db
      .query("votes")
      .withIndex("by_room_and_round_and_crew", (q) =>
        q.eq("roomId", room._id).eq("round", round),
      )
      .take(2 * SEATS.length);
    return rows.map(({ pick }) => pick);
  },
});
