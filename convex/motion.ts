import { exposeApi } from "@convex-dev/batched-replay";
import { ConvexError } from "convex/values";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { rateLimiter } from "./limits";
import { hostRoom, roomOf } from "./rooms";
import { motionValidator } from "./schema";

/** The plane as it moves, four times a second, for everyone on board. */
export const { append, latest, history, streams } = exposeApi<
  typeof motionValidator,
  DataModel
>(components.batchedReplay, {
  value: motionValidator,
  retentionMs: 60_000,
  authorizeRead: async (ctx, { room }) => {
    if (!(await roomOf(ctx, room))) throw new ConvexError("No such flight");
  },
  // The player sends the host key as the name of the stream. It must not come
  // back out, because everybody can list the streams of a room.
  authorizeWrite: async (ctx, { room, stream = "" }) => {
    if (!(await hostRoom(ctx, room, stream)))
      throw new ConvexError("Not your flight");
    const { ok } = await rateLimiter.limit(ctx, "motion", { key: room });
    if (!ok) throw new ConvexError("Too fast");
    return "plane";
  },
});
