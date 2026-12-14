"use client";

import Link from "next/link";
import { useRef } from "react";
import type { CSSProperties } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import MerchImageZoom from "@/components/merch/MerchImageZoom";

const shirtViews = [
  {
    side: "Front",
    src: "/images/merch-front.png",
    alt: "Front of the black MUKTI 2027 T-shirt, with a small chest emblem and sleeve details",
    detail: "Quiet mark. Violet details.",
    index: "01",
  },
  {
    side: "Back",
    src: "/images/merch-back.png",
    alt: "Back of the black MUKTI T-shirt, with a large MUKTI graphic and creator slogan",
    detail: "Make noise. Build things.",
    index: "02",
  },
];

const KEYFRAMES = `
@keyframes merch-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .merch-spin { animation: none !important; }
}
`;

const DOT_GRID: CSSProperties = {
  backgroundImage:
    "radial-gradient(circle at 70% 25%, rgba(167,139,250,.18), transparent 55%), radial-gradient(rgba(0,0,0,.09) 1px, transparent 1px)",
  backgroundSize: "100% 100%, 22px 22px",
};

const HIGHLIGHT: CSSProperties = {
  backgroundImage: "linear-gradient(transparent 62%, rgba(167,139,250,.38) 62%)",
};

const pad = (n: number) => String(n).padStart(2, "0");

// Set your real price in INR here. It must match /merch/buy and the Razorpay checkout.
const PRICE = 350;
const PRICE_LABEL = `₹${PRICE.toLocaleString("en-IN")}`;

export default function MerchShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  // Pinned horizontal rail: the 200%-wide rail slides left by half its width.
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-50%"]);

  return (
    <section
      ref={sectionRef}
      id="merch"
      aria-label="MUKTI merchandise"
      className="merch-scroll-section relative h-[200svh] scroll-mt-0 border-y border-neutral-200 sm:h-[200vh]"
    >
      <style>{KEYFRAMES}</style>

      <div className="merch-scroll-sticky sticky top-0 h-[100svh] overflow-hidden sm:h-screen">
        <motion.div className="merch-scroll-rail flex h-full w-[200%]" style={{ x }}>
          {shirtViews.map((shirt) => (
            <article
              key={shirt.side}
              className="merch-scroll-panel relative flex h-full w-1/2 shrink-0 items-center"
            >
              <div className="relative mx-auto grid w-full max-w-7xl items-center gap-5 px-5 pb-28 pt-24 sm:gap-8 sm:px-12 sm:pb-24 sm:pt-28 lg:grid-cols-[.9fr_1.1fr] lg:gap-20 lg:px-20">
                {/* Copy */}
                <div className="relative z-10">
                  <p className="section-kicker">
                    <span>08</span> MUKTI / Merch
                  </p>

                  <h2 className="section-title mt-4 text-[clamp(2.6rem,11vw,4rem)] sm:mt-6 sm:text-[clamp(3rem,7.5vw,6.5rem)]">
                    Wear the <span style={HIGHLIGHT}>signal.</span>
                  </h2>

                  <p className="mt-3 max-w-lg text-xs leading-6 text-neutral-600 sm:mt-6 sm:text-sm sm:leading-7">
                    The MUKTI 2027 tee, shown front and back. Silver marks meet the violet Showdown
                    artwork.
                  </p>

                  {/* Price (kept small but clearly visible) */}
                  <p className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 sm:mt-5">
                    <span className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
                      {PRICE_LABEL}
                    </span>
                    <span className="text-[10px] uppercase tracking-[.22em] text-neutral-500">
                      INR · Inclusive of all taxes · Per T-shirt
                    </span>
                  </p>

                  <div className="mt-6 flex items-center gap-3 text-[10px] uppercase tracking-[.32em] text-neutral-500">
                    <span className="h-px w-9 bg-violet-500/60" />
                    Code · Bleed · Repeat
                    <span className="h-px w-9 bg-violet-500/60" />
                  </div>

                  <div className="mt-8 hidden max-w-lg grid-cols-3 divide-x divide-neutral-200 border-y border-neutral-200 md:grid">
                    <div className="py-5 pr-4">
                      <div className="text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl">
                        {shirt.index}
                        <span className="text-violet-600">/{pad(shirtViews.length)}</span>
                      </div>
                      <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                        {shirt.side} view
                      </div>
                    </div>
                    <div className="px-4 py-5 sm:px-6">
                      <div className="text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl">
                        Black
                      </div>
                      <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                        Tee
                      </div>
                    </div>
                    <div className="px-4 py-5 sm:px-6">
                      <div className="text-3xl font-black tracking-tight text-neutral-950 sm:text-4xl">
                        2027
                      </div>
                      <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                        Edition
                      </div>
                    </div>
                  </div>
                </div>

                {/* Shirt card */}
                <div className="relative z-10 mx-auto w-full">
                  <div className="relative mx-auto aspect-square h-[min(34svh,15rem)] overflow-hidden rounded-[1.5rem] border border-neutral-200 bg-neutral-50 sm:h-[min(36vh,20rem)] sm:rounded-[2rem] md:h-[min(52vh,30rem)] lg:h-[min(62vh,38rem)]">
                    <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

                    <div
                      aria-hidden="true"
                      className="merch-spin absolute inset-[5%] rounded-full border border-dashed border-neutral-300"
                      style={{ animation: "merch-spin 70s linear infinite" }}
                    >
                      <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
                    </div>

                    <div className="absolute inset-[10%]">
                      <MerchImageZoom
                        src={shirt.src}
                        alt={shirt.alt}
                        triggerClassName="absolute inset-0"
                        imageClassName="object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,.18)]"
                      />
                    </div>

                    <span className="absolute bottom-5 left-5 rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-neutral-700 backdrop-blur">
                      {shirt.side} / {shirt.detail.replace(/\.$/, "")}
                    </span>

                    <span className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-full bg-neutral-950 font-mono text-xs text-white">
                      {shirt.index}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </motion.div>

        {/* Scroll progress + Buy merch CTA (stays put while the rail moves) */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-20 flex flex-col items-center justify-center gap-3 px-6 sm:bottom-7 sm:flex-row sm:gap-6">
          <div className="flex items-center gap-4">
            <span className="text-[9px] uppercase tracking-[.35em] text-neutral-400">
              Scroll to explore <span className="ml-2 text-violet-600">↓</span>
            </span>
            <span className="relative h-px w-24 bg-neutral-200 sm:w-40">
              <motion.span
                className="absolute inset-0 origin-left bg-violet-500"
                style={{ scaleX: scrollYProgress }}
              />
            </span>
            <span className="font-mono text-[10px] tracking-wider text-neutral-400">
              {pad(shirtViews.length)}
            </span>
          </div>
          <Link
            href="/merch/buy"
            className="pointer-events-auto group inline-flex items-center gap-3 rounded-full bg-neutral-950 py-1.5 pl-5 pr-1.5 text-[11px] font-medium uppercase tracking-[.2em] text-white shadow-lg transition-colors duration-300 hover:bg-violet-600"
          >
            Buy merch now
            <span className="text-white/60">·</span>
            <span className="tracking-[.12em]">{PRICE_LABEL}</span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-neutral-950 transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight size={14} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}