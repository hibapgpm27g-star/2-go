import { useEffect } from "react";
import { CheckCircle2, PackageCheck, Sparkles } from "lucide-react";
import { AppRoute, OrderRecord } from "../types";
import { formatPrice } from "../data/products";
import { trackConfirmedPurchase } from "../utils/analytics";

interface OrderConfirmationPageProps {
  order: OrderRecord | null;
  onNavigate: (route: AppRoute) => void;
}

export function OrderConfirmationPage({ order, onNavigate }: OrderConfirmationPageProps) {
  useEffect(() => {
    if (order) {
      trackConfirmedPurchase(order);
    }
  }, [order]);

  if (!order) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#7026F5_100%)] px-4 py-16 text-center">
        <div className="mx-auto max-w-2xl twogo-card bg-[#D7FF43] p-10">
          <h1 className="font-display text-3xl">NO RECENT ORDER FOUND</h1>
          <p className="mt-2 text-sm font-medium text-[#111111]/85">
            Explore our collection to build your 2/GO order.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: "shop", collection: "all" })}
            className="twogo-btn-pink mt-5 bg-[#111111] px-6 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
          >
            Explore Scents
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#7026F5_0%,#38BDF8_55%,#D7FF43_100%)] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="twogo-card bg-[#FFFDF5] p-6 sm:p-10">
          <div className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#D7FF43] px-3.5 py-1.5 font-mono text-xs font-bold text-[#111111]">
            <CheckCircle2 className="h-4 w-4" />
            <span>ORDER CONFIRMED</span>
          </div>

          <h1 className="mt-4 font-display text-4xl sm:text-5xl text-[#111111]">
            YOUR TWO IS ON ITS WAY!
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm font-bold text-[#111111]/85">
            <span>
              Order Number: <strong className="font-mono text-[#7026F5]">{order.orderNumber}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>Estimated Delivery: {order.estimatedDelivery}</span>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="border-2 border-[#111111] bg-[#A8E8ED] p-4 text-xs space-y-1">
              <p className="font-mono font-bold uppercase text-[#7026F5]">Delivery Address</p>
              <p className="font-bold text-sm">{order.customer.fullName}</p>
              <p>{order.customer.email} · {order.customer.mobile}</p>
              <p className="pt-1">
                {order.address.houseBuilding}, {order.address.street}, {order.address.city},{" "}
                {order.address.state} — <span className="font-mono font-bold">{order.address.pinCode}</span>
              </p>
            </div>

            <div className="border-2 border-[#111111] bg-[#F6CADB] p-4 text-xs space-y-1">
              <p className="font-mono font-bold uppercase text-[#7026F5]">Payment Status</p>
              <p className="font-bold text-sm">{order.paymentStatus}</p>
              <p className="text-[#111111]/80">Placed on {order.createdAt}</p>
            </div>
          </div>

          <div className="mt-6 border-2 border-[#111111] bg-white p-5">
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#111111] mb-3">
              <PackageCheck className="h-4 w-4 text-[#7026F5]" />
              <span>Order Summary</span>
            </div>

            <ul className="divide-y-2 divide-[#111111]/15 text-sm">
              {order.items.map((entry, idx) => (
                <li
                  key={`${entry.product.id}-${entry.customSelection ? `${entry.customSelection.sideAScentId}-${entry.customSelection.sideBScentId}` : idx}`}
                  className="flex justify-between py-2.5"
                >
                  <div>
                    <span className="font-bold">{entry.product.name}</span>{" "}
                    <span className="text-xs text-[#111111]/70">× {entry.quantity}</span>
                    <p className="text-xs font-semibold text-[#7026F5]">
                      {entry.customSelection
                        ? `Selected Mix: ${entry.customSelection.sideAScentName} (Side A) + ${entry.customSelection.sideBScentName} (Side B)`
                        : entry.product.pairingLabel}
                    </p>
                  </div>
                  <span className="font-mono font-bold tabular-nums">
                    {formatPrice(entry.product.price * entry.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1.5 border-t-2 border-[#111111] pt-3 text-sm font-medium">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="font-mono font-bold tabular-nums">{formatPrice(order.subtotal)}</dd>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-[#7026F5] font-bold">
                  <dt>Discount ({order.discountCode})</dt>
                  <dd className="font-mono font-bold tabular-nums">
                    −{formatPrice(order.discountAmount)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd className="font-mono font-bold tabular-nums">
                  {order.deliveryCharge === 0 ? "FREE" : formatPrice(order.deliveryCharge)}
                </dd>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <dt>Total</dt>
                <dd className="font-mono text-xl tabular-nums">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: "shop", collection: "all" })}
              className="twogo-btn inline-flex items-center gap-2 bg-[#D7FF43] px-6 py-3.5 font-mono text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              <span>CONTINUE EXPLORING</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: "home" })}
              className="twogo-btn bg-[#A8E8ED] px-6 py-3.5 font-mono text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
            >
              Back to Homepage
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
