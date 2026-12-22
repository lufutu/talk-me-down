import * as THREE from "three";
import {
  DYES,
  EMOTES,
  SKINS,
  TOPS,
  type Emote,
  type Look,
} from "../game/looks.ts";
import {
  bake,
  both,
  clay,
  limb,
  press,
  sculpt,
  strap,
  type Lump,
} from "./clay.ts";
import { ball, box, damp, join, mesh, painted, part, vinyl } from "./kit.ts";
import { nose, once, openHand } from "./limbs.ts";
import { buildFace, buildHat, hair, underHat } from "./wardrobe.ts";

/** A friend as the scene knows it. */
export type Passenger = { name: string; look: Look; seat: number };

const headShape = once((_: 0) =>
  sculpt(
    [
      { at: [0, 0.08, -0.01], size: [0.5, 0.52, 0.48] },
      { at: [0, -0.24, 0.06], size: [0.39, 0.29, 0.38], blend: 0.16 },
      { at: [0, -0.43, 0.23], size: [0.16, 0.1, 0.14], blend: 0.1 },
      // Cheeks, the bone over the eyes, and ears
      ...both((s): Lump[] => [
        { at: [s * 0.25, -0.15, 0.27], size: [0.15, 0.13, 0.14], blend: 0.12 },
        { at: [s * 0.18, 0.2, 0.35], size: [0.15, 0.05, 0.08], blend: 0.1 },
        {
          at: [s * 0.52, -0.02, -0.03],
          size: [0.06, 0.135, 0.095],
          turn: [0, s * -0.35, s * -0.1],
          blend: 0.04,
        },
        {
          at: [s * 0.565, 0.0, 0.025],
          size: [0.042, 0.075, 0.05],
          carve: true,
          blend: 0.03,
        },
      ]),
      { from: [0, -0.35, -0.06], to: [0, -0.86, -0.05], r: 0.2, blend: 0.08 },
    ],
    0.03,
  ),
);
const bodyClay = once((_: 0) =>
  clay(
    [
      { at: [0, -1.8, 0.05], size: [0.52, 0.5, 0.42] },
      { at: [0, -1.25, 0.03], size: [0.55, 0.45, 0.39], blend: 0.3 },
      {
        from: [-0.44, -0.97, -0.02],
        to: [0.44, -0.97, -0.02],
        r: 0.18,
        blend: 0.2,
      },
      { at: [0, -0.8, -0.03], size: [0.29, 0.13, 0.24], blend: 0.13 },
      // Folds under the arms
      ...both((s): Lump[] => [
        {
          from: [s * 0.66, -1.32, 0.2],
          to: [s * 0.36, -1.16, 0.42],
          r: 0.028,
          end: 0.01,
          carve: true,
          blend: 0.07,
        },
      ]),
    ],
    (_x, y) => -2.02 - y,
  ),
);
const bodyShapes = once((_: 0) => {
  const body = bodyClay(0);
  return {
    body: bake(body, 0.045),
    collar: new THREE.TorusGeometry(0.225, 0.05, 14, 36),
    badge: press(
      body,
      Array.from({ length: 10 }, (_, i): [number, number] => {
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const r = i % 2 ? 0.058 : 0.105;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }).flatMap(([x, y], i, all) => {
        const [u, v] = all[(i + 1) % all.length];
        return [
          [x, y],
          [(x + u) / 2, (y + v) / 2],
        ] as [number, number][];
      }),
      [0.25, -1.2, 0.9],
      [0, 0, 0],
      0.03,
    ),
    // Over the lap, where a seat belt goes
    belt: strap(
      body,
      [
        [-0.6, -1.95, 0.1],
        [-0.3, -1.93, 0.6],
        [0, -1.92, 0.7],
        [0.3, -1.93, 0.6],
        [0.6, -1.95, 0.1],
      ],
      0.15,
    ),
  };
});
const hipShape = once((_: 0) =>
  sculpt([{ at: [0, -2, 0.03], size: [0.485, 0.3, 0.39] }], 0.05),
);
/** From the shoulder to the elbow. */
const ELBOW = 0.52;
const sleeveShape = once((_: 0) =>
  sculpt(
    limb([
      [0, 0, 0, 0.185],
      [0, -0.24, 0, 0.165],
      [0, -ELBOW, 0, 0.142],
    ]),
    0.03,
  ),
);
const cuffShape = once((_: 0) =>
  sculpt(
    limb(
      [
        [0, 0, 0, 0.142],
        [0, -0.16, 0.0, 0.145],
        [0, -0.38, 0, 0.115],
        [0, -0.43, 0, 0.128],
        [0, -0.46, 0, 0.124],
      ],
      0.03,
    ),
    0.028,
  ),
);
/** From the hip to the knee, and from the knee to the foot. */
const KNEE = 0.86;
const thighShape = once((_: 0) =>
  sculpt(
    limb([
      [0, 0, 0, 0.27],
      [0, -0.45, 0, 0.23],
      [0, -KNEE, 0, 0.185],
    ]),
    0.045,
  ),
);
const shinShape = once((_: 0) =>
  sculpt(
    limb([
      [0, 0, 0, 0.185],
      [0, -0.3, -0.03, 0.18],
      [0, -0.78, 0, 0.14],
      [0, -0.82, 0, 0.155],
    ]),
    0.042,
  ),
);
const shoeShape = once((_: 0) =>
  join([
    part(
      sculpt(
        [
          { at: [0, -0.96, 0.02], size: [0.15, 0.13, 0.18] },
          { at: [0, -1.01, 0.22], size: [0.165, 0.1, 0.2], blend: 0.1 },
        ],
        0.03,
      ),
      "#ffffff",
    ),
    part(box(0.33, 0.07, 0.6, 0.035), "#ff4d8d", [0, -1.08, 0.13]),
  ]),
);
/** An open smile: flat on top, round at the bottom. */
const smileShape = once((_: 0) =>
  sculpt(
    [
      { at: [0, 0, 0], size: [0.17, 0.16, 0.05] },
      { at: [0, 0.17, 0], size: [0.4, 0.17, 0.4], carve: true, blend: 0.03 },
    ],
    0.014,
  ),
);

