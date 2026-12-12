"use client";

import "./showdown.css";
import "lenis/dist/lenis.css";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { ArrowUpRight, ChevronDown, X } from "lucide-react";
import { event, faqs, rules, schedule, tracks } from "./data";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin, SplitText, CustomEase);

const fx = { vel: 0, boost: 0 }; // shared scroll velocity + hero fly-through boost (read by the starfield)
const NAV = [["About", "#about"], ["Problems", "#tracks"], ["Timeline", "#schedule"], ["Prizes", "#prizes"], ["FAQ", "#faq"], ["Contact", "#contact"]];
const WORDS = ["Team up", "Code", "Create", "Conquer", "NIT Durgapur"];
const pad = (n: number) => String(n + 1).padStart(2, "0");
// Logos live in /public. Replace judge entries (and set img: "/judge-1.jpg" etc.) once the panel is finalised.
const PARTNERS = [
  { name: "Unstop", logo: "/unstop-logo.svg", url: "https://unstop.com" },
  { name: "GeeksforGeeks", logo: "/gfg-logo.svg", url: "https://www.geeksforgeeks.org" },
];
const JUDGES = [
  { name: "To be announced", role: "Industry & Research · Panel 01", img: "" },
  { name: "To be announced", role: "Engineering & Product · Panel 02", img: "" },
  { name: "To be announced", role: "Domain Specialist · Panel 03", img: "" },
];

/* Starfield: 3 depth layers, stars stretch with scroll speed */
function Stars() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = matchMedia("(max-width: 760px)").matches;
    const stars = Array.from({ length: mobile ? 32 : 130 }, (_, i) => ({ x: Math.random(), y: Math.random(), d: (i % 3) + 1, p: Math.random() * 6.28 }));
    const col = ["", "#8A8FA3", "#F2F3F7", "#5CE1FF"];
    let w = 0, h = 0, raf = 0, lastDraw = 0;
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5); w = innerWidth; h = innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const draw = (t: number) => {
      if (mobile && t - lastDraw < 33) { raf = requestAnimationFrame(draw); return; }
      lastDraw = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const stretch = Math.min(28, (Math.abs(fx.vel) * 0.5 + fx.boost) * s.d * 0.35);
        ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.001 * s.d + s.p));
        ctx.fillStyle = col[s.d];
        ctx.fillRect(s.x * w, (((s.y * h - scrollY * s.d * 0.1) % h) + h) % h, s.d * 0.5 + 0.6, 1 + stretch);
      }
      if (!reduced) raf = requestAnimationFrame(draw);
    };
    size(); draw(0);
    if (!reduced) raf = requestAnimationFrame(draw);
    addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); removeEventListener("resize", size); };
  }, []);
  return <canvas ref={ref} className="sd-stars" aria-hidden="true" />;
}

/* Black hole: particles spiral into the CTA; speed up while the button is hovered/focused */
function Portal({ hot }: { hot: MutableRefObject<boolean> }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = matchMedia("(max-width: 760px)").matches;
    const ps = Array.from({ length: mobile ? 28 : 140 }, () => ({ a: Math.random() * 6.28, r: Math.random(), s: Math.random() * 0.6 + 0.4 }));
    let w = 0, h = 0, raf = 0, vis = false, lastDraw = 0;
    const size = () => { const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.5), r = c.getBoundingClientRect(); w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const draw = (time: number) => {
      if (mobile && time - lastDraw < 33) { raf = requestAnimationFrame(draw); return; }
      lastDraw = time;
      ctx.clearRect(0, 0, w, h);
      const R = Math.hypot(w, h) / 2;
      for (const p of ps) {
        p.r -= (0.0025 + (hot.current ? 0.008 : 0)) * p.s;
        p.a += (0.012 * p.s) / (p.r + 0.15);
        if (p.r < 0.04) { p.r = 1; p.a = Math.random() * 6.28; }
        ctx.globalAlpha = Math.min(1, p.r * 1.4);
        ctx.fillStyle = p.s > 0.8 ? "#5CE1FF" : "#7C5CFF";
        ctx.fillRect(w / 2 + Math.cos(p.a) * p.r * R, h / 2 + Math.sin(p.a) * p.r * R * 0.7, 2, 2);
      }
      raf = vis && !reduced ? requestAnimationFrame(draw) : 0;
    };
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis && !raf) raf = requestAnimationFrame(draw); });
    io.observe(c); size(); addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("resize", size); };
  }, [hot]);
  return <canvas ref={ref} className="sd-portal" aria-hidden="true" />;
}

