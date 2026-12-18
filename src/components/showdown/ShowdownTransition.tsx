"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const WORD = "ENTER SHOWDOWN";
// Focus the first O in SHOWDOWN: ENTER SH[O]WDOWN.
const TARGET_O_INDEX = 8;

// Scroll timeline (0 -> 1 across the whole track)
const REVEAL_START = 0.2; // blank space until here
const REVEAL_END = 0.34; // "ENTER SHOWDOWN" fully visible, zoom begins
const ZOOM_END = 0.94; // stem fills the screen
const CORNER_OUT_START = 0.3; // corner texts start leaving
const CORNER_OUT_END = 0.46;

// Only used as a fallback if the glyph probe below fails
const FALLBACK_STROKE_X_RATIO = 0.15;
const FALLBACK_STROKE_Y_RATIO = 0.5;

const fragments = [
  { text: "BUILD", className: "left-[8%] top-[34%]" },
  { text: "BEYOND", className: "right-[10%] top-[30%]" },
  { text: "IDEAS / INTO / IMPACT", className: "left-[12%] bottom-[30%]" },
  { text: "CODE · COMPETE · CREATE", className: "right-[8%] bottom-[28%]" },
  { text: "SHDWN_", className: "left-[25%] top-[24%]" },
  { text: "NIT DGP / 2027", className: "right-[24%] bottom-[20%]" },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const range = (p: number, start: number, end: number) => clamp01((p - start) / (end - start));

/**
 * Rasterises a single glyph on an offscreen canvas using the SAME font the SVG
 * text is using, then scans the pixels to find the real geometry of the
 * glyph's left stem. This makes the zoom anchor independent of browser-specific
 * tspan bounding boxes, baseline handling, letter-spacing and font differences.
 *
 * All returned values are in canvas pixels at PROBE_SIZE px font size.
 */
const PROBE_SIZE = 400;

type GlyphProbe = {
  stemCenterX: number; // stem centre, measured from glyph origin (pen position)
  stemWidth: number; // width of the left stem at mid height
  stemHalfHeight: number; // vertical half-extent of the stem at its centre line
  inkCenterOffset: number; // (ascent - descent) / 2, baseline -> ink centre
};

function probeGlyph(
  char: string,
  family: string,
  weight: string,
  style: string
): GlyphProbe | null {
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;

    const font = `${style} ${weight} ${PROBE_SIZE}px ${family}`;
    ctx.font = font;
    const m = ctx.measureText(char);

    const abl = m.actualBoundingBoxLeft;
    const abr = m.actualBoundingBoxRight;
    const asc = m.actualBoundingBoxAscent;
    const desc = m.actualBoundingBoxDescent;

    const pad = 8;
    const cw = Math.ceil(abl + abr) + pad * 2;
    const ch = Math.ceil(asc + desc) + pad * 2;
    if (cw <= pad * 2 || ch <= pad * 2) return null;

    canvas.width = cw;
    canvas.height = ch;

    // resizing a canvas resets its state
    ctx.font = font;
    ctx.fillStyle = "#000";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";

    const originX = pad + abl;
    const baselineY = pad + asc;
    ctx.fillText(char, originX, baselineY);

    const cy = Math.round(baselineY - (asc - desc) / 2);
    const row = ctx.getImageData(0, cy, cw, 1).data;

    let s = -1;
    for (let x = 0; x < cw; x++) {
      if (row[x * 4 + 3] > 127) {
        s = x;
        break;
      }
    }
    if (s < 0) return null;

    let e = s;
    while (e + 1 < cw && row[(e + 1) * 4 + 3] > 127) e++;

    const stemWidth = e - s + 1;
    const cx = Math.floor((s + e + 1) / 2);

    const col = ctx.getImageData(cx, 0, 1, ch).data;
    let top = cy;
    while (top - 1 >= 0 && col[(top - 1) * 4 + 3] > 127) top--;
    let bottom = cy;
    while (bottom + 1 < ch && col[(bottom + 1) * 4 + 3] > 127) bottom++;

    const stemHalfHeight = Math.min(cy - top, bottom - cy);
    if (stemWidth < 2 || stemHalfHeight < 2) return null;

    return {
      stemCenterX: (s + e + 1) / 2 - originX,
      stemWidth,
      stemHalfHeight,
      inkCenterOffset: (asc - desc) / 2,
    };
  } catch {
    return null;
  }
}

