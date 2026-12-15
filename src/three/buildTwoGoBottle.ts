import * as THREE from "three";
import { Product } from "../types";

export interface TwoGoBottleRig {
  root: THREE.Group;
  bottlePivot: THREE.Group;
  sideACapGroup: THREE.Group;
  sideBCapGroup: THREE.Group;
  sideANozzleGroup: THREE.Group;
  sideBNozzleGroup: THREE.Group;
  nozzleAOrifice: THREE.Object3D;
  nozzleBOrifice: THREE.Object3D;
  dispose: () => void;
}

function getRelativeLuminance(hex: string): number {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function createBodyTexture(product: Product, maxAnisotropy: number): THREE.CanvasTexture {
  const width = 1024;
  const height = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  // Base fill: Side B color
  ctx.fillStyle = product.sideB.colorHex;
  ctx.fillRect(0, 0, width, height);

  // Diagonal split matching the 2/GO capsule silhouette:
  // UV seam sits at the back (u=0 / u=1), front center at u=0.5.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width, 0);
  for (let x = width; x >= 0; x -= 8) {
    const u = x / width;
    const yRatio = 0.52 + 0.145 * Math.cos((u - 0.25) * Math.PI * 2);
    ctx.lineTo(x, yRatio * height);
  }
  ctx.closePath();
  ctx.fillStyle = product.sideA.colorHex;
  ctx.fill();

  // Crisp diagonal bevel seam with subtle highlight + depth shadow
  ctx.beginPath();
  for (let x = 0; x <= width; x += 8) {
    const u = x / width;
    const yRatio = 0.52 + 0.145 * Math.cos((u - 0.25) * Math.PI * 2);
    if (x === 0) ctx.moveTo(x, yRatio * height);
    else ctx.lineTo(x, yRatio * height);
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
  ctx.lineWidth = 4.5;
  ctx.stroke();

  ctx.beginPath();
  for (let x = 0; x <= width; x += 8) {
    const u = x / width;
    const yRatio = 0.524 + 0.145 * Math.cos((u - 0.25) * Math.PI * 2);
    if (x === 0) ctx.moveTo(x, yRatio * height);
    else ctx.lineTo(x, yRatio * height);
  }
  ctx.strokeStyle = "rgba(35, 28, 60, 0.18)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertical 2/GO™ wordmark on the front center (u = 0.5)
  // Two distinct colors for "2" and "/GO" with strong contrast against the shell
  const avgLum =
    (getRelativeLuminance(product.sideA.colorHex) + getRelativeLuminance(product.sideB.colorHex)) *
    0.5;
  const twoColor = avgLum < 0.24 ? "#D7FF43" : "#7026F5";
  const goColor = avgLum < 0.24 ? "#FFFDF5" : "#111111";

  ctx.save();
  ctx.translate(width * 0.5, height * 0.45);
  ctx.rotate(-Math.PI / 2);
  ctx.font = "italic 900 76px 'Space Grotesk', Poppins, sans-serif";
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

  // Crisp TM superscript
  ctx.font = "800 18px 'Space Grotesk', Poppins, sans-serif";
  ctx.fillText("TM", startX + totalW + 6, -22);
  ctx.restore();

  // Subtle back-side fragrance pairing label (at seam u = 0.015)
  ctx.save();
  ctx.translate(width * 0.018, height * 0.52);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle =
    product.logoColor === "#FFFDF5" ? "rgba(255,253,245,0.52)" : "rgba(25,20,45,0.44)";
  ctx.font = "700 18px Poppins, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `${product.sideA.name.toUpperCase()}  /  ${product.sideB.name.toUpperCase()}`,
    0,
    0
  );
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

function createDomeCapGeometry(radius: number, skirtHeight: number): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  points.push(new THREE.Vector2(radius * 0.84, 0.02));
  points.push(new THREE.Vector2(radius * 0.96, 0));
  points.push(new THREE.Vector2(radius, 0.015));
  points.push(new THREE.Vector2(radius, skirtHeight));

  const domeSteps = 24;
  for (let i = 1; i <= domeSteps; i++) {
    const theta = (i / domeSteps) * (Math.PI / 2);
    const x = Math.cos(theta) * radius;
    const y = skirtHeight + Math.sin(theta) * radius;
    points.push(new THREE.Vector2(Math.max(0.0001, x), y));
  }
  return new THREE.LatheGeometry(points, 56);
}

function createShoulderCollarGeometry(): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.458, 0),
    new THREE.Vector2(0.458, 0.055),
    new THREE.Vector2(0.415, 0.088),
    new THREE.Vector2(0.285, 0.092),
    new THREE.Vector2(0.26, 0.092),
    new THREE.Vector2(0.26, 0.04),
    new THREE.Vector2(0.001, 0.04),
  ];
  return new THREE.LatheGeometry(points, 48);
}

