import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { CartItem, AppRoute } from "../types";
import { formatPrice } from "../data/products";
import { getCartItemKey, resolveCartProduct } from "../data/customKits";
import { ProductBottleArt } from "./ProductBottleArt";

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (itemKey: string, qty: number) => void;
  onRemoveItem: (itemKey: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
}: CartDrawerProps) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const product = resolveCartProduct(item);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);

  const freeShippingThreshold = 998;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/65" role="dialog" aria-modal="true">
      <div className="flex h-full w-full max-w-md flex-col border-l-[3px] border-[#111111] bg-[#A8E8ED]">
        {/* Header */}
        <div className="flex items-center justify-between border-b-[3px] border-[#111111] bg-[#D7FF43] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5" />
            <h2 className="font-display text-xl">YOUR 2/GO BAG</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="border-b-2 border-[#111111] bg-[#7026F5] px-5 py-2.5 font-mono text-xs font-bold uppercase text-[#FFFDF5]">
            {remainingForFree === 0
              ? "Free tracked delivery unlocked on this order!"
              : `Add ${formatPrice(remainingForFree)} more (2+ capsules) for free delivery.`}
          </div>
        )}

        {/* Item List */}
        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="h-12 w-12 text-[#111111]/45" />
              <p className="mt-4 font-display text-xl">YOUR BAG IS EMPTY</p>
              <p className="mt-1.5 text-xs font-medium text-[#111111]/80">
                Explore all eight dual-ended capsules or customise your own TWO/GO mixing kit.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ page: "shop", collection: "all" });
                }}
                className="twogo-btn mt-5 bg-[#D7FF43] px-5 py-2.5 font-mono text-xs font-bold uppercase cursor-pointer"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => {
                const product = resolveCartProduct(item);
                if (!product) return null;
                const itemKey = getCartItemKey(item);
                return (
                  <li
                    key={itemKey}
                    className="flex items-center gap-3.5 border-2 border-[#111111] bg-[#FFFDF5] p-3 shadow-[4px_4px_0px_#111111]"
                  >
                    <div
                      className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden border-2 border-[#111111]"
                      style={{ background: product.cardGradientCss }}
                    >
                      <ProductBottleArt product={product} variant="studio" size="sm" />
                    </div>

                    <div className="min-w-0 flex-1">
                      {(item.customSelection || product.collection === "custom") && (
                        <span className="inline-block border border-[#111111] bg-[#D7FF43] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase">
                          CUSTOM MIX KIT BOX
                        </span>
                      )}
                      <p className="font-display text-base truncate">{product.name}</p>
                      <p className="text-[11px] font-bold text-[#7026F5] truncate">
                        {item.customSelection
                          ? `${item.customSelection.sideAScentName} + ${item.customSelection.sideBScentName}`
                          : product.pairingLabel}
                      </p>
                      <p className="mt-1 font-mono text-xs font-bold tabular-nums">
                        {formatPrice(product.price * item.quantity)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => onRemoveItem(itemKey)}
                        aria-label={`Remove ${product.name}`}
                        className="text-[#111111]/70 hover:text-[#F72585] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>

                      <div className="inline-flex items-center border-2 border-[#111111] bg-[#FFFDF5]">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(itemKey, item.quantity - 1)}
                          aria-label="Decrease"
                          className="p-1.5 hover:bg-[#D7FF43] cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(itemKey, item.quantity + 1)}
                          aria-label="Increase"
                          className="p-1.5 hover:bg-[#D7FF43] cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="border-t-[3px] border-[#111111] bg-[#FFFDF5] p-5 space-y-3">
            <div className="flex items-center justify-between text-sm font-bold uppercase">
              <span>Subtotal</span>
              <span className="font-mono text-lg tabular-nums">{formatPrice(subtotal)}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ page: "cart" });
                }}
                className="border-2 border-[#111111] bg-[#D7FF43] py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer hover:bg-[#A8E8ED]"
              >
                View Full Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ page: "checkout" });
                }}
                className="twogo-btn-pink bg-[#111111] py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
              >
                Checkout →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
