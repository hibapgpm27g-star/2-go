import { useEffect, useRef } from "react";

interface ScentBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
  wobblePhase: number;
  wobbleAmp: number;
  fillHex: string;
  glossy: boolean;
}

const BUBBLE_COLORS = [
  "#F72585", // Electric Pink
  "#D7FF43", // Neon Lime
  "#7026F5", // Electric Purple
  "#A8E8ED", // Aqua
  "#FF6B1A", // Orange
  "#F6CADB", // Baby Pink
];

const MAX_BUBBLES = 95;

export function PerfumeFumesOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bubbles: ScentBubble[] = [];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let pointerX = width * 0.5;
    let pointerY = height * 0.5;
    let lastEmitX = pointerX;
    let lastEmitY = pointerY;
    let lastScrollY = window.scrollY;
    let colorCursor = 0;

    let rafId = 0;
    let running = false;
    let lastTime = performance.now();

    const spawnBubble = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      radius: number,
      life: number
    ) => {
      if (bubbles.length >= MAX_BUBBLES) {
        bubbles.shift();
      }
      bubbles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 16,
        vx,
        vy,
        radius,
        age: 0,
        life,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleAmp: 18 + Math.random() * 24,
        fillHex: BUBBLE_COLORS[colorCursor++ % BUBBLE_COLORS.length],
        glossy: Math.random() > 0.2,
      });
    };

    const startLoop = () => {
      if (running) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const drag = Math.exp(-2.2 * dt);
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.age += dt;
        if (b.age >= b.life) {
          bubbles.splice(i, 1);
          continue;
        }

        const k = b.age / b.life;
        b.vx *= drag;
        b.vy *= drag;
        b.vy -= 55 * dt; // Buoyant upward bubble float

        const wobbleX = Math.sin(b.age * 5.2 + b.wobblePhase) * b.wobbleAmp;
        b.x += (b.vx + wobbleX) * dt;
        b.y += b.vy * dt;

        // Crisp pop-in & quick pop-out bubble curve
        let scale = 1;
        let alpha = 0.94;
        if (k < 0.14) {
          const t = k / 0.14;
          scale = 0.35 + t * 0.72;
        } else if (k > 0.82) {
          const popT = (k - 0.82) / 0.18;
          scale = 1 + popT * 0.28;
          alpha = (1 - popT) * 0.94;
        }

        const r = Math.max(1.5, b.radius * scale);

        ctx.save();
        ctx.globalAlpha = alpha;

        // Solid playful bubble fill (no outline)
        ctx.beginPath();
        ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
        ctx.fillStyle = b.fillHex;
        ctx.fill();

        // Glossy specular bubble shine highlight
        if (b.glossy && r >= 5) {
          ctx.beginPath();
          ctx.arc(b.x - r * 0.32, b.y - r * 0.32, Math.max(1.5, r * 0.25), 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 253, 245, 0.85)";
          ctx.fill();
        }

        ctx.restore();
      }

      if (bubbles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      const dx = pointerX - lastEmitX;
      const dy = pointerY - lastEmitY;
      const dist = Math.hypot(dx, dy);

      if (dist >= 22) {
        const speedFactor = Math.min(dist, 65) / 65;
        spawnBubble(
          pointerX,
          pointerY,
          dx * 0.9 + (Math.random() - 0.5) * 35,
          dy * 0.45 - 32 - speedFactor * 24,
          5 + Math.random() * 8 + speedFactor * 4,
          0.75 + Math.random() * 0.4
        );
        lastEmitX = pointerX;
        lastEmitY = pointerY;
        startLoop();
      }
    };

    const emitScrollBubbles = (deltaY: number, originX: number, originY: number) => {
      const dir = deltaY >= 0 ? -1 : 1;
      const count = Math.min(7, Math.max(3, Math.round(Math.abs(deltaY) / 24)));
      for (let i = 0; i < count; i++) {
        const angle = (Math.random() - 0.5) * 1.45;
        const speed = 55 + Math.random() * 75;
        spawnBubble(
          originX + (Math.random() - 0.5) * 48,
          originY + (Math.random() - 0.5) * 32,
          Math.sin(angle) * speed * 1.15,
          dir * Math.cos(angle) * speed - 25,
          6 + Math.random() * 12,
          0.85 + Math.random() * 0.45
        );
      }
      startLoop();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.clientX || e.clientY) {
        pointerX = e.clientX;
        pointerY = e.clientY;
      }
      emitScrollBubbles(e.deltaY, pointerX, pointerY);
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      if (Math.abs(delta) > 4) {
        emitScrollBubbles(delta, pointerX, pointerY);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[45]"
    />
  );
}
