import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { rateLimiter } from "./limits";
import { actionValidator } from "./schema";

export const record = mutation({
  args: {
    action: actionValidator,
    latencyMs: v.number(),
    early: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    if (!(args.latencyMs >= 0 && args.latencyMs < 30_000)) return null;
    const { ok } = await rateLimiter.limit(ctx, "reactions");
    if (ok) await ctx.db.insert("reactions", args);
    return null;
  },
});

/** The last 100 reactions from everyone, newest first. */
export const recent = query({
  args: {},
  returns: v.array(v.number()),
  handler: async (ctx) => {
    const rows = await ctx.db.query("reactions").order("desc").take(100);
    return rows.map((row) => row.latencyMs);
  },
});
