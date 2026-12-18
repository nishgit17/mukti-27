import { type Hive, hatch, swarm } from "./colony";
import {
  type Trial,
  advance,
  terrain,
  floor,
  sector,
  local,
  decks,
  laneAt,
  course,
} from "./routes";
import { battle, Dodge, Sprint, Walk, type Fight } from "./arena";
// World units are metres. The client and server run the same fixed-step simulation.
export const stations = [
  {
    name: "Linux Lab",
    color: "#5afff2",
    xp: 150,
    task: "List every file in this directory, including hidden files.",
    hint: "Use ls with a single flag.",
  },
  {
    name: "Showdownn",
    color: "#ff659e",
    xp: 500,
    task: "Crack three binary locks before the timer expires.",
    hint: "Convert binary to decimal. 101 = 5.",
  },
  {
    name: "Sky Circuit",
    color: "#ffc761",
    xp: 200,
    task: "Leap over both gaps to reach the finish.",
    hint: "Jump at the striped edges.",
  },
  {
    name: "The Vault",
    color: "#8dadff",
    xp: 100,
    task: "Trade shards for gear and equip your first suit.",
    hint: "Visit the rewards tab.",
  },
  {
    name: "Lost Repo",
    color: "#ea8aff",
    xp: 300,
    task: "Put the Git workflow in order, from a fresh copy to publishing your change.",
    hint: "Choose commands in sequence.",
  },
  {
    name: "Debug Dungeon",
    color: "#a6ff87",
    xp: 250,
    task: "Repair the loop so it prints exactly 0 through 9.",
    hint: "Replace the question mark with a comparison operator.",
  },
  {
    name: "The Creator",
    color: "#cf9bff",
    xp: 1000,
    task: "Break the shield. Repeat the pulse sequence from memory.",
    hint: "Complete all six outer islands to unlock.",
  },
].map((s, i) => {
  const angle = (i * Math.PI) / 3,
    radius = i === 6 ? 0 : 34;
  return {
    ...s,
    angle,
    x: Math.sin(angle) * radius,
    z: -Math.cos(angle) * radius,
  };
});
export const loot = [
  { name: "Moonstone", color: "#e5edff", cost: 0 },
  { name: "Glacier", color: "#45ffea", cost: 60 },
  { name: "Solar", color: "#ffac51", cost: 180 },
  { name: "MUKTI ’27", color: "#342350", cost: 350 },
];
export const gems = [
  { x: -1.16, z: 3 },
  ...stations
    .slice(0, 6)
    .flatMap((s) =>
      [0.32, 0.42, 0.76].map((f) => ({ x: s.x * f, z: s.z * f })),
    ),
];
export const gaps = [
  [15, 18],
  [21.5, 24.5],
];
export const distance = (
  a: { x: number; z: number },
  b: { x: number; z: number },
) => Math.hypot(a.x - b.x, a.z - b.z);
export function ground(x: number, z: number) {
  const d = Math.hypot(x, z);
  if (d < 12) return true;
  if (d > 38 && terrain(x, z)) return true;
  return stations.some((s, i) => {
    if (distance({ x, z }, s) < 8) return true;
    const along = (x * s.x + z * s.z) / 34;
    return (
      along > 0 &&
      along < 34 &&
      Math.abs(x * s.z - z * s.x) < 3 * 34 &&
      (i !== 2 || !gaps.some(([a, b]) => along > a && along < b))
    );
  });
}
export const spawn = () => ({ x: 0, y: 0, z: 7, vy: 0 });
export type Body = ReturnType<typeof spawn> & {
  lobby?: boolean;
  grace?: number;
  fight?: Fight;
  vx?: number;
  vz?: number;
  boost?: boolean;
  flags?: number;
  mantle?: number;
  wild?: Hive;
  safe?: number[];
  trial?: Trial;
  stamina?: number;
  roll?: number;
  lock?: number;
  run?: boolean;
  exhausted?: boolean;
  dashX?: number;
  dashZ?: number;
  land?: number;
};
export type Input = [number, number, number, number?, number?];
export const hz = 30;
export function step(p: Body, [x, z, flags, ax = 0, ay = 0]: Input) {
  const f = p.fight;
  if (p.trial?.status) return false;
  if (p.trial && p.trial.tick < 0) {
    advance(p, false);
    return false;
  }
  if (f?.health === 0 || (f && f.death >= 95)) return false;
  if (f && (f.tick < 0 || f.death)) {
    battle(p, 0, ax, ay);
    return false;
  }
  let stamina = p.stamina ?? 100;
  const len = Math.hypot(x, z);
  if (p.roll) p.roll--;
  if (p.lock) p.lock--;
  if (p.land) p.land--;
  if (flags & Dodge && !p.lock && stamina >= 28) {
    p.roll = 10;
    p.lock = 21;
    stamina -= 28;
    p.dashX = len ? x / len : Math.sin(Math.atan2(p.x, p.z));
    p.dashZ = len ? z / len : Math.cos(Math.atan2(p.x, p.z));
  }
  if (stamina < 1.2) p.exhausted = true;
  if (stamina >= 25) p.exhausted = false;
  p.run = !!(flags & Sprint) && len > 0 && !p.exhausted && !p.roll;
  p.stamina = Math.max(
    0,
    Math.min(100, stamina + (p.run ? -1.12 : p.lock ? 0 : 0.72)),
  );
  const speed =
    (flags & Walk ? 3 : p.run ? 12 : f ? 7 : 8) / hz / Math.max(100, len);
  const t = p.trial;
  const id = t?.linear ? 0 : sector(p.x, p.z);
  const support = () =>
    p.lobby
      ? 0
      : t?.linear
        ? floor(p.x, p.z, t)
        : Math.hypot(p.x, p.z) < 42 && ground(p.x, p.z)
          ? 0
          : floor(p.x, p.z, t);
  const standing = f ? p.y === 0 : p.y === support() && !p.vy;
  p.flags = flags;
  if (p.mantle) p.mantle--;
  if (standing) {
    p.boost = false;
    p.grace = 4;
  } else if (p.grace) p.grace--;
  if (t && standing && !t.hive) {
    const { r, u } = local(course(t), p, t);
    for (const d of decks[course(t)])
      if (
        d[5] &&
        r >= d[0] &&
        r <= d[1] &&
        Math.abs(u - laneAt(d, t.tick)) <= d[3]
      ) {
        const shift = laneAt(d, t.tick + 1) - laneAt(d, t.tick);
        p.x += shift * Math.cos((id * Math.PI) / 3);
        p.z += shift * Math.sin((id * Math.PI) / 3);
      }
  }
  if (flags & 1 && !p.roll) {
    if (standing || (!f && p.grace && p.vy <= 0)) {
      p.vy = 8;
      p.grace = 0;
    } else if (!f && !p.boost && p.y > -0.7 && (p.stamina ?? 0) >= 16) {
      p.vy = 7.5;
      p.boost = true;
      p.stamina! -= 16;
    }
  }
  const response = f || !t ? 1 : standing ? 0.57 : 0.24;
  p.vx = (p.vx ?? 0) * (1 - response) + x * speed * response;
  p.vz = (p.vz ?? 0) * (1 - response) + z * speed * response;
  p.x += p.roll ? p.dashX! * 0.51 : p.vx;
  p.z += p.roll ? p.dashZ! * 0.51 : p.vz;
  if (p.lobby) {
    p.x = Math.max(-5.4, Math.min(5.4, p.x));
    p.z = Math.max(-35, Math.min(9, p.z));
  }
  if (f) battle(p, flags, ax, ay);
  p.vy -= (t?.id === 3 && !t.hive ? 14 : 20) / hz;
  const y = p.y + p.vy / hz,
    base = f ? 0 : support();
  if (
    y <= base &&
    p.vy <= 0 &&
    (p.y >= base || (p.y > base - 0.54 && !!len && p.vy > -10))
  ) {
    if (p.y < base) p.mantle = 9;
    if (p.vy < -3) p.land = 6;
    p.y = base;
    p.vy = 0;
  } else p.y = y;
  if (t) advance(p, p.y < -4);
  else if (!f && !p.lobby) {
    const a = sector(p.x, p.z),
      { r, u } = local(a, p);
    if (r < 40 || r > 65 || p.safe?.includes(a)) p.wild = undefined;
    else if (r > 47 && !p.wild) p.wild = hatch(a, true);
    if (p.wild) {
      swarm(p.wild, p, r, u, flags);
      if (!p.wild.hp) p.y = -5;
    }
  }
  if (p.y < -4) {
    Object.assign(p, spawn(), { wild: undefined, vx: 0, vz: 0 });
    p.roll = 0;
    return true;
  }
  return false;
}
export const ranks = [
  "Script Kiddie",
  "Code Runner",
  "Kernel Knight",
  "Root Architect",
  "System Overlord",
  "The Creator",
];
export const level = (xp: number) => 1 + Math.floor(xp / 100);
export const title = (xp: number) => ranks[Math.min(5, Math.floor(xp / 500))];
export const bossHP = 100000;
export type Profile = {
  id: string;
  name: string;
  team: string;
  college: string;
  xp: number;
  shards: number;
  gems: number[];
  done: number[];
  visited: number[];
  suit: number;
  owned: number[];
  streak: number;
  daily: number;
  claimed: boolean;
  damage: number;
  campus: string[];
  prizes: string[];
  chapter?: number;
  transmission?: number;
  nests?: number[];
  freed?: boolean;
  enemies?: number;
  deaths?: number;
  shots?: number;
  hits?: number;
  record?: number;
  kills?: number;
  bestKill?: number;
  killScore?: number;
  trials?: number[];
  history?: string[];
  times?: number[];
  relics?: number[];
  best: number;
  seconds: number;
  falls: number;
};
export type Entry = Pick<
  Profile,
  "name" | "xp" | "id" | "suit" | "team" | "college"
>;
export type Snapshot = {
  me: Profile;
  pos: Body;
  rev: number;
  top: Entry[];
  rank: number;
  hp: number;
  online: (Entry & Body)[];
  events: [string, number][][];
  teams: [string, number][];
  colleges: [string, number][];
  message?: string;
  challenge?: { key: string; expires: number };
  stock: { name: string; cost: number }[];
};
export type Action = {
  kind: string;
  value?: string;
  team?: string;
  college?: string;
};
