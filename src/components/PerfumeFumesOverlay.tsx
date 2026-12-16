import { useEffect, useRef } from "react";

type ParticleKind = "mist" | "drop";

interface PerfumeParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  age: number;
  life: number;
  gravity: number;
  dragRate: number;
  baseAlpha: number;
  spriteIdx: number;
}

const PERFUME_COLORS = [
  "#F72585", // Electric Hot Pink
  "#FF6EB4", // Luminous Rose Mist
  "#FF8A47", // Sunset Peach
  "#9D4EDD", // Electric Lilac
  "#38D9E8", // Fresh Aqua
];

const MAX_PARTICLES = 110;

function hexToRgb(hex: string): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function createMistStamp(hex: string): HTMLCanvasElement {
  const size = 96;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const rgb = hexToRgb(hex);
  const half = size * 0.5;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, `rgba(${rgb}, 0.55)`);
  g.addColorStop(0.42, `rgba(${rgb}, 0.24)`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();
  return c;
}

function createDropStamp(hex: string): HTMLCanvasElement {
  const size = 40;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const rgb = hexToRgb(hex);
  const half = size * 0.5;
  const r = size * 0.34;

  // Soft outer color halo
  const halo = ctx.createRadialGradient(half, half, r * 0.4, half, half, half);
  halo.addColorStop(0, `rgba(${rgb}, 0.45)`);
  halo.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  // Translucent glossy liquid droplet sphere
  const body = ctx.createRadialGradient(half - r * 0.25, half - r * 0.25, r * 0.1, half, half, r);
  body.addColorStop(0, "rgba(255, 255, 255, 0.9)");
  body.addColorStop(0.45, `rgba(${rgb}, 0.85)`);
  body.addColorStop(1, `rgba(${rgb}, 0.96)`);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(half, half, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp white liquid highlight glint
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.beginPath();
  ctx.arc(half - r * 0.3, half - r * 0.3, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

export function PerfumeFumesOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mistStamps = PERFUME_COLORS.map(createMistStamp);
    const dropStamps = PERFUME_COLORS.map(createDropStamp);
    const particles: PerfumeParticle[] = [];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    let pointerX = width * 0.5;
    let pointerY = height * 0.5;
    let lastEmitX = pointerX;
    let lastEmitY = pointerY;
    let lastScrollY = window.scrollY;
    let lastScrollAt = 0;
    let colorCursor = 0;

    let rafId = 0;
    let running = false;
    let lastTime = performance.now();

    const pushParticle = (p: PerfumeParticle) => {
      if (particles.length >= MAX_PARTICLES) {
        particles.shift();
      }
      particles.push(p);
    };

    const pickSpriteIdx = () => {
      // Bias toward vibrant pinks (indices 0 & 1) while mixing other scent colors
      if (Math.random() < 0.58) {
        return colorCursor++ % 2;
      }
      return colorCursor++ % PERFUME_COLORS.length;
    };

    const emitPerfumeSpritz = (
      originX: number,
      originY: number,
      aimAngle: number,
      coneArc: number,
      power: number,
      mistCount: number,
      dropCount: number
    ) => {
      for (let i = 0; i < mistCount; i++) {
        const angle = aimAngle + (Math.random() - 0.5) * coneArc;
        const speed = (32 + Math.random() * 58) * power;
        const startSize = 18 + Math.random() * 14;
        pushParticle({
          kind: "mist",
          x: originX + (Math.random() - 0.5) * 10,
          y: originY + (Math.random() - 0.5) * 10,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 14,
          size: startSize,
          endSize: startSize + 28 + Math.random() * 22,
          age: 0,
          life: 0.45 + Math.random() * 0.3,
          gravity: -16,
          dragRate: 3.2,
          baseAlpha: 0.24,
          spriteIdx: pickSpriteIdx(),
        });
      }

      for (let i = 0; i < dropCount; i++) {
        const angle = aimAngle + (Math.random() - 0.5) * coneArc * 1.15;
        const speed = (95 + Math.random() * 165) * power;
        const dropSize = 5 + Math.random() * 7;
        pushParticle({
          kind: "drop",
          x: originX + (Math.random() - 0.5) * 8,
          y: originY + (Math.random() - 0.5) * 8,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 22,
          size: dropSize,
          endSize: dropSize * 0.72,
          age: 0,
          life: 0.38 + Math.random() * 0.3,
          gravity: 220,
          dragRate: 2.6,
          baseAlpha: 0.88,
          spriteIdx: pickSpriteIdx(),
        });
      }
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

      // Always clear full physical backing store cleanly to avoid partial-tile trails
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }

        const k = p.age / p.life;
        const drag = Math.exp(-p.dragRate * dt);
        p.vx *= drag;
        p.vy *= drag;
        p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const fadeIn = Math.min(1, k / 0.12);
        const fadeOut = Math.pow(1 - k, 1.35);
        const alpha = p.baseAlpha * fadeIn * fadeOut;
        if (alpha <= 0.01) continue;

        const curSize = p.size + (p.endSize - p.size) * k;
        const half = curSize * 0.5;
        const stamp = p.kind === "mist" ? mistStamps[p.spriteIdx] : dropStamps[p.spriteIdx];

        ctx.globalAlpha = alpha;
        ctx.drawImage(stamp, p.x - half, p.y - half, curSize, curSize);
      }
      ctx.globalAlpha = 1;

      if (particles.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        running = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      const dx = pointerX - lastEmitX;
      const dy = pointerY - lastEmitY;
      const dist = Math.hypot(dx, dy);

      if (dist >= 16) {
        const moveAngle = Math.atan2(dy, dx);
        const nozzleAngle = moveAngle + Math.PI + (Math.random() - 0.5) * 0.35;
        const power = 0.65 + Math.min(dist, 70) / 100;

        emitPerfumeSpritz(pointerX, pointerY, nozzleAngle, 1.0, power, 1, 4);
        lastEmitX = pointerX;
        lastEmitY = pointerY;
        startLoop();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
      emitPerfumeSpritz(pointerX, pointerY, -Math.PI * 0.5, 1.45, 1.15, 3, 12);
      startLoop();
    };

    const emitScrollSpritz = (deltaY: number, originX: number, originY: number) => {
      const now = performance.now();
      if (now - lastScrollAt < 85) return;
      lastScrollAt = now;

      const aimAngle = deltaY >= 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
      const power = 0.8 + Math.min(Math.abs(deltaY), 120) / 200;
      emitPerfumeSpritz(
        originX + (Math.random() - 0.5) * 24,
        originY + (Math.random() - 0.5) * 14,
        aimAngle,
        1.5,
        power,
        2,
        8
      );
      startLoop();
    };

    const onWheel = (e: WheelEvent) => {
      if (e.clientX || e.clientY) {
        pointerX = e.clientX;
        pointerY = e.clientY;
      }
      emitScrollSpritz(e.deltaY, pointerX, pointerY);
    };

    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY;
      lastScrollY = currentY;
      if (Math.abs(delta) > 8) {
        emitScrollSpritz(delta, pointerX, pointerY);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 will-change-transform"
    />
  );
}
