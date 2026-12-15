import { ArrowRight, Compass, Sparkles } from "lucide-react";
import { AppRoute } from "../types";

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="min-h-screen bg-[linear-gradient(160deg,#A8E8ED_0%,#C4B5FD_55%,#F6CADB_100%)]">
      {/* Editorial Hero */}
      <section className="border-b-[3px] border-[#111111] bg-[#FF6B1A] text-[#111111]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-xs font-bold">
              <Compass className="h-3.5 w-3.5" />
              <span>BRAND ARCHETYPE · THE EXPLORER</span>
            </div>
            <h1 className="mt-4 font-display text-4xl sm:text-6xl leading-[0.98] text-[#FFFDF5] drop-shadow-[3px_3px_0px_#111111] [text-wrap:balance]">
              TWO MOODS. TWO IDENTITIES. ONE BOTTLE.
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg font-semibold leading-relaxed text-[#111111]">
              2/GO was born from a simple frustration: nobody stays in one mood all day. So why should your fragrance lock you into one lane?
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="twogo-card overflow-hidden bg-[#F72585]">
              <img
                src="/src/assets/images/twogo_brand_editorial_1797343495825.jpg"
                alt="2/GO dual-ended capsule bottles on colorful architectural pedestals with fresh citrus and hibiscus"
                referrerPolicy="no-referrer"
                className="h-72 sm:h-80 w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Brand Pillars */}
      <section className="border-b-[3px] border-[#111111] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                title: "FREEDOM OF EXPRESSION",
                bg: "#D7FF43",
                body: "Whether you start your morning sharp with citrus and end your night in smoked amber, both versions of you travel in one pocket-sized capsule.",
              },
              {
                title: "DUAL-ATOMIZER DESIGN",
                bg: "#A8E8ED",
                body: "Each 2/GO bottle houses two sealed 10 ml chambers—one on each rounded end—with independent removable caps and fine-mist spray nozzles.",
              },
              {
                title: "THE EXPLORER SPIRIT",
                bg: "#F6CADB",
                body: "Zero stuffy luxury clichés. Colourful, tactile, refill-ready packaging built for carry-ons, spontaneous plans, and curious minds.",
              },
            ].map((pillar) => (
              <div
                key={pillar.title}
                className="twogo-card p-6"
                style={{ backgroundColor: pillar.bg }}
              >
                <h2 className="font-display text-2xl text-[#111111]">
                  {pillar.title}
                </h2>
                <p className="mt-3 text-sm font-medium leading-relaxed text-[#111111]/90">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Full Lineup Showcase */}
      <section className="bg-[#7026F5] text-[#FFFDF5] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="twogo-card overflow-hidden bg-[#D7FF43] p-6 text-[#111111] sm:p-8">
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <img
                  src="/assets/aistudio/Screenshot_2026-12-15_171435_2f3adb87.png"
                  alt="All eight 2/GO dual-ended capsule perfume bottles and boxes"
                  referrerPolicy="no-referrer"
                  className="w-full border-2 border-[#111111] object-cover"
                />
              </div>

              <div className="lg:col-span-5 space-y-4">
                <h2 className="font-display text-3xl sm:text-4xl">
                  EIGHT PAIRINGS. SIXTEEN SCENTS.
                </h2>
                <p className="text-sm font-medium leading-relaxed text-[#111111]/85">
                  Four distinct capsules crafted for The Her Edit and four for The Him Edit—every single one designed so Side A and Side B complement or contrast each other intentionally at ₹499.
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: "shop", collection: "all" })}
                    className="twogo-btn inline-flex items-center gap-2 bg-[#FFFDF5] px-5 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: "studio" })}
                    className="twogo-btn-pink inline-flex items-center gap-2 bg-[#111111] px-5 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Open 3D Studio</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
