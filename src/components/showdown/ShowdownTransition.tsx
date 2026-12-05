"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const WORD = "SHOWDOWN";
// 2 = first "O" (SH[O]WDOWN), 5 = second "O" (SHOWD[O]WN)
const TARGET_O_INDEX = 2;

// Only used as a fallback if the glyph probe below fails
const FALLBACK_STROKE_X_RATIO = 0.15;
const FALLBACK_STROKE_Y_RATIO = 0.5;

const fragments = [
  { text: "BUILD", className: "left-[8%] top-[24%]" },
  { text: "BEYOND", className: "right-[10%] top-[20%]" },
  { text: "IDEAS / INTO / IMPACT", className: "left-[12%] bottom-[22%]" },
  { text: "CODE · COMPETE · CREATE", className: "right-[8%] bottom-[20%]" },
  { text: "SHDWN_", className: "left-[25%] top-[14%]" },
  { text: "NIT DGP / 2027", className: "right-[24%] bottom-[13%]" },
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
      // 1. Fixed-point vector viewBox zoom: (ox, oy) stays locked at the exact same screen pixel
      const zoomT = easeZoom(range(p, 0, 0.94));
      const zoom = Math.pow(metrics.maxZoom, zoomT);

      const vbW = metrics.w / zoom;
      const vbH = metrics.h / zoom;
      const vbX = metrics.ox * (1 - 1 / zoom);
      const vbY = metrics.oy * (1 - 1 / zoom);
      svg.setAttribute("viewBox", `${vbX} ${vbY} ${vbW} ${vbH}`);

      // 2. Seamless handoff to the light section below once the white stem fills the screen
      const whiteout = easeZoom(range(p, 0.88, 0.98));
      if (whiteout <= 0.001) {
        stage.style.backgroundColor = "";
        stage.style.backgroundImage = "";
      } else {
        const channel = Math.round(8 + (255 - 8) * whiteout);
        stage.style.backgroundImage = "none";
        stage.style.backgroundColor = `rgb(${channel}, ${channel}, ${channel})`;
      }

      // 3. Surrounding labels exit cleanly near the start
      const uiOut = range(p, 0.06, 0.22);
      eyebrow.style.opacity = String(1 - uiOut);
      eyebrow.style.transform = `translate3d(0, ${-18 * uiOut}px, 0)`;

      hint.style.opacity = String(1 - uiOut);
      hint.style.transform = `translate3d(0, ${14 * uiOut}px, 0)`;

      // 4. Ambient fragments drift in, then clear out
      fragmentEls.forEach((el, index) => {
        const offset = index * 0.015;
        const enter = range(p, offset, 0.18 + offset);
        const exit = range(p, 0.26 + offset, 0.44 + offset);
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
      className="showdown-transition relative z-20 h-[320svh] border-y border-white/[.06] motion-reduce:h-[100svh]"
    >
      <div
        ref={stageRef}
        className="showdown-transition-stage sticky top-0 grid h-[100svh] min-h-[560px] w-full place-items-center overflow-hidden"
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

        <svg
          ref={svgRef}
          className="pointer-events-none absolute inset-0 z-30 h-full w-full select-none"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={WORD}
        >
          <text
            ref={textRef}
            textAnchor="middle"
            dominantBaseline="alphabetic"
            textRendering="geometricPrecision"
            className="showdown-transition-title fill-white text-[clamp(3.4rem,15.2vw,13.5rem)] font-black uppercase leading-none tracking-[-.075em]"
          >
            <tspan>{beforeO}</tspan>
            <tspan ref={targetORef}>{targetChar}</tspan>
            <tspan>{afterO}</tspan>
          </text>
        </svg>

        <div className="pointer-events-none relative z-20 flex w-full items-center justify-center px-5">
          <p
            ref={eyebrowRef}
            className="absolute inset-x-0 bottom-full mb-7 text-center font-mono text-[9px] uppercase tracking-[.55em] text-violet-300/75 sm:text-[10px]"
          >
            03 / Featured event · NIT DGP
          </p>

          <div
            aria-hidden="true"
            className="invisible whitespace-nowrap text-[clamp(3.4rem,15.2vw,13.5rem)] font-black uppercase leading-none tracking-[-.075em]"
          >
            {WORD}
          </div>

          <p
            ref={hintRef}
            className="absolute inset-x-0 top-full mt-10 text-center font-mono text-[9px] uppercase tracking-[.38em] text-white/40"
          >
            Scroll to enter <span className="ml-2 text-violet-300">↓</span>
          </p>
        </div>

        <span className="pointer-events-none absolute bottom-6 left-6 z-20 font-mono text-[9px] tracking-[.35em] text-white/30">
          MUKTI 2027
        </span>
        <span className="pointer-events-none absolute bottom-6 right-6 z-20 font-mono text-[9px] tracking-[.35em] text-white/30">
          CODE / BUILD / COMPETE
        </span>
      </div>
    </section>
  );
}