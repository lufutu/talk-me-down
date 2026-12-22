import {
  isFixing,
  isFlying,
  isPicking,
  type Action,
  type Amount,
  type FixAction,
  type FlyAction,
  type PickAction,
} from "../voice/commands.ts";
import { flyWell, idealAltitude } from "./coach.ts";
import { judge, type Result } from "./landing.ts";
import { isPilotLine, LINES, type LineKey } from "./lines.ts";
import { mix, MODES, rollSkies, type Mode, type Weather } from "./modes.ts";
import { MOUNTAIN, newPlane, steer, step, type Plane } from "./plane.ts";
import { comboFor, landingPoints, newTally, type Reason } from "./points.ts";
import {
  GREEN_HALF,
  HITS_NEEDED,
  needle,
  newRepair,
  type Repair,
  type RepairKind,
} from "./repairs.ts";
import {
  ALL_TWISTS,
  appear,
  ON_THE_WAY,
  REACH,
  SITUATIONS,
  type Cell,
  type Effect,
  type Find,
  type Outcome,
  type SituationKey,
  type Twist,
} from "./situations.ts";

export const FLIGHT_SECONDS = 180;
/** Found fuel never makes a flight longer than this. */
const LONGEST = 194;
/** Seconds between the start of a slap and the moment it lands. */
export const SLAP_LANDS = 0.3;
const AWAKE = [11, 8, 6];
const HARDER: Record<Amount, Amount> = {
  gentle: "normal",
  normal: "hard",
  hard: "hard",
};
const SWAPPED: Partial<Record<FlyAction, FlyAction>> = {
  left: "right",
  right: "left",
  up: "down",
  down: "up",
};

export type Hands = "on" | "off" | "yoke_out";
/** Things that happen in one moment, for the sound and the effects. */
export type Moment =
  | "order"
  | "slap"
  | "bonk"
  | "faint"
  | "lightning"
  | "break"
  | "snip"
  | "zap"
  | "beep"
  | "honk"
  | "hit"
  | "thumb"
  | "fixed"
  | "not_fixed"
  | "situation"
  | "good"
  | "bad"
  | "lucky"
  | "star"
  | "clover"
  | "fuel"
  | "gift"
  | "close"
  | "eject"
  | "turbo"
  | "disco"
  | "hic"
  | "boo"
  | "slip"
  | "blip"
  | "terrain"
  | "weather";

/** One flight: the plane, and Gary, who does exactly what he is told. */
export class Game {
  readonly mode: Mode;
  /** Everything the sky does right now. */
  skies: Weather[];
  readonly twist: Twist;
  plane: Plane;
  panic = 32;
  timeLeft = FLIGHT_SECONDS;
  /** Seconds in the air. */
  clock = 0;
  hands: Hands = "on";
  gearDown = false;
  /** Seconds left of Gary hiding behind his hands. */
  hiding = 0;
  look: "ahead" | "left" | "right" | "out" = "ahead";
  /** `clip` names the recording of the line in public/gary. */
  line = { id: 0, text: LINES.hello[0], clip: "hello-0", pilot: false };
  orders = 0;
  result: Result | null = null;
  /** Seconds since the player last said something useful. */
  quiet = 0;

  /** `left` counts down while he is awake, or knocked out. */
  pilot = { state: "asleep" as "asleep" | "awake" | "out" | "gone", left: 0 };
  slaps = 0;
  /** Seconds since Gary lifted his hand, or null when he is not slapping. */
  slapping: number | null = null;

  /** What Gary needs a decision about. */
  situation: { key: SituationKey; left: number } | null = null;
  /** How the last one ended, for the picture. */
  ending: { key: SituationKey; good: boolean; since: number } | null = null;
  /** The goose stays once it has made up its mind. */
  goose: "friend" | "angry" | null = null;
  disco = 0;
  /** Whether there is a cow on the runway this time. */
  cow = false;
  hiccups: boolean;
  /** Each one turns something that goes wrong into something good. */
  clovers = 1;
  finds: Find[] = [];
  cells: Cell[] = [];

  points = 0;
  tally = newTally();
  /** Good things in a row. */
  streak = 0;
  bestCombo = 1;
  /** Points of this moment, to show them on the screen. */
  gained: { points: number; why: Reason }[] = [];
  /** Every weather of this flight. */
  seen = new Set<Weather>();
  /** Things that happened at least once, for the stickers. */
  done = new Map<string, number>();

