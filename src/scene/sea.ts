import * as THREE from "three";
import type { Sky } from "./skies.ts";

const FAR = 20000;

/** A round net: small steps in the middle, where the waves really move. */
function net() {
  const radii = [0];
  while (radii[radii.length - 1] < 70) radii.push(radii.length * 1.1);
  while (radii[radii.length - 1] < FAR)
    radii.push(Math.min(FAR, radii[radii.length - 1] * 1.22));
  const around = 144;
  const spots: number[] = [];
  const faces: number[] = [];
  radii.forEach((r, i) => {
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2;
      spots.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (!i) continue;
      const k = (j + 1) % around;
      const [a0, b0] = [(i - 1) * around + j, (i - 1) * around + k];
      const [a1, b1] = [i * around + j, i * around + k];
      faces.push(a0, b1, a1, a0, b0, b1);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  geometry.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      spots.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  geometry.setIndex(faces);
  return geometry;
}

const SHARED = /* glsl */ `
uniform float uTime;
uniform float uSwell;
varying vec2 vSea;

float swell(vec2 p) {
  p += 1.3 * vec2(sin(p.y * 0.21 + uTime * 0.3), sin(p.x * 0.17 - uTime * 0.2));
  return 0.42 * sin(p.x * 0.36 + p.y * 0.2 + uTime * 1.1)
    + 0.3 * sin(p.x * -0.27 + p.y * 0.55 + uTime * 1.35)
    + 0.2 * sin(p.x * 0.9 + p.y * -0.5 + uTime * 1.8);
}
`;

const PAINT = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uLight;
uniform vec3 uFoam;
uniform vec3 uHorizon;
uniform float uRain;
/** Where the plane floats: x, z, and the sine and cosine of its heading. */
uniform vec4 uFloat;
uniform float uAfloat;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
/** Metres of water in one pixel, set once for each pixel. */
float grain;
/** A soft edge. w is half of its width. */
float edge(float at, float value, float w) {
  return smoothstep(at - w, at + w, value);
}
/** Long crests of one size. x is the light water, y the foam on top of it. */
vec2 crests(vec2 p, float size, float speed) {
  float fine = grain / size;
  if (fine > 0.45) return vec2(0.0);
  vec2 q = p / size;
  float t = uTime * speed;
  q += 0.45 * vec2(noise(q * 0.8 + t * 0.2), noise(q * 0.8 + 31.0));
  vec2 long_ = vec2(q.x * 0.42 + q.y * 0.1, q.y * 1.25 - q.x * 0.12 - t);
  float a = noise(long_) * 0.68 + noise(long_ * 2.1 + vec2(t * 0.3, 7.0)) * 0.32;
  // Too small to see from here
  float seen = 1.0 - smoothstep(0.1, 0.45, fine);
  return vec2(edge(0.55, a, 0.012 + fine * 0.6), edge(0.77, a, 0.006 + fine * 0.6)) * seen;
}
/** Rings where the rain comes down. */
float rings(vec2 p) {
  if (grain > 0.12) return 0.0;
  float all = 0.0;
  for (int k = 0; k < 2; k++) {
    vec2 q = p / 1.5 + float(k) * 17.3;
    vec2 cell = floor(q);
    float when = uTime * 1.1 + hash(cell + 3.0) * 9.0;
    float t = fract(when);
    vec2 at = 0.3 + 0.4 * vec2(hash(cell + floor(when)), hash(cell - floor(when) + 9.0));
    float d = length(q - cell - at);
    float w = max(grain * 1.2, 0.018);
    all += (1.0 - smoothstep(w * 0.5, w * 1.5, abs(d - t * 0.3))) * (1.0 - t);
  }
  return all * (1.0 - smoothstep(0.03, 0.12, grain));
}
/** Foam around the body of the plane, and rings that swim away from it. */
float wash(vec2 p) {
  if (distance(p, uFloat.xy) > 20.0) return 0.0;
  float rough = noise(p * 1.1 + uTime * 0.25) + 0.5 * noise(p * 2.7 - uTime * 0.3);
  p -= uFloat.xy;
  p = vec2(p.x * uFloat.w + p.y * uFloat.z, p.y * uFloat.w - p.x * uFloat.z);
  vec2 q = p;
  q.y -= clamp(q.y, -5.6, 5.2);
  // The wings lie on the water too
  float wing = max(abs(p.x) - 8.2, abs(p.y + 1.6) - 1.5 + abs(p.x) * 0.09) + 0.9;
  float d = min(length(q) - 1.1, wing) + (rough - 0.75) * 0.9;
  float foam = 1.0 - edge(0.62, d, 0.03);
  for (int k = 0; k < 3; k++) {
    float t = fract(uTime * 0.13 + float(k) / 3.0);
    float line = abs(d - 0.7 - t * 8.0) + t * 0.12;
    float gaps = edge(0.62 + t * 0.35, rough, 0.04);
    foam = max(foam, (1.0 - edge(0.17, line, 0.02)) * gaps * (1.0 - t * t));
  }
  return foam;
}
`;

/** The sea: painted in flat shapes that move, with real waves close by. */
export function buildSea() {
  const uniforms = {
    uTime: { value: 0 },
    uSwell: { value: 0 },
    uDeep: { value: new THREE.Color("#1f86bd") },
    uLight: { value: new THREE.Color("#45abd0") },
    uFoam: { value: new THREE.Color("#eefaff") },
    uHorizon: { value: new THREE.Color("#cfeaf5") },
    uRain: { value: 0 },
    uFloat: { value: new THREE.Vector4(0, 0, 0, 1) },
    uAfloat: { value: 0 },
  };
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${SHARED}`)
      .replace(
        "#include <begin_vertex>",
        /* glsl */ `#include <begin_vertex>
        vSea = (modelMatrix * vec4(position, 1.0)).xz;
        transformed.y += uSwell * swell(vSea) * (1.0 - smoothstep(45.0, 70.0, length(position.xz)));`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${SHARED}\n${PAINT}`)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `
        float far = distance(cameraPosition, vec3(vSea.x, -1.5, vSea.y));
        grain = 0.0016 * far * sqrt(max(1.0, far / max(1.0, cameraPosition.y + 1.5)));
        vec2 near = crests(vSea, 3.4, 0.55);
        vec2 middle = crests(vSea + 400.0, 26.0, 0.16);
        vec2 wide = crests(vSea - 900.0, 170.0, 0.04);
        float light = max(near.x * 0.8, max(middle.x * 0.6, wide.x * 0.45));
        float foam = max(near.y, max(middle.y * 0.8 * smoothstep(0.3, 1.3, grain), wide.y * 0.4 * smoothstep(0.5, 2.0, grain)));
        if (uRain > 0.01) foam = max(foam, rings(vSea) * uRain * 0.6);
        if (uAfloat > 0.5) foam = max(foam, wash(vSea));
        diffuseColor.rgb *= mix(mix(uDeep, uLight, light), uFoam, foam);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        // Foam is still white when there is little light
        "totalEmissiveRadiance += foam * uHorizon * 0.42;",
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `
        {
          float here = swell(vSea);
          vec2 slope = vec2(swell(vSea + vec2(0.3, 0.0)) - here, swell(vSea + vec2(0.0, 0.3)) - here) / 0.3;
          slope *= 0.55 * (1.0 - smoothstep(0.2, 1.2, grain));
          normal = normalize((viewMatrix * vec4(normalize(vec3(-slope.x, 1.0, -slope.y)), 0.0)).xyz);
        }`,
      )
      .replace(
        "#include <opaque_fragment>",
        /* glsl */ `
        // Water that is looked at from the side shows the sky
        float across = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
        outgoingLight = mix(outgoingLight, uHorizon, 0.5 * pow(across, 4.0) * (1.0 - foam * 0.7));
        #include <opaque_fragment>`,
      );
  };
  const sea = new THREE.Mesh(net(), material);
  sea.position.y = -1.5;
  sea.receiveShadow = true;
  sea.frustumCulled = false;
  return {
    sea,
    tint: material.color,
    update(look: Sky, dt: number) {
      uniforms.uTime.value += dt;
      uniforms.uHorizon.value.copy(look.horizon);
      uniforms.uRain.value = look.rain;
    },
    /** The plane swims here. Without a place there is no plane in the water. */
    float(at: THREE.Vector3 | null, heading = 0) {
      uniforms.uAfloat.value = at ? 1 : 0;
      uniforms.uSwell.value = at ? 0.4 : 0;
      if (at)
        uniforms.uFloat.value.set(
          at.x,
          at.z,
          Math.sin(heading),
          Math.cos(heading),
        );
    },
  };
}
