import { useEffect, useState } from "react";
import { BarChart3, X } from "lucide-react";
import { AppRoute } from "../types";
import { BrandMark } from "./BrandMark";
import {
  AnalyticsEventRecord,
  getAnalyticsHistory,
  getConfiguredGa4Id,
  setConfiguredGa4Id,
  subscribeAnalytics,
} from "../utils/analytics";

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
}

type LegalTopic = "shipping" | "returns" | "privacy" | "terms" | null;

const LEGAL_COPY: Record<Exclude<LegalTopic, null>, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping & Delivery",
    body: [
      "Standard tracked courier delivery across India in 3–5 business days after order confirmation.",
      "Complimentary shipping on all orders above ₹998 (2+ capsules); flat ₹49 shipping fee on single-capsule orders.",
      "Every 2/GO dual capsule ships in a protective shock-cushioned recyclable box.",
    ],
  },
  returns: {
    title: "Returns & Refunds",
    body: [
      "Unopened capsules in original sealed packaging may be returned within 14 days of delivery.",
      "If a capsule arrives damaged or with an atomizer fault, reach out via the FAQ/Contact page for a prompt replacement.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    body: [
      "Order details and cart contents on this storefront are stored locally in your browser during your session.",
      "Optional Google Analytics 4 (GA4) tracking activates only when a valid GA4 Measurement ID is configured.",
    ],
  },
  terms: {
    title: "Terms of Use",
    body: [
      "2/GO fragrance concepts, dual-ended capsule visuals, and interactive 3D studio experiences are presented for brand showcase and test-mode e-commerce checkout.",
      "Test transactions do not charge real payment instruments unless a live gateway is connected.",
    ],
  },
};

