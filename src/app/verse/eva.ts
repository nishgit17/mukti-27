import * as T from "three";
import type { Surfaces } from "./planet";

// NASA / LaRC / Advanced Concepts Lab, Z-2. See VERSE.md for adaptation notes.
export async function eva(mat: Surfaces) {
  const { GLTFLoader } =
    await import("three/examples/jsm/loaders/GLTFLoader.js");
  const { scene } = await new GLTFLoader().loadAsync("/verse/expedition.glb");
  const bones = (name: string) => scene.getObjectByName(name)!;
  const limbs = ["R", "L"].map((prefix) =>
    ["Hip", "Knee", "Foot", "Arm", "Elbow"].map((k) => bones(prefix + k)),
  );
  const spine = bones("Spine"),
    head = bones("Helmet");
  const resources = new Set<T.Skeleton>();
  let textile!: T.MeshStandardMaterial;
  scene.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    resources.add(o.skeleton);
    const surface = o.material as T.MeshStandardMaterial;
    if (surface.name === "Gold") {
      surface.envMap = mat.hdr;
      surface.envMapIntensity = 4.2;
    } else {
      textile = surface;
      surface.normalMap = mat.cloth.normalMap;
      surface.normalScale.set(0.15, 0.15);
    }
  });
  scene.rotation.y = Math.PI;
  scene.scale.set(1.18, 1.09, 1.19);
  scene.position.y = 0.011;
  const hand = new T.Object3D();
  hand.position.set(0.044, -0.194, 0.338);
  limbs[0][4].add(hand);
  let previous = 0,
    aim = 0;
  function pose(
    index: number,
    stride: number,
    air: number,
    armed: boolean,
    recoil: number,
    slash: number,
    land: number,
    t: number,
    run: boolean,
    vy: number,
    roll: number,
    mantle: number,
    phase: number,
    weight: number,
    pitch: number,
  ) {
    const dt = Math.min(0.1, Math.max(0, t - previous));
    previous = t;
    aim += ((armed ? 1 : 0) - aim) * (1 - Math.exp(-dt * 14));
    textile.color.set([0xe5e3e0, 0x7adcca, 0xf7b554][index] ?? 0xe5e3e0);
    const sink = land * 0.014 + (roll ? 0.12 : 0);
    spine.position.y = 0.94 - sink + 0.004 * Math.sin(t * 2.1);
    spine.rotation.y = stride * 0.072 * (1 - aim);
    head.rotation.set(
      -0.06 * aim + 0.04 * air - pitch * 0.58,
      -spine.rotation.y * 0.8,
      0.018 * Math.sin(t * 2.2),
    );
    for (let n = 0; n < 2; n++) {
      const [hip, knee, foot, arm, elbow] = limbs[n],
        s = n ? 1 : -1;
      const step = s * stride;
      const lift = Math.max(0, -s * Math.cos(phase)) * weight;
      const bend = T.MathUtils.lerp(
        0.035 + Math.min(1, lift) * (run ? 1.04 : 0.72) + sink * 3,
        0.86 + s * 0.36,
        air,
      );
      hip.rotation.x = T.MathUtils.lerp(
        step * (run ? 0.69 : 0.47) - bend * 0.46,
        -0.55 - s * 0.36 - (vy > 0 ? 0.19 : 0),
        air,
      );
      hip.rotation.z = -s * (0.05 + 0.035 * Math.abs(stride));
      knee.rotation.x = bend;
      foot.rotation.x = -(hip.rotation.x + bend) * 0.78 + 0.18 * air;
      const swing = 0.54 - step * 0.49 + 0.23 * air - mantle * 0.105;
      arm.rotation.set(
        T.MathUtils.lerp(
          swing,
          n
            ? 0.16
            : -0.56 - pitch + 0.12 * recoil - 0.84 * Math.sin(slash * 0.22),
          aim,
        ),
        -s * aim * (n ? 0.59 : 0.03),
        s * 0.098,
      );
      elbow.rotation.x =
        0.23 - 0.32 * Math.abs(stride) - 0.38 * aim - 0.21 * air;
    }
  }
  return {
    scene,
    pose,
    hand,
    dispose() {
      resources.forEach((s) => s.dispose());
      scene.traverse((o) => {
        if (o instanceof T.SkinnedMesh) {
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
