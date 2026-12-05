import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createSafeGltfLoader } from './safeGltfLoader';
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
import { FantasyPetRig3D, buildFantasyPet3D } from './battleEntities3D';

export const TILE_3D_SIZE = 2.0;

export type VisualCropType =
  | CropId
  | 'cabbage'
  | 'pumpkin'
  | 'lotus'
  | 'wheat'
  | 'sunflower'
  | 'berry';

export type WorldSurfaceKind = 'grass' | 'soil' | 'wood' | 'stone' | 'terracotta';

interface WorldPbrTexSet {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const worldPbrCache = new Map<WorldSurfaceKind, WorldPbrTexSet>();
let magicDustSpriteTex: THREE.CanvasTexture | null = null;

function makeWorldCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d')!];
}

function finalizeDataMap(canvas: HTMLCanvasElement, repeatX = 2, repeatY = 2): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural PBR bumpMap & roughnessMap for grass, tilled soil, oak wood, chiseled stone, and roof tiles
 */
export function getWorldPbrTextures(kind: WorldSurfaceKind): WorldPbrTexSet {
  const cached = worldPbrCache.get(kind);
  if (cached) return cached;

  const size = 256;
  const [bumpC, bCtx] = makeWorldCanvas(size);
  const [roughC, rCtx] = makeWorldCanvas(size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#C8C8C8';
  rCtx.fillRect(0, 0, size, size);

  if (kind === 'grass') {
    for (let i = 0; i < 650; i++) {
      const x = (Math.imul(i + 1, 73856093) >>> 0) % size;
      const y = (Math.imul(i + 1, 19349663) >>> 0) % size;
      const h = 4 + (i % 7);
      bCtx.strokeStyle = i % 2 === 0 ? '#ACACAC' : '#585858';
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + ((i % 3) - 1) * 2, y - h);
      bCtx.stroke();
    }
    rCtx.fillStyle = '#D8D8D8';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'soil') {
    for (let i = 0; i < 900; i++) {
      const x = (Math.imul(i + 7, 83492791) >>> 0) % size;
      const y = (Math.imul(i + 7, 2971215073) >>> 0) % size;
      const r = 1.5 + (i % 4);
      bCtx.fillStyle = i % 3 === 0 ? '#B8B8B8' : i % 3 === 1 ? '#505050' : '#909090';
      bCtx.beginPath();
      bCtx.arc(x, y, r, 0, Math.PI * 2);
      bCtx.fill();
    }
    rCtx.fillStyle = '#E0E0E0';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'wood') {
    bCtx.strokeStyle = '#626262';
    for (let y = 0; y < size; y += 32) {
      bCtx.lineWidth = 3;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
    for (let y = 2; y < size; y += 5) {
      bCtx.strokeStyle = y % 10 === 2 ? '#9C9C9C' : '#707070';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.bezierCurveTo(85, y + Math.sin(y) * 2, 170, y - Math.cos(y) * 2, size, y);
      bCtx.stroke();
    }
    rCtx.fillStyle = '#B8B8B8';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'stone') {
    bCtx.fillStyle = '#9E9E9E';
    bCtx.fillRect(0, 0, size, size);
    bCtx.strokeStyle = '#383838';
    bCtx.lineWidth = 4;
    for (let row = 0; row < 4; row++) {
      const y = row * 64;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
      const offset = (row % 2) * 32;
      for (let col = 0; col < 4; col++) {
        const x = (col * 64 + offset) % size;
        bCtx.beginPath();
        bCtx.moveTo(x, y);
        bCtx.lineTo(x, y + 64);
        bCtx.stroke();
      }
    }
    for (let i = 0; i < 420; i++) {
      const x = (Math.imul(i + 3, 49979687) >>> 0) % size;
      const y = (Math.imul(i + 3, 67867967) >>> 0) % size;
      bCtx.fillStyle = i % 2 === 0 ? '#B8B8B8' : '#787878';
      bCtx.fillRect(x, y, 3, 3);
    }
    rCtx.fillStyle = '#CECECE';
    rCtx.fillRect(0, 0, size, size);
  } else {
    bCtx.strokeStyle = '#484848';
    bCtx.lineWidth = 3;
    for (let y = 0; y < size; y += 32) {
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
      const offset = ((y / 32) % 2) * 16;
      for (let x = offset; x < size; x += 32) {
        bCtx.beginPath();
        bCtx.arc(x + 16, y + 16, 15, 0, Math.PI);
        bCtx.stroke();
      }
    }
    rCtx.fillStyle = '#9A9A9A';
    rCtx.fillRect(0, 0, size, size);
  }

  const repeat = kind === 'grass' ? 2 : 1.5;
  const set: WorldPbrTexSet = {
    bumpMap: finalizeDataMap(bumpC, repeat, repeat),
    roughnessMap: finalizeDataMap(roughC, repeat, repeat),
  };
  worldPbrCache.set(kind, set);
  return set;
}

function getMagicDustSpriteTexture(): THREE.CanvasTexture {
  if (magicDustSpriteTex) return magicDustSpriteTex;
  const [canvas, ctx] = makeWorldCanvas(64);
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(254, 240, 138, 0.85)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  magicDustSpriteTex = tex;
  return tex;
}

export interface MagicDustSystem {
  points: THREE.Points;
  basePositions: Float32Array;
  phases: Float32Array;
  count: number;
}

/**
 * Floating Golden/Arcane Magic Dust Motes drifting through sunlit air (Zero-GC per frame)
 */
export function createMagicDustSystem(options?: {
  count?: number;
  width?: number;
  height?: number;
  depth?: number;
  centerX?: number;
  centerY?: number;
  centerZ?: number;
  colorHex?: string;
  size?: number;
}): MagicDustSystem {
  const count = options?.count ?? 95;
  const width = options?.width ?? 34;
  const height = options?.height ?? 6.5;
  const depth = options?.depth ?? 34;
  const cx = options?.centerX ?? 12;
  const cy = options?.centerY ?? 0.6;
  const cz = options?.centerZ ?? 12;

  const positions = new Float32Array(count * 3);
  const basePositions = new Float32Array(count * 3);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const px = cx + (Math.random() - 0.5) * width;
    const py = cy + Math.random() * height;
    const pz = cz + (Math.random() - 0.5) * depth;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    basePositions[i * 3] = px;
    basePositions[i * 3 + 1] = py;
    basePositions[i * 3 + 2] = pz;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: options?.colorHex ?? '#FEF08A',
    map: getMagicDustSpriteTexture(),
    size: options?.size ?? 0.28,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, basePositions, phases, count };
}

export function updateMagicDustSystem(sys: MagicDustSystem, elapsed: number) {
  const posAttr = sys.points.geometry.getAttribute('position') as THREE.BufferAttribute;
  const arr = posAttr.array as Float32Array;
  for (let i = 0; i < sys.count; i++) {
    const p = sys.phases[i];
    const i3 = i * 3;
    arr[i3] = sys.basePositions[i3] + Math.sin(elapsed * 0.45 + p) * 0.55;
    arr[i3 + 1] = sys.basePositions[i3 + 1] + Math.sin(elapsed * 0.75 + p * 1.3) * 0.42;
    arr[i3 + 2] = sys.basePositions[i3 + 2] + Math.cos(elapsed * 0.4 + p * 0.8) * 0.55;
  }
  posAttr.needsUpdate = true;
}

/**
 * Rounded & Chamfered Beveled Geometry Helper (Zero raw BoxGeometry!).
 * Produces crisp light-catching edges suitable for timber planks, masonry blocks, planters, and frames.
 */
export function makeBeveledExtrudeBox(
  width: number,
  height: number,
  depth: number,
  radius = Math.min(width, depth) * 0.14,
  bevelSize = Math.min(width, height, depth) * 0.08,
  bevelThickness = Math.min(width, height, depth) * 0.08
): THREE.ExtrudeGeometry {
  const safeBevel = Math.max(0.004, Math.min(bevelSize, width * 0.22, depth * 0.22, height * 0.22));
  const safeThick = Math.max(0.004, Math.min(bevelThickness, height * 0.25));
  const w = Math.max(0.02, width - safeBevel * 2);
  const d = Math.max(0.02, depth - safeBevel * 2);
  const r = Math.max(0.003, Math.min(radius, w * 0.42, d * 0.42));
  const hw = w / 2;
  const hd = d / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const extrudeDepth = Math.max(0.01, height - safeThick * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: safeBevel,
    bevelThickness: safeThick,
    curveSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved Tapered Botanical Leaf / Petal Geometry (Cambered & Gently Arched, Zero BoxGeometry).
 */
function makeSculptedLeafGeo(
  length = 0.42,
  width = 0.16,
  arch = 0.08,
  cup = 0.025
): THREE.BufferGeometry {
  const segL = 7;
  const segW = 2;
  const geo = new THREE.PlaneGeometry(width, length, segW, segL);
  geo.translate(0, length * 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / length));
    const taper = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const nx = x * taper;
    const edgeFactor = Math.abs(x) / Math.max(0.001, width * 0.5);
    const nz = Math.sin(t * Math.PI * 0.85) * arch - t * t * (arch * 0.65) + edgeFactor * cup;
    pos.setXYZ(i, nx, y, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Turned Lathe Post / Finial / Baluster Geometry for fences, pillars, and garden borders.
 */
export function makeTurnedPostGeo(
  radius = 0.095,
  height = 0.82,
  withFinial = true
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(radius * 1.15, 0),
    new THREE.Vector2(radius * 1.12, height * 0.14),
    new THREE.Vector2(radius * 0.94, height * 0.2),
    new THREE.Vector2(radius * 0.96, height * 0.78),
  ];
  if (withFinial) {
    pts.push(
      new THREE.Vector2(radius * 1.18, height * 0.83),
      new THREE.Vector2(radius * 1.05, height * 0.92),
      new THREE.Vector2(radius * 0.55, height * 0.98),
      new THREE.Vector2(0.001, height)
    );
  } else {
    pts.push(
      new THREE.Vector2(radius * 0.85, height * 0.95),
      new THREE.Vector2(0.001, height)
    );
  }
  const geo = new THREE.LatheGeometry(pts, 12);
  geo.computeVertexNormals();
  return geo;
}

function pbrSurfaceMat(
  kind: WorldSurfaceKind,
  color: string | number,
  roughness = 0.78,
  metalness = 0.04,
  bumpScale = 0.032
): THREE.MeshStandardMaterial {
  const tex = getWorldPbrTextures(kind);
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap: tex.bumpMap,
    bumpScale,
    roughnessMap: tex.roughnessMap,
  });
}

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

