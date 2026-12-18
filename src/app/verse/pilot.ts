import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loot } from "./game";

import type { Surfaces } from "./planet";
// A pressure garment lofted around an anatomical profile. Seams and compressive
// folds vary around the joint instead of repeating a cylinder on each limb.
function garment(profile: number[][], wrinkles = 0.04) {
  const g = new T.PlaneGeometry(1, 1, 28, 36),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = Math.floor(i / 29) / 36,
      a = ((i % 29) * Math.PI) / 14;
    const n = v * (profile.length - 1),
      k = Math.min(profile.length - 2, Math.floor(n));
    const [y, w, d, z] = profile[k].map(
      (x, j) => x + (profile[k + 1][j] - x) * (n - k),
    );
    const fold =
      1 +
      wrinkles *
        (Math.sin(58 * v + 1.7 * Math.cos(3 * a + v * 8)) +
          0.6 * Math.cos(39 * v + 3 * Math.sin(a * 2 + v * 5)) +
          0.2 * Math.sin(120 * v));
    const curve = (s: number) =>
      Math.sign(s) * Math.pow(Math.abs(s), 0.86) * fold;
    p.setXYZ(i, w * curve(Math.sin(a)), y, z + d * curve(Math.cos(a)));
  }
  g.computeVertexNormals();
  return g;
}
// Bake panels, seams, hoses and seals into a single draw per articulated segment.
import { eva } from "./eva";
export function pilotFactory(scene: T.Scene, mat: Surfaces) {
  const suit = new T.MeshStandardMaterial({
    vertexColors: true,
    ...mat.cloth,
    roughness: 0.86,
    metalness: 0.16,
    normalScale: new T.Vector2(0.43, 0.43),
    side: T.DoubleSide,
  });
  const shell = new T.SphereGeometry(1, 20, 14);
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.17);
  const cuff = new T.CylinderGeometry(1, 1, 1, 16);
  const white = 0xe4e5f1,
    graphite = 0x21263b,
    seal = 0x414861,
    copper = 0xe56f28;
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
    rotation = 0,
  ) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone();

    g.scale(w, h, d);
    g.rotateZ(rotation);
    g.translate(x, y, z);
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3),
      c = new T.Color(color);
    for (let i = 0; i < count; i++) {
      const a = g.attributes.position;
      const shade =
        0.86 +
        0.115 *
          Math.sin(89 * a.getY(i) + Math.sin(a.getX(i) * 33) + a.getZ(i) * 19);
      c.toArray(colors, i * 3);
      for (let j = 0; j < 3; j++) colors[3 * i + j] *= shade;
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function bake() {
    const g = mergeGeometries(parts);
    parts.splice(0).forEach((o) => o.dispose());
    return g;
  }
  function cloth(profile: number[][], color = white, fold = 0.04) {
    add(garment(profile, fold), color, 0, 0, 0, 1, 1, 1);
  }
  cloth(
    [
      [2.104, 0.005, 0.005, 0],
      [2.09, 0.11, 0.12, 0],
      [2.04, 0.17, 0.184, 0],
      [1.962, 0.21, 0.222, 0],
      [1.85, 0.217, 0.23, 0],
      [1.756, 0.193, 0.201, 0],
      [1.707, 0.17, 0.175, 0],
    ],
    white,
    0,
  );
  for (const [y, r, h, c] of [
    [1.69, 0.225, 0.066, graphite],
    [1.716, 0.224, 0.015, white],
    [1.73, 0.202, 0.026, seal],
    [1.813, 0.218, 0.014, seal],
    [1.987, 0.203, 0.017, seal],
  ]) {
    add(cuff, c, 0, y, 0, r, h, r * 1.056);
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++)
      add(
        cuff,
        [graphite, seal, graphite, copper][j],
        s * (0.212 + j * 0.013),
        1.894,
        0,
        0.096 - j * 0.021,
        0.019,
        0.096 - j * 0.021,
        Math.PI / 2,
      );
    add(round, graphite, s * 0.116, 1.9, 0.192, 0.053, 0.127, 0.028, s * 0.09);
  }
  add(shell, graphite, 0, 1.914, -0.09, 0.212, 0.199, 0.201);
  const helmet = bake();
  cloth([
    [1.696, 0.201, 0.159, 0],
    [1.616, 0.319, 0.21, 0],
    [1.49, 0.301, 0.22, -0.01],
    [1.33, 0.267, 0.184, 0],
    [1.18, 0.244, 0.16, 0],
    [1.02, 0.256, 0.182, 0],
    [0.93, 0.23, 0.165, 0],
  ]);
  const lining = bake();
  for (const s of [-1, 1]) {
    add(round, seal, s * 0.225, 1.52, -0.155, 0.086, 0.33, 0.079, -s * 0.16);
    add(round, graphite, s * 0.247, 1.65, -0.085, 0.12, 0.068, 0.18);
    add(round, 0xc0faff, s * 0.247, 1.65, -0.189, 0.09, 0.032, 0.034);
    add(round, graphite, s * 0.166, 1.34, -0.201, 0.074, 0.16, 0.12);
    const path = new T.CatmullRomCurve3(
      [
        [0.151, 1.34, -0.28],
        [0.185, 1.16, -0.259],
        [0.305, 1.086, -0.05],
        [0.294, 1.23, 0.246],
      ].map(([x, y, z]) => new T.Vector3(x * s, y, z)),
    );
    add(new T.TubeGeometry(path, 23, 0.026, 7), seal, 0, 0, 0, 1, 1, 1);
  }
  add(round, graphite, 0, 1.36, 0.255, 0.55, 0.688, 0.24);
  add(round, white, 0, 1.36, 0.339, 0.51, 0.591, 0.173);
  add(round, seal, 0, 1.41, 0.43, 0.378, 0.322, 0.035);
  for (let j = 0; j < 6; j++)
    add(round, graphite, 0, 1.32 + j * 0.037, 0.453, 0.32, 0.02, 0.018);
  add(round, copper, 0, 1.157, 0.433, 0.31, 0.056, 0.032);
  add(round, graphite, 0, 1.398, -0.224, 0.366, 0.265, 0.076);
  for (const side of [-1, 1]) {
    add(cuff, seal, 0.28 * side, 1.32, 0.237, 0.069, 0.406, 0.069);
    add(cuff, white, 0.28 * side, 1.345, 0.237, 0.075, 0.31, 0.075);
    add(round, 0x57ffff, side * 0.125, 1.46, -0.269, 0.084, 0.047, 0.028);
    for (let j = 0; j < 10; j++)
      add(
        shell,
        graphite,
        side * (0.26 + 0.083 * Math.sin(j * 0.34)),
        1.18 - 0.12 * Math.sin(j * 0.34),
        0.24 - 0.048 * j,
        0.055,
        0.059,
        0.046,
      );
  }
  // Reinforced life-support module, telemetry strips and insulated oxygen lines.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      add(
        cuff,
        i === 4 ? copper : graphite,
        s * 0.277,
        1.19 + i * 0.046,
        0.268,
        0.076,
        0.014,
        0.077,
      );
    add(round, seal, s * 0.23, 1.38, 0.425, 0.036, 0.424, 0.035);
    for (let k = 0; k < 4; k++)
      add(
        round,
        k === 3 ? copper : 0x62ffff,
        s * (0.057 + k * 0.041),
        1.62,
        0.43,
        0.03,
        0.019,
        0.022,
      );
    for (let k = 0; k < 3; k++)
      add(
        round,
        white,
        s * 0.128,
        1.11 + k * 0.019,
        0.433,
        0.109,
        0.011,
        0.021,
      );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      add(
        round,
        0x8f999d,
        side * 0.231,
        1.155 + 0.104 * j,
        0.449,
        0.016,
        0.02,
        0.02,
      );
    add(round, graphite, side * 0.248, 1.32, 0.413, 0.024, 0.24, 0.06);
    add(round, white, side * 0.287, 1.659, 0.108, 0.091, 0.063, 0.18);
    add(round, 0x83ffff, side * 0.286, 1.662, 0.204, 0.065, 0.034, 0.015);
  }
  const pack = bake();
  const panel = document.createElement("canvas");
  panel.width = 512;
  panel.height = 192;
  const ink = panel.getContext("2d")!;
  ink.fillStyle = "#121b21";
  ink.fillRect(0, 0, 512, 192);
  ink.fillStyle = "#e2daca";
  ink.font = "900 92px monospace";
  ink.fillText("MUKTI", 24, 100);
  ink.fillStyle = "#fa9531";
  ink.fillText("07", 364, 100);
  ink.fillStyle = "#8ceada";
  ink.font = "bold 30px monospace";
  ink.fillText("EVA    //    KEPLER   R&D", 26, 162);
  const tex = new T.CanvasTexture(panel);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const tag = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: 0x777777,
  });
  cloth(
    [
      [1.09, 0.244, 0.161, 0],
      [1, 0.266, 0.188, 0],
      [0.94, 0.255, 0.18, 0.02],
      [0.83, 0.201, 0.156, 0.02],
    ],
    seal,
  );
  add(cuff, graphite, 0, 1.036, 0, 0.277, 0.071, 0.209);
  for (const s of [-1, 1]) {
    add(round, seal, 0.261 * s, 1.012, 0, 0.094, 0.15, 0.21);
    add(round, 0xac754c, 0.273 * s, 1.034, 0.102, 0.073, 0.04, 0.029);
  }
  const belt = bake();
  cloth([
    [0.084, 0.081, 0.09, 0],
    [0.026, 0.14, 0.161, 0.012],
    [-0.081, 0.137, 0.154, 0],
    [-0.16, 0.13, 0.14, -0.01],
    [-0.278, 0.114, 0.125, -0.016],
    [-0.358, 0.111, 0.113, -0.009],
    [-0.436, 0.097, 0.106, 0],
  ]);
  for (const y of [-0.14, -0.292])
    add(
      cuff,
      seal,
      0,
      y,
      0,
      y === -0.14 ? 0.142 : 0.124,
      0.035,
      y === -0.14 ? 0.158 : 0.136,
    );
  add(round, 0xb1b4b6, 0, -0.224, 0.129, 0.154, 0.162, 0.048);
  add(round, seal, 0, -0.17, 0.154, 0.149, 0.018, 0.023);
  add(shell, graphite, 0, -0.424, 0, 0.116, 0.132, 0.117);
  const thigh = bake();
  cloth([
    [0.03, 0.101, 0.114, 0],
    [-0.06, 0.112, 0.127, 0.007],
    [-0.158, 0.115, 0.13, 0.014],
    [-0.265, 0.091, 0.107, 0.019],
    [-0.338, 0.096, 0.116, 0],
    [-0.405, 0.113, 0.127, 0],
  ]);
  add(round, seal, 0, -0.015, -0.108, 0.162, 0.184, 0.08);
  for (const y of [-0.094, -0.26, -0.311])
    add(
      cuff,
      seal,
      0,
      y,
      0.012,
      y === -0.094 ? 0.121 : 0.106,
      0.022,
      y === -0.094 ? 0.139 : 0.12,
    );
  cloth(
    [
      [-0.309, 0.105, 0.12, 0.009],
      [-0.361, 0.116, 0.159, -0.026],
      [-0.424, 0.126, 0.193, -0.066],
      [-0.457, 0.127, 0.202, -0.064],
    ],
    0x696979,
    0.013,
  );
  add(round, graphite, 0, -0.461, -0.069, 0.253, 0.051, 0.407);
  for (let j = 0; j < 7; j++)
    add(round, seal, 0, -0.488, -0.235 + j * 0.055, 0.247, 0.02, 0.032);
  const boot = bake();
  cloth([
    [0.103, 0.052, 0.064, 0],
    [0.061, 0.116, 0.125, 0],
    [-0.046, 0.121, 0.126, 0],
    [-0.131, 0.102, 0.116, 0.002],
    [-0.213, 0.092, 0.1, 0.007],
    [-0.301, 0.084, 0.096, 0.013],
  ]);
  add(cuff, 0xc16d31, 0, -0.13, 0, 0.114, 0.046, 0.126);
  add(shell, seal, 0, -0.31, 0, 0.094, 0.094, 0.1);
  const upper = bake();
  cloth(
    [
      [0.078, 0.105, 0.12, 0],
      [0, 0.13, 0.148, 0],
      [-0.132, 0.129, 0.146, 0],
      [-0.22, 0.111, 0.119, 0],
    ],
    0x181627,
    0.017,
  );
  const sleeve = bake();
  cloth([
    [0.018, 0.078, 0.091, 0],
    [-0.063, 0.096, 0.112, 0],
    [-0.165, 0.093, 0.106, 0],
    [-0.252, 0.072, 0.083, 0],
  ]);
  add(cuff, graphite, 0, -0.239, 0, 0.11, 0.074, 0.121);
  add(cuff, copper, 0, -0.265, 0, 0.113, 0.03, 0.125);
  add(shell, graphite, 0, -0.357, -0.016, 0.094, 0.131, 0.108);
  add(shell, white, 0, -0.31, -0.016, 0.099, 0.094, 0.102);
  for (let n = 0; n < 4; n++)
    add(round, seal, -0.066 + n * 0.044, -0.433, -0.067, 0.035, 0.113, 0.077);
  const glove = bake();
  add(round, graphite, 0, -0.38, -0.139, 0.145, 0.161, 0.49);
  add(round, seal, 0, -0.36, -0.331, 0.195, 0.15, 0.197);
  for (let i = 0; i < 4; i++)
    add(round, 0x66ffff, 0, -0.345, -0.3 - i * 0.048, 0.205, 0.062, 0.017);
  const blaster = bake();
  const visor = new T.MeshPhysicalMaterial({
    color: 0xba8345,
    roughness: 0.105,
    metalness: 0.96,
    envMap: mat.hdr,
    envMapIntensity: 5,
    clearcoat: 1,
  });
  let shirt: T.Group | undefined,
    loading = false,
    disposed = false;
  function release(o: T.Group) {
    o.traverse((m) => {
      if (m instanceof T.Mesh) {
        m.geometry.dispose();
        m.material.map?.dispose();
        m.material.dispose();
      }
    });
  }
  async function load() {
    loading = true;
    const { GLTFLoader } =
      await import("three/examples/jsm/loaders/GLTFLoader.js");
    const model = await new GLTFLoader().loadAsync("/mukti/suit.glb");
    if (disposed) {
      release(model.scene);
      return;
    }
    shirt = model.scene;
    shirt.rotation.y = Math.PI;
    shirt.position.y = 1.387;
    shirt.scale.set(1.29, 0.904, 2.04);
  }
  let astronaut: Awaited<ReturnType<typeof eva>> | undefined;
  void eva(mat)
    .then((rig) => {
      if (disposed) rig.dispose();
      else astronaut = rig;
    })
    .catch(console.warn);
  function pilot(local = false) {
    const body = new T.Group();
    body.scale.set(0.837, 1, 0.91);
    scene.add(body);
    function mesh(
      parent: T.Group,
      geometry: T.BufferGeometry,
      x = 0,
      y = 0,
      z = 0,
      mat: T.Material = suit,
    ) {
      const m = new T.Mesh(geometry, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }
    mesh(body, helmet);
    mesh(body, belt);
    mesh(body, shell, 0, 1.916, -0.109, visor).scale.set(0.202, 0.179, 0.202);
    const under = mesh(body, lining);
    const torso = mesh(body, pack);
    const badge = mesh(
      body,
      new T.PlaneGeometry(0.34, 0.131),
      0,
      1.504,
      0.468,
      tag,
    );
    const weapon = mesh(body, blaster);
    const trim = new T.MeshStandardMaterial({ roughness: 0.46 });
    const shoulders = [-1, 1].map((side) => {
      const leg = mesh(body, thigh, 0.137 * side, 0.93);
      const shin = mesh(body, boot, 0.137 * side, 0.5);
      const arm = mesh(body, upper, 0.36 * side, 1.58);
      const fabric = mesh(body, sleeve);
      const hand = mesh(body, glove, 0.4 * side, 1.28);
      const pad = mesh(body, shell, 0.345 * side, 1.568, 0, trim);
      pad.scale.set(0.12, 0.115, 0.139);
      return { leg, shin, arm, hand, pad, side, fabric };
    });
    const fallback = body.children.filter((o) => o !== weapon);
    const grip = new T.Vector3();
    let airMix = 0,
      aimMix = 0;
    let tee: T.Group | undefined;
    function pose(
      index: number,
      stride: number,
      air: boolean,
      shoot: boolean,
      slash = 0,
      roll = 0,
      land = 0,
      t = 0,
      run = false,
      armed = false,
      lance = false,
      vy = 0,
      mantle = 0,
      phase = 0,
      weight = 0,
      pitch = 0,
    ) {
      weapon.visible = armed;
      weapon.scale.z = lance ? 1.5 : 1;
      airMix += ((air ? 1 : 0) - airMix) * 0.28;
      aimMix += ((shoot ? 1 : 0) - aimMix) * 0.35;
      body.rotation.x +=
        ((roll ? -0.45 : mantle ? -0.3 : run ? -0.11 : land ? -0.12 : 0) -
          body.rotation.x) *
        0.32;
      body.rotation.z +=
        ((roll ? 0.24 : stride * 0.025) - body.rotation.z) * 0.32;
      body.position.y +=
        0.006 * Math.sin(t * 2.4) - 0.014 * land - (roll ? 0.095 : 0);
      if (index === 3 && !tee) {
        if (shirt) {
          tee = shirt.clone();
          body.add(tee);
        } else if (!loading) void load().catch(console.error);
      }
      if (local && astronaut) {
        const rig = astronaut;
        if (!rig.scene.parent) body.add(rig.scene);
        const detailed = index !== 3;
        rig.scene.visible = detailed;
        fallback.forEach((o) => (o.visible = !detailed));
        if (detailed) {
          badge.visible = torso.visible = true;
          torso.scale.z = 1.18;
          badge.position.z = 0.553;
          if (tee) tee.visible = false;
          rig.pose(
            index,
            stride,
            airMix,
            armed,
            shoot ? 1 : 0,
            slash,
            land,
            t,
            run,
            vy,
            roll,
            mantle,
            phase,
            weight,
            pitch,
          );
          if (armed) {
            rig.hand.getWorldPosition(grip);
            weapon.position.copy(body.worldToLocal(grip));
            weapon.position.y += 0.38;
            weapon.rotation.set(pitch, 0, 0);
          }
          return;
        }
      }
      const wearing = index === 3 && !!tee;
      badge.visible = torso.visible = under.visible = !wearing;
      if (tee) tee.visible = wearing;
      trim.color.set(loot[index].color);
      for (const { leg, shin, arm, hand, pad, side, fabric } of shoulders) {
        const swing = side * stride;
        const hip = T.MathUtils.lerp(
          swing * (run ? 0.74 : 0.51) + land * 0.056,
          side * 0.48 + (vy > 0 ? 0.45 : 0.14),
          airMix,
        );
        const knee = T.MathUtils.lerp(
          Math.max(0, -swing) * 0.96 + 0.09 + land * 0.115,
          0.72 + side * 0.24,
          airMix,
        );
        const rest = (1 - airMix) * (1 - Math.abs(stride));
        leg.rotation.set(hip, -side * 0.095, rest * side * 0.1);
        shin.rotation.y = -side * 0.13;
        shin.rotation.z = rest * side * 0.065;

        shin.position.set(
          leg.position.x + rest * side * 0.043,
          0.93 - 0.43 * Math.cos(hip),
          -0.43 * Math.sin(hip),
        );
        shin.rotation.x = hip - knee;
        const a =
          armed && side === 1
            ? slash
              ? 0.3 + 1.95 * Math.sin(slash * 0.21)
              : 0.96 + 0.49 * aimMix
            : (-airMix * (vy > 0 ? 0.23 : 0.66) -
                swing * 0.55 +
                mantle * 0.16) *
              (wearing ? 0.5 : 1);
        pad.visible = !wearing;
        const lean = side * (wearing ? 0.28 : 0.135);
        arm.position.x = side * (wearing ? 0.315 : 0.355);
        arm.rotation.set(a, 0, lean);
        fabric.visible = wearing;
        fabric.position.copy(arm.position);
        fabric.rotation.copy(arm.rotation);
        hand.position.copy(arm.position);
        hand.position.x += 0.307 * Math.sin(lean);
        hand.position.y -= 0.307 * Math.cos(a) * Math.cos(lean);
        hand.position.z -= 0.307 * Math.sin(a) * Math.cos(lean);
        hand.rotation.set(
          a + 0.23 + (armed ? 0 : Math.abs(stride) * 0.35),
          0,
          lean * 0.3,
        );
        if (side === 1) {
          weapon.position.copy(hand.position);
          weapon.rotation.copy(hand.rotation);
          weapon.rotation.x -= 1.57;
          weapon.position.y -= 0.36 * Math.cos(hand.rotation.x) - 0.36;
          weapon.position.z -= 0.36 * Math.sin(hand.rotation.x);
        }
      }
    }
    return { body, pose };
  }
  return {
    pilot,
    dispose() {
      disposed = true;
      astronaut?.dispose();
      tex.dispose();
      tag.dispose();
      if (shirt) release(shirt);
    },
  };
}
