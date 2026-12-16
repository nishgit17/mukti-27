"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ArrowUpRight, Facebook, Instagram, Linkedin } from "lucide-react";

const SITE = "https://nitdgplug.org";

const STATS = [
  { value: "2003", suffix: "", label: "Established" },
  { value: "FOSS", suffix: "", label: "Our cause" },
  { value: "DGP", suffix: "", label: "NIT Durgapur" },
];

const SOCIALS = [
  { href: "https://www.facebook.com/nitdgplug", label: "Facebook", Icon: Facebook },
  { href: "https://www.instagram.com/mukti.nitdlug/", label: "Instagram", Icon: Instagram },
  {
    href: "https://www.linkedin.com/company/lugnitdgp/mycompany/",
    label: "LinkedIn",
    Icon: Linkedin,
  },
];

const KEYFRAMES = `
@keyframes about-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .about-spin { animation: none !important; }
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

/* ───────────── Section ───────────── */

export default function AboutUs() {
  return (
    <section id="about" className="relative z-20 scroll-mt-28">
      <style>{KEYFRAMES}</style>

      <div className="mx-auto max-w-7xl px-5 pb-8 pt-16 sm:px-12 sm:pb-10 sm:pt-32 lg:px-20">
        {/* Header */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <Reveal>
              <p className="section-kicker">
                <span>07</span> About
              </p>
            </Reveal>
            <h2 className="section-title mt-5 text-[clamp(2.7rem,11vw,4.2rem)] sm:mt-6 sm:text-[clamp(3.5rem,11vw,10rem)]">
              <RiseText>About Us</RiseText>
            </h2>
          </div>

          <Reveal delay={200} className="hidden sm:block">
            <span className="mb-4 inline-flex rounded-full border border-neutral-300 px-4 py-2 font-mono text-[11px] uppercase tracking-[.3em] text-neutral-700">
              Since 2003
            </span>
          </Reveal>
        </div>

        {/* Body */}
        <div className="mt-10 grid items-center gap-8 sm:mt-14 sm:gap-12 lg:grid-cols-[1.1fr_.9fr] lg:gap-20">
          {/* Copy */}
          <div className="lg:pr-4">
            <Reveal>
              <p className="mb-6 text-[9px] uppercase tracking-[.45em] text-violet-600">
                NIT DGP / GLUG
              </p>
            </Reveal>

            <Reveal delay={80}>
              <p className="max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-neutral-950 sm:text-3xl">
                <span style={HIGHLIGHT}>GNU/Linux Users’ Group</span> of NIT Durgapur.
              </p>
            </Reveal>

            <Reveal delay={160}>
              <p className="mt-6 max-w-xl text-sm leading-7 text-neutral-600">
                The GNU/Linux Users’ Group of NIT Durgapur (NITDGP GLUG) is a community of GNU/Linux
                users and promoters of Free and Open Source Software. Established in 2003, we strive
                to spread awareness about FOSS and contribute to open source projects. We believe
                that software freedom is as essential as the civil liberty of freedom of speech.
              </p>
            </Reveal>

            <Reveal delay={240}>
              <div className="mt-8 grid max-w-xl grid-cols-3 divide-x divide-neutral-200 border-y border-neutral-200 sm:mt-10">
                {STATS.map((stat) => (
                  <div key={stat.label} className="min-w-0 px-2 py-5 first:pl-0 sm:px-6 sm:py-6">
                    <div className="text-2xl font-black tracking-tight text-neutral-950 sm:text-4xl">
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

            <Reveal delay={320} className="mt-10">
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={SITE}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-4 rounded-full bg-neutral-950 py-2 pl-7 pr-2 text-xs font-medium uppercase tracking-[.2em] !text-white transition-colors duration-300 hover:bg-violet-600"
                >
                  Visit our website
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-white text-neutral-950 transition-transform duration-300 group-hover:rotate-45">
                    <ArrowUpRight size={16} />
                  </span>
                </a>
                <span className="font-mono text-[11px] tracking-wider text-neutral-400">
                  nitdgplug.org
                </span>
              </div>
            </Reveal>
          </div>

          {/* Logo card */}
          <Reveal>
            <a
              href={SITE}
              target="_blank"
              rel="noreferrer"
              aria-label="Open the NIT Durgapur GLUG website"
              className="group relative block aspect-square w-full overflow-hidden rounded-[2rem] border border-neutral-200 bg-neutral-50"
            >
              <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

              <div
                aria-hidden="true"
                className="about-spin absolute inset-[5%] rounded-full border border-dashed border-neutral-300"
                style={{ animation: "about-spin 70s linear infinite" }}
              >
                <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
              </div>

              <div className="absolute inset-[28%] overflow-hidden rounded-full transition duration-700 group-hover:scale-[1.04]">
                <Image
                  src="/images/glug-logo.png"
                  alt="NIT Durgapur GLUG"
                  fill
                  sizes="(min-width: 1024px) 20vw, 50vw"
                  className="object-cover"
                />
              </div>

              <span className="absolute bottom-5 left-5 right-5 w-fit max-w-[calc(100%-2.5rem)] rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-violet-600 backdrop-blur">
                May the Source be with You !!
              </span>

              <span className="absolute right-5 top-5 grid h-12 w-12 scale-75 place-items-center rounded-full bg-neutral-950 text-white opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100">
                <ArrowUpRight size={18} />
              </span>
            </a>
          </Reveal>
        </div>

        {/* Footer */}
        <Reveal className="mt-24">
          <footer className="flex flex-col justify-between gap-8 border-t border-neutral-200 pt-10 sm:flex-row sm:items-end">
            <div>
              <p className="text-[9px] uppercase tracking-[.45em] text-violet-600">Follow along</p>
              <h3 className="mt-4 text-2xl font-semibold tracking-tight text-neutral-950 sm:text-3xl">
                Connect With Us
              </h3>
              <div className="mt-6 flex gap-3">
                {SOCIALS.map(({ href, label, Icon }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid h-11 w-11 place-items-center rounded-full border border-neutral-300 text-neutral-700 transition-colors duration-300 hover:border-neutral-950 hover:bg-neutral-950 hover:text-white"
                  >
                    <Icon size={17} />
                  </a>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 sm:justify-end">
              <Image
                src="/images/nit-dgp-logo.png"
                alt="National Institute of Technology Durgapur"
                width={48}
                height={50}
                className="h-12 w-12 shrink-0 object-contain brightness-0 saturate-100 opacity-85"
              />
              <p className="font-mono text-[10px] uppercase leading-6 tracking-[.25em] text-neutral-500 sm:text-right">
                MUKTI 2027
                <br />
                  <span>22.01.2027 - 24.01.2027</span>
                <br />
                NIT DURGAPUR, INDIA
              </p>
            </div>
          </footer>

          <p className="mt-10 border-t border-neutral-200 pt-5 text-center text-[10px] tracking-wider text-neutral-400">
            ©2026 GNU/Linux Users’ Group. All rights reserved.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
