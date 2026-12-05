import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createSafeGltfLoader } from './safeGltfLoader';
import {
  AnimalRarity,
  AnimalSpeciesId,
  TowerEnemySpriteId,
  formatCompactNumber,
  normalizeRarity,
} from '../../types/game';

export type CreatureTexKind = 'scales' | 'fur' | 'feathers' | 'obsidian' | 'abyss_skin';

export interface CreaturePbrTexSet {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const CREATURE_TEX_CACHE: Partial<Record<CreatureTexKind, CreaturePbrTexSet>> = {};

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates seamless procedural PBR bump + roughness maps for creatures & armor.
 * Data textures stay in THREE.NoColorSpace per PBR spec.
 */
export function getCreaturePbrTextures(kind: CreatureTexKind): CreaturePbrTexSet {
  const cached = CREATURE_TEX_CACHE[kind];
  if (cached) return cached;

  const size = 256;
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const rng = seededRand(
    kind === 'scales'
      ? 101
      : kind === 'fur'
      ? 202
      : kind === 'feathers'
      ? 303
      : kind === 'obsidian'
      ? 404
      : 505
  );

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = kind === 'scales' ? '#686868' : kind === 'obsidian' ? '#505050' : '#a8a8a8';
  rCtx.fillRect(0, 0, size, size);

  if (kind === 'scales') {
    const rows = 12;
    const cols = 12;
    const cellW = size / cols;
    const cellH = size / rows;
    for (let r = -1; r <= rows; r++) {
      for (let c = -1; c <= cols; c++) {
        const cx = (c + (r % 2 === 0 ? 0.5 : 0)) * cellW;
        const cy = r * cellH;
        const rad = cellW * 0.58;
        const g = bCtx.createRadialGradient(cx, cy - rad * 0.15, rad * 0.1, cx, cy, rad);
        g.addColorStop(0, '#ededed');
        g.addColorStop(0.7, '#9c9c9c');
        g.addColorStop(1, '#343434');
        bCtx.fillStyle = g;
        bCtx.beginPath();
        bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        bCtx.fill();

        const rg = rCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
        rg.addColorStop(0, '#454545');
        rg.addColorStop(0.75, '#7a7a7a');
        rg.addColorStop(1, '#c4c4c4');
        rCtx.fillStyle = rg;
        rCtx.beginPath();
        rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  } else if (kind === 'fur') {
    for (let i = 0; i < 1800; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 8 + rng() * 16;
      const shade = Math.floor(90 + rng() * 140);
      bCtx.strokeStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.lineWidth = 1.2 + rng() * 1.4;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + (rng() - 0.5) * 4, y + len);
      bCtx.stroke();

      const rVal = Math.floor(150 + rng() * 80);
      rCtx.strokeStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.lineWidth = 1.4;
      rCtx.beginPath();
      rCtx.moveTo(x, y);
      rCtx.lineTo(x, y + len);
      rCtx.stroke();
    }
  } else if (kind === 'feathers') {
    const rows = 10;
    const cols = 8;
    const w = size / cols;
    const h = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = (c + (r % 2 ? 0.5 : 0)) * w;
        const cy = r * h;
        bCtx.fillStyle = '#cfcfcf';
        bCtx.beginPath();
        bCtx.ellipse(cx, cy, w * 0.44, h * 0.72, 0, 0, Math.PI * 2);
        bCtx.fill();
        bCtx.strokeStyle = '#4f4f4f';
        bCtx.lineWidth = 1.5;
        bCtx.beginPath();
        bCtx.moveTo(cx, cy - h * 0.55);
        bCtx.lineTo(cx, cy + h * 0.55);
        bCtx.stroke();

        rCtx.fillStyle = '#8d8d8d';
        rCtx.beginPath();
        rCtx.ellipse(cx, cy, w * 0.42, h * 0.68, 0, 0, Math.PI * 2);
        rCtx.fill();
      }
    }
  } else if (kind === 'obsidian') {
    for (let i = 0; i < 42; i++) {
      const x0 = rng() * size;
      const y0 = rng() * size;
      const x1 = x0 + (rng() - 0.5) * 90;
      const y1 = y0 + (rng() - 0.5) * 90;
      bCtx.strokeStyle = i % 2 === 0 ? '#2b2b2b' : '#b4b4b4';
      bCtx.lineWidth = 1 + rng() * 2.5;
      bCtx.beginPath();
      bCtx.moveTo(x0, y0);
      bCtx.lineTo(x1, y1);
      bCtx.stroke();

      rCtx.strokeStyle = i % 2 === 0 ? '#323232' : '#959595';
      rCtx.lineWidth = 2;
      rCtx.beginPath();
      rCtx.moveTo(x0, y0);
      rCtx.lineTo(x1, y1);
      rCtx.stroke();
    }
  } else {
    // abyss_skin: rough leathery hide with veins
    for (let i = 0; i < 650; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rad = 3 + rng() * 7;
      const v = Math.floor(85 + rng() * 110);
      bCtx.fillStyle = `rgb(${v},${v},${v})`;
      bCtx.beginPath();
      bCtx.arc(x, y, rad, 0, Math.PI * 2);
      bCtx.fill();
    }
    for (let v = 0; v < 22; v++) {
      bCtx.strokeStyle = '#383838';
      bCtx.lineWidth = 1.6;
      bCtx.beginPath();
      let vx = rng() * size;
      let vy = rng() * size;
      bCtx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += (rng() - 0.5) * 38;
        vy += (rng() - 0.5) * 38;
        bCtx.lineTo(vx, vy);
      }
      bCtx.stroke();
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpC);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(roughC);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  const out = { bumpMap, roughnessMap };
  CREATURE_TEX_CACHE[kind] = out;
  return out;
}

const MAGIC_CIRCLE_CACHE: Record<string, THREE.CanvasTexture> = {};