function parseBrief(text: string) {
  const out: { h?: string; p: string[] }[] = [];
  text.split("\n\n").forEach((part) => {
    const t = part.trim();
    if (!t) return;
    if (/^##\s*/.test(t)) { const [head, ...rest] = t.split("\n"); out.push({ h: head.replace(/^##\s*/, ""), p: rest.map((r) => r.trim()).filter(Boolean) }); }
    else if (out.length) out[out.length - 1].p.push(t);
    else out.push({ p: [t] });
  });
  return out;
}

type Problem = { title: string; intro: string; description: string; domain: string; n: number };
// The previous edition's complete briefs stay in `tracks`/`statements.js` as
// the reference source. Flip this switch and edit those records for MUKTI ’27.
const SHOW_PAST_EDITION_PROBLEMS = false;
const pastEditionProblems: Problem[] = tracks.flatMap((t) => t.problems.map((p, i) => ({ ...p, domain: t.title, n: i })));
const upcomingProblems: Problem[] = tracks.flatMap((t) =>
  Array.from({ length: 3 }, (_, i) => ({
    title: "Problem statements coming soon",
    intro: `The official MUKTI ’27 ${t.title} challenge brief will be released soon.`,
    description: "The official MUKTI ’27 problem statement will be published here.",
    domain: t.title,
    n: i,
  })),
);
const problems = SHOW_PAST_EDITION_PROBLEMS ? pastEditionProblems : upcomingProblems;

export default function ShowdownPage() {
  const [menu, setMenu] = useState(false);
  const [faq, setFaq] = useState<number | null>(0);
  const [brief, setBrief] = useState<Problem | null>(null);
  const page = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const vp = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const locked = useRef(true);
  const hot = useRef(false);

  useEffect(() => {
    if (menu || brief) lenisRef.current?.stop();
    else if (!locked.current) lenisRef.current?.start();
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); setBrief(null); } };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [menu, brief]);

  useLayoutEffect(() => {
    const root = page.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Lenis + GSAP sync. The ticker also drives the velocity-reactive marquee.
    const mobile = matchMedia("(max-width: 760px)").matches;
    const lenis = mobile ? null : new Lenis({ lerp: 0.08, smoothWheel: !reduced });
    lenisRef.current = lenis;
    lenis?.on("scroll", (l: Lenis) => { fx.vel = l.velocity; ScrollTrigger.update(); });
    const strip = root.querySelector<HTMLElement>(".sd-marquee-track")!;
    const fxEls = Array.from(root.querySelectorAll<HTMLElement>(".sd-head, .sd-bento, .sd-prize, .sd-partners, .sd-judges")), h2s = Array.from(root.querySelectorAll<HTMLElement>(".sd-h2"));
    const extra: SplitText[] = [];
    let mx = 0, dir = 1, lastSv = 0;
    const tick = (t: number) => {
      lenis?.raf(t * 1000);
      if (reduced) return;
      if (Math.abs(fx.vel) > 0.2) dir = Math.sign(fx.vel);
      mx -= dir * (0.7 + Math.abs(fx.vel) * 0.9);
      const half = strip.scrollWidth / 2;
      if (mx < -half) mx += half;
      if (mx > 0) mx -= half;
      gsap.set(strip, { x: mx, skewX: gsap.utils.clamp(-12, 12, -fx.vel * 0.4) });
      const sv = gsap.utils.clamp(-14, 14, fx.vel * 0.6);
      if (sv || lastSv) { gsap.set(h2s, { "--v": sv }); gsap.set(fxEls, { skewY: sv * 0.18 }); lastSv = sv; }
    };
    if (!mobile) {
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    CustomEase.create("hero", "M0,0 C0.16,1 0.3,1 1,1");
    const word = root.querySelector<HTMLElement>(".sd-footer-word")!;
    const fit = () => { const box = word.parentElement!, cs = getComputedStyle(box); word.style.fontSize = "100px"; word.style.fontSize = (98 * (box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))) / word.offsetWidth + "px"; };
    fit(); document.fonts?.ready.then(fit); addEventListener("resize", fit);

    let split: SplitText | undefined;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      const once = (trigger: Element, start = "top 88%") => ({ trigger, start, once: true });

      /* 1 Preloader: counter, then the screen splits open along a curve, then hero letters rise */
      split = new SplitText(".sd-title .m", { type: "chars", charsClass: "sd-char" });
      if (reduced) { gsap.set(".sd-pre", { display: "none" }); locked.current = false; }
      else {
        lenis?.stop();
        gsap.set(split.chars, { yPercent: 115, rotate: 7, opacity: 0 });
        gsap.set(".sd-hero-in > *", { y: 20, opacity: 0 });
        const n = root.querySelector<HTMLElement>(".sd-pre-n")!, o = { v: 0 };
        gsap.timeline({ onComplete: () => { locked.current = false; lenis?.start(); ScrollTrigger.refresh(); } })
          .to(o, { v: 100, duration: 1.2, ease: "power2.inOut", onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, "0"); } })
          .to(".sd-pre-n, .sd-pre-logo, .sd-boot", { opacity: 0, duration: 0.2 })
          .to(".sd-pre-a", { yPercent: -100, duration: 0.8, ease: "power4.inOut" }, "<")
          .to(".sd-pre-b", { yPercent: 100, duration: 0.8, ease: "power4.inOut" }, "<")
          .set(".sd-pre", { display: "none" })
          .to(split.chars, { yPercent: 0, rotate: 0, opacity: 1, duration: 1.6, stagger: 0.05, ease: "hero" }, "-=0.5")
          .to(".sd-hero-in > *", { y: 0, opacity: 1, duration: 1, stagger: 0.1, ease: "expo.out" }, "-=1.1");
      }

      /* Always on: simple reveals, progress, nav hide/show, stats, footer word */
      gsap.utils.toArray<HTMLElement>(".sd-up").forEach((el) => gsap.from(el, { y: 44, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: once(el) }));
      gsap.utils.toArray<HTMLElement>(".sd-count").forEach((el) => {
        const o = { v: 0 };
        gsap.to(o, { v: Number(el.dataset.value), duration: 1.8, ease: "power3.out", onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString("en-IN"); }, scrollTrigger: once(el) });
      });
      const ring = root.querySelector<SVGElement>(".sd-ring");
      if (ring) {
        gsap.fromTo(".sd-ring-p", { strokeDashoffset: 264 }, { strokeDashoffset: 132, duration: 1.8, ease: "power3.out", scrollTrigger: once(ring) });
      }
      /* round 4: 3D heading reveals, decode labels, live HUD */
      const GL = "01<>/#$%&";
      const scr = (el: HTMLElement, text: string) => { const o = { p: 0 }; gsap.to(o, { p: 1, duration: 0.9, ease: "none", onUpdate: () => { const k = Math.floor(o.p * text.length); el.textContent = text.slice(0, k) + Array.from(text.slice(k), (c) => (c === " " ? " " : GL[Math.floor(Math.random() * GL.length)])).join(""); }, onComplete: () => { el.textContent = text; } }); };
      gsap.utils.toArray<HTMLElement>(".sd-h2").forEach((h) => { const s = new SplitText(h, { type: "words,chars" }); extra.push(s); gsap.from(s.chars, { yPercent: 80, rotateX: -80, opacity: 0, transformPerspective: 700, duration: 1.1, stagger: 0.03, ease: "expo.out", scrollTrigger: once(h, "top 85%") }); });
      gsap.utils.toArray<HTMLElement>(".sd-head > .sd-meta").forEach((el) => { const t = el.textContent || ""; ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => scr(el, t) }); });
      const hudS = root.querySelector<HTMLElement>(".sd-hud-s")!, hudP = root.querySelector<HTMLElement>(".sd-hud-p")!;
      root.querySelectorAll<HTMLElement>(":scope > section, :scope > footer").forEach((s, i, a) => { const name = s.id || s.className.replace(/sd-|curved|sec/g, "").trim().split(" ")[0] || "rules"; ScrollTrigger.create({ trigger: s, start: "top 55%", end: "bottom 55%", onToggle: (t) => { if (t.isActive) scr(hudS, pad(i) + " / " + pad(a.length - 1) + " · " + name.toUpperCase()); } }); });
      ScrollTrigger.create({ start: 0, end: "max", onUpdate: (s) => { hudP.textContent = String(Math.round(s.progress * 100)).padStart(3, "0") + "%"; } });
      gsap.to(".sd-progress i", { scaleX: 1, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.15 } });
      ScrollTrigger.create({ start: 80, end: "max", onUpdate: (s) => { gsap.to(nav.current, { yPercent: s.direction > 0 ? -150 : 0, duration: 0.35, ease: "power3.out", overwrite: true }); } });
      gsap.utils.toArray<HTMLElement>(".sd-judge").forEach((el, i) => gsap.fromTo(el.querySelector(".sd-judge-img"), { clipPath: "inset(100% 0 0 0)", filter: "grayscale(1)" }, { clipPath: "inset(0% 0 0 0)", filter: "grayscale(0)", duration: 1.4, delay: i * 0.12, ease: "power4.inOut", scrollTrigger: once(el) }));

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        /* 3 Hero: no zoom. Title halves slide apart, stars streak. Fully scrubbed = reverses cleanly */
        gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: ".sd-hero", start: "top top", end: "bottom top", scrub: 0.6, onUpdate: (s) => { fx.boost = Math.sin(s.progress * Math.PI) * 10; } } })
          .fromTo(".sd-title > .m:first-child", { xPercent: 0, opacity: 1 }, { xPercent: -70, opacity: 0 }, 0)
          .fromTo(".sd-title > .m:last-child", { xPercent: 0, opacity: 1 }, { xPercent: 70, opacity: 0 }, 0)
          .fromTo(".sd-hero-in, .sd-hero-top", { y: 0, opacity: 1 }, { y: -60, opacity: 0 }, 0)
          .fromTo(".sd-planet", { yPercent: 0 }, { yPercent: -8 }, 0);

        /* 5 About: pinned, words light up */
        gsap.fromTo(".sd-about-word", { color: "#2a2d3d" }, { color: "#F2F3F7", stagger: 0.12, ease: "none", scrollTrigger: { trigger: ".sd-about", start: "top top", end: "bottom bottom", scrub: 0.6, pin: ".sd-about-pin" } });

        

        /* 13 Footer word rises */
        gsap.fromTo(".sd-footer-word", { yPercent: 100 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".sd-footer", start: "top bottom", end: "bottom bottom", scrub: true } });
      });

      mm.add("(min-width: 761px) and (prefers-reduced-motion: no-preference)", () => {
        /* 7 Tracks: stacked in the centre, then fly out in 3D into the grid */
        const grid = root.querySelector<HTMLElement>(".sd-ps-grid")!;
        gsap.from(".sd-ps-card", {
          x: (_, el: HTMLElement) => grid.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2),
          y: (_, el: HTMLElement) => grid.clientHeight / 2 - (el.offsetTop + el.offsetHeight / 2),
          z: (i) => -240 - i * 60, rotateX: 30, rotateY: -34, scale: 0.6, opacity: 0, stagger: 0.07, ease: "back.out(1.4)",
          scrollTrigger: { trigger: grid, start: "top 85%", end: "top 15%", scrub: 1, invalidateOnRefresh: true },
        });

        /* 8 Timeline: keep the existing animated timeline when milestones exist. */
        if (schedule.length > 1) {
          const v = vp.current!, r = row.current!, beam = root.querySelector<SVGPathElement>(".sd-tl-beam")!;
          const ms = gsap.utils.toArray<HTMLElement>(".sd-ms");
          const dist = () => Math.max(0, r.scrollWidth - v.clientWidth);
          const len = beam.getTotalLength();
          gsap.set(beam, { strokeDasharray: len, strokeDashoffset: len });
          const st = { trigger: v, start: "top top", end: () => `+=${dist()}`, scrub: 0.9, invalidateOnRefresh: true };
          const slide = gsap.to(r, { x: () => -dist(), ease: "none", scrollTrigger: { ...st, pin: true } });
          gsap.to(beam, { strokeDashoffset: 0, ease: "none", scrollTrigger: { ...st, onUpdate: (s) => ms.forEach((m, i) => m.classList.toggle("is-on", s.progress >= (i + 0.5) / ms.length)) } });
          gsap.to(".sd-comet", { motionPath: { path: beam, align: beam, alignOrigin: [0.5, 0.5] }, ease: "none", scrollTrigger: st });

          /* Comet tail, 3D card fly-ins, ghost numerals, HUD counter */
          gsap.utils.toArray<HTMLElement>(".sd-tail").forEach((el, i) => gsap.to(el, { motionPath: { path: beam, align: beam, alignOrigin: [0.5, 0.5] }, ease: "none", scrollTrigger: { ...st, scrub: 0.9 + (i + 1) * 0.3 } }));
          ms.forEach((m) => {
            const n = m.querySelector(".sd-ms-n");
            gsap.fromTo(m, { rotateY: 55, y: 100, scale: 0.75, filter: "blur(12px)", transformPerspective: 900 }, { rotateY: 0, y: 0, scale: 1, filter: "blur(0px)", transformPerspective: 900, ease: "power3.out", scrollTrigger: { trigger: m, containerAnimation: slide, start: "left 96%", end: "left 52%", scrub: true } });
            if (n) gsap.fromTo(n, { x: 70 }, { x: -50, ease: "none", scrollTrigger: { trigger: m, containerAnimation: slide, start: "left 100%", end: "right 0%", scrub: true } });
          });
          const cur = root.querySelector<HTMLElement>(".sd-tl-cur")!, bar = root.querySelector<HTMLElement>(".sd-tl-bar u")!;
          ScrollTrigger.create({ trigger: v, start: "top top", end: () => "+=" + dist(), invalidateOnRefresh: true, onToggle: (s) => { fx.boost = s.isActive ? 8 : 0; }, onUpdate: (s) => { cur.textContent = String(Math.min(ms.length, Math.floor(s.progress * ms.length) + 1)).padStart(2, "0"); gsap.set(bar, { scaleX: s.progress }); } });
          return () => ms.forEach((m) => m.classList.remove("is-on"));
        }
      });

      /* Micro-interactions (desktop, fine pointer): cursor, magnetic buttons, 3D tilt + glow */
      mm.add("(pointer: fine) and (min-width: 761px) and (prefers-reduced-motion: no-preference)", () => {
        const dot = root.querySelector<HTMLElement>(".sd-cd")!, ring = root.querySelector<HTMLElement>(".sd-cr")!;
        document.documentElement.classList.add("sd-cursor-on");
        const q = [gsap.quickTo(dot, "x", { duration: 0.1 }), gsap.quickTo(dot, "y", { duration: 0.1 }), gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" }), gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" })];
        const move = (e: PointerEvent) => { q[0](e.clientX); q[1](e.clientY); q[2](e.clientX); q[3](e.clientY); };
        const over = (e: Event) => ring.classList.toggle("is-big", !!(e.target as HTMLElement).closest?.("a,button,.sd-ps-card"));
        addEventListener("pointermove", move, { passive: true });
        const sp = root.querySelector<HTMLElement>(".sd-spot")!, T = root.querySelector<HTMLElement>(".sd-title")!;
        const sx = gsap.quickTo(sp, "x", { duration: 0.6, ease: "power3" }), sy = gsap.quickTo(sp, "y", { duration: 0.6, ease: "power3" });
        const tY = gsap.quickTo(T, "rotationY", { duration: 0.8, ease: "power3" }), tX = gsap.quickTo(T, "rotationX", { duration: 0.8, ease: "power3" });
        gsap.set(T, { transformPerspective: 1000 });
        const sm = (e: PointerEvent) => { sx(e.clientX); sy(e.clientY); tY((e.clientX / innerWidth - 0.5) * 14); tX(-(e.clientY / innerHeight - 0.5) * 9); };
        addEventListener("pointermove", sm, { passive: true });
        document.addEventListener("pointerover", over);
        const undo: Array<() => void> = [];
        gsap.utils.toArray<HTMLElement>("[data-magnetic]").forEach((b) => {
          const xt = gsap.quickTo(b, "x", { duration: 0.4, ease: "power3" }), yt = gsap.quickTo(b, "y", { duration: 0.4, ease: "power3" });
          const mv = (e: MouseEvent) => { const r = b.getBoundingClientRect(); xt((e.clientX - r.left - r.width / 2) * 0.2); yt((e.clientY - r.top - r.height / 2) * 0.2); };
          const lv = () => { xt(0); yt(0); };
          b.addEventListener("mousemove", mv); b.addEventListener("mouseleave", lv);
          undo.push(() => { b.removeEventListener("mousemove", mv); b.removeEventListener("mouseleave", lv); });
        });
        gsap.utils.toArray<HTMLElement>(".sd-card-in, .sd-tile, .sd-pz, .sd-judge-img").forEach((el) => {
          gsap.set(el, { transformPerspective: 900 });
          const isCard = el.classList.contains("sd-card-in");
          const tilt = isCard ? 18 : 14;
          const rx = gsap.quickTo(el, "rotationX", { duration: 0.22, ease: "power2.out" }), ry = gsap.quickTo(el, "rotationY", { duration: 0.22, ease: "power2.out" });
          const sc = isCard ? gsap.quickTo(el, "scale", { duration: 0.25, ease: "power2.out" }) : null;
          const mv = (e: PointerEvent) => { const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; ry((x - 0.5) * tilt); rx(-(y - 0.5) * tilt); sc?.(1.025); el.style.setProperty("--mx", `${x * 100}%`); el.style.setProperty("--my", `${y * 100}%`); };
          const lv = () => { rx(0); ry(0); sc?.(1); };
          el.addEventListener("pointermove", mv); el.addEventListener("pointerleave", lv);
          undo.push(() => { el.removeEventListener("pointermove", mv); el.removeEventListener("pointerleave", lv); });
        });
        return () => { document.documentElement.classList.remove("sd-cursor-on"); removeEventListener("pointermove", move); removeEventListener("pointermove", sm); document.removeEventListener("pointerover", over); undo.forEach((f) => f()); };
      });

      const refresh = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refresh);
      root.querySelectorAll("img").forEach((i) => i.addEventListener("load", refresh, { once: true }));
      addEventListener("load", refresh);
      return () => removeEventListener("load", refresh);
    }, page);

    return () => { mm.revert(); ctx.revert(); split?.revert(); extra.forEach((s) => s.revert()); removeEventListener("resize", fit); if (!mobile) { gsap.ticker.remove(tick); gsap.ticker.lagSmoothing(500, 33); } lenis?.destroy(); };
  }, []);