function glassWindowMat(tintHex = '#BAE6FD'): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tintHex,
    emissive: '#FDE68A',
    emissiveIntensity: 0.42,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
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

const sharedGltfLoader = createSafeGltfLoader();

export interface CachedRemoteGltf {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const remoteGltfCache = new Map<string, Promise<CachedRemoteGltf | null>>();

export const WORLD_REMOTE_GLB_URLS = {
  parrot: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Parrot.glb',
    'https://threejs.org/examples/models/gltf/Parrot.glb',
  ],
  flamingo: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Flamingo.glb',
    'https://threejs.org/examples/models/gltf/Flamingo.glb',
  ],
  stork: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Stork.glb',
    'https://threejs.org/examples/models/gltf/Stork.glb',
  ],
  horse: [
    'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Horse.glb',
    'https://threejs.org/examples/models/gltf/Horse.glb',
  ],
  fox: [
    'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Fox/glTF-Binary/Fox.glb',
  ],
  fish: [
    'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/BarramundiFish/glTF-Binary/BarramundiFish.glb',
  ],
  lantern: [
    'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Lantern/glTF-Binary/Lantern.glb',
  ],
} as const;

function loadSingleUrlWithTimeout(url: string, timeoutMs = 4500): Promise<CachedRemoteGltf | null> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    try {
      sharedGltfLoader.load(
        url,
        (gltf) => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          enableGlbPbrShadows(gltf.scene);
          resolve({
            scene: gltf.scene,
            animations: gltf.animations ?? [],
          });
        },
        undefined,
        () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(timer);
          resolve(null);
        }
      );
    } catch {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    }
  });
}

/**
 * Streams a public .glb asset once per key and caches it in memory.
 * Silently returns null if offline or blocked so procedural geometry stays crisp.
 */
export function loadCachedRemoteGltf(
  cacheKey: string,
  urls: readonly string[]
): Promise<CachedRemoteGltf | null> {
  const existing = remoteGltfCache.get(cacheKey);
  if (existing) return existing;

  const promise = (async () => {
    for (const url of urls) {
      const res = await loadSingleUrlWithTimeout(url, 4200);
      if (res) return res;
    }
    return null;
  })();

  remoteGltfCache.set(cacheKey, promise);
  return promise;
}

/**
 * Clones a cached GLTF scene with unique geometry & material instances so local disposal
 * never corrupts the cached template. Centers X/Z and places bottom at y = 0.
 */
export function cloneNormalizedRemoteGltf(
  cached: CachedRemoteGltf,
  targetHeight: number
): THREE.Group {
  const clone = SkeletonUtils.clone(cached.scene) as THREE.Group;
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      if (m.geometry) m.geometry = m.geometry.clone();
      if (Array.isArray(m.material)) {
        m.material = m.material.map((mat) => mat.clone());
      } else if (m.material) {
        m.material = m.material.clone();
      }
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });

  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.y, size.x * 0.85, size.z * 0.85, 0.001);
  const scale = targetHeight / maxDim;
  clone.scale.multiplyScalar(scale);
  clone.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);

  const wrapper = new THREE.Group();
  wrapper.add(clone);
  return wrapper;
}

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
 * 1. Fluffy 3D Cloud Cluster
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
 * 2. Procedural Fantasy-Realistic Valley Terrain & Misty Mountain Ring
 * Uses high-resolution height-displaced terrain geometry with vertex color blending
 * (Emerald Grass -> Mossy Slopes -> Chiseled Rock -> Alpine Snow) + translucent ground mist.
 */
