import type { Creatures } from "./creatures";
import * as T from "three";
import {
  beams,
  decks,
  collapsed,
  laneAt,
  colors,
  course,
  laneX,
  lanes,
  lights,
  local,
  scanX,
  sector,
  side,
} from "./routes";
import type { Body, Profile } from "./game";

import { hardware, runway, type Surfaces } from "./planet";
import { aperture, sentry, relay } from "./machines";
import { fronds, nest, wildlife } from "./wildlife";
export function frontier(
  scene: T.Scene,
  mat: Surfaces,
  glow: T.Texture,
  fauna: Creatures,
) {
  const stone = new T.IcosahedronGeometry(1, 2),
    spire = new T.ConeGeometry(1, 1, 9);
  const gate = aperture(mat, glow);
  const creatures = wildlife(scene, fauna);
  const root = new T.Group(),
    flora = fronds(root, mat, glow);
  const regions = decks.map((layout, i) => {
    const g = new T.Group();
    scene.add(g);
    g.rotation.y = (-i * Math.PI) / 3;
    const detail = new T.Group();
    g.add(detail);
    const platforms = layout.map((d) => {
      const span = new T.Group();
      g.add(span);
      runway(span, mat.deck, d[3] * 2, d[1] - d[0], !!d[6]);
      const lights = new T.Group(),
        strips = hardware(lights);
      for (const side of [-1, 1])
        strips.put(
          0x67ffe6,
          side * (d[3] - 0.35),
          0.04,
          0,
          0.073,
          0.02,
          d[1] - d[0] - 0.15,
          0,
          0,
          true,
        );
      strips.flush();
      span.add(lights);
      return { span, lights };
    });
    const end = new T.Group();
    g.add(end);
    end.position.z = -103.5;
    runway(end, i === 4 ? mat.stone : mat.deck, 20, 25);
    const spur = new T.Group();
    g.add(spur);
    spur.position.set(side(i) * 7.5, -0.026, -59);
    spur.rotation.y = Math.PI / 2;
    runway(spur, mat.deck, 3.7, 15);
    const tip = new T.Mesh(new T.CylinderGeometry(3, 2.6, 0.8, 32), mat.deck);
    tip.position.set(side(i) * 14, -0.425, -59);
    g.add(tip);
    const { put, flush } = hardware(detail);
    const restored = new T.Group(),
      recovery = hardware(restored);
    g.add(restored);
    for (const s of [-1, 1]) {
      for (let n = 0; n < 10; n++) {
        const r = 44 + n * 6.45;
        if (Math.abs(r - 59) < 6 && s === side(i)) continue;
        const x =
          s * (r > 89 ? 13 : i === 5 ? 6.98 : 9.6 + Math.sin(n * 4 + i) * 1.6);
        if (i === 0 || i === 5 || i === 3) {
          const h = i === 5 ? 10 : 4 + Math.sin(n) * 2;
          put(0x353c4a, x, h * 0.5 - 4, -r, 2.8, h + 8, 5.96);
          for (const y of [0.4, h - 0.4, h + 0.07]) {
            put(0x151b22, x - 1.54 * s, y, -r, 0.41, 0.2, 5.96);
            put(0x7e8083, x - 1.79 * s, y, -r, 0.06, 0.03, 5.96);
          }
          for (let j = 0; j < 5; j++)
            put(
              0xce8d53,
              x - 1.57 * s,
              0.86,
              -r + 1.8 - j * 0.62,
              0.065,
              0.5,
              0.24,
              Math.PI / 2,
              0.47,
            );
          put(0x212a34, x, h + 0.28, -r, 2, 0.42, 2.6);
          put(
            0x91d4ff,
            x - 1.78 * s,
            h - 0.42,
            -r,
            0.058,
            0.07,
            2.8,
            0,
            0,
            true,
          );
          recovery.put(
            0xa1ffea,
            x - 1.61 * s,
            2.47,
            -r,
            0.23,
            0.7,
            3.6,
            0,
            0,
            true,
          );
          for (const dx of [-1, 1]) {
            put(
              0x494952,
              x - 1.5 * s,
              h * 0.5 - 1,
              -r + dx * 2.7,
              0.47,
              h + 3,
              0.42,
            );
            put(
              0xffc376,
              x - 1.77 * s,
              h - 0.84,
              -r + dx * 2.7,
              0.035,
              0.67,
              0.18,
              0,
              0,
              true,
            );
          }
          for (let j = 0; j < 6; j++)
            put(0x141924, x - 1.43 * s, 1 + j * 0.35, -r, 0.12, 0.12, 4);
          if (i === 5) put(0x363d47, 0, 8.3, -r, 14, 0.8, n % 3 ? 1.1 : 6.5);
        } else if (i === 2) {
          put(0x444454, x, -7, -r, 1, 23, 1);
          for (let j = 0; j < 6; j++) {
            put(0x1c2834, x, -9 + j * 2.6, -r, 1.21, 0.27, 1.2);
            put(0x242931, x, -9 + j * 2.6, -r + 3.15, 0.24, 0.24, 6.46);
            put(
              0x263440,
              x,
              -7.8 + j * 2.6,
              -r + 3.15,
              0.21,
              6.88,
              0.21,
              Math.PI / 2,
              (j % 2 ? 1 : -1) * 1.19,
            );
          }
          put(0xbdfaff, x - 0.52 * s, 2, -r, 0.08, 2.2, 0.12, 0, 0, true);
          if (n % 3 === 0) {
            put(0xba7844, x, 7, -r, 1.56, 6, 1.56);
            put(0xc78744, x * 0.58, 10, -r, 12, 0.65, 0.9);
          }
        } else {
          const rock = new T.Mesh(stone, mat.stone);
          rock.receiveShadow = true;
          rock.position.set(x, -1.6, -r);
          rock.rotation.y = n;
          rock.scale.set(3.5, i === 4 ? 6 + 9 * Math.sin(n) ** 2 : 4, 4);
          detail.add(rock);
          if (i === 1) {
            const plant = flora.clone();
            plant.position.set(x - s * 1.8, 1, -r);
            plant.scale.setScalar(1.15 + (n % 3) * 0.37);
            detail.add(plant);
          }
        }
      }
    }
    flush();
    recovery.flush();
    const { hub, heart } = nest(g, mat);
    const lamp = new T.PointLight(0xff4725, 140, 24);
    lamp.position.set(0, 3, -107);
    g.add(lamp);
    const beacon = new T.Mesh(
      new T.CylinderGeometry(0.09, 0.22, 34, 10),
      new T.MeshBasicMaterial({ color: 0xff663d }),
    );
    beacon.position.set(0, 17, -110);
    g.add(beacon);
    const echo = new T.Mesh(
      new T.OctahedronGeometry(0.54),
      new T.MeshBasicMaterial({ color: 0xffdf99 }),
    );
    echo.position.set(side(i) * 14, 1.56, -59);
    g.add(echo);
    return { g, restored, platforms, echo, detail, lamp, hub, heart, beacon };
  });
  const launch = new T.Group();
  scene.add(launch);
  runway(launch, mat.deck, 12, 50);
  launch.position.z = -14;
  const support = hardware(launch);
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = s * 6.32,
        z = 20 - i * 8;
      support.put(0x292d33, x, 0, z, 1.3, i % 3 ? 3.2 : 8, 1.65);
      support.put(0x888575, x, 1, z, 1.44, 0.29, 1.76);
      support.put(0xfcd596, x - s * 0.74, 1, z, 0.05, 0.13, 1.64, 0, 0, true);
      support.put(0x393840, x, 0.57, z, 0.09, 0.12, 8);
    }
  support.flush();
  const active = new T.Group();
  scene.add(active);
  function mesh(shape: T.BufferGeometry, c: number) {
    const m = new T.Mesh(
      shape,
      new T.MeshBasicMaterial({ color: c, side: T.DoubleSide }),
    );
    active.add(m);
    return m;
  }
  const items = lanes.map((r, k) => {
    const item = relay(mat);
    item.body.position.set(laneX(k), 0, -r);
    active.add(item.body);
    return item;
  });
  const lasers = beams.map((b) => {
    const m = mesh(new T.BoxGeometry(11, 0.16, 0.2), 0xff363a);
    m.position.set(0, 0.59, -b);
    return m;
  });
  const drones = lights.map((l) => {
    const drone = sentry(mat, glow);
    active.add(drone);
    const cone = mesh(new T.ConeGeometry(2.65, 5, 24, 1, true), 0xff3a38);
    cone.material.transparent = true;
    cone.material.opacity = 0.31;
    cone.material.depthWrite = false;
    const zone = mesh(new T.RingGeometry(2.52, 2.65, 36), 0xff5544);
    zone.rotation.x = -Math.PI / 2;
    return { drone, cone, zone, l };
  });
  const blast = mesh(new T.CircleGeometry(4.3, 36), 0xff3355);
  blast.rotation.x = -Math.PI / 2;
  blast.material.transparent = true;
  const bolt = mesh(spire, 0xffdd64);
  bolt.scale.set(0.5, 4, 0.5);
  bolt.rotation.z = Math.PI;
  const flakes = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({ size: 0.078, color: 0xfaccc1 }),
  );
  flakes.geometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from(
        { length: 2100 },
        (_, i) => Math.sin(i * i * 0.721) * (i % 3 === 1 ? 10 : 18),
      ),
      3,
    ),
  );
  scene.add(flakes);
  return (p: Body, me: Profile, time: number, wave = 0) => {
    const t = p.trial,
      id = t ? course(t) : p.lobby ? 0 : sector(p.x, p.z);
    const straight = !!(p.lobby || t?.linear);
    launch.visible = straight;
    const far = !!t || Math.hypot(p.x, p.z) > 43;
    flakes.visible = far;
    if (far) {
      flakes.position.set(p.x, 4 + Math.sin(time) * 3, p.z);
      flakes.rotation.y = time * 0.14;
      flakes.material.color.set(colors[id]);
    }
    const { u, r } = local(straight ? 0 : id, p);
    creatures(
      t?.status ? undefined : (t?.hive ?? p.wild),
      u,
      r,
      p.y,
      time,
      straight,
    );
    regions.forEach(
      (
        { g, restored, echo, detail, lamp, hub, heart, platforms, beacon },
        j,
      ) => {
        const clear = wave
          ? wave > j + 1
          : me.nests?.includes(j) && !(t && t.id === j && t.status !== 1);
        restored.visible = !!clear;
        if (j === id) {
          if (gate.root.parent !== g) g.add(gate.root);
          gate.root.visible = (far || straight) && !wave;
          gate.update(!!clear, time);
        }
        beacon.visible = (!far && !straight) || !!wave;
        const color = clear ? 0x66ffea : 0xff4923;
        beacon.material.color.set(color);
        lamp.color.set(color);
        lamp.visible = far && j === id;
        lamp.intensity = clear ? 220 : 135 + 45 * Math.sin(time * 2);
        hub.visible = !clear;
        hub.scale.setScalar(
          wave ? Math.max(0.001, Math.min(1, j + 1 - wave)) : 1,
        );
        heart.scale.setScalar(0.9 + 0.12 * Math.sin(time * 4));
        g.visible = straight
          ? j === id || j === id + 1
          : !far || j === id || !!wave;
        g.rotation.y = straight ? 0 : (-j * Math.PI) / 3;
        g.position.z = straight ? (id - j) * 80 : 0;
        detail.visible = (Math.hypot(p.x, p.z) > 19 && j === id) || !!wave;
        platforms.forEach(({ span, lights }, k) => {
          lights.visible = !!clear;
          const d = decks[j][k],
            trial = id === j ? t : undefined;
          span.visible = !collapsed(trial, k);
          span.position.set(
            laneAt(d, trial?.tick ?? 0),
            d[4] -
              (trial?.timers[k] && trial.timers[k] > trial.tick
                ? 0.05 * Math.sin(time * 45)
                : 0),
            -(d[0] + d[1]) / 2,
          );
        });
        echo.visible = !me.relics?.includes(j);
        echo.rotation.y = time * 1.8;
        echo.position.y = 1.56 + 0.3 * Math.cos(time * 2);
      },
    );
    active.visible = !!t && !t.hive;
    if (!t) return;
    active.rotation.y = straight ? 0 : (-id * Math.PI) / 3;
    items.forEach(({ body, light, curtain, sign }, k) => {
      body.visible = (t.id === 0 || t.id === 3) && !(t.cells & (1 << k));
      light.color.set(t.id === 3 ? 0x6bffff : 0xffc052);
      curtain.material.color.copy(light.color);
      sign.rotation.z = time;
      sign.position.y = 1.58 + 0.18 * Math.sin(time * 3);
    });
    lasers.forEach((m) => (m.visible = t.id === 5 || t.id === 6));
    drones.forEach(({ drone, zone, cone, l }, k) => {
      drone.visible = cone.visible = zone.visible = t.id === 1 || t.id === 5;
      const x = scanX(t.tick, k);
      drone.position.set(x, 5, -l);
      drone.rotation.z = -0.18 * Math.cos(t.tick * 0.062 + k * 2.33);
      cone.position.set(x, 2.5, -l);
      zone.position.set(x, 0.05, -l);
    });
    blast.visible = bolt.visible = !!t.charge;
    if (t.charge) {
      const { r, u } = local(id, { x: t.markX, z: t.markZ }, t);
      // Ashfall climbs above the valley floor. Keep the blast visible on
      // the targeted deck, including while its centre slides sideways.
      const height =
        decks[id].find(([start, end]) => r >= start && r <= end)?.[4] ?? 0;
      blast.position.set(u, height + 0.055, -r);
      blast.material.opacity = 0.74 - t.charge * 0.022;
      bolt.position.set(u, height + t.charge * 0.62, -r);
    }
  };
}
