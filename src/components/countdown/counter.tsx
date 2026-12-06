"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { CountdownParts, getCountdownParts } from "./countdownUtils";

const GLYPHS = "0123456789";
const STROKE = "clamp(1px, .22vw, 3px) rgba(196,181,253,.95)";

/* ───────────────────────── Single digit ───────────────────────── */

function Digit({
  char,
  i,
  p,
  reduced,
}: {
  char: string;
  i: number;
  p: MotionValue<number>;
  reduced: boolean;
}) {
  // Each digit starts a little later and locks in a little later than the previous one
  const start = 0.04 + i * 0.08;
  const lockAt = 0.5 + i * 0.1;

  const y = useTransform(p, [start, start + 0.35], ["115%", "0%"]);
  const rotateX = useTransform(p, [start, start + 0.35], [-75, 0]);
  const opacity = useTransform(p, [start, start + 0.12], [0, 1]);
  const filter = useTransform(
    p,
    (v) => `blur(${Math.max(0, 1 - (v - start) / (lockAt - start)) * 14}px)`
  );
  // Outline first, then the glyph fills solid white
  const fill = useTransform(
    p,
    [lockAt - 0.04, lockAt + 0.22],
    ["rgba(255,255,255,0)", "rgba(255,255,255,1)"]
  );

  // Decode effect: random digits until this digit "locks" onto the real value
  const [scr, setScr] = useState("0");
  const [locked, setLocked] = useState(false);
  const lastStep = useRef(-1);

  useMotionValueEvent(p, "change", (v) => {
    const isLocked = v >= lockAt;
    setLocked((prev) => (prev === isLocked ? prev : isLocked));
    if (!isLocked) {
      const step = Math.floor(v * 70);
      if (step !== lastStep.current) {
        lastStep.current = step;
        setScr(GLYPHS[Math.floor(Math.random() * 10)]);
      }
    }
  });

  const shown = reduced || locked ? char : scr;

  return (
    <span
      aria-hidden="true"
      className="relative inline-block w-[.64em] overflow-hidden py-[.04em] text-center align-top"
    >
      <motion.span
        className="block"
        style={
          reduced
            ? undefined
            : { y, rotateX, opacity, filter, transformPerspective: 700, transformOrigin: "50% 100%" }
        }
      >
        {/* Re-keyed when the real value changes, so each tick slides in */}
        <motion.span
          key={reduced ? "static" : locked ? char : "scramble"}
          className="block"
          style={{ color: reduced ? "#fff" : fill, WebkitTextStroke: STROKE }}
          initial={locked && !reduced ? { y: "40%", opacity: 0 } : false}
          animate={{ y: "0%", opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {shown}
        </motion.span>
      </motion.span>
    </span>
  );
}

/* ───────────────────────── One unit (days / hours / ...) ───────────────────────── */

function Row({
  index,
  label,
  value,
  reduced,
}: {
  index: number;
  label: string;
  value: string;
  reduced: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // 0 when the row's top reaches 85% of the viewport, 1 when its centre reaches 45%.
  // Rows are stacked, so scrolling naturally reveals them one after the other.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "center 45%"],
  });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 28, mass: 0.4 });

  const lineScale = useTransform(p, [0, 0.25], [0, 1]);
  const metaOpacity = useTransform(p, [0.05, 0.3], [0, 1]);
  const metaX = useTransform(p, [0.05, 0.3], [-24, 0]);
  const orbOpacity = useTransform(p, [0.2, 0.9], [0, 1]);
  const orbScale = useTransform(p, [0.2, 1], [0.5, 1.05]);
  const ghostX = useTransform(p, [0, 1], [80, 0]);
  const ghostOpacity = useTransform(p, [0.2, 0.8], [0, 1]);
  const scanLeft = useTransform(p, [0.12, 0.82], ["-4%", "104%"]);
  const scanOpacity = useTransform(p, [0.12, 0.2, 0.74, 0.82], [0, 1, 1, 0]);

  const digits = value.split("");

  return (
    <div ref={ref} className="relative flex min-h-[42svh] items-center py-8 sm:min-h-[58svh] sm:py-10">
      {/* Top hairline draws in */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px origin-left bg-gradient-to-r from-violet-400/70 via-white/15 to-transparent"
        style={reduced ? undefined : { scaleX: lineScale }}
      />

      {/* Glow behind the numerals */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -left-[8%] top-1/2 -mt-[28svh] h-[56svh] w-[56svh] rounded-full"
        style={{
          opacity: reduced ? 0.6 : orbOpacity,
          scale: reduced ? 1 : orbScale,
          background:
            "radial-gradient(closest-side, rgba(124,58,237,.38), rgba(124,58,237,0) 70%)",
        }}
      />

      {/* Ghost label */}
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-6 right-0 hidden select-none text-[clamp(4rem,9vw,12rem)] font-black uppercase leading-none tracking-[-.04em] text-transparent sm:block"
        style={{
          WebkitTextStroke: "1px rgba(255,255,255,.09)",
          x: reduced ? 0 : ghostX,
          opacity: reduced ? 1 : ghostOpacity,
        }}
      >
        {label}
      </motion.span>

      <div className="relative z-10 flex flex-col gap-5 sm:gap-7">
        {/* Index and label */}
        <motion.div
          className="flex items-center gap-4 font-mono text-[10px] uppercase tracking-[.5em] text-violet-200/70 sm:text-xs"
          style={reduced ? undefined : { opacity: metaOpacity, x: metaX }}
        >
          <span className="text-violet-300">{String(index + 1).padStart(2, "0")}</span>
          <span className="h-px w-10 bg-violet-300/40" />
          <span>{label}</span>
          {label === "Seconds" && (
            <span className="relative ml-1 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400/70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-violet-400" />
            </span>
          )}
        </motion.div>

        {/* The giant numerals */}
        <div
          role="img"
          aria-label={`${value} ${label}`}
          className="relative inline-flex w-fit text-[clamp(4.5rem,20vw,8rem)] font-black leading-[.95] sm:text-[clamp(7rem,17vw,21rem)]"
        >
          {digits.map((d, i) => (
            <Digit key={i} char={d} i={i} p={p} reduced={reduced} />
          ))}

          {/* Scanner line that sweeps across as the digits lock in */}
          {!reduced && (
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[6%] -top-[6%] w-px bg-violet-200 shadow-[0_0_24px_6px_rgba(167,139,250,.8)]"
              style={{ left: scanLeft, opacity: scanOpacity }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Progress segments ───────────────────────── */

function Seg({ i, label, sp }: { i: number; label: string; sp: MotionValue<number> }) {
  const fill = useTransform(sp, [i / 4, (i + 1) / 4], [0, 1]);
  const lit = useTransform(sp, [i / 4, (i + 0.4) / 4], [0.35, 1]);
  return (
    <div className="flex flex-col gap-2">
      <div className="h-[3px] w-12 overflow-hidden rounded-full bg-white/10">
        <motion.div className="h-full origin-left bg-violet-400" style={{ scaleX: fill }} />
      </div>
      <motion.span
        style={{ opacity: lit }}
        className="font-mono text-[9px] uppercase tracking-[.3em] text-white/70"
      >
        {label[0]}
      </motion.span>
    </div>
  );
}

/* ───────────────────────── Section ───────────────────────── */

export default function Counter({ initialCountdown }: { initialCountdown: CountdownParts }) {
  const [countdown, setCountdown] = useState(initialCountdown);
  const interval = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion() ?? false;

  const { scrollYProgress: sp } = useScroll({
    target: sectionRef,
    offset: ["start 40%", "end 85%"],
  });
  const hintOpacity = useTransform(sp, [0, 0.05], [1, 0]);

  useEffect(() => {
    const updateCountdown = () => setCountdown(getCountdownParts());
    updateCountdown();
    interval.current = setInterval(updateCountdown, 1000);
    return () => {
      if (interval.current) clearInterval(interval.current);
    };
  }, []);

  const pad = (n: number | string) => String(n).padStart(2, "0");
  const items = [
    { label: "Days", value: pad(countdown.days) },
    { label: "Hours", value: pad(countdown.hours) },
    { label: "Minutes", value: pad(countdown.minutes) },
    { label: "Seconds", value: pad(countdown.seconds) },
  ];

  return (
    <section
      ref={sectionRef}
      className="relative mx-auto max-w-[1600px] px-5 pb-[18svh] pt-24 sm:px-12 sm:pb-[35svh] sm:pt-32 lg:grid lg:grid-cols-[minmax(0,.7fr)_minmax(0,2.3fr)] lg:gap-16 lg:px-20 lg:pt-40"
    >
      {/* Left: sticky title */}
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="section-kicker">
          <span>02</span> Transmission
        </p>
        <h2 className="section-title mt-5 max-w-md text-[clamp(2.6rem,12vw,3.4rem)] sm:mt-6 sm:text-[clamp(3rem,7vw,6.8rem)]">Countdown to the Future</h2>
        <p className="mt-5 text-sm text-white/45">
          Join us for an unforgettable Mukti experience!
        </p>

        {!reduced && (
          <>
            <div className="mt-10 hidden gap-3 lg:flex">
              {items.map((it, i) => (
                <Seg key={it.label} i={i} label={it.label} sp={sp} />
              ))}
            </div>
            <motion.p
              style={{ opacity: hintOpacity }}
              className="mt-8 font-mono text-[10px] uppercase tracking-[.4em] text-white/40"
            >
              Scroll slowly <span className="ml-2 text-violet-300">↓</span>
            </motion.p>
          </>
        )}
      </div>

      {/* Right: the four units, empty until you scroll */}
      <div className="mt-12 sm:mt-24 lg:mt-0">
        {items.map((it, i) => (
          <Row key={it.label} index={i} label={it.label} value={it.value} reduced={reduced} />
        ))}
      </div>
    </section>
  );
}
