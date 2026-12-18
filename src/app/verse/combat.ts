import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { skyDome, type Surfaces } from "./planet";
import { pylons, weak, windup, threatened } from "./arena";
import type { Body } from "./game";

// Vesper faces the pilot. Its local XY plane is the same plane used for aiming in replay.
export function combat(glow: T.Texture, mat: Surfaces) {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x432344, 0.026);
  const group = (owner: T.Object3D) => {
    const g = new T.Group();
    owner.add(g);
    return g;
  };
  const rock = new T.IcosahedronGeometry(1, 3),
    spike = new T.ConeGeometry(1, 1, 12, 6),
    box = new T.BoxGeometry(),
    plate = new T.CylinderGeometry(1, 1, 1, 80);
  const alloy = new T.MeshStandardMaterial({
    vertexColors: true,
    normalMap: mat.rock.normalMap,
    roughnessMap: mat.rock.roughnessMap,
    normalScale: new T.Vector2(0.64, 0.64),
    metalness: 0.42,
    roughness: 0.46,
  });
  const ink = 0x20172e,
    silver = 0x867487,
    ivory = 0xe2bda4,
    steel = 0x493a58;
  const parts: T.BufferGeometry[] = [];
  function add(
    shape: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();
    if (shape === spike) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const h = p.getY(i) + 0.5;
        p.setX(i, p.getX(i) * (1 + 0.12 * Math.sin(h * 14)) + 0.57 * h * h);
        p.setZ(i, p.getZ(i) + 0.35 * h * h);
      }
      g.computeVertexNormals();
    }
    g.scale(w, h, d);
    g.rotateZ(rz);
    g.rotateX(rx);
    g.rotateY(ry);
    g.translate(x, y, z);
    const a = new Float32Array(g.attributes.position.count * 3),
      c = new T.Color(color);
    for (let j = 0; j < a.length; j += 3) c.toArray(a, j);
    g.setAttribute("color", new T.BufferAttribute(a, 3));
    parts.push(g);
  }
  function finish(parent: T.Object3D) {
    const m = new T.Mesh(mergeGeometries(parts), alloy);
    parts.splice(0).forEach((p) => p.dispose());
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function neon(
    parent: T.Object3D,
    g: T.BufferGeometry,
    color: number,
    x = 0,
    y = 0,
    z = 0,
  ) {
    const m = new T.Mesh(
      g,
      new T.MeshBasicMaterial({ color, side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function halo(
    parent: T.Object3D,
    color: number,
    size: number,
    x: number,
    y: number,
    z: number,
  ) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
        transparent: true,
      }),
    );
    s.position.set(x, y, z);
    s.scale.setScalar(size);
    parent.add(s);
    return s;
  }
  const sky = skyDome(scene, mat);
  sky.material.uniforms.tint.value.setRGB(0.74, 0.23, 0.15);
  const pillars = pylons.map(({ x, z }, i) => {
    const stone = mat.stone.clone();
    stone.transparent = true;
    const shard = new T.Mesh(new T.CylinderGeometry(0.24, 0.92, 3.4, 7), stone);
    shard.position.set(x, 1.64, z);
    shard.rotation.z = 0.13 * Math.sin(i * 7);
    const hot = neon(
      scene,
      new T.CircleGeometry(1.65, 32),
      0xff4719,
      x,
      0.069,
      z,
    );
    hot.rotation.x = -Math.PI / 2;
    scene.add(shard);
    return { shard, hot };
  });
  scene.add(new T.HemisphereLight(0xffe1df, 0x9665ff, 1.28));
  const rim = new T.DirectionalLight(0xff9960, 4),
    key = new T.DirectionalLight(0x9ddfff, 2.4);
  scene.add(rim, key);
  rim.castShadow = true;
  Object.assign(rim.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 0.3,
    far: 70,
  });
  rim.shadow.normalBias = 0.048;
  rim.shadow.bias = -0.0004;
  rim.shadow.mapSize.set(1024, 1024);
  const pool = new T.PointLight(0xff3748, 95, 18);
  scene.add(pool);
  const tau = Math.PI * 2;
  const floor = new T.Mesh(new T.CylinderGeometry(29, 29, 1, 96), mat.stone);
  const uv = floor.geometry.attributes.uv;
  for (let k = 0; k < uv.count; k++)
    uv.setXY(k, uv.getX(k) * 10, uv.getY(k) * 10);
  floor.receiveShadow = true;
  floor.position.y = -0.51;
  scene.add(floor);
  for (let i = 0; i < 88; i++) {
    const a = (i * tau) / 88,
      s = Math.sin(a),
      c = Math.cos(a);
    add(
      box,
      i % 2 ? steel : ink,
      s * 14,
      -0.024,
      c * 14,
      0.033,
      0.03,
      24,
      0,
      0,
      a,
    );
    add(box, silver, s * 21, -0.025, c * 21, 0.28, 0.05, 1.75, 0, 0, a);
    const d = 42 + (i % 7) * 3,
      h = 6 + 14 * Math.pow(Math.sin(i * 52), 2);
    add(spike, ink, s * d, 1, c * d, 5, h * 1.7, 8, Math.sin(i) * 0.43, 0, a);
    add(rock, steel, s * 37, -1, c * 37, 4, 5 + (i % 5), 4, a);
    if (i % 4 === 0) {
      const ht = 3 + (i % 12);
      add(box, 0x34283e, s * 32, ht * 0.5, c * 32, 1.65, ht, 1.9, 0.12, 0, a);
      add(spike, silver, s * 32, ht, c * 32, 1.5, ht * 0.75, 1.5, -0.28, 0, a);
    }
  }
  const walls = finish(scene);
  walls.material = new T.MeshStandardMaterial({
    ...mat.rock,
    vertexColors: true,
    roughness: 0.82,
  });
  for (const r of [6, 8, 11, 12, 16, 21, 26]) {
    const m = neon(
      scene,
      new T.RingGeometry(r - 0.035, r + 0.035, 128),
      r === 21 ? 0xff966b : 0x856984,
      0,
      0.01,
    );
    m.rotation.x = -Math.PI / 2;
  }
  const creature = group(scene),
    body = group(creature),
    head = group(body);
  // Exposed spine, segmented abdomen and overlapping ribs.
  for (let i = 0; i < 8; i++)
    add(
      rock,
      i % 2 ? steel : ink,
      0,
      2 + i * 0.57,
      0.38,
      1.13 + 0.13 * i,
      0.65,
      1.15 + 0.09 * i,
    );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = s * (0.88 + i * 0.1);
      add(
        rock,
        i % 2 ? silver : steel,
        x,
        3.62 + i * 0.464,
        1.34,
        1.07,
        0.31,
        0.7,
        s * (0.58 - i * 0.038),
      );
      add(
        spike,
        ivory,
        x * 1.3,
        3.76 + i * 0.46,
        1.18,
        0.19,
        2.5,
        0.32,
        -s * 0.96,
      );
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (1 + j * 0.8),
        z = 1.6 - j * 2;
      add(rock, ink, x, 2, z, 1.17, 2.28, 1.11, -s * 0.48);
      add(rock, silver, 2 * x, 2.9, z, 0.74, 1.52, 0.68, s * 0.47);
      add(spike, steel, 2 * x + s * 0.7, 1.64, z, 0.74, 4.6, 0.78, -s * 2.72);
    }
    for (let k = 0; k < 9; k++) {
      const a = 0.22 + k * 0.145;
      add(
        spike,
        k % 3 ? silver : ivory,
        s * (2.45 + 2.25 * Math.sin(a)),
        6.2 + 2.75 * Math.cos(a),
        -1 - k * 0.23,
        0.64,
        6.4 - k * 0.28,
        0.57,
        -s * a,
      );
    }
  }
  finish(body);
  head.position.set(0, 8, 1.34);
  add(rock, ink, 0, 0.12, 0.22, 1.56, 1.73, 1.33);
  for (const s of [-1, 1]) {
    add(rock, ivory, s * 0.72, 0.61, 0.94, 0.64, 1.33, 0.71, -s * 0.53);
    add(rock, steel, s * 0.85, -0.56, 0.95, 0.51, 1.05, 0.63, -s * 0.47);
    add(spike, ivory, s * 0.81, -1.22, 1.38, 0.38, 2.12, 0.36, -s * 2.78);
    for (let q = 0; q < 6; q++) {
      add(
        spike,
        q % 2 ? ivory : silver,
        s * (1.12 + 0.25 * q),
        1.13 + 0.41 * q,
        0.44 - q * 0.2,
        0.51 - 0.06 * q,
        1.9,
        0.57 - 0.06 * q,
        s * (-0.99 + 0.18 * q),
      );
      add(
        spike,
        ivory,
        s * (0.19 + 0.11 * q),
        -0.64 + 0.08 * q,
        1.56,
        0.092,
        0.77,
        0.13,
        Math.PI,
      );
    }
    const eye = neon(head, rock, 0xff642f, s * 0.64, 0.08, 1.68);
    eye.scale.set(0.52, 0.115, 0.16);
    eye.rotation.z = s * 0.38;
    halo(head, 0xff4a1e, 2.45, s * 0.64, 0.08, 1.75);
  }
  finish(head);
  const arms = [-1, 1].map((s) => {
    const a = group(body);
    a.position.set(3.08 * s, 6.77, 0);
    add(rock, silver, 0, 0, 0, 1.53, 1.42, 1.43);
    add(rock, ink, 0.67 * s, -1.28, 0, 1.05, 2.39, 0.99, 0.52 * s);
    for (let k = 0; k < 5; k++)
      add(
        spike,
        ivory,
        s * (0.42 + k * 0.36),
        0.88 - 0.52 * k,
        0,
        0.38,
        2.32,
        0.52,
        -s * 1.09,
      );
    finish(a);
    const claw = group(a);
    claw.position.set(1.52 * s, -2.74, 0.24);
    add(rock, steel, 0, -1, 0.62, 1.12, 2.08, 1.3, 0, -0.56);
    add(rock, silver, 0, -1.98, 1.69, 1.2, 0.9, 0.79);
    for (let i = -2; i <= 2; i++) {
      add(rock, ink, i * 0.47, -2.47, 2.03, 0.27, 0.94, 0.36, i * 0.11, -0.39);
      add(
        spike,
        ivory,
        i * 0.51,
        -3.34,
        2.34,
        0.28,
        1.86,
        0.29,
        Math.PI + i * 0.14,
        0.29,
      );
    }
    finish(claw);
    return { s, a, claw };
  });
  const core = neon(body, rock, 0xff7330, 0, 5.6, 2.09);
  core.scale.set(0.69, 1, 0.65);
  const heart = halo(body, 0xff5425, 5, 0, 5.6, 2.75);
  const crown = neon(
    creature,
    new T.TorusGeometry(5.06, 0.043, 5, 96),
    0xffb575,
    0,
    7,
    -2,
  );
  const focus = neon(creature, new T.RingGeometry(0.65, 0.72, 36), 0x5fffee);
  const sight = neon(creature, new T.RingGeometry(0.21, 0.255, 24), 0xffffff);
  focus.material.depthTest = sight.material.depthTest = false;
  focus.renderOrder = 4;
  sight.renderOrder = 5;
  const ray = neon(scene, new T.CylinderGeometry(0.048, 0.082, 1, 7), 0x9efffd);
  const up = new T.Vector3(0, 1, 0),
    v = new T.Vector3(),
    end = new T.Vector3();
  const warnings = [
    new T.PlaneGeometry(6.4, 23),
    new T.RingGeometry(5, 21, 72),
    new T.CircleGeometry(4.65, 48),
    new T.RingGeometry(11, 21, 72),
    new T.CircleGeometry(12, 72),
  ].map((g) => {
    const m = neon(scene, g, 0xfc2a46, 0, 0.052);
    m.rotation.x = -Math.PI / 2;
    m.material.transparent = true;
    m.material.depthWrite = false;
    return m;
  });
  const meteor = neon(scene, rock, 0xffc580);
  meteor.scale.set(0.81, 1.4, 0.81);
  const trail = halo(scene, 0xff481b, 6, 0, 0, 0);
  const wall = neon(
    scene,
    new T.CylinderGeometry(1, 1, 1, 80, 1, true),
    0xff5b45,
  );
  wall.material.transparent = true;
  wall.material.depthWrite = false;
  const shock = neon(scene, new T.RingGeometry(0.95, 1, 88), 0xffd099);
  shock.rotation.x = -Math.PI / 2;
  const slash = neon(
    scene,
    new T.RingGeometry(2.15, 2.36, 36, 1, 0.12, 2.88),
    0x70fffc,
  );
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from(
        { length: 3300 },
        (_, i) => Math.sin(i * 78.23 + i * i) * (i % 3 === 1 ? 15 : 29),
      ),
      3,
    ),
  );
  const ash = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.064,
      color: 0xffc384,
      transparent: true,
      opacity: 0.88,
    }),
  );
  scene.add(ash);
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({ size: 0.12, color: 0xffae59 }),
  );
  scene.add(sparks);
  const shadow = neon(scene, new T.PlaneGeometry(3, 3), 0x130b23);
  shadow.material.map = glow;
  shadow.material.depthWrite = false;
  shadow.material.transparent = true;
  shadow.material.opacity = 0.55;
  shadow.rotation.x = -Math.PI / 2;
  const rubble = new T.InstancedMesh(
    rock,
    new T.MeshStandardMaterial({ color: 0x71506b }),
    60,
  );
  rubble.frustumCulled = false;
  scene.add(rubble);
  const temp = new T.Object3D();
  rock.dispose();
  box.dispose();
  spike.dispose();
  plate.dispose();
  return {
    scene,
    dispose: () => rim.shadow.dispose(),
    render(p: Body, camera: T.PerspectiveCamera, t: number, reduced: boolean) {
      const f = p.fight!,
        angle = Math.atan2(p.x - f.bx, p.z - f.bz),
        x = Math.sin(angle),
        z = Math.cos(angle),
        d = Math.hypot(p.x - f.bx, p.z - f.bz);
      pillars.forEach(({ shard, hot }, j) => {
        hot.visible = !!(f.ruins & (1 << j));
        shard.scale.y = hot.visible ? 0.12 : 1;
        shard.position.y = 1.64 * shard.scale.y;
        // Preserve the view of the weak point and floor warnings, even
        // when strafing past a pylon. The molten footprint stays opaque.
        const vx = shard.position.x - p.x,
          vz = shard.position.z - p.z,
          ahead = -(vx * x + vz * z),
          lateral = Math.abs(vx * z - vz * x);
        const opacity = hot.visible
          ? 1
          : Math.max(
              T.MathUtils.smoothstep(lateral, 1.4, 2.6),
              T.MathUtils.smoothstep(ahead, 3, 6),
            );
        shard.visible = opacity > 0;
        shard.material.opacity = opacity;
        shard.material.depthWrite = opacity === 1;
      });
      const intro = reduced ? 0 : Math.max(0, -f.tick / 93),
        death = Math.min(1, f.death / 85);
      const impact =
        f.recovery > 0 && !f.enrage
          ? Math.max(
              0,
              1 -
                (Math.max(13, 36 - 7 * f.phase - Math.min(8, f.wave - 1)) -
                  f.recovery) /
                  12,
            )
          : 0;
      const shake = reduced
        ? 0
        : Math.max(f.hurt / 16, impact * 0.72, f.enrage / 52, f.flash * 0.04);
      const yaw = angle + intro * intro * 1.35,
        back = (camera.aspect < 0.8 ? 6.6 : 5.95) + d - 7 * intro;
      const offset = Math.min(1.55, camera.aspect * 1.48) * (1 - intro);
      camera.position.set(
        f.bx + Math.sin(yaw) * back + z * offset,
        2.52 + p.y * 0.56 + intro * 3.7 + shake * Math.cos(t * 89) * 0.22,
        f.bz + Math.cos(yaw) * back - x * offset,
      );
      camera.lookAt(
        f.bx + z * 0.12 + shake * 0.11 * Math.sin(t * 91),
        5.18 + f.lift * 0.56 + intro * 2.52 - death * 2.5,
        f.bz,
      );
      sky.position.copy(camera.position);
      sky.rotation.y = 0.15 * Math.sin(t * 0.032);
      key.position.set(x * 12 + z * 10, 12, z * 12 - x * 10);
      rim.position.set(-x * 18 - z * 19, 23, -z * 18 + x * 19);
      shadow.position.set(p.x, 0.036, p.z);
      shadow.scale.set(0.84, 0.6, 1);
      creature.position.set(f.bx, f.lift, f.bz);
      creature.rotation.y = angle;
      body.rotation.z = 0.04 * Math.sin(t * 7) * (f.charge ? 0.5 : 1);

      const wind = f.charge ? 1 - f.charge / windup(f) : 0;
      const slam = impact * (f.attack === 0 ? 1 : 0);
      body.position.y =
        0.12 * Math.sin(t * 1.9) - 0.61 * slam - 7 * death * death;
      body.rotation.x =
        (f.mode === "Staggered" ? 0.24 : 0) + slam * 0.24 + death * 0.8;
      head.rotation.set(
        0.12 * Math.sin(t * 2.2) - 0.35 * wind,
        0.19 * Math.sin(t * 1.22),
        0.09 * Math.sin(t),
      );
      arms.forEach(({ s, a, claw }) => {
        a.rotation.z =
          s *
          (0.12 +
            0.06 * Math.sin(t * 1.7) +
            wind * (f.attack === 1 ? 1.25 : 0.62) +
            death);
        a.rotation.x = -0.18 - wind * 1.55 - slam * 0.68;
        claw.rotation.x = -0.25 - 0.28 * wind + 0.12 * Math.sin(t * 2.7);
        claw.scale.y = 1 + slam * 0.19;
      });
      crown.rotation.y = death * 1.7;
      crown.scale.setScalar(1 - death);
      core.material.color.set(
        f.flash ? 0xffffff : f.phase === 2 ? 0xff1449 : 0xff9638,
      );
      heart.scale.setScalar(5 + wind * 6 + f.flash * 0.86);
      pool.position.set(f.bx + x * 5, 5, f.bz + z * 5);
      pool.intensity = 88 + wind * 380 + f.flash * 150;
      const w = weak(f);
      focus.position.set(w.x, 5.6 + w.y, 3.23);
      sight.position.set(f.aimX, 5.6 + f.aimY, 3.25);
      sight.visible = focus.visible = f.tick >= 0 && !f.death;
      sight.material.color.set(
        Math.hypot(w.x - f.aimX, w.y - f.aimY) < 0.91 ? 0x51ffd5 : 0xffffff,
      );
      ray.visible = !f.death && f.cooldown > (f.lance ? 9 : 5) && !f.slash;
      end.set(p.x + z * 0.43, p.y + 1.68, p.z - x * 0.43);
      v.set(
        f.bx + x * 3.25 + z * f.aimX,
        f.lift + 5.6 + f.aimY,
        f.bz + z * 3.25 - x * f.aimX,
      ).sub(end);
      ray.scale.y = v.length();
      ray.position.copy(end).addScaledVector(v, 0.5);
      ray.quaternion.setFromUnitVectors(up, v.normalize());
      slash.visible = !!f.slash;
      slash.position.set(p.x, p.y + 1.35, p.z);
      slash.rotation.set(-1.24, angle, 0.1 * f.slash - 1, "YXZ");
      warnings.forEach((m, i) => {
        m.visible = !!f.charge && i === f.attack;
        if (!m.visible) return;
        m.material.opacity = 0.23 + wind * 0.36;
        m.material.color.set(threatened(p) ? 0xff2343 : 0x8b6895);
        m.position.set(f.bx, 0.054, f.bz);
        if (i === 0) {
          m.position.set(f.ox + f.markX * 11.5, 0.054, f.oz + f.markZ * 11.5);
          m.rotation.set(-Math.PI / 2, Math.atan2(f.markX, f.markZ), 0, "YXZ");
        }
        if (i === 2) m.position.set(f.markX, 0.052, f.markZ);
      });
      meteor.visible = trail.visible = f.attack === 2 && f.charge > 0;
      meteor.position.set(f.markX, 18 * (1 - wind * wind), f.markZ);
      trail.position.copy(meteor.position);
      wall.visible = f.attack >= 3 && f.charge > 0;
      const radius = f.attack === 3 ? 11 : 12;
      wall.position.set(f.bx, 0.55, f.bz);
      wall.scale.set(radius, 1.1, radius);
      wall.material.opacity = 0.36 + 0.35 * wind;
      crown.material.color.set([0xffb575, 0xff5566, 0x73eeff][f.phase]);
      crown.rotation.z = t * 0.48;
      rim.color.set([0xff9960, 0xe63475, 0x83d9ff][f.phase]);
      shock.visible = impact > 0;
      shock.position.set(
        f.attack === 2 ? f.markX : f.bx,
        0.22,
        f.attack === 2 ? f.markZ : f.bz,
      );
      shock.scale.setScalar((1 - impact) * (f.attack === 2 ? 6 : 24) + 0.1);
      ash.position.y = Math.sin(t * 0.6) * 4;
      ash.rotation.y = t * 0.028;
      sparks.visible = !!(f.flash || f.death);
      sparks.position.set(f.bx + x * 3, f.lift + 5.7 + f.aimY, f.bz + z * 3);
      sparks.scale.setScalar(death ? death * 0.75 : (5 - f.flash) * 0.014);
      for (let k = 0; k < 60; k++) {
        const a = k * 2.4,
          r = 22.5 + (k % 5) - 3 * death,
          burst = death * 13 + impact * 3;
        temp.position.set(
          Math.sin(a) * r,
          (k % 6) * 0.47 - 1 + burst * (1 + Math.sin(k * 71)),
          Math.cos(a) * r,
        );
        temp.rotation.set(k + burst, k, t * 0.14 + k);
        // Keep airborne fragments out of the chase camera's corridor.
        const clear = Math.min(
          1,
          Math.max(0, (Math.abs(Math.sin(a - angle)) * r - 2.5) * 0.55),
        );
        temp.scale
          .set(0.48, 0.52, 1.1)
          .multiplyScalar(Math.cos(a - angle) > 0 ? clear : 1);
        temp.updateMatrix();
        rubble.setMatrixAt(k, temp.matrix);
      }
      rubble.instanceMatrix.needsUpdate = true;
    },
  };
}
