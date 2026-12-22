import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const actionValidator = v.union(
  v.literal("left"),
  v.literal("right"),
  v.literal("up"),
  v.literal("down"),
  v.literal("faster"),
  v.literal("slower"),
  v.literal("level"),
  v.literal("straight"),
  v.literal("stop"),
  v.literal("pull_out"),
  v.literal("put_back"),
  v.literal("let_go"),
  v.literal("hold"),
  v.literal("calm_down"),
  v.literal("comfort"),
  v.literal("gear"),
  v.literal("look_left"),
  v.literal("look_right"),
  v.literal("look_out"),
  v.literal("wake"),
  v.literal("slap"),
  // Any answer to the repair manual
  v.literal("fix"),
  // Any choice in a situation
  v.literal("pick"),
);

export const outcomeValidator = v.union(
  v.literal("runway"),
  v.literal("grass"),
  v.literal("water"),
  v.literal("fuel"),
  v.literal("missed"),
  v.literal("mountain"),
);

export const modeValidator = v.union(
  v.literal("normal"),
  v.literal("broken"),
  v.literal("opposite"),
  v.literal("helium"),
  v.literal("chaos"),
);

export const weatherValidator = v.union(
  v.literal("clear"),
  v.literal("storm"),
  v.literal("fog"),
  v.literal("wind"),
  v.literal("snow"),
  v.literal("night"),
  v.literal("fish"),
  v.literal("rainbow"),
);

export const twistValidator = v.union(
  v.literal("coffee"),
  v.literal("socks"),
  v.literal("light"),
  v.literal("vip"),
  v.literal("butter"),
  v.literal("hiccups"),
  v.literal("heavy"),
);

export default defineSchema({
  // One row per spoken order: how long the plane took to react after the word
  // ended. No transcript is kept.
  reactions: defineTable({
    action: actionValidator,
    latencyMs: v.number(),
    // True when the order was caught before the sentence was finished.
    early: v.boolean(),
  }),
  // One row per finished flight. Nothing about who played.
  landings: defineTable({
    outcome: outcomeValidator,
    score: v.number(),
    trust: v.number(),
    seconds: v.number(),
    orders: v.number(),
    voice: v.boolean(),
    // Flights from before there were modes do not have these.
    mode: v.optional(modeValidator),
    // From when a flight had only one weather
    weather: v.optional(weatherValidator),
    /** All the weather of the flight. */
    skies: v.optional(v.array(weatherValidator)),
    twist: v.optional(twistValidator),
    points: v.optional(v.number()),
    slaps: v.optional(v.number()),
    fixed: v.optional(v.number()),
  }),
  // Totals of all flights ever, one row per name.
  totals: defineTable({ name: v.literal("slaps"), value: v.number() }).index(
    "by_name",
    ["name"],
  ),
});
