import Image from "next/image";
import Link from "next/link";

const shirtViews = [
  {
    side: "Front",
    src: "/images/merch-front.png",
    width: 655,
    height: 686,
    alt: "Front of the black MUKTI 2027 T-shirt, with a small chest emblem and sleeve details",
    detail: "Quiet mark. Violet details.",
  },
  {
    side: "Back",
    src: "/images/merch-back.png",
    width: 595,
    height: 686,
    alt: "Back of the black MUKTI T-shirt, with a large MUKTI graphic and creator slogan",
    detail: "Make noise. Build things.",
  },
];

export default function MerchShowcase() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#050407] px-5 pb-16 pt-28 text-[#eee9f2]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_72%_45%,rgba(120,82,145,0.18),transparent_46%)]" />
      <div className="relative mx-auto grid min-h-[calc(100vh-11rem)] max-w-6xl items-center gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="z-10 text-center lg:text-left">
          <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-[#c8b6d2] transition hover:text-white">
            <span aria-hidden="true">←</span> Back to MUKTI
          </Link>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.42em] text-[#a985c2]">MUKTI / MERCH</p>
          <h1 className="text-5xl font-bold tracking-tight sm:text-7xl">Wear the<br className="hidden lg:block" /> signal.</h1>
          <p className="mx-auto mt-6 max-w-lg text-base leading-7 text-[#c9c2cf] lg:mx-0">
            The MUKTI 2027 tee, shown front and back. Silver marks meet the violet Showdown artwork.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.32em] text-white/45 lg:justify-start">
            <span className="h-px w-9 bg-[#9b73b7]/60" />
            Code · Bleed · Repeat
            <span className="h-px w-9 bg-[#9b73b7]/60" />
          </div>
        </section>

        <section className="relative z-10 grid grid-cols-1 items-center gap-6 sm:grid-cols-2" aria-label="MUKTI T-shirt front and back">
          {shirtViews.map((shirt, index) => (
            <article key={shirt.side} className={`merch-photo-card ${index === 0 ? "merch-photo-front" : "merch-photo-back"}`}>
              <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#e9e8e6] shadow-[0_25px_70px_rgba(0,0,0,0.45)]">
                <Image src={shirt.src} alt={shirt.alt} width={shirt.width} height={shirt.height} priority className="h-auto w-full" />
              </div>
              <div className="mt-5 flex items-end justify-between gap-3 px-1">
                <div>
                  <p className="text-xs uppercase tracking-[0.32em] text-[#a985c2]">View 0{index + 1}</p>
                  <h2 className="mt-1 text-2xl font-semibold">{shirt.side}</h2>
                </div>
                <p className="max-w-28 pb-1 text-right text-xs leading-5 text-white/45">{shirt.detail}</p>
              </div>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
