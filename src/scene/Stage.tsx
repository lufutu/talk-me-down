import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Game, Moment } from "../game/game.ts";
import { drawn } from "../loading.ts";
import { extrasOf } from "../game/endings.ts";
import { TOWER } from "../crew/party.ts";
import { BOOTH } from "../ui/Booth.tsx";
import type { Outcome } from "../game/landing.ts";
import type { Emote, Look } from "../game/looks.ts";
import { buildCockpit } from "./cockpit.ts";
import { buildCrew, type Cast, type Passenger } from "./friends.ts";
import { damp, dispose } from "./kit.ts";
import type { Mood, PilotMood } from "./people.ts";
import { SETTINGS } from "./finale.ts";
import { buildTower } from "./tower.ts";
import { buildSky } from "./skies.ts";
import { buildWorld } from "./world.ts";

/** Seconds the plane slides before the result card shows. */
export const SLIDE_SECONDS = 2.9;

/** How hard each thing shakes the camera, 0 to 1. */
const KICKS: Partial<Record<Moment, number>> = {
  slap: 0.75,
  bonk: 1,
  lightning: 0.6,
  break: 0.6,
  zap: 0.7,
  honk: 0.3,
  hit: 0.45,
  thumb: 0.5,
  fixed: 0.2,
  not_fixed: 0.8,
  situation: 0.35,
  bad: 0.5,
  good: 0.12,
  eject: 1,
  turbo: 0.9,
  hic: 0.4,
  boo: 0.5,
  slip: 0.35,
  terrain: 0.6,
  close: 0.4,
  hazard: 0.35,
  bump: 0.9,
  chase: 0.55,
  bite: 0.9,
  escape: 0.2,
};
/** What the tower cannot believe, and for how many seconds. */
const SHOCKS: Partial<Record<Moment, number>> = {
  break: 1.2,
  eject: 2,
  not_fixed: 1.4,
  bump: 1.4,
  bite: 1.6,
};
/** Seconds that time almost stands still when the hand lands. */
const HOLD = 0.13;

/** What friends do after the landing, by seat, and how long until the next time. */
const WET: { moves: Emote[]; rest: number } = {
  moves: ["wave", "faint", "laugh", "jump"],
  rest: 8,
};
const AFTERWARDS: Record<Outcome, typeof WET> = {
  runway: { moves: ["dance", "jump", "dance", "spin"], rest: 5.5 },
  grass: { moves: ["laugh", "dance", "wave", "spin"], rest: 7 },
  water: WET,
  fuel: WET,
  missed: WET,
  mountain: { moves: ["faint", "laugh", "wave", "faint"], rest: 8 },
  jet: { moves: ["wave", "jump", "wave", "laugh"], rest: 6 },
  flock: { moves: ["dance", "wave", "jump", "dance"], rest: 6 },
  peak: { moves: ["faint", "wave", "faint", "laugh"], rest: 8 },
  balloon: { moves: ["wave", "dance", "laugh", "wave"], rest: 7 },
  blimp: { moves: ["laugh", "dance", "wave", "spin"], rest: 7 },
  whale: { moves: ["dance", "jump", "wave", "spin"], rest: 6 },
  shark: { moves: ["faint", "jump", "faint", "wave"], rest: 6 },
  kraken: { moves: ["laugh", "faint", "wave", "dance"], rest: 7 },
  space: { moves: ["jump", "spin", "dance", "jump"], rest: 5 },
  cloud: { moves: ["laugh", "faint", "wave", "laugh"], rest: 7 },
};

const NOBODY: Passenger[] = [];
const silence = () => 0;

/** The voice of the player, who is the tower. */
export type Shout = {
  /** Seconds of talking that have not been shown yet. */
  words: number;
  /** How loud it is, 0 to 1, or null when it was typed. */
  level: number | null;
};

