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
  breaks,
  beams,
  lights,
  trial,
  point,
  laneX,
  local,
} from "./routes";
function pilot(id: number) {
  const p = { ...spawn(), ...point(id % 6, 36), trial: trial(id) };
  const t = p.trial;
  for (let j = 0; j < 900 && !t.status; j++) {
    const { r, u } = local(id % 6, p);
    let x = 0,
      z = 1;
    if (id === 0 || id === 3) {
      const k = lanes.findIndex((_, i) => !(t.cells & (1 << i)));
      if (k >= 0) {
        x = laneX(k) - u;
        z = lanes[k] - r;
      }
    }
    const d = Math.hypot(x, z);
    const move = point(id % 6, z / d, x / d);
    const jump = (id === 2 ? breaks.map((a) => a[0]) : beams).some(
      (b) => b - r > 0 && b - r < (id === 2 ? 0.86 : 2.5),
    );
    const avoid =
      (id === 1 || id === 5) && lights.some((l) => l - r > 0 && l - r < 2.9);
    step(p, [
      Math.round(move.x * 100),
      Math.round(move.z * 100),
      (jump ? 1 : 0) | (avoid || (id === 4 && t.charge === 6) ? Dodge : 0),
    ]);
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
  for (let i = 0; i < 640; i++) step(p, [0, i < 290 ? -100 : 0, 0]);
  equal(p.trial.status, -1);
});
