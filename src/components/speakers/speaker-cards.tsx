"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Linkedin, Twitter } from "lucide-react";

type Speaker = {
  name: string;
  image: string;
  bio: string;
  linkedin: string;
  twitter: string;
};

const speakers: Speaker[] = [
  {
    name: "Ali Solanki",
    image: "/images/ali.png",
    bio: "MetaRizz Technologies Founder | Blockchain developer skilled in building decentralized applications and smart contracts using Solidity on Ethereum and other Web3 platforms.",
    linkedin: "https://www.linkedin.com/in/alisolanki/",
    twitter: "https://x.com/alisolankii",
  },
  {
    name: "Riti Kumari",
    image: "/images/riti.png",
    bio: "SDE-III @ Walmart Global Tech | Educator, YouTuber, and Public Speaker sharing insights on tech, growth, and innovation.",
    linkedin: "https://www.linkedin.com/in/riti2409/",
    twitter: "/",
  },
];

const KEYFRAMES = `
@keyframes speaker-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .speaker-spin { animation: none !important; }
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

/* ───────────── Reveal on scroll (same helpers as Showdown) ───────────── */
/* TIP: move useReveal / Reveal / RiseText into a shared file, e.g.
   "@/components/ui/reveal", and import them in both sections. */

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

/* ───────────── Single speaker row ───────────── */

function SpeakerRow({
  speaker,
  index,
  total,
}: {
  speaker: Speaker;
  index: number;
  total: number;
}) {
  const reversed = index % 2 === 1;
  const num = String(index + 1).padStart(2, "0");
  const [role, ...rest] = speaker.bio.split(" | ");
  const description = rest.join(" | ");
  const hasTwitter = speaker.twitter !== "/";

  return (
    <article
      className={`grid items-center gap-12 lg:gap-20 ${
        reversed ? "lg:grid-cols-[.9fr_1.1fr]" : "lg:grid-cols-[1.1fr_.9fr]"
      }`}
    >
      {/* Portrait card */}
      <Reveal className={reversed ? "lg:order-2" : ""}>
        <div className="group relative aspect-square w-full overflow-hidden rounded-[2rem] border border-neutral-200 bg-neutral-50">
          <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

          <div
            aria-hidden="true"
            className="speaker-spin absolute inset-[5%] rounded-full border border-dashed border-neutral-300"
            style={{ animation: "speaker-spin 70s linear infinite" }}
          >
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
          </div>

          <div className="absolute inset-[10%] overflow-hidden rounded-full border border-neutral-200 bg-white/60">
            <Image
              src={speaker.image}
              alt={speaker.name}
              fill
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="object-cover object-top transition duration-700 group-hover:scale-[1.04]"
            />
          </div>

          <span className="absolute bottom-5 left-5 rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-neutral-700 backdrop-blur">
            Speaker / {num} of {String(total).padStart(2, "0")}
          </span>

          <span className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-full bg-neutral-950 font-mono text-xs text-white">
            {num}
          </span>
        </div>
      </Reveal>

      {/* Copy */}
      <div className={`lg:pl-4 ${reversed ? "lg:order-1 lg:pl-0 lg:pr-4" : ""}`}>
        <Reveal>
          <p className="mb-6 text-[9px] uppercase tracking-[.45em] text-violet-600">
            Speaker / {num}
          </p>
        </Reveal>

        <Reveal delay={80}>
          <h3 className="max-w-xl text-4xl font-semibold leading-[1.1] tracking-tight text-neutral-950 sm:text-5xl">
            {speaker.name}
          </h3>
          <p className="mt-4 max-w-xl text-xl font-semibold leading-[1.3] tracking-tight text-neutral-950 sm:text-2xl">
            <span style={HIGHLIGHT}>{role}</span>
          </p>
        </Reveal>

        {description && (
          <Reveal delay={160}>
            <p className="mt-6 max-w-lg text-sm leading-7 text-neutral-600">{description}</p>
          </Reveal>
        )}

        <Reveal delay={240}>
          <div className="mt-10 grid grid-cols-2 divide-x divide-neutral-200 border-y border-neutral-200">
            <div className="py-6 pr-6">
              <div className="text-4xl font-black tracking-tight text-neutral-950 sm:text-5xl">
                {num}
                <span className="text-violet-600">.</span>
              </div>
              <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                Featured speaker
              </div>
            </div>
            <div className="flex flex-col justify-center px-6 py-6">
              <div className="flex gap-3">
                <a
                  href={speaker.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${speaker.name} LinkedIn`}
                  className="grid h-11 w-11 place-items-center rounded-full border border-neutral-300 text-neutral-700 transition-colors duration-300 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                >
                  <Linkedin size={16} />
                </a>
                {hasTwitter && (
                  <a
                    href={speaker.twitter}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`${speaker.name} X`}
                    className="grid h-11 w-11 place-items-center rounded-full border border-neutral-300 text-neutral-700 transition-colors duration-300 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                  >
                    <Twitter size={16} />
                  </a>
                )}
              </div>
              <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                Connect
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={320} className="mt-10">
          <a
            href={speaker.linkedin}
            target="_blank"
            rel="noreferrer"
            className="group/btn inline-flex items-center gap-4 rounded-full bg-neutral-950 py-2 pl-7 pr-2 text-xs font-medium uppercase tracking-[.2em] text-white transition-colors duration-300 hover:bg-violet-600"
          >
            View profile
            <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950 transition-transform duration-300 group-hover/btn:rotate-45">
              <ArrowUpRight size={16} />
            </span>
          </a>
        </Reveal>
      </div>
    </article>
  );
}

/* ───────────── Section ───────────── */

export function SpeakerCards() {
  return (
    <section id="speakers" className="relative z-20 scroll-mt-28">
      <style>{KEYFRAMES}</style>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-12 sm:py-32 lg:px-20">
        {/* Header */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <Reveal>
              <p className="section-kicker">
                <span>04</span> Voices
              </p>
            </Reveal>
            <h2 className="section-title mt-5 text-[clamp(2.7rem,11vw,4.2rem)] sm:mt-6 sm:text-[clamp(3.5rem,11vw,10rem)]">
              <RiseText>Our Speakers</RiseText>
            </h2>
          </div>

          <Reveal delay={200} className="hidden sm:block">
            <span className="mb-4 inline-flex rounded-full border border-neutral-300 px-4 py-2 font-mono text-[11px] uppercase tracking-[.3em] text-neutral-700">
              {String(speakers.length).padStart(2, "0")} Speakers
            </span>
          </Reveal>
        </div>

        {/* Rows */}
        <div className="mt-10 space-y-16 sm:mt-14 sm:space-y-24 lg:space-y-32">
          {speakers.map((speaker, i) => (
            <SpeakerRow key={speaker.name} speaker={speaker} index={i} total={speakers.length} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default SpeakerCards;
