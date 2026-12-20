import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { PRODUCTS, formatPrice } from "../data/products";
import { AppRoute } from "../types";

interface ContrastSplitEditorialProps {
  onNavigate: (route: AppRoute) => void;
}

/* Crisp stepped diagonal split echoing TWO/GO brutalism */
const PIXEL_STEP_LEFT_POLYGON =
  "polygon(0 0, 56% 0, 56% 10%, 54% 10%, 54% 20%, 52% 20%, 52% 30%, 50% 30%, 50% 40%, 49% 40%, 49% 50%, 47% 50%, 47% 60%, 46% 60%, 46% 70%, 44% 70%, 44% 80%, 43% 80%, 43% 90%, 41% 90%, 41% 100%, 0 100%)";

const PIXEL_STEP_EDGE_POINTS =
  "56,0 56,10 54,10 54,20 52,20 52,30 50,30 50,40 49,40 49,50 47,50 47,60 46,60 46,70 44,70 44,80 43,80 43,90 41,90 41,100";

const CAPSULE_IMAGE_BY_ID: Record<string, string> = {
  "wild-card": "/assets/capsules/wild-card.png",
  escape: "/assets/capsules/escape.png",
  "off-grid": "/assets/capsules/off-grid.png",
  daydream: "/assets/capsules/daydream.png",
  nomad: "/assets/capsules/nomad.png",
  trailblazer: "/assets/capsules/trailblazer.png",
  nightrider: "/assets/capsules/nightrider.png",
  horizon: "/assets/capsules/horizon.png",
};

const SWIPE_THRESHOLD_PX = 38;
const TAP_MAX_MOVE_PX = 8;

