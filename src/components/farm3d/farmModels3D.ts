import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  AnimalRarity,
  AnimalSpeciesId,
  BuildItemKind,
  CharacterAuraId,
  CharacterConfig,
  CropId,
  NpcPersona,
  getHouseVisualTierInfo,
} from '../../types/game';

export const TILE_3D_SIZE = 2.0;

export type VisualCropType =
  | CropId
  | 'pumpkin'
  | 'lotus'
  | 'wheat'
  | 'sunflower'
  | 'berry';

// Shared material helper to keep code concise & consistent with stylized Hay Day look
function matteMat(color: string | number, roughness = 0.78, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  });
}

function glowMat(
  color: string | number,
  emissive: string | number,
  emissiveIntensity = 0.75,
  roughness = 0.35,
  metalness = 0.15
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness,
    metalness,
  });
}

function enableShadows(root: THREE.Object3D, cast = true, receive = true) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
    }
  });
}

const sharedGltfLoader = new GLTFLoader();

/**
 * Enables castShadow & receiveShadow on every mesh inside a loaded .glb/.gltf model
 * and configures PBR texture colorSpace / environment reflection readiness.
 */
export function enableGlbPbrShadows(root: THREE.Object3D): THREE.Object3D {
  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (mat && 'envMapIntensity' in mat && typeof mat.envMapIntensity === 'number') {
          mat.envMapIntensity = Math.max(mat.envMapIntensity, 1.0);
        }
      }
    }
  });
  return root;
}

/**
 * Loads a .glb / .gltf PBR 3D asset via GLTFLoader and automatically configures
 * castShadow & receiveShadow on all meshes in gltf.scene.
 */
export function loadGlbModelWithShadows(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    sharedGltfLoader.load(
      url,
      (gltf) => {
        enableGlbPbrShadows(gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      reject
    );
  });
}

/**
 * Generates a soft circular contact shadow texture procedurally (Zero 404).
 */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(20, 38, 14, 0.42)');
    grad.addColorStop(0.6, 'rgba(20, 38, 14, 0.18)');
    grad.addColorStop(1, 'rgba(20, 38, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a rounded-looking timber box group (wood plank frame helper).
 */
function addShadowDisc(group: THREE.Group, radius: number, tex: THREE.Texture) {
  const disc = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.025;
  disc.renderOrder = 1;
  group.add(disc);
}

/**
 * 1. Fluffy 3D Hay Day Cloud Cluster
 */
export function createCloudCluster3D(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#EBF8FF',
    emissiveIntensity: 0.28,
    roughness: 0.92,
    metalness: 0,
  });

  const puffs: Array<[number, number, number, number]> = [
    [0, 0.45, 0, 1.55],
    [-1.35, 0.15, 0.15, 1.15],
    [1.3, 0.2, -0.1, 1.2],
    [-0.55, 0.85, 0.35, 1.05],
    [0.65, 0.75, -0.25, 1.0],
    [2.1, -0.05, 0.1, 0.85],
  ];
  const geo = new THREE.IcosahedronGeometry(1, 2);
  for (const [x, y, z, r] of puffs) {
    const m = new THREE.Mesh(geo, cloudMat);
    m.position.set(x, y, z);
    m.scale.set(r * 1.15, r * 0.78, r * 0.95);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * 2. Surrounding Low-Poly Mountains & Valley Perimeter Ring (No Empty Horizon)
 */
export function createLowPolyMountainRing(centerX: number, centerZ: number, radius: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(centerX, 0, centerZ);

  const rockMatA = matteMat('#6E9961', 0.92, 0.02);
  const rockMatB = matteMat('#5D8A56', 0.92, 0.02);
  const ridgeMat = matteMat('#7FA5B8', 0.85, 0.05);
  const snowMat = matteMat('#F8FAFC', 0.65, 0.05);

  const count = 26;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const dist = radius + (i % 3) * 6.5;
    const px = Math.cos(angle) * dist;
    const pz = Math.sin(angle) * dist;
    const height = 9 + (i % 5) * 3.8;
    const baseR = 6.5 + (i % 4) * 2.2;

    const peakGroup = new THREE.Group();
    peakGroup.position.set(px, -0.3, pz);
    peakGroup.rotation.y = i * 0.7;

    const bodyGeo = new THREE.ConeGeometry(baseR, height, 6);
    const body = new THREE.Mesh(
      bodyGeo,
      height > 16 ? ridgeMat : i % 2 === 0 ? rockMatA : rockMatB
    );
    body.position.y = height / 2;
    peakGroup.add(body);

    if (height > 15) {
      const capH = height * 0.34;
      const capGeo = new THREE.ConeGeometry(baseR * 0.36, capH, 6);
      const cap = new THREE.Mesh(capGeo, snowMat);
      cap.position.y = height - capH * 0.46;
      peakGroup.add(cap);
    }

    // Foothill knoll beside peak
    const hillGeo = new THREE.ConeGeometry(baseR * 0.78, height * 0.52, 6);
    const hill = new THREE.Mesh(hillGeo, i % 2 === 0 ? rockMatB : rockMatA);
    hill.position.set(baseR * 0.52, (height * 0.52) / 2, 1.5);
    peakGroup.add(hill);

    g.add(peakGroup);
  }

  return g;
}

/**
 * 3. Scenic Winding River + Animated Shimmering Water + Arched Wooden Bridge
 */
export function createRiverAndBridge(
  bridgeCenterX: number,
  riverCenterZ: number,
  spanWidth: number
): { group: THREE.Group; waterMesh: THREE.Mesh; lotusFlowers: THREE.Group[] } {
  const group = new THREE.Group();
  const lotusFlowers: THREE.Group[] = [];

  // Riverbed gravel trench
  const bedGeo = new THREE.BoxGeometry(spanWidth, 0.25, 5.2);
  const bedMat = matteMat('#6E8A78', 0.95, 0.02);
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.position.set(bridgeCenterX, -0.18, riverCenterZ);
  bed.receiveShadow = true;
  group.add(bed);

  // Shimmering turquoise water surface
  const waterGeo = new THREE.PlaneGeometry(spanWidth, 4.4, 32, 6);
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: '#0284C7',
    emissiveIntensity: 0.18,
    roughness: 0.16,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.88,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(bridgeCenterX, 0.01, riverCenterZ);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Riverbanks (warm sandy stones + rounded pebbles)
  const bankMat = matteMat('#D7BC8D', 0.88, 0.02);
  const stoneMat = matteMat('#94A3B8', 0.82, 0.05);
  for (const side of [-1, 1]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(spanWidth, 0.22, 0.72), bankMat);
    bank.position.set(bridgeCenterX, 0.03, riverCenterZ + side * 2.38);
    bank.receiveShadow = true;
    group.add(bank);

    for (let i = -Math.floor(spanWidth / 4); i <= Math.floor(spanWidth / 4); i++) {
      const px = bridgeCenterX + i * 2.1 + ((i * 17) % 5) * 0.25;
      if (Math.abs(px - bridgeCenterX) < 2.2) continue;
      const pebble = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28 + (Math.abs(i) % 3) * 0.08, 0),
        stoneMat
      );
      pebble.position.set(px, 0.14, riverCenterZ + side * 2.15);
      pebble.scale.set(1.2, 0.65, 1.0);
      pebble.castShadow = true;
      pebble.receiveShadow = true;
      group.add(pebble);
    }
  }

  // Lily pads & glowing celestial lotus flowers floating along river
  const padMat = matteMat('#22C55E', 0.72, 0.04);
  const lotusOffsets = [-11, -6.5, 6.2, 11.5];
  for (let idx = 0; idx < lotusOffsets.length; idx++) {
    const ox = lotusOffsets[idx];
    const oz = (idx % 2 === 0 ? -0.9 : 0.85);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), padMat);
    pad.position.set(bridgeCenterX + ox, 0.04, riverCenterZ + oz);
    group.add(pad);

    const lotus = createCropPlantModel('lotus', 1, true);
    lotus.position.set(bridgeCenterX + ox, 0.06, riverCenterZ + oz);
    lotus.scale.setScalar(0.75);
    group.add(lotus);
    lotusFlowers.push(lotus);
  }

  // Cute Arched Wooden Bridge crossing the river
  const bridge = new THREE.Group();
  bridge.position.set(bridgeCenterX, 0.05, riverCenterZ);

  const plankMat = matteMat('#9A6136', 0.8, 0.04);
  const railWoodMat = matteMat('#7C4A26', 0.78, 0.04);
  const stonePostMat = matteMat('#CBD5E1', 0.85, 0.05);

  const plankCount = 9;
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1) - 0.5; // -0.5..0.5
    const archY = Math.cos(t * Math.PI) * 0.55;
    const zPos = t * 5.1;
    const tiltX = Math.sin(t * Math.PI) * 0.22;

    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.52), plankMat);
    plank.position.set(0, archY + 0.12, zPos);
    plank.rotation.x = tiltX;
    bridge.add(plank);
  }

  // Bridge side posts & curved handrails
  for (const sideX of [-1.22, 1.22]) {
    for (let i = 0; i <= 4; i++) {
      const t = i / 4 - 0.5;
      const archY = Math.cos(t * Math.PI) * 0.55;
      const zPos = t * 5.1;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 8), railWoodMat);
      post.position.set(sideX, archY + 0.52, zPos);
      bridge.add(post);

      if (i === 0 || i === 4) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), stonePostMat);
        cap.position.set(sideX, archY + 0.18, zPos);
        bridge.add(cap);
      }
    }

    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX, 0.92, -2.55),
      new THREE.Vector3(sideX, 1.46, 0),
      new THREE.Vector3(sideX, 0.92, 2.55),
    ]);
    const railGeo = new THREE.TubeGeometry(railCurve, 14, 0.065, 6, false);
    const rail = new THREE.Mesh(railGeo, railWoodMat);
    bridge.add(rail);
  }

  enableShadows(bridge, true, true);
  group.add(bridge);

  return { group, waterMesh, lotusFlowers };
}

