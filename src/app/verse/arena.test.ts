import { test } from "node:test";
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { spawn, step, type Input } from "./game";
import { Dodge, Fire, Strike, newRun, weak, required } from "./arena";
function start() {
  return { ...spawn(), z: 16, fight: newRun() };
}
test("standing still and holding fire loses, death freezes the body", () => {
  const p = start();
  for (let i = 0; i < 1000; i++) step(p, [0, 0, Fire]);
  equal(p.fight.health, 0);
  const end = structuredClone(p);
  step(p, [100, 0, 1]);
  deepStrictEqual(p, end);
});
test("sweep can be jumped, missed shots consume energy", () => {
  const p = start();
  Object.assign(p.fight, { tick: 10, charge: 8, attack: 1 });
  for (let i = 0; i < 9; i++) step(p, [0, 0, i ? 0 : Fire | 1, 100, 100]);
  equal(p.fight.health, 100);
  equal(p.fight.hits, 0);
  equal(p.fight.shots, 1);
  ok(p.y > 0.6);
});
test("evading a hit opens a ranged counter window", () => {
  const p = start();
  Object.assign(p.fight, { tick: 10, charge: 3, attack: 0 });
  for (let i = 0; i < 13; i++) step(p, [0, 0, i ? Strike : Dodge]);
  equal(p.fight.evades, 1);
  equal(p.fight.hits, 64);
  equal(p.fight.health, 100);
});
test("all phases, victory and replay agree through the death sequence", () => {
  const p = start(),
    replay = start(),
    moves: Input[] = [];
  const phases = new Set<number>();
  for (let i = 0; i < 1500 && p.fight.death < 95; i++) {
    const f = p.fight,
      w = weak(f);
    phases.add(f.phase);
    const input: Input = [
      0,
      f.charge && f.attack === 3 ? -100 : f.charge && f.attack === 4 ? 100 : 0,
      f.charge === 5 && f.attack < 3 ? Dodge : f.counter ? Strike : Fire,
      Math.round(w.x / 0.042),
      Math.round(w.y / 0.042),
    ];
    moves.push(input);
    step(p, input);
  }
  moves.forEach((m) => step(replay, m));
  deepStrictEqual(p, replay);
  equal(phases.size, 3);
  equal(p.fight.death, 95);
  equal(p.fight.hits, required(1));
});

import {
  lanes,
  decks,
  laneAt,
  beams,
  lights,
  trial,
  point,
  laneX,
  local,
} from "./routes";
function pilot(id: number, moves: Input[] = [], linear = false) {
  const route = trial(id, linear);
  const p = { ...spawn(), ...point(id % 6, 36, 0, route), trial: route };
  const t = p.trial;
  let jumpAt = -100;
  for (let j = 0; j < 1300 && !t.status; j++) {
    const { r, u } = local(id % 6, p, t);
    let x = -u,
      z = 2;
    const list = decks[id % 6],
      k = list.findIndex((d) => d[1] >= r);
    const on = list[k],
      next = list[k + 1];
    if (t.hive) {
      x = -u;
      z = 105 - r;
      if (Math.hypot(x, z) < 0.4) x = z = 0;
    } else if (id === 0 || id === 3) {
      const n = lanes.findIndex((_, i) => !(t.cells & (1 << i)));
      if (n >= 0) {
        x = laneX(n) - u;
        z = lanes[n] - r;
      }
    } else if (on && (r < on[0] + 1 || (on[5] && r < on[1]))) {
      x = laneAt(on, t.tick + Math.max(0, (on[0] - r) * 3)) - u;
      z = 2;
    } else if (next && on && on[1] - r < 4) {
      x = laneAt(next, t.tick + 23) - u;
      z = next[0] + 1 - r;
    }
    const d = Math.hypot(x, z) || 1;
    const move = point(linear ? 0 : id % 6, z / d, x / d);
    const edge = on && on[1] - r < 0.95 && on[1] < 90 && r >= on[0];
    const laser =
      (id === 6 || id === 5) &&
      beams.some((b) => b - r > 0 && b - r < (id === 5 ? 2 : 2.6));
    const jump =
      ((edge || laser) && p.vy === 0) ||
      ([2, 4, 5].includes(id) &&
        j - jumpAt === 13 &&
        !(id === 4 && r > 54 && r < 61));
    if (jump && p.vy === 0) jumpAt = j;
    const avoid =
      (id === 1 || id === 5) &&
      lights.some(
        (l) => l - r > 0 && l - r < 2.9 && (l === 89 || (id === 1 && l === 52)),
      );
    const evade = t.hive?.enemy.some(
      (e) => e.charge === 5 && Math.hypot(e.x - u, e.z - r) < 4,
    );
    if (evade) {
      x = u > 0 ? -1 : 1;
      z = 0;
      Object.assign(move, point(linear ? 0 : id % 6, 0, x * d));
    }
    const input: Input = [
      Math.round(move.x * 100),
      Math.round(move.z * 100),
      (evade ? Dodge : Fire) |
        (jump ? 1 : 0) |
        (!t.hive &&
        (avoid || (id === 4 && t.charge === 6 && (!p.vy || (r > 55 && r < 62))))
          ? Dodge
          : 0),
    ];
    moves.push(input);
    step(p, input);
  }
  return t;
}
for (let i = 0; i < 7; i++)
  test("field contract " + i + " can be completed with normal inputs", () => {
    const t = pilot(i);
    equal(t.status, 1, JSON.stringify(t));
  });

