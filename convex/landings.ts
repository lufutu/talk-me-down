import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { rateLimiter } from "./limits";
import {
  modeValidator,
  outcomeValidator,
  twistValidator,
  weatherValidator,
} from "./schema";

export const record = mutation({
  args: {
    outcome: outcomeValidator,
    score: v.number(),
    trust: v.number(),
    seconds: v.number(),
    orders: v.number(),
    voice: v.boolean(),
    mode: modeValidator,
    skies: v.array(weatherValidator),
    twist: twistValidator,
    points: v.number(),
    slaps: v.number(),
    fixed: v.number(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const percent = (value: number) => value >= 0 && value <= 100;
    const sane =
      percent(args.score) &&
      percent(args.trust) &&
      args.seconds >= 0 &&
      args.seconds <= 200 &&
      args.orders >= 0 &&
      args.orders <= 1000 &&
      // A slap takes almost a second.
      args.slaps >= 0 &&
      args.slaps <= args.seconds * 1.3 + 1 &&
      args.fixed >= 0 &&
      args.fixed <= 20 &&
      args.skies.length > 0 &&
      args.skies.length <= 8 &&
      args.points >= 0 &&
      args.points <= 100_000;
    if (!sane) return null;
    const { ok } = await rateLimiter.limit(ctx, "landings");
    if (!ok) return null;
    await ctx.db.insert("landings", args);
    if (args.slaps) {
      const total = await ctx.db
        .query("totals")
        .withIndex("by_name", (q) => q.eq("name", "slaps"))
        .unique();
      if (total)
        await ctx.db.patch("totals", total._id, {
          value: total.value + args.slaps,
        });
      else await ctx.db.insert("totals", { name: "slaps", value: args.slaps });
    }
    return null;
  },
});

/** How often the pilot was slapped, by everyone together. */
export const slaps = query({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const total = await ctx.db
      .query("totals")
      .withIndex("by_name", (q) => q.eq("name", "slaps"))
      .unique();
    return total?.value ?? 0;
  },
});

/** How the last 100 flights from everyone ended. */
export const recent = query({
  args: {},
  returns: v.object({
    flights: v.number(),
    runway: v.number(),
    wet: v.number(),
    /** Points of these flights, to compare with. */
    points: v.array(v.number()),
  }),
  handler: async (ctx) => {
    const rows = await ctx.db.query("landings").order("desc").take(100);
    return {
      flights: rows.length,
      runway: rows.filter((row) => row.outcome === "runway").length,
      wet: rows.filter(
        (row) => !["runway", "grass", "mountain"].includes(row.outcome),
      ).length,
      points: rows.flatMap((row) => row.points ?? []),
    };
  },
});
