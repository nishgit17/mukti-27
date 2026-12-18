import { audio } from "./audio";
import type { Fight } from "./arena";
import { world } from "./world";
import {
  Action,
  Body,
  Input,
  Snapshot,
  distance,
  hz,
  gaps,
  stations,
  step,
  spawn,
} from "./game";

export function controller(
  canvas: HTMLCanvasElement,
  labels: HTMLElement[],
  update: (s: Snapshot) => void,
  status: (near: number, goal: number, fps: number, low: boolean) => void,
  notify: (s: string) => void,
  interact: (i: number) => void,
  showFight: (fight?: Fight) => void,
) {
  const sound = audio();
  let preview: number | undefined;
  let firing = false,
    stepTimer = 0;
  const game = world(canvas),
    keys = new Set<string>(),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");

  let p: Body = spawn(),
    state: Snapshot | undefined,
    moves: Input[] = [],
    heading = 0,
    face = 0,
    look = 0;
  let paused = false,
    goal = -1,
    jump = false,
    dead = false,
    busy = false,
    low = false;
  let stickX = 0,
    stickY = 0,
    drag = -1,
    px = 0,
    py = 0;
  const actions: Action[] = [];
  const scan = new URLSearchParams(location.search).get("signal");
  if (scan) {
    actions.push({ kind: "scan", value: scan });
    history.replaceState(null, "", "/verse");
  }
  const near = () =>
    p.fight ? -1 : stations.findIndex((s) => distance(p, s) < 4);
  async function sync() {
    if (dead || busy) return;
    busy = true;
    const sent = moves;
    moves = [];
    const action = state ? actions.shift() : undefined;
    try {
      const response = await fetch("/api/verse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rev: state?.rev ?? -1, moves: sent, action }),
      });
      if (!response.ok) throw Error();
      const data: Snapshot = await response.json();
      if (dead) return;
      if (action?.kind === "home" || action?.kind === "fight") {
        goal = -1;
        heading = face = look = 0;
        moves = [];
      }
      if (state && data.me.shards > state.me.shards) sound.effect("pickup");
      if (data.message === "Movement resynced" && action)
        actions.unshift(action);
      p = structuredClone(data.pos);
      for (const m of moves) step(p, m);
      showFight(p.fight ? { ...p.fight } : undefined);
      state = data;
      update(data);
      if (data.message) notify(data.message);
    } catch {
      if (!dead) {
        notify("Connection lost · Reconnecting…");
        moves = [];
      }
    } finally {
      busy = false;
      if (state && actions.length && !dead) setTimeout(sync, 120);
    }
  }
  const send = (a: Action) => {
    if (actions.length < 3) actions.push(a);
    void sync();
  };
  const poll = setInterval(() => {
    if (!document.hidden) void sync();
  }, 1800);
  function reset() {
    keys.clear();
    firing = false;
    stickX = stickY = 0;
    drag = -1;
    jump = false;
  }
  function down(e: KeyboardEvent) {
    if (
      paused ||
      !state ||
      p.fight?.health === 0 ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return;
    if (e.code === "KeyF") firing = true;
    if (!p.fight && e.code === "KeyE" && !e.repeat) {
      interact(near());
      return;
    }
    if (
      !e.repeat &&
      e.code === "Space" &&
      (p.fight || goal >= 0 || !(e.target instanceof HTMLButtonElement))
    ) {
      e.preventDefault();
      jump = true;
    }
    if (/^(Key[WASD]|Arrow)/.test(e.code)) {
      e.preventDefault();
      goal = -1;
      keys.add(e.code);
    }
  }
  function up(e: KeyboardEvent) {
    if (e.code === "KeyF") firing = false;
    keys.delete(e.code);
  }
  function start(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    drag = e.pointerId;
    px = e.clientX;
    py = e.clientY;
  }
  function pan(e: PointerEvent) {
    if (p.fight || e.pointerId !== drag) return;
    heading -= (e.clientX - px) * 0.006;
    look = Math.min(6, Math.max(-1.4, look + (e.clientY - py) * 0.016));
    px = e.clientX;
    py = e.clientY;
  }
  function stop() {
    drag = -1;
  }
  canvas.onpointerdown = start;
  canvas.onpointermove = pan;
  canvas.onlostpointercapture = stop;
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", reset);
  function axis(a: string, b: string) {
    return Number(keys.has(a)) - Number(keys.has(b));
  }
  let moving = false,
    waiting = false;
  function tick() {
    if (!state || paused || moves.length >= 300 || p.fight?.health === 0) {
      moving = false;
      return;
    }
    if (!p.fight) heading += axis("ArrowLeft", "ArrowRight") * 0.065;
    let dx =
        axis("KeyD", "KeyA") +
        stickX +
        (p.fight ? axis("ArrowRight", "ArrowLeft") : 0),
      dz = axis("KeyS", "KeyW") + axis("ArrowDown", "ArrowUp") + stickY;
    const c = Math.cos(heading),
      s = Math.sin(heading);
    let x = c * dx + s * dz,
      z = -s * dx + c * dz;
    if (goal >= 0) {
      const dest = stations[goal],
        r = Math.hypot(p.x, p.z);
      const via =
        r > 1 &&
        (Math.abs(p.x * dest.z - p.z * dest.x) > 40 ||
          p.x * dest.x + p.z * dest.z < 0);
      const target = via ? stations[6] : dest;
      const d = distance(p, target);
      if (distance(p, dest) < 2.9) {
        goal = -1;
        notify("Arrived · Interact to begin");
      } else {
        x = (target.x - p.x) / d;
        z = (target.z - p.z) / d;
        // Guided travel waits at the take-off stripes. Free movement still requires timing.
        const along = (p.x * stations[2].x + p.z * stations[2].z) / 34;
        const direction = (x * stations[2].x + z * stations[2].z) / 34;
        const atStripe =
          p.y === 0 &&
          !jump &&
          gaps.some(
            ([a, b]) =>
              (direction > 0.98 && along >= a - 0.75 && along <= a) ||
              (direction < -0.98 && along <= b + 0.75 && along >= b),
          );
        if (atStripe) {
          if (!waiting) notify("Jump now · Space or ↑");
          waiting = true;
          x = z = 0;
        } else waiting = false;
        const delta = atStripe ? 0 : Math.atan2(-x, -z) - heading;
        heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * 0.14;
      }
    }
    moving = Math.hypot(x, z) > 0.05;
    if (moving) face = Math.atan2(-x, -z);
    const scale = 100 / Math.max(1, Math.hypot(x, z));
    const input: Input = [
      Math.round(x * scale),
      Math.round(z * scale),
      (jump ? 1 : 0) + (firing && p.fight ? 2 : 0),
    ];
    jump = false;
    const before = near(),
      oldY = p.y,
      shield = p.fight?.shield,
      hp = p.fight?.health,
      wave = p.fight?.wave;
    if (input[2] & 1 && p.y === 0) sound.effect("jump");
    if (step(p, input)) {
      goal = -1;
      heading = face = look = 0;
    }
    if (oldY > 0.01 && p.y === 0) sound.effect("land");
    if (moving && p.y === 0 && --stepTimer <= 0) {
      sound.effect("step");
      stepTimer = 8;
    }
    if (p.fight) {
      if (shield && shield > p.fight.shield) sound.effect("pickup");
      if (p.fight.cooldown === 8) sound.effect("shot");
      if (hp && p.fight.health < hp) sound.effect("hit");
    }
    moves.push(input);
    if (p.fight && (p.fight.wave !== wave || (!p.fight.health && hp)))
      void sync();
    if (before !== near() && near() >= 0) void sync();
  }
  let raf = 0,
    last = 0,
    frames = 0,
    check = 0,
    fps = 0,
    slow = 0,
    acc = 0,
    lastStatus = 0;
  function frame(time: number) {
    raf = requestAnimationFrame(frame);
    if (!state || document.hidden) return;
    if (time - last < 1000 / 75) return;
    if (paused && time - last < 120) return;
    acc += Math.min(0.1, (time - last) / 1000);
    last = time;
    while (acc >= 1 / hz) {
      tick();
      acc -= 1 / hz;
    }
    if (!paused) frames++;
    if (!check) check = time;
    if (time - check > 1250) {
      if (!paused) {
        fps = Math.round((frames * 1000) / (time - check));
        slow = fps < 42 ? slow + 1 : 0;
        if (!low && slow >= 2) {
          low = true;
          game.quality(true);
        }
      }
      check = time;
      frames = 0;
    }
    if (time - lastStatus > 120) {
      if (p.fight) showFight({ ...p.fight });
      status(near(), goal, fps, low);
      lastStatus = time;
      const marker = document.getElementById("v-marker");
      if (marker)
        marker.style.transform =
          "translate(" + p.x + "px," + p.z + "px) rotate(" + -heading + "rad)";
    }
    game.render(
      p,
      heading,
      look,
      moving,
      face,
      time / 1000,
      state,
      labels,
      reduced.matches,
      preview,
    );
  }
  frame(0);
  const init = setTimeout(sync, 0);
  return {
    send,
    preview(angle?: number) {
      preview = angle;
    },
    sound: sound.toggle,
    fire(value: boolean) {
      firing = value;
    },
    pause(value: boolean) {
      paused = value;
      moving = false;
      preview = undefined;
      reset();
    },
    travel(i: number) {
      goal = i;
      look = 0;
    },
    stick(x: number, y: number) {
      stickX = x;
      stickY = y;
      if (x || y) goal = -1;
    },
    jump() {
      jump = true;
    },
    dispose() {
      dead = true;
      clearTimeout(init);
      clearInterval(poll);
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onlostpointercapture =
          null;
      sound.dispose();
      game.dispose();
    },
  };
}
