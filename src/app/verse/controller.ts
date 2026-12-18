import type { Trial } from "./routes";
import { audio } from "./audio";
import { weak, Fire, Dodge, Sprint, Strike, Walk, type Fight } from "./arena";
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
  showTrial: (trial?: Trial) => void,
  showWild: (h?: Body["wild"]) => void,
) {
  const sound = audio();
  let preview: number | undefined;
  let ax = 0,
    ay = 0,
    sticky = 0,
    pulse = 0;
  let mouseFire = false,
    manualAim = 0,
    quickShot = false;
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
  let auto = true,
    paused = false,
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
  let pendingGoal = -1;
  const actions: Action[] = [];
  const scan = new URLSearchParams(location.search).get("signal");
  if (scan) {
    actions.push({ kind: "scan", value: scan });
    history.replaceState(null, "", "/verse");
  }
  const near = () =>
    p.lobby || p.fight || p.trial
      ? -1
      : stations.findIndex((s) => distance(p, s) < 4);
  async function sync() {
    if (dead || busy) return;
    busy = true;
    const sent = moves;
    moves = [];
    const action = state ? actions.shift() : undefined;
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort(), 8000);
    try {
      const response = await fetch("/api/verse", {
        method: "POST",
        signal: request.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rev: state?.rev ?? -1, moves: sent, action }),
      });
      if (!response.ok) throw Error();
      const data: Snapshot = await response.json();
      if (dead) return;
      if (
        (["decode", "campaign", "explore"].includes(action?.kind ?? "") &&
          data.pos.trial?.status !== 1 &&
          !data.message?.startsWith("Signal rejected")) ||
        action?.kind === "home" ||
        action?.kind === "fight" ||
        action?.kind === "deeper" ||
        action?.kind === "trial"
      ) {
        goal = action?.kind === "explore" ? pendingGoal : -1;
        pendingGoal = -1;
        heading = face = look = 0;
        moves = [];
        ax = ay = 0;
        reset();
      }
      if (state && data.me.shards > state.me.shards) sound.effect("pickup");
      if (data.message === "Movement resynced" && action)
        actions.unshift(action);
      if (
        data.pos.trial &&
        (!p.trial ||
          p.trial.id !== data.pos.trial.id ||
          action?.kind === "trial" ||
          action?.kind === "campaign")
      )
        heading = face = data.pos.trial.linear
          ? 0
          : (-(data.pos.trial.id % 6) * Math.PI) / 3;
      p = structuredClone(data.pos);
      for (const m of moves) step(p, m);
      showFight(p.fight ? { ...p.fight } : undefined);
      showTrial(p.trial ? { ...p.trial } : undefined);
      state = data;
      showWild(p.wild);
      update(data);
      if (data.message) notify(data.message);
    } catch {
      if (!dead) {
        notify("Connection lost · Reconnecting…");
        reset();
        moves = [];
      }
    } finally {
      clearTimeout(timeout);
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
    sticky = pulse = 0;
    firing = mouseFire = quickShot = false;
    manualAim = 0;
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
    if (e.code === "KeyF") {
      firing = true;
      if (!e.repeat) quickShot = true;
    }
    if (e.code === "KeyR") {
      manualAim = 0;
      if (!p.fight) {
        heading =
          p.trial && !p.trial.linear ? (-(p.trial.id % 6) * Math.PI) / 3 : 0;
        look = 0;
      }
    }
    if (p.lobby && e.code === "KeyE" && !e.repeat) {
      if (state.me.transmission !== undefined || state.me.chapter === 9)
        interact(-1);
      else send({ kind: "campaign" });
      return;
    }
    if (e.code === "KeyQ" && !e.repeat) pulse |= Dodge;
    if (e.code === "KeyE" && (p.fight || p.wild || p.trial?.hive) && !e.repeat)
      pulse |= Strike;
    if (e.code === "KeyR") {
      ax = ay = 0;
    }
    if (/^(Shift|Key[EC])/.test(e.code)) keys.add(e.code);
    if (!p.fight && !p.trial && !p.wild && e.code === "KeyE" && !e.repeat) {
      interact(near());
      return;
    }
    if (
      !e.repeat &&
      e.code === "Space" &&
      (p.fight ||
        p.trial ||
        goal >= 0 ||
        !(e.target instanceof HTMLButtonElement))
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
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    // Keep a held trigger live across the approach to a nest.
    if (
      e.button === 0 &&
      (p.fight ||
        p.trial?.hive ||
        p.wild ||
        (p.trial && e.pointerType === "mouse"))
    ) {
      mouseFire = quickShot = true;
      return;
    }
    drag = e.pointerId;
    px = e.clientX;
    py = e.clientY;
  }
  function pan(e: PointerEvent) {
    if (e.pointerId !== drag) return;
    if (p.fight) {
      manualAim = 34;
      ax = Math.max(-100, Math.min(100, ax + (e.clientX - px) * 0.65));
      ay = Math.max(-100, Math.min(100, ay + (py - e.clientY) * 0.65));
      px = e.clientX;
      py = e.clientY;
      return;
    }
    heading -= (e.clientX - px) * 0.006;
    look = Math.min(6, Math.max(-1.4, look + (e.clientY - py) * 0.016));
    px = e.clientX;
    py = e.clientY;
  }
  function stop() {
    drag = -1;
    mouseFire = false;
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerup = stop;
  canvas.onpointercancel = stop;
  canvas.onpointerdown = start;
  canvas.onpointermove = pan;
  canvas.onlostpointercapture = stop;
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  function interrupted() {
    reset();
    if (document.hidden && state && !dead) void sync();
  }
  document.addEventListener("visibilitychange", interrupted);
  window.addEventListener("blur", reset);
  function axis(a: string, b: string) {
    return Number(keys.has(a)) - Number(keys.has(b));
  }
  let moving = false,
    waiting = false;
  function tick() {
    if (
      !state ||
      paused ||
      p.trial?.status ||
      moves.length >= 300 ||
      p.fight?.health === 0 ||
      (p.fight?.death ?? 0) >= 95
    ) {
      moving = false;
      return;
    }
    if (p.fight) heading = Math.atan2(p.x - p.fight.bx, p.z - p.fight.bz);
    if (p.fight) {
      if (manualAim) manualAim--;
      else {
        const mark = weak(p.fight);
        ax = mark.x / 0.042;
        ay = mark.y / 0.042;
      }
    }
    if (
      p.lobby &&
      p.z <= -34 &&
      !busy &&
      state.me.transmission === undefined &&
      (state.me.chapter ?? 0) < 9
    )
      send({ kind: "campaign" });
    let dx = axis("KeyD", "KeyA") + stickX + axis("ArrowRight", "ArrowLeft"),
      dz = axis("KeyS", "KeyW") + axis("ArrowDown", "ArrowUp") + stickY;
    if (p.trial?.linear && dz < 0 && !p.trial.hive && drag === -1) {
      heading *= 0.86;
      look *= 0.88;
    }
    const c = Math.cos(heading),
      s = Math.sin(heading);
    let x = c * dx + s * dz,
      z = -s * dx + c * dz;
    if (goal >= 0 && !p.trial && !p.fight) {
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
      (jump ? 1 : 0) |
        ((firing || mouseFire || quickShot) &&
        (p.fight || p.trial?.hive || p.wild)
          ? Fire
          : 0) |
        sticky |
        pulse |
        (keys.has("ShiftLeft") || keys.has("ShiftRight") ? Sprint : 0) |
        (keys.has("KeyC") ? Walk : 0) |
        (keys.has("KeyE") && (p.fight || p.trial?.hive || p.wild) ? Strike : 0),
      Math.round(ax),
      Math.round(ay),
    ];
    jump = quickShot = false;
    pulse = 0;
    const before = near(),
      cells = p.trial?.cells,
      oldY = p.y,
      shots = p.fight?.shots,
      charge = p.fight?.charge,
      roll = p.roll,
      hp = p.fight?.health,
      death = p.fight?.death;
    const hive = p.wild ?? p.trial?.hive,
      oldHP = hive?.hp,
      oldShots = hive?.shots,
      checkpoint = p.trial?.checkpoint;
    if (input[2] & 1) sound.effect("jump");
    if (step(p, input)) {
      goal = -1;
      heading = face = look = 0;
    }
    if (hive && oldShots !== hive.shots) sound.effect("shot");
    if (hive && oldHP !== hive.hp) sound.effect("hit");
    if (!checkpoint && p.trial?.checkpoint)
      notify("Checkpoint · One rescue costs 3 s");
    if (!hive && p.wild) notify("Ambush · Hold F to fire · E to strike");
    if (oldY > 0.01 && p.y === 0) sound.effect("land");
    if (moving && p.y === 0 && --stepTimer <= 0) {
      sound.effect("step");
      stepTimer = 8;
    }
    if (!roll && p.roll) sound.effect("jump");
    if (p.fight) {
      if (charge === 1) sound.effect("impact");
      if (shots !== p.fight.shots)
        sound.effect(p.fight.slash ? "land" : "shot");
      if (hp && p.fight.health < hp) sound.effect("hit");
    }
    moves.push(input);
    if (p.trial) {
      if (cells !== p.trial.cells) sound.effect("pickup");
      if (p.trial.alert === 25) sound.effect("hit");
      if (p.trial.status) void sync();
    }
    if (
      p.fight &&
      ((!death && p.fight.death) ||
        p.fight.death === 95 ||
        (!p.fight.health && hp))
    )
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
        if (auto && !low && slow >= 2) {
          low = true;
          game.quality(true);
        }
      }
      check = time;
      frames = 0;
    }
    if (time - lastStatus > (p.fight ? 55 : 120)) {
      if (p.fight) showFight({ ...p.fight });
      canvas.parentElement?.style.setProperty(
        "--stamina",
        (p.stamina ?? 100) + "%",
      );
      if (p.trial) showTrial({ ...p.trial });
      showWild(
        p.wild && p.wild.kills < p.wild.enemy.length
          ? { ...p.wild }
          : undefined,
      );
      status(near(), goal, fps, low);
      lastStatus = time;
      const marker = document.getElementById("v-marker");
      if (marker)
        marker.style.transform =
          "translate(" +
          p.x * Math.min(1, 36 / Math.hypot(p.x, p.z)) +
          "px," +
          p.z * Math.min(1, 36 / Math.hypot(p.x, p.z)) +
          "px) rotate(" +
          -heading +
          "rad)";
    }
    sound.phase(
      p.fight && !p.fight.death
        ? p.fight.phase + 1
        : p.trial?.hive || p.wild
          ? 2
          : p.trial
            ? 1
            : 0,
      p.run ? 0.19 : p.trial ? 0.11 : 0.055,
    );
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
    hold(flag: number, value: boolean) {
      if (value) {
        sticky |= flag;
        pulse |= flag;
      } else sticky &= ~flag;
    },
    dodge() {
      pulse |= Dodge;
    },
    quality(level: string) {
      low = level === "low";
      slow = 0;
      auto = level === "auto";
      game.quality(low);
    },
    fire(value: boolean) {
      firing = value;
      if (value) quickShot = true;
    },
    pause(value: boolean) {
      paused = value;
      moving = false;
      preview = undefined;
      reset();
    },
    travel(i: number) {
      if (p.trial || p.lobby) {
        pendingGoal = i;
        send({ kind: "explore" });
        return;
      }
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
      document.removeEventListener("visibilitychange", interrupted);
      window.removeEventListener("blur", reset);
      canvas.oncontextmenu = canvas.onpointerup = canvas.onpointercancel = null;
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onlostpointercapture =
          null;
      sound.dispose();
      game.dispose();
    },
  };
}
