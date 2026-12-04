import Image from "next/image";

export default function Hero() {
  return <section className="reference-hero relative min-h-[760px] overflow-hidden px-6 pb-12 pt-32 sm:px-12 lg:px-[7.5%]">
    <div className="hero-grid absolute inset-0" />
    <div className="hero-orbit absolute right-[4%] top-[17%] h-[76vw] max-h-[560px] w-[76vw] max-w-[560px] rounded-full border border-violet-500/20"><div className="absolute inset-[12%] rounded-full border border-dashed border-white/[.08]"/><div className="absolute inset-[25%] rounded-full border border-violet-300/10"/><div className="absolute inset-[35%] rounded-full bg-violet-600/15 blur-3xl"/><div className="pointer-events-none absolute inset-0 z-[1] grid place-items-center"><Image src="/images/mukti.png" alt="MUKTI emblem" width={384} height={308} priority className="h-auto w-[68%] max-w-[384px] object-contain drop-shadow-[0_0_20px_rgba(180,130,255,.28)]" /></div></div>
    <div className="relative z-10 mx-auto flex max-w-7xl flex-col justify-between gap-16">
      <div className="flex justify-between border-b border-white/10 pb-6 pt-2 text-[9px] uppercase tracking-[.3em] text-white/45 sm:text-[10px]"><span>NIT Durgapur · Est. 2003</span><span>Open source / open future</span></div>
      <div className="relative py-3 sm:py-10">
        <p className="mb-10 inline-flex rounded-full border border-violet-500/40 px-5 py-2 text-[9px] uppercase tracking-[.5em] text-violet-300">The frontier is open</p>
        <h1 className="hero-word relative z-10 text-[clamp(4.1rem,20vw,18rem)] font-black uppercase leading-[.78] tracking-[-.09em] text-[#f1edf5]">MUKTI<span className="text-violet-500">.</span></h1>
        <div className="mt-10 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-sm leading-7 text-[#b9a9c9] sm:text-base">A gathering of makers, hackers, and open-source believers. Build beyond the expected.</p>
        </div>
      </div>
      <div className="flex justify-between border-t border-white/10 pt-5 text-[9px] uppercase tracking-[.28em] text-white/50 sm:text-[10px]"><span>Code · Build · Compete</span><span>22 — 01 — 2027</span><span>NIT Durgapur, India</span></div>
    </div>
  </section>;
}
