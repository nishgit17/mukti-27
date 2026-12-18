// One deterministic fight simulation for local prediction and authoritative replay.
import type { Body } from "./game";

export function newRun() {
  return {
    wave: 1,
    health: 5,
    tick: -60,
    shield: 2,
    hits: 0,
    cooldown: 0,
    hurt: 0,
    markX: 0,
    markZ: 0,
    charge: 0,
  };
}
export type Fight = ReturnType<typeof newRun>;
export const required = (wave: number) => 10 + Math.min(30, wave * 2);
export const shieldCount = (wave: number) =>
  Math.min(4, 2 + Math.floor(wave / 3));
export const period = (wave: number) => Math.max(54, 110 - wave * 5);
export const radius = (f: Fight) =>
  f.tick < 0
    ? -1
    : (f.tick % period(f.wave)) * (0.155 + Math.min(10, f.wave) * 0.008);
export function cell(f: Fight) {
  const angle = f.wave * 2.15 + f.shield * 2.34;
  const d = f.shield % 2 ? 8.6 : 5.8;
  return { x: Math.sin(angle) * d, z: Math.cos(angle) * d };
}
export function battle(p: Body, fire: boolean) {
  const f = p.fight!;
  if (!f.health) return;
  const d = Math.hypot(p.x, p.z) || 0.001;
  const r = Math.max(2.8, Math.min(10.65, d));
  p.x *= r / d;
  p.z *= r / d;
  f.tick++;
  if (f.tick < 0) return;
  if (f.hurt > 0) f.hurt--;
  if (f.cooldown > 0) f.cooldown--;
  const ring = radius(f);
  const damage = () => {
    if (f.hurt === 0) {
      f.health--;
      f.hurt = 33;
    }
  };
  if (Math.abs(ring - r) < 0.38 && p.y < 0.55) damage();
  // A lock-on blast forces the player to keep changing position, even when airborne.
  if (f.tick % Math.max(52, 88 - f.wave * 3) === 14) {
    f.markX = p.x;
    f.markZ = p.z;
    f.charge = Math.max(19, 37 - f.wave);
  }
  if (
    f.charge > 0 &&
    --f.charge === 0 &&
    Math.hypot(p.x - f.markX, p.z - f.markZ) < 2.25
  )
    damage();
  if (!f.health) return;
  if (f.shield) {
    const target = cell(f);
    if (Math.hypot(p.x - target.x, p.z - target.z) < 1.35) f.shield--;
  } else if (fire && !f.cooldown) {
    f.cooldown = 8;
    if (++f.hits >= required(f.wave)) {
      const wave = f.wave + 1,
        health = Math.min(5, f.health + 1);
      Object.assign(f, newRun(), { wave, health, shield: shieldCount(wave) });
    }
  }
}
