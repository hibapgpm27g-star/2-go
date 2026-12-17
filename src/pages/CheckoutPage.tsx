import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Info, ShieldCheck } from "lucide-react";
import {
  AppRoute,
  CartItem,
  CustomerInfo,
  DeliveryAddress,
  OrderRecord,
  PaymentMethod,
} from "../types";
import { formatPrice } from "../data/products";
import { getCartItemKey, resolveCartProduct } from "../data/customKits";
import { calculateTotals } from "./CartPage";
import { toGa4Item, trackEvent } from "../utils/analytics";

interface CheckoutPageProps {
  items: CartItem[];
  discountCode: string | null;
  onCompleteOrder: (order: OrderRecord) => void;
  onNavigate: (route: AppRoute) => void;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  upi: "UPI (Test Mode)",
  card: "Credit / Debit Card (Test Mode)",
  netbanking: "Net Banking (Test Mode)",
  cod: "Cash on Delivery (Demo)",
};

export function CheckoutPage({
  items,
  discountCode,
  onCompleteOrder,
  onNavigate,
}: CheckoutPageProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [customer, setCustomer] = useState<CustomerInfo>({
    fullName: "",
    email: "",
    mobile: "",
  });

  const [address, setAddress] = useState<DeliveryAddress>({
    houseBuilding: "",
    street: "",
    city: "",
    state: "",
    pinCode: "",
    instructions: "",
  });

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("upi");
  const [upiId, setUpiId] = useState("explorer@upi");
  const [testPaymentAuthorized, setTestPaymentAuthorized] = useState(true);

  const { subtotal, discountAmount, deliveryCharge, total } = calculateTotals(items, discountCode);

  const hasTrackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (hasTrackedCheckoutRef.current || items.length === 0) return;
    hasTrackedCheckoutRef.current = true;

    const gaItems = items
      .map((item) => {
        const p = resolveCartProduct(item);
        return p ? toGa4Item(p, item.quantity) : null;
      })
      .filter((x): x is Record<string, unknown> => x !== null);

    trackEvent("begin_checkout", {
      currency: "INR",
      value: total,
      coupon: discountCode ?? undefined,
      items: gaItems,
    });
  }, [items, total, discountCode]);

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#7026F5_100%)] px-4 py-16 text-center">
        <div className="mx-auto max-w-2xl twogo-card bg-[#D7FF43] p-10">
          <h1 className="font-display text-3xl">NO ITEMS TO CHECK OUT</h1>
          <p className="mt-2 text-sm font-medium text-[#111111]/85">
            Add at least one 2/GO capsule to your bag before checking out.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ page: "shop", collection: "all" })}
            className="twogo-btn-pink mt-6 bg-[#111111] px-6 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
          >
            Browse Scents
          </button>
        </div>
      </div>
    );
  }

  const validateStep1 = (): boolean => {
    const next: Record<string, string> = {};
    if (customer.fullName.trim().length < 2) next.fullName = "Enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email.trim()))
      next.email = "Enter a valid email address.";
    if (!/^\d{10}$/.test(customer.mobile.replace(/\D/g, "")))
      next.mobile = "Enter a 10-digit mobile number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = (): boolean => {
    const next: Record<string, string> = {};
    if (!address.houseBuilding.trim()) next.houseBuilding = "Enter house or building details.";
    if (!address.street.trim()) next.street = "Enter street or locality.";
    if (!address.city.trim()) next.city = "Enter city.";
    if (!address.state.trim()) next.state = "Enter state.";
    if (!/^\d{6}$/.test(address.pinCode.trim())) next.pinCode = "Enter a 6-digit PIN code.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const buildCheckoutItems = () =>
    items
      .map((item) => {
        const p = resolveCartProduct(item);
        return p ? toGa4Item(p, item.quantity) : null;
      })
      .filter((x): x is Record<string, unknown> => x !== null);

  const handleStepNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      trackEvent("add_shipping_info", {
        currency: "INR",
        value: total,
        shipping_tier: deliveryCharge === 0 ? "Free Standard" : "Standard",
        items: buildCheckoutItems(),
      });
      setStep(3);
    } else if (step === 3) {
      if (paymentMethod !== "cod" && !testPaymentAuthorized) {
        setErrors({
          payment: "Confirm test-mode transaction authorization to proceed to review.",
        });
        return;
      }
      setErrors({});
      trackEvent("add_payment_info", {
        currency: "INR",
        value: total,
        payment_type: PAYMENT_LABELS[paymentMethod],
        items: buildCheckoutItems(),
      });
      setStep(4);
    }
  };

  const handleConfirmTestOrder = () => {
    const orderNumber = `TG-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const orderItems = items
      .map((item) => {
        const product = resolveCartProduct(item);
        return product
          ? {
              product,
              quantity: item.quantity,
              ...(item.customSelection ? { customSelection: item.customSelection } : {}),
            }
          : null;
      })
      .filter(
        (x): x is NonNullable<typeof x> => x !== null
      );

    const paymentStatus =
      paymentMethod === "cod"
        ? "Cash on Delivery (Demo) — Pay on arrival"
        : "Test-Mode Payment Verified (No real card/UPI charged)";

    const record: OrderRecord = {
      orderNumber,
      createdAt: new Date().toLocaleString(),
      items: orderItems,
      customer,
      address,
      paymentMethod,
      paymentStatus,
      subtotal,
      discountCode,
      discountAmount,
      deliveryCharge,
      total,
      estimatedDelivery: "3–5 business days (estimated)",
      isDemoOrder: true,
      paymentConfirmed: false,
    };

    // Test-mode / demo storefront orders must NOT emit GA4 `purchase` sales events.
    // Real `purchase` events are emitted only on OrderConfirmationPage when genuine gateway payment is verified.
    trackEvent("demo_order_completed", {
      demo_order_id: orderNumber,
      payment_method: paymentMethod,
      item_count: orderItems.reduce((sum, entry) => sum + entry.quantity, 0),
    });

    onCompleteOrder(record);
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#C4B5FD_52%,#F6CADB_100%)]">
      {/* Header Banner */}
      <section className="border-b-[3px] border-[#111111] bg-[#7026F5] text-[#FFFDF5]">
        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <button
                type="button"
                onClick={() => onNavigate({ page: "cart" })}
                className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#D7FF43] hover:underline cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Bag</span>
              </button>
              <h1 className="mt-1 font-display text-3xl sm:text-5xl">
                TEST-MODE CHECKOUT
              </h1>
            </div>

            <div className="border-2 border-[#111111] bg-[#D7FF43] px-3.5 py-2 font-mono text-xs font-bold uppercase text-[#111111]">
              Demo Storefront · No Live Payment Gateway Connected
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { num: 1, title: "1. CUSTOMER INFO" },
              { num: 2, title: "2. ADDRESS" },
              { num: 3, title: "3. PAYMENT (TEST)" },
              { num: 4, title: "4. REVIEW" },
            ].map((s) => (
              <div
                key={s.num}
                className={`border-2 border-[#111111] px-3 py-2 font-mono text-xs font-bold ${
                  step === s.num
                    ? "bg-[#D7FF43] text-[#111111] shadow-[3px_3px_0px_#111111]"
                    : step > s.num
                    ? "bg-[#111111] text-[#FFFDF5]"
                    : "bg-[#FFFDF5] text-[#111111]/60"
                }`}
              >
                {s.title}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Active Step Form */}
          <div className="lg:col-span-7">
            <div className="twogo-card bg-[#FFFDF5] p-6 sm:p-8">
              {step === 1 && (
                <div className="space-y-4">
                  <h2 className="font-display text-2xl">STEP 1: CUSTOMER INFORMATION</h2>
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={customer.fullName}
                      onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                      placeholder="Aarav Mehta"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 text-sm font-medium focus:outline-none"
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.fullName}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 text-sm font-medium focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      Mobile Number (10 digits) *
                    </label>
                    <input
                      type="tel"
                      value={customer.mobile}
                      onChange={(e) => setCustomer({ ...customer, mobile: e.target.value })}
                      placeholder="9876543210"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 font-mono text-sm font-bold focus:outline-none"
                    />
                    {errors.mobile && (
                      <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.mobile}</p>
                    )}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <h2 className="font-display text-2xl">STEP 2: DELIVERY ADDRESS</h2>

                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      House / Flat / Building *
                    </label>
                    <input
                      type="text"
                      value={address.houseBuilding}
                      onChange={(e) => setAddress({ ...address, houseBuilding: e.target.value })}
                      placeholder="Apt 402, Horizon Towers"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 text-sm font-medium focus:outline-none"
                    />
                    {errors.houseBuilding && (
                      <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.houseBuilding}</p>
                    )}
                  </div>

                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      Street / Locality *
                    </label>
                    <input
                      type="text"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      placeholder="12th Main Road, Indiranagar"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 text-sm font-medium focus:outline-none"
                    />
                    {errors.street && (
                      <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.street}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block font-mono text-xs font-bold uppercase">City *</label>
                      <input
                        type="text"
                        value={address.city}
                        onChange={(e) => setAddress({ ...address, city: e.target.value })}
                        placeholder="Bengaluru"
                        className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-3.5 py-2.5 text-sm font-medium focus:outline-none"
                      />
                      {errors.city && (
                        <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.city}</p>
                      )}
                    </div>
                    <div>
                      <label className="block font-mono text-xs font-bold uppercase">State *</label>
                      <input
                        type="text"
                        value={address.state}
                        onChange={(e) => setAddress({ ...address, state: e.target.value })}
                        placeholder="Karnataka"
                        className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-3.5 py-2.5 text-sm font-medium focus:outline-none"
                      />
                      {errors.state && (
                        <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.state}</p>
                      )}
                    </div>
                    <div>
                      <label className="block font-mono text-xs font-bold uppercase">PIN Code *</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={address.pinCode}
                        onChange={(e) => setAddress({ ...address, pinCode: e.target.value })}
                        placeholder="560038"
                        className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-3.5 py-2.5 font-mono text-sm font-bold focus:outline-none"
                      />
                      {errors.pinCode && (
                        <p className="mt-1 text-xs font-bold text-[#F72585]">{errors.pinCode}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">
                      Delivery Instructions (Optional)
                    </label>
                    <input
                      type="text"
                      value={address.instructions}
                      onChange={(e) => setAddress({ ...address, instructions: e.target.value })}
                      placeholder="Leave with building reception"
                      className="mt-1.5 w-full border-2 border-[#111111] bg-[#A8E8ED]/35 px-4 py-2.5 text-sm font-medium focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 border-2 border-[#111111] bg-[#D7FF43] p-4 text-xs font-semibold text-[#111111]">
                    <Info className="h-4 w-4 shrink-0 mt-0.5" />
                    <p>
                      <strong>Test-Mode Payment Demonstration:</strong> No live payment gateway is connected. Selecting UPI, Card, or Net Banking runs a verified test transaction without charging real funds.
                    </p>
                  </div>

                  <h2 className="font-display text-2xl">STEP 3: PAYMENT SELECTION</h2>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {(["upi", "card", "netbanking", "cod"] as PaymentMethod[]).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`flex items-center gap-3 border-2 border-[#111111] p-4 text-left cursor-pointer transition-colors ${
                          paymentMethod === method
                            ? "bg-[#D7FF43] shadow-[4px_4px_0px_#111111]"
                            : "bg-[#A8E8ED]/35 hover:bg-[#F6CADB]/50"
                        }`}
                      >
                        <CreditCard className="h-5 w-5 shrink-0" />
                        <span className="font-mono text-xs font-bold uppercase">
                          {PAYMENT_LABELS[method]}
                        </span>
                      </button>
                    ))}
                  </div>

                  {paymentMethod === "upi" && (
                    <div className="border-2 border-[#111111] bg-[#A8E8ED]/40 p-4">
                      <label className="block font-mono text-xs font-bold uppercase">Test UPI Handle</label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="mt-1.5 w-full border-2 border-[#111111] bg-white px-3 py-2 font-mono text-xs font-bold"
                      />
                    </div>
                  )}

                  {paymentMethod !== "cod" && (
                    <label className="flex items-center gap-2.5 border-2 border-[#111111] bg-[#F6CADB]/60 p-3 text-xs font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={testPaymentAuthorized}
                        onChange={(e) => setTestPaymentAuthorized(e.target.checked)}
                        className="h-4 w-4 accent-[#7026F5]"
                      />
                      <span>Simulate verified test-mode payment approval</span>
                    </label>
                  )}

                  {errors.payment && (
                    <p className="text-xs font-bold text-[#F72585]">{errors.payment}</p>
                  )}
                </div>
              )}

              {step === 4 && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl">STEP 4: ORDER REVIEW</h2>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="border-2 border-[#111111] bg-[#A8E8ED]/45 p-4 text-xs space-y-1">
                      <p className="font-mono font-bold uppercase text-[#7026F5]">Customer & Delivery</p>
                      <p className="font-bold text-sm">{customer.fullName}</p>
                      <p>{customer.email} · {customer.mobile}</p>
                      <p className="pt-1">
                        {address.houseBuilding}, {address.street}, {address.city}, {address.state} —{" "}
                        <span className="font-mono font-bold">{address.pinCode}</span>
                      </p>
                      {address.instructions && (
                        <p className="text-[#111111]/75">Note: {address.instructions}</p>
                      )}
                    </div>

                    <div className="border-2 border-[#111111] bg-[#F6CADB]/50 p-4 text-xs space-y-1">
                      <p className="font-mono font-bold uppercase text-[#7026F5]">Payment Method</p>
                      <p className="font-bold text-sm">{PAYMENT_LABELS[paymentMethod]}</p>
                      <p className="text-[#111111]/80">
                        {paymentMethod === "cod"
                          ? "Payment collected upon delivery."
                          : "Processed in test mode (no live charge)."}
                      </p>
                    </div>
                  </div>

                  <div className="border-2 border-[#111111] bg-[#FFFDF5] p-4">
                    <p className="font-mono text-xs font-bold uppercase text-[#111111]/75 mb-3">
                      Items ({items.reduce((s, i) => s + i.quantity, 0)})
                    </p>
                    <ul className="divide-y-2 divide-[#111111]/15 text-sm">
                      {items.map((item) => {
                        const p = resolveCartProduct(item);
                        if (!p) return null;
                        return (
                          <li key={getCartItemKey(item)} className="flex justify-between py-2">
                            <div>
                              <span className="font-bold">{p.name}</span>{" "}
                              <span className="text-xs text-[#111111]/70">× {item.quantity}</span>
                              <p className="text-xs font-semibold text-[#7026F5]">
                                {item.customSelection
                                  ? `Selected Mix: ${item.customSelection.sideAScentName} (Side A) + ${item.customSelection.sideBScentName} (Side B)`
                                  : p.pairingLabel}
                              </p>
                            </div>
                            <span className="font-mono font-bold tabular-nums">
                              {formatPrice(p.price * item.quantity)}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              )}

              {/* Step Navigation */}
              <div className="mt-7 flex items-center justify-between gap-4 border-t-2 border-[#111111] pt-5">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3 | 4)}
                    className="inline-flex items-center gap-1.5 border-2 border-[#111111] bg-[#FFFDF5] px-4 py-2.5 font-mono text-xs font-bold uppercase cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>
                ) : (
                  <div />
                )}

                {step < 4 ? (
                  <button
                    type="button"
                    onClick={handleStepNext}
                    className="twogo-btn-pink inline-flex items-center gap-2 bg-[#111111] px-6 py-3 font-mono text-xs sm:text-sm font-bold uppercase text-[#FFFDF5] cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmTestOrder}
                    className="twogo-btn inline-flex items-center gap-2 bg-[#D7FF43] px-6 py-3.5 font-mono text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>CONFIRM TEST ORDER ({formatPrice(total)})</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sticky Totals Column */}
          <div className="lg:col-span-5">
            <div className="twogo-card bg-[#D7FF43] p-6 space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#7026F5]">
                <ShieldCheck className="h-4 w-4" />
                <span>Order Totals</span>
              </div>

              <dl className="space-y-2.5 text-sm font-medium">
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
                  <dt>Delivery</dt>
                  <dd className="font-mono font-bold tabular-nums">
                    {deliveryCharge === 0 ? "FREE" : formatPrice(deliveryCharge)}
                  </dd>
                </div>
                <div className="flex justify-between border-t-2 border-[#111111] pt-3 text-base font-bold">
                  <dt>Final Total</dt>
                  <dd className="font-mono text-2xl tabular-nums">{formatPrice(total)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
