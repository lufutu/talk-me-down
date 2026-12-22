// Records the lines of Gary and the pilot with AssemblyAI and saves them in public/gary.
// Only new and changed lines are made. The app must be running (npm run dev),
// because the key stays in Convex.
import { execFile } from "node:child_process";
import { readdir, readFile, unlink, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { isPilotLine, LINES } from "../src/game/lines.ts";

const GARY = "aai-ernest";
const PILOT = "aai-brayden";
const FOLDER = new URL("../public/gary/", import.meta.url);
const LIST = new URL("lines.json", FOLDER);
const run = promisify(execFile);

const made: Record<string, string> = JSON.parse(
  await readFile(LIST, "utf8").catch(() => "{}"),
);
const wanted = Object.fromEntries(
  Object.entries(LINES).flatMap(([key, lines]) =>
    lines.map((text, i) => [`${key}-${i}`, text]),
  ),
);
const files = new Set(await readdir(FOLDER));
const todo = Object.entries(wanted).filter(
  ([clip, text]) => made[clip] !== text || !files.has(`${clip}.mp3`),
);

const save = () => writeFile(LIST, JSON.stringify(made, null, 2) + "\n");

const record = async (clip: string, text: string): Promise<void> => {
  const voice = isPilotLine(clip) ? PILOT : GARY;
  const args = JSON.stringify({ text, voice });
  try {
    const { stdout } = await run("npx", ["convex", "run", "gary:speak", args], {
      maxBuffer: 1e7,
    });
    const { $bytes } = JSON.parse(stdout) as { $bytes: string };
    await writeFile(new URL(`${clip}.mp3`, FOLDER), $bytes, "base64");
  } catch (error) {
    // AssemblyAI takes 50 requests a minute.
    if (!String(error).includes("rate_limited")) throw error;
    await new Promise((done) => setTimeout(done, 15_000));
    return record(clip, text);
  }
  made[clip] = text;
  await save();
  console.log(clip, "-", text);
};
// One after another in four lanes, so a stop half way keeps what was made.
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let next = todo.pop(); next; next = todo.pop()) await record(...next);
  }),
);

for (const clip of Object.keys(made))
  if (!(clip in wanted)) {
    delete made[clip];
    if (files.has(`${clip}.mp3`)) await unlink(new URL(`${clip}.mp3`, FOLDER));
  }
await save();