export function createLowPolyMountainRing(centerX: number, centerZ: number, radius: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(centerX, 0, centerZ);

  const outerRadius = radius + 42;
  const innerFlat = Math.max(12, radius * 0.62);
  const segs = 92;
  const terrainGeo = new THREE.PlaneGeometry(outerRadius * 2, outerRadius * 2, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color('#5A983C');
  const cMoss = new THREE.Color('#4B7837');
  const cRock = new THREE.Color('#64748B');
  const cSnow = new THREE.Color('#F8FAFC');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const angle = Math.atan2(z, x);

    let y = -0.35;
    if (r > innerFlat) {
      const t = Math.min(1, (r - innerFlat) / Math.max(8, outerRadius - innerFlat));
      const smoothRise = t * t * (3 - 2 * t);
      const ridgeA = Math.abs(Math.sin(angle * 7 + r * 0.055));
      const ridgeB = Math.sin(angle * 13 - r * 0.08) * 0.5 + 0.5;
      const noiseC = Math.cos(x * 0.14 + z * 0.11) * Math.sin(z * 0.16 - x * 0.09);
      const foothill = (1 - smoothRise * 0.4) * (1.8 + ridgeB * 2.2);
      const mountainH = smoothRise * (6.5 + ridgeA * 14.5 + ridgeB * 7.5 + noiseC * 3.2);
      y = -0.35 + smoothRise * foothill + mountainH;

      // Subtle valley dip on farm-edge south river corridor so river extends cleanly
      if (Math.abs(Math.sin(angle - Math.PI * 0.5)) > 0.94 && r < radius + 12) {
        y *= 0.25;
      }
    }

    pos.setY(i, y);

    // Height-based Biome Vertex Color Blending
    if (y < 2.2) {
      const k = Math.max(0, y / 2.2);
      tmpColor.copy(cGrass).lerp(cMoss, k * 0.65);
    } else if (y < 10.5) {
      const k = Math.min(1, (y - 2.2) / 8.3);
      tmpColor.copy(cMoss).lerp(cRock, k);
    } else {
      const k = Math.min(1, (y - 10.5) / 6.5);
      tmpColor.copy(cRock).lerp(cSnow, k);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const grassTex = getWorldPbrTextures('grass');
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: grassTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.9,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  g.add(terrainMesh);

  // Subtle Drifting Valley Mist Halo along the mountain foothills
  const mistMat = new THREE.MeshBasicMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistRing = new THREE.Mesh(
    new THREE.RingGeometry(radius - 3, radius + 18, 64),
    mistMat
  );
  mistRing.rotation.x = -Math.PI / 2;
  mistRing.position.y = 2.6;
  mistRing.renderOrder = 2;
  g.add(mistRing);

  return g;
}

export interface RiverBridgeResult {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  lotusFlowers: THREE.Group[];
  riverFish: Array<{
    group: THREE.Group;
    mixer?: THREE.AnimationMixer;
    phase: number;
    laneZ: number;
    speed: number;
    dir: number;
    span: number;
    centerX: number;
  }>;
}

/**
 * 3. Scenic Winding River (Transmissive Animated Wave Water) + Curved Arched Wooden Bridge + Swimming Fish
 */
export function createRiverAndBridge(
  bridgeCenterX: number,
  riverCenterZ: number,
  spanWidth: number,
  isSoftwareGl = false
): RiverBridgeResult {
  const group = new THREE.Group();
  const lotusFlowers: THREE.Group[] = [];
  const riverFish: RiverBridgeResult['riverFish'] = [];

  // Concave curved pebble/sand riverbed (Zero BoxGeometry)
  const bedGeo = new THREE.PlaneGeometry(spanWidth, 5.4, 48, 12);
  bedGeo.rotateX(-Math.PI / 2);
  const bedPos = bedGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bedPos.count; i++) {
    const x = bedPos.getX(i);
    const z = bedPos.getZ(i);
    const normZ = z / 2.7; // -1..1
    const trough = -0.68 * Math.max(0, 1 - normZ * normZ) + Math.sin(x * 0.45 + z) * 0.04;
    bedPos.setY(i, trough);
  }
  bedGeo.computeVertexNormals();
  const bedMat = pbrSurfaceMat('stone', '#5C7768', 0.92, 0.03, 0.04);
  const bed = new THREE.Mesh(bedGeo, bedMat);
  bed.position.set(bridgeCenterX, 0.02, riverCenterZ);
  bed.receiveShadow = true;
  group.add(bed);

  // Subdivided Transmissive Flowing Water Surface with animated GPU sine-wave ripples
  const waterGeo = new THREE.PlaneGeometry(spanWidth, 4.7, 72, 16);
  const waterUniforms = { uTime: { value: 0 } };
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#38BDF8',
    emissive: '#0369A1',
    emissiveIntensity: 0.14,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    ior: 1.333,
    transmission: isSoftwareGl ? 0 : 0.84,
    thickness: 0.95,
    attenuationColor: new THREE.Color('#0284C7'),
    attenuationDistance: 2.2,
    transparent: true,
    opacity: isSoftwareGl ? 0.84 : 0.96,
  });

  waterMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.vertexShader =
      'uniform float uTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float w1 = sin(position.x * 0.65 + uTime * 2.15 + position.y * 0.9) * 0.032;
        float w2 = cos(position.x * 1.15 - uTime * 1.65 + position.y * 1.4) * 0.018;
        transformed.z += w1 + w2;`
      );
  };

  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(bridgeCenterX, 0.02, riverCenterZ);
  waterMesh.receiveShadow = true;
  waterMesh.userData.waterUniforms = waterUniforms;
  group.add(waterMesh);

  // Curved Organic Sandy Riverbanks & Smooth Rounded Pebbles (Zero BoxGeometry)
  const bankMat = pbrSurfaceMat('soil', '#D7BC8D', 0.88, 0.02, 0.03);
  const stoneMat = pbrSurfaceMat('stone', '#94A3B8', 0.82, 0.06, 0.04);

  for (const side of [-1, 1]) {
    const bankGeo = new THREE.PlaneGeometry(spanWidth, 1.15, 40, 4);
    bankGeo.rotateX(-Math.PI / 2);
    const bPos = bankGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const bz = bPos.getZ(i);
      const crown = Math.cos((bz / 0.575) * Math.PI * 0.5) * 0.16;
      const meander = Math.sin(bx * 0.35 + side) * 0.04;
      bPos.setY(i, Math.max(-0.08, crown + meander));
    }
    bankGeo.computeVertexNormals();
    const bank = new THREE.Mesh(bankGeo, bankMat);
    bank.position.set(bridgeCenterX, 0.03, riverCenterZ + side * 2.42);
    bank.receiveShadow = true;
    group.add(bank);

    for (let i = -Math.floor(spanWidth / 4); i <= Math.floor(spanWidth / 4); i++) {
      const px = bridgeCenterX + i * 2.1 + ((i * 17) % 5) * 0.25;
      if (Math.abs(px - bridgeCenterX) < 2.2) continue;
      const pebble = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.26 + (Math.abs(i) % 3) * 0.07, 1),
        stoneMat
      );
      pebble.position.set(px, 0.11, riverCenterZ + side * 2.18);
      pebble.scale.set(1.25, 0.55, 0.95);
      pebble.rotation.y = i * 0.8;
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
    const oz = idx % 2 === 0 ? -0.9 : 0.85;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), padMat);
    pad.position.set(bridgeCenterX + ox, 0.04, riverCenterZ + oz);
    group.add(pad);

    const lotus = createCropPlantModel('lotus', 1, true);
    lotus.position.set(bridgeCenterX + ox, 0.06, riverCenterZ + oz);
    lotus.scale.setScalar(0.75);
    group.add(lotus);
    lotusFlowers.push(lotus);
  }

  // Animated Swimming Fish under the translucent river surface (Procedural Koi + Streamed BarramundiFish.glb!)
  const fishColorHex = ['#F97316', '#FACC15', '#38BDF8', '#FB7185'];
  for (let f = 0; f < 4; f++) {
    const fishWrapper = new THREE.Group();
    const laneZ = riverCenterZ + (f % 2 === 0 ? -0.95 : 0.95) + (f - 1.5) * 0.18;
    const dir = f % 2 === 0 ? 1 : -1;
    fishWrapper.position.set(bridgeCenterX + (f - 1.5) * 4.5, -0.18, laneZ);

    // Instant sleek curved procedural Koi fish
    const procFish = new THREE.Group();
    const fMat = matteMat(fishColorHex[f % fishColorHex.length], 0.32, 0.15);
    const fishBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), fMat);
    fishBody.rotation.z = Math.PI / 2;
    fishBody.scale.set(0.8, 1.0, 1.15);
    const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 4), fMat);
    tailFin.rotation.z = -Math.PI / 2;
    tailFin.position.x = -0.22;
    tailFin.scale.set(1, 0.3, 1.2);
    procFish.add(fishBody, tailFin);
    fishWrapper.add(procFish);

    const fishEntry: RiverBridgeResult['riverFish'][number] = {
      group: fishWrapper,
      phase: f * 1.7,
      laneZ,
      speed: 1.45 + (f % 3) * 0.35,
      dir,
      span: Math.min(24, spanWidth * 0.42),
      centerX: bridgeCenterX,
    };
    riverFish.push(fishEntry);
    group.add(fishWrapper);

    // Upgrade asynchronously to remote PBR BarramundiFish.glb
    loadCachedRemoteGltf('barramundi_fish', WORLD_REMOTE_GLB_URLS.fish).then((cached) => {
      if (!cached || !fishWrapper.parent) return;
      const glbFish = cloneNormalizedRemoteGltf(cached, 0.42);
      glbFish.rotation.y = Math.PI / 2;
      fishWrapper.clear();
      fishWrapper.add(glbFish);
      if (cached.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(glbFish);
        mixer.clipAction(cached.animations[0]).play();
        fishEntry.mixer = mixer;
      }
    });
  }

  // Fantasy-Realistic Arched Wooden Bridge crossing the river (Zero BoxGeometry)
  const bridge = new THREE.Group();
  bridge.position.set(bridgeCenterX, 0.05, riverCenterZ);

  const plankMat = pbrSurfaceMat('wood', '#9A6136', 0.78, 0.04, 0.042);
  const railWoodMat = pbrSurfaceMat('wood', '#7C4A26', 0.76, 0.04, 0.042);
  const stonePostMat = pbrSurfaceMat('stone', '#CBD5E1', 0.82, 0.06, 0.048);

  // Curved arched timber under-beams
  for (const bx of [-1.05, 0, 1.05]) {
    const beamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx, 0.04, -2.65),
      new THREE.Vector3(bx, 0.56, 0),
      new THREE.Vector3(bx, 0.04, 2.65),
    ]);
    const beamMesh = new THREE.Mesh(new THREE.TubeGeometry(beamCurve, 18, 0.095, 8, false), railWoodMat);
    bridge.add(beamMesh);
  }

  const plankGeo = makeBeveledExtrudeBox(2.68, 0.14, 0.48, 0.06, 0.025, 0.025);
  const plankCount = 10;
  for (let i = 0; i < plankCount; i++) {
    const t = i / (plankCount - 1) - 0.5;
    const archY = Math.cos(t * Math.PI) * 0.56;
    const zPos = t * 5.05;
    const tiltX = Math.sin(t * Math.PI) * 0.22;

    const plank = new THREE.Mesh(plankGeo, plankMat);
    plank.position.set(0, archY + 0.12, zPos);
    plank.rotation.x = tiltX;
    bridge.add(plank);
  }

  // Turned Bridge Posts, Chiseled Stone Piers, Curved Handrails & Bridgehead Lanterns
  const turnedPostGeo = makeTurnedPostGeo(0.095, 0.88, true);
  const stonePierGeo = makeTurnedPostGeo(0.22, 0.48, true);

  for (const sideX of [-1.24, 1.24]) {
    for (let i = 0; i <= 4; i++) {
      const t = i / 4 - 0.5;
      const archY = Math.cos(t * Math.PI) * 0.56;
      const zPos = t * 5.05;
      const post = new THREE.Mesh(turnedPostGeo, railWoodMat);
      post.position.set(sideX, archY + 0.1, zPos);
      bridge.add(post);

      if (i === 0 || i === 4) {
        const pier = new THREE.Mesh(stonePierGeo, stonePostMat);
        pier.position.set(sideX, archY - 0.04, zPos);
        bridge.add(pier);

        // Streamed Khronos Lantern.glb at south bridge piers
        if (i === 4) {
          const lanternHolder = new THREE.Group();
          lanternHolder.position.set(sideX * 1.25, archY + 0.42, zPos + 0.35);
          const procGlow = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.09, 0.22, 8),
            glowMat('#FEF08A', '#F59E0B', 1.15, 0.2)
          );
          procGlow.position.y = 0.22;
          const procCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 8), matteMat('#334155', 0.45, 0.75));
          procCap.position.y = 0.38;
          lanternHolder.add(procGlow, procCap);
          bridge.add(lanternHolder);

          loadCachedRemoteGltf('khronos_lantern', WORLD_REMOTE_GLB_URLS.lantern).then((cached) => {
            if (!cached || !lanternHolder.parent) return;
            const glbLantern = cloneNormalizedRemoteGltf(cached, 0.65);
            lanternHolder.clear();
            lanternHolder.add(glbLantern);
          });
        }
      }
    }

    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sideX, 0.94, -2.55),
      new THREE.Vector3(sideX, 1.5, 0),
      new THREE.Vector3(sideX, 0.94, 2.55),
    ]);
    const railGeo = new THREE.TubeGeometry(railCurve, 18, 0.062, 8, false);
    const rail = new THREE.Mesh(railGeo, railWoodMat);
    bridge.add(rail);
  }

  enableShadows(bridge, true, true);
  group.add(bridge);

  return { group, waterMesh, lotusFlowers, riverFish };
}

/**
 * Animates the river's GPU ripple shader, bobbing lotus flowers, and swimming river fish.
 */
export function updateRiverAndFish(riverData: RiverBridgeResult, elapsed: number, dt: number) {
  const uniforms = riverData.waterMesh.userData.waterUniforms as
    | { uTime: { value: number } }
    | undefined;
  if (uniforms) {
    uniforms.uTime.value = elapsed;
  }

  for (let i = 0; i < riverData.lotusFlowers.length; i++) {
    riverData.lotusFlowers[i].position.y = 0.06 + Math.sin(elapsed * 2.0 + i * 1.3) * 0.03;
    riverData.lotusFlowers[i].rotation.y = elapsed * 0.4 + i;
  }

  for (let i = 0; i < riverData.riverFish.length; i++) {
    const f = riverData.riverFish[i];
    if (f.mixer) f.mixer.update(dt);
    const cycle = ((elapsed * f.speed + f.phase) % (f.span * 2)) / (f.span * 2);
    const pingPong = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2;
    const movingRight = cycle < 0.5;
    const x = f.centerX - f.span * 0.5 + pingPong * f.span;
    const z = f.laneZ + Math.sin(elapsed * 2.1 + f.phase) * 0.25;
    f.group.position.set(x, -0.16 + Math.sin(elapsed * 3.2 + f.phase) * 0.03, z);
    f.group.rotation.y = movingRight ? 0 : Math.PI;
  }
}

export interface ValleyBirdFlock {
  group: THREE.Group;
  birds: Array<{
    pivot: THREE.Group;
    mixer?: THREE.AnimationMixer;
    leftWing?: THREE.Mesh;
    rightWing?: THREE.Mesh;
    orbitRadius: number;
    orbitSpeed: number;
    baseY: number;
    phase: number;
    centerX: number;
    centerZ: number;
  }>;
}

/**
 * 3B. Animated Flock of Valley Birds (Streams official Three.js Parrot.glb / Flamingo.glb / Stork.glb)
 */
export function createValleyBirdFlock3D(centerX: number, centerZ: number, count = 4): ValleyBirdFlock {
  const group = new THREE.Group();
  const birds: ValleyBirdFlock['birds'] = [];
  const specs: Array<{ key: 'parrot' | 'flamingo' | 'stork'; urls: readonly string[]; color: string }> = [
    { key: 'parrot', urls: WORLD_REMOTE_GLB_URLS.parrot, color: '#EF4444' },
    { key: 'flamingo', urls: WORLD_REMOTE_GLB_URLS.flamingo, color: '#FB7185' },
    { key: 'stork', urls: WORLD_REMOTE_GLB_URLS.stork, color: '#F8FAFC' },
  ];

  const wingGeo = makeSculptedLeafGeo(0.55, 0.24, 0.08, 0.02);
  wingGeo.rotateZ(Math.PI / 2);

  for (let i = 0; i < count; i++) {
    const spec = specs[i % specs.length];
    const pivot = new THREE.Group();

    // Sleek sculpted procedural soaring bird visible immediately
    const procBird = new THREE.Group();
    const bMat = matteMat(spec.color, 0.55, 0.08);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.28, 5, 8), bMat);
    body.rotation.x = Math.PI / 2;
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.14, 6), matteMat('#F59E0B', 0.45));
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.02, 0.24);
    const leftWing = new THREE.Mesh(wingGeo, bMat);
    leftWing.position.set(-0.05, 0.02, 0.02);
    const rightWing = new THREE.Mesh(wingGeo, bMat);
    rightWing.scale.x = -1;
    rightWing.position.set(0.05, 0.02, 0.02);
    procBird.add(body, beak, leftWing, rightWing);
    pivot.add(procBird);

    const birdEntry: ValleyBirdFlock['birds'][number] = {
      pivot,
      leftWing,
      rightWing,
      orbitRadius: 11 + i * 3.8,
      orbitSpeed: 0.26 + (i % 3) * 0.05,
      baseY: 7.5 + (i % 3) * 1.8,
      phase: i * 1.6,
      centerX,
      centerZ,
    };
    birds.push(birdEntry);
    group.add(pivot);

    loadCachedRemoteGltf(spec.key, spec.urls).then((cached) => {
      if (!cached || !pivot.parent) return;
      const glbBird = cloneNormalizedRemoteGltf(cached, 0.95);
      pivot.clear();
      pivot.add(glbBird);
      birdEntry.leftWing = undefined;
      birdEntry.rightWing = undefined;
      if (cached.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(glbBird);
        mixer.clipAction(cached.animations[0]).play();
        birdEntry.mixer = mixer;
      }
    });
  }

  return { group, birds };
}

export function updateValleyBirdFlock(flock: ValleyBirdFlock, dt: number, elapsed: number) {
  for (let i = 0; i < flock.birds.length; i++) {
    const b = flock.birds[i];
    if (b.mixer) b.mixer.update(dt);
    const ang = elapsed * b.orbitSpeed + b.phase;
    const x = b.centerX + Math.cos(ang) * b.orbitRadius;
    const z = b.centerZ + Math.sin(ang) * b.orbitRadius * 0.72;
    const y = b.baseY + Math.sin(elapsed * 1.4 + b.phase) * 0.7;
    b.pivot.position.set(x, y, z);

    const dx = -Math.sin(ang) * b.orbitRadius;
    const dz = Math.cos(ang) * b.orbitRadius * 0.72;
    b.pivot.rotation.y = Math.atan2(dx, dz);

    if (b.leftWing && b.rightWing) {
      const flap = Math.sin(elapsed * 8.5 + b.phase) * 0.48;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
  }
}

/**
 * 4. European Fantasy-Realistic Barn Farmhouse (Evolves with Level, Zero BoxGeometry!)
 */
export function buildFarmHouse3D(level: number, shadowTex: THREE.Texture): THREE.Group {
  const tierInfo = getHouseVisualTierInfo(level);
  const g = new THREE.Group();
  addShadowDisc(g, 2.3, shadowTex);

  const safeLvl = Math.max(1, Math.floor(Number(level) || 1));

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

  const wallMat = pbrSurfaceMat('stone', '#FFFDF5', 0.74, 0.03, 0.018);
  const trimMat = pbrSurfaceMat('wood', '#FFFBEB', 0.62, 0.04, 0.02);
  const roofMat = pbrSurfaceMat('terracotta', roofPalette, 0.52, 0.08, 0.045);
  const woodMat = pbrSurfaceMat('wood', '#8B5A2B', 0.78, 0.04, 0.044);
  const stoneMat = pbrSurfaceMat('stone', '#94A3B8', 0.84, 0.06, 0.05);
  const brickMat = pbrSurfaceMat('stone', '#B91C1C', 0.84, 0.04, 0.045);
  const windowGlassMat = glassWindowMat('#BAE6FD');
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    emissive: '#CA8A04',
    emissiveIntensity: 0.22,
    roughness: 0.25,
    metalness: 0.85,
  });

  // Chamfered stone foundation plinth
  const base = new THREE.Mesh(makeBeveledExtrudeBox(3.42, 0.3, 3.3, 0.2, 0.05, 0.04), stoneMat);
  base.position.y = 0.15;
  g.add(base);

  // Main beveled stucco/timber cottage body
  const wallH = safeLvl >= 2 ? 1.88 : 1.54;
  const body = new THREE.Mesh(makeBeveledExtrudeBox(3.04, wallH, 2.78, 0.16, 0.04, 0.04), wallMat);
  body.position.y = 0.3 + wallH / 2;
  g.add(body);

  // Turned timber corner pillars
  const cornerLogGeo = makeTurnedPostGeo(0.088, wallH + 0.08, false);
  for (const sx of [-1.47, 1.47]) {
    for (const sz of [-1.34, 1.34]) {
      const log = new THREE.Mesh(cornerLogGeo, woodMat);
      log.position.set(sx, 0.28, sz);
      g.add(log);
    }
  }

  // Pitched overlapping terracotta roof slopes + beveled white eaves fascia
  const roofBaseY = 0.3 + wallH;
  const pitchAngle = 0.62;
  const slabGeo = makeBeveledExtrudeBox(1.96, 0.18, 3.22, 0.08, 0.03, 0.025);
  const eaveGeo = makeBeveledExtrudeBox(0.18, 0.22, 3.26, 0.05, 0.02, 0.02);
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(slabGeo, roofMat);
    slab.position.set(side * 0.82, roofBaseY + 0.45, 0);
    slab.rotation.z = -side * pitchAngle;
    g.add(slab);

    const trim = new THREE.Mesh(eaveGeo, trimMat);
    trim.position.set(side * 1.64, roofBaseY - 0.04, 0);
    trim.rotation.z = -side * pitchAngle;
    g.add(trim);
  }

  // Extruded front & back gable + ridge timber
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.5, 0);
  gableShape.lineTo(1.5, 0);
  gableShape.lineTo(0, 1.06);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: 2.74,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  gableGeo.translate(0, 0, -1.37);
  const gable = new THREE.Mesh(gableGeo, wallMat);
  gable.position.y = roofBaseY - 0.02;
  g.add(gable);

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.26, 12), trimMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = roofBaseY + 1.06;
  g.add(ridge);

  // Arched Carved Oak Barn Double Door + Brass Ring Handles
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.46, 0);
  archShape.lineTo(0.46, 0);
  archShape.lineTo(0.46, 0.72);
  archShape.absarc(0, 0.72, 0.46, 0, Math.PI, false);
  archShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.02,
    bevelThickness: 0.02,
  });
  const door = new THREE.Mesh(doorGeo, roofMat);
  door.position.set(0, 0.3, 1.36);
  g.add(door);

  const doorTrim = new THREE.Mesh(
    makeBeveledExtrudeBox(1.06, 1.18, 0.08, 0.12, 0.02, 0.02),
    trimMat
  );
  doorTrim.position.set(0, 0.89, 1.34);
  g.add(doorTrim);

  const xBarGeo = makeBeveledExtrudeBox(0.88, 0.08, 0.05, 0.02, 0.01, 0.01);
  for (const rot of [0.64, -0.64]) {
    const xBar = new THREE.Mesh(xBarGeo, trimMat);
    xBar.position.set(0, 0.78, 1.47);
    xBar.rotation.z = rot;
    g.add(xBar);
  }
  for (const sx of [-0.14, 0.14]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 16), goldMat);
    ring.position.set(sx, 0.75, 1.49);
    g.add(ring);
  }

  // Mullioned Reflective Windows + Flower Planter Boxes with Sculpted Blossoms
  const winFrameGeo = makeBeveledExtrudeBox(0.56, 0.56, 0.09, 0.08, 0.015, 0.015);
  const winGlassGeo = makeBeveledExtrudeBox(0.42, 0.42, 0.06, 0.05, 0.01, 0.01);
  const flowerBoxGeo = makeBeveledExtrudeBox(0.58, 0.16, 0.22, 0.06, 0.02, 0.015);
  const petalPink = matteMat('#EC4899', 0.65);
  const petalGold = matteMat('#FACC15', 0.65);

  for (const sx of [-1.02, 1.02]) {
    const winFrame = new THREE.Mesh(winFrameGeo, trimMat);
    winFrame.position.set(sx, 1.18, 1.38);
    const winGlass = new THREE.Mesh(winGlassGeo, windowGlassMat);
    winGlass.position.set(sx, 1.18, 1.4);
    const mullionV = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6), trimMat);
    mullionV.position.set(sx, 1.18, 1.43);
    const mullionH = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6), trimMat);
    mullionH.rotation.z = Math.PI / 2;
    mullionH.position.set(sx, 1.18, 1.43);
    g.add(winFrame, winGlass, mullionV, mullionH);

    const box = new THREE.Mesh(flowerBoxGeo, woodMat);
    box.position.set(sx, 0.84, 1.46);
    g.add(box);
    for (let f = -1; f <= 1; f++) {
      const bloom = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        f === 0 ? petalGold : petalPink
      );
      bloom.position.set(sx + f * 0.14, 0.96, 1.47);
      bloom.scale.set(1.1, 0.8, 1.0);
      g.add(bloom);
    }
  }

  // Side mullioned windows
  const sideWinGeo = makeBeveledExtrudeBox(0.08, 0.56, 0.68, 0.08, 0.015, 0.015);
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(sideWinGeo, windowGlassMat);
    sw.position.set(side * 1.52, 1.18, 0);
    g.add(sw);
  }

  // Tapered Brick Chimney + Molded Cap + Rising Smoke Puffs
  const chimney = new THREE.Mesh(
    makeBeveledExtrudeBox(0.46, 1.18, 0.46, 0.08, 0.02, 0.02),
    brickMat
  );
  chimney.position.set(-0.85, roofBaseY + 0.85, -0.55);
  const chimneyCap = new THREE.Mesh(
    makeBeveledExtrudeBox(0.58, 0.14, 0.58, 0.08, 0.02, 0.02),
    stoneMat
  );
  chimneyCap.position.set(-0.85, roofBaseY + 1.46, -0.55);
  g.add(chimney, chimneyCap);

  const smokeMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.95,
    transparent: true,
    opacity: 0.55,
  });
  for (let s = 0; s < 3; s++) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14 + s * 0.05, 1), smokeMat);
    puff.position.set(-0.85 + s * 0.09, roofBaseY + 1.72 + s * 0.28, -0.55 - s * 0.04);
    puff.userData.floatSpin = true;
    g.add(puff);
  }

  // Turned Picket Porch Fence in front of house
  const picketGeo = makeTurnedPostGeo(0.055, 0.54, true);
  for (const px of [-1.5, -1.1, -0.7, 0.7, 1.1, 1.5]) {
    const picket = new THREE.Mesh(picketGeo, trimMat);
    picket.position.set(px, 0.14, 1.76);
    g.add(picket);
  }
  const porchRailGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.96, 8);
  for (const rx of [-1.1, 1.1]) {
    const rail = new THREE.Mesh(porchRailGeo, trimMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(rx, 0.46, 1.76);
    g.add(rail);
  }

  // Level 2+: Upper Loft Dormer with Round Glass Window
  if (safeLvl >= 2) {
    const loft = new THREE.Mesh(makeBeveledExtrudeBox(0.84, 0.68, 0.68, 0.12, 0.025, 0.025), wallMat);
    loft.position.set(0, roofBaseY + 0.48, 1.18);
    const loftRoof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.42, 4), roofMat);
    loftRoof.rotation.y = Math.PI / 4;
    loftRoof.position.set(0, roofBaseY + 0.98, 1.18);
    const loftGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16), windowGlassMat);
    loftGlass.rotation.x = Math.PI / 2;
    loftGlass.position.set(0, roofBaseY + 0.48, 1.49);
    g.add(loft, loftRoof, loftGlass);
  }

  // Level 3+: Cylindrical Turret Silo Wing
  if (safeLvl >= 3) {
    const sideTower = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 2.55, 16), wallMat);
    sideTower.position.set(1.55, 1.42, -0.8);
    const sideCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.98, 16), roofMat);
    sideCone.position.set(1.55, 3.08, -0.8);
    g.add(sideTower, sideCone);
  }

  // Level 5+ Milestone Evolution: Grand Spire Tower + Waving Pennant Flag + Golden Aura Rings
  if (safeLvl >= 5) {
    const spireH = 2.6 + Math.min(4, Math.floor(safeLvl / 5)) * 0.45;
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, spireH, 16), wallMat);
    tower.position.set(-1.45, 0.3 + spireH / 2, -0.85);
    const towerBand = new THREE.Mesh(new THREE.CylinderGeometry(0.63, 0.63, 0.16, 16), goldMat);
    towerBand.position.set(-1.45, 0.3 + spireH, -0.85);
    const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.28, 16), roofMat);
    spireRoof.position.set(-1.45, 0.3 + spireH + 0.64, -0.85);
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 8), goldMat);
    flagPole.position.set(-1.45, 0.3 + spireH + 1.56, -0.85);

    // Waving curved pennant flag
    const flagGeo = new THREE.PlaneGeometry(0.5, 0.25, 6, 2);
    const fPos = flagGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      fPos.setZ(i, Math.sin((fx + 0.25) * 9) * 0.045);
    }
    flagGeo.computeVertexNormals();
    const flagMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(-1.2, 0.3 + spireH + 1.84, -0.85);
    g.add(tower, towerBand, spireRoof, flagPole, flag);

    if (tierInfo.hasAura) {
      const auraRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.38, 0.055, 8, 36),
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
 * 5. Fantasy-Realistic Botanical 3D Crop Plants (9 Distinct Curved Forms, Zero BoxGeometry!)
 */
export function createCropPlantModel(
  cropType: VisualCropType,
  progress: number,
  isReady: boolean
): THREE.Group {
  const g = new THREE.Group();
  const growScale = Math.max(0.28, Math.min(1.08, 0.25 + progress * 0.83));

  const leafGreen = matteMat('#22C55E', 0.65, 0.03);
  const darkLeaf = matteMat('#15803D', 0.7, 0.03);
  const curvedLeafGeo = makeSculptedLeafGeo(0.36, 0.14, 0.09, 0.02);

  if (cropType === 'carrot') {
    const offsets: Array<[number, number]> = [
      [-0.25, -0.2],
      [0.24, -0.18],
      [-0.18, 0.25],
      [0.26, 0.24],
    ];
    const carrotMat = matteMat('#F97316', 0.5, 0.05);
    const rootProfile = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, -0.12),
        new THREE.Vector2(0.09, 0.04),
        new THREE.Vector2(0.14, 0.14),
        new THREE.Vector2(0.08, 0.17),
        new THREE.Vector2(0.001, 0.18),
      ],
      12
    );
    for (const [ox, oz] of offsets) {
      const cluster = new THREE.Group();
      cluster.position.set(ox, 0, oz);
      const root = new THREE.Mesh(rootProfile, carrotMat);
      cluster.add(root);

      for (let f = 0; f < 4; f++) {
        const frond = new THREE.Mesh(curvedLeafGeo, f % 2 === 0 ? leafGreen : darkLeaf);
        frond.position.y = 0.14;
        frond.rotation.y = (f / 4) * Math.PI * 2;
        frond.rotation.x = 0.35;
        frond.scale.set(0.85, 0.95, 0.9);
        cluster.add(frond);
      }
      g.add(cluster);
    }
  } else if (cropType === 'cabbage') {
    // Lush layered concentric cupped cabbage rosettes around crisp pale-green heart
    const heartMat = matteMat('#BBF7D0', 0.58, 0.02);
    const midLeafMat = matteMat('#4ADE80', 0.64, 0.02);
    const outerLeafMat = matteMat('#16A34A', 0.68, 0.03);
    const cupPetalGeo = new THREE.SphereGeometry(0.28, 12, 10, 0, Math.PI * 0.88, 0.25, Math.PI * 0.62);

    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), heartMat);
    heart.position.y = 0.2;
    heart.scale.set(1.05, 0.92, 1.05);
    g.add(heart);

    for (let ring = 0; ring < 2; ring++) {
      const count = ring === 0 ? 5 : 6;
      const mat = ring === 0 ? midLeafMat : outerLeafMat;
      const sc = ring === 0 ? 0.95 : 1.24;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ring * 0.45;
        const leaf = new THREE.Mesh(cupPetalGeo, mat);
        leaf.position.set(Math.cos(a) * (0.04 + ring * 0.06), 0.18 - ring * 0.02, Math.sin(a) * (0.04 + ring * 0.06));
        leaf.rotation.y = -a + Math.PI * 0.45;
        leaf.rotation.z = ring === 0 ? 0.28 : 0.62;
        leaf.scale.setScalar(sc);
        g.add(leaf);
      }
    }
  } else if (cropType === 'corn') {
    const offsets: Array<[number, number]> = [
      [-0.26, -0.2],
      [0.25, -0.15],
      [0, 0.25],
    ];
    const cobMat = matteMat('#FACC15', 0.42, 0.05);
    const tasselMat = matteMat('#FDE047', 0.65);
    for (const [ox, oz] of offsets) {
      const stalk = new THREE.Group();
      stalk.position.set(ox, 0, oz);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.075, 0.96, 9), darkLeaf);
      stem.position.y = 0.48;
      stalk.add(stem);

      if (progress > 0.35 || isReady) {
        const cob = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.22, 6, 10), cobMat);
        cob.position.set(0.11, 0.54, 0.04);
        cob.rotation.z = -0.35;
        stalk.add(cob);

        const husk = new THREE.Mesh(curvedLeafGeo, leafGreen);
        husk.position.set(0.06, 0.42, 0.06);
        husk.rotation.z = -0.52;
        husk.scale.set(0.85, 0.72, 1);
        stalk.add(husk);
      }
      for (const side of [-1, 1]) {
        const leaf = new THREE.Mesh(curvedLeafGeo, leafGreen);
        leaf.position.set(side * 0.05, 0.36, 0);
        leaf.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        leaf.rotation.x = 0.78;
        leaf.scale.set(0.9, 1.05, 1.1);
        stalk.add(leaf);
      }
      const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), tasselMat);
      tassel.position.y = 1.04;
      stalk.add(tassel);
      g.add(stalk);
    }
  } else if (cropType === 'tomato') {
    const tomatoMat = new THREE.MeshPhysicalMaterial({
      color: '#EF4444',
      roughness: 0.18,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const stakeMat = pbrSurfaceMat('wood', '#9A6136', 0.85);
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.052, 0.92, 8), stakeMat);
    stake.position.set(0, 0.46, -0.08);
    g.add(stake);

    // Spiraling vine stem around stake
    const vineCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.12, 0.28, 0.08),
      new THREE.Vector3(-0.14, 0.55, 0.04),
      new THREE.Vector3(0.08, 0.82, -0.04),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(vineCurve, 16, 0.032, 6, false), darkLeaf));

    for (const [bx, by, bz, br] of [
      [0, 0.38, 0, 0.32],
      [-0.2, 0.3, 0.14, 0.24],
      [0.22, 0.32, -0.1, 0.24],
    ] as Array<[number, number, number, number]>) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(br, 1), darkLeaf);
      bush.position.set(bx, by, bz);
      g.add(bush);
    }

    if (progress > 0.3 || isReady) {
      for (const [tx, ty, tz] of [
        [-0.22, 0.36, 0.24],
        [0.24, 0.42, 0.18],
        [0.04, 0.56, 0.2],
        [-0.12, 0.24, -0.22],
      ] as Array<[number, number, number]>) {
        const tom = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), tomatoMat);
        tom.position.set(tx, ty, tz);
        tom.scale.set(1.06, 0.92, 1.06);
        const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.04, 5), leafGreen);
        calyx.position.set(tx, ty + 0.1, tz);
        g.add(tom, calyx);
      }
    }
  } else if (cropType === 'pumpkin') {
    const pumpMat = matteMat('#F97316', 0.48, 0.04);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), pumpMat);
      lobe.position.set(Math.cos(a) * 0.15, 0.24, Math.sin(a) * 0.15);
      lobe.scale.set(0.95, 0.85, 0.95);
      g.add(lobe);
    }
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.38, 0),
      new THREE.Vector3(0.03, 0.52, 0.02),
      new THREE.Vector3(0.12, 0.62, -0.04),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.048, 7, false), darkLeaf));

    const tendrilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 0.05, 0.1),
      new THREE.Vector3(0.28, 0.14, 0.22),
      new THREE.Vector3(0.42, 0.06, 0.18),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(tendrilCurve, 10, 0.022, 5, false), leafGreen));

    const leaf = new THREE.Mesh(curvedLeafGeo, leafGreen);
    leaf.position.set(0.32, 0.08, 0.24);
    leaf.rotation.x = 1.05;
    leaf.scale.set(1.5, 0.9, 1.2);
    g.add(leaf);
  } else if (cropType === 'lotus') {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 16), darkLeaf);
    pad.position.y = 0.03;
    g.add(pad);

    const petalMat = glowMat('#F472B6', '#EC4899', 0.65, 0.28, 0.1);
    const coreMat = glowMat('#FEF08A', '#FACC15', 1.1, 0.2, 0.2);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const petal = new THREE.Mesh(curvedLeafGeo, petalMat);
      petal.position.set(Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12);
      petal.rotation.y = -a + Math.PI * 0.5;
      petal.rotation.x = 0.72;
      petal.scale.set(1.05, 0.85, 1.2);
      g.add(petal);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), coreMat);
    core.position.y = 0.22;
    g.add(core);
  } else if (cropType === 'wheat') {
    const wheatMat = matteMat('#EAB308', 0.68);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.18, 0, Math.sin(a) * 0.18),
        new THREE.Vector3(Math.cos(a) * 0.24, 0.34, Math.sin(a) * 0.24),
        new THREE.Vector3(Math.cos(a) * 0.34, 0.64, Math.sin(a) * 0.34),
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stalkCurve, 8, 0.022, 5, false), wheatMat));
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.18, 5, 8), wheatMat);
      ear.position.set(Math.cos(a) * 0.35, 0.68, Math.sin(a) * 0.35);
      ear.rotation.z = -Math.cos(a) * 0.35;
      ear.rotation.x = Math.sin(a) * 0.35;
      g.add(ear);
    }
  } else if (cropType === 'sunflower') {
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.45, -0.02),
      new THREE.Vector3(0, 0.86, 0.06),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.05, 7, false), darkLeaf));

    const head = new THREE.Group();
    head.position.set(0, 0.86, 0.08);
    head.rotation.x = -0.35;
    const center = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.09, 14),
      matteMat('#78350F', 0.85)
    );
    center.rotation.x = Math.PI / 2;
    head.add(center);

    const petalMat = matteMat('#FACC15', 0.5);
    const petalGeo = makeSculptedLeafGeo(0.24, 0.1, 0.03, 0.015);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.01);
      p.rotation.z = a - Math.PI / 2;
      head.add(p);
    }
    g.add(head);
  } else {
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 1), darkLeaf);
    bush.position.y = 0.32;
    g.add(bush);
    const berryMat = new THREE.MeshPhysicalMaterial({
      color: '#6366F1',
      roughness: 0.2,
      clearcoat: 0.85,
    });
    for (const [bx, by, bz] of [
      [-0.22, 0.36, 0.22],
      [0.24, 0.34, 0.18],
      [0, 0.52, 0.16],
      [-0.14, 0.45, -0.18],
    ] as Array<[number, number, number]>) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 10), berryMat);
      b.position.set(bx, by, bz);
      g.add(b);
    }
  }

  g.scale.setScalar(growScale);
  enableShadows(g, true, true);
  return g;
}

/**
 * 6. Raised-Wood 3D Crop Plot with Rounded Log Frame & Sinusoidal Furrowed Soil Bed
 */
export function buildRaisedPlot3D(
  cropId: CropId | null,
  progress: number,
  isWatered: boolean,
  isReady: boolean
): THREE.Group {
  const g = new THREE.Group();
  const woodMat = pbrSurfaceMat('wood', '#9A6136', 0.8, 0.04, 0.04);
  const postMat = pbrSurfaceMat('wood', '#7C4A26', 0.82, 0.04, 0.044);
  const soilMat = pbrSurfaceMat(
    'soil',
    isWatered ? '#56341E' : '#9E6E49',
    isWatered ? 0.42 : 0.92,
    0.02,
    0.055
  );

  // Beveled wooden frame planks (4 sides, Zero BoxGeometry)
  const frameSize = 1.72;
  const wallH = 0.26;
  const thick = 0.13;
  const railGeoNS = makeBeveledExtrudeBox(frameSize, wallH, thick, 0.04, 0.02, 0.02);
  const railGeoEW = makeBeveledExtrudeBox(thick, wallH, frameSize - thick * 1.4, 0.04, 0.02, 0.02);

  const north = new THREE.Mesh(railGeoNS, woodMat);
  north.position.set(0, wallH / 2, -frameSize / 2 + thick / 2);
  const south = new THREE.Mesh(railGeoNS, woodMat);
  south.position.set(0, wallH / 2, frameSize / 2 - thick / 2);
  const west = new THREE.Mesh(railGeoEW, woodMat);
  west.position.set(-frameSize / 2 + thick / 2, wallH / 2, 0);
  const east = new THREE.Mesh(railGeoEW, woodMat);
  east.position.set(frameSize / 2 - thick / 2, wallH / 2, 0);
  g.add(north, south, west, east);

  // Turned wooden corner pegs
  const pegGeo = makeTurnedPostGeo(0.088, 0.34, true);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const peg = new THREE.Mesh(pegGeo, postMat);
      peg.position.set(sx * (frameSize / 2 - 0.07), 0, sz * (frameSize / 2 - 0.07));
      g.add(peg);
    }
  }

  // Undulating Sinusoidal Tilled Soil Mound Bed (Single smooth sculpted terrain mesh!)
  const soilGeo = new THREE.PlaneGeometry(1.5, 1.5, 16, 16);
  soilGeo.rotateX(-Math.PI / 2);
  const sPos = soilGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sz = sPos.getZ(i);
    const edgeFalloff = Math.max(0, 1 - Math.pow(Math.max(Math.abs(sx), Math.abs(sz)) / 0.78, 3));
    const furrow = Math.cos(sz * Math.PI * 3.8) * 0.045;
    sPos.setY(i, 0.12 + edgeFalloff * (0.1 + furrow));
  }
  soilGeo.computeVertexNormals();
  const soil = new THREE.Mesh(soilGeo, soilMat);
  g.add(soil);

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
 * Decorative Botanical Showcase Planters along the Farm Plaza (Includes Cabbage + 8 Classics)
 */
export function createEightCropShowcasePlanters(): THREE.Group {
  const g = new THREE.Group();
  const showcaseCrops: VisualCropType[] = [
    'carrot',
    'cabbage',
    'corn',
    'tomato',
    'pumpkin',
    'lotus',
    'wheat',
    'sunflower',
    'berry',
  ];
  const woodMat = pbrSurfaceMat('wood', '#9A6136', 0.8);
  const soilMat = pbrSurfaceMat('soil', '#5B3A24', 0.85);
  const planterGeo = makeBeveledExtrudeBox(1.34, 0.26, 1.34, 0.14, 0.03, 0.025);
  const soilGeo = new THREE.CylinderGeometry(0.56, 0.6, 0.28, 12);

  showcaseCrops.forEach((crop, idx) => {
    const box = new THREE.Group();
    const planter = new THREE.Mesh(planterGeo, woodMat);
    planter.position.y = 0.13;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.15;
    const plant = createCropPlantModel(crop, 1, true);
    plant.position.y = 0.27;
    box.add(planter, soil, plant);
    box.position.set(idx * 1.46, 0, 0);
    enableShadows(box, true, true);
    g.add(box);
  });

  return g;
}

/**
 * 7. Build Farm Structures (Branching Fruit Tree, Pen, Windmill, Fountain, Shrine, Warehouse, Fences, Lamp, MarketStall)
 */
export function buildStructure3D(
  kind: Exclude<BuildItemKind, 'plot' | 'house'> | 'marketStall',
  shadowTex: THREE.Texture,
  isReady = false
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'tree') {
    addShadowDisc(g, 0.98, shadowTex);
    const barkMat = pbrSurfaceMat('wood', '#6D4226', 0.88, 0.02, 0.05);

    // Gnarled curving main trunk + two forking branches via CatmullRomCurve3
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.04, 0.45, 0.03),
      new THREE.Vector3(0.02, 0.96, -0.02),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.2, 8, false), barkMat));

    const branchA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.72, 0),
      new THREE.Vector3(-0.34, 1.08, 0.16),
    ]);
    const branchB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.8, -0.02),
      new THREE.Vector3(0.34, 1.12, -0.14),
    ]);
    g.add(
      new THREE.Mesh(new THREE.TubeGeometry(branchA, 6, 0.095, 6, false), barkMat),
      new THREE.Mesh(new THREE.TubeGeometry(branchB, 6, 0.095, 6, false), barkMat)
    );

    const leafA = pbrSurfaceMat('grass', '#22C55E', 0.72, 0.02, 0.02);
    const leafB = pbrSurfaceMat('grass', '#16A34A', 0.74, 0.02, 0.02);
    for (const [cx, cy, cz, cr, m] of [
      [0, 1.44, 0, 0.68, leafA],
      [-0.4, 1.2, 0.22, 0.48, leafB],
      [0.38, 1.22, -0.16, 0.5, leafA],
      [0, 1.76, 0.08, 0.44, leafB],
    ] as Array<[number, number, number, number, THREE.Material]>) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(cr, 1), m);
      c.position.set(cx, cy, cz);
      c.scale.set(1.08, 0.92, 1.05);
      g.add(c);
    }

    const fruitMat = isReady
      ? new THREE.MeshPhysicalMaterial({
          color: '#F97316',
          emissive: '#EA580C',
          emissiveIntensity: 0.35,
          roughness: 0.18,
          clearcoat: 0.85,
        })
      : matteMat('#84CC16', 0.48);
    const fruitR = isReady ? 0.13 : 0.08;
    for (const [fx, fy, fz] of [
      [-0.44, 1.25, 0.52],
      [0.4, 1.42, 0.46],
      [0.02, 1.58, 0.58],
      [-0.22, 1.08, -0.45],
      [0.45, 1.18, -0.25],
    ] as Array<[number, number, number]>) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(fruitR, 12, 10), fruitMat);
      fr.position.set(fx, fy, fz);
      g.add(fr);
    }
  } else if (kind === 'pen') {
    addShadowDisc(g, 2.05, shadowTex);
    const wood = pbrSurfaceMat('wood', '#9A6136', 0.82, 0.04, 0.04);
    const postMat = pbrSurfaceMat('wood', '#7C4A26', 0.85, 0.04, 0.042);
    const hayMat = pbrSurfaceMat('grass', '#FACC15', 0.9, 0.02, 0.035);
    const waterMat = glowMat('#38BDF8', '#0284C7', 0.25, 0.18);

    const floor = new THREE.Mesh(
      makeBeveledExtrudeBox(3.45, 0.1, 3.45, 0.25, 0.03, 0.02),
      pbrSurfaceMat('soil', '#C7B07B', 0.92, 0.02, 0.035)
    );
    floor.position.y = 0.04;
    g.add(floor);

    const half = 1.65;
    const postGeo = makeTurnedPostGeo(0.088, 0.76, true);
    for (const x of [-half, -0.55, 0.55, half]) {
      for (const z of [-half, half]) {
        if (z > 0 && Math.abs(x) < 0.7) continue;
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(x, 0, z);
        g.add(post);
      }
    }
    for (const z of [-0.55, 0.55]) {
      for (const x of [-half, half]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(x, 0, z);
        g.add(post);
      }
    }

    const longRailGeo = new THREE.CylinderGeometry(0.045, 0.045, 3.35, 8);
    const shortRailGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8);
    for (const ry of [0.28, 0.56]) {
      const backRail = new THREE.Mesh(longRailGeo, wood);
      backRail.rotation.z = Math.PI / 2;
      backRail.position.set(0, ry, -half);
      const leftRail = new THREE.Mesh(longRailGeo, wood);
      leftRail.rotation.x = Math.PI / 2;
      leftRail.position.set(-half, ry, 0);
      const rightRail = leftRail.clone();
      rightRail.position.x = half;
      const frontL = new THREE.Mesh(shortRailGeo, wood);
      frontL.rotation.z = Math.PI / 2;
      frontL.position.set(-1.1, ry, half);
      const frontR = frontL.clone();
      frontR.position.x = 1.1;
      g.add(backRail, leftRail, rightRail, frontL, frontR);
    }

    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.56, 12), hayMat);
    hay.rotation.z = Math.PI / 2;
    hay.position.set(-1.05, 0.34, -1.05);
    g.add(hay);

    const trough = new THREE.Mesh(makeBeveledExtrudeBox(0.88, 0.26, 0.46, 0.08, 0.025, 0.02), postMat);
    trough.position.set(0.95, 0.14, -1.05);
    const troughWater = new THREE.Mesh(makeBeveledExtrudeBox(0.74, 0.06, 0.32, 0.05, 0.01, 0.01), waterMat);
    troughWater.position.set(0.95, 0.25, -1.05);
    g.add(trough, troughWater);
  } else if (kind === 'windmill') {
    addShadowDisc(g, 0.95, shadowTex);
    const towerGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.68, 0),
        new THREE.Vector2(0.64, 0.35),
        new THREE.Vector2(0.5, 1.45),
        new THREE.Vector2(0.42, 1.88),
        new THREE.Vector2(0.001, 1.9),
      ],
      16
    );
    const tower = new THREE.Mesh(towerGeo, pbrSurfaceMat('stone', '#FFF7ED', 0.72));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.78, 16), pbrSurfaceMat('terracotta', '#DC2626', 0.54));
    roof.position.y = 2.25;
    const door = new THREE.Mesh(
      makeBeveledExtrudeBox(0.4, 0.58, 0.16, 0.08, 0.02, 0.02),
      pbrSurfaceMat('wood', '#7C4A26', 0.8)
    );
    door.position.set(0, 0.3, 0.56);
    g.add(tower, roof, door);

    const hub = new THREE.Group();
    hub.position.set(0, 1.65, 0.52);
    hub.userData.spinWindmill = true;
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 12), matteMat('#78350F', 0.7));
    axle.rotation.x = Math.PI / 2;
    hub.add(axle);

    const bladeMat = matteMat('#FEF3C7', 0.6);
    const sparMat = pbrSurfaceMat('wood', '#8B5A2B', 0.8);
    const sparGeo = new THREE.CylinderGeometry(0.028, 0.042, 1.08, 8);
    const sailGeo = makeBeveledExtrudeBox(0.28, 0.8, 0.032, 0.04, 0.008, 0.008);
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(sparGeo, sparMat);
      spar.position.y = 0.54;
      const sail = new THREE.Mesh(sailGeo, bladeMat);
      sail.position.set(0.14, 0.62, 0.02);
      sail.rotation.y = 0.14;
      arm.add(spar, sail);
      hub.add(arm);
    }
    g.add(hub);
  } else if (kind === 'fountain') {
    addShadowDisc(g, 0.95, shadowTex);
    const stone = pbrSurfaceMat('stone', '#E2E8F0', 0.72, 0.08, 0.04);
    const poolMat = glowMat('#38BDF8', '#0EA5E9', 0.45, 0.12, 0.15);

    const basinGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.92, 0),
        new THREE.Vector2(0.96, 0.28),
        new THREE.Vector2(0.84, 0.34),
        new THREE.Vector2(0.76, 0.28),
        new THREE.Vector2(0.72, 0.08),
        new THREE.Vector2(0.26, 0.08),
        new THREE.Vector2(0.18, 0.82),
        new THREE.Vector2(0.45, 0.98),
        new THREE.Vector2(0.38, 1.02),
        new THREE.Vector2(0.001, 0.96),
      ],
      20
    );
    const basin = new THREE.Mesh(basinGeo, stone);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.14, 20), poolMat);
    water.position.y = 0.2;
    g.add(basin, water);

    const lotus = createCropPlantModel('lotus', 1, true);
    lotus.position.y = 1.02;
    lotus.scale.setScalar(0.85);
    lotus.userData.floatSpin = true;
    g.add(lotus);
  } else if (kind === 'shrine') {
    addShadowDisc(g, 0.85, shadowTex);
    const stone = pbrSurfaceMat('stone', '#CBD5E1', 0.78, 0.06, 0.045);
    const gold = glowMat('#FACC15', '#CA8A04', 0.35, 0.25, 0.85);
    const crystal = glowMat('#F472B6', '#EC4899', 0.9, 0.15, 0.4);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.26, 8), stone);
    base.position.y = 0.13;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.52, 8), stone);
    ped.position.y = 0.52;
    const pillarGeo = makeTurnedPostGeo(0.09, 1.18, false);
    const archL = new THREE.Mesh(pillarGeo, gold);
    archL.position.set(-0.46, 0.26, 0);
    const archR = archL.clone();
    archR.position.x = 0.46;

    const lintelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 1.54, 0),
      new THREE.Vector3(0, 1.44, 0),
      new THREE.Vector3(0.78, 1.54, 0),
    ]);
    const lintel = new THREE.Mesh(new THREE.TubeGeometry(lintelCurve, 12, 0.095, 8, false), gold);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystal);
    orb.position.y = 1.08;
    orb.userData.floatSpin = true;
    g.add(base, ped, archL, archR, lintel, orb);
  } else if (kind === 'warehouse') {
    addShadowDisc(g, 0.92, shadowTex);
    const barn = new THREE.Mesh(
      makeBeveledExtrudeBox(1.44, 0.98, 1.26, 0.12, 0.03, 0.03),
      pbrSurfaceMat('wood', '#DC2626', 0.68, 0.05, 0.03)
    );
    barn.position.y = 0.49;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 0.74, 4),
      pbrSurfaceMat('terracotta', '#FFFDF5', 0.65, 0.05, 0.035)
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.35;
    const door = new THREE.Mesh(
      makeBeveledExtrudeBox(0.58, 0.7, 0.09, 0.06, 0.015, 0.015),
      pbrSurfaceMat('wood', '#8B5A2B', 0.8, 0.04, 0.04)
    );
    door.position.set(0, 0.35, 0.63);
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
      : pbrSurfaceMat('wood', '#9A6136', 0.82, 0.04, 0.04);
    const postGeo = makeTurnedPostGeo(0.095, 0.8, true);
    const railGeo = new THREE.CylinderGeometry(0.048, 0.048, 1.58, 8);
    for (const px of [-0.62, 0, 0.62]) {
      const post = new THREE.Mesh(postGeo, mat);
      post.position.set(px, 0, 0);
      g.add(post);
      if (isGold) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), mat);
        orb.position.set(px, 0.84, 0);
        g.add(orb);
      }
    }
    for (const ry of [0.28, 0.56]) {
      const rail = new THREE.Mesh(railGeo, mat);
      rail.rotation.z = Math.PI / 2;
      rail.position.y = ry;
      g.add(rail);
    }
  } else if (kind === 'lamp') {
    addShadowDisc(g, 0.42, shadowTex);
    const poleMat = matteMat('#334155', 0.42, 0.78);
    const bulbMat = glowMat('#FEF08A', '#FACC15', 1.25, 0.18, 0.1);
    const base = new THREE.Mesh(makeTurnedPostGeo(0.18, 1.48, false), poleMat);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), bulbMat);
    lantern.position.y = 1.52;
    lantern.scale.set(0.95, 1.15, 0.95);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 8), poleMat);
    cap.position.y = 1.78;
    g.add(base, lantern, cap);
  } else if (kind === 'marketStall') {
    addShadowDisc(g, 1.0, shadowTex);
    const wood = pbrSurfaceMat('wood', '#9A6136', 0.8, 0.04, 0.038);
    const awningRed = matteMat('#EF4444', 0.6);
    const awningWhite = matteMat('#FFFDF7', 0.64);

    const counter = new THREE.Mesh(makeBeveledExtrudeBox(1.58, 0.65, 0.98, 0.1, 0.025, 0.02), wood);
    counter.position.y = 0.32;
    g.add(counter);

    const stallPostGeo = makeTurnedPostGeo(0.062, 1.56, false);
    for (const px of [-0.68, 0.68]) {
      const post = new THREE.Mesh(stallPostGeo, wood);
      post.position.set(px, 0, -0.35);
      g.add(post);
    }

    // Curved scalloped striped canopy awning
    const stripeGeo = makeBeveledExtrudeBox(0.31, 0.08, 1.28, 0.04, 0.015, 0.012);
    for (let s = 0; s < 5; s++) {
      const stripe = new THREE.Mesh(stripeGeo, s % 2 === 0 ? awningRed : awningWhite);
      stripe.position.set(-0.62 + s * 0.31, 1.45, 0.05);
      stripe.rotation.x = 0.26;
      const scallop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.15, 0.06, 10),
        s % 2 === 0 ? awningRed : awningWhite
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(-0.62 + s * 0.31, 1.29, 0.68);
      g.add(stripe, scallop);
    }

    // Woven round baskets overflowing with apples & oranges
    const basketGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.24, 0.2),
        new THREE.Vector2(0.21, 0.22),
        new THREE.Vector2(0.18, 0.06),
        new THREE.Vector2(0.001, 0.06),
      ],
      14
    );
    const basket = new THREE.Mesh(basketGeo, matteMat('#D97706', 0.8));
    basket.position.set(-0.36, 0.64, 0.1);
    g.add(basket);

    const appleMat = matteMat('#EF4444', 0.35);
    const orangeMat = matteMat('#F97316', 0.4);
    for (const [ax, ay, az, mat] of [
      [-0.4, 0.78, 0.08, appleMat],
      [-0.31, 0.78, 0.14, appleMat],
      [-0.36, 0.86, 0.1, appleMat],
      [0.34, 0.74, 0.1, orangeMat],
      [0.44, 0.74, 0.04, orangeMat],
    ] as Array<[number, number, number, THREE.Material]>) {
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat);
      fr.position.set(ax, ay, az);
      g.add(fr);
    }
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

    // Boot / Sneaker (sculpted rounded footwear)
    const shoe = new THREE.Mesh(
      makeBeveledExtrudeBox(0.145, 0.11, 0.25, 0.048, 0.018, 0.018),
      shoeMat
    );
    shoe.position.set(0, -0.785, 0.04);
    leg.add(shoe);

    if (character.outfitStyle === 'casual') {
      const sole = new THREE.Mesh(
        makeBeveledExtrudeBox(0.155, 0.036, 0.265, 0.05, 0.008, 0.007),
        whiteShirtMat
      );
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

  // Outfit-specific 3D layering (chamfered beveled panels & sculpted cloth)
  if (character.outfitStyle === 'overall') {
    // Denim bib + straps + brass buckles + front pocket
    const bib = new THREE.Mesh(makeBeveledExtrudeBox(0.24, 0.26, 0.08, 0.04, 0.012, 0.012), denimMat);
    bib.position.set(0, 0.26, torsoTopR * 0.68);
    torsoGroup.add(bib);

    const pocket = new THREE.Mesh(makeBeveledExtrudeBox(0.12, 0.1, 0.025, 0.026, 0.006, 0.005), denimMat);
    pocket.position.set(0, 0.24, torsoTopR * 0.85);
    torsoGroup.add(pocket);

    for (const sx of [-1, 1]) {
      const strap = new THREE.Mesh(makeBeveledExtrudeBox(0.055, 0.24, 0.26, 0.016, 0.008, 0.008), denimMat);
      strap.position.set(sx * 0.095, 0.44, 0);
      const buckle = new THREE.Mesh(makeBeveledExtrudeBox(0.05, 0.04, 0.03, 0.012, 0.006, 0.006), goldMat);
      buckle.position.set(sx * 0.095, 0.36, torsoTopR * 0.74);
      torsoGroup.add(strap, buckle);
    }
  } else if (character.outfitStyle === 'casual') {
    // Open modern jacket sides + collar + belt
    for (const sx of [-1, 1]) {
      const panel = new THREE.Mesh(
        makeBeveledExtrudeBox(0.145, torsoH * 0.96, 0.26, 0.036, 0.014, 0.014),
        outfitMat
      );
      panel.position.set(sx * 0.125, torsoH * 0.49, -0.01);
      torsoGroup.add(panel);
    }
    const backPanel = new THREE.Mesh(
      makeBeveledExtrudeBox(0.32, torsoH * 0.96, 0.12, 0.042, 0.014, 0.014),
      outfitMat
    );
    backPanel.position.set(0, torsoH * 0.49, -0.09);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 18, Math.PI * 1.45), outfitMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = -Math.PI * 0.22;
    collar.position.set(0, torsoH + 0.01, 0);
    torsoGroup.add(backPanel, collar);
  } else if (character.outfitStyle === 'explorer') {
    // Leather armor breastplate + utility belt + shoulder cape
    const plate = new THREE.Mesh(
      makeBeveledExtrudeBox(0.32, 0.3, 0.26, 0.055, 0.02, 0.02),
      darkLeatherMat
    );
    plate.position.set(0, 0.33, 0.015);
    torsoGroup.add(plate);

    const belt = new THREE.Mesh(new THREE.CylinderGeometry(torsoBotR * 1.12, torsoBotR * 1.14, 0.075, 18), darkLeatherMat);
    belt.scale.set(1.12, 1, 0.8);
    belt.position.y = 0.04;
    const buckle = new THREE.Mesh(makeBeveledExtrudeBox(0.08, 0.075, 0.04, 0.016, 0.008, 0.008), goldMat);
    buckle.position.set(0, 0.04, torsoBotR * 0.88);
    torsoGroup.add(belt, buckle);

    for (const sx of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), darkLeatherMat);
      pauldron.position.set(sx * (shoulderW * 0.52), torsoH - 0.03, 0);
      pauldron.scale.set(1.1, 0.72, 1.0);
      torsoGroup.add(pauldron);
    }

    // Flowing curved cloak
    const capeMat = outfitMat.clone();
    capeMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(makeSculptedLeafGeo(0.78, 0.52, 0.08, 0.03), capeMat);
    cape.position.set(0, 0.5, -0.15);
    cape.rotation.x = Math.PI - 0.16;
    torsoGroup.add(cape);
  } else {
    // Royal Gold-Trimmed Suit / Tunic
    const frontPlacket = new THREE.Mesh(
      makeBeveledExtrudeBox(0.06, torsoH * 0.94, 0.04, 0.014, 0.008, 0.008),
      goldMat
    );
    frontPlacket.position.set(0, torsoH * 0.48, torsoTopR * 0.74);
    const sash = new THREE.Mesh(new THREE.TorusGeometry(torsoTopR * 1.04, 0.032, 8, 22), goldMat);
    sash.position.set(0, torsoH * 0.48, 0);
    sash.rotation.y = 0.45;
    sash.rotation.x = 0.85;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), glowMat('#38BDF8', '#0284C7', 0.6, 0.18, 0.4));
    gem.position.set(0, torsoH * 0.8, torsoTopR * 0.82);
    torsoGroup.add(frontPlacket, sash, gem);

    for (const sx of [-1, 1]) {
      const epaulet = new THREE.Mesh(
        makeBeveledExtrudeBox(0.15, 0.055, 0.14, 0.032, 0.012, 0.012),
        goldMat
      );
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
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.052, 4, 6), browMat);
    brow.position.set(sx * 0.076, 0.075, headRadius * 0.9);
    brow.rotation.z = Math.PI / 2 + sx * (isMale ? -0.08 : 0.06);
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
      makeBeveledExtrudeBox(0.32, 0.25, 0.12, 0.05, 0.016, 0.016),
      new THREE.MeshStandardMaterial({ map: getPlaidShirtTexture(), roughness: 0.78 })
    );
    bib.position.set(0, 0.62, 0.23);
    rig.add(bib);
  } else if (character.outfitStyle === 'casual') {
    for (const sx of [-0.18, 0.18]) {
      const jacket = new THREE.Mesh(
        makeBeveledExtrudeBox(0.16, 0.34, 0.32, 0.042, 0.016, 0.016),
        outfitMat
      );
      jacket.position.set(sx, 0.58, -0.02);
      rig.add(jacket);
    }
  } else if (character.outfitStyle === 'explorer') {
    const capeMat = outfitMat.clone();
    capeMat.side = THREE.DoubleSide;
    const cape = new THREE.Mesh(makeSculptedLeafGeo(0.46, 0.48, 0.06, 0.025), capeMat);
    cape.position.set(0, 0.72, -0.24);
    cape.rotation.x = Math.PI - 0.2;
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
    wingMat.side = THREE.DoubleSide;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.045, 8, 32), wingMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    g.add(ring);

    for (const side of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(side * 0.24, 0.84, -0.26);
      wingPivot.rotation.y = side * -0.42;
      wingPivot.userData.wingSide = side;
      for (let f = 0; f < 3; f++) {
        const feather = new THREE.Mesh(
          makeSculptedLeafGeo(0.84 - f * 0.16, 0.24 - f * 0.03, 0.09, 0.028),
          wingMat
        );
        feather.rotation.z = side * -(Math.PI * 0.36 + f * 0.22);
        feather.position.set(side * (0.04 + f * 0.03), -f * 0.08, -f * 0.03);
        wingPivot.add(feather);
      }
      g.add(wingPivot);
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
 * 9. Fantasy-Realistic 3D Animals (All 13 Species + Rarity Magic Circles & Wing/Tail Rigs)
 */
export function buildChibiPet3D(
  species: AnimalSpeciesId,
  rarity: AnimalRarity | undefined,
  isBaby: boolean,
  shadowTex: THREE.Texture
): {
  root: THREE.Group;
  rig: THREE.Group;
  auraRing: THREE.Object3D | null;
  fantasyPet: FantasyPetRig3D;
} {
  const built = buildFantasyPet3D(species, rarity, isBaby, shadowTex);
  return {
    root: built.root,
    rig: built.rig,
    auraRing: built.auraRing,
    fantasyPet: built,
  };
}