/**
 * 4. European Barn Farmhouse (Hay Day × FarmVille Style, Evolves with Level!)
 */
export function buildFarmHouse3D(level: number, shadowTex: THREE.Texture): THREE.Group {
  const tierInfo = getHouseVisualTierInfo(level);
  const g = new THREE.Group();
  addShadowDisc(g, 2.25, shadowTex);

  const safeLvl = Math.max(1, Math.floor(Number(level) || 1));

  // Palette shifts warmly for classic Hay Day red/white barn -> emerald manor -> royal gold/cosmic castles
  const roofPalette =
    safeLvl === 1
      ? '#DC2626'
      : safeLvl === 2
      ? '#EA580C'
      : safeLvl === 3
      ? '#15803D'
      : tierInfo.milestoneTier % 5 === 1
      ? '#1D4ED8'
      : tierInfo.milestoneTier % 5 === 2
      ? '#7E22CE'
      : tierInfo.milestoneTier % 5 === 3
      ? '#BE123C'
      : tierInfo.milestoneTier % 5 === 4
      ? '#D97706'
      : '#DB2777';

  const wallMat = matteMat('#FFFDF5', 0.72, 0.03);
  const trimMat = matteMat('#FFFFFF', 0.62, 0.05);
  const roofMat = matteMat(roofPalette, 0.52, 0.08);
  const woodMat = matteMat('#8B5A2B', 0.8, 0.04);
  const stoneMat = matteMat('#94A3B8', 0.86, 0.05);
  const windowGlow = glowMat('#FEF08A', '#FACC15', 0.65, 0.25, 0.1);
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#CA8A04',
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Stone foundation plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.28, 3.25), stoneMat);
  base.position.y = 0.14;
  g.add(base);

  // Main barn/house body
  const wallH = safeLvl >= 2 ? 1.85 : 1.5;
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, wallH, 2.75), wallMat);
  body.position.y = 0.28 + wallH / 2;
  g.add(body);

  // Timber corner beams
  for (const sx of [-1.46, 1.46]) {
    for (const sz of [-1.34, 1.34]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, wallH + 0.04, 0.14), woodMat);
      beam.position.set(sx, 0.28 + wallH / 2, sz);
      g.add(beam);
    }
  }

  // Pitched red-and-white barn roof (two angled slabs + gable prism)
  const roofBaseY = 0.28 + wallH;
  const pitchAngle = 0.62;
  const slopeWidth = 1.92;
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeWidth, 0.18, 3.12), roofMat);
    slab.position.set(side * 0.82, roofBaseY + 0.45, 0);
    slab.rotation.z = -side * pitchAngle;
    g.add(slab);

    // Crisp white eaves fascia
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 3.18), trimMat);
    trim.position.set(side * 1.62, roofBaseY - 0.04, 0);
    trim.rotation.z = -side * pitchAngle;
    g.add(trim);
  }

  // Front & back gable triangles + white ridge beam
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.5, 0);
  gableShape.lineTo(1.5, 0);
  gableShape.lineTo(0, 1.05);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 2.74,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -1.37);
  const gable = new THREE.Mesh(gableGeo, wallMat);
  gable.position.y = roofBaseY - 0.02;
  g.add(gable);

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.18, 8), trimMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = roofBaseY + 1.05;
  g.add(ridge);

  // Barn front cross-braced double door + arched trim
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.12), roofMat);
  door.position.set(0, 0.8, 1.38);
  g.add(door);

  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.14, 0.08), trimMat);
  doorTrim.position.set(0, 0.82, 1.35);
  g.add(doorTrim);

  // Cross planks on barn door
  for (const rot of [0.68, -0.68]) {
    const xBar = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.14), trimMat);
    xBar.position.set(0, 0.8, 1.4);
    xBar.rotation.z = rot;
    g.add(xBar);
  }

  // Warm glowing windows on front flanks & sides
  for (const sx of [-1.02, 1.02]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.1), trimMat);
    winFrame.position.set(sx, 1.15, 1.38);
    g.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.12), windowGlow);
    winGlass.position.set(sx, 1.15, 1.39);
    g.add(winGlass);
    // Flower box under window
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.2), woodMat);
    box.position.set(sx, 0.82, 1.44);
    g.add(box);
    const flowers = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.12, 0.16),
      matteMat('#EC4899', 0.7)
    );
    flowers.position.set(sx, 0.92, 1.45);
    g.add(flowers);
  }

  // Side windows
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.55, 0.65), windowGlow);
    sw.position.set(side * 1.5, 1.18, 0);
    g.add(sw);
  }

  // Brick Chimney + smoke puff anchor
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.15, 0.44), matteMat('#B91C1C', 0.85));
  chimney.position.set(-0.85, roofBaseY + 0.85, -0.55);
  g.add(chimney);
  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.54), stoneMat);
  chimneyCap.position.set(-0.85, roofBaseY + 1.45, -0.55);
  g.add(chimneyCap);

  // Cute Picket Porch Fence in front of house
  for (const px of [-1.5, -1.1, -0.7, 0.7, 1.1, 1.5]) {
    const picket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.09), trimMat);
    picket.position.set(px, 0.36, 1.72);
    g.add(picket);
  }
  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.07), trimMat);
  leftRail.position.set(-1.1, 0.44, 1.72);
  g.add(leftRail);
  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.07), trimMat);
  rightRail.position.set(1.1, 0.44, 1.72);
  g.add(rightRail);

  // Level 2+: Upper Loft Dormer Window
  if (safeLvl >= 2) {
    const loft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 0.65), wallMat);
    loft.position.set(0, roofBaseY + 0.48, 1.18);
    g.add(loft);
    const loftGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 12), windowGlow);
    loftGlass.rotation.x = Math.PI / 2;
    loftGlass.position.set(0, roofBaseY + 0.48, 1.48);
    g.add(loftGlass);
  }

  // Level 3+: Twin Ornate Roof Finials & Side Silo/Wing
  if (safeLvl >= 3) {
    const sideTower = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 2.5, 10), wallMat);
    sideTower.position.set(1.55, 1.4, -0.8);
    g.add(sideTower);
    const sideCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.95, 10), roofMat);
    sideCone.position.set(1.55, 3.05, -0.8);
    g.add(sideCone);
  }

  // Level 5+ Milestone Evolution: Grand Spire Tower + Pennant Flag + Golden Aura Rings
  if (safeLvl >= 5) {
    const spireH = 2.6 + Math.min(4, Math.floor(safeLvl / 5)) * 0.45;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, spireH, 12), wallMat);
    tower.position.set(-1.45, 0.28 + spireH / 2, -0.85);
    g.add(tower);

    const towerBand = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 12), goldMat);
    towerBand.position.set(-1.45, 0.28 + spireH, -0.85);
    g.add(towerBand);

    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.25, 12), roofMat);
    spireRoof.position.set(-1.45, 0.28 + spireH + 0.62, -0.85);
    g.add(spireRoof);

    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), goldMat);
    flagPole.position.set(-1.45, 0.28 + spireH + 1.55, -0.85);
    g.add(flagPole);

    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.24, 0.04),
      glowMat('#FACC15', '#F59E0B', 0.45)
    );
    flag.position.set(-1.22, 0.28 + spireH + 1.82, -0.85);
    g.add(flag);

    if (tierInfo.hasAura) {
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.35, 0.055, 8, 36),
        glowMat('#FDE047', '#F59E0B', 0.85, 0.2, 0.6)
      );
      auraRing.rotation.x = Math.PI / 2;
      auraRing.position.y = 0.22;
      auraRing.userData.spinAura = true;
      g.add(auraRing);
    }
  }

  enableShadows(g, true, true);
  return g;
}

