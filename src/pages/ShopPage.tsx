import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Search, SlidersHorizontal } from "lucide-react";
import { PRODUCTS, formatPrice } from "../data/products";
import { AppRoute, CollectionType, FragranceFamily, Product } from "../types";
import { ProductBottleArt } from "../components/ProductBottleArt";
import { toGa4Item, trackEvent } from "../utils/analytics";

interface ShopPageProps {
  initialCollection?: CollectionType | "all";
  wishlist: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (productId: string, qty?: number) => void;
  onNavigate: (route: AppRoute) => void;
}

const FAMILIES: Array<FragranceFamily | "All"> = [
  "All",
  "Citrus",
  "Fruity",
  "Floral",
  "Aquatic",
  "Woody",
  "Spicy",
];

type SortOption = "popular" | "price_asc" | "price_desc";

export function ShopPage({
  initialCollection = "all",
  wishlist,
  onToggleWishlist,
  onAddToCart,
  onNavigate,
}: ShopPageProps) {
  const [collection, setCollection] = useState<CollectionType | "all">(initialCollection);
  const [family, setFamily] = useState<FragranceFamily | "All">("All");
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("popular");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setCollection(initialCollection);
  }, [initialCollection]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (collection !== "all" && p.collection !== collection) return false;
      if (family !== "All" && p.fragranceFamily !== family) return false;
      if (onlyWishlist && !wishlist.includes(p.id)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.pairingLabel.toLowerCase().includes(q) &&
        !p.fragranceFamily.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "price_asc") return a.price - b.price;
      if (sortBy === "price_desc") return b.price - a.price;
      return a.popularityRank - b.popularityRank;
    });
  }, [collection, family, onlyWishlist, sortBy, searchQuery, wishlist]);

  const lastListSignatureRef = useRef<string | null>(null);

  useEffect(() => {
    const signature = `${collection}|${family}|${sortBy}|${onlyWishlist}|${searchQuery.trim()}|${filteredProducts
      .map((p) => p.id)
      .join(",")}`;
    if (lastListSignatureRef.current === signature) return;
    lastListSignatureRef.current = signature;

    trackEvent("view_item_list", {
      item_list_name: collection === "all" ? "All 2/GO Capsules" : `${collection} Collection`,
      items: filteredProducts.map((p, idx) => ({ ...toGa4Item(p, 1), index: idx + 1 })),
    });
  }, [collection, family, sortBy, onlyWishlist, searchQuery, filteredProducts]);

  const handleSelectProduct = (product: Product) => {
    trackEvent("select_item", {
      item_list_name: "Shop Catalog",
      items: [toGa4Item(product, 1)],
    });
    onNavigate({ page: "product", slug: product.slug });
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(165deg,#A8E8ED_0%,#C4B5FD_52%,#F6CADB_100%)]">
      {/* Page Header Banner */}
      <section className="border-b-[3px] border-[#111111] bg-[#7026F5] text-[#FFFDF5]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#D7FF43]">
            PICK A MOOD. PACK ANOTHER.
          </p>
          <div className="mt-2 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="font-display text-4xl sm:text-6xl tracking-tight">
                MEET ALL EIGHT.
              </h1>
              <p className="mt-2 max-w-xl text-sm sm:text-base font-medium text-[#FFFDF5]/90">
                Every 2/GO capsule packs two independent fragrances with removable caps and fine-mist atomizers on both ends — ₹499 each.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: "quiz" })}
              className="twogo-btn w-fit bg-[#D7FF43] px-5 py-3 text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer whitespace-nowrap"
            >
              Take Scent Quiz →
            </button>
          </div>
        </div>
      </section>

      {/* Filter & Sort Bar */}
      <section className="border-b-[3px] border-[#111111] bg-[#D7FF43]">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Collection Tabs */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "all", label: "ALL EIGHT (8)" },
                  { id: "women", label: "THE HER EDIT (4)" },
                  { id: "men", label: "THE HIM EDIT (4)" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollection(tab.id)}
                  className={`border-2 border-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                    collection === tab.id
                      ? "bg-[#111111] text-[#D7FF43] shadow-[3px_3px_0px_#F72585]"
                      : "bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setOnlyWishlist((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 border-2 border-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  onlyWishlist
                    ? "bg-[#F72585] text-[#FFFDF5] shadow-[3px_3px_0px_#111111]"
                    : "bg-[#FFFDF5] text-[#111111] hover:bg-[#F6CADB]"
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${onlyWishlist ? "fill-white" : ""}`} />
                <span>SAVED ({wishlist.length})</span>
              </button>
            </div>

            {/* Search + Sort */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#111111]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search scents..."
                  className="w-48 sm:w-56 border-2 border-[#111111] bg-[#FFFDF5] py-2 pl-9 pr-3 text-xs font-bold focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#111111]" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="Sort products"
                  className="border-2 border-[#111111] bg-[#FFFDF5] px-3 py-2 font-mono text-xs font-bold uppercase cursor-pointer focus:outline-none"
                >
                  <option value="popular">Sort: Popularity</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>

          {/* Fragrance Family Filter Row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 font-mono text-xs font-bold uppercase text-[#111111]">
              Family:
            </span>
            {FAMILIES.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFamily(f)}
                className={`border-2 border-[#111111] px-3 py-1 font-mono text-xs font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  family === f
                    ? "bg-[#7026F5] text-[#FFFDF5]"
                    : "bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {filteredProducts.length === 0 ? (
          <div className="twogo-card bg-[#F6CADB] p-12 text-center">
            <p className="font-display text-2xl">NO CAPSULES MATCH THOSE FILTERS</p>
            <p className="mt-2 text-sm font-medium text-[#111111]/85">
              Try resetting your fragrance family or wishlist filter to explore all eight 2/GO scents.
            </p>
            <button
              type="button"
              onClick={() => {
                setCollection("all");
                setFamily("All");
                setOnlyWishlist(false);
                setSearchQuery("");
              }}
              className="twogo-btn mt-5 bg-[#D7FF43] px-5 py-2.5 text-sm font-bold uppercase text-[#111111] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {filteredProducts.map((product) => {
              const wished = wishlist.includes(product.id);
              return (
                <article key={product.id} className="group flex flex-col">
                  {/* Full Uncropped User-Sent Packaging Card */}
                  <div
                    onClick={() => handleSelectProduct(product)}
                    className="twogo-card relative aspect-square w-full cursor-pointer overflow-hidden transition-transform group-hover:-translate-y-1"
                    style={{ background: product.cardGradientCss }}
                  >
                    <ProductBottleArt product={product} variant="full-card" />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleWishlist(product.id);
                      }}
                      aria-label={wished ? `Remove ${product.name}` : `Save ${product.name}`}
                      className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center border-2 border-[#111111] bg-[#FFFDF5] cursor-pointer shadow-[2px_2px_0px_#111111]"
                    >
                      <Heart
                        className={`h-4 w-4 ${wished ? "fill-[#F72585] text-[#F72585]" : "text-[#111111]"}`}
                      />
                    </button>
                  </div>

                  {/* Metadata & Sharp Actions */}
                  <div className="mt-4 flex flex-1 flex-col justify-between bg-[#FFFDF5]/70 border-2 border-[#111111] p-4 shadow-[4px_4px_0px_#111111]">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <h2 className="font-display text-2xl text-[#111111]">
                          <button
                            type="button"
                            onClick={() => handleSelectProduct(product)}
                            className="text-left hover:text-[#7026F5] cursor-pointer"
                          >
                            {product.name}
                          </button>
                        </h2>
                        <span className="border-2 border-[#111111] bg-[#D7FF43] px-2 py-0.5 font-mono text-sm font-bold tabular-nums text-[#111111]">
                          {formatPrice(product.price)}
                        </span>
                      </div>

                      <p className="mt-1 text-sm font-bold text-[#7026F5]">{product.pairingLabel}</p>
                      <p className="mt-1 font-mono text-[11px] font-bold uppercase text-[#111111]/70">
                        {product.personalityTraits[0]} · {product.personalityTraits[1]}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-[#111111]/85">
                        {product.shortTagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t-2 border-[#111111] pt-3">
                      <button
                        type="button"
                        onClick={() => handleSelectProduct(product)}
                        className="font-mono text-xs font-bold uppercase text-[#111111] hover:text-[#7026F5] cursor-pointer"
                      >
                        VIEW DETAILS
                      </button>
                      <button
                        type="button"
                        onClick={() => onAddToCart(product.id, 1)}
                        className="border-b-2 border-[#111111] bg-[#D7FF43] px-2 py-0.5 font-mono text-xs font-bold uppercase text-[#111111] hover:bg-[#F72585] hover:text-white cursor-pointer"
                      >
                        ADD TO BAG +
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
