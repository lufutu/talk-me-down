import * as THREE from "three";
import type { ChaserKey, Hazard, HazardKind } from "../game/hazards.ts";
import { HAZARDS } from "../game/hazards.ts";
import type { Plane } from "../game/plane.ts";
import { damp, mesh, painted, vinyl, type Vec } from "./kit.ts";
import {
  arm,
  buildBalloon,
  buildBlimp,
  buildFlock,
  buildGrump,
  buildKraken,
  buildOther,
  buildPeak,
  buildShark,
  buildWhale,
  vee,
} from "./wild.ts";

const FEET = 0.3048;
/** The sea is a little below 0. */
const SEA = -1.5;

type Thing = {
  root: THREE.Object3D;
  /** `left` is how many metres the plane still has to go. */
  live?: (clock: number, left: number) => void;
};

/** What comes towards the plane, and what comes after it. */
export function buildEncounters(scene: THREE.Object3D, plane: THREE.Object3D) {
  const rock = () => mesh(buildPeak(0), painted({ roughness: 0.95 }));
  const make: Record<HazardKind, (hazard: Hazard) => Thing> = {
    jet: () => {
      const root = buildOther(plane);
      root.scale.setScalar(6.4);
      // It comes the other way
      root.rotation.set(0, Math.PI, 0);
      return {
        root,
        live: (clock) => {
          root.rotation.z = Math.sin(clock * 1.7) * 0.12;
        },
      };
    },
    flock: () => {
      const spots: Vec[] = [
        [0, 0, 4],
        [-9, 1.3, -3],
        [9, -1, -5],
      ].flatMap(([x, y, z]) =>
        vee(7, 2.1).map(([a, b, c]): Vec => [x + a, y + b, z + c]),
      );
      const { root, live } = buildFlock(spots);
      root.scale.setScalar(14);
      return { root, live };
    },
    peak: ({ high }) => {
      const root = rock();
      const size = HAZARDS.peak.wide / 4.2;
      root.scale.set(size, (high * FEET - SEA) / 9.5, size);
      return { root };
    },
    balloon: () => {
      const { root, live } = buildBalloon();
      root.scale.setScalar(6);
      return { root, live };
    },
    blimp: () => {
      const { root, live } = buildBlimp();
      root.scale.setScalar(8.6);
      return { root, live };
    },
    whale: ({ high }) => {
      const { root, live, spout } = buildWhale();
      const size = (high * FEET) / 7.4;
      root.scale.setScalar(size);
      // Seen from the side, because its belly alone is hard to recognize
      root.rotation.order = "YXZ";
      root.rotation.y = Math.PI / 2;
      return {
        root,
        live: (clock, left) => {
          live(clock);
          // Up out of the water just in time, and down again on the other side
          const t = THREE.MathUtils.clamp((left + 900) / 1800, 0, 1);
          const up = Math.sin(t * Math.PI);
          root.rotation.x = -Math.PI * 0.95 * (t - 0.5) - Math.PI * 0.42 * up;
          root.position.y = SEA + (up * 6.2 - 4.6) * size;
          spout.visible = up < 0.8;
        },
      };
    },
  };

  const there = new Map<Hazard, Thing>();
  let clock = 0;
  /** Puts everything that the game has in the way into the world. */
  const fly = (hazards: readonly Hazard[], { z }: Plane, dt: number) => {
    clock += dt;
    for (const [hazard, { root }] of there)
      if (!hazards.includes(hazard) || z < hazard.z - 3200) {
        root.removeFromParent();
        there.delete(hazard);
      }
    for (const hazard of hazards) {
      if (z < hazard.z - 3200) continue;
      let thing = there.get(hazard);
      if (!thing) {
        thing = make[hazard.kind](hazard);
        there.set(hazard, thing);
        scene.add(thing.root);
      }
      const { root, live } = thing;
      const middle = ((hazard.low + hazard.high) / 2) * FEET;
      const { kind } = hazard;
      root.position.set(
        hazard.x,
        kind === "peak"
          ? SEA
          : kind === "balloon"
            ? middle - 43
            : kind === "whale"
              ? root.position.y
              : middle,
        hazard.z,
      );
      live?.(clock, z - hazard.z);
    }
  };

  // Who comes after the plane. The spaceship is the one from next to the window.
  const hunters = new THREE.Group();
  hunters.visible = false;
  scene.add(hunters);
  type Hunter = {
    root: THREE.Object3D;
    size: number;
    live: (clock: number, near: number) => void;
  };
  const makeHunter: Record<Exclude<ChaserKey, "space">, () => Hunter> = {
    shark: () => {
      const root = new THREE.Group();
      const { root: shark, live } = buildShark();
      root.add(shark);
      return {
        root,
        size: 1.15,
        live: (now, near) => {
          // Jumps out of the water again and again
          const t = (now * 0.62) % 1;
          shark.position.set(
            Math.sin(now * 0.8) * 0.6,
            7.5 * t * (1 - t) * 4 - 7.4,
            0,
          );
          shark.rotation.x = (t - 0.5) * 1.5 - 0.1;
          shark.rotation.z = Math.sin(now * 3) * 0.12;
          live(now, 0.35 + near * 0.65);
        },
      };
    },
    kraken: () => {
      const { root: head, live } = buildKraken();
      const root = new THREE.Group();
      head.position.y = -3;
      const skin = painted({ roughness: 0.35 });
      const arms = [-1, 1].map((s) => {
        const tentacle = mesh(
          arm(
            [
              [s * 1.2, -8, 0, 0.75],
              [s * 3, -4, 0.6, 0.62],
              [s * 3.3, -0.6, 1.2, 0.48],
              [s * 2.2, 1.7, 2, 0.34],
              [s * 1.1, 1.1, 2.6, 0.2],
              [s * 1.4, 0.2, 2.6, 0.1],
            ],
            [0, 0, 2],
          ),
          skin,
        );
        root.add(tentacle);
        return { tentacle, s };
      });
      root.add(head);
      return {
        root,
        size: 1,
        live: (now) => {
          live(now);
          root.position.y += Math.sin(now * 1.3) * 0.5 - 0.6;
          for (const { tentacle, s } of arms) {
            tentacle.rotation.z = Math.sin(now * 2.1 + s) * 0.13;
            tentacle.rotation.y = Math.sin(now * 1.6 + s * 2) * 0.16;
          }
        },
      };
    },
    cloud: () => {
      const { root: grump, live } = buildGrump();
      const root = new THREE.Group();
      grump.position.y = -0.3;
      root.add(grump);
      const bolt = mesh(
        new THREE.ExtrudeGeometry(
          new THREE.Shape(
            [
              [0.4, 0],
              [-0.7, -1.9],
              [0, -1.8],
              [-0.5, -3.4],
              [1.1, -1.3],
              [0.35, -1.35],
              [1.2, 0],
            ].map(([x, y]) => new THREE.Vector2(x, y)),
          ),
          { depth: 0.3, bevelEnabled: false },
        ),
        vinyl("#ffd23f", { emissive: "#ffb800", emissiveIntensity: 0.6 }),
        [0.2, -3.2, 0.5],
      );
      root.add(bolt);
      return {
        root,
        size: 0.62,
        live: (now, near) => {
          live(now);
          bolt.visible = near > 0.35 && (now * 1.7) % 1 < 0.35;
          root.position.x += Math.sin(now * 11) * near * 0.12;
        },
      };
    },
  };
  const made = new Map<ChaserKey, Hunter>();
  let shown: ChaserKey | null = null;
  let close = 0;
  const aside = new THREE.Vector3();
  /** Shows who is after the plane, in the window behind Gary. */
  const chase = (
    camera: THREE.PerspectiveCamera,
    chaser: { key: ChaserKey; near: number } | null,
    dt: number,
  ) => {
    const key = chaser && chaser.key !== "space" ? chaser.key : null;
    if (key) shown = key;
    close = damp(close, key && chaser ? 0.35 + chaser.near * 0.65 : 0, 2.2, dt);
    hunters.visible = close > 0.04 && !!shown;
    if (!hunters.visible || !shown || shown === "space") return;
    let hunter = made.get(shown);
    if (!hunter) {
      hunter = makeHunter[shown]();
      made.set(shown, hunter);
      hunters.add(hunter.root);
    }
    for (const [name, { root }] of made) root.visible = name === shown;
    const { aspect } = camera;
    const tall = aspect < 1.1;
    // The same place in the window from far away and from close by
    const away = 13 + (1 - close) ** 2 * 90;
    const [x, y] = tall ? [-0.112, 0.045] : [0.153 - aspect * 0.365, -0.04];
    hunters.quaternion.copy(camera.quaternion);
    hunters.position
      .copy(camera.position)
      .add(
        aside.set(x * away, y * away, -away).applyQuaternion(camera.quaternion),
      );
    // Turned a little, to look at Gary
    hunters.rotateY(tall ? 0.1 : 0.42);
    hunter.root.position.set(0, 0, 0);
    hunter.root.scale.setScalar(hunter.size * (tall ? 0.42 : 0.62));
    hunter.live(clock, close);
  };

  return {
    fly,
    chase,
    /** Takes everything away, because the flight is over. */
    clear() {
      for (const { root } of there.values()) root.removeFromParent();
      there.clear();
      hunters.visible = false;
      close = 0;
    },
  };
}
