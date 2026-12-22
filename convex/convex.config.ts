import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  // Optional, so the app still starts and can say the key is missing.
  env: { ASSEMBLYAI_API_KEY: v.optional(v.string()) },
});
app.use(rateLimiter);

export default app;
