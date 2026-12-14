"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import ShowdownTransition from "@/components/showdown/ShowdownTransition";

const SITE = "/showdown";

// Registration fee in INR, charged per team. It must match the Showdownn page and the Razorpay checkout.
const FEE = 1000;
const TEAM_SIZE = 4;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const FEE_LABEL = inr(FEE);
const FEE_UNIT = "Per team";
const TEAM_NOTE = `Team size: ${TEAM_SIZE} members`;

const STATS = [
  { value: "12", suffix: "H", label: "Offline sprint" },
  { value: "02", suffix: "", label: "Domains" },
  { value: "06", suffix: "", label: "Problem statements" },
];

const KEYFRAMES = `
@keyframes showdown-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .showdown-spin { animation: none !important; }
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

const OUTLINE: CSSProperties = {
  color: "transparent",
  WebkitTextStroke: "1.5px rgba(255,255,255,.85)",
};

/* ───────────── Reveal on scroll (no animation library) ───────────── */

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return undefined;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px", threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return [ref, seen] as const;
}

type RevealProps = {
  children: ReactNode;
  delay?: number;
  className?: string;
};

function Reveal({ children, delay = 0, className = "" }: RevealProps) {
  const [ref, seen] = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={{ transitionDelay: seen ? `${delay}ms` : "0ms" }}
      className={`transition duration-700 ease-out motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none ${
        seen ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
      } ${className}`}
    >
      {children}
    </div>
  );
}

// The text rises out of a mask. The OUTER element is the one observed,
// because an observed element hidden by its own overflow clip would never intersect.
function RiseText({ children }: { children: ReactNode }) {
  const [ref, seen] = useReveal<HTMLSpanElement>();
  return (
    <span ref={ref} className="block overflow-hidden pb-[.1em]">
      <span
        className={`inline-block transition-transform duration-1000 ease-out motion-reduce:translate-y-0 motion-reduce:transition-none ${
          seen ? "translate-y-0" : "translate-y-[110%]"
        }`}
      >
        {children}
      </span>
    </span>
  );
}

/* ───────────── Section ───────────── */

export default function Showdown() {
  return (
    <section id="showdown" className="showdown-feature relative z-20 scroll-mt-0">
      <style>{KEYFRAMES}</style>
      <ShowdownTransition />

      <div className="showdown-feature-content mx-auto max-w-7xl scroll-mt-28 px-5 py-16 sm:px-12 sm:py-32 lg:px-20">
        {/* Header */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <Reveal>
              <p className="section-kicker">
                <span>03</span> Featured event
              </p>
            </Reveal>
            <h2 className="section-title mt-5 text-[clamp(2.7rem,11vw,4.2rem)] sm:mt-6 sm:text-[clamp(3.5rem,11vw,10rem)]">
              <RiseText>Showdownn</RiseText>
            </h2>
          </div>

          <Reveal delay={200} className="hidden sm:block">
            <span className="mb-4 inline-flex rounded-full border border-neutral-300 px-4 py-2 font-mono text-[11px] uppercase tracking-[.3em] text-neutral-700">
              Edition 2.0
            </span>
          </Reveal>
        </div>

        {/* Body */}
        <div className="mt-10 grid items-center gap-8 sm:mt-14 sm:gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-20">
          {/* Logo card */}
          <Reveal>
            <a
              href={SITE}
              aria-label="Open the Showdownn page"
              className="showdown-image group relative block aspect-square w-full overflow-hidden rounded-[2rem] border border-neutral-200 bg-neutral-50"
            >
              <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

              <div
                aria-hidden="true"
                className="showdown-spin absolute inset-[5%] rounded-full border border-dashed border-neutral-300"
                style={{ animation: "showdown-spin 70s linear infinite" }}
              >
                <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
              </div>

              <Image
                src="/images/showdown-logo-bgrem.png"
                alt="Showdown hackathon"
                width={700}
                height={700}
                sizes="(min-width: 1024px) 55vw, 100vw"
                className="showdown-logo-negative relative aspect-square w-full object-contain p-[10%] transition duration-700 group-hover:scale-[1.03]"
              />

              <span className="absolute bottom-5 left-5 rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-neutral-700 backdrop-blur">
                12H / Offline / 2 domains
              </span>

              <span className="absolute right-5 top-5 grid h-12 w-12 scale-75 place-items-center rounded-full bg-neutral-950 text-white opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100">
                <ArrowUpRight size={18} />
              </span>
            </a>
          </Reveal>

          {/* Copy */}
          <div className="showdown-copy lg:pl-4">
            <Reveal>
              <p className="showdown-copy-kicker mb-6 text-[9px] uppercase tracking-[.45em]">
                NIT DGP / Hackathon
              </p>
            </Reveal>

            <Reveal delay={80}>
              <p className="max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-neutral-950 sm:text-3xl">
                Showdownn is NIT Durgapur’s only-premier hackathon, uniting bright minds to tackle
                real-world challenges in <span style={HIGHLIGHT}>Fintech and Logistics</span>.
              </p>
            </Reveal>

            <Reveal delay={160}>
              <p className="showdown-copy-description mt-6 max-w-lg text-sm leading-7">
                Compete with top-talented individuals, innovate with purpose, and showcase your
                skills in an intense 12-hour offline hackathon. With two domains and six problem
                statements, this hackathon is designed to push boundaries. Join us to code, create,
                and conquer!
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-10 grid grid-cols-3 divide-x divide-neutral-200 border-y border-neutral-200">
                {STATS.map((stat) => (
                  <div key={stat.label} className="px-4 py-6 first:pl-0 sm:px-6">
                    <div className="text-4xl font-black tracking-tight text-neutral-950 sm:text-5xl">
                      {stat.value}
                      <span className="text-violet-600">{stat.suffix}</span>
                    </div>
                    <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>

            {/* Registration fee (kept small but clearly visible) */}
            <Reveal delay={280} className="mt-6">
              <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
                  {FEE_LABEL}
                </span>
                <span className="text-[10px] uppercase tracking-[.22em] text-neutral-500">
                  INR · {FEE_UNIT} · Registration fee · Inclusive of all taxes
                </span>
              </p>
              <p className="mt-1.5 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                {TEAM_NOTE}
              </p>
            </Reveal>

            <Reveal delay={320} className="mt-8">
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={SITE}
                  className="group inline-flex items-center gap-4 rounded-full bg-neutral-950 py-2 pl-7 pr-2 text-xs font-medium uppercase tracking-[.2em] text-white transition-colors duration-300 hover:bg-violet-600"
                >
                  Explore Showdownn
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950 transition-transform duration-300 group-hover:rotate-45">
                    <ArrowUpRight size={16} />
                  </span>
                </a>
                <span className="font-mono text-[11px] tracking-wider text-neutral-400">
                  /showdown
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>

    </section>
  );
}