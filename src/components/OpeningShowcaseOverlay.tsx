import { useEffect, useRef, useState } from "react";
import { ArrowDown } from "lucide-react";
import { BrandMark } from "./BrandMark";

interface OpeningShowcaseOverlayProps {
  onComplete: () => void;
}

const INTRO_VIDEO_SRC = "/assets/aistudio/gemini_generated_video_4c6b4e1b_bf90fbe7.mp4";
const FALLBACK_AUTO_EXIT_MS = 9500;

export function OpeningShowcaseOverlay({ onComplete }: OpeningShowcaseOverlayProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [exiting, setExiting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const doneRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);

  const triggerExit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setProgressPct(100);
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, 550);
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      const t = window.setTimeout(triggerExit, 250);
      return () => window.clearTimeout(t);
    }

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 6) triggerExit();
    };
    const onTouchMove = () => triggerExit();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        triggerExit();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("keydown", onKeyDown);

    // Safety fallback if browser blocks autoplay or video stalls
    fallbackTimerRef.current = window.setTimeout(triggerExit, FALLBACK_AUTO_EXIT_MS);

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.play().catch(() => {
        // Fallback timer will cleanly transition into site if autoplay is blocked
      });
    }

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration || !Number.isFinite(v.duration)) return;
    const pct = Math.min(100, Math.round((v.currentTime / v.duration) * 100));
    setProgressPct(pct);
  };

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#FF9442_0%,#C0329E_46%,#240938_100%)] transition-all duration-500 ease-out ${
        exiting ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
      }`}
      aria-label="2/GO Interactive Opening Showcase"
    >
      {/* Fullscreen Uploaded 2/GO Capsule Spray Film */}
      <video
        ref={videoRef}
        src={INTRO_VIDEO_SRC}
        autoPlay
        muted
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={triggerExit}
        onError={triggerExit}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Subtle top & bottom gradient scrims for crisp legibility */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#111111]/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#111111]/55 to-transparent"
      />

      {/* Top Bar Inside Opening */}
      <div className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="text-3xl sm:text-4xl">
          <BrandMark variant="footer" />
        </div>

        <button
          type="button"
          onClick={triggerExit}
          className="twogo-btn inline-flex items-center gap-2 bg-[#D7FF43] px-4 py-2.5 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer whitespace-nowrap"
        >
          <span>ENTER SITE</span>
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom Reveal Progress */}
      <div className="absolute inset-x-0 bottom-6 z-20 flex flex-col items-center gap-2.5 px-4">
        <button
          type="button"
          onClick={triggerExit}
          className="border-2 border-[#111111] bg-[#FFFDF5] px-4 py-1.5 font-mono text-xs font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#7026F5] cursor-pointer hover:bg-[#D7FF43]"
        >
          TWO SCENTS. ZERO LIMITS · SCROLL OR CLICK TO ENTER
        </button>
        <div className="h-2 w-48 overflow-hidden border-2 border-[#111111] bg-[#FFFDF5]">
          <div
            className="h-full bg-[#D7FF43] transition-[width] duration-100"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
