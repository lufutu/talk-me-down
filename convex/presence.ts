import { Presence } from "@convex-dev/presence";
import { ConvexError, v } from "convex/values";
import { components } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import { roomOf } from "./rooms";

const presence = new Presence(components.presence);
/** Milliseconds from one sign of life to the next. */
const BEAT = 10_000;

/** `roomId` is the code of the flight and `userId` a crew name, or "tower". */
export const heartbeat = mutation({
  args: {
    roomId: v.string(),
    userId: v.string(),
    sessionId: v.string(),
    interval: v.number(),
  },
  returns: v.object({ roomToken: v.string(), sessionToken: v.string() }),
  handler: async (ctx, { roomId, userId, sessionId }) => {
    const room = await roomOf(ctx, roomId);
    const known =
      userId === "tower" ||
      (room &&
        (await ctx.db
          .query("crew")
          .withIndex("by_room_and_name", (q) =>
            q.eq("roomId", room._id).eq("name", userId),
          )
          .unique()));
    if (!room || !known || sessionId.length > 200)
      throw new ConvexError("Not on this flight");
    return await presence.heartbeat(ctx, roomId, userId, sessionId, BEAT);
  },
});

export const list = query({
  args: { roomToken: v.string() },
  handler: async (ctx, { roomToken }) => await presence.list(ctx, roomToken),
});

export const disconnect = mutation({
  args: { sessionToken: v.string() },
  handler: async (ctx, { sessionToken }) =>
    await presence.disconnect(ctx, sessionToken),
});
