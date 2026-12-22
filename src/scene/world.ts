import * as THREE from "three";
import type { Extra } from "../game/endings.ts";
import { HAZARDS, type Hazard } from "../game/hazards.ts";
import type { Outcome } from "../game/landing.ts";
import { ISLAND, RUNWAY, type Plane } from "../game/plane.ts";
import {
  ball,
  canvasTexture,
  join,
  mesh,
  painted,
  part,
  seeded,
} from "./kit.ts";
import { SEATS } from "../game/looks.ts";
import type { Place } from "./friends.ts";
import { buildGary } from "./people.ts";
import { buildCow, salmon as salmonShape } from "./animals.ts";
import {
  buildAirport,
  buildMountain,
  buildPlane,
  buildSaucer,
  flowerBed,
  palmTree,
} from "./outdoors.ts";
import { buildEncounters } from "./encounters.ts";
import { buildFinale, SETTINGS } from "./finale.ts";
import { buildSea } from "./sea.ts";
import { buildShowers } from "./falling.ts";
import { LOOKS, type Sky } from "./skies.ts";

const FEET = 0.3048;
const RAD = Math.PI / 180;
const HALF = Math.PI / 2;
const CLOUDS = 46;
const CLOUD_BOX = 5200;
const DROP_BOX = 30;
const FISH = 420;
/** How high above the ground the plane is stuck in the mountain. */
const STUCK = 7.4;
/** Where friends stand after the landing, by seat: right of the plane, -z is ahead. */
const ON_THE_GRASS: [number, number][] = [
  [8.35, -3.8],
  [7.7, -5.2],
  [6.5, -6.35],
  [5.6, -7.6],
];
const ON_THE_ROOF: [number, number][] = [
  [0.7, -1.4],
  [1.2, 3],
  [0.7, -3.4],
  [1, 5],
];
const ON_THE_LEDGE: [number, number][] = [
  [0.2, 4.6],
  [0.2, 0.3],
  [0.2, 6.7],
  [0.2, 8.8],
];
/** Seconds from the start of that picture until the plane hits it. */
const HIT = 0.45;

