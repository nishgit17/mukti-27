"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

const shirtViews = [
  {
    side: "Front",
    src: "/images/merch-front.png",
    width: 655,
    height: 686,
    alt: "Front of the black MUKTI 2027 T-shirt, with a small chest emblem and sleeve details",
    detail: "Quiet mark. Violet details.",
    index: "01",
  },
  {
    side: "Back",
    src: "/images/merch-back.png",
    width: 595,
    height: 686,
    alt: "Back of the black MUKTI T-shirt, with a large MUKTI graphic and creator slogan",
    detail: "Make noise. Build things.",
    index: "02",
  },
];

export default function MerchShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, [0, 1], ["0%", "-50%"]);

  return (
    <section
      ref={sectionRef}
      id="merch"
      aria-label="MUKTI merchandise"
      className="merch-scroll-section relative h-[200vh] scroll-mt-0 border-y border-white/[.07]"
    >
      <div className="merch-scroll-sticky sticky top-0 h-screen overflow-hidden">
        <motion.div className="merch-scroll-rail flex h-full w-[200%]" style={{ x }}>
          {shirtViews.map((shirt) => (
            <article key={shirt.side} className="merch-scroll-panel relative flex h-full w-1/2 shrink-0 items-center">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_48%,rgba(116,69,164,.16),transparent_42%)]" />
              <div className="relative mx-auto grid w-full max-w-7xl items-center gap-8 px-6 pb-8 pt-28 sm:px-12 lg:grid-cols-[.8fr_1.2fr] lg:gap-16 lg:px-20">
                <div className="relative z-10 text-center lg:text-left">
                  <p className="section-kicker justify-center lg:justify-start"><span>08</span> MUKTI / Merch</p>
                  <h2 className="section-title mt-7">Wear the<br className="hidden lg:block" /> signal.</h2>
                  <p className="mx-auto mt-6 max-w-lg text-sm leading-7 text-[#c9c2cf] sm:text-base lg:mx-0">
                    The MUKTI 2027 tee, shown front and back. Silver marks meet the violet Showdown artwork.
                  </p>
                  <div className="mt-8 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.32em] text-white/45 lg:justify-start">
                    <span className="h-px w-9 bg-[#9b73b7]/60" />Code · Bleed · Repeat<span className="h-px w-9 bg-[#9b73b7]/60" />
                  </div>
                  <div className="mt-10 flex items-center justify-center gap-3 text-[9px] uppercase tracking-[.3em] text-white/35 lg:justify-start">
                    <span className="text-violet-300">{shirt.index}</span><span className="h-px w-10 bg-violet-400/50" />
                    {shirt.side} view
                  </div>
                </div>

                <div className="relative z-10 mx-auto w-full max-w-[680px]">
                  <div className={`merch-model-stage merch-model-stage-${shirt.side.toLowerCase()} relative grid min-h-[42vh] place-items-center`}>
                    <div className="merch-model-aura pointer-events-none absolute left-1/2 top-1/2 h-[64%] w-[54%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-300/20 blur-[70px]" />
                    <Image
                      src={shirt.src}
                      alt={shirt.alt}
                      width={shirt.width}
                      height={shirt.height}
                      priority
                      className="merch-model-image relative z-10 h-auto max-h-[42vh] w-full object-contain md:max-h-[68vh]"
                    />
                  </div>
                  <div className="mt-5 flex items-center justify-between px-1">
                    <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">{shirt.side}</h3>
                    <p className="text-right text-xs tracking-wide text-white/45">{shirt.detail}</p>
                  </div>
                </div>
              </div>
              <p className="absolute bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] uppercase tracking-[.35em] text-white/30">
                Scroll to explore <span className="ml-2 text-violet-300">↓</span>
              </p>
            </article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
