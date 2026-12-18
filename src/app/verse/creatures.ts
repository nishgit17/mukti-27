import * as T from "three";
import type { Surfaces } from "./planet";
import type { Fight } from "./arena";
export function creatures(mat: Surfaces) {
  const assets = new Map<string, T.BufferGeometry>(),
    pending = new Map<T.Mesh, string>();
  let disposed = false;
  const empty = new T.BufferGeometry();
  const skin = new T.MeshStandardMaterial({
    normalMap: mat.rock.normalMap,
    roughnessMap: mat.alloy.roughnessMap,
    normalScale: new T.Vector2(0.38, 0.38),
    roughness: 0.54,
    metalness: 0.16,
    vertexColors: true,
    envMap: mat.hdr,
  });
  void import("three/examples/jsm/loaders/GLTFLoader.js")
    .then(async ({ GLTFLoader }) => {
      const { scene } = await new GLTFLoader().loadAsync("/verse/abyss.glb");
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.material.dispose();
          if (disposed) m.geometry.dispose();
          else assets.set(m.name, m.geometry);
        }
      });
      pending.forEach(
        (name, mesh) => (mesh.geometry = assets.get(name) ?? empty),
      );
      pending.clear();
    })
    .catch(console.error);
  function part(
    parent: T.Object3D,
    name: string,
    x = 0,
    y = 0,
    z = 0,
    material = skin,
  ) {
    const mesh = new T.Mesh(assets.get(name) ?? empty, material);
    if (mesh.geometry === empty) pending.set(mesh, name);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function guardian(body: T.Group) {
    const head = new T.Group();
    body.add(head);
    head.position.set(0, 7.78, 1.19);
    const torso = part(body, "Ribcage"),
      skull = part(head, "Skull"),
      jaw = part(head, "Jaw");
    const antlers = part(head, "Antlers"),
      frill = part(head, "Frill");
    const arms = [-1, 1].map((s) => {
      const arm = part(body, "Humerus", s * 1.77, 5.87, 0);
      arm.scale.x = s;
      const claw = part(arm, "Talons", 2.89, -1.15, -0.67);
      // The Choir opens two smaller throats as its wings unfold.
      const throat = new T.Group();
      body.add(throat);
      throat.position.set(s * 2.1, 6.45, 0.7);
      throat.scale.setScalar(0.67);
      part(throat, "Skull");
      const mandible = part(throat, "Jaw");
      const wings = [0, 1, 2].map((k) => {
        const wing = part(body, "Wing", s * 1.2, 5.9 - k * 0.48, -1.15);
        wing.scale.set(s * (4.4 - k * 0.44), 3.8, 3.95);
        return wing;
      });
      return { arm, claw, s, throat, mandible, wings };
    });
    const feet = Array.from({ length: 8 }, (_, i) => {
      const foot = part(body, "Tarsus", i % 2 ? 1 : -1, 2.54, -0.87);
      foot.scale.x = i % 2 ? 1 : -1;
      return foot;
    });
    let cycle = 0,
      last = 0;
    return (
      f: Fight,
      t: number,
      wind: number,
      impact: number,
      death: number,
    ) => {
      const type = f.guardian ?? 2;
      antlers.visible = type !== 1;
      frill.visible = type !== 0;
      torso.scale.x = type === 0 ? 0.81 : type === 1 ? 1.25 : 1;
      head.scale.setScalar(type === 1 ? 1.23 : 1);
      skin.color.set([0xb5dfff, 0xffc592, 0xefe0dc][type]);
      skin.emissive.set(f.flash ? 0x41120c : f.enrage ? 0x290406 : 0);
      const pace = f.mode === "Pursuing" ? 9 : f.mode === "Charging" ? 14 : 4;
      cycle += Math.min(0.1, Math.max(0, t - last)) * pace;
      last = t;
      const stride = Math.sin(cycle);
      head.rotation.set(
        -wind * 0.25 + 0.09 * Math.sin(t * 1.2) + impact * 0.32,
        0.17 * Math.sin(t * 1.4),
        0.1 * Math.cos(t * 0.74),
      );
      const gape =
        0.1 +
        0.075 * Math.sin(t * 2.4) +
        wind * 0.47 +
        impact * 0.13 +
        (f.enrage ? 0.41 : 0);
      jaw.rotation.x = gape;
      skull.rotation.x = -gape * 0.32;
      jaw.position.y = -gape * 0.33;
      frill.rotation.z = 0.09 * Math.sin(t) + wind * 0.31;
      arms.forEach(({ arm, claw, s, throat, mandible, wings }) => {
        arm.visible = type !== 1;
        throat.visible = type === 1;
        throat.rotation.set(
          0.22 * Math.sin(t * 2 + s) - wind * 0.43,
          s * (0.37 + 0.16 * stride),
          s * -0.5,
        );
        mandible.rotation.x = 0.22 + wind * 0.5 + 0.25 * Math.cos(t * 3 + s);
        wings.forEach((wing, k) => {
          wing.visible = type === 1;
          if (wing.visible)
            wing.rotation.set(
              -0.46 + 0.14 * Math.sin(t * 2 - k),
              s * 0.23,
              s *
                (0.42 -
                  0.32 * k +
                  0.15 * Math.sin(t * 3 - 0.35 * k) +
                  wind * 0.41 -
                  impact * 0.31 +
                  death),
            );
        });
        arm.rotation.set(
          -0.11 - wind * (f.attack === 1 ? 1.55 : 1.07) + impact * 0.42,
          s * (0.12 * stride + wind * 0.3),
          s * (0.08 + 0.12 * stride + wind * 0.43 + death),
        );
        claw.rotation.x = -0.18 - 0.47 * wind + 0.14 * Math.cos(t * 3 + s);
        claw.rotation.y = s * 0.21 * wind;
        arm.scale.y = type === 0 ? 1.18 : 1;
      });
      feet.forEach((foot, i) => {
        const s = i % 2 ? 1 : -1,
          k = i >> 1,
          phase = cycle + k * 1.55 + s * 1.57;
        foot.scale.set(
          s * (type === 0 ? 1.42 : type === 1 ? 0.58 : 1),
          type === 1 ? 0.8 : 1,
          1,
        );
        foot.rotation.y = s * (-0.75 + k * 0.63 + 0.16 * Math.cos(phase));
        foot.rotation.z =
          s *
          (Math.max(0, Math.sin(phase)) * 0.17 +
            0.26 * wind +
            (type === 1 ? -0.48 : 0));
      });
    };
  }
  return {
    part,
    skin,
    guardian,
    dispose() {
      disposed = true;
      pending.clear();
      assets.forEach((g) => g.dispose());
      skin.dispose();
      empty.dispose();
    },
  };
}
export type Creatures = ReturnType<typeof creatures>;
