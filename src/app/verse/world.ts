import { pilotFactory } from "./pilot";
import { frontier } from "./frontier";
import { combat } from "./combat";
import * as T from "three";
import { stations, gems, gaps, loot, Body, Snapshot, distance } from "./game";

const tau = Math.PI * 2;
const skyShader = `
varying vec3 ray;
void main(){
 vec3 d=normalize(ray);
 float h=max(d.y,0.);
 vec3 sky=mix(vec3(.99,.38,.59),vec3(.36,.16,.66),smoothstep(-.04,.14,h));
 sky=mix(sky,vec3(.035,.018,.125),smoothstep(.04,.46,h));
 vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
 float mist=sin(uv.x*9.+sin(uv.y*13.))+sin(uv.x*15.-uv.y*50.)*.4;
 sky+=vec3(.12,.045,.17)*mist*exp(-abs(h-.21)*8.);
 vec2 star=uv*185.;
 float rnd=fract(sin(dot(floor(star),vec2(123.45,67.89)))*43758.54);
 sky+=smoothstep(.937,1.,rnd)*smoothstep(.03,.22,h)*(1.-smoothstep(0.,.22,length(fract(star)-.5)));
 vec2 p=uv-vec2(0.,.178);
 p.y-=p.x*.17;
 float r=length(p);
 float ring=abs(r-.085);
 sky+=vec3(.55,.32,.68)*exp(-ring*32.)+vec3(1.,.9,.82)*exp(-ring*380.);
 sky=mix(vec3(.036,.012,.085)+.1*pow(r/.085,5.),sky,smoothstep(.078,.086,r));
 float disk=length(p*vec2(1.,6.));
 float glow=exp(-abs(p.y)*105.)+exp(-abs(disk-.154)*120.);
 sky+=vec3(1.,.68,.42)*glow*exp(-abs(p.x)*3.)*smoothstep(.073,.103,r);
 sky=mix(sky,vec3(.049,.021,.14)+sky*.09,smoothstep(.03,.6,-d.y));
 gl_FragColor=vec4(sky,1.);
}`;

