import * as THREE from "three";
import {
  ball,
  box,
  COLORS,
  damp,
  join,
  mesh,
  painted,
  part,
  pill,
  vinyl,
} from "./kit.ts";

/** The picture he fits in, in his own size. Below it is only more tower. */
const VIEW = { height: 3.9, aspect: 1.11 };
/** Seconds that he stays after the last word. */
const LINGER = 0.7;
const lathe = (points: [number, number][]) =>
  new THREE.LatheGeometry(
    points.map(([x, y]) => new THREE.Vector2(x, y)),
    44,
  );
/** Radius of the shaft, which is a bit wider at the bottom. */
const girth = (y: number) => 0.58 - (y + 1.15) * 0.045;

function buildBody() {
  const parts = [
    part(
      lathe([
        [0.6, -1.15],
        [1.05, -0.86],
        [1.1, -0.78],
        [1.1, -0.68],
        [0, -0.68],
      ]),
      COLORS.navy,
    ),
  ];
  // Stripes, like the towers that pilots have to see from far away
  for (let i = 0; i < 16; i++) {
    const top = -1.15 - i * 0.42;
    parts.push(
      part(
        lathe([
          [girth(top - 0.42), top - 0.42],
          [girth(top), top],
        ]),
        i % 2 ? COLORS.hot : COLORS.paper,
      ),
    );
  }
  return mesh(join(parts), painted());
}

function buildHead() {
  const turned = Math.PI / 2;
  const parts = [
    part(
      lathe([
        [0, -0.72],
        [0.9, -0.72],
        [0.98, -0.62],
        [1.12, 0.62],
        [1.06, 0.72],
        [0, 0.72],
      ]),
      COLORS.door,
    ),
    part(
      lathe([
        [0, 0.68],
        [1.22, 0.7],
        [1.28, 0.78],
        [1.22, 0.88],
        [0.5, 1.08],
        [0, 1.12],
      ]),
      COLORS.hot,
    ),
    part(ball(0.19), "#ff8fa8", [0, 0.02, 1.2], [0, 0, 0], [1.1, 0.9, 0.9]),
  ];
  for (const side of [-1, 1])
    parts.push(
      part(
        new THREE.CylinderGeometry(0.27, 0.27, 0.2, 32),
        COLORS.navy,
        [side * 1.12, 0.05, 0.05],
        [0, 0, turned],
      ),
      part(
        new THREE.CylinderGeometry(0.17, 0.17, 0.24, 32),
        COLORS.green,
        [side * 1.14, 0.05, 0.05],
        [0, 0, turned],
      ),
    );
  return mesh(join(parts), painted());
}

/**
 * The player: a control tower with a moustache. He comes up in a corner of
 * the picture when the player talks to Gary, and shouts along.
 */
