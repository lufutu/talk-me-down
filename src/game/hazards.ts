import { idealAltitude, sinkRate, turnRate, type Plane } from "./plane.ts";

/** Things in the way. Each one is also the name of how a flight can end. */
export type HazardKind =
  "jet" | "flock" | "peak" | "balloon" | "blimp" | "whale";
type Kind = {
  name: string;
  /** Metres from its middle to its side. */
  wide: number;
  /** Feet from its middle to its top. Without this it stands in the sea. */
  tall?: number;
  /** Metres a second towards the plane. */
  run: number;
  /** Metres a second sideways, at most. */
  drift: number;
  /** Metres away when the radar finds it. */
  sight: number;
  /** Chance that a hit is the end of the flight. */
  ends: number;
};
export const HAZARDS: Record<HazardKind, Kind> = {
  jet: {
    name: "Another plane",
    wide: 60,
    tall: 80,
    run: 42,
    drift: 0,
    sight: 2500,
    ends: 1,
  },
  flock: {
    name: "Geese on holiday",
    wide: 230,
    tall: 70,
    run: 9,
    drift: 5,
    sight: 1750,
    ends: 0.5,
  },
  peak: {
    name: "A big rock",
    wide: 105,
    run: 0,
    drift: 0,
    sight: 1900,
    ends: 1,
  },
  balloon: {
    name: "A hot air balloon",
    wide: 50,
    tall: 130,
    run: 0,
    drift: 5,
    sight: 1650,
    ends: 0.5,
  },
  blimp: {
    name: "A flying advert",
    wide: 95,
    tall: 85,
    run: 0,
    drift: 6,
    sight: 1750,
    ends: 1,
  },
  whale: {
    name: "A whale",
    wide: 70,
    run: 0,
    drift: 0,
    sight: 1500,
    ends: 1,
  },
};
export const ALL_HAZARDS = Object.keys(HAZARDS) as HazardKind[];

export type Hazard = {
  kind: HazardKind;
  x: number;
  z: number;
  /** Its bottom and its top, in feet. */
  low: number;
  high: number;
  drift: number;
  age: number;
  passed: boolean;
  /** What happened when the plane got there. */
  fate: "waits" | "missed" | "hit" | "dodged";
  /** The way around it that is shortest now. */
  way: Way | null;
};
export type Way = "left" | "right" | "over" | "under";
/** What a hazard needs to be on somebody's radar. */
export type Spot = Pick<Hazard, "kind" | "x" | "z" | "low" | "high" | "drift">;

/** Nobody has to dodge closer to the runway than this. */
const LAST = 1800;
const FIRST = 6100;
/** Metres between two of them, so that there is time to come back. */
const ROOM = 1050;

/** Where the plane will meet something, and what. Another list every time. */
export function plan(random: () => number, count: number) {
  const bag = ALL_HAZARDS.map((kind) => ({ kind, order: random() })).sort(
    (a, b) => a.order - b.order,
  );
  const free = FIRST - LAST - ROOM * (count - 1);
  const places = Array.from({ length: count }, () => random() * free).sort(
    (a, b) => b - a,
  );
  const kinds = Array.from(
    { length: count },
    (_, i) => bag[i % bag.length].kind,
  );
  // A whale only jumps high enough for a plane that is almost there.
  const whale = kinds.indexOf("whale");
  if (whale >= 0) kinds.push(...kinds.splice(whale, 1));
  return kinds.map((kind, i) => ({
    kind,
    z: LAST + places[i] + ROOM * (count - 1 - i),
    /** Some come up early, some late. */
    sight: HAZARDS[kind].sight * (0.86 + random() * 0.24),
  }));
}

export function newHazard(
  random: () => number,
  kind: HazardKind,
  z: number,
  plane: Plane,
): Hazard {
  const { tall, drift, wide } = HAZARDS[kind];
  const ideal = idealAltitude(z);
  const off = plane.altitude - idealAltitude(plane.z);
  // Where the plane is most likely to be by then
  const altitude = ideal + Math.max(-150, Math.min(300, off * 0.5));
  const middle = altitude + (random() - 0.5) * 90;
  return {
    kind,
    x: plane.x * 0.25 + (random() - 0.5) * wide * 1.2,
    z,
    low: tall ? middle - tall : 0,
    high: tall ? middle + tall : altitude + (kind === "whale" ? 130 : 320),
    drift: (random() - 0.5) * 2 * drift,
    age: 0,
    passed: false,
    fate: "waits",
    way: null,
  };
}

