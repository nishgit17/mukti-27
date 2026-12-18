"use client";

import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Download, ShoppingBag, Sparkles } from "lucide-react";
import MerchImageZoom from "@/components/merch/MerchImageZoom";
import "./merch-pass.css";

export type MerchSize = "S" | "M" | "L" | "XL" | "XXL";

export interface MerchPassCardProps {
  orderCode: string;
  buyerName: string;
  subtitle: string;
  quantity: number;
  totalPaise: number;
  assignedSizes: { label: MerchSize; count: number }[];
  upiReference: string;
  passLabel?: string;
}

interface MerchOrderPassProps extends MerchPassCardProps {
  paymentVerificationPending: boolean;
  celebrate: boolean;
  saving: boolean;
  canStartNewOrder?: boolean;
  onStartNewOrder: () => void;
}

const formatINR = (paise: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

export function SignalBurst({ active }: { active: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, rect.width);
    const h = Math.max(320, rect.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ["#7C5CFF", "#5CE1FF", "#A99BFF", "#F2F3F7", "#FF5C8A"];
    const sparks = Array.from({ length: 64 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 64 + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 5.8;
      return {
        x: w * 0.5,
        y: h * 0.26,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        size: 2 + Math.random() * 3.5,
        color: colors[i % colors.length],
        life: 1,
        decay: 0.012 + Math.random() * 0.01,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
      };
    });

    let raf = 0;
    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const s of sparks) {
        if (s.life <= 0) continue;
        alive = true;
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.11;
        s.vx *= 0.985;
        s.rot += s.vrot;
        s.life -= s.decay;
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.fillRect(-s.size / 2, -s.size / 2, s.size, s.size * 0.65);
        ctx.restore();
      }
      if (alive) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  if (!active) return null;
  return <canvas ref={ref} className="merch-burst-canvas" aria-hidden="true" />;
}

function buildBarcodeBars(seed: string) {
  const src = seed || "MKT-2027";
  const bars: number[] = [];
  for (let i = 0; i < 28; i++) {
    const code = src.charCodeAt(i % src.length);
    bars.push(((code * (i + 3)) % 3) + 1);
  }
  return bars;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

export async function downloadMerchPassPng({
  orderCode,
  buyerName,
  subtitle,
  quantity,
  totalPaise,
  assignedSizes,
  upiReference,
  passLabel = "MUKTI 2027 · MERCH PASS",
}: MerchPassCardProps) {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      /* Proceed with fallback fonts if font loading fails. */
    }
  }

  const shirtImg = await loadImage("/images/merch-front.png");

  const W = 1120;
  const H = 620;
  const pad = 40;
  const cardX = pad;
  const cardY = pad;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  const cardR = 32;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Outer backdrop
  ctx.fillStyle = "#05060a";
  ctx.fillRect(0, 0, W, H);

  // Outer violet drop halo behind pass
  const outerHalo = ctx.createRadialGradient(W * 0.5, H * 0.5, 120, W * 0.5, H * 0.5, 580);
  outerHalo.addColorStop(0, "rgba(124, 92, 255, 0.2)");
  outerHalo.addColorStop(1, "transparent");
  ctx.fillStyle = outerHalo;
  ctx.fillRect(0, 0, W, H);

  // Clip to rounded pass card
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardR);
  ctx.clip();

  // Base gradient matching .merch-pass
  const baseGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  baseGrad.addColorStop(0, "#101222");
  baseGrad.addColorStop(1, "#070912");
  ctx.fillStyle = baseGrad;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Top-left violet glow
  const glowA = ctx.createRadialGradient(cardX + cardW * 0.14, cardY + 20, 10, cardX + cardW * 0.14, cardY + 20, 560);
  glowA.addColorStop(0, "rgba(124, 92, 255, 0.25)");
  glowA.addColorStop(1, "transparent");
  ctx.fillStyle = glowA;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Bottom-right cyan glow
  const glowB = ctx.createRadialGradient(cardX + cardW * 0.92, cardY + cardH * 0.95, 10, cardX + cardW * 0.92, cardY + cardH * 0.95, 480);
  glowB.addColorStop(0, "rgba(92, 225, 255, 0.17)");
  glowB.addColorStop(1, "transparent");
  ctx.fillStyle = glowB;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  // Subtle holographic foil sweep
  const foil = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH * 0.75);
  foil.addColorStop(0.2, "transparent");
  foil.addColorStop(0.46, "rgba(255, 255, 255, 0.06)");
  foil.addColorStop(0.52, "rgba(92, 225, 255, 0.09)");
  foil.addColorStop(0.72, "transparent");
  ctx.fillStyle = foil;
  ctx.fillRect(cardX, cardY, cardW, cardH);

  ctx.restore();

  // Card border
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, cardR);
  ctx.strokeStyle = "rgba(169, 155, 255, 0.44)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const innerX = cardX + 42;
  const innerRight = cardX + cardW - 42;

  // Top row: glowing cyan dot + label
  const topY = cardY + 56;
  ctx.save();
  ctx.beginPath();
  ctx.arc(innerX + 7, topY - 4, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = "#5CE1FF";
  ctx.shadowColor = "#5CE1FF";
  ctx.shadowBlur = 16;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#a99bff";
  ctx.font = '500 17px "Space Mono", ui-monospace, monospace';
  ctx.fillText(passLabel, innerX + 26, topY + 2);

  // Top-right order code pill
  const codeText = orderCode || "MKT-2027";
  ctx.font = '700 18px "Space Mono", ui-monospace, monospace';
  const codeW = ctx.measureText(codeText).width;
  const pillW = codeW + 44;
  const pillH = 42;
  const pillX = innerRight - pillW;
  const pillY = topY - 24;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 999);
  ctx.fillStyle = "rgba(92, 225, 255, 0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(92, 225, 255, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#dff9ff";
  ctx.textBaseline = "middle";
  ctx.fillText(codeText, pillX + 22, pillY + pillH / 2 + 1);
  ctx.restore();

  // Middle row: tee thumbnail frame
  const bodyY = cardY + 120;
  const thumbW = 164;
  const thumbH = 180;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(innerX, bodyY, thumbW, thumbH, 24);
  const thumbGrad = ctx.createRadialGradient(innerX + thumbW / 2, bodyY + thumbH * 0.45, 8, innerX + thumbW / 2, bodyY + thumbH * 0.45, 110);
  thumbGrad.addColorStop(0, "rgba(124, 92, 255, 0.24)");
  thumbGrad.addColorStop(1, "rgba(5, 6, 12, 0.94)");
  ctx.fillStyle = thumbGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(200, 205, 255, 0.18)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (shirtImg) {
    ctx.clip();
    const padImg = 12;
    const availW = thumbW - padImg * 2;
    const availH = thumbH - padImg * 2;
    const scale = Math.min(availW / shirtImg.width, availH / shirtImg.height);
    const dw = shirtImg.width * scale;
    const dh = shirtImg.height * scale;
    ctx.shadowColor = "rgba(0, 0, 0, 0.48)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(shirtImg, innerX + (thumbW - dw) / 2, bodyY + (thumbH - dh) / 2, dw, dh);
  }
  ctx.restore();

  // Middle row right: buyer info + size pills
  const infoX = innerX + thumbW + 30;
  const infoMaxW = innerRight - infoX;

  ctx.fillStyle = "#6d7390";
  ctx.font = '500 15px "Space Mono", ui-monospace, monospace';
  ctx.fillText("ISSUED TO", infoX, bodyY + 26);

  ctx.fillStyle = "#ffffff";
  ctx.font = '700 32px "Inter", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, buyerName, infoMaxW), infoX, bodyY + 70);

  ctx.fillStyle = "#9a9fb5";
  ctx.font = '400 20px "Inter", system-ui, sans-serif';
  ctx.fillText(fitText(ctx, subtitle, infoMaxW), infoX, bodyY + 106);

  // Size chips
  let chipX = infoX;
  const chipY = bodyY + 132;
  const chipH = 38;
  ctx.font = '500 17px "Space Mono", ui-monospace, monospace';
  for (const { label, count } of assignedSizes) {
    const labelTxt = `${label} × ${count}`;
    const chipW = ctx.measureText(labelTxt).width + 32;
    if (chipX + chipW > innerRight) break;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(chipX, chipY, chipW, chipH, 999);
    ctx.fillStyle = "rgba(124, 92, 255, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(169, 155, 255, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#f0ebf8";
    ctx.textBaseline = "middle";
    ctx.fillText(labelTxt, chipX + 16, chipY + chipH / 2 + 1);
    ctx.restore();
    chipX += chipW + 12;
  }

  // Dashed divider
  const divY = cardY + 344;
  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([7, 7]);
  ctx.moveTo(innerX, divY);
  ctx.lineTo(innerRight, divY);
  ctx.strokeStyle = "rgba(200, 205, 255, 0.2)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  // Bottom left: total + UTR
  ctx.fillStyle = "#6d7390";
  ctx.font = '500 15px "Space Mono", ui-monospace, monospace';
  ctx.fillText(`TOTAL · ${quantity} ${quantity === 1 ? "TEE" : "TEES"}`, innerX, divY + 42);

  ctx.fillStyle = "#ffffff";
  ctx.font = '800 50px "Syne", system-ui, sans-serif';
  ctx.fillText(`₹${formatINR(totalPaise)}`, innerX, divY + 102);

  if (upiReference) {
    ctx.fillStyle = "#a99bff";
    ctx.font = '500 17px "Space Mono", ui-monospace, monospace';
    ctx.fillText(fitText(ctx, `UTR · ${upiReference}`, 520), innerX, divY + 138);
  }

  // Bottom right: signal barcode matching UI
  const bars = buildBarcodeBars(orderCode);
  const barGap = 4;
  const totalBarW = bars.reduce((sum, b) => sum + b * 3.8, 0) + (bars.length - 1) * barGap;
  let bx = innerRight - totalBarW;
  const barH = 56;
  const barY = divY + 84;
  const barGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
  barGrad.addColorStop(0, "#f2f3f7");
  barGrad.addColorStop(1, "#a99bff");

  ctx.save();
  ctx.globalAlpha = 0.78;
  ctx.fillStyle = barGrad;
  for (const w of bars) {
    const bw = w * 3.8;
    ctx.beginPath();
    ctx.roundRect(bx, barY, bw, barH, 2);
    ctx.fill();
    bx += bw + barGap;
  }
  ctx.restore();

  const link = document.createElement("a");
  link.download = `mukti-merch-${orderCode || "pass"}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function MerchPassCard({
  orderCode,
  buyerName,
  subtitle,
  quantity,
  totalPaise,
  assignedSizes,
  upiReference,
  passLabel = "MUKTI 2027 · MERCH PASS",
}: MerchPassCardProps) {
  const [copied, setCopied] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: 50, my: 25 });
  const bars = buildBarcodeBars(orderCode);

  const handleMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 12,
      ry: (x - 0.5) * 14,
      mx: Math.round(x * 100),
      my: Math.round(y * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, mx: 50, my: 25 });

  const copyCode = async () => {
    if (!orderCode) return;
    try {
      await navigator.clipboard.writeText(orderCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard permissions may be unavailable. */
    }
  };

  return (
    <div
      className="merch-pass"
      onPointerMove={handleMove}
      onPointerLeave={resetTilt}
      style={{
        "--rx": `${tilt.rx}deg`,
        "--ry": `${tilt.ry}deg`,
        "--mx": `${tilt.mx}%`,
        "--my": `${tilt.my}%`,
      } as CSSProperties}
    >
      <div className="merch-pass-foil" aria-hidden="true" />

      <div className="merch-pass-top">
        <span className="merch-pass-badge">
          <i aria-hidden="true" /> {passLabel}
        </span>
        <button
          type="button"
          className="merch-pass-copy"
          onClick={() => void copyCode()}
          aria-label={`Copy order code ${orderCode}`}
        >
          <span>{orderCode}</span>
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
      </div>

      <div className="merch-pass-body">
        <div className="merch-pass-thumb">
          <MerchImageZoom src="/images/merch-front.png" alt="MUKTI T-shirt, front view" imageClassName="object-contain" />
        </div>

        <div className="merch-pass-info">
          <small>ISSUED TO</small>
          <strong>{buyerName}</strong>
          <span>{subtitle}</span>
          <div className="merch-size-chips">
            {assignedSizes.map(({ label, count }) => (
              <span className="merch-size-chip" key={label}>{label} × {count}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="merch-pass-foot">
        <div>
          <small>TOTAL · {quantity} {quantity === 1 ? "TEE" : "TEES"}</small>
          <b>₹{formatINR(totalPaise)}</b>
          {upiReference && <span className="merch-pass-utr">UTR · {upiReference}</span>}
        </div>

        <div className="merch-pass-barcode" aria-hidden="true">
          {bars.map((w, idx) => (
            <i key={idx} style={{ width: `${w * 2}px` }} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function MerchOrderPass({
  orderCode,
  buyerName,
  subtitle,
  quantity,
  totalPaise,
  assignedSizes,
  upiReference,
  passLabel = "MUKTI 2027 · MERCH PASS",
  paymentVerificationPending,
  celebrate,
  saving,
  canStartNewOrder = true,
  onStartNewOrder,
}: MerchOrderPassProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadMerchPassPng({
        orderCode,
        buyerName,
        subtitle,
        quantity,
        totalPaise,
        assignedSizes,
        upiReference,
        passLabel,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="register-complete merch-complete-stage" role="status" aria-live="polite">
      <SignalBurst active={celebrate} />

      <div className="merch-complete-head">
        <span className="register-complete-mark"><Sparkles size={21} /></span>
        <span className="register-step">MUKTI 2027 · SIGNAL LOCKED IN</span>
      </div>

      <h3>Your merch is<br /><em>confirmed.</em></h3>
      <p>Your collector pass is issued below and saved in the database. Show your order code at the NIT Durgapur merch desk.</p>

      <MerchPassCard
        orderCode={orderCode}
        buyerName={buyerName}
        subtitle={subtitle}
        quantity={quantity}
        totalPaise={totalPaise}
        assignedSizes={assignedSizes}
        upiReference={upiReference}
        passLabel={passLabel}
      />

      <small className="register-complete-preview">
        {paymentVerificationPending
          ? "Payment confirmation is pending organiser verification."
          : "Your merch payment has been verified."}
      </small>
      <small className="register-complete-preview merch-pass-contact">
        For any issues contact: <a href="mailto:mukti2k27@gmail.com">mukti2k27@gmail.com</a>
      </small>

      {!canStartNewOrder ? (
        <p className="merch-limit-banner">
          Maximum of 5 merch orders reached for this account. You can still download your pass above.
        </p>
      ) : null}

      <div className="merch-complete-actions">
        <button className="register-submit merch-download-btn" type="button" disabled={downloading} onClick={() => void handleDownload()}>
          <Download size={15} />
          <span>{downloading ? "Preparing pass…" : "Download merch pass"}</span>
        </button>
        {canStartNewOrder ? (
          <button className="register-secondary" type="button" disabled={saving} onClick={onStartNewOrder}>
            <ShoppingBag size={14} /> Place another order
          </button>
        ) : null}
        <Link className="register-secondary" href="/#merch">
          Back to MUKTI <ArrowUpRight size={14} />
        </Link>
      </div>
    </div>
  );
}