/**
 * 5. Stylized 3D Crop Plants (Supports all 8 Botanical Forms!)
 */
export function createCropPlantModel(
  cropType: VisualCropType,
  progress: number,
  isReady: boolean
): THREE.Group {
  const g = new THREE.Group();
  const growScale = Math.max(0.28, Math.min(1.08, 0.25 + progress * 0.83));

  const leafGreen = matteMat('#22C55E', 0.68, 0.03);
  const darkLeaf = matteMat('#15803D', 0.72, 0.03);

  if (cropType === 'carrot') {
    const offsets: Array<[number, number]> = [
      [-0.25, -0.2],
      [0.24, -0.18],
      [-0.18, 0.25],
      [0.26, 0.24],
    ];
    const carrotMat = matteMat('#F97316', 0.55, 0.05);
    for (const [ox, oz] of offsets) {
      const cluster = new THREE.Group();
      cluster.position.set(ox, 0, oz);
      // Orange carrot crown peeking out of soil
      const root = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 10), carrotMat);
      root.rotation.x = Math.PI;
      root.position.y = 0.05;
      cluster.add(root);

      // Feathery leafy top plumes
      for (let f = 0; f < 3; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), f % 2 === 0 ? leafGreen : darkLeaf);
        frond.position.set((f - 1) * 0.06, 0.26, (f % 2 === 0 ? 1 : -1) * 0.04);
        frond.rotation.z = (f - 1) * 0.28;
        cluster.add(frond);
      }
      g.add(cluster);
    }
  } else if (cropType === 'corn') {
    const offsets: Array<[number, number]> = [
      [-0.26, -0.2],
      [0.25, -0.15],
      [0, 0.25],
    ];
    const cobMat = matteMat('#FACC15', 0.45, 0.05);
    const tasselMat = matteMat('#FDE047', 0.65);
    for (const [ox, oz] of offsets) {
      const stalk = new THREE.Group();
      stalk.position.set(ox, 0, oz);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.95, 7), darkLeaf);
      stem.position.y = 0.47;
      stalk.add(stem);

      // Golden corn cob + green husk leaves
      if (progress > 0.35 || isReady) {
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.22, 4, 8), cobMat);
        cob.position.set(0.11, 0.54, 0.04);
        cob.rotation.z = -0.35;
        stalk.add(cob);
      }
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.1), leafGreen);
        leaf.position.set(side * 0.14, 0.38, 0);
        leaf.rotation.z = side * -0.45;
        stalk.add(leaf);
      }
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), tasselMat);
      tassel.position.y = 1.02;
      stalk.add(tassel);
      g.add(stalk);
    }
  } else if (cropType === 'tomato') {
    const tomatoMat = matteMat('#EF4444', 0.32, 0.08);
    const stakeMat = matteMat('#9A6136', 0.85);
    // Wooden support stake
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.88, 6), stakeMat);
    stake.position.set(0, 0.44, -0.08);
    g.add(stake);

    // Bushy vine foliage
    for (const [bx, by, bz, br] of [
      [0, 0.36, 0, 0.34],
      [-0.2, 0.28, 0.14, 0.24],
      [0.22, 0.3, -0.1, 0.24],
    ] as Array<[number, number, number, number]>) {
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), darkLeaf);
      bush.position.set(bx, by, bz);
      g.add(bush);
    }

    // Plump shiny red tomatoes
    if (progress > 0.3 || isReady) {
      for (const [tx, ty, tz] of [
        [-0.22, 0.36, 0.24],
        [0.24, 0.42, 0.18],
        [0.04, 0.56, 0.2],
        [-0.12, 0.22, -0.22],
      ] as Array<[number, number, number]>) {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), tomatoMat);
        tom.position.set(tx, ty, tz);
        g.add(tom);
      }
    }
  } else if (cropType === 'pumpkin') {
    // Plump ribbed golden-orange pumpkin on curling vine
    const pumpMat = matteMat('#F97316', 0.52, 0.04);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), pumpMat);
      lobe.position.set(Math.cos(a) * 0.14, 0.24, Math.sin(a) * 0.14);
      lobe.scale.set(1.0, 0.86, 1.0);
      g.add(lobe);
    }
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6), darkLeaf);
    stem.position.y = 0.48;
    stem.rotation.z = 0.2;
    g.add(stem);
    const leaf = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 8), leafGreen);
    leaf.position.set(0.36, 0.06, 0.24);
    g.add(leaf);
  } else if (cropType === 'lotus') {
    // Glowing Celestial Lotus Flower (ดอกบัวสวรรค์เรืองแสง)
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), darkLeaf);
    pad.position.y = 0.03;
    g.add(pad);

    const petalMat = glowMat('#F472B6', '#EC4899', 0.65, 0.28, 0.1);
    const coreMat = glowMat('#FEF08A', '#FACC15', 1.1, 0.2, 0.2);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6), petalMat);
      petal.position.set(Math.cos(a) * 0.18, 0.19, Math.sin(a) * 0.18);
      petal.rotation.z = -Math.cos(a) * 0.65;
      petal.rotation.x = Math.sin(a) * 0.65;
      g.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), coreMat);
    core.position.y = 0.24;
    g.add(core);
  } else if (cropType === 'wheat') {
    const wheatMat = matteMat('#EAB308', 0.72);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.65, 5), wheatMat);
      stalk.position.set(Math.cos(a) * 0.25, 0.32, Math.sin(a) * 0.25);
      stalk.rotation.z = Math.cos(a) * 0.12;
      g.add(stalk);
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.18, 4, 6), wheatMat);
      ear.position.set(Math.cos(a) * 0.28, 0.66, Math.sin(a) * 0.28);
      g.add(ear);
    }
  } else if (cropType === 'sunflower') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.85, 7), darkLeaf);
    stem.position.y = 0.42;
    g.add(stem);
    const head = new THREE.Group();
    head.position.set(0, 0.85, 0.06);
    head.rotation.x = -0.35;
    const center = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.09, 12), matteMat('#78350F', 0.85));
    center.rotation.x = Math.PI / 2;
    head.add(center);
    const petalMat = matteMat('#FACC15', 0.55);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.04), petalMat);
      p.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, -0.01);
      p.rotation.z = a - Math.PI / 2;
      head.add(p);
    }
    g.add(head);
  } else {
    // berry bush
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), darkLeaf);
    bush.position.y = 0.32;
    g.add(bush);
    const berryMat = matteMat('#6366F1', 0.35, 0.1);
    for (const [bx, by, bz] of [
      [-0.22, 0.36, 0.22],
      [0.24, 0.34, 0.18],
      [0, 0.52, 0.16],
    ] as Array<[number, number, number]>) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), berryMat);
      b.position.set(bx, by, bz);
      g.add(b);
    }
  }

  g.scale.setScalar(growScale);
  enableShadows(g, true, true);
  return g;
}

/**
 * 6. Raised-Wood 3D Crop Plot Box
 */
export function buildRaisedPlot3D(
  cropId: CropId | null,
  progress: number,
  isWatered: boolean,
  isReady: boolean
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = matteMat('#9A6136', 0.82, 0.04);
  const postMat = matteMat('#7C4A26', 0.84, 0.04);
  const soilMat = matteMat(isWatered ? '#56341E' : '#9E6E49', isWatered ? 0.42 : 0.9, 0.02);

  // Raised wooden frame planks (4 sides)
  const frameSize = 1.72;
  const wallH = 0.26;
  const thick = 0.12;
  const north = new THREE.Mesh(new THREE.BoxGeometry(frameSize, wallH, thick), woodMat);
  north.position.set(0, wallH / 2, -frameSize / 2 + thick / 2);
  const south = north.clone();
  south.position.z = frameSize / 2 - thick / 2;
  const west = new THREE.Mesh(new THREE.BoxGeometry(thick, wallH, frameSize - thick * 2), woodMat);
  west.position.set(-frameSize / 2 + thick / 2, wallH / 2, 0);
  const east = west.clone();
  east.position.x = frameSize / 2 - thick / 2;
  g.add(north, south, west, east);

  // Corner wooden pegs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const peg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.16), postMat);
      peg.position.set(sx * (frameSize / 2 - 0.07), 0.16, sz * (frameSize / 2 - 0.07));
      g.add(peg);
    }
  }

  // Tilled soil bed + furrowed rows inside the wooden planter
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 1.48), soilMat);
  soil.position.y = 0.1;
  g.add(soil);

  for (const rz of [-0.4, 0, 0.4]) {
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.38, 6), soilMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 0.19, rz);
    g.add(ridge);
  }

  if (cropId) {
    const plant = createCropPlantModel(cropId, progress, isReady);
    plant.position.y = 0.2;
    g.add(plant);
  }

  if (isReady) {
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      glowMat('#FEF08A', '#FACC15', 1.0, 0.2, 0.4)
    );
    star.position.set(0, 1.25, 0);
    star.userData.floatSpin = true;
    g.add(star);
  }

  enableShadows(g, true, true);
  return g;
}

