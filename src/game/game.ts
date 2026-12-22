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
import { feelingOf, topicOf } from "./chatter.ts";
import { flyWell } from "./coach.ts";
import {
  BAD_WORK,
  crewEnding,
  GOOD_WORK,
  HIGH,
  LOW,
  NEGLECT,
  PLACES,
  pushOf,
  surpriseOf,
  verdictOf,
  type Job,
  type Place,
  type Push,
  type Surprise,
  type Thing,
} from "./crew.ts";
import { ENDINGS, endingFor } from "./endings.ts";
import {
  CHASERS,
  course,
  eta,
  HAZARDS,
  newHazard,
  nextUp,
  onCourse,
  plan,
  wayAround,
  zoneOf,
  type ChaserKey,
  type Hazard,
} from "./hazards.ts";
import { judge, type Early, type Result } from "./landing.ts";
import { isPilotLine, LINES, type LineKey } from "./lines.ts";
import { mix, MODES, rollSkies, type Mode, type Weather } from "./modes.ts";
import {
  idealAltitude,
  MOUNTAIN,
  newPlane,
  steer,
  step,
  type Plane,
} from "./plane.ts";
import { comboFor, landingPoints, newTally, type Reason } from "./points.ts";
import {
  HITS_NEEDED,
  lastGreen,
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
/** Seconds the needle waits for the word once somebody starts to talk. */
const WAIT_FOR_WORD = 2;
/** Seconds between the start of a slap and the moment it lands. */
export const SLAP_LANDS = 0.3;
/** Pranks that shake the plane at the same time. */
const MOST_MESS = 12;
const AWAKE = [11, 8, 6];
/** What an answer to the manual is for. */
const repairFor = (action: FixAction): RepairKind =>
  action === "hit" ? "gauge" : action.startsWith("cut_") ? "wires" : "buttons";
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
  | "splat"
  | "weather"
  | "hazard"
  | "bump"
  | "chase"
  | "bite"
  | "escape";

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
  /** Things in the way that the radar has found. */
  hazards: Hazard[] = [];
  private dodging = false;
  /** Who is after the plane, and how close: 0 is far away, 1 has got it. */
  chaser: { key: ChaserKey; near: number; since: number } | null = null;
  /** Endings that this player has seen before. */
  known: ReadonlySet<string>;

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

  /** How well friends look after each job, 0 to 100. Empty without friends. */
  care = new Map<Job, number>();
  /** Everything that friends threw, in order. */
  pranks: { thing: Thing; place: Place }[] = [];
  /** What is left of the pranks. It shakes the plane until friends clean up. */
  mess = 0;
  /** Seconds that all of them worked together. */
  together = 0;
  /** What friends want Gary to do when the player says nothing. */
  votes: string[] = [];
  /** Number of the last situation. */
  round = 0;

  /** How a job was when the last friend left it. */
  private left = new Map<Job, number>();
  private nextFlicker = 0;
  private crewEarned = 0;
  private beforeFlying: Plane["target"] | null = null;
  private lookLeft = 0;
  private sinceLine = 0;
  private sinceComfort = 99;
  private sinceRepair = 99;
  private sinceHit = 99;
  /** An order that nobody needed, in the sentence that is spoken now. */
  private unused: "pick" | "fix" | null = null;
  /** What they already talked about. */
  private topics = new Set<LineKey>();
  /** Where the needle was when somebody started to talk. */
  private shout: { clock: number; left: number } | null = null;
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
  /** What is still to come, and where. */
  private ahead: ReturnType<typeof plan>;
  /** Seconds too low or too high, and when the next bite comes. */
  private strayed = 0;
  private nextSnap = 0;
  private lastChaser: ChaserKey | null = null;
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
    { mode = "normal", skies, twist, known }: Partial<GameOptions> = {},
  ) {
    this.known = known ?? new Set();
    this.random = random;
    this.mode = mode;
    this.plane = newPlane(random);
    this.helium = mode === "helium";
    this.skies = skies ?? rollSkies(random, mode);
    this.changes = !skies;
    for (const name of this.skies) this.seen.add(name);
    this.twist = twist ?? this.pick(ALL_TWISTS);
    const { every, repairs, weather, hazards } = MODES[mode];
    this.ahead = plan(random, hazards + Math.floor(random() * 3) - 1);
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

  /**
   * `ago` is how many seconds back the player said it. False when there is
   * nothing to do with it now, like "duck" when no button is broken. Then the
   * whole sentence may still mean something: give it to `mumble`.
   */
  order(
    action: Action,
    amount: Amount,
    fixes = false,
    ago = 0,
    said = "",
  ): boolean {
    if (this.result) return true;
    if (isPicking(action) && action !== "pick_boo" && !this.choice(action)) {
      this.unused = "pick";
      return false;
    }
    if (isFixing(action) && this.repair?.kind !== repairFor(action)) {
      this.unused = "fix";
      return false;
    }
    this.obey(action, amount, fixes, ago, said);
    return true;
  }

  private obey(
    action: Action,
    amount: Amount,
    fixes: boolean,
    ago: number,
    said: string,
  ) {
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
      case "dodge":
        return this.dodge();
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
        // What people shout when they see it coming
        if (action === "look_out" && (this.threat || this.chaser))
          return this.dodge();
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

  /** A sentence without an order. Gary answers what it is about. */
  private answer(text: string) {
    const topic = topicOf(text);
    const { unused } = this;
    this.unused = null;
    // The transcript may repeat the last answer after the trouble is over.
    const late =
      unused === "fix"
        ? this.repair || this.sinceRepair < 4
        : unused === "pick" && (this.ending?.since ?? 9) < 4;
    if (!topic && late) return;
    if (!topic && !unused && text.trim().split(/\s+/).length < 2) return;
    this.quiet = 0;
    if (!topic) {
      if (unused === "fix") return this.say("nothing_to_fix");
      this.scare(2);
      return this.say("confused");
    }
    this.panic = Math.max(0, Math.min(100, this.panic + feelingOf(topic)));
    // Every new topic is a little show for the passengers.
    if (!this.topics.has(topic)) this.earn(30, "style", false);
    this.topics.add(topic);
    this.say(topic);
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
    if (awake) flyWell(plane, this.wind, this.hazards);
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
    plane.x += this.wind * (this.united ? 0.4 : 1) * dt;
    if (this.helium) plane.altitude += 5 * dt;
    if (this.twist === "heavy") plane.altitude -= 3 * dt;
    if (this.tow > 0) {
      this.tow -= dt;
      plane.x -= plane.x * 0.8 * dt;
    }
    step(plane, dt, sky.grip);
    this.troubleStep(dt);
    this.twistStep(dt);
    this.crewStep(dt);
    this.radarStep(dt);
    let end: Early | null = this.hazardStep(dt) ?? this.chaseStep(dt);
    this.dodgeStep();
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
      (this.chaser ? 1.2 : 0) +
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
    if (plane.altitude <= 0) plane.altitude = 0;
    else if (!end && this.timeLeft <= 0) end = "fuel";
    else if (!end && plane.z < MOUNTAIN) end = "mountain";
    else if (!end && (Math.abs(plane.x) > 5200 || plane.z > 9800))
      end = "missed";
    if (end || !plane.altitude) this.finish(broken, end ?? undefined);
  }

  private finish(broken: number, early?: Early) {
    const { plane, panic, timeLeft, clovers, gearDown: gear } = this;
    this.result = judge(plane, panic, gear, broken, early);
    const { outcome } = this.result;
    if (this.result.ending !== "pieces") {
      const ending = endingFor(this, outcome, this.random);
      const { title, note } = ENDINGS[ending];
      // The usual endings say what went wrong instead.
      const plain = ending === this.result.ending || ending === "sort_of";
      Object.assign(this.result, plain ? { ending } : { ending, title, note });
    }
    Object.assign(this.result, crewEnding(outcome, this.verdict));
    const rest = { panic, timeLeft, clovers, gear };
    this.add(landingPoints(plane, this.result, rest), "landing");
    this.say(outcome);
  }

  /** The numbers of the flight for the result card. */
  get report() {
    const { mode, twist, points, tally, bestCombo: combo, slaps, fixed } = this;
    const broken = fixed + this.failed + (this.repair ? 1 : 0);
    return { mode, twist, points, tally, combo, slaps, fixed, broken };
  }

  /** Everybody who came along does their job. */
  get united() {
    return this.care.size > 0 && [...this.care.values()].every((c) => c > HIGH);
  }
  get verdict() {
    return verdictOf(this.pranks, this.together / Math.max(1, this.clock));
  }

  /** What friends want in the situation of now. */
  listen(votes: string[]) {
    this.votes = votes;
  }

  /** Which jobs somebody has now. A new one starts out fine,
   *  and walking away from one does not make it better. */
  hire(jobs: Job[]) {
    for (const [job, care] of this.care)
      if (!jobs.includes(job)) {
        this.care.delete(job);
        this.left.set(job, care);
      }
    for (const job of jobs)
      if (!this.care.has(job)) this.care.set(job, this.left.get(job) ?? 80);
  }

  /** A friend did their job, or tried to. */
  work(job: Job, good: boolean) {
    const now = this.care.get(job);
    if (this.result || now === undefined) return false;
    const next = now + (good ? GOOD_WORK : BAD_WORK);
    this.care.set(job, Math.max(0, Math.min(100, next)));
    if (good) this.mess = Math.max(0, this.mess - 0.6);
    return true;
  }

  /** A friend puts a hand on what is broken. `part` is what they touched. */
  lendHand(part: string) {
    const { repair } = this;
    if (this.result || !repair || this.hiding > 0) return false;
    // Their own needle decides, because ours is a second ahead.
    if (repair.kind === "gauge") this.hits(repair);
    else if (repair.kind === "wires") this.fix(`cut_${part}` as FixAction, 0);
    else this.fix(`press_${part}` as FixAction, 0);
    return true;
  }

  /** Not when the ground is near. Nobody could do anything about it. */
  get prankable() {
    return !this.result && this.plane.z > 900 && this.plane.altitude > 130;
  }

  /** A friend puts something where it does not belong. */
  prank(thing: Thing, place: Place) {
    if (!this.prankable) return false;
    this.pranks.push({ thing, place });
    this.mess = Math.min(MOST_MESS, this.mess + 1);
    this.moments.push("splat");
    this.note("prank");
    const surprise = surpriseOf(thing, place);
    if (surprise && this.surprise(surprise)) return true;
    this.push(pushOf(thing, place));
    const { job, line } = PLACES[place];
    const care = this.care.get(job);
    if (care !== undefined) this.care.set(job, Math.max(0, care - 25));
    if (this.busy() || this.sinceLine < 2) return true;
    if (thing === "bees") this.say("got_bees");
    else if (line) this.say(line);
    return true;
  }

  private push({ roll, climb, speed, panic, blind, fuel, disco }: Push) {
    const { plane } = this;
    if (roll) plane.roll += this.random() < 0.5 ? -roll : roll;
    if (climb) plane.altitude = Math.max(70, plane.altitude + climb);
    if (speed) plane.speed = Math.max(95, plane.speed + speed);
    if (panic) this.panic = Math.max(0, Math.min(100, this.panic + panic));
    if (blind) this.blind = Math.max(this.blind, blind);
    if (fuel)
      this.timeLeft = Math.max(
        Math.min(5, this.timeLeft),
        this.timeLeft + fuel,
      );
    if (disco) {
      this.disco = Math.max(this.disco, disco);
      this.moments.push("disco");
    }
  }

  /** False when there is no room for it now. */
  private surprise(what: Surprise) {
    const { pilot, plane } = this;
    const free = !this.busy() && this.hiding <= 0 && pilot.state !== "awake";
    switch (what) {
      case "goose":
      case "sneeze":
        if (!free || this.hands !== "on" || plane.z < 1500) return false;
        this.startSituation(what);
        return true;
      case "wake":
        if (pilot.state !== "asleep" || plane.z < 1500) return false;
        this.pilot = { state: "awake", left: 5 };
        this.say("pilot_awake");
        return true;
      case "faint":
        if (pilot.state === "gone") return false;
        this.knockOut();
        return true;
      case "slip":
        if (!free || this.hands !== "on") return false;
        this.hands = "off";
        this.drift = this.random() < 0.5 ? -1 : 1;
        this.say("buttery");
        return true;
      case "party":
        this.push({ disco: 12 });
        if (free) this.say("button_disco");
        return true;
      case "cool":
        this.refuel(6);
        this.moments.push("good");
        return true;
      case "sweet":
        this.push({ panic: -14 });
        this.moments.push("good");
        return true;
      case "gear":
        this.gearDown = false;
        this.push({ panic: 5 });
    }
    return true;
  }

  /** The jobs of friends: bars run down, and a low one hurts. */
  private crewStep(dt: number) {
    const { mess, plane, clock } = this;
    if (mess > 1 && this.pilot.state !== "awake") {
      plane.roll +=
        (Math.sin(clock * 2.3) + Math.sin(clock * 0.9) * 0.9) * mess * 3 * dt;
      if (plane.altitude > 40)
        plane.altitude += Math.sin(clock * 0.35) * mess * 2.2 * dt;
      this.scare(mess * 0.12 * dt);
      this.mess -= 0.02 * dt;
    }
    if (!this.care.size) return;
    for (const [job, care] of this.care) {
      this.care.set(job, Math.max(0, care - (100 / NEGLECT) * dt));
      if (care >= LOW) continue;
      if (job === "engine")
        this.timeLeft = Math.max(0, this.timeLeft - 0.12 * dt);
      else if (job === "gary") this.scare(0.6 * dt);
      else if (job === "cabin") this.scare(0.4 * dt);
      else if ((this.nextFlicker -= dt) <= 0) {
        this.nextFlicker = 4 + this.random() * 3;
        this.blind = Math.max(this.blind, 1.2);
      }
    }
    if (!this.united) return;
    this.together += dt;
    this.panic = Math.max(0, this.panic - 0.8 * dt);
    this.crewEarned += 15 * dt;
    const whole = Math.floor(this.crewEarned / 10) * 10;
    this.crewEarned -= whole;
    this.add(whole, "crew");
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

  /** What is in the way now, and how to get around it. Null when all is well. */
  get threat() {
    const { plane, wind } = this;
    const spot = nextUp(plane, this.hazards);
    if (!spot) return null;
    const seconds = eta(plane, spot);
    if (seconds > 15 || !onCourse(plane, wind, spot)) return null;
    return { spot, way: spot.way ?? "left", seconds };
  }

  /** Things to fly around. Returns the one that ends the flight. */
  private hazardStep(dt: number) {
    const { plane, ahead } = this;
    while (ahead.length && plane.z - ahead[0].z < ahead[0].sight) {
      const { kind, z } = ahead.shift()!;
      // Somebody turned around, or fell past it
      if (plane.z - z < 700) continue;
      this.hazards.push(newHazard(this.random, kind, z, plane));
      this.moments.push("hazard");
      if (!this.busy()) this.say(`see_${kind}`);
    }
    for (const hazard of this.hazards) {
      const { kind, drift } = hazard;
      const { wide, run, ends } = HAZARDS[kind];
      hazard.age += dt;
      hazard.x += drift * dt;
      hazard.z += run * dt;
      if (hazard.passed) continue;
      if (plane.z > hazard.z) {
        hazard.way = wayAround(plane, hazard, hazard.way).way;
        continue;
      }
      hazard.passed = true;
      const side = Math.abs(plane.x - hazard.x) - wide;
      const height = Math.max(
        hazard.low - plane.altitude,
        plane.altitude - hazard.high,
      );
      const gap = Math.max(side, height * 0.3048);
      if (gap > 0) {
        hazard.fate = "missed";
        const close = gap < 60;
        this.note(close ? "near_miss" : "dodged");
        this.earn(close ? 450 : 200, "style");
        if (!close) continue;
        this.moments.push("close");
        if (!this.busy()) this.say("close_call");
      } else if (this.lucky()) {
        hazard.fate = "dodged";
        this.scare(8);
        this.say("lucky");
      } else if (this.random() < ends) {
        hazard.fate = "hit";
        return kind;
      } else {
        hazard.fate = "hit";
        this.streak = 0;
        this.scare(16);
        this.blind = 2;
        this.timeLeft = Math.max(5, this.timeLeft - 8);
        plane.roll += this.random() < 0.5 ? -26 : 26;
        this.note("bump");
        this.moments.push("bump");
        this.say(kind === "flock" ? "bump_flock" : "bump_balloon");
      }
    }
    return null;
  }

  /** Too low or too high for too long, and somebody comes. */
  private chaseStep(dt: number) {
    const { plane, chaser } = this;
    const zone = zoneOf(plane);
    if (!chaser) {
      this.strayed = zone ? this.strayed + dt : 0;
      if (!zone || this.strayed < 1.5) return null;
      const all = (Object.keys(CHASERS) as ChaserKey[]).filter(
        (key) => CHASERS[key] === zone,
      );
      const other = all.filter((key) => key !== this.lastChaser);
      const key = this.pick(other.length ? other : all);
      this.lastChaser = key;
      this.chaser = { key, near: 0.12, since: 0 };
      this.nextSnap = 3.5;
      this.moments.push("chase");
      this.say(`chase_${key}`);
      return null;
    }
    const { key } = chaser;
    const inside = zone === CHASERS[key];
    chaser.since += dt;
    chaser.near += inside ? dt / 12 : -dt / 4.5;
    if (chaser.near <= 0) {
      this.chaser = null;
      this.strayed = 0;
      this.note(`escaped_${key}`);
      this.earn(400, "trouble");
      this.moments.push("escape");
      if (!this.busy()) this.say("chase_gone");
      return null;
    }
    if (!inside) return null;
    // They do not play fair: one pulls up, the other one pulls down.
    if (key === "space") plane.altitude += 7 * dt;
    if (key === "kraken")
      plane.altitude = Math.max(60, plane.altitude - 6 * dt);
    this.nextSnap -= dt;
    if (chaser.near > 0.3 && this.nextSnap <= 0) {
      this.nextSnap = 2.6 - chaser.near;
      plane.roll += (this.random() < 0.5 ? -1 : 1) * (6 + chaser.near * 9);
      this.scare(3);
      this.moments.push("bite");
    }
    if (chaser.near < 1) return null;
    if (!this.lucky()) return key;
    chaser.near = 0.25;
    plane.altitude += CHASERS[key] === "low" ? 170 : -260;
    this.say("lucky");
    return null;
  }

  /** "Dodge!" He does. Most of the time it is even the right way. */
  private dodge() {
    const { plane, chaser } = this;
    const { way } = course(plane, this.wind, this.hazards);
    const away: FlyAction | null = way
      ? way === "over"
        ? "up"
        : way === "under"
          ? "down"
          : way
      : chaser
        ? CHASERS[chaser.key] === "low"
          ? "up"
          : "down"
        : null;
    if (!away) return this.say("nothing_there");
    const wrong = this.random() < 0.15 + this.panic / 500;
    this.fly((wrong && SWAPPED[away]) || away, "normal");
    this.dodging = true;
  }
  /** After a dodge he levels out by himself, as soon as the way is free. */
  private dodgeStep() {
    if (!this.dodging) return;
    const { plane } = this;
    const level = { ...plane, roll: 0, pitch: 0 };
    const spot = nextUp(plane, this.hazards);
    if (spot && onCourse(level, this.wind, spot)) return;
    if (this.chaser && zoneOf(plane)) return;
    this.dodging = false;
    steer(plane, "stop", "normal");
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

  private choice(action: PickAction) {
    const { situation } = this;
    return (
      situation &&
      SITUATIONS[situation.key].choices.find(
        ({ pick }) => `pick_${pick}` === action,
      )
    );
  }

  private decide(action: PickAction) {
    const word = action.slice(5);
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
    const choice = this.choice(action);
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
    this.dodging = false;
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
      // Friends may have an opinion.
      const { choices } = SITUATIONS[situation.key];
      const wanted = choices.filter(({ pick }) => this.votes.includes(pick));
      const count = ({ pick }: { pick: string }) =>
        this.votes.filter((vote) => vote === pick).length;
      const top = Math.max(0, ...wanted.map(count));
      const best = wanted.filter((choice) => count(choice) === top);
      const { outcomes } = this.pick(best.length ? best : choices);
      return this.endSituation(this.roll(outcomes), false);
    }
    const ready =
      this.hiding <= 0 &&
      this.hands === "on" &&
      this.slapping === null &&
      this.pilot.state !== "awake" &&
      // One thing at a time, when it is that close
      (this.threat?.seconds ?? 99) > 8 &&
      (this.chaser?.near ?? 0) < 0.5;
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
    this.votes = [];
    this.round++;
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
    this.sinceHit += dt;
    if (this.shout && (this.shout.left -= dt) <= 0) this.shout = null;
    if (repair.kind === "gauge") {
      if (repair.held > 0) repair.held -= dt;
      else repair.clock += dt;
    }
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
    this.shout = null;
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
    const what = action.split("_")[1];
    if (!repair) return;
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
    // "Hit it, hit it!" arrives as two orders, but it is one shout.
    if (this.sinceHit < 0.3) return;
    this.sinceHit = 0;
    const shout = this.shout;
    this.shout = null;
    const { held } = repair;
    repair.held = 0;
    // The microphone knows when the shout began. The speech service only guesses.
    const at = shout ? shout.clock : repair.clock - Math.min(ago, 2);
    if (!held && lastGreen(at, repair.green) === undefined)
      return this.hurts("thumb", "hit_missed");
    this.hits(repair);
  }

  /** Words without an order in them, or with one that Gary has no use for. */
  mumble(text: string) {
    if (this.result) return;
    const { repair } = this;
    // The needle waits for one thing only, so an accent does not matter.
    if (repair?.kind === "gauge" && repair.held > 0) return this.fix("hit", 0);
    this.answer(text);
  }

  /**
   * Somebody started to talk. The word is only known half a second later or
   * more, so a needle in the green stops and waits for it.
   */
  voice() {
    const { repair } = this;
    if (repair?.kind !== "gauge" || repair.held > 0) return;
    this.shout = { clock: repair.clock, left: WAIT_FOR_WORD };
    const green = lastGreen(repair.clock, repair.green);
    if (green === undefined) return;
    repair.clock = green;
    repair.held = WAIT_FOR_WORD;
  }

  private hits(repair: Repair & { kind: "gauge" }) {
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
export type GameOptions = {
  mode: Mode;
  skies: Weather[];
  twist: Twist;
  /** Endings that this player has seen. A new one comes first. */
  known: ReadonlySet<string>;
};
