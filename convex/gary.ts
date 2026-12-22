import { v } from "convex/values";
import { env, internalAction } from "./_generated/server";

/**
 * Reads one line in Gary's voice. Only `npm run gary` calls this, to make the
 * files in public/gary. The game plays those files, so a flight costs nothing.
 */
export const speak = internalAction({
  args: { text: v.string(), voice: v.string() },
  returns: v.bytes(),
  handler: async (_ctx, { text, voice }) => {
    const key = env.ASSEMBLYAI_API_KEY?.trim();
    if (!key) throw new Error("ASSEMBLYAI_API_KEY is not set");
    const response = await fetch("https://tts.us.assemblyai.com/v1/speech", {
      method: "POST",
      headers: { Authorization: key, "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        voice_id: voice,
        model_id: "assemblyai-tts-1-1",
        language: "english",
        encoding: "mp3",
        bit_rate: 64000,
        stream: false,
      }),
    });
    if (!response.ok)
      throw new Error(
        `Speech failed: ${response.status} ${await response.text()}`,
      );
    return await response.arrayBuffer();
  },
});
