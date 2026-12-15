export interface AnalyticsEventRecord {
  id: string;
  name: string;
  params: Record<string, unknown>;
  timestamp: string;
}

const GA4_ID_STORAGE_KEY = "twogo_ga4_measurement_id";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const eventHistory: AnalyticsEventRecord[] = [];
const listeners = new Set<() => void>();

export function getConfiguredGa4Id(): string {
  const envId = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GA4_MEASUREMENT_ID;
  if (typeof window === "undefined") return envId || "";
  return localStorage.getItem(GA4_ID_STORAGE_KEY) || envId || "";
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
  const id = measurementId || getConfiguredGa4Id();
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  if (id && /^G-[A-Z0-9]+$/i.test(id)) {
    const existing = document.querySelector(`script[data-twogo-ga4="${id}"]`);
    if (!existing) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
      script.setAttribute("data-twogo-ga4", id);
      document.head.appendChild(script);
      window.gtag("js", new Date());
      window.gtag("config", id, { send_page_view: false });
    }
  }
}

export function trackEvent(name: string, params: Record<string, unknown> = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];

  const payload = {
    ...params,
    currency: params.currency ?? "INR",
  };

  if (typeof window.gtag === "function" && getConfiguredGa4Id()) {
    window.gtag("event", name, payload);
  } else {
    window.dataLayer.push({ event: name, ...payload });
  }

  eventHistory.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    params: payload,
    timestamp: new Date().toLocaleTimeString(),
  });
  if (eventHistory.length > 40) eventHistory.pop();
  listeners.forEach((fn) => fn());
}

export function getAnalyticsHistory(): AnalyticsEventRecord[] {
  return [...eventHistory];
}

export function subscribeAnalytics(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
