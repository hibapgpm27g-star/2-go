import { useState } from "react";
import { ChevronDown, Mail, MapPin, Phone, Send } from "lucide-react";
import { AppRoute } from "../types";

interface FaqContactPageProps {
  onNavigate: (route: AppRoute) => void;
}

const FAQ_ITEMS = [
  {
    q: "How does the 2/GO dual-ended bottle work?",
    a: "Each capsule houses two separate 10 ml fragrance chambers sealed inside one sleek body. Pull off the top cap for Side A's fine-mist atomizer, or flip the bottle and pull off the opposite cap for Side B's independent atomizer. They never mix inside the bottle.",
  },
  {
    q: "How do I choose the right 2/GO fragrance?",
    a: "Think about two contrasting moods you experience in a typical day—like crisp morning focus versus warm evening energy. You can also take our 4-question Scent Quiz for an instant match, or test any bottle in our Interactive 3D Studio.",
  },
  {
    q: "How does the 2/GO Scent Quiz match my result?",
    a: "Each answer across the four vibe-check questions contributes weighted preference points across all eight 2/GO capsules based on escape mood, social energy, scent memory, and contrast preference, producing a consistent primary match and runner-up.",
  },
  {
    q: "What are your shipping and delivery timelines?",
    a: "Orders ship within 24–48 business hours and arrive in an estimated 3–5 business days across India. Orders over ₹998 (2+ capsules) qualify for complimentary shipping; single-capsule orders carry a flat ₹49 delivery fee.",
  },
  {
    q: "What is your returns and refunds policy?",
    a: "Unopened, sealed 2/GO capsules can be returned within 14 days of delivery. If a bottle arrives damaged or with an atomizer issue, contact our support placeholder below for an immediate replacement.",
  },
  {
    q: "Which payment methods are supported?",
    a: "Our checkout demonstrates UPI, Credit/Debit Cards, Net Banking, and Cash on Delivery. Currently this storefront runs in Test Mode so no live card or bank account is charged during demonstration orders.",
  },
];

export function FaqContactPage({ onNavigate }: FaqContactPageProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    setName("");
    setEmail("");
    setMessage("");
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#A8E8ED_0%,#C4B5FD_52%,#F6CADB_100%)]">
      <section className="border-b-[3px] border-[#111111] bg-[#7026F5] text-[#FFFDF5]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#D7FF43]">
            SUPPORT & BRAND INQUIRIES
          </p>
          <h1 className="mt-1 font-display text-4xl sm:text-5xl">
            FAQ & CONTACT
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* FAQ Accordion */}
          <div className="lg:col-span-7 space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl mb-4">
              FREQUENTLY ASKED QUESTIONS
            </h2>

            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.q}
                  className="twogo-card-sm overflow-hidden bg-[#FFFDF5]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-display text-sm sm:text-base text-[#111111] cursor-pointer hover:bg-[#D7FF43]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t-2 border-[#111111] bg-[#A8E8ED]/45 px-5 py-4 text-sm font-medium leading-relaxed text-[#111111]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}

            <div className="pt-4">
              <button
                type="button"
                onClick={() => onNavigate({ page: "quiz" })}
                className="twogo-btn bg-[#D7FF43] px-5 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer"
              >
                Take the Scent Quiz →
              </button>
            </div>
          </div>

          {/* Contact Details + Message Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="twogo-card bg-[#D7FF43] p-6">
              <h2 className="font-display text-2xl text-[#111111]">
                CONTACT PLACEHOLDERS
              </h2>
              <p className="mt-1 font-mono text-xs font-bold uppercase text-[#111111]/75">
                Editable brand contact placeholders for launch configuration:
              </p>

              <ul className="mt-4 space-y-3 text-sm font-bold text-[#111111]">
                <li className="flex items-center gap-3">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>hello@twogo-fragrance.example</span>
                </li>
                <li className="flex items-center gap-3">
                  <Phone className="h-4 w-4 shrink-0" />
                  <span className="font-mono">+91 00000 00000 (Placeholder)</span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>2/GO Fragrance Studio · Placeholder Street, Mumbai 400001</span>
                </li>
              </ul>
            </div>

            <div className="twogo-card bg-[#F6CADB] p-6">
              <h3 className="font-display text-xl">SEND A MESSAGE</h3>

              {submitted ? (
                <div className="mt-4 border-2 border-[#111111] bg-[#D7FF43] p-4 text-sm font-bold">
                  Message recorded! Replace the placeholder contact endpoint before production launch.
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-3 block font-mono text-xs uppercase underline cursor-pointer"
                  >
                    Send another note
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1 w-full border-2 border-[#111111] bg-[#FFFDF5] px-3.5 py-2 text-sm font-medium focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">Email</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full border-2 border-[#111111] bg-[#FFFDF5] px-3.5 py-2 text-sm font-medium focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-xs font-bold uppercase">Message</label>
                    <textarea
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Ask about scents, bulk gifting, or orders..."
                      className="mt-1 w-full border-2 border-[#111111] bg-[#FFFDF5] px-3.5 py-2 text-sm font-medium focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="twogo-btn-lime inline-flex w-full items-center justify-center gap-2 bg-[#111111] px-5 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                    <span>Submit Inquiry</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