function getMagicCircleTexture(hexColor: number, isAbyssDark: boolean): THREE.CanvasTexture {
  const key = `${hexColor.toString(16)}-${isAbyssDark ? 'dark' : 'light'}`;
  if (MAGIC_CIRCLE_CACHE[key]) return MAGIC_CIRCLE_CACHE[key];

  const [c, ctx] = makeCanvas(256, 256);
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const cx = 128;
  const cy = 128;

  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 124);
  if (isAbyssDark) {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.55)`);
    grad.addColorStop(0.5, 'rgba(18, 8, 22, 0.72)');
    grad.addColorStop(0.84, `rgba(${r}, ${g}, ${b}, 0.42)`);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  } else {
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.34)`);
    grad.addColorStop(0.7, `rgba(${r}, ${g}, ${b}, 0.18)`);
    grad.addColorStop(0.9, `rgba(${r}, ${g}, ${b}, 0.48)`);
    grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = `rgba(${Math.min(255, r + 40)}, ${Math.min(255, g + 40)}, ${Math.min(255, b + 40)}, 0.9)`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Geometric star / arcane rune sigil
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, 0.75)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -104);
    ctx.lineTo(86, 48);
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 255, 0.88)`;
    ctx.beginPath();
    ctx.arc(0, -97, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  MAGIC_CIRCLE_CACHE[key] = tex;
  return tex;
}

export function getRarityGlowColor(rarity?: AnimalRarity): number {
  const norm = rarity ? normalizeRarity(rarity) : 'Common';
  switch (norm) {
    case 'Rare':
      return 0x38bdf8;
    case 'Legendary':
      return 0xc084fc;
    case 'God':
      return 0xf59e0b;
    case 'godS':
      return 0x22d3ee;
    case 'godSS':
      return 0xf43f5e;
    case 'godSSS':
      return 0xfde047;
    default:
      return 0xa7f3d0;
  }
}

export interface FantasyPetRig3D {
  root: THREE.Group;
  rig: THREE.Group;
  head: THREE.Group;
  leftWing: THREE.Group | null;
  rightWing: THREE.Group | null;
  tailPivot: THREE.Group | null;
  limbs: THREE.Object3D[];
  auraRing: THREE.Object3D | null;
  magicCircle: THREE.Mesh | null;
  auraGroup: THREE.Group | null;
  hitMeshes: THREE.Mesh[];
  species: AnimalSpeciesId;
  rarity: AnimalRarity;
  baseScale: number;
  remoteMixer?: THREE.AnimationMixer;
  _lastElapsed?: number;
}

export type BattleMotionMode = 'IDLE' | 'DASH' | 'STRIKE' | 'RETREAT' | 'HIT' | 'DEAD';

function addShadowMesh(
  parent: THREE.Object3D,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number],
  rot?: [number, number, number],
  scl?: [number, number, number],
  hitMeshes?: THREE.Mesh[],
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  if (scl) mesh.scale.set(scl[0], scl[1], scl[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (hitMeshes && mat instanceof THREE.MeshStandardMaterial) {
    // Store original emissive state once so impact flashes restore cleanly without allocations
    mesh.userData.origEmissiveHex = mat.emissive.getHex();
    mesh.userData.origEmissiveIntensity = mat.emissiveIntensity;
    hitMeshes.push(mesh);
  }
  return mesh;
}

const creatureGltfLoader = createSafeGltfLoader();

interface CachedCreatureGltf {
  scene: THREE.Group;
  animations: THREE.AnimationClip[];
}

const CREATURE_GLTF_CACHE = new Map<string, Promise<CachedCreatureGltf | null>>();

const CREATURE_REMOTE_URLS: Partial<
  Record<AnimalSpeciesId, { key: string; urls: string[]; targetHeight: number; tintHex?: number; emissiveHex?: number }>
> = {
  chick: {
    key: 'parrot',
    urls: [
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Parrot.glb',
      'https://threejs.org/examples/models/gltf/Parrot.glb',
    ],
    targetHeight: 0.84,
  },
  phoenix: {
    key: 'parrot',
    urls: [
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Parrot.glb',
      'https://threejs.org/examples/models/gltf/Parrot.glb',
    ],
    targetHeight: 1.05,
    tintHex: 0xffb347,
    emissiveHex: 0xea580c,
  },
  primal_beast: {
    key: 'fox',
    urls: [
      'https://cdn.jsdelivr.net/gh/KhronosGroup/glTF-Sample-Assets@main/Models/Fox/glTF-Binary/Fox.glb',
    ],
    targetHeight: 0.96,
  },
  qilin: {
    key: 'horse',
    urls: [
      'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Horse.glb',
      'https://threejs.org/examples/models/gltf/Horse.glb',
    ],
    targetHeight: 1.18,
    tintHex: 0x6ee7b7,
    emissiveHex: 0x047857,
  },
};

function loadCachedCreatureGlb(key: string, urls: readonly string[]): Promise<CachedCreatureGltf | null> {
  const existing = CREATURE_GLTF_CACHE.get(key);
  if (existing) return existing;

  const promise = (async () => {
    for (const url of urls) {
      const res = await new Promise<CachedCreatureGltf | null>((resolve) => {
        let settled = false;
        const timer = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve(null);
          }
        }, 4200);
        try {
          creatureGltfLoader.load(
            url,
            (gltf) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timer);
              resolve({ scene: gltf.scene, animations: gltf.animations ?? [] });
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
      if (res) return res;
    }
    return null;
  })();

  CREATURE_GLTF_CACHE.set(key, promise);
  return promise;
}

function makeBeveledBlockGeo(
  width: number,
  height: number,
  depth: number,
  radius = Math.min(width, depth) * 0.16,
  bevelSize = Math.min(width, height, depth) * 0.1,
  bevelThickness = Math.min(width, height, depth) * 0.1
): THREE.ExtrudeGeometry {
  const safeBevel = Math.max(0.006, Math.min(bevelSize, width * 0.22, depth * 0.22, height * 0.22));
  const safeThick = Math.max(0.006, Math.min(bevelThickness, height * 0.25));
  const w = Math.max(0.02, width - safeBevel * 2);
  const d = Math.max(0.02, depth - safeBevel * 2);
  const r = Math.max(0.004, Math.min(radius, w * 0.42, d * 0.42));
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

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, height - safeThick * 2),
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

function makeSculptedSnoutGeo(width: number, height: number, length: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(hw, hh) * 0.42;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw * 0.82, hh - r);
  shape.quadraticCurveTo(hw * 0.82, hh, hw * 0.82 - r, hh);
  shape.lineTo(-hw * 0.82 + r, hh);
  shape.quadraticCurveTo(-hw * 0.82, hh, -hw * 0.82, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, length * 0.68),
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 2,
    bevelSize: Math.min(width, height) * 0.14,
    bevelThickness: length * 0.16,
    curveSegments: 5,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeWingBladeGeo(bladeLen: number, chord: number): THREE.ExtrudeGeometry {
  const hl = bladeLen * 0.5;
  const hc = chord * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hl, -hc * 0.45);
  shape.quadraticCurveTo(0, -hc * 1.1, hl, 0);
  shape.quadraticCurveTo(0, hc * 1.05, -hl, hc * 0.48);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.01,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeSwordBladeGeo(width: number, length: number, thickness: number): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hl = length * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hl);
  shape.lineTo(hw, -hl);
  shape.lineTo(hw * 0.72, hl * 0.72);
  shape.lineTo(0, hl);
  shape.lineTo(-hw * 0.72, hl * 0.72);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thickness * 0.45),
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: hw * 0.25,
    bevelThickness: thickness * 0.35,
    curveSegments: 4,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function makeWingMesh(
  isLeft: boolean,
  span: number,
  featherColor: number,
  trimColor: number,
  tex: CreaturePbrTexSet,
  emissiveColor = 0x000000,
  emissiveIntensity = 0
): THREE.Group {
  const dir = isLeft ? -1 : 1;
  const pivot = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({
    color: featherColor,
    roughness: 0.42,
    metalness: 0.16,
    bumpMap: tex.bumpMap,
    bumpScale: 0.025,
    roughnessMap: tex.roughnessMap,
    emissive: emissiveColor,
    emissiveIntensity,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.3,
    metalness: 0.65,
    emissive: emissiveColor,
    emissiveIntensity: emissiveIntensity * 1.2,
  });

  // Primary wing spar + 3 layered sculpted feather blades (Zero BoxGeometry)
  const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, span, 8), trimMat);
  spar.rotation.z = dir * -Math.PI * 0.36;
  spar.position.set(dir * span * 0.42, span * 0.22, -0.05);
  spar.castShadow = true;
  pivot.add(spar);

  for (let i = 0; i < 3; i++) {
    const bladeLen = span * (0.95 - i * 0.18);
    const blade = new THREE.Mesh(
      makeWingBladeGeo(bladeLen, 0.26 - i * 0.045),
      i === 0 ? trimMat : mainMat
    );
    blade.position.set(
      dir * (0.18 + bladeLen * 0.46),
      0.16 - i * 0.11,
      -0.06 - i * 0.06
    );
    blade.rotation.z = dir * (0.35 - i * 0.24);
    blade.rotation.y = dir * -0.18;
    blade.castShadow = true;
    pivot.add(blade);
  }
  return pivot;
}

/**
 * Builds an articulated Fantasy-Realistic 3D pet / ranch animal using procedural PBR materials.
 * Zero external GLB dependencies; safe for both Battle Arena and Farm Ranch.
 */
export function buildFantasyPet3D(
  species: AnimalSpeciesId,
  rarity: AnimalRarity | undefined,
  isBaby: boolean,
  shadowTex: THREE.Texture
): FantasyPetRig3D {
  const normRarity = rarity ? normalizeRarity(rarity) : 'Common';
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);
  const hitMeshes: THREE.Mesh[] = [];
  const limbs: THREE.Object3D[] = [];

  const scaleTextures = getCreaturePbrTextures('scales');
  const furTextures = getCreaturePbrTextures('fur');
  const featherTextures = getCreaturePbrTextures('feathers');

  const raritySizeBonus =
    normRarity === 'godSSS'
      ? 1.22
      : normRarity === 'godSS'
      ? 1.15
      : normRarity === 'godS'
      ? 1.1
      : normRarity === 'God' || normRarity === 'Legendary'
      ? 1.06
      : 1.0;
  const baseScale = (isBaby ? 0.88 : 1.0) * raritySizeBonus;

  // Ground contact shadow + glowing rarity magic circle
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, 1.4),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.02;
  root.add(contact);

  const glowHex = getRarityGlowColor(normRarity);
  const showMagicCircle = normRarity !== 'Common';
  let magicCircle: THREE.Mesh | null = null;
  let auraRing: THREE.Object3D | null = null;
  let auraGroup: THREE.Group | null = null;

  if (showMagicCircle) {
    const circleTex = getMagicCircleTexture(glowHex, false);
    magicCircle = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.75),
      new THREE.MeshBasicMaterial({
        map: circleTex,
        transparent: true,
        opacity: normRarity === 'godSSS' ? 0.92 : 0.78,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    magicCircle.rotation.x = -Math.PI / 2;
    magicCircle.position.y = 0.028;
    root.add(magicCircle);
    auraRing = magicCircle;
  }

  // Species color & surface palette
  const paletteBySpecies: Record<
    AnimalSpeciesId,
    {
      primary: number;
      secondary: number;
      accent: number;
      emissive: number;
      tex: CreaturePbrTexSet;
      metallic?: number;
      rough?: number;
    }
  > = {
    pig: { primary: 0xf4a3b4, secondary: 0xffe4e6, accent: 0xb45309, emissive: 0x000000, tex: furTextures },
    sheep: { primary: 0xf8fafc, secondary: 0x334155, accent: 0xd97706, emissive: 0x000000, tex: furTextures },
    chick: { primary: 0xfacc15, secondary: 0xfef08a, accent: 0xf97316, emissive: 0x422006, tex: featherTextures },
    cow: { primary: 0xf1f5f9, secondary: 0x1e293b, accent: 0xf59e0b, emissive: 0x000000, tex: furTextures },
    bunny: { primary: 0xfef2f2, secondary: 0xfbcfe8, accent: 0xe11d48, emissive: 0x311022, tex: furTextures },
    fire_dragon: { primary: 0xb91c1c, secondary: 0xf59e0b, accent: 0xfde047, emissive: 0x7c2d12, tex: scaleTextures, metallic: 0.35, rough: 0.34 },
    phoenix: { primary: 0xea580c, secondary: 0xfde047, accent: 0xfef08a, emissive: 0x9a3412, tex: featherTextures, metallic: 0.25, rough: 0.36 },
    qilin: { primary: 0x059669, secondary: 0xfbbf24, accent: 0x34d399, emissive: 0x064e3b, tex: scaleTextures, metallic: 0.42, rough: 0.32 },
    sun_god: { primary: 0xd97706, secondary: 0xfde047, accent: 0xffedd5, emissive: 0x92400e, tex: furTextures, metallic: 0.38, rough: 0.38 },
    primal_beast: { primary: 0x475569, secondary: 0xf97316, accent: 0xef4444, emissive: 0x431407, tex: furTextures, metallic: 0.22, rough: 0.55 },
    lightning_sovereign: { primary: 0x1e3a8a, secondary: 0x22d3ee, accent: 0xe0f2fe, emissive: 0x0e7490, tex: scaleTextures, metallic: 0.48, rough: 0.28 },
    cosmic_emperor: { primary: 0x4c1d95, secondary: 0xc084fc, accent: 0xfde047, emissive: 0x581c87, tex: scaleTextures, metallic: 0.52, rough: 0.26 },
    astral_deity: { primary: 0xf59e0b, secondary: 0xfef08a, accent: 0x38bdf8, emissive: 0x854d0e, tex: scaleTextures, metallic: 0.65, rough: 0.22 },
  };

  const pal = paletteBySpecies[species] ?? paletteBySpecies.pig;
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: pal.primary,
    roughness: pal.rough ?? 0.52,
    metalness: pal.metallic ?? 0.12,
    clearcoat: species === 'fire_dragon' || species === 'astral_deity' || species === 'cosmic_emperor' ? 0.55 : 0.15,
    clearcoatRoughness: 0.25,
    bumpMap: pal.tex.bumpMap,
    bumpScale: 0.028,
    roughnessMap: pal.tex.roughnessMap,
    emissive: pal.emissive,
    emissiveIntensity: normRarity === 'godSSS' ? 0.36 : 0.18,
  });

  const secMat = new THREE.MeshStandardMaterial({
    color: pal.secondary,
    roughness: 0.42,
    metalness: 0.25,
    bumpMap: pal.tex.bumpMap,
    bumpScale: 0.02,
    emissive: pal.emissive,
    emissiveIntensity: 0.14,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: pal.accent,
    roughness: 0.25,
    metalness: 0.72,
    emissive: pal.accent,
    emissiveIntensity:
      species === 'fire_dragon' ||
      species === 'phoenix' ||
      species === 'sun_god' ||
      species === 'lightning_sovereign' ||
      species === 'cosmic_emperor' ||
      species === 'astral_deity'
        ? 0.45
        : 0.08,
  });

  const eyeGlowHex =
    species === 'lightning_sovereign'
      ? 0x38bdf8
      : species === 'qilin'
      ? 0x34d399
      : species === 'cosmic_emperor' || species === 'astral_deity'
      ? 0xfde047
      : species === 'fire_dragon' || species === 'phoenix' || species === 'sun_god'
      ? 0xfb923c
      : 0x111827;
  const eyeMat = new THREE.MeshStandardMaterial({
    color: eyeGlowHex,
    roughness: 0.15,
    emissive: eyeGlowHex === 0x111827 ? 0x000000 : eyeGlowHex,
    emissiveIntensity: eyeGlowHex === 0x111827 ? 0 : 0.85,
  });

  // Procedural sculpted body container (swapped seamlessly if remote GLB streams in)
  const bodyPivot = new THREE.Group();
  rig.add(bodyPivot);

  // Sculpted Quadruped / Drake / Seraph Torso & Armored Chest
  const isAvian = species === 'chick' || species === 'phoenix';
  const isUprightDeity = species === 'astral_deity';
  const bodyGeom = isUprightDeity
    ? new THREE.CapsuleGeometry(0.28, 0.42, 8, 14)
    : isAvian
    ? new THREE.SphereGeometry(0.34, 16, 14)
    : new THREE.CapsuleGeometry(0.3, 0.48, 8, 16);

  const bodyPos: [number, number, number] = isUprightDeity
    ? [0, 0.74, 0]
    : isAvian
    ? [0, 0.56, 0]
    : [0, 0.5, 0];
  const bodyRot: [number, number, number] = isUprightDeity
    ? [0.15, 0, 0]
    : isAvian
    ? [0.22, 0, 0]
    : [Math.PI * 0.46, 0, 0];

  addShadowMesh(
    bodyPivot,
    bodyGeom,
    bodyMat,
    bodyPos,
    bodyRot,
    isAvian ? [0.95, 1.05, 1.25] : [1, 1, 1],
    hitMeshes
  );

  // Armored chest plate / glowing core for mythic+ beasts
  if (
    species === 'fire_dragon' ||
    species === 'qilin' ||
    species === 'sun_god' ||
    species === 'primal_beast' ||
    species === 'lightning_sovereign' ||
    species === 'cosmic_emperor' ||
    species === 'astral_deity'
  ) {
    addShadowMesh(
      bodyPivot,
      new THREE.OctahedronGeometry(0.14, 1),
      accentMat,
      [0, bodyPos[1] + 0.04, isUprightDeity ? 0.24 : 0.34],
      undefined,
      [1, 1.2, 0.65],
      hitMeshes
    );
  }

  // Head Group
  const head = new THREE.Group();
  head.position.set(
    0,
    isUprightDeity ? 1.22 : isAvian ? 0.86 : 0.74,
    isUprightDeity ? 0.08 : 0.34
  );
  bodyPivot.add(head);

  // Base Skull + Snout / Beak
  addShadowMesh(
    head,
    new THREE.SphereGeometry(isAvian ? 0.23 : 0.24, 16, 14),
    bodyMat,
    [0, 0, 0],
    undefined,
    [1, 0.95, 1.12],
    hitMeshes
  );

  if (isAvian) {
    addShadowMesh(
      head,
      new THREE.ConeGeometry(0.085, 0.22, 8),
      accentMat,
      [0, -0.03, 0.26],
      [Math.PI / 2, 0, 0],
      undefined,
      hitMeshes
    );
  } else if (
    species === 'fire_dragon' ||
    species === 'qilin' ||
    species === 'primal_beast' ||
    species === 'lightning_sovereign' ||
    species === 'cosmic_emperor' ||
    species === 'sun_god'
  ) {
    // Sculpted Tapered Beast Muzzle + Fangs (Zero BoxGeometry)
    addShadowMesh(
      head,
      makeSculptedSnoutGeo(0.22, 0.16, 0.26),
      secMat,
      [0, -0.05, 0.22],
      undefined,
      undefined,
      hitMeshes
    );
    // White fangs
    const fangMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.2 });
    addShadowMesh(head, new THREE.ConeGeometry(0.028, 0.09, 6), fangMat, [-0.07, -0.12, 0.31], [Math.PI, 0, 0]);
    addShadowMesh(head, new THREE.ConeGeometry(0.028, 0.09, 6), fangMat, [0.07, -0.12, 0.31], [Math.PI, 0, 0]);
  } else {
    // Farm animal snout
    addShadowMesh(
      head,
      new THREE.CylinderGeometry(0.11, 0.12, 0.14, 12),
      secMat,
      [0, -0.04, 0.2],
      [Math.PI / 2, 0, 0],
      [1.1, 1, 0.85],
      hitMeshes
    );
  }

  // Expressive Eyes
  for (const sx of [-1, 1]) {
    addShadowMesh(head, new THREE.SphereGeometry(0.042, 10, 10), eyeMat, [sx * 0.12, 0.05, 0.2]);
  }

  // Species-specific Headpiece: Horns / Mane / Crest / Halo
  if (species === 'sun_god') {
    // Blazing Lion Mane Crown
    for (let m = 0; m < 10; m++) {
      const ang = (m / 10) * Math.PI * 2;
      addShadowMesh(
        head,
        new THREE.ConeGeometry(0.09, 0.26, 6),
        m % 2 === 0 ? accentMat : secMat,
        [Math.cos(ang) * 0.23, Math.sin(ang) * 0.23, -0.02],
        [0, 0, ang - Math.PI / 2],
        undefined,
        hitMeshes
      );
    }
  } else if (species === 'fire_dragon' || species === 'lightning_sovereign' || species === 'cosmic_emperor') {
    for (const sx of [-1, 1]) {
      addShadowMesh(
        head,
        new THREE.ConeGeometry(0.055, 0.36, 8),
        accentMat,
        [sx * 0.13, 0.24, -0.1],
        [-0.55, 0, sx * -0.3],
        undefined,
        hitMeshes
      );
    }
  } else if (species === 'qilin') {
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.CylinderGeometry(0.025, 0.035, 0.34, 7), accentMat, [sx * 0.11, 0.25, -0.04], [-0.25, 0, sx * -0.25]);
      addShadowMesh(head, new THREE.ConeGeometry(0.025, 0.16, 6), accentMat, [sx * 0.17, 0.33, -0.08], [0.2, 0, sx * -0.75]);
    }
  } else if (species === 'phoenix' || species === 'chick') {
    for (let p = 0; p < 3; p++) {
      addShadowMesh(
        head,
        new THREE.ConeGeometry(0.045, 0.24 - p * 0.04, 6),
        accentMat,
        [0, 0.24 + p * 0.02, -0.05 - p * 0.07],
        [-0.45 - p * 0.22, 0, 0],
        undefined,
        hitMeshes
      );
    }
  } else if (species === 'bunny') {
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.CapsuleGeometry(0.055, 0.26, 6, 8), bodyMat, [sx * 0.1, 0.3, -0.02], [-0.15, 0, sx * -0.12], undefined, hitMeshes);
    }
  } else if (species === 'sheep' || species === 'cow') {
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.TorusGeometry(0.09, 0.035, 8, 12, Math.PI * 1.2), accentMat, [sx * 0.18, 0.12, -0.02], [0, sx * 0.5, sx * 0.4]);
    }
  } else if (species === 'primal_beast') {
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.ConeGeometry(0.06, 0.2, 6), bodyMat, [sx * 0.13, 0.2, -0.03], [-0.15, 0, sx * -0.22], undefined, hitMeshes);
    }
  } else if (species === 'astral_deity') {
    // Divine seraph crown & halo
    addShadowMesh(head, new THREE.ConeGeometry(0.14, 0.22, 6), accentMat, [0, 0.28, 0]);
  }

  // Dorsal Spine / Armor Crest along back for dragons & sovereigns
  if (
    species === 'fire_dragon' ||
    species === 'qilin' ||
    species === 'lightning_sovereign' ||
    species === 'primal_beast'
  ) {
    for (let s = 0; s < 4; s++) {
      addShadowMesh(
        bodyPivot,
        new THREE.ConeGeometry(0.045, 0.16, 5),
        accentMat,
        [0, 0.78 - s * 0.03, 0.14 - s * 0.14],
        [-0.35, 0, 0]
      );
    }
  }

  // Articulated Limbs
  if (!isUprightDeity) {
    const legOffsets: Array<[number, number, number]> = isAvian
      ? [
          [-0.14, 0.22, 0.04],
          [0.14, 0.22, 0.04],
        ]
      : [
          [-0.18, 0.22, 0.22],
          [0.18, 0.22, 0.22],
          [-0.18, 0.22, -0.22],
          [0.18, 0.22, -0.22],
        ];
    for (const lp of legOffsets) {
      const legPivot = new THREE.Group();
      legPivot.position.set(lp[0], lp[1] + 0.1, lp[2]);
      addShadowMesh(
        legPivot,
        new THREE.CapsuleGeometry(0.065, 0.18, 6, 8),
        isAvian ? accentMat : secMat,
        [0, -0.12, 0],
        undefined,
        undefined,
        hitMeshes
      );
      bodyPivot.add(legPivot);
      limbs.push(legPivot);
    }
  } else {
    // Astral Deity floating robes & armored gauntlets
    for (const sx of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(sx * 0.34, 0.92, 0.05);
      addShadowMesh(armPivot, new THREE.CapsuleGeometry(0.06, 0.28, 6, 8), secMat, [0, -0.14, 0.06], [-0.4, 0, 0], undefined, hitMeshes);
      addShadowMesh(armPivot, new THREE.OctahedronGeometry(0.09, 0), accentMat, [0, -0.32, 0.15]);
      bodyPivot.add(armPivot);
      limbs.push(armPivot);
    }
  }

  // Articulated Wings (Dragons, Phoenix, Chick, Cosmic Emperor, Astral Deity, or God+ rarity!)
  let leftWing: THREE.Group | null = null;
  let rightWing: THREE.Group | null = null;
  const hasWings =
    species === 'fire_dragon' ||
    species === 'phoenix' ||
    species === 'chick' ||
    species === 'cosmic_emperor' ||
    species === 'astral_deity' ||
    species === 'lightning_sovereign' ||
    normRarity === 'godSS' ||
    normRarity === 'godSSS';

  if (hasWings) {
    const wingSpan =
      species === 'astral_deity'
        ? 0.92
        : species === 'cosmic_emperor' || species === 'fire_dragon' || species === 'phoenix'
        ? 0.78
        : 0.54;
    const wingEmissive =
      species === 'phoenix' || species === 'fire_dragon'
        ? 0xea580c
        : species === 'lightning_sovereign'
        ? 0x22d3ee
        : species === 'astral_deity' || species === 'cosmic_emperor'
        ? 0xfde047
        : 0x000000;
    leftWing = makeWingMesh(
      true,
      wingSpan,
      pal.primary,
      pal.accent,
      featherTextures,
      wingEmissive,
      wingEmissive ? 0.32 : 0
    );
    rightWing = makeWingMesh(
      false,
      wingSpan,
      pal.primary,
      pal.accent,
      featherTextures,
      wingEmissive,
      wingEmissive ? 0.32 : 0
    );
    const wy = isUprightDeity ? 0.92 : 0.66;
    const wz = isUprightDeity ? -0.16 : -0.02;
    leftWing.position.set(-0.22, wy, wz);
    rightWing.position.set(0.22, wy, wz);
    bodyPivot.add(leftWing);
    bodyPivot.add(rightWing);

    // Second lower wing pair for Astral Deity godSSS!
    if (species === 'astral_deity') {
      const subL = makeWingMesh(true, 0.58, 0xc084fc, 0x38bdf8, featherTextures, 0x38bdf8, 0.4);
      const subR = makeWingMesh(false, 0.58, 0xc084fc, 0x38bdf8, featherTextures, 0x38bdf8, 0.4);
      subL.position.set(0, -0.22, -0.05);
      subR.position.set(0, -0.22, -0.05);
      leftWing.add(subL);
      rightWing.add(subR);
    }
  }

  // Articulated Flowing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, isUprightDeity ? 0.52 : 0.52, -0.34);
  bodyPivot.add(tailPivot);

  if (species === 'phoenix') {
    for (let t = -1; t <= 1; t++) {
      addShadowMesh(
        tailPivot,
        new THREE.ConeGeometry(0.05, 0.65, 6),
        t === 0 ? accentMat : bodyMat,
        [t * 0.08, -0.05, -0.3],
        [-Math.PI * 0.45, t * 0.16, 0],
        undefined,
        hitMeshes
      );
    }
  } else if (
    species === 'fire_dragon' ||
    species === 'qilin' ||
    species === 'lightning_sovereign' ||
    species === 'cosmic_emperor'
  ) {
    addShadowMesh(tailPivot, new THREE.ConeGeometry(0.09, 0.58, 8), bodyMat, [0, 0.04, -0.26], [-Math.PI * 0.42, 0, 0], undefined, hitMeshes);
    addShadowMesh(tailPivot, new THREE.OctahedronGeometry(0.08, 0), accentMat, [0, 0.14, -0.54]);
  } else {
    addShadowMesh(tailPivot, new THREE.SphereGeometry(0.09, 8, 8), secMat, [0, 0.04, -0.1], undefined, [0.9, 0.9, 1.3], hitMeshes);
  }

  // Divine Floating Halo / Orbiting Shards for God / godS / godSS / godSSS
  if (
    normRarity === 'God' ||
    normRarity === 'godS' ||
    normRarity === 'godSS' ||
    normRarity === 'godSSS' ||
    species === 'sun_god' ||
    species === 'astral_deity'
  ) {
    auraGroup = new THREE.Group();
    auraGroup.position.set(0, isUprightDeity ? 0.92 : 0.72, -0.18);
    const haloMat = new THREE.MeshStandardMaterial({
      color: glowHex,
      emissive: glowHex,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.7,
    });
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.022, 8, 32), haloMat);
    auraGroup.add(halo);

    if (normRarity === 'godSSS' || species === 'astral_deity') {
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), haloMat);
        crystal.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.08);
        auraGroup.add(crystal);
      }
    }
    rig.add(auraGroup);
  }

  root.scale.setScalar(baseScale);

  const petResult: FantasyPetRig3D = {
    root,
    rig,
    head,
    leftWing,
    rightWing,
    tailPivot,
    limbs,
    auraRing,
    magicCircle,
    auraGroup,
    hitMeshes,
    species,
    rarity: normRarity,
    baseScale,
  };

  // Stream realistic animated GLB animal for select species when online (zero-404 silent fallback)
  const remoteSpec = CREATURE_REMOTE_URLS[species];
  if (remoteSpec) {
    loadCachedCreatureGlb(remoteSpec.key, remoteSpec.urls).then((cached) => {
      if (!cached || !rig.parent) return;
      const clone = SkeletonUtils.clone(cached.scene) as THREE.Group;
      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          if (m.geometry) m.geometry = m.geometry.clone();
          const cloneAndTint = (mat: THREE.Material) => {
            const cMat = mat.clone();
            if (cMat instanceof THREE.MeshStandardMaterial) {
              cMat.roughness = Math.min(cMat.roughness, 0.58);
              cMat.envMapIntensity = Math.max(cMat.envMapIntensity ?? 1, 1.0);
              if (remoteSpec.tintHex) {
                cMat.color.lerp(new THREE.Color(remoteSpec.tintHex), 0.35);
              }
              if (remoteSpec.emissiveHex) {
                cMat.emissive.setHex(remoteSpec.emissiveHex);
                cMat.emissiveIntensity = 0.22;
              }
              m.userData.origEmissiveHex = cMat.emissive.getHex();
              m.userData.origEmissiveIntensity = cMat.emissiveIntensity;
              hitMeshes.push(m);
            }
            return cMat;
          };
          if (Array.isArray(m.material)) {
            m.material = m.material.map(cloneAndTint);
          } else if (m.material) {
            m.material = cloneAndTint(m.material);
          }
          m.castShadow = true;
          m.receiveShadow = true;
        }
      });

      clone.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(clone);
      const sz = new THREE.Vector3();
      const ctr = new THREE.Vector3();
      box.getSize(sz);
      box.getCenter(ctr);
      const maxDim = Math.max(sz.y, sz.x * 0.85, sz.z * 0.85, 0.001);
      const s = remoteSpec.targetHeight / maxDim;
      clone.scale.multiplyScalar(s);
      clone.position.set(
        -ctr.x * s,
        -box.min.y * s + (remoteSpec.key === 'parrot' ? 0.25 : 0),
        -ctr.z * s
      );

      rig.add(clone);
      bodyPivot.visible = false;
      if (cached.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(clone);
        const clip =
          cached.animations.find((c) => /walk|run|fly|survey/i.test(c.name)) ??
          cached.animations[0];
        mixer.clipAction(clip).play();
        petResult.remoteMixer = mixer;
      }
    });
  }

  return petResult;
}

/**
 * Updates idle breathing, wing flaps, tail flow, combat dash/strike/hit motion, and aura spin.
 * Strictly zero per-frame allocations.
 */
export function updateFantasyPetAnimation(
  pet: FantasyPetRig3D,
  elapsed: number,
  seedOffset: number,
  mode: BattleMotionMode,
  modeProgress = 0,
  hitFlashAmount = 0
): void {
  const dt =
    pet._lastElapsed !== undefined
      ? Math.min(0.05, Math.max(0, elapsed - pet._lastElapsed))
      : 0.016;
  pet._lastElapsed = elapsed;

  const t = elapsed + seedOffset;
  if (mode === 'DEAD') {
    pet.rig.rotation.z = Math.PI * 0.48;
    pet.rig.position.y = -0.18;
    if (pet.magicCircle) pet.magicCircle.visible = false;
    if (pet.auraGroup) pet.auraGroup.visible = false;
    return;
  }

  if (pet.remoteMixer) {
    pet.remoteMixer.timeScale = mode === 'DASH' || mode === 'STRIKE' ? 1.65 : 0.95;
    pet.remoteMixer.update(dt);
  }

  pet.rig.rotation.z = 0;
  if (pet.magicCircle) {
    pet.magicCircle.visible = true;
    pet.magicCircle.rotation.z = t * 0.65;
  }
  if (pet.auraGroup) {
    pet.auraGroup.visible = true;
    pet.auraGroup.rotation.z = -t * 1.1;
  }

  // Idle breathing & subtle hover for flying/deity pets
  const isHover =
    pet.species === 'phoenix' ||
    pet.species === 'astral_deity' ||
    pet.species === 'cosmic_emperor' ||
    pet.species === 'chick';
  const breath = Math.sin(t * 3.1);
  let baseY = isHover ? 0.14 + Math.sin(t * 2.4) * 0.08 : Math.max(0, breath * 0.025);
  let rigRotX = breath * 0.035;

  if (mode === 'DASH') {
    baseY += Math.sin(modeProgress * Math.PI) * 0.22;
    rigRotX = 0.26;
  } else if (mode === 'STRIKE') {
    const lunge = Math.sin(modeProgress * Math.PI);
    baseY += lunge * 0.34;
    rigRotX = 0.48 * lunge;
  } else if (mode === 'RETREAT') {
    baseY += Math.sin(modeProgress * Math.PI) * 0.28;
    rigRotX = -0.22;
  } else if (mode === 'HIT') {
    const recoil = Math.sin(modeProgress * Math.PI);
    baseY += recoil * 0.1;
    rigRotX = -0.35 * recoil;
  }

  pet.rig.position.y = baseY;
  pet.rig.rotation.x = rigRotX;
  pet.head.rotation.y = Math.sin(t * 1.35) * 0.12;
  pet.head.rotation.x = mode === 'STRIKE' ? -0.2 : Math.sin(t * 2.7) * 0.06;

  // Wing flaps
  const flapSpeed = mode === 'DASH' || mode === 'STRIKE' ? 14 : 6.2;
  const flapAmp = mode === 'DASH' || mode === 'STRIKE' ? 0.58 : 0.34;
  if (pet.leftWing && pet.rightWing) {
    const flap = Math.sin(t * flapSpeed) * flapAmp;
    pet.leftWing.rotation.z = flap;
    pet.rightWing.rotation.z = -flap;
  }

  // Tail wag / whip
  if (pet.tailPivot) {
    pet.tailPivot.rotation.y = Math.sin(t * 4.4) * 0.32;
    pet.tailPivot.rotation.x = Math.cos(t * 3.2) * 0.12;
  }

  // Limbs stride during Dash/Retreat
  if (pet.limbs.length > 0) {
    const strideFreq = mode === 'DASH' || mode === 'RETREAT' ? 18 : 2.8;
    const strideAmp = mode === 'DASH' || mode === 'RETREAT' ? 0.55 : 0.04;
    for (let i = 0; i < pet.limbs.length; i++) {
      const sign = i % 2 === 0 ? 1 : -1;
      pet.limbs[i].rotation.x = Math.sin(t * strideFreq) * strideAmp * sign;
    }
  }

  // Impact white/red emissive flash
  for (let i = 0; i < pet.hitMeshes.length; i++) {
    const m = pet.hitMeshes[i];
    const mat = m.material as THREE.MeshStandardMaterial;
    if (hitFlashAmount > 0.02) {
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = 0.85 * hitFlashAmount;
    } else if (m.userData.origEmissiveHex !== undefined) {
      mat.emissive.setHex(m.userData.origEmissiveHex);
      mat.emissiveIntensity = m.userData.origEmissiveIntensity ?? 0.15;
    }
  }
}

// =========================================================================
// Giant 3D Dungeon Bosses & Endless Tower Monster Sculpts
// =========================================================================

export interface DungeonBossRig3D {
  root: THREE.Group;
  rig: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  leftWing: THREE.Group | null;
  rightWing: THREE.Group | null;
  tailPivot: THREE.Group | null;
  darkAuraGroup: THREE.Group;
  magicCircle: THREE.Mesh;
  hitMeshes: THREE.Mesh[];
  bossScale: number;
  hoverHeight: number;
}

export function buildDungeonBoss3D(params: {
  bossId?: string;
  towerSpriteId?: TowerEnemySpriteId;
  isBoss?: boolean;
  isExtremeAbyss?: boolean;
  shadowTex: THREE.Texture;
}): DungeonBossRig3D {
  const { bossId = '', towerSpriteId, isBoss = true, isExtremeAbyss = false, shadowTex } = params;
  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  const hitMeshes: THREE.Mesh[] = [];
  const scaleTex = getCreaturePbrTextures('scales');
  const furTex = getCreaturePbrTextures('fur');
  const obsTex = getCreaturePbrTextures('obsidian');
  const skinTex = getCreaturePbrTextures('abyss_skin');

  // Determine archetype
  let archetype:
    | 'fat_hound'
    | 'flying_dog'
    | 'housekeeper'
    | 'demon_queen'
    | 'treant'
    | 'dragon'
    | 'abyss_lord'
    | 'god_colossus'
    | 'slime'
    | 'goblin'
    | 'bat'
    | 'golem'
    | 'knight' = 'abyss_lord';

  if (towerSpriteId && !isBoss) {
    if (towerSpriteId === 'slime') archetype = 'slime';
    else if (towerSpriteId === 'goblin') archetype = 'goblin';
    else if (towerSpriteId === 'bat') archetype = 'bat';
    else if (towerSpriteId === 'golem') archetype = 'golem';
    else if (towerSpriteId === 'drake') archetype = 'dragon';
    else if (towerSpriteId === 'knight') archetype = 'knight';
    else archetype = 'abyss_lord';
  } else if (bossId.includes('fat_hound')) archetype = 'fat_hound';
  else if (bossId.includes('flying_dog')) archetype = 'flying_dog';
  else if (bossId.includes('housekeeper')) archetype = 'housekeeper';
  else if (bossId.includes('hell_ex_wife')) archetype = 'demon_queen';
  else if (bossId.includes('deadly_forest')) archetype = 'treant';
  else if (bossId.includes('dragon_nest')) archetype = 'dragon';
  else if (bossId.includes('god_temple')) archetype = 'god_colossus';
  else if (bossId.includes('extreme_abyss_4') || bossId.includes('extreme_abyss_5')) archetype = 'demon_queen';
  else if (towerSpriteId === 'guardian') archetype = 'abyss_lord';
  else archetype = 'abyss_lord';

  const bossScale = isBoss ? (isExtremeAbyss ? 1.55 : 1.38) : 0.92;
  const auraHex =
    bossId.includes('extreme_abyss_5')
      ? 0xc026d3
      : isExtremeAbyss || archetype === 'demon_queen' || archetype === 'abyss_lord'
      ? 0xe11d48
      : archetype === 'treant'
      ? 0x22c55e
      : archetype === 'god_colossus'
      ? 0xf59e0b
      : 0xef4444;

  // Ground contact + Dark Crimson/Abyssal Aura Magic Circle
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.02;
  root.add(contact);

  const magicCircle = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 3.2),
    new THREE.MeshBasicMaterial({
      map: getMagicCircleTexture(auraHex, true),
      transparent: true,
      opacity: isBoss ? 0.92 : 0.58,
      depthWrite: false,
    })
  );
  magicCircle.rotation.x = -Math.PI / 2;
  magicCircle.position.y = 0.032;
  root.add(magicCircle);

  // Dark Rising Aura Shards around Boss
  const darkAuraGroup = new THREE.Group();
  root.add(darkAuraGroup);
  if (isBoss) {
    const darkShardMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      emissive: auraHex,
      emissiveIntensity: 0.72,
      roughness: 0.25,
      metalness: 0.65,
    });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), darkShardMat);
      shard.position.set(Math.cos(ang) * 1.32, 0.45 + (i % 2) * 0.3, Math.sin(ang) * 1.32);
      darkAuraGroup.add(shard);
    }
  }

  // Color Schemes per Archetype
  const schemes: Record<
    typeof archetype,
    { body: number; armor: number; glow: number; tex: CreaturePbrTexSet }
  > = {
    fat_hound: { body: 0x7f1d1d, armor: 0x27272a, glow: 0xf97316, tex: furTex },
    flying_dog: { body: 0x312e81, armor: 0x1e1b4b, glow: 0x38bdf8, tex: furTex },
    housekeeper: { body: 0x581c87, armor: 0x71717a, glow: 0xf43f5e, tex: obsTex },
    demon_queen: { body: 0x450a0a, armor: 0x18181b, glow: 0xfb7185, tex: skinTex },
    treant: { body: 0x3f2e21, armor: 0x14532d, glow: 0x4ade80, tex: obsTex },
    dragon: { body: 0x991b1b, armor: 0xb45309, glow: 0xfacc15, tex: scaleTex },
    abyss_lord: { body: 0x1f2937, armor: 0x7f1d1d, glow: 0xef4444, tex: obsTex },
    god_colossus: { body: 0x334155, armor: 0xd97706, glow: 0xfde047, tex: obsTex },
    slime: { body: 0x10b981, armor: 0x065f46, glow: 0xa7f3d0, tex: scaleTex },
    goblin: { body: 0x4d7c0f, armor: 0x57534e, glow: 0xfbbf24, tex: skinTex },
    bat: { body: 0x3b0764, armor: 0x1e1b4b, glow: 0xf43f5e, tex: furTex },
    golem: { body: 0x44403c, armor: 0x292524, glow: 0xf97316, tex: obsTex },
    knight: { body: 0x18181b, armor: 0x3f3f46, glow: 0xdc2626, tex: obsTex },
  };
  const sc = schemes[archetype];

  const mainMat = new THREE.MeshPhysicalMaterial({
    color: sc.body,
    roughness: archetype === 'slime' ? 0.16 : 0.44,
    metalness: archetype === 'knight' || archetype === 'golem' ? 0.55 : 0.22,
    clearcoat: archetype === 'slime' || archetype === 'dragon' ? 0.68 : 0.18,
    transparent: archetype === 'slime',
    opacity: archetype === 'slime' ? 0.88 : 1,
    bumpMap: sc.tex.bumpMap,
    bumpScale: 0.032,
    roughnessMap: sc.tex.roughnessMap,
  });
  const armorMat = new THREE.MeshStandardMaterial({
    color: sc.armor,
    roughness: 0.34,
    metalness: 0.72,
    bumpMap: obsTex.bumpMap,
    bumpScale: 0.024,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: sc.glow,
    emissive: sc.glow,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.4,
  });

  const head = new THREE.Group();
  let leftArm: THREE.Group | null = null;
  let rightArm: THREE.Group | null = null;
  let leftWing: THREE.Group | null = null;
  let rightWing: THREE.Group | null = null;
  let tailPivot: THREE.Group | null = null;
  let hoverHeight = 0;

  if (archetype === 'slime') {
    // Translucent Slime with Glowing Core & Spike Crown
    addShadowMesh(rig, new THREE.SphereGeometry(0.55, 18, 16), mainMat, [0, 0.48, 0], undefined, [1.15, 0.88, 1.1], hitMeshes);
    addShadowMesh(rig, new THREE.OctahedronGeometry(0.22, 0), glowMat, [0, 0.48, 0]);
    head.position.set(0, 0.64, 0.42);
    rig.add(head);
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.SphereGeometry(0.06, 8, 8), glowMat, [sx * 0.16, 0.04, 0.06]);
    }
  } else if (archetype === 'fat_hound' || archetype === 'flying_dog') {
    const isFly = archetype === 'flying_dog';
    hoverHeight = isFly ? 0.55 : 0;
    addShadowMesh(
      rig,
      new THREE.CapsuleGeometry(isFly ? 0.3 : 0.46, 0.75, 10, 16),
      mainMat,
      [0, 0.72, 0],
      [Math.PI * 0.45, 0, 0],
      undefined,
      hitMeshes
    );
    // Spiked Collar
    addShadowMesh(rig, new THREE.TorusGeometry(isFly ? 0.28 : 0.42, 0.06, 8, 18), armorMat, [0, 0.88, 0.36], [0.4, 0, 0], undefined, hitMeshes);
    head.position.set(0, 1.02, 0.62);
    rig.add(head);
    addShadowMesh(head, new THREE.SphereGeometry(isFly ? 0.28 : 0.36, 16, 14), mainMat, [0, 0, 0], undefined, undefined, hitMeshes);
    addShadowMesh(head, makeSculptedSnoutGeo(0.28, 0.22, 0.34), armorMat, [0, -0.06, 0.28], undefined, undefined, hitMeshes);
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.SphereGeometry(0.055, 8, 8), glowMat, [sx * 0.14, 0.07, 0.28]);
      addShadowMesh(head, new THREE.ConeGeometry(0.07, 0.26, 6), mainMat, [sx * 0.18, 0.26, -0.04], [-0.2, 0, sx * -0.25]);
    }
    // 4 heavy limbs
    for (const lp of [
      [-0.28, 0.34, 0.34],
      [0.28, 0.34, 0.34],
      [-0.28, 0.34, -0.34],
      [0.28, 0.34, -0.34],
    ]) {
      addShadowMesh(rig, new THREE.CapsuleGeometry(isFly ? 0.08 : 0.13, 0.4, 6, 10), armorMat, [lp[0], lp[1], lp[2]], undefined, undefined, hitMeshes);
    }
    if (isFly) {
      leftWing = makeWingMesh(true, 1.15, sc.body, sc.glow, scaleTex, sc.glow, 0.45);
      rightWing = makeWingMesh(false, 1.15, sc.body, sc.glow, scaleTex, sc.glow, 0.45);
      leftWing.position.set(-0.26, 0.9, 0.05);
      rightWing.position.set(0.26, 0.9, 0.05);
      rig.add(leftWing, rightWing);
    }
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.78, -0.56);
    addShadowMesh(tailPivot, new THREE.ConeGeometry(0.09, 0.56, 8), mainMat, [0, 0.1, -0.22], [-Math.PI * 0.4, 0, 0]);
    rig.add(tailPivot);
  } else if (archetype === 'bat') {
    hoverHeight = 0.72;
    addShadowMesh(rig, new THREE.SphereGeometry(0.32, 14, 12), mainMat, [0, 0.48, 0], undefined, [0.9, 1.15, 0.85], hitMeshes);
    head.position.set(0, 0.82, 0.12);
    rig.add(head);
    addShadowMesh(head, new THREE.SphereGeometry(0.22, 12, 10), mainMat, [0, 0, 0], undefined, undefined, hitMeshes);
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.ConeGeometry(0.07, 0.24, 6), mainMat, [sx * 0.13, 0.22, 0]);
      addShadowMesh(head, new THREE.SphereGeometry(0.045, 8, 8), glowMat, [sx * 0.09, 0.04, 0.18]);
    }
    leftWing = makeWingMesh(true, 1.05, sc.body, sc.glow, furTex, sc.glow, 0.35);
    rightWing = makeWingMesh(false, 1.05, sc.body, sc.glow, furTex, sc.glow, 0.35);
    leftWing.position.set(-0.22, 0.58, -0.04);
    rightWing.position.set(0.22, 0.58, -0.04);
    rig.add(leftWing, rightWing);
  } else if (archetype === 'dragon') {
    hoverHeight = isBoss ? 0.35 : 0.18;
    addShadowMesh(rig, new THREE.CapsuleGeometry(0.42, 0.8, 10, 16), mainMat, [0, 0.84, 0], [0.55, 0, 0], undefined, hitMeshes);
    addShadowMesh(rig, new THREE.OctahedronGeometry(0.22, 1), glowMat, [0, 0.88, 0.35]);
    head.position.set(0, 1.38, 0.52);
    rig.add(head);
    addShadowMesh(head, new THREE.SphereGeometry(0.24, 14, 12), mainMat, [0, 0.04, -0.04], undefined, [1.05, 0.92, 1.15], hitMeshes);
    addShadowMesh(head, makeSculptedSnoutGeo(0.32, 0.24, 0.44), mainMat, [0, -0.02, 0.14], undefined, undefined, hitMeshes);
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.ConeGeometry(0.075, 0.52, 8), armorMat, [sx * 0.14, 0.28, -0.15], [-0.6, 0, sx * -0.25]);
      addShadowMesh(head, new THREE.SphereGeometry(0.052, 8, 8), glowMat, [sx * 0.14, 0.06, 0.26]);
    }
    leftWing = makeWingMesh(true, 1.45, sc.body, sc.glow, scaleTex, sc.glow, 0.38);
    rightWing = makeWingMesh(false, 1.45, sc.body, sc.glow, scaleTex, sc.glow, 0.38);
    leftWing.position.set(-0.34, 1.15, -0.1);
    rightWing.position.set(0.34, 1.15, -0.1);
    rig.add(leftWing, rightWing);
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.58, -0.58);
    addShadowMesh(tailPivot, new THREE.ConeGeometry(0.16, 0.95, 8), mainMat, [0, 0.12, -0.42], [-Math.PI * 0.44, 0, 0]);
    rig.add(tailPivot);
  } else {
    // Towering Bipedal Titan / Demon Queen / Housekeeper / Treant / Knight / Golem / Goblin
    const torsoW = archetype === 'housekeeper' || archetype === 'golem' || archetype === 'treant' ? 0.52 : 0.42;
    const torsoH = archetype === 'goblin' ? 0.56 : 0.86;
    addShadowMesh(
      rig,
      new THREE.CylinderGeometry(torsoW * 1.12, torsoW * 0.85, torsoH, 12),
      mainMat,
      [0, 0.96, 0],
      undefined,
      undefined,
      hitMeshes
    );
    // Beveled Chest Armor & Glowing Core (Zero BoxGeometry)
    addShadowMesh(
      rig,
      makeBeveledBlockGeo(torsoW * 1.65, torsoH * 0.48, 0.54, 0.12, 0.05, 0.05),
      armorMat,
      [0, 1.06, 0.04],
      undefined,
      undefined,
      hitMeshes
    );
    addShadowMesh(rig, new THREE.OctahedronGeometry(0.16, 1), glowMat, [0, 1.1, 0.32]);

    // Shoulder Pauldrons
    for (const sx of [-1, 1]) {
      addShadowMesh(rig, new THREE.SphereGeometry(0.24, 12, 10), armorMat, [sx * (torsoW + 0.14), 1.32, 0], undefined, [1.1, 0.85, 1.1], hitMeshes);
    }

    // Legs
    for (const sx of [-1, 1]) {
      addShadowMesh(rig, new THREE.CapsuleGeometry(0.14, 0.46, 6, 10), armorMat, [sx * 0.24, 0.36, 0], undefined, undefined, hitMeshes);
    }

    // Head & Crown / Horns
    head.position.set(0, 1.62, 0.06);
    rig.add(head);
    addShadowMesh(head, new THREE.SphereGeometry(0.28, 16, 14), mainMat, [0, 0, 0], undefined, undefined, hitMeshes);
    for (const sx of [-1, 1]) {
      addShadowMesh(head, new THREE.SphereGeometry(0.05, 8, 8), glowMat, [sx * 0.11, 0.04, 0.24]);
      addShadowMesh(
        head,
        new THREE.ConeGeometry(0.075, archetype === 'demon_queen' || archetype === 'abyss_lord' ? 0.48 : 0.3, 8),
        archetype === 'treant' ? armorMat : glowMat,
        [sx * 0.18, 0.26, -0.02],
        [-0.25, 0, sx * -0.4]
      );
    }

    // Articulated Arms + Iconic Boss Weapons!
    leftArm = new THREE.Group();
    leftArm.position.set(-(torsoW + 0.2), 1.24, 0.05);
    addShadowMesh(leftArm, new THREE.CapsuleGeometry(0.11, 0.44, 6, 10), mainMat, [0, -0.24, 0.1], [-0.35, 0, 0], undefined, hitMeshes);
    rig.add(leftArm);

    rightArm = new THREE.Group();
    rightArm.position.set(torsoW + 0.2, 1.24, 0.05);
    addShadowMesh(rightArm, new THREE.CapsuleGeometry(0.11, 0.44, 6, 10), mainMat, [0, -0.24, 0.12], [-0.45, 0, 0], undefined, hitMeshes);
    rig.add(rightArm);

    if (archetype === 'housekeeper') {
      // Giant Iron Spiked War-Broom Staff
      addShadowMesh(rightArm, new THREE.CylinderGeometry(0.045, 0.045, 1.85, 8), armorMat, [0, -0.35, 0.34], [Math.PI * 0.38, 0, 0]);
      addShadowMesh(rightArm, new THREE.ConeGeometry(0.24, 0.42, 8), glowMat, [0, -0.75, 0.92], [Math.PI * 0.38, 0, 0]);
    } else if (archetype === 'abyss_lord' || archetype === 'knight' || archetype === 'goblin') {
      // Colossal Abyssal Greatsword (diamond beveled blade + curved crossguard)
      addShadowMesh(rightArm, makeSwordBladeGeo(0.14, 1.48, 0.055), glowMat, [0, -0.28, 0.56], [Math.PI * 0.36, 0, 0]);
      addShadowMesh(rightArm, makeBeveledBlockGeo(0.38, 0.08, 0.1, 0.032, 0.016, 0.016), armorMat, [0, -0.44, 0.24], [Math.PI * 0.36, 0, 0]);
    } else if (archetype === 'god_colossus') {
      // Golden Celestial Warhammer (chamfered beveled head)
      addShadowMesh(rightArm, new THREE.CylinderGeometry(0.045, 0.045, 1.5, 8), armorMat, [0, -0.25, 0.4], [Math.PI * 0.36, 0, 0]);
      addShadowMesh(rightArm, makeBeveledBlockGeo(0.46, 0.28, 0.28, 0.06, 0.036, 0.036), glowMat, [0, 0.06, 0.78], [Math.PI * 0.36, 0, 0]);
    }

    // Demon Queen / Abyss Lord / Guardian Wings
    if (archetype === 'demon_queen' || archetype === 'abyss_lord' || isExtremeAbyss) {
      hoverHeight = archetype === 'demon_queen' ? 0.22 : 0;
      leftWing = makeWingMesh(true, 1.28, 0x18181b, sc.glow, obsTex, sc.glow, 0.48);
      rightWing = makeWingMesh(false, 1.28, 0x18181b, sc.glow, obsTex, sc.glow, 0.48);
      leftWing.position.set(-0.32, 1.18, -0.2);
      rightWing.position.set(0.32, 1.18, -0.2);
      rig.add(leftWing, rightWing);
    }
  }

  root.scale.setScalar(bossScale);

  return {
    root,
    rig,
    head,
    leftArm,
    rightArm,
    leftWing,
    rightWing,
    tailPivot,
    darkAuraGroup,
    magicCircle,
    hitMeshes,
    bossScale,
    hoverHeight,
  };
}

export function updateDungeonBossAnimation(
  boss: DungeonBossRig3D,
  elapsed: number,
  seedOffset: number,
  mode: BattleMotionMode,
  modeProgress = 0,
  hitFlashAmount = 0
): void {
  const t = elapsed + seedOffset;
  if (mode === 'DEAD') {
    boss.rig.rotation.z = -Math.PI * 0.46;
    boss.rig.position.y = -0.24;
    boss.magicCircle.visible = false;
    boss.darkAuraGroup.visible = false;
    return;
  }

  boss.rig.rotation.z = 0;
  boss.magicCircle.visible = true;
  boss.magicCircle.rotation.z = -t * 0.55;
  boss.darkAuraGroup.visible = true;
  boss.darkAuraGroup.rotation.y = t * 0.85;
  boss.darkAuraGroup.position.y = Math.sin(t * 2.2) * 0.14;

  const breath = Math.sin(t * 2.3);
  let baseY = boss.hoverHeight + breath * 0.06;
  let rotX = breath * 0.025;

  if (mode === 'DASH') {
    baseY += Math.sin(modeProgress * Math.PI) * 0.24;
    rotX = 0.22;
  } else if (mode === 'STRIKE') {
    const slam = Math.sin(modeProgress * Math.PI);
    baseY += slam * 0.4;
    rotX = 0.38 * slam;
  } else if (mode === 'HIT') {
    const recoil = Math.sin(modeProgress * Math.PI);
    rotX = -0.3 * recoil;
  }

  boss.rig.position.y = baseY;
  boss.rig.rotation.x = rotX;
  boss.head.rotation.y = Math.sin(t * 1.1) * 0.1;

  if (boss.leftWing && boss.rightWing) {
    const flap = Math.sin(t * 4.5) * 0.3;
    boss.leftWing.rotation.z = flap;
    boss.rightWing.rotation.z = -flap;
  }
  if (boss.tailPivot) {
    boss.tailPivot.rotation.y = Math.sin(t * 3.1) * 0.28;
  }
  if (boss.rightArm) {
    boss.rightArm.rotation.x =
      mode === 'STRIKE'
        ? -1.25 * Math.sin(modeProgress * Math.PI)
        : Math.sin(t * 2.2) * 0.12;
  }
  if (boss.leftArm) {
    boss.leftArm.rotation.x =
      mode === 'STRIKE'
        ? -0.95 * Math.sin(modeProgress * Math.PI)
        : -Math.sin(t * 2.2) * 0.12;
  }

  for (let i = 0; i < boss.hitMeshes.length; i++) {
    const m = boss.hitMeshes[i];
    const mat = m.material as THREE.MeshStandardMaterial;
    if (hitFlashAmount > 0.02) {
      mat.emissive.setHex(0xffffff);
      mat.emissiveIntensity = 0.85 * hitFlashAmount;
    } else if (m.userData.origEmissiveHex !== undefined) {
      mat.emissive.setHex(m.userData.origEmissiveHex);
      mat.emissiveIntensity = m.userData.origEmissiveIntensity ?? 0;
    }
  }
}

// =========================================================================
// 3D Floating HP Bar Billboard Sprite (Canvas-backed, cached per state)
// =========================================================================

export function createHpBarSprite(): THREE.Sprite {
  const [canvas] = makeCanvas(512, 112);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.35, 0.52, 1);
  sprite.renderOrder = 50;
  sprite.userData.hpCanvas = canvas;
  sprite.userData.hpTex = tex;
  sprite.userData.cacheKey = '';
  return sprite;
}

export function updateHpBarSprite(
  sprite: THREE.Sprite,
  opts: {
    name: string;
    hp: number;
    maxHp: number;
    variant: 'pet' | 'boss' | 'mob';
    badge?: string;
    isFocused?: boolean;
    isTank?: boolean;
  }
): void {
  const safeMax = Math.max(1, opts.maxHp);
  const safeHp = Math.max(0, Math.round(opts.hp));
  const ratio = Math.max(0, Math.min(1, safeHp / safeMax));
  const key = `${opts.name}|${safeHp}|${safeMax}|${opts.variant}|${opts.badge ?? ''}|${Boolean(
    opts.isFocused
  )}|${Boolean(opts.isTank)}`;

  if (sprite.userData.cacheKey === key) return;
  sprite.userData.cacheKey = key;

  const canvas = sprite.userData.hpCanvas as HTMLCanvasElement;
  const tex = sprite.userData.hpTex as THREE.CanvasTexture;
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (safeHp <= 0) {
    tex.needsUpdate = true;
    sprite.visible = false;
    return;
  }
  sprite.visible = true;

  // Background plate
  ctx.fillStyle = opts.variant === 'boss' ? 'rgba(30, 10, 22, 0.88)' : 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = opts.isFocused
    ? '#FACC15'
    : opts.isTank
    ? '#FBBF24'
    : opts.variant === 'boss'
    ? 'rgba(244, 63, 94, 0.85)'
    : 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = opts.isFocused || opts.isTank ? 5 : 3;

  ctx.beginPath();
  ctx.roundRect(8, 8, w - 16, h - 16, 18);
  ctx.fill();
  ctx.stroke();

  // Name + Tag
  ctx.font = 'bold 26px "Kanit", "Prompt", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = opts.variant === 'boss' ? '#FECDD3' : '#F8FAFC';
  const labelText = `${opts.badge ? `[${opts.badge}] ` : ''}${opts.name}`;
  const trimmed = labelText.length > 24 ? `${labelText.slice(0, 23)}…` : labelText;
  ctx.fillText(trimmed, 24, 34);

  // Bar Track
  const bx = 24;
  const by = 56;
  const bw = w - 48;
  const bh = 28;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, bh, 12);
  ctx.fill();

  // Fill
  if (ratio > 0) {
    const grad = ctx.createLinearGradient(bx, by, bx + bw, by);
    if (opts.variant === 'pet') {
      grad.addColorStop(0, '#10B981');
      grad.addColorStop(1, '#34D399');
    } else if (opts.variant === 'boss') {
      grad.addColorStop(0, '#BE123C');
      grad.addColorStop(0.6, '#EF4444');
      grad.addColorStop(1, '#F59E0B');
    } else {
      grad.addColorStop(0, '#E11D48');
      grad.addColorStop(1, '#FB7185');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(bx + 2, by + 2, Math.max(8, (bw - 4) * ratio), bh - 4, 10);
    ctx.fill();
  }

  // HP Numbers
  ctx.font = 'bold 21px "Kanit", "Prompt", sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.fillText(`${formatCompactNumber(safeHp)} / ${formatCompactNumber(safeMax)}`, w / 2, by + bh / 2 + 1);
  ctx.textAlign = 'left';

  tex.needsUpdate = true;
}