/** Draws the outside world first, and the cockpit on top of it. */
export function Stage({
  game,
  running,
  onFrame,
  mouth,
  people = NOBODY,
  draft = null,
  onCast,
  level,
  peek,
  shout,
}: {
  game: RefObject<Game>;
  /** False on the title screen, where the plane flies on by itself. */
  running: boolean;
  /** `moments` is everything that happened in this frame. */
  onFrame: (dt: number, moments: Moment[]) => void;
  /** How far the voice opens a mouth, or null when there is none. */
  mouth: () => number | null;
  /** The friends in the cockpit. */
  people?: Passenger[];
  /** Somebody who is still choosing what to look like. */
  draft?: Look | null;
  /** Gets hold of the friends, to make them move. */
  onCast?: (cast: Cast | null) => void;
  /** How loud a friend talks, 0 to 1. */
  level?: (name: string) => number;
  /** Where the page shows the camera in the nose of the plane. */
  peek?: () => DOMRect | null;
  /** What the player says to Gary. */
  shout?: RefObject<Shout>;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({
    running,
    onFrame,
    mouth,
    people,
    draft,
    level,
    peek,
    shout,
  });
  useEffect(() => {
    live.current = {
      running,
      onFrame,
      mouth,
      people,
      draft,
      level,
      peek,
      shout,
    };
  }, [running, onFrame, mouth, people, draft, level, peek, shout]);

  useEffect(() => {
    const element = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    let sharpness = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(sharpness);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 0.95;
    renderer.autoClear = false;
    element.append(renderer.domElement);

    const cockpit = buildCockpit();
    const crew = buildCrew(cockpit.scene);
    let seated: unknown[] = [];
    const world = buildWorld();
    /** The same friends after the landing, out in the open. */
    const landed = buildCrew(world.stage, world.ground);
    /** Who already got out, and in which list of people. */
    let out: { of: Passenger[]; count: number } = { of: NOBODY, count: 0 };
    let party = 0;
    const sky = buildSky();
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const light = generator.fromScene(room, 0.04).texture;
    cockpit.scene.environment = light;
    cockpit.scene.environmentIntensity = 0.42;
    world.scene.environment = light;
    world.scene.environmentIntensity = 0.3;
    const tower = buildTower();
    tower.scene.environment = light;
    dispose(room);

    /** At most one, and it changes with the page. */
    const booths = document.getElementsByClassName(BOOTH);
    const inside = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    const outside = new THREE.PerspectiveCamera(40, 1, 0.5, 26000);
    const ahead = new THREE.PerspectiveCamera(42, 1, 2, 26000);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    onCast?.({
      act: (emote, name) => {
        // Without a name it is the tower who does it, and everybody joins in.
        if (!name && emote === "faint") tower.gasp(1.6);
        else if (!name) tower.cheer(1.8);
        crew.act(emote, name);
        landed.act(emote, name);
      },
      talk: (name, seconds) => {
        if (name === TOWER) return tower.talk(seconds);
        crew.talk(name, seconds);
        landed.talk(name, seconds);
      },
      spots: () => {
        if (game.current.result) return landed.spots(outside);
        const spots = crew.spots(inside);
        const stand = tower.here && booths[0]?.getBoundingClientRect();
        if (stand) {
          const all = element.getBoundingClientRect();
          const { x, top, chin } = tower.spot;
          const down = (part: number) =>
            (stand.top - all.top + part * stand.height) / all.height;
          spots.push({
            name: TOWER,
            x: (stand.left - all.left + x * stand.width) / all.width,
            top: down(top),
            chin: down(chin),
          });
        }
        return spots;
      },
    });
    let wide = true;
    const resize = () => {
      const { clientWidth: width, clientHeight: height } = element;
      renderer.setSize(width, height);
      const aspect = width / Math.max(1, height);
      wide = aspect > 1.1;
      inside.aspect = outside.aspect = aspect;
      inside.updateProjectionMatrix();
      outside.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(element);

    /** Draws in one part of the picture, where the page has a hole for it. */
    const within = (frame: DOMRect, draw: () => void) => {
      const all = element.getBoundingClientRect();
      const x = frame.left - all.left;
      const y = all.bottom - frame.bottom;
      renderer.setViewport(x, y, frame.width, frame.height);
      renderer.setScissor(x, y, frame.width, frame.height);
      renderer.setScissorTest(true);
      draw();
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, all.width, all.height);
    };

    let clock = 0;
    let since = 0;
    let lineId = -1;
    let talk = 0;
    let bank = 0;
    let kick = 0;
    let hold = 0;
    /** How far Gary jumps off his chair. */
    let jump = 0;
    /** 0 looks at Gary, 1 at both of them. Only a tall screen needs it. */
    let both = 0;
    /** How far it looks out of the window on the left, on a tall screen. */
    let aside = 0;
    /** 1 in front of the mirror, close to a friend who is dressing. */
    let near = live.current.draft ? 1 : 0;
    /** How far the picture moves up, away from the buttons, while they wait. */
    let lift = 0;
    /** 1 when friends came along: the camera goes up to see the back seats. */
    let high = 0;
    let hits = 0;
    let hands: Game["hands"] = "on";
    let flown: Game | null = null;
    const air = new THREE.Vector3();
    let previous = performance.now();
    let counted = previous;
    let frames = 0;
    /** Frames per second before the last cut, or -1 when cutting is no use. */
    let tried = 0;
    renderer.setAnimationLoop(() => {
      const time = performance.now();
      const dt = Math.min(0.1, (time - previous) / 1000);
      previous = time;
      clock += dt;
      // Slower computers get fewer pixels instead of fewer frames. If that does
      // not help, something else holds the frames back, so stay sharp.
      frames++;
      if (time - counted > 1500) {
        const fps = (frames * 1000) / (time - counted);
        if (tried > 0 && fps < tried * 1.1) {
          sharpness = Math.min(devicePixelRatio, 2);
          renderer.setPixelRatio(sharpness);
          tried = -1;
        } else if (tried >= 0 && fps < 50 && sharpness > 1 && clock > 3) {
          tried = fps;
          sharpness = Math.max(1, sharpness - 0.5);
          renderer.setPixelRatio(sharpness);
        } else if (tried > 0) tried = 0;
        frames = 0;
        counted = time;
      }
      const { current } = game;
      if (current !== flown) {
        flown = current;
        hits = 0;
        lineId = -1;
        hands = "on";
        tower.leave();
      }
      hold -= dt;
      const pace = hold > 0 ? 0.12 : 1;
      if (live.current.running) current.step(dt * pace);
      else if (!current.result) current.plane.z -= 60 * dt;
      const { plane, panic, result } = current;
      const moments = current.moments.splice(0);
      for (const moment of moments) {
        kick = Math.max(kick, KICKS[moment] ?? 0);
        if (SHOCKS[moment]) tower.gasp(SHOCKS[moment]);
        if (moment === "slap" || moment === "bonk") {
          hits++;
          if (!still.matches) hold = HOLD;
        } else if (moment === "hic" || moment === "boo") jump = 1;
        else if (moment === "lightning") world.strike(outside);
        else if (moment === "zap" || moment === "break") cockpit.spray(16);
        else if (moment === "hit" || moment === "not_fixed") cockpit.spray(9);
      }
      if (current.hands !== hands) {
        hands = current.hands;
        if (hands === "yoke_out") tower.gasp(1.6);
      }
      kick = damp(kick, 0, 5.5, dt);
      jump = damp(jump, 0, 7, dt);
      const changed = sky.update(current.skies, dt);
      const flash = world.wear(sky.now, changed, dt);
      cockpit.scene.environmentIntensity =
        0.42 * sky.now.inside * (current.disco > 0 ? 0.35 : 1);
      world.scene.environmentIntensity = 0.3 * sky.now.sky;
      since = result ? since + dt : 0;
      // They climb out one after another, behind Gary.
      const { people } = live.current;
      const count = !result
        ? 0
        : Math.min(people.length, Math.max(0, Math.floor((since - 2.3) / 0.3)));
      if (count !== out.count || (count && people !== out.of)) {
        out = { of: people, count };
        landed.set(people.slice(0, count), null);
        if (count === people.length) party = 0.9;
      }
      if (result && count && (party -= dt) < 0) {
        const { moves, rest } = AFTERWARDS[result.outcome];
        people.forEach(({ name, seat }) =>
          landed.act(moves[seat % moves.length], name),
        );
        party = rest;
      }

      if (current.line.id !== lineId) {
        lineId = current.line.id;
        talk = Math.min(2.6, 0.5 + current.line.text.length * 0.05);
      }
      talk -= dt;
      bank = damp(bank, plane.roll, 4, dt);

      renderer.clear();
      if (result) {
        // Make room for the result card: beside it, or above it on a phone.
        const { clientWidth: w, clientHeight: h } = element;
        const t = Math.min(1, Math.max(0, since - 2.2) / 0.7);
        const shift = t * t * (3 - 2 * t);
        // In the mountain they stand on the tail, close to the card.
        const tail = people.length > 0 && result.outcome === "mountain";
        const extras = extrasOf(result.ending);
        const { on } = SETTINGS[result.outcome];
        const big = on === "air" || on === "sea";
        const [x, y] = wide
          ? [h < 512 || tail ? -0.3 : -0.2, 0]
          : people.length
            ? [0, 0.26]
            : // Gary alone stands left of the middle, big scenes do not
              [big ? -0.02 : extras.length ? -0.14 : -0.3, 0.2];
        outside.setViewOffset(w, h, w * x * shift, h * y * shift, w, h);
        world.showArrival(outside, plane, {
          outcome: result.outcome,
          extras,
          gearDown: current.gearDown,
          since,
          dt,
          mouth: live.current.mouth(),
          withCow: current.cow,
          friends: people.length,
        });
        landed.update(dt, {
          panic: 0,
          tall: !wide,
          level: live.current.level ?? silence,
        });
        world.rainOn(outside.position, air.set(2, 0, 1), dt, sky.now);
        renderer.render(world.scene, outside);
      } else {
        const aspect = inside.aspect;
        const far = wide
          ? Math.max(5.5, 9.8 / aspect)
          : Math.max(5.7, 4 / aspect);
        const shake = still.matches
          ? 0
          : (panic / 100) ** 2 * 0.012 + kick * kick * 0.09;
        const { situation, ending } = current;
        const busy =
          current.slapping !== null ||
          current.line.pilot ||
          current.pilot.state === "awake";
        const guest =
          (situation && situation.key !== "ufo") ||
          (ending && ending.since < 2 && ending.key !== "ufo");
        const now = live.current;
        if (now.people !== seated[0] || now.draft !== seated[1]) {
          seated = [now.people, now.draft];
          crew.set(now.people, now.draft);
        }
        const look = busy || !live.current.running ? 1 : guest ? 1.1 : 0;
        both = damp(both, look, busy ? 9 : 3, dt);
        // A tall screen has to turn its head to see out of the window.
        aside = damp(aside, !wide && situation?.key === "ufo" ? 1 : 0, 4, dt);
        const middle = wide ? 0 : -1.05 + both * 1.15 + aside * 1.35;
        inside.position.set(
          middle + Math.sin(clock * 37) * shake,
          0.3 + Math.sin(clock * 43) * shake,
          THREE.MathUtils.lerp(
            wide ? far - kick * 0.35 : far + both * 1.5,
            wide ? 6.1 : 8,
            near,
          ),
        );
        const friends = now.people.length > 0;
        cockpit.open(friends, !wide);
        high = damp(high, friends && !now.draft ? 1 : 0, 3, dt);
        const [up, back, aim] = wide
          ? [1.9, -0.6, 0.55]
          : now.running
            ? [2.6, 2.4, 0.7]
            : [2.8, 3.4, 0.9];
        inside.position.y += high * up;
        inside.position.z += high * back;
        inside.lookAt(
          middle - aside * 2.1,
          THREE.MathUtils.lerp(wide ? -0.12 : -0.2, aim, high),
          -high,
        );
        if (!still.matches)
          inside.rotateZ(Math.sin(clock * 31) * kick * kick * 0.035);
        const { target } = plane;
        const mouth = live.current.mouth();
        const captainTalks = current.line.pilot;
        const mood: Mood = {
          panic,
          roll: THREE.MathUtils.clamp(
            (target.roll - plane.roll) / 20 + target.roll / 90,
            -1,
            1,
          ),
          pitch: THREE.MathUtils.clamp(
            (target.pitch - plane.pitch) / 7 + target.pitch / 30,
            -1,
            1,
          ),
          hands: current.hiding > 0 ? "hiding" : current.hands,
          look: current.look,
          talking: talk > 0 && !captainTalks,
          mouth: captainTalks ? null : mouth,
          bank,
          slap: current.slapping,
          helium: current.helium,
        };
        const captain: PilotMood = {
          state: current.pilot.state,
          hits,
          roll: mood.roll,
          talking: talk > 0 && captainTalks,
          mouth: captainTalks ? mouth : null,
          bank,
        };
        cockpit.update(dt * pace, mood, captain, {
          look: sky.now,
          flash,
          broken: !!current.repair,
          trouble: current,
          jump,
        });
        crew.update(dt * pace, {
          panic: now.running ? panic : 0,
          tall: !wide,
          level: now.level ?? silence,
        });
        near = damp(near, now.draft ? 1 : 0, 5, dt);
        // The wardrobe is at the bottom of a phone, or on the right.
        const { clientWidth: w, clientHeight: h } = element;
        const waits = !now.running && !now.draft && now.people.length > 0;
        lift = damp(
          lift,
          !waits ? 0 : h < 512 ? 0.1 : wide ? 0 : h < 740 ? 0.2 : 0.12,
          5,
          dt,
        );
        if (near > 0.001 || lift > 0.001) {
          const [x, y] = wide ? [0.17, -0.03] : [0, 0.2];
          const shift = y * near + lift;
          for (const camera of [inside, outside])
            camera.setViewOffset(w, h, w * x * near, h * shift, w, h);
        } else {
          if (inside.view?.enabled) inside.clearViewOffset();
          if (outside.view?.enabled) outside.clearViewOffset();
        }
        inside.updateMatrixWorld();
        world.lookFromCockpit(outside, inside, plane);
        const visitors =
          situation?.key === "ufo" ||
          (ending?.key === "ufo" && ending.since < 3) ||
          current.chaser?.key === "space";
        world.visit(outside, visitors, dt);
        world.fly(current.hazards, plane, dt);
        world.chase(outside, current.chaser, dt);
        // The drops come towards the window, slower than they really would.
        const { heading, speed } = plane;
        air.set(
          -Math.sin(heading) * speed * 0.18 + current.wind,
          0,
          Math.cos(heading) * speed * 0.18,
        );
        world.rainOn(outside.position, air, dt, sky.now);
        renderer.render(world.scene, outside);
        renderer.clearDepth();
        renderer.render(cockpit.scene, inside);
        const said = now.shout?.current;
        if (said) {
          tower.talk(said.words);
          said.words = 0;
        }
        const call = now.level?.(TOWER) ?? 0;
        if (call > 0.08) tower.talk(0.4);
        const stand = booths[0]?.getBoundingClientRect();
        if (stand?.width) {
          if (!now.running) tower.wait();
          tower.frame(stand.width, stand.height);
          tower.update(dt, said?.level ?? (call || null), still.matches);
          if (tower.here)
            within(stand, () => {
              renderer.clearDepth();
              renderer.render(tower.scene, tower.camera);
            });
        } else tower.leave();
        // The camera in the nose, in its frame on the page
        const { threat } = current;
        const frame = threat && live.current.peek?.();
        if (frame)
          within(frame, () => {
            ahead.aspect = frame.width / Math.max(1, frame.height);
            world.lookAhead(ahead, plane, threat.spot);
            renderer.clear();
            renderer.render(world.scene, ahead);
          });
      }
      drawn();
      live.current.onFrame(dt, moments);
    });

    return () => {
      onCast?.(null);
      observer.disconnect();
      renderer.setAnimationLoop(null);
      dispose(cockpit.scene);
      dispose(world.scene);
      dispose(tower.scene);
      light.dispose();
      generator.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [game, onCast]);

  return <div ref={host} className="absolute inset-0" />;
}
