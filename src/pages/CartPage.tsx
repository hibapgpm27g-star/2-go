import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { AppRoute, CartItem } from "../types";
import { formatPrice } from "../data/products";
import { getCartItemKey, resolveCartProduct } from "../data/customKits";
import { ProductBottleArt } from "../components/ProductBottleArt";
import { toGa4Item, trackEvent } from "../utils/analytics";

interface CartPageProps {
  items: CartItem[];
  discountCode: string | null;
  onApplyDiscount: (code: string | null) => void;
  onUpdateQty: (itemKey: string, qty: number) => void;
  onRemoveItem: (itemKey: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export const PROMO_CODES: Record<string, number> = {
  TWOGO10: 0.1,
  EXPLORE15: 0.15,
};

export function calculateTotals(items: CartItem[], discountCode: string | null) {
  const subtotal = items.reduce((sum, item) => {
    const product = resolveCartProduct(item);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  const rate = discountCode && PROMO_CODES[discountCode] ? PROMO_CODES[discountCode] : 0;
  const discountAmount = Math.round(subtotal * rate);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = subtotal === 0 ? 0 : afterDiscount >= 998 ? 0 : 49;
  const total = afterDiscount + deliveryCharge;

  return { subtotal, discountAmount, deliveryCharge, total };
}

export function CartPage({
  items,
  discountCode,
  onApplyDiscount,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}: CartPageProps) {
  const [promoInput, setPromoInput] = useState(discountCode || "");
  const [promoStatus, setPromoStatus] = useState<string | null>(null);

  const { subtotal, discountAmount, deliveryCharge, total } = calculateTotals(items, discountCode);

  const hasTrackedCartRef = useRef(false);

  useEffect(() => {
    if (hasTrackedCartRef.current) return;
    hasTrackedCartRef.current = true;

    const gaItems = items
      .map((item) => {
        const p = resolveCartProduct(item);
        return p ? toGa4Item(p, item.quantity) : null;
      })
      .filter((x): x is Record<string, unknown> => x !== null);

    trackEvent("view_cart", {
      currency: "INR",
      value: total,
      items: gaItems,
    });
  }, [items, total]);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      onApplyDiscount(null);
      setPromoStatus("Promo code cleared.");
      return;
    }
    if (PROMO_CODES[normalized]) {
      onApplyDiscount(normalized);
      setPromoStatus(`Code ${normalized} applied (${Math.round(PROMO_CODES[normalized] * 100)}% off).`);
    } else {
      setPromoStatus("Invalid code. Try demo codes TWOGO10 or EXPLORE15.");
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#C4B5FD_55%,#F6CADB_100%)]">
      <section className="border-b-[3px] border-[#111111] bg-[#7026F5] text-[#FFFDF5]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate({ page: "shop", collection: "all" })}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#D7FF43] hover:underline cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Continue Shopping</span>
          </button>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl">
            YOUR SHOPPING BAG
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {items.length === 0 ? (
          <div className="twogo-card bg-[#D7FF43] p-12 text-center">
            <ShoppingBag className="mx-auto h-14 w-14 text-[#111111]/60" />
            <h2 className="mt-4 font-display text-2xl">YOUR 2/GO BAG IS EMPTY</h2>
            <p className="mt-2 text-sm font-medium text-[#111111]/85">
              Pick from eight dual-ended capsules or let our 4-question Scent Quiz pick your match.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate({ page: "shop", collection: "all" })}
                className="twogo-btn bg-[#FFFDF5] px-6 py-3 font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Explore All Scents
              </button>
              <button
                type="button"
                onClick={() => onNavigate({ page: "quiz" })}
                className="twogo-btn-pink bg-[#111111] px-6 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
              >
                Take Scent Quiz
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Items Column */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const product = resolveCartProduct(item);
                if (!product) return null;
                const itemKey = getCartItemKey(item);
                const itemRoute: AppRoute =
                  item.customSelection
                    ? { page: "customise", edition: item.customSelection.editionId }
                    : product.collection === "custom"
                    ? { page: "customise", edition: product.id as "custom-trailblazer" | "custom-wild-card" }
                    : { page: "product", slug: product.slug };

                return (
                  <div
                    key={itemKey}
                    className="twogo-card flex flex-col sm:flex-row items-start sm:items-center gap-5 bg-[#FFFDF5] p-5"
                  >
                    <div
                      onClick={() => onNavigate(itemRoute)}
                      className="flex h-28 w-28 shrink-0 cursor-pointer items-center justify-center overflow-hidden border-2 border-[#111111]"
                      style={{ background: product.cardGradientCss }}
                    >
                      <ProductBottleArt product={product} variant="studio" size="sm" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-mono text-[11px] font-bold uppercase text-[#111111]/65">
                        {product.indexLabel} · {product.volumeLabel}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate(itemRoute)}
                        className="mt-0.5 font-display text-2xl text-[#111111] hover:text-[#7026F5] cursor-pointer text-left"
                      >
                        {product.name}
                      </button>
                      <p className="text-sm font-bold text-[#7026F5]">
                        {item.customSelection
                          ? `Selected Mix: ${item.customSelection.sideAScentName} (Side A) + ${item.customSelection.sideBScentName} (Side B)`
                          : product.pairingLabel}
                      </p>
                      {(item.customSelection || product.collection === "custom") && (
                        <p className="mt-0.5 font-mono text-[11px] font-bold text-[#111111]/70">
                          Complete Mixing Kit Box: 20 ml bottle + 4 scent vials + atomizer
                        </p>
                      )}
                      <p className="mt-1 font-mono text-sm font-bold tabular-nums text-[#111111]/80">
                        {formatPrice(product.price)} each
                      </p>
                    </div>

                    <div className="flex w-full sm:w-auto items-center justify-between sm:flex-col sm:items-end gap-3">
                      <span className="border-2 border-[#111111] bg-[#D7FF43] px-2.5 py-0.5 font-mono text-lg font-bold tabular-nums">
                        {formatPrice(product.price * item.quantity)}
                      </span>

                      <div className="flex items-center gap-3">
                        <div className="inline-flex items-center border-2 border-[#111111] bg-[#FFFDF5]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(itemKey, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="p-2 hover:bg-[#D7FF43] cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono text-sm font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(itemKey, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="p-2 hover:bg-[#D7FF43] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveItem(itemKey)}
                          aria-label={`Remove ${product.name}`}
                          className="flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-white text-[#111111] hover:bg-[#F72585] hover:text-white cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Order Summary Column */}
            <div className="lg:col-span-4">
              <div className="twogo-card bg-[#D7FF43] p-6 space-y-5">
                <h2 className="font-display text-2xl">ORDER SUMMARY</h2>

                {/* Promo Code Form */}
                <form onSubmit={handleApplyPromo} className="space-y-2">
                  <label className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wide">
                    <Tag className="h-3.5 w-3.5" />
                    <span>Discount Code</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="TWOGO10 or EXPLORE15"
                      className="flex-1 border-2 border-[#111111] bg-[#FFFDF5] px-3 py-2 font-mono text-xs font-bold uppercase focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="twogo-btn bg-[#A8E8ED] px-4 py-2 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {promoStatus && (
                    <p className="text-xs font-bold text-[#7026F5]">{promoStatus}</p>
                  )}
                </form>

                <dl className="space-y-2.5 border-t-2 border-[#111111] pt-4 text-sm font-medium">
                  <div className="flex justify-between">
                    <dt>Subtotal</dt>
                    <dd className="font-mono font-bold tabular-nums">{formatPrice(subtotal)}</dd>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-[#7026F5] font-bold">
                      <dt>Discount ({discountCode})</dt>
                      <dd className="font-mono font-bold tabular-nums">
                        −{formatPrice(discountAmount)}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt>Delivery (Free over ₹998)</dt>
                    <dd className="font-mono font-bold tabular-nums">
                      {deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t-2 border-[#111111] pt-3 text-base font-bold">
                    <dt>Total</dt>
                    <dd className="font-mono text-xl tabular-nums">{formatPrice(total)}</dd>
                  </div>
                </dl>

                <button
                  type="button"
                  onClick={() => onNavigate({ page: "checkout" })}
                  className="twogo-btn-pink flex w-full items-center justify-center gap-2 bg-[#111111] px-6 py-4 font-mono text-xs sm:text-sm font-bold uppercase text-[#FFFDF5] cursor-pointer"
                >
                  <span>PROCEED TO CHECKOUT</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
