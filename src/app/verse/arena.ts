import type { Body } from "./game";
export const Fire = 2,
  Dodge = 4,
  Sprint = 8,
  Strike = 16,
  Walk = 32;
export const required = (wave: number) => 460 + Math.min(5, wave - 1) * 24;
export const attacks = [
  ["Rift cleaver", "Strafe clear of the red path"],
  ["Bone sweep", "Jump or dodge at impact"],
  ["Starfall", "Sprint out of the blast"],
  ["Gravity well", "Move inside 11 m"],
  ["Heart rupture", "Back away beyond 12 m"],
] as const;
const patterns = [
  [0, 1, 2, 1],
  [2, 4, 0, 1, 3],
  [3, 1, 4, 2, 0, 1, 0],
];
export function newRun(wave = 1, lance = false, shielded = false) {
  return {
    wave,
    breaks: 0,
    health: 100,
    tick: -93,
    hits: 0,
    phase: 0,
    cooldown: 0,
    hurt: 0,
    markX: 0,
    markZ: 1,
    charge: 0,
    attack: 0,
    serial: 0,
    recovery: 0,
    exposed: 0,
    counter: 0,
    flash: 0,
    slash: 0,
    shots: 0,
    accurate: 0,
    evades: 0,
    critical: 0,
    aimX: 0,
    aimY: 0,
    energy: 100,
    death: 0,
    enrage: 0,
    lance,
    shielded,
  };
}
export type Fight = ReturnType<typeof newRun>;
export const seals = (f: Fight) => (f.phase === 2 ? 3 : 2);
export const windup = (f: Fight) =>
  [47, 38, 38, 66, 57][f.attack] - f.phase * 4 - Math.min(6, f.wave - 1);
export const weak = (f: Fight) =>
  [
    { x: 0, y: 2.4 },
    { x: -2.55, y: 0.98 },
    { x: 2.55, y: 0.98 },
  ][f.phase];
export function threatened(p: Body) {
  const f = p.fight!,
    d = Math.hypot(p.x, p.z);
  switch (f.attack) {
    case 0:
      return (
        Math.abs(p.x * f.markZ - p.z * f.markX) < 3.2 &&
        p.x * f.markX + p.z * f.markZ > 0
      );
    case 1:
      return p.y < 0.62;
    case 2:
      return Math.hypot(p.x - f.markX, p.z - f.markZ) < 4.65;
    case 3:
      return d > 11;
    default:
      return d < 12;
  }
}
export function battle(p: Body, flags: number, ax: number, ay: number) {
  const f = p.fight!;
  const d = Math.hypot(p.x, p.z) || 1,
    r = Math.max(6, Math.min(21, d));
  p.x *= r / d;
  p.z *= r / d;
  f.aimX = ax * 0.042;
  f.aimY = ay * 0.042;
  if (f.death) {
    f.death++;
    return;
  }
  if (f.tick++ < 0) return;
  f.breaks ??= 0;
  for (const k of [
    "hurt",
    "exposed",
    "cooldown",
    "counter",
    "slash",
    "flash",
    "enrage",
  ] as const)
    if (f[k] > 0) f[k]--;
  if (f.recovery > 0) f.recovery--;
  else if (f.charge === 0) {
    const pattern = patterns[f.phase];
    f.attack = pattern[(f.serial++ + Math.floor(f.wave / 2)) % pattern.length];
    f.charge = windup(f);
    f.markX = f.attack === 0 ? p.x / r : p.x;
    f.markZ = f.attack === 0 ? p.z / r : p.z;
  } else if (--f.charge === 0) {
    f.recovery = Math.max(13, 36 - 7 * f.phase - Math.min(8, f.wave - 1));
    const perfect = (p.roll ?? 0) > 0 && f.attack < 3;
    if (perfect || !threatened(p)) {
      f.breaks++;
      f.exposed = 16;
      if (perfect) {
        f.counter = 26;
        f.evades++;
        f.exposed = 24;
      }
    } else {
      f.health = Math.max(0, f.health - [27, 22, 24, 26, 26][f.attack]);
      f.hurt = 16;
    }
  }
  if (!f.health) return;
  const melee = !!(flags & Strike);
  const cost = f.lance ? 18 : 11;
  if (!(flags & Fire) || f.energy < cost)
    f.energy = Math.min(100, f.energy + 1.45);
  const total = required(f.wave);
  const cap = Math.ceil((total * (f.phase + 1)) / 3);
  if (f.cooldown || p.roll || f.enrage) return;
  if (f.hits >= cap - 1 && f.breaks < seals(f)) return;
  let damage = 0;
  if (melee && (p.stamina ?? 100) >= 14) {
    p.stamina = (p.stamina ?? 100) - 14;
    f.cooldown = 16;
    f.slash = 14;
    if (r <= 8 || f.counter) damage = f.counter ? 64 : 22;
  } else if (flags & Fire && f.energy >= cost) {
    f.cooldown = f.lance ? 13 : 8;
    f.energy -= cost;
    const w = weak(f);
    const critical = Math.hypot(w.x - f.aimX, w.y - f.aimY) < 0.91;
    if (critical || (Math.abs(f.aimX) < 2 && Math.abs(f.aimY) < 3.1)) {
      damage = (critical ? 12 : 5) * (f.lance ? 2 : 1);
      if (critical) f.critical++;
    }
  } else return;
  f.shots++;
  if (damage) {
    f.accurate++;
    f.flash = 4;
    if (f.counter) {
      if (f.shielded) f.health = Math.min(100, f.health + 6);
      if (!melee) damage += 25;
      f.counter = 0;
    }
    f.hits += damage + (f.exposed && !melee ? 2 : 0);
  }
  if (f.breaks < seals(f)) f.hits = Math.min(cap - 1, f.hits);
  if (f.hits >= total) {
    f.hits = total;
    f.death = 1;
    f.charge = 0;
    return;
  }
  if (f.hits >= (total * (f.phase + 1)) / 3 && f.phase < 2) {
    f.phase++;
    f.breaks = 0;
    f.serial = 0;
    f.charge = 0;
    f.recovery = 38;
    f.enrage = 38;
  }
}
export const rating = (f: Fight) =>
  Math.max(
    100,
    Math.round(
      4500 -
        f.tick * 1.8 +
        f.health * 22 +
        (f.accurate / Math.max(1, f.shots)) * 1250 +
        Math.min(8, f.evades) * 110 +
        Math.min(10, f.wave - 1) * 160,
    ),
  );
