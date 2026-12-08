"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

type Item = { title: string; time: string; description: string };
type Day = { label: string; headline: string; highlight: string; items: Item[] };

// Archived MUKTI 2.0 schedule and layout. Keep this format intact; update DAYS
// and set this flag to true when the official MUKTI '27 schedule is released.
const SHOW_MUKTI_27_SCHEDULE = false;

const DAYS: Day[] = [
  {
    label: "Day 01",
    headline: "Kick off with the opening ceremony and a",
    highlight: "FOSS talk on Web3",
    items: [
      {
        title: "Opening Ceremony",
        time: "06:00 PM - 06:30 PM",
        description: "MUKTI 2.0 Opening Ceremony + Opening Speech by Convenor",
      },
      {
        title: "FOSS Talk",
        time: "06:30 PM - 07:30 PM",
        description:
          "Unlocking the Future with Ali Solanki on Open Source, Modern Blockchain, and the Path Ahead!",
      },
      {
        title: "Podcast Session",
        time: "07:30 PM - 08:00 PM",
        description: "QnA + Podcast with Ali Solanki",
      },
    ],
  },
  {
    label: "Day 02",
    headline: "The main event, a full",
    highlight: "12-hour offline hackathon",
    items: [
      {
        title: "Hackathon Briefings",
        time: "08:00 AM - 08:30 AM",
        description: "Reporting at the Hackathon Venue by Teams + Hackathon Briefings",
      },
      {
        title: "Hackathon Begins",
        time: "08:30 AM",
        description:
          "The hackathon kicks off with participants diving into innovative problem-solving and creative project development. Let the brainstorming begin!",
      },
      {
        title: "Lunch",
        time: "12:30 PM",
        description:
          "Take a break and refuel with a delicious lunch. Enjoy some time to relax and recharge for the next sessions!",
      },
      {
        title: "Hackathon Ends",
        time: "08:30 PM",
        description:
          "The hackathon concludes as participants wrap up their projects and prepare for presentations",
      },
    ],
  },
  {
    label: "Day 03",
    headline: "Talks, performances,",
    highlight: "results and the closing",
    items: [
      {
        title: "Thanksgiving",
        time: "09:00 AM - 09:30 AM",
        description: "Thanksgiving to all the Teams for participating in Showdownn at MUKTI 2.0",
      },
      {
        title: "Director/Faculty Advisor speech",
        time: "09:30 AM - 10:30 AM",
        description:
          "The Director/Faculty Advisor shares insights and words of encouragement to inspire participants.",
      },
      {
        title: "FOSS Talk",
        time: "10:30 AM - 11:30 AM",
        description:
          "Shaping the Future with Riti Kumari on Career Opportunities for Engineers and the Transformative Impact of AI!",
      },
      {
        title: "Podcast Session",
        time: "11:30 AM - 12:00 PM",
        description: "QnA + Podcast with Riti Kumari",
      },
      {
        title: "MuC Performance",
        time: "12:00 PM - 12:30 PM",
        description:
          "Enjoy a live performance by MuC, the music club of NIT Durgapur, showcasing talented artists and vibrant melodies.",
      },
      {
        title: "Results & Prize Distribution",
        time: "12:30 PM - 01:30 PM",
        description: "Results Announcement with Prize Distribution",
      },
      {
        title: "MUKTI 2.0 Closing Address",
        time: "01:00 PM - 01:30 PM",
        description: "Closing of MUKTI 2.0 by President/Convenor",
      },
    ],
  },
];

