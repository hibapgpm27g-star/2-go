import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RotateCw, RotateCcw, Sparkles, Play } from "lucide-react";
import { Product } from "../types";
import { buildTwoGoBottle, TwoGoBottleRig } from "../three/buildTwoGoBottle";
import { detectSoftwareGlFromRenderer } from "../utils/webglDetect";
import { Canvas2DBottle3D } from "./Canvas2DBottle3D";

export type SpraySequenceState =
  | "idle"
  | "orienting"
  | "lifting_cap"
  | "pressing_nozzle"
  | "spraying"
  | "releasing_nozzle"
  | "returning_cap";

export type SprayTarget = "A" | "B" | "BOTH";

interface Bottle3DViewerProps {
  product: Product;
  activeSide: "A" | "B";
  onSideChange?: (side: "A" | "B") => void;
  heightClass?: string;
  compact?: boolean;
}

interface VaporParticle {
  active: boolean;
  age: number;
  life: number;
  dirSign: number; // +1 for upward Side A curl, -1 for downward Side B curl
  swirlSign: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  axisDir: THREE.Vector3;
  color: THREE.Color;
}

interface AmbientMote {
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  radius: number;
  color: THREE.Color;
}

const MAX_VAPOR = 360;
const AMBIENT_MOTES = 90;

// Pre-allocated scratch math objects (zero allocations inside tick)
const _origin = new THREE.Vector3();
const _axis = new THREE.Vector3();
const _right = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _zeroVec = new THREE.Vector3(0, 0, 0);
const _whiteColor = new THREE.Color(1, 1, 1);
const _tmpColor = new THREE.Color();

function createVaporCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 128, 128);
  // Layered soft organic puffs for silky vapor trails rather than harsh dots
  const blobs = [
    { x: 64, y: 64, r: 58, a: 0.55 },
    { x: 48, y: 56, r: 36, a: 0.36 },
    { x: 80, y: 60, r: 34, a: 0.34 },
    { x: 62, y: 78, r: 32, a: 0.3 },
  ];
  for (const b of blobs) {
    const grad = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${b.a})`);
    grad.addColorStop(0.45, `rgba(255, 255, 255, ${b.a * 0.48})`);
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBokehTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  grad.addColorStop(0.35, "rgba(255, 255, 255, 0.45)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PHASE_LABELS: Record<SpraySequenceState, string> = {
  idle: "Drag to rotate 360° · Double-click bottle to spray",
  orienting: "Centering dual-ended capsule...",
  lifting_cap: "Sliding caps open axially...",
  pressing_nozzle: "Actuating stepped atomizers...",
  spraying: "Releasing dual swirling fragrance mist...",
  releasing_nozzle: "Releasing atomizers...",
  returning_cap: "Sealing capsule caps...",
};

export function Bottle3DViewer({
  product,
  activeSide,
  onSideChange,
  heightClass = "h-[480px] sm:h-[540px]",
  compact = false,
}: Bottle3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [sequenceState, setSequenceState] = useState<SpraySequenceState>("idle");
  const [sprayingTarget, setSprayingTarget] = useState<SprayTarget | null>(null);
  const [lastSprayedTarget, setLastSprayedTarget] = useState<SprayTarget>("BOTH");
  const [autoRotate, setAutoRotate] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [viewerBootKey, setViewerBootKey] = useState(0);
  const [sprayCommand, setSprayCommand] = useState<{ id: number; target: SprayTarget } | null>(null);
  const [resetCommandId, setResetCommandId] = useState(0);
  const [flipCommandId, setFlipCommandId] = useState(0);
  const autoRetryCountRef = useRef(0);

  const ctrlRef = useRef({
    activeSide,
    autoRotate: false,
    sequenceTarget: null as SprayTarget | null,
    seqElapsed: 0,
    seqActive: false,
    phase: "idle" as SpraySequenceState,
    targetBottleRotX: 0.08,
    targetBottleRotY: -0.22,
    targetBottleRotZ: 0,
  });

  const sceneRef = useRef<{
    scene: THREE.Scene;
    rig: TwoGoBottleRig | null;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    rimLightA: THREE.DirectionalLight;
    rimLightB: THREE.DirectionalLight;
    product: Product;
    recolorAmbient: (prod: Product) => void;
  } | null>(null);

  useEffect(() => {
    ctrlRef.current.activeSide = activeSide;
    if (!ctrlRef.current.seqActive) {
      ctrlRef.current.targetBottleRotZ = activeSide === "B" ? Math.PI : 0;
      ctrlRef.current.targetBottleRotX = 0.08;
      ctrlRef.current.targetBottleRotY = -0.22;
    }
  }, [activeSide]);

  const latestProductRef = useRef(product);
  latestProductRef.current = product;

  useEffect(() => {
    ctrlRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  // Initialize WebGL scene — zero dark podiums or black meshes anywhere in 360° orbit
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setWebglError(false);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "default",
      });
    } catch {
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: false,
          alpha: true,
        });
      } catch {
        setWebglError(true);
        return;
      }
    }

    const isSoftwareGl = detectSoftwareGlFromRenderer(renderer);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 600, container.clientHeight || 520);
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
      // Proceed cleanly with directional + hemisphere studio lighting
    }

    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 600) / (container.clientHeight || 520),
      0.1,
      50
    );
    camera.position.set(0.3, 0.35, 8.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 4.8;
    controls.maxDistance = 13.0;
    controls.target.set(0, 0, 0);

    // Bright Luminous 3-Point Studio Lighting (zero dark shadows)
    const keyLight = new THREE.DirectionalLight(0xfff6e5, 1.75);
    keyLight.position.set(4.2, 5.5, 4.2);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xf6cadb, 0.8);
    scene.add(hemiLight);

    const currentProd = latestProductRef.current;

    const rimLightA = new THREE.DirectionalLight(new THREE.Color(currentProd.sideA.colorHex), 1.85);
    rimLightA.position.set(-4.5, 3.5, -3.2);
    scene.add(rimLightA);

    const rimLightB = new THREE.DirectionalLight(new THREE.Color(currentProd.sideB.colorHex), 1.65);
    rimLightB.position.set(4.5, -3.0, -3.2);
    scene.add(rimLightB);

    // 1. Floating Ambient Luminous Bokeh Particles (video atmosphere)
    const bokehTex = createBokehTexture();
    const ambientPos = new Float32Array(AMBIENT_MOTES * 3);
    const ambientCol = new Float32Array(AMBIENT_MOTES * 3);
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute("position", new THREE.BufferAttribute(ambientPos, 3));
    ambientGeo.setAttribute("color", new THREE.BufferAttribute(ambientCol, 3));

    const ambientMat = new THREE.PointsMaterial({
      size: 0.14,
      map: bokehTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const ambientPoints = new THREE.Points(ambientGeo, ambientMat);
    ambientPoints.frustumCulled = false;
    scene.add(ambientPoints);

    const motes: AmbientMote[] = Array.from({ length: AMBIENT_MOTES }, (_, idx) => ({
      baseX: (Math.random() - 0.5) * 6.8,
      baseY: (Math.random() - 0.5) * 5.2,
      baseZ: -2.2 + Math.random() * 3.6,
      phase: Math.random() * Math.PI * 2,
      speed: 0.35 + Math.random() * 0.55,
      radius: 0.18 + Math.random() * 0.25,
      color: new THREE.Color(
        idx % 3 === 0 ? "#FFFDF5" : idx % 3 === 1 ? product.sideA.colorHex : product.sideB.colorHex
      ),
    }));

    const recolorAmbient = (prod: Product) => {
      const colAttr = ambientGeo.getAttribute("color") as THREE.BufferAttribute;
      for (let i = 0; i < AMBIENT_MOTES; i++) {
        motes[i].color.set(
          i % 3 === 0 ? "#FFFDF5" : i % 3 === 1 ? prod.sideA.colorHex : prod.sideB.colorHex
        );
        colAttr.setXYZ(i, motes[i].color.r, motes[i].color.g, motes[i].color.b);
      }
      colAttr.needsUpdate = true;
    };
    recolorAmbient(currentProd);

    // 2. Lush Swirling Vapor Plume Particle System
    const vaporTex = createVaporCloudTexture();
    const positions = new Float32Array(MAX_VAPOR * 3);
    const colors = new Float32Array(MAX_VAPOR * 3);
    for (let i = 0; i < MAX_VAPOR; i++) positions[i * 3 + 1] = -999;

    const vaporGeo = new THREE.BufferGeometry();
    vaporGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    vaporGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const vaporMat = new THREE.PointsMaterial({
      size: 0.92,
      map: vaporTex,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    const vaporPoints = new THREE.Points(vaporGeo, vaporMat);
    vaporPoints.frustumCulled = false;
    scene.add(vaporPoints);

    const vaporParticles: VaporParticle[] = Array.from({ length: MAX_VAPOR }, () => ({
      active: false,
      age: 0,
      life: 1.4,
      dirSign: 1,
      swirlSign: 1,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      axisDir: new THREE.Vector3(0, 1, 0),
      color: new THREE.Color("#FFFFFF"),
    }));

    const rig = buildTwoGoBottle(currentProd, Math.min(4, renderer.capabilities.getMaxAnisotropy()));
    scene.add(rig.root);

    sceneRef.current = {
      scene,
      rig,
      renderer,
      camera,
      controls,
      rimLightA,
      rimLightB,
      product: currentProd,
      recolorAmbient,
    };

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let spawnAccA = 0;
    let spawnAccB = 0;

    let contextRecoveryTimer: number | null = null;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      if (disposed) return;
      if (autoRetryCountRef.current < 3) {
        autoRetryCountRef.current += 1;
        contextRecoveryTimer = window.setTimeout(() => {
          if (!disposed) {
            setViewerBootKey((k) => k + 1);
          }
        }, 240);
      } else {
        setWebglError(true);
      }
    };
    const handleContextRestored = () => {
      if (disposed) return;
      if (contextRecoveryTimer !== null) {
        window.clearTimeout(contextRecoveryTimer);
        contextRecoveryTimer = null;
      }
      setWebglError(false);
      autoRetryCountRef.current = 0;
    };
    renderer.domElement.addEventListener("webglcontextlost", handleContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", handleContextRestored);

    const spawnVaporPlume = (
      orifice: THREE.Object3D,
      count: number,
      tintHex: string,
      dirSign: number
    ) => {
      orifice.updateMatrixWorld(true);
      orifice.getWorldPosition(_origin);
      orifice.getWorldQuaternion(_quat);

      // Local +Y of orifice points straight along bottle end axis (+Y for Side A, -Y for Side B)
      _axis.set(0, 1, 0).applyQuaternion(_quat).normalize();
      _right.set(1, 0, 0).applyQuaternion(_quat).normalize();
      _fwd.set(0, 0, 1).applyQuaternion(_quat).normalize();
      _tmpColor.set(tintHex);

      let spawned = 0;
      for (let i = 0; i < MAX_VAPOR && spawned < count; i++) {
        const p = vaporParticles[i];
        if (!p.active) {
          p.active = true;
          p.age = 0;
          p.life = 1.25 + Math.random() * 0.85;
          p.dirSign = dirSign;
          p.swirlSign = spawned % 2 === 0 ? 1 : -1;
          p.axisDir.copy(_axis);

          const angle = Math.random() * Math.PI * 2;
          const radialSpread = 0.25 + Math.random() * 0.55;
          const axialSpeed = 2.6 + Math.random() * 1.4;

          p.pos.copy(_origin).addScaledVector(_axis, 0.04);
          p.vel
            .copy(_axis)
            .multiplyScalar(axialSpeed)
            .addScaledVector(_right, Math.cos(angle) * radialSpread)
            .addScaledVector(_fwd, Math.sin(angle) * radialSpread);

          // Rich pastel/luminous scent tint mixed softly with airy white
          p.color.copy(_tmpColor).lerp(_whiteColor, 0.5 + Math.random() * 0.38);
          spawned++;
        }
      }
    };

    const updateParticles = (dt: number, nowSec: number) => {
      const ambPos = ambientGeo.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < AMBIENT_MOTES; i++) {
        const m = motes[i];
        const t = nowSec * m.speed + m.phase;
        ambPos.setXYZ(
          i,
          m.baseX + Math.sin(t) * m.radius,
          m.baseY + Math.cos(t * 0.8) * m.radius * 1.15,
          m.baseZ + Math.sin(t * 0.6) * 0.2
        );
      }
      ambPos.needsUpdate = true;

      const posAttr = vaporGeo.getAttribute("position") as THREE.BufferAttribute;
      const colAttr = vaporGeo.getAttribute("color") as THREE.BufferAttribute;
      const drag = Math.exp(-2.1 * dt);

      for (let i = 0; i < MAX_VAPOR; i++) {
        const p = vaporParticles[i];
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

        const lifeT = p.age / p.life;
        // Symmetrical curling vortex flare matching the video:
        // Initial axial burst decelerates, then curls outward horizontally and swirls around Y
        p.vel.multiplyScalar(drag);
        if (lifeT > 0.12) {
          const rx = p.pos.x;
          const rz = p.pos.z;
          const rLen = Math.hypot(rx, rz) || 0.001;
          const curlStrength = (1 - lifeT) * 2.1 * dt;
          // Outward mushroom bloom + tangential swirl
          p.vel.x += ((rx / rLen) * 1.45 + (-rz / rLen) * 0.9 * p.swirlSign) * curlStrength;
          p.vel.z += ((rz / rLen) * 1.45 + (rx / rLen) * 0.9 * p.swirlSign) * curlStrength;
        }
        p.pos.addScaledVector(p.vel, dt);

        const alphaScale = lifeT < 0.16 ? lifeT / 0.16 : Math.pow(1 - lifeT, 1.15);
        posAttr.setXYZ(i, p.pos.x, p.pos.y, p.pos.z);
        colAttr.setXYZ(
          i,
          p.color.r * alphaScale,
          p.color.g * alphaScale,
          p.color.b * alphaScale
        );
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    };

    const setPhaseUI = (nextPhase: SpraySequenceState) => {
      if (ctrlRef.current.phase !== nextPhase) {
        ctrlRef.current.phase = nextPhase;
        setSequenceState(nextPhase);
      }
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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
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

      const c = ctrlRef.current;
      const currentRig = sceneRef.current?.rig;
      const currentProd = sceneRef.current?.product ?? product;

      if (currentRig) {
        // Gentle floating capsule levitation
        currentRig.root.position.y = Math.sin(now * 0.0018) * 0.05;

        if (c.seqActive && c.sequenceTarget) {
          c.seqElapsed += dt;
          const t = c.seqElapsed;
          const target = c.sequenceTarget;
          const liftA = target === "A" || target === "BOTH";
          const liftB = target === "B" || target === "BOTH";

          // Upright balanced framing matching the campaign video
          c.targetBottleRotZ = target === "B" ? Math.PI : 0;
          c.targetBottleRotY = -0.22;
          c.targetBottleRotX = 0.08;

          // Timeline phases (3.65s silky cinema choreography):
          // 0.00 - 0.35: center capsule cleanly
          // 0.35 - 0.95: caps slide STRAIGHT off axially (+Y up for A, -Y down for B)
          // 0.95 - 1.15: stepped atomizers depress
          // 1.05 - 2.65: lush dual or single swirling plumes emit axially & bloom outward
          // 2.65 - 2.95: atomizers release
          // 2.95 - 3.60: caps slide straight back down/up to seal shut
          let targetCapAY = 0;
          let targetCapBY = 0;
          let targetNozzleAY = 0.38;
          let targetNozzleBY = 0.38;

          if (t < 0.35) {
            setPhaseUI("orienting");
          } else if (t < 0.95) {
            setPhaseUI("lifting_cap");
            const p = THREE.MathUtils.smoothstep(t, 0.35, 0.95);
            if (liftA) targetCapAY = p * 1.48;
            if (liftB) targetCapBY = p * 1.48;
          } else if (t < 1.15) {
            setPhaseUI("pressing_nozzle");
            if (liftA) {
              targetCapAY = 1.48;
              targetNozzleAY = 0.31;
            }
            if (liftB) {
              targetCapBY = 1.48;
              targetNozzleBY = 0.31;
            }
          } else if (t < 2.75) {
            if (t < 2.45) {
              setPhaseUI("spraying");
              if (liftA) targetNozzleAY = 0.31;
              if (liftB) targetNozzleBY = 0.31;
            } else {
              setPhaseUI("releasing_nozzle");
            }
            if (liftA) targetCapAY = 1.48;
            if (liftB) targetCapBY = 1.48;

            if (t < 2.45) {
              if (liftA) {
                spawnAccA += dt * 115;
                const countA = Math.floor(spawnAccA);
                if (countA > 0) {
                  spawnAccA -= countA;
                  spawnVaporPlume(
                    currentRig.nozzleAOrifice,
                    countA,
                    currentProd.sideA.mistTintHex,
                    1
                  );
                }
              }
              if (liftB) {
                spawnAccB += dt * 115;
                const countB = Math.floor(spawnAccB);
                if (countB > 0) {
                  spawnAccB -= countB;
                  spawnVaporPlume(
                    currentRig.nozzleBOrifice,
                    countB,
                    currentProd.sideB.mistTintHex,
                    -1
                  );
                }
              }
            }
          } else if (t < 3.6) {
            setPhaseUI("returning_cap");
            const p = 1 - THREE.MathUtils.smoothstep(t, 2.85, 3.55);
            if (liftA) targetCapAY = p * 1.48;
            if (liftB) targetCapBY = p * 1.48;
          } else {
            c.seqActive = false;
            c.sequenceTarget = null;
            setSprayingTarget(null);
            setPhaseUI("idle");
          }

          // Pure axial slide (zero sideways tilt) matching video 00:01
          currentRig.sideACapGroup.position.x = THREE.MathUtils.damp(
            currentRig.sideACapGroup.position.x,
            0,
            12,
            dt
          );
          currentRig.sideACapGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideACapGroup.position.y,
            targetCapAY,
            10,
            dt
          );
          currentRig.sideACapGroup.position.z = THREE.MathUtils.damp(
            currentRig.sideACapGroup.position.z,
            0,
            12,
            dt
          );

          currentRig.sideBCapGroup.position.x = THREE.MathUtils.damp(
            currentRig.sideBCapGroup.position.x,
            0,
            12,
            dt
          );
          currentRig.sideBCapGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideBCapGroup.position.y,
            targetCapBY,
            10,
            dt
          );
          currentRig.sideBCapGroup.position.z = THREE.MathUtils.damp(
            currentRig.sideBCapGroup.position.z,
            0,
            12,
            dt
          );

          currentRig.sideANozzleGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideANozzleGroup.position.y,
            targetNozzleAY,
            18,
            dt
          );
          currentRig.sideBNozzleGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideBNozzleGroup.position.y,
            targetNozzleBY,
            18,
            dt
          );
        } else {
          currentRig.sideACapGroup.position.lerp(_zeroVec, 1 - Math.exp(-10 * dt));
          currentRig.sideBCapGroup.position.lerp(_zeroVec, 1 - Math.exp(-10 * dt));
          currentRig.sideANozzleGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideANozzleGroup.position.y,
            0.38,
            12,
            dt
          );
          currentRig.sideBNozzleGroup.position.y = THREE.MathUtils.damp(
            currentRig.sideBNozzleGroup.position.y,
            0.38,
            12,
            dt
          );

          if (c.autoRotate) {
            c.targetBottleRotY += dt * 0.85;
          }
        }

        currentRig.bottlePivot.rotation.x = THREE.MathUtils.damp(
          currentRig.bottlePivot.rotation.x,
          c.targetBottleRotX,
          6.5,
          dt
        );
        currentRig.bottlePivot.rotation.y = THREE.MathUtils.damp(
          currentRig.bottlePivot.rotation.y,
          c.targetBottleRotY,
          6.5,
          dt
        );
        currentRig.bottlePivot.rotation.z = THREE.MathUtils.damp(
          currentRig.bottlePivot.rotation.z,
          c.targetBottleRotZ,
          6.5,
          dt
        );
      }

      updateParticles(dt, now * 0.001);
      controls.update();
      renderer.render(scene, camera);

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
      const w = container.clientWidth || 600;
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

    const handleControlStart = () => {
      if (ctrlRef.current.autoRotate) {
        ctrlRef.current.autoRotate = false;
        setAutoRotate(false);
      }
    };
    controls.addEventListener("start", handleControlStart);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (contextRecoveryTimer !== null) {
        window.clearTimeout(contextRecoveryTimer);
      }
      window.removeEventListener("resize", handleResize);
      resizeObserver?.disconnect();
      controls.removeEventListener("start", handleControlStart);
      renderer.domElement.removeEventListener("webglcontextlost", handleContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", handleContextRestored);
      controls.dispose();
      rig.dispose();
      vaporGeo.dispose();
      vaporMat.dispose();
      vaporTex.dispose();
      ambientGeo.dispose();
      ambientMat.dispose();
      bokehTex.dispose();
      envTex?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, [viewerBootKey]);

  // Swap 3D bottle and luminous studio lighting cleanly when selected product changes
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;

    if (ctx.rig) {
      ctx.scene.remove(ctx.rig.root);
      ctx.rig.dispose();
    }
    const nextRig = buildTwoGoBottle(
      product,
      Math.min(4, ctx.renderer.capabilities.getMaxAnisotropy())
    );
    ctx.scene.add(nextRig.root);
    ctx.rig = nextRig;
    ctx.product = product;
    ctx.rimLightA.color.set(product.sideA.colorHex);
    ctx.rimLightB.color.set(product.sideB.colorHex);
    ctx.recolorAmbient(product);
  }, [product]);

  const triggerSpray = (target: SprayTarget) => {
    const c = ctrlRef.current;
    if (c.seqActive) return;

    if (target !== "BOTH" && onSideChange) {
      onSideChange(target);
    }
    setLastSprayedTarget(target);
    setSprayingTarget(target);
    c.autoRotate = false;
    setAutoRotate(false);

    if (webglError) {
      setSprayCommand((prev) => ({ id: (prev?.id ?? 0) + 1, target }));
      return;
    }

    c.sequenceTarget = target;
    c.seqElapsed = 0;
    c.seqActive = true;
    setSequenceState("orienting");

    if (sceneRef.current) {
      sceneRef.current.camera.position.set(0.3, 0.35, 8.1);
      sceneRef.current.controls.target.set(0, 0, 0);
      sceneRef.current.controls.update();
    }
  };

  const handleFlipEnd = () => {
    const c = ctrlRef.current;
    if (c.seqActive) return;
    const nextSide = activeSide === "A" ? "B" : "A";
    if (onSideChange) onSideChange(nextSide);
    c.targetBottleRotZ = nextSide === "B" ? Math.PI : 0;
    c.targetBottleRotY += Math.PI * 0.5;
    if (webglError) {
      setFlipCommandId((id) => id + 1);
    }
  };

  const handleToggleSpin = () => {
    if (ctrlRef.current.seqActive) return;
    setAutoRotate((prev) => !prev);
  };

  const handleReset = () => {
    const c = ctrlRef.current;
    c.seqActive = false;
    c.sequenceTarget = null;
    c.autoRotate = false;
    setAutoRotate(false);
    setSprayingTarget(null);
    setSequenceState("idle");
    c.targetBottleRotX = 0.08;
    c.targetBottleRotY = -0.22;
    c.targetBottleRotZ = activeSide === "B" ? Math.PI : 0;
    if (webglError) {
      setResetCommandId((id) => id + 1);
    }
    if (sceneRef.current) {
      sceneRef.current.camera.position.set(0.3, 0.35, 8.1);
      sceneRef.current.controls.target.set(0, 0, 0);
      sceneRef.current.controls.update();
    }
  };

  const handleReplay = () => {
    if (ctrlRef.current.seqActive) return;
    triggerSpray(lastSprayedTarget);
  };

  const activeInfo = activeSide === "A" ? product.sideA : product.sideB;

  return (
    <div className="twogo-card relative overflow-hidden bg-[#FFFDF5]">
      {/* Top 3D Viewport Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b-[2.5px] border-[#111111] px-4 py-3"
        style={{ backgroundColor: activeInfo.colorHex, color: activeInfo.textColorHex }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="border-2 border-[#111111] bg-[#D7FF43] px-2.5 py-0.5 font-mono text-xs font-bold text-[#111111] whitespace-nowrap">
            SIDE {activeSide}
          </span>
          <span className="font-display text-base sm:text-lg font-bold tracking-tight truncate">
            {activeInfo.name.toUpperCase()}
          </span>
          <span className="hidden sm:inline text-xs font-bold uppercase opacity-85 truncate">
            · {activeInfo.vibeLabel}
          </span>
        </div>

        <span className="font-mono text-xs font-bold tracking-tight whitespace-nowrap uppercase">
          {sprayingTarget
            ? sprayingTarget === "BOTH"
              ? "Spraying Both Sides"
              : `Spraying Side ${sprayingTarget}`
            : "Interactive 3D Capsule"}
        </span>
      </div>

      {/* 3D Canvas Container — Luminous Colorful Dual-Tone Atmosphere (Zero Black!) */}
      <div
        className={`relative w-full ${heightClass} overflow-hidden`}
        style={{
          background: `linear-gradient(145deg, ${product.sideA.colorHex} 0%, #FFF1FB 48%, ${product.sideB.colorHex} 100%)`,
        }}
      >
        {/* Subtle Luminous Editorial Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.45) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
        {/* Soft Luminous Aura behind capsule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[48%] h-72 w-72 sm:h-96 sm:w-96 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background: `radial-gradient(circle, rgba(255,253,245,0.92) 0%, ${activeInfo.colorHex}66 48%, rgba(255,255,255,0) 75%)`,
          }}
        />

        {/* Dedicated empty WebGL mount container */}
        <div
          ref={mountRef}
          onDoubleClick={() => {
            if (!ctrlRef.current.seqActive) {
              triggerSpray("BOTH");
            }
          }}
          className={`relative z-10 h-full w-full cursor-grab active:cursor-grabbing ${
            webglError ? "hidden" : "block"
          }`}
        />

        {webglError && (
          <div className="absolute inset-0 z-[15]">
            <Canvas2DBottle3D
              product={product}
              activeSide={activeSide}
              autoRotate={autoRotate}
              sprayCommand={sprayCommand}
              resetCommandId={resetCommandId}
              flipCommandId={flipCommandId}
              onSequenceProgress={(state, target) => {
                setSequenceState(state);
                setSprayingTarget(target);
              }}
              onUserDragStart={() => {
                if (autoRotate) setAutoRotate(false);
              }}
              onDoubleClickSpray={() => {
                if (sequenceState === "idle") triggerSpray("BOTH");
              }}
            />
          </div>
        )}

        {/* Top-left lightweight sequence status readout + Top-right scent pairing card */}
        <div className="pointer-events-none absolute left-4 top-4 z-20 max-w-[65%]">
          <div className="inline-block border-2 border-[#111111] bg-[#D7FF43] px-3 py-1.5 font-mono text-xs font-bold text-[#111111] shadow-[3px_3px_0px_#7026F5]">
            {PHASE_LABELS[sequenceState]}
          </div>
        </div>

        <div className="pointer-events-none absolute right-4 top-4 z-20 hidden sm:block border-2 border-[#111111] bg-[#FFFDF5] px-3 py-2 text-right shadow-[3px_3px_0px_#F72585]">
          <span className="block font-mono text-[10px] font-bold uppercase text-[#7026F5]">
            ACTIVE END · {activeInfo.vibeLabel}
          </span>
          <span className="block font-display text-xs text-[#111111]">
            {activeInfo.accordProfile[0]}
          </span>
        </div>

        {/* Bottom Docked Interactive 3D Controls — Colorful Electric Dock (No Black Box!) */}
        <div className="pointer-events-auto absolute inset-x-3 bottom-3 z-20 flex flex-col items-center gap-2">
          <div className="flex flex-wrap items-center justify-center gap-2 border-[2.5px] border-[#111111] bg-[#FFFDF5] p-2 shadow-[4px_4px_0px_#7026F5]">
            <button
              type="button"
              onClick={() => triggerSpray("BOTH")}
              disabled={sequenceState !== "idle"}
              className={`twogo-btn flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                sprayingTarget === "BOTH" || (lastSprayedTarget === "BOTH" && sequenceState === "idle")
                  ? "bg-[#D7FF43] text-[#111111]"
                  : "bg-[#7026F5] text-[#FFFDF5]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>SPRAY BOTH</span>
            </button>

            <button
              type="button"
              onClick={() => triggerSpray("A")}
              disabled={sequenceState !== "idle"}
              className={`twogo-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                sprayingTarget === "A"
                  ? "bg-[#D7FF43] text-[#111111]"
                  : "bg-[#F6CADB] text-[#111111]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>SIDE A</span>
            </button>

            <button
              type="button"
              onClick={() => triggerSpray("B")}
              disabled={sequenceState !== "idle"}
              className={`twogo-btn flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                sprayingTarget === "B"
                  ? "bg-[#F72585] text-[#FFFDF5]"
                  : "bg-[#A8E8ED] text-[#111111]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>SIDE B</span>
            </button>

            <button
              type="button"
              onClick={handleToggleSpin}
              disabled={sequenceState !== "idle"}
              className={`flex items-center gap-1.5 border-2 border-[#111111] px-3 py-2 text-xs font-bold uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50 ${
                autoRotate ? "bg-[#7026F5] text-[#FFFDF5]" : "bg-[#FFFDF5] text-[#111111] hover:bg-[#D7FF43]"
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>{autoRotate ? "STOP SPIN" : "ROTATE"}</span>
            </button>

            {!compact && (
              <button
                type="button"
                onClick={handleFlipEnd}
                disabled={sequenceState !== "idle"}
                className="flex items-center gap-1.5 border-2 border-[#111111] bg-[#C4B5FD] px-3 py-2 text-xs font-bold uppercase text-[#111111] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#D7FF43] disabled:opacity-50"
              >
                <span>FLIP END</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReplay}
              disabled={sequenceState !== "idle"}
              className="flex items-center gap-1 border-2 border-[#111111] bg-[#FF6B1A] px-3 py-2 text-xs font-bold uppercase text-[#111111] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#D7FF43] disabled:opacity-50"
              title="Replay spray animation"
            >
              <Play className="h-3.5 w-3.5" />
              <span>REPLAY</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1 border-2 border-[#111111] bg-[#FFFDF5] px-3 py-2 text-xs font-bold uppercase text-[#111111] whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#A8E8ED]"
              title="Reset bottle & camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>RESET</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