export default function ShowdownTransition() {
  const portalRef = useRef<HTMLAnchorElement>(null);
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const targetORef = useRef<SVGTSpanElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const fragmentRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    const track = trackRef.current;
    const stage = stageRef.current;
    const svg = svgRef.current;
    const textEl = textRef.current;
    const targetO = targetORef.current;
    const eyebrow = eyebrowRef.current;
    const hint = hintRef.current;
    const fragmentEls = fragmentRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));

    if (!track || !stage || !svg || !textEl || !targetO || !eyebrow || !hint) return;

    const easeZoom = gsap.parseEase("power1.inOut");

    const state = { p: 0 };
    let metrics = { w: 1, h: 1, ox: 0.5, oy: 0.5, maxZoom: 180 };

    const measure = () => {
      // Use the SVG's own box so user space == CSS pixels (viewBox 0 0 w h)
      const svgRect = svg.getBoundingClientRect();
      const w = Math.max(1, Math.round(svgRect.width || stage.clientWidth));
      const h = Math.max(1, Math.round(svgRect.height || stage.clientHeight));

      // Reset to 1:1 user space before reading any glyph geometry
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      textEl.setAttribute("x", String(w * 0.5));
      textEl.setAttribute("y", String(h * 0.5));

      const cs = getComputedStyle(textEl);
      const fontSize = parseFloat(cs.fontSize) || 100;
      const probe = probeGlyph(
        WORD[TARGET_O_INDEX],
        cs.fontFamily,
        cs.fontWeight,
        cs.fontStyle
      );

      let ox = w * 0.5;
      let oy = h * 0.5;
      let maxZoom = 180;

      if (probe) {
        const k = fontSize / PROBE_SIZE;

        // Put the ink-centre of the "O" exactly on the vertical centre of the
        // stage using an explicit alphabetic baseline (engine independent).
        const baselineY = h * 0.5 + probe.inkCenterOffset * k;
        textEl.setAttribute("y", String(baselineY));

        // Exact pen position of the target glyph in user space.
        let originX: number | null = null;
        try {
          originX = textEl.getStartPositionOfChar(TARGET_O_INDEX).x;
        } catch {
          originX = null;
        }

        if (originX !== null && Number.isFinite(originX)) {
          ox = originX + probe.stemCenterX * k;
          oy = h * 0.5;

          const stemW = probe.stemWidth * k;
          const stemHalfH = probe.stemHalfHeight * k;
          const maxDistX = Math.max(ox, w - ox);
          const maxDistY = Math.max(oy, h - oy);

          // Zoom until the stem is guaranteed to cover the farthest screen edge
          const needed = Math.max(maxDistX / (stemW * 0.5), maxDistY / stemHalfH) * 2;
          maxZoom = Math.min(600, Math.max(40, needed));
        } else {
          // fall through to bbox estimate below
          const stageRect = stage.getBoundingClientRect();
          const oRect = targetO.getBoundingClientRect();
          if (oRect.width > 0 && oRect.height > 0) {
            ox = oRect.left - stageRect.left + oRect.width * FALLBACK_STROKE_X_RATIO;
            oy = oRect.top - stageRect.top + oRect.height * FALLBACK_STROKE_Y_RATIO;
          }
          maxZoom = 220;
        }
      } else {
        // Fallback: legacy bounding-box estimate
        const stageRect = stage.getBoundingClientRect();
        const oRect = targetO.getBoundingClientRect();
        let oW = w / WORD.length;
        let oH = h * 0.2;
        if (oRect.width > 0 && oRect.height > 0) {
          oW = oRect.width;
          oH = oRect.height;
          ox = oRect.left - stageRect.left + oW * FALLBACK_STROKE_X_RATIO;
          oy = oRect.top - stageRect.top + oH * FALLBACK_STROKE_Y_RATIO;
        }
        const maxDistX = Math.max(ox, w - ox);
        const maxDistY = Math.max(oy, h - oy);
        maxZoom = Math.min(
          320,
          Math.max(maxDistX / (oW * 0.045), maxDistY / (oH * 0.14), 140)
        );
      }

      metrics = { w, h, ox, oy, maxZoom };
    };

    const render = (p: number) => {
      // 1. Reveal: the word is hidden at first (blank space), then fades in.
      //    Opacity is used instead of display:none so glyph geometry stays measurable.
      const reveal = easeZoom(range(p, REVEAL_START, REVEAL_END));
      svg.style.opacity = String(reveal);
      svg.style.transform = reveal >= 1 ? "" : `translate3d(0, ${(1 - reveal) * 32}px, 0)`;

      // 2. Fixed-point vector viewBox zoom: (ox, oy) stays locked at the exact same screen pixel.
      //    Zoom only starts once the word is fully revealed.
      const zoomT = easeZoom(range(p, REVEAL_END, ZOOM_END));
      const zoom = Math.pow(metrics.maxZoom, zoomT);

      const vbW = metrics.w / zoom;
      const vbH = metrics.h / zoom;
      const vbX = metrics.ox * (1 - 1 / zoom);
      const vbY = metrics.oy * (1 - 1 / zoom);
      svg.setAttribute("viewBox", `${vbX} ${vbY} ${vbW} ${vbH}`);

      // 3. Seamless handoff to the light section below once the white stem fills the screen
      const whiteout = easeZoom(range(p, 0.88, 0.98));
      if (whiteout <= 0.001) {
        stage.style.backgroundColor = "";
        stage.style.backgroundImage = "";
      } else {
        const channel = Math.round(8 + (255 - 8) * whiteout);
        stage.style.backgroundImage = "none";
        stage.style.backgroundColor = `rgb(${channel}, ${channel}, ${channel})`;
      }

      // 4. Corner texts are visible while the space is blank, then leave as the zoom begins
      const cornerOut = range(p, CORNER_OUT_START, CORNER_OUT_END);
      stage.style.setProperty("--portal", String(1 - cornerOut));
      const portal = portalRef.current;
      if (portal) portal.hidden = p > REVEAL_START + .04;
      eyebrow.style.opacity = String(1 - cornerOut);
      eyebrow.style.transform = `translate3d(0, ${-24 * cornerOut}px, 0)`;

      hint.style.opacity = String(1 - cornerOut);
      hint.style.transform = `translate3d(0, ${24 * cornerOut}px, 0)`;

      // 5. Ambient fragments drift in once the corner texts are leaving, then clear out
      fragmentEls.forEach((el, index) => {
        const offset = index * 0.015;
        const enter = range(p, 0.3 + offset, 0.44 + offset);
        const exit = range(p, 0.5 + offset, 0.66 + offset);
        const opacity = 0.5 * enter * (1 - exit);
        const y = lerp(24, 0, enter) - 48 * exit;
        const rot = (index % 2 ? 2 : -2) * (1 - enter);
        el.style.opacity = String(opacity);
        el.style.transform = `translate3d(0, ${y}px, 0) rotate(${rot}deg)`;
      });
    };

    measure();
    render(0);

    const media = gsap.matchMedia();
    let cancelled = false;

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const tween = gsap.to(state, {
        p: 1,
        ease: "none",
        onUpdate: () => render(state.p),
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.35,
          invalidateOnRefresh: true,
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
      };
    });

    // No scroll animation for reduced motion, so just show the word statically
    media.add("(prefers-reduced-motion: reduce)", () => {
      svg.style.opacity = "1";
      svg.style.transform = "";
      return () => render(state.p);
    });

    const remeasure = () => {
      if (cancelled) return;
      measure();
      render(state.p);
      ScrollTrigger.refresh();
    };

    const resizeObserver = new ResizeObserver(remeasure);
    resizeObserver.observe(stage);

    // Make sure the real font is loaded before probing glyph geometry,
    // otherwise the fallback font's "O" would be measured.
    const cs = getComputedStyle(textEl);
    const fontSpec = `${cs.fontStyle} ${cs.fontWeight} ${PROBE_SIZE}px ${cs.fontFamily}`;
    document.fonts
      ?.load(fontSpec, WORD)
      .catch(() => undefined)
      .finally(() => document.fonts?.ready.then(remeasure));

    return () => {
      cancelled = true;
      resizeObserver.disconnect();
      media.revert();
    };
  }, []);

  const beforeO = WORD.slice(0, TARGET_O_INDEX);
  const targetChar = WORD[TARGET_O_INDEX];
  const afterO = WORD.slice(TARGET_O_INDEX + 1);

  return (
    <section
      ref={trackRef}
      className="showdown-transition relative z-20 h-[420svh] motion-reduce:h-[100svh]"
    >
      <div
        ref={stageRef}
        className="showdown-transition-stage sticky top-0 h-[100svh] min-h-[560px] w-full overflow-hidden"
      >
        <div className="showdown-transition-grain pointer-events-none absolute inset-0" aria-hidden="true" />

        <div className="showdown-transition-fragments pointer-events-none absolute inset-0 z-20" aria-hidden="true">
          {fragments.map((fragment, index) => (
            <span
              key={fragment.text}
              ref={(node) => {
                fragmentRefs.current[index] = node;
              }}
              className={`absolute ${fragment.className} font-mono text-[clamp(.55rem,1vw,.8rem)] uppercase tracking-[.42em] text-violet-200/75 opacity-0`}
            >
              {fragment.text}
            </span>
          ))}
        </div>

        <a ref={portalRef} className="verse-entry" href="/verse">
          <span>Enter MUKTIverse ↗</span>
        </a>

        {/* Top-left corner text */}
        <p
          ref={eyebrowRef}
          className="showdown-corner-text pointer-events-none absolute left-[4vw] top-[clamp(5rem,12vh,10rem)] z-20 text-left text-[clamp(1.7rem,5.2vw,6rem)] font-black uppercase leading-[.82] tracking-[-.065em] text-[#f1f1f1] sm:top-[clamp(6rem,14vh,10rem)] sm:text-[clamp(2.25rem,5.2vw,6rem)]"
        >
          Outcode
          <br />
          <span className="text-[#a77bff]">The Creator.</span>
        </p>

        {/* Bottom-right corner text */}
        <p
          ref={hintRef}
          className="showdown-corner-text pointer-events-none absolute bottom-[5vh] right-[4vw] z-20 text-right text-[clamp(1.7rem,5.2vw,6rem)] font-black uppercase leading-[.82] tracking-[-.065em] text-[#f1f1f1] sm:bottom-[8vh] sm:text-[clamp(2.25rem,5.2vw,6rem)]"
        >
          Code.Bleed.
          <br />
          <span className="text-[#a77bff]">Repeat.</span>
        </p>

        {/* The word starts hidden (opacity-0) and is revealed on scroll */}
        <svg
          ref={svgRef}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full select-none opacity-0"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={WORD}
        >
          <text
            ref={textRef}
            textAnchor="middle"
            dominantBaseline="alphabetic"
            textRendering="geometricPrecision"
            fontWeight="900"
            className="showdown-transition-title fill-white text-[clamp(1.25rem,8vw,7.2rem)] font-black uppercase leading-none tracking-[-.075em] sm:text-[clamp(2rem,8vw,7.2rem)]"
          >
            <tspan>{beforeO}</tspan>
            <tspan ref={targetORef}>{targetChar}</tspan>
            <tspan>{afterO}</tspan>
          </text>
        </svg>

        <span className="pointer-events-none absolute bottom-6 left-6 z-20 font-mono text-[9px] tracking-[.35em] text-white/30">
          03 / FEATURED EVENT
        </span>
        <span className="pointer-events-none absolute bottom-6 right-6 z-20 hidden sm:block font-mono text-[9px] tracking-[.35em] text-white/30">
          CODE / BUILD / COMPETE
        </span>
      </div>
    </section>
  );
}