/** Sea, clouds, the airport island, and the plane seen from outside. */
export function buildWorld() {
  const scene = new THREE.Scene();
  const horizon = new THREE.Color(LOOKS.clear.horizon);
  const fog = new THREE.Fog(horizon, 2500, 15000);
  scene.fog = fog;
  const random = seeded(4242);

  // Sky
  const skyGeometry = new THREE.SphereGeometry(20000, 32, 24);
  const heights = skyGeometry.getAttribute("position");
  const shades = new Float32Array(heights.count * 3);
  const shade = new THREE.Color();
  const skyColors = new THREE.BufferAttribute(shades, 3);
  const paintSky = (low: THREE.Color, high: THREE.Color) => {
    for (let i = 0; i < heights.count; i++) {
      const up = THREE.MathUtils.clamp(heights.getY(i) / 20000, 0, 1);
      shade.lerpColors(low, high, Math.pow(up, 0.55)).toArray(shades, i * 3);
    }
    skyColors.needsUpdate = true;
  };
  paintSky(horizon, new THREE.Color(LOOKS.clear.top));
  skyGeometry.setAttribute("color", skyColors);
  const sky = new THREE.Mesh(
    skyGeometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -1;
  scene.add(sky);

  // Stars and a moon, stuck to the sky
  const starSpots = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    const a = random() * Math.PI * 2;
    const up = 0.02 + random() ** 1.6 * 0.95;
    const flat = Math.sqrt(1 - up * up);
    starSpots.set(
      [Math.cos(a) * flat, up, Math.sin(a) * flat].map((v) => v * 18000),
      i * 3,
    );
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(starSpots, 3),
  );
  const starMaterial = new THREE.PointsMaterial({
    color: "#fff6da",
    size: 3.4,
    sizeAttenuation: false,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeometry, starMaterial);
  const moonMaterial = new THREE.MeshBasicMaterial({
    color: "#fff3cf",
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(620, 24, 18),
    moonMaterial,
  );
  // Seen through the window next to Gary, on the way in
  moon.position.set(-9500, 3300, 14000);
  sky.add(stars, moon);

  const { sea, tint: seaTint, ...water } = buildSea();
  scene.add(sea);

  // Clouds
  const puffs = [];
  for (let i = 0; i < 8; i++)
    puffs.push(
      part(
        ball(1, 14),
        "#ffffff",
        [(i - 3.5) * 42, random() * 22, (random() - 0.5) * 50],
        [0, 0, 0],
        [46 + random() * 22, 30 + (4 - Math.abs(i - 3.5)) * 9, 44],
      ),
    );
  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: "#ffffff",
    emissive: "#cfe4f2",
    emissiveIntensity: 0.35,
  });
  const clouds = new THREE.InstancedMesh(join(puffs), cloudMaterial, CLOUDS);
  clouds.frustumCulled = false;
  const spots = Array.from({ length: CLOUDS }, () => ({
    x: random() * CLOUD_BOX,
    y: 90 + random() ** 1.4 * 900,
    z: random() * CLOUD_BOX,
    size: 0.5 + random() * 0.8,
    turn: random() * 6,
  }));
  scene.add(clouds);

  // Island and runway
  const length = ISLAND.near - ISLAND.far;
  const middle = (ISLAND.near + ISLAND.far) / 2;
  /** The ground, and its color without snow. */
  const grounds: [THREE.MeshLambertMaterial, THREE.Color][] = [];
  const snowy = new THREE.Color("#eef4fa");
  const flats: THREE.Object3D[] = [];
  const land = (inset: number, y: number, color: string) => {
    const shape = new THREE.Shape();
    const w = ISLAND.halfWidth - inset;
    const l = length / 2 - inset;
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 5) * 0.03 + Math.sin(a * 9 + 1) * 0.02;
      const x =
        Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.5 * w * wobble;
      const z =
        Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.5 * l * wobble;
      if (i) shape.lineTo(x, z);
      else shape.moveTo(x, z);
    }
    const material = new THREE.MeshLambertMaterial({ color });
    if (inset >= 0) grounds.push([material, new THREE.Color(color)]);
    const flat = new THREE.Mesh(new THREE.ShapeGeometry(shape, 8), material);
    flat.rotation.x = -Math.PI / 2;
    flat.position.set(0, y, middle);
    flat.receiveShadow = true;
    scene.add(flat);
    flats.push(flat);
  };
  land(-45, -0.8, "#8fd6dc");
  land(0, -0.45, "#f3dfae");
  land(38, -0.2, "#97c86b");

  const markings = canvasTexture(256, 2048, (ctx) => {
    ctx.fillStyle = "#6d7480";
    ctx.fillRect(0, 0, 256, 2048);
    ctx.fillStyle = "#fbf6e8";
    ctx.fillRect(8, 0, 5, 2048);
    ctx.fillRect(243, 0, 5, 2048);
    for (let y = 150; y < 1900; y += 70) ctx.fillRect(124, y, 8, 38);
    for (const y of [30, 1958])
      for (let i = 0; i < 8; i++)
        ctx.fillRect(32 + i * 25 + (i > 3 ? 8 : 0), y, 12, 60);
  });
  const runway = new THREE.Mesh(
    new THREE.PlaneGeometry(RUNWAY.halfWidth * 2, RUNWAY.length + 60),
    new THREE.MeshLambertMaterial({ map: markings }),
  );
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(0, 0, 30 - RUNWAY.length / 2);
  runway.receiveShadow = true;
  scene.add(runway);

  // Lights next to the runway, for the night
  const bulbs = new THREE.InstancedMesh(
    ball(1.1, 10),
    new THREE.MeshBasicMaterial({ color: "#ffe08a" }),
    84,
  );
  for (let i = 0; i < 84; i++) {
    const side = i % 2 ? 1 : -1;
    bulbs.setMatrixAt(
      i,
      new THREE.Matrix4().makeTranslation(
        side * (RUNWAY.halfWidth + 4),
        0.7,
        20 - (i >> 1) * 58,
      ),
    );
  }
  scene.add(bulbs);

  // Palms
  const palm = palmTree();
  const palms = new THREE.InstancedMesh(palm, painted({ roughness: 0.8 }), 130);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 130; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (90 + random() ** 1.5 * 320);
    const size = 0.9 + random() * 0.9;
    matrix.compose(
      new THREE.Vector3(x, 0, 620 - random() * (length - 160)),
      new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          (random() - 0.5) * 0.16,
          random() * 6,
          (random() - 0.5) * 0.16,
        ),
      ),
      new THREE.Vector3(size, size, size),
    );
    palms.setMatrixAt(i, matrix);
  }
  scene.add(palms);

  const { plane, wheels, props } = buildPlane();
  scene.add(plane);

  // What waits where the plane stops
  const stage = new THREE.Group();
  scene.add(stage);
  const airport = buildAirport();
  stage.add(airport);
  const grove = new THREE.InstancedMesh(palm, painted({ roughness: 0.8 }), 7);
  [
    [-52, -26, 1],
    [-24, -30, 0.8],
    [-6, -34, 1.05],
    [12, -27, 0.75],
    [30, -36, 1.1],
    [46, -24, 0.9],
    [-38, -40, 1.2],
  ].forEach(([x, z, size], i) => {
    matrix.compose(
      new THREE.Vector3(x, 0, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i, 0.06)),
      new THREE.Vector3(size, size, size),
    );
    grove.setMatrixAt(i, matrix);
  });
  grove.castShadow = true;
  stage.add(grove);

  const leaves: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 90; i++) {
    const a = random() * Math.PI * 2;
    const b = Math.acos(random());
    const r = 3.4;
    leaves.push(
      part(
        ball(1, 8),
        ["#5da447", "#74ba55", "#4b9140"][i % 3],
        [
          Math.sin(b) * Math.cos(a) * r * 1.35,
          Math.cos(b) * r,
          Math.sin(b) * Math.sin(a) * r,
        ],
        [random() * 3, random() * 3, 0],
        [0.95, 0.7, 0.8],
      ),
    );
  }
  leaves.push(
    part(ball(3.3, 20), "#5da447", [0, 0, 0], [0, 0, 0], [1.35, 1, 1]),
  );
  const hedge = mesh(join(leaves), painted({ roughness: 0.9 }));
  stage.add(hedge);

  const flowers = mesh(flowerBed(), painted({ roughness: 0.8 }));
  stage.add(flowers);

  const gary = buildGary({ legs: true });
  stage.add(gary.root);
  const encounters = buildEncounters(scene, plane);
  const finale = buildFinale(stage, plane);
  /** Everything that is not there on the moon. */
  const earth = [sea, clouds, runway, palms, ...flats];
  const showEarth = (there: boolean) => {
    for (const thing of earth) thing.visible = there;
  };

  let clock = 0;
  const showers = buildShowers(random);
  scene.add(...showers.parts);
  const salmon = new THREE.InstancedMesh(
    salmonShape(0),
    new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }),
    FISH,
  );
  salmon.frustumCulled = false;
  salmon.visible = false;
  scene.add(salmon);
  const swim = new THREE.Vector3();
  const pose = new THREE.Quaternion();
  const spin = new THREE.Euler();
  const place = new THREE.Vector3();
  let wiggle = 0;
  /** Salmon, coming down in the same kind of box as the rain. */
  const fishOn = (
    camera: THREE.Vector3,
    wind: THREE.Vector3,
    dt: number,
    share: number,
  ) => {
    salmon.visible = share > 0.02;
    if (!salmon.visible) return;
    wiggle += dt;
    swim.addScaledVector(wind, dt * 0.5);
    swim.y -= 7 * dt;
    salmon.count = Math.round(FISH * share);
    const wrap = (value: number) =>
      THREE.MathUtils.euclideanModulo(value, DROP_BOX) - DROP_BOX / 2;
    for (let i = 0; i < salmon.count; i++) {
      const spot = dropSpots[i];
      const x = wrap(spot.x + swim.x);
      const y = wrap(spot.y + swim.y);
      const z = wrap(spot.z + swim.z);
      const near = x * x + y * y + z * z < 12;
      spin.set(i, i * 2 + wiggle * 1.5, Math.sin(wiggle * 8 + i) * 0.6);
      place.set(camera.x + x, near ? -99999 : camera.y + y, camera.z + z);
      matrix.compose(place, pose.setFromEuler(spin), one);
      salmon.setMatrixAt(i, matrix);
    }
    salmon.instanceMatrix.needsUpdate = true;
  };

  // The rainbow stands far away, with one foot in each window: six fat tubes
  // next to each other, and a heap of cloud where they come down.
  const rainbowMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    fog: false,
    roughness: 0.42,
  });
  const TUBE = 105;
  const rainbow = new THREE.Mesh(
    join([
      ...["#ff3f6e", "#ff8a1f", "#ffd62e", "#3fd067", "#2f9bff", "#9257f0"].map(
        (color, i) =>
          part(
            new THREE.TorusGeometry(
              3050 - i * TUBE * 1.86,
              TUBE,
              16,
              96,
              Math.PI,
            ),
            color,
          ),
      ),
      ...[-1, 1].flatMap((side) =>
        (
          [
            [0, 0, 420],
            [-430, -60, 330],
            [440, -80, 350],
            [-160, 190, 300],
            [230, 170, 270],
            [-720, -150, 220],
            [730, -160, 230],
          ] as const
        ).map(([x, y, size]) =>
          part(
            ball(size, 18),
            "#ffffff",
            [side * 2540 + x * 0.95, 500 + y * 0.7, 150 + size * 0.3],
            [0, 0, 0],
            [0.85, 0.62, 0.7],
          ),
        ),
      ),
    ]),
    rainbowMaterial,
  );
  scene.add(rainbow);
  const ahead = new THREE.Vector3();
  const standRainbow = (camera: THREE.PerspectiveCamera) => {
    // On a wide screen the windows are further apart
    rainbow.scale.x = THREE.MathUtils.clamp(camera.aspect / 1.22, 0.7, 1.9);
    camera.getWorldDirection(ahead).setY(0).normalize();
    rainbow.position
      .copy(camera.position)
      .addScaledVector(ahead, 6200)
      .setY(-500);
    rainbow.lookAt(camera.position.x, -500, camera.position.z);
    // A little from the side, so that it shows how thick it is
    rainbow.rotateY(0.05);
  };

  // Visitors next to the window
  const { saucer, crew, lamps: lampsOfSaucer } = buildSaucer();
  scene.add(saucer);
  let near = 0;
  const aside = new THREE.Vector3();
  /** Flies next to the plane while `here`. */
  const visit = (
    camera: THREE.PerspectiveCamera,
    here: boolean,
    dt: number,
  ) => {
    near = THREE.MathUtils.damp(near, here ? 1 : 0, here ? 2.6 : 1.6, dt);
    saucer.visible = near > 0.02;
    if (!saucer.visible) return;
    // In the window behind Gary, under what he says about it
    const away = (1 - near) * 40;
    const { aspect } = camera;
    const tall = aspect < 1.1;
    const [x, y] = tall ? [-1.9, 0.7] : [2.6 - aspect * 6.2, -0.9];
    saucer.scale.setScalar(tall ? 0.6 : 1);
    aside
      .set(
        x + Math.sin(clock * 1.3) * 0.4 - away,
        (aspect > 2 ? -2.2 : y) + Math.sin(clock * 2.1) * 0.3 + away * 0.4,
        -17,
      )
      .applyQuaternion(camera.quaternion);
    saucer.position.copy(camera.position).add(aside);
    saucer.quaternion.copy(camera.quaternion);
    saucer.rotateZ(Math.sin(clock * 1.7) * 0.12);
    lampsOfSaucer.emissiveIntensity = 0.6 + Math.sin(clock * 10) * 0.6;
    crew.forEach((alien, i) => {
      alien.rotation.z = Math.sin(clock * 5 + i * 2) * 0.18;
    });
  };

  // Made when it is needed: most landings have no cow.
  let cow: ReturnType<typeof buildCow> | null = null;
  const callCow = () => {
    cow = buildCow();
    cow.root.scale.setScalar(1.6);
    cow.root.position.set(8.6, 0, -5.2);
    cow.root.rotation.y = 1.75;
    stage.add(cow.root);
    return cow;
  };

  // The mountain is made when a plane is about to find it
  const swell = new THREE.Vector3();
  let mountain: ReturnType<typeof buildMountain> | null = null;
  const debris = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.5, 0),
    new THREE.MeshStandardMaterial({
      color: "#a9795a",
      roughness: 0.95,
      flatShading: true,
    }),
    22,
  );
  const dust = new THREE.InstancedMesh(
    ball(1, 12),
    new THREE.MeshLambertMaterial({
      color: "#ead8bd",
      emissive: "#8a7358",
      emissiveIntensity: 0.4,
    }),
    12,
  );
  for (const bits of [debris, dust]) {
    bits.frustumCulled = false;
    bits.visible = false;
    stage.add(bits);
  }
  debris.castShadow = true;
  const callMountain = () => {
    mountain = buildMountain(STUCK);
    mountain.mountain.visible = false;
    stage.add(mountain.mountain);
    return mountain;
  };
  /** Stones and dust that fly out of the hole, `t` seconds after the hit. */
  const crumble = (t: number) => {
    debris.visible = t > 0 && t < 6;
    dust.visible = t > 0 && t < 1.5;
    for (let i = 0; i < debris.count; i++) {
      const a = i * 2.4;
      const wide = 2.2 + (i % 5) * 1.3;
      const up = 3 + (i % 4) * 2.6;
      // They fall to the ground and stay there
      const land = (up + Math.sqrt(up * up + 40 * (STUCK + 1))) / 20;
      const s = Math.min(t, land);
      const size = 0.5 + (i % 3) * 0.35;
      place.set(
        Math.cos(a) * (2 + wide * s),
        STUCK + 1 + up * s - 10 * s * s,
        -3.4 + (1.6 + (i % 3) * 1.8) * s,
      );
      matrix.compose(
        place,
        pose.setFromEuler(spin.set(i + s * 5, i * 2 + s * 3, 0)),
        swell.setScalar(size),
      );
      debris.setMatrixAt(i, matrix);
    }
    for (let i = 0; i < dust.count; i++) {
      const a = (i / dust.count) * Math.PI * 2;
      const r = 2 + (1 - Math.exp(-t * 4)) * (2.6 + (i % 3) * 0.9);
      place.set(Math.cos(a) * r, STUCK + Math.sin(a) * r, -3 + t * 1.5);
      const size =
        (1.1 + (i % 3) * 0.3) * Math.min(1, t * 9) * Math.max(0, 1 - t / 1.4);
      matrix.compose(place, pose.identity(), swell.setScalar(size));
      dust.setMatrixAt(i, matrix);
    }
    debris.instanceMatrix.needsUpdate = true;
    dust.instanceMatrix.needsUpdate = true;
  };
  const dropSpots = Array.from({ length: FISH }, () =>
    new THREE.Vector3(random(), random(), random()).multiplyScalar(DROP_BOX),
  );
  const one = new THREE.Vector3(1, 1, 1);
  /** `wind` is how fast the air goes past the camera, in metres a second. */
  const rainOn = (
    camera: THREE.Vector3,
    wind: THREE.Vector3,
    dt: number,
    look: Sky,
  ) => {
    // There is no weather on the moon
    const dry = !sea.visible;
    for (const part of showers.parts) part.visible = !dry;
    fishOn(camera, wind, dt, dry ? 0 : look.fish);
    if (!dry) showers.update(wind, dt, look);
  };

  // Lightning: a crooked line that is there for a moment
  const boltMaterial = new THREE.MeshBasicMaterial({
    color: "#fffbe0",
    fog: false,
    transparent: true,
    opacity: 0,
  });
  const boltParts: THREE.BufferGeometry[] = [];
  let from = new THREE.Vector3(0, 900, 0);
  while (from.y > 0) {
    const to = new THREE.Vector3(
      from.x + (random() - 0.5) * 190,
      from.y - 70 - random() * 70,
      0,
    );
    const piece = new THREE.CylinderGeometry(7, 7, from.distanceTo(to) + 9, 6);
    piece.rotateZ(Math.atan2(to.y - from.y, to.x - from.x) + Math.PI / 2);
    piece.translate((from.x + to.x) / 2, (from.y + to.y) / 2, 0);
    boltParts.push(part(piece, "#ffffff"));
    from = to;
  }
  const bolt = new THREE.Mesh(join(boltParts), boltMaterial);
  scene.add(bolt);
  let flash = 0;
  /** One bolt of lightning, in one of the two windows. */
  const strike = (camera: THREE.Object3D) => {
    flash = 1;
    const side = Math.random() < 0.5 ? -1 : 1;
    const to = new THREE.Vector3(side * 0.36, 0, -1)
      .applyQuaternion(camera.quaternion)
      .setY(0)
      .normalize();
    bolt.position.copy(camera.position).addScaledVector(to, 1500);
    const y = Math.max(-20, camera.position.y - 480);
    bolt.position.y = y;
    bolt.lookAt(camera.position.x, y, camera.position.z);
  };

  // Light
  const daylight = new THREE.HemisphereLight("#ffffff", "#9cc79a", 1.7);
  scene.add(daylight);
  const sun = new THREE.DirectionalLight("#fff1d6", 2.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4;
  sun.shadow.normalBias = 0.06;
  Object.assign(sun.shadow.camera, {
    left: -34,
    right: 34,
    top: 34,
    bottom: -34,
    near: 1,
    far: 160,
  });
  scene.add(sun, sun.target);

  /** Puts on the weather. Returns how bright the lightning still is, 0 to 1. */
  const wear = (look: Sky, changed: boolean, dt: number) => {
    if (changed) {
      horizon.copy(look.horizon);
      fog.color.copy(look.horizon);
      fog.near = look.fogNear;
      fog.far = look.fogFar;
      paintSky(look.horizon, look.top);
      cloudMaterial.color.copy(look.cloud);
      cloudMaterial.emissive.copy(look.cloud);
      cloudMaterial.emissiveIntensity = 0.1 + look.sky * 0.25;
      seaTint.copy(look.sea);
      starMaterial.opacity = look.stars;
      moonMaterial.opacity = look.stars;
      stars.visible = moon.visible = look.stars > 0.01;
      bulbs.visible = look.lamp > 0.05;
      rainbowMaterial.opacity = look.rainbow;
      rainbow.visible = look.rainbow > 0.01;
      for (const [material, color] of grounds)
        material.color.lerpColors(color, snowy, look.snow * 0.9);
    }
    water.update(look, dt);
    flash = Math.max(0, flash - dt * 3.2);
    boltMaterial.opacity = Math.min(1, flash * 2.5);
    bolt.visible = flash > 0;
    sun.intensity = 2.8 * look.sun;
    daylight.intensity = 1.7 * look.sky + flash * 1.6;
    return flash;
  };

  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();
  /** Where the friends stand once the plane is still, next to Gary. */
  const ground: Place[] = Array.from({ length: SEATS }, () => ({
    at: [0, 0, 0],
    turn: 0,
    size: 0.83,
  }));
  /** From the face of a friend down to the shoes. */
  const TALL = 3.99 * 0.83;
  const line = (feet: number, spots: [x: number, z: number][], turn: number) =>
    ground.forEach((place, i) => {
      const [x, z] = spots[i];
      place.at = [x, feet + TALL, z];
      place.turn = turn;
    });

  /** Moves the sky, sea and clouds along with the point they are seen from. */
  const follow = (x: number, z: number) => {
    sky.position.set(x, 0, z);
    sea.position.x = x;
    sea.position.z = z;
    const wrap = (value: number, near: number) =>
      near +
      THREE.MathUtils.euclideanModulo(value - near + CLOUD_BOX / 2, CLOUD_BOX) -
      CLOUD_BOX / 2;
    spots.forEach((spot, i) => {
      const at = new THREE.Vector3(wrap(spot.x, x), spot.y, wrap(spot.z, z));
      matrix.compose(
        at,
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, spot.turn, 0)),
        new THREE.Vector3(spot.size, spot.size, spot.size),
      );
      clouds.setMatrixAt(i, matrix);
    });
    clouds.instanceMatrix.needsUpdate = true;
  };

  /** Points the outside camera the way the cockpit camera looks. */
  const seat = new THREE.Quaternion();
  const attitude = new THREE.Quaternion();
  const lookFromCockpit = (
    camera: THREE.PerspectiveCamera,
    inside: THREE.Camera,
    state: Plane,
  ) => {
    clock += 0.016;
    plane.visible = stage.visible = false;
    water.float(null);
    if (state.z < -900 && state.altitude > 90 && !mountain) callMountain();
    sun.castShadow = false;
    const height = Math.max(4, state.altitude * FEET);
    camera.position.set(state.x, height, state.z);
    attitude.setFromEuler(
      new THREE.Euler(-state.pitch * RAD, 0, state.roll * RAD, "XYZ"),
    );
    seat.setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      -(Math.PI + state.heading),
    );
    camera.quaternion.copy(seat).multiply(attitude).multiply(inside.quaternion);
    standRainbow(camera);
    sun.position.set(state.x - 60, height + 90, state.z + 40);
    sun.target.position.set(state.x, height, state.z);
    follow(state.x, state.z);
  };

  /** The small camera in the nose of the plane, which follows what is ahead. */
  const lookAhead = (
    camera: THREE.PerspectiveCamera,
    { x, z, altitude, roll }: Plane,
    spot: Hazard,
  ) => {
    camera.position.set(x, Math.max(4, altitude * FEET), z);
    const { wide } = HAZARDS[spot.kind];
    const middle = Math.max(0, ((spot.low + spot.high) / 2) * FEET);
    const away = Math.hypot(spot.x - x, z - spot.z);
    camera.lookAt(spot.x, middle, spot.z);
    camera.rotateZ(-roll * RAD * 0.6);
    // Zooms in on what is still far away
    const tall = Math.max(
      wide * (spot.kind === "flock" ? 0.3 : 0.8),
      (spot.high - spot.low) * FEET * 0.5,
    );
    const fov = (2 * Math.atan((tall * 1.7) / Math.max(1, away))) / RAD;
    camera.fov = THREE.MathUtils.clamp(fov, 9, 62);
    camera.updateProjectionMatrix();
  };

  /** `since` is seconds after touchdown. The plane slides, then Gary gets out. */
  const showArrival = (
    camera: THREE.PerspectiveCamera,
    state: Plane,
    {
      outcome,
      extras,
      gearDown,
      since,
      dt,
      mouth,
      withCow,
      friends,
    }: {
      outcome: Outcome;
      extras: Extra[];
      gearDown: boolean;
      since: number;
      dt: number;
      mouth: number | null;
      withCow: boolean;
      friends: number;
    },
  ) => {
    clock += dt;
    const setting = SETTINGS[outcome];
    const { base } = setting;
    const stuck = setting.on === "rock";
    const wet = setting.on === "sea";
    const roof = wet || setting.on === "air";
    encounters.clear();
    showEarth(outcome !== "space");
    if (outcome === "space") bulbs.visible = rainbow.visible = false;
    plane.visible = stage.visible = true;
    sun.castShadow = true;
    // The mountain does not let anybody slide
    const slide = stuck
      ? Math.min(1, since / HIT)
      : 1 - (1 - Math.min(1, since / 2.4)) ** 3;
    const after = stuck ? Math.max(0, since - HIT) : 0;
    const shiver = after ? Math.exp(-after * 2.6) * Math.sin(after * 34) : 0;
    const travel = (slide - 1) * 70;
    forward.set(Math.sin(state.heading), 0, -Math.cos(state.heading));
    right.set(Math.cos(state.heading), 0, Math.sin(state.heading));
    const stop = new THREE.Vector3(state.x, 0, state.z);
    const bounce =
      stuck || setting.on === "air"
        ? 0
        : Math.max(0, Math.sin(Math.min(1, since / 1.1) * Math.PI * 2)) *
          (1 - slide) *
          5;
    const rest = stuck
      ? STUCK
      : roof
        ? setting.rest + Math.sin(clock * 1.4) * 0.14
        : gearDown
          ? 3.1
          : 1.55;
    plane.position.copy(stop).addScaledVector(forward, travel);
    plane.position.y = base + rest + bounce;
    plane.rotation.set(
      stuck
        ? 0.05 + shiver * 0.07 + Math.sin(clock * 1.3) * 0.008
        : roof
          ? setting.nose +
            Math.sin(clock * 1.1) * (outcome === "peak" ? 0.075 : 0.025)
          : setting.nose,
      -state.heading,
      (roof ? 0.04 + Math.sin(clock * 0.9) * 0.03 : gearDown ? 0 : 0.09) -
        state.roll * RAD * (1 - slide),
      "YXZ",
    );
    // On the moon it has to stand on something
    wheels.visible = gearDown && outcome !== "space";
    for (const prop of props) prop.rotation.z += dt * 40 * (1 - slide);

    stage.position.copy(stop).setY(base);
    stage.rotation.y = -state.heading;
    // In here -z is the way the plane points and +x is its right side.
    airport.visible = grove.visible = flowers.visible = !roof && !stuck;
    // The shark needs the room, and has legs to show
    if (extras.includes("shark")) flowers.visible = false;
    if (stuck) {
      const { mountain: rock, broken } = mountain ?? callMountain();
      rock.visible = true;
      broken.visible = after > 0;
    } else if (mountain) mountain.mountain.visible = false;
    crumble(after);
    finale.show(outcome, extras, clock, Math.max(0, since - 1.6));
    airport.position.set(-88, 0, 14);
    airport.rotation.y = Math.PI / 2 - 0.45;
    grove.position.set(-32, 0, 0);
    grove.rotation.y = Math.PI / 2;
    hedge.visible = outcome === "grass";
    hedge.position.set(-0.5, 0.6, -8.4);
    flowers.position.set(2.5, 0, -12.5);
    water.float(wet ? stop : null, state.heading);

    gary.root.visible = since > 2.2;
    const pop = Math.min(1, Math.max(0, since - 2.2) / 0.35);
    gary.root.scale.setScalar(0.92 * (pop + Math.sin(pop * Math.PI) * 0.25));
    const deck = plane.position.y - base;
    if (roof) gary.root.position.set(1.4, 4.7 + deck - 0.35, 0.8);
    // On the roof of the plane, or next to it
    else if (stuck) gary.root.position.set(0.2, STUCK + 4.95, 2.4);
    else gary.root.position.set(10, 3.32, -2.5);
    gary.root.rotation.y = Math.PI / 2 + (stuck ? -0.45 : 0.5);
    if (roof) line(deck + 1.03, ON_THE_ROOF, gary.root.rotation.y);
    else if (stuck) line(STUCK + 1.63, ON_THE_LEDGE, gary.root.rotation.y);
    else line(0, ON_THE_GRASS, gary.root.rotation.y);
    gary.update(dt, {
      panic: 12,
      roll: Math.sin(clock * 5) * 0.2,
      pitch: 0,
      hands: "cheer",
      look: "ahead",
      talking: false,
      mouth,
      bank: 0,
      slap: null,
      helium: false,
    });

    const tall = camera.aspect < 0.9;
    const near =
      (tall ? (roof ? 1.8 : 1.5) : 1) * (friends ? (stuck ? 1.32 : 1.18) : 1);
    // Look at a stuck plane from behind, because its nose is in the rock
    const orbit = setting.orbit + Math.sin(clock * 0.12) * 0.09;
    // Steps back when there is more to see than a plane
    const crowd = setting.on === "land" && extras.length > 0;
    const wide = crowd ? 28.5 : setting.far;
    const far = wide * near;
    const eye = stop
      .clone()
      .addScaledVector(forward, -Math.sin(orbit) * far)
      .addScaledVector(right, Math.cos(orbit) * far);
    const [aside, up, back] = crowd ? [0, 3.4, -2.4] : setting.aim;
    const lift = stuck ? 5.2 : base + up - 2.9;
    camera.position.set(
      eye.x,
      5.4 + lift + (near - 1) * 9 + (wide - 23) * 0.16,
      eye.z,
    );
    const goal = stop
      .clone()
      .addScaledVector(right, aside)
      .addScaledVector(forward, -back);
    const aim =
      since < 2.4 ? plane.position.clone().lerp(goal, slide) : goal.clone();
    // Leave room for the ledge with the cow
    if (stuck) aim.addScaledVector(right, 4).addScaledVector(forward, 4);
    aim.y = 2.9 + lift + shiver * 0.35;
    if (tall && friends) {
      // A phone has room for the people or for the plane, not for both
      const all = [
        gary.root.position,
        ...ground.slice(0, friends).map(({ at }) => new THREE.Vector3(...at)),
      ];
      const middle = all
        .reduce((sum, at) => sum.add(at), new THREE.Vector3())
        .divideScalar(all.length);
      const group = stop
        .clone()
        .addScaledVector(right, middle.x)
        .addScaledVector(forward, -middle.z)
        .setY(base + middle.y - 1.4);
      const away = 19 + friends * 2.8;
      const close = group
        .clone()
        .addScaledVector(forward, -Math.sin(orbit) * away)
        .addScaledVector(right, Math.cos(orbit) * away)
        .setY(group.y + away * 0.2);
      const go = THREE.MathUtils.smoothstep(since, 2.1, 3.1);
      camera.position.lerp(close, go);
      aim.lerp(group, go);
    }
    camera.lookAt(aim);
    standRainbow(camera);
    saucer.visible = outcome === "space" || extras.includes("saucer");
    if (saucer.visible) {
      // Hovers over the plane, and everybody inside waves
      const beside = outcome === "space" ? [-7, 9.5, -5] : [-6, 8.6, -4];
      saucer.scale.setScalar(outcome === "space" ? 1.7 : 1.5);
      saucer.position
        .copy(stop)
        .addScaledVector(right, beside[0])
        .addScaledVector(forward, -beside[2])
        .setY(base + beside[1] + Math.sin(clock * 1.6) * 0.35);
      saucer.rotation.set(
        Math.sin(clock * 1.2) * 0.08,
        HALF - state.heading - 0.5,
        Math.sin(clock * 1.7) * 0.08,
      );
      lampsOfSaucer.emissiveIntensity = 0.6 + Math.sin(clock * 10) * 0.6;
      crew.forEach((alien, i) => {
        alien.rotation.z = Math.sin(clock * 5 + i * 2) * 0.18;
      });
    }
    // The cow comes to look at what landed on its runway
    const grazing = (withCow || stuck) && !roof;
    if (grazing) {
      const { root, live } = cow ?? callCow();
      live(clock);
      // On the mountain it stands on the ledge and looks down
      if (stuck) root.position.set(6.4, STUCK + 1.95, -8.6);
      // Friends stand where it would like to stand
      else if (friends) root.position.set(4.1, 0, -9.4);
      else root.position.set(8.6, 0, -5.2);
      root.rotation.y = stuck ? 0.5 : 1.75;
    }
    if (cow) cow.root.visible = grazing;
    sun.position
      .copy(stop)
      .setY(base)
      .add(
        new THREE.Vector3(38, 62, 30).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          -state.heading,
        ),
      );
    sun.target.position.copy(stop).setY(base);
    follow(stop.x, stop.z);
  };

  return {
    scene,
    /** Moves with the plane that has landed. */
    stage,
    ground,
    lookFromCockpit,
    lookAhead,
    fly(...flight: Parameters<typeof encounters.fly>) {
      showEarth(true);
      encounters.fly(...flight);
    },
    chase: encounters.chase,
    showArrival,
    wear,
    rainOn,
    strike,
    visit,
  };
}