  repair: Repair | null = null;
  fixed = 0;
  failed = 0;

  /** Seconds the radar still shows nothing but noise. */
  blind = 0;
  /** Metres a second to the right. */
  wind = 0;
  helium: boolean;
  /** Everything that happened since somebody last emptied this list. */
  moments: Moment[] = [];

  private beforeFlying: Plane["target"] | null = null;
  private lookLeft = 0;
  private sinceLine = 0;
  private sinceComfort = 99;
  private sinceRepair = 99;
  private drift = 0;
  private woken = 0;
  private used = new Map<LineKey, number>();
  private nextLine: { wait: number; key: LineKey } | null = null;
  private nextBreak: number;
  private nextFlash = 9;
  private nextWeather: number;
  private changes: boolean;
  private tow = 0;
  /** Metres before the runway where a cow walks onto it, or 0 for no cow. */
  private cowAt: number;
  private nextBlip: number;
  private warned = false;
  private nextHiccup = 9;
  private nextSlip = 16;
  private trail: Action[] = [];
  private kind = new Set<string>();
  private sinceSituation = 99;
  private deck: ("repair" | SituationKey)[];
  private lineEarned = 0;
  private greeted = false;
  private kinds: RepairKind[] = [];
  private random: () => number;

  constructor(
    random: () => number = Math.random,
    { mode = "normal", skies, twist }: Partial<GameOptions> = {},
  ) {
    this.random = random;
    this.mode = mode;
    this.plane = newPlane(random);
    this.helium = mode === "helium";
    this.skies = skies ?? rollSkies(random, mode);
    this.changes = !skies;
    for (const name of this.skies) this.seen.add(name);
    this.twist = twist ?? this.pick(ALL_TWISTS);
    const { every, repairs, weather } = MODES[mode];
    // The first trouble can come at once, or let you wait for it.
    this.nextBreak = every * (0.4 + random() * 1.1);
    this.nextBlip = 2 + random() * 5;
    this.cowAt = random() < 0.7 ? 1150 + random() * 1700 : 0;
    this.nextWeather = weather * (0.8 + random() * 0.4);
    this.hiccups = this.twist === "hiccups";
    if (this.twist === "socks") this.clovers += 2;
    if (this.twist === "coffee" || this.twist === "vip") this.panic = 42;
    this.setWind();
    // The same things in another order every time, and never all of them.
    this.deck = this.shuffle([
      ...this.shuffle(ON_THE_WAY),
      ...Array.from({ length: repairs }, () => "repair" as const),
    ]);
    if (mode === "broken")
      this.deck.sort((a, b) => Number(b === "repair") - Number(a === "repair"));
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)];
  }
  private shuffle<T>(list: readonly T[]): T[] {
    return list
      .map((item) => ({ item, order: this.random() }))
      .sort((x, y) => x.order - y.order)
      .map(({ item }) => item);
  }

  get combo() {
    return comboFor(this.streak);
  }
  /** Everything counts double under a rainbow, and in a disco. */
  get double() {
    return this.disco > 0 || this.skies.includes("rainbow");
  }
  /** Whether Gary already heard these kind words. */
  heard(kindness: string) {
    return this.kind.has(kindness);
  }

  get distance() {
    return Math.hypot(this.plane.x, this.plane.z);
  }

  /** `ago` is how many seconds back the player said it. */
  order(action: Action, amount: Amount, fixes = false, ago = 0, said = "") {
    if (this.result) return;
    if (isPicking(action)) return this.decide(action);
    if (isFixing(action)) return this.fix(action, ago);
    if (fixes && this.beforeFlying) this.plane.target = this.beforeFlying;
    this.beforeFlying = { ...this.plane.target };
    if (!fixes) this.orders++;
    this.quiet = 0;
    this.moments.push("order");
    if (action === "comfort") return this.comfort(said || action);
    if (this.hiding > 0) return this.say("hiding");
    if (isFlying(action)) return this.fly(action, amount);

    switch (action) {
      case "pull_out":
        if (this.hands === "yoke_out") return this.say("yoke_still_out");
        this.hands = "yoke_out";
        steer(this.plane, "stop", "normal");
        this.scare(8);
        return this.say("pull_out");
      case "put_back":
        if (this.hands !== "yoke_out") return this.say("nothing_to_put_back");
        this.hands = "on";
        steer(this.plane, "stop", "normal");
        return this.say("put_back");
      case "let_go":
        if (this.hands === "yoke_out") return this.say("dropped_yoke");
        this.hands = "off";
        steer(this.plane, "stop", "normal");
        this.drift = this.random() < 0.5 ? -1 : 1;
        this.scare(6);
        return this.say("let_go");
      case "hold":
        if (this.hands === "yoke_out") return this.say("yoke_still_out");
        this.hands = "on";
        steer(this.plane, "stop", "normal");
        return this.say("hold");
      case "calm_down":
        this.scare(10);
        return this.say("calm_down");
      case "gear":
        if (this.gearDown) return this.say("gear_again");
        this.gearDown = true;
        return this.say("gear");
      case "look_left":
      case "look_right":
      case "look_out":
        this.look = action.slice(5) as "left" | "right" | "out";
        this.lookLeft = 2.5;
        return this.say(action);
      case "wake":
        if (this.pilot.state === "gone") return this.say("captain_gone");
        this.look = "left";
        this.lookLeft = 2.5;
        return this.say("wake");
      case "slap":
        if (this.slapping !== null) return;
        if (this.pilot.state === "gone") return this.say("captain_gone");
        this.slapping = 0;
        this.slaps++;
        return this.say(this.hands === "yoke_out" ? "slap_yoke" : "slap");
    }
  }

  /** A whole sentence went by and Gary found nothing to do in it. */
  confused() {
    if (this.result) return;
    this.quiet = 0;
    this.scare(2);
    this.say("confused");
  }

  step(dt: number) {
    if (this.result) return;
    const { plane, pilot } = this;
    const sky = mix(this.skies);
    this.clock += dt;
    this.quiet += dt;
    this.sinceLine += dt;
    this.sinceComfort += dt;
    this.sinceRepair += dt;
    this.sinceSituation += dt;
    this.disco = Math.max(0, this.disco - dt);
    if (this.ending) this.ending.since += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.blind = Math.max(0, this.blind - dt);
    this.lookLeft -= dt;
    if (this.lookLeft <= 0) this.look = "ahead";
    if (this.nextLine && (this.nextLine.wait -= dt) <= 0)
      this.say(this.nextLine.key);

    this.changeSky(dt);
    if (this.slapping !== null) this.swing(this.slapping, dt);
    if (pilot.state !== "asleep") this.pilotStep(dt);
    const awake = pilot.state === "awake";
    if (awake) flyWell(plane, this.wind);
    else if (this.hands !== "on") {
      const slide = plane.target.roll + (this.drift || 1) * 2.5 * dt;
      plane.target.roll = Math.max(-40, Math.min(40, slide));
    }
    if (this.panic > 55 && this.hands === "on" && !awake)
      plane.roll += Math.sin(this.clock * 6) * (this.panic - 55) * 0.4 * dt;
    if (sky.gust) {
      const t = this.clock;
      const gust =
        Math.sin(t * 1.3) + Math.sin(t * 2.9 + 1) * 0.8 + Math.sin(t * 0.47);
      plane.roll += gust * sky.gust * dt;
    }
    plane.x += this.wind * dt;
    if (this.helium) plane.altitude += 5 * dt;
    if (this.twist === "heavy") plane.altitude -= 3 * dt;
    if (this.tow > 0) {
      this.tow -= dt;
      plane.x -= plane.x * 0.8 * dt;
    }
    step(plane, dt, sky.grip);
    this.troubleStep(dt);
    this.twistStep(dt);
    this.radarStep(dt);
    this.stayOnLine(dt);

    const low = plane.altitude < 260 && plane.z > 1500;
    const fear =
      0.28 +
      sky.fear +
      (Math.abs(plane.roll) > 30 ? 2.4 : 0) +
      (Math.abs(plane.pitch) > 11 ? 1.8 : 0) +
      (low ? 2 : 0) +
      (this.hands === "on" ? 0 : 1.6) +
      (this.repair || this.situation ? 0.5 : 0) +
      (this.quiet > 9 ? 0.9 : 0);
    if (this.hiding > 0) {
      this.hiding -= dt;
      if (this.hiding <= 0) {
        this.hiding = 0;
        this.panic = 68;
        this.say("back_from_hiding");
      }
    } else if (awake) {
      this.panic = Math.max(20, this.panic - 1.5 * dt);
    } else {
      this.scare(Math.max(0, fear) * dt);
      if (this.panic >= 100) {
        this.hiding = 5;
        steer(plane, "stop", "normal");
        this.say("start_hiding");
      }
    }

    if (this.quiet > 7 && this.sinceLine > 7 && !this.hiding && !awake)
      this.chatter();
    const broken = this.failed + (this.repair ? 1 : 0);
    if (plane.altitude <= 0) {
      plane.altitude = 0;
      this.result = judge(plane, this.panic, this.gearDown, broken);
    } else if (this.timeLeft <= 0) {
      this.result = judge(plane, this.panic, this.gearDown, broken, "fuel");
    } else if (plane.z < MOUNTAIN) {
      this.result = judge(plane, this.panic, this.gearDown, broken, "mountain");
    } else if (Math.abs(plane.x) > 5200 || plane.z > 9800) {
      this.result = judge(plane, this.panic, this.gearDown, broken, "missed");
    }
    if (this.result) {
      const { panic, timeLeft, clovers, gearDown: gear } = this;
      const rest = { panic, timeLeft, clovers, gear };
      this.add(landingPoints(plane, this.result, rest), "landing");
      this.say(this.result.outcome);
    }
  }

  /** Points as they are, without the combo. */
  private add(points: number, why: Reason) {
    this.points += points;
    this.tally[why] += points;
  }

  /** Points for something good. The combo makes them worth more. */
  private earn(base: number, why: Reason, counts = true) {
    if (counts) this.streak++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const worth = this.twist === "vip" ? 1.5 : 1;
    const points =
      Math.round((base * this.combo * worth * (this.double ? 2 : 1)) / 10) * 10;
    this.add(points, why);
    this.gained.push({ points, why });
  }

  private note(what: string) {
    this.done.set(what, (this.done.get(what) ?? 0) + 1);
  }

  /** A little for every second in the right place. */
  private stayOnLine(dt: number) {
    const { x, z, altitude } = this.plane;
    if (z < 0 || Math.abs(x) > 70 || this.pilot.state === "awake") return;
    if (Math.abs(altitude - idealAltitude(z)) > 90) return;
    this.lineEarned += 12 * this.combo * (this.double ? 2 : 1) * dt;
    const whole = Math.floor(this.lineEarned / 10) * 10;
    this.lineEarned -= whole;
    this.add(whole, "line");
  }

  /** What the twist of this flight does all the time. */
  private twistStep(dt: number) {
    const { plane } = this;
    const flying = this.pilot.state !== "awake" && plane.z > 700;
    if (this.hiccups && flying && (this.nextHiccup -= dt) <= 0) {
      this.nextHiccup = 6 + this.random() * 4;
      plane.roll += this.random() < 0.5 ? -13 : 13;
      this.moments.push("hic");
      if (this.sinceLine > 3) this.say("hiccup");
    }
    const free = !this.repair && !this.situation && this.hands === "on";
    if (this.twist !== "butter" || !flying || !free) return;
    if ((this.nextSlip -= dt) > 0 || plane.z < 1500) return;
    this.nextSlip = 24 + this.random() * 14;
    this.hands = "off";
    this.drift = this.random() < 0.5 ? -1 : 1;
    this.moments.push("slip");
    this.say("buttery");
  }

  /** Catches what floats by, and shakes in the small storms. */
  private radarStep(dt: number) {
    const { plane } = this;
    this.nextBlip -= dt;
    if (this.nextBlip <= 0) this.blip();
    if (!this.warned && plane.z < -900) {
      this.warned = true;
      this.scare(10);
      this.moments.push("terrain");
      this.say("mountain_ahead");
    }
    for (const find of this.finds) {
      find.age += dt;
      if (find.taken) continue;
      if (Math.hypot(find.x - plane.x, find.z - plane.z) > REACH) continue;
      find.taken = true;
      this.catch(find);
    }
    for (const cell of this.cells) {
      cell.age += dt;
      cell.x += cell.drift * dt;
      const edge = Math.hypot(cell.x - plane.x, cell.z - plane.z) - cell.radius;
      const outside = cell.closest > 0;
      cell.closest = Math.min(cell.closest, edge);
      if (edge < 0) {
        plane.roll += Math.sin(this.clock * 5) * 20 * dt;
        plane.altitude += Math.sin(this.clock * 3) * 9 * dt;
        this.scare(2.2 * dt);
        if (outside) {
          this.streak = 0;
          this.blind = 1.2;
          this.moments.push("lightning");
          this.note("cell");
          if (!this.busy()) this.say("in_cell");
        }
      }
      if (cell.passed || plane.z > cell.z - cell.radius) continue;
      cell.passed = true;
      if (cell.closest <= 0 || cell.closest > 110) continue;
      this.earn(250, "style");
      this.moments.push("close");
      this.note("close");
      if (!this.busy()) this.say("close_call");
    }
  }

  /** Something new comes up on the radar, at no fixed time. */
  private blip() {
    const things = 6 + MODES[this.mode].storms;
    this.nextBlip = (95 / things) * (0.4 + this.random() * 1.2);
    const stormy = this.random() * things > 6;
    const there = [...this.finds.filter((find) => !find.taken), ...this.cells];
    const thing = appear(this.random, this.plane.z, stormy, there);
    if (!thing) return;
    if ("find" in thing) this.finds.push(thing.find);
    else this.cells.push(thing.cell);
    this.moments.push("blip");
  }

  private busy() {
    return !!this.repair || !!this.situation || this.slapping !== null;
  }

  private catch({ kind }: Find) {
    this.note(kind);
    this.moments.push(kind);
    let line: LineKey;
    if (kind === "star") {
      this.earn(300, "finds");
      line = "got_star";
    } else if (kind === "clover") {
      this.earn(100, "finds");
      this.clovers++;
      line = "got_clover";
    } else if (kind === "fuel") {
      this.earn(100, "finds");
      this.refuel(12);
      line = "got_fuel";
    } else {
      const luck = this.random();
      if (luck < 0.4) {
        this.earn(700, "finds");
        line = "got_money";
      } else if (luck < 0.75 || this.lucky()) {
        this.earn(250, "finds");
        this.note("carpet");
        line = "got_carpet";
      } else {
        this.streak = 0;
        this.scare(12);
        this.note("bees");
        this.moments.push("bad");
        line = "got_bees";
      }
    }
    if (!this.busy()) this.say(line);
  }

  private refuel(seconds: number) {
    this.timeLeft = Math.min(LONGEST - this.clock, this.timeLeft + seconds);
  }

  /** Uses a clover, if there is one, to save something that goes wrong. */
  private lucky() {
    if (this.clovers <= 0) return false;
    this.clovers--;
    this.moments.push("lucky");
    this.note("lucky");
    return true;
  }

  private decide(action: PickAction) {
    const word = action.slice(5);
    const { situation } = this;
    if (word === "boo") {
      this.quiet = 0;
      this.moments.push("boo");
      if (!this.hiccups) {
        this.scare(3);
        return this.busy() ? undefined : this.say("not_scared");
      }
      this.hiccups = false;
      this.earn(400, "trouble");
      this.note("boo");
      return this.say("hiccups_gone");
    }
    const choice =
      situation &&
      SITUATIONS[situation.key].choices.find(({ pick }) => pick === word);
    // A word from another situation, or the transcript says it once more.
    if (!choice) return;
    this.orders++;
    this.quiet = 0;
    this.moments.push("order");
    let outcome = this.roll(choice.outcomes);
    const better = choice.outcomes.filter(({ good }) => good);
    if (!outcome.good && this.lucky()) outcome = this.roll(better);
    this.endSituation(outcome, true);
  }

  private roll(outcomes: Outcome[]) {
    let left =
      this.random() * outcomes.reduce((sum, { odds }) => sum + odds, 0);
    return outcomes.find(({ odds }) => (left -= odds) < 0) ?? outcomes[0];
  }

  private endSituation(outcome: Outcome, asked: boolean) {
    const { key } = this.situation!;
    const { good, points, panic, line, effect } = outcome;
    this.situation = null;
    this.sinceSituation = 0;
    this.ending = { key, good, since: 0 };
    this.rest();
    this.note(line);
    this.panic = Math.max(0, Math.min(100, this.panic + panic));
    this.moments.push(good ? "good" : "bad");
    if (!good || !asked) this.streak = 0;
    if (good && asked) this.earn(points, "trouble");
    if (effect) this.happen(effect, good);
    this.say(line);
  }

  private happen(effect: Effect, good: boolean) {
    const { plane } = this;
    switch (effect) {
      case "jerk":
        plane.roll += this.random() < 0.5 ? -24 : 24;
        return this.moments.push("honk");
      case "goose":
        this.goose = good ? "friend" : "angry";
        return;
      case "turbo": {
        // Along the way in, so that nobody has to dive after it.
        const far = Math.min(420, Math.max(0, plane.z - 1500));
        plane.altitude += idealAltitude(plane.z - far) - idealAltitude(plane.z);
        plane.z -= far;
        return this.moments.push("turbo");
      }
      case "disco":
        this.disco = 14;
        return this.moments.push("disco");
      case "eject":
        this.pilot = { state: "gone", left: 13 };
        return this.moments.push("eject");
      case "tow":
        this.tow = 3;
        return;
      case "blind":
        this.blind = 5;
        return;
      case "sunny":
        return this.changeWeather(["clear"]);
      case "fishy":
        return this.changeWeather(["fish"]);
      case "fuel":
        return this.refuel(20);
      case "clovers":
        this.clovers += 2;
        return;
      case "hop":
        plane.altitude += 16;
    }
  }

  private fly(action: FlyAction, amount: Amount) {
    if (this.pilot.state === "awake") return this.say("pilot_has_it");
    if (
      this.hands === "yoke_out" &&
      action !== "faster" &&
      action !== "slower"
    ) {
      this.scare(2);
      return this.say("yoke_still_out");
    }
    if (this.hands === "off") this.hands = "on";
    const { twist, plane } = this;
    const tooMuch =
      amount !== "hard" &&
      (this.panic > 72 || (twist === "coffee" && this.random() < 0.3));
    const opposite = this.mode === "opposite";
    // Now and then he mixes up his hands. Never when it is about to matter.
    const swapped = SWAPPED[action];
    const oops =
      !opposite &&
      !!swapped &&
      plane.z > 1800 &&
      this.orders > 4 &&
      this.random() < (this.panic > 60 ? 0.09 : 0.04);
    steer(
      plane,
      opposite || oops ? (swapped ?? action) : action,
      tooMuch ? HARDER[amount] : amount,
    );
    this.trail = [...this.trail.slice(-3), action];
    const same = this.trail.filter((word) => word === action).length;
    if (oops) {
      this.note("mixed_up");
      return this.say("mixed_up");
    }
    if (tooMuch && action !== "stop") return this.say("too_much");
    if (same > 2) return this.say("boring");
    this.say(action);
  }

  /** The same kind words work once. After that he has heard them before. */
  private comfort(words: string) {
    const old = this.kind.has(words);
    this.kind.add(words);
    if (this.sinceComfort < 6) {
      this.panic = Math.max(0, this.panic - 1);
      return this.say("comfort_again");
    }
    this.sinceComfort = 0;
    this.panic = Math.max(0, this.panic - (old ? 3 : 16));
    if (this.hiding > 0) this.hiding = Math.min(this.hiding, 0.6);
    if (old) return this.say("same_kindness");
    this.earn(60, "style", false);
    this.say("comfort");
  }

  private swing(since: number, dt: number) {
    this.slapping = since + dt;
    if (since < SLAP_LANDS && this.slapping >= SLAP_LANDS) this.slapLands();
    if (this.slapping > 0.8) this.slapping = null;
  }

  private slapLands() {
    const { pilot } = this;
    const withYoke = this.hands === "yoke_out";
    this.moments.push(withYoke ? "bonk" : "slap");
    this.scare(4);
    if (withYoke || pilot.state === "awake") {
      this.knockOut();
      if (!withYoke) this.nextLine = { wait: 1.1, key: "slap_awake" };
    } else if (pilot.state === "out") {
      this.nextLine = { wait: 1.1, key: "slap_out" };
    } else if (this.woken > 0 && this.random() < 0.25) {
      this.nextLine = { wait: 1.1, key: "slap_snore" };
    } else {
      const sleepy =
        (this.skies.includes("night") ? 0.7 : 1) *
        (this.twist === "light" ? 1.8 : 1);
      pilot.state = "awake";
      pilot.left = AWAKE[Math.min(this.woken, AWAKE.length - 1)] * sleepy;
      this.woken++;
      this.note("woken");
      this.earn(200, "style", false);
      this.nextLine = { wait: 0.9, key: "pilot_awake" };
    }
  }

  private knockOut() {
    this.pilot = { state: "out", left: 14 };
    steer(this.plane, "stop", "normal");
    this.moments.push("faint");
  }

  private pilotStep(dt: number) {
    const { pilot, plane } = this;
    pilot.left -= dt;
    if (pilot.state === "gone") {
      if (pilot.left > 0) return;
      this.pilot = { state: "asleep", left: 0 };
      this.moments.push("bonk");
      if (!this.busy()) this.say("captain_back");
      return;
    }
    if (pilot.state === "out") {
      if (pilot.left <= 0) this.pilot = { state: "asleep", left: 0 };
      return;
    }
    // He is no help for the landing itself.
    if (plane.z < 800) {
      this.knockOut();
      return this.say("pilot_runway");
    }
    if (pilot.left > 0) return;
    if (this.random() < 0.5) {
      this.knockOut();
      return this.say("pilot_faint");
    }
    this.pilot = { state: "asleep", left: 0 };
    steer(plane, "stop", "normal");
    this.say("pilot_sleep");
  }

  private changeSky(dt: number) {
    if (!this.greeted && this.clock > 5 && this.sinceLine > 2.5) {
      this.greeted = true;
      if (!this.busy())
        this.say(this.helium ? "helium" : `weather_${this.pick(this.skies)}`);
    }
    if (this.skies.includes("storm") && (this.nextFlash -= dt) <= 0) {
      this.nextFlash = 9 + this.random() * 9;
      this.blind = 1.6;
      this.scare(4);
      this.moments.push("lightning");
      if (this.sinceLine > 3 && !this.busy()) this.say("lightning");
    }
    if (this.changes && (this.nextWeather -= dt) <= 0) {
      this.changeWeather(rollSkies(this.random, this.mode, this.skies));
      if (this.mode === "chaos") this.helium = this.random() < 0.3;
      if (!this.busy()) this.say(`weather_${this.pick(this.skies)}`);
    }
  }

  private changeWeather(skies: Weather[]) {
    this.nextWeather = MODES[this.mode].weather * (0.8 + this.random() * 0.4);
    this.skies = skies;
    this.setWind();
    for (const name of skies) this.seen.add(name);
    this.moments.push("weather");
  }

  private setWind() {
    this.wind = mix(this.skies).push * (this.random() < 0.5 ? -1 : 1);
  }

  /** One bit of trouble at a time: a situation, or something that breaks. */
  private troubleStep(dt: number) {
    const { situation, plane } = this;
    if (this.repair) return this.repairStep(this.repair, dt);
    if (situation) {
      if (this.hiding > 0) return;
      situation.left -= dt;
      if (situation.left > 0) return;
      // Nobody said anything, so Gary decides. That is worth nothing.
      this.note("alone");
      const { choices } = SITUATIONS[situation.key];
      return this.endSituation(this.roll(this.pick(choices).outcomes), false);
    }
    const ready =
      this.hiding <= 0 &&
      this.hands === "on" &&
      this.slapping === null &&
      this.pilot.state !== "awake";
    if (!ready) return;
    if (this.sinceSituation > 3 && this.sinceRepair > 3)
      if (plane.z < this.cowAt && plane.z > 900) {
        this.cowAt = 0;
        this.cow = true;
        return this.startSituation("cow");
      }
    this.nextBreak -= dt;
    // Late enough to surprise, early enough to answer before the ground does
    if (this.nextBreak > 0 || plane.z < 950) return;
    // A repair takes longer, so near the runway something else comes first.
    const at = plane.z > 2300 ? 0 : this.deck.findIndex((x) => x !== "repair");
    const [next] = at < 0 ? [] : this.deck.splice(at, 1);
    if (!next) return;
    if (next !== "repair") return this.startSituation(next);
    if (!this.kinds.length)
      this.kinds = this.shuffle(["wires", "buttons", "gauge"]);
    const kind = this.kinds.pop()!;
    this.repair = newRepair(kind, this.random);
    steer(plane, "straight", "normal");
    this.moments.push("break");
    this.say(`break_${kind}`);
  }

  private startSituation(key: SituationKey) {
    const { seconds, line } = SITUATIONS[key];
    this.situation = { key, left: seconds };
    this.ending = null;
    this.moments.push("situation");
    this.say(line);
  }

  /** A break before the next trouble. Nobody knows how long. */
  private rest() {
    this.nextBreak = MODES[this.mode].every * (0.5 + this.random() * 1.5);
  }

  private repairStep(repair: Repair, dt: number) {
    const { plane } = this;
    if (repair.kind === "gauge") repair.clock += dt;
    if (this.hiding > 0) return;
    repair.left -= dt;
    if (repair.kind === "gauge")
      plane.speed = Math.max(95, plane.speed - 5 * dt);
    if (repair.kind === "buttons" && this.pilot.state !== "awake")
      plane.altitude -= 7 * dt;
    if (repair.left > 0) return;
    this.endRepair(false);
    this.scare(12);
    this.say("not_fixed");
  }

  private endRepair(worked: boolean) {
    this.repair = null;
    this.sinceRepair = 0;
    this.rest();
    if (worked) {
      this.fixed++;
      this.earn(500, "repairs");
    } else {
      this.failed++;
      this.streak = 0;
    }
    this.moments.push(worked ? "fixed" : "not_fixed");
  }

  private fix(action: FixAction, ago: number) {
    const { repair } = this;
    const [verb, what] = action.split("_");
    const kind = { cut: "wires", press: "buttons", hit: "gauge" }[verb];
    if (!repair || repair.kind !== kind) {
      // The transcript may repeat the last answer after the repair is over.
      if (repair || this.sinceRepair < 4) return;
      this.orders++;
      this.quiet = 0;
      return this.say("nothing_to_fix");
    }
    this.orders++;
    this.quiet = 0;
    if (this.hiding > 0) return this.say("hiding");

    if (repair.kind === "wires") {
      const wire = repair.wires.find((color) => color === what);
      if (!wire || repair.cut.includes(wire)) return this.say("confused");
      repair.cut.push(wire);
      if (wire === repair.answer) {
        this.moments.push("snip");
        return this.works();
      }
      return this.hurts("zap", "wrong_wire");
    }
    if (repair.kind === "buttons") {
      if (what !== repair.order[repair.done]) {
        // Saying the last one again is not a mistake.
        if (repair.done && what === repair.order[repair.done - 1]) return;
        repair.done = 0;
        return this.hurts("honk", "wrong_button");
      }
      repair.done++;
      this.moments.push("beep");
      if (repair.done === repair.order.length) return this.works();
      return this.say("button_ok");
    }
    const at = needle(repair.clock - Math.min(ago, 2));
    if (Math.abs(at - repair.green) > GREEN_HALF)
      return this.hurts("thumb", "hit_missed");
    repair.hits++;
    this.moments.push("hit");
    if (repair.hits >= HITS_NEEDED) return this.works();
    // The green part moves, so the same rhythm does not work twice.
    repair.green = 0.25 + ((repair.green + 0.3) % 0.5);
    this.say("hit_ok");
  }

  private hurts(moment: Moment, line: LineKey) {
    this.moments.push(moment);
    this.streak = 0;
    this.scare(9);
    this.say(line);
  }

  private works() {
    this.endRepair(true);
    this.panic = Math.max(0, this.panic - 10);
    this.say("fixed");
  }

  private scare(amount: number) {
    this.panic = Math.min(100, this.panic + amount);
  }

  private chatter() {
    const { roll, altitude, z } = this.plane;
    if (Math.abs(roll) > 25) this.say("idle_tilted");
    else if (z < 2600 && !this.gearDown) this.say("idle_gear");
    else if (z < 1600) this.say("idle_runway");
    else if (altitude < 500) this.say("idle_low");
    else this.say("idle");
  }

  private say(key: LineKey) {
    const lines = LINES[key];
    const turn = this.used.get(key) ?? Math.floor(this.random() * lines.length);
    this.used.set(key, turn + 1);
    const pick = turn % lines.length;
    const clip = `${key}-${pick}`;
    this.line = {
      id: this.line.id + 1,
      text: lines[pick],
      clip,
      pilot: isPilotLine(clip),
    };
    this.nextLine = null;
    this.sinceLine = 0;
  }
}

/** `skies` and `twist` are rolled when nobody asks for something. */
export type GameOptions = { mode: Mode; skies: Weather[]; twist: Twist };
