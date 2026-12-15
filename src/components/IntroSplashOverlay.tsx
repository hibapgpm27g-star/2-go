import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PRODUCTS } from "../data/products";
import { buildTwoGoBottle } from "../three/buildTwoGoBottle";
import { BrandMark } from "./BrandMark";

interface IntroSplashOverlayProps {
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

const MAX_PARTICLES = 180;
const INTRO_DURATION = 2.85; // seconds before curtain glides away

const _origin = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _right = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _white = new THREE.Color(1, 1, 1);
const _tint = new THREE.Color();

function createVaporSprite(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  const blobs = [
    { x: 64, y: 64, r: 58, a: 0.48 },
    { x: 48, y: 56, r: 36, a: 0.34 },
    { x: 78, y: 60, r: 34, a: 0.32 },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
    g.addColorStop(0, `rgba(255, 255, 255, ${b.a})`);
    g.addColorStop(0.5, `rgba(255, 255, 255, ${b.a * 0.5})`);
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

export function IntroSplashOverlay({ onComplete }: IntroSplashOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [exiting, setExiting] = useState(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      onCompleteRef.current();
    }
  }, []);

  const handleExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 680);
  };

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
      handleExit();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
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

    const sunKey = new THREE.DirectionalLight(0xfff4dc, 2.5);
    sunKey.position.set(3.5, 5.5, 4.5);
    scene.add(sunKey);

    const pinkRim = new THREE.DirectionalLight(0xf72585, 1.9);
    pinkRim.position.set(-4.5, 2.2, -3.5);
    scene.add(pinkRim);

    const hemi = new THREE.HemisphereLight(0xfff5e4, 0xff9a52, 1.25);
    scene.add(hemi);

    const mistTex = createVaporSprite();
    const positions = new Float32Array(MAX_PARTICLES * 3);
    const colors = new Float32Array(MAX_PARTICLES * 3);
    for (let i = 0; i < MAX_PARTICLES; i++) positions[i * 3 + 1] = -999;

    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    mistGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const mistMat = new THREE.PointsMaterial({
      size: 0.85,
      map: mistTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.NormalBlending,
      sizeAttenuation: true,
    });
    const mistPoints = new THREE.Points(mistGeo, mistMat);
    mistPoints.frustumCulled = false;
    scene.add(mistPoints);

    const particles: IntroParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      age: 0,
      life: 1.1,
      swirlSign: 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      color: new THREE.Color(1, 1, 1),
    }));

    const featured = PRODUCTS[0]; // The Escape signature capsule
    const rig = buildTwoGoBottle(featured, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    scene.add(rig.root);

    let disposed = false;
    let frameId = 0;
    let elapsed = 0;
    let lastTime = performance.now();
    let spawnAccA = 0;
    let spawnAccB = 0;
    let exitTriggered = false;

    const emitMist = (orifice: THREE.Object3D, count: number, hex: string) => {
      orifice.updateMatrixWorld(true);
      orifice.getWorldPosition(_origin);
      orifice.getWorldQuaternion(_quat);
      _axis.set(0, 1, 0).applyQuaternion(_quat).normalize();
      _right.set(1, 0, 0).applyQuaternion(_quat).normalize();
      _fwd.set(0, 0, 1).applyQuaternion(_quat).normalize();
      _tint.set(hex);

      let spawned = 0;
      for (let i = 0; i < MAX_PARTICLES && spawned < count; i++) {
        const p = particles[i];
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.0 + Math.random() * 0.55;
          p.swirlSign = spawned % 2 === 0 ? 1 : -1;
          const a = Math.random() * Math.PI * 2;
          const spread = 0.3 + Math.random() * 0.5;
          const speed = 2.6 + Math.random() * 1.4;
          p.pos.copy(_origin).addScaledVector(_axis, 0.04);
          p.vel
            .copy(_axis)
            .multiplyScalar(speed)
            .addScaledVector(_right, Math.cos(a) * spread)
            .addScaledVector(_fwd, Math.sin(a) * spread);
          p.color.copy(_tint).lerp(_white, 0.6);
          spawned++;
        }
      }
    };

    const stepParticles = (dt: number) => {
      const posAttr = mistGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = mistGeo.getAttribute("color") as THREE.BufferAttribute;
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
        if (k > 0.14) {
          const rLen = Math.hypot(p.pos.x, p.pos.z) || 0.001;
          const curl = (1 - k) * 1.9 * dt;
          p.vel.x += ((p.pos.x / rLen) * 1.4 + (-p.pos.z / rLen) * 0.85 * p.swirlSign) * curl;
          p.vel.z += ((p.pos.z / rLen) * 1.4 + (p.pos.x / rLen) * 0.85 * p.swirlSign) * curl;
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
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 50);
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

      // 0.0 -> 0.9s: Swoosh in rotating gracefully
      // 0.9 -> 2.1s: Caps lift axially, both ends spray luminous mist while rotating
      // 2.1 -> 2.85s: Caps close, bottle glides away & curtain reveals storefront
      let bottleZ = 0.6;
      let rotY = 0;
      let rotX = 0.08;
      let capY = 0;
      let nozzleY = 0.38;

      if (elapsed < 0.9) {
        const p = THREE.MathUtils.smoothstep(elapsed, 0, 0.9);
        bottleZ = THREE.MathUtils.lerp(-3.4, 0.85, p);
        rotY = THREE.MathUtils.lerp(-Math.PI * 1.5, -0.2, p);
        rotX = THREE.MathUtils.lerp(0.25, 0.08, p);
      } else if (elapsed < 2.15) {
        const p = THREE.MathUtils.smoothstep(elapsed, 0.9, 1.3);
        const closeP = elapsed > 1.85 ? 1 - THREE.MathUtils.smoothstep(elapsed, 1.85, 2.15) : 1;
        capY = (elapsed < 1.3 ? p : closeP) * 1.38;
        bottleZ = 0.85;
        rotY = -0.2 + (elapsed - 0.9) * 1.85;

        if (elapsed >= 1.25 && elapsed < 1.9) {
          nozzleY = 0.31;
          spawnAccA += dt * 110;
          const nA = Math.floor(spawnAccA);
          if (nA > 0) {
            spawnAccA -= nA;
            emitMist(rig.nozzleAOrifice, nA, featured.sideA.mistTintHex);
          }
          spawnAccB += dt * 110;
          const nB = Math.floor(spawnAccB);
          if (nB > 0) {
            spawnAccB -= nB;
            emitMist(rig.nozzleBOrifice, nB, featured.sideB.mistTintHex);
          }
        }
      } else {
        const p = THREE.MathUtils.smoothstep(elapsed, 2.15, INTRO_DURATION);
        bottleZ = THREE.MathUtils.lerp(0.85, 4.8, p);
        rotY = 2.1 + p * Math.PI * 1.4;
      }

      rig.root.position.set(0, Math.sin(now * 0.0025) * 0.04, bottleZ);
      rig.bottlePivot.rotation.set(rotX, rotY, 0);
      rig.sideACapGroup.position.set(0, capY, 0);
      rig.sideBCapGroup.position.set(0, capY, 0);
      rig.sideANozzleGroup.position.y = nozzleY;
      rig.sideBNozzleGroup.position.y = nozzleY;

      stepParticles(dt);
      renderer.render(scene, camera);

      if (elapsed >= INTRO_DURATION && !exitTriggered) {
        exitTriggered = true;
        handleExit();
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
      mistGeo.dispose();
      mistMat.dispose();
      mistTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[linear-gradient(175deg,#F72585_0%,#FF5436_52%,#FF8A1E_100%)] transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? "-translate-y-full pointer-events-none" : "translate-y-0"
      }`}
      aria-label="2/GO Interactive Launch Intro"
    >
      {/* Glowing Sunset Orb */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-[46%] h-80 w-80 sm:h-[440px] sm:w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#FFF4A3_0%,#FFE100_48%,rgba(255,140,0,0)_76%)] opacity-95"
      />

      {/* Sculptural Sunset Sand Dunes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-40 sm:h-52 w-full"
      >
        <path d="M0 115 Q300 40 620 110 T1200 85 L1200 260 L0 260 Z" fill="#E85A00" />
        <path d="M0 165 Q360 95 760 160 T1200 135 L1200 260 L0 260 Z" fill="#FF7B1A" />
        <path d="M0 205 Q430 155 860 205 T1200 188 L1200 260 L0 260 Z" fill="#D94B00" />
      </svg>

      {/* Top Bar Inside Intro */}
      <div className="relative z-20 flex items-center justify-between px-6 py-5 sm:px-10">
        <div className="border-2 border-[#111111] bg-[#D7FF43] px-3.5 py-1.5 shadow-[4px_4px_0px_#111111]">
          <span className="text-2xl sm:text-3xl">
            <BrandMark variant="header" />
          </span>
        </div>

        <button
          type="button"
          onClick={handleExit}
          className="twogo-btn bg-[#FFFDF5] px-4 py-2 font-mono text-xs font-bold uppercase text-[#111111] cursor-pointer hover:bg-[#D7FF43] whitespace-nowrap"
        >
          SKIP INTRO →
        </button>
      </div>

      {/* Fullscreen WebGL Capsule Stage */}
      <div ref={mountRef} className="absolute inset-0 z-10 h-full w-full" />

      {/* Bottom Statement */}
      <div className="relative z-20 flex flex-col items-center justify-center pb-8 text-center px-4">
        <div className="border-2 border-[#111111] bg-[#FFFDF5] px-5 py-2 shadow-[4px_4px_0px_#111111]">
          <p className="font-display text-sm sm:text-lg tracking-wide text-[#111111]">
            TWO SCENTS. ZERO LIMITS.
          </p>
        </div>
      </div>
    </div>
  );
}
