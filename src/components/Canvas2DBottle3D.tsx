import { useEffect, useRef } from "react";
import { Product } from "../types";
import type { SpraySequenceState, SprayTarget } from "./Bottle3DViewer";

interface Canvas2DBottle3DProps {
  product: Product;
  activeSide: "A" | "B";
  autoRotate: boolean;
  sprayCommand: { id: number; target: SprayTarget } | null;
  resetCommandId: number;
  flipCommandId: number;
  onSequenceProgress?: (
    state: SpraySequenceState,
    sprayingTarget: SprayTarget | null
  ) => void;
  onUserDragStart?: () => void;
  onDoubleClickSpray?: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedMist {
  active: boolean;
  age: number;
  life: number;
  swirlSign: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hex: string;
}

function getRelativeLuminance(hex: string): number {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16) / 255;
  const g = parseInt(c.slice(2, 4), 16) / 255;
  const b = parseInt(c.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const c = hex.replace("#", "");
  return [
    parseInt(c.slice(0, 2), 16),
    parseInt(c.slice(2, 4), 16),
    parseInt(c.slice(4, 6), 16),
  ];
}

function shadeHex(hex: string, delta: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `rgb(${clamp(r + delta)}, ${clamp(g + delta)}, ${clamp(b + delta)})`;
}

function rotateEulerXYZ(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const x1 = v.x * cz - v.y * sz;
  const y1 = v.x * sz + v.y * cz;
  const z1 = v.z;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x1 * cy + z1 * sy;
  const y2 = y1;
  const z2 = -x1 * sy + z1 * cy;

  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  return {
    x: x2,
    y: y2 * cx - z2 * sx,
    z: y2 * sx + z2 * cx,
  };
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function wrapAnglePi(a: number): number {
  let x = ((a + Math.PI) % (Math.PI * 2));
  if (x < 0) x += Math.PI * 2;
  return x - Math.PI;
}

export function Canvas2DBottle3D({
  product,
  activeSide,
  autoRotate,
  sprayCommand,
  resetCommandId,
  flipCommandId,
  onSequenceProgress,
  onUserDragStart,
  onDoubleClickSpray,
}: Canvas2DBottle3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const stateRef = useRef({
    product,
    activeSide,
    autoRotate,
    rotX: 0.1,
    rotY: -0.25,
    rotZ: activeSide === "B" ? Math.PI : 0,
    targetRotX: 0.1,
    targetRotY: -0.25,
    targetRotZ: activeSide === "B" ? Math.PI : 0,
    capAY: 0,
    capBY: 0,
    nozzleAY: 0.38,
    nozzleBY: 0.38,
    seqActive: false,
    seqTarget: null as SprayTarget | null,
    seqElapsed: 0,
    phase: "idle" as SpraySequenceState,
    dragging: false,
    lastPointerX: 0,
    lastPointerY: 0,
  });

  stateRef.current.product = product;
  stateRef.current.autoRotate = autoRotate;
  stateRef.current.activeSide = activeSide;

  useEffect(() => {
    if (!stateRef.current.seqActive) {
      stateRef.current.targetRotZ = activeSide === "B" ? Math.PI : 0;
      stateRef.current.targetRotX = 0.1;
    }
  }, [activeSide]);

  useEffect(() => {
    if (!sprayCommand) return;
    const s = stateRef.current;
    if (s.seqActive) return;
    s.seqActive = true;
    s.seqTarget = sprayCommand.target;
    s.seqElapsed = 0;
    s.phase = "orienting";
    s.targetRotZ = sprayCommand.target === "B" ? Math.PI : 0;
    s.targetRotX = 0.1;
    s.targetRotY = -0.22;
    onSequenceProgress?.("orienting", sprayCommand.target);
  }, [sprayCommand]);

  useEffect(() => {
    if (resetCommandId === 0) return;
    const s = stateRef.current;
    s.seqActive = false;
    s.seqTarget = null;
    s.phase = "idle";
    s.targetRotX = 0.1;
    s.targetRotY = -0.25;
    s.targetRotZ = s.activeSide === "B" ? Math.PI : 0;
    onSequenceProgress?.("idle", null);
  }, [resetCommandId]);

  useEffect(() => {
    if (flipCommandId === 0) return;
    const s = stateRef.current;
    if (s.seqActive) return;
    s.targetRotY += Math.PI * 0.5;
  }, [flipCommandId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mistPool: ProjectedMist[] = Array.from({ length: 180 }, () => ({
      active: false,
      age: 0,
      life: 1.3,
      swirlSign: 1,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      hex: "#FFFDF5",
    }));

    let width = canvas.clientWidth || 520;
    let height = canvas.clientHeight || 480;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      if (!canvas) return;
      width = canvas.clientWidth || 520;
      height = canvas.clientHeight || 480;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener("resize", resize);

    let rafId = 0;
    let lastTime = performance.now();
    let spawnAccA = 0;
    let spawnAccB = 0;
    let bottleOffsetY = 0;

    const emitMist = (isBottom: boolean, count: number, hex: string) => {
      const s = stateRef.current;
      const localY = isBottom ? -(1.06 + 0.52) : 1.06 + 0.52;
      const dirSign = isBottom ? -1 : 1;
      const worldOrigin = rotateEulerXYZ({ x: 0, y: localY, z: 0 }, s.rotX, s.rotY, s.rotZ);
      const axisDir = rotateEulerXYZ({ x: 0, y: dirSign, z: 0 }, s.rotX, s.rotY, s.rotZ);

      let spawned = 0;
      for (let i = 0; i < mistPool.length && spawned < count; i++) {
        const p = mistPool[i];
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.0 + Math.random() * 0.65;
          p.swirlSign = spawned % 2 === 0 ? 1 : -1;
          p.x = worldOrigin.x;
          p.y = worldOrigin.y + bottleOffsetY;
          p.z = worldOrigin.z;
          const speed = 2.2 + Math.random() * 1.1;
          p.vx = axisDir.x * speed + (Math.random() - 0.5) * 0.8;
          p.vy = axisDir.y * speed + (Math.random() - 0.5) * 0.8;
          p.vz = axisDir.z * speed + (Math.random() - 0.5) * 0.8;
          p.hex = hex;
          spawned++;
        }
      }
    };

    const project = (pt: Vec3): { sx: number; sy: number; scale: number; z: number } => {
      const camZ = 7.4;
      const dz = Math.max(0.5, camZ - pt.z);
      const focal = Math.min(width, height) * 1.48;
      const scale = focal / dz;
      return {
        sx: width * 0.5 + pt.x * scale,
        sy: height * 0.52 - pt.y * scale,
        scale,
        z: pt.z,
      };
    };

    /**
     * Renders razor-sharp Retina vector 3D cylinder + dome caps + stepped nozzles
     * with elliptical foreshortening, wrap-around diagonal wave, and clearcoat speculars.
     */
    const drawStudioBottle3D = () => {
      const s = stateRef.current;
      const { rotX: rx, rotY: ry, rotZ: rz, product: prod } = s;

      // World vector pointing along bottle +Y (Side A end)
      const axisUp = rotateEulerXYZ({ x: 0, y: 1, z: 0 }, rx, ry, rz);
      // Camera-space foreshortening factor (-1 = bottom pointing toward camera, +1 = top pointing toward camera)
      const tiltZ = Math.max(-0.92, Math.min(0.92, axisUp.z));
      const projXY = Math.max(0.08, Math.hypot(axisUp.x, axisUp.y));

      // Screen angle so local -Y points in bottle's +Y screen direction
      const pBot = rotateEulerXYZ({ x: 0, y: -1.06, z: 0 }, rx, ry, rz);
      const pTop = rotateEulerXYZ({ x: 0, y: 1.06, z: 0 }, rx, ry, rz);
      pBot.y += bottleOffsetY;
      pTop.y += bottleOffsetY;

      const sBot = project(pBot);
      const sTop = project(pTop);
      const midX = (sBot.sx + sTop.sx) * 0.5;
      const midY = (sBot.sy + sTop.sy) * 0.5;
      const scaleAvg = (sBot.scale + sTop.scale) * 0.5;
      const radPx = 0.47 * scaleAvg;
      const bodyLen = Math.hypot(sTop.sx - sBot.sx, sTop.sy - sBot.sy);
      const halfBody = bodyLen * 0.5;
      const screenAngle = Math.atan2(sTop.sy - sBot.sy, sTop.sx - sBot.sx) + Math.PI * 0.5;

      // Elliptical cross-section vertical radius from 3D camera pitch
      const ellipseRy = radPx * Math.abs(tiltZ);
      const topFacesCamera = tiltZ >= 0;

      // Helper: draw stepped atomizer assembly at top (-Y in rotated space) or bottom (+Y)
      const drawNozzleVector = (isBottom: boolean, nozzleY: number, shoulderHex: string) => {
        const sign = isBottom ? 1 : -1; // In screenAngle-rotated coords, -Y is Top (Side A)
        const attachY = sign * halfBody;
        const shoulderH = 0.092 * scaleAvg * projXY;
        const lowerPumpH = 0.24 * scaleAvg * projXY;
        const actMove = (0.38 - nozzleY) * scaleAvg * projXY;
        const actH = 0.21 * scaleAvg * projXY;

        const rCollar = 0.45 * radPx / 0.47;
        const rPump = (0.258 / 0.47) * radPx;
        const rAct = (0.185 / 0.47) * radPx;

        ctx.save();
        // Colored beveled shoulder
        ctx.fillStyle = shoulderHex;
        ctx.beginPath();
        ctx.moveTo(-rCollar, attachY);
        ctx.lineTo(-rPump, attachY + sign * shoulderH);
        ctx.lineTo(rPump, attachY + sign * shoulderH);
        ctx.lineTo(rCollar, attachY);
        ctx.closePath();
        ctx.fill();

        const pumpStart = attachY + sign * shoulderH;
        const pumpEnd = pumpStart + sign * lowerPumpH;
        const pumpGrad = ctx.createLinearGradient(-rPump, 0, rPump, 0);
        pumpGrad.addColorStop(0, "#1D1A27");
        pumpGrad.addColorStop(0.28, "#585272");
        pumpGrad.addColorStop(0.55, "#2F2C3A");
        pumpGrad.addColorStop(0.88, "#1A1724");
        pumpGrad.addColorStop(1, "#3A3649");

        // Lower satin-graphite pump cylinder
        ctx.fillStyle = pumpGrad;
        ctx.fillRect(-rPump, Math.min(pumpStart, pumpEnd), rPump * 2, Math.abs(pumpEnd - pumpStart));

        // Brushed silver step collar
        ctx.fillStyle = "#E1E5F0";
        ctx.beginPath();
        ctx.ellipse(0, pumpEnd, rPump * 1.02, Math.max(2, rPump * Math.abs(tiltZ) * 0.9), 0, 0, Math.PI * 2);
        ctx.fill();

        // Upper pressable stepped actuator
        const actStart = pumpEnd - sign * actMove;
        const actEnd = actStart + sign * actH;
        ctx.fillStyle = pumpGrad;
        ctx.fillRect(-rAct, Math.min(actStart, actEnd), rAct * 2, Math.abs(actEnd - actStart));

        // Top metallic rim + axial micro-spray orifice
        ctx.fillStyle = "#EAEFF7";
        ctx.beginPath();
        ctx.ellipse(0, actEnd, rAct * 1.02, Math.max(2, rAct * Math.abs(tiltZ) * 0.9), 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#48425E";
        ctx.beginPath();
        ctx.ellipse(0, actEnd + sign * Math.max(1.5, 0.028 * scaleAvg * projXY), rAct * 0.3, Math.max(1.5, rAct * 0.25 * Math.abs(tiltZ)), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      // Helper: draw 3D hemispherical dome cap with realistic 3D lighting & inner cavity
      const drawCapVector = (isBottom: boolean, capLift: number, hex: string) => {
        const sign = isBottom ? 1 : -1;
        const liftPx = capLift * scaleAvg * projXY;
        const baseY = sign * (halfBody + liftPx);
        const skirtPx = 0.28 * scaleAvg * projXY;
        const domePx = 0.47 * scaleAvg * projXY;
        const rimY = baseY + sign * skirtPx;
        const tipY = rimY + sign * domePx;

        ctx.save();
        // Open underside shadow & hollow sleeve when lifted off
        if (capLift > 0.03) {
          ctx.fillStyle = "#3E3952";
          ctx.beginPath();
          ctx.ellipse(0, baseY, radPx * 0.98, Math.max(4, ellipseRy * 0.96), 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Smooth cylindrical skirt + hemispherical cap silhouette
        ctx.beginPath();
        ctx.moveTo(-radPx, baseY);
        ctx.lineTo(-radPx, rimY);
        ctx.bezierCurveTo(
          -radPx,
          rimY + sign * domePx * 0.62,
          -radPx * 0.56,
          tipY,
          0,
          tipY
        );
        ctx.bezierCurveTo(
          radPx * 0.56,
          tipY,
          radPx,
          rimY + sign * domePx * 0.62,
          radPx,
          rimY
        );
        ctx.lineTo(radPx, baseY);
        if (ellipseRy > 1) {
          ctx.ellipse(0, baseY, radPx, ellipseRy, 0, 0, Math.PI, isBottom);
        } else {
          ctx.lineTo(-radPx, baseY);
        }
        ctx.closePath();

        // Rich 3D cylindrical studio light gradient
        const grad = ctx.createLinearGradient(-radPx, baseY, radPx, baseY);
        grad.addColorStop(0, shadeHex(hex, -44));
        grad.addColorStop(0.18, shadeHex(hex, 28));
        grad.addColorStop(0.38, shadeHex(hex, 54));
        grad.addColorStop(0.68, hex);
        grad.addColorStop(0.92, shadeHex(hex, -36));
        grad.addColorStop(1, shadeHex(hex, -14));
        ctx.fillStyle = grad;
        ctx.fill();

        // Vertical dome radial highlight near crown
        const crownGlow = ctx.createRadialGradient(
          -radPx * 0.28,
          rimY + sign * domePx * 0.35,
          radPx * 0.05,
          -radPx * 0.2,
          rimY + sign * domePx * 0.3,
          radPx * 0.95
        );
        crownGlow.addColorStop(0, "rgba(255, 255, 255, 0.72)");
        crownGlow.addColorStop(0.45, "rgba(255, 255, 255, 0.22)");
        crownGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = crownGlow;
        ctx.fill();

        // Continuous crisp studio softbox specular streak along left side
        const streakGrad = ctx.createLinearGradient(-radPx * 0.58, 0, -radPx * 0.2, 0);
        streakGrad.addColorStop(0, "rgba(255,255,255,0)");
        streakGrad.addColorStop(0.45, "rgba(255,255,255,0.42)");
        streakGrad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = streakGrad;
        ctx.fill();

        ctx.restore();
      };

      // Helper: draw razor-sharp 3D cylindrical body with curved diagonal split & cylindrical logo
      const drawBodyVector = () => {
        ctx.save();

        // Capsule barrel silhouette with true elliptical top & bottom ends
        ctx.beginPath();
        ctx.moveTo(-radPx, -halfBody);
        if (ellipseRy > 1) {
          ctx.ellipse(0, -halfBody, radPx, ellipseRy, 0, Math.PI, 0, topFacesCamera);
        } else {
          ctx.lineTo(radPx, -halfBody);
        }
        ctx.lineTo(radPx, halfBody);
        if (ellipseRy > 1) {
          ctx.ellipse(0, halfBody, radPx, ellipseRy, 0, 0, Math.PI, topFacesCamera);
        } else {
          ctx.lineTo(-radPx, halfBody);
        }
        ctx.closePath();

        // Base Side B fill
        ctx.fillStyle = prod.sideB.colorHex;
        ctx.fill();
        ctx.clip();

        // Smooth vector-exact diagonal split matching buildTwoGoBottle.ts:
        // yRatio(u) = 0.52 + 0.145 * cos((u - 0.25) * 2pi)
        const steps = 64;
        const yawOffset = ry;
        const getSplitY = (t: number) => {
          const theta = Math.asin(Math.max(-1, Math.min(1, t)));
          const u = 0.5 + (theta - yawOffset) / (Math.PI * 2);
          const yRatio = 0.52 + 0.145 * Math.cos((u - 0.25) * Math.PI * 2);
          const ellipseCurve = (topFacesCamera ? 1 : -1) * ellipseRy * Math.cos(theta) * 0.35;
          return -halfBody + yRatio * bodyLen + ellipseCurve;
        };

        // Top half (Side A) polygon
        ctx.beginPath();
        ctx.moveTo(-radPx - 2, -halfBody - ellipseRy - 4);
        ctx.lineTo(radPx + 2, -halfBody - ellipseRy - 4);
        for (let i = steps; i >= 0; i--) {
          const t = -1 + (2 * i) / steps;
          ctx.lineTo(t * radPx, getSplitY(t));
        }
        ctx.closePath();
        ctx.fillStyle = prod.sideA.colorHex;
        ctx.fill();

        // Crisp curved diagonal bevel highlight + subtle seam depth shadow
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = -1 + (2 * i) / steps;
          const x = t * radPx;
          const y = getSplitY(t);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
        ctx.lineWidth = Math.max(1.5, radPx * 0.032);
        ctx.stroke();

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const t = -1 + (2 * i) / steps;
          const x = t * radPx;
          const y = getSplitY(t) + 1.5;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(35, 24, 58, 0.2)";
        ctx.lineWidth = Math.max(1, radPx * 0.016);
        ctx.stroke();

        // Razor-sharp Retina vector 2/GO™ wordmark with true cylindrical foreshortening
        const frontAngle = wrapAnglePi(-yawOffset);
        const frontCos = Math.cos(frontAngle);
        if (frontCos > 0.08) {
          const avgLum =
            (getRelativeLuminance(prod.sideA.colorHex) +
              getRelativeLuminance(prod.sideB.colorHex)) *
            0.5;
          const twoColor = avgLum < 0.24 ? "#D7FF43" : "#7026F5";
          const goColor = avgLum < 0.24 ? "#FFFDF5" : "#111111";

          const xShift = radPx * Math.sin(frontAngle);
          const fontPx = Math.max(14, radPx * 0.42);

          ctx.save();
          ctx.translate(xShift, -bodyLen * 0.04);
          // Horizontal squeeze simulates cylindrical curvature as bottle rotates
          ctx.scale(Math.max(0.14, frontCos), 1);
          ctx.rotate(-Math.PI / 2);
          ctx.globalAlpha = Math.min(1, frontCos * 1.4);

          ctx.font = `italic 900 ${fontPx}px 'Space Grotesk', sans-serif`;
          ctx.textBaseline = "middle";
          ctx.textAlign = "left";
          const w2 = ctx.measureText("2").width;
          const wGo = ctx.measureText("/GO").width;
          const totalW = w2 + wGo;
          const startX = -totalW * 0.5;

          ctx.fillStyle = twoColor;
          ctx.fillText("2", startX, 0);
          ctx.fillStyle = goColor;
          ctx.fillText("/GO", startX + w2, 0);

          ctx.font = `800 ${Math.max(5, fontPx * 0.25)}px 'Space Grotesk', sans-serif`;
          ctx.fillText("TM", startX + totalW + 2, -fontPx * 0.28);
          ctx.restore();
        }

        // Cylindrical 3D PBR lighting overlay (key light + shadow wrap + glossy studio rim)
        const cylLight = ctx.createLinearGradient(-radPx, 0, radPx, 0);
        cylLight.addColorStop(0, "rgba(22, 14, 38, 0.34)");
        cylLight.addColorStop(0.16, "rgba(255, 255, 255, 0.16)");
        cylLight.addColorStop(0.32, "rgba(255, 255, 255, 0.36)");
        cylLight.addColorStop(0.46, "rgba(255, 255, 255, 0.06)");
        cylLight.addColorStop(0.84, "rgba(22, 14, 38, 0.26)");
        cylLight.addColorStop(0.96, "rgba(255, 255, 255, 0.18)");
        cylLight.addColorStop(1, "rgba(22, 14, 38, 0.16)");
        ctx.fillStyle = cylLight;
        ctx.fillRect(-radPx, -halfBody - ellipseRy - 2, radPx * 2, bodyLen + ellipseRy * 2 + 4);

        // Subtle curved cap-seam hairline grooves at top & bottom of barrel
        ctx.strokeStyle = "rgba(20, 15, 38, 0.22)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-radPx, -halfBody + 1);
        ctx.lineTo(radPx, -halfBody + 1);
        ctx.moveTo(-radPx, halfBody - 1);
        ctx.lineTo(radPx, halfBody - 1);
        ctx.stroke();

        ctx.restore();
      };

      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(screenAngle);

      const drawEnd = (isBottom: boolean) => {
        const capLift = isBottom ? s.capBY : s.capAY;
        const nozY = isBottom ? s.nozzleBY : s.nozzleAY;
        const hex = isBottom ? prod.sideB.colorHex : prod.sideA.colorHex;
        if (capLift > 0.03) {
          drawNozzleVector(isBottom, nozY, hex);
        }
        drawCapVector(isBottom, capLift, hex);
      };

      // Proper back-to-front 3D depth sorting
      if (topFacesCamera) {
        drawEnd(true);
        drawBodyVector();
        drawEnd(false);
      } else {
        drawEnd(false);
        drawBodyVector();
        drawEnd(true);
      }

      ctx.restore();
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;
      bottleOffsetY = Math.sin(now * 0.002) * 0.05;

      // Advance 3D spray sequence identically to WebGL Bottle3DViewer
      if (s.seqActive && s.seqTarget) {
        s.seqElapsed += dt;
        const t = s.seqElapsed;
        const target = s.seqTarget;
        const liftA = target === "A" || target === "BOTH";
        const liftB = target === "B" || target === "BOTH";

        let targetCapAY = 0;
        let targetCapBY = 0;
        let targetNozzleAY = 0.38;
        let targetNozzleBY = 0.38;
        let nextPhase: SpraySequenceState = s.phase;

        if (t < 0.35) {
          nextPhase = "orienting";
        } else if (t < 0.95) {
          nextPhase = "lifting_cap";
          const p = smoothstep(0.35, 0.95, t);
          if (liftA) targetCapAY = p * 1.38;
          if (liftB) targetCapBY = p * 1.38;
        } else if (t < 1.15) {
          nextPhase = "pressing_nozzle";
          if (liftA) {
            targetCapAY = 1.38;
            targetNozzleAY = 0.31;
          }
          if (liftB) {
            targetCapBY = 1.38;
            targetNozzleBY = 0.31;
          }
        } else if (t < 2.75) {
          if (t < 2.45) {
            nextPhase = "spraying";
            if (liftA) targetNozzleAY = 0.31;
            if (liftB) targetNozzleBY = 0.31;
          } else {
            nextPhase = "releasing_nozzle";
          }
          if (liftA) targetCapAY = 1.38;
          if (liftB) targetCapBY = 1.38;

          if (t < 2.45) {
            if (liftA) {
              spawnAccA += dt * 78;
              const cA = Math.floor(spawnAccA);
              if (cA > 0) {
                spawnAccA -= cA;
                emitMist(false, cA, s.product.sideA.mistTintHex);
              }
            }
            if (liftB) {
              spawnAccB += dt * 78;
              const cB = Math.floor(spawnAccB);
              if (cB > 0) {
                spawnAccB -= cB;
                emitMist(true, cB, s.product.sideB.mistTintHex);
              }
            }
          }
        } else if (t < 3.6) {
          nextPhase = "returning_cap";
          const p = 1 - smoothstep(2.85, 3.55, t);
          if (liftA) targetCapAY = p * 1.38;
          if (liftB) targetCapBY = p * 1.38;
        } else {
          s.seqActive = false;
          s.seqTarget = null;
          nextPhase = "idle";
          onSequenceProgress?.("idle", null);
        }

        if (nextPhase !== s.phase) {
          s.phase = nextPhase;
          if (nextPhase !== "idle") {
            onSequenceProgress?.(nextPhase, target);
          }
        }

        const kCap = 1 - Math.exp(-10 * dt);
        const kNoz = 1 - Math.exp(-18 * dt);
        s.capAY += (targetCapAY - s.capAY) * kCap;
        s.capBY += (targetCapBY - s.capBY) * kCap;
        s.nozzleAY += (targetNozzleAY - s.nozzleAY) * kNoz;
        s.nozzleBY += (targetNozzleBY - s.nozzleBY) * kNoz;
      } else {
        const kCap = 1 - Math.exp(-10 * dt);
        s.capAY += (0 - s.capAY) * kCap;
        s.capBY += (0 - s.capBY) * kCap;
        s.nozzleAY += (0.38 - s.nozzleAY) * kCap;
        s.nozzleBY += (0.38 - s.nozzleBY) * kCap;
        if (s.autoRotate) {
          s.targetRotY += dt * 0.9;
        }
      }

      const kRot = 1 - Math.exp(-7 * dt);
      s.rotX += (s.targetRotX - s.rotX) * kRot;
      s.rotY += (s.targetRotY - s.rotY) * kRot;
      s.rotZ += (s.targetRotZ - s.rotZ) * kRot;

      // Full Retina backing-store clear
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      drawStudioBottle3D();

      // Render 3D Projected Mist Vapor Plumes
      const drag = Math.exp(-2.1 * dt);
      for (let i = 0; i < mistPool.length; i++) {
        const p = mistPool[i];
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          continue;
        }
        const lifeT = p.age / p.life;
        p.vx *= drag;
        p.vy *= drag;
        p.vz *= drag;
        if (lifeT > 0.14) {
          const rLen = Math.hypot(p.x, p.z) || 0.001;
          const curl = (1 - lifeT) * 2.0 * dt;
          p.vx += ((p.x / rLen) * 1.3 + (-p.z / rLen) * 0.85 * p.swirlSign) * curl;
          p.vz += ((p.z / rLen) * 1.3 + (p.x / rLen) * 0.85 * p.swirlSign) * curl;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;

        const proj = project({ x: p.x, y: p.y, z: p.z });
        const alpha = (lifeT < 0.16 ? lifeT / 0.16 : Math.pow(1 - lifeT, 1.2)) * 0.58;
        const rPx = Math.max(8, (0.28 + lifeT * 0.35) * proj.scale);
        const [cr, cg, cb] = hexToRgbTuple(p.hex);
        const g = ctx.createRadialGradient(proj.sx, proj.sy, 0, proj.sx, proj.sy, rPx);
        g.addColorStop(0, `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.72).toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, rPx, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={(e) => {
        stateRef.current.dragging = true;
        stateRef.current.lastPointerX = e.clientX;
        stateRef.current.lastPointerY = e.clientY;
        (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);
        onUserDragStart?.();
      }}
      onPointerMove={(e) => {
        if (!stateRef.current.dragging) return;
        const dx = e.clientX - stateRef.current.lastPointerX;
        const dy = e.clientY - stateRef.current.lastPointerY;
        stateRef.current.lastPointerX = e.clientX;
        stateRef.current.lastPointerY = e.clientY;
        stateRef.current.targetRotY += dx * 0.012;
        stateRef.current.targetRotX = Math.max(
          -1.1,
          Math.min(1.1, stateRef.current.targetRotX + dy * 0.01)
        );
      }}
      onPointerUp={() => {
        stateRef.current.dragging = false;
      }}
      onPointerCancel={() => {
        stateRef.current.dragging = false;
      }}
      onDoubleClick={onDoubleClickSpray}
      className="h-full w-full cursor-grab active:cursor-grabbing touch-none"
    />
  );
}
