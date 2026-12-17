import { OrderRecord, Product } from "../types";

export interface AnalyticsEventRecord {
  id: string;
  name: string;
  params: Record<string, unknown>;
  timestamp: string;
}

export const DEFAULT_GA4_MEASUREMENT_ID = "G-CV0RY0L6Y7";
const GA4_ID_STORAGE_KEY = "twogo_ga4_measurement_id";
const PURCHASED_TXN_STORAGE_KEY = "twogo_ga4_recorded_txns";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const eventHistory: AnalyticsEventRecord[] = [];
const listeners = new Set<() => void>();
const recordedPurchaseIds = new Set<string>();
let lastTrackedPagePath: string | null = null;
let configuredInSessionId: string | null = null;

function pushHistory(name: string, params: Record<string, unknown>): void {
  eventHistory.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    params,
    timestamp: new Date().toLocaleTimeString(),
  });
  if (eventHistory.length > 40) eventHistory.pop();
  listeners.forEach((fn) => fn());
}

export function getConfiguredGa4Id(): string {
  const envId = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_GA4_MEASUREMENT_ID;
  if (typeof window === "undefined") {
    return envId || DEFAULT_GA4_MEASUREMENT_ID;
  }
  const stored = localStorage.getItem(GA4_ID_STORAGE_KEY);
  return (stored && stored.trim()) || envId || DEFAULT_GA4_MEASUREMENT_ID;
}

export function setConfiguredGa4Id(measurementId: string): void {
  const clean = measurementId.trim();
  if (typeof window !== "undefined") {
    if (clean) {
      localStorage.setItem(GA4_ID_STORAGE_KEY, clean);
      initGa4Script(clean);
    } else {
      localStorage.removeItem(GA4_ID_STORAGE_KEY);
    }
  }
  listeners.forEach((fn) => fn());
}

export function initGa4Script(measurementId?: string): void {
  if (typeof window === "undefined") return;
  const id = (measurementId || getConfiguredGa4Id()).trim();
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  if (!id || !/^G-[A-Z0-9]+$/i.test(id)) return;

  const alreadyLoadedScript = document.querySelector(
    `script[src*="googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}"], script[data-twogo-ga4="${id}"]`
  );

  if (!alreadyLoadedScript) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    script.setAttribute("data-twogo-ga4", id);
    document.head.appendChild(script);
    window.gtag("js", new Date());
    window.gtag("config", id, { send_page_view: false });
    configuredInSessionId = id;
    return;
  }

  // index.html configures DEFAULT_GA4_MEASUREMENT_ID once; only re-config if switching to a custom ID
  if (id !== DEFAULT_GA4_MEASUREMENT_ID && configuredInSessionId !== id) {
    window.gtag("config", id, { send_page_view: false });
    configuredInSessionId = id;
  }
}

export function toGa4Item(product: Product, quantity = 1): Record<string, unknown> {
  const category =
    product.collection === "custom"
      ? "Customise Your TWO/GO"
      : product.collection === "women"
      ? "The Her Edit"
      : "The Him Edit";

  return {
    item_id: product.id,
    item_name: product.name,
    item_brand: "2/GO",
    item_category: category,
    item_category2: product.fragranceFamily,
    item_variant: product.pairingLabel,
    price: product.price,
    quantity,
  };
}

export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];

  const needsCurrency =
    "items" in params || "value" in params || "currency" in params;
  const payload: Record<string, unknown> = needsCurrency
    ? { currency: "INR", ...params }
    : { ...params };

  // Strip undefined properties so GA4 payloads stay clean
  for (const key of Object.keys(payload)) {
    if (payload[key] === undefined) {
      delete payload[key];
    }
  }

  const gaId = getConfiguredGa4Id();
  if (typeof window.gtag === "function" && gaId) {
    window.gtag("event", name, payload);
  } else {
    window.dataLayer.push({ event: name, ...payload });
  }

  pushHistory(name, payload);
}

export function trackPageView(pagePath: string, pageTitle: string): void {
  if (typeof window === "undefined") return;
  const normalizedPath = !pagePath || pagePath === "#" ? "#/" : pagePath;

  // Deduplicate identical consecutive route views (StrictMode / clicking active route)
  if (lastTrackedPagePath === normalizedPath) {
    return;
  }
  lastTrackedPagePath = normalizedPath;

  trackEvent("page_view", {
    page_title: pageTitle,
    page_location: window.location.href,
    page_path: normalizedPath,
  });
}

export function trackProductView(product: Product, listName?: string): void {
  trackEvent("view_item", {
    currency: "INR",
    value: product.price,
    items: [toGa4Item(product, 1)],
    ...(listName ? { item_list_name: listName } : {}),
  });
}

export function trackAddToCart(product: Product, quantity = 1): void {
  if (quantity <= 0) return;
  trackEvent("add_to_cart", {
    currency: "INR",
    value: product.price * quantity,
    items: [toGa4Item(product, quantity)],
  });
}

export function trackRemoveFromCart(product: Product, quantity = 1): void {
  if (quantity <= 0) return;
  trackEvent("remove_from_cart", {
    currency: "INR",
    value: product.price * quantity,
    items: [toGa4Item(product, quantity)],
  });
}

/**
 * Records a GA4 ecommerce `purchase` event ONLY when a genuine payment
 * confirmation has been verified (`paymentConfirmed === true`, `isDemoOrder !== true`,
 * and a real `paymentGatewayTransactionId` is present). Demo/test orders are never
 * recorded as sales, and repeated visits to confirmation pages are deduplicated.
 */
export function trackConfirmedPurchase(order: OrderRecord | null): boolean {
  if (
    !order ||
    order.isDemoOrder === true ||
    order.paymentConfirmed !== true ||
    !order.paymentGatewayTransactionId?.trim()
  ) {
    return false;
  }

  const txnId = order.paymentGatewayTransactionId.trim();

  if (recordedPurchaseIds.has(txnId)) {
    return false;
  }

  try {
    const raw = sessionStorage.getItem(PURCHASED_TXN_STORAGE_KEY);
    const saved: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    if (saved.includes(txnId)) {
      recordedPurchaseIds.add(txnId);
      return false;
    }
    saved.push(txnId);
    sessionStorage.setItem(PURCHASED_TXN_STORAGE_KEY, JSON.stringify(saved.slice(-25)));
  } catch {
    // ignore storage restriction
  }

  recordedPurchaseIds.add(txnId);

  trackEvent("purchase", {
    transaction_id: txnId,
    affiliation: "2/GO Online Store",
    currency: "INR",
    value: order.total,
    shipping: order.deliveryCharge,
    coupon: order.discountCode ?? undefined,
    items: order.items.map((entry) => toGa4Item(entry.product, entry.quantity)),
  });

  return true;
}

export function getAnalyticsHistory(): AnalyticsEventRecord[] {
  return [...eventHistory];
}

export function subscribeAnalytics(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
