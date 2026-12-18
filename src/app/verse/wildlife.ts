import type { Creatures } from "./creatures";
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
export function wildlife(scene: T.Scene, fauna: Creatures) {
  const g = new T.Group();
  scene.add(g);
  const models = Array.from({ length: 5 }, () => {
    const skin = fauna.skin.clone(),
      body = fauna.part(g, "Brood", 0, 0, 0, skin);
    body.castShadow = true;
    const legs = Array.from({ length: 8 }, (_, i) => {
      const side = i % 2 ? 1 : -1,
        k = i >> 1;
      const leg = fauna.part(body, "Leg", side * 0.22, 0, 0.4 - k * 0.32, skin);
      leg.scale.x = side;
      return leg;
    });
    const wings = [-1, 1].map((s) => {
      const wing = fauna.part(body, "Wing", s * 0.24, 0.25, 0, skin);
      wing.scale.x = s;
      return wing;
    });
    const armour = fauna.part(body, "Shell", 0, 0, 0, skin);
    const eye = new T.Mesh(
      new T.SphereGeometry(0.09, 8, 6),
      new T.MeshBasicMaterial({ color: 0xff6636 }),
    );
    eye.position.set(0, 0.084, 0.786);
    eye.scale.set(1.6, 0.44, 1);
    body.add(eye);
    const warning = new T.Mesh(
      new T.RingGeometry(0.92, 1, 42),
      new T.MeshBasicMaterial({ color: 0xff4118, side: T.DoubleSide }),
    );
    warning.rotation.x = -Math.PI / 2;
    g.add(warning);
    return { body, skin, legs, eye, armour, wings, warning };
  });
  const lock = new T.Mesh(
    new T.RingGeometry(0.88, 1, 48),
    new T.MeshBasicMaterial({
      color: 0x78fff4,
      depthWrite: false,
      transparent: true,
      opacity: 0.93,
    }),
  );
  lock.rotation.x = -Math.PI / 2;
  g.add(lock);
  const beam = new T.Mesh(
    new T.CylinderGeometry(0.025, 0.052, 1, 6),
    new T.MeshBasicMaterial({ color: 0x9affff }),
  );
  g.add(beam);
  const hit = new T.Vector3(),
    end = new T.Vector3(),
    v = new T.Vector3(),
    axis = new T.Vector3(0, 1, 0);
  return (
    h: Hive | undefined,
    u: number,
    r: number,
    y: number,
    time: number,
    linear = false,
  ) => {
    g.visible = !!h;
    if (!h) return;
    g.rotation.y = linear ? 0 : (-h.id * Math.PI) / 3;
    end.set(0, 2.1, -109);
    models.forEach(({ body, skin, eye, wings, warning, armour, legs }, i) => {
      const e = h.enemy[i];
      body.visible = !!e?.hp;
      warning.visible = body.visible && !!e.charge;
      if (!body.visible) {
        if (e && i === h.target) end.set(e.u, e.kind === 1 ? 3 : 0.66, -e.r);
        return;
      }
      const k = e.kind,
        scale = [0.64, 0.75, 0.88, 1, 1.34, 2.1][k];
      skin.color.set(
        [0xbca796, 0x9a81ba, 0x536b86, 0xb57261, 0xdcb67a, 0xc18b99][k],
      );
      skin.emissive.set(e.flash ? 0xffdcc9 : e.charge ? 0x7d180e : 0x09040d);
      armour.visible = k >= 4;
      legs.forEach((leg, j) => {
        const side = j % 2 ? 1 : -1,
          pair = j >> 1,
          phase = time * (k === 0 ? 18 : 11) + Math.PI * ((pair + j) % 2);
        leg.rotation.y = side * (pair * 0.43 - 0.51 + 0.21 * Math.cos(phase));
        leg.rotation.z =
          side * (0.32 * Math.max(0, Math.sin(phase)) + (e.charge ? 0.22 : 0));
      });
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
    lock.visible = h.target !== -1;
    lock.position.set(end.x, 0.047, end.z);
    lock.scale.setScalar(
      h.target === -2 ? 2.2 : 1.12 + 0.056 * Math.sin(time * 6),
    );
    // Keep each tracer on its impact point while auto-lock switches targets.
    beam.visible = !!h.impact && h.fire >= 5;
    if (!beam.visible || !h.impact) return;
    hit.set(h.impact.u, h.impact.y, -h.impact.r);
    const angle = Math.atan2(u - hit.x, -r - hit.z);
    v.set(u + 0.38 * Math.cos(angle), y + 1.45, -r - 0.38 * Math.sin(angle));
    beam.position.copy(v).lerp(hit, 0.5);
    beam.scale.y = v.distanceTo(hit);
    beam.quaternion.setFromUnitVectors(axis, end.copy(hit).sub(v).normalize());
  };
}