export function buildTwoGoBottle(product: Product, maxAnisotropy = 4): TwoGoBottleRig {
  const disposables: Array<{ dispose: () => void }> = [];

  const root = new THREE.Group();
  const bottlePivot = new THREE.Group();
  root.add(bottlePivot);

  const R = 0.47;
  const bodyHalfH = 1.06;
  const capSkirtH = 0.28;

  // 1. Central Capsule Body
  const bodyGeo = new THREE.CylinderGeometry(R, R, bodyHalfH * 2, 64, 1, false);
  disposables.push(bodyGeo);

  const bodyTexture = createBodyTexture(product, maxAnisotropy);
  disposables.push(bodyTexture);

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: bodyTexture,
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.94,
    clearcoatRoughness: 0.08,
    envMapIntensity: 0.45,
  });
  disposables.push(bodyMat);

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  // Rotate PI so u=0.5 faces +Z (front) and UV seam sits cleanly at -Z (back)
  bodyMesh.rotation.y = Math.PI;
  bottlePivot.add(bodyMesh);

  // Sleek stepped satin-graphite atomizer hardware matching the campaign video
  const pumpMat = new THREE.MeshPhysicalMaterial({
    color: 0x2f2c3a,
    metalness: 0.42,
    roughness: 0.28,
    clearcoat: 0.48,
    clearcoatRoughness: 0.2,
  });
  const pumpAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0xdce0eb,
    metalness: 0.88,
    roughness: 0.22,
  });
  const orificeMat = new THREE.MeshStandardMaterial({
    color: 0x454058,
    metalness: 0.55,
    roughness: 0.32,
  });
  const innerCapMat = new THREE.MeshStandardMaterial({
    color: 0x4c4760,
    roughness: 0.55,
    metalness: 0.12,
    side: THREE.BackSide,
  });
  disposables.push(pumpMat, pumpAccentMat, orificeMat, innerCapMat);

  const shoulderGeo = createShoulderCollarGeometry();
  const baseCylGeo = new THREE.CylinderGeometry(0.258, 0.264, 0.24, 44);
  const stepRingGeo = new THREE.TorusGeometry(0.256, 0.012, 12, 48);
  const actuatorGeo = new THREE.CylinderGeometry(0.185, 0.19, 0.21, 44);
  const actuatorTopRimGeo = new THREE.TorusGeometry(0.182, 0.01, 12, 44);
  const axialNozzleGeo = new THREE.CylinderGeometry(0.05, 0.058, 0.035, 24);
  const domeGeo = createDomeCapGeometry(R, capSkirtH);
  const innerDomeGeo = createDomeCapGeometry(R * 0.9, capSkirtH * 0.94);

  disposables.push(
    shoulderGeo,
    baseCylGeo,
    stepRingGeo,
    actuatorGeo,
    actuatorTopRimGeo,
    axialNozzleGeo,
    domeGeo,
    innerDomeGeo
  );

  // Helper to construct either Side A (+Y) or Side B (-Y) atomizer + removable dome cap
  function buildEndAssembly(
    sideColor: string,
    isBottom: boolean
  ): {
    capGroup: THREE.Group;
    nozzleGroup: THREE.Group;
    orificeMarker: THREE.Object3D;
  } {
    const endWrapper = new THREE.Group();
    endWrapper.position.y = isBottom ? -bodyHalfH : bodyHalfH;
    if (isBottom) {
      endWrapper.rotation.z = Math.PI;
    }
    bottlePivot.add(endWrapper);

    const shoulderMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(sideColor),
      roughness: 0.26,
      metalness: 0.04,
      clearcoat: 0.72,
    });
    disposables.push(shoulderMat);

    // Colored shoulder neck transitioning smoothly into the stepped pump
    const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
    endWrapper.add(shoulder);

    // Lower satin-graphite pump housing
    const lowerPump = new THREE.Mesh(baseCylGeo, pumpMat);
    lowerPump.position.y = 0.19;
    endWrapper.add(lowerPump);

    const stepRing = new THREE.Mesh(stepRingGeo, pumpAccentMat);
    stepRing.rotation.x = Math.PI / 2;
    stepRing.position.y = 0.305;
    endWrapper.add(stepRing);

    // Upper pressable stepped atomizer cylinder (moves axially on press)
    const nozzleGroup = new THREE.Group();
    nozzleGroup.position.set(0, 0.38, 0);
    endWrapper.add(nozzleGroup);

    const actuator = new THREE.Mesh(actuatorGeo, pumpMat);
    nozzleGroup.add(actuator);

    const topRim = new THREE.Mesh(actuatorTopRimGeo, pumpAccentMat);
    topRim.rotation.x = Math.PI / 2;
    topRim.position.y = 0.102;
    nozzleGroup.add(topRim);

    // Top axial micro-spray orifice pointing straight along local +Y
    // (+Y world for Side A, -Y world for Side B — matching the campaign video!)
    const axialPort = new THREE.Mesh(axialNozzleGeo, orificeMat);
    axialPort.position.set(0, 0.112, 0);
    nozzleGroup.add(axialPort);

    const orificeMarker = new THREE.Object3D();
    orificeMarker.position.set(0, 0.135, 0);
    nozzleGroup.add(orificeMarker);

    // Removable Hemispherical Capsule Cap (slides straight off axially along local +Y)
    const capGroup = new THREE.Group();
    capGroup.position.set(0, 0, 0);
    endWrapper.add(capGroup);

    const capMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(sideColor),
      roughness: 0.15,
      metalness: 0.02,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.45,
    });
    disposables.push(capMat);

    const outerCap = new THREE.Mesh(domeGeo, capMat);
    capGroup.add(outerCap);

    const innerCap = new THREE.Mesh(innerDomeGeo, innerCapMat);
    innerCap.position.y = 0.01;
    capGroup.add(innerCap);

    return { capGroup, nozzleGroup, orificeMarker };
  }

  const sideA = buildEndAssembly(product.sideA.colorHex, false);
  const sideB = buildEndAssembly(product.sideB.colorHex, true);

  return {
    root,
    bottlePivot,
    sideACapGroup: sideA.capGroup,
    sideBCapGroup: sideB.capGroup,
    sideANozzleGroup: sideA.nozzleGroup,
    sideBNozzleGroup: sideB.nozzleGroup,
    nozzleAOrifice: sideA.orificeMarker,
    nozzleBOrifice: sideB.orificeMarker,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
