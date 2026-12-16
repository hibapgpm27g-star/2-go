import { useEffect, useRef, useState } from "react";
import { PRODUCTS, formatPrice, getProductBySlug } from "../data/products";
import { AppRoute } from "../types";
import { Bottle3DViewer } from "../components/Bottle3DViewer";
import { trackProductView } from "../utils/analytics";

interface Studio3DPageProps {
  initialSlug?: string;
  onAddToCart: (productId: string, qty?: number) => void;
  onNavigate: (route: AppRoute) => void;
}

export function Studio3DPage({
  initialSlug,
  onAddToCart,
  onNavigate,
}: Studio3DPageProps) {
  const [selectedSlug, setSelectedSlug] = useState(initialSlug || PRODUCTS[0].slug);
  const [activeSide, setActiveSide] = useState<"A" | "B">("A");
  const lastTrackedProductIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (initialSlug) setSelectedSlug(initialSlug);
  }, [initialSlug]);

  const product = getProductBySlug(selectedSlug) ?? PRODUCTS[0];
  const sideInfo = activeSide === "A" ? product.sideA : product.sideB;

  useEffect(() => {
    if (lastTrackedProductIdRef.current !== product.id) {
      lastTrackedProductIdRef.current = product.id;
      trackProductView(product, "3D Capsule Studio");
    }
  }, [product]);

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#7026F5_0%,#2E6CF6_45%,#38BDF8_100%)] text-[#FFFDF5]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#D7FF43]">
              INTERACTIVE DUAL-ATOMIZER 3D LAB
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-5xl tracking-tight text-[#FFFDF5]">
              2/GO 3D CAPSULE STUDIO
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#FFFDF5]/90">
              Rotate any of the 8 2/GO capsules, lift both independent caps simultaneously or individually, and watch the dual swirling fragrance plumes spray from Side A and Side B.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: "product", slug: product.slug })}
            className="twogo-btn w-fit bg-[#D7FF43] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer whitespace-nowrap"
          >
            Open {product.name} Page →
          </button>
        </div>

        {/* Sharp Variant Picker Strip */}
        <div className="mt-6 flex flex-wrap gap-2">
          {PRODUCTS.map((p) => {
            const active = p.id === product.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedSlug(p.slug);
                  setActiveSide("A");
                }}
                className={`flex items-center gap-2 border-2 px-3.5 py-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                  active
                    ? "border-[#111111] bg-[#D7FF43] text-[#111111] shadow-[3px_3px_0px_#F72585]"
                    : "border-[#111111] bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                }`}
              >
                <span
                  className="inline-block h-3.5 w-3.5 border border-[#111111]"
                  style={{
                    background: `linear-gradient(135deg, ${p.sideA.colorHex} 50%, ${p.sideB.colorHex} 50%)`,
                  }}
                />
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Bottle3DViewer
              product={product}
              activeSide={activeSide}
              onSideChange={setActiveSide}
              heightClass="h-[480px] sm:h-[580px]"
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="border-[3px] border-[#111111] bg-[#A8E8ED] p-6 text-[#111111] shadow-[6px_6px_0px_#D7FF43]">
              <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7026F5]">
                {product.indexLabel} · {product.fragranceFamily}
              </p>
              <h2 className="mt-1 font-display text-3xl">{product.name}</h2>
              <p className="mt-1 text-sm font-bold text-[#F72585]">{product.pairingLabel}</p>
              <p className="mt-3 text-sm font-medium text-[#111111]/85 leading-relaxed">
                {product.personalityDescription}
              </p>

              <div className="mt-5 border-2 border-[#111111] bg-[#FFFDF5] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm text-[#7026F5]">
                    ACTIVE: SIDE {activeSide}
                  </span>
                  <span className="font-mono text-xs font-bold uppercase">{sideInfo.vibeLabel}</span>
                </div>
                <p className="mt-1 text-sm font-bold">{sideInfo.name}</p>
                <p className="mt-1.5 text-xs font-medium text-[#111111]/80 leading-relaxed">
                  {sideInfo.description}
                </p>
                <p className="mt-2 font-mono text-[11px] font-bold text-[#7026F5]">
                  {sideInfo.accordProfile.join(" / ")}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t-2 border-[#111111] pt-4">
                <span className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-2xl font-bold tabular-nums text-[#111111]">
                  {formatPrice(product.price)}
                </span>
                <button
                  type="button"
                  onClick={() => onAddToCart(product.id, 1)}
                  className="twogo-btn-pink bg-[#111111] px-5 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                >
                  ADD TO BAG
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
