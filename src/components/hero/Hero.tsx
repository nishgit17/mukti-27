"use client";

import Image from "next/image";
import { useRef } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { useGSAP } from "@gsap/react";

// npm i gsap @gsap/react   (gsap 3.13+ — every plugin, incl. CustomEase, is free)
if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, CustomEase);
  // Gentle start, fast middle, long silky tail: the "slowly spreading" feel
  CustomEase.create("mukti-spread", ".5,0,.1,1");
}

const LETTERS = ["M", "U", "K", "T", "I"];

const STRETCH = 1.16; // horizontal stretch of each glyph (your old scale-x value)
const GAP_EM = 0.05; // space between letters, in em (bigger = more air)
const FILL = 0.93; // share of the screen width the word should fill
const MAX_H = 0.48; // font-size never exceeds this share of the viewport height
const REF = 200; // reference size used for measuring (px)

/* ───────────── Intro timing (seconds) ───────────── */
const BLOOM = 0.55; // letters fade/focus in at the centre
const SPREAD = 2.3; // letters glide out to their places
const STAGGER = 0.045; // inner letters lead, outer ones follow
const LOGO_AT = 1.45; // emblem starts rising from behind the letters
const LOGO_DUR = 1.7;
const UI_AT = 2.15; // meta rows + tagline fade up
const FONT_WAIT_MAX = 1500; // ms: never wait longer than this for font / emblem

