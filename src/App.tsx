import { useEffect, useState } from "react";
import { AppRoute, CartItem, OrderRecord } from "./types";
import { getProductById } from "./data/products";
import { initGa4Script, trackEvent } from "./utils/analytics";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { CartDrawer } from "./components/CartDrawer";
import { HomePage } from "./pages/HomePage";
import { ShopPage } from "./pages/ShopPage";
import { ProductDetailPage } from "./pages/ProductDetailPage";
import { Studio3DPage } from "./pages/Studio3DPage";
import { QuizPage } from "./pages/QuizPage";
import { CartPage } from "./pages/CartPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { OrderConfirmationPage } from "./pages/OrderConfirmationPage";
import { AboutPage } from "./pages/AboutPage";
import { FaqContactPage } from "./pages/FaqContactPage";
import { OpeningShowcaseOverlay } from "./components/OpeningShowcaseOverlay";
import { PerfumeFumesOverlay } from "./components/PerfumeFumesOverlay";

const CART_STORAGE_KEY = "twogo_cart_v1";
const WISHLIST_STORAGE_KEY = "twogo_wishlist_v1";
const ORDER_STORAGE_KEY = "twogo_last_order_v1";

function routeToHash(route: AppRoute): string {
  switch (route.page) {
    case "home":
      return "#/";
    case "shop":
      return route.collection && route.collection !== "all"
        ? `#/shop/${route.collection}`
        : "#/shop";
    case "product":
      return `#/product/${route.slug}`;
    case "studio":
      return route.slug ? `#/studio/${route.slug}` : "#/studio";
    case "quiz":
      return "#/quiz";
    case "cart":
      return "#/cart";
    case "checkout":
      return "#/checkout";
    case "confirmation":
      return "#/confirmation";
    case "about":
      return "#/about";
    case "faq":
      return "#/faq";
  }
}

function parseHashToRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, "").trim();
  if (!clean) return { page: "home" };
  const parts = clean.split("/");
  const head = parts[0];
  const arg = parts[1];

  if (head === "shop") {
    if (arg === "women" || arg === "men") return { page: "shop", collection: arg };
    return { page: "shop", collection: "all" };
  }
  if (head === "product" && arg) return { page: "product", slug: arg };
  if (head === "studio") return { page: "studio", slug: arg };
  if (head === "quiz") return { page: "quiz" };
  if (head === "cart") return { page: "cart" };
  if (head === "checkout") return { page: "checkout" };
  if (head === "confirmation") return { page: "confirmation" };
  if (head === "about") return { page: "about" };
  if (head === "faq") return { page: "faq" };
  return { page: "home" };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== "undefined" ? parseHashToRoute(window.location.hash) : { page: "home" }
  );

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [discountCode, setDiscountCode] = useState<string | null>(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showOpening, setShowOpening] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return parseHashToRoute(window.location.hash).page === "home";
  });

  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(() => {
    try {
      const raw = localStorage.getItem(ORDER_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord) : null;
    } catch {
      return null;
    }
  });

  // Initialize GA4 script (if configured)
  useEffect(() => {
    initGa4Script();
  }, []);

  // Sync hash changes (browser back/forward)
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashToRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: "auto" });
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Persist cart & wishlist
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  // Track GA4 page_view on route change
  useEffect(() => {
    trackEvent("page_view", {
      page_title: `2/GO — ${route.page}`,
      page_location: window.location.href,
      page_path: routeToHash(route),
    });
  }, [route]);

  const navigate = (next: AppRoute) => {
    const targetHash = routeToHash(next);
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      setRoute(next);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleAddToCart = (productId: string, qty = 1, openDrawer = true) => {
    const product = getProductById(productId);
    if (!product) return;

    setCart((prev) => {
      const existing = prev.find((i) => i.productId === productId);
      if (existing) {
        return prev.map((i) =>
          i.productId === productId ? { ...i, quantity: Math.min(20, i.quantity + qty) } : i
        );
      }
      return [...prev, { productId, quantity: qty }];
    });

    trackEvent("add_to_cart", {
      value: product.price * qty,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.collection,
          price: product.price,
          quantity: qty,
        },
      ],
    });

    triggerToast(`Added ${product.name} to your bag`);
    if (openDrawer) setCartDrawerOpen(true);
  };

  const handleBuyNow = (productId: string, qty = 1) => {
    handleAddToCart(productId, qty, false);
    navigate({ page: "checkout" });
  };

  const handleUpdateQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      handleRemoveItem(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, quantity: Math.min(20, qty) } : item))
    );
  };

  const handleRemoveItem = (productId: string) => {
    const product = getProductById(productId);
    const existing = cart.find((i) => i.productId === productId);
    setCart((prev) => prev.filter((item) => item.productId !== productId));

    if (product && existing) {
      trackEvent("remove_from_cart", {
        value: product.price * existing.quantity,
        items: [
          {
            item_id: product.id,
            item_name: product.name,
            price: product.price,
            quantity: existing.quantity,
          },
        ],
      });
    }
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      const p = getProductById(productId);
      if (p) triggerToast(exists ? `Removed ${p.name} from saved` : `Saved ${p.name}`);
      return next;
    });
  };

  const handleCompleteOrder = (order: OrderRecord) => {
    setLastOrder(order);
    try {
      localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(order));
    } catch {
      // ignore
    }
    setCart([]);
    setDiscountCode(null);
    navigate({ page: "confirmation" });
  };

  const totalBagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="flex min-h-screen flex-col bg-[#A8E8ED] text-[#111111]">
      {showOpening && (
        <OpeningShowcaseOverlay onComplete={() => setShowOpening(false)} />
      )}
      <PerfumeFumesOverlay />
      <Navbar
        currentRoute={route}
        cartCount={totalBagCount}
        onNavigate={navigate}
        onOpenCartDrawer={() => setCartDrawerOpen(true)}
      />

      <main className="flex-1">
        {route.page === "home" && (
          <HomePage
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(id, q) => handleAddToCart(id, q)}
            onNavigate={navigate}
            onReplayOpening={() => setShowOpening(true)}
          />
        )}

        {route.page === "shop" && (
          <ShopPage
            initialCollection={route.collection ?? "all"}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(id, q) => handleAddToCart(id, q)}
            onNavigate={navigate}
          />
        )}

        {route.page === "product" && (
          <ProductDetailPage
            slug={route.slug}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(id, q) => handleAddToCart(id, q)}
            onBuyNow={handleBuyNow}
            onNavigate={navigate}
          />
        )}

        {route.page === "studio" && (
          <Studio3DPage
            initialSlug={route.slug}
            onAddToCart={(id, q) => handleAddToCart(id, q)}
            onNavigate={navigate}
          />
        )}

        {route.page === "quiz" && (
          <QuizPage
            onAddToCart={(id, q) => handleAddToCart(id, q)}
            onNavigate={navigate}
          />
        )}

        {route.page === "cart" && (
          <CartPage
            items={cart}
            discountCode={discountCode}
            onApplyDiscount={setDiscountCode}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onNavigate={navigate}
          />
        )}

        {route.page === "checkout" && (
          <CheckoutPage
            items={cart}
            discountCode={discountCode}
            onCompleteOrder={handleCompleteOrder}
            onNavigate={navigate}
          />
        )}

        {route.page === "confirmation" && (
          <OrderConfirmationPage order={lastOrder} onNavigate={navigate} />
        )}

        {route.page === "about" && <AboutPage onNavigate={navigate} />}

        {route.page === "faq" && <FaqContactPage onNavigate={navigate} />}
      </main>

      <Footer onNavigate={navigate} />

      <CartDrawer
        open={cartDrawerOpen}
        items={cart}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onNavigate={navigate}
      />

      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 border-[2.5px] border-[#111111] bg-[#D7FF43] px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider text-[#111111] shadow-[4px_4px_0px_#111111]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