/**
 * Decorative 8-Crop Showcase Planters along the Farm Plaza
 */
export function createEightCropShowcasePlanters(): THREE.Group {
  const g = new THREE.Group();
  const showcaseCrops: VisualCropType[] = [
    'carrot',
    'corn',
    'tomato',
    'pumpkin',
    'lotus',
    'wheat',
    'sunflower',
    'berry',
  ];
  const woodMat = matteMat('#9A6136', 0.8);
  const soilMat = matteMat('#5B3A24', 0.85);

  showcaseCrops.forEach((crop, idx) => {
    const box = new THREE.Group();
    const planter = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.26, 1.35), woodMat);
    planter.position.y = 0.13;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.18), soilMat);
    soil.position.y = 0.14;
    const plant = createCropPlantModel(crop, 1, true);
    plant.position.y = 0.26;
    box.add(planter, soil, plant);
    box.position.set(idx * 1.55, 0, 0);
    enableShadows(box, true, true);
    g.add(box);
  });

  return g;
}

/**
 * 7. Build Farm Structures (Tree, Pen, Windmill, Fountain, Shrine, Warehouse, Fences, Lamp, MarketStall)
 */
export function buildStructure3D(
  kind: Exclude<BuildItemKind, 'plot' | 'house'> | 'marketStall',
  shadowTex: THREE.Texture,
  isReady = false
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'tree') {
    addShadowDisc(g, 0.95, shadowTex);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.05, 8),
      matteMat('#784B2A', 0.88)
    );
    trunk.position.y = 0.52;
    g.add(trunk);

    const leafA = matteMat('#22C55E', 0.72);
    const leafB = matteMat('#16A34A', 0.74);
    for (const [cx, cy, cz, cr, m] of [
      [0, 1.38, 0, 0.68, leafA],
      [-0.38, 1.16, 0.2, 0.48, leafB],
      [0.36, 1.18, -0.15, 0.5, leafA],
      [0, 1.72, 0.1, 0.44, leafB],
    ] as Array<[number, number, number, number, THREE.Material]>) {
      const c = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), m);
      c.position.set(cx, cy, cz);
      g.add(c);
    }

    // Glossy fruits (bigger & red-orange when ready!)
    const fruitMat = isReady
      ? glowMat('#F97316', '#EA580C', 0.35, 0.25)
      : matteMat('#84CC16', 0.5);
    const fruitR = isReady ? 0.13 : 0.08;
    for (const [fx, fy, fz] of [
      [-0.42, 1.25, 0.5],
      [0.38, 1.4, 0.46],
      [0.02, 1.55, 0.58],
      [-0.2, 1.05, -0.45],
      [0.45, 1.15, -0.25],
    ] as Array<[number, number, number]>) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(fruitR, 10, 8), fruitMat);
      fr.position.set(fx, fy, fz);
      g.add(fr);
    }
  } else if (kind === 'pen') {
    addShadowDisc(g, 2.05, shadowTex);
    const wood = matteMat('#9A6136', 0.82);
    const postMat = matteMat('#7C4A26', 0.85);
    const hayMat = matteMat('#FACC15', 0.9);
    const waterMat = glowMat('#38BDF8', '#0284C7', 0.25, 0.2);

    // Paddock dirt/straw floor pad
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.08, 3.4),
      matteMat('#C7B07B', 0.92)
    );
    floor.position.y = 0.04;
    g.add(floor);

    // Perimeter fence posts + rails (gap at south front)
    const half = 1.65;
    for (const x of [-half, -0.55, 0.55, half]) {
      for (const z of [-half, half]) {
        if (z > 0 && Math.abs(x) < 0.7) continue;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), postMat);
        post.position.set(x, 0.36, z);
        g.add(post);
      }
    }
    for (const z of [-0.55, 0.55]) {
      for (const x of [-half, half]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), postMat);
        post.position.set(x, 0.36, z);
        g.add(post);
      }
    }

    // Horizontal rails
    for (const ry of [0.28, 0.56]) {
      const backRail = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.08, 0.08), wood);
      backRail.position.set(0, ry, -half);
      const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.35), wood);
      leftRail.position.set(-half, ry, 0);
      const rightRail = leftRail.clone();
      rightRail.position.x = half;
      const frontL = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.08), wood);
      frontL.position.set(-1.1, ry, half);
      const frontR = frontL.clone();
      frontR.position.x = 1.1;
      g.add(backRail, leftRail, rightRail, frontL, frontR);
    }

    // Mini hay bale + water trough
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 10), hayMat);
    hay.rotation.z = Math.PI / 2;
    hay.position.set(-1.05, 0.34, -1.05);
    g.add(hay);

    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.42), postMat);
    trough.position.set(0.95, 0.14, -1.05);
    const troughWater = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.32), waterMat);
    troughWater.position.set(0.95, 0.24, -1.05);
    g.add(trough, troughWater);
  } else if (kind === 'windmill') {
    addShadowDisc(g, 0.95, shadowTex);
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.64, 1.85, 10),
      matteMat('#FFF7ED', 0.72)
    );
    tower.position.y = 0.92;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.75, 10), matteMat('#DC2626', 0.55));
    roof.position.y = 2.22;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.58, 0.14), matteMat('#7C4A26', 0.8));
    door.position.set(0, 0.32, 0.58);
    g.add(tower, roof, door);

    // Rotating 4-blade sail hub
    const hub = new THREE.Group();
    hub.position.set(0, 1.65, 0.52);
    hub.userData.spinWindmill = true;
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 8), matteMat('#78350F', 0.7));
    axle.rotation.x = Math.PI / 2;
    hub.add(axle);

    const bladeMat = matteMat('#FEF3C7', 0.6);
    const sparMat = matteMat('#8B5A2B', 0.8);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.05), sparMat);
      spar.position.y = 0.52;
      const sail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.78, 0.03), bladeMat);
      sail.position.set(0.12, 0.6, 0.02);
      arm.add(spar, sail);
      hub.add(arm);
    }
    g.add(hub);
  } else if (kind === 'fountain') {
    addShadowDisc(g, 0.95, shadowTex);
    const stone = matteMat('#E2E8F0', 0.72, 0.08);
    const poolMat = glowMat('#38BDF8', '#0EA5E9', 0.45, 0.15, 0.2);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.9, 0.32, 16), stone);
    rim.position.y = 0.16;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.34, 16), poolMat);
    water.position.y = 0.17;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 12), stone);
    pillar.position.y = 0.54;
    const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 0.22, 12), stone);
    topBowl.position.y = 0.92;
    g.add(rim, water, pillar, topBowl);

    // Glowing celestial lotus crowning the fountain!
    const lotus = createCropPlantModel('lotus', 1, true);
    lotus.position.y = 1.02;
    lotus.scale.setScalar(0.85);
    lotus.userData.floatSpin = true;
    g.add(lotus);
  } else if (kind === 'shrine') {
    addShadowDisc(g, 0.85, shadowTex);
    const stone = matteMat('#CBD5E1', 0.78);
    const gold = glowMat('#FACC15', '#CA8A04', 0.35, 0.25, 0.85);
    const crystal = glowMat('#F472B6', '#EC4899', 0.9, 0.15, 0.4);

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.4), stone);
    base.position.y = 0.14;
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.85), stone);
    ped.position.y = 0.55;
    const archL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.15, 8), gold);
    archL.position.set(-0.46, 0.85, 0);
    const archR = archL.clone();
    archR.position.x = 0.46;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.16, 0.32), gold);
    lintel.position.y = 1.48;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystal);
    orb.position.y = 1.08;
    orb.userData.floatSpin = true;
    g.add(base, ped, archL, archR, lintel, orb);
  } else if (kind === 'warehouse') {
    addShadowDisc(g, 0.92, shadowTex);
    const barn = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.98, 1.25), matteMat('#DC2626', 0.65));
    barn.position.y = 0.49;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.08, 0.72, 4), matteMat('#FFFDF5', 0.65));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.34;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.08), matteMat('#8B5A2B', 0.8));
    door.position.set(0, 0.34, 0.63);
    g.add(barn, roof, door);
  } else if (kind === 'fence_wood' || kind === 'fence_gold') {
    const isGold = kind === 'fence_gold';
    const mat = isGold
      ? new THREE.MeshStandardMaterial({
          color: '#FACC15',
          emissive: '#CA8A04',
          emissiveIntensity: 0.18,
          roughness: 0.25,
          metalness: 0.88,
        })
      : matteMat('#9A6136', 0.82);
    for (const px of [-0.62, 0, 0.62]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), mat);
      post.position.set(px, 0.39, 0);
      g.add(post);
      if (isGold) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), mat);
        orb.position.set(px, 0.84, 0);
        g.add(orb);
      }
    }
    for (const ry of [0.28, 0.56]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.1, 0.1), mat);
      rail.position.y = ry;
      g.add(rail);
    }
  } else if (kind === 'lamp') {
    addShadowDisc(g, 0.42, shadowTex);
    const poleMat = matteMat('#334155', 0.45, 0.75);
    const bulbMat = glowMat('#FEF08A', '#FACC15', 1.25, 0.2, 0.1);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.22, 8), poleMat);
    base.position.y = 0.11;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.25, 8), poleMat);
    post.position.y = 0.74;
    const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.32, 6), bulbMat);
    lantern.position.y = 1.48;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 6), poleMat);
    cap.position.y = 1.74;
    g.add(base, post, lantern, cap);
  } else if (kind === 'marketStall') {
    addShadowDisc(g, 1.0, shadowTex);
    const wood = matteMat('#9A6136', 0.82);
    const awningRed = matteMat('#EF4444', 0.62);
    const awningWhite = matteMat('#FFFDF7', 0.65);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 0.95), wood);
    counter.position.y = 0.32;
    g.add(counter);

    for (const px of [-0.68, 0.68]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.55, 8), wood);
      post.position.set(px, 0.78, -0.35);
      g.add(post);
    }

    // Striped canopy awning
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.1, 1.28),
        s % 2 === 0 ? awningRed : awningWhite
      );
      stripe.position.set(-0.64 + s * 0.32, 1.45, 0.05);
      stripe.rotation.x = 0.26;
      g.add(stripe);
    }

    // Produce crates on counter
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.4), matteMat('#D97706', 0.8));
    crate.position.set(-0.35, 0.75, 0.1);
    const apples = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), matteMat('#EF4444', 0.4));
    apples.position.set(0.35, 0.76, 0.1);
    g.add(crate, apples);
  }

  enableShadows(g, true, true);
  return g;
}