export function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.12, 260);
  const fog = new T.FogExp2(0xaa6add, 0.014);
  scene.fog = fog;
  const sky = new T.Mesh(
    new T.SphereGeometry(211, 40, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: skyShader,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);
  scene.add(new T.HemisphereLight(0xffeeff, 0x9988ff, 1.7));
  const sun = new T.DirectionalLight(0xffcfec, 2.1);
  sun.position.set(-14, 22, -10);
  scene.add(sun);
  const rim = new T.DirectionalLight(0x83caff, 1.1);
  rim.position.set(3, 6, 8);
  scene.add(rim);
  let seed = 422;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const cube = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(1),
    crystal = new T.OctahedronGeometry(1);
  const plate = new T.CylinderGeometry(1, 1, 1, 48),
    base = new T.CylinderGeometry(1, 0.48, 1, 12);
  const ring = new T.TorusGeometry(1, 0.034, 6, 48);
  const lit = new T.MeshStandardMaterial({
      flatShading: true,
      roughness: 0.67,
      metalness: 0.22,
    }),
    bright = new T.MeshBasicMaterial();
  const gardens = new T.Group();
  scene.add(gardens);
  let garden = false;
  const batches = new Map<
    T.BufferGeometry,
    { matrix: T.Matrix4; color: string; light: boolean; garden: boolean }[]
  >();
  const temp = new T.Object3D();
  const foliage = new T.IcosahedronGeometry(1, 1);
  function add(
    shape: T.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    light = false,
    tilt = 0,
  ) {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(tilt, angle, 0, "YXZ");
    temp.updateMatrix();
    if (!batches.has(shape)) batches.set(shape, []);
    batches
      .get(shape)!
      .push({ matrix: temp.matrix.clone(), color, light, garden });
  }
  // Distant skyline, lit windows and suspended stone fragments.
  for (let i = 0; i < 175; i++) {
    const a = random() * tau,
      r = 60 + random() * 53,
      x = r * Math.sin(a),
      z = r * Math.cos(a),
      w = 2 + random() * 6;
    // Keep the debris field and distant towers outside all six approach paths.
    if (Math.abs(Math.sin(3 * a)) * r < 59) continue;
    const height = 3 + random() * 18 * Math.min(1, Math.abs(x) / 28);
    add(cube, "#242042", x, height / 2 - 13, z, w, height + 14, w);
    for (let k = 0; k < 9; k++)
      add(
        cube,
        k % 3 ? "#d78dff" : "#69cbff",
        x,
        height - 6 - k * 1.7,
        z,
        w + 0.04,
        0.17,
        w + 0.04,
        0,
        true,
      );
    if (i % 3 === 0)
      add(cube, "#ff81e7", x, height - 5, z, 0.14, 6, 0.14, 0, true);
    if (Math.abs(x) > 14)
      add(
        rock,
        "#3c2962",
        x * 0.76,
        random() * 30 - 14,
        z * 0.76,
        w * 0.33,
        w * 0.54,
        w * 0.37,
        a,
        false,
        a,
      );
  }
  // Bake contact rings and path markings into the same static batches as the platforms.
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    for (let j = 1; j <= 3; j++)
      for (const sign of [-1, 1]) {
        const r = 3 + j * 1.42,
          side = sign * 0.34;
        add(
          cube,
          stations[k].color,
          r * Math.sin(a) + side * Math.cos(a),
          0.035,
          -r * Math.cos(a) + side * Math.sin(a),
          0.79,
          0.014,
          0.09,
          -a - sign * 0.54,
          true,
        );
      }
  }
  function island(x: number, z: number, r: number, color: string) {
    for (let k = 1; k < r / 2; k++)
      add(
        ring,
        "#48476c",
        x,
        0.008,
        z,
        k * 2,
        k * 2,
        0.25,
        0,
        false,
        Math.PI / 2,
      );
    for (let k = 0; k < 48; k++) {
      const a = (k * tau) / 48;
      add(
        cube,
        "#25233d",
        x + Math.sin(a) * r * 0.62,
        0.009,
        z + Math.cos(a) * r * 0.62,
        0.025,
        0.012,
        r * 0.7,
        a,
      );
    }
    add(base, "#221535", x, -6, z, r, 10, r);
    add(plate, "#282046", x, -0.64, z, r, 0.96, r);
    add(plate, color, x, -0.16, z, r + 0.02, 0.12, r + 0.02, 0, true);
    add(plate, "#353452", x, -0.07, z, r, 0.14, r);
    for (let k = 0; k < 48; k++) {
      const a = (k / 48) * tau;
      add(
        cube,
        k % 4 ? "#69628c" : color,
        x + Math.sin(a) * (r - 0.55),
        0.01,
        z + Math.cos(a) * (r - 0.55),
        0.09,
        0.02,
        k % 4 ? 0.43 : 0.85,
        a,
        true,
      );
      const size = 0.7 + random() * 1.85;
      add(
        rock,
        "#292245",
        x + Math.sin(a) * (r - 1.4),
        -3 - random() * 4,
        z + Math.cos(a) * (r - 1.4),
        size,
        size * 2,
        size,
        a,
        false,
        a,
      );
    }
  }
  const trunk = new T.CylinderGeometry(0.62, 1, 1, 9);
  const occluders: { x: number; z: number }[] = [];
  let lift = 0;
  function tree(x: number, z: number, h: number) {
    add(trunk, "#35223f", x, h * 0.46, z, 0.19, h, 0.19);
    occluders.push({ x, z });
    for (let j = 0; j < 13; j++) {
      const a = j * 2.4,
        r = h * 0.45 * random(),
        b = h * (0.88 + random() * 0.26);
      const xx = x + Math.sin(a) * r,
        zz = z + Math.cos(a) * r;
      add(
        cube,
        "#281535",
        (x + xx) / 2,
        b - 0.48,
        (z + zz) / 2,
        0.13,
        1.07,
        0.14,
        a,
        false,
        Math.atan(r),
      );
      add(
        foliage,
        ["#e852ac", "#ff98cb", "#fb76ba", "#9f4598"][j % 4],
        xx,
        b,
        zz,
        h * 0.26,
        h * 0.19,
        h * 0.26,
        a,
      );
    }
  }
  stations.forEach(({ x, z, color, angle: a }, i) => {
    island(x, z, i === 6 ? 12 : 8, color);
    const sx = Math.sin(a),
      sz = -Math.cos(a);
    function block(
      across: number,
      y: number,
      along: number,
      w: number,
      h: number,
      d: number,
      c: string,
      glow = false,
    ) {
      add(
        cube,
        c,
        across * Math.cos(a) + along * sx,
        y,
        across * Math.sin(a) + along * sz,
        w,
        h,
        d,
        -a,
        glow,
      );
    }
    if (i !== 6) {
      for (const [l, r] of i === 2
        ? [
            [11, gaps[0][0]],
            [gaps[0][1], gaps[1][0]],
            [gaps[1][1], 27],
          ]
        : [[11, 27]]) {
        const len = r - l,
          mid = (l + r) / 2;
        block(0, -0.35, mid, 6, 0.74, len, "#333056");
        for (const side of [-1, 1]) {
          block(side * 2.9, 0.07, mid, 0.12, 0.1, len, color, true);
          block(side * 2.54, 0.05, mid, 0.06, 0.045, len, "#9892c3");
        }
        for (let j = l + 0.5; j < r; j++)
          block(0, 0.055, j, 5.6, 0.02, 0.045, "#1a162b");
        if (i === 2)
          for (let k = -4; k <= 4; k++)
            block(k * 0.54, 0.08, r - 0.38, 0.25, 0.02, 0.55, color, true);
      }
      for (let k = 0; k < 8; k++) {
        const t = k * 0.86 + 3.8;
        for (const side of [-1, 1])
          block(side * 2.25, 0.022, t, 0.075, 0.025, 0.74, color, true);
      }
      for (const side of [-1, 1]) {
        for (const t of [11, 14, 26]) {
          block(side * 2.88, 0.57, t, 0.33, 1.16, 0.33, "#161733");
          block(side * 2.88, 1.18, t, 0.34, 0.24, 0.34, color, true);
        }
        tree(
          x + 4.9 * Math.cos(a) * side,
          z + 4.9 * Math.sin(a) * side,
          3 + random() * 1.5,
        );
        for (let k = 0; k < 4; k++) {
          const h = 3 + random() * 5;
          block(side * (5.5 + k * 0.85), h / 2, 38, 0.75, h, 1, "#1e1a39");
          block(
            side * (5.5 + k * 0.85),
            h - 0.1,
            38,
            0.78,
            0.2,
            1.03,
            color,
            true,
          );
        }
      }
      add(ring, color, x, 2.5, z, 2.5, 2.5, 2.5, -a, true);
      add(
        ring,
        "#292040",
        x + sx * 0.35,
        2.5,
        z + sz * 0.35,
        2.83,
        2.83,
        6,
        -a,
      );
      for (let j = 0; j < 3; j++)
        block(0, 5.6 + j * 0.55, 37, 8 - j * 1.6, 0.23, 2.1, color, j === 0);
      const b = a + Math.PI / 6;
      const tx = Math.sin(b) * 9.7,
        tz = -Math.cos(b) * 9.7;
      garden = true;
      tree(tx, tz, 3.7 + random() * 1.5);
      for (let j = 0; j < 16; j++) {
        const rx = tx + random() * 3 - 1.5,
          rz = tz + random() * 3 - 1.5;
        add(rock, "#363358", rx, 0.23, rz, 0.64, 0.48, 0.73, j);
        add(
          crystal,
          j % 2 ? color : "#deafff",
          rx,
          0.55,
          rz,
          0.15,
          0.35 + random() * 0.88,
          0.16,
          j,
          true,
          random() * 0.6,
        );
      }
    }
    garden = false;
    add(plate, "#15112b", x, 0.045, z, 2.2, 0.09, 2.2);
    add(ring, color, x, 0.1, z, 2, 2, 1, 0, true, Math.PI / 2);
  });
  for (const [shape, items] of Array.from(batches)) {
    for (const plant of [true, false])
      for (const light of [true, false]) {
        const list = items.filter(
          (v) => v.light === light && v.garden === plant,
        );
        if (!list.length) continue;
        const mesh = new T.InstancedMesh(
          shape,
          light ? bright : lit,
          list.length,
        );
        list.forEach((v, i) => {
          mesh.setMatrixAt(i, v.matrix);
          mesh.setColorAt(i, new T.Color(v.color));
        });
        (plant ? gardens : scene).add(mesh);
      }
  }
  batches.clear();
  const dust = new T.BufferGeometry();
  dust.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      Array.from(
        { length: 3600 },
        (_, i) => (random() - 0.5) * (i % 3 === 1 ? 20 : 90),
      ),
      3,
    ),
  );
  const sparks = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffddff,
      size: 0.08,
      transparent: true,
      opacity: 0.8,
    }),
  );
  scene.add(sparks);
  const shards = new T.InstancedMesh(
    crystal,
    new T.MeshBasicMaterial({ color: 0x6dfffb }),
    gems.length,
  );
  shards.frustumCulled = false;
  scene.add(shards);
  const glowMap = new T.CanvasTexture(document.createElement("canvas"));
  const glowCanvas = glowMap.image as HTMLCanvasElement;
  glowCanvas.width = glowCanvas.height = 64;
  const ctx = glowCanvas.getContext("2d")!;
  const light = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  light.addColorStop(0, "#ffffff");
  light.addColorStop(0.3, "#ffffff55");
  light.addColorStop(1, "#ffffff00");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 64, 64);
  const lights = stations.map((s, i) => {
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color: s.color,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.7,
      }),
    );
    glow.position.set(s.x, 2.42, s.z);
    glow.scale.setScalar(i === 6 ? 6 : 11);
    scene.add(glow);
    return glow;
  });
  const boss = new T.Group();
  const core = new T.Mesh(
    new T.IcosahedronGeometry(0.88, 1),
    new T.MeshStandardMaterial({ color: 0x231034, flatShading: true }),
  );
  boss.add(core);
  for (let i = 0; i < 3; i++) {
    const halo = new T.Mesh(
      ring,
      new T.MeshBasicMaterial({ color: i ? "#a376ff" : "#ffa5ef" }),
    );
    halo.rotation.set(i, i * 0.7, 0);
    halo.scale.setScalar(1.1 + i * 0.11);
    boss.add(halo);
  }
  scene.add(boss);
  const outskirts = frontier(scene);
  const { pilot, dispose: disposePilots } = pilotFactory(scene);
  let arena: ReturnType<typeof combat> | undefined;
  const smooth = new T.Vector3();
  let intro = 1;
  let last = 0,
    stride = 0,
    gait = 0;
  const hero = pilot(),
    peers = new Map<string, ReturnType<typeof pilot>>();
  const shadow = new T.Mesh(
    plate,
    new T.MeshBasicMaterial({
      color: 0x140d28,
      transparent: true,
      opacity: 0.6,
    }),
  );
  shadow.scale.set(0.65, 0.01, 0.5);
  scene.add(shadow);
  let density = Math.min(1.45, devicePixelRatio);
  function resize() {
    renderer.setPixelRatio(density);
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.fov = camera.aspect < 0.85 ? 76 : 62;
    camera.updateProjectionMatrix();
  }
  resize();
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const projected = new T.Vector3();
  function render(
    p: Body,
    heading: number,
    look: number,
    moving: boolean,
    face: number,
    t: number,
    state: Snapshot,
    labels: HTMLElement[],
    reduced: boolean,
    preview?: number,
  ) {
    const dt = Math.min(0.1, t - last);
    last = t;
    if (
      !dt ||
      Math.hypot(smooth.x - p.x, smooth.z - p.z) > 2 ||
      p.y - smooth.y > 2
    )
      smooth.set(p.x, p.y, p.z);
    const mix = 1 - Math.exp(-dt * 26);
    smooth.lerp(projected.set(p.x, p.y, p.z), mix);
    gait += dt * (p.run ? 17 : 12);
    stride += ((moving ? 1 : 0) - stride) * mix;
    const swing = Math.sin(gait) * stride;
    const target = preview ?? (p.fight ? Math.atan2(p.x, p.z) : face);
    gardens.visible = !p.fight;
    fog.density = p.fight ? 0.004 : 0.014;
    const turn = target - hero.body.rotation.y;
    hero.body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * mix;
    hero.body.position.set(
      smooth.x,
      smooth.y + 0.1 + (reduced ? 0 : 0.045 * Math.abs(swing)),
      smooth.z,
    );
    hero.pose(
      preview !== undefined ? 3 : state.me.suit,
      swing,
      preview === undefined && p.y > 0.06,
      !!p.fight?.cooldown,
      p.fight?.slash,
      p.roll,
      p.land,
      t,
      p.run,
      !!p.fight,
      p.fight?.lance,
    );
    if (
      reduced ||
      p.fight ||
      p.trial ||
      moving ||
      preview !== undefined ||
      heading ||
      state.me.seconds > 4
    )
      intro = 0;
    if (p.fight) {
      if (!arena) arena = combat(glowMap);
      if (hero.body.parent !== arena.scene) {
        arena.scene.add(hero.body);
        labels.forEach((el) => (el.hidden = true));
      }
      arena.render(p, camera, reduced ? 0 : t, reduced);
      renderer.render(arena.scene, camera);
      return;
    }
    if (hero.body.parent !== scene) scene.add(hero.body);
    shadow.position.set(smooth.x, 0.121, smooth.z);
    shadow.visible = p.y >= 0;
    if (preview !== undefined) {
      shadow.visible = false;
      hero.body.position.set(0, 10, 0);
      const dist =
        Math.max(1.76, 0.78 / camera.aspect) /
        Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 11.28, dist);
      camera.lookAt(0, 11.08, 0);
    } else {
      camera.position.set(
        smooth.x + Math.sin(heading) * 5.3,
        3.04 + smooth.y * 0.57 + look,
        smooth.z + Math.cos(heading) * 5.3,
      );
      let wanted = 0;
      for (const o of occluders) {
        const dx = o.x - smooth.x,
          dz = o.z - smooth.z;
        const depth = dx * Math.sin(heading) + dz * Math.cos(heading);
        if (
          depth > 0 &&
          depth < 7 &&
          Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading)) < 1.7
        ) {
          wanted = Math.max(
            wanted,
            Math.min(
              4,
              depth * 2,
              7 - depth,
              4 *
                (1.7 -
                  Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading))),
            ),
          );
        }
      }
      lift += (wanted - lift) * mix;
      camera.position.y += lift;
      camera.lookAt(smooth.x, 1.94 + smooth.y * 0.6, smooth.z);
    }
    if (intro > 0) {
      intro = Math.max(0, intro - dt * 0.4);
      const k = intro * intro;
      camera.position.add(projected.set(-8 * k, 8 * k, 10 * k));
      camera.lookAt(smooth.x, 1.94 + smooth.y * 0.6 + k * 4, smooth.z - k * 13);
    }
    outskirts(p, state.me, reduced ? 0 : t);
    sky.position.copy(camera.position);
    const clock = reduced ? 0 : t;
    sparks.position.y = Math.sin(clock * 0.47) * 0.8;
    boss.position.y = 2.38 + Math.sin(clock * 1.5) * 0.18;
    boss.rotation.set(
      p.fight ? -0.85 : 0,
      p.fight ? 0 : Math.sin(clock * 0.7) * 0.4,
      0,
    );

    // Keep the centre beacon out of the chase camera as the pilot crosses the Nexus.
    const along = -smooth.x * Math.sin(heading) - smooth.z * Math.cos(heading);
    const across = smooth.x * Math.cos(heading) - smooth.z * Math.sin(heading);
    boss.visible =
      !!p.fight ||
      (distance(stations[6], p) > 1.8 &&
        !(along > 0 && along < 7.2 && Math.abs(across) < 2.1));
    lights.forEach((l, i) => {
      l.visible =
        !p.fight && (i !== 6 || boss.visible) && distance(stations[i], p) > 2.7;
      l.material.opacity = 0.6 + Math.cos(clock * 2 + i) * 0.15;
    });
    let n = 0;
    gems.forEach((g, i) => {
      if (
        state.me.gems.includes(i) ||
        (g.x - p.x) * Math.sin(heading) + (g.z - p.z) * Math.cos(heading) > 0.1
      )
        return;
      temp.position.set(
        g.x,
        (i === 0 ? 1.75 : 1.16) + 0.16 * Math.sin(clock * 2 + i),
        g.z,
      );
      temp.scale.set(0.3, 0.58, 0.3);
      temp.rotation.set(0, clock * 1.7, 0);
      temp.updateMatrix();
      shards.setMatrixAt(n++, temp.matrix);
    });
    shards.count = p.fight ? 0 : n;
    shards.instanceMatrix.needsUpdate = true;
    peers.forEach(
      ({ body }, id) => (body.visible = state.online.some((v) => v.id === id)),
    );
    for (const v of state.online) {
      if (!peers.has(v.id)) {
        if (peers.size >= 12) {
          const old = Array.from(peers).find(([, a]) => !a.body.visible);
          if (!old) continue;
          peers.delete(old[0]);
          peers.set(v.id, old[1]);
        } else peers.set(v.id, pilot());
      }
      const peer = peers.get(v.id)!;
      peer.body.visible =
        !p.fight &&
        !v.fight &&
        !v.trial &&
        !p.trial &&
        distance(p, v) > 1 &&
        distance(camera.position, v) > 3.2;
      peer.pose(v.suit, 0, v.y > 0.05, false);
      peer.body.position.lerp(projected.set(v.x, v.y + 0.07, v.z), 0.12);
    }
    renderer.render(scene, camera);
    labels.forEach((el, i) => {
      const s = stations[i],
        d = distance(s, p);
      projected.set(s.x, i === 6 ? 3.65 : 7.7, s.z).project(camera);
      el.hidden =
        !!p.trial ||
        preview !== undefined ||
        !!p.fight ||
        projected.z > 1 ||
        projected.z < 0 ||
        Math.abs(projected.x) > 0.88 ||
        Math.abs(projected.y) > 0.73 ||
        d < 4 ||
        (i === 6 && state.me.done.length < 6);
      if (!el.hidden) {
        el.style.transform =
          "translate(-50%,-50%) translate(" +
          Math.round(((projected.x + 1) * canvas.clientWidth) / 2) +
          "px," +
          Math.round(((1 - projected.y) * canvas.clientHeight) / 2) +
          "px)";
      }
    });
  }
  return {
    render,
    quality(low: boolean) {
      density = low ? 0.8 : Math.min(devicePixelRatio, 1.45);
      resize();
    },
    dispose() {
      observer.disconnect();
      disposePilots();
      glowMap.dispose();
      lights.forEach((l) => l.material.dispose());
      const resources = new Set<T.BufferGeometry | T.Material>();
      for (const stage of [scene, arena?.scene])
        stage?.traverse((o) => {
          if (o instanceof T.Sprite) resources.add(o.material);
          if (o instanceof T.Mesh || o instanceof T.Points) {
            resources.add(o.geometry);
            resources.add(o.material);
          }
          if (o instanceof T.InstancedMesh) o.dispose();
        });
      resources.forEach((r) => r.dispose());
      renderer.dispose();
    },
  };
}