/** 0 to 1 and back, in `t` from 0 to 1, with a rest in the middle. */
const hold = (t: number, edge = 0.18) =>
  THREE.MathUtils.smoothstep(t, 0, edge) *
  (1 - THREE.MathUtils.smoothstep(t, 1 - edge, 1));

/** One friend. The face is at (0, 0, 0) of `root`. */
export function buildFriend(look: Look) {
  const root = new THREE.Group();
  /** Turns round the middle of the body. */
  const whole = new THREE.Group();
  whole.position.y = -1.4;
  const inner = new THREE.Group();
  inner.position.y = 1.4;
  whole.add(inner);
  root.add(whole);
  const owned: THREE.Material[] = [];
  const own = <T extends THREE.Material>(material: T) => {
    owned.push(material);
    return material;
  };
  const skin = own(vinyl(SKINS[look.skin], { roughness: 0.48 }));
  const top = own(vinyl(TOPS[look.top], { roughness: 0.85 }));
  const white = own(vinyl("#ffffff", { roughness: 0.2, clearcoat: 1 }));
  const black = own(vinyl("#15161a", { roughness: 0.2, clearcoat: 1 }));

  const { body, collar, badge, belt } = bodyShapes(0);
  const rib = own(vinyl("#ffffff", { roughness: 0.9 }));
  inner.add(
    mesh(body, top),
    mesh(collar, rib, [0, -0.71, -0.04], [Math.PI / 2, 0, 0], [1, 1, 1.2]),
    mesh(badge, own(vinyl(look.top === "yellow" ? "#ff4d8d" : "#ffd23f"))),
  );
  const buckle = new THREE.Group();
  buckle.add(
    mesh(belt, own(vinyl("#39424f", { roughness: 0.8 }))),
    mesh(
      box(0.2, 0.16, 0.06, 0.025),
      own(vinyl("#c9ced6", { metalness: 0.5, roughness: 0.3 })),
      [0, -1.92, 0.49],
    ),
  );
  inner.add(buckle);
  const trousers = own(vinyl("#2b3590", { roughness: 0.85 }));
  inner.add(mesh(hipShape(0), trousers));
  const leather = own(painted({ roughness: 0.6 }));
  const legs = [-1, 1].map((s) => {
    const thigh = new THREE.Group();
    thigh.position.set(s * 0.25, -2.02, 0.05);
    const shin = new THREE.Group();
    shin.position.y = -KNEE;
    shin.add(mesh(shinShape(0), trousers), mesh(shoeShape(0), leather));
    thigh.add(mesh(thighShape(0), trousers), shin);
    inner.add(thigh);
    return { s, thigh, shin };
  });

  const head = new THREE.Group();
  head.position.y = -0.42;
  const face = new THREE.Group();
  face.position.y = 0.42;
  head.add(face);
  inner.add(head);
  face.add(mesh(headShape(0), skin));
  const tip = own(
    vinyl("#" + skin.color.clone().multiplyScalar(0.9).getHexString()),
  );
  if (look.face !== "clown")
    face.add(
      mesh(
        nose(["tan", "brown", "blue"].includes(look.skin) ? "round" : "long"),
        tip,
        [0, -0.05, 0.45],
        [0, 0, 0],
        ["tan", "brown", "blue"].includes(look.skin) ? 0.72 : 0.95,
      ),
    );
  const locks = hair(look.hat === "none" ? look.hair : underHat(look.hair));
  const dye = DYES[look.dye];
  if (locks) face.add(mesh(locks, own(vinyl(dye, { roughness: 0.62 }))));
  const worn = buildHat(look.hat);
  if (worn) face.add(worn.hat);
  for (const piece of buildFace(look.face, dye)) face.add(piece);

  const pupils: THREE.Object3D[] = [];
  const lids: THREE.Object3D[] = [];
  const brows: THREE.Object3D[] = [];
  const browColor = own(vinyl(look.hair === "none" ? "#5a3a2c" : dye));
  for (const s of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(s * 0.18, 0.07, 0.385);
    const pupil = new THREE.Group();
    pupil.add(
      mesh(ball(0.055, 18), black, [0, 0, 0.108], [0, 0, 0], [1, 1.1, 0.5]),
      mesh(ball(0.017, 10), white, [0.02, 0.026, 0.12]),
    );
    const lid = mesh(
      new THREE.SphereGeometry(0.143, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      skin,
    );
    eye.add(mesh(ball(0.13, 26), white), pupil, lid);
    face.add(eye);
    pupils.push(pupil);
    lids.push(lid);
    const brow = mesh(
      new THREE.CapsuleGeometry(0.026, 0.13, 6, 12),
      browColor,
      [s * 0.19, 0.27, 0.46],
      [0.1, 0, Math.PI / 2],
    );
    face.add(brow);
    brows.push(brow);
  }
  const mouth = new THREE.Group();
  mouth.position.set(0, -0.2, 0.492);
  mouth.rotation.x = 0.22;
  mouth.add(
    mesh(smileShape(0), own(vinyl("#6b1f2e", { roughness: 0.8 }))),
    mesh(
      box(0.19, 0.035, 0.03, 0.012),
      own(vinyl("#ffffff")),
      [0, -0.018, 0.035],
    ),
    mesh(
      ball(1, 18),
      own(vinyl("#ff7f8c")),
      [0, -0.12, 0.02],
      [0, 0, 0],
      [0.08, 0.035, 0.035],
    ),
  );
  face.add(mouth);

  const arms = ([-1, 1] as const).map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.53, -0.99, -0.01);
    const fore = new THREE.Group();
    fore.position.y = -ELBOW;
    const hand = new THREE.Group();
    hand.add(
      mesh(openHand(s), skin, [0, -0.62, 0], [0, 0, Math.PI], [0.8, 0.8, 0.8]),
    );
    fore.add(mesh(cuffShape(0), top), hand);
    arm.add(mesh(sleeveShape(0), top), fore);
    inner.add(arm);
    return { s, arm, fore, hand };
  });

  let clock = Math.random() * 9;
  let blink = 1 + Math.random() * 3;
  let open = 0;
  let talking = 0;
  let level = 0;
  let move: Emote | null = null;
  let since = 0;
  let fright = 0;
  /** 0 sits, 1 stands on both feet. */
  let up = 0;
  const pose = [
    { out: 0, front: 0, bend: 0 },
    { out: 0, front: 0, bend: 0 },
  ];

  /** `voice` is how loud this friend is now, from 0 to 1. */
  const update = (
    dt: number,
    voice: number,
    panic: number,
    sitting: boolean,
  ) => {
    clock += dt;
    talking -= dt;
    since += dt;
    if (move && since > EMOTES[move].long) move = null;
    const t = move ? since / EMOTES[move].long : 0;
    level = damp(level, voice, 25, dt);
    fright = damp(fright, Math.max(0, (panic - 55) / 45), 3, dt);
    const beat = clock * 7.5;
    const breath = Math.sin(clock * 2) * 0.012;
    // Nobody dances on a chair
    const stands = move === "dance" || move === "jump" || move === "spin";
    up = sitting ? damp(up, stands && t < 0.86 ? 1 : 0, 9, dt) : 1;
    buckle.visible = up < 0.05;
    for (const { s, thigh, shin } of legs) {
      const bend = (1 - up) * 1.5;
      thigh.rotation.set(-bend, 0, s * 0.05 * (1 + (1 - up) * 2));
      shin.rotation.x = bend * 1.02;
    }

    whole.position.set(
      0,
      -1.4 + breath + (sitting ? up * KNEE * 0.95 : 0),
      sitting ? up * 0.55 : 0,
    );
    whole.rotation.set(0, 0, 0);
    head.rotation.set(
      Math.sin(clock * 1.1) * 0.03 - level * 0.12,
      Math.sin(clock * 0.6) * 0.22 * (1 - fright),
      Math.sin(clock * 0.9) * 0.04 + Math.sin(clock * 30) * fright * 0.03,
    );
    let smile = 0.32;
    let shut = false;
    const want = pose.map((_, i) => ({
      out: (sitting ? 0.16 : 0.1) + Math.sin(clock * 2 + i) * 0.02,
      front: sitting ? 0.25 : 0.05,
      bend: sitting ? 0.95 : 0.25,
    }));
    if (fright > 0.35 && !move) {
      // Both hands up in the air
      want.forEach((arm, i) => {
        arm.out = 2.5 + Math.sin(clock * 11 + i * 2) * 0.16;
        arm.front = 0;
        arm.bend = 0.2;
      });
      smile = 0.9;
    }
    if (move === "wave") {
      const up = hold(t);
      want[1].out = 0.2 + up * 2.1;
      want[1].front = 0.1;
      want[1].bend = 0.2;
      want[1].out += Math.sin(clock * 13) * 0.3 * up;
      head.rotation.z -= 0.14 * up;
      smile = 0.8;
    } else if (move === "dance") {
      const on = hold(t, 0.08);
      whole.position.y += Math.abs(Math.sin(beat)) * 0.14 * on;
      whole.rotation.z = Math.sin(beat) * 0.15 * on;
      whole.rotation.y = Math.sin(beat / 2) * 0.5 * on;
      head.rotation.z -= Math.sin(beat) * 0.22 * on;
      want.forEach((arm, i) => {
        const up = 0.5 + 0.5 * Math.sin(beat + i * Math.PI);
        arm.out = 0.5 + up * 1.9;
        arm.front = 0.3;
        arm.bend = 1.1;
      });
      smile = 0.75;
    } else if (move === "jump") {
      const hop = Math.abs(Math.sin(t * Math.PI * 2));
      whole.position.y += hop * 0.55;
      want.forEach((arm) => {
        arm.out = 0.4 + hop * 2.2;
        arm.bend = 0.1;
      });
      smile = 0.95;
    } else if (move === "spin") {
      const turn = THREE.MathUtils.smootherstep(t, 0, 1);
      whole.rotation.y = turn * Math.PI * 4;
      whole.position.y += Math.sin(t * Math.PI) * 0.25;
      want.forEach((arm) => {
        arm.out = 1.5;
        arm.front = 0;
        arm.bend = 0;
      });
      smile = 0.8;
    } else if (move === "laugh") {
      const on = hold(t);
      const shake = Math.sin(clock * 24);
      head.rotation.x = -0.3 * on + shake * 0.05 * on;
      whole.position.y += shake * 0.025 * on;
      // Holds the belly
      want.forEach((arm) => {
        arm.out = 0.1;
        arm.front = 0.35;
        arm.bend = 1.5;
      });
      smile = 0.8 + shake * 0.25;
      shut = on > 0.4;
    } else if (move === "faint") {
      const down = hold(t, 0.22);
      // Onto a shoulder, never against the wall
      const way = root.position.x > 0 ? 1 : -1;
      whole.rotation.z = way * down * 0.13;
      head.rotation.set(down * 0.38, 0, way * down * 0.5);
      want.forEach((arm, i) => {
        arm.out = 0.15 + down * (i ? 0.1 : 0.25);
        arm.front = 0.1;
        arm.bend = 0.1;
      });
      smile = 0.15;
      shut = down > 0.3;
    }

    const quick = move === "wave" || move === "dance" ? 20 : 12;
    arms.forEach(({ s, arm, fore, hand }, i) => {
      const now = pose[i];
      now.out = damp(now.out, want[i].out, quick, dt);
      now.front = damp(now.front, want[i].front, quick, dt);
      now.bend = damp(now.bend, want[i].bend, quick, dt);
      arm.rotation.set(-now.front, 0, s * now.out);
      // An arm that hangs bends to the front, one in the air bends inwards.
      const raised = THREE.MathUtils.smoothstep(now.out, 0.9, 1.7);
      fore.rotation.set(
        -now.bend * (1 - raised),
        0,
        s * now.bend * (raised * 0.8 - (1 - raised) * 0.25),
      );
      // The palm looks down at rest, and at us in the air.
      hand.rotation.y = Math.PI * (1 - raised);
    });

    blink -= dt;
    if (blink < -0.12) blink = 1.4 + Math.random() * 3;
    for (const lid of lids)
      lid.rotation.x = damp(
        lid.rotation.x,
        shut || blink < 0 ? 1.4 : -0.55 - fright * 0.6,
        30,
        dt,
      );
    for (const pupil of pupils) {
      pupil.rotation.y = head.rotation.y * 0.8;
      pupil.rotation.x = -head.rotation.x * 0.6;
      pupil.scale.set(1 - fright * 0.3, 1 - fright * 0.3, 1);
    }
    brows.forEach((brow, i) => {
      brow.position.y = 0.265 + fright * 0.05 + level * 0.04;
      brow.rotation.z = Math.PI / 2 + (i ? 1 : -1) * (0.12 - fright * 0.5);
    });
    const chatter =
      talking > 0
        ? 0.35 + Math.abs(Math.sin(clock * 11) * Math.sin(clock * 6.3)) * 0.8
        : 0;
    open = damp(open, Math.max(smile, chatter, level * 1.3), 24, dt);
    mouth.scale.set(1.05 - open * 0.1, 0.2 + open * 0.85, 1);
    if (worn?.spinner)
      worn.spinner.rotation.y += dt * (3 + level * 30 + (move ? 24 : 0));
  };

  return {
    root,
    face,
    update,
    act(emote: Emote) {
      move = emote;
      since = 0;
    },
    talk(seconds: number) {
      talking = seconds;
    },
    /** The shapes are shared with other friends, so only the paint goes. */
    drop() {
      root.removeFromParent();
      for (const material of owned) material.dispose();
    },
  };
}
export type Friend = ReturnType<typeof buildFriend>;

