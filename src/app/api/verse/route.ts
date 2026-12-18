import {
  trial,
  unlocked,
  point,
  score,
  sector,
  side,
  sectors,
  grade,
} from "@/app/verse/routes";
import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes, randomInt } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { newRun, rating } from "@/app/verse/arena";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  Action,
  Body,
  Input,
  Profile,
  Snapshot,
  bossHP,
  distance,
  gems,
  hz,
  loot,
  spawn,
  stations,
  step,
} from "@/app/verse/game";

const packet = z.object({
  rev: z.number().int(),
  moves: z
    .array(
      z.tuple([
        z.number().int().min(-100).max(100),
        z.number().int().min(-100).max(100),
        z.number().int().min(0).max(63),
        z.number().int().min(-100).max(100),
        z.number().int().min(-100).max(100),
      ]),
    )
    .max(300),
  action: z
    .object({
      kind: z.string().max(20),
      value: z.string().max(120).optional(),
      team: z.string().max(24).optional(),
      college: z.string().max(32).optional(),
    })
    .optional(),
});
type State = {
  me: Profile;
  pos: Body;
  rev: number;
  updated: number;
  credit: number;
  day: number;
  lastDaily: number;
  challenge?: Snapshot["challenge"];
};
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const today = () => Math.floor((Date.now() + 19800000) / 86400000);
function init(hash: string): State {
  const id = hash.slice(0, 10);
  return {
    me: {
      id,
      name: "Pilot-" + id.slice(0, 5),
      team: "",
      college: "",
      xp: 0,
      shards: 0,
      gems: [],
      done: [],
      visited: [],
      suit: 0,
      owned: [0],
      streak: 0,
      daily: 0,
      claimed: false,
      damage: 0,
      campus: [],
      prizes: [],
      best: 0,
      seconds: 0,
      falls: 0,
    },
    pos: spawn(),
    rev: 0,
    updated: Date.now(),
    credit: 10,
    day: -1,
    lastDaily: -1,
  };
}
function play(s: State, moves: Input[], action?: Action) {
  if ((s.pos.fight && !Number.isFinite(s.pos.fight.bx))||(s.pos.trial&&!s.pos.trial.timers))s.pos=spawn();
 s.pos.safe=s.me.nests??[];
  const p = s.me,
    day = today(),
    now = Date.now();
  if (s.day !== day) {
    s.day = day;
    p.daily = [0, 1, 4, 5][day % 4];
    p.claimed = false;
    if (day > s.lastDaily + 1) p.streak = 0;
  }
  const credit = Math.min(310, s.credit + ((now - s.updated) * hz) / 1000);
  if (credit < moves.length) return "Movement resynced";
  s.credit = credit - moves.length;
  p.seconds += moves.length / hz;
  let message = "";
  function reward(xp: number, shards: number) {
    p.xp += xp;
    p.shards += shards;
    p.damage += xp;
    message = "+" + xp + " XP  ·  +" + shards + " shards";
  }
  for (const move of moves) {
    const running = s.pos.trial?.status === 0;
    const alive = s.pos.fight?.death === 0;
    const hive=s.pos.wild??s.pos.trial?.hive;
 const kills=hive?.kills??0,shots=hive?.shots??0,hits=hive?.hits??0,hp=s.pos.fight?.health;
 const fell=step(s.pos,move);
 if(hive){
 p.enemies=(p.enemies??0)+hive.kills-kills;p.shots=(p.shots??0)+hive.shots-shots;p.hits=(p.hits??0)+hive.hits-hits;
 }
 if(fell||hp&&s.pos.fight?.health===0||running&&s.pos.trial?.status===-1)p.deaths=(p.deaths??0)+1;
 if(fell){
      p.falls++;
      message = "Respawned at Nexus";
    }
    if (s.pos.trial) {
      const t = s.pos.trial;
      if (running && t.status !== 0) {
        const prev = grade(p);
        if (t.status > 0) {
          const scores = (p.trials ??= []),
            times = (p.times ??= []);
          const first = !scores[t.id];
 if(t.id<6&&t.hive?.core===0&&!p.nests?.includes(t.id))(p.nests??=[]).push(t.id);
          scores[t.id] = Math.max(scores[t.id] || 0, score(t));
          times[t.id] = Math.min(times[t.id] || Infinity, t.tick);
          if (t.id < 6 && !p.done.includes(t.id)) p.done.push(t.id);
          const daily = t.id === p.daily && !p.claimed;
          if (daily) {
            p.streak = s.lastDaily === day - 1 ? p.streak + 1 : 1;
            s.lastDaily = day;
            p.claimed = true;
          }
          reward(
            (first ? 260 + t.id * 40 : 25) + (daily ? 100 : 0),
            (first ? 85 : 5) + (daily ? 50 : 0),
          );
          message =
            (grade(p) !== prev ? "Rank " + grade(p) + " · " : "") + message;
        }
        p.history = [
          sectors[t.id][0] +
            " · " +
            (t.status > 0 ? score(t) + " pts" : t.reason) +
            " · " +
            (t.tick / 30).toFixed(1) +
            "s",
          ...(p.history ?? []),
        ].slice(0, 8);
      }
      continue;
    }
    if (s.pos.fight) {
      const f = s.pos.fight;
      if (alive && f.death) {
        const score = rating(f);
 if(p.nests?.length===6&&!p.freed){p.freed=true;f.finale=true;reward(1000,200);}
        p.record = Math.max(p.record ?? 0, f.wave);
        p.kills = (p.kills ?? 0) + 1;
        p.killScore = Math.max(p.killScore ?? 0, score);
        p.bestKill = Math.min(p.bestKill || Infinity, f.tick);
        p.history = [
          "Vesper " +
            f.wave +
            " · " +
            score +
            " · " +
            (f.tick / 30).toFixed(1) +
            "s",
          ...(p.history ?? []),
        ].slice(0, 8);
        reward(250 + Math.min(10, f.wave) * 25, 65);
        message = "Vesper defeated · " + message;
      }
      continue;
    }
    if (s.pos.y < 0) continue;
    if (Math.hypot(s.pos.x, s.pos.z) > 53) {
      const i = sector(s.pos.x, s.pos.z);
      if (
        !p.relics?.includes(i) &&
        distance(point(i, 59, 14 * side(i)), s.pos) < 2
      ) {
        (p.relics ??= []).push(i);
        reward(120, 45);
        message =
          p.relics.length === 6
            ? "Ghost Frequency unlocked in Atlas"
            : "Echo " + p.relics.length + " / 6 · " + sectors[i][3];
      }
    }
    gems.forEach((g, i) => {
      if (!p.gems.includes(i) && distance(s.pos, g) < 1.35) {
        p.gems.push(i);
        reward(i === 0 ? 50 : 10, i === 0 ? 30 : 15);
      }
    });
    stations.forEach((t, i) => {
      if (!p.visited.includes(i) && distance(s.pos, t) < 4) p.visited.push(i);
    });
  }
  if (!action) return message;
  const { kind, value = "" } = action;
  if (kind === "fight" || kind === "deeper") {
    const prior = s.pos.fight;
    if (kind === "deeper" && (!prior || prior.death < 95))
      return "Defeat Vesper first";
    const depth = kind === "deeper" ? prior!.wave + 1 : 1;
    s.pos = {
      ...spawn(),
      z: 16,
      fight: newRun(
        depth,
        !!p.trials?.filter(Boolean).length,
        (p.trials?.filter(Boolean).length ?? 0) >= 3,
      ),
    };
    return "";
  }
  if (kind === "trial") {
    const id = Number(value);
    if (!Number.isInteger(id) || !sectors[id] || !unlocked(p, id))
      return "Sector locked";
    s.pos = { ...spawn(), ...point(id % 6, 36), trial: trial(id) };
    return "";
  }
  if (kind === "home") {
    s.pos = spawn();
    return "Back at Nexus";
  }
  if (kind === "profile") {
    const fields = [value, action.team ?? "", action.college ?? ""].map((x) =>
      x.trim(),
    );
    if (
      !fields[0] ||
      fields[0].length > 16 ||
      fields.some((x) => !/^[\p{L}\p{N} _.-]*$/u.test(x))
    )
      return "Use letters, numbers, dots, spaces or dashes";
    [p.name, p.team, p.college] = fields;
    return "Pilot saved";
  }
  if (kind === "scan") {
    const code = digest(value);
    if (!value || !process.env.VERSE_QR_HASHES?.split(",").includes(code))
      return "Unknown campus signal";
    if (p.campus.includes(code)) return "Already scanned";
    p.campus.push(code);
    reward(100, 100);
    return message;
  }
  if (kind === "equip") {
    const i = Number(value);
    if (!Number.isInteger(i) || !loot[i]) return "Unknown suit";
    if (!p.owned.includes(i)) {
      if (p.shards < loot[i].cost) return "Collect more shards";
      p.shards -= loot[i].cost;
      p.owned.push(i);
    }
    p.suit = i;
    return loot[i].name + " equipped";
  }
  if (s.pos.fight || s.pos.trial)
    return "Leave the arena to play island missions";
  const i = stations.findIndex((t) => distance(t, s.pos) < 4);
  if (i < 0 || s.pos.y < 0) return "Move closer to the beacon";
  const daily = i === p.daily && !p.claimed;
  if (p.done.includes(i) && !daily) return "Mission complete";
  if (i === 6 && p.done.length < 6) return "Restore all six islands first";
  if (kind === "start" && (i === 1 || i === 6)) {
    const key =
      i === 1
        ? Array.from({ length: 3 }, () => randomInt(3, 32).toString(2)).join(
            " ",
          )
        : Array.from({ length: 6 }, () => randomInt(1, 5)).join("");
    s.challenge = { key, expires: now + (i === 1 ? 45000 : 20000) };
    return "";
  }
  if (kind !== "solve") return "";
  let ok = false;
  if (i === 0) ok = /^ls\s+-a$/.test(value.trim());
  if (i === 2) ok = true;
  if (i === 3) ok = p.suit !== 0;
  if (i === 4) ok = value === "clone add commit push";
  if (i === 5) ok = value.trim() === "<";
  if (i === 1 || i === 6) {
    const c = s.challenge;
    delete s.challenge;
    if (!c || c.expires < now || (i === 1) !== c.key.includes(" "))
      return "Restart the challenge";
    const elapsed = now - c.expires + (i === 1 ? 45000 : 20000);
    if (i === 6 && elapsed < 3600) return "Wait for the sequence";
    ok =
      i === 6
        ? value === c.key
        : value
            .trim()
            .split(/[,\s]+/)
            .join(" ") ===
          c.key
            .split(" ")
            .map((n) => parseInt(n, 2))
            .join(" ");
    if (ok && i === 1) p.best = p.best ? Math.min(elapsed, p.best) : elapsed;
  }
  if (!ok) return i === 3 ? "Equip a new suit first" : "Try again";
  const first = !p.done.includes(i);
  if (first) p.done.push(i);
  if (daily) {
    p.streak = s.lastDaily === day - 1 ? p.streak + 1 : 1;
    s.lastDaily = day;
    p.claimed = true;
  }
  reward(
    (first ? stations[i].xp : 0) + (daily ? 100 : 0),
    (first ? 75 : 0) + (daily ? 50 : 0),
  );
  return (daily ? "Daily bonus!  " : "") + message;
}

