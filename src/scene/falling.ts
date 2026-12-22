import * as THREE from "three";
import type { Sky } from "./skies.ts";

const BOX = 30;

const VERTEX = /* glsl */ `
attribute vec3 spot;
attribute vec2 luck;
uniform vec3 uMoved;
uniform vec3 uAxis;
uniform float uTime;
varying vec2 vAt;
varying float vShow;
varying float vKind;

void main() {
  vec3 away = mod(spot * ${BOX}.0 + uMoved, ${BOX}.0) - ${BOX / 2}.0;
  float far = length(away);
  // Nothing pops up at the edge, or hangs right in front of the camera
  vShow = smoothstep(2.5, 5.5, far) * (1.0 - smoothstep(10.5, 14.5, far));
  vAt = position.xy;
  vKind = luck.y;
  vec3 at = cameraPosition + away;
#ifdef SNOW
  at += 0.35 * vec3(sin(uTime * 1.1 + luck.x * 40.0), 0.0, cos(uTime * 0.9 + luck.y * 40.0));
  float turn = luck.x * 6.3 + uTime * (luck.y - 0.5) * 1.6;
  vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * position.xy;
  float size = luck.y > 0.72 ? 0.12 : 0.035 + luck.x * 0.045;
  vec4 view = viewMatrix * vec4(at, 1.0);
  view.xy += q * size;
#else
  vec3 side = normalize(cross(uAxis, away) + vec3(1e-4, 0.0, 0.0));
  at += side * position.x * (0.016 + luck.x * 0.012)
    - uAxis * position.y * (0.24 + luck.y * 0.22);
  vec4 view = viewMatrix * vec4(at, 1.0);
#endif
  gl_Position = projectionMatrix * view;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uTint;
uniform float uClear;
varying vec2 vAt;
varying float vShow;
varying float vKind;

void main() {
  float shape;
#ifdef SNOW
  float r = length(vAt);
  if (vKind > 0.72) {
    // Six arms with two small twigs each
    float a = atan(vAt.y, vAt.x);
    a = abs(mod(a, 1.0472) - 0.5236);
    vec2 p = r * vec2(cos(a), sin(a));
    float d = p.y + step(0.86, p.x);
    vec2 twig = p - vec2(0.42, 0.0);
    float s = clamp(dot(twig, vec2(0.62, 0.78)), 0.0, 0.34);
    d = min(d, length(twig - s * vec2(0.62, 0.78)));
    float w = max(fwidth(r), 0.02);
    shape = 1.0 - smoothstep(0.085 - w, 0.085 + w, d);
  } else shape = 1.0 - smoothstep(0.55, 1.0, r);
#else
  // Round in front (y = -1), and thinner and lighter to the back
  float back = (vAt.y + 1.0) * 0.5;
  float wide = back < 0.09 ? sqrt(max(0.0, 1.0 - pow(1.0 - back / 0.09, 2.0))) : 1.0 - pow((back - 0.09) / 0.91, 1.4);
  float w = max(fwidth(vAt.x), 0.15);
  shape = (1.0 - smoothstep(wide - w, wide + w * 0.4, abs(vAt.x))) * mix(1.0, 0.12, back);
#endif
  gl_FragColor = vec4(uTint, shape * vShow * uClear);
  if (gl_FragColor.a < 0.004) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/** Rain or snow, in a box that travels with the camera. */
function shower(random: () => number, most: number, snow: boolean) {
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
      3,
    ),
  );
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  const fill = (size: number) =>
    new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: most * size }, random),
      size,
    );
  geometry.setAttribute("spot", fill(3));
  geometry.setAttribute("luck", fill(2));
  const uniforms = {
    uMoved: { value: new THREE.Vector3() },
    uAxis: { value: new THREE.Vector3(0, -1, 0) },
    uTime: { value: 0 },
    uTint: { value: new THREE.Color() },
    uClear: { value: snow ? 0.95 : 0.75 },
  };
  const drops = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms,
      defines: snow ? { SNOW: 1 } : {},
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  drops.frustumCulled = false;
  drops.visible = false;
  const speed = new THREE.Vector3();
  const white = new THREE.Color("#ffffff");
  return {
    drops,
    /** `wind` is how fast the air goes past, in metres a second. */
    update(wind: THREE.Vector3, dt: number, share: number, look: Sky) {
      drops.visible = share > 0.02;
      if (!drops.visible) return;
      geometry.instanceCount = Math.round(most * share);
      speed.copy(wind);
      speed.y -= snow ? 2.6 : 22;
      const { uMoved, uAxis, uTime, uTint } = uniforms;
      const moved = uMoved.value.addScaledVector(speed, dt);
      for (const axis of ["x", "y", "z"] as const) moved[axis] %= BOX;
      uAxis.value.copy(speed).normalize();
      uTime.value += dt;
      // As bright as the air around it
      uTint.value
        .copy(look.horizon)
        .lerp(white, snow ? 0.75 : 0.45)
        .multiplyScalar(0.5 + 0.5 * Math.min(1, look.sky));
    },
  };
}

export function buildShowers(random: () => number) {
  const rain = shower(random, 2600, false);
  const snow = shower(random, 1700, true);
  return {
    parts: [rain.drops, snow.drops],
    update(wind: THREE.Vector3, dt: number, look: Sky) {
      // Together they share the air
      const crowd = 1 - 0.45 * Math.min(look.rain, look.snow);
      rain.update(wind, dt, look.rain * crowd, look);
      snow.update(wind, dt, look.snow * crowd, look);
    },
  };
}