test("phase locks resist static fire and the kill clock stops at impact", () => {
  const p = start();
  for (let i = 0; i < 900; i++) step(p, [0, 0, Fire, 0, 57]);
  equal(p.fight.phase, 0);
  equal(p.fight.health, 0);
  const q = start();
  Object.assign(q.fight, {
    tick: 733,
    hits: required(1) - 1,
    phase: 2,
    breaks: 3,
  });
  step(q, [0, 0, Fire]);
  const time = q.fight.tick;
  for (let i = 0; i < 95; i++) step(q, [0, 0, Fire]);
  equal(q.fight.tick, time);
  equal(q.fight.death, 95);
});
test("the server simulation rejects an idle run and an uncollected relay", () => {
  const p = { ...spawn(), ...point(0, 36), trial: trial(0) };
  for (let i = 0; i < 1100; i++) step(p, [0, i < 290 ? -100 : 0, 0]);
  equal(p.trial.status, -1);
});

import { init, play } from "./session.server";
import { liberated, infestation } from "./colony";
test("server preserves the planet through reloads, replays and a first kill", () => {
  let save = init("campaign");
  function send(input: Input[], kind?: string, value?: string) {
    save.updated = Date.now() - 11000;
    const message = play(save, input, kind ? { kind, value } : undefined);
    ok(message !== "Movement resynced");
    save = JSON.parse(JSON.stringify(save));
  }
  function hunt() {
    send([], "fight");
    let frames = 0;
    while (save.pos.fight!.death < 95 && frames++ < 1700) {
      const f = save.pos.fight!,
        w = weak(f);
      send([
        [
          0,
          f.charge && f.attack === 3
            ? -100
            : f.charge && f.attack === 4
              ? 100
              : 0,
          f.charge === 5 && f.attack < 3 ? Dodge : f.counter ? Strike : Fire,
          Math.round(w.x / 0.042),
          Math.round(w.y / 0.042),
        ],
      ]);
    }
    equal(save.pos.fight!.death, 95);
  }
  hunt();
  equal(liberated(save.me), 0);
  for (const i of [0, 0, 1, 2, 3, 4, 5]) {
    const moves: Input[] = [];
    pilot(i, moves);
    send([], "trial", String(i));
    while (moves.length) send(moves.splice(0, 45));
    equal(save.pos.trial?.status, 1);
    equal(
      liberated(save.me),
      infestation.slice(0, i + 1).reduce((sum, v) => sum + v, 0),
    );
  }
  equal(save.me.nests?.length, 6);
  ok(save.me.enemies! >= 24);
  hunt();
  equal(save.pos.fight?.finale, true);
  equal(liberated(save.me), 100);
  send([], "deeper");
  equal(save.pos.fight?.wave, 2);
  equal(save.pos.fight?.finale, false);
  send([], "home");
  deepStrictEqual(save.pos.safe, save.me.nests);
  send([]);
  equal(save.pos.safe?.length, 6);
});
test("checkpoint rescue is finite and the deck gives way", () => {
  const p = { ...spawn(), ...point(2, 59), trial: { ...trial(2), tick: 1 } };
  step(p, [0, 0, 0]);
  ok(p.trial.checkpoint);
  p.y = -5;
  step(p, [0, 0, 0]);
  equal(p.trial.retries, 1);
  equal(p.trial.tick, 93);
  p.y = -5;
  step(p, [0, 0, 0]);
  equal(p.trial.status, -1);
  const a = {
    ...spawn(),
    ...point(4, 53, 3),
    y: 1,
    trial: { ...trial(4), tick: 1 },
  };
  for (let j = 0; j < 50; j++) step(a, [0, 0, 0]);
  ok(a.y < 0);
});
test("free roam changes after recovery", () => {
  const p: import("./game").Body = { ...spawn(), ...point(1, 50) };
  step(p, [0, 0, 0]);
  ok(p.wild);
  p.safe = [1];
  step(p, [0, 0, 0]);
  equal(p.wild, undefined);
});

