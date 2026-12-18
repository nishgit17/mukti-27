import { hatch, swarm, type Hive } from "./colony";
import type { Body, Profile } from "./game";

export const sectors = [
  [
    "The Last Relay",
    "Restore power",
    "Run through three amber relays and reach the gate before the backup fails.",
    "We left the transmitter on. Someone was still answering.",
  ],
  [
    "Glass Orchard",
    "Slip past the sentries",
    "Stay out of moving red searchlights. Two detections break cover.",
    "The orchard still scans for the missing crew.",
  ],
  [
    "Split Orbit",
    "Escape the fracture",
    "Follow the moving lifts. Jump again in midair for thrust.",
    "The bridge failed four minutes before impact.",
  ],
  [
    "Drift Nine",
    "Restart the wreck",
    "Collect three oxygen cells, then reach the broken engine before air runs out.",
    "No crew. Four warm seats. A fifth helmet.",
  ],
  [
    "Ashfall",
    "Cross the barrage",
    "Climb the failing decks. Dodge orbital strikes with Q.",
    "The defence grid is still firing at our callsign.",
  ],
  [
    "The Throat",
    "Breach the seal",
    "Jump the low beams and keep clear of sentries inside the tunnel.",
    "Its heartbeat is driving the lights.",
  ],
  [
    "Ghost Frequency",
    "Return the lost signal",
    "Bring the echo back down the ridge. Jump the beams and dodge the orbital strikes.",
    "It was never a distress call. It was a lullaby.",
  ],
] as const;
export const limits = [32, 31, 35, 32, 36, 39, 13];
export const colors = [
  0xfec277, 0xe5669c, 0xffab53, 0x52ddff, 0xfb6748, 0x8de874,
];
// Start, end, lane centre, half-width, height, lateral amplitude, failure delay.
export type Deck = [number, number, number, number, number, number?, number?];
export const decks: Deck[][] = [
  [[39, 94, 0, 5.5, 0]],
  [
    [39, 55, 0, 5.5, 0],
    [57, 75, 0, 5.5, 0],
    [78, 94, 0, 5.5, 0],
  ],
  [
    [39, 47, 0, 3, 0],
    [53, 62, 0, 2.6, 0],
    [68, 74, -2, 2.25, 1.4, 2],
    [80, 85, 2, 2.2, 2.6, -1.8, 40],
  ],
  [
    [39, 52, -1, 5, 0],
    [57, 71, 1, 5, 0],
    [77, 86, -2, 3.5, 0],
  ],
  [
    [39, 46, 0, 3, 0],
    [51, 55, 3, 2.2, 1, 0, 33],
    [58, 63, 0, 2.8, 0],
    [69, 74, -3, 2, 1.8, 1.5],
    [79, 85, 1.8, 2, 3.4, 0, 32],
  ],
  [
    [39, 51, 0, 4, 0],
    [56, 65, 0, 4, 0],
    [71, 80, 0, 2.2, 0, 3.2, 38],
    [86, 94, 0, 4, 0],
  ],
];
export const laneAt = (d: Deck, t: number) =>
  d[2] + (d[5] || 0) * Math.sin(t * (d[5] && d[5] < 0 ? 0.064 : 0.042));
export const collapsed = (t: Trial | undefined, k: number) =>
  !!t?.timers?.[k] && t.tick >= t.timers[k];
export const beams = [48, 63, 78, 89];
export const lanes = [49, 68, 85];
export const lights = [52, 73, 89];
export const side = (i: number) => (i % 2 ? 1 : -1);
export const laneX = (k: number) => (k === 1 ? 3.6 : -3.6);
export const scanX = (tick: number, k: number) =>
  Math.sin(tick * 0.062 + k * 2.33) * 4.55;
export function point(id: number, r: number, u = 0, t?: Trial) {
  if (t?.linear) return { x: u, z: -r - 80 * id };
  const a = (id * Math.PI) / 3;
  return {
    x: Math.sin(a) * r + Math.cos(a) * u,
    z: -Math.cos(a) * r + Math.sin(a) * u,
  };
}
export function local(id: number, p: { x: number; z: number }, t?: Trial) {
  if (t?.linear) return { u: p.x, r: -p.z - 80 * id };
  const a = (id * Math.PI) / 3;
  return {
    r: p.x * Math.sin(a) - p.z * Math.cos(a),
    u: p.x * Math.cos(a) + p.z * Math.sin(a),
  };
}
export const sector = (x: number, z: number) =>
  (Math.round((Math.atan2(x, -z) * 3) / Math.PI) + 6) % 6;
export function floor(x: number, z: number, t?: Trial) {
  const id = t?.linear ? course(t) : sector(x, z),
    { r, u } = local(id, { x, z }, t);
  if (t?.linear && r >= 29 && r < 39 && Math.abs(u) <= 6) return 0;
  if (
    (Math.abs(r - 59) < 1.85 && u * side(id) >= 0 && Math.abs(u) < 15) ||
    Math.hypot(r - 59, u - side(id) * 14) < 3
  )
    return 0;
  if (r >= 91 && r <= 116 && Math.abs(u) <= 10) return 0;
  for (let k = 0; k < decks[id].length; k++) {
    const d = decks[id][k];
    if (
      r >= d[0] &&
      r <= d[1] &&
      Math.abs(u - laneAt(d, t?.tick ?? 0)) <= d[3] &&
      !collapsed(t, k)
    )
      return d[4];
  }
  return -Infinity;
}
export const terrain = (x: number, z: number) => Number.isFinite(floor(x, z));
export const unlocked = (p: Profile, i: number) =>
  i < 4 ||
  (i === 6 && p.relics?.length === 6) ||
  (i < 6 && (p.trials?.filter(Boolean).length ?? 0) >= i - 2);