let cachedPlaidTexture: THREE.CanvasTexture | null = null;

function getPlaidShirtTexture(): THREE.CanvasTexture {
  if (cachedPlaidTexture) return cachedPlaidTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#FFF7ED';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.55)';
    for (let i = 0; i < 128; i += 32) {
      ctx.fillRect(i, 0, 12, 128);
      ctx.fillRect(0, i, 128, 12);
    }
    ctx.fillStyle = 'rgba(180, 83, 9, 0.35)';
    for (let i = 16; i < 128; i += 32) {
      ctx.fillRect(i, 0, 4, 128);
      ctx.fillRect(0, i, 128, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedPlaidTexture = tex;
  return tex;
}

function addHairAndHatMeshes(
  headGroup: THREE.Group,
  character: Pick<CharacterConfig, 'gender' | 'hairStyle' | 'hairColor' | 'hat'>,
  hairMat: THREE.MeshStandardMaterial,
  headRadius: number,
  isStudioHuman: boolean
) {
  const isMale = character.gender === 'male';
  const yCenter = 0;

  // Main hair dome
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(headRadius * 1.07, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  cap.position.y = yCenter + headRadius * 0.08;
  cap.rotation.x = -0.2;
  headGroup.add(cap);

  // Front bangs / fringe sculpted per gender & style
  if (isMale && character.hairStyle === 'short') {
    for (let i = -2; i <= 2; i++) {
      const tuft = new THREE.Mesh(
        new THREE.ConeGeometry(headRadius * 0.22, headRadius * 0.42, 6),
        hairMat
      );
      tuft.position.set(i * headRadius * 0.28, headRadius * 0.85, headRadius * 0.55);
      tuft.rotation.x = 0.55;
      tuft.rotation.z = -i * 0.16;
      headGroup.add(tuft);
    }
  } else {
    const bang = new THREE.Mesh(
      new THREE.CylinderGeometry(
        headRadius * 0.92,
        headRadius * 0.98,
        headRadius * 0.32,
        14,
        1,
        false,
        -Math.PI * 0.42,
        Math.PI * 0.84
      ),
      hairMat
    );
    bang.position.set(0, headRadius * 0.48, headRadius * 0.12);
    headGroup.add(bang);
  }

  // Side locks & back volume
  if (character.hairStyle === 'long') {
    const backHair = new THREE.Mesh(
      new THREE.CapsuleGeometry(headRadius * 0.82, headRadius * (isStudioHuman ? 1.55 : 1.05), 8, 12),
      hairMat
    );
    backHair.position.set(0, -headRadius * (isStudioHuman ? 0.88 : 0.52), -headRadius * 0.48);
    headGroup.add(backHair);
    for (const sx of [-1, 1]) {
      const lock = new THREE.Mesh(
        new THREE.CapsuleGeometry(headRadius * 0.2, headRadius * 0.95, 5, 8),
        hairMat
      );
      lock.position.set(sx * headRadius * 0.88, -headRadius * 0.42, headRadius * 0.18);
      headGroup.add(lock);
    }
  } else if (character.hairStyle === 'bob') {
    const bobHair = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 0.95, headRadius * 1.12, headRadius * 0.95, 16),
      hairMat
    );
    bobHair.position.set(0, -headRadius * 0.14, -headRadius * 0.28);
    headGroup.add(bobHair);
  } else if (character.hairStyle === 'twin') {
    for (const sx of [-1, 1]) {
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(headRadius * 0.14, headRadius * 0.05, 6, 12),
        matteMat('#F43F5E', 0.45)
      );
      tie.position.set(sx * headRadius * 0.96, headRadius * 0.24, -headRadius * 0.24);
      tie.rotation.y = sx * 0.6;
      const tail = new THREE.Mesh(
        new THREE.CapsuleGeometry(headRadius * 0.26, headRadius * 0.88, 6, 10),
        hairMat
      );
      tail.position.set(sx * headRadius * 1.16, -headRadius * 0.24, -headRadius * 0.28);
      tail.rotation.z = sx * -0.26;
      headGroup.add(tie, tail);
    }
  } else {
    // Short neat back taper
    const backShort = new THREE.Mesh(
      new THREE.SphereGeometry(headRadius * 0.98, 14, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.55),
      hairMat
    );
    backShort.position.set(0, 0, -headRadius * 0.16);
    headGroup.add(backShort);
  }

  // Hats & accessories
  if (character.hat === 'straw') {
    const strawMat = matteMat('#FDE047', 0.82, 0.02);
    const crownMat = matteMat('#FACC15', 0.8, 0.02);
    const bandMat = matteMat('#DC2626', 0.55);
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 1.72, headRadius * 1.82, headRadius * 0.12, 24),
      strawMat
    );
    brim.position.y = headRadius * 0.86;
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 0.86, headRadius * 1.02, headRadius * 0.55, 20),
      crownMat
    );
    crown.position.y = headRadius * 1.16;
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(headRadius * 1.03, headRadius * 1.03, headRadius * 0.15, 20),
      bandMat
    );
    band.position.y = headRadius * 0.98;
    headGroup.add(brim, crown, band);
  } else if (character.hat === 'cat') {
    const bandMat = matteMat('#334155', 0.68);
    const earInnerMat = matteMat('#FDA4AF', 0.72);
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(headRadius * 0.96, headRadius * 0.07, 8, 22, Math.PI),
      bandMat
    );
    arc.position.y = headRadius * 0.48;
    headGroup.add(arc);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(
        new THREE.ConeGeometry(headRadius * 0.3, headRadius * 0.56, 6),
        bandMat
      );
      ear.position.set(sx * headRadius * 0.62, headRadius * 1.16, 0);
      ear.rotation.z = sx * -0.28;
      const inner = new THREE.Mesh(
        new THREE.ConeGeometry(headRadius * 0.16, headRadius * 0.34, 6),
        earInnerMat
      );
      inner.position.set(sx * headRadius * 0.62, headRadius * 1.13, headRadius * 0.08);
      inner.rotation.z = sx * -0.28;
      headGroup.add(ear, inner);
    }
  } else if (character.hat === 'flower') {
    const petalMat = matteMat('#EC4899', 0.48);
    const centerMat = glowMat('#FEF08A', '#FACC15', 0.45, 0.35);
    const cluster = new THREE.Group();
    cluster.position.set(headRadius * 0.72, headRadius * 0.86, headRadius * 0.36);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.15, 8, 8), petalMat);
      petal.position.set(Math.cos(a) * headRadius * 0.16, Math.sin(a) * headRadius * 0.16, 0);
      petal.scale.set(1.1, 1.1, 0.6);
      cluster.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.12, 8, 8), centerMat);
    cluster.add(core);
    headGroup.add(cluster);
  }
}

/**
 * 8A. Realistic Human-Proportion PBR 3D Character for the 3D Dressing Room Studio
 *     Supports Male/Female silhouette, 4 distinct outfits, idle AnimationMixer clip,
 *     and serves as an instant zero-404 fallback when .glb assets are absent.
 */
