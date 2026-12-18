import * as T from "three";
import {
  beams,
  breaks,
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

// Each region uses a local frame. Buildings, rock and runway markings share instanced draws.
export function frontier(scene: T.Scene) {
  const box = new T.BoxGeometry(),
    stone = new T.IcosahedronGeometry(1, 0),
    spire = new T.ConeGeometry(1, 1, 6);
  const metal = new T.MeshStandardMaterial({
      roughness: 0.65,
      metalness: 0.28,
      flatShading: true,
    }),
    lit = new T.MeshBasicMaterial();
  const temp = new T.Object3D(),
    color = new T.Color();
  const regions = colors.map((accent, i) => {
    const g = new T.Group();
    scene.add(g);
    g.rotation.y = (-i * Math.PI) / 3;
    const detail = new T.Group();
    g.add(detail);
    const data = [box, stone, spire, box, stone].map(
      () => [] as [T.Matrix4, number][],
    );
    function piece(
      k: number,
      c: number,
      x: number,
      y: number,
      r: number,
      w: number,
      h: number,
      d: number,
      z = 0,
      a = 0,
    ) {
      temp.position.set(x, y, -r);
      temp.rotation.set(0, a, z);
      temp.scale.set(w, h, d);
      temp.updateMatrix();
      data[k].push([temp.matrix.clone(), c]);
    }
    const width = i === 2 ? 3 : 5.5;
    function road(a: number, b: number) {
      piece(0, 0x39364a, 0, -0.44, (a + b) / 2, width * 2, 0.86, b - a);
      for (const s of [-1, 1]) {
        piece(
          3,
          accent,
          s * (width - 0.08),
          0.012,
          (a + b) / 2,
          0.11,
          0.025,
          b - a,
        );
        for (let r = a + 1; r < b; r += 2)
          piece(
            0,
            0x121528,
            s * width * 0.5,
            0.013,
            r,
            width - 0.25,
            0.014,
            0.061,
          );
      }
      if (i === 2 && b < 95)
        for (let x = -2.5; x < 3; x += 0.55)
          piece(3, accent, x, 0.035, b - 0.52, 0.31, 0.024, 0.8);
    }
    let cursor = 39;
    if (i === 2)
      for (const [a, b] of breaks) {
        road(cursor, a);
        cursor = b;
      }
    road(cursor, 100);
    piece(0, 0x2a233b, 0, -0.76, 99, 14, 1.45, 13);
    piece(0, 0x343146, side(i) * 9, -0.21, 59, 14, 0.37, 3.7);
    piece(1, 0x41355c, side(i) * 14, -2.95, 59, 4, 3.2, 4);
    piece(0, 0x26203f, side(i) * 14, -0.16, 59, 5, 0.29, 5);
    for (let j = 0; j < 48; j++) {
      const r = 42 + 1.29 * j,
        h = 4 + 7 * Math.abs(Math.sin(j * 4.52 + i)),
        s = j % 2 ? 1 : -1,
        x = s * (10.9 + 1.7 * Math.sin(j * 35));
      if (Math.abs(r - 59) < 4) continue;
      piece(1, 0x282039, x, -4, r, 4, h * 0.49, 4, j);
      if (i === 0) {
        piece(
          0,
          0x3b364b,
          x + s * 1.5,
          h / 2,
          r,
          3,
          h,
          2.46,
          j % 4 === 0 ? 0.23 : 0,
        );
        for (let k = 1; k < h; k += 1.6)
          piece(
            3,
            j % 5 ? 0xcb9262 : accent,
            x - s * 0.05,
            k,
            r,
            0.09,
            0.11,
            1.62,
          );
        if (j % 7 === 0) piece(0, 0x1e2135, 0, 9, r, 19, 0.62, 1, -0.084);
      } else if (i === 1) {
        piece(2, 0x472047, x, h * 0.32, r, 1, h, 1, s * 0.27);
        for (let k = 0; k < 6; k++)
          piece(
            1,
            [0xab3179, 0x73327f, 0xf77187][k % 3],
            x + Math.cos(k * 2.4) * 2,
            h * 0.7 + Math.sin(k),
            r + k * 0.53,
            2.35,
            1.49,
            2.2,
            k,
          );
      } else if (i === 2) {
        piece(1, 0x42364b, x + s * 6, h * 0.47 - 1, r, 2, 3, 2, j);
        piece(2, 0xd38c43, x + s * 6, h * 0.47, r, 1.3, h, 1.3, j);
      } else if (i === 3) {
        piece(2, 0x4779aa, x + s * 2, h * 0.19, r, 1.74, h, 1.3, 0.31 * s);
      } else if (i === 4) {
        piece(2, 0x372239, x + s * 4, 1, r, 4, h * 2, 4, s * 0.24);
        piece(3, 0xff502b, x + s * 2, 0.44, r, 0.34, h * 0.68, 0.44, s * 0.25);
      } else {
        piece(0, 0x211c31, s * 6, 3, r, 1, 8, 3);
        piece(1, 0x39324c, x, 7, r, 6, 5, 5, j);
        piece(0, 0x282136, 0, 7.55, r, 14, 0.73, 2.7);
        if (j % 2 === 0) piece(3, accent, 0, 7.13, r, 8, 0.09, 0.2);
      }
    }
    // Drift Nine is nose-down in the ice. Its torn wings span the runway.
    if (i === 3) {
      piece(0, 0x827f96, 0, 9, 97, 34, 0.77, 5, 0.16, 0.15);
      for (let k = 0; k < 9; k++) {
        piece(
          1,
          k % 3 ? 0xb6b3cd : 0x30334d,
          1,
          7 + k * 0.35,
          104 - k * 1.5,
          4.7 - k * 0.18,
          3,
          3.22,
          0.2,
        );
        piece(0, 0x363545, 1, 8, 97, 1, 5, 6, 0.72, k);
      }
      for (const s of [-1, 1]) {
        piece(1, 0x25283e, s * 7, 8 + s, 94, 2.15, 2.15, 5);
        piece(4, accent, s * 7, 8 + s, 90, 1.43, 1.43, 0.59);
      }
    }
    for (let j = 0; j < 9; j++) {
      const a = j * 0.24 * Math.PI;
      piece(
        3,
        accent,
        Math.cos(a) * 4.7,
        Math.sin(a) * 4.7 + 1,
        97,
        0.14,
        3.9,
        0.14,
        a,
      );
    }
    for (const s of [-1, 1]) piece(3, accent, s * 4.6, 1, 97, 0.18, 2, 0.2);
    [box, stone, spire, box, stone].forEach((shape, k) => {
      if (!data[k].length) return;
      const m = new T.InstancedMesh(shape, k > 2 ? lit : metal, data[k].length);
      data[k].forEach(([matrix, c], j) => {
        m.setMatrixAt(j, matrix);
        m.setColorAt(j, color.set(c));
      });
      (k === 1 || k === 2 ? detail : g).add(m);
    });
    const lamp = new T.PointLight(accent, 60, 16);
    lamp.position.set(0, 3, -66);
    g.add(lamp);
    const echo = new T.Mesh(
      new T.OctahedronGeometry(0.82),
      new T.MeshBasicMaterial({ color: 0xffe8b9 }),
    );
    echo.position.set(side(i) * 14, 1.56, -59);
    g.add(echo);
    return { g, echo, detail, lamp };
  });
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
    const m = mesh(new T.TorusGeometry(1.57, 0.145, 6, 32), 0xffcc54);
    m.position.set(laneX(k), 1.52, -r);
    return m;
  });
  const lasers = beams.map((b) => {
    const m = mesh(new T.BoxGeometry(11, 0.16, 0.2), 0xff363a);
    m.position.set(0, 0.59, -b);
    return m;
  });
  const drones = lights.map((l) => {
    const drone = mesh(stone, 0xf64950);
    drone.scale.set(0.87, 0.43, 0.64);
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
  return (p: Body, me: Profile, time: number) => {
    const t = p.trial,
      id = t ? course(t) : sector(p.x, p.z);
    const far = Math.hypot(p.x, p.z) > 43;
    flakes.visible = far;
    if (far) {
      flakes.position.set(p.x, 4 + Math.sin(time) * 3, p.z);
      flakes.rotation.y = time * 0.14;
      flakes.material.color.set(colors[id]);
    }
    regions.forEach(({ g, echo, detail, lamp }, j) => {
      lamp.visible = far && j === id;
      lamp.intensity = 90 + 30 * Math.sin(time * 2);
      g.visible = !far || j === id;
      detail.visible =
        (far && j === id) || (Math.hypot(p.x, p.z) > 20 && j === id);
      echo.visible = !me.relics?.includes(j);
      echo.rotation.y = time * 1.8;
      echo.position.y = 1.56 + 0.3 * Math.cos(time * 2);
    });
    active.visible = !!t;
    if (!t) return;
    active.rotation.y = (-id * Math.PI) / 3;
    items.forEach((m, k) => {
      m.visible = (t.id === 0 || t.id === 3) && !(t.cells & (1 << k));
      m.rotation.z = time;
    });
    lasers.forEach((m) => (m.visible = t.id === 5 || t.id === 6));
    drones.forEach(({ drone, zone, cone, l }, k) => {
      drone.visible = cone.visible = zone.visible = t.id === 1 || t.id === 5;
      const x = scanX(t.tick, k);
      drone.position.set(x, 5, -l);
      cone.position.set(x, 2.5, -l);
      zone.position.set(x, 0.05, -l);
    });
    blast.visible = bolt.visible = !!t.charge;
    if (t.charge) {
      const { r, u } = local(id, { x: t.markX, z: t.markZ });
      blast.position.set(u, 0.055, -r);
      blast.material.opacity = 0.74 - t.charge * 0.022;
      bolt.position.set(u, t.charge * 0.62, -r);
    }
  };
}
