"use client";

import "./showdown.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  ExternalLink,
  HeartPulse,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
import { event, faqs, rules, schedule, sponsorAssets, tracks } from "./data";

function Countdown() {
  const [left, setLeft] = useState(0);

  useEffect(() => {
    const update = () =>
      setLeft(Math.max(0, new Date("2025-01-17T00:00:00+05:30").getTime() - Date.now()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const units = [
    ["Days", Math.floor(left / 86400000)],
    ["Hours", Math.floor(left / 3600000) % 24],
    ["Mins", Math.floor(left / 60000) % 60],
    ["Secs", Math.floor(left / 1000) % 60],
  ];

  return (
    <div className="sd-countdown">
      {left === 0 ? (
        <span className="sd-event-ended">TRANSMISSION COMPLETE · JAN 2025</span>
      ) : (
        units.map(([label, value], index) => (
          <div className="sd-time" key={String(label)}>
            <b>{String(value).padStart(2, "0")}</b>
            <span>{label}</span>
            {index < 3 && <i>:</i>}
          </div>
        ))
      )}
    </div>
  );
}

function ProblemCard({
  item,
  index,
}: {
  item: { title: string; intro: string; description: string };
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="sd-problem">
      <div className="sd-problem-index">PS / {String(index + 1).padStart(2, "0")}</div>
      <h4>{item.title}</h4>
      <p>{item.intro}</p>
      <button
        className="sd-text-button"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "Close brief" : "Read full brief"}
        <ChevronDown size={15} />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            className="sd-problem-full"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {item.description.split("\n\n").map((part, paragraph) => (
              <p key={paragraph}>{part.replace(/^##\s*/, "")}</p>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

function TrackCard({ track, index }: { track: (typeof tracks)[number]; index: number }) {
  const Icon = index === 0 ? HeartPulse : Landmark;

  return (
    <article className="sd-track-panel">
      <div className="sd-track-top">
        <span>DOMAIN / 0{index + 1}</span>
        <Icon size={22} />
      </div>
      <h3>{track.title}</h3>
      <p>{track.description}</p>
      <a href="#tracks" className="sd-text-button">
        Explore problem statements <ArrowUpRight size={15} />
      </a>
    </article>
  );
}

export default function ShowdownPage() {
  const [open, setOpen] = useState<number | null>(0);
  const [activeTrack, setActiveTrack] = useState(0);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
    const lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1.0, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);
    const context = gsap.context(() => {
      gsap.to(".sd-hero-nebula", {
        y: 100,
        scale: 1.08,
        ease: "none",
        scrollTrigger: { trigger: ".sd-hero", start: "top top", end: "bottom top", scrub: 1.2 },
      });

      gsap.to(".sd-hero-copy", {
        yPercent: -8,
        opacity: 0.18,
        ease: "none",
        scrollTrigger: { trigger: ".sd-hero", start: "25% top", end: "bottom top", scrub: 1.2 },
      });

      gsap.utils.toArray<HTMLElement>(".sd-flight-block").forEach((block, index) => {
        const direction = index % 2 === 0 ? -1 : 1;
        gsap.to(block, {
          motionPath: {
            path: [
              { x: 0, y: 0 },
              { x: direction * (34 + index * 3), y: -90 - index * 8 },
              { x: -direction * (28 + index * 4), y: -190 - index * 12 },
            ],
            curviness: 1.2,
          },
          rotation: direction * (45 + index * 8),
          ease: "none",
          scrollTrigger: {
            trigger: page.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 1.2,
          },
        });
      });

      gsap.utils.toArray<HTMLElement>(".sd-motion-section").forEach((section) => {
        gsap.from(section.querySelectorAll<HTMLElement>(".sd-reveal-item"), {
          y: 36,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power2.out",
          immediateRender: false,
          scrollTrigger: {
            trigger: section,
            start: "top 85%",
            once: true,
            toggleActions: "play none none none",
          },
        });
      });

      gsap.utils.toArray<HTMLElement>(".sd-track-showcase, .sd-prize-feature").forEach((modal) => {
        gsap.from(modal, {
          y: 70,
          scale: 0.94,
          opacity: 0,
          duration: 1,
          ease: "none",
          immediateRender: false,
          scrollTrigger: {
            trigger: modal,
            start: "top 85%",
            end: "top 45%",
            scrub: 0.8,
            once: true,
            toggleActions: "play none none none",
          },
        });
      });

      const timeline = page.current?.querySelector(".sd-timeline");
      const beam = page.current?.querySelector<SVGPathElement>(".sd-orbital-path");
      if (timeline && beam) {
        const length = beam.getTotalLength();
        gsap.set(beam, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(beam, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: timeline,
            start: "top 75%",
            end: "bottom 55%",
            scrub: 1.1,
          },
        });
      }

    }, page);
    const refreshFrame = window.requestAnimationFrame(() => ScrollTrigger.refresh());

    return () => {
      window.cancelAnimationFrame(refreshFrame);
      context.revert();
    };
  }, []);

  return (
    <main ref={page} className="showdown-page">
      <div className="sd-stars" aria-hidden="true" />
      <div className="sd-grid-plane" aria-hidden="true" />
      <div className="sd-flight-blocks" aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <i className={`sd-flight-block sd-flight-block-${index + 1}`} key={index} />
        ))}
      </div>

      <nav className="sd-nav">
        <a href="#home" className="sd-wordmark"><span>◌</span> SHOWDOWNN ’24</a>
        <div className="sd-links">
          <a href="#tracks">Tracks</a><a href="#schedule">Schedule</a>
          <a href="#prizes">Prizes</a><a href="#rules">Rules</a><a href="#faq">FAQ</a>
        </div>
        <a className="sd-register" href={event.registrationUrl} target="_blank" rel="noreferrer">
          Unstop page <ExternalLink size={13} />
        </a>
      </nav>

      <section id="home" className="sd-hero">
        <div className="sd-hero-backdrop" aria-hidden="true">
          <div className="sd-hero-architecture-grid" />
          <i className="sd-plasma-beam sd-plasma-beam-a" />
          <i className="sd-plasma-beam sd-plasma-beam-b" />
          <div className="sd-film-grain" />
        </div>
        <div className="sd-hero-nebula" />
        <div className="sd-orbit sd-orbit-a" /><div className="sd-orbit sd-orbit-b" />
        <div className="sd-hero-layout">
          <div className="sd-hero-copy">
            <div className="sd-live"><span /> {event.dates} · NIT Durgapur</div>
            <h1>SHOW<br /><em>DOWNN.</em></h1>
            <p>{event.tagline} {event.overview}</p>
            <div className="sd-actions">
              <a href={event.registrationUrl} target="_blank" rel="noreferrer" className="sd-primary">
                View event details <ArrowUpRight size={17} />
              </a>
              <a href={event.discordUrl} target="_blank" rel="noreferrer" className="sd-secondary">Join Discord</a>
            </div>
            <div className="sd-meta">
              <span><MapPin size={14} /> NIT Durgapur</span>
              <span><Clock3 size={14} /> 12 hour final</span>
            </div>
          </div>
          <div className="sd-hero-orbit-mark" aria-hidden="true">
            <span>GLUG / NITD</span><strong>24</strong><i>FIELD<br />SIGNAL</i>
          </div>
        </div>
        <div className="sd-launch-window"><span>Event status</span><Countdown /></div>
        <a href="#overview" className="sd-scroll">Scroll to explore <ArrowDown size={13} /></a>
      </section>

      <section id="overview" className="sd-stats sd-motion-section">
        <div className="sd-stats-inner">
          <div className="sd-reveal-item"><span>Prize pool</span><b>₹20,000+</b></div>
          <div className="sd-reveal-item"><span>Final round</span><b>12 hours</b></div>
          <div className="sd-reveal-item"><span>Team size</span><b>1–4 members</b></div>
          <div className="sd-reveal-item"><span>Domains</span><b>Healthcare · Finance</b></div>
        </div>
      </section>

      <section id="tracks" className="sd-track-zone sd-motion-section">
        <div className="sd-container">
          <div className="sd-eyebrow sd-reveal-item">01 / Problem domains</div>
          <div className="sd-heading sd-reveal-item">
            <h2>Choose a challenge.<br /><i>Build for impact.</i></h2>
            <p>Two domains, six published problem statements. Select one statement for your submission and final build.</p>
          </div>
          <div className="sd-track-tabs" role="tablist" aria-label="Problem domains">
            {tracks.map((track, index) => (
              <button key={track.title} role="tab" aria-selected={activeTrack === index} onClick={() => setActiveTrack(index)}>
                {track.title}<span>0{index + 1}</span>
              </button>
            ))}
          </div>
          <div className="sd-track-showcase">
            <div className="sd-track-art">
              <img src={tracks[activeTrack].image} alt="" />
              <div><span>DOMAIN // 0{activeTrack + 1}</span><strong>{tracks[activeTrack].title}</strong></div>
            </div>
            <div className="sd-problem-stack">
              {tracks[activeTrack].problems.map((problem, index) => (
                <ProblemCard item={problem} index={index} key={problem.title} />
              ))}
            </div>
          </div>
          <div className="sd-track-domain-cards">
            {tracks.map((track, index) => <TrackCard track={track} index={index} key={track.title} />)}
          </div>
        </div>
      </section>

      <section id="schedule" className="sd-plum-zone sd-motion-section">
        <div className="sd-container sd-mission">
          <div className="sd-eyebrow sd-reveal-item">02 / Flight plan · IST</div>
          <div className="sd-heading sd-reveal-item">
            <h2>Every milestone.<br /><i>One destination.</i></h2>
            <p>Dates transcribed from the source timeline. The original rules and FAQ contain conflicting deadline dates; see the FAQ notes below.</p>
          </div>
          <div className="sd-timeline">
            <svg className="sd-orbital-svg" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
              <path d="M50 0 C4 130 96 250 50 375 C5 500 96 625 50 750 C5 875 96 920 50 1000" />
              <path className="sd-orbital-path" d="M50 0 C4 130 96 250 50 375 C5 500 96 625 50 750 C5 875 96 920 50 1000" />
            </svg>
            {schedule.map(([date, title, copy]) => (
              <article className="sd-milestone sd-reveal-item" key={title}>
                <div className="sd-dot" /><span>{date}</span><h3>{title}</h3><p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="prizes" className="sd-plum-zone sd-motion-section">
        <div className="sd-container sd-prizes">
          <div className="sd-eyebrow sd-reveal-item">03 / Rewards & perks</div>
          <div className="sd-heading sd-reveal-item">
            <h2>Build something<br /><i>worth celebrating.</i></h2><p>{event.prizeNote}</p>
          </div>
          <div className="sd-prize-feature">
            <Trophy size={34} />
            <div><span>Published total prize pool</span><strong>{event.prizes}</strong></div>
            <p>{event.perks}</p>
          </div>
          <div className="sd-bounties">
            <span><Sparkles size={15} /> Participant swag & goodies</span>
            <span><Users size={15} /> Mentor sessions</span>
            <span><CalendarDays size={15} /> Final showcase</span>
          </div>
        </div>
      </section>

      <section className="sd-charcoal-band sd-sponsors sd-motion-section">
        <div className="sd-container">
          <p className="sd-reveal-item">Official source sponsor assets</p>
          <div>
            {sponsorAssets.map((sponsor) => (
              <a className="sd-sponsor-card sd-reveal-item" href={event.registrationUrl} target="_blank" rel="noreferrer" key={sponsor.name}>
                <img src={sponsor.image} alt={sponsor.name} /><span>{sponsor.name}</span>
              </a>
            ))}
          </div>
          <small>The source repository includes these two logo images but does not identify the second mark or provide other named sponsor details.</small>
        </div>
      </section>

      <section id="rules" className="sd-charcoal-band sd-motion-section">
        <div className="sd-container sd-rules">
          <div>
            <div className="sd-eyebrow sd-reveal-item">04 / Participation protocol</div>
            <h2 className="sd-reveal-item">Rules of<br /><i>engagement.</i></h2>
            <p className="sd-rule-intro sd-reveal-item">The published rules, condensed without changing their meaning.</p>
          </div>
          <ol>
            {rules.map((rule, index) => (
              <li className="sd-rule sd-reveal-item" key={rule}><span>{String(index + 1).padStart(2, "0")}</span><p>{rule}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section id="faq" className="sd-charcoal-band sd-motion-section">
        <div className="sd-container sd-faq">
          <div><div className="sd-eyebrow sd-reveal-item">05 / Need to know</div><h2 className="sd-reveal-item">Questions,<br /><i>answered.</i></h2></div>
          <div className="sd-accordion">
            {faqs.map(([question, answer], index) => (
              <div className={`sd-faq-item ${open === index ? "open" : ""}`} key={question}>
                <button onClick={() => setOpen(open === index ? null : index)}>{question}<ChevronDown size={19} /></button>
                <AnimatePresence>
                  {open === index && <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>{answer}</motion.p>}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="sd-charcoal-band sd-motion-section">
        <div className="sd-container sd-contact">
          <div className="sd-eyebrow sd-reveal-item">06 / Organisers</div>
          <div className="sd-organizer-logos sd-reveal-item"><img src="/showdown/dgplogo.png" alt="NIT Durgapur" /><img src="/showdown/glug.png" alt="GNU/Linux Users’ Group" /></div>
          <h2 className="sd-reveal-item">Reach the<br /><i>signal source.</i></h2>
          <p className="sd-reveal-item">{event.organizer} · {event.venue}</p>
          <div className="sd-contact-grid">
            {event.contacts.map((contact) => (
              <a key={contact.name} href={`tel:${contact.phone.replaceAll(" ", "")}`} className="sd-reveal-item">
                <Phone size={16} /><span>{contact.name}</span><b>{contact.phone}</b>
              </a>
            ))}
            <a href={`mailto:${event.email}`} className="sd-reveal-item"><Mail size={16} /><span>General enquiries</span><b>{event.email}</b></a>
          </div>
          <a className="sd-map-link sd-reveal-item" href={event.mapUrl} target="_blank" rel="noreferrer">Open NIT Durgapur map <ExternalLink size={14} /></a>
        </div>
      </section>

      <section id="register" className="sd-charcoal-band sd-cta-band">
        <div className="sd-container sd-cta">
          <Sparkles size={25} /><p>Showdownn ’24<br />event archive</p>
          <a href={event.registrationUrl} target="_blank" rel="noreferrer" className="sd-primary">Open Unstop event <ArrowUpRight size={17} /></a>
        </div>
      </section>

      <footer className="sd-footer">
        <div className="sd-container sd-footer-inner">
          <div>
            <a className="sd-wordmark" href="#home"><span>◌</span> SHOWDOWNN ’24</a>
            <p>An NIT Durgapur GLUG production · 17–19 January 2025</p><p>{event.venue}</p>
          </div>
          <div><a href={event.discordUrl} target="_blank" rel="noreferrer">Discord</a><a href="#rules">Rules</a><a href="#contact">Contact</a><a href="https://www.instagram.com/nitdgplug/" target="_blank" rel="noreferrer">Instagram</a></div>
          <strong>SHOWDOWNN</strong>
        </div>
      </footer>
    </main>
  );
}