import { itinerary } from "./campaign";
import { swarm, hatch } from "./colony";
test("campaign saves the nine stages, checks each answer and restores the next encounter", () => {
  let s = init("straight");
  function send(moves: Input[] = [], kind?: string, value?: string) {
    s.updated = Date.now() - 11000;
    play(s, moves, kind ? { kind, value } : undefined);
    s = JSON.parse(JSON.stringify(s));
  }
  send([], "decode", "0-0");
  equal(s.me.chapter, undefined);
  send([], "campaign");
  for (let k = 0; k < itinerary.length; k++) {
    const id = itinerary[k];
    if (id >= 0) {
      equal(s.pos.trial?.linear, true);
      equal(s.pos.z, -36 - id * 80);
      const moves: Input[] = [];
      pilot(id, moves, true);
      while (moves.length) send(moves.splice(0, 40));
      equal(s.pos.trial?.status, 1, "sector " + id + " " + s.pos.trial?.reason);
      equal(s.me.transmission, id);
      const xp = s.me.xp;
      send([], "decode", id + "-9");
      send([], "campaign");
      equal(s.me.transmission, id);
      equal(s.me.xp, xp);
      send([], "decode", id + "-" + [0, 1, 2, 1, 2, 0][id]);
      equal(s.me.transmission, undefined);
    } else {
      equal(s.pos.fight?.guardian, -id - 1);
      for (let n = 0; n < 2000 && s.pos.fight!.death < 95; n++) {
        const f = s.pos.fight!,
          w = weak(f);
        send([
          [
            0,
            f.charge && f.attack === 3
              ? -100
              : f.charge && f.attack === 4
                ? 100
                : 0,
            f.charge === 5 && f.attack < 3 ? Dodge : f.counter ? Strike : Fire,
            Math.round(w.x / 0.042),
            Math.round(w.y / 0.042),
          ],
        ]);
      }
      equal(s.pos.fight?.death, 95, "boss " + id);
      equal(s.me.chapter, k + 1);
      if (k < 8) {
        send([], "home");
        send([], "campaign");
      }
    }
    equal(s.me.chapter, k + 1);
  }
  equal(s.me.kills, 1);
  equal(s.me.freed, true);
  equal(s.pos.fight?.finale, true);
});
test("auto-lock selects the nearest threat and waits for a target before spending heat", () => {
  const h = hatch(0);
  swarm(h, spawn(), 50, 0, Fire);
  equal(h.shots, 0);
  equal(h.heat, 0);
  swarm(h, spawn(), 96, 0, Fire);
  equal(h.target, 0);
  equal(h.hits, 1);
  for (const e of h.enemy) e.hp = 0;
  h.kills = h.enemy.length;
  h.fire = 0;
  swarm(h, spawn(), 93, 0, Fire);
  equal(h.target, -2);
  equal(h.core, 5);
});
