import { creatures } from "./creatures";
import { pilotFactory } from "./pilot";
import { frontier } from "./frontier";
import { combat } from "./combat";
import * as T from "three";
import { stations, gems, Body, Snapshot, distance } from "./game";

import {
  surfaces,
  skyDome,
  landing,
  landscape,
  orbitalTraffic,
} from "./planet";
import { point, sector } from "./routes";
export function world(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.12, 260);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  camera.far = 600;
  const mat = surfaces(),
    sky = skyDome(scene, mat);
  const fog = new T.FogExp2(0x596482, 0.009);
  scene.fog = fog;
  const hemi = new T.HemisphereLight(0xb9d7ff, 0x867095, 1.17);
  const sun = new T.DirectionalLight(0xffd7aa, 3.65);
  const rim = new T.DirectionalLight(0x83cfff, 1.42);
  rim.position.set(7, 3, 5);
  scene.add(sun, sun.target, hemi, rim);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -19,
    right: 19,
    top: 19,
    bottom: -19,
    near: 0.3,
    far: 90,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.024;
  sun.shadow.bias = -0.0002;
  const { rocks, moon } = landscape(scene, mat);
  const rockCount = rocks.count;
  const summit = new T.Mesh(new T.IcosahedronGeometry(1, 5), mat.stone);
  summit.position.set(0, 3, 24);
  summit.scale.set(8, 18, 9);
  summit.visible = false;
  scene.add(summit);
  const crystal = new T.OctahedronGeometry(),
    temp = new T.Object3D();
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
  const hub = landing(scene, mat, glowMap);
  const traffic = orbitalTraffic(scene, mat);
  const fauna = creatures(mat);
  const outskirts = frontier(scene, mat, glowMap, fauna);
  const { pilot, dispose: disposePilots } = pilotFactory(scene, mat);
  const vapor = new T.Group();
  scene.add(vapor);
  for (let j = 0; j < 18; j++) {
    const fogbank = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        depthWrite: false,
        transparent: true,
        color: 0x96aed0,
        opacity: 0.29,
      }),
    );
    fogbank.position.set(
      Math.sin(j * 2.4) * 56,
      -7 - (j % 4) * 3,
      Math.cos(j * 2.4) * 56,
    );
    fogbank.scale.set(102, 21, 1);
    vapor.add(fogbank);
  }
  let ending = 0,
    shadowTime = 0,
    endTime = 0;
  let arena: ReturnType<typeof combat> | undefined;
  const smooth = new T.Vector3();
  let intro = 1,
    combatView = 0,
    pitch = 0;
  let last = 0,
    stride = 0,
    gait = 0;
  const hero = pilot(true),
    peers = new Map<string, ReturnType<typeof pilot>>();
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: glowMap,
      depthWrite: false,
      color: 0x060811,
      transparent: true,
      opacity: 0.6,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(2.5, 4, 1);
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
  const projected = new T.Vector3(),
    projectedColor = new T.Color();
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
    // Rebase the camera near the current 80 m section without resetting player distance.
    if (p.trial?.linear) p = { ...p, z: p.z + 80 * p.trial.id };
    const straight = !!(p.lobby || p.trial?.linear);
    hub.visible = !straight;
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
    const hive = p.trial?.hive ?? p.wild;
    const foe = hive?.enemy[hive.target];
    const locked =
      hive && (foe || hive.target === -2)
        ? point(p.trial?.linear ? 0 : hive.id, foe?.r ?? 109, foe?.u ?? 0)
        : null;
    // Aim the upper body independently of the view. A low target should never pull the camera down.
    const height = foe ? (foe.kind === 1 ? 3 : 0.66) : 2.1;
    const elevation = locked
      ? Math.atan2(
          height - 1.45 - p.y,
          Math.max(1.2, Math.hypot(locked.x - p.x, locked.z - p.z)),
        )
      : 0;
    pitch += (elevation - pitch) * mix;
    combatView +=
      ((hive ? 1 : 0) - combatView) * (reduced ? 1 : 1 - Math.exp(-dt * 9));
    const target =
      preview ??
      (p.fight
        ? Math.atan2(p.x - p.fight.bx, p.z - p.fight.bz)
        : locked
          ? Math.atan2(p.x - locked.x, p.z - locked.z)
          : hive
            ? heading
            : face);
    const finale = p.fight?.finale && p.fight.death >= 95;
    if (!finale) ending = 0;
    else
      ending = reduced
        ? 14
        : Math.min(14, ending + (ending ? Math.min(0.45, t - endTime) : dt));
    endTime = t;
    summit.visible = !!finale;
    const turn = target - hero.body.rotation.y;
    hero.body.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * mix;
    hero.body.position.set(
      smooth.x,
      smooth.y + 0.025 + (reduced ? 0 : 0.045 * Math.abs(swing)),
      smooth.z,
    );
    hero.pose(
      preview !== undefined ? 3 : state.me.suit,
      swing,
      preview === undefined && Math.abs(p.vy) > 0.3,
      !!p.fight?.cooldown || !!hive?.fire,
      p.fight?.slash ?? (hive && !hive.impact ? hive.fire : 0),
      p.roll,
      p.land,
      t,
      p.run,
      !finale && (!!p.fight || !!hive),
      p.fight?.lance,
      p.vy,
      p.mantle,
      gait,
      stride,
      pitch,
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
    if (p.fight && !finale) {
      if (!arena) arena = combat(glowMap, mat, fauna);
      if (hero.body.parent !== arena.scene) {
        arena.scene.add(hero.body);
        labels.forEach((el) => (el.hidden = true));
      }
      arena.render(p, camera, reduced ? 0 : t, reduced);
      renderer.render(arena.scene, camera);
      return;
    }
    if (hero.body.parent !== scene) scene.add(hero.body);
    shadow.position.set(smooth.x + 0.21, 0.033, smooth.z + 0.49);
    shadow.visible = Math.abs(p.y) < 0.025 && !finale;
    if (preview !== undefined) {
      shadow.visible = false;
      hero.body.position.set(0, 10, 0);
      const dist =
        Math.max(1.76, 0.78 / camera.aspect) /
        Math.tan((camera.fov * Math.PI) / 360);
      camera.position.set(0, 11.28, dist);
      camera.lookAt(0, 11.08, 0);
    } else {
      const s = Math.sin(heading),
        c = Math.cos(heading),
        traversal = !!p.trial;
      const offset = Math.min(camera.aspect * 0.69, 0.74),
        back = T.MathUtils.lerp(
          traversal ? 5.3 + Math.max(0, 0.85 - camera.aspect) * 4 : 4.18,
          5.06,
          combatView,
        );
      const y = smooth.y * 0.72;
      camera.position.set(
        smooth.x + s * back + c * offset,
        T.MathUtils.lerp(
          traversal ? 1.85 + 0.32 * back : 2.14,
          3.95,
          combatView,
        ) +
          y +
          look,
        smooth.z + c * back - s * offset,
      );
      camera.lookAt(
        smooth.x + c * offset,
        T.MathUtils.lerp(traversal ? 1.85 : 1.91, 1.27, combatView) + y,
        smooth.z - s * offset,
      );
    }
    if (intro > 0) {
      intro = Math.max(0, intro - dt * 0.4);
      const k = intro * intro;
      camera.position.add(projected.set(-8 * k, 8 * k, 10 * k));
      camera.lookAt(smooth.x, 1.94 + smooth.y * 0.6 + k * 4, smooth.z - k * 13);
    }
    if (finale) {
      hero.body.position.set(-0.95, 20.82, 24);
      hero.body.rotation.set(0, 0, 0);
      const k = Math.max(0, (ending - 6) / 8);
      if (ending < 6) {
        camera.position.set(
          Math.sin(ending * 0.62) * 56,
          36 + ending * 2,
          Math.cos(ending * 0.62) * 56,
        );
        camera.lookAt(0, 0, 0);
      } else {
        camera.position.set(2.7 - k * 2, 25.2 - k * 2.2, 34 - k * 5.4);
        camera.lookAt(0, 23.22, 24);
      }
    }
    const region = p.trial?.linear ? p.trial.id : sector(p.x, p.z),
      outer = (!!p.trial || Math.hypot(p.x, p.z) > 42) && !finale;
    const free = finale ? Math.min(1, ending / 8) : state.me.freed ? 1 : 0;
    const storm =
      !reduced && outer && !state.me.nests?.includes(region)
        ? Math.pow(Math.max(0, Math.sin(t * 0.76 + region)), 100) *
          Math.max(0, Math.cos(t * 25))
        : 0;
    fog.color
      .set(
        outer
          ? [0x465977, 0x1f566d, 0x686789, 0x466783, 0xa34127, 0x354555][region]
          : 0x626887,
      )
      .lerp(projectedColor.set(0xa1bdd1), free * 0.8);
    fog.density = (outer ? 0.013 : 0.0084) - free * 0.003;
    sky.material.uniforms.tint.value
      .copy(fog.color)
      .convertLinearToSRGB()
      .multiplyScalar(1.3);
    sky.material.uniforms.storm.value = storm;
    const orchard = outer && region === 1,
      ashfall = outer && region === 4;
    hemi.color.set(orchard ? 0x4fbeff : ashfall ? 0xff9766 : 0xb9d7ff);
    rim.color.set(orchard ? 0x4daaff : ashfall ? 0xe48464 : 0x83cfff);
    sun.color.set(orchard ? 0x9adaff : ashfall ? 0xff8954 : 0xffd7aa);
    hemi.intensity = 1.12 + storm * 2 + free * 0.85;
    if (!sun.shadow.autoUpdate && t - shadowTime > 0.08) {
      sun.shadow.needsUpdate = true;
      shadowTime = t;
    }
    sun.position.copy(hero.body.position);
    sun.target.position.copy(sun.position);
    sun.position.add(projected.set(-15, 18, -24));
    sun.intensity = (orchard ? 1.74 : 3.85) + free * 1.2;
    outskirts(p, state.me, reduced ? 0 : t, ending);
    sky.position.copy(camera.position);
    moon.position.copy(camera.position).add(projected.set(-173, 63, 152));
    const clock = reduced ? 0 : t;
    traffic(clock, free > 0.8);
    vapor.rotation.y = clock * 0.018;
    let n = 0;
    gems.forEach((g, i) => {
      if (
        state.me.gems.includes(i) ||
        (g.x - p.x) * Math.sin(heading) + (g.z - p.z) * Math.cos(heading) > 0.1
      )
        return;
      temp.position.set(
        g.x,
        (i === 0 ? 1.15 : 0.82) + 0.16 * Math.sin(clock * 2 + i),
        g.z,
      );
      temp.scale.set(0.16, 0.31, 0.16);
      temp.rotation.set(0, clock * 1.7, 0);
      temp.updateMatrix();
      shards.setMatrixAt(n++, temp.matrix);
    });
    shards.count = straight || p.fight ? 0 : n;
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
        !straight &&
        !v.lobby &&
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
      projected.set(s.x, i === 6 ? 3.65 : 2.7, s.z).project(camera);
      el.hidden =
        straight ||
        !!p.trial ||
        preview !== undefined ||
        !!p.fight ||
        projected.z > 1 ||
        projected.z < 0 ||
        Math.abs(projected.x) > 0.88 ||
        Math.abs(projected.y) > 0.73 ||
        d < 4 ||
        d > 26 ||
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
      renderer.shadowMap.enabled = true;
      sun.shadow.autoUpdate = !low;
      rocks.count = low ? Math.ceil(rockCount / 2) : rockCount;
      vapor.visible = !low;
      density = low ? 0.8 : Math.min(devicePixelRatio, 1.45);
      resize();
    },
    dispose() {
      observer.disconnect();
      disposePilots();
      glowMap.dispose();
      arena?.dispose();
      fauna.dispose();
      mat.dispose();
      sun.shadow.dispose();
      const resources = new Set<T.BufferGeometry | T.Material>();
      for (const stage of [scene, arena?.scene])
        stage?.traverse((o) => {
          if (o instanceof T.Sprite) resources.add(o.material);
          if (o instanceof T.Mesh && o.material.map instanceof T.CanvasTexture)
            o.material.map.dispose();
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