const KEYFRAMES = `
@keyframes timeline-spin { to { transform: rotate(360deg); } }
@keyframes timeline-pop {
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
}
@media (prefers-reduced-motion: reduce) {
  .timeline-spin, .timeline-pop { animation: none !important; }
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

// "06:00 PM" -> { value: "06:00", suffix: "PM" }
function splitTime(t: string) {
  const m = t.trim().match(/^(\d{1,2}:\d{2})\s*(AM|PM)$/i);
  return m ? { value: m[1], suffix: m[2].toUpperCase() } : { value: t, suffix: "" };
}

/* ───────────── Reveal on scroll (same helpers as Showdown) ───────────── */
/* TIP: move useReveal / Reveal / RiseText into a shared file and import them
   in the Showdown, Speakers and Timeline sections. */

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

export default function Timeline() {
  const [activeDay, setActiveDay] = useState(0);
  const day = DAYS[activeDay];
  const dayNo = pad(activeDay + 1);

  const first = day.items[0];
  const last = day.items[day.items.length - 1];
  const start = splitTime(first.time.split(" - ")[0]);
  const end = splitTime(last.time.split(" - ").pop() ?? last.time);

  const stats = [
    { value: pad(day.items.length), suffix: "", label: "Sessions" },
    { value: start.value, suffix: start.suffix, label: "Starts" },
    { value: end.value, suffix: end.suffix, label: "Ends" },
  ];

  return (
    <section id="schedule" className="timeline relative z-20 scroll-mt-28">
      <style>{KEYFRAMES}</style>

      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-12 sm:py-32 lg:px-20">
        {/* Header */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <Reveal>
              <p className="section-kicker">
                <span>05</span> Timeline
              </p>
            </Reveal>
            <h2 className="section-title mt-5 text-[clamp(2.7rem,11vw,4.2rem)] sm:mt-6 sm:text-[clamp(3.5rem,11vw,10rem)]">
              <RiseText>MUKTI Schedule</RiseText>
            </h2>
          </div>

          <Reveal delay={200} className="hidden sm:block">
            <span className="mb-4 inline-flex rounded-full border border-neutral-300 px-4 py-2 font-mono text-[11px] uppercase tracking-[.3em] text-neutral-700">
              {SHOW_MUKTI_27_SCHEDULE ? `${pad(DAYS.length)} Days` : "MUKTI ’27"}
            </span>
          </Reveal>
        </div>

        {SHOW_MUKTI_27_SCHEDULE ? (
          <>
        {/* Day tabs */}
        <Reveal delay={100} className="mt-12">
          <div
            role="tablist"
            aria-label="Select day"
            className="inline-flex gap-1 rounded-full border border-neutral-200 bg-neutral-50 p-1.5"
          >
            {DAYS.map((d, i) => (
              <button
                key={d.label}
                type="button"
                role="tab"
                aria-selected={activeDay === i}
                onClick={() => setActiveDay(i)}
                className={`rounded-full px-5 py-2.5 text-[11px] font-medium uppercase tracking-[.22em] transition-colors duration-300 sm:px-7 ${
                  activeDay === i
                    ? "bg-neutral-950 text-white"
                    : "text-neutral-500 hover:bg-white hover:text-violet-600"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </Reveal>

        {/* Body */}
        <div className="mt-14 grid items-start gap-12 lg:grid-cols-[.9fr_1.1fr] lg:gap-20">
          {/* Day card (sticky while the list scrolls) */}
          <Reveal className="lg:sticky lg:top-28">
            <div className="relative aspect-square w-full overflow-hidden rounded-[2rem] border border-neutral-200 bg-neutral-50">
              <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />

              <div
                aria-hidden="true"
                className="timeline-spin absolute inset-[5%] rounded-full border border-dashed border-neutral-300"
                style={{ animation: "timeline-spin 70s linear infinite" }}
              >
                <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
              </div>

              <div
                key={activeDay}
                className="timeline-pop absolute inset-0 flex flex-col items-center justify-center text-center"
                style={{ animation: "timeline-pop .6s ease-out both" }}
              >
                <span className="text-[10px] uppercase tracking-[.45em] text-violet-600">Day</span>
                <span className="text-[clamp(5rem,22vw,9rem)] font-black leading-[.9] tracking-tight text-neutral-950 sm:text-[clamp(7rem,22vw,15rem)]">
                  {dayNo}
                </span>
                <span className="mt-4 font-mono text-[11px] uppercase tracking-[.3em] text-neutral-500">
                  MUKTI 2.0
                </span>
              </div>

              <span className="absolute bottom-5 left-5 rounded-full border border-neutral-200 bg-white/85 px-4 py-2 text-[9px] uppercase tracking-[.3em] text-neutral-700 backdrop-blur">
                Day {dayNo} / {pad(DAYS.length)}
              </span>

              <span className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-full bg-neutral-950 font-mono text-xs text-white">
                {pad(day.items.length)}
              </span>
            </div>
          </Reveal>

          {/* Copy + schedule list. key remounts it so the reveals replay on each tab. */}
          <div key={activeDay} className="lg:pl-4">
            <Reveal>
              <p className="mb-6 text-[9px] uppercase tracking-[.45em] text-violet-600">
                NIT DGP / Day {dayNo}
              </p>
            </Reveal>

            <Reveal delay={80}>
              <p className="max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-neutral-950 sm:text-3xl">
                {day.headline} <span style={HIGHLIGHT}>{day.highlight}</span>.
              </p>
            </Reveal>

            <Reveal delay={160}>
              <div className="mt-8 grid grid-cols-3 divide-x divide-neutral-200 border-y border-neutral-200 sm:mt-10">
                {stats.map((stat) => (
                  <div key={stat.label} className="min-w-0 px-2 py-5 first:pl-0 sm:px-6 sm:py-6">
                    <div className="text-[clamp(1.1rem,5vw,2rem)] font-black tracking-tight text-neutral-950 sm:text-4xl">
                      {stat.value}
                      <span className="ml-0.5 text-sm text-violet-600 sm:ml-1 sm:text-2xl">{stat.suffix}</span>
                    </div>
                    <div className="mt-2 text-[10px] uppercase tracking-[.22em] text-neutral-500">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </Reveal>

            <ol className="relative mt-12 border-l border-neutral-200">
              {day.items.map((item, i) => (
                <li key={`${item.title}-${i}`} className="relative pb-10 pl-8 last:pb-0 sm:pl-10">
                  <Reveal delay={Math.min(i, 4) * 60}>
                    <div className="group">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[7px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-violet-500 shadow-[0_0_0_1px_rgba(139,92,246,.4)] transition-shadow duration-300 group-hover:shadow-[0_0_14px_rgba(139,92,246,.8)]"
                      />

                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <span className="inline-flex rounded-full border border-neutral-300 px-3 py-1 font-mono text-[10px] uppercase tracking-[.22em] text-neutral-600">
                            {item.time}
                          </span>
                          <h3 className="mt-4 text-xl font-semibold leading-tight tracking-tight text-neutral-950 transition-colors duration-300 group-hover:text-violet-600 sm:text-2xl">
                            {item.title}
                          </h3>
                          <p className="mt-3 max-w-lg text-sm leading-7 text-neutral-600">
                            {item.description}
                          </p>
                        </div>
                        <span className="font-mono text-xs tracking-wider text-neutral-300">
                          {pad(i + 1)}
                        </span>
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
          </>
        ) : (
          <Reveal delay={100} className="mt-14">
            <div className="grid gap-8 rounded-[2rem] border border-neutral-200 bg-neutral-50 p-6 sm:p-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
              <div className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden rounded-[1.6rem] border border-neutral-200 bg-white">
                <div aria-hidden="true" className="absolute inset-0" style={DOT_GRID} />
                <div aria-hidden="true" className="timeline-spin absolute inset-[7%] rounded-full border border-dashed border-neutral-300">
                  <span className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500 shadow-[0_0_16px_rgba(139,92,246,.8)]" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] uppercase tracking-[.4em] text-violet-600">Official schedule</span>
                  <Image
                    src="/images/mukti.png"
                    alt="Mukti logo"
                    width={192}
                    height={154}
                    className="my-3 h-auto w-[clamp(7rem,38vw,12rem)] object-contain brightness-0"
                  />
                  <span className="font-mono text-[10px] uppercase tracking-[.3em] text-neutral-500">Coming soon</span>
                </div>
              </div>
              <div className="lg:pl-4">
                <p className="mb-5 text-[9px] uppercase tracking-[.45em] text-violet-600">NIT DGP / MUKTI 2027</p>
                <p className="max-w-xl text-2xl font-semibold leading-[1.25] tracking-tight text-neutral-950 sm:text-3xl">
                  The official <span style={HIGHLIGHT}>Mukti ’27 schedule</span> is coming soon.
                </p>
                <p className="mt-6 max-w-lg text-sm leading-7 text-neutral-600">
                  Event dates, session timings, and day-wise details will be announced here. Stay tuned for the official release.
                </p>
                <div className="mt-8 border-y border-neutral-200 py-4 font-mono text-[10px] uppercase tracking-[.24em] text-neutral-500 sm:mt-10 sm:py-5">
                  Schedule release <span className="ml-2 text-violet-600">Pending announcement</span>
                </div>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
