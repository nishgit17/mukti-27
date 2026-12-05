"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef } from "react";

const LETTERS = ["M", "U", "K", "T", "I"];

const STRETCH = 1.16; // horizontal stretch of each glyph (your old scale-x value)
const GAP_EM = 0.05; // space between letters, in em (bigger = more air)
const FILL = 0.93; // share of the screen width the word should fill
const MAX_H = 0.48; // font-size never exceeds this share of the viewport height
const REF = 200; // reference size used for measuring (px)

// useLayoutEffect on the client (no flash), useEffect on the server (no warning)
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function Hero() {
  const wordRef = useRef<HTMLHeadingElement>(null);

  useIsoLayoutEffect(() => {
    const word = wordRef.current;
    if (!word) return;
    const items = Array.from(word.querySelectorAll<HTMLElement>("[data-glyph]"));
    if (!items.length) return;

    let raf = 0;
    let cancelled = false;

    const fit = () => {
      if (cancelled) return;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;

      // 1. Measure each letter at a fixed reference size (offsetWidth ignores transforms)
      word.style.fontSize = `${REF}px`;
      let visual = 0;
      items.forEach((el) => {
        el.style.marginInline = "0px";
        const natural = el.offsetWidth;
        // The stretch doesn't take up layout space by itself, so reserve it as margin
        el.style.marginInline = `${((natural * (STRETCH - 1)) / 2 / REF).toFixed(4)}em`;
        visual += natural * STRETCH;
      });
      const rowEm = visual / REF + GAP_EM * (items.length - 1);

      // 2. Largest size that fits the width, limited by the height
      const byWidth = (vw * FILL) / rowEm;
      const byHeight = vh * MAX_H;
      word.style.fontSize = `${Math.floor(Math.min(byWidth, byHeight))}px`;
    };

    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fit);
    };

    fit();
    window.addEventListener("resize", schedule);
    // Re-measure once the real font has loaded, otherwise a fallback font is measured
    document.fonts?.ready.then(fit);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const stretch = { transform: `scaleX(${STRETCH})` };

  return (
    <section className="reference-hero relative min-h-[760px] overflow-hidden px-6 pb-12 pt-32 sm:px-12 lg:px-[7.5%]">
      <div className="hero-grid absolute inset-0" />
      <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-16">
        <div className="flex justify-between border-b border-white/10 pb-6 pt-2 text-[9px] uppercase tracking-[.3em] text-white/45 sm:text-[10px]">
          <span>NIT Durgapur · Est. 2003</span>
          <span>Open source / open future</span>
        </div>

        <div className="relative py-3 sm:py-10">
          <h1
            ref={wordRef}
            aria-label="MUKTI."
            className="hero-word relative left-1/2 z-10 flex w-screen -translate-x-1/2 items-center justify-center whitespace-nowrap pt-[.42em] font-black uppercase leading-[.86] text-[#f1edf5] sm:pt-[.26em]"
            // Starting size before the fit runs (roughly right, so there's no big jump)
            style={{ fontSize: "min(28vw, 48svh)", letterSpacing: 0, gap: `${GAP_EM}em` }}
          >
            {LETTERS.map((letter) => (
              <span
                key={letter}
                data-glyph
                className="relative inline-block"
                style={{ marginInline: ".05em" }}
              >
                <span className="inline-block origin-center" style={stretch}>
                  {letter}
                </span>
              </span>
            ))}

            <span
              data-glyph
              className="relative inline-block text-violet-500"
              style={{ marginInline: ".05em" }}
            >
              <span className="inline-block origin-center" style={stretch}>
                .
              </span>
            </span>

            <Image
              src="/images/mukti.png"
              alt="MUKTI emblem"
              width={360}
              height={290}
              priority
              className="pointer-events-none absolute bottom-full left-1/2 z-20 -mb-[.02em] h-auto w-[max(.52em,3.75rem)] -translate-x-1/2 translate-y-[.2em] object-contain drop-shadow-[0_0_24px_rgba(180,130,255,.45)]"
            />
          </h1>

          <div className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-md text-sm leading-7 text-[#b9a9c9] sm:text-base">
              A gathering of makers, hackers, and open-source believers. Build beyond the expected.
            </p>
          </div>
        </div>

        <div className="flex justify-between border-t border-white/10 pt-5 text-[9px] uppercase tracking-[.28em] text-white/50 sm:text-[10px]">
          <span>Code · Build · Compete</span>
          <span>22 — 01 — 2027</span>
          <span>NIT Durgapur, India</span>
        </div>
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>

      <div className="pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>
    </section>
  );
}
