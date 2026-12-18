import {
  trial,
  unlocked,
  point,
  score,
  sector,
  side,
  sectors,
  grade,
} from "./routes";
import { stage, guardians } from "./campaign";
import { createHash, randomInt } from "node:crypto";
import { newRun, rating } from "./arena";

import {
  Action,
  Body,
  Input,
  Profile,
  Snapshot,
  distance,
  gems,
  hz,
  loot,
  spawn,
  stations,
  step,
} from "./game";

export type State = {
  me: Profile;
  pos: Body;
  rev: number;
  updated: number;
  credit: number;
  day: number;
  lastDaily: number;
  challenge?: Snapshot["challenge"];
};
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
const today = () => Math.floor((Date.now() + 19800000) / 86400000);
export function init(hash: string): State {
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
    pos: { ...spawn(), lobby: true },
    rev: 0,
    updated: Date.now(),
    credit: 10,
    day: -1,
    lastDaily: -1,
  };
}
export function play(s: State, moves: Input[], action?: Action) {
  if (
    (s.pos.fight && !Number.isFinite(s.pos.fight.bx)) ||
    (s.pos.trial && !s.pos.trial.timers)
  )
    s.pos = spawn();
  s.pos.safe = s.me.nests ?? [];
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
    const hive = s.pos.wild ?? s.pos.trial?.hive;
    const kills = hive?.kills ?? 0,
      shots = hive?.shots ?? 0,
      hits = hive?.hits ?? 0,
      hp = s.pos.fight?.health;
    const fell = step(s.pos, move);
    if (hive) {
      p.enemies = (p.enemies ?? 0) + hive.kills - kills;
      p.shots = (p.shots ?? 0) + hive.shots - shots;
      p.hits = (p.hits ?? 0) + hive.hits - hits;
    }
    if (
      fell ||
      (hp && s.pos.fight?.health === 0) ||
      (running && s.pos.trial?.status === -1)
    )
      p.deaths = (p.deaths ?? 0) + 1;
    if (fell) {
      p.falls++;
      message = "Respawned at Nexus";
    }
    if (s.pos.lobby) continue;
    if (s.pos.trial) {
      const t = s.pos.trial;
      if (running && t.status !== 0) {
        const prev = grade(p);
        if (t.status > 0) {
          if (t.linear && stage(p) === t.id) p.transmission = t.id;
          const scores = (p.trials ??= []),
            times = (p.times ??= []);
          const first = !scores[t.id];
          if (t.id < 6 && t.hive?.core === 0 && !p.nests?.includes(t.id))
            (p.nests ??= []).push(t.id);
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
        if (f.guardian !== undefined && stage(p) === -f.guardian - 1) {
          p.chapter = (p.chapter ?? 0) + 1;
          if (f.guardian < 2) {
            reward(320 + f.guardian * 120, 90);
            const name = guardians[f.guardian];
            p.history = [
              name + " · " + score + " pts · " + (f.tick / 30).toFixed(1) + "s",
              ...(p.history ?? []),
            ].slice(0, 8);
            message = name + " defeated · Checkpoint saved";
            continue;
          }
        }
        if (
          p.nests?.length === 6 &&
          (!p.chapter || p.chapter === 9) &&
          (!p.freed || f.guardian === 2)
        ) {
          if (!p.freed) reward(1000, 200);
          p.freed = true;
          f.finale = true;
        }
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
  if (kind === "campaign" || kind === "decode") {
    const pending = p.transmission;
    if (pending !== undefined) {
      if (kind !== "decode") return "Decode the recovered transmission first";
      if (
        stage(p) !== pending ||
        value !== pending + "-" + [0, 1, 2, 1, 2, 0][pending]
      )
        return "Signal rejected · Try another answer";
      p.chapter = (p.chapter ?? 0) + 1;
      delete p.transmission;
      reward(80, 20);
    } else if (kind === "decode") return "No transmission";
    const i = stage(p);
    if (i === undefined) return "Campaign complete";
    if (i < 0) {
      const fight = newRun(1, true, i <= -2);
      fight.guardian = -i - 1;
      s.pos = { ...spawn(), z: 16, fight };
    } else {
      const t = trial(i, true);
      s.pos = { ...spawn(), ...point(i, 36, 0, t), trial: t };
    }
    return message;
  }
  if (kind === "explore") {
    s.pos = { ...spawn(), safe: p.nests ?? [] };
    return "Free exploration";
  }
  if (kind === "fight" || kind === "deeper") {
    const prior = s.pos.fight;
    if (
      kind === "deeper" &&
      (!prior || prior.death < 95 || (prior.guardian ?? 2) < 2)
    )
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
    s.pos = { ...spawn(), lobby: true, safe: p.nests ?? [] };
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
  if (s.pos.fight || s.pos.trial || s.pos.lobby)
    return "Enter free exploration for island missions";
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
