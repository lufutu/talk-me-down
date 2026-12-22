import type { Game } from "./game.ts";
import type { Outcome } from "./landing.ts";

/** Something that stands around in the last picture. */
export type Extra =
  | "goose"
  | "fish"
  | "saucer"
  | "smoke"
  | "chute"
  | "disco"
  | "bees"
  | "carpets"
  | "shark"
  | "herd"
  | "cameras"
  | "balloons";

type Ending = {
  of: Outcome;
  title: string;
  note: string;
  /** Shown in the collection until somebody finds it. */
  hint: string;
  extras?: Extra[];
  /** Without this it can always happen. */
  when?: (game: Game) => boolean;
};

const did =
  (...names: string[]) =>
  ({ done }: Game) =>
    names.some((name) => done.has(name));
const times = (name: string, least: number) => (game: Game) =>
  (game.done.get(name) ?? 0) >= least;

/** Every way a flight can end. The browser remembers which ones it has seen. */
export const ENDINGS = {
  // On the runway
  really: {
    of: "runway",
    title: "Landed. Really.",
    note: "Gary is telling everyone he did it alone.",
    hint: "Land it well.",
    when: ({ result }) => (result?.score ?? 0) >= 82,
  },
  sort_of: {
    of: "runway",
    title: "Landed. Sort of.",
    note: "Most of it is on the runway.",
    hint: "Land it, somehow.",
    when: ({ result }) => (result?.score ?? 0) < 82,
  },
  pieces: {
    of: "runway",
    title: "Landed. In pieces.",
    note: "It was more of a drop than a landing.",
    hint: "Fall onto the runway.",
    extras: ["smoke"],
    // Never by itself: judge() knows when
    when: () => false,
  },
  goose_hero: {
    of: "runway",
    title: "The goose did it.",
    note: "It signs feathers for the passengers now.",
    hint: "Make a feathered friend, and land.",
    extras: ["goose", "cameras"],
    when: ({ goose }) => goose === "friend",
  },
  goose_boss: {
    of: "runway",
    title: "The goose is in charge.",
    note: "It wants a bigger plane by Friday.",
    hint: "Land with an angry passenger.",
    extras: ["goose"],
    when: ({ goose }) => goose === "angry",
  },
  no_captain: {
    of: "runway",
    title: "One captain short.",
    note: "He is coming down now. Slowly.",
    hint: "Land after the captain left through the roof.",
    extras: ["chute"],
    when: did("button_eject"),
  },
  sued: {
    of: "runway",
    title: "See you in court.",
    note: "The captain has counted the slaps.",
    hint: "Slap the pilot 4 times and land.",
    when: ({ slaps }) => slaps >= 4,
  },
  party: {
    of: "runway",
    title: "The party goes on.",
    note: "Nobody wants to get off the plane.",
    hint: "Bring a disco to the airport.",
    extras: ["disco", "balloons"],
    when: did("button_disco", "button_elbow"),
  },
  cow_over: {
    of: "runway",
    title: "Over the cow.",
    note: "The cow gives it a 9 out of 10.",
    hint: "Jump on the last metres.",
    extras: ["herd", "cameras"],
    when: did("cow_jump", "cow_jumps"),
  },
  cow_friends: {
    of: "runway",
    title: "Milk for everyone.",
    note: "The cow called its friends. All of them.",
    hint: "Honk at the wrong cow.",
    extras: ["herd"],
    when: did("cow_friends"),
  },
  dinner: {
    of: "runway",
    title: "Landed. With dinner.",
    note: "42 passengers, 300 salmon.",
    hint: "Fly through raining fish and land.",
    extras: ["fish"],
    when: ({ seen }) => seen.has("fish"),
  },
  towed: {
    of: "runway",
    title: "Free parking.",
    note: "The visitors want five stars for the tow.",
    hint: "Get pulled by a UFO and land.",
    extras: ["saucer"],
    when: did("ufo_tow"),
  },
  neighbours: {
    of: "runway",
    title: "They followed you home.",
    note: "They only want their sandwich plate back.",
    hint: "Get away from the spaceship.",
    extras: ["saucer"],
    when: did("escaped_space", "ufo_sandwich"),
  },
  hungry: {
    of: "runway",
    title: "Somebody is still hungry.",
    note: "It has legs. Nobody knew it has legs.",
    hint: "Get away from the shark.",
    extras: ["shark"],
    when: did("escaped_shark"),
  },
  bees: {
    of: "runway",
    title: "Landed. With bees.",
    note: "The bees got their bags first.",
    hint: "Open the wrong present and land.",
    extras: ["bees"],
    when: did("bees"),
  },
  carpets: {
    of: "runway",
    title: "Sold out.",
    note: "Gary sold every carpet before the doors opened.",
    hint: "Land with a carpet too many.",
    extras: ["carpets"],
    when: (game) => game.twist === "heavy" || game.done.has("carpet"),
  },
  belly: {
    of: "runway",
    title: "Wheels are for buses.",
    note: "They are still up there, very clean.",
    hint: "Land without the wheels.",
    extras: ["smoke"],
    when: ({ gearDown }) => !gearDown,
  },
  broken: {
    of: "runway",
    title: "Some of it landed.",
    note: "The rest will arrive by boat.",
    hint: "Land with 2 things broken.",
    extras: ["smoke"],
    when: ({ failed }) => failed >= 2,
  },
  fumes: {
    of: "runway",
    title: "Nine seconds of fuel.",
    note: "Gary wants to know what the red light was.",
    hint: "Land at the very last moment.",
    when: ({ timeLeft }) => timeLeft < 9,
  },
  famous: {
    of: "runway",
    title: "On the front page.",
    note: "The famous passenger was asleep all the time.",
    hint: "Bring somebody famous home.",
    extras: ["cameras"],
    when: ({ twist }) => twist === "vip",
  },
  floating: {
    of: "runway",
    title: "Tie it down!",
    note: "The plane is home. It would like to leave again.",
    hint: "Land a plane that wants to float.",
    extras: ["balloons"],
    when: ({ helium }) => helium,
  },
  hic: {
    of: "runway",
    title: "Landed. Hic.",
    note: "That was not turbulence.",
    hint: "Land with hiccups.",
    when: ({ hiccups }) => hiccups,
  },
  asleep: {
    of: "runway",
    title: "Now Gary sleeps too.",
    note: "You talked him down a little too well.",
    hint: "Land with a very calm Gary.",
    when: ({ panic }) => panic < 18,
  },
  stuck_hands: {
    of: "runway",
    title: "He will not let go.",
    note: "They will bury him with that yoke. In forty years.",
    hint: "Land in full panic.",
    when: ({ panic }) => panic > 82,
  },
  needle: {
    of: "runway",
    title: "Missed everything.",
    note: "By about one hat each time.",
    hint: "Slip past 3 things in one flight.",
    extras: ["cameras"],
    when: times("near_miss", 3),
  },
  scratched: {
    of: "runway",
    title: "It was like that before.",
    note: "Gary drew on the scratches with a marker.",
    hint: "Hit something, and land anyway.",
    extras: ["smoke"],
    when: did("bump"),
  },
  opposite: {
    of: "runway",
    title: "Landed. Backwards.",
    note: "In Gary's head the airport is upside down.",
    hint: "Land on opposite day.",
    when: ({ mode }) => mode === "opposite",
  },
  napkin: {
    of: "runway",
    title: "The captain woke up.",
    note: "“Good landing, me,” he said.",
    hint: "Wake the pilot twice and land.",
    when: times("woken", 2),
  },

  // On the island
  nearby: {
    of: "grass",
    title: "Landed. Nearby.",
    note: "The runway was right there. Next to you.",
    hint: "Miss the runway a little.",
  },
  garden: {
    of: "grass",
    title: "Landed. In the salad.",
    note: "The airport restaurant is out of lettuce.",
    hint: "Miss the runway by a lot.",
    when: ({ plane }) => Math.abs(plane.x) > 150,
  },
  beach: {
    of: "grass",
    title: "Landed. On the beach.",
    note: "Gary asked for a towel and a small umbrella.",
    hint: "Come down just after the sea.",
    when: ({ plane }) => plane.z > 420,
  },
  picnic: {
    of: "grass",
    title: "Landed. In a picnic.",
    note: "The cows had just put the cheese out.",
    hint: "Meet the cows on their side.",
    extras: ["herd"],
    when: ({ plane }) => plane.z < 420 && plane.z > -900,
  },
  market: {
    of: "grass",
    title: "Gary opened a shop.",
    note: "Carpets, on grass, next to a plane.",
    hint: "Carry carpets to the wrong place.",
    extras: ["carpets"],
    when: (game) => game.twist === "heavy" || game.done.has("carpet"),
  },
  goose_grass: {
    of: "grass",
    title: "The goose knew the way.",
    note: "It said so. Nobody listened.",
    hint: "Miss the runway with a goose on board.",
    extras: ["goose"],
    when: ({ goose }) => goose !== null,
  },

  // In the sea
  wet: {
    of: "water",
    title: "Landed. Wet.",
    note: "That was the sea, not the runway.",
    hint: "Land in the sea.",
  },
  almost: {
    of: "water",
    title: "So close. So wet.",
    note: "You could swim to the runway from here. You have to.",
    hint: "Fall just short of the island.",
    when: ({ plane }) => plane.z < 1500 && plane.z > 0,
  },
  submarine: {
    of: "water",
    title: "It is a submarine now.",
    note: "The windows are holding. Mostly.",
    hint: "Hit the sea very hard.",
    // More than 14 degrees nose down
    when: ({ plane }) => plane.pitch < -10,
  },
  skis: {
    of: "water",
    title: "Water skiing.",
    note: "The wheels were down. The sea did not care.",
    hint: "Put the wheels down over the sea.",
    when: ({ gearDown }) => gearDown,
  },
  school: {
    of: "water",
    title: "Back to the salmon.",
    note: "They fell from the sky with you. Now they are guides.",
    hint: "Swim after a rain of fish.",
    extras: ["fish"],
    when: ({ seen }) => seen.has("fish"),
  },
  cruise: {
    of: "water",
    title: "It is a cruise now.",
    note: "Dinner at eight. Dancing on the wing.",
    hint: "Swim with a disco on board.",
    extras: ["disco"],
    when: did("button_disco", "button_elbow"),
  },

  // Out of time, out of the picture
  fuel: {
    of: "fuel",
    title: "Out of fuel.",
    note: "The plane is a boat now.",
    hint: "Take your time.",
  },
  fuel_high: {
    of: "fuel",
    title: "Empty. And very high.",
    note: "They had a long time to think about it.",
    hint: "Run dry up in the clouds.",
    when: ({ plane }) => plane.altitude > 1100,
  },
  fuel_close: {
    of: "fuel",
    title: "One litre short.",
    note: "You can see the petrol station from here.",
    hint: "Run dry in front of the runway.",
    when: ({ plane }) => plane.z < 2200,
  },
  wrong_way: {
    of: "missed",
    title: "Wrong way.",
    note: "The airport was back there.",
    hint: "Fly somewhere else.",
  },
  back: {
    of: "missed",
    title: "Back where you started.",
    note: "Gary liked it there. He had peanuts there.",
    hint: "Turn around and go home.",
    when: ({ plane }) => plane.z > 9000,
  },
  mountain: {
    of: "mountain",
    title: "Parked. In a mountain.",
    note: "The runway was in front of it. All 2,400 metres.",
    hint: "Do not stop at the airport.",
  },

  // Things in the way
  jet: {
    of: "jet",
    title: "Now it is a double.",
    note: "Two planes. One sleeping captain in each.",
    hint: "Say hello to the other plane.",
  },
  flock: {
    of: "flock",
    title: "Gary joined the geese.",
    note: "They fly south. He is good at the V.",
    hint: "Get stuck in a family trip.",
  },
  peak: {
    of: "peak",
    title: "Room with a view.",
    note: "Please nobody move. Really. Nobody.",
    hint: "Park on a very small island.",
  },
  balloon: {
    of: "balloon",
    title: "Up, up and nowhere.",
    note: "The balloon goes where the wind goes. So do you.",
    hint: "Hitch a ride on hot air.",
  },
  blimp: {
    of: "blimp",
    title: "Best advert ever.",
    note: "Gary sold 900 carpets from up there.",
    hint: "Read the advert from very close.",
  },
  whale: {
    of: "whale",
    title: "The whale is a taxi.",
    note: "It says it knows a shortcut.",
    hint: "Meet something big that jumps.",
  },

  // Too low, too high
  shark: {
    of: "shark",
    title: "Lunch.",
    note: "It spat out the carpets. Bad year.",
    hint: "Fly low for too long.",
  },
  kraken: {
    of: "kraken",
    title: "A very long hug.",
    note: "Eight arms, and it holds 42 hands.",
    hint: "Fly low. Something else lives there.",
  },
  space: {
    of: "space",
    title: "Gary has left the planet.",
    note: "They opened a carpet shop. Very good reviews.",
    hint: "Fly high for too long.",
  },
  cloud: {
    of: "cloud",
    title: "Time out.",
    note: "The cloud lets you go when everybody says sorry.",
    hint: "Fly high. Somebody up there is grumpy.",
  },
} satisfies Record<string, Ending>;
export type EndingKey = keyof typeof ENDINGS;
export const ALL_ENDINGS = Object.keys(ENDINGS) as EndingKey[];
const catalog: Record<EndingKey, Ending> = ENDINGS;