export function buildStudioCharacter3D(
  character: Pick<
    CharacterConfig,
    'gender' | 'skinTone' | 'hairStyle' | 'hairColor' | 'outfitStyle' | 'outfitColor' | 'hat'
  >
): {
  root: THREE.Group;
  idleClip: THREE.AnimationClip;
} {
  const root = new THREE.Group();
  root.name = 'StudioCharacterRoot';

  const rig = new THREE.Group();
  rig.name = 'StudioRig';
  root.add(rig);

  const isMale = character.gender === 'male';
  const outfitColor = character.outfitColor || '#3B82F6';
  const skinMat = matteMat(character.skinTone || '#F5CBA7', 0.62, 0.02);
  const hairMat = matteMat(character.hairColor || '#5C3A21', 0.68, 0.06);
  const outfitMat = new THREE.MeshStandardMaterial({
    color: outfitColor,
    roughness: character.outfitStyle === 'royal' ? 0.32 : 0.68,
    metalness: character.outfitStyle === 'royal' ? 0.3 : 0.05,
  });
  const denimMat = matteMat(character.outfitStyle === 'overall' ? outfitColor : '#1E3A8A', 0.78, 0.04);
  const whiteShirtMat = matteMat('#FAF7F2', 0.72, 0.02);
  const plaidMat = new THREE.MeshStandardMaterial({
    map: getPlaidShirtTexture(),
    roughness: 0.76,
    metalness: 0.02,
  });
  const leatherMat = matteMat('#7C3F1D', 0.64, 0.08);
  const darkLeatherMat = matteMat('#432212', 0.7, 0.1);
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#92400E',
    emissiveIntensity: 0.14,
    roughness: 0.22,
    metalness: 0.88,
  });
  const shoeMat =
    character.outfitStyle === 'casual'
      ? matteMat('#0F172A', 0.58, 0.08)
      : character.outfitStyle === 'royal'
      ? matteMat('#581C87', 0.45, 0.25)
      : leatherMat;

  // Dimensions tuned for human proportion (~1.82m tall)
  const shoulderW = isMale ? 0.46 : 0.37;
  const hipW = isMale ? 0.32 : 0.35;
  const torsoTopR = isMale ? 0.21 : 0.165;
  const torsoBotR = isMale ? 0.175 : 0.155;
  const torsoH = isMale ? 0.56 : 0.52;
  const legSpread = isMale ? 0.115 : 0.1;

  // Pelvis / Hips
  const pelvis = new THREE.Group();
  pelvis.name = 'Pelvis';
  pelvis.position.y = 0.86;
  rig.add(pelvis);

  const hipMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoBotR, hipW * 0.52, 0.2, 16),
    character.outfitStyle === 'overall'
      ? denimMat
      : character.outfitStyle === 'casual'
      ? denimMat
      : character.outfitStyle === 'explorer'
      ? darkLeatherMat
      : outfitMat
  );
  hipMesh.position.y = 0.02;
  pelvis.add(hipMesh);

  // Legs + Boots / Sneakers
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * legSpread, -0.02, 0);

    const pantMat =
      character.outfitStyle === 'overall' || character.outfitStyle === 'casual'
        ? denimMat
        : character.outfitStyle === 'explorer'
        ? leatherMat
        : matteMat('#1E1B4B', 0.55, 0.15);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isMale ? 0.084 : 0.076, 0.34, 6, 12),
      pantMat
    );
    thigh.position.y = -0.22;
    leg.add(thigh);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(isMale ? 0.072 : 0.064, 0.32, 6, 12),
      character.outfitStyle === 'explorer' ? darkLeatherMat : pantMat
    );
    shin.position.y = -0.58;
    leg.add(shin);

    // Boot / Sneaker
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.11, 0.25),
      shoeMat
    );
    shoe.position.set(0, -0.785, 0.04);
    leg.add(shoe);

    if (character.outfitStyle === 'casual') {
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.036, 0.265), whiteShirtMat);
      sole.position.set(0, -0.826, 0.04);
      leg.add(sole);
    } else if (character.outfitStyle === 'explorer') {
      const bootCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.08, 0.09, 12), leatherMat);
      bootCuff.position.set(0, -0.48, 0);
      leg.add(bootCuff);
    } else if (character.outfitStyle === 'royal') {
      const goldTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 12), goldMat);
      goldTrim.position.set(0, -0.72, 0);
      leg.add(goldTrim);
    }

    pelvis.add(leg);
  }

  // Torso (Animated breathing node)
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'Torso';
  torsoGroup.position.set(0, 0.1, 0);
  pelvis.add(torsoGroup);

  const baseTorsoMat =
    character.outfitStyle === 'overall'
      ? plaidMat
      : character.outfitStyle === 'casual'
      ? whiteShirtMat
      : character.outfitStyle === 'explorer'
      ? leatherMat
      : outfitMat;

  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoTopR, torsoBotR, torsoH, 18),
    baseTorsoMat
  );
  chest.position.y = torsoH / 2;
  chest.scale.set(1.12, 1, 0.78);
  torsoGroup.add(chest);

  // Outfit-specific 3D layering
  if (character.outfitStyle === 'overall') {
    // Denim bib + straps + brass buckles + front pocket
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.08), denimMat);
    bib.position.set(0, 0.26, torsoTopR * 0.68);
    torsoGroup.add(bib);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.025), denimMat);
    pocket.position.set(0, 0.24, torsoTopR * 0.85);
    torsoGroup.add(pocket);

    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.26), denimMat);
      strap.position.set(sx * 0.095, 0.44, 0);
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.03), goldMat);
      buckle.position.set(sx * 0.095, 0.36, torsoTopR * 0.74);
      torsoGroup.add(strap, buckle);
    }
  } else if (character.outfitStyle === 'casual') {
    // Open modern jacket sides + collar + belt
    for (const sx of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.145, torsoH * 0.96, 0.26), outfitMat);
      panel.position.set(sx * 0.125, torsoH * 0.49, -0.01);
      torsoGroup.add(panel);
    }
    const backPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, torsoH * 0.96, 0.12), outfitMat);
    backPanel.position.set(0, torsoH * 0.49, -0.09);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18, Math.PI * 1.45), outfitMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = -Math.PI * 0.22;
    collar.position.set(0, torsoH + 0.01, 0);
    torsoGroup.add(backPanel, collar);
  } else if (character.outfitStyle === 'explorer') {
    // Leather armor breastplate + utility belt + shoulder cape
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.26), darkLeatherMat);
    plate.position.set(0, 0.33, 0.015);
    torsoGroup.add(plate);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(torsoBotR * 1.12, torsoBotR * 1.14, 0.075, 18), darkLeatherMat);
    belt.scale.set(1.12, 1, 0.8);
    belt.position.y = 0.04;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.04), goldMat);
    buckle.position.set(0, 0.04, torsoBotR * 0.88);
    torsoGroup.add(belt, buckle);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), darkLeatherMat);
      pauldron.position.set(sx * (shoulderW * 0.52), torsoH - 0.03, 0);
      pauldron.scale.set(1.1, 0.72, 1.0);
      torsoGroup.add(pauldron);
    }

    // Flowing back cape
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.76, 0.035), outfitMat);
    cape.position.set(0, 0.14, -0.18);
    cape.rotation.x = 0.14;
    torsoGroup.add(cape);
  } else {
    // Royal Gold-Trimmed Suit / Tunic
    const frontPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.06, torsoH * 0.94, 0.04), goldMat);
    frontPlacket.position.set(0, torsoH * 0.48, torsoTopR * 0.74);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(torsoTopR * 1.04, 0.032, 8, 22), goldMat);
    sash.position.set(0, torsoH * 0.48, 0);
    sash.rotation.y = 0.45;
    sash.rotation.x = 0.85;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowMat('#38BDF8', '#0284C7', 0.6, 0.18, 0.4));
    gem.position.set(0, torsoH * 0.8, torsoTopR * 0.82);
    torsoGroup.add(frontPlacket, sash, gem);

    for (const sx of [-1, 1]) {
      const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.055, 0.14), goldMat);
      epaulet.position.set(sx * (shoulderW * 0.46), torsoH, 0);
      torsoGroup.add(epaulet);
    }

    if (!isMale) {
      // Flared royal skirt hem
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(torsoBotR * 1.05, 0.34, 0.34, 20), outfitMat);
      skirt.position.y = -0.1;
      const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 24), goldMat);
      skirtHem.rotation.x = Math.PI / 2;
      skirtHem.position.y = -0.26;
      torsoGroup.add(skirt, skirtHem);
    }
  }

  // Arms (leftArm & rightArm pivots for gentle idle swing)
  const sleeveMat =
    character.outfitStyle === 'overall'
      ? plaidMat
      : character.outfitStyle === 'casual'
      ? outfitMat
      : character.outfitStyle === 'explorer'
      ? skinMat
      : outfitMat;

  for (const sx of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.name = sx < 0 ? 'LeftArm' : 'RightArm';
    armPivot.position.set(sx * (shoulderW * 0.56), torsoH - 0.06, 0);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(isMale ? 0.064 : 0.054, 0.2, 6, 10),
      sleeveMat
    );
    upperArm.position.y = -0.13;
    armPivot.add(upperArm);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(isMale ? 0.054 : 0.046, 0.2, 6, 10),
      character.outfitStyle === 'explorer' ? darkLeatherMat : character.outfitStyle === 'overall' ? skinMat : sleeveMat
    );
    forearm.position.y = -0.35;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(isMale ? 0.056 : 0.048, 10, 10), skinMat);
    hand.position.y = -0.5;
    armPivot.add(hand);

    armPivot.rotation.z = sx * 0.11;
    torsoGroup.add(armPivot);
  }

  // Neck + Sculpted PBR Head
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.12, 12), skinMat);
  neck.position.y = torsoH + 0.05;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.name = 'Head';
  headGroup.position.y = torsoH + 0.26;
  torsoGroup.add(headGroup);

  const headRadius = 0.215;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 22, 20), skinMat);
  skull.scale.set(isMale ? 0.96 : 0.94, 1.05, 0.98);
  headGroup.add(skull);

  // Subtle nose & ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.055, 8), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.015, headRadius * 0.98);
  headGroup.add(nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), skinMat);
    ear.position.set(sx * headRadius * 0.94, -0.01, 0);
    ear.scale.set(0.55, 1.0, 0.8);
    headGroup.add(ear);
  }

  // Eyes, highlights, eyebrows & soft mouth
  const eyeWhiteMat = matteMat('#FFFFFF', 0.25);
  const irisMat = matteMat(isMale ? '#1E293B' : '#312E81', 0.15, 0.1);
  const browMat = hairMat;
  const mouthMat = matteMat(isMale ? '#B45309' : '#FB7185', 0.55);

  for (const sx of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeWhiteMat);
    sclera.position.set(sx * 0.075, 0.025, headRadius * 0.88);
    sclera.scale.set(1.05, isMale ? 0.82 : 1.0, 0.55);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), irisMat);
    pupil.position.set(sx * 0.075, 0.025, headRadius * 0.96);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.016, 0.02), browMat);
    brow.position.set(sx * 0.076, 0.075, headRadius * 0.9);
    brow.rotation.z = sx * (isMale ? -0.08 : 0.06);
    headGroup.add(sclera, pupil, brow);

    if (!isMale) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), matteMat('#FDA4AF', 0.82));
      blush.position.set(sx * 0.115, -0.025, headRadius * 0.82);
      blush.scale.set(1.2, 0.65, 0.4);
      headGroup.add(blush);
    }
  }

  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 12, Math.PI), mouthMat);
  smile.position.set(0, -0.068, headRadius * 0.9);
  smile.rotation.x = Math.PI * 0.92;
  headGroup.add(smile);

  addHairAndHatMeshes(headGroup, character, hairMat, headRadius, true);

  enableShadows(root, true, true);

  // Real THREE.AnimationClip for THREE.AnimationMixer (smooth idle breathing & gentle sway)
  const times = [0, 1.3, 2.6];
  const torsoPosTrack = new THREE.VectorKeyframeTrack(
    'Torso.position',
    times,
    [0, 0.1, 0, 0, 0.122, 0, 0, 0.1, 0]
  );
  const torsoScaleTrack = new THREE.VectorKeyframeTrack(
    'Torso.scale',
    times,
    [1, 1, 1, 1.022, 1.01, 1.025, 1, 1, 1]
  );
  const headRotTrack = new THREE.NumberKeyframeTrack(
    'Head.rotation[y]',
    [0, 1.3, 2.6, 3.9, 5.2],
    [0, 0.055, 0, -0.055, 0]
  );
  const leftArmTrack = new THREE.NumberKeyframeTrack(
    'LeftArm.rotation[x]',
    times,
    [-0.03, 0.045, -0.03]
  );
  const rightArmTrack = new THREE.NumberKeyframeTrack(
    'RightArm.rotation[x]',
    times,
    [0.045, -0.03, 0.045]
  );

  const idleClip = new THREE.AnimationClip('StudioIdleBreathing', 5.2, [
    torsoPosTrack,
    torsoScaleTrack,
    headRotTrack,
    leftArmTrack,
    rightArmTrack,
  ]);

  return { root, idleClip };
}