// Hidden until the intro starts, so nothing flashes before JS runs.
// Reduced-motion and no-JS visitors simply see the final state.
const INTRO_CSS = `
.hero-anim:not([data-play]) [data-glyph],
.hero-anim:not([data-play]) [data-logo],
.hero-anim:not([data-play]) [data-glow],
.hero-anim:not([data-play]) [data-fade] { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .hero-anim [data-glyph],
  .hero-anim [data-logo],
  .hero-anim [data-glow],
  .hero-anim [data-fade] { opacity: 1 !important; }
}
`;

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const wordRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    (_context, contextSafe) => {
      const section = sectionRef.current;
      const word = wordRef.current;
      if (!section || !word) return;

      const glyphs = gsap.utils.toArray<HTMLElement>("[data-glyph]", word);
      if (!glyphs.length) return;

      let raf = 0;
      let timer = 0;
      let cancelled = false;

      /* ---------- sizing (unchanged logic) ---------- */
      const fit = () => {
        if (cancelled) return;
        const vw = document.documentElement.clientWidth;
        const vh = window.innerHeight;

        // 1. Measure each letter at a fixed reference size (offsetWidth ignores transforms)
        word.style.fontSize = `${REF}px`;
        let visual = 0;
        glyphs.forEach((el) => {
          el.style.marginInline = "0px";
          const natural = el.offsetWidth;
          // The stretch doesn't take up layout space by itself, so reserve it as margin
          el.style.marginInline = `${((natural * (STRETCH - 1)) / 2 / REF).toFixed(4)}em`;
          visual += natural * STRETCH;
        });
        const rowEm = visual / REF + GAP_EM * (glyphs.length - 1);

        // 2. Largest size that fits the width, limited by the height
        const byWidth = (vw * FILL) / rowEm;
        const byHeight = vh * MAX_H;
        word.style.fontSize = `${Math.floor(Math.min(byWidth, byHeight))}px`;
      };

      const schedule = () => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(fit);
      };

      /* ---------- the intro: one master timeline ---------- */
      const play = () => {
        if (cancelled) return;

        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          section.setAttribute("data-play", "");
          return;
        }

        const logo = word.querySelector<HTMLElement>("[data-logo]");
        const glow = word.querySelector<HTMLElement>("[data-glow]");
        const fades = gsap.utils.toArray<HTMLElement>("[data-fade]", section);

        // Every letter starts stacked on the screen centre: measure how far that is.
        const cx = document.documentElement.clientWidth / 2;
        gsap.set(glyphs, {
          x: (_i, el: HTMLElement) => {
            const r = el.getBoundingClientRect();
            return cx - (r.left + r.width / 2);
          },
          scale: 0.55,
          autoAlpha: 0,
          filter: "blur(16px)",
        });
        // The emblem waits behind the letters (yPercent = relative to its own height)
        if (logo) gsap.set(logo, { autoAlpha: 0, yPercent: 150, scale: 0.86, filter: "blur(8px)" });
        if (glow) gsap.set(glow, { autoAlpha: 0, scale: 0.5 });
        gsap.set(fades, { autoAlpha: 0, y: 14 });

        section.setAttribute("data-play", ""); // reveal in the same frame

        const tl = gsap.timeline({
          onComplete: () => {
            // Hand control back to plain CSS and release the GPU layers / blur filters
            gsap.set([glyphs, logo, glow, fades], {
              clearProps: "transform,filter,opacity,visibility",
            });
          },
        });

        tl
          // 1. Letters bloom into focus at the centre, then spread out (per-letter sequence)
          .to(
            glyphs,
            {
              keyframes: [
                { autoAlpha: 1, scale: 0.82, filter: "blur(7px)", duration: BLOOM, ease: "power2.out" },
                { x: 0, scale: 1, filter: "blur(0px)", duration: SPREAD, ease: "mukti-spread" },
              ],
              stagger: { each: STAGGER, from: "center" },
            },
            0
          )
          // 2. Emblem rises from behind the letters and settles
          .addLabel("logo", LOGO_AT);

        if (logo) {
          tl.to(
            logo,
            { yPercent: 0, scale: 1, filter: "blur(0px)", duration: LOGO_DUR, ease: "expo.out" },
            "logo"
          ).to(logo, { autoAlpha: 1, duration: 0.45, ease: "power1.out" }, "logo");
        }

        // 3. Soft violet bloom behind it as it lands
        if (glow) {
          tl.to(
            glow,
            {
              keyframes: [
                { autoAlpha: 0.95, scale: 1.15, duration: 0.9, ease: "power2.out" },
                { autoAlpha: 0.5, scale: 1, duration: 1.3, ease: "power2.inOut" },
              ],
            },
            "logo"
          );
        }

        // 4. Meta rows + tagline last
        tl.to(
          fades,
          { autoAlpha: 1, y: 0, duration: 0.9, ease: "expo.out", stagger: 0.14 },
          UI_AT
        );
      };

      // contextSafe: tweens created after the async wait are still cleaned up on unmount
      const run = contextSafe ? contextSafe(play) : play;

      fit(); // size it before the first paint (everything is still hidden)
      window.addEventListener("resize", schedule);

      // Wait for the real font + the emblem image, so measurements are final and the
      // first frames don't drop while assets decode. Hard cap so it can never hang.
      const waits: Promise<unknown>[] = [];
      if (document.fonts?.ready) waits.push(document.fonts.ready);
      const emblem = word.querySelector("img");
      if (emblem && "decode" in emblem) waits.push(emblem.decode().catch(() => undefined));
      const cap = new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, FONT_WAIT_MAX);
      });

      Promise.race([Promise.all(waits), cap]).then(() => {
        if (cancelled) return;
        fit();
        requestAnimationFrame(() => {
          if (!cancelled) run();
        });
      });

      return () => {
        cancelled = true;
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
        window.removeEventListener("resize", schedule);
      };
    },
    { scope: sectionRef }
  );

  const stretch = { transform: `scaleX(${STRETCH})` };

  return (
    <section
      ref={sectionRef}
      className="hero-anim reference-hero relative min-h-[min(100svh,760px)] overflow-hidden px-4 pb-8 pt-24 sm:min-h-[760px] sm:px-12 sm:pb-12 sm:pt-32 lg:px-[7.5%]"
    >
      <style>{INTRO_CSS}</style>
      <noscript>
        <style>{`.hero-anim [data-glyph],.hero-anim [data-logo],.hero-anim [data-glow],.hero-anim [data-fade]{opacity:1!important}`}</style>
      </noscript>

      <div className="hero-grid absolute inset-0" />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-10 sm:gap-16">
        <div
          data-fade
          className="flex justify-between gap-4 border-b border-white/10 pb-4 pt-2 text-[8px] uppercase tracking-[.18em] text-white/45 sm:gap-0 sm:pb-6 sm:text-[10px] sm:tracking-[.3em]"
        >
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
                className="relative z-[1] inline-block will-change-transform"
                style={{ marginInline: ".05em" }}
              >
                <span className="inline-block origin-center" style={stretch}>
                  {letter}
                </span>
              </span>
            ))}

            <span
              data-glyph
              className="relative z-[1] inline-block text-violet-500 will-change-transform"
              style={{ marginInline: ".05em" }}
            >
              <span className="inline-block origin-center" style={stretch}>
                .
              </span>
            </span>

            {/* Emblem: sits BEHIND the letters (z-0 vs the glyphs' z-[1]), so it rises up
                from behind them. The outer span keeps the final position; the inner
                [data-logo] span is what GSAP animates. */}
            <span className="pointer-events-none absolute bottom-full left-1/2 z-0 -mb-[.02em] w-[max(.52em,3.75rem)] -translate-x-1/2 translate-y-[.2em]">
              <span
                data-glow
                aria-hidden="true"
                className="absolute -inset-[70%] rounded-full bg-violet-500/35 opacity-50 blur-3xl"
              />
              <span data-logo className="relative block will-change-transform">
                <Image
                  src="/images/mukti.png"
                  alt="MUKTI emblem"
                  width={360}
                  height={290}
                  priority
                  className="h-auto w-full object-contain drop-shadow-[0_0_24px_rgba(180,130,255,.45)]"
                />
              </span>
            </span>
          </h1>

          <div
            data-fade
            className="mt-7 flex flex-col items-start gap-6 sm:mt-10 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="max-w-md text-sm leading-7 text-[#b9a9c9] sm:text-base">
              A gathering of makers, hackers, and open-source believers. Build beyond the expected.
            </p>
          </div>
        </div>

        <div
          data-fade
          className="flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-4 text-center text-[8px] uppercase tracking-[.16em] text-white/50 sm:flex-nowrap sm:justify-between sm:gap-0 sm:pt-5 sm:text-[10px] sm:tracking-[.28em]"
        >
          <span>Code · Build · Compete</span>
          <span>22.01.2027 - 24.01.2027</span>
          <span>NIT Durgapur, India</span>
        </div>
      </div>

      <div className="hero-glow-primary pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>

      <div className="hero-glow-extra pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>

      <div className="hero-glow-extra pointer-events-none absolute left-1/2 top-[calc(32%+2rem)] -translate-x-1/2 -translate-y-1/2 transform-gpu overflow-hidden rounded-full blur-[100px]">
        <div className="relative -z-10 aspect-[1] h-[21rem] max-w-[21rem] animate-blob rounded-full bg-gradient-to-tr from-[#6a64f1] to-[#a855f7] opacity-30" />
      </div>
    </section>
  );
}
