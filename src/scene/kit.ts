import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Vec = [number, number, number];

export const COLORS = {
  paper: "#ffffff",
  ink: "#23298c",
  hot: "#ff5a9d",
  sun: "#ffd23f",
  // The cockpit: bubblegum walls, blue chairs, a mint dashboard
  wall: "#ff9cc6",
  wallDark: "#f0699f",
  trim: "#ffffff",
  seat: "#2f86f6",
  seam: "#bfe0ff",
  door: "#5fd6c4",
  doorDark: "#2fae9f",
  dash: "#19a79b",
  dashEdge: "#0d7f7a",
  dashLight: "#63dccd",
  navy: "#2b3590",
  skin: "#f3a883",
  skinPilot: "#e3a077",
  nose: "#ee8f78",
  hair: "#d9672a",
  shirt: "#f8bd2f",
  pillow: "#8a5cf0",
  dark: "#2a2d4a",
  green: "#8ddb3c",
};

/** Soft toy plastic. The shiny coat costs a second light pass, so ask for it. */
export const vinyl = (
  color: string,
  options: THREE.MeshPhysicalMaterialParameters = {},
) =>
  options.clearcoat
    ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, ...options })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...options });

export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  at: Vec = [0, 0, 0],
  turn: Vec = [0, 0, 0],
  scale: Vec | number = 1,
) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...at);
  result.rotation.set(...turn);
  if (typeof scale === "number") result.scale.setScalar(scale);
  else result.scale.set(...scale);
  result.castShadow = true;
  result.receiveShadow = true;
  return result;
}

export const ball = (radius: number, detail = 28) =>
  new THREE.SphereGeometry(radius, detail, Math.round(detail * 0.7));
export const pill = (radius: number, length: number, detail = 16) =>
  new THREE.CapsuleGeometry(radius, length, 8, detail);
export const box = (x: number, y: number, z: number, radius = 0.05) =>
  new RoundedBoxGeometry(x, y, z, 4, Math.min(radius, x / 2, y / 2, z / 2));
export const tube = (points: Vec[], radius: number, closed = false) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
      "centripetal",
    ),
    Math.max(24, points.length * 10),
    radius,
    14,
    closed,
  );

/** Moves a geometry and paints it, so that many parts can share one mesh. */
export function part(
  geometry: THREE.BufferGeometry,
  color: string,
  at: Vec = [0, 0, 0],
  turn: Vec = [0, 0, 0],
  scale: Vec = [1, 1, 1],
) {
  const piece = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  piece.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...scale),
    ),
  );
  const { r, g, b } = new THREE.Color(color);
  const count = piece.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) colors.set([r, g, b], i * 3);
  piece.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  piece.deleteAttribute("uv");
  return piece;
}
export const join = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts);
export const painted = (options: THREE.MeshPhysicalMaterialParameters = {}) =>
  vinyl("#ffffff", { vertexColors: true, ...options });

export function canvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  /** Draws again when the font of the game is there. */
  text = false,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  if (text)
    void document.fonts.load("700 40px 'Fredoka Variable'").then(() => {
      draw(canvas.getContext("2d")!);
      texture.needsUpdate = true;
    });
  return texture;
}

/** The same picture every time the page loads. */
export function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

export const damp = THREE.MathUtils.damp;

export function dispose(root: THREE.Object3D) {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    (object.geometry as THREE.BufferGeometry).dispose();
    const materials = [object.material].flat() as THREE.Material[];
    for (const material of materials) {
      if (material instanceof THREE.MeshStandardMaterial)
        material.map?.dispose();
      material.dispose();
    }
  });
}