export type Place = {
  at: [number, number, number];
  turn: number;
  size: number;
};
/** The seats in the back: next to each other, in the order they fill up. */
export const ROW: Place[] = [-0.65, 0.65, -1.93, 1.93].map((x) => ({
  at: [x, 1.3, -2.45],
  turn: -x * 0.06,
  size: 0.86,
}));
/** Two and two, the last ones higher, for a screen that is tall. */
export const PAIRS: Place[] = [0, 1, 2, 3].map((i) => ({
  at: [i % 2 ? 0.76 : -0.72, i < 2 ? 1.25 : 2.75, i < 2 ? -2.3 : -3.9],
  turn: 0,
  size: 0.86,
}));
/** In front of everything, for a friend who is still dressing. */
const MIRROR: Place = { at: [0.1, 0.22, 1], turn: 0, size: 0.85 };
/** The name of whoever stands at the mirror. */
const DRAFT = "";

/** Everybody who came along: in their seats, or on their feet in `standing`. */
export function buildCrew(scene: THREE.Object3D, standing?: Place[]) {
  type Seated = Passenger & {
    friend: Friend;
    /** 1 when somebody has just come in, and falls to 0. */
    fresh: number;
  };
  const here = new Map<string, Seated>();
  const top = new THREE.Vector3();
  const chin = new THREE.Vector3();
  const position = new THREE.Vector3();
  let tall = false;
  const placeOf = ({ name, seat }: Passenger) =>
    name === DRAFT
      ? MIRROR
      : (standing ?? (tall ? PAIRS : ROW))[seat % ROW.length];

  const seat = (one: Passenger) => {
    const before = here.get(one.name);
    if (
      before?.seat === one.seat &&
      JSON.stringify(before.look) === JSON.stringify(one.look)
    )
      return;
    const friend = buildFriend(one.look);
    before?.friend.drop();
    scene.add(friend.root);
    here.set(one.name, { ...one, friend, fresh: before ? 0 : 1 });
  };

  return {
    /** Seats these people. `draft` is a friend in front of the mirror. */
    set(people: Passenger[], draft: Look | null) {
      const all = draft
        ? [...people, { name: DRAFT, look: draft, seat: 0 }]
        : people;
      for (const [name, { friend }] of here)
        if (all.every((one) => one.name !== name)) {
          friend.drop();
          here.delete(name);
        }
      all.forEach(seat);
    },
    /** One friend moves, or everybody when there is no name. */
    act: (emote: Emote, name?: string) => {
      for (const one of here.values())
        if (name === undefined || one.name === name) one.friend.act(emote);
    },
    talk: (name: string, seconds: number) =>
      here.get(name)?.friend.talk(seconds),
    update(
      dt: number,
      now: {
        panic: number;
        /** True on a screen that is taller than wide. */
        tall: boolean;
        level: (name: string) => number;
      },
    ) {
      tall = now.tall;
      for (const one of here.values()) {
        const { friend, name } = one;
        const place = placeOf(one);
        const [x, y, z] = place.at;
        one.fresh = Math.max(0, one.fresh - dt * 1.4);
        // Drops into the seat from above
        const rise = one.fresh ** 2 * 2.6;
        const bounce = Math.sin(one.fresh * Math.PI * 2) * one.fresh * -0.16;
        friend.root.position.set(x, y + rise + bounce, z);
        friend.root.scale.setScalar(place.size);
        friend.root.rotation.y = place.turn;
        const sitting = !standing && name !== DRAFT;
        friend.update(dt, now.level(name), now.panic, sitting);
      }
    },
    /** Where each head is on the screen: 0 to 1 from the left and the top. */
    spots(camera: THREE.Camera) {
      return [...here.values()]
        .filter(({ name }) => name !== DRAFT)
        .map((one) => {
          one.friend.face.getWorldPosition(position);
          const { size } = placeOf(one);
          const high = one.look.hat === "none" ? 0.72 : 1.2;
          top.copy(position).setY(position.y + high * size);
          chin.copy(position).setY(position.y - 0.62 * size);
          top.project(camera);
          chin.project(camera);
          return {
            name: one.name,
            x: (top.x + 1) / 2,
            top: (1 - top.y) / 2,
            chin: (1 - chin.y) / 2,
          };
        });
    },
  };
}
export type Crew = ReturnType<typeof buildCrew>;
/** What the page may do with the friends in the cockpit. */
export type Cast = Pick<Crew, "act" | "talk"> & {
  spots: () => ReturnType<Crew["spots"]>;
};
