import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { FACES, HAIRS, HATS, type Look } from "../game/looks.ts";
import { buildFriend } from "./friends.ts";

export type Thumbs = Record<"hair" | "hat" | "face", Record<string, string>>;
const SIZE = 160;
/** Nothing on, so that only the thing itself stands out. */
const BARE: Look = {
  skin: "peach",
  hair: "none",
  dye: "brown",
  hat: "none",
  face: "none",
  top: "blue",
};

/** Takes a small picture of everything in the wardrobe. */
export function takeThumbs(): Thumbs {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(SIZE, SIZE, false);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const generator = new THREE.PMREMGenerator(renderer);
  const light = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = light;
  scene.environmentIntensity = 0.6;
  const sun = new THREE.DirectionalLight("#ffffff", 2.2);
  sun.position.set(-2, 3, 5);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 20);

  const shoot = (look: Look, high: number, far: number) => {
    const friend = buildFriend(look);
    friend.root.rotation.y = 0.35;
    friend.update(1, 0, 0, false);
    scene.add(friend.root);
    camera.position.set(0, high, far);
    camera.lookAt(0, high, 0);
    renderer.render(scene, camera);
    friend.drop();
    return renderer.domElement.toDataURL("image/webp", 0.9);
  };
  const all = <K extends string>(
    names: Record<K, string>,
    wear: (name: K) => Partial<Look>,
    high: number,
    far: number,
  ) =>
    Object.fromEntries(
      (Object.keys(names) as K[]).map((name) => [
        name,
        shoot({ ...BARE, ...wear(name) }, high, far),
      ]),
    );
  const thumbs = {
    hair: all(HAIRS, (hair) => ({ hair }), 0.17, 4.6),
    hat: all(HATS, (hat) => ({ hat, hair: "short" }), 0.36, 5),
    face: all(FACES, (face) => ({ face, hair: "short" }), 0.12, 4),
  };
  light.dispose();
  generator.dispose();
  renderer.dispose();
  renderer.forceContextLoss();
  return thumbs;
}
