import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { Game, Moment } from "../game/game.ts";
import { drawn } from "../loading.ts";
import { buildCockpit } from "./cockpit.ts";
import { damp, dispose } from "./kit.ts";
import type { Mood, PilotMood } from "./people.ts";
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
};
/** Seconds that time almost stands still when the hand lands. */
const HOLD = 0.13;

/** Draws the outside world first, and the cockpit on top of it. */
export function Stage({
  game,
  running,
  onFrame,
  mouth,
}: {
  game: RefObject<Game>;
  /** False on the title screen, where the plane flies on by itself. */
  running: boolean;
  /** `moments` is everything that happened in this frame. */
  onFrame: (dt: number, moments: Moment[]) => void;
  /** How far the voice opens a mouth, or null when there is none. */
  mouth: () => number | null;
}) {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef({ running, onFrame, mouth });
  useEffect(() => {
    live.current = { running, onFrame, mouth };
  }, [running, onFrame, mouth]);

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
    const world = buildWorld();
    const sky = buildSky();
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const light = generator.fromScene(room, 0.04).texture;
    cockpit.scene.environment = light;
    cockpit.scene.environmentIntensity = 0.42;
    world.scene.environment = light;
    world.scene.environmentIntensity = 0.3;
    dispose(room);

    const inside = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    const outside = new THREE.PerspectiveCamera(40, 1, 0.5, 26000);
    const still = matchMedia("(prefers-reduced-motion: reduce)");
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
    let hits = 0;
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
      }
      hold -= dt;
      const pace = hold > 0 ? 0.12 : 1;
      if (live.current.running) current.step(dt * pace);
      else if (!current.result) current.plane.z -= 60 * dt;
      const { plane, panic, result } = current;
      const moments = current.moments.splice(0);
      for (const moment of moments) {
        kick = Math.max(kick, KICKS[moment] ?? 0);
        if (moment === "slap" || moment === "bonk") {
          hits++;
          if (!still.matches) hold = HOLD;
        } else if (moment === "hic" || moment === "boo") jump = 1;
        else if (moment === "lightning") world.strike(outside);
        else if (moment === "zap" || moment === "break") cockpit.spray(16);
        else if (moment === "hit" || moment === "not_fixed") cockpit.spray(9);
      }
      kick = damp(kick, 0, 5.5, dt);
      jump = damp(jump, 0, 7, dt);
      const changed = sky.update(current.skies, dt);
      const flash = world.wear(sky.now, changed, dt);
      cockpit.scene.environmentIntensity =
        0.42 * sky.now.inside * (current.disco > 0 ? 0.35 : 1);
      world.scene.environmentIntensity = 0.3 * sky.now.sky;
      since = result ? since + dt : 0;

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
        const [x, y] = wide ? [h < 512 ? -0.3 : -0.2, 0] : [-0.3, 0.2];
        outside.setViewOffset(w, h, w * x * shift, h * y * shift, w, h);
        world.showArrival(
          outside,
          plane,
          result.outcome,
          current.gearDown,
          since,
          dt,
          live.current.mouth(),
          current.cow,
        );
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
        const look = busy || !live.current.running ? 1 : guest ? 1.1 : 0;
        both = damp(both, look, busy ? 9 : 3, dt);
        // A tall screen has to turn its head to see out of the window.
        aside = damp(aside, !wide && situation?.key === "ufo" ? 1 : 0, 4, dt);
        const middle = wide ? 0 : -1.05 + both * 1.15 + aside * 1.35;
        inside.position.set(
          middle + Math.sin(clock * 37) * shake,
          0.3 + Math.sin(clock * 43) * shake,
          wide ? far - kick * 0.35 : far + both * 1.5,
        );
        inside.lookAt(middle - aside * 2.1, wide ? -0.12 : -0.2, 0);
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
        if (outside.view) outside.clearViewOffset();
        inside.updateMatrixWorld();
        world.lookFromCockpit(outside, inside, plane);
        const visitors =
          situation?.key === "ufo" ||
          (ending?.key === "ufo" && ending.since < 3);
        world.visit(outside, visitors, dt);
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
      }
      drawn();
      live.current.onFrame(dt, moments);
    });

    return () => {
      observer.disconnect();
      renderer.setAnimationLoop(null);
      dispose(cockpit.scene);
      dispose(world.scene);
      light.dispose();
      generator.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [game]);

  return <div ref={host} className="absolute inset-0" />;
}
