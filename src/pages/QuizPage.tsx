import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, RefreshCw, Sparkles } from "lucide-react";
import { QUIZ_QUESTIONS, QuizOption, QuizResultMatch, calculateQuizResult } from "../data/quiz";
import { formatPrice } from "../data/products";
import { AppRoute } from "../types";
import { ProductBottleArt } from "../components/ProductBottleArt";
import { toGa4Item, trackEvent } from "../utils/analytics";

interface QuizPageProps {
  onAddToCart: (productId: string, qty?: number) => void;
  onNavigate: (route: AppRoute) => void;
}

function QuizOptionGraphic({ option }: { option: QuizOption }) {
  const { iconType, accentColor } = option;
  return (
    <div
      className="flex h-16 w-16 shrink-0 items-center justify-center border-2 border-[#111111]"
      style={{ backgroundColor: accentColor }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" className="h-10 w-10 text-[#111111]">
        {iconType === "coast" && (
          <>
            <circle cx="24" cy="17" r="8" fill="#FFFDF5" stroke="#111111" strokeWidth="2.5" />
            <path d="M6 31 Q15 25 24 31 T42 31" fill="none" stroke="#111111" strokeWidth="3" strokeLinecap="round" />
            <path d="M8 38 Q16 33 24 38 T40 38" fill="none" stroke="#111111" strokeWidth="2.5" strokeLinecap="round" />
          </>
        )}
        {iconType === "neon" && (
          <>
            <rect x="10" y="14" width="10" height="24" fill="#D7FF43" stroke="#111111" strokeWidth="2.5" />
            <rect x="24" y="8" width="14" height="30" fill="#A8E8ED" stroke="#111111" strokeWidth="2.5" />
            <circle cx="31" cy="16" r="2.5" fill="#111111" />
            <circle cx="31" cy="24" r="2.5" fill="#111111" />
          </>
        )}
        {iconType === "alpine" && (
          <>
            <polygon points="8,38 22,12 36,38" fill="#FFFDF5" stroke="#111111" strokeWidth="2.5" />
            <polygon points="22,38 32,20 42,38" fill="#D7FF43" stroke="#111111" strokeWidth="2.5" />
          </>
        )}
        {iconType === "rooftop" && (
          <>
            <path d="M10 34 A14 14 0 0 1 38 34 Z" fill="#FFE100" stroke="#111111" strokeWidth="2.5" />
            <line x1="6" y1="34" x2="42" y2="34" stroke="#111111" strokeWidth="3" />
            <circle cx="34" cy="14" r="3" fill="#7026F5" />
          </>
        )}
        {iconType === "bolt" && (
          <polygon points="27,6 13,26 23,26 20,42 35,21 25,21" fill="#FFFDF5" stroke="#111111" strokeWidth="2.5" />
        )}
        {iconType === "moon" && (
          <>
            <path d="M30 10 A14 14 0 1 0 38 31 A11 11 0 1 1 30 10 Z" fill="#D7FF43" stroke="#111111" strokeWidth="2.5" />
            <circle cx="34" cy="14" r="2.5" fill="#FFFDF5" />
          </>
        )}
        {iconType === "compass" && (
          <>
            <circle cx="24" cy="24" r="15" fill="#FFFDF5" stroke="#111111" strokeWidth="2.5" />
            <polygon points="24,12 28,24 24,36 20,24" fill="#7026F5" stroke="#111111" strokeWidth="2" />
          </>
        )}
        {iconType === "sun" && (
          <>
            <circle cx="24" cy="24" r="9" fill="#FFE100" stroke="#111111" strokeWidth="2.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="24"
                y1="7"
                x2="24"
                y2="11"
                stroke="#111111"
                strokeWidth="2.5"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
          </>
        )}
        {iconType === "citrus" && (
          <>
            <circle cx="24" cy="24" r="14" fill="#FFE100" stroke="#111111" strokeWidth="2.5" />
            <line x1="12" y1="24" x2="36" y2="24" stroke="#111111" strokeWidth="2" />
            <line x1="24" y1="12" x2="24" y2="36" stroke="#111111" strokeWidth="2" />
            <line x1="15" y1="15" x2="33" y2="33" stroke="#111111" strokeWidth="2" />
          </>
        )}
        {iconType === "vanilla" && (
          <>
            <circle cx="24" cy="24" r="6" fill="#FFE100" stroke="#111111" strokeWidth="2" />
            {[0, 72, 144, 216, 288].map((deg) => (
              <circle
                key={deg}
                cx="24"
                cy="13"
                r="5.5"
                fill="#FFFDF5"
                stroke="#111111"
                strokeWidth="2"
                transform={`rotate(${deg} 24 24)`}
              />
            ))}
          </>
        )}
        {iconType === "wood" && (
          <>
            <polygon points="24,8 12,26 36,26" fill="#183226" stroke="#111111" strokeWidth="2" />
            <polygon points="24,16 10,34 38,34" fill="#7026F5" stroke="#111111" strokeWidth="2" />
            <rect x="21" y="34" width="6" height="7" fill="#FFFDF5" stroke="#111111" strokeWidth="2" />
          </>
        )}
        {iconType === "berry" && (
          <>
            <circle cx="19" cy="28" r="7" fill="#F72585" stroke="#111111" strokeWidth="2.5" />
            <circle cx="29" cy="26" r="7" fill="#7026F5" stroke="#111111" strokeWidth="2.5" />
            <circle cx="24" cy="18" r="7" fill="#D7FF43" stroke="#111111" strokeWidth="2.5" />
          </>
        )}
        {iconType === "wave" && (
          <>
            <circle cx="17" cy="24" r="8" fill="#A8E8ED" stroke="#111111" strokeWidth="2.5" />
            <circle cx="31" cy="24" r="8" fill="#FF6B1A" stroke="#111111" strokeWidth="2.5" />
          </>
        )}
        {iconType === "spark" && (
          <path d="M24 7 L28 20 L41 24 L28 28 L24 41 L20 28 L7 24 L20 20 Z" fill="#D7FF43" stroke="#111111" strokeWidth="2.5" />
        )}
        {iconType === "contrast" && (
          <>
            <rect x="10" y="10" width="28" height="28" fill="#FFFDF5" stroke="#111111" strokeWidth="2.5" />
            <rect x="24" y="10" width="14" height="28" fill="#111111" />
          </>
        )}
        {iconType === "cloud" && (
          <path
            d="M14 34 H35 A7 7 0 0 0 36 20 A10 10 0 0 0 17 18 A8 8 0 0 0 14 34 Z"
            fill="#FFFDF5"
            stroke="#111111"
            strokeWidth="2.5"
          />
        )}
      </svg>
    </div>
  );
}

export function QuizPage({ onAddToCart, onNavigate }: QuizPageProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResultMatch | null>(null);
  const [showRunnerUp, setShowRunnerUp] = useState(false);
  const hasTrackedStartRef = useRef(false);
  const attemptIdRef = useRef(1);
  const trackedRecommendationsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (hasTrackedStartRef.current) return;
    hasTrackedStartRef.current = true;
    trackEvent("quiz_started", {
      quiz_name: "2/GO Scent Quiz",
      is_retake: false,
    });
  }, []);

  const currentQ = QUIZ_QUESTIONS[stepIndex];
  const selectedForCurrent = answers[currentQ.id];

  const handleSelectOption = (opt: QuizOption) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: opt.id }));
    trackEvent("quiz_question_answered", {
      question_id: currentQ.id,
      question_number: stepIndex + 1,
      answer_id: opt.id,
      answer_title: opt.title,
    });
  };

  const trackRecommendationView = (
    prod: QuizResultMatch["primary"],
    rank: "primary" | "runner_up"
  ) => {
    const dedupeKey = `${attemptIdRef.current}:${rank}:${prod.id}`;
    if (trackedRecommendationsRef.current.has(dedupeKey)) return;
    trackedRecommendationsRef.current.add(dedupeKey);

    trackEvent("quiz_result_viewed", {
      quiz_name: "2/GO Scent Quiz",
      recommendation_rank: rank,
      product_id: prod.id,
      product_name: prod.name,
      pairing: prod.pairingLabel,
      currency: "INR",
      value: prod.price,
      items: [toGa4Item(prod, 1)],
    });
  };

  const handleNext = () => {
    if (!selectedForCurrent) return;
    if (stepIndex < QUIZ_QUESTIONS.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      const match = calculateQuizResult(answers);
      setResult(match);
      setShowRunnerUp(false);
      trackEvent("quiz_completed", {
        quiz_name: "2/GO Scent Quiz",
        matched_product_id: match.primary.id,
        matched_product_name: match.primary.name,
        runner_up_product_id: match.runnerUp.id,
        runner_up_product_name: match.runnerUp.name,
      });
      trackRecommendationView(match.primary, "primary");
    }
  };

  const handleBack = () => {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  };

  const handleRetake = () => {
    attemptIdRef.current += 1;
    trackedRecommendationsRef.current.clear();
    setAnswers({});
    setStepIndex(0);
    setResult(null);
    setShowRunnerUp(false);
    trackEvent("quiz_started", {
      quiz_name: "2/GO Scent Quiz",
      is_retake: true,
    });
  };

  const displayedProduct = result ? (showRunnerUp ? result.runnerUp : result.primary) : null;

  useEffect(() => {
    if (!result || !displayedProduct) return;
    trackRecommendationView(displayedProduct, showRunnerUp ? "runner_up" : "primary");
  }, [result, showRunnerUp, displayedProduct]);

  return (
    <div className="min-h-screen bg-[linear-gradient(155deg,#7026F5_0%,#5B21B6_55%,#0E7490_100%)] px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto max-w-4xl">
        {/* Quiz Header matching vibrant purple + neon lime SCENT. reference */}
        <div className="text-center">
          <h1 className="font-display text-6xl sm:text-7xl tracking-tight text-[#D7FF43] drop-shadow-[4px_4px_0px_#111111]">
            SCENT.
          </h1>
          <p className="mt-2 font-display text-xl sm:text-2xl tracking-wide text-[#FFFDF5]">
            PICK YOUR TWO SIDES.
          </p>
          <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base font-medium text-[#FFFDF5]/95">
            4 quick vibe checks to match both sides of your personality to one dual-ended capsule.
          </p>
        </div>

        {/* Sharp Quiz Panel */}
        {!result ? (
          <div className="twogo-card mt-8 bg-[#A8E8ED] p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-xs font-bold tracking-wider text-[#111111]">
                {currentQ.numberLabel}
              </span>
              <span className="font-mono text-xs font-bold text-[#111111] tabular-nums">
                STEP {stepIndex + 1} OF {QUIZ_QUESTIONS.length}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {QUIZ_QUESTIONS.map((q, idx) => (
                <div
                  key={q.id}
                  className={`h-3.5 border-2 border-[#111111] transition-colors ${
                    idx < stepIndex
                      ? "bg-[#D7FF43]"
                      : idx === stepIndex
                      ? "bg-[#F72585]"
                      : "bg-[#FFFDF5]"
                  }`}
                />
              ))}
            </div>

            <h2 className="mt-7 font-display text-2xl sm:text-3xl text-[#111111]">
              {currentQ.prompt}
            </h2>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {currentQ.options.map((opt) => {
                const isSelected = selectedForCurrent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt)}
                    className={`group flex items-center gap-4 border-[2.5px] border-[#111111] p-4 text-left cursor-pointer transition-all ${
                      isSelected
                        ? "bg-[#D7FF43] shadow-[5px_5px_0px_#111111] -translate-y-0.5"
                        : "bg-[#FFFDF5] hover:bg-[#F6CADB] shadow-[3px_3px_0px_#111111]"
                    }`}
                  >
                    <QuizOptionGraphic option={opt} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm sm:text-base leading-snug text-[#111111]">
                          {opt.title}
                        </span>
                        {isSelected && (
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-[#111111] bg-[#111111] text-[#D7FF43]">
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#111111]/80 leading-relaxed">
                        {opt.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-t-2 border-[#111111] pt-6">
              <button
                type="button"
                onClick={handleBack}
                disabled={stepIndex === 0}
                className="inline-flex items-center gap-2 border-2 border-[#111111] bg-[#FFFDF5] px-4 py-2.5 font-mono text-xs sm:text-sm font-bold uppercase text-[#111111] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={!selectedForCurrent}
                className="twogo-btn-pink inline-flex items-center gap-2 bg-[#111111] px-6 py-3 font-mono text-xs sm:text-sm font-bold uppercase text-[#FFFDF5] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <span>
                  {stepIndex === QUIZ_QUESTIONS.length - 1 ? "Reveal My Two" : "Next Question"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          displayedProduct && (
            <div className="twogo-card mt-8 bg-[#A8E8ED] p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-xs font-bold text-[#111111]">
                  {showRunnerUp ? "ALTERNATE MATCH" : "YOUR PRIMARY 2/GO MATCH"}
                </span>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#111111] underline decoration-2 underline-offset-4 hover:text-[#7026F5] cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Retake Quiz</span>
                </button>
              </div>

              <h2 className="mt-4 font-display text-2xl sm:text-4xl text-[#111111] [text-wrap:balance]">
                {showRunnerUp
                  ? `RUNNER-UP EXPLORATION: ${displayedProduct.name}`
                  : result.headline}
              </h2>
              <p className="mt-3 text-sm sm:text-base font-medium text-[#111111]/90 leading-relaxed">
                {showRunnerUp
                  ? displayedProduct.personalityDescription
                  : result.explanation}
              </p>

              <div className="mt-7 grid grid-cols-1 items-center gap-8 border-[2.5px] border-[#111111] bg-[#FFFDF5] p-6 md:grid-cols-12 shadow-[5px_5px_0px_#111111]">
                <div
                  className="relative aspect-square w-full overflow-hidden border-2 border-[#111111] md:col-span-5"
                  style={{ background: displayedProduct.cardGradientCss }}
                >
                  <ProductBottleArt product={displayedProduct} variant="full-card" />
                </div>

                <div className="md:col-span-7 space-y-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#7026F5]">
                        {displayedProduct.indexLabel} · {displayedProduct.fragranceFamily}
                      </p>
                      <h3 className="font-display text-3xl text-[#111111]">
                        {displayedProduct.name}
                      </h3>
                    </div>
                    <span className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1 font-mono text-xl font-bold tabular-nums">
                      {formatPrice(displayedProduct.price)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div
                      className="border-2 border-[#111111] p-3.5"
                      style={{
                        backgroundColor: displayedProduct.sideA.colorHex,
                        color: displayedProduct.sideA.textColorHex,
                      }}
                    >
                      <p className="font-mono text-[10px] font-bold">SIDE A</p>
                      <p className="font-display text-base">{displayedProduct.sideA.name}</p>
                      <p className="mt-1 text-xs font-medium opacity-95">
                        {displayedProduct.sideA.description}
                      </p>
                    </div>
                    <div
                      className="border-2 border-[#111111] p-3.5"
                      style={{
                        backgroundColor: displayedProduct.sideB.colorHex,
                        color: displayedProduct.sideB.textColorHex,
                      }}
                    >
                      <p className="font-mono text-[10px] font-bold">SIDE B</p>
                      <p className="font-display text-base">{displayedProduct.sideB.name}</p>
                      <p className="mt-1 text-xs font-medium opacity-95">
                        {displayedProduct.sideB.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => onAddToCart(displayedProduct.id, 1)}
                      className="twogo-btn inline-flex items-center gap-2 bg-[#D7FF43] px-5 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>ADD TO BAG</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate({ page: "product", slug: displayedProduct.slug })}
                      className="twogo-btn bg-[#F72585] px-5 py-3 font-mono text-xs font-bold uppercase text-[#FFFDF5] cursor-pointer"
                    >
                      THIS IS MY TWO (TRY IN 3D)
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowRunnerUp((prev) => !prev)}
                      className="border-2 border-[#111111] bg-[#A8E8ED] px-4 py-3 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer hover:bg-[#D7FF43]"
                    >
                      {showRunnerUp ? "Primary Match" : `Try Runner-Up (${result.runnerUp.name})`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