function SwipeArcCue({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none flex flex-col items-center select-none ${className}`}
    >
      <span className="border-[1.5px] border-[#111111] bg-[#FFFDF5] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#111111] shadow-[2px_2px_0px_#111111]">
        SWIPE
      </span>
      <svg
        width="118"
        height="22"
        viewBox="0 0 118 22"
        fill="none"
        className="-mt-0.5"
      >
        <path
          d="M10 18 C 34 2, 84 2, 108 18"
          stroke="#111111"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M17 19 L9 18.5 L12 11"
          stroke="#111111"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M101 19 L109 18.5 L106 11"
          stroke="#111111"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

function formatCounter(index: number, total: number): string {
  return `${String(index + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}`;
}

function getSignedCircularDelta(index: number, activeIndex: number, total: number): number {
  let delta = index - activeIndex;
  const half = Math.floor(total / 2);
  if (delta > half) delta -= total;
  if (delta < -(total - half - 1)) delta += total;
  return delta;
}

function getBottleStageStyle(
  delta: number,
  dragProgress: number,
  spreadPx: number,
  isDragging: boolean
): React.CSSProperties {
  const t = delta + dragProgress;
  const absT = Math.abs(t);

  let x = 0;
  let scale = 1;
  let rotateDeg = 7;
  let opacity = 1;
  let blurPx = 0;

  if (absT <= 1) {
    x = t * spreadPx;
    scale = 1 - absT * 0.34;
    rotateDeg = 7 + t * 13;
    opacity = 1 - absT * 0.44;
    blurPx = absT * 0.6;
  } else {
    const sign = t < 0 ? -1 : 1;
    const extra = Math.min(1, absT - 1);
    x = sign * (spreadPx + extra * 58);
    scale = Math.max(0.46, 0.66 - extra * 0.2);
    rotateDeg = 7 + sign * (13 + extra * 9);
    opacity = Math.max(0, 0.56 * (1 - extra));
    blurPx = 0.6 + extra * 1.4;
  }

  const zIndex = absT < 0.45 ? 20 : absT < 1.35 ? 10 : 1;
  const shadow =
    absT < 0.45
      ? "drop-shadow(9px 9px 0px #111111)"
      : "drop-shadow(5px 5px 0px rgba(17,17,17,0.45))";

  return {
    transform: `translate3d(${x.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)}) rotate(${rotateDeg.toFixed(2)}deg)`,
    opacity: Number(opacity.toFixed(3)),
    zIndex,
    filter: blurPx > 0.05 ? `${shadow} blur(${blurPx.toFixed(2)}px)` : shadow,
    transition: isDragging
      ? "none"
      : "transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 380ms ease, filter 380ms ease",
    pointerEvents: Math.abs(delta) <= 1 ? "auto" : "none",
    willChange: "transform, opacity",
  };
}

export function ContrastSplitEditorial({ onNavigate }: ContrastSplitEditorialProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const hasMovedRef = useRef(false);

  const totalProducts = PRODUCTS.length;
  const activeProduct = PRODUCTS[activeIndex];
  const counterLabel = formatCounter(activeIndex, totalProducts);

  // Preload all 8 transparent capsule cutouts for instant, zero-flicker swiping
  useEffect(() => {
    PRODUCTS.forEach((product) => {
      const src = CAPSULE_IMAGE_BY_ID[product.id];
      if (!src) return;
      const img = new Image();
      img.src = src;
    });
  }, []);

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % totalProducts);
  }, [totalProducts]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + totalProducts) % totalProducts);
  }, [totalProducts]);

  const openActiveProduct = useCallback(() => {
    onNavigate({ page: "product", slug: activeProduct.slug });
  }, [onNavigate, activeProduct.slug]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    pointerIdRef.current = e.pointerId;
    hasMovedRef.current = false;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null || pointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - pointerStartXRef.current;
    const dy = pointerStartYRef.current !== null ? e.clientY - pointerStartYRef.current : 0;

    if (Math.abs(dx) > TAP_MAX_MOVE_PX || Math.abs(dy) > TAP_MAX_MOVE_PX) {
      hasMovedRef.current = true;
    }

    setDragOffsetX(Math.max(-135, Math.min(135, dx)));
  };

  const finishPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean,
    spreadPx: number
  ) => {
    if (pointerStartXRef.current === null || pointerIdRef.current !== e.pointerId) return;
    const dx = e.clientX - pointerStartXRef.current;
    const wasTap = !cancelled && !hasMovedRef.current;

    const stageRect = e.currentTarget.getBoundingClientRect();
    const clickRelX = e.clientX - (stageRect.left + stageRect.width / 2);

    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    pointerIdRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }

    if (cancelled) return;

    if (dx <= -SWIPE_THRESHOLD_PX) {
      goNext();
    } else if (dx >= SWIPE_THRESHOLD_PX) {
      goPrev();
    } else if (wasTap) {
      // Tapping left preview moves previous bottle to center; right preview moves next; center opens PDP
      if (clickRelX < -spreadPx * 0.6) {
        goPrev();
      } else if (clickRelX > spreadPx * 0.6) {
        goNext();
      } else {
        openActiveProduct();
      }
    }
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openActiveProduct();
    }
  };

  const dragProgressDesktop = Math.max(-1, Math.min(1, dragOffsetX / 120));
  const dragProgressMobile = Math.max(-1, Math.min(1, dragOffsetX / 96));

  return (
    <section
      aria-labelledby="contrast-split-title"
      className="relative overflow-hidden border-b-[3px] border-[#111111] bg-[#FFFDF5]"
    >
      {/* Clean Title Band — CAMPUS DUO · TWO SIDES. ONE YOU. */}
      <div className="border-b-[3px] border-[#111111] bg-[#FFFDF5] px-4 py-4 text-center sm:px-6">
        <h2
          id="contrast-split-title"
          className="font-display text-2xl sm:text-3xl tracking-wide text-[#111111]"
        >
          <span className="text-[#7026F5]">CAMPUS DUO</span>
          <span aria-hidden="true" className="mx-3 text-[#111111]/35">
            ·
          </span>
          TWO SIDES. <span className="text-[#F72585]">ONE YOU.</span>
        </h2>
      </div>

      {/* DESKTOP & TABLET PHOTO SPLIT-SCREEN STAGE */}
      <div className="relative hidden lg:block min-h-[650px] xl:min-h-[690px] w-full overflow-hidden">
        {/* RIGHT HALF — EVENING SOCIAL PHOTO (UNLEASH MODE) */}
        <div className="absolute inset-y-0 right-0 w-[60%] bg-[#7026F5]">
          <img
            src="/src/assets/images/unleash_mode_evening_hd_1797762185390.jpg"
            alt="Evening social scene with silver disco ball, hot-pink sunglasses, purple silk ribbon and glowing bokeh lights"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-right"
          />
        </div>

        {/* LEFT HALF — WORKSPACE PHOTO (DISCOVER MODE) */}
        <div
          className="absolute inset-0 bg-[#D7FF43]"
          style={{ clipPath: PIXEL_STEP_LEFT_POLYGON }}
        >
          <img
            src="/src/assets/images/discover_mode_workspace_bg_1797760783081.jpg"
            alt="Sunlit student workspace with laptop, latte coffee cup, spiral notebook, pen and eucalyptus leaves"
            referrerPolicy="no-referrer"
            className="h-full w-[58%] object-cover object-left"
          />
        </div>

        {/* Sharp Brutalist Pixel-Staircase Black Border Divider */}
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        >
          <polyline
            points={PIXEL_STEP_EDGE_POINTS}
            fill="none"
            stroke="#111111"
            strokeWidth="0.65"
            strokeLinecap="square"
            strokeLinejoin="miter"
          />
        </svg>

        {/* Interactive Overlay Grid — Cards hug outer columns while layered 3-bottle carousel anchors center */}
        <div className="relative z-20 mx-auto grid min-h-[650px] xl:min-h-[690px] max-w-7xl grid-cols-12 items-center gap-4 px-6 py-8">
          {/* LEFT: DISCOVER MODE CARD */}
          <div className="col-span-4">
            <div className="twogo-card ml-auto max-w-[300px] xl:max-w-[320px] bg-[#D7FF43] p-5 xl:p-6">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#7026F5]">
                01 / DAYTIME CAMPUS
              </p>

              <h3 className="mt-1.5 font-display text-3xl xl:text-[2.05rem] leading-[0.98] text-[#111111]">
                DISCOVER <br /> MODE
              </h3>

              <div className="mt-2.5 h-1.5 w-20 bg-[#F72585] border border-[#111111]" />

              <p className="mt-3 font-sans text-sm xl:text-base font-bold text-[#111111]">
                Curious. Fresh. Ready to explore.
              </p>

              <p className="mt-1 text-xs xl:text-sm font-medium leading-relaxed text-[#111111]/85">
                For new challenges and endless possibilities.
              </p>

              <button
                type="button"
                onClick={() => onNavigate({ page: "shop", collection: "all" })}
                className="twogo-btn-pink mt-5 inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#111111] px-5 py-3 font-display text-xs xl:text-sm uppercase tracking-wider text-[#FFFDF5] cursor-pointer whitespace-nowrap"
              >
                <span>SHOP TWO/GO – ₹499</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* CENTRE: LAYERED 3-BOTTLE SWIPEABLE CAROUSEL (NO ARROWS) */}
          <div className="col-span-4 flex flex-col items-center justify-center">
            {/* Compact curved-arrow SWIPE cue above the product */}
            <SwipeArcCue className="relative z-30 -mb-2" />

            <div className="relative flex w-full items-center justify-center h-[395px] xl:h-[440px]">
              {/* Callout: SIDE A -> DISCOVER MODE */}
              <div className="pointer-events-none absolute -left-2 xl:left-0 top-[2%] z-30 flex items-start gap-1">
                <div className="border-[2.5px] border-[#111111] bg-[#FFFDF5] px-2.5 py-1.5 shadow-[4px_4px_0px_#111111]">
                  <span className="inline-block border border-[#111111] bg-[#D7FF43] px-1.5 py-0.5 font-display text-[11px] text-[#111111]">
                    SIDE A
                  </span>
                  <p className="mt-1 font-sans text-xs xl:text-[13px] font-extrabold leading-tight text-[#111111] whitespace-nowrap">
                    {activeProduct.sideA.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] xl:text-[10px] font-bold uppercase text-[#111111]/75 whitespace-nowrap">
                    → DISCOVER MODE
                  </p>
                </div>
                <svg
                  aria-hidden="true"
                  width="26"
                  height="22"
                  viewBox="0 0 36 26"
                  fill="none"
                  className="shrink-0 mt-5 hidden xl:block"
                >
                  <path
                    d="M0 4 H20 V20 H32"
                    stroke="#111111"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                  />
                  <path
                    d="M26 14 L33 20 L26 25"
                    stroke="#111111"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </svg>
              </div>

              {/* Layered Swipe/Drag Stage — Active center bottle overlaps faded prev/next previews */}
              <div
                role="region"
                aria-roledescription="carousel"
                aria-label="TWO/GO dual perfume capsule carousel"
                tabIndex={0}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={(e) => finishPointer(e, false, 102)}
                onPointerCancel={(e) => finishPointer(e, true, 102)}
                onKeyDown={handleStageKeyDown}
                className={`relative flex h-full w-full items-center justify-center select-none touch-pan-y focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
              >
                {PRODUCTS.map((product, index) => {
                  const delta = getSignedCircularDelta(index, activeIndex, totalProducts);
                  const style = getBottleStageStyle(delta, dragProgressDesktop, 102, isDragging);
                  const src =
                    CAPSULE_IMAGE_BY_ID[product.id] || "/assets/products/twogo-real-capsule.png";
                  const isActive = delta === 0;

                  return (
                    <div
                      key={product.id}
                      aria-hidden={!isActive}
                      className="absolute flex items-center justify-center"
                      style={style}
                    >
                      <img
                        src={src}
                        alt={
                          isActive
                            ? `${product.name} dual-ended perfume capsule (${product.sideA.name} and ${product.sideB.name})`
                            : ""
                        }
                        draggable={false}
                        referrerPolicy="no-referrer"
                        className="h-[365px] xl:h-[410px] w-auto max-w-none select-none pointer-events-none"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Callout: SIDE B -> UNLEASH MODE */}
              <div className="pointer-events-none absolute -right-2 xl:right-0 bottom-[2%] z-30 flex items-end gap-1">
                <svg
                  aria-hidden="true"
                  width="26"
                  height="22"
                  viewBox="0 0 36 26"
                  fill="none"
                  className="shrink-0 mb-5 hidden xl:block"
                >
                  <path
                    d="M36 22 H16 V6 H4"
                    stroke="#111111"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                  />
                  <path
                    d="M10 12 L3 6 L10 1"
                    stroke="#111111"
                    strokeWidth="2.5"
                    strokeLinecap="square"
                    strokeLinejoin="miter"
                  />
                </svg>
                <div className="border-[2.5px] border-[#111111] bg-[#FFFDF5] px-2.5 py-1.5 shadow-[4px_4px_0px_#111111]">
                  <span className="inline-block border border-[#111111] bg-[#F72585] px-1.5 py-0.5 font-display text-[11px] text-[#FFFDF5]">
                    SIDE B
                  </span>
                  <p className="mt-1 font-sans text-xs xl:text-[13px] font-extrabold leading-tight text-[#111111] whitespace-nowrap">
                    {activeProduct.sideB.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[9px] xl:text-[10px] font-bold uppercase text-[#111111]/75 whitespace-nowrap">
                    → UNLEASH MODE
                  </p>
                </div>
              </div>
            </div>

            {/* Dynamic Product Info Card (clickable to open exact PDP) */}
            <button
              type="button"
              onClick={openActiveProduct}
              className="group relative z-30 mt-2 w-full max-w-[300px] border-[2.5px] border-[#111111] bg-[#FFFDF5] px-3.5 py-2 text-center shadow-[4px_4px_0px_#111111] transition-transform duration-150 hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="flex items-center justify-center gap-2">
                <span className="font-mono text-[11px] font-bold tabular-nums text-[#7026F5]">
                  {counterLabel}
                </span>
                <span aria-hidden="true" className="h-3 w-[1.5px] bg-[#111111]/25" />
                <span className="font-display text-xs xl:text-[13px] tracking-wide text-[#111111] group-hover:text-[#F72585] transition-colors whitespace-nowrap">
                  {activeProduct.name}
                </span>
                <span aria-hidden="true" className="h-3 w-[1.5px] bg-[#111111]/25" />
                <span className="font-mono text-[11px] font-bold tabular-nums text-[#111111]">
                  {formatPrice(activeProduct.price)}
                </span>
              </div>
              <p className="mt-1 font-sans text-[11px] font-medium leading-snug text-[#111111]/80 line-clamp-1">
                {activeProduct.shortTagline}
              </p>
            </button>

            {/* Prominent Product-Specific Buy Button */}
            <button
              type="button"
              onClick={openActiveProduct}
              className="twogo-btn-pink relative z-30 mt-2.5 inline-flex items-center justify-center gap-2 bg-[#111111] px-5 py-2.5 font-display text-xs xl:text-[13px] uppercase tracking-wider text-[#FFFDF5] cursor-pointer whitespace-nowrap"
            >
              <span>BUY THIS 2/GO – {formatPrice(activeProduct.price)}</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* RIGHT: UNLEASH MODE CARD */}
          <div className="col-span-4">
            <div className="twogo-card mr-auto max-w-[300px] xl:max-w-[320px] bg-[#7026F5] p-5 xl:p-6 text-[#FFFDF5]">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#D7FF43]">
                02 / EVENING SOCIAL
              </p>

              <h3 className="mt-1.5 font-display text-3xl xl:text-[2.05rem] leading-[0.98] text-[#FFFDF5]">
                UNLEASH <br /> MODE
              </h3>

              <div className="mt-2.5 h-1.5 w-20 bg-[#D7FF43] border border-[#111111]" />

              <p className="mt-3 font-sans text-sm xl:text-base font-bold text-[#FFE45E]">
                Bold. Free. Unfiltered.
              </p>

              <p className="mt-1 text-xs xl:text-sm font-medium leading-relaxed text-[#FFFDF5]/90">
                For new experiences and unexpected adventures.
              </p>

              <button
                type="button"
                onClick={() => onNavigate({ page: "about" })}
                className="twogo-btn mt-5 inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#FFFDF5] px-5 py-3 font-display text-xs xl:text-sm uppercase tracking-wider text-[#111111] hover:bg-[#D7FF43] cursor-pointer whitespace-nowrap"
              >
                <span>MEET 2/GO</span>
                <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE & SMALL TABLET VERTICAL PHOTO STACK */}
      <div className="relative lg:hidden">
        {/* TOP: DISCOVER MODE */}
        <div className="relative overflow-hidden border-b-[3px] border-[#111111] px-4 pt-16 pb-24 sm:px-6 bg-[#D7FF43]">
          <img
            src="/src/assets/images/discover_mode_workspace_bg_1797760783081.jpg"
            alt="Sunlit student workspace with laptop, latte coffee cup, spiral notebook, pen and eucalyptus leaves"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-left"
          />

          <div className="twogo-card relative z-10 mx-auto max-w-sm bg-[#D7FF43] p-5 space-y-2.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#7026F5]">
              SIDE A → DISCOVER MODE
            </p>
            <h3 className="font-display text-3xl leading-[0.98] text-[#111111]">
              DISCOVER <br /> MODE
            </h3>
            <p className="font-sans text-sm font-bold text-[#111111]">
              Curious. Fresh. Ready to explore.
            </p>
            <p className="text-xs font-medium leading-relaxed text-[#111111]/85">
              For new challenges and endless possibilities.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: "shop", collection: "all" })}
              className="twogo-btn-pink inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#111111] px-5 py-3 font-display text-xs uppercase tracking-wider text-[#FFFDF5] cursor-pointer whitespace-nowrap"
            >
              <span>SHOP TWO/GO – ₹499</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* CENTRE MOBILE BRIDGE: LAYERED 3-BOTTLE SWIPEABLE CAROUSEL (NO ARROWS) */}
        <div className="relative z-20 -mt-16 -mb-24 flex flex-col items-center justify-center px-3">
          {/* Dynamic Side A / Side B Pill Pair */}
          <div className="mb-1 flex w-full max-w-xs items-center justify-between gap-2">
            <div className="border-[2px] border-[#111111] bg-[#D7FF43] px-2.5 py-1 shadow-[3px_3px_0px_#111111]">
              <span className="block font-display text-[10px] leading-none text-[#111111]">
                SIDE A
              </span>
              <span className="mt-0.5 block font-sans text-[11px] font-extrabold leading-tight text-[#111111] whitespace-nowrap">
                {activeProduct.sideA.name}
              </span>
            </div>
            <div className="border-[2px] border-[#111111] bg-[#F72585] px-2.5 py-1 text-right shadow-[3px_3px_0px_#111111]">
              <span className="block font-display text-[10px] leading-none text-[#FFFDF5]">
                SIDE B
              </span>
              <span className="mt-0.5 block font-sans text-[11px] font-extrabold leading-tight text-[#FFFDF5] whitespace-nowrap">
                {activeProduct.sideB.name}
              </span>
            </div>
          </div>

          <SwipeArcCue className="relative z-30 -mb-1" />

          {/* 3-Bottle Depth Stage */}
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="TWO/GO dual perfume capsule carousel"
            tabIndex={0}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={(e) => finishPointer(e, false, 80)}
            onPointerCancel={(e) => finishPointer(e, true, 80)}
            onKeyDown={handleStageKeyDown}
            className="relative flex h-56 sm:h-64 w-full max-w-sm items-center justify-center select-none touch-pan-y overflow-visible focus:outline-none"
          >
            {PRODUCTS.map((product, index) => {
              const delta = getSignedCircularDelta(index, activeIndex, totalProducts);
              const style = getBottleStageStyle(delta, dragProgressMobile, 80, isDragging);
              const src =
                CAPSULE_IMAGE_BY_ID[product.id] || "/assets/products/twogo-real-capsule.png";
              const isActive = delta === 0;

              return (
                <div
                  key={product.id}
                  aria-hidden={!isActive}
                  className="absolute flex items-center justify-center"
                  style={style}
                >
                  <img
                    src={src}
                    alt={isActive ? `${product.name} dual-ended perfume capsule` : ""}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="h-52 sm:h-60 w-auto max-w-none select-none pointer-events-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Dynamic Product Info Card */}
          <button
            type="button"
            onClick={openActiveProduct}
            className="mt-1 w-full max-w-[300px] border-[2px] border-[#111111] bg-[#FFFDF5] px-3 py-2 text-center shadow-[3px_3px_0px_#111111] cursor-pointer"
          >
            <div className="flex items-center justify-center gap-2">
              <span className="font-mono text-[10px] font-bold tabular-nums text-[#7026F5]">
                {counterLabel}
              </span>
              <span aria-hidden="true" className="h-3 w-[1.5px] bg-[#111111]/25" />
              <span className="font-display text-[11px] tracking-wide text-[#111111] whitespace-nowrap">
                {activeProduct.name}
              </span>
              <span aria-hidden="true" className="h-3 w-[1.5px] bg-[#111111]/25" />
              <span className="font-mono text-[10px] font-bold tabular-nums text-[#111111]">
                {formatPrice(activeProduct.price)}
              </span>
            </div>
            <p className="mt-0.5 font-sans text-[11px] font-medium leading-snug text-[#111111]/80 line-clamp-1">
              {activeProduct.shortTagline}
            </p>
          </button>

          <button
            type="button"
            onClick={openActiveProduct}
            className="twogo-btn-pink mt-2.5 inline-flex items-center justify-center gap-2 bg-[#111111] px-4 py-2.5 font-display text-xs uppercase tracking-wider text-[#FFFDF5] cursor-pointer whitespace-nowrap"
          >
            <span>BUY THIS 2/GO – {formatPrice(activeProduct.price)}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        {/* BOTTOM: UNLEASH MODE */}
        <div className="relative overflow-hidden px-4 pt-36 pb-16 sm:px-6 bg-[#7026F5]">
          <img
            src="/src/assets/images/unleash_mode_evening_hd_1797762185390.jpg"
            alt="Evening social scene with silver disco ball, hot-pink sunglasses, purple silk ribbon and glowing bokeh lights"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />

          <div className="twogo-card relative z-10 mx-auto max-w-sm bg-[#7026F5] p-5 space-y-2.5 text-[#FFFDF5]">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#D7FF43]">
              SIDE B → UNLEASH MODE
            </p>
            <h3 className="font-display text-3xl leading-[0.98] text-[#FFFDF5]">
              UNLEASH <br /> MODE
            </h3>
            <p className="font-sans text-sm font-bold text-[#FFE45E]">
              Bold. Free. Unfiltered.
            </p>
            <p className="text-xs font-medium leading-relaxed text-[#FFFDF5]/90">
              For new experiences and unexpected adventures.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ page: "about" })}
              className="twogo-btn inline-flex w-full sm:w-auto items-center justify-center gap-2 bg-[#FFFDF5] px-5 py-3 font-display text-xs uppercase tracking-wider text-[#111111] hover:bg-[#D7FF43] cursor-pointer whitespace-nowrap"
            >
              <span>MEET 2/GO</span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
