"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, X } from "lucide-react";
import "./merch-image-zoom.css";

type MerchView = { src: string; alt: string; label?: string };
type MerchSpec = { label: string; value: string };

type MerchImageZoomProps = {
  src: string;
  alt: string;
  triggerClassName?: string;
  imageClassName?: string;
  /** Front/back images. Enables the pager. Should include `src`. */
  views?: MerchView[];
  brand?: string;
  /** Shown after "Nº 01 —". */
  eyebrow?: string;
  title?: string;
  /** Italic second word of the title. */
  accent?: string;
  description?: string;
  specs?: MerchSpec[];
  /** Removes the white photo backdrop at runtime. Set false for transparent images. */
  knockout?: boolean;
};

const DEFAULT_SPECS: MerchSpec[] = [
  { label: "Chest", value: "Silver MUKTI 2027 crest" },
  { label: "Sleeve", value: "Code mark, violet pixel cluster" },
  { label: "Hem", value: "Violet Showdown artwork" },
];

/* ---------- white-backdrop knockout (client only, cached) ---------- */

const MAX_SIDE = 1600;
const BACKDROP_MIN = 208; // min(r,g,b) above this counts as backdrop white

function knockOutBackdrop(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return resolve(null);
        ctx.drawImage(img, 0, 0, w, h);
        const frame = ctx.getImageData(0, 0, w, h);
        const d = frame.data;

        const isLight = (p: number) => Math.min(d[p * 4], d[p * 4 + 1], d[p * 4 + 2]) > BACKDROP_MIN;
        const gone = new Uint8Array(w * h);
        const stack = new Int32Array(w * h);
        let sp = 0;
        const push = (p: number) => {
          if (!gone[p] && isLight(p)) {
            gone[p] = 1;
            stack[sp++] = p;
          }
        };
        for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
        for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (sp) {
          const p = stack[--sp];
          const x = p % w;
          const y = (p - x) / w;
          if (x > 0) push(p - 1);
          if (x < w - 1) push(p + 1);
          if (y > 0) push(p - w);
          if (y < h - 1) push(p + w);
        }
        for (let p = 0; p < w * h; p++) if (gone[p]) d[p * 4 + 3] = 0;

        // Feather the 2px edge so no white fringe survives (shirt edge is black).
        const ring = new Uint8Array(w * h);
        const touches = (p: number, mask: Uint8Array) => {
          const x = p % w;
          return (x > 0 && mask[p - 1]) || (x < w - 1 && mask[p + 1]) || (p >= w && mask[p - w]) || (p < w * (h - 1) && mask[p + w]);
        };
        for (let pass = 0; pass < 2; pass++) {
          const found: number[] = [];
          for (let p = 0; p < w * h; p++) {
            if (gone[p] || ring[p]) continue;
            if (touches(p, gone) || (pass === 1 && touches(p, ring))) found.push(p);
          }
          for (const p of found) {
            ring[p] = 1;
            const i = p * 4;
            const m = Math.min(d[i], d[i + 1], d[i + 2]);
            d[i] = d[i + 1] = d[i + 2] = 0;
            d[i + 3] = Math.max(0, Math.min(255, 255 - m));
          }
        }

        ctx.putImageData(frame, 0, 0);
        canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), "image/png");
      } catch {
        resolve(null); // tainted canvas etc. -> fall back to the original image
      }
    };
    img.src = src;
  });
}

const pending = new Map<string, Promise<string | null>>();
const settled = new Map<string, string | null>();

function getCutout(src: string) {
  let job = pending.get(src);
  if (!job) {
    job = knockOutBackdrop(src).then((url) => {
      settled.set(src, url);
      return url;
    });
    pending.set(src, job);
  }
  return job;
}

function useCutout(src: string, enabled: boolean) {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!enabled || settled.has(src)) return;
    let alive = true;
    getCutout(src).then(() => alive && rerender());
    return () => { alive = false; };
  }, [src, enabled]);

  if (!enabled) return { url: src, ready: true };
  if (!settled.has(src)) return { url: src, ready: false };
  return { url: settled.get(src) ?? src, ready: true };
}

/* ---------- component ---------- */

