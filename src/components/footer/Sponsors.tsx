"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { currentSponsors, type Sponsor } from "@/lib/sponsors";

const pastSponsors: Sponsor[] = [
  {
    name: "GeeksforGeeks",
    logo: "/gfg-logo.svg",
    description: "Coding tutorials, interview prep, and tech resources.",
    website: "https://www.geeksforgeeks.org/",
  },
  {
    name: "Unstop",
    logo: "/unstop-logo.svg",
    description: "Opportunities, competitions, and challenges for students & professionals.",
    website: "https://unstop.com/",
  },
];

const KEYFRAMES = `
@keyframes sponsor-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .sponsor-spin { animation: none !important; }
}
`;

const DOT_GRID: CSSProperties = {
  backgroundImage:
    "radial-gradient(circle at 70% 25%, rgba(167,139,250,.18), transparent 55%), radial-gradient(rgba(0,0,0,.09) 1px, transparent 1px)",
  backgroundSize: "100% 100%, 22px 22px",
};

const pad = (n: number) => String(n).padStart(2, "0");

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/* ───────────── Reveal on scroll (same helpers as the other sections) ───────────── */
/* TIP: move useReveal / Reveal / RiseText into a shared file and import them
   everywhere instead of copying them. */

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

type RevealProps = { children: ReactNode; delay?: number; className?: string };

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

/* ───────────── Sponsor card ───────────── */

function SponsorCard({ sponsor, index }: { sponsor: Sponsor; index: number }) {
  const num = pad(index + 1);

  return (
    <article>
      {/* Logo card (links to the sponsor, like the Showdown card) */}
      <Reveal delay={index * 100}>
        <a
          href={sponsor.website}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit ${sponsor.name} website`}
          className={`group relative block aspect-[4/3] w-full overflow-hidden rounded-[2rem] border border-neutral-200 ${
            sponsor.darkBackground ? "bg-neutral-900" : "bg-neutral-50"
          }`}
        >
          <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

          <div
            aria-hidden="true"
            className="sponsor-spin absolute inset-y-[5%] left-1/2 aspect-square -translate-x-1/2 rounded-full border border-dashed border-neutral-300"
            style={{ animation: "sponsor-spin 70s linear infinite" }}
          >
            <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
          </div>

          <div className="absolute inset-[20%] transition duration-700 group-hover:scale-[1.04]">
            <Image
              src={sponsor.logo}
              alt={`${sponsor.name} logo`}
              fill
              sizes="(min-width: 768px) 30vw, 70vw"
              className="object-contain"
            />
          </div>

          <span className="absolute bottom-5 left-5 rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-neutral-700 backdrop-blur">
            Sponsor / {num}
          </span>

          <span className="absolute right-5 top-5 grid h-12 w-12 scale-75 place-items-center rounded-full bg-neutral-950 text-white opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100">
            <ArrowUpRight size={18} />
          </span>
        </a>
      </Reveal>

      {/* Copy */}
      <div className="mt-8 px-1">
        <Reveal delay={index * 100 + 80}>
          <p className="mb-4 text-[9px] uppercase tracking-[.45em] text-violet-600">
            NIT DGP / Sponsor {num}
          </p>
          <h3 className="text-3xl font-semibold leading-[1.15] tracking-tight text-neutral-950 sm:text-4xl">
            {sponsor.name}
          </h3>
        </Reveal>

        <Reveal delay={index * 100 + 160}>
          <p className="mt-4 max-w-md text-sm leading-7 text-neutral-600">{sponsor.description}</p>
        </Reveal>

        <Reveal delay={index * 100 + 240} className="mt-8">
          <div className="flex flex-wrap items-center gap-5 border-t border-neutral-200 pt-6">
            <a
              href={sponsor.website}
              target="_blank"
              rel="noopener noreferrer"
              className="group/btn inline-flex items-center gap-4 rounded-full bg-neutral-950 py-2 pl-7 pr-2 text-xs font-medium uppercase tracking-[.2em] text-white transition-colors duration-300 hover:bg-violet-600"
            >
              Visit website
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950 transition-transform duration-300 group-hover/btn:rotate-45">
                <ArrowUpRight size={16} />
              </span>
            </a>
            <span className="font-mono text-[11px] tracking-wider text-neutral-400">
              {hostOf(sponsor.website)}
            </span>
          </div>
        </Reveal>
      </div>
    </article>
  );
}

/* ───────────── Section ───────────── */

export default function Sponsors() {
  return (
    <section id="sponsors" className="relative z-20 scroll-mt-28">
      <style>{KEYFRAMES}</style>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-12 sm:py-32 lg:px-20">
        <Reveal>
          <p className="section-kicker">
            <span>06</span> Allies
          </p>
        </Reveal>
        <h2 className="section-title mt-5 text-[clamp(2.7rem,11vw,4.2rem)] sm:mt-6 sm:text-[clamp(3.5rem,11vw,10rem)]">
          <RiseText>Our Sponsors</RiseText>
        </h2>
        <div className="mt-10 grid gap-7 sm:mt-14 sm:gap-10 md:grid-cols-2 lg:gap-16">
          {currentSponsors.map((sponsor, i) => (
            <SponsorCard key={sponsor.name} sponsor={sponsor} index={i} />
          ))}
        </div>

        <div className="mt-16 border-t border-neutral-200 pt-8 sm:mt-24 sm:pt-12">
          <h2 className="text-3xl font-semibold tracking-tight text-neutral-700 sm:text-5xl">
            <RiseText>Our Past Sponsors</RiseText>
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {pastSponsors.map((sponsor, i) => (
              <Reveal key={sponsor.name} delay={i * 100}>
                <a
                  href={sponsor.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full items-center gap-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 transition-colors hover:border-violet-400 sm:gap-6 sm:p-6"
                >
                  <Image src={sponsor.logo} alt="" width={80} height={56} className="h-12 w-14 shrink-0 object-contain sm:h-14 sm:w-20" />
                  <div>
                    <h3 className="font-semibold tracking-tight text-neutral-800 sm:text-xl">{sponsor.name}</h3>
                    <p className="mt-1 text-sm leading-5 text-neutral-600">{sponsor.description}</p>
                  </div>
                  <ArrowUpRight size={18} className="ml-auto shrink-0 text-neutral-500 group-hover:text-violet-600" />
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