export function buildTower() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, VIEW.aspect, 0.1, 50);
  camera.position.set(0, 0.35, 9.2);
  camera.lookAt(0, 0.2, 0);
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight("#fffaf2", "#ffaecb", 1.1));
  const sun = new THREE.DirectionalLight("#fff4e0", 2.4);
  sun.position.set(-2.5, 4, 6);
  sun.castShadow = true;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  sun.shadow.mapSize.set(512, 512);
  scene.add(sun);

  const shiny = { roughness: 0.2, clearcoat: 1 };
  const white = vinyl("#ffffff", shiny);
  const black = vinyl("#15161a", shiny);
  const grey = vinyl("#e9e6f2", { roughness: 0.65 });
  const plastic = painted();

  const me = new THREE.Group();
  const head = new THREE.Group();
  scene.add(me);
  me.add(buildBody(), head);
  head.add(buildHead());

  const dish = new THREE.Group();
  dish.position.y = 1.52;
  dish.add(
    mesh(
      join([
        part(
          new THREE.SphereGeometry(0.34, 32, 12, 0, Math.PI * 2, 0, 1.05),
          COLORS.sun,
          [0, 0, -0.2],
          [Math.PI / 2, 0, 0],
        ),
        part(ball(0.075), COLORS.hot, [0, 0, 0.22]),
        part(pill(0.02, 0.2), COLORS.navy, [0, 0, 0.1], [Math.PI / 2, 0, 0]),
        part(pill(0.045, 0.34), COLORS.navy, [0, -0.26, 0]),
      ]),
      painted({ side: THREE.DoubleSide }),
    ),
  );
  head.add(dish);

  const eyes = [-1, 1].map((side) => {
    const eye = new THREE.Group();
    eye.position.set(side * 0.36, 0.3, 0.93);
    const pupil = new THREE.Group();
    pupil.add(
      mesh(ball(0.085), black, [0, 0, 0.3], [0, 0, 0], [1, 1, 0.5]),
      mesh(ball(0.024), white, [0.03, 0.035, 0.345]),
    );
    eye.add(mesh(ball(0.33), white), pupil);
    const brow = mesh(
      pill(0.075, 0.34),
      grey,
      [side * 0.4, 0.74, 1.12],
      [0, 0, Math.PI / 2 - side * 0.25],
    );
    head.add(eye, brow);
    return { side, eye, pupil, brow };
  });

  const curl = [
    [0.13, 0, 0.15, -0.25],
    [0.32, -0.05, 0.14, -0.35],
    [0.5, -0.06, 0.11, 0.15],
    [0.65, 0.03, 0.075, 0.75],
  ];
  const moustache = mesh(
    join(
      [-1, 1].flatMap((side) =>
        curl.map(([x, y, width, lean]) =>
          part(
            pill(width, 0.13),
            "#e9e6f2",
            [side * x, y, -x * 0.22],
            [0, 0, Math.PI / 2 + side * lean],
          ),
        ),
      ),
    ),
    painted({ roughness: 0.65 }),
  );
  const mouth = mesh(
    join([
      part(ball(0.3), "#6d1436", [0, 0, 0], [0, 0, 0], [1.15, 1, 0.45]),
      part(ball(0.2), "#ff7fae", [0, -0.13, 0.08], [0, 0, 0], [1, 0.5, 0.4]),
      part(box(0.3, 0.11, 0.08, 0.03), COLORS.paper, [0, 0.19, 0.1]),
    ]),
    plastic,
  );
  mouth.position.set(0, -0.42, 0.98);
  head.add(moustache, mouth);

  const arms = [-1, 1].map((side) => {
    const arm = mesh(
      join([
        part(pill(0.085, 0.75), COLORS.door, [0, 0.45, 0]),
        part(ball(0.19), COLORS.paper, [0, 0.98, 0]),
        part(
          pill(0.07, 0.12),
          COLORS.paper,
          [-side * 0.15, 0.98, 0.05],
          [0, 0, side * 0.9],
        ),
        ...[-1, 0, 1].map((finger) =>
          part(
            pill(0.06, 0.14),
            COLORS.paper,
            [finger * 0.1, 1.17, 0],
            [0, 0, -finger * 0.3],
          ),
        ),
      ]),
      plastic,
    );
    arm.position.set(side * 0.98, -0.85, 0.15);
    me.add(arm);
    return { side, arm };
  });

  /** How much more of him there is to see than in the picture. */
  let below = 0;
  let clock = 0;
  let up = 0;
  let speed = 0;
  let yell = 0;
  /** Seconds that he still has something to say. */
  let words = 0;
  /** Seconds that he still cannot believe what he sees. */
  let shock = 0;
  let joy = 0;
  let stay = 0;

  return {
    scene,
    camera,
    /** True while there is anything of him to draw. */
    get here() {
      return up > 0.01;
    },
    talk(seconds: number) {
      words = Math.max(words, seconds);
    },
    gasp(seconds: number) {
      shock = Math.max(shock, seconds);
    },
    /** He throws his arms around. */
    cheer(seconds: number) {
      joy = Math.max(joy, seconds);
    },
    /** He has nothing to say yet, but stands there already. */
    wait() {
      stay = Math.max(stay, 0.2);
    },
    /** Where he is in his frame, from the top, 0 to 1. */
    get spot() {
      return {
        x: 0.5,
        top: 0.06,
        chin: Math.min(1, 0.8 / (1 + below / VIEW.height)),
      };
    },
    leave() {
      words = shock = joy = stay = up = speed = 0;
    },
    /**
     * `level` is how loud the player is, 0 to 1, or null when nobody knows.
     * Then he moves his lips to the length of the text.
     */
    update(dt: number, level: number | null, still: boolean) {
      clock += dt;
      words -= dt;
      shock -= dt;
      joy -= dt;
      if (words > 0) stay = LINGER;
      else stay -= dt;
      const on = words > 0 || shock > 0 || joy > 0 || stay > 0;
      // A spring, so that he shoots up a bit too far
      const step = Math.min(dt, 1 / 30);
      speed += (((on ? 1 : 0) - up) * 270 - speed * 16) * step;
      up = Math.max(0, up + speed * step);
      if (!on && up < 0.02) up = speed = 0;
      if (!up) return;

      const babble =
        0.35 + 0.35 * Math.sin(clock * 21) + 0.2 * Math.sin(clock * 33);
      const loud = words > 0 ? (level ?? babble) : 0;
      const wild = still ? 0 : 1;
      yell = damp(yell, Math.min(1, loud * 1.3), loud > yell ? 40 : 14, dt);
      const open = shock > 0 ? Math.max(0.85, yell) : yell;
      me.position.y = -0.45 - (1 - up) * (3.15 + below);
      me.rotation.z =
        (Math.sin(clock * 7) * 0.05 + Math.sin(clock * 43) * 0.035 * open) *
        wild;
      me.rotation.y = 0.28 + Math.sin(clock * 5.3) * 0.12 * wild;
      head.scale.set(1 - open * 0.05, 1 + open * 0.1, 1);
      head.position.y = open * 0.1;
      // Surprise is a round mouth, a shout is a wide one
      mouth.scale.set(
        shock > 0 ? 0.7 : 0.75 + open * 0.35,
        0.18 + open * 1.25,
        1,
      );
      moustache.position.set(0, -0.17 + open * 0.08, 1.16);
      moustache.rotation.z = Math.sin(clock * 31) * 0.05 * open * wild;
      dish.rotation.y = clock * 7 * wild;
      for (const { side, eye, pupil, brow } of eyes) {
        eye.scale.setScalar(1 + open * 0.24 * (side > 0 ? 1.15 : 0.85));
        pupil.rotation.set(
          Math.sin(clock * 9 + side) * 0.16 * wild,
          0.3 + Math.sin(clock * 11 + side * 2) * 0.22 * open * wild,
          0,
        );
        brow.position.y = 0.72 + open * 0.2;
      }
      for (const { side, arm } of arms)
        arm.rotation.set(
          0.15,
          0,
          -side *
            (0.85 -
              open * 0.5 +
              Math.sin(clock * 22 + side) *
                0.35 *
                (joy > 0 ? 1.4 : 0.25 + open) *
                wild),
        );
    },
    /** Fits his head into the top of a frame. The rest goes on downwards. */
    frame(width: number, height: number) {
      const full = width / VIEW.aspect;
      below = Math.max(0, height / full - 1) * VIEW.height;
      camera.setViewOffset(width, full, 0, 0, width, height);
    },
  };
}
export type Tower = ReturnType<typeof buildTower>;