/**
 * 8B. Cute Chibi 3D Character (In-Farm Player & NPCs) + 3D Aura Attachment
 */
export function buildChibiCharacter3D(
  character: Pick<
    CharacterConfig,
    'gender' | 'skinTone' | 'hairStyle' | 'hairColor' | 'outfitStyle' | 'outfitColor' | 'hat'
  >,
  equippedAura: CharacterAuraId | null,
  shadowTex: THREE.Texture
): {
  root: THREE.Group;
  rig: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  auraGroup: THREE.Group | null;
} {
  const root = new THREE.Group();
  addShadowDisc(root, 0.62, shadowTex);

  const rig = new THREE.Group();
  root.add(rig);

  const isMale = character.gender === 'male';
  const skinMat = matteMat(character.skinTone || '#FCD5B5', 0.68, 0.02);
  const outfitColor = character.outfitColor || '#2563EB';
  const outfitMat = matteMat(
    outfitColor,
    character.outfitStyle === 'royal' ? 0.35 : 0.72,
    character.outfitStyle === 'royal' ? 0.35 : 0.04
  );
  const hairMat = matteMat(character.hairColor || '#4A2C1D', 0.75, 0.04);
  const shoeMat = matteMat('#5C3A21', 0.78);
  const eyeMat = matteMat('#1E293B', 0.2, 0.1);
  const cheekMat = matteMat('#FB7185', 0.8);

  // Cute stubby legs
  const legGeo = new THREE.CapsuleGeometry(0.1, 0.16, 4, 8);
  const leftLeg = new THREE.Mesh(legGeo, shoeMat);
  leftLeg.position.set(-0.15, 0.18, 0);
  const rightLeg = new THREE.Mesh(legGeo, shoeMat);
  rightLeg.position.set(0.15, 0.18, 0);
  rig.add(leftLeg, rightLeg);

  // Plump rounded torso (subtle gender shoulder width)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(isMale ? 0.295 : 0.275, 0.24, 6, 12),
    character.outfitStyle === 'casual' ? matteMat('#F8FAFC', 0.72) : outfitMat
  );
  torso.position.y = 0.58;
  rig.add(torso);

  if (character.outfitStyle === 'overall') {
    const bib = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.25, 0.12),
      new THREE.MeshStandardMaterial({ map: getPlaidShirtTexture(), roughness: 0.78 })
    );
    bib.position.set(0, 0.62, 0.23);
    rig.add(bib);
  } else if (character.outfitStyle === 'casual') {
    for (const sx of [-0.18, 0.18]) {
      const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.32), outfitMat);
      jacket.position.set(sx, 0.58, -0.02);
      rig.add(jacket);
    }
  } else if (character.outfitStyle === 'explorer') {
    const cape = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.06), outfitMat);
    cape.position.set(0, 0.54, -0.28);
    cape.rotation.x = 0.18;
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 12), matteMat('#432212', 0.7));
    belt.position.y = 0.45;
    rig.add(cape, belt);
  } else if (character.outfitStyle === 'royal') {
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(0.29, 0.045, 6, 18),
      glowMat('#FACC15', '#CA8A04', 0.35, 0.25, 0.85)
    );
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.52;
    rig.add(sash);
  }

  // Cute stubby arms
  const armGeo = new THREE.CapsuleGeometry(0.085, 0.18, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, skinMat);
  leftArm.position.set(-0.36, 0.6, 0);
  leftArm.rotation.z = 0.25;
  const rightArm = new THREE.Mesh(armGeo, skinMat);
  rightArm.position.set(0.36, 0.6, 0);
  rightArm.rotation.z = -0.25;
  rig.add(leftArm, rightArm);

  // Big Chibi Head (super cute rounded style!)
  const chibiHeadGroup = new THREE.Group();
  chibiHeadGroup.position.y = 1.18;
  rig.add(chibiHeadGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 16), skinMat);
  head.scale.set(1.06, 0.96, 1.0);
  chibiHeadGroup.add(head);

  // Eyes & rosy cheeks (+Z front facing)
  for (const sx of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat);
    eye.position.set(sx, 0, 0.37);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), cheekMat);
    cheek.position.set(sx * 1.45, -0.09, 0.35);
    cheek.scale.set(1.2, 0.75, 0.5);
    chibiHeadGroup.add(eye, cheek);
  }

  addHairAndHatMeshes(chibiHeadGroup, character, hairMat, 0.42, false);

  // 3D Cosmic Aura Attachment
  let auraGroup: THREE.Group | null = null;
  if (equippedAura) {
    auraGroup = createCharacterAura3D(equippedAura);
    root.add(auraGroup);
  }

  enableShadows(rig, true, true);
  return { root, rig, leftLeg, rightLeg, leftArm, rightArm, auraGroup };
}

