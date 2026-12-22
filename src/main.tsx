import "./index.css";
import { fail, load } from "./loading.ts";

const game = import("./start.tsx");
game.catch((error: unknown) => {
  console.error(error);
  fail("The game did not arrive. Is the internet asleep too?");
});
void load(game);
