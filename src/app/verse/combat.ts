import * as T from "three";
import { cell, radius } from "./arena";
import { Body } from "./game";

export function combat(scene: T.Scene, boss: T.Group, glow: T.Texture) {
  const fx = new T.Group();
  scene.add(fx);
  function mesh(group: T.Group, g: T.BufferGeometry, color: number) {
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    group.add(m);
    return m;
  }
  const shell = new T.SphereGeometry(1, 24, 16);
  const eye = mesh(boss, shell, 0xff326c);
  eye.scale.set(0.55, 0.31, 0.55);
  eye.position.z = 0.63;
  const pupil = mesh(boss, shell, 0xffeee2);
  pupil.scale.set(0.17, 0.26, 0.14);
  pupil.position.z = 1.07;
  const vanes = new T.Group();
  boss.add(vanes);
  const blade = new T.OctahedronGeometry(1);
  const alloy = new T.MeshStandardMaterial({
    color: 0x463668,
    metalness: 0.34,
    roughness: 0.41,
    flatShading: true,
  });
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const wing = new T.Mesh(blade, alloy);
    wing.scale.set(0.33, 0.94, 0.33);
    wing.rotation.z = -a;
    wing.position.set(1.68 * Math.sin(a), 1.68 * Math.cos(a), -0.28);
    vanes.add(wing);
  }
  function circle(color: number) {
    const m = mesh(fx, new T.RingGeometry(0.94, 1, 96), color);
    // A flat disc outline with a constant relative width.
    m.rotation.x = -Math.PI / 2;
    return m;
  }
  const pulse = circle(0xff784e),
    danger = circle(0xff2368),
    boundary = circle(0xb58aff),
    safe = circle(0x50fff1);
  const marker = circle(0xffffff);
  const charge = circle(0xffd1db);
  const shield = mesh(fx, new T.IcosahedronGeometry(1.94, 1), 0x5ffee2);
  shield.material.wireframe = true;
  shield.material.transparent = true;
  shield.material.depthWrite = false;
  const blast = mesh(fx, new T.CircleGeometry(2.25, 36), 0xff265d);
  blast.rotation.x = -Math.PI / 2;
  blast.material.transparent = true;
  blast.material.depthWrite = false;
  const power = mesh(fx, blade, 0x5affee);
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      color: 0x21ffe6,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  fx.add(flare);
  flare.scale.setScalar(4);
  const laser = mesh(fx, new T.CylinderGeometry(0.056, 0.056, 1, 8), 0x89ffff);
  const axis = new T.Vector3(0, 1, 0),
    delta = new T.Vector3();
  boundary.position.y = 0.155;
  boundary.scale.setScalar(10.85);
  return (p: Body, t: number) => {
    const f = p.fight;
    fx.visible = !!f;
    vanes.rotation.z = t * 0.43;
    vanes.scale.setScalar(f ? 1 : 0.72);
    eye.material.color.set(f && !f.shield ? 0xff3c55 : 0xad66ff);
    if (!f) return;
    const r = radius(f);
    pulse.visible = r > 0.01;
    pulse.position.y = 0.31;
    pulse.scale.setScalar(Math.max(0.01, r / 0.97));
    marker.position.set(p.x, 0.34, p.z);
    marker.scale.setScalar(0.81 + p.y * 0.16);
    marker.material.color.set(
      f.hurt > 16 ? 0xff3455 : p.y > 0.55 ? 0x68ffe3 : 0xffffff,
    );
    shield.visible = f.shield > 0;
    shield.position.copy(boss.position);
    shield.rotation.y = t * 0.28;
    shield.material.opacity = 0.27 + 0.07 * Math.sin(t * 3);
    charge.visible = f.charge > 0;
    charge.position.set(f.markX, 0.24, f.markZ);
    charge.scale.setScalar((2.25 * f.charge) / Math.max(19, 37 - f.wave));
    danger.visible = blast.visible = f.charge > 0;
    danger.position.set(f.markX, 0.2, f.markZ);
    danger.scale.setScalar(2.25);
    blast.position.copy(danger.position);
    blast.material.opacity = 0.15 + 0.55 * Math.max(0, 1 - f.charge / 23);
    const target = cell(f);
    power.visible = flare.visible = safe.visible = f.shield > 0 && f.tick >= 0;
    safe.position.set(target.x, 0.22, target.z);
    safe.scale.setScalar(1.35);
    power.position.set(target.x, 1.2 + 0.2 * Math.sin(t * 4), target.z);
    power.scale.set(0.5, 0.94, 0.5);
    power.rotation.y = t * 2;
    flare.position.copy(power.position);
    laser.visible = f.cooldown > 4;
    delta.set(-p.x, boss.position.y - p.y - 1.37, -p.z);
    laser.scale.y = delta.length();
    laser.position.copy(boss.position).addScaledVector(delta, -0.5);
    laser.quaternion.setFromUnitVectors(axis, delta.normalize());
  };
}
