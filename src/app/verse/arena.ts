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
    guardian: undefined as number | undefined,
    bx: 0,
    bz: 0,
    lift: 0,
    mode: "Patrolling",
    guard: 0,
    chain: 0,
    finale: false,
    ruins: 0,
    ox: 0,
    oz: 0,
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
export const seals = (f: Fight) =>
  f.guardian === 0 ? 1 : f.guardian === 1 ? 2 : f.phase === 2 ? 3 : 2;
export const windup = (f: Fight) =>
  [47, 38, 38, 66, 57][f.attack] - f.phase * 4 - Math.min(6, f.wave - 1);
export function weak(f: Fight) {
  const i = (f.phase + (f.guard ? 1 : 0)) % 3;
  return [
    { x: 0, y: 2.4 },
    { x: -2.55, y: 0.98 },
    { x: 2.55, y: 0.98 },
  ][i];
}
export const pylons = Array.from({ length: 6 }, (_, i) => ({
  x: Math.sin((i * Math.PI) / 3) * 14,
  z: Math.cos((i * Math.PI) / 3) * 14,
}));
function stalk(f: Fight, p: Body) {
  const dx = p.x - f.bx,
    dz = p.z - f.bz,
    d = Math.hypot(dx, dz) || 1;
  let forward = 0,
    lateral = 0;
  f.lift = 0;
  if (f.tick < 0) {
    f.mode = f.tick < -28 ? "Patrolling" : "Detecting";
    f.bx = 2 * Math.sin(f.tick * 0.047);
    f.bz = Math.cos(f.tick * 0.047) - 1;
  } else if (f.enrage) {
    f.mode = "Enraged";
    forward = -0.11;
  } else if (f.charge) {
    const n = 1 - f.charge / windup(f);
    f.mode = "Attacking";
    if (f.guardian === 1 && f.attack === 2) {
      f.lift = Math.sin(n * Math.PI) * 2.15;
      f.mode = "Hovering";
    }
    if (f.attack === 0) {
      f.mode = "Charging";
      if (n > 0.62) {
        f.bx += f.markX * 0.38;
        f.bz += f.markZ * 0.38;
      }
    } else if (f.attack === 1) {
      f.mode = "Leaping";
      f.lift = 3.4 * Math.sin(n * Math.PI);
      if (d > 7) forward = 0.22;
    }
  } else if (f.exposed > 9) {
    f.mode = "Staggered";
  } else if (d > 12) {
    f.mode = "Pursuing";
    forward = 0.19 + f.phase * 0.03;
  } else if (d < 8) {
    f.mode = "Retreating";
    forward = -0.16;
  } else if (f.recovery > 6) {
    f.mode = "Circling";
    lateral = f.serial % 2 ? 0.17 : -0.17;
  } else f.mode = "Recovering";
  f.bx += (dx * forward + dz * lateral) / d;
  f.bz += (dz * forward - dx * lateral) / d;
  const scale = 9 / Math.max(9, Math.hypot(f.bx, f.bz));
  f.bx *= scale;
  f.bz *= scale;
}
export function threatened(p: Body) {
  const f = p.fight!,
    d = Math.hypot(p.x - f.bx, p.z - f.bz);
  switch (f.attack) {
    case 0:
      return (
        Math.abs((p.x - f.ox) * f.markZ - (p.z - f.oz) * f.markX) < 3.2 &&
        (p.x - f.ox) * f.markX + (p.z - f.oz) * f.markZ > 0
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
  if (!f.death) stalk(f, p);
  const bound = 21 / Math.max(21, Math.hypot(p.x, p.z));
  p.x *= bound;
  p.z *= bound;
  const dx = p.x - f.bx,
    dz = p.z - f.bz,
    d = Math.hypot(dx, dz) || 1,
    r = Math.max(6, d);
  p.x = f.bx + (dx * r) / d;
  p.z = f.bz + (dz * r) / d;
  f.aimX = ax * 0.042;
  f.aimY = ay * 0.042;
  if (f.death) {
    f.death++;
    return;
  }
  if (f.tick++ < 0) return;
  f.breaks ??= 0;
  for (const k of [
    "guard",
    "hurt",
    "exposed",
    "cooldown",
    "counter",
    "slash",
    "flash",
    "enrage",
  ] as const)
    if (f[k] > 0) f[k]--;
  for (let i = 0; i < pylons.length; i++) {
    const o = pylons[i];
    if (
      f.ruins & (1 << i) &&
      !f.hurt &&
      !p.roll &&
      p.y < 0.4 &&
      Math.hypot(o.x - p.x, o.z - p.z) < 1.65
    ) {
      f.health = Math.max(0, f.health - 9);
      f.hurt = 22;
    }
  }
  if (!f.health) return;
  if (f.recovery > 0) f.recovery--;
  else if (f.charge === 0) {
    const pattern =
      f.guardian === 0
        ? [0, 1, 0, 2]
        : f.guardian === 1
          ? [2, 3, 4, 2, 1]
          : patterns[f.phase];
    f.attack = pattern[(f.serial++ + Math.floor(f.wave / 2)) % pattern.length];
    if (r > 17 && f.attack === 1) f.attack = 2;
    if (r < 8 && f.attack === 2) f.attack = 1;
    f.ox = f.bx;
    f.oz = f.bz;
    f.charge = windup(f);
    f.markX = f.attack === 0 ? (p.x - f.bx) / r : p.x;
    f.markZ = f.attack === 0 ? (p.z - f.bz) / r : p.z;
  } else if (--f.charge === 0) {
    f.recovery = Math.max(13, 36 - 7 * f.phase - Math.min(8, f.wave - 1));
    if (f.attack === 0 || f.attack === 2 || f.attack === 4) {
      let nearest = Infinity,
        index = -1;
      pylons.forEach((o, i) => {
        const dist = Math.hypot(o.x - p.x, o.z - p.z);
        if (!(f.ruins & (1 << i)) && dist < nearest) {
          nearest = dist;
          index = i;
        }
      });
      if (index >= 0) f.ruins |= 1 << index;
    }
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
  const cost = f.lance ? 15 : 9;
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
      if (critical) {
        f.critical++;
        if (!f.guard && ++f.chain >= 3) {
          f.guard = 64;
          f.chain = 0;
        }
      }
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
    if (f.guardian === 0) damage = Math.round(damage * 1.5);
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
