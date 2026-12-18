import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { init, play, digest, type State } from "@/app/verse/session.server";
import { type Profile, type Snapshot, bossHP } from "@/app/verse/game";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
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
