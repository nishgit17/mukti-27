import { Fire, Strike } from "./arena";
import type { Body, Profile } from "./game";

export const infestation = [10, 12, 14, 15, 18, 21];
export function liberated(me: Profile) {
  return me.freed
    ? 100
    : infestation.reduce((n, w, i) => n + (me.nests?.includes(i) ? w : 0), 0);
}
export const reports = [
  "Relay 01 · The deep array heard a pulse under the ruins. We amplified it. Something below answered.",
  "Xenobotany · The blue filaments feed on radiation. The red ones grow along our power lines.",
  "Orbital control · We cut the skybridge. They crossed on the underside. Evacuate the lower decks.",
  "Flight recorder · Four crew escaped in the shuttle. Their fifth passenger had no heat signature.",
  "Grid command · We aimed the orbital guns into the valley. The pulse turned them against us.",
  "Last transmission · Every colony beats in time with Vesper. Sever all six links. Then kill the heart.",
];
export const species = [
  "Skitter",
  "Spitter",
  "Veil",
  "Burrower",
  "Carapace",
  "Brood mother",
] as const;
const packs = [
  [0, 0, 1],
  [2, 0, 0, 1],
  [3, 4, 1],
  [1, 2, 1, 3],
  [0, 0, 4, 3, 1],
  [2, 4, 1, 5],
];
export function hatch(id: number, wild = false) {
  return {
    id,
    wild,
    tick: 0,
    heat: 0,
    jammed: false,
    hp: 100,
    core: 6 + id,
    shield: 0,
    fire: 0,
    impact: undefined as { u: number; r: number; y: number } | undefined,
    target: -1,
    shots: 0,
    hits: 0,
    kills: 0,
    enemy: (wild ? [0, 2] : packs[id]).map((kind, j) => ({
      kind,
      hp: [3, 5, 4, 5, 10, 22][kind],
      u: (j % 2 ? -1 : 1) * (2 + j),
      r: (wild ? 56 : 100) + j * 2,
      charge: 0,
      cool: 20 + j * 8,
      x: 0,
      z: 0,
      flash: 0,
      hidden: false,
    })),
  };
}
export type Hive = ReturnType<typeof hatch>;
export function swarm(h: Hive, p: Body, r: number, u: number, flags: number) {
  h.tick++;
  if (h.fire) h.fire--;
  h.heat = Math.max(0, (h.heat ?? 0) - (h.fire && !h.jammed ? 0.25 : 2));
  if (h.heat <= 36) h.jammed = false;
  if (h.shield) h.shield--;
  const melee = !!(flags & Strike);
  let nearest = melee ? 4.4 : 25,
    target = -1;
  h.enemy.forEach((e, j) => {
    if (!e.hp) return;
    const k = e.kind,
      du = u - e.u,
      dr = r - e.r,
      d = Math.hypot(du, dr) || 0.01,
      ranged = k === 1 || (k === 5 && d > 6);
    if (e.flash) e.flash--;
    if (e.cool) e.cool--;
    e.hidden =
      !e.charge && !e.flash && ((k === 2 && d > 6) || (k === 3 && d > 4.2));
    if (e.charge) {
      if (!--e.charge) {
        const blast =
          Math.hypot(u - e.x, r - e.z) < (k === 5 ? 4.3 : ranged ? 2.9 : 2.35);
        if (!h.shield && !p.roll && blast && (ranged || p.y < 0.85)) {
          h.hp = Math.max(0, h.hp - [15, 19, 24, 25, 33, 38][k]);
          h.shield = 24;
        }
        e.cool = [29, 38, 28, 35, 44, 26][k];
      }
    } else if (!e.cool && d < (ranged ? 18 : k === 5 ? 5 : 2.6)) {
      e.charge = [13, 26, 12, 19, 24, 22][k];
      e.x = u;
      e.z = r;
      e.hidden = false;
    } else {
      const pace = [0.235, 0.12, 0.205, 0.16, 0.085, 0.14][k],
        move = ranged ? (d > 10 ? 1 : d < 6 ? -1 : 0) : d > 1.2 ? 1 : 0;
      const circle = Math.sin(h.tick * 0.05 + j) * pace * (ranged ? 1 : 0.45);
      e.u += (du * move * pace + dr * circle) / d;
      e.r += (dr * move * pace - du * circle) / d;
      const width = h.wild ? 2.6 : Math.min(9, Math.max(4, e.r - 90));
      e.u = Math.min(width, Math.max(-width, e.u));
      e.r = Math.max(h.wild ? 41 : 92, Math.min(h.wild ? 61 : 114, e.r));
    }
    // Retain a visible lock unless a significantly closer attacker approaches.
    const priority = d - (h.target === j ? 1.3 : 0) - (e.charge ? 1 : 0);
    if (!e.hidden && d < (melee ? 4.4 : 25) && priority < nearest) {
      nearest = priority;
      target = j;
    }
  });
  const core =
    !h.wild &&
    h.kills === h.enemy.length &&
    Math.hypot(r - 109, u) < (melee ? 4.4 : 19);
  if (core) target = -2;
  h.target = target;
  if (target === -1 || !h.hp || p.roll || h.fire || !(flags & (Fire | Strike)))
    return;
  if (!melee) {
    if (h.jammed) return;
    h.heat = Math.min(100, h.heat + 14);
    if (h.heat === 100) h.jammed = true;
  }
  if (melee && (p.stamina ?? 100) < 14) return;
  if (melee) p.stamina = (p.stamina ?? 100) - 14;
  h.fire = melee ? 15 : 8;
  h.shots++;
  const foe = h.enemy[target];
  h.impact = melee
    ? undefined
    : foe
      ? { u: foe.u, r: foe.r, y: foe.kind === 1 ? 3 : 0.66 }
      : { u: 0, r: 109, y: 2.1 };
  if (target >= 0) {
    const e = h.enemy[target];
    e.flash = 5;
    h.hits++;
    const armored = e.kind >= 4 && !e.charge && e.cool < 18;
    e.hp = Math.max(0, e.hp - (melee ? 5 : armored ? 1 : 2));
    if (!e.hp) h.kills++;
  } else if (core) {
    h.hits++;
    h.core = Math.max(0, h.core - (melee ? 4 : 1));
    h.target = -2;
  }
}
