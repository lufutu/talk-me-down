import { v } from "convex/values";
import { internal } from "./_generated/api";
import { action, env, internalMutation } from "./_generated/server";
import { rateLimiter } from "./limits";

// A flight is 180 seconds, plus a little for the start and the last words.
const MAX_SESSION_SECONDS = 200;

export const claimSession = internalMutation({
  args: { browserId: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { browserId }) => {
    const mine = await rateLimiter.check(ctx, "sessionsPerBrowser", {
      key: browserId,
    });
    if (!mine.ok) return false;
    const everyone = await rateLimiter.limit(ctx, "sessionsEveryone");
    if (!everyone.ok) return false;
    await rateLimiter.limit(ctx, "sessionsPerBrowser", { key: browserId });
    return true;
  },
});

/** Trades the secret key for a short token the browser can open one session with. */
export const startSession = action({
  args: { browserId: v.string() },
  returns: v.union(
    v.object({
      ok: v.literal(true),
      token: v.string(),
      maxSeconds: v.number(),
    }),
    v.object({
      ok: v.literal(false),
      reason: v.union(
        v.literal("no_key"),
        v.literal("bad_key"),
        v.literal("limit"),
        v.literal("unavailable"),
      ),
    }),
  ),
  handler: async (ctx, { browserId }) => {
    const key = env.ASSEMBLYAI_API_KEY?.trim();
    if (!key) return { ok: false as const, reason: "no_key" as const };
    if (browserId.length === 0 || browserId.length > 64)
      return { ok: false as const, reason: "limit" as const };

    const allowed: boolean = await ctx.runMutation(
      internal.voice.claimSession,
      { browserId },
    );
    if (!allowed) return { ok: false as const, reason: "limit" as const };

    try {
      const response = await fetch("https://token.assemblyai.com/v1/token", {
        method: "POST",
        headers: { Authorization: key, "Content-Type": "application/json" },
        body: JSON.stringify({
          product: "streaming",
          expires_in_seconds: 30,
          max_session_duration_seconds: MAX_SESSION_SECONDS,
          access: {
            tts: { enabled: false },
            speech_to_speech: { enabled: false },
            llm_gateway: { enabled: false },
            sync: { enabled: false },
            dictation: { enabled: false },
          },
        }),
      });
      if (!response.ok) {
        console.error("AssemblyAI token request failed", response.status);
        const badKey = response.status === 401 || response.status === 403;
        return {
          ok: false as const,
          reason: badKey ? ("bad_key" as const) : ("unavailable" as const),
        };
      }
      const { token } = (await response.json()) as { token: string };
      return { ok: true as const, token, maxSeconds: MAX_SESSION_SECONDS };
    } catch (error) {
      console.error("AssemblyAI token request failed", String(error));
      return { ok: false as const, reason: "unavailable" as const };
    }
  },
});
