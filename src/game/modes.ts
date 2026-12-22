export type Mode = "normal" | "broken" | "opposite" | "helium" | "chaos";
export type Weather =
  "clear" | "storm" | "fog" | "wind" | "snow" | "night" | "fish" | "rainbow";

export const MODES: Record<
  Mode,
  {
    name: string;
    about: string;
    /** Repairs in one flight. The rest of the trouble is situations. */
    repairs: number;
    /** About how many seconds from one bit of trouble to the next. */
    every: number;
    /** Small storms on the radar. */
    storms: number;
    /** Things in the way that would end the flight, one more or less. */
    hazards: number;
    /** Seconds until the weather changes. */
    weather: number;
  }
> = {
  normal: {
    name: "Just land it",
    about: "3 minutes of fuel",
    repairs: 1,
    every: 13,
    storms: 1,
    hazards: 3,
    weather: 27,
  },
  broken: {
    name: "Everything breaks",
    about: "Read him the manual",
    repairs: 6,
    every: 10,
    storms: 1,
    hazards: 2,
    weather: 30,
  },
  opposite: {
    name: "Opposite day",
    about: "His left is your right",
    repairs: 0,
    every: 14,
    storms: 1,
    hazards: 3,
    weather: 30,
  },
  helium: {
    name: "Helium leak",
    about: "The plane wants to float",
    repairs: 1,
    every: 13,
    storms: 1,
    hazards: 3,
    weather: 27,
  },
  chaos: {
    name: "Worst day ever",
    about: "All of it, at once",
    repairs: 3,
    every: 7,
    storms: 3,
    hazards: 4,
    weather: 17,
  },
};

type Air = {
  /** How hard the air shakes the wings, in degrees a second. */
  gust: number;
  /** How fast the wind pushes the plane sideways, in metres a second. */
  push: number;
  /** How quickly the plane does what Gary does. 1 is normal. */
  grip: number;
  /** Extra panic a second. */
  fear: number;
};
export const WEATHER: Record<Weather, Air & { name: string }> = {
  clear: { name: "Sun", gust: 0, push: 0, grip: 1, fear: 0 },
  storm: { name: "Storm", gust: 2.6, push: 0, grip: 1, fear: 0.15 },
  fog: { name: "Fog", gust: 0, push: 0, grip: 1, fear: 0.1 },
  wind: { name: "Wind", gust: 3.4, push: 4, grip: 1, fear: 0.1 },
  snow: { name: "Snow", gust: 0.8, push: 0, grip: 0.62, fear: 0.05 },
  night: { name: "Night", gust: 0, push: 0, grip: 1, fear: 0.25 },
  fish: { name: "Raining fish", gust: 1.6, push: 0, grip: 0.8, fear: 0.05 },
  rainbow: { name: "Rainbow", gust: 0, push: 0, grip: 1, fear: -0.2 },
};
export const ALL_WEATHER = Object.keys(WEATHER) as Weather[];

/** How the air behaves when several kinds of weather come together. */
export function mix(skies: Weather[]): Air {
  const all = skies.map((name) => WEATHER[name]);
  const sum = (pick: (air: Air) => number) =>
    all.reduce((total, air) => total + pick(air), 0);
  return {
    gust: Math.min(
      4.6,
      sum((air) => air.gust),
    ),
    push: sum((air) => air.push),
    grip: Math.min(...all.map((air) => air.grip)),
    fear: sum((air) => air.fear),
  };
}

export const named = (skies: Weather[]) =>
  skies.map((name) => WEATHER[name].name).join(" + ");

/** Rolls the next weather. Sunshine comes alone, the rest likes company. */
export function rollSkies(
  random: () => number,
  mode: Mode,
  before: Weather[] = [],
): Weather[] {
  const left = ALL_WEATHER.filter((name) => !before.includes(name));
  const draw = () => left.splice(Math.floor(random() * left.length), 1)[0];
  const skies = [draw()];
  const chaos = mode === "chaos";
  if (skies[0] === "clear" && !chaos) return skies;
  const more = chaos ? 1 + Math.floor(random() * 2) : random() < 0.7 ? 1 : 0;
  while (skies.length <= more) {
    const next = draw();
    if (next !== "clear") skies.push(next);
  }
  return skies.filter((name) => name !== "clear");
}