export function createCharacterAura3D(auraId: CharacterAuraId): THREE.Group {
  const g = new THREE.Group();

  if (auraId === 'heavenly_wings') {
    const wingMat = glowMat('#FEF9C3', '#FACC15', 0.9, 0.2, 0.35);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 32), wingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.06), wingMat);
      wing.position.set(side * 0.65, 0.82, -0.35);
      wing.rotation.y = side * -0.4;
      wing.rotation.z = side * 0.22;
      wing.userData.wingSide = side;
      g.add(wing);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 24), wingMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.88;
    g.add(halo);
  } else if (auraId === 'solar_halo') {
    const sunMat = glowMat('#FB923C', '#F97316', 1.0, 0.2, 0.5);
    const goldMat = glowMat('#FDE047', '#FACC15', 0.95, 0.2, 0.6);

    const groundRing = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 8, 32), sunMat);
    groundRing.rotation.x = Math.PI / 2;
    groundRing.position.y = 0.08;
    g.add(groundRing);

    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.035, 8, 32), goldMat);
    orbitRing.position.y = 0.88;
    orbitRing.rotation.x = 0.65;
    orbitRing.userData.spinAura = true;
    g.add(orbitRing);
  } else if (auraId === 'dark_lightning') {
    const voidMat = glowMat('#C084FC', '#9333EA', 1.15, 0.18, 0.55);
    const groundRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.05, 8, 32), voidMat);
    groundRing.rotation.x = Math.PI / 2;
    groundRing.position.y = 0.08;
    g.add(groundRing);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), voidMat);
      shard.position.set(Math.cos(a) * 0.68, 0.72 + (i % 2) * 0.35, Math.sin(a) * 0.68);
      shard.scale.set(0.6, 1.8, 0.6);
      shard.userData.orbitShard = i;
      g.add(shard);
    }
  }

  return g;
}

export function buildNpcCharacter3D(persona: NpcPersona, shadowTex: THREE.Texture): THREE.Group {
  const { root } = buildChibiCharacter3D(
    {
      gender: 'female',
      skinTone: '#FCD5B5',
      hairStyle: 'bob',
      hairColor: persona.hairColor,
      outfitStyle: 'casual',
      outfitColor: persona.outfitColor,
      hat: persona.hat,
    },
    null,
    shadowTex
  );
  return root;
}

/**
 * 9. Cute Chibi 3D Animals (All 13 Species + Cosmic Rarity Aura Rings)
 */
export function buildChibiPet3D(
  species: AnimalSpeciesId,
  rarity: AnimalRarity | undefined,
  isBaby: boolean,
  shadowTex: THREE.Texture
): { root: THREE.Group; rig: THREE.Group; auraRing: THREE.Mesh | null } {
  const root = new THREE.Group();
  const normRarity = rarity ?? 'Common';
  const sizeBoost =
    normRarity === 'godSSS'
      ? 1.38
      : normRarity === 'godSS'
      ? 1.24
      : normRarity === 'godS'
      ? 1.14
      : normRarity === 'God'
      ? 1.08
      : isBaby
      ? 0.85
      : 0.98;

  addShadowDisc(root, 0.5 * sizeBoost, shadowTex);

  const rig = new THREE.Group();
  rig.scale.setScalar(sizeBoost);
  root.add(rig);

  const colorMap: Record<AnimalSpeciesId, { body: string; accent: string }> = {
    pig: { body: '#F9A8D4', accent: '#EC4899' },
    sheep: { body: '#FFFBEB', accent: '#CBD5E1' },
    chick: { body: '#FDE047', accent: '#F97316' },
    cow: { body: '#FFFFFF', accent: '#334155' },
    bunny: { body: '#F5F3FF', accent: '#C084FC' },
    fire_dragon: { body: '#EF4444', accent: '#F59E0B' },
    phoenix: { body: '#F97316', accent: '#FDE047' },
    qilin: { body: '#10B981', accent: '#FACC15' },
    sun_god: { body: '#FACC15', accent: '#DC2626' },
    primal_beast: { body: '#7C3AED', accent: '#F43F5E' },
    lightning_sovereign: { body: '#FBBF24', accent: '#38BDF8' },
    cosmic_emperor: { body: '#6D28D9', accent: '#E879F9' },
    astral_deity: { body: '#EC4899', accent: '#38BDF8' },
  };

  const pal = colorMap[species] ?? colorMap.pig;
  const isDivine =
    normRarity === 'God' ||
    normRarity === 'godS' ||
    normRarity === 'godSS' ||
    normRarity === 'godSSS';

  const bodyMat = isDivine
    ? glowMat(pal.body, pal.accent, 0.25, 0.4, 0.25)
    : matteMat(pal.body, 0.72, 0.04);
  const accentMat = isDivine
    ? glowMat(pal.accent, pal.accent, 0.55, 0.3, 0.45)
    : matteMat(pal.accent, 0.68, 0.06);
  const eyeMat = matteMat('#0F172A', 0.2);

  // Cute plump chibi body
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), bodyMat);
  body.position.y = 0.32;
  body.scale.set(1.05, 0.92, 1.18);
  rig.add(body);

  // Big cute round head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), bodyMat);
  head.position.set(0, 0.56, 0.2);
  rig.add(head);

  // Eyes
  for (const sx of [-0.11, 0.11]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
    eye.position.set(sx, 0.58, 0.44);
    rig.add(eye);
  }

  // Cute stubby legs
  for (const lx of [-0.16, 0.16]) {
    for (const lz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.08, 4, 6), accentMat);
      leg.position.set(lx, 0.09, lz);
      rig.add(leg);
    }
  }

  // Species traits (snouts, beaks, tall bunny ears, cow horns, mythical dragon/phoenix/deity wings & halos)
  if (species === 'pig') {
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.08, 10), accentMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 0.52, 0.47);
    rig.add(snout);
  } else if (species === 'chick' || species === 'phoenix') {
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 6), accentMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.53, 0.48);
    rig.add(beak);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), accentMat);
    crest.position.set(0, 0.86, 0.18);
    rig.add(crest);
  } else if (species === 'bunny') {
    for (const sx of [-0.11, 0.11]) {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.24, 4, 8), bodyMat);
      ear.position.set(sx, 0.92, 0.16);
      ear.rotation.z = sx > 0 ? -0.15 : 0.15;
      rig.add(ear);
    }
  } else if (species === 'sheep') {
    for (const [fx, fy, fz] of [
      [0, 0.42, -0.22],
      [-0.24, 0.36, 0],
      [0.24, 0.36, 0],
    ] as Array<[number, number, number]>) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bodyMat);
      puff.position.set(fx, fy, fz);
      rig.add(puff);
    }
  } else if (species === 'cow') {
    for (const sx of [-0.15, 0.15]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 6), matteMat('#FDE047', 0.5));
      horn.position.set(sx, 0.84, 0.18);
      rig.add(horn);
    }
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), accentMat);
    spot.position.set(0.2, 0.38, -0.05);
    rig.add(spot);
  }

  // Mythical / Divine Wings & Horns
  if (
    species === 'fire_dragon' ||
    species === 'phoenix' ||
    species === 'astral_deity' ||
    species === 'cosmic_emperor' ||
    species === 'lightning_sovereign'
  ) {
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.24, 0.05), accentMat);
      wing.position.set(side * 0.4, 0.5, -0.08);
      wing.rotation.y = side * -0.45;
      wing.rotation.z = side * 0.3;
      rig.add(wing);
    }
  }

  // Floating 3D Cosmic Aura Ring around Legendary+ / God+ pets
  let auraRing: THREE.Mesh | null = null;
  if (
    normRarity === 'Legendary' ||
    normRarity === 'God' ||
    normRarity === 'godS' ||
    normRarity === 'godSS' ||
    normRarity === 'godSSS'
  ) {
    const auraColor =
      normRarity === 'godSSS'
        ? '#EC4899'
        : normRarity === 'godSS'
        ? '#A855F7'
        : normRarity === 'godS'
        ? '#FACC15'
        : normRarity === 'God'
        ? '#F97316'
        : '#FDE047';
    auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.54 * sizeBoost, 0.04, 8, 28),
      glowMat(auraColor, auraColor, 1.0, 0.2, 0.5)
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.08;
    root.add(auraRing);
  }

  enableShadows(rig, true, true);
  return { root, rig, auraRing };
}