export function Footer({ onNavigate }: FooterProps) {
  const [legalModal, setLegalModal] = useState<LegalTopic>(null);
  const [gaModalOpen, setGaModalOpen] = useState(false);
  const [gaIdInput, setGaIdInput] = useState(() => getConfiguredGa4Id());
  const [gaSaved, setGaSaved] = useState(false);
  const [history, setHistory] = useState<AnalyticsEventRecord[]>(() => getAnalyticsHistory());

  useEffect(() => {
    return subscribeAnalytics(() => {
      setHistory(getAnalyticsHistory());
    });
  }, []);

  const handleSaveGa = (e: React.FormEvent) => {
    e.preventDefault();
    setConfiguredGa4Id(gaIdInput);
    setGaSaved(true);
    setTimeout(() => setGaSaved(false), 2500);
  };

  return (
    <footer className="border-t-[3px] border-[#111111] bg-[#111111] text-[#FFFDF5]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          {/* Brand Column */}
          <div className="md:col-span-1">
            <p className="text-3xl">
              <BrandMark variant="footer" />
            </p>
            <p className="mt-3 text-sm text-[#FFFDF5]/80 leading-relaxed">
              Two scents. Zero limits. Explore two sides of you with our dual-ended capsule fragrance system.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: "quiz" })}
              className="twogo-btn-lime mt-5 inline-flex items-center gap-2 bg-[#7026F5] px-4 py-2 text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
            >
              <span>Take Scent Quiz →</span>
            </button>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide text-[#D7FF43]">
              EXPLORE
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "all" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Shop All 8 Capsules
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "customise" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Customise Your TWO/GO
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "women" })}
                  className="hover:text-[#F6CADB] cursor-pointer transition-colors"
                >
                  The Her Edit (Women's)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "shop", collection: "men" })}
                  className="hover:text-[#A8E8ED] cursor-pointer transition-colors"
                >
                  The Him Edit (Men's)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "quiz" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Take the Scent Quiz
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "studio" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Interactive 3D Studio
                </button>
              </li>
            </ul>
          </div>

          {/* Support & Policies */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide text-[#A8E8ED]">
              HELP & POLICIES
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "about" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  About 2/GO
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: "faq" })}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  FAQ & Contact
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal("shipping")}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal("returns")}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Returns & Refunds
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal("privacy")}
                  className="hover:text-[#D7FF43] cursor-pointer transition-colors"
                >
                  Privacy & Terms
                </button>
              </li>
            </ul>
          </div>

          {/* Contact & GA4 Setup */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wide text-[#FF6B1A]">
              CONNECT
            </h3>
            <div className="mt-3 space-y-2 text-sm text-[#FFFDF5]/80">
              <p>hello@twogo-fragrance.example</p>
              <p>@twogo.fragrance (Instagram / TikTok)</p>
              <p>Studio Placeholder · Mumbai, India</p>
            </div>
            <button
              type="button"
              onClick={() => setGaModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 border-2 border-[#FFFDF5]/40 bg-[#7026F5] px-3 py-2 text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer hover:bg-[#F72585] transition-colors"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[#D7FF43]" />
              <span>GA4 Analytics Config</span>
            </button>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#FFFDF5]/20 pt-6 text-xs text-[#FFFDF5]/65 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} 2/GO™ Fragrance. All rights reserved.</p>
          <div className="flex flex-wrap gap-5">
            <button
              type="button"
              onClick={() => setLegalModal("privacy")}
              className="hover:text-[#FFFDF5] cursor-pointer"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => setLegalModal("terms")}
              className="hover:text-[#FFFDF5] cursor-pointer"
            >
              Terms
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: "faq" })}
              className="hover:text-[#FFFDF5] cursor-pointer"
            >
              Contact
            </button>
          </div>
        </div>
      </div>

      {/* Policy Modal */}
      {legalModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="twogo-card w-full max-w-lg bg-[#A8E8ED] p-6 text-[#111111]">
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#111111] pb-3">
              <h3 className="font-display text-xl font-bold">{LEGAL_COPY[legalModal].title}</h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#D7FF43] cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm font-medium leading-relaxed text-[#111111]">
              {LEGAL_COPY[legalModal].body.map((p, idx) => (
                <p key={idx}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GA4 Measurement ID Configuration & Event Log Modal */}
      {gaModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="twogo-card w-full max-w-xl bg-[#D7FF43] p-6 text-[#111111]">
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#111111] pb-3">
              <h3 className="font-display text-xl font-bold">Google Analytics 4 Integration</h3>
              <button
                type="button"
                onClick={() => setGaModalOpen(false)}
                className="flex h-9 w-9 items-center justify-center border-2 border-[#111111] bg-[#F72585] text-white cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveGa} className="mt-4 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-wide">
                GA4 Measurement ID (e.g. G-XXXXXXXXXX)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={gaIdInput}
                  onChange={(e) => setGaIdInput(e.target.value)}
                  placeholder="Enter your GA4 Measurement ID"
                  className="flex-1 border-2 border-[#111111] bg-[#FFFDF5] px-3.5 py-2 font-mono text-sm focus:outline-none"
                />
                <button
                  type="submit"
                  className="twogo-btn bg-[#111111] px-4 py-2 text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                >
                  {gaSaved ? "Saved" : "Save ID"}
                </button>
              </div>
              <p className="text-xs font-medium text-[#111111]/85">
                Leave blank to log events strictly to <code className="font-mono">window.dataLayer</code> without sending external GA4 requests.
              </p>
            </form>

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wide">
                Recent dataLayer Events ({history.length})
              </p>
              <div className="mt-2 max-h-52 overflow-y-auto border-2 border-[#111111] bg-[#111111] p-3 font-mono text-xs text-[#FFFDF5]">
                {history.length === 0 ? (
                  <p className="text-[#FFFDF5]/60">No events tracked yet.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {history.map((ev) => (
                      <li key={ev.id} className="border-b border-white/10 pb-1">
                        <span className="text-[#D7FF43]">{ev.name}</span>{" "}
                        <span className="text-white/50">({ev.timestamp})</span>
                        <div className="text-[11px] text-[#A8E8ED] truncate">
                          {JSON.stringify(ev.params)}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
