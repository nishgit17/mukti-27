"use client";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import ShowdownTransition from "@/components/showdown/ShowdownTransition";

export default function Showdown() {
  return (
    <section id="showdown" className="showdown-feature relative z-20 scroll-mt-0">
      <ShowdownTransition />
      <div className="showdown-feature-content mx-auto max-w-7xl scroll-mt-28 px-6 py-24 sm:px-12 lg:px-20">
        <p className="section-kicker"><span>03</span> Featured event</p>
        <h2 className="section-title mt-6 text-[clamp(3.5rem,9vw,8rem)]">Showdownn</h2>
        <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.3fr_.8fr]">
          <a href="https://showdownn.nitdgplug.org/" target="_blank" rel="noreferrer" className="showdown-image group relative block overflow-visible">
            <Image src="/images/showdown-logo-bgrem.png" alt="Showdown hackathon" width={700} height={700} className="showdown-logo-negative aspect-square w-full object-contain p-[8%] transition duration-700 group-hover:scale-[1.03]" />
            <span className="absolute bottom-5 left-5 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-[9px] uppercase tracking-[.3em]">12H / Offline / 3 domains</span>
          </a>
          <div className="showdown-copy lg:pl-8"><p className="showdown-copy-kicker mb-5 text-[9px] uppercase tracking-[.45em]">NIT DGP / Hackathon</p><p className="showdown-copy-description max-w-lg text-sm leading-7">Showdownn is NIT Durgapur’s only-premier hackathon, uniting bright minds to tackle real-world challenges in Healthcare and Finance. Compete with top-talented individuals, innovate with purpose, and showcase your skills in an intense 12-hour offline hackathon. With two domains and six problem statements, this hackathon is designed to push boundaries. Join us to code, create, and conquer!</p><a className="showdown-copy-link mt-8 inline-flex items-center gap-3 rounded-full border px-6 py-3 text-xs uppercase tracking-[.2em] hover:bg-violet-500/10" href="https://showdownn.nitdgplug.org/" target="_blank" rel="noreferrer">Website <ArrowUpRight size={15}/></a></div>
        </div>
      </div>
    </section>
  );
}