import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Sparkles,
} from "lucide-react";
import { PRODUCTS, formatPrice, getProductBySlug } from "../data/products";
import { AppRoute, Product, ProductGalleryImage } from "../types";
import { Bottle3DViewer } from "../components/Bottle3DViewer";
import { ProductBottleArt } from "../components/ProductBottleArt";
import { trackProductView } from "../utils/analytics";

interface ProductDetailPageProps {
  slug: string;
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (productId: string, qty?: number) => void;
  onBuyNow: (productId: string, qty: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function ProductDetailPage({
  slug,
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onNavigate,
}: ProductDetailPageProps) {
  const product: Product = getProductBySlug(slug) ?? PRODUCTS[0];

  const [activeSide, setActiveSide] = useState<"A" | "B">("A");
  const [viewMode, setViewMode] = useState<"studio" | "3d">("studio");
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const lastTrackedProductIdRef = useRef<string | null>(null);

  const galleryImages: ProductGalleryImage[] = useMemo(() => {
    if (product.galleryImages && product.galleryImages.length > 0) {
      return product.galleryImages;
    }
    return [
      {
        src: product.cardImagePath,
        label: "Box & Capsule",
        alt: `${product.name} — ${product.pairingLabel} 2/GO dual-ended perfume`,
        fit: "cover",
      },
      {
        src: product.scenicImagePath,
        label: "Classic Scenic",
        alt: `${product.name} scenic packaging view`,
        fit: "contain",
      },
    ];
  }, [product]);

  const activePhoto = galleryImages[activePhotoIdx] ?? galleryImages[0];

  useEffect(() => {
    setActiveSide("A");
    setQuantity(1);
    setViewMode("studio");
    setActivePhotoIdx(0);
    if (lastTrackedProductIdRef.current !== product.id) {
      lastTrackedProductIdRef.current = product.id;
      trackProductView(product, "Product Detail Page");
    }
  }, [product]);

  const wished = wishlist.includes(product.id);
  const sideData = activeSide === "A" ? product.sideA : product.sideB;

  const related = PRODUCTS.filter((p) => p.id !== product.id)
    .sort((a, b) => {
      const sameColA = a.collection === product.collection ? 0 : 1;
      const sameColB = b.collection === product.collection ? 0 : 1;
      return sameColA - sameColB || a.popularityRank - b.popularityRank;
    })
    .slice(0, 3);

  const handleAdd = () => {
    onAddToCart(product.id, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#C4B5FD_52%,#F6CADB_100%)]">
      {/* Breadcrumb Bar */}
      <div className="border-b-[3px] border-[#111111] bg-[#D7FF43]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate({ page: "shop", collection: "all" })}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#7026F5] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to All Capsules</span>
          </button>

          <div className="font-mono text-xs font-bold uppercase text-[#111111]">
            {product.indexLabel} · {product.fragranceFamily}
          </div>
        </div>
      </div>

      {/* Main Contiguous PDP Layout */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          {/* Left Column: Interactive 3D Bottle Experience + Packaging Toggle */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex border-2 border-[#111111] bg-[#7026F5] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("studio")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    viewMode === "studio"
                      ? "bg-[#D7FF43] text-[#111111]"
                      : "text-[#FFFDF5] hover:text-[#A8E8ED]"
                  }`}
                >
                  <Box className="h-3.5 w-3.5" />
                  <span>Product Photos ({galleryImages.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("3d")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    viewMode === "3d"
                      ? "bg-[#D7FF43] text-[#111111]"
                      : "text-[#FFFDF5] hover:text-[#A8E8ED]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Interactive 3D Spray</span>
                </button>
              </div>

              <span className="border-2 border-[#111111] bg-[#FFFDF5] px-3 py-1 font-mono text-xs font-bold text-[#111111]">
                {product.volumeLabel}
              </span>
            </div>

            {viewMode === "3d" ? (
              <Bottle3DViewer
                product={product}
                activeSide={activeSide}
                onSideChange={setActiveSide}
                heightClass="h-[460px] sm:h-[540px]"
              />
            ) : (
              <div className="twogo-card overflow-hidden bg-[#FFFDF5]">
                {/* Full-Bleed Square Display Fitted Edge-to-Edge */}
                <div
                  className="relative aspect-square w-full overflow-hidden border-b-[2.5px] border-[#111111]"
                  style={{ background: product.cardGradientCss }}
                >
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    referrerPolicy="no-referrer"
                    className={`h-full w-full ${
                      activePhoto.fit === "contain"
                        ? "object-contain p-3"
                        : "object-cover object-center"
                    }`}
                  />

                  <span className="absolute left-3 top-3 border-2 border-[#111111] bg-[#D7FF43] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#111111] shadow-[2px_2px_0px_#111111]">
                    {String(activePhotoIdx + 1).padStart(2, "0")} /{" "}
                    {String(galleryImages.length).padStart(2, "0")} · {activePhoto.label}
                  </span>

                  {galleryImages.length > 1 && (
                    <>
                      <button
                        type="button"
                        aria-label="Previous product photo"
                        onClick={() =>
                          setActivePhotoIdx(
                            (prev) => (prev - 1 + galleryImages.length) % galleryImages.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5]/95 text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#D7FF43] cursor-pointer"
                      >
                        <ChevronLeft className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next product photo"
                        onClick={() =>
                          setActivePhotoIdx((prev) => (prev + 1) % galleryImages.length)
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5]/95 text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#D7FF43] cursor-pointer"
                      >
                        <ChevronRight className="h-5 w-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Multi-Photo Thumbnail Strip (New High-Res + Kept Old Photos) */}
                <div
                  className={`grid border-b-[2.5px] border-[#111111] bg-[#FFFDF5] ${
                    galleryImages.length >= 4
                      ? "grid-cols-2 sm:grid-cols-4"
                      : galleryImages.length === 3
                      ? "grid-cols-3"
                      : "grid-cols-2"
                  }`}
                >
                  {galleryImages.map((img, idx) => {
                    const isActive = idx === activePhotoIdx;
                    return (
                      <button
                        key={`${img.label}-${idx}`}
                        type="button"
                        onClick={() => setActivePhotoIdx(idx)}
                        className={`flex items-center gap-2.5 border-r border-b sm:border-b-0 last:border-r-0 border-[#111111] p-2.5 text-left cursor-pointer transition-colors ${
                          isActive
                            ? "bg-[#D7FF43] text-[#111111]"
                            : "bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                        }`}
                      >
                        <div
                          className="h-12 w-12 shrink-0 overflow-hidden border-2 border-[#111111]"
                          style={{ background: product.cardGradientCss }}
                        >
                          <img
                            src={img.src}
                            alt=""
                            referrerPolicy="no-referrer"
                            className={`h-full w-full ${
                              img.fit === "contain"
                                ? "object-contain"
                                : "object-cover object-center"
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="block font-mono text-[10px] font-bold uppercase text-[#7026F5]">
                            0{idx + 1}
                          </span>
                          <span className="block font-mono text-[11px] font-bold uppercase leading-tight truncate">
                            {img.label}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Packaging Summary Bar */}
                <div className="bg-[#FFE45E] px-4 py-2.5 text-center font-mono text-xs font-bold uppercase text-[#111111]">
                  {product.packagingSummary}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Purchase Module & Dual-Fragrance Explorer */}
          <div className="lg:col-span-5 space-y-6">
            <div className="twogo-card bg-[#FFFDF5] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7026F5]">
                    {product.collection === "women" ? "THE HER EDIT" : "THE HIM EDIT"} · {product.fragranceFamily}
                  </p>
                  <h1 className="mt-1 font-display text-3xl sm:text-4xl text-[#111111]">
                    {product.name}
                  </h1>
                  <p className="mt-1 text-sm font-bold text-[#F72585]">{product.pairingLabel}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label={wished ? "Remove from saved" : "Save to wishlist"}
                  className="flex h-11 w-11 shrink-0 items-center justify-center border-2 border-[#111111] bg-[#F6CADB] cursor-pointer hover:bg-[#D7FF43]"
                >
                  <Heart
                    className={`h-5 w-5 ${wished ? "fill-[#F72585] text-[#F72585]" : "text-[#111111]"}`}
                  />
                </button>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <span className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                  {formatPrice(product.price)}
                </span>
                <span className="font-mono text-xs font-bold uppercase text-[#111111]/70">
                  {product.personalityTraits[0]} · {product.personalityTraits[1]}
                </span>
              </div>

              <p className="mt-4 text-sm font-medium leading-relaxed text-[#111111]/85">
                {product.personalityDescription}
              </p>

              {/* Interactive Dual-Fragrance Selector */}
              <div className="mt-6">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#111111]">
                  SELECT END TO EXPLORE
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveSide("A")}
                    className={`border-2 border-[#111111] p-3 text-left cursor-pointer transition-transform ${
                      activeSide === "A"
                        ? "shadow-[4px_4px_0px_#111111] -translate-y-0.5"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: product.sideA.colorHex,
                      color: product.sideA.textColorHex,
                    }}
                  >
                    <span className="block font-mono text-[10px] font-bold">SIDE A (10 ML)</span>
                    <span className="mt-0.5 block font-display text-sm">{product.sideA.name}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveSide("B")}
                    className={`border-2 border-[#111111] p-3 text-left cursor-pointer transition-transform ${
                      activeSide === "B"
                        ? "shadow-[4px_4px_0px_#111111] -translate-y-0.5"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{
                      backgroundColor: product.sideB.colorHex,
                      color: product.sideB.textColorHex,
                    }}
                  >
                    <span className="block font-mono text-[10px] font-bold">SIDE B (10 ML)</span>
                    <span className="mt-0.5 block font-display text-sm">{product.sideB.name}</span>
                  </button>
                </div>

                {/* Selected Side Fragrance Breakdown */}
                <div className="mt-3 border-2 border-[#111111] bg-[#A8E8ED] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base">
                      SIDE {activeSide}: {sideData.name}
                    </span>
                    <span className="font-mono text-xs font-bold uppercase text-[#7026F5]">
                      {sideData.vibeLabel}
                    </span>
                  </div>
                  <p className="mt-2 text-xs sm:text-sm font-medium leading-relaxed text-[#111111]/85">
                    {sideData.description}
                  </p>
                  <p className="mt-2 font-mono text-[11px] font-bold text-[#111111]">
                    NOTES: {sideData.accordProfile.join(" / ")}
                  </p>
                </div>
              </div>

              {/* Quantity & Purchase Actions */}
              <div className="mt-6 space-y-3">
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs font-bold uppercase text-[#111111]">
                    Quantity
                  </span>
                  <div className="inline-flex items-center border-2 border-[#111111] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="flex h-10 w-10 items-center justify-center hover:bg-[#D7FF43] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center font-mono text-sm font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      aria-label="Increase quantity"
                      className="flex h-10 w-10 items-center justify-center hover:bg-[#D7FF43] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="twogo-btn flex items-center justify-center gap-2 bg-[#D7FF43] px-5 py-3.5 text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>ADDED TO BAG</span>
                      </>
                    ) : (
                      <span>ADD TO BAG</span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onBuyNow(product.id, quantity)}
                    className="twogo-btn-pink bg-[#111111] px-5 py-3.5 text-xs sm:text-sm font-bold uppercase text-[#FFFDF5] cursor-pointer"
                  >
                    BUY NOW →
                  </button>
                </div>
              </div>
            </div>

            {/* Specifications Table */}
            <div className="twogo-card-sm bg-[#D7FF43] p-5">
              <h2 className="font-display text-lg">CAPSULE SPECIFICATIONS</h2>
              <dl className="mt-3 divide-y-2 divide-[#111111]/20 text-xs sm:text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-bold uppercase">Volume</dt>
                  <dd className="font-mono font-bold text-right">{product.specifications.volume}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-bold uppercase">Architecture</dt>
                  <dd className="font-medium text-right">{product.specifications.architecture}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-bold uppercase">Dimensions</dt>
                  <dd className="font-mono font-bold text-right">{product.specifications.dimensions}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-bold uppercase">Travel Lock</dt>
                  <dd className="font-medium text-right">{product.specifications.travelSafe}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-16 border-t-[3px] border-[#111111] pt-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl sm:text-3xl">
              EXPLORE OTHER COMBINATIONS
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ page: "shop", collection: "all" })}
              className="font-mono text-xs sm:text-sm font-bold uppercase underline decoration-2 underline-offset-4 hover:text-[#7026F5] cursor-pointer"
            >
              View All 8 →
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {related.map((rel) => (
              <div
                key={rel.id}
                onClick={() => onNavigate({ page: "product", slug: rel.slug })}
                className="twogo-card flex cursor-pointer items-center gap-4 p-4 transition-transform hover:-translate-y-1"
                style={{ background: rel.cardGradientCss }}
              >
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border-2 border-[#111111] bg-[#FFFDF5]/40">
                  <ProductBottleArt product={rel} variant="studio" size="sm" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] font-bold uppercase text-[#111111]">
                    {rel.indexLabel}
                  </p>
                  <h3 className="font-display text-lg truncate">{rel.name}</h3>
                  <p className="text-xs font-bold text-[#111111]/85 truncate">
                    {rel.pairingLabel}
                  </p>
                  <p className="mt-1.5 inline-block border border-[#111111] bg-[#D7FF43] px-2 py-0.5 font-mono text-xs font-bold tabular-nums">
                    {formatPrice(rel.price)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