export const isEnding = (key: string): key is EndingKey =>
  Object.hasOwn(ENDINGS, key);
export const extrasOf = (key: EndingKey): Extra[] => catalog[key].extras ?? [];

/** The one that a flight ends with when nothing special happened. */
const PLAIN = new Set<EndingKey>(["really", "sort_of", "nearby", "wet"]);
PLAIN.add("fuel").add("wrong_way");

/**
 * Picks an ending that fits this flight. One that this player has never seen
 * comes first, so that the same landing does not end the same way again.
 */
export function endingFor(
  game: Game,
  outcome: Outcome,
  random: () => number,
): EndingKey {
  const fits = ALL_ENDINGS.filter((key) => {
    const { of, when } = catalog[key];
    return of === outcome && (!when || when(game));
  });
  const pick = (list: EndingKey[]) => list[Math.floor(random() * list.length)];
  const special = fits.filter((key) => !PLAIN.has(key));
  const fresh = special.filter((key) => !game.known.has(key));
  if (fresh.length) return pick(fresh);
  // After that the plain one is as good as any other, but not the same again:
  // `known` has the one of the last flight at its end.
  const known = [...game.known];
  const old = fits.sort((a, b) => known.indexOf(a) - known.indexOf(b));
  return pick(old.slice(0, Math.ceil(old.length / 2)));
}
