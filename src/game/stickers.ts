import type { Game } from "./game.ts";

type Sticker = { name: string; about: string; earned: (game: Game) => boolean };

const dry = ({ result }: Game) =>
  result?.outcome === "runway" || result?.outcome === "grass";
const did = (line: string) => (game: Game) => game.done.has(line);

/** Things worth bragging about. They are kept in this browser. */
export const STICKERS = {
  landed: {
    name: "On the runway",
    about: "Land where you should.",
    earned: ({ result }) => result?.outcome === "runway",
  },
  butter: {
    name: "Like a carpet",
    about: "Get an A+ landing.",
    earned: ({ result }) => (result?.score ?? 0) >= 95,
  },
  swimmer: {
    name: "Submarine captain",
    about: "Land in the sea.",
    earned: ({ result }) => !!result && result.outcome === "water",
  },
  mountain: {
    name: "Mountaineer",
    about: "Find the mountain behind the airport.",
    earned: ({ result }) => result?.outcome === "mountain",
  },
  goose: {
    name: "Goose friend",
    about: "Feed the goose, and keep your elbow.",
    earned: did("goose_friend"),
  },
  cow: {
    name: "Cow jumper",
    about: "Jump over a cow with a plane.",
    earned: did("cow_jump"),
  },
  eject: {
    name: "Fresh air",
    about: "Send the captain through the roof.",
    earned: did("button_eject"),
  },
  disco: {
    name: "Air disco",
    about: "Find the disco.",
    earned: (game) =>
      game.done.has("button_disco") || game.done.has("button_elbow"),
  },
  ufo: {
    name: "Good neighbours",
    about: "Get pulled by a UFO.",
    earned: did("ufo_tow"),
  },
  mom: {
    name: "Mom likes you",
    about: "Talk to Gary's mom, and survive it.",
    earned: did("mom_good"),
  },
  fish: {
    name: "Bring an umbrella",
    about: "Fly through raining fish.",
    earned: ({ seen }) => seen.has("fish"),
  },
  bees: {
    name: "Not the bees",
    about: "Open the wrong present.",
    earned: did("bees"),
  },
  carpet: {
    name: "A carpet, again",
    about: "Get one of Gary's own carpets.",
    earned: did("carpet"),
  },
  lucky: {
    name: "Pure luck",
    about: "Get saved by 3 clovers in one flight.",
    earned: ({ done }) => (done.get("lucky") ?? 0) >= 3,
  },
  combo: {
    name: "On fire, the good way",
    about: "Reach a combo of 5.",
    earned: ({ bestCombo }) => bestCombo >= 5,
  },
  handy: {
    name: "Handy",
    about: "Repair 3 things in one flight.",
    earned: ({ fixed }) => fixed >= 3,
  },
  hands: {
    name: "Slap happy",
    about: "Slap the pilot 4 times and still land.",
    earned: (game) => dry(game) && game.slaps >= 4,
  },
  weather: {
    name: "Four seasons",
    about: "See 5 kinds of weather in one flight.",
    earned: ({ seen }) => seen.size >= 5,
  },
  slalom: {
    name: "Slalom",
    about: "Fly around 3 things in one flight.",
    earned: ({ done }) => (done.get("dodged") ?? 0) >= 3,
  },
  chased: {
    name: "Not on the menu",
    about: "Get away from the shark or the kraken.",
    earned: ({ done }) =>
      done.has("escaped_shark") || done.has("escaped_kraken"),
  },
  calm: {
    name: "Very good friend",
    about: "Land with less than 25% panic.",
    earned: (game) => dry(game) && game.panic < 25,
  },
  alone: {
    name: "Gary decides",
    about: "Let Gary handle 3 things alone, and still land.",
    earned: (game) => dry(game) && (game.done.get("alone") ?? 0) >= 3,
  },
  rich: {
    name: "Legend of the tower",
    about: "Get 25,000 points.",
    earned: ({ points }) => points >= 25000,
  },
} satisfies Record<string, Sticker>;
export type StickerKey = keyof typeof STICKERS;

const all = Object.entries(STICKERS) as [StickerKey, Sticker][];
export const earned = (game: Game) =>
  all.filter(([, sticker]) => sticker.earned(game)).map(([key]) => key);
