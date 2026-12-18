import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

export function surfaces() {
  const maps: T.Texture[] = [];
  function texture(name: string, srgb = false) {
    const map = new T.TextureLoader().load("/verse/" + name);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    if (srgb) map.colorSpace = T.SRGBColorSpace;
    maps.push(map);
    return map;
  }
  function pbr(name: string) {
    return {
      map: name.includes("fabric")
        ? null
        : texture(name + "_diff_1k.jpg", true),
      normalMap: texture(name + "_nor_gl_1k.jpg"),
      roughnessMap: texture(name + "_rough_1k.jpg"),
    };
  }
  const rock = pbr("rock_face_03"),
    alloy = pbr("rusty_metal_02"),
    cloth = pbr("fabric_pattern_07");
  const stone = new T.MeshStandardMaterial({
    ...rock,
    color: 0xa1abb8,
    roughness: 0.81,
  });
  const deck = new T.MeshStandardMaterial({
    ...alloy,
    color: 0x6384a0,
    roughness: 0.82,
    metalness: 0.33,
  });
  valleyMist(stone);
  valleyMist(deck);
  const space = texture("eclipse.webp");
  const hdr = new HDRLoader().load("/verse/moonless_golf_1k.hdr");
  hdr.mapping = T.EquirectangularReflectionMapping;
  return {
    rock,
    alloy,
    cloth,
    stone,
    deck,
    space,
    hdr,
    dispose() {
      maps.forEach((m) => m.dispose());
      hdr.dispose();
      stone.dispose();
      deck.dispose();
    },
  };
}
export type Surfaces = ReturnType<typeof surfaces>;
export function skyDome(scene: T.Scene, m: Surfaces) {
  scene.environment = m.hdr;
  scene.environmentIntensity = 0.57;
  const sky = new T.Mesh(
    new T.SphereGeometry(480, 48, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        plate: { value: m.space },
        tint: { value: new T.Color() },
        storm: { value: 0 },
      },
      vertexShader:
        "varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 ray;
 uniform sampler2D plate;
 uniform vec3 tint;
 uniform float storm;
 void main(){
 vec3 v=normalize(ray);
 float a=atan(v.x,-v.z),h=asin(v.y);
 vec2 uv=vec2(a-.16,h-.252);
 vec2 q=uv/vec2(1.48,.832)+.5;
 vec3 deep=texture2D(plate,vec2(.04+.09*sin(a*3.+h)*.45,.43+.28*cos(h*4.+a*2.))).rgb;
 vec3 col=mix(deep*.65+vec3(.015,.027,.063),texture2D(plate,q).rgb,1.-smoothstep(.395,.5,max(abs(q.x-.5),abs(q.y-.5))));
 vec2 p=vec2(a,h)*250.;
 col+=smoothstep(.98,1.,fract(sin(dot(floor(p),vec2(41.13,735.76)))*12345.))*(1.-smoothstep(.0,.22,length(fract(p)-.5)))*smoothstep(.29,.5,length(uv));
 float haze=exp(-abs(h+.055)*7.8);
 col+=haze*tint+vec3(1.,.53,.32)*exp(-length(vec2(a+.26,h-.1))*7.)*.49;
 col+=storm*vec3(.32,.54,.76)*haze;
 gl_FragColor=vec4(mix(col,tint*.64,smoothstep(.01,.28,-h)),1.);
 }`,
    }),
  );
  sky.renderOrder = -20;
  scene.add(sky);
  return sky;
}
// Stratified ridges around the valley. The far wall uses fewer samples per metre.
export function landscape(scene: T.Scene, m: Surfaces) {
  let seed = 278;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function ridge(
    radius: number,
    breadth: number,
    scale: number,
    segments: number,
  ) {
    const g = new T.PlaneGeometry(1, 1, segments, 36);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const a = (pos.getX(k) + 0.5) * Math.PI * 2,
        t = pos.getY(k) + 0.5;
      const x = Math.sin(a),
        z = -Math.cos(a);
      let crest = 0;
      // Eroded ridges with a broad saddle beneath the accretion disk.
      const flow = a + 0.035 * Math.sin(a * 7 + radius + t * 3) + 0.07 * t;
      for (let f = 5; f < segments * 0.42; f = Math.ceil(f * 1.93)) {
        crest +=
          Math.sin(flow * f + radius + t * 3 + Math.sin(a * 3 + t * 6)) *
          Math.pow(5 / f, 0.84);
      }
      const dist = radius + breadth * (t - 0.5) + crest * 1.9;
      const saddle = 0.76 + 0.24 * Math.cos(a * 4);
      const skyline =
        radius < 130
          ? Math.pow(Math.abs(Math.sin(a * 3)), 2)
          : 0.19 +
            0.81 * T.MathUtils.smoothstep(1 - Math.cos(a - 0.16), 0.012, 0.29);
      const cap =
        scale * (0.76 + 0.26 * crest + 0.06 * rand()) * skyline * saddle;
      const h = (cap + 32) * Math.pow(Math.sin(t * Math.PI), 1.8);
      const notch = radius < 130 ? skyline : 1;
      pos.setXYZ(k, x * dist, -34 + h * notch, z * dist);
      g.attributes.uv.setXY(k, (a * radius) / 15, (t * breadth) / 14);
    }
    g.computeVertexNormals();
    const hill = new T.Mesh(g, m.stone);
    hill.receiveShadow = true;
    scene.add(hill);
  }
  m.stone.side = T.DoubleSide;
  ridge(198, 128, 54, 600);
  ridge(77, 84, 27, 420);
  ridge(32, 28, 11, 224);
  const geo = new T.IcosahedronGeometry(1, 3),
    pos = geo.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const r =
      0.87 +
      0.13 * Math.sin(x * 8 + y * 3) * Math.cos(z * 7) +
      0.07 * Math.sin(x * 19 + z * 17 + y * 6);
    pos.setXYZ(j, x * r + 0.23 * y, y * r, z * r);
  }
  geo.computeVertexNormals();
  const rocks = new T.InstancedMesh(geo, m.stone, 262),
    o = new T.Object3D();
  for (let j = 0; j < rocks.count; j++) {
    const a = rand() * 6.283,
      r = 25 + rand() * 100,
      w = Math.min(5 + rand() * 8, Math.abs(Math.sin(a * 3)) * r * 0.23);
    o.position.set(r * Math.sin(a), -13, -r * Math.cos(a));
    o.rotation.set(rand() * 0.22, a + rand(), rand() * 0.24);
    o.scale.set(w, w * (0.84 + rand() * 1.15), w * 0.84);
    o.updateMatrix();
    rocks.setMatrixAt(j, o.matrix);
  }
  rocks.receiveShadow = true;
  scene.add(rocks);
  // Distant crescent with a rocky night side.
  const moon = new T.Mesh(
    new T.SphereGeometry(40, 56, 32),
    new T.MeshStandardMaterial({
      ...m.rock,
      fog: false,
      color: 0x9495b0,
      emissive: 0x141124,
      envMapIntensity: 0,
    }),
  );
  moon.position.set(-173, 63, 152);
  scene.add(moon);
  return { rocks, moon };
}

export function deckMesh(
  parent: T.Object3D,
  mat: T.Material,
  w: number,
  d: number,
) {
  const g = new T.BoxGeometry(w, 0.62, d),
    uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++)
    uv.setXY(k, (uv.getX(k) * w) / 4, (uv.getY(k) * d) / 4);
  const mesh = new T.Mesh(g, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  mesh.position.y = -0.322;
  parent.add(mesh);
  return mesh;
}

// Hardware is batched per moving frame, including the deck seams and hazard paint.
export function hardware(parent: T.Object3D) {
  const entries: [T.Matrix4, number][][] = [[], []],
    o = new T.Object3D();
  function put(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    tilt = 0,
    lit = false,
  ) {
    o.position.set(x, y, z);
    o.rotation.set(0, angle, tilt, "YXZ");
    o.scale.set(w, h, d);
    o.updateMatrix();
    entries[+lit].push([o.matrix.clone(), c]);
  }
  function flush() {
    for (let k = 0; k < entries.length; k++) {
      const list = entries[k];
      if (!list.length) continue;
      const out = new T.InstancedMesh(
        new T.BoxGeometry(),
        k
          ? new T.MeshBasicMaterial()
          : new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.48 }),
        list.length,
      );
      list.forEach(([matrix, c], j) => {
        out.setMatrixAt(j, matrix);
        out.setColorAt(j, new T.Color(c));
      });
      out.castShadow = out.receiveShadow = !k;
      parent.add(out);
    }
  }
  return { put, flush };
}
export function runway(
  parent: T.Object3D,
  mat: T.Material,
  width: number,
  length: number,
  danger = false,
) {
  deckMesh(parent, mat, width, length);
  const { put, flush } = hardware(parent);
  for (const s of [-1, 1]) {
    const edge = s * (width * 0.5 - 0.13);
    put(0x111721, edge, 0.014, 0, 0.28, 0.07, length);
    put(danger ? 0xff5532 : 0xecaa55, edge, 0.054, 0, 0.13, 0.01, length);
    for (let z = -length / 2 + 0.6; z < length * 0.5; z += 2.3) {
      put(0xc3f8ff, edge, 0.07, z, 0.12, 0.027, 0.58, 0, 0, true);
      put(0x10141a, edge - s * 0.42, 0.001, z, 0.4, 0.022, 0.35);
      put(0x1c2028, edge, -0.36, z, 0.39, 0.7, 0.32);
    }
    for (let j = 0; j < 9; j++)
      put(
        0xeba449,
        ((j - 4) * width) / 10,
        0.004,
        s * (length / 2 - 0.29),
        width / 22,
        0.018,
        0.47,
        0.42,
      );
  }
  for (let z = -length / 2; z < length * 0.5; z += 2.3)
    put(0x191c21, 0, -0.006, z, width, 0.02, 0.035);
  flush();
}
export function landing(scene: T.Scene, m: Surfaces, glow: T.Texture) {
  const base = new T.Group();
  scene.add(base);
  const { put, flush } = hardware(base),
    tau = Math.PI * 2;
  function pad(x: number, z: number, r: number) {
    const disk = new T.CylinderGeometry(r, r - 0.55, 1.4, 96),
      uv = disk.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setXY(j, (uv.getX(j) * r) / 2, (uv.getY(j) * r) / 2);
    const ground = new T.Mesh(disk, m.deck);
    ground.position.set(x, -0.7, z);
    ground.receiveShadow = true;
    base.add(ground);
    for (let j = 0; j < 90; j++) {
      const a = (tau * j) / 90;
      const at = (r: number) => [x + Math.sin(a) * r, z + Math.cos(a) * r];
      const [u, v] = at(r - 0.6);
      put(
        j % 5 === 0 ? 0xf8ca79 : 0x171b22,
        u,
        0.009,
        v,
        0.14,
        0.018,
        j % 5 === 0 ? 0.76 : 0.28,
        a,
      );
      if (j % 5 === 0) {
        const [sx, sz] = at(r * 0.5);
        put(0x222027, sx, 0.006, sz, 0.024, 0.014, r * 0.98, a);
      }
    }
    for (const rad of [r - 1.21, r - 1.4, r * 0.35]) {
      const ring = new T.Mesh(
        new T.RingGeometry(rad - 0.065, rad, 96),
        new T.MeshStandardMaterial({
          color: rad < r * 0.4 ? 0xd0b782 : 0x30323a,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.019, z);
      base.add(ring);
    }
  }
  pad(0, 0, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6,
      s = Math.sin(a),
      c = Math.cos(a);
    pad(34 * s, -34 * c, 8);
    const axis = new T.Group();
    base.add(axis);
    axis.rotation.y = -a;
    for (const [start, end] of i === 2
      ? [
          [11.7, 15],
          [18, 21.5],
          [24.5, 27],
        ]
      : [[11.7, 27]]) {
      const span = new T.Group();
      axis.add(span);
      span.position.z = -(start + end) / 2;
      runway(span, m.deck, 6, end - start);
    }
    const { put: add, flush: bake } = hardware(axis);
    const label = stencil("0" + (i + 1) + "   ↑", 2.4, 0.86);
    label.rotation.x = -Math.PI / 2;
    label.position.set(0, 0.034, -8);
    axis.add(label);
    const id = stencil("K–0" + (i + 1), 2.75, 0.99);
    id.position.set(-9.8, 4.32, -29.26);
    axis.add(id);
    const cable = new T.MeshStandardMaterial({
      color: 0x131921,
      roughness: 0.75,
    });
    for (let j = 0; j < 3; j++) {
      const y = 8 + j * 0.62;
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(-9.8, y, -34),
        new T.Vector3(-3, 6.26 + 0.37 * j, -34 + j * 0.68),
        new T.Vector3(2, 6.16 + 0.38 * j, -34 + j * 0.63),
        new T.Vector3(9.8, y - 0.43, -34),
      ]);
      axis.add(new T.Mesh(new T.TubeGeometry(curve, 22, 0.038, 5), cable));
    }

    for (const k of [-1, 1]) {
      for (const z of [12.3, 18.5, 25.8]) {
        if (i === 2 && z === 18.5) continue;
        add(0x1a222d, 3.04 * k, 0.55, -z, 0.15, 1.3, 0.22);
        add(0xf7ac4a, 3.04 * k, 1.08, -z, 0.2, 0.14, 0.24);
      }
      if (i !== 2)
        for (const h of [0.55, 1.12])
          add(0x434452, 3.04 * k, h, -19, 0.09, 0.077, 13.6);
      // Gantry and independent landing lights.
      for (const z of [9.4, 29]) {
        const x = (z === 29 ? 5.5 : 5) * k;
        add(0x202531, x, 1.26, -z, 0.28, 3, 0.32);
        add(0x525760, x, 1.5, -z, 0.38, 2.16, 0.4);
        add(0x10151d, x, 2.88, -z, 0.91, 0.41, 0.47);
        add(0xc6f4ff, x, 2.88, -z + 0.25, 0.78, 0.23, 0.04, 0, 0, true);
        add(0xff9546, x, 1.5, -z + 0.22, 0.07, 1.86, 0.03, 0, 0, true);
        const lamp = new T.Sprite(
          new T.SpriteMaterial({
            map: glow,
            color: 0x8cdfff,
            blending: T.AdditiveBlending,
            transparent: true,
            depthWrite: false,
            opacity: 0.62,
          }),
        );
        lamp.position.set(x, 2.9, -z + 0.3);
        lamp.scale.setScalar(3.2);
        axis.add(lamp);
      }
      const x = k * 9.8;
      for (const dx of [-1, 1]) {
        add(0x262931, x + dx * 1.1, -3, -32, 1.2, 19, 3.1);
        add(0x846041, x + dx * 1.1, 4.9, -32, 1.24, 0.38, 3.19);
      }
      add(0x343944, x, 4.4, -34, 4.9, 3.8, 9);
      for (let j = 0; j < 4; j++) {
        add(0x181e27, x - 2.24 + j * 1.48, 4.39, -29.33, 0.095, 3.82, 0.23);
        add(0x997553, x - 2 + j * 0.36, 3.04, -29.41, 0.22, 0.67, 0.16, 0, 0.5);
        add(0x252e37, x, 6.33, -33 + j * 0.34, 5, 0.23, 0.14);
      }
      add(0x121920, x, 5.61, -29.31, 4.94, 0.17, 0.32);
      add(0x111825, x, 2.51, -29.31, 4.97, 0.24, 0.36);
      add(0x34404d, x, 6.52, -32, 3.7, 0.08, 4.3);
      add(0x8796a2, x, 6.76, -30, 3.7, 0.03, 0.03);
      for (let l = 0; l < 3; l++)
        add(0x687282, x - 1.8 + l * 1.8, 6.51, -30, 0.04, 0.53, 0.04);
      for (let j = 0; j < 7; j++) {
        add(0x10131b, x, 3.8 + 0.28 * j, -29.48, 4.5, 0.16, 0.075);
        add(0x181e29, x - k * 2.47, 4.6, -31 - j, 0.19, 3.5, 0.15);
      }
      add(0xffb165, x, 5.98, -29.38, 3.8, 0.09, 0.07, 0, 0, true);
      add(0x191e26, x, 7, -34, 0.17, 6, 0.17);
    }
    bake();
  }
  flush();
  return base;
}

// A low stratum of suspended dust. Integrate exponential density between
// fragment and eye so it thickens when looking down into the canyon.
export function valleyMist(material: T.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying float vAltitude;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `
 #include <worldpos_vertex>
 vec4 terrainLocal=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 terrainLocal=instanceMatrix*terrainLocal;
 #endif
 vAltitude=(modelMatrix*terrainLocal).y;`,
      );
    shader.fragmentShader =
      "varying float vAltitude;\n" +
      shader.fragmentShader.replace(
        "#include <fog_fragment>",
        `
 #include <fog_fragment>
 #ifdef USE_FOG
 float y0=max(-20.,cameraPosition.y), y1=max(-20.,vAltitude);
 float dh=(y1-y0)*.143;
 float density=exp(-.143*y0)*(abs(dh)<.01?1.:(1.-exp(-dh))/dh);
 float transmission=exp(-.0062*density*vFogDepth);
 gl_FragColor.rgb=mix(fogColor*1.17,gl_FragColor.rgb,transmission);
 #endif`,
      );
  };
}
export function orbitalTraffic(scene: T.Scene, mat: Surfaces) {
  const ship = new T.Group(),
    { put, flush } = hardware(ship);
  for (const s of [-1, 1]) {
    put(0x141c25, s * 2.2, 0, 0.4, 3, 0.41, 1.44, -s * 0.4);
    put(0x3c414c, s * 3.5, 0.36, 1, 0.32, 1.1, 2);
    put(0x132034, s * 1.17, 0.18, 0.83, 1, 1, 5);
    put(0x86f6ff, s * 1.17, 0.18, 3.36, 0.74, 0.38, 0.08, 0, 0, true);
  }
  put(0x22262c, 0, 0, 0, 2.3, 1.41, 6);
  put(0x122433, 0, 0.7, -1.62, 1.54, 0.84, 1.87);
  flush();
  scene.add(ship);
  const flotsam = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    mat.stone,
    54,
  );
  const temp = new T.Object3D();
  for (let j = 0; j < 54; j++) {
    const a = j * 2.4,
      dist = 45 + Math.sin(j) * 17,
      size = 0.19 + (j % 8) ** 2 * 0.017;
    temp.position.set(
      Math.sin(a) * dist,
      9 + 5 * Math.cos(j * 4.91) + (j % 6),
      Math.cos(a) * dist,
    );
    temp.rotation.set(a, j * 0.78, a * 0.24);
    temp.scale.set(size * 0.48, size * 1.32, size);
    temp.updateMatrix();
    flotsam.setMatrixAt(j, temp.matrix);
  }
  scene.add(flotsam);
  return (t: number, peace: boolean) => {
    ship.position.set(
      Math.sin(t * 0.039 - 1) * 104,
      24 + Math.sin(t * 0.09) * 3,
      -Math.cos(t * 0.039 - 1) * 104,
    );
    ship.rotation.set(0.15, -t * 0.039 + 1 - Math.PI / 2, 0.12);
    flotsam.rotation.y = t * 0.023;
    flotsam.position.y = 1.2 * Math.sin(t * 0.5);
    flotsam.visible = !peace;
  };
}

export function stencil(text: string, w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.fillStyle = "#e9e6cf";
  ctx.font = "900 128px monospace";
  ctx.fillText(text, 384, 142, 730);
  ctx.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1700; i++)
    ctx.fillRect((i * 37) % 768, (i * 311) % 191, i % 5, i % 3);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.8,
    }),
  );
}
