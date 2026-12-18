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
    "Jump three broken spans. Sprint at the striped edges.",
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
    "Dodge sideways or evade as each predicted strike lands.",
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
export const limits = [18, 19, 14, 14, 13, 17, 13];
export const colors = [
  0xfec277, 0xe5669c, 0xffab53, 0x52ddff, 0xfb6748, 0x8de874,
];
export const breaks = [
  [48, 52],
  [63, 67.8],
  [80, 85],
];
export const beams = [48, 63, 78, 89];
export const lanes = [49, 68, 85];
export const lights = [52, 73, 89];
export const side = (i: number) => (i % 2 ? 1 : -1);
export const laneX = (k: number) => (k === 1 ? 3.6 : -3.6);
export const scanX = (tick: number, k: number) =>
  Math.sin(tick * 0.062 + k * 2.33) * 4.55;
export function point(id: number, r: number, u = 0) {
  const a = (id * Math.PI) / 3;
  return {
    x: Math.sin(a) * r + Math.cos(a) * u,
    z: -Math.cos(a) * r + Math.sin(a) * u,
  };
}
export function local(id: number, p: { x: number; z: number }) {
  const a = (id * Math.PI) / 3;
  return {
    r: p.x * Math.sin(a) - p.z * Math.cos(a),
    u: p.x * Math.cos(a) + p.z * Math.sin(a),
  };
}
export const sector = (x: number, z: number) =>
  (Math.round((Math.atan2(x, -z) * 3) / Math.PI) + 6) % 6;
export function terrain(x: number, z: number) {
  const id = sector(x, z),
    { r, u } = local(id, { x, z });
  if (Math.abs(r - 59) < 1.85 && u * side(id) >= 0 && Math.abs(u) < 15)
    return true;
  if (Math.hypot(r - 59, u - side(id) * 14) < 3) return true;
  if (r > 94 && Math.hypot(r - 99, u) < 8) return true;
  if (r < 39 || r > 99 || Math.abs(u) > (id === 2 ? 3 : 5.5)) return false;
  return id !== 2 || !breaks.some(([start, end]) => r > start && r < end);
}
export const unlocked = (p: Profile, i: number) =>
  i < 4 ||
  (i === 6 && p.relics?.length === 6) ||
  (i < 6 && (p.trials?.filter(Boolean).length ?? 0) >= i - 2);
export function trial(id: number) {
  return {
    id,
    tick: -60,
    status: 0,
    cells: 0,
    health: id === 1 || id === 5 || id === 6 ? 2 : 3,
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
      1000 + timeLeft(t) * 125 + t.health * 250 + (t.id === 3 ? t.air * 5 : 0),
    ),
  );
export function advance(p: Body, fall: boolean) {
  const t = p.trial!,
    i = t.id;
  if (t.status) return;
  const { r, u } = local(course(t), p);
  t.tick++;
  if (t.tick < 0) return;
  function fail(reason: string) {
    t.status = -1;
    t.reason = reason;
  }
  if (fall) return fail("Lost footing");
  if (!timeLeft(t)) return fail("Time expired");
  if (t.alert) t.alert--;
  function damage() {
    if (!t.alert && !p.roll) {
      t.health--;
      t.alert = 25;
      if (!t.health) fail(i === 1 ? "Cover blown" : "Suit breached");
    }
  }
  if (i === 0 || i === 3) {
    lanes.forEach((l, k) => {
      if (!(t.cells & (1 << k)) && Math.hypot(l - r, u - laneX(k)) < 1.75) {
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
      const ahead = point(course(t), r + (i === 4 ? 5 : 0), u);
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
    r >= 96 &&
    Math.abs(u) < 4.4 &&
    p.y >= 0 &&
    ((i !== 0 && i !== 3) || t.cells === 7)
  )
    t.status = 1;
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
