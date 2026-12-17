import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  Droplets,
  Package,
  ShoppingBag,
} from "lucide-react";
import {
  CUSTOM_KIT_EDITIONS,
  buildCustomKitProduct,
  getCustomEditionById,
} from "../data/customKits";
import { formatPrice } from "../data/products";
import { AppRoute, CustomEditionId } from "../types";
import { Bottle3DViewer } from "../components/Bottle3DViewer";
import { toGa4Item, trackEvent, trackProductView } from "../utils/analytics";

interface CustomisePageProps {
  initialEdition?: CustomEditionId;
  onAddCustomKitToCart: (
    editionId: CustomEditionId,
    qty?: number,
    openDrawer?: boolean
  ) => void;
  onNavigate: (route: AppRoute) => void;
}

interface AddedConfirmationState {
  editionName: string;
  packagingSummary: string;
  scentsSummary: string;
  quantity: number;
  lineTotal: number;
}

export function CustomisePage({
  initialEdition,
  onAddCustomKitToCart,
  onNavigate,
}: CustomisePageProps) {
  const [selectedEditionId, setSelectedEditionId] = useState<CustomEditionId>(
    initialEdition && getCustomEditionById(initialEdition)
      ? initialEdition
      : "custom-trailblazer"
  );

  const [cardGalleryIdx, setCardGalleryIdx] = useState<Record<CustomEditionId, number>>({
    "custom-trailblazer": 0,
    "custom-wild-card": 0,
  });

  const [previewSide, setPreviewSide] = useState<"A" | "B">("A");
  const [quantity, setQuantity] = useState<number>(1);
  const [addedConfirmation, setAddedConfirmation] = useState<AddedConfirmationState | null>(
    null
  );

  const editionsSectionRef = useRef<HTMLElement | null>(null);
  const kitDetailsSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (initialEdition && getCustomEditionById(initialEdition)) {
      setSelectedEditionId(initialEdition);
    }
  }, [initialEdition]);

  const selectedEdition = useMemo(
    () => getCustomEditionById(selectedEditionId) ?? CUSTOM_KIT_EDITIONS[0],
    [selectedEditionId]
  );

  const previewProduct = useMemo(
    () => buildCustomKitProduct(selectedEdition),
    [selectedEdition]
  );

  useEffect(() => {
    trackEvent("view_item_list", {
      item_list_name: "Customise Your TWO/GO",
      items: CUSTOM_KIT_EDITIONS.map((edition) =>
        toGa4Item(buildCustomKitProduct(edition), 1)
      ),
    });
  }, []);

  useEffect(() => {
    trackProductView(previewProduct, "Customise Your TWO/GO");
  }, [previewProduct]);

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectEdition = (editionId: CustomEditionId, shouldScrollToKit = false) => {
    const edition = getCustomEditionById(editionId);
    if (!edition) return;
    setSelectedEditionId(editionId);
    setAddedConfirmation(null);

    const prod = buildCustomKitProduct(edition);
    trackEvent("select_item", {
      item_list_name: "Customise Your TWO/GO",
      items: [toGa4Item(prod, 1)],
    });
    trackEvent("custom_edition_selected", {
      edition_id: editionId,
      edition_name: edition.name,
    });

    if (shouldScrollToKit) {
      window.setTimeout(() => scrollToSection(kitDetailsSectionRef), 60);
    }
  };

  const handleAddToBag = (editionId: CustomEditionId = selectedEdition.id, qty = quantity) => {
    const edition = getCustomEditionById(editionId) ?? selectedEdition;
    onAddCustomKitToCart(edition.id, qty, false);
    setAddedConfirmation({
      editionName: edition.name,
      packagingSummary: edition.packagingSummary,
      scentsSummary: edition.scents.map((s) => s.name).join(" · "),
      quantity: qty,
      lineTotal: edition.price * qty,
    });
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFDF5]">
      {/* STEP 1: DISCOVER */}
      <section className="border-b-[3px] border-[#111111] bg-[linear-gradient(135deg,#F72585_0%,#7026F5_52%,#173326_100%)] text-[#FFFDF5]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-14">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#D7FF43] px-3.5 py-1.5 font-mono text-xs font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#111111]">
              <Droplets className="h-3.5 w-3.5" />
              <span>NEW COLLECTION · TWO/GO CUSTOM MIXING KIT</span>
            </div>

            <h1 className="font-display text-4xl leading-[0.94] tracking-tight sm:text-5xl lg:text-6xl">
              YOUR SCENT. <br />
              YOUR RULES. <br />
              <span className="text-[#D7FF43]">YOUR TWO/GO.</span>
            </h1>

            <p className="max-w-xl text-base sm:text-lg font-semibold leading-relaxed text-[#FFFDF5]/95">
              Everything you need to create your own fragrance combinations at home. Every TWO/GO Custom Perfume Mixing Kit collector box includes one 20 ml perfume bottle, four numbered fragrance dropper vials, and an independent fine-mist atomizer.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { num: "20ml", label: "BOTTLE", bg: "bg-[#FFE45E]" },
                { num: "04", label: "SCENT VIALS", bg: "bg-[#A8E8ED]" },
                { num: "01", label: "ATOMIZER", bg: "bg-[#F6CADB]" },
                { num: "∞", label: "YOUR MIXES", bg: "bg-[#C4B5FD]" },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`border-2 border-[#111111] ${item.bg} px-3 py-2.5 text-[#111111] shadow-[3px_3px_0px_#111111]`}
                >
                  <span className="block font-display text-xl text-[#111111]">
                    {item.num}
                  </span>
                  <span className="mt-0.5 block font-mono text-[11px] font-bold uppercase">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => scrollToSection(editionsSectionRef)}
                className="twogo-btn bg-[#FFE45E] px-7 py-4 font-display text-xs sm:text-sm uppercase tracking-wider text-[#111111] cursor-pointer"
              >
                EXPLORE CUSTOMISATION →
              </button>
              <span className="border-2 border-[#111111] bg-[#A8E8ED] px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#111111]">
                ₹1,599 COMPLETE MIXING BOX
              </span>
            </div>
          </div>

          {/* Both Collector Box Visuals */}
          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {CUSTOM_KIT_EDITIONS.map((edition) => {
              const isSelected = selectedEdition.id === edition.id;
              const captionBg =
                edition.id === "custom-trailblazer" ? "bg-[#FFE45E]" : "bg-[#A8E8ED]";
              return (
                <button
                  key={edition.id}
                  type="button"
                  onClick={() => handleSelectEdition(edition.id, true)}
                  className={`group twogo-card overflow-hidden text-left transition-transform hover:-translate-y-1 cursor-pointer ${
                    isSelected ? "ring-4 ring-[#FFE45E]" : ""
                  }`}
                  style={{ background: edition.cardGradientCss }}
                >
                  <div className="aspect-[4/5] w-full overflow-hidden border-b-[2.5px] border-[#111111] bg-[#F5F2EA]">
                    <img
                      src={edition.heroImagePath}
                      alt={edition.name}
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className={`${captionBg} p-3.5 text-[#111111]`}>
                    <p className="font-mono text-[10px] font-bold uppercase text-[#7026F5]">
                      COMPLETE 20 ML KIT BOX
                    </p>
                    <p className="mt-0.5 font-display text-base sm:text-lg leading-tight">
                      {edition.name}
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold text-[#111111]">
                      {formatPrice(edition.price)} · EXPLORE KIT →
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* STEP 2: CHOOSE YOUR EDITION BOX */}
      <section
        id="customise-editions"
        ref={editionsSectionRef}
        className="border-b-[3px] border-[#111111] bg-[linear-gradient(155deg,#FF8A3D_0%,#FF9EBB_52%,#C4B5FD_100%)] px-4 py-14 sm:px-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                CHOOSE YOUR COLLECTOR EDITION
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl leading-none text-[#111111]">
                TWO COMPLETE MIXING KITS.
              </h2>
            </div>
            <p className="max-w-md text-sm font-semibold text-[#111111]/90">
              Each edition ships as a complete DIY perfume mixing system with the 20 ml bottle, all 4 numbered scent vials, and an atomizer inside the collector box.
            </p>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-2">
            {CUSTOM_KIT_EDITIONS.map((edition) => {
              const isSelected = selectedEdition.id === edition.id;
              const activePhotoIdx = cardGalleryIdx[edition.id] ?? 0;
              const activePhoto =
                edition.galleryImages[activePhotoIdx] ?? edition.galleryImages[0];
              const cardBodyBg =
                edition.id === "custom-trailblazer" ? "bg-[#FFE45E]" : "bg-[#A8E8ED]";

              return (
                <article
                  key={edition.id}
                  className={`twogo-card flex flex-col overflow-hidden ${cardBodyBg} transition-all ${
                    isSelected ? "ring-4 ring-[#7026F5]" : ""
                  }`}
                >
                  {/* Card Top Bar */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 border-b-[2.5px] border-[#111111] px-5 py-3"
                    style={{
                      backgroundColor: edition.secondaryColorHex,
                      color: "#FFFDF5",
                    }}
                  >
                    <span className="font-mono text-xs font-bold uppercase tracking-wider">
                      {edition.subtitle}
                    </span>
                    <span className="border-2 border-[#111111] bg-[#FFE45E] px-2.5 py-0.5 font-mono text-sm font-bold text-[#111111]">
                      {formatPrice(edition.price)}
                    </span>
                  </div>

                  {/* Large Product Photography + Gallery Switcher */}
                  <div className="border-b-[2.5px] border-[#111111] bg-[#F5F2EA]">
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={activePhoto.src}
                        alt={activePhoto.alt}
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                    <div className="grid grid-cols-3 border-t-2 border-[#111111] bg-[#F6CADB]">
                      {edition.galleryImages.map((img, idx) => (
                        <button
                          key={img.label}
                          type="button"
                          onClick={() =>
                            setCardGalleryIdx((prev) => ({
                              ...prev,
                              [edition.id]: idx,
                            }))
                          }
                          className={`flex items-center gap-2 border-r last:border-r-0 border-[#111111] px-3 py-2 text-left cursor-pointer transition-colors ${
                            activePhotoIdx === idx
                              ? "bg-[#FF6B1A] text-[#111111]"
                              : "bg-[#F6CADB] text-[#111111] hover:bg-[#FFE45E]"
                          }`}
                        >
                          <img
                            src={img.src}
                            alt=""
                            className="h-8 w-8 shrink-0 border border-[#111111] object-cover"
                          />
                          <span className="font-mono text-[10px] sm:text-xs font-bold uppercase truncate">
                            {img.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Edition Copy, Packaging & Included 4 Scents */}
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-3xl text-[#111111]">
                          {edition.name}
                        </h3>
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#F72585] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#FFFDF5]">
                            <Check className="h-3.5 w-3.5" />
                            <span>VIEWING KIT</span>
                          </span>
                        )}
                      </div>

                      <p className="mt-1 font-mono text-xs font-bold uppercase text-[#7026F5]">
                        {edition.packagingSummary}
                      </p>

                      <p className="mt-3 text-sm font-medium leading-relaxed text-[#111111]/90">
                        {edition.description}
                      </p>

                      {/* All 4 Fragrances Inside This Box */}
                      <div className="mt-5">
                        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#111111]/75">
                          ALL 4 FRAGRANCE VIALS INCLUDED IN THIS BOX
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {edition.scents.map((scent) => (
                            <div
                              key={scent.id}
                              className="flex items-center gap-2.5 border-2 border-[#111111] bg-[#FFF4DC] px-3 py-2"
                            >
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#111111] font-mono text-[10px] font-bold"
                                style={{
                                  backgroundColor: scent.colorHex,
                                  color: scent.textColorHex,
                                }}
                              >
                                {scent.vialNumber}
                              </span>
                              <div className="min-w-0">
                                <span className="block text-xs font-bold uppercase truncate">
                                  {scent.name}
                                </span>
                                <span className="block font-mono text-[10px] text-[#111111]/70 truncate">
                                  {scent.vibeLabel}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[#111111] pt-4">
                      <div>
                        <span className="block font-mono text-[10px] font-bold uppercase text-[#111111]/75">
                          {edition.volumeLabel}
                        </span>
                        <span className="font-display text-2xl tabular-nums text-[#111111]">
                          {formatPrice(edition.price)}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectEdition(edition.id, true)}
                          className="twogo-btn bg-[#FFF4DC] px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer hover:bg-[#F6CADB]"
                        >
                          EXPLORE KIT ↓
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEditionId(edition.id);
                            handleAddToBag(edition.id, 1);
                            scrollToSection(kitDetailsSectionRef);
                          }}
                          className="twogo-btn-pink bg-[#111111] px-4 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                        >
                          ADD TO BAG +
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* STEP 3: EXPLORE THE SELECTED KIT BOX (3D BOTTLE + 4 VIALS + PACKAGING + BUY) */}
      <section
        id="customise-preview"
        ref={kitDetailsSectionRef}
        className="bg-[linear-gradient(145deg,#7026F5_0%,#A8E8ED_55%,#FFE45E_100%)] px-4 py-14 sm:px-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#FFFDF5]">
                INSIDE THE BOX · INTERACTIVE PRODUCT PREVIEW
              </p>
              <h2 className="mt-2 font-display text-3xl sm:text-5xl leading-none text-[#FFFDF5] drop-shadow-[3px_3px_0px_#111111]">
                {selectedEdition.name} MIXING KIT
              </h2>
            </div>

            {/* Edition Switcher */}
            <div className="flex flex-wrap gap-2">
              {CUSTOM_KIT_EDITIONS.map((ed) => (
                <button
                  key={ed.id}
                  type="button"
                  onClick={() => handleSelectEdition(ed.id, false)}
                  className={`border-2 border-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase cursor-pointer transition-colors ${
                    selectedEdition.id === ed.id
                      ? "bg-[#D7FF43] text-[#111111] shadow-[3px_3px_0px_#111111]"
                      : "bg-[#FFFDF5] text-[#111111] hover:bg-[#A8E8ED]"
                  }`}
                >
                  {ed.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Left 7 Cols: Interactive 3D Capsule + All 4 Included Fragrance Vial Notes */}
            <div className="lg:col-span-7 space-y-5">
              <Bottle3DViewer
                product={previewProduct}
                activeSide={previewSide}
                onSideChange={setPreviewSide}
                heightClass="h-[460px] sm:h-[520px]"
              />

              {/* 4 Fragrance Vials Included in the Collector Box */}
              <div className="twogo-card bg-[#F6CADB] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#111111] pb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase text-[#7026F5]">
                      4 INCLUDED GLASS DROPPER VIALS
                    </span>
                    <h3 className="font-display text-xl sm:text-2xl text-[#111111]">
                      SCENTS INSIDE {selectedEdition.name}
                    </h3>
                  </div>
                  <span className="border border-[#111111] bg-[#FFE45E] px-2.5 py-1 font-mono text-[11px] font-bold uppercase">
                    ALL 4 INCLUDED
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedEdition.scents.map((scent) => (
                    <div
                      key={scent.id}
                      className="border-2 border-[#111111] bg-[#FFF4DC] p-4"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#111111] font-mono text-xs font-bold"
                          style={{
                            backgroundColor: scent.colorHex,
                            color: scent.textColorHex,
                          }}
                        >
                          {scent.vialNumber}
                        </span>
                        <div>
                          <p className="font-display text-lg leading-none text-[#111111]">
                            {scent.name}
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] font-bold uppercase text-[#7026F5]">
                            {scent.vibeLabel}
                          </p>
                        </div>
                      </div>
                      <p className="mt-2.5 text-xs font-medium leading-relaxed text-[#111111]/85">
                        {scent.description}
                      </p>
                      <p className="mt-2 font-mono text-[10px] font-bold uppercase text-[#111111]/70">
                        NOTES: {scent.accordProfile.join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right 5 Cols: Collector Box Summary & Add to Bag */}
            <div className="lg:col-span-5 space-y-5">
              <div className="twogo-card bg-[#A8E8ED] p-6">
                <div className="flex items-start justify-between gap-3 border-b-2 border-[#111111] pb-4">
                  <div>
                    <span className="font-mono text-[11px] font-bold uppercase text-[#7026F5]">
                      COMPLETE COLLECTOR BOX
                    </span>
                    <h3 className="mt-0.5 font-display text-2xl sm:text-3xl text-[#111111]">
                      {selectedEdition.name}
                    </h3>
                    <p className="mt-1 text-xs font-bold text-[#111111]/80">
                      {selectedEdition.packagingSummary}
                    </p>
                  </div>
                  <span className="border-2 border-[#111111] bg-[#FFE45E] px-3 py-1 font-mono text-xl font-bold tabular-nums text-[#111111] shrink-0">
                    {formatPrice(selectedEdition.price)}
                  </span>
                </div>

                {/* Packaging Photography Strip */}
                <div className="mt-4">
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#111111]/75 mb-2">
                    PACKAGING &amp; MIXING SYSTEM
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {selectedEdition.galleryImages.map((img) => (
                      <div
                        key={img.label}
                        className="overflow-hidden border-2 border-[#111111] bg-[#F5F2EA]"
                      >
                        <img
                          src={img.src}
                          alt={img.alt}
                          className="h-20 w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Box Contents Checklist */}
                <dl className="mt-5 space-y-2.5 border-2 border-[#111111] bg-[#FFE45E] p-4 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono font-bold uppercase text-[#111111]/75">
                      Edition
                    </dt>
                    <dd className="font-bold text-right">{selectedEdition.name}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono font-bold uppercase text-[#111111]/75">
                      Bottle
                    </dt>
                    <dd className="font-bold text-right">
                      1 × 20 ml Perfume Bottle
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="font-mono font-bold uppercase text-[#111111]/75">
                      Included Vials
                    </dt>
                    <dd className="font-bold text-[#7026F5] text-right">
                      {selectedEdition.scents.map((s) => s.name).join(", ")}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-[#111111]/20 pt-2">
                    <dt className="font-mono font-bold uppercase text-[#111111]/75">
                      Mixing System
                    </dt>
                    <dd className="font-bold text-right">
                      4 Glass Droppers + Fine-Mist Atomizer
                    </dd>
                  </div>
                </dl>

                {/* Quantity & Add to Bag */}
                <div className="mt-5 flex items-center justify-between gap-4">
                  <span className="font-mono text-xs font-bold uppercase text-[#111111]">
                    QUANTITY
                  </span>
                  <div className="inline-flex items-center border-2 border-[#111111] bg-[#FFF4DC]">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-3.5 py-2 font-mono text-sm font-bold hover:bg-[#FFE45E] cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="w-9 text-center font-mono text-sm font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="px-3.5 py-2 font-mono text-sm font-bold hover:bg-[#FFE45E] cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleAddToBag(selectedEdition.id, quantity)}
                  className="twogo-btn-pink mt-5 flex w-full items-center justify-center gap-2.5 bg-[#111111] px-6 py-4 font-display text-base uppercase text-[#FFFDF5] cursor-pointer"
                >
                  <ShoppingBag className="h-5 w-5 text-[#FFE45E]" />
                  <span>
                    ADD TO BAG — {formatPrice(selectedEdition.price * quantity)}
                  </span>
                </button>
              </div>

              {/* Add-to-Bag Confirmation Panel */}
              {addedConfirmation && (
                <div
                  role="status"
                  className="twogo-card bg-[#FFE45E] p-6 text-[#111111]"
                >
                  <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#7026F5]">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>ADDED TO YOUR 2/GO BAG</span>
                  </div>

                  <h4 className="mt-1.5 font-display text-2xl text-[#111111]">
                    {addedConfirmation.editionName} BOX ADDED
                  </h4>

                  <div className="mt-3 border-2 border-[#111111] bg-[#FFF4DC] p-3.5 text-xs space-y-1">
                    <p className="font-bold">
                      Edition: {addedConfirmation.editionName} × {addedConfirmation.quantity} (
                      {formatPrice(addedConfirmation.lineTotal)})
                    </p>
                    <p className="font-bold text-[#7026F5]">
                      Includes 4 Scents: {addedConfirmation.scentsSummary}
                    </p>
                    <p className="text-[#111111]/75">{addedConfirmation.packagingSummary}</p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: "cart" })}
                      className="twogo-btn-pink flex items-center justify-center gap-2 bg-[#111111] px-4 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                    >
                      <Package className="h-4 w-4 text-[#FFE45E]" />
                      <span>VIEW BAG</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: "shop", collection: "all" })}
                      className="twogo-btn flex items-center justify-center gap-2 bg-[#F6CADB] px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer"
                    >
                      <span>CONTINUE SHOPPING</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
