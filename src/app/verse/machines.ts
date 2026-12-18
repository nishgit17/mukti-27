import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hardware, type Surfaces } from "./planet";

// The same alien machine powers each colony. Its aperture closes as power
// returns to the station. Only the nearest detailed assembly is needed.
export function aperture(mat: Surfaces, glow: T.Texture) {
  const root = new T.Group();
  root.position.set(0, 5.42, -118);
  const ribs: T.BufferGeometry[] = [];
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36;
    for (const [r, w, h, d] of [
      [6, 0.46, 0.84, 0.86],
      [6.94, 0.55, 1.1, i % 6 === 0 ? 2.13 : 1.5],
      [7.67, 0.64, 0.3, 0.95],
    ]) {
      if (i % 6 === 5 && r > 6) continue;
      ribs.push(new T.BoxGeometry(w, h, d).translate(0, r, 0).rotateZ(a));
    }
  }
  const housing = new T.Mesh(mergeGeometries(ribs), mat.deck);
  housing.castShadow = true;
  housing.receiveShadow = true;
  root.add(housing);
  const metal = new T.Mesh(new T.TorusGeometry(6.48, 0.58, 10, 96), mat.stone);
  root.add(metal);
  const energy = new T.MeshBasicMaterial({
    color: 0xff8c4e,
    toneMapped: false,
  });
  for (const r of [5.52, 6.46, 7.46]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.056, 6, 96), energy);
    ring.position.z = 0.54;
    root.add(ring);
  }
  const field = new T.Mesh(
    new T.CircleGeometry(5.5, 96),
    new T.ShaderMaterial({
      uniforms: {
        noiseTex: { value: mat.rock.roughnessMap },
        clock: { value: 0 },
      },
      vertexShader: `varying vec2 st;void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D noiseTex;uniform float clock;varying vec2 st;
 void main(){
 float r=length(st),a=atan(st.y,st.x)+r*3.+clock*.19;
 vec2 p=vec2(cos(a),sin(a))*r;
 float f=texture2D(noiseTex,p*.43).g;
 float grain=texture2D(noiseTex,p+f*.21-clock*.018).g;
 float haze=smoothstep(.25,.8,f*grain);
 float edge=pow(r,9.);
 vec3 c=mix(vec3(.055,.017,.043),vec3(1.,.18,.047),haze*(.26+.74*r));
 c+=vec3(1.,.55,.22)*(edge*.78+pow(1.-r,4.)*.68);
 gl_FragColor=vec4(c,1.);
 }`,
    }),
  );
  root.add(field);
  const haze = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xff5523,
      opacity: 0.45,
    }),
  );
  haze.scale.setScalar(24);
  haze.position.z = 1;
  root.add(haze);
  return {
    root,
    update(clear: boolean, time: number) {
      field.visible = haze.visible = !clear;
      energy.color.set(clear ? 0x72ffe2 : 0xff9b59);
      field.material.uniforms.clock.value = time;
      housing.rotation.z = time * 0.027;
    },
  };
}

export function sentry(mat: Surfaces, glow: T.Texture) {
  const body = new T.Group();
  const { put, flush } = hardware(body);
  for (const s of [-1, 1]) {
    put(0x222a36, s * 0.65, 0, 0, 0.74, 0.15, 0.35, 0, s * 0.21);
    put(0xd7ab68, s * 0.96, 0.08, 0, 0.26, 0.2, 0.68);
    put(0xff4a2f, s * 0.96, 0.08, 0.35, 0.15, 0.08, 0.04, 0, 0, true);
    const turbine = new T.Mesh(
      new T.TorusGeometry(0.33, 0.075, 6, 18),
      mat.deck,
    );
    turbine.position.set(s * 0.87, 0.14, 0);
    turbine.rotation.x = 1.57;
    body.add(turbine);
  }
  flush();
  const pod = new T.Mesh(new T.SphereGeometry(0.56, 16, 10), mat.deck);
  pod.scale.set(0.91, 0.6, 1.18);
  body.add(pod);
  const sensor = new T.Mesh(
    new T.SphereGeometry(0.18, 12, 8),
    new T.MeshBasicMaterial({ color: 0xff6638, toneMapped: false }),
  );
  sensor.position.set(0, -0.15, 0.52);
  body.add(sensor);
  const glare = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      blending: T.AdditiveBlending,
      color: 0xff2411,
    }),
  );
  glare.scale.setScalar(2.4);
  glare.position.set(0, -0.2, 0.72);
  body.add(glare);
  return body;
}

export function relay(mat: Surfaces) {
  const body = new T.Group();
  const { put, flush } = hardware(body);
  const light = new T.MeshBasicMaterial({ color: 0xffbe45, toneMapped: false });
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) {
      put(0x384053, s * 1.56, 0.38 + 0.75 * j, 0, 0.26, 0.7, 0.47);
      put(
        0xc28343,
        s * 1.56,
        0.38 + 0.75 * j,
        0.22,
        0.18,
        0.42,
        0.06,
        0,
        s * 0.21,
      );
    }
    const bar = new T.Mesh(new T.BoxGeometry(0.05, 2.8, 0.08), light);
    bar.position.set(1.4 * s, 1.5, 0.22);
    body.add(bar);
  }
  put(0x242835, 0, 3, 0, 3.42, 0.19, 0.53);
  flush();
  const sign = new T.Mesh(new T.RingGeometry(0.33, 0.399, 6), light);
  sign.position.y = 1.8;
  body.add(sign);
  const plinth = new T.Mesh(
    new T.CylinderGeometry(1.27, 1.4, 0.085, 20),
    mat.deck,
  );
  body.add(plinth);
  const curtain = new T.Mesh(
    new T.PlaneGeometry(2.8, 2.9),
    new T.MeshBasicMaterial({
      transparent: true,
      side: T.DoubleSide,
      opacity: 0.16,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  curtain.position.y = 1.5;
  body.add(curtain);
  return { body, sign, light, curtain };
}