function entry({ me: p }: State) {
  return {
    name: p.name,
    xp: p.xp,
    id: p.id,
    suit: p.suit,
    team: p.team,
    college: p.college,
  };
}
// Operators can supply a finite list of real, independently redeemable codes.
// No stock or monetary rewards are issued by default.
const inventory = z
  .array(
    z.object({
      name: z.string().min(1).max(50),
      cost: z.number().int().positive(),
      codes: z.array(z.string().min(1)),
    }),
  )
  .parse(JSON.parse(process.env.VERSE_PRIZES || "[]"));
function stock(used: string[]) {
  return inventory
    .filter((item) =>
      item.codes.some((c) => !used.includes(item.name + " · " + c)),
    )
    .map(({ name, cost }) => ({ name, cost }));
}
function redeem(p: Profile, name: string, used: string[]) {
  const item = inventory.find((v) => v.name === name);
  if (
    !item ||
    p.shards < item.cost ||
    p.prizes.some((v) => v.startsWith(name + " · "))
  )
    return "Reward unavailable";
  const code = item.codes.find((c) => !used.includes(name + " · " + c));
  if (!code) return "Sold out";
  p.prizes.push(name + " · " + code);
  p.shards -= item.cost;
  return "Reward saved to your locker";
}
function board(rows: State[], state: State, message: string): Snapshot {
  rows.sort((a, b) => b.me.xp - a.me.xp);
  function groups(field: "team" | "college") {
    const scores = new Map<string, number>();
    for (const { me } of rows) {
      const key = me[field];
      if (key) scores.set(key, (scores.get(key) ?? 0) + me.xp);
    }
    return Array.from(scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }
  return {
    me: state.me,
    pos: state.pos,
    rev: state.rev,
    message,
    challenge: state.challenge,
    stock: stock(rows.flatMap((r) => r.me.prizes)),
    rank: 1 + rows.filter((r) => r.me.xp > state.me.xp).length,
    events: ["killScore", "trials", "bestKill"].map((key, k) =>
      rows
        .map(({ me }): [string, number] => [
          me.name,
          k === 0
            ? me.killScore || 0
            : k === 1
              ? me.trials?.reduce((sum, n) => sum + (n || 0), 0) || 0
              : me.bestKill || 0,
        ])
        .filter(([, v]) => v > 0)
        .sort((a, b) => (k === 2 ? a[1] - b[1] : b[1] - a[1]))
        .slice(0, 10),
    ),
    top: rows.slice(0, 10).map(entry),
    hp: Math.max(0, bossHP - rows.reduce((a, r) => a + r.me.damage, 0)),
    teams: groups("team"),
    colleges: groups("college"),
    online: rows
      .filter((r) => r.me.id !== state.me.id && r.updated > Date.now() - 8000)
      .slice(0, 12)
      .map((r) => ({ ...entry(r), ...r.pos })),
  };
}

// Share an aggregate snapshot between requests instead of reading every pilot on every tick.
async function readWorld() {
  const group = async (field: string) => {
    const rows = await prisma.$queryRaw<{ name: string; score: number }[]>`
      SELECT state->'me'->>${field} AS name, SUM(xp)::float8 AS score
      FROM verse_players WHERE state->'me'->>${field} <> ''
      GROUP BY 1 ORDER BY 2 DESC LIMIT 10`;
    return rows.map((r) => [r.name, r.score] as [string, number]);
  };
  const boards = prisma.$queryRaw<
    { name: string; kind: number; value: number }[]
  >`
   WITH scores AS (
    SELECT state->'me'->>'name' as name, v.kind, v.value,
      row_number() over(partition by v.kind order by case when v.kind=2 then -v.value else v.value end desc) as place
    FROM verse_players CROSS JOIN LATERAL (VALUES
      (0,(state->'me'->>'killScore')::int),
      (1,(SELECT sum(val::int)::int FROM jsonb_array_elements_text(state->'me'->'trials') AS t(val))),
      (2,(state->'me'->>'bestKill')::int)
    ) v(kind,value) WHERE v.value>0
   ) SELECT name,kind,value FROM scores WHERE place<=10 ORDER BY kind,place`;
  const [top, online, teams, colleges, total, used, leaders] =
    await Promise.all([
      prisma.versePlayer.findMany({ orderBy: { xp: "desc" }, take: 10 }),
      prisma.versePlayer.findMany({
        where: { updatedAt: { gt: new Date(Date.now() - 8000) } },
        orderBy: { updatedAt: "desc" },
        take: 12,
      }),
      group("team"),
      group("college"),
      prisma.versePlayer.aggregate({ _sum: { damage: true } }),
      inventory.length
        ? prisma.$queryRaw<
            { code: string }[]
          >`SELECT jsonb_array_elements_text(state->'me'->'prizes') AS code FROM verse_players`
        : [],
      boards,
    ]);
  return {
    teams,
    colleges,
    events: [0, 1, 2].map((k) =>
      leaders
        .filter((l) => l.kind === k)
        .map((l): [string, number] => [l.name, l.value]),
    ),
    stock: stock(used.map((r) => r.code)),
    hp: Math.max(0, bossHP - (total._sum.damage ?? 0)),
    top: top.map((v) => entry(v.state as unknown as State)),
    online: online.map((v) => {
      const s = v.state as unknown as State;
      return { ...entry(s), ...s.pos };
    }),
  };
}
let cached: ReturnType<typeof readWorld> | undefined,
  expires = 0;
function sharedBoard() {
  if (!cached || Date.now() > expires) {
    expires = Date.now() + 1500;
    cached = readWorld();
  }
  return cached;
}

export async function POST(req: NextRequest) {
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return new NextResponse(null, { status: 403 });
  const parsed = packet.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new NextResponse(null, { status: 400 });
  const token =
    req.cookies.get("verse")?.value || randomBytes(32).toString("hex");
  const id = digest(token),
    { rev, moves, action } = parsed.data;
  function update(s: State, used: string[] = []) {
    let message = rev === s.rev ? play(s, moves, action) : play(s, []);
    if (rev === s.rev && action?.kind === "redeem" && !message)
      message = redeem(s.me, action.value ?? "", used);
    if (rev === s.rev) s.rev++;
    s.updated = Date.now();
    return message;
  }
  let result: Snapshot;
  if (
    process.env.NODE_ENV === "development" &&
    process.env.VERSE_DATABASE !== "postgres"
  ) {
    // A local preview must not write to the festival database.
    const dir = ".verse-data/";
    mkdirSync(dir, { recursive: true });
    const rows: State[] = readdirSync(dir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => JSON.parse(readFileSync(dir + f, "utf8")));
    let state = rows.find((r) => r.me.id === id.slice(0, 10));
    if (!state) {
      state = init(id);
      rows.push(state);
    }
    const message = update(
      state,
      rows.flatMap((r) => r.me.prizes),
    );
    writeFileSync(dir + id + ".tmp", JSON.stringify(state));
    renameSync(dir + id + ".tmp", dir + id + ".json");
    result = board(rows, state, message);
  } else {
    const saved = await prisma.$transaction(async (db) => {
      await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtext(${id}))`;
      const row = await db.versePlayer.findUnique({ where: { id } });
      const state = row ? (row.state as unknown as State) : init(id);
      const claims = action?.kind === "redeem" && inventory.length;
      if (claims)
        await db.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(20270122, 1)`;
      const used = claims
        ? await db.$queryRaw<
            { code: string }[]
          >`SELECT jsonb_array_elements_text(state->'me'->'prizes') AS code FROM verse_players`
        : [];
      const message = update(
        state,
        used.map((r) => r.code),
      );
      const data = {
        state: JSON.parse(JSON.stringify(state)),
        xp: state.me.xp,
        damage: state.me.damage,
      };
      await db.versePlayer.upsert({
        where: { id },
        create: { id, ...data },
        update: data,
      });
      return { state, message };
    });
    const { state, message } = saved;
    const [world, above] = await Promise.all([
      sharedBoard(),
      prisma.versePlayer.count({ where: { xp: { gt: state.me.xp } } }),
    ]);
    result = {
      ...world,
      online: world.online.filter((v) => v.id !== state.me.id),
      rank: above + 1,
      me: state.me,
      pos: state.pos,
      rev: state.rev,
      challenge: state.challenge,
      message,
    };
  }
  const res = NextResponse.json(result);
  res.cookies.set("verse", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 31536000,
    path: "/api/verse",
  });
  return res;
}
