import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { loot } from "./game";

// Bake panels, seams, hoses and seals into a single draw per articulated segment.
export function pilotFactory(scene: T.Scene) {
  const suit = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    metalness: 0.22,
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
    g.deleteAttribute("uv");
    g.scale(w, h, d);
    g.rotateZ(rotation);
    g.translate(x, y, z);
    const count = g.attributes.position.count,
      colors = new Float32Array(count * 3),
      c = new T.Color(color);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(g);
  }
  function bake() {
    const g = mergeGeometries(parts);
    parts.splice(0).forEach((o) => o.dispose());
    return g;
  }
  add(shell, white, 0, 1.99, 0, 0.327, 0.331, 0.333);
  add(cuff, graphite, 0, 1.701, 0, 0.259, 0.095, 0.245);
  add(cuff, white, 0, 1.727, 0, 0.27, 0.044, 0.26);
  add(round, graphite, 0, 2.015, 0.311, 0.248, 0.097, 0.045);
  add(round, 0x46ffff, 0, 2.015, 0.338, 0.164, 0.026, 0.012);
  for (const side of [-1, 1]) {
    add(
      cuff,
      graphite,
      0.302 * side,
      1.97,
      0,
      0.141,
      0.073,
      0.143,
      Math.PI / 2,
    );
    add(cuff, white, 0.341 * side, 1.97, 0, 0.108, 0.03, 0.114, Math.PI / 2);
    add(cuff, copper, 0.36 * side, 1.97, 0, 0.057, 0.015, 0.057, Math.PI / 2);
    for (let i = 0; i < 4; i++)
      add(
        round,
        graphite,
        side * 0.114,
        1.89 + i * 0.022,
        0.3,
        0.04,
        0.01,
        0.032,
      );
  }
  add(shell, graphite, 0, 1.997, -0.111, 0.321, 0.271, 0.293);
  const helmet = bake();
  add(round, white, 0, 1.343, 0, 0.612, 0.69, 0.425);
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
  const pack = bake();
  add(round, seal, 0, 0.945, 0, 0.584, 0.21, 0.38);
  add(round, graphite, 0, 1.019, 0, 0.635, 0.118, 0.49);
  for (const s of [-1, 1]) {
    add(round, seal, 0, 1.013, s * 0.249, 0.146, 0.086, 0.023);
    add(round, copper, 0, 1.013, s * 0.265, 0.068, 0.021, 0.014);
  }
  for (const n of [-1, 1])
    add(round, white, n * 0.285, 0.927, 0.011, 0.112, 0.185, 0.26);
  const belt = bake();
  add(shell, white, 0, -0.191, 0, 0.152, 0.254, 0.172);
  for (let j = 0; j < 6; j++)
    add(
      cuff,
      j === 5 ? graphite : white,
      0,
      -0.085 - j * 0.047,
      0,
      0.141 + 0.01 * Math.sin(j),
      0.063,
      0.16,
    );
  add(shell, seal, 0, -0.408, 0, 0.138, 0.127, 0.137);
  const thigh = bake();
  add(cuff, white, 0, -0.195, 0, 0.128, 0.345, 0.14);
  add(round, white, 0, -0.025, -0.115, 0.192, 0.18, 0.088);
  add(cuff, copper, 0, -0.16, 0, 0.132, 0.047, 0.145);
  for (let j = 0; j < 4; j++)
    add(cuff, seal, 0, -0.269 - j * 0.025, 0, 0.136, 0.022, 0.147);
  add(round, white, 0, -0.366, -0.068, 0.281, 0.174, 0.425);
  add(round, graphite, 0, -0.451, -0.068, 0.296, 0.071, 0.449);
  add(round, seal, 0, -0.382, -0.245, 0.264, 0.11, 0.09);
  const boot = bake();
  add(shell, white, 0, -0.131, 0, 0.12, 0.221, 0.133);
  add(cuff, copper, 0, -0.146, 0, 0.122, 0.055, 0.135);
  add(shell, seal, 0, -0.312, 0, 0.1, 0.108, 0.11);
  const upper = bake();
  add(shell, 0x131222, 0, -0.121, 0, 0.13, 0.226, 0.153);
  add(cuff, 0x181627, 0, -0.166, 0, 0.132, 0.128, 0.155);
  add(cuff, 0x41394b, 0, -0.224, 0, 0.134, 0.015, 0.157);
  const sleeve = bake();
  add(cuff, white, 0, -0.143, 0, 0.103, 0.25, 0.113);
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
  const visor = new T.ShaderMaterial({
    vertexShader: `varying vec3 n; void main(){ n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 n;void main(){vec3 v=normalize(n);float y=v.y+.13;
    vec3 c=mix(vec3(.035,.045,.095),vec3(.24,.116,.36),smoothstep(0.,.7,y));
    c+=vec3(1.,.52,.17)*exp(-abs(y)*6.)+vec3(.51,.81,1.)*pow(1.-abs(v.z),3.);
    c+=vec3(.15,.15,.24)*smoothstep(.3,.35,y)*(1.-smoothstep(.45,.6,y))*smoothstep(.12,.22,v.x);
    c+=vec3(.97,.95,1.)*pow(max(dot(v,normalize(vec3(-.55,.58,.53))),0.),72.);
    gl_FragColor=vec4(c,1.);}`,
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
  function pilot() {
    const body = new T.Group();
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
      parent.add(m);
      return m;
    }
    mesh(body, helmet);
    mesh(body, belt);
    mesh(body, shell, 0, 1.997, -0.124, visor).scale.set(0.302, 0.255, 0.305);
    const torso = mesh(body, pack);
    const weapon = mesh(body, blaster);
    const trim = new T.MeshStandardMaterial({ roughness: 0.46 });
    const shoulders = [-1, 1].map((side) => {
      const leg = mesh(body, thigh, 0.165 * side, 0.905);
      const shin = mesh(body, boot, 0.165 * side, 0.495);
      const arm = mesh(body, upper, 0.36 * side, 1.58);
      const fabric = mesh(body, sleeve);
      const hand = mesh(body, glove, 0.4 * side, 1.28);
      const pad = mesh(body, shell, 0.35 * side, 1.549, 0, trim);
      pad.scale.set(0.137, 0.14, 0.144);
      return { leg, shin, arm, hand, pad, side, fabric };
    });
    mesh(body, round, 0, 2.262, 0, trim).scale.set(0.177, 0.113, 0.29);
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
    ) {
      weapon.visible = armed;
      weapon.scale.z = lance ? 1.5 : 1;
      body.rotation.x = roll ? -0.68 : run ? -0.18 : land ? -0.155 : 0;
      body.rotation.z = roll ? 0.34 : 0;
      body.position.y +=
        0.009 * Math.sin(t * 2.4) - 0.022 * land - (roll ? 0.2 : 0);
      body.rotation.y += slash ? 0.16 * Math.sin(slash * 0.45) : 0;
      if (index === 3 && !tee) {
        if (shirt) {
          tee = shirt.clone();
          body.add(tee);
        } else if (!loading) void load().catch(console.error);
      }
      const wearing = index === 3 && !!tee;
      torso.visible = !wearing;
      if (tee) tee.visible = wearing;
      trim.color.set(loot[index].color);
      for (const { leg, shin, arm, hand, pad, side, fabric } of shoulders) {
        const swing = side * stride;
        const hip = air ? side * 0.56 + 0.28 : swing * 0.61;
        const knee = air ? 0.81 : Math.max(0, -swing) * 0.84 + 0.09;
        leg.rotation.x = hip;
        shin.position.set(
          leg.position.x,
          0.905 - 0.41 * Math.cos(hip),
          -0.41 * Math.sin(hip),
        );
        shin.rotation.x = hip - knee;
        const a =
          armed && side === 1
            ? slash
              ? 0.3 + 1.95 * Math.sin(slash * 0.21)
              : shoot
                ? 1.68
                : 1.17
            : (air ? -0.38 : -swing * 0.55) * (wearing ? 0.5 : 1);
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
      if (shirt) release(shirt);
    },
  };
}
