import { useState } from "react";
import { Menu, ShoppingBag, X } from "lucide-react";
import { AppRoute } from "../types";
import { BrandMark } from "./BrandMark";

interface NavbarProps {
  currentRoute: AppRoute;
  cartCount: number;
  onNavigate: (route: AppRoute) => void;
  onOpenCartDrawer: () => void;
}

export function Navbar({
  currentRoute,
  cartCount,
  onNavigate,
  onOpenCartDrawer,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks: { label: string; route: AppRoute; match: AppRoute["page"][] }[] = [
    { label: "Shop", route: { page: "shop", collection: "all" }, match: ["shop", "product"] },
    { label: "Customise Your TWO/GO", route: { page: "customise" }, match: ["customise"] },
    { label: "Scent Quiz", route: { page: "quiz" }, match: ["quiz"] },
    { label: "3D Studio", route: { page: "studio" }, match: ["studio"] },
    { label: "About", route: { page: "about" }, match: ["about"] },
    { label: "FAQ", route: { page: "faq" }, match: ["faq"] },
  ];

  const handleLink = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 border-b-[3px] border-[#111111] bg-[#D7FF43]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 lg:gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => handleLink({ page: "home" })}
          className="text-2xl whitespace-nowrap shrink-0 cursor-pointer hover:scale-[1.03] transition-transform"
          aria-label="2/GO Home"
        >
          <BrandMark variant="header" />
        </button>

        {/* Zone 2: Single-line text nav links */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-6" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active = item.match.includes(currentRoute.page);
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleLink(item.route)}
                className={`relative py-1 text-xs lg:text-sm font-bold uppercase tracking-wide whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? "text-[#7026F5]" : "text-[#111111] hover:text-[#F72585]"
                }`}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[3px] bg-[#111111]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCartDrawer}
            className="twogo-btn-pink flex items-center gap-2 bg-[#111111] px-4 py-2 text-xs sm:text-sm font-bold uppercase text-[#FFFDF5] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4 text-[#D7FF43]" />
            <span className="tabular-nums">Bag ({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="flex md:hidden h-10 w-10 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5] text-[#111111] cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t-[2.5px] border-[#111111] bg-[#A8E8ED] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => {
              const active = item.match.includes(currentRoute.page);
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleLink(item.route)}
                  className={`flex items-center justify-between border-2 border-[#111111] px-4 py-3 text-left text-sm font-bold uppercase cursor-pointer ${
                    active ? "bg-[#F72585] text-[#FFFDF5]" : "bg-[#FFFDF5] text-[#111111]"
                  }`}
                >
                  <span>{item.label}</span>
                  <span>→</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleLink({ page: "cart" })}
              className="mt-1 border-2 border-[#111111] bg-[#7026F5] px-4 py-3 text-left text-sm font-bold uppercase text-[#FFFDF5] cursor-pointer"
            >
              View Full Bag ({cartCount})
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