const about = event.tagline.split(" ");
  const Roll = ({ href, children, ...r }: { href: string; children: string; onClick?: () => void }) => <a href={href} className="sd-roll" data-t={children} {...r}><span>{children}</span></a>;

  return (
    <main ref={page} className="showdown-page">
      <div className="sd-pre" aria-hidden="true"><div className="sd-pre-a" /><div className="sd-pre-b" /><img className="sd-pre-logo" src="/showdown-logo.png" alt="" /><span className="sd-pre-n">000</span><div className="sd-boot"><span>&gt; init showdownn.os</span><span>&gt; loading modules ... ok</span><span>&gt; linking GLUG mainframe</span><span>&gt; access granted</span></div></div>
      <div className="sd-progress" aria-hidden="true"><i /></div>
      <div className="sd-cd" aria-hidden="true" /><div className="sd-cr" aria-hidden="true" /><div className="sd-spot" aria-hidden="true" /><div className="sd-gridfx" aria-hidden="true" />
      <div className="sd-frame" aria-hidden="true"><i /><i /><i /><i /><span className="sd-meta sd-hud-s">00 / 00 · HOME</span><span className="sd-meta sd-hud-p">000%</span></div>
      <Stars />
      <div className="sd-grain" aria-hidden="true" />

      <nav className="sd-nav" ref={nav} aria-label="Main navigation">
        <a href="#home" className="sd-mark"><img src="/showdown-logo.png" alt="" />SHOWDOWNN <b>2.0</b></a>
        <div className="sd-nav-r">
          <button className="sd-menu-btn" onClick={() => setMenu(true)} aria-label="Open menu"><span className="sd-roll" data-t="Menu"><span>Menu</span></span></button>
        </div>
      </nav>

      <AnimatePresence>
        {menu && (
          <motion.div className="sd-menu" role="dialog" aria-modal="true" aria-label="Navigation" initial={{ clipPath: "inset(0 0 100% 0)" }} animate={{ clipPath: "inset(0 0 0% 0)" }} exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}>
            <button className="sd-menu-x" onClick={() => setMenu(false)} aria-label="Close menu"><X size={22} /></button>
            {NAV.map(([l, h], i) => <motion.a key={h} href={h} onClick={() => setMenu(false)} initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.07, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}><small>{pad(i)}</small>{l}</motion.a>)}
          </motion.div>
        )}
      </AnimatePresence>

      <section id="home" className="sd-hero">
        <div className="sd-nebula a" /><div className="sd-nebula b" /><div className="sd-planet" /><i className="sd-shoot" /><img className="sd-hero-logo" src="/showdown-logo.png" alt="" aria-hidden="true" />
        <div className="sd-hero-top sd-meta"><span>Code. Build. Compete.</span><span>A hackathon by GLUG</span></div>
        <h1 className="sd-title" aria-label="Showdownn 2.0"><span className="m">SHOW</span><em className="m">DOWNN</em></h1>
        <div className="sd-hero-in">
          <p className="sd-meta">Showdownn 2.0 · Mukti 2027 · Coming soon </p>
          <p className="sd-meta">Dates 22.01.2027 - 24.01.2027 · NIT Durgapur</p>
          <Link className="sd-btn sd-glow sd-register-temporarily-hidden" href="/register" data-magnetic>Register <ArrowUpRight size={16} /></Link>
        </div>
      </section>

      <section className="sd-marquee" aria-hidden="true"><div className="sd-marquee-track">{[...WORDS, ...WORDS, ...WORDS, ...WORDS].map((w, i) => <span key={i} className={i % 2 ? "o" : ""}>{w}<i>✦</i></span>)}</div></section>

      <section id="about" className="sd-about">
        <div className="sd-wrap sd-about-pin">
          <div className="sd-about-copy">
            <span className="sd-meta">About Showdownn</span>
            <h2 className="sd-about-title" aria-label={event.tagline}>{about.map((w, i) => <span className="sd-about-word" key={i} aria-hidden="true">{w} </span>)}</h2>
            <p className="sd-about-text">{event.overview}</p>
          </div>
        </div>
      </section>

      <section className="sd-stats sd-curved">
        <div className="sd-wrap sd-bento">
          <div className="sd-tile t-big sd-up"><img className="sd-tile-logo" src="/showdown-logo.png" alt="" aria-hidden="true" /><span className="sd-meta">Prize pool</span><b>₹<span className="sd-count" data-value="20000">0</span><sup>+</sup></b></div>
          <div className="sd-tile t-ring sd-up"><svg className="sd-ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" /><circle className="sd-ring-p" cx="50" cy="50" r="42" /></svg><div><b><span className="sd-count" data-value="12">0</span>h</b><br /><span className="sd-meta">Build window</span></div></div>
          <div className="sd-tile sd-up"><div className="sd-chips"><span><i />Fintech</span><span><i />Logistics</span></div><div><b><span className="sd-count" data-value="2">0</span></b><br /><span className="sd-meta">Domains</span></div></div>
          <div className="sd-tile t-wide sd-up"><div className="sd-pips" aria-hidden="true"><i /><i /><i /><i /></div><div><b>2–4</b><br /><span className="sd-meta">Per team</span></div></div>
        </div>
      </section>

      <section id="tracks" className="sd-sec">
        <div className="sd-wrap">
          <header className="sd-head"><span className="sd-meta sd-up">Problem statements · MUKTI ’27</span><h2 className="sd-h2 sd-up">Two domains.<br /><em>Six problems.</em></h2><p className="sd-lead sd-up">The official MUKTI ’27 problem statements will be released soon. Stay tuned for the challenge briefs.</p></header>
          <div className="sd-ps-grid">
            {problems.map((p, i) => (
              <div className={`sd-ps-card${SHOW_PAST_EDITION_PROBLEMS ? "" : " sd-ps-card--upcoming"}`} key={`${p.domain}-${p.n}`}>
                {SHOW_PAST_EDITION_PROBLEMS ? (
                  <button className="sd-card-in" onClick={() => setBrief(p)} aria-label={`Read brief: ${p.title}`}>
                    <span className="sd-card-glow" aria-hidden="true" />
                    <span className="sd-card-ring" aria-hidden="true" />
                    <span className="sd-meta">{p.domain} · {pad(p.n)}</span><h3>{p.title}</h3><p>{p.intro}</p><span className="sd-read">Read brief <ArrowUpRight size={14} /></span><i>{pad(i)}</i>
                  </button>
                ) : (
                  <article className="sd-card-in sd-card-in--upcoming">
                    <span className="sd-card-glow" aria-hidden="true" />
                    <span className="sd-card-ring" aria-hidden="true" />
                    <span className="sd-meta">{p.domain} · {pad(p.n)}</span><h3>{p.title}</h3><p>{p.intro}</p><span className="sd-read">Brief coming soon</span><i>{pad(i)}</i>
                  </article>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <AnimatePresence>
        {brief && (
          <motion.div className="sd-modal" role="dialog" aria-modal="true" aria-label={brief.title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setBrief(null)}>
            <motion.article className="sd-modal-in" data-lenis-prevent initial={{ y: 60, scale: 0.96 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} onClick={(e) => e.stopPropagation()}>
              <button className="sd-menu-x" onClick={() => setBrief(null)} aria-label="Close brief"><X size={20} /></button>
              <span className="sd-meta">{brief.domain} · Problem {pad(brief.n)}</span><h3>{brief.title}</h3><p className="sd-lead">{brief.intro}</p>
              {parseBrief(brief.description).map((b, i) => <section key={i}>{b.h && <h4>{b.h}</h4>}{b.p.map((x, j) => <p key={j}>{x}</p>)}</section>)}
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>

      <section id="schedule" className={`sd-sec sd-timeline${schedule.length === 1 ? " sd-timeline--upcoming" : ""}`}>
        <div className="sd-wrap"><header className="sd-head"><span className="sd-meta sd-up">MUKTI ’27 · Official schedule</span><h2 className="sd-h2 sd-up">The schedule.<br /><em>Coming soon.</em></h2></header></div>
        <div className="sd-tl-vp" ref={vp}>
          <div className="sd-tl-hud" aria-hidden="true"><span className="sd-meta"><b className="sd-tl-cur">01</b> / {pad(schedule.length)}</span><i className="sd-tl-bar"><u /></i></div>
          <div className="sd-tl-row" ref={row}>
            <svg className="sd-tl-svg" viewBox="0 0 2880 360" preserveAspectRatio="none" aria-hidden="true">
              <path className="sd-tl-base" d="M40 240 C180 220 190 100 360 120 S520 300 680 240 S850 95 1000 135 S1180 295 1320 245 S1500 92 1660 135 S1820 295 1980 242 S2140 100 2300 142 S2490 295 2660 225 S2780 140 2840 155" />
              <path className="sd-tl-beam" d="M40 240 C180 220 190 100 360 120 S520 300 680 240 S850 95 1000 135 S1180 295 1320 245 S1500 92 1660 135 S1820 295 1980 242 S2140 100 2300 142 S2490 295 2660 225 S2780 140 2840 155" />
            </svg>
            <i className="sd-comet" aria-hidden="true" />{[1, 2, 3, 4, 5, 6].map((n) => <i className="sd-tail" key={n} aria-hidden="true" />)}
            {schedule.map(([date, title, copy], i) => <article className="sd-ms" key={title}><i className="sd-ms-n" aria-hidden="true">{pad(i)}</i><span className="sd-meta">{pad(i)} · {date}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
      </section>

      <section id="prizes" className="sd-sec">
        <div className="sd-wrap">
          <header className="sd-head"><span className="sd-meta sd-up">Rewards</span><h2 className="sd-h2 sd-up">Built with intent.<br /><em>Recognised.</em></h2></header>
          <div className="sd-prize">
            <article className="sd-pz big sd-up"><img className="sd-tile-logo" src="/showdown-logo.png" alt="" aria-hidden="true" /><span className="sd-meta">Published total · Showdownn ’24</span><b>₹<span className="sd-count" data-value="20000">0</span><sup>+</sup></b><p>{event.prizeNote}</p></article>
            <article className="sd-pz sd-up"><i>02</i><span className="sd-meta">Perks</span><b>Swag & mentors</b><p>Participant swag and goodies, plus mentor sessions.</p></article>
            <article className="sd-pz sd-up"><i>03</i><span className="sd-meta">Recognition</span><b>Certificates</b><p>Certificates and a final showcase.</p></article>
          </div>
        </div>
      </section>

      <section id="community" className="sd-sec sd-curved">
        <div className="sd-wrap">
          <header className="sd-head"><span className="sd-meta sd-up">Partners</span><h2 className="sd-h2 sd-up">Backed by<br /><em>partners.</em></h2></header>
          <div className="sd-partners">
            {PARTNERS.map((p) => <a className="sd-partner sd-up" key={p.name} href={p.url} target="_blank" rel="noreferrer"><span className="sd-meta">Partner</span><div className="sd-partner-logo"><img src={p.logo} alt={p.name} /></div><span className="sd-partner-name">{p.name}<ArrowUpRight size={18} /></span></a>)}
            <a className="sd-partner sd-partner-cta sd-up" href={"mailto:" + event.email}><span className="sd-meta">Open slot</span><b>Your logo<br />here</b><span className="sd-partner-name">Partner with us<ArrowUpRight size={18} /></span></a>
          </div>
        </div>
      </section>

      <section id="judges" className="sd-sec">
        <div className="sd-wrap">
          <header className="sd-head">
            <span className="sd-meta sd-up">Judging panel · Lineup TBA</span>
            <h2 className="sd-h2 sd-up">Judges.<br /><em>Revealing soon.</em></h2>
            <p className="sd-lead sd-up">Our judging panel hasn’t been finalised yet. Check back soon as we announce the builders and leaders reviewing Showdownn 2.0.</p>
          </header>
          <div className="sd-judges">
            {JUDGES.map((j, i) => (
              <div className="sd-judge" key={i}>
                <div className="sd-judge-img">{j.img ? <img src={j.img} alt={j.name} /> : <><span className="sd-halo" /><span className="sd-halo r" /></>}<span className="sd-meta">TBA · {pad(i)}</span><i>{pad(i)}</i></div>
                <div><b className="sd-judge-name">{j.name}</b><span className="sd-meta sd-judge-role">{j.role}</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sd-sec">
        <div className="sd-wrap sd-split">
          <header className="sd-head"><span className="sd-meta sd-up">Participation</span><h2 className="sd-h2 sd-up">Rules of<br /><em>engagement.</em></h2></header>
          <ol className="sd-rules">{rules.map((r, i) => <li key={r} className="sd-up"><span className="sd-meta">{pad(i)}</span><p>{r}</p></li>)}</ol>
        </div>
      </section>

      <section id="faq" className="sd-sec">
        <div className="sd-wrap sd-split">
          <header className="sd-head"><span className="sd-meta sd-up">FAQ</span><h2 className="sd-h2 sd-up">Questions.<br /><em>Answered.</em></h2></header>
          <div className="sd-acc">
            {faqs.map(([q, a], i) => (
              <div className={`sd-faq-item ${faq === i ? "is-open" : ""}`} key={q}>
                <button aria-expanded={faq === i} onClick={() => setFaq(faq === i ? null : i)}>{q}<ChevronDown size={20} /></button>
                <AnimatePresence initial={false}>{faq === i && <motion.div className="sd-faq-a" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.76, 0, 0.24, 1] }}><p>{a}</p></motion.div>}</AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="sd-sec">
        <div className="sd-wrap sd-split">
          <header className="sd-head"><span className="sd-meta sd-up">Organisers</span><h2 className="sd-h2 sd-h2--single-line sd-up">Reach the <em>source.</em></h2><p className="sd-lead sd-up">{event.organizer}<br />{event.venue}</p></header>
          <div className="sd-contacts">
            {event.contacts.map((c) => <a key={c.name} href={`tel:${c.phone.replaceAll(" ", "")}`} className="sd-up"><span className="sd-meta">{c.name}</span>{c.phone}</a>)}
            <a href={`mailto:${event.email}`} className="sd-up"><span className="sd-meta">Email</span>{event.email}</a>
            <a href={event.mapUrl} target="_blank" rel="noreferrer" className="sd-up"><span className="sd-meta">Campus map</span>NIT Durgapur <ArrowUpRight size={16} /></a>
          </div>
        </div>
      </section>

      <section className="sd-final">
        <Portal hot={hot} />
        <span className="sd-meta">Transmission end</span>
        <a className="sd-join sd-glow" href={event.discordUrl} target="_blank" rel="noreferrer" data-magnetic onPointerEnter={() => (hot.current = true)} onPointerLeave={() => (hot.current = false)} onFocus={() => (hot.current = true)} onBlur={() => (hot.current = false)}><img className="sd-join-logo" src="/showdown-logo.png" alt="" aria-hidden="true" />JOIN THE<br /><em>MISSION</em></a>
      </section>

      <footer className="sd-footer">
        <div className="sd-wrap sd-footer-top"><Roll href="#home">Back to top</Roll><Roll href={event.discordUrl}>Discord</Roll><Roll href="https://www.instagram.com/mukti.nitdlug/">Instagram</Roll><Roll href={`mailto:${event.email}`}>Email</Roll></div>
        <div className="sd-footer-clip"><div className="sd-footer-word" aria-hidden="true">SHOWDOWNN</div></div>
        <div className="sd-wrap sd-footer-bot sd-meta"><span>GNU/Linux Users’ Group · NIT Durgapur</span><img className="sd-foot-logo" src="/showdown-logo.png" alt="Showdownn" /><span>Mukti 2027</span></div>
      </footer>
    </main>
  );
}
