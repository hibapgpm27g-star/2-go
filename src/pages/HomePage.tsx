import { useState } from "react";
import { ArrowUpRight, Compass, Heart, Sparkles } from "lucide-react";
import { PRODUCTS, formatPrice } from "../data/products";
import { CUSTOM_KIT_EDITIONS } from "../data/customKits";
import { AppRoute } from "../types";
import { ProductBottleArt } from "../components/ProductBottleArt";
import { Bottle3DViewer } from "../components/Bottle3DViewer";
import { HeroBoomerangShowcase } from "../components/HeroBoomerangShowcase";
import { toGa4Item, trackEvent } from "../utils/analytics";

interface HomePageProps {
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (productId: string, qty?: number) => void;
  onNavigate: (route: AppRoute) => void;
  onReplayOpening?: () => void;
}

export function HomePage({
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
  onReplayOpening,
}: HomePageProps) {
  const [featuredId, setFeaturedId] = useState<string>("wild-card");
  const [activeSide, setActiveSide] = useState<"A" | "B">("A");
  const [editFilter, setEditFilter] = useState<"all" | "women" | "men">("all");

  const featuredProduct = PRODUCTS.find((p) => p.id === featuredId) ?? PRODUCTS[0];
  const activeSideData = activeSide === "A" ? featuredProduct.sideA : featuredProduct.sideB;

  const displayedCapsules =
    editFilter === "all"
      ? [
          ...PRODUCTS.filter((p) => p.collection === "women").slice(0, 2),
          ...PRODUCTS.filter((p) => p.collection === "men").slice(0, 2),
        ]
      : PRODUCTS.filter((p) => p.collection === editFilter);

  return (
    <div className="overflow-x-hidden">
      {/* 1. SPLIT HERO SECTION — Electric Pink Left + Scroll-Triggered Boomerang Stage Right */}
      <section className="border-b-[3px] border-[#111111]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          {/* Left 50%: Electric Pink Statement */}
          <div className="flex flex-col justify-center gap-7 bg-[#F72585] px-6 py-8 sm:px-10 md:col-span-6 lg:py-10 border-b-[3px] md:border-b-0 md:border-r-[3px] border-[#111111]">
            <div>
              <p className="font-mono text-xs sm:text-sm font-bold uppercase tracking-widest text-[#111111]">
                NOT ONE THING. NEVER ONE SCENT.
              </p>

              <h1 className="mt-4 font-display text-5xl leading-[0.93] tracking-tight text-[#FFFDF5] sm:text-6xl lg:text-[4.35rem] xl:text-[5rem]">
                EXPLORE <br />
                TWO SIDES <br />
                OF <span className="text-[#D7FF43]">YOU.</span>
              </h1>

              <p className="mt-5 max-w-lg text-base sm:text-xl font-semibold leading-relaxed text-[#111111]">
                Two moods. Two fragrances. One little bottle. Switch your vibe whenever you want.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "all" })}
                  className="twogo-btn-lime bg-[#111111] px-7 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FFFDF5] cursor-pointer"
                >
                  DISCOVER YOUR 2/GO
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: "quiz" })}
                  className="twogo-btn bg-[#D7FF43] px-7 py-4 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#111111] cursor-pointer"
                >
                  TAKE SCENT QUIZ
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "women" })}
                  className="group relative h-36 sm:h-40 overflow-hidden border-2 border-[#111111] bg-[#F6CADB] text-left shadow-[4px_4px_0px_#111111] transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <img
                    src="/src/assets/images/women_her_edit_banner_1797343495210.jpg"
                    alt="The Her Edit collection"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                    <span className="block font-display text-xs sm:text-sm leading-tight text-[#FFFDF5]">
                      HER EDIT
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase text-[#D7FF43]">
                      04 SCENTS →
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "men" })}
                  className="group relative h-36 sm:h-40 overflow-hidden border-2 border-[#111111] bg-[#A8E8ED] text-left shadow-[4px_4px_0px_#111111] transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <img
                    src="/src/assets/images/men_him_edit_banner_1797343495094.jpg"
                    alt="The Him Edit collection"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                    <span className="block font-display text-xs sm:text-sm leading-tight text-[#FFFDF5]">
                      HIM EDIT
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase text-[#A8E8ED]">
                      04 SCENTS →
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: "customise" })}
                  className="group relative h-36 sm:h-40 overflow-hidden border-2 border-[#111111] bg-[#FF6B1A] text-left shadow-[4px_4px_0px_#111111] transition-transform hover:-translate-y-0.5 cursor-pointer"
                >
                  <img
                    src="/assets/aistudio/Gemini_Generated_Image_f9ac0f6fef2445cd_cbf28a07.png"
                    alt="Customise Your TWO/GO DIY Perfume Mixing Kit"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111111]/90 via-[#111111]/25 to-transparent"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                    <span className="block font-display text-xs sm:text-sm leading-tight text-[#FFFDF5]">
                      CUSTOMISE
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] font-bold uppercase text-[#D7FF43]">
                      DIY KIT BOX →
                    </span>
                  </div>
                </button>
              </div>

              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]/90">
                DUAL-ENDED PERFUME &nbsp;/&nbsp; 2 × 10 ML &nbsp;/&nbsp; ₹499 EACH
              </p>
            </div>
          </div>

          {/* Right 50%: Scroll-Triggered Boomerang Capsule Showcase */}
          <div className="md:col-span-6">
            <HeroBoomerangShowcase onNavigate={onNavigate} onReplayOpening={onReplayOpening} />
          </div>
        </div>

        {/* Neon Lime Full-Width Scrolling Marquee Ticker */}
        <div className="twogo-marquee overflow-hidden border-t-[3px] border-[#111111] bg-[#D7FF43] py-3 select-none">
          <div className="twogo-marquee-track font-display text-sm sm:text-base text-[#111111]">
            {[0, 1].map((dupIdx) => (
              <div
                key={dupIdx}
                aria-hidden={dupIdx === 1}
                className="flex shrink-0 items-center gap-8 px-4 whitespace-nowrap"
              >
                <span>TWO FRAGRANCES</span>
                <span aria-hidden="true">/</span>
                <span>TRAVEL FRIENDLY</span>
                <span aria-hidden="true">/</span>
                <span>SWITCH YOUR MOOD</span>
                <span aria-hidden="true">/</span>
                <span>ZERO LIMITS</span>
                <span aria-hidden="true">/</span>
                <span>2 × 10 ML DUAL CAPSULE</span>
                <span aria-hidden="true">/</span>
                <span>TWO SCENTS. ZERO LIMITS.</span>
                <span aria-hidden="true">/</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. BRAND CONCEPT BLOCK — Warm Sunburst-Peach-Lilac Backdrop + Sharp Neon Lime Offset Card */}
      <section className="border-b-[3px] border-[#111111] bg-[linear-gradient(135deg,#FFE45E_0%,#FF9EBB_52%,#D8B4FE_100%)] px-4 py-12 sm:px-6 lg:py-16">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]/85">
              01 / TWO SIDES. ZERO COMPROMISE.
            </p>
            <h2 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.98] text-[#111111]">
              A LITTLE <span className="text-[#7026F5]">CONTRAST</span> LOOKS GOOD ON YOU.
            </h2>
          </div>

          <div className="lg:col-span-6">
            <div className="twogo-card bg-[#D7FF43] p-7 sm:p-9">
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-10 w-10 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5]">
                  <Compass className="h-5 w-5 text-[#111111]" />
                </div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-right text-[#111111]">
                  ONE CAPSULE. <br /> TWO DIRECTIONS.
                </p>
              </div>

              <p className="mt-6 text-base sm:text-lg font-semibold leading-relaxed text-[#111111]">
                Meet the bottle that refuses to pick a side. 2/GO pairs two independent fragrance ends in one bright, pocket-sized capsule — so your scent can move with you.
              </p>

              <button
                type="button"
                onClick={() => onNavigate({ page: "about" })}
                className="twogo-btn-pink mt-7 inline-flex items-center gap-3 bg-[#111111] px-6 py-3.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FFFDF5] cursor-pointer"
              >
                <span>MEET 2/GO</span>
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MEET YOUR OTHER SIDE — Cool Pastel/Gradient Product Grid */}
      <section className="border-b-[3px] border-[#111111] bg-[linear-gradient(160deg,#E0F2FE_0%,#E9D5FF_52%,#FCE7F3_100%)] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                PICK A MOOD. PACK ANOTHER.
              </p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl lg:text-6xl leading-none text-[#111111]">
                MEET YOUR OTHER SIDE.
              </h2>
            </div>

            {/* Sharp Rectangular Filter Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: "ALL EIGHT" },
                  { id: "women", label: "THE HER EDIT" },
                  { id: "men", label: "THE HIM EDIT" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEditFilter(tab.id)}
                  className={`border-2 border-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    editFilter === tab.id
                      ? "bg-[#111111] text-[#D7FF43] shadow-[3px_3px_0px_#F72585]"
                      : "bg-[#FFFDF5] text-[#111111] hover:bg-[#D7FF43]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4-Column Sharp Editorial Cards */}
          <div className="mt-9 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {displayedCapsules.map((product) => {
              const wished = wishlist.includes(product.id);
              return (
                <article key={product.id} className="group flex flex-col">
                  {/* Full Uncropped User-Sent Packaging Card */}
                  <div
                    onClick={() => {
                      trackEvent("select_item", {
                        item_list_name: "Homepage Lineup",
                        items: [toGa4Item(product, 1)],
                      });
                      onNavigate({ page: "product", slug: product.slug });
                    }}
                    className="twogo-card relative aspect-square w-full cursor-pointer overflow-hidden transition-transform group-hover:-translate-y-1"
                    style={{ background: product.cardGradientCss }}
                  >
                    <ProductBottleArt product={product} variant="full-card" />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product.id);
                      }}
                      aria-label={wished ? `Remove ${product.name}` : `Save ${product.name}`}
                      className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5] cursor-pointer shadow-[2px_2px_0px_#111111]"
                    >
                      <Heart
                        className={`h-4 w-4 ${wished ? "fill-[#F72585] text-[#F72585]" : "text-[#111111]"}`}
                      />
                    </button>
                  </div>

                  {/* Metadata & Sharp Hairline Actions Below Box */}
                  <div className="mt-4 flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onNavigate({ page: "product", slug: product.slug })}
                          className="font-display text-2xl text-[#111111] hover:text-[#7026F5] cursor-pointer text-left"
                        >
                          {product.name}
                        </button>
                        <span className="border-2 border-[#111111] bg-[#D7FF43] px-2 py-0.5 font-mono text-sm font-bold tabular-nums text-[#111111]">
                          {formatPrice(product.price)}
                        </span>
                      </div>

                      <p className="mt-1 text-sm font-bold text-[#111111]">
                        {product.pairingLabel}
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#111111]/80">
                        {product.shortTagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t-2 border-[#111111] pt-3">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: "product", slug: product.slug })}
                        className="font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#7026F5] cursor-pointer"
                      >
                        VIEW DETAILS
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id, 1)}
                        className="border-b-2 border-[#111111] font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#D7FF43] px-1 cursor-pointer"
                      >
                        ADD TO BAG +
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => onNavigate({ page: "shop", collection: editFilter })}
              className="twogo-btn-lime bg-[#111111] px-8 py-4 font-display text-sm uppercase text-[#FFFDF5] cursor-pointer"
            >
              SHOP ALL 8 CAPSULES — ₹499 EACH →
            </button>
          </div>
        </div>
      </section>

      {/* 4. CUSTOMISE YOUR TWO/GO — RIGHT AFTER MEET YOUR OTHER SIDE */}
      <section className="border-b-[3px] border-[#111111] bg-[linear-gradient(135deg,#FF8A00_0%,#F72585_54%,#7026F5_100%)] px-4 py-14 sm:px-6 text-[#FFFDF5]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="inline-block border-2 border-[#111111] bg-[#111111] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#D7FF43]">
                CUSTOMISE YOUR TWO/GO · DIY MIXING KIT BOX
              </p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.95] text-[#FFFDF5] drop-shadow-[3px_3px_0px_#111111]">
                YOUR SCENT. YOUR RULES. <br />
                <span className="text-[#FFE45E]">YOUR TWO/GO.</span>
              </h2>
              <p className="mt-3 max-w-2xl text-sm sm:text-base font-semibold text-[#FFFDF5]/95">
                Bring home the complete TWO/GO DIY Custom Perfume Mixing Kit — each collector box comes with the 20 ml perfume bottle, four numbered fragrance vials, and mixing system so you can experiment at your own pace.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ page: "customise" })}
              className="twogo-btn w-fit shrink-0 bg-[#FFE45E] px-7 py-4 font-display text-xs sm:text-sm uppercase text-[#111111] cursor-pointer"
            >
              EXPLORE CUSTOMISATION →
            </button>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-6 md:grid-cols-2">
            {CUSTOM_KIT_EDITIONS.map((edition) => {
              const isTrailblazer = edition.id === "custom-trailblazer";
              const cardBodyBg = isTrailblazer ? "bg-[#A8E8ED]" : "bg-[#F6CADB]";
              const cardActionBg = isTrailblazer ? "bg-[#FFE45E]" : "bg-[#FF6B1A]";

              return (
                <div
                  key={edition.id}
                  className={`twogo-card flex flex-col overflow-hidden ${cardBodyBg} text-[#111111]`}
                >
                  <div
                    className="flex items-center justify-between border-b-[2.5px] border-[#111111] px-5 py-3"
                    style={{
                      backgroundColor: edition.secondaryColorHex,
                      color: "#FFFDF5",
                    }}
                  >
                    <span className="font-display text-xl tracking-wide">
                      {edition.name}
                    </span>
                    <span className="border-2 border-[#111111] bg-[#FFE45E] px-2.5 py-0.5 font-mono text-sm font-bold text-[#111111]">
                      {formatPrice(edition.price)}
                    </span>
                  </div>

                  <div
                    onClick={() => onNavigate({ page: "customise", edition: edition.id })}
                    className="aspect-[16/10] w-full cursor-pointer overflow-hidden border-b-[2.5px] border-[#111111] bg-[#F5F2EA]"
                  >
                    <img
                      src={edition.heroImagePath}
                      alt={`${edition.name} — Custom Perfume Mixing Kit`}
                      className="h-full w-full object-cover object-center transition-transform duration-300 hover:scale-[1.03]"
                    />
                  </div>

                  <div className={`flex flex-1 flex-col justify-between p-6 ${cardBodyBg}`}>
                    <div>
                      <p className="font-mono text-xs font-bold uppercase text-[#111111]">
                        {edition.packagingSummary}
                      </p>
                      <p className="mt-2 text-sm font-semibold text-[#111111]/85">
                        Includes 4 vials: {edition.scents.map((s) => s.name).join(" · ")}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#111111] pt-4">
                      <span className="font-mono text-xs font-bold uppercase text-[#111111]">
                        {edition.volumeLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: "customise", edition: edition.id })
                        }
                        className={`twogo-btn ${cardActionBg} px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer`}
                      >
                        EXPLORE {edition.name} →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. DISCOVER BOTH SIDES IN 3D — Electric Purple Section matching Image 4 */}
      <section className="border-b-[3px] border-[#111111] bg-[#7026F5] px-4 py-14 sm:px-6 text-[#FFFDF5]">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <span className="inline-block h-1 w-8 bg-[#D7FF43]" />
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFFDF5]">
                  02 / DISCOVER BOTH SIDES
                </span>
              </div>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl lg:text-6xl leading-[0.95]">
                <span className="text-[#FFFDF5]">YOUR MOOD</span> <br />
                <span className="text-[#D7FF43]">HAS RANGE.</span>
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {PRODUCTS.filter((p) => ["wild-card", "escape", "nomad", "nightrider"].includes(p.id)).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setFeaturedId(p.id);
                    setActiveSide("A");
                  }}
                  className={`border-2 border-[#111111] px-3 py-1.5 font-mono text-xs font-bold uppercase cursor-pointer ${
                    featuredProduct.id === p.id
                      ? "bg-[#D7FF43] text-[#111111] shadow-[3px_3px_0px_#111111]"
                      : "bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                  }`}
                >
                  {p.name}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate({ page: "studio", slug: featuredProduct.slug })}
                className="border-2 border-[#111111] bg-[#F72585] px-3 py-1.5 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer shadow-[3px_3px_0px_#111111]"
              >
                ALL 8 IN 3D →
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Bottle3DViewer
                product={featuredProduct}
                activeSide={activeSide}
                onSideChange={setActiveSide}
                heightClass="h-[430px] sm:h-[490px]"
                compact
              />
            </div>

            <div className="lg:col-span-5">
              <div className="twogo-card bg-[#A8E8ED] p-6 text-[#111111]">
                <div className="flex items-center gap-4">
                  <div
                    className="h-24 w-24 shrink-0 overflow-hidden border-2 border-[#111111]"
                    style={{ background: featuredProduct.cardGradientCss }}
                  >
                    <ProductBottleArt product={featuredProduct} variant="studio" size="sm" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl text-[#111111] truncate">
                        {featuredProduct.name}
                      </h3>
                      <span className="border-2 border-[#111111] bg-[#D7FF43] px-2 py-0.5 font-mono text-sm font-bold tabular-nums shrink-0">
                        {formatPrice(featuredProduct.price)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs sm:text-sm font-medium text-[#111111]/85 leading-snug">
                      {featuredProduct.personalityDescription}
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSide("A")}
                    className={`border-2 border-[#111111] p-3 text-left cursor-pointer ${
                      activeSide === "A" ? "shadow-[4px_4px_0px_#111111] -translate-y-0.5" : "opacity-80"
                    }`}
                    style={{
                      backgroundColor: featuredProduct.sideA.colorHex,
                      color: featuredProduct.sideA.textColorHex,
                    }}
                  >
                    <span className="block font-mono text-[10px] font-bold uppercase">
                      SIDE A · TOP END
                    </span>
                    <span className="mt-0.5 block font-display text-sm">{featuredProduct.sideA.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSide("B")}
                    className={`border-2 border-[#111111] p-3 text-left cursor-pointer ${
                      activeSide === "B" ? "shadow-[4px_4px_0px_#111111] -translate-y-0.5" : "opacity-80"
                    }`}
                    style={{
                      backgroundColor: featuredProduct.sideB.colorHex,
                      color: featuredProduct.sideB.textColorHex,
                    }}
                  >
                    <span className="block font-mono text-[10px] font-bold uppercase">
                      SIDE B · BOTTOM END
                    </span>
                    <span className="mt-0.5 block font-display text-sm">{featuredProduct.sideB.name}</span>
                  </button>
                </div>

                <div className="mt-4 border-2 border-[#111111] bg-[#FFFDF5] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base">
                      SIDE {activeSide}: {activeSideData.name}
                    </span>
                    <span className="font-mono text-xs font-bold uppercase text-[#7026F5]">
                      {activeSideData.vibeLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm font-medium text-[#111111]/85">
                    {activeSideData.description}
                  </p>
                  <p className="mt-2 font-mono text-[11px] font-bold text-[#111111]/70">
                    {activeSideData.accordProfile.join(" / ")}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onAddToCart(featuredProduct.id, 1)}
                    className="twogo-btn flex-1 bg-[#D7FF43] px-5 py-3 text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
                  >
                    ADD TO BAG — {formatPrice(featuredProduct.price)}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: "product", slug: featuredProduct.slug })}
                    className="twogo-btn bg-[#FFFDF5] px-4 py-3 text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
                  >
                    DETAILS
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. EXPLORE LINEUPS + QUIZ CALLOUT — Cool Gradient & Bold Color Blocks */}
      <section className="border-b-[3px] border-[#111111] bg-[linear-gradient(125deg,#38BDF8_0%,#7026F5_52%,#F72585_100%)] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Her Edit */}
            <div className="twogo-card flex flex-col bg-[#F6CADB]">
              <div className="relative h-64 sm:h-72 overflow-hidden border-b-[2.5px] border-[#111111]">
                <img
                  src="/src/assets/images/women_her_edit_banner_1797343495210.jpg"
                  alt="2/GO Women's Collection featuring four dual-ended women's capsules"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute bottom-3 left-3 border-2 border-[#111111] bg-[#D7FF43] px-3 py-1">
                  <span className="font-display text-lg text-[#111111]">THE HER EDIT</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <p className="text-sm font-semibold text-[#111111]">
                  The Escape · The Wild Card · The Off Grid · The Daydream
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "women" })}
                  className="twogo-btn-pink mt-4 w-fit bg-[#111111] px-5 py-2.5 text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                >
                  SHOP WOMEN'S →
                </button>
              </div>
            </div>

            {/* Him Edit */}
            <div className="twogo-card flex flex-col bg-[#A8E8ED]">
              <div className="relative h-64 sm:h-72 overflow-hidden border-b-[2.5px] border-[#111111]">
                <img
                  src="/src/assets/images/men_him_edit_banner_1797343495094.jpg"
                  alt="2/GO Men's Collection featuring four dual-ended men's capsules"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute bottom-3 left-3 border-2 border-[#111111] bg-[#FF6B1A] px-3 py-1">
                  <span className="font-display text-lg text-[#111111]">THE HIM EDIT</span>
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <p className="text-sm font-semibold text-[#111111]">
                  The Nomad · The Trailblazer · The Nightrider · The Horizon
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "men" })}
                  className="twogo-btn-lime mt-4 w-fit bg-[#111111] px-5 py-2.5 text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                >
                  SHOP MEN'S →
                </button>
              </div>
            </div>
          </div>

          {/* Scent Quiz Banner */}
          <div className="twogo-card grid grid-cols-1 items-center gap-6 bg-[#D7FF43] p-7 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7026F5]">
                03 / 4-QUESTION VIBE CHECK
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl leading-tight text-[#111111]">
                WANNA EXPLORE WHICH SIDES ARE YOURS?
              </h2>
              <p className="mt-2 text-sm sm:text-base font-semibold text-[#111111]/85">
                Take the 2/GO scent test and match both sides of your personality to one capsule.
              </p>
            </div>
            <div className="flex lg:justify-end lg:col-span-4">
              <button
                type="button"
                onClick={() => onNavigate({ page: "quiz" })}
                className="twogo-btn inline-flex items-center gap-2 bg-[#F72585] px-7 py-4 font-display text-sm uppercase text-[#FFFDF5] cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                <span>START SCENT TEST</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
