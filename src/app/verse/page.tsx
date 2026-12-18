"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import {
  ArrowLeft,
  Volume2,
  VolumeX,
  Swords,
  ArrowUp,
  Compass,
  Diamond,
  HelpCircle,
  Home,
  Shirt,
  Trophy,
  User,
  X,
  Navigation,
  Check,
  MapPin,
} from "lucide-react";
import { infestation, liberated, reports, species, type Hive } from "./colony";
import { destination, guardians, locks, stage, itinerary } from "./campaign";
import { controller } from "./controller";
import { Snapshot, stations, gems, bossHP, title, level, loot } from "./game";
import "./verse.css";
import {
  seals,
  Fight,
  required,
  attacks,
  windup,
  Strike,
  Sprint,
  rating,
} from "./arena";
import {
  Trial,
  grade,
  honors,
  score,
  sectors,
  timeLeft,
  unlocked,
} from "./routes";
import { useRadio } from "./radio";
import { ShareCard } from "./share";

type Panel =
  | "Atlas"
  | "Pilot"
  | "Rewards"
  | "Rankings"
  | "Controls"
  | "Mission"
  | "Arena"
  | "Preview"
  | "";
const tabs = [
  ["Atlas", Compass],
  ["Rewards", Shirt],
  ["Rankings", Trophy],
  ["Pilot", User],
  ["Controls", HelpCircle],
] as const;
export default function Verse() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const ctrl = useRef<ReturnType<typeof controller>>();
  const [data, setData] = useState<Snapshot>();
  const [sound, setSound] = useState(false);
  const [award, setAward] = useState("");
  const lastRank = useRef("");
  const [run, setRun] = useState<Trial>();
  const [fight, setFight] = useState<Fight>();
  const [wild, setWild] = useState<Hive>();
  const hive = run?.hive ?? wild;
  const { stop: stopRadio, replay } = useRadio();
  const ending = !!fight?.finale && fight.death >= 95;
  const [credits, setCredits] = useState(false);
  useEffect(() => {
    setCredits(false);
    if (!ending) return;
    const timer = setTimeout(
      () => setCredits(true),
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 500 : 14000,
    );
    return () => clearTimeout(timer);
  }, [ending]);
  const [ui, setUI] = useState({ near: -1, goal: -1, fps: 0, low: false });
  const [panel, setPanel] = useState<Panel>("");
  useEffect(() => stopRadio, [panel, run?.status, stopRadio]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const [board, setBoard] = useState(0);
  const [answer, setAnswer] = useState("");
  const [now, setNow] = useState(0);
  const toast = useRef(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const me = data?.me;
  const rank = me ? grade(me) : "";
  useEffect(() => {
    if (!rank) return;
    const prev = lastRank.current;
    lastRank.current = rank;
    if (!prev || prev === rank) return;
    setAward(rank);
    const id = setTimeout(() => setAward(""), 3100);
    return () => clearTimeout(id);
  }, [rank]);
  function notify(text: string) {
    setNotice(text);
    clearTimeout(toast.current);
    toast.current = window.setTimeout(() => setNotice(""), 2600);
  }
  const open = useCallback((next: Panel) => {
    setAnswer("");
    setPanel(next);
    ctrl.current?.pause(!!next);
    if (next) dialog.current?.showModal();
    else {
      dialog.current?.close();
      canvas.current?.focus({ preventScroll: true });
    }
  }, []);
  const interact = useCallback(
    (i: number) => open(i >= 0 ? "Mission" : "Atlas"),
    [open],
  );
  useEffect(() => {
    try {
      ctrl.current = controller(
        canvas.current!,
        Array.from(document.querySelectorAll<HTMLElement>(".v-pin")),
        setData,
        (near, goal, fps, low) =>
          setUI((prev) =>
            prev.near === near &&
            prev.goal === goal &&
            prev.fps === fps &&
            prev.low === low
              ? prev
              : { near, goal, fps, low },
          ),
        notify,
        interact,
        setFight,
        setRun,
        setWild,
      );
      ctrl.current.quality(localStorage.getItem("verseQuality") ?? "auto");
    } catch (e) {
      console.error(e);
      setError(true);
    }
    return () => {
      ctrl.current?.dispose();
      clearTimeout(toast.current);
    };
  }, [interact]);
  useEffect(() => {
    if (!data?.challenge || panel !== "Mission") return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [panel, data?.challenge]);
  function steer(e: PointerEvent<HTMLDivElement>) {
    const t = e.currentTarget;
    if (e.type === "pointerdown") t.setPointerCapture(e.pointerId);
    if (!t.hasPointerCapture(e.pointerId) && e.type !== "lostpointercapture")
      return;
    const box = t.getBoundingClientRect(),
      dx = e.clientX - box.left - box.width / 2,
      dy = e.clientY - box.top - box.height / 2;
    const scale =
      e.type === "lostpointercapture" || Math.hypot(dx, dy) < 6
        ? 0
        : 1 / Math.max(33, Math.hypot(dx, dy));
    ctrl.current?.stick(dx * scale, dy * scale);
    (t.firstChild as HTMLElement).style.transform =
      "translate(" + dx * scale * 33 + "px," + dy * scale * 33 + "px)";
  }
  const send = (kind: string, value = "") =>
    ctrl.current?.send({ kind, value });
  function travel(i: number) {
    open("");
    ctrl.current?.travel(i);
    if (i === 2) notify("Jump at both gold stripes!");
  }
  const i = ui.near,
    s = stations[i],
    challenge = data?.challenge;
  const limit = challenge ? challenge.expires - now : 0;
  const live =
    challenge &&
    limit > 0 &&
    now > 0 &&
    challenge.key.includes(" ") === (i === 1);
  const cleared = me?.done.includes(i) && !(me.daily === i && !me.claimed);
  const boss = guardians[fight?.guardian ?? 2];
  const decode = me?.transmission;
  const question = decode !== undefined && (
    <section className="v-lock">
      <small>Signal lock · {decode + 1} / 6</small>
      <p>{locks[decode][0]}</p>
      {locks[decode].slice(1).map((label, k) => (
        <button
          type="button"
          key={label}
          onClick={() => {
            send("decode", decode + "-" + k);
            open("");
          }}
        >
          {label}
        </button>
      ))}
    </section>
  );
  function deploy() {
    if (decode !== undefined || me?.chapter === 9) open("Atlas");
    else {
      send("campaign");
      open("");
    }
  }
  const next = infestation.findIndex((_, j) => !me?.nests?.includes(j));
  return (
    <main
      className={
        "verse" +
        (fight ? " battling" : run ? " expedition" : "") +
        (ending && !credits ? " v-cinema" : "") +
        (hive ? " v-hostile" : "") +
        (panel === "Preview" ? " previewing" : "")
      }
    >
      <canvas
        ref={canvas}
        tabIndex={-1}
        aria-label="MUKTIverse planetary expedition. Move with WASD and drag to look around."
      />
      {stations.map((a, k) => (
        <button
          key={k}
          className="v-pin"
          hidden
          style={{ color: a.color }}
          onClick={() => travel(k)}
        >
          {me?.done.includes(k) ? "✓ " : ""}
          {a.name}
        </button>
      ))}
      {!data && (
        <div className="v-loading">
          <b>
            MUKTI<span>VERSE</span>
          </b>
          <p>
            {error
              ? "This world needs WebGL 2. Enable hardware acceleration and reload."
              : notice || "Opening the Nexus…"}
          </p>
          <a href="/#showdown">Return to MUKTI</a>
        </div>
      )}
      {data && me && (
        <>
          <div className="v-warp" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <header>
            <a className="v-back" href="/#showdown" aria-label="Exit to MUKTI">
              <ArrowLeft size={18} />
            </a>
            <button className="v-logo" onClick={() => open("Pilot")}>
              MUKTI<span>VERSE</span>
            </button>
            <div className="v-currency">
              <Diamond size={16} />
              {me.shards}
            </div>
            <button className="v-level" onClick={() => open("Pilot")}>
              {grade(me)} · LV {level(me.xp)} <small>{me.xp} XP</small>
              <i style={{ width: (me.xp % 100) + "%" }} />
            </button>
          </header>
          {award && (
            <div className="v-promote">
              RANK UP <b>{award}</b>
            </div>
          )}
          {run && (
            <>
              {!run.status && (
                <button className="v-route" onClick={() => open("Atlas")}>
                  <small>
                    0{run.id + 1} / {sectors[run.id][0]} · Ⅱ
                  </small>
                  <b>
                    {hive
                      ? hive.kills === hive.enemy.length
                        ? "Fire at the nest"
                        : "Eliminate the brood"
                      : sectors[run.id][1]}
                  </b>
                  <span>
                    {timeLeft(run).toFixed(1)} s ·{" "}
                    {hive ? "Hull " + hive.hp + "%" : "◆".repeat(run.health)}{" "}
                    {(run.id === 0 || run.id === 3) &&
                      " · " +
                        run.cells.toString(2).replace(/0/g, "").length +
                        "/3"}{" "}
                    {!hive &&
                      run.checkpoint &&
                      (run.retries ? " · Rescue used" : " · Saved")}
                    {run.id === 3 &&
                      !hive &&
                      " · O₂ " + Math.ceil(run.air) + "%"}
                  </span>
                </button>
              )}
              {run.tick < 0 && (
                <div className="v-scene">
                  <small>{sectors[run.id][2]}</small>
                  <b>{Math.ceil(-run.tick / 30)}</b>
                </div>
              )}
              {!run.status && run.alert > 15 && <div className="v-damage" />}
              {!!run.status && !panel && (
                <div className="v-end">
                  <small>
                    {sectors[run.id][0]} / {(run.tick / 30).toFixed(2)} s
                  </small>
                  <h2>{run.status === 1 ? score(run) + " PTS" : run.reason}</h2>
                  <p>
                    {run.status === 1 && run.id < 6
                      ? "Station online · " + reports[run.id]
                      : run.status === 1
                        ? sectors[6][3]
                        : sectors[run.id][2]}
                  </p>
                  {run.status === 1 && run.id < 6 && replay(run.id)}
                  <div className="v-debrief" role="status">
                    {notice ||
                      liberated(me) +
                        "% liberated · " +
                        (me.nests?.length ?? 0) +
                        "/6 nests cleared"}
                  </div>
                  {run.id === 6 && run.status === 1 && (
                    <p>
                      The signal turns into a human voice. The crew made it
                      home.
                    </p>
                  )}
                  {run.linear && run.status === 1 ? (
                    question || <p>Saving station…</p>
                  ) : (
                    <button
                      className="v-action"
                      onClick={() =>
                        run.linear ? deploy() : send("trial", String(run.id))
                      }
                    >
                      Retry
                    </button>
                  )}
                  <button className="v-action" onClick={() => open("Atlas")}>
                    Atlas
                  </button>
                  <button className="v-action" onClick={() => send("home")}>
                    Nexus
                  </button>
                  {run.status === 1 && !!me.trials?.[run.id] && (
                    <ShareCard
                      me={me}
                      route={sectors[run.id][0] + " · " + score(run)}
                    />
                  )}
                </div>
              )}
            </>
          )}
          {hive && !run?.status && (
            <>
              <div className="v-contact">
                {hive.wild
                  ? "AMBUSH · HULL " + hive.hp + "%"
                  : hive.kills === hive.enemy.length
                    ? "NEST · " + hive.core + " HP"
                    : "BROOD · " + (hive.enemy.length - hive.kills) + " LEFT"}
                <small>
                  {hive.jammed
                    ? "Cooling · E strike or Q dodge"
                    : hive.kills === hive.enemy.length && !hive.wild
                      ? hive.target === -2
                        ? "Core locked · Hold click / F / Fire"
                        : "Move within 19 m of the core"
                      : hive.enemy.find((e) => e.charge)?.kind !== undefined
                        ? species[hive.enemy.find((e) => e.charge)!.kind] +
                          " · Evade the red ring"
                        : hive.target === -1
                          ? "Move closer · Auto-lock at 25 m"
                          : "Locked · Click / F / Fire · Heat " +
                            Math.ceil(hive.heat) +
                            "%"}
                </small>
              </div>
              <button
                className="v-fire"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  ctrl.current?.fire(true);
                }}
                onLostPointerCapture={() => ctrl.current?.fire(false)}
              >
                Fire
              </button>
              <button
                className="v-strike"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  ctrl.current?.hold(Strike, true);
                }}
                onLostPointerCapture={() => ctrl.current?.hold(Strike, false)}
              >
                Strike
              </button>
              {hive.shield > 9 && <div className="v-damage" />}
            </>
          )}
          {ending && !credits && (
            <button className="v-epilogue" onClick={() => setCredits(true)}>
              KEPLER STATION · SIGNAL RESTORED <small>Skip ›</small>
            </button>
          )}
          {fight ? (
            <>
              <div className="v-duel">
                <button onClick={() => open("Arena")}>
                  {boss.toUpperCase()}{" "}
                  <span>
                    {" "}
                    /{" "}
                    {
                      ["THE WARDEN", "THE HUNGER", "THE LAST SUN"][fight.phase]
                    }{" "}
                    · {fight.wave} Ⅱ
                  </span>
                </button>
                <div className="v-bar">
                  <i
                    style={{
                      width:
                        100 - (100 * fight.hits) / required(fight.wave) + "%",
                    }}
                  />
                </div>
                {!fight.death && fight.health > 0 && (
                  <small>
                    {fight.breaks >= seals(fight)
                      ? "ARMOUR BROKEN"
                      : "EVADE TO BREAK ARMOUR · " +
                        (fight.breaks ?? 0) +
                        " / " +
                        seals(fight)}
                  </small>
                )}
              </div>
              {fight.tick < 0 ? (
                <div className="v-scene">
                  <small>
                    {fight.guardian === undefined
                      ? "THE SUNKEN CATHEDRAL"
                      : "GUARDIAN " + (fight.guardian + 1) + " / 3"}
                  </small>
                  <b>{boss.toUpperCase()}</b>
                </div>
              ) : (
                !fight.death &&
                fight.health > 0 && (
                  <div className={"v-warn" + (fight.charge ? " hot" : "")}>
                    {fight.enrage
                      ? "PHASE 0" + (fight.phase + 1)
                      : fight.counter
                        ? "COUNTER NOW · E / F"
                        : fight.charge
                          ? attacks[fight.attack][0]
                          : fight.breaks < seals(fight) &&
                              fight.hits >=
                                Math.ceil(
                                  (required(fight.wave) * (fight.phase + 1)) /
                                    3,
                                ) -
                                  1
                            ? "Armour locked"
                            : fight.guard
                              ? "Guard raised · Tracking weak point"
                              : fight.mode + " · Auto aim · Hold fire"}
                    <small>
                      {fight.charge
                        ? attacks[fight.attack][1]
                        : fight.counter
                          ? "Strike from any distance"
                          : "Hold click / F / Fire · E strike"}
                    </small>
                    {fight.charge > 0 && (
                      <i
                        style={{
                          width: 100 * (1 - fight.charge / windup(fight)) + "%",
                        }}
                      />
                    )}
                  </div>
                )
              )}
              {fight.hurt > 8 && fight.health > 0 && (
                <div className="v-damage" />
              )}
              {fight.health > 0 && !fight.death && (
                <>
                  <div className="v-vitals">
                    {[
                      ["Hull", fight.health],
                      ["Stamina", data.pos.stamina ?? 100],
                      [fight.lance ? "Lance" : "Pulse", fight.energy],
                    ].map(([name, n]) => (
                      <div key={name}>
                        <span>{name}</span>
                        <div className="v-bar">
                          <i
                            style={{
                              width:
                                name === "Stamina" ? "var(--stamina)" : n + "%",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    className="v-fire"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      ctrl.current?.fire(true);
                    }}
                    onLostPointerCapture={() => ctrl.current?.fire(false)}
                  >
                    Fire
                  </button>
                  <button
                    className="v-strike"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      ctrl.current?.hold(Strike, true);
                    }}
                    onLostPointerCapture={() =>
                      ctrl.current?.hold(Strike, false)
                    }
                  >
                    Strike
                  </button>
                </>
              )}
              {(fight.health === 0 || fight.death >= 95) &&
                (!ending || credits) &&
                !panel && (
                  <div className="v-end">
                    <small>
                      DEPTH {fight.wave} / {(fight.tick / 30).toFixed(1)} s
                    </small>
                    <h2>
                      {ending
                        ? "PLANET RECLAIMED"
                        : fight.health
                          ? boss.toUpperCase() + " FALLS"
                          : "SIGNAL LOST"}
                    </h2>
                    {ending && (
                      <>
                        <p>
                          Six facilities online. No hostile signals. The
                          evacuation fleet is turning back.
                        </p>
                        <p>
                          100% liberated · {me.enemies ?? 0} hostiles ·{" "}
                          {me.deaths ?? 0} deaths
                          <br />
                          Grade {grade(me)} · #{data.rank} by XP
                          <br />
                          {honors(me).join(" · ")}
                        </p>
                        <ShareCard me={me} route="Planet reclaimed" />
                      </>
                    )}
                    <p>
                      {fight.health
                        ? rating(fight) +
                          " points · " +
                          fight.evades +
                          " perfect dodges"
                        : attacks[fight.attack][0] +
                          " · " +
                          attacks[fight.attack][1]}
                    </p>
                    <p>
                      {Math.round(
                        (fight.accurate * 100) / Math.max(1, fight.shots),
                      )}
                      % accuracy · {fight.critical} weak hits
                    </p>
                    <button
                      className="v-action"
                      onClick={() =>
                        fight.guardian !== undefined &&
                        (!fight.health || fight.guardian < 2)
                          ? deploy()
                          : send(fight.health ? "deeper" : "fight")
                      }
                    >
                      {fight.health
                        ? (fight.guardian ?? 2) < 2
                          ? "Checkpoint saved · Continue"
                          : "Descend further"
                        : "Retry"}
                    </button>
                    <button className="v-action" onClick={() => send("home")}>
                      Nexus
                    </button>
                    <ShareCard
                      me={me}
                      route={
                        (fight.guardian ?? 2) < 2 && fight.health
                          ? boss + " defeated"
                          : undefined
                      }
                    />
                  </div>
                )}
            </>
          ) : (
            <button className="v-battle" onClick={deploy}>
              <Swords size={18} />{" "}
              {decode !== undefined
                ? "Decode signal"
                : me.chapter === 9
                  ? "Campaign complete"
                  : me.chapter
                    ? "Resume campaign"
                    : "Start campaign"}
            </button>
          )}
          {!fight && (
            <div className="v-endurance" aria-label="Stamina">
              <i />
            </div>
          )}
          <button
            className="v-roll"
            onPointerDown={() => ctrl.current?.dodge()}
          >
            Dodge
          </button>
          <button
            className="v-sprint"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              ctrl.current?.hold(Sprint, true);
            }}
            onLostPointerCapture={() => ctrl.current?.hold(Sprint, false)}
          >
            Sprint
          </button>
          <button
            className="v-objective"
            onClick={ui.goal >= 0 ? () => open("Atlas") : deploy}
          >
            <small>
              <MapPin size={13} />
              {ui.goal >= 0
                ? "Navigating"
                : "KEPLER · " + (me.chapter ?? 0) + " / 9"}
            </small>
            <b>{ui.goal >= 0 ? stations[ui.goal].name : destination(me)}</b>
            <span>
              {ui.goal === 2
                ? "Jump at both stripes"
                : ui.goal >= 0
                  ? "E · Interact"
                  : me.chapter === 9
                    ? "Atlas · Free exploration"
                    : decode !== undefined
                      ? "Answer to continue"
                      : "E · Deploy · " + (me.nests?.length ?? 0) + "/6 nests"}
            </span>
          </button>
          <nav aria-label="Game tools">
            <button
              aria-label={sound ? "Mute audio" : "Enable audio"}
              title={sound ? "Mute audio" : "Enable audio"}
              aria-pressed={sound}
              onClick={() => {
                setSound(ctrl.current?.sound() ?? false);
                canvas.current?.focus({ preventScroll: true });
              }}
            >
              {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            {tabs.map(([name, Icon]) => (
              <button
                key={name}
                title={name}
                aria-label={name}
                onClick={() => open(name)}
              >
                <Icon size={19} />
              </button>
            ))}
          </nav>
          {data.pos.lobby ? (
            <button
              className="v-path"
              onClick={() => open("Atlas")}
              aria-label="Campaign map"
            >
              {itinerary.map((v, k) => (
                <i
                  key={k}
                  className={
                    (v < 0 ? "boss " : "") +
                    (k < (me.chapter ?? 0)
                      ? "done"
                      : k === (me.chapter ?? 0)
                        ? "current"
                        : "")
                  }
                />
              ))}
            </button>
          ) : (
            <button
              className="v-map"
              aria-label="World map"
              onClick={() => open("Atlas")}
            >
              {stations.map((t, j) => (
                <i
                  key={j}
                  style={{
                    left: 50 + t.x + "%",
                    top: 50 + t.z + "%",
                    background: t.color,
                  }}
                />
              ))}
              <span id="v-marker">
                <Navigation size={14} fill="white" />
              </span>
            </button>
          )}
          <div className="v-health">
            <small>Liberation · {liberated(me)}%</small>
            <div>
              <i style={{ width: liberated(me) + "%" }} />
            </div>
          </div>
          <div className="v-keys">
            <kbd>WASD</kbd> Move <kbd>Drag</kbd> Look <kbd>Space ×2</kbd> Boost{" "}
            <kbd>E</kbd> Interact <kbd>Shift</kbd> Sprint <kbd>Q</kbd> Dodge
          </div>
          <div
            className="v-pad"
            onPointerDown={steer}
            onPointerMove={steer}
            onLostPointerCapture={steer}
          >
            <i />
          </div>
          <button
            className="v-jump"
            aria-label="Jump"
            onPointerDown={() => ctrl.current?.jump()}
          >
            <ArrowUp />
          </button>
          {s && !fight && !run && (
            <button className="v-use" onClick={() => interact(i)}>
              E · {s.name}
            </button>
          )}
          {notice && !panel && !run?.status && (
            <div className="v-toast" role="status">
              {notice}
            </div>
          )}
        </>
      )}
      <dialog ref={dialog} onCancel={() => open("")} aria-label={panel}>
        <div className="v-panel">
          <div className="v-heading">
            <small>MUKTI / {panel}</small>
            <button aria-label="Close" onClick={() => open("")}>
              <X size={20} />
            </button>
          </div>
          {me && data && (
            <>
              {panel === "Preview" && (
                <>
                  <button
                    className="v-action"
                    onClick={() => ctrl.current?.preview(Math.PI)}
                  >
                    Front
                  </button>
                  <button
                    className="v-action"
                    onClick={() => ctrl.current?.preview(0)}
                  >
                    Back
                  </button>
                  <button className="v-action" onClick={() => open("Rewards")}>
                    Locker
                  </button>
                </>
              )}
              {panel === "Arena" && (
                <>
                  <h1>{fight ? boss : "Hunt Vesper"}</h1>
                  <p>
                    {fight?.guardian !== undefined
                      ? "Campaign encounter · Defeat " +
                        boss +
                        " to secure your checkpoint."
                      : me.freed
                        ? "The planet is safe. Descend again for stronger enemies."
                        : me.chapter
                          ? "Practice hunt · Resume the campaign from Atlas to secure your next checkpoint."
                          : next === -1
                            ? "Six links severed. Kill Vesper to end the infestation."
                            : "Training hunt · Destroy all six nests in Atlas before your kill can liberate the planet."}
                  </p>
                  <p>
                    Move with WASD, arrows or the stick. Hold left click, F or
                    Fire to track the weak point. Right-drag to aim manually. R
                    resets aim. Press E to strike within the inner ring.
                  </p>
                  <p>
                    {fight?.guardian === 0
                      ? "Evade one attack per phase"
                      : fight?.guardian === 1
                        ? "Evade two attacks per phase"
                        : "Evade two attacks in the first two phases and three in the last"}{" "}
                    to break its armour. Gravity wells and heart ruptures
                    require moving to the safe side of the ring.
                  </p>
                  <p>
                    Jump sweeps with Space. Sprint with Shift. Dodge with Q just
                    before impact to counter with E at any range. Tap the boss
                    name to pause.
                  </p>
                  <p className="v-highlight">
                    Best depth · {me.record ?? 0} / {me.kills ?? 0} kills · Gold
                    card at depth 3
                  </p>
                  <button
                    className="v-action"
                    onClick={() => {
                      if (!fight?.health)
                        send(
                          fight?.guardian !== undefined ? "campaign" : "fight",
                        );
                      open("");
                    }}
                  >
                    {fight?.health ? "Resume" : "Start run"}
                  </button>
                  {fight && (
                    <button
                      className="v-action"
                      onClick={() => {
                        send("home");
                        open("");
                      }}
                    >
                      Leave arena
                    </button>
                  )}
                  <ShareCard me={me} />
                </>
              )}
              {panel === "Atlas" && (
                <>
                  <h1>Campaign · {me.chapter ?? 0}/9</h1>
                  <p>
                    Clear two sectors, decode both transmissions and defeat
                    their guardian. Every victory saves your progress.
                  </p>
                  <ol className="v-itinerary">
                    {itinerary.map((v, k) => (
                      <li
                        key={k}
                        className={k === (me.chapter ?? 0) ? "current" : ""}
                      >
                        <span>
                          {k < (me.chapter ?? 0)
                            ? "✓"
                            : String(k + 1).padStart(2, "0")}
                        </span>
                        {v < 0
                          ? "Guardian · " + guardians[-v - 1]
                          : sectors[v][0]}
                      </li>
                    ))}
                  </ol>
                  {question ||
                    (stage(me) !== undefined &&
                      !(run?.linear && !run.status) && (
                        <button className="v-action" onClick={deploy}>
                          Deploy · {destination(me)}
                        </button>
                      ))}
                  <button className="v-action" onClick={() => open("Arena")}>
                    Practice hunt
                  </button>
                  <h1>Field missions</h1>
                  {run && (
                    <button className="v-action" onClick={() => open("")}>
                      Resume
                    </button>
                  )}
                  <p>
                    Kepler went silent after its researchers powered up the
                    ruins beneath the black hole. You are the first astronaut
                    back. Follow the distress calls, destroy six nests and hunt
                    Vesper.
                  </p>
                  <p>
                    Boost with a second jump. Orange decks collapse. Reach the
                    beacon, hold F to fire at nearby targets and E to strike.
                    Release F to cool down. Dodge red rings with Q. Clear a
                    route to unlock the lance.
                  </p>
                  <p className="v-highlight">
                    {100 - liberated(me)}% infestation · {me.nests?.length ?? 0}
                    /6 stations online
                  </p>
                  {sectors.map(([name, task, hint], id) =>
                    id === 6 && !unlocked(me, 6) ? null : (
                      <button
                        key={id}
                        className="v-row"
                        disabled={!unlocked(me, id)}
                        onClick={() => {
                          send("trial", String(id));
                          open("");
                        }}
                      >
                        <div>
                          <b>
                            0{id + 1} / {name}
                          </b>
                          <div>
                            {me.nests?.includes(id)
                              ? "Online · Replay simulation"
                              : id < 6
                                ? infestation[id] + "% of infestation · " + hint
                                : hint}
                          </div>
                        </div>
                        <span>
                          {!unlocked(me, id)
                            ? "Clear " + (id - 2)
                            : me.trials?.[id]
                              ? me.trials[id] + " pts"
                              : task}
                        </span>
                      </button>
                    ),
                  )}
                  <details
                    onToggle={(event) => {
                      if (!event.currentTarget.open) stopRadio();
                    }}
                  >
                    <summary>
                      Recovered transmissions · {me.nests?.length ?? 0}/6
                    </summary>
                    {me.nests?.map((i) => (
                      <p key={i}>
                        {reports[i]}
                        {replay(i)}
                      </p>
                    ))}
                    <p>
                      In free exploration follow the side bridges to recover six
                      lost echoes.
                    </p>
                  </details>
                  <h1>Free exploration</h1>
                  <button
                    className="v-action"
                    onClick={() => {
                      send("explore");
                      open("");
                    }}
                  >
                    Visit the islands
                  </button>
                  <p>
                    Select a destination to navigate. Jump manually on Sky
                    Circuit.
                  </p>
                  <p className="v-highlight">
                    Daily · {stations[me.daily].name}{" "}
                    {me.claimed ? "✓" : "+100 XP · +50 shards"} · Resets at
                    midnight IST
                  </p>
                  {stations.map((a, j) => (
                    <button
                      className="v-row"
                      key={a.name}
                      onClick={() => {
                        travel(j);
                      }}
                    >
                      <i style={{ background: a.color }} />
                      {a.name}
                      <span>
                        {me.done.includes(j) ? "Cleared" : a.xp + " XP"}
                      </span>
                      <Navigation size={14} />
                    </button>
                  ))}
                  <button
                    className="v-action"
                    onClick={() => {
                      send("home");
                      open("");
                    }}
                  >
                    <Home size={16} /> Respawn at Nexus
                  </button>
                </>
              )}
              {panel === "Controls" && (
                <>
                  <h1>Restore the Nexus</h1>
                  <p>Hold C to walk, Shift to sprint and Q to dodge.</p>
                  <label>
                    Graphics{" "}
                    <select
                      style={{ background: "#241941", padding: 8 }}
                      defaultValue={
                        localStorage.getItem("verseQuality") ?? "auto"
                      }
                      onChange={(e) => {
                        localStorage.setItem("verseQuality", e.target.value);
                        ctrl.current?.quality(e.target.value);
                      }}
                    >
                      <option value="auto">Adaptive</option>
                      <option value="low">Performance</option>
                      <option value="high">Quality</option>
                    </select>{" "}
                    · {ui.fps} FPS
                  </label>
                  <p>
                    Hunt Vesper anytime. See your Pilot panel to share a result.
                    Tap the speaker icon for sound effects and a synth loop of
                    Grieg’s In the Hall of the Mountain King. The Z-2 suit model
                    is adapted from NASA / LaRC / Advanced Concepts Lab.
                  </p>
                  <p>
                    Follow the campaign to fight Serrix, The Choir and Vesper.
                    Hold left click, F or Fire for automatic targeting. Press R
                    to face forward. The optional coding terminals still unlock
                    The Creator in the landing circle.
                  </p>
                  <p>
                    Move with WASD, arrows or the touch stick. Right-drag or
                    swipe to turn the camera. Jump with Space or ↑ on touch.
                    Press E or tap the station prompt to interact.
                  </p>
                  <p>
                    Tap a floating name or use the compass to navigate. Steering
                    takes back control. Jump at the gold stripes to clear the
                    gaps. Jump again to boost for 16 stamina. Reach the side
                    bridge halfway along the route to earn one rescue. Dodge
                    with Q. During an ambush hold F to auto-target or E to
                    strike. Jump over ground attacks and dodge out of the flying
                    spitters’ blast rings.
                  </p>
                  <p>
                    Collect crystals and complete missions for shards. Spend
                    them on suits. Every XP earned damages the shared boss. Scan
                    campus QR links on this browser for bonus shards.
                  </p>
                  <p>
                    Progress is linked to this browser. Clearing its cookies
                    loses access to your pilot.
                  </p>
                  <button className="v-action" onClick={() => open("Atlas")}>
                    Choose destination
                  </button>
                </>
              )}
              {panel === "Pilot" && (
                <>
                  <h1>
                    {grade(me)} / {honors(me).at(-1) ?? title(me.xp)}
                  </h1>
                  <p>
                    {honors(me).join(" · ") ||
                      "Finish a route or defeat Vesper to earn a title."}
                  </p>
                  <p>
                    Ranks E → D → C → B → A → S → SS → SSS. Clear all routes,
                    find all echoes, score 6,000 in combat and defeat Vesper at
                    depth three for SSS.
                  </p>
                  <p>
                    Echoes {me.relics?.length ?? 0}/6 · Vesper kills{" "}
                    {me.kills ?? 0} · Best combat {me.killScore ?? 0}
                  </p>
                  <p>
                    {liberated(me)}% liberated · {me.nests?.length ?? 0}/6 nests
                    · {me.enemies ?? 0} aliens defeated · {me.deaths ?? 0}{" "}
                    deaths · {me.trials?.filter(Boolean).length ?? 0}/7 routes ·{" "}
                    {Math.round(
                      (100 * (me.hits ?? 0)) / Math.max(1, me.shots ?? 0),
                    )}
                    % field accuracy
                  </p>
                  {me.times?.map((n, k) =>
                    n ? (
                      <div key={k}>
                        {sectors[k][0]} · {(n / 30).toFixed(2)} s ·{" "}
                        {me.trials?.[k]} pts
                      </div>
                    ) : null,
                  )}
                  {!!me.history?.length && (
                    <details>
                      <summary>Recent attempts</summary>
                      {me.history.map((line, k) => (
                        <p key={k}>{line}</p>
                      ))}
                    </details>
                  )}
                  <ShareCard me={me} />
                  <p>
                    Level {level(me.xp)} · {me.xp} XP · Rank #{data.rank}
                  </p>
                  <div className="v-metrics">
                    {[
                      ["Missions", me.done.length + "/7"],
                      [
                        "Explored",
                        Math.round((me.visited.length / 7) * 100) + "%",
                      ],
                      ["Crystals", me.gems.length + "/" + gems.length],
                      ["Streak", me.streak + " days"],
                      ["Falls", me.falls],
                      ["Best depth", me.record ?? 0],
                      [
                        "Best decode",
                        me.best ? (me.best / 1000).toFixed(1) + "s" : "—",
                      ],
                      ["Play time", Math.floor(me.seconds / 60) + "m"],
                      ["Boss damage", me.damage],
                      ["Display", ui.fps + " FPS" + (ui.low ? " · Eco" : "")],
                    ].map(([k, v]) => (
                      <div key={k}>
                        {k}
                        <b>{v}</b>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      ctrl.current?.send({
                        kind: "profile",
                        value: String(f.get("alias")),
                        team: String(f.get("team")),
                        college: String(f.get("college")),
                      });
                    }}
                  >
                    <p>Public leaderboard details · Saved to this browser</p>
                    <input
                      aria-label="Alias"
                      name="alias"
                      defaultValue={me.name}
                      required
                      maxLength={16}
                    />
                    <input
                      name="team"
                      aria-label="Team"
                      placeholder="Team (optional)"
                      defaultValue={me.team}
                      maxLength={24}
                    />
                    <input
                      name="college"
                      aria-label="College"
                      placeholder="College (optional)"
                      defaultValue={me.college}
                      maxLength={32}
                    />
                    <button className="v-action">Save pilot</button>
                  </form>
                </>
              )}
              {panel === "Rankings" && (
                <>
                  <h1>Leaderboard</h1>
                  <p>
                    #{data.rank} · {me.name} · {me.xp} XP
                  </p>
                  <div className="v-tabs">
                    {[
                      "Pilots",
                      "Teams",
                      "Colleges",
                      "Vesper",
                      "Routes",
                      "Fastest kill",
                    ].map((a, j) => (
                      <button
                        className={j === board ? "sel" : ""}
                        key={j}
                        onClick={() => setBoard(j)}
                      >
                        {a}
                      </button>
                    ))}
                  </div>
                  {(board >= 3
                    ? (data.events?.[board - 3] ?? [])
                    : board === 0
                      ? data.top.map((a) => [a.name, a.xp])
                      : board === 1
                        ? data.teams
                        : data.colleges
                  ).map(([name, xp], j) => (
                    <div className="v-row" key={j}>
                      #{j + 1} {name}
                      <span>
                        {board === 5
                          ? (Number(xp) / 30).toFixed(2) + " s"
                          : xp + (board > 2 ? " pts" : " XP")}
                      </span>
                    </div>
                  ))}
                  {board >= 3 && !data.events?.[board - 3]?.length && (
                    <p>Set the first record.</p>
                  )}
                  {board > 0 &&
                    board < 3 &&
                    !(board === 1 ? data.teams : data.colleges).length && (
                      <p>
                        Add a team or college in your pilot profile to start a
                        ranking.
                      </p>
                    )}
                  <p>
                    The Creator · {data.hp.toLocaleString()} /{" "}
                    {bossHP.toLocaleString()} HP
                  </p>
                  <p>
                    {data.online.length + 1} in this world ·{" "}
                    {data.online.map((v) => v.name).join(", ")}
                  </p>
                </>
              )}
              {panel === "Rewards" && (
                <>
                  <h1>Suit locker</h1>
                  <p>
                    {me.trials?.some(Boolean)
                      ? "Lance fitted · Double damage per shot"
                      : "Clear one field mission to fit the lance."}
                  </p>
                  <p>
                    {(me.trials?.filter(Boolean).length ?? 0) >= 3
                      ? "Kinetic shield online · Perfect counters restore hull"
                      : "Clear three routes to unlock the kinetic shield."}
                  </p>
                  <button
                    className="v-action"
                    onClick={() => {
                      open("Preview");
                      ctrl.current?.preview(0);
                    }}
                  >
                    Try on MUKTI ’27
                  </button>
                  {me.suit === 3 && (
                    <p className="v-highlight">
                      MUKTI ’27 equipped · Drag the world to see both sides.
                    </p>
                  )}
                  <p>
                    {me.shards} shards available · Select a suit to buy and
                    equip.
                  </p>
                  {loot.map((a, j) => (
                    <button
                      key={a.name}
                      className="v-row"
                      disabled={!me.owned.includes(j) && me.shards < a.cost}
                      onClick={() => send("equip", String(j))}
                    >
                      <Shirt fill={a.color} size={20} />
                      {a.name}
                      <span>
                        {me.suit === j
                          ? "Equipped"
                          : me.owned.includes(j)
                            ? "Equip"
                            : a.cost + " shards"}
                      </span>
                    </button>
                  ))}
                  {data.stock
                    .filter(
                      (item) =>
                        !me.prizes.some((code) =>
                          code.startsWith(item.name + " · "),
                        ),
                    )
                    .map((item) => (
                      <button
                        key={item.name}
                        disabled={me.shards < item.cost}
                        className="v-row"
                        onClick={() => {
                          if (
                            confirm(
                              "Spend " +
                                item.cost +
                                " shards for " +
                                item.name +
                                "?",
                            )
                          )
                            send("redeem", item.name);
                        }}
                      >
                        {item.name}
                        <span>{item.cost} shards</span>
                      </button>
                    ))}
                  {me.prizes.map((code) => (
                    <pre key={code} style={{ userSelect: "text" }}>
                      {code}
                    </pre>
                  ))}
                  <p>
                    {me.done.length === 7
                      ? "✦ Nexus restored · Founder badge earned"
                      : "Complete all seven missions to earn the Founder badge."}
                  </p>
                  <p>
                    {data.hp === 0
                      ? "✦ Community victory · Creator Slayer badge earned"
                      : "Help the community defeat The Creator to earn a second badge."}
                  </p>
                  <a className="v-action" href="/#merch">
                    View official merch ↗
                  </a>
                  {i === 3 && (
                    <button
                      className="v-action"
                      onClick={() => open("Mission")}
                    >
                      Return to Vault
                    </button>
                  )}
                </>
              )}
              {panel === "Mission" && s && (
                <>
                  <h1>{s.name}</h1>
                  {i < 6 && (
                    <button
                      className="v-action"
                      disabled={!unlocked(me, i)}
                      onClick={() => {
                        send("trial", String(i));
                        open("");
                      }}
                    >
                      Deploy · {sectors[i][0]}
                    </button>
                  )}
                  {cleared ? (
                    <>
                      <ShareCard me={me} mission={i} />
                      <p>
                        <Check /> Mission complete · {s.xp} XP earned
                      </p>
                      <button
                        className="v-action"
                        onClick={() => open("Atlas")}
                      >
                        Next destination
                      </button>
                    </>
                  ) : (
                    <>
                      <p>{s.task}</p>
                      <p className="v-highlight">{s.hint}</p>
                      {i === 3 && (
                        <button
                          className="v-action"
                          onClick={() => open("Rewards")}
                        >
                          Open locker
                        </button>
                      )}
                      {i === 5 && (
                        <pre>
                          for (let i = 0; i ? 10; i++)
                          <br /> print(i);
                        </pre>
                      )}
                      {i === 4 && (
                        <>
                          <pre>git {answer || "…"}</pre>
                          <div className="v-tabs">
                            {["commit", "push", "clone", "add"].map((v) => (
                              <button
                                key={v}
                                disabled={answer.includes(v)}
                                onClick={() =>
                                  setAnswer((answer + " " + v).trim())
                                }
                              >
                                {v}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                      {i === 6 && me.done.length < 6 ? (
                        <button
                          className="v-action"
                          onClick={() => open("Atlas")}
                        >
                          Find missing islands
                        </button>
                      ) : (i === 1 || i === 6) && !live ? (
                        <button
                          className="v-action"
                          onClick={() => {
                            setAnswer("");
                            send("start");
                          }}
                        >
                          Start challenge
                        </button>
                      ) : (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            send("solve", answer);
                            setAnswer("");
                          }}
                        >
                          {(i === 1 || i === 6) && challenge && (
                            <>
                              <small>
                                {Math.ceil(limit / 1000)} seconds left
                              </small>
                              <pre key={Math.floor(limit / 600)}>
                                {i === 1
                                  ? challenge.key
                                  : limit > 16400
                                    ? challenge.key[
                                        Math.floor((20000 - limit) / 600)
                                      ] || "Ready"
                                    : answer || "Repeat pulses"}
                              </pre>
                            </>
                          )}
                          {i === 6 && (
                            <div className="v-tabs">
                              {[1, 2, 3, 4].map((n) => (
                                <button
                                  type="button"
                                  key={n}
                                  disabled={limit > 16400}
                                  onClick={() => setAnswer(answer + n)}
                                >
                                  {n}
                                </button>
                              ))}
                            </div>
                          )}
                          {[0, 1, 5].includes(i) && (
                            <input
                              aria-label="Answer"
                              autoComplete="off"
                              placeholder={
                                i === 1
                                  ? "Three numbers, separated by spaces"
                                  : "Enter answer"
                              }
                              value={answer}
                              onChange={(e) => setAnswer(e.target.value)}
                              required
                            />
                          )}
                          <button className="v-action">
                            {i === 2 || i === 3 ? "Claim XP" : "Submit"}
                          </button>
                          {(i === 4 || i === 6) && (
                            <button type="button" onClick={() => setAnswer("")}>
                              Reset
                            </button>
                          )}
                        </form>
                      )}
                    </>
                  )}
                  {i === 1 && (
                    <a className="v-action" href="/showdown">
                      Explore Showdownn ↗
                    </a>
                  )}
                </>
              )}
              {notice && (
                <div className="v-result" role="status">
                  {notice}
                </div>
              )}
            </>
          )}
        </div>
      </dialog>
    </main>
  );
}
