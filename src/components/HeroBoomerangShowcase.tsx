import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Film, Pause, Play, Sparkles } from "lucide-react";
import { PRODUCTS } from "../data/products";
import { AppRoute, Product } from "../types";
import { buildTwoGoBottle, TwoGoBottleRig } from "../three/buildTwoGoBottle";
import { createSafeWebGLRenderer, detectSoftwareGlFromRenderer } from "../utils/webglDetect";
import { Canvas2DBottle3D } from "./Canvas2DBottle3D";

interface HeroBoomerangShowcaseProps {
  onNavigate: (route: AppRoute) => void;
  onReplayOpening?: () => void;
}

interface BoomerangParticle {
  active: boolean;
  age: number;
  life: number;
  swirlSign: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
}

const FEATURED_HERO_IDS = ["wild-card", "escape", "nomad", "nightrider"] as const;
const HERO_LOOP_DURATION = 5.6;
const MAX_PARTICLES = 260;

const _origin = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _right = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _white = new THREE.Color(1, 1, 1);

function createVaporSprite(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    { x: 64, y: 64, r: 58, a: 0.52 },
    { x: 50, y: 54, r: 36, a: 0.35 },
    { x: 78, y: 62, r: 34, a: 0.32 },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
    g.addColorStop(0, `rgba(255, 255, 255, ${b.a})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${b.a * 0.45})`);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HeroBoomerangShowcase({ onNavigate, onReplayOpening }: HeroBoomerangShowcaseProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [selectedId, setSelectedId] = useState<string>("wild-card");
  const [heroMode, setHeroMode] = useState<"boomerang" | "film">("film");
  const [inView, setInView] = useState(true);
  const [paused, setPaused] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<"COMING" | "SPRAYING" | "GOING" | "RETURNING">("COMING");
  const [webglError, setWebglError] = useState(false);
  const [fallbackSpray, setFallbackSpray] = useState<{ id: number; target: "BOTH" } | null>(null);

  const activeProduct: Product =
    PRODUCTS.find((p) => p.id === selectedId) ?? PRODUCTS[0];

  const stateRef = useRef({
    inView: true,
    paused: false,
    reducedMotion: false,
    heroMode: "film" as "boomerang" | "film",
    loopTime: 0,
    phaseLabel: "COMING" as "COMING" | "SPRAYING" | "GOING" | "RETURNING",
  });

  const sceneRef = useRef<{
    scene: THREE.Scene;
    rig: TwoGoBottleRig | null;
    renderer: THREE.WebGLRenderer;
    product: Product;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    stateRef.current.reducedMotion = mq.matches;
    if (mq.matches) setPaused(true);
    const onChange = (e: MediaQueryListEvent) => {
      stateRef.current.reducedMotion = e.matches;
      if (e.matches) setPaused(true);
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        setInView(visible);
        stateRef.current.inView = visible;
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    stateRef.current.heroMode = heroMode;
  }, [heroMode]);

  useEffect(() => {
    if (!webglError || heroMode !== "boomerang" || paused || !inView) return;
    const initial = window.setTimeout(() => {
      setFallbackSpray((prev) => ({ id: (prev?.id ?? 0) + 1, target: "BOTH" }));
    }, 500);
    const interval = window.setInterval(() => {
      setFallbackSpray((prev) => ({ id: (prev?.id ?? 0) + 1, target: "BOTH" }));
    }, 5600);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [webglError, heroMode, paused, inView]);

  useEffect(() => {
    if (heroMode !== "boomerang") {
      setWebglError(false);
      return;
    }
    const container = mountRef.current;
    if (!container) return;

    const safeRenderer = createSafeWebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "default",
    });
    if (!safeRenderer) {
      setWebglError(true);
      return;
    }
    const renderer: THREE.WebGLRenderer = safeRenderer;

    const isSoftwareGl = detectSoftwareGlFromRenderer(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 520);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch {
      // Fallback to 3-point directional + hemisphere lighting
    }

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 640) / (container.clientHeight || 520),
      0.1,
      40
    );
    camera.position.set(0.08, 0.2, 7.6);
    camera.lookAt(0, 0, 0);

    const sunKey = new THREE.DirectionalLight(0xfff1d6, 1.68);
    sunKey.position.set(4.2, 5.0, 3.8);
    scene.add(sunKey);

    const pinkRim = new THREE.DirectionalLight(0xf72585, 1.45);
    pinkRim.position.set(-4.5, 1.8, -2.5);
    scene.add(pinkRim);

    const hemi = new THREE.HemisphereLight(0xfff5e4, 0xff8a3d, 0.72);
    scene.add(hemi);

    const mistTex = createVaporSprite();
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const colors = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) positions[i * 3 + 1] = -999;

    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    mistGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mistMat = new THREE.PointsMaterial({
      size: 0.88,
      map: mistTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    scene.add(mistPoints);

    const particles: BoomerangParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      age: 0,
      life: 1.2,
      swirlSign: 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      color: new THREE.Color(1, 1, 1),
    }));

    const initialProduct = PRODUCTS.find((p) => p.id === selectedId) ?? PRODUCTS[0];
    const rig = buildTwoGoBottle(
      initialProduct,
      Math.min(4, renderer.capabilities.getMaxAnisotropy())
    );
    scene.add(rig.root);

    sceneRef.current = { scene, rig, renderer, product: initialProduct };

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let spawnAccA = 0;
    let spawnAccB = 0;
    const tintColor = new THREE.Color();

    const emitAxialPlume = (orifice: THREE.Object3D, count: number, hex: string) => {
      orifice.updateMatrixWorld(true);
      orifice.getWorldPosition(_origin);
      orifice.getWorldQuaternion(_quat);
      _axis.set(0, 1, 0).applyQuaternion(_quat).normalize();
      _right.set(1, 0, 0).applyQuaternion(_quat).normalize();
      _fwd.set(0, 0, 1).applyQuaternion(_quat).normalize();
      tintColor.set(hex);

      let spawned = 0;
      for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
        const p = particles[i];
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.05 + Math.random() * 0.65;
          p.swirlSign = spawned % 2 === 0 ? 1 : -1;
          const a = Math.random() * Math.PI * 2;
          const spread = 0.25 + Math.random() * 0.45;
          const speed = 2.5 + Math.random() * 1.25;
          p.pos.copy(_origin).addScaledVector(_axis, 0.04);
          p.vel
            .copy(_axis)
            .multiplyScalar(speed)
            .addScaledVector(_right, Math.cos(a) * spread)
            .addScaledVector(_fwd, Math.sin(a) * spread);
          p.color.copy(tintColor).lerp(_white, 0.55 + Math.random() * 0.35);
          spawned++;
        }
      }
    };

    const stepParticles = (dt: number) => {
      const posAttr = mistGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = mistGeo.getAttribute("color") as THREE.BufferAttribute;
      const drag = Math.exp(-2.2 * dt);

      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = particles[i];
        if (!p.active) {
          posAttr.setXYZ(i, 0, -999, 0);
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) {
          p.active = false;
          posAttr.setXYZ(i, 0, -999, 0);
          continue;
        }

        const k = p.age / p.life;
        p.vel.multiplyScalar(drag);
        if (k > 0.14) {
          const rLen = Math.hypot(p.pos.x, p.pos.z) || 0.001;
          const curl = (1 - k) * 1.8 * dt;
          p.vel.x += ((p.pos.x / rLen) * 1.35 + (-p.pos.z / rLen) * 0.85 * p.swirlSign) * curl;
          p.vel.z += ((p.pos.z / rLen) * 1.35 + (p.pos.x / rLen) * 0.85 * p.swirlSign) * curl;
        }
        p.pos.addScaledVector(p.vel, dt);

        const alpha = k < 0.15 ? k / 0.15 : Math.pow(1 - k, 1.2);
        posAttr.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
        colAttr.setXYZ(i, p.color.r * alpha, p.color.g * alpha, p.color.b * alpha);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 85);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const s = stateRef.current;
      const ctx = sceneRef.current;

      if (ctx?.rig && s.heroMode === "boomerang") {
        const currentRig = ctx.rig;
        const currentProd = ctx.product;
        const activeRun = s.inView && !s.paused && !s.reducedMotion;

        if (activeRun) {
          s.loopTime = (s.loopTime + dt) % HERO_LOOP_DURATION;
        }

        const t = s.loopTime;
        // Seamless Boomerang Loop matching the dual-cap axial spray video:
        // 0.00 - 1.20: COMING in close (Z: -2.4 -> +0.7)
        // 1.20 - 3.10: SPRAYING BOTH ENDS (Both caps slide straight off +Y/-Y, dual plumes swirl!)
        // 3.10 - 4.35: GOING back with sleek 360 spin (Z: +0.7 -> -2.2)
        // 4.35 - 5.60: RETURNING forward & gliding back into loop start
        let bottleZ = 0.2;
        let bottleX = 0;
        const bottleY = Math.sin(now * 0.0022) * 0.04;
        let rotY = -0.08;
        let rotX = 0.06;
        let rotZ = 0;

        let capAY = 0;
        let capBY = 0;
        let nozzleAY = 0.38;
        let nozzleBY = 0.38;

        let nextLabel: "COMING" | "SPRAYING" | "GOING" | "RETURNING" = "COMING";

        if (t < 1.2) {
          nextLabel = "COMING";
          const p = THREE.MathUtils.smoothstep(t, 0, 1.2);
          bottleZ = THREE.MathUtils.lerp(-2.4, 0.15, p);
          bottleX = THREE.MathUtils.lerp(-0.45, 0, p);
          rotY = THREE.MathUtils.lerp(-1.1, -0.08, p);
          rotX = THREE.MathUtils.lerp(0.02, 0.06, p);
        } else if (t < 3.1) {
          nextLabel = "SPRAYING";
          bottleZ = 0.15;
          bottleX = 0;
          rotY = -0.08;
          rotX = 0.06;

          if (t < 1.6) {
            const p = THREE.MathUtils.smoothstep(t, 1.2, 1.6);
            capAY = p * 1.42;
            capBY = p * 1.42;
          } else if (t < 2.7) {
            capAY = 1.42;
            capBY = 1.42;
            nozzleAY = t < 2.5 ? 0.31 : 0.38;
            nozzleBY = t < 2.5 ? 0.31 : 0.38;

            if (activeRun && t >= 1.62 && t < 2.48) {
              spawnAccA += dt * 105;
              const nA = Math.floor(spawnAccA);
              if (nA > 0) {
                spawnAccA -= nA;
                emitAxialPlume(currentRig.nozzleAOrifice, nA, currentProd.sideA.mistTintHex);
              }
              spawnAccB += dt * 105;
              const nB = Math.floor(spawnAccB);
              if (nB > 0) {
                spawnAccB -= nB;
                emitAxialPlume(currentRig.nozzleBOrifice, nB, currentProd.sideB.mistTintHex);
              }
            }
          } else {
            const p = 1 - THREE.MathUtils.smoothstep(t, 2.7, 3.1);
            capAY = p * 1.42;
            capBY = p * 1.42;
          }
        } else if (t < 4.35) {
          nextLabel = "GOING";
          const p = THREE.MathUtils.smoothstep(t, 3.1, 4.35);
          bottleZ = THREE.MathUtils.lerp(0.15, -2.2, p);
          bottleX = THREE.MathUtils.lerp(0, 0.42, p);
          rotY = THREE.MathUtils.lerp(-0.08, Math.PI * 1.6, p);
          rotZ = Math.sin(p * Math.PI) * 0.25;
        } else {
          nextLabel = "RETURNING";
          const p = THREE.MathUtils.smoothstep(t, 4.35, 5.6);
          bottleZ = THREE.MathUtils.lerp(-2.2, -2.4, p);
          bottleX = THREE.MathUtils.lerp(0.42, -0.45, p);
          rotY = THREE.MathUtils.lerp(Math.PI * 1.6, Math.PI * 2 - 1.1, p);
        }

        if (s.phaseLabel !== nextLabel) {
          s.phaseLabel = nextLabel;
          setPhaseLabel(nextLabel);
        }

        currentRig.root.position.set(bottleX, bottleY, bottleZ);
        currentRig.bottlePivot.rotation.set(rotX, rotY, rotZ);

        currentRig.sideACapGroup.position.set(0, capAY, 0);
        currentRig.sideANozzleGroup.position.y = nozzleAY;

        currentRig.sideBCapGroup.position.set(0, capBY, 0);
        currentRig.sideBNozzleGroup.position.y = nozzleBY;

        stepParticles(dt);
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    handleResize();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      rig.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      mistTex.dispose();
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, [heroMode]);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (ctx.rig) {
      ctx.scene.remove(ctx.rig.root);
      ctx.rig.dispose();
    }
    const nextRig = buildTwoGoBottle(
      activeProduct,
      Math.min(4, ctx.renderer.capabilities.getMaxAnisotropy())
    );
    ctx.scene.add(nextRig.root);
    ctx.rig = nextRig;
    ctx.product = activeProduct;
  }, [activeProduct]);

  return (
    <div
      ref={stageRef}
      className="relative h-full min-h-[460px] md:min-h-[560px] w-full overflow-hidden bg-[#FF6B1A]"
    >
      {/* Photographic Desert Sunset Dunes + Glowing Sun + Pink Hibiscus Backdrop */}
      <img
        src="/src/assets/images/hero_sunset_dunes_stage_1797356914959.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#FF6B1A]/45 to-transparent"
      />

      {/* Live WebGL Boomerang Mount */}
      <div
        ref={mountRef}
        onDoubleClick={() => {
          setPaused(false);
          stateRef.current.paused = false;
          stateRef.current.loopTime = 1.25;
        }}
        className={`absolute inset-0 z-10 h-full w-full cursor-pointer ${
          heroMode === "film" ? "hidden" : "block"
        }`}
      />

      {/* Campaign Film Mode (Full-Bleed Hero Stage Video) */}
      {heroMode === "film" && (
        <div className="absolute inset-0 z-10 overflow-hidden bg-[radial-gradient(circle_at_50%_45%,#FF9442_0%,#C0329E_46%,#240938_100%)]">
          <video
            src="/assets/aistudio/gemini_generated_video_4c6b4e1b_bf90fbe7.mp4"
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="h-full w-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111111]/45 via-transparent to-transparent"
          />
        </div>
      )}

      {webglError && heroMode === "boomerang" && (
        <div className="absolute inset-0 z-10">
          <Canvas2DBottle3D
            product={activeProduct}
            activeSide="A"
            autoRotate={!paused && inView}
            sprayCommand={fallbackSpray}
            resetCommandId={0}
            flipCommandId={0}
            onSequenceProgress={(state) => {
              if (state === "spraying") setPhaseLabel("SPRAYING");
              else if (state === "lifting_cap" || state === "pressing_nozzle") setPhaseLabel("GOING");
              else if (state === "returning_cap" || state === "releasing_nozzle") setPhaseLabel("RETURNING");
              else setPhaseLabel("COMING");
            }}
            onDoubleClickSpray={() => {
              setFallbackSpray((prev) => ({ id: (prev?.id ?? 0) + 1, target: "BOTH" }));
            }}
          />
        </div>
      )}

      {/* Top-Left Live Boomerang Readout + Mode Switcher */}
      <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
        <span className="pointer-events-none border-2 border-[#111111] bg-[#FFFDF5] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#111111]">
          {heroMode === "film"
            ? "THE WILD CARD · CAMPAIGN FILM"
            : `${activeProduct.name} · ${phaseLabel}`}
        </span>
        <button
          type="button"
          onClick={() => setHeroMode((m) => (m === "boomerang" ? "film" : "boomerang"))}
          className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#7026F5] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#FFFDF5] shadow-[3px_3px_0px_#111111] hover:bg-[#D7FF43] hover:text-[#111111] cursor-pointer whitespace-nowrap"
        >
          {heroMode === "boomerang" ? (
            <>
              <Film className="h-3 w-3" />
              <span>CAMPAIGN FILM</span>
            </>
          ) : (
            <>
              <Sparkles className="h-3 w-3" />
              <span>LIVE 3D LOOP</span>
            </>
          )}
        </button>
        {onReplayOpening && (
          <button
            type="button"
            onClick={onReplayOpening}
            className="inline-flex items-center gap-1 border-2 border-[#111111] bg-[#D7FF43] px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#FFFDF5] cursor-pointer whitespace-nowrap"
          >
            <span>REPLAY INTRO</span>
          </button>
        )}
      </div>

      {/* Top-right Lime Sticker */}
      <button
        type="button"
        onClick={() => onNavigate({ page: "studio", slug: activeProduct.slug })}
        className="absolute right-4 top-4 z-20 flex h-24 w-24 sm:h-28 sm:w-28 rotate-6 flex-col items-center justify-center rounded-full border-[2.5px] border-[#111111] bg-[#D7FF43] p-2.5 text-center shadow-[4px_4px_0px_#111111] cursor-pointer hover:scale-105 transition-transform"
      >
        <span className="font-display text-[10px] sm:text-[11px] leading-tight text-[#111111]">
          ONE BOTTLE. DOUBLE THE POSSIBILITIES.
        </span>
      </button>

      {/* Bottom Interactive Capsule Switcher (Vibrant Colorful Dock — No Black!) */}
      <div className="absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 border-2 border-[#111111] bg-[#FFFDF5] p-1 shadow-[3px_3px_0px_#7026F5]">
          {FEATURED_HERO_IDS.map((id) => {
            const prod = PRODUCTS.find((p) => p.id === id);
            if (!prod) return null;
            const active = prod.id === activeProduct.id && heroMode === "boomerang";
            return (
              <button
                key={prod.id}
                type="button"
                onClick={() => {
                  setHeroMode("boomerang");
                  setSelectedId(prod.id);
                }}
                className={`px-2.5 py-1 font-mono text-[10px] font-bold uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? "bg-[#D7FF43] text-[#111111] border border-[#111111]"
                    : "bg-transparent text-[#111111] hover:bg-[#F6CADB]"
                }`}
              >
                {prod.name.replace("THE ", "")}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play boomerang motion" : "Pause boomerang motion"}
            className="flex items-center gap-1 border-l-2 border-[#111111]/25 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#7026F5] hover:text-[#F72585] cursor-pointer whitespace-nowrap"
          >
            {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{paused || !inView ? "PLAY" : "LOOP"}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ page: "product", slug: activeProduct.slug })}
          className="border-2 border-[#111111] bg-[#D7FF43] px-3 py-1.5 font-mono text-[11px] font-bold uppercase text-[#111111] shadow-[3px_3px_0px_#111111] hover:bg-[#A8E8ED] cursor-pointer whitespace-nowrap"
        >
          {activeProduct.sideA.name} + {activeProduct.sideB.name} →
        </button>
      </div>
    </div>
  );
}
