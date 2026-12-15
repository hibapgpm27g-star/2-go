import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { ArrowDown } from "lucide-react";
import { PRODUCTS } from "../data/products";
import { buildTwoGoBottle } from "../three/buildTwoGoBottle";
import { BrandMark } from "./BrandMark";

interface OpeningShowcaseOverlayProps {
  onComplete: () => void;
}

interface IntroParticle {
  active: boolean;
  age: number;
  life: number;
  swirlSign: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
}

const INTRO_DURATION = 3.5;
const MAX_PARTICLES = 280;

const _origin = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _right = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _white = new THREE.Color(1, 1, 1);

function createLuminousVaporTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  const lobes = [
    { x: 64, y: 64, r: 58, a: 0.55 },
    { x: 46, y: 54, r: 36, a: 0.36 },
    { x: 82, y: 60, r: 34, a: 0.34 },
    { x: 62, y: 80, r: 32, a: 0.3 },
  ];
  for (const l of lobes) {
    const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
    g.addColorStop(0, `rgba(255, 255, 255, ${l.a})`);
    g.addColorStop(0.45, `rgba(255, 255, 255, ${l.a * 0.45})`);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function OpeningShowcaseOverlay({ onComplete }: OpeningShowcaseOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exiting, setExiting] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const doneRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const triggerExit = () => {
    if (doneRef.current) return;
    doneRef.current = true;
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

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement("canvas").getContext("webgl2");
        if (!probe) return true;
        const ext = probe.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension("WEBGL_lose_context")?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const fallbackTimer = window.setTimeout(triggerExit, 800);
      return () => window.clearTimeout(fallbackTimer);
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      40
    );
    camera.position.set(0, 0.15, 7.6);
    camera.lookAt(0, 0, 0);

    const sunKey = new THREE.DirectionalLight(0xfff1d6, 1.68);
    sunKey.position.set(4.2, 5.0, 3.8);
    scene.add(sunKey);

    const pinkRim = new THREE.DirectionalLight(0xf72585, 1.45);
    pinkRim.position.set(-4.5, 1.8, -2.5);
    scene.add(pinkRim);

    const hemi = new THREE.HemisphereLight(0xfff5e4, 0xff8a3d, 0.72);
    scene.add(hemi);

    const vaporTex = createLuminousVaporTexture();
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const colors = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) positions[i * 3 + 1] = -999;

    const vaporGeo = new THREE.BufferGeometry();
    vaporGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    vaporGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // AdditiveBlending ensures bright luminous mist puffs with zero dark/brown edges
    const vaporMat = new THREE.PointsMaterial({
      size: 0.92,
      map: vaporTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const vaporPoints = new THREE.Points(vaporGeo, vaporMat);
    vaporPoints.frustumCulled = false;
    scene.add(vaporPoints);

    const particles: IntroParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      age: 0,
      life: 1.2,
      swirlSign: 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      color: new THREE.Color(1, 1, 1),
    }));

    const featured = PRODUCTS.find((p) => p.id === "wild-card") ?? PRODUCTS[0]; // THE WILD CARD
    const rig = buildTwoGoBottle(
      featured,
      Math.min(4, renderer.capabilities.getMaxAnisotropy())
    );
    scene.add(rig.root);

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let spawnAccA = 0;
    let spawnAccB = 0;
    const tintColor = new THREE.Color();

    const emitMist = (orifice: THREE.Object3D, count: number, hex: string) => {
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
          p.life = 1.0 + Math.random() * 0.55;
          p.swirlSign = spawned % 2 === 0 ? 1 : -1;
          const a = Math.random() * Math.PI * 2;
          const spread = 0.28 + Math.random() * 0.52;
          const speed = 2.6 + Math.random() * 1.3;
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
      const posAttr = vaporGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = vaporGeo.getAttribute("color") as THREE.BufferAttribute;
      const drag = Math.exp(-2.1 * dt);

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
        if (k > 0.12) {
          const rLen = Math.hypot(p.pos.x, p.pos.z) || 0.001;
          const curl = (1 - k) * 2.0 * dt;
          p.vel.x += ((p.pos.x / rLen) * 1.45 + (-p.pos.z / rLen) * 0.95 * p.swirlSign) * curl;
          p.vel.z += ((p.pos.z / rLen) * 1.45 + (p.pos.x / rLen) * 0.95 * p.swirlSign) * curl;
        }
        p.pos.addScaledVector(p.vel, dt);
        const alpha = k < 0.14 ? k / 0.14 : Math.pow(1 - k, 1.15);
        posAttr.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
        colAttr.setXYZ(i, p.color.r * alpha, p.color.g * alpha, p.color.b * alpha);
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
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
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      elapsed += dt;
      const pct = Math.min(100, Math.round((elapsed / INTRO_DURATION) * 100));
      setProgressPct(pct);

      // Opening sequence:
      // 0.0 -> 1.05s: Capsule rotates 360 deg while coming toward viewer
      // 1.05 -> 2.65s: Caps lift straight off axially, both ends spray luminous mist while slowly turning
      // 2.65 -> 3.50s: Caps seal shut and bottle glides away, transitioning straight into the website
      let bottleZ = 0.7;
      let rotY = -0.2;
      let rotX = 0.08;
      let capAY = 0;
      let capBY = 0;
      let nozzleAY = 0.38;
      let nozzleBY = 0.38;

      if (elapsed < 1.05) {
        const p = THREE.MathUtils.smoothstep(elapsed, 0, 1.05);
        bottleZ = THREE.MathUtils.lerp(-2.8, 0.75, p);
        rotY = THREE.MathUtils.lerp(-Math.PI * 2.1, -0.25, p);
        rotX = THREE.MathUtils.lerp(0.02, 0.1, p);
      } else if (elapsed < 2.65) {
        bottleZ = 0.75;
        rotY = -0.25 + (elapsed - 1.05) * 0.45;
        rotX = 0.1;

        if (elapsed < 1.42) {
          const p = THREE.MathUtils.smoothstep(elapsed, 1.05, 1.42);
          capAY = p * 1.45;
          capBY = p * 1.45;
        } else if (elapsed < 2.32) {
          capAY = 1.45;
          capBY = 1.45;
          nozzleAY = elapsed < 2.15 ? 0.31 : 0.38;
          nozzleBY = elapsed < 2.15 ? 0.31 : 0.38;

          if (elapsed < 2.18) {
            spawnAccA += dt * 130;
            const nA = Math.floor(spawnAccA);
            if (nA > 0) {
              spawnAccA -= nA;
              emitMist(rig.nozzleAOrifice, nA, featured.sideA.mistTintHex);
            }
            spawnAccB += dt * 130;
            const nB = Math.floor(spawnAccB);
            if (nB > 0) {
              spawnAccB -= nB;
              emitMist(rig.nozzleBOrifice, nB, featured.sideB.mistTintHex);
            }
          }
        } else {
          const p = 1 - THREE.MathUtils.smoothstep(elapsed, 2.32, 2.65);
          capAY = p * 1.45;
          capBY = p * 1.45;
        }
      } else {
        const p = THREE.MathUtils.smoothstep(elapsed, 2.65, INTRO_DURATION);
        bottleZ = THREE.MathUtils.lerp(0.75, -3.4, p);
        rotY = 0.47 + p * Math.PI * 1.4;
      }

      rig.root.position.set(0, Math.sin(now * 0.0025) * 0.04, bottleZ);
      rig.bottlePivot.rotation.set(rotX, rotY, 0);
      rig.sideACapGroup.position.set(0, capAY, 0);
      rig.sideBCapGroup.position.set(0, capBY, 0);
      rig.sideANozzleGroup.position.y = nozzleAY;
      rig.sideBNozzleGroup.position.y = nozzleBY;

      stepParticles(dt);
      renderer.render(scene, camera);

      if (elapsed >= INTRO_DURATION && !doneRef.current) {
        triggerExit();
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
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      rig.dispose();
      vaporGeo.dispose();
      vaporMat.dispose();
      vaporTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 overflow-hidden bg-[#FF6B1A] transition-all duration-500 ease-out ${
        exiting ? "-translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
      }`}
      aria-label="2/GO Interactive Opening Showcase"
    >
      {/* Photographic Sunset Dunes + Sun + Hibiscus Stage */}
      <img
        src="/src/assets/images/hero_sunset_dunes_stage_1797356914959.jpg"
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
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

      {/* Fullscreen 3D Rotate & Spray Canvas */}
      <div ref={mountRef} className="absolute inset-0 z-10 h-full w-full" />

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