export default function MerchImageZoom({
  src,
  alt,
  triggerClassName = "",
  imageClassName = "",
  views,
  brand = "MUKTI",
  eyebrow = "Black tee · 2027 edition",
  title = "Signal",
  accent = "Tee",
  description = "Silver marks meet the violet Showdown artwork.",
  specs = DEFAULT_SPECS,
  knockout = true,
}: MerchImageZoomProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [index, setIndex] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const list: MerchView[] = views && views.length ? views : [{ src, alt }];
  const count = list.length;
  const current = list[Math.min(index, count - 1)];
  const { url, ready } = useCutout(current.src, knockout && open);

  const warm = () => {
    if (knockout) list.forEach((v) => void getCutout(v.src));
  };

  const openZoom = () => {
    const i = list.findIndex((v) => v.src === src);
    setIndex(i < 0 ? 0 : i);
    setClosing(false);
    setOpen(true);
  };

  const close = useCallback(() => {
    if (timer.current !== undefined) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setClosing(true);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      setOpen(false);
      setClosing(false);
      triggerRef.current?.focus();
    }, reduce ? 0 : 240);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const step = useCallback((dir: 1 | -1) => setIndex((i) => (i + dir + count) % count), [count]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      else if (event.key === "ArrowRight" && count > 1) step(1);
      else if (event.key === "ArrowLeft" && count > 1) step(-1);
      else if (event.key === "Tab") {
        const nodes = dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])");
        if (!nodes || !nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };

    document.addEventListener("keydown", onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, step, count]);

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`merch-image-zoom-trigger ${triggerClassName}`}
        aria-label={`View larger: ${alt}`}
        aria-haspopup="dialog"
        onPointerEnter={warm}
        onFocus={warm}
        onClick={openZoom}
      >
        <img src={src} alt={alt} loading="lazy" className={imageClassName} />
        <span className="sr-only">Tap to view the T-shirt larger</span>
      </button>

      {open &&
        createPortal(
          <div
            ref={dialogRef}
            className={`mz-overlay${closing ? " is-closing" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={`Enlarged view: ${current.alt}`}
            onClick={(event) => {
              if (!(event.target as HTMLElement).closest("[data-keep]")) close();
            }}
          >
            <div className="mz-rock" aria-hidden="true" />

            <div className="mz-pill" data-keep>
              <span>Merch</span>
              <i aria-hidden="true" />
              <span>{current.label ?? "2027"}</span>
            </div>

            <button ref={closeRef} type="button" className="mz-close" data-keep onClick={close} aria-label="Close enlarged T-shirt view">
              <X size={20} />
            </button>

            <div className="mz-layout">
              <aside className="mz-info">
                <p className="mz-brand">
                  {brand}
                  <span>Merch</span>
                </p>

                <div className="mz-copy" data-keep>
                  <p className="mz-eyebrow">
                    Nº {pad(index + 1)} — {eyebrow}
                  </p>
                  <h2 className="mz-title">
                    {title} <em>{accent}</em>
                  </h2>
                  <p className="mz-desc">{description}</p>
                  <dl className="mz-specs">
                    {specs.map((s) => (
                      <div key={s.label}>
                        <dt>{s.label}</dt>
                        <dd>{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="mz-actions">
                    <button type="button" className="mz-back" onClick={close}>
                      <ArrowLeft size={13} /> Back to merch
                    </button>
                    {count > 1 && (
                      <div className="mz-pager" role="group" aria-label="Choose view">
                        <button type="button" onClick={() => step(-1)} aria-label="Previous view">
                          <ChevronLeft size={14} />
                        </button>
                        <span aria-live="polite">
                          {pad(index + 1)} / {pad(count)}
                        </span>
                        <button type="button" onClick={() => step(1)} aria-label="Next view">
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </aside>

              <div className="mz-stage" data-keep>
                <div className="mz-face" aria-hidden="true" />
                <div className="mz-light" aria-hidden="true" />
                <div className="mz-glow" aria-hidden="true" />
                <div className="mz-tee">
                  <img
                    key={current.src}
                    className={`mz-tee-img${ready ? " is-ready" : ""}`}
                    src={url}
                    alt={current.alt}
                    draggable={false}
                  />
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}