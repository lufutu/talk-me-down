import "./index.css";
import { fail, load } from "./loading.ts";
import { report } from "./report.ts";

const game = import("./start.tsx").then(({ start }) => start());
game.catch((error: unknown) => {
  report("start", error);
  fail("The game did not arrive. Is the internet asleep too?");
});
void load(game);