export function trial(id: number, linear = false) {
  return {
    linear,
    id,
    tick: -75,
    timers: [] as number[],
    checkpoint: false,
    retries: 0,
    hive: undefined as Hive | undefined,
    status: 0,
    cells: 0,
    health: id === 4 || id === 5 ? 4 : id === 1 || id === 6 ? 2 : 3,
    alert: 0,
    markX: 0,
    markZ: 0,
    charge: 0,
    air: 100,
    reason: "",
  };
}
export type Trial = ReturnType<typeof trial>;
export const course = (t: Trial) => (t.id === 6 ? 0 : t.id);
export const timeLeft = (t: Trial) =>
  Math.max(0, limits[t.id] - Math.max(0, t.tick) / 30);
export const score = (t: Trial) =>
  Math.max(
    1,
    Math.round(
      1000 +
        (t.hive
          ? t.id * 150 +
            t.hive.hp * 4 +
            Math.round((450 * t.hive.hits) / Math.max(1, t.hive.shots))
          : 0) +
        timeLeft(t) * 125 +
        t.health * 250 +
        (t.id === 3 ? t.air * 5 : 0),
    ),
  );
export function advance(p: Body, fall: boolean) {
  const t = p.trial!,
    i = t.id;
  if (t.status) return;
  const { r, u } = local(course(t), p, t);
  t.tick++;
  if (r >= 58 && r <= 61 && p.y === 0 && Math.abs(u) < 2.6) t.checkpoint = true;
  decks[course(t)].forEach((d, k) => {
    if (
      d[6] &&
      !t.timers[k] &&
      r >= d[0] &&
      r <= d[1] &&
      p.y === d[4] &&
      Math.abs(u - laneAt(d, t.tick)) <= d[3]
    )
      t.timers[k] = t.tick + d[6];
  });
  if (t.tick < 0) return;
  function fail(reason: string) {
    t.status = -1;
    t.reason = reason;
  }
  if (fall && t.checkpoint && !t.retries && !t.hive) {
    t.retries++;
    t.tick += 90;
    t.timers = [];
    Object.assign(p, point(course(t), 59, 0, t), {
      y: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      roll: 0,
    });
    return;
  }
  if (fall) return fail("Lost footing");
  if (!timeLeft(t)) return fail("Time expired");
  if (t.alert) t.alert--;
  if (t.hive) {
    swarm(t.hive, p, r, u, p.flags ?? 0);
    if (!t.hive.hp) fail("Colony overwhelmed you");
    else if (!t.hive.core) t.status = 1;
    return;
  }
  function damage() {
    if (!t.alert && !p.roll) {
      t.health--;
      t.alert = 25;
      if (!t.health) fail(i === 1 ? "Cover blown" : "Suit breached");
    }
  }
  if (i === 0 || i === 3) {
    lanes.forEach((l, k) => {
      if (!(t.cells & (1 << k)) && Math.hypot(l - r, u - laneX(k)) < 2.12) {
        t.cells |= 1 << k;
        t.air = Math.min(100, t.air + 32);
      }
    });
    if (i === 3 && (t.air -= 0.64) <= 0) return fail("Oxygen depleted");
  }
  if (i === 1 || i === 5)
    lights.forEach((l, k) => {
      if (Math.hypot(r - l, u - scanX(t.tick, k)) < 2.65) damage();
    });
  if (
    (i === 5 || i === 6) &&
    p.y < 0.63 &&
    beams.some((b) => Math.abs(r - b) < 0.4)
  )
    damage();
  if (i === 4 || i === 6) {
    if (t.tick % 43 === 4) {
      // Ashfall predicts forward movement. A straight sprint alone cannot outrun the burst.
      const ahead = point(course(t), r + (i === 4 ? 5 : 0), u, t);
      t.markX = ahead.x;
      t.markZ = ahead.z;
      t.charge = 20;
    }
    if (
      t.charge &&
      !--t.charge &&
      Math.hypot(t.markX - p.x, t.markZ - p.z) < 4.3
    )
      damage();
  }
  if (
    !t.status &&
    r >= (i === 6 ? 96 : 93) &&
    Math.abs(u) < 4.4 &&
    p.y >= 0 &&
    ((i !== 0 && i !== 3) || t.cells === 7)
  ) {
    if (i === 6) t.status = 1;
    else t.hive = hatch(i);
  }
}
export function grade(p: Profile) {
  const wins = p.trials?.filter(Boolean).length ?? 0;
  const points =
    wins +
    (p.kills ? 2 : 0) +
    (p.relics?.length === 6 ? 1 : 0) +
    ((p.killScore ?? 0) >= 6000 ? 1 : 0) +
    ((p.record ?? 0) >= 3 ? 1 : 0);
  return ["E", "D", "C", "B", "A", "S", "SS", "SSS"][
    [0, 1, 2, 3, 5, 7, 9, 12].filter((n) => points >= n).length - 1
  ];
}
export function honors(p: Profile) {
  return [
    [p.freed, "Planetkeeper"],
    [p.nests?.length === 6, "Exterminator"],
    [p.kills, "Sunbreaker"],
    [p.trials?.filter(Boolean).length, "Pathfinder"],
    [p.trials?.[6], "The Last Voice"],
    [p.relics?.length === 6, "Archivist"],
    [(p.killScore ?? 0) >= 6000, "Deadeye"],
    [(p.record ?? 0) >= 3, "Abyss Walker"],
    [p.times?.some((t) => t && t < 210), "Mach One"],
  ]
    .filter(([ok]) => ok)
    .map(([, title]) => String(title));
}
