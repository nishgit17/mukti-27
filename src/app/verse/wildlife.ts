import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Surfaces } from "./planet";
import type { Hive } from "./colony";

function tendril(path: number[][], base: number) {
  const curve = new T.CatmullRomCurve3(
    path.map(([x, y, z]) => new T.Vector3(x, y, z)),
  );
  const geo = new T.TubeGeometry(curve, 12, base, 6, false),
    pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = Math.floor(i / 7) / 12,
      c = curve.getPointAt(f);
    pos.setXYZ(
      i,
      c.x + (pos.getX(i) - c.x) * (1 - f),
      c.y + (pos.getY(i) - c.y) * (1 - f),
      c.z + (pos.getZ(i) - c.z) * (1 - f),
    );
  }
  geo.computeVertexNormals();
  return geo;
}
export function fronds(parent: T.Group, mat: Surfaces, glow: T.Texture) {
  const stems: T.BufferGeometry[] = [],
    tips: T.BufferGeometry[] = [];
  for (let j = 0; j < 14; j++) {
    const a = j * 2.4,
      x = Math.cos(a),
      z = Math.sin(a),
      h = 1.2 + (j % 5) * 0.63;
    stems.push(
      tendril(
        [
          [0, 0, 0],
          [x * 0.6, h * 0.52, z * 0.6],
          [x * 0.88, h, z * 0.88],
          [x * 1.4, h - 0.18, z * 1.4],
        ],
        0.067,
      ),
    );
    tips.push(
      tendril(
        [
          [x * 0.83, h - 0.05, z * 0.83],
          [x * 1.15, h, z * 1.15],
          [x * 1.6, h - 0.38, z * 1.6],
        ],
        0.056,
      ),
    );
  }
  const root = new T.Group();
  parent.add(root);
  root.add(
    new T.Mesh(mergeGeometries(stems), mat.stone),
    new T.Mesh(
      mergeGeometries(tips),
      new T.MeshBasicMaterial({ color: 0x64ecff }),
    ),
  );
  const luminous = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0x20bfff,
      opacity: 0.46,
    }),
  );
  luminous.scale.set(4.5, 5, 1);
  luminous.position.y = 2.72;
  root.add(luminous);
  return root;
}
export function nest(parent: T.Group, mat: Surfaces) {
  const hub = new T.Group();
  parent.add(hub);
  hub.position.z = -109;
  const petals: T.BufferGeometry[] = [];
  for (let j = 0; j < 24; j++) {
    const a = j * 2.4,
      x = Math.cos(a),
      z = Math.sin(a),
      r = 1 + (j % 3);
    petals.push(
      tendril(
        [
          [x * r * 2, 0.01, z * r * 2],
          [x * r, 0.44, z * r],
          [x * 1.3, 1.8, z * 1.3],
          [x * r, 2.3 + r * 0.85, z * r],
        ],
        0.45,
      ),
    );
  }
  const crown = new T.Mesh(mergeGeometries(petals), mat.stone);
  crown.castShadow = true;
  const heart = new T.Mesh(
    new T.SphereGeometry(1.5, 24, 16),
    new T.MeshStandardMaterial({
      color: 0xe12c19,
      emissive: 0xff3211,
      emissiveIntensity: 0.84,
      normalMap: mat.rock.normalMap,
    }),
  );
  heart.position.y = 2.16;
  hub.add(crown, heart);
  return { hub, heart };
}
export function wildlife(scene: T.Scene, mat: Surfaces) {
  const g = new T.Group();
  scene.add(g);
  const limbs: T.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      const z = j * 0.36 - 0.65;
      limbs.push(
        tendril(
          [
            [0, 0, z],
            [s * 0.62, 0.28, z],
            [s * 0.98, -0.06, z + 0.25],
            [s * 1.18, -0.64, z + 0.32],
          ],
          0.175,
        ),
      );
    }
    limbs.push(
      tendril(
        [
          [s * 0.2, 0, 0.6],
          [s * 0.4, -0.1, 0.95],
          [s * 0.14, -0.36, 1.32],
        ],
        0.15,
      ),
    );
  }
  const carapace = mergeGeometries([
    ...limbs,
    ...Array.from({ length: 6 }, (_, i) =>
      new T.SphereGeometry(0.55 - i * 0.038, 12, 9)
        .scale(1, 0.85, 0.66)
        .translate(0, 0.07, 0.44 - i * 0.24),
    ),
  ]);
  const wing = tendril(
    [
      [0, 0, 0],
      [0.8, 0.4, -0.17],
      [1.7, 0.7, -0.62],
      [2.1, 1, -1.3],
    ],
    0.46,
  );
  const plates = mergeGeometries(
    Array.from({ length: 5 }, (_, j) =>
      new T.SphereGeometry(0.67 - j * 0.06, 14, 9, 0, 2 * Math.PI, 0, 1.37)
        .scale(1, 0.8, 0.59)
        .translate(0, 0.18, 0.33 - j * 0.235),
    ),
  );
  const horns = mergeGeometries(
    [-1, 1].flatMap((s) =>
      Array.from({ length: 4 }, (_, j) =>
        tendril(
          [
            [0.29 * s, 0.2, 0.51 - 0.23 * j],
            [0.45 * s, 0.5, 0.4 - 0.24 * j],
            [s * (0.65 + 0.15 * j), 0.86, 0.33 - j * 0.34],
            [s * (0.68 + 0.15 * j), 1.1 - j * 0.12, 0.11 - 0.39 * j],
          ],
          0.15,
        ),
      ),
    ),
  );
  const plateSkin = new T.MeshStandardMaterial({
    ...mat.alloy,
    metalness: 0.65,
    roughness: 0.4,
    color: 0xf6cdb9,
  });
  const models = Array.from({ length: 5 }, () => {
    const skin = new T.MeshStandardMaterial({
      ...mat.rock,
      roughness: 0.34,
      metalness: 0.32,
    });
    const body = new T.Mesh(carapace, skin);
    body.castShadow = true;
    g.add(body);
    const armour = new T.Mesh(plates, plateSkin),
      crown = new T.Mesh(horns, plateSkin);
    body.add(armour, crown);
    const eye = new T.Mesh(
      new T.SphereGeometry(0.22, 12, 7),
      new T.MeshBasicMaterial({ color: 0xff5532 }),
    );
    eye.scale.set(1.6, 0.56, 1);
    eye.position.set(0, 0.1, 0.74);
    body.add(eye);
    const wings = [-1, 1].map((s) => {
      const w = new T.Mesh(wing, skin);
      w.scale.x = s;
      body.add(w);
      return w;
    });
    const warning = new T.Mesh(
      new T.RingGeometry(0.91, 1, 48),
      new T.MeshBasicMaterial({ color: 0xff3023, side: T.DoubleSide }),
    );
    warning.rotation.x = -Math.PI / 2;
    g.add(warning);
    return { body, skin, eye, wings, warning, armour, crown };
  });
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.025, 0.052, 1, 6),
    new T.MeshBasicMaterial({ color: 0x9affff }),
  );
  g.add(beam);
  const end = new T.Vector3(),
    v = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  return (
    h: Hive | undefined,
    u: number,
    r: number,
    y: number,
    time: number,
  ) => {
    g.visible = !!h;
    if (!h) return;
    g.rotation.y = (-h.id * Math.PI) / 3;
    end.set(0, 2.1, -109);
    models.forEach(({ body, skin, eye, wings, warning, armour, crown }, i) => {
      const e = h.enemy[i];
      body.visible = !!e?.hp;
      warning.visible = body.visible && !!e.charge;
      if (!body.visible) return;
      const k = e.kind,
        scale = [0.64, 0.75, 0.88, 1, 1.34, 2.1][k];
      skin.color.set(
        [0xbca796, 0x9a81ba, 0x536b86, 0xb57261, 0xdcb67a, 0xc18b99][k],
      );
      skin.emissive.set(e.flash ? 0xffdcc9 : e.charge ? 0x7d180e : 0x09040d);
      armour.visible = k >= 4;
      crown.visible = k === 3 || k === 5;
      armour.position.y = e.charge ? 0.16 : 0;
      eye.visible = !e.hidden;
      body.position.set(
        e.u,
        e.hidden
          ? k === 3
            ? -0.85
            : 0.08
          : k === 1
            ? 3 + 0.42 * Math.sin(time * 4)
            : scale * 0.63 + Math.abs(Math.sin(time * 10 + i)) * 0.12,
        -e.r,
      );
      body.scale.set(scale, e.hidden ? 0.24 : scale, scale);
      body.rotation.y = Math.atan2(u - e.u, e.r - r);
      body.rotation.x = e.charge ? -0.42 : Math.sin(time * 12 + i) * 0.07;
      wings.forEach((w, j) => {
        w.visible = k === 1 || k === 5;
        w.rotation.z = (j ? 1 : -1) * Math.sin(time * 9) * 0.5;
      });
      warning.position.set(e.x, 0.05, -e.z);
      warning.scale.setScalar(k === 5 ? 4.3 : k === 1 ? 2.9 : 2.35);
      if (i === h.target) end.copy(body.position);
    });
    beam.visible = h.target !== -1 && h.fire >= 5;
    v.set(u + 0.38, y + 1.45, -r);
    beam.position.copy(v).lerp(end, 0.5);
    beam.scale.y = v.distanceTo(end);
    beam.quaternion.setFromUnitVectors(axis, end.sub(v).normalize());
  };
}
