import batchedReplay from "@convex-dev/batched-replay/convex.config.js";
import presence from "@convex-dev/presence/convex.config.js";
import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  // Optional, so the app still starts and can say the key is missing.
  env: { ASSEMBLYAI_API_KEY: v.optional(v.string()) },
});
app.use(rateLimiter);
app.use(presence);
app.use(batchedReplay);

export default app;