/** Seconds until the plane is there, below 0 when it is behind. */
export const eta = (plane: Plane, { kind, z }: Pick<Spot, "kind" | "z">) =>
  (plane.z - z) / (plane.speed * 0.514 + HAZARDS[kind].run);

/** The sky belongs to somebody else above this, in feet. */
export const highLine = (z: number) =>
  z > 900 ? idealAltitude(z) + 650 : Infinity;
/** And the sea does below this. */
export const lowLine = (z: number) =>
  z > 1300 ? Math.min(430, idealAltitude(z) * 0.55) : 0;

type Aim = { way: Way; x?: number; altitude?: number; cost: number };
function ways(plane: Plane, spot: Spot): Aim[] {
  const { wide } = HAZARDS[spot.kind];
  const time = eta(plane, spot);
  const middle = spot.x + spot.drift * time;
  // Without orders it follows the way down
  const altitude =
    plane.altitude + idealAltitude(spot.z) - idealAltitude(plane.z);
  const side = (x: number) => Math.max(0, Math.abs(x) - 380) / 25;
  const [left, right] = [middle - wide - 55, middle + wide + 55];
  const [over, under] = [spot.high + 80, spot.low - 80];
  const all: Aim[] = [
    { way: "left", x: left, cost: (plane.x - left) / 19 + side(left) },
    { way: "right", x: right, cost: (right - plane.x) / 19 + side(right) },
  ];
  if (over < highLine(spot.z) - 60)
    all.push({ way: "over", altitude: over, cost: (over - altitude) / 21 });
  if (under > lowLine(spot.z) + 40)
    all.push({ way: "under", altitude: under, cost: (altitude - under) / 25 });
  return all;
}
/** The shortest way around. It stays with `before` unless another is better. */
export function wayAround(plane: Plane, spot: Spot, before: Way | null = null) {
  const all = ways(plane, spot);
  const best = all.reduce((a, b) => (b.cost < a.cost ? b : a));
  const same = all.find(({ way }) => way === before);
  return same && same.cost < Math.max(1, best.cost) + 3 ? same : best;
}

/** The next thing in the way, while there is still something to do about it. */
export function nextUp<T extends Spot>(plane: Plane, spots: readonly T[]) {
  let next: T | null = null;
  for (const spot of spots) {
    const time = eta(plane, spot);
    if (time < 0 || time > 17) continue;
    if (!next || time < eta(plane, next)) next = spot;
  }
  return next;
}

/** Whether it hits the plane if nobody says anything now. */
export function onCourse(plane: Plane, wind: number, spot: Spot) {
  const time = eta(plane, spot);
  const heading = plane.heading + turnRate(plane) * 1.5;
  const x = plane.x + (Math.sin(heading) * plane.speed * 0.514 + wind) * time;
  const altitude = plane.altitude - sinkRate(plane) * time;
  return (
    Math.abs(x - spot.x - spot.drift * time) < HAZARDS[spot.kind].wide + 20 &&
    altitude > spot.low - 30 &&
    altitude < spot.high + 30
  );
}

/** Where the plane should go now: around things, and to the runway after that. */
export function course(
  plane: Plane,
  wind: number,
  spots: readonly (Spot & { way?: Way | null })[],
) {
  const drift = wind / (plane.speed * 0.514);
  const limit = (value: number) => Math.max(-0.45, Math.min(0.45, value));
  let altitude = idealAltitude(plane.z);
  let heading = limit(-plane.x / 1100) - drift;
  const spot = nextUp(plane, spots);
  const aim = spot && wayAround(plane, spot, spot.way);
  if (!spot || !aim) return { heading, altitude, way: null };
  if (aim.x !== undefined) {
    // Further away is fine too, if that is where the runway is.
    const x = aim.way === "left" ? Math.min(0, aim.x) : Math.max(0, aim.x);
    const metres = Math.max(120, (plane.z - spot.z) * 0.6);
    heading = limit((x - plane.x) / metres) - drift;
  } else if (aim.altitude !== undefined)
    altitude =
      aim.way === "over"
        ? Math.max(altitude, aim.altitude)
        : Math.min(altitude, aim.altitude);
  return { heading, altitude, way: aim.way };
}

/** Who comes when the plane is too low or too high for too long. */
export type ChaserKey = "shark" | "kraken" | "space" | "cloud";
export const CHASERS: Record<ChaserKey, "low" | "high"> = {
  shark: "low",
  kraken: "low",
  space: "high",
  cloud: "high",
};
export const ALL_CHASERS = Object.keys(CHASERS) as ChaserKey[];
export const zoneOf = ({ z, altitude }: Plane) =>
  altitude < lowLine(z) ? "low" : altitude > highLine(z) ? "high" : null;
