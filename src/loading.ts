/** The window shade of index.html, which goes up when the game is ready. */
const shade = document.getElementById("loading")!;
const bar = shade.querySelector("i")!;

/** Nobody waits longer than this for a picture or a font. */
const LONGEST = 9000;

let total = 0;
let done = 0;
function show() {
  const share = 0.06 + 0.94 * (done / total);
  shade.style.setProperty("--done", share.toFixed(3));
  bar.setAttribute("aria-valuenow", String(Math.round(share * 100)));
}
/** Counts for `weight` parts of the bar, whether it works out or not. */
function step(thing: Promise<unknown>, weight = 1) {
  total += weight;
  return thing
    .catch(() => {})
    .then(() => {
      done += weight;
      show();
    });
}

let drew = () => {};
const firstPicture = new Promise<void>((resolve) => (drew = resolve));
/** The 3D scene is on the screen, under the shade. */
export const drawn = () => drew();

const picture = (src: string) => {
  const image = new Image();
  image.src = src;
  return image.decode();
};

/** Waits for the game and for what the first screen shows, then opens. */
export async function load(game: Promise<unknown>) {
  const rest = Promise.all([
    ..."talkmedown"
      .split("")
      .map((name) => step(picture(`/title/${name}.webp`))),
    step(document.fonts.load("700 1em 'Fredoka Variable'"), 2),
  ]);
  const ready = Promise.all([step(game, 6), step(firstPicture, 6)]);
  show();
  await ready;
  await Promise.race([rest, new Promise((go) => setTimeout(go, LONGEST))]);
  if (shade.classList.contains("failed")) return;
  // Let the bar get to its end first
  await new Promise((go) => setTimeout(go, 350));
  delete document.documentElement.dataset.loading;
  shade.classList.add("up");
  setTimeout(() => (shade.hidden = true), 800);
}

/** Pulls the shade down again and says why. */
export function fail(message: string) {
  shade.hidden = false;
  shade.classList.remove("up");
  shade.classList.add("failed");
  shade.querySelector("p")!.textContent = message;
}
