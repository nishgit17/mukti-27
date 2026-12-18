import { test } from "node:test";
import { deepStrictEqual, equal, ok } from "node:assert/strict";
import { spawn, step, type Input } from "./game";
import { cell, radius, newRun, required, shieldCount } from "./arena";

const start = () => ({ ...spawn(), fight: newRun() });

test("firing cannot bypass shields, and standing still ends the run", () => {
  const p = start();
  for (let t = 0; t < 900; t++) step(p, [0, 0, 2]);
  equal(p.fight.health, 0);
  equal(p.fight.hits, 0);
  const end = structuredClone(p);
  step(p, [100, 0, 3]);
  deepStrictEqual(p, end);
});

test("jump clears a shockwave, but a targeted blast requires moving", () => {
  const p = start();
  p.fight.tick = 36;
  for (let t = 0; t < 12; t++) step(p, [0, 0, t === 0 ? 1 : 0]);
  equal(p.fight.health, 5);
  p.fight.markZ = p.z;
  p.fight.charge = 1;
  ok(p.y > 0.55);
  step(p, [0, 0, 0]);
  equal(p.fight.health, 4);
});

test("a run can advance beyond the difficulty cap", () => {
  const p = start();
  Object.assign(p.fight, {
    wave: 100,
    shield: 0,
    hits: required(100) - 1,
    health: 4,
    tick: 0,
  });
  step(p, [0, 0, 2]);
  equal(p.fight.wave, 101);
  equal(p.fight.health, 5);
  equal(p.fight.shield, shieldCount(101));
  equal(p.fight.hits, 0);
});

test("movement, jumping and firing clear three waves and replay identically", () => {
  const p = start(),
    replay = start(),
    inputs: Input[] = [];
  while (p.fight.wave <= 3 && inputs.length < 1000) {
    const f = p.fight,
      t = cell(f);
    let x = t.x - p.x,
      z = t.z - p.z;
    if (!f.shield || Math.hypot(x, z) < 1) {
      x = p.z;
      z = -p.x;
    }
    const factor = 100 / Math.max(0.01, Math.hypot(x, z));
    const gap = Math.hypot(p.x, p.z) - radius(f);
    const input: Input = [
      Math.round(x * factor),
      Math.round(z * factor),
      gap >= 0 && gap < 1.95 && f.tick > 0 ? 3 : 2,
    ];
    inputs.push(input);
    step(p, input);
  }
  equal(p.fight.wave, 4);
  for (const input of inputs) step(replay, input);
  deepStrictEqual(p, replay);
});
