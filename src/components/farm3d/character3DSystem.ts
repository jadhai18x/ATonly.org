import * as THREE from 'three';
import { type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { createSafeGltfLoader } from './safeGltfLoader';
import {
  BottomStyleId,
  CharacterAuraId,
  CharacterConfig,
  Gender,
  WeaponVisualId,
  resolveDefaultBottomStyle,
} from '../../types/game';

/**
 * Dual-Mode High-Detail 3D Character System
 * 1. Streams real skeletal rigged GLB humanoids (Soldier.glb / Michelle.glb / Xbot.glb)
 *    from official Three.js CDN + attaches modular curved 3D gear directly onto skeleton bones,
 *    driven smoothly via THREE.AnimationMixer (Idle <-> Walk/Run crossFade).
 * 2. Instantaneous Zero-BoxGeometry Curved Sculpted Procedural Humanoid (LatheGeometry,
 *    Beveled ExtrudeGeometry, TubeGeometry & MeshPhysicalMaterial Skin Shader) rendered
 *    immediately on frame 1 and retained seamlessly if CDN streaming is unavailable.
 */

export interface RemoteHumanoidController {
  container: THREE.Group;
  mixer: THREE.AnimationMixer;
  idleAction: THREE.AnimationAction | null;
  walkAction: THREE.AnimationAction | null;
  currentState: 'idle' | 'walk';
}

export interface HumanoidRig3D {
  root: THREE.Group;
  rig: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  weaponMount: THREE.Group;
  shieldMount: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  capePivot: THREE.Group | null;
  ribbonsGroup: THREE.Group | null;
  auraGroup: THREE.Group | null;
  weaponFxGroup: THREE.Group | null;
  remoteController?: RemoteHumanoidController | null;
  _lastElapsed?: number;
  _disposed?: boolean;
}

interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

interface RemoteTemplateEntry {
  gltf: GLTF;
  needsFlipY: boolean;
  sourceKind: 'soldier' | 'michelle' | 'xbot';
}

const faceTexCache = new Map<string, THREE.CanvasTexture>();
const fabricTexCache = new Map<string, PbrTextureSet>();
const magicCircleTexCache = new Map<string, THREE.CanvasTexture>();

const remoteTemplateCache = new Map<Gender, Promise<RemoteTemplateEntry | null>>();
const sharedGltfLoader = createSafeGltfLoader();

const REMOTE_HUMANOID_CANDIDATES: Record<
  Gender,
  { url: string; needsFlipY: boolean; sourceKind: 'soldier' | 'michelle' | 'xbot' }[]
> = {
  male: [
    {
      url: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Soldier.glb',
      needsFlipY: true,
      sourceKind: 'soldier',
    },
    {
      url: 'https://threejs.org/examples/models/gltf/Soldier.glb',
      needsFlipY: true,
      sourceKind: 'soldier',
    },
    {
      url: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Xbot.glb',
      needsFlipY: false,
      sourceKind: 'xbot',
    },
  ],
  female: [
    {
      url: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Michelle.glb',
      needsFlipY: false,
      sourceKind: 'michelle',
    },
    {
      url: 'https://threejs.org/examples/models/gltf/Michelle.glb',
      needsFlipY: false,
      sourceKind: 'michelle',
    },
    {
      url: 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/models/gltf/Xbot.glb',
      needsFlipY: false,
      sourceKind: 'xbot',
    },
  ],
};

function loadGltfWithTimeout(url: string, timeoutMs = 4200): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error(`GLTF load timed out: ${url}`));
      }
    }, timeoutMs);

    sharedGltfLoader.load(
      url,
      (gltf) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        resolve(gltf);
      },
      undefined,
      (err) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function getRemoteHumanoidTemplate(gender: Gender): Promise<RemoteTemplateEntry | null> {
  const existing = remoteTemplateCache.get(gender);
  if (existing) return existing;

  const task = (async (): Promise<RemoteTemplateEntry | null> => {
    if (typeof window === 'undefined') return null;
    const candidates = REMOTE_HUMANOID_CANDIDATES[gender];
    for (const candidate of candidates) {
      try {
        const gltf = await loadGltfWithTimeout(candidate.url, 4200);
        if (gltf?.scene) {
          return {
            gltf,
            needsFlipY: candidate.needsFlipY,
            sourceKind: candidate.sourceKind,
          };
        }
      } catch {
        // Silently try next mirror or retain sculpted curved humanoid seamlessly
      }
    }
    return null;
  })();

  remoteTemplateCache.set(gender, task);
  return task;
}

export function disposeHumanoidRig(rig: HumanoidRig3D | null | undefined) {
  if (!rig) return;
  rig._disposed = true;
  if (rig.remoteController?.mixer) {
    rig.remoteController.mixer.stopAllAction();
  }
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-Resolution Procedural Face Texture (512x512)
 * UV aligned so u = 0.5 (x = 256) faces +Z directly on SphereGeometry(..., -Math.PI/2, Math.PI*2).
 */
export function getProceduralFaceTexture(
  gender: Gender,
  skinTone: string,
  hairColor: string
): THREE.CanvasTexture {
  const key = `${gender}|${skinTone}|${hairColor}`;
  const cached = faceTexCache.get(key);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 512);
  const isMale = gender === 'male';

  ctx.fillStyle = skinTone;
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createRadialGradient(256, 255, 25, 256, 260, 145);
  grad.addColorStop(0, 'rgba(255, 245, 238, 0.22)');
  grad.addColorStop(0.75, 'rgba(255, 245, 238, 0)');
  grad.addColorStop(1, 'rgba(130, 75, 45, 0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Male subtle jawline & cheekbone contour vs Female soft rosy blush
  if (isMale) {
    ctx.fillStyle = 'rgba(120, 72, 46, 0.12)';
    ctx.beginPath();
    ctx.ellipse(196, 294, 18, 8, -0.35, 0, Math.PI * 2);
    ctx.ellipse(316, 294, 18, 8, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const cx of [205, 307]) {
    const blush = ctx.createRadialGradient(cx, 286, 2, cx, 286, isMale ? 16 : 26);
    blush.addColorStop(0, isMale ? 'rgba(244, 114, 130, 0.18)' : 'rgba(251, 113, 133, 0.48)');
    blush.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.ellipse(cx, 286, isMale ? 16 : 26, isMale ? 9 : 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const irisTop = isMale ? '#1E3A5F' : '#312E81';
  const irisMid = isMale ? '#334155' : '#4F46E5';
  const irisBot = isMale ? '#64748B' : '#A855F7';

  for (const side of [-1, 1]) {
    const ex = 256 + side * 34;
    const ey = 254;
    const eyeRx = isMale ? 15 : 17.5;
    const eyeRy = isMale ? 10 : 15;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeRx - 1, eyeRy - 0.5, 0, 0, Math.PI * 2);
    ctx.clip();

    const irisG = ctx.createLinearGradient(ex, ey - eyeRy, ex, ey + eyeRy);
    irisG.addColorStop(0, irisTop);
    irisG.addColorStop(0.55, irisMid);
    irisG.addColorStop(1, irisBot);
    ctx.fillStyle = irisG;
    ctx.beginPath();
    ctx.arc(ex - side * 1.5, ey + 1, isMale ? 9.5 : 11.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex - side * 1.5, ey + 1, isMale ? 4.8 : 5.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 4.5, ey - 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 4.2, ey + 4.2, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = isMale ? 3.2 : 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 0.5, eyeRx + 1, eyeRy, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    if (!isMale) {
      ctx.lineWidth = 2.4;
      for (let lash = 0; lash < 3; lash++) {
        const lx = ex + side * (eyeRx - 2 + lash * 1.5);
        const ly = ey - 5 + lash * 3.5;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + side * 6, ly - 3, lx + side * 9, ly - 7 + lash * 2);
        ctx.stroke();
      }
    }

    ctx.strokeStyle = hairColor;
    ctx.lineWidth = isMale ? 5.0 : 2.8;
    ctx.beginPath();
    if (isMale) {
      ctx.moveTo(ex - side * 14, ey - 18);
      ctx.lineTo(ex + side * 15, ey - 22);
    } else {
      ctx.moveTo(ex - side * 13, ey - 21);
      ctx.quadraticCurveTo(ex, ey - 27, ex + side * 14, ey - 20);
    }
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(130, 75, 45, 0.22)';
  ctx.beginPath();
  ctx.ellipse(256, 286, 3.2, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isMale ? '#8D493A' : '#E11D48';
  ctx.lineWidth = isMale ? 3.0 : 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isMale) {
    ctx.moveTo(244, 314);
    ctx.quadraticCurveTo(256, 320, 268, 313);
    ctx.stroke();
  } else {
    ctx.moveTo(245, 313);
    ctx.quadraticCurveTo(256, 322, 267, 313);
    ctx.stroke();
    ctx.fillStyle = 'rgba(244, 63, 94, 0.42)';
    ctx.beginPath();
    ctx.ellipse(256, 318, 7.8, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, true, 1, 1);
  tex.anisotropy = 4;
  faceTexCache.set(key, tex);
  return tex;
}

type FabricKind =
  | 'plaid'
  | 'denim'
  | 'ripped_denim'
  | 'leather'
  | 'mage_cloth'
  | 'knight_plate'
  | 'adventurer_cloth'
  | 'hoodie'
  | 'lace'
  | 'tuxedo'
  | 'dragon_armor'
  | 'god_silk'
  | 'straw';

function getProceduralFabricTextures(kind: FabricKind, hexColor: string): PbrTextureSet {
  const key = `${kind}|${hexColor}`;
  const cached = fabricTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const [mapC, mCtx] = createCanvas(size, size);
  const [bumpC, bCtx] = createCanvas(size, size);
  const [roughC, rCtx] = createCanvas(size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#D0D0D0';
  rCtx.fillRect(0, 0, size, size);

  if (kind === 'plaid') {
    mCtx.fillStyle = '#FFF8EE';
    mCtx.fillRect(0, 0, size, size);
    mCtx.fillStyle = 'rgba(220, 38, 38, 0.62)';
    for (let i = 0; i < size; i += 32) {
      mCtx.fillRect(i, 0, 12, size);
      mCtx.fillRect(0, i, size, 12);
    }
    mCtx.fillStyle = 'rgba(202, 138, 4, 0.35)';
    for (let i = 16; i < size; i += 32) {
      mCtx.fillRect(i, 0, 4, size);
      mCtx.fillRect(0, i, size, 4);
    }
    bCtx.fillStyle = '#9C9C9C';
    for (let y = 0; y < size; y += 4) {
      bCtx.fillRect(0, y, size, 1);
      bCtx.fillRect(y, 0, 1, size);
    }
  } else if (kind === 'denim' || kind === 'ripped_denim') {
    mCtx.fillStyle = hexColor;
    mCtx.fillRect(0, 0, size, size);
    mCtx.strokeStyle = 'rgba(255,255,255,0.12)';
    bCtx.strokeStyle = '#A8A8A8';
    mCtx.lineWidth = 1.5;
    bCtx.lineWidth = 1.5;
    for (let i = -size; i < size * 2; i += 6) {
      mCtx.beginPath();
      mCtx.moveTo(i, 0);
      mCtx.lineTo(i + size, size);
      mCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(i, 0);
      bCtx.lineTo(i + size, size);
      bCtx.stroke();
    }
  } else if (kind === 'tuxedo') {
    const g = mCtx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, hexColor);
    g.addColorStop(1, '#7F1D1D');
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, size, size);
    mCtx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x < size; x += 8) {
      mCtx.fillRect(x, 0, 1, size);
    }
    // Velvet cape weave bump
    bCtx.fillStyle = '#929292';
    for (let y = 0; y < size; y += 4) {
      bCtx.fillRect(0, y, size, 1);
    }
    rCtx.fillStyle = '#989898';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'god_silk') {
    const g = mCtx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, '#FFFDF7');
    g.addColorStop(0.5, '#FEF9C3');
    g.addColorStop(1, '#FFFDF7');
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, size, size);
    mCtx.strokeStyle = '#EAB308';
    bCtx.strokeStyle = '#D4D4D4';
    mCtx.lineWidth = 3;
    for (let y = 32; y < size; y += 64) {
      mCtx.strokeRect(8, y - 16, size - 16, 32);
      bCtx.strokeRect(8, y - 16, size - 16, 32);
    }
    rCtx.fillStyle = '#555555';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'leather') {
    mCtx.fillStyle = hexColor;
    mCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#7C7C7C';
    rCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 8) {
      for (let x = 0; x < size; x += 8) {
        const shade = ((x * 13 + y * 29) % 19) - 9;
        mCtx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.12)';
        mCtx.fillRect(x, y, 6, 6);
        bCtx.fillStyle = shade > 0 ? '#A4A4A4' : '#646464';
        bCtx.fillRect(x, y, 6, 6);
      }
    }
    mCtx.strokeStyle = 'rgba(217, 179, 130, 0.28)';
    mCtx.setLineDash([4, 4]);
    mCtx.lineWidth = 2;
    mCtx.strokeRect(12, 12, size - 24, size - 24);
    mCtx.setLineDash([]);
  } else if (kind === 'mage_cloth') {
    const g = mCtx.createLinearGradient(0, 0, 0, size);
    g.addColorStop(0, hexColor);
    g.addColorStop(1, '#1E1B4B');
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 6) {
      bCtx.fillStyle = y % 12 === 0 ? '#969696' : '#747474';
      bCtx.fillRect(0, y, size, 3);
    }
    mCtx.strokeStyle = 'rgba(250, 204, 21, 0.48)';
    bCtx.strokeStyle = '#C8C8C8';
    mCtx.lineWidth = 3;
    bCtx.lineWidth = 3;
    for (let x = 32; x < size; x += 64) {
      mCtx.beginPath();
      mCtx.arc(x, size * 0.5, 16, 0, Math.PI * 2);
      mCtx.stroke();
      bCtx.beginPath();
      bCtx.arc(x, size * 0.5, 16, 0, Math.PI * 2);
      bCtx.stroke();
    }
    rCtx.fillStyle = '#B8B8B8';
    rCtx.fillRect(0, 0, size, size);
  } else if (kind === 'knight_plate') {
    const g = mCtx.createLinearGradient(0, 0, size, size);
    g.addColorStop(0, '#F8FAFC');
    g.addColorStop(0.5, '#E2E8F0');
    g.addColorStop(1, '#CBD5E1');
    mCtx.fillStyle = g;
    mCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = '#282828';
    rCtx.fillRect(0, 0, size, size);
    mCtx.strokeStyle = 'rgba(255,255,255,0.28)';
    for (let y = 0; y < size; y += 4) {
      mCtx.fillRect(0, y, size, 1);
    }
    mCtx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
    bCtx.strokeStyle = '#525252';
    mCtx.lineWidth = 2.5;
    bCtx.lineWidth = 2.5;
    for (let y = 64; y < size; y += 64) {
      mCtx.beginPath();
      mCtx.moveTo(0, y);
      mCtx.lineTo(size, y);
      mCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
      for (let x = 24; x < size; x += 48) {
        bCtx.fillStyle = '#EEEEEE';
        bCtx.beginPath();
        bCtx.arc(x, y - 10, 3.5, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  } else if (kind === 'adventurer_cloth') {
    mCtx.fillStyle = '#4A3B2C';
    mCtx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 6) {
      mCtx.fillStyle = y % 12 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
      mCtx.fillRect(0, y, size, 3);
      bCtx.fillStyle = y % 12 === 0 ? '#989898' : '#707070';
      bCtx.fillRect(0, y, size, 3);
    }
    mCtx.strokeStyle = 'rgba(217, 179, 130, 0.25)';
    mCtx.lineWidth = 2;
    mCtx.strokeRect(10, 10, size - 20, size - 20);
    rCtx.fillStyle = '#DCDCDC';
    rCtx.fillRect(0, 0, size, size);
  } else {
    mCtx.fillStyle = '#FACC15';
    mCtx.fillRect(0, 0, size, size);
    mCtx.strokeStyle = '#CA8A04';
    bCtx.strokeStyle = '#C4C4C4';
    mCtx.lineWidth = 3;
    bCtx.lineWidth = 3;
    for (let y = 0; y < size; y += 12) {
      mCtx.beginPath();
      mCtx.moveTo(0, y);
      mCtx.lineTo(size, y);
      mCtx.stroke();
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
  }

  const repeat = kind === 'knight_plate' ? 2 : 1.5;
  const result: PbrTextureSet = {
    map: finalizeTexture(mapC, true, repeat, repeat),
    bumpMap: finalizeTexture(bumpC, false, repeat, repeat),
    roughnessMap: finalizeTexture(roughC, false, repeat, repeat),
  };
  fabricTexCache.set(key, result);
  return result;
}

function getMagicCircleTexture(accentHex: string): THREE.CanvasTexture {
  const cached = magicCircleTexCache.get(accentHex);
  if (cached) return cached;

  const [canvas, ctx] = createCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;

  const glow = ctx.createRadialGradient(cx, cy, 80, cx, cy, 250);
  glow.addColorStop(0, 'rgba(255,255,255,0)');
  glow.addColorStop(0.75, `${accentHex}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = accentHex;
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 12;

  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  for (let rot = 0; rot < 2; rot++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rot * Math.PI) / 4);
    ctx.strokeRect(-138, -138, 276, 276);
    ctx.restore();
  }

  ctx.lineWidth = 3.5;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 202, cy + Math.sin(a) * 202);
    ctx.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220);
    ctx.stroke();
  }

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 110, 0, Math.PI * 2);
  ctx.stroke();

  const tex = finalizeTexture(canvas, true, 1, 1);
  magicCircleTexCache.set(accentHex, tex);
  return tex;
}

function makeMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.05
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function makeSkinPhysicalMat(skinHex: string, map?: THREE.Texture): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: map ? '#FFFFFF' : skinHex,
    ...(map ? { map } : {}),
    roughness: 0.46,
    metalness: 0.02,
    clearcoat: 0.24,
    clearcoatRoughness: 0.42,
    sheen: 0.38,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color('#FF9E80'),
  });
}

function makeKnightSteelMat(): THREE.MeshPhysicalMaterial {
  const texSet = getProceduralFabricTextures('knight_plate', '#E2E8F0');
  return new THREE.MeshPhysicalMaterial({
    color: '#F1F5F9',
    map: texSet.map,
    bumpMap: texSet.bumpMap,
    bumpScale: 0.018,
    roughnessMap: texSet.roughnessMap,
    metalness: 0.9,
    roughness: 0.15,
    clearcoat: 0.38,
    clearcoatRoughness: 0.16,
  });
}

function makeFabricMat(
  kind: FabricKind,
  tintHex: string,
  options?: {
    metalness?: number;
    roughness?: number;
    bumpScale?: number;
    emissive?: string;
    emissiveIntensity?: number;
    side?: THREE.Side;
  }
): THREE.MeshStandardMaterial {
  const texSet = getProceduralFabricTextures(kind, tintHex);
  return new THREE.MeshStandardMaterial({
    map: texSet.map,
    bumpMap: texSet.bumpMap,
    bumpScale: options?.bumpScale ?? 0.018,
    roughnessMap: texSet.roughnessMap,
    roughness: options?.roughness ?? 0.82,
    metalness: options?.metalness ?? 0.04,
    side: options?.side ?? THREE.FrontSide,
    ...(options?.emissive
      ? {
          emissive: options.emissive,
          emissiveIntensity: options.emissiveIntensity ?? 0.2,
        }
      : {}),
  });
}

function enableShadows(root: THREE.Object3D) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

// ============================================================================
// Curved Sculpted Geometry Primitives (Zero BoxGeometry!)
// ============================================================================

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  shape.moveTo(-hw + cr, -hh);
  shape.lineTo(hw - cr, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  shape.lineTo(hw, hh - cr);
  shape.quadraticCurveTo(hw, hh, hw - cr, hh);
  shape.lineTo(-hw + cr, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  shape.lineTo(-hw, -hh + cr);
  shape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return shape;
}

function makeExtrudedGeo(
  shape: THREE.Shape,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
  bevelSegments = 4,
  centerZ = true
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 16,
  });
  if (centerZ) {
    geo.translate(0, 0, -depth * 0.5);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Draped Pleated Curved Cloth Cape Geometry (Subdivided Sinusoidal Drape)
 */
function createDrapedCapeGeometry(
  topHalfW: number,
  botHalfW: number,
  height: number
): THREE.BufferGeometry {
  const segX = 20;
  const segY = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY; // 0 = collar top, 1 = flared hem bottom
    const y = -v * height;
    const halfW = THREE.MathUtils.lerp(topHalfW, botHalfW, Math.pow(v, 0.85));
    const sweepBack = -Math.pow(v, 1.35) * 0.14 - Math.sin(v * Math.PI) * 0.04;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX; // 0..1 across width
      const nx = (u - 0.5) * 2; // -1..1
      // Wrap gently around shoulders at top, flare gracefully with 4 pleated cloth folds toward bottom
      const wrapArcZ = (1 - nx * nx) * -0.055 * (1 - v * 0.65);
      const pleats = Math.sin(u * Math.PI * 5) * 0.026 * (0.2 + v * 0.8);
      const x = nx * halfW;
      const z = sweepBack + wrapArcZ + pleats;

      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }

  const rowStride = segX + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * rowStride + ix;
      const b = a + 1;
      const c = (iy + 1) * rowStride + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildFlowingCape3D(
  topHalfW: number,
  botHalfW: number,
  height: number,
  capeMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const capePivot = new THREE.Group();
  const clothGeo = createDrapedCapeGeometry(topHalfW, botHalfW, height);
  const clothMesh = new THREE.Mesh(clothGeo, capeMat);
  capePivot.add(clothMesh);

  // Curved golden edge trim tube along hem
  const hemCurvePoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const nx = (u - 0.5) * 2;
    const z = -0.14 - Math.sin(u * Math.PI * 5) * 0.026;
    hemCurvePoints.push(new THREE.Vector3(nx * botHalfW, -height, z));
  }
  const hemCurve = new THREE.CatmullRomCurve3(hemCurvePoints);
  const hemTrim = new THREE.Mesh(new THREE.TubeGeometry(hemCurve, 24, 0.011, 8, false), goldMat);
  capePivot.add(hemTrim);

  // Golden cloak clasps pinning cape to shoulders
  for (const sx of [-1, 1]) {
    const clasp = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 8, 16), goldMat);
    clasp.position.set(sx * topHalfW * 0.88, -0.01, 0.02);
    clasp.rotation.y = sx * 0.35;
    capePivot.add(clasp);
  }

  return capePivot;
}

/**
 * Curved Sculpted Torso & Pelvis using LatheGeometry (Gender-Differentiated)
 */
function createSculptedTorsoGeometry(
  isMale: boolean,
  torsoH: number,
  chestTopR: number,
  waistR: number
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = isMale
    ? [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(waistR * 0.96, 0.02),
        new THREE.Vector2(waistR * 0.92, torsoH * 0.24),
        new THREE.Vector2(waistR * 1.02, torsoH * 0.48),
        new THREE.Vector2(chestTopR * 1.06, torsoH * 0.74),
        new THREE.Vector2(chestTopR * 1.08, torsoH * 0.88),
        new THREE.Vector2(chestTopR * 0.84, torsoH * 0.97),
        new THREE.Vector2(0.001, torsoH),
      ]
    : [
        new THREE.Vector2(0.001, 0),
        new THREE.Vector2(waistR * 1.06, 0.02),
        new THREE.Vector2(waistR * 0.86, torsoH * 0.28),
        new THREE.Vector2(waistR * 0.94, torsoH * 0.48),
        new THREE.Vector2(chestTopR * 1.12, torsoH * 0.7),
        new THREE.Vector2(chestTopR * 1.0, torsoH * 0.88),
        new THREE.Vector2(chestTopR * 0.78, torsoH * 0.97),
        new THREE.Vector2(0.001, torsoH),
      ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedPelvisGeometry(
  isMale: boolean,
  waistR: number,
  hipR: number
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = isMale
    ? [
        new THREE.Vector2(0.001, -0.11),
        new THREE.Vector2(hipR * 0.92, -0.09),
        new THREE.Vector2(hipR * 1.02, -0.02),
        new THREE.Vector2(waistR * 1.0, 0.09),
        new THREE.Vector2(0.001, 0.11),
      ]
    : [
        new THREE.Vector2(0.001, -0.11),
        new THREE.Vector2(hipR * 0.96, -0.08),
        new THREE.Vector2(hipR * 1.12, -0.01),
        new THREE.Vector2(waistR * 0.94, 0.09),
        new THREE.Vector2(0.001, 0.11),
      ];
  const geo = new THREE.LatheGeometry(pts, 26);
  geo.computeVertexNormals();
  return geo;
}

function createContouredLimbGeometry(
  topR: number,
  midR: number,
  botR: number,
  length: number
): THREE.LatheGeometry {
  const half = length * 0.5;
  const pts = [
    new THREE.Vector2(0.001, -half),
    new THREE.Vector2(botR * 0.85, -half + 0.015),
    new THREE.Vector2(botR, -half * 0.65),
    new THREE.Vector2(midR, 0),
    new THREE.Vector2(topR, half * 0.65),
    new THREE.Vector2(topR * 0.85, half - 0.015),
    new THREE.Vector2(0.001, half),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Curved Sculpted Boots (Zero BoxGeometry!)
 */
function buildSculptedBoot3D(
  shoeMat: THREE.Material,
  goldMat: THREE.Material,
  isKnightGreave: boolean
): THREE.Group {
  const boot = new THREE.Group();

  // Curved rounded-toe sole & upper foot shape
  const footShape = new THREE.Shape();
  footShape.moveTo(-0.056, -0.075);
  footShape.quadraticCurveTo(0, -0.095, 0.056, -0.075);
  footShape.lineTo(0.062, 0.075);
  footShape.quadraticCurveTo(0.064, 0.145, 0, 0.155);
  footShape.quadraticCurveTo(-0.064, 0.145, -0.062, 0.075);
  footShape.closePath();

  const soleGeo = new THREE.ExtrudeGeometry(footShape, {
    steps: 1,
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.012,
    bevelSegments: 4,
    curveSegments: 14,
  });
  soleGeo.rotateX(Math.PI / 2);
  soleGeo.computeVertexNormals();
  const shoeBody = new THREE.Mesh(soleGeo, shoeMat);
  shoeBody.position.set(0, 0.02, 0.015);
  boot.add(shoeBody);

  // Flared contoured ankle cuff (LatheGeometry)
  const cuffGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.06, 0),
      new THREE.Vector2(0.068, 0.04),
      new THREE.Vector2(0.074, 0.09),
      new THREE.Vector2(0.066, 0.105),
    ],
    18
  );
  const cuff = new THREE.Mesh(cuffGeo, isKnightGreave ? goldMat : shoeMat);
  cuff.position.set(0, 0.01, -0.01);
  boot.add(cuff);

  if (isKnightGreave) {
    // Sabaton armored toe cap
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      goldMat
    );
    toeCap.position.set(0, -0.01, 0.105);
    toeCap.scale.set(1.0, 0.72, 1.25);
    boot.add(toeCap);
  }

  return boot;
}

/**
 * Teardrop Heraldic Knight Shield (ExtrudeGeometry with smooth Bezier curves)
 */
export function buildTeardropKnightShield3D(
  steelMat: THREE.Material,
  goldMat: THREE.Material,
  accentColor: string
): THREE.Group {
  const shieldGroup = new THREE.Group();

  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, -0.29);
  shieldShape.bezierCurveTo(0.14, -0.17, 0.2, 0.02, 0.175, 0.16);
  shieldShape.bezierCurveTo(0.155, 0.24, 0.08, 0.275, 0, 0.275);
  shieldShape.bezierCurveTo(-0.08, 0.275, -0.155, 0.24, -0.175, 0.16);
  shieldShape.bezierCurveTo(-0.2, 0.02, -0.14, -0.17, 0, -0.29);

  // Outer silver steel rim
  const rimGeo = makeExtrudedGeo(shieldShape, 0.028, 0.018, 0.014, 4, true);
  const rimMesh = new THREE.Mesh(rimGeo, steelMat);
  shieldGroup.add(rimMesh);

  // Inner royal/crimson enameled shield face
  const innerMat = new THREE.MeshPhysicalMaterial({
    color: accentColor === '#3B82F6' ? '#991B1B' : accentColor,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.55,
  });
  const innerMesh = new THREE.Mesh(rimGeo.clone(), innerMat);
  innerMesh.scale.set(0.84, 0.84, 0.7);
  innerMesh.position.z = 0.014;
  shieldGroup.add(innerMesh);

  // Heraldic Golden Cross & Boss Emblem
  const emblemVertShape = makeRoundedRectShape(0.044, 0.34, 0.016);
  const emblemHorizShape = makeRoundedRectShape(0.22, 0.044, 0.016);
  const emblemV = new THREE.Mesh(
    makeExtrudedGeo(emblemVertShape, 0.016, 0.008, 0.006, 3, true),
    goldMat
  );
  emblemV.position.set(0, 0.01, 0.032);
  const emblemH = new THREE.Mesh(
    makeExtrudedGeo(emblemHorizShape, 0.016, 0.008, 0.006, 3, true),
    goldMat
  );
  emblemH.position.set(0, 0.055, 0.032);
  const centerBoss = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), goldMat);
  centerBoss.scale.set(1, 1, 0.55);
  centerBoss.position.set(0, 0.055, 0.04);
  shieldGroup.add(emblemV, emblemH, centerBoss);

  enableShadows(shieldGroup);
  return shieldGroup;
}

/**
 * Curved Domed Knight Greathelm / Sallet with Feather Plume (Zero BoxGeometry!)
 */
export function buildKnightHelmet3D(
  headR: number,
  steelMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const helmGroup = new THREE.Group();

  // Contoured LatheGeometry dome + flared neck guard
  const domePts = [
    new THREE.Vector2(headR * 1.24, -headR * 0.45),
    new THREE.Vector2(headR * 1.15, -headR * 0.1),
    new THREE.Vector2(headR * 1.13, headR * 0.35),
    new THREE.Vector2(headR * 1.02, headR * 0.78),
    new THREE.Vector2(headR * 0.65, headR * 1.12),
    new THREE.Vector2(0.001, headR * 1.24),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 28, Math.PI * 0.18, Math.PI * 1.64);
  // Rotate so open face faces +Z cleanly while protecting crown, sides & back
  domeGeo.rotateY(-Math.PI / 2);
  domeGeo.computeVertexNormals();
  const dome = new THREE.Mesh(domeGeo, steelMat);
  dome.position.y = headR * 0.04;
  helmGroup.add(dome);

  // Full upper dome cap
  const topCap = new THREE.Mesh(
    new THREE.SphereGeometry(headR * 1.14, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    steelMat
  );
  topCap.position.y = headR * 0.14;
  helmGroup.add(topCap);

  // Sculpted Curved Visor / Brow Guard (ExtrudeGeometry)
  const visorShape = new THREE.Shape();
  visorShape.moveTo(-headR * 1.05, headR * 0.18);
  visorShape.quadraticCurveTo(0, headR * 0.44, headR * 1.05, headR * 0.18);
  visorShape.lineTo(headR * 0.96, -headR * 0.02);
  visorShape.quadraticCurveTo(0, headR * 0.18, -headR * 0.96, -headR * 0.02);
  visorShape.closePath();

  const visorGeo = makeExtrudedGeo(visorShape, headR * 0.48, 0.015, 0.012, 4, true);
  const visor = new THREE.Mesh(visorGeo, steelMat);
  visor.position.set(0, headR * 0.24, headR * 0.88);
  visor.rotation.x = 0.22;
  helmGroup.add(visor);

  // Golden crest arch over helmet crown
  const crestCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, headR * 0.46, headR * 1.1),
    new THREE.Vector3(0, headR * 1.18, headR * 0.55),
    new THREE.Vector3(0, headR * 1.32, -headR * 0.15),
    new THREE.Vector3(0, headR * 0.96, -headR * 0.98),
  ]);
  const crestRidge = new THREE.Mesh(
    new THREE.TubeGeometry(crestCurve, 22, headR * 0.085, 8, false),
    goldMat
  );
  helmGroup.add(crestRidge);

  // Sweeping Crimson Feather Plume (TubeGeometry + Tapered Sculpted Barbs)
  const plumeMat = makeMat('#DC2626', 0.52, 0.08);
  const plumeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, headR * 1.3, -headR * 0.05),
    new THREE.Vector3(0, headR * 1.62, -headR * 0.55),
    new THREE.Vector3(0, headR * 1.48, -headR * 1.25),
    new THREE.Vector3(0, headR * 0.92, -headR * 1.68),
  ]);
  const plumeTube = new THREE.Mesh(
    new THREE.TubeGeometry(plumeCurve, 20, headR * 0.16, 10, false),
    plumeMat
  );
  helmGroup.add(plumeTube);

  const plumeTip = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.18, headR * 0.46, 10), plumeMat);
  plumeTip.position.set(0, headR * 0.74, -headR * 1.74);
  plumeTip.rotation.x = -Math.PI * 0.82;
  helmGroup.add(plumeTip);

  // Cheek plates curved around jawline
  for (const sx of [-1, 1]) {
    const cheekShape = makeRoundedRectShape(headR * 0.46, headR * 0.58, headR * 0.16);
    const cheek = new THREE.Mesh(makeExtrudedGeo(cheekShape, 0.02, 0.008, 0.008, 3, true), steelMat);
    cheek.position.set(sx * headR * 0.96, -headR * 0.16, headR * 0.45);
    cheek.rotation.y = sx * 0.65;
    helmGroup.add(cheek);
  }

  enableShadows(helmGroup);
  return helmGroup;
}

/**
 * Curved Knight Armor Breastplate, Waist Tassets, Layered Pauldrons & Flowing Crimson Cape
 */
function buildKnightArmorAttachmentSet(params: {
  isMale: boolean;
  torsoH: number;
  chestTopR: number;
  waistR: number;
  shoulderSpan: number;
  accentColor: string;
  steelMat: THREE.Material;
  goldMat: THREE.Material;
  attachBaseBodyShell?: boolean;
}): {
  armorGroup: THREE.Group;
  capePivot: THREE.Group;
} {
  const {
    isMale,
    torsoH,
    chestTopR,
    waistR,
    shoulderSpan,
    accentColor,
    steelMat,
    goldMat,
    attachBaseBodyShell = false,
  } = params;
  const armorGroup = new THREE.Group();

  // Contoured steel breastplate cuirass (LatheGeometry)
  if (attachBaseBodyShell) {
    const cuirassGeo = createSculptedTorsoGeometry(isMale, torsoH * 0.96, chestTopR * 1.07, waistR * 1.04);
    const cuirass = new THREE.Mesh(cuirassGeo, steelMat);
    cuirass.scale.set(1.16, 1, 0.82);
    cuirass.position.y = 0.01;
    armorGroup.add(cuirass);
  }

  // Sculpted Pectoral Breastplate Overlay (Curved Beveled ExtrudeGeometry)
  const plateShape = new THREE.Shape();
  plateShape.moveTo(0, -0.15);
  plateShape.bezierCurveTo(0.14, -0.1, 0.18, 0.06, 0.15, 0.16);
  plateShape.quadraticCurveTo(0, 0.12, -0.15, 0.16);
  plateShape.bezierCurveTo(-0.18, 0.06, -0.14, -0.1, 0, -0.15);

  const pectoralPlate = new THREE.Mesh(
    makeExtrudedGeo(plateShape, 0.045, 0.018, 0.014, 4, true),
    steelMat
  );
  pectoralPlate.position.set(0, torsoH * 0.62, chestTopR * 0.7);
  pectoralPlate.scale.set(isMale ? 1.08 : 0.92, 1.0, 1.0);
  armorGroup.add(pectoralPlate);

  // Embossed Golden Heraldic Crest on Breastplate
  const crestShape = new THREE.Shape();
  crestShape.moveTo(0, -0.07);
  crestShape.lineTo(0.052, 0.01);
  crestShape.lineTo(0.036, 0.065);
  crestShape.lineTo(0, 0.085);
  crestShape.lineTo(-0.036, 0.065);
  crestShape.lineTo(-0.052, 0.01);
  crestShape.closePath();

  const knightCrest = new THREE.Mesh(
    makeExtrudedGeo(crestShape, 0.016, 0.008, 0.006, 3, true),
    goldMat
  );
  knightCrest.position.set(0, torsoH * 0.64, chestTopR * 0.86);
  armorGroup.add(knightCrest);

  // Layered Curved Steel Waist Tassets (front + side faulds)
  for (const angle of [-0.55, 0, 0.55]) {
    const tassetShape = makeRoundedRectShape(0.105, 0.14, 0.032);
    const tasset = new THREE.Mesh(
      makeExtrudedGeo(tassetShape, 0.018, 0.008, 0.006, 3, true),
      steelMat
    );
    const rad = waistR * 1.18;
    tasset.position.set(Math.sin(angle) * rad, 0.02, Math.cos(angle) * rad * 0.78);
    tasset.rotation.y = angle;
    tasset.rotation.x = -0.18;
    armorGroup.add(tasset);
  }

  // Double-Tiered Curved Knight Pauldrons (Shoulder Guards)
  for (const sx of [-1, 1]) {
    const pauldronBase = new THREE.Mesh(
      new THREE.SphereGeometry(isMale ? 0.132 : 0.112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      steelMat
    );
    pauldronBase.position.set(sx * (shoulderSpan * 0.52), torsoH - 0.01, 0);
    pauldronBase.scale.set(1.16, 0.88, 1.08);
    pauldronBase.rotation.z = sx * -0.25;

    const pauldronUpperLame = new THREE.Mesh(
      new THREE.SphereGeometry(isMale ? 0.105 : 0.088, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      steelMat
    );
    pauldronUpperLame.position.set(sx * (shoulderSpan * 0.48), torsoH + 0.045, 0);
    pauldronUpperLame.scale.set(1.1, 0.78, 1.05);
    pauldronUpperLame.rotation.z = sx * -0.15;

    const pauldronTrim = new THREE.Mesh(
      new THREE.TorusGeometry(isMale ? 0.128 : 0.108, 0.015, 8, 22),
      goldMat
    );
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = sx * -0.25;
    pauldronTrim.position.set(sx * (shoulderSpan * 0.52), torsoH - 0.02, 0);

    armorGroup.add(pauldronBase, pauldronUpperLame, pauldronTrim);
  }

  // Flowing Pleated Crimson Cape with Golden Trim
  const capeColor = accentColor === '#3B82F6' ? '#991B1B' : accentColor;
  const capeMat = makeFabricMat('tuxedo', capeColor, {
    roughness: 0.68,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const capePivot = buildFlowingCape3D(0.22, 0.36, 0.92, capeMat, goldMat);
  capePivot.position.set(0, torsoH - 0.03, -0.14);
  armorGroup.add(capePivot);

  return { armorGroup, capePivot };
}

/**
 * 3D Sculpted Curved Weapons (Knight Broadsword with Fuller & S-Crossguard,
 * Flame Greatsword, Sacred Spear, Arcane Staff, Cosmic Sword) — Zero BoxGeometry!
 */
export function buildWeapon3D(
  weaponId: WeaponVisualId,
  enhanceLevelRaw = 0
): { weaponGroup: THREE.Group; fxGroup: THREE.Group | null } {
  const weaponGroup = new THREE.Group();
  if (weaponId === 'none') {
    return { weaponGroup, fxGroup: null };
  }

  const enh = Math.max(0, Math.min(20, Math.floor(enhanceLevelRaw || 0)));
  const auraColor =
    enh >= 20
      ? '#FDE047'
      : enh >= 13
      ? '#F43F5E'
      : enh >= 7
      ? '#38BDF8'
      : enh >= 1
      ? '#93C5FD'
      : null;
  const glowPower = enh >= 20 ? 1.55 : enh >= 13 ? 1.15 : enh >= 7 ? 0.75 : enh >= 1 ? 0.38 : 0;

  const steelMat = new THREE.MeshPhysicalMaterial({
    color: '#F1F5F9',
    roughness: 0.16,
    metalness: 0.9,
    clearcoat: 0.35,
    ...(auraColor ? { emissive: auraColor, emissiveIntensity: glowPower * 0.3 } : {}),
  });
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#FACC15',
    roughness: 0.2,
    metalness: 0.88,
    clearcoat: 0.25,
    ...(enh >= 13 ? { emissive: '#F59E0B', emissiveIntensity: 0.45 } : {}),
  });
  const gripMat = makeFabricMat('leather', '#451A03', { roughness: 0.72 });

  if (weaponId === 'sword') {
    // Detailed Curved Knight Sword: Tapered Beveled Blade + Fuller + Ornate Curved Crossguard
    const gripGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.028, -0.11),
        new THREE.Vector2(0.022, -0.05),
        new THREE.Vector2(0.026, 0.0),
        new THREE.Vector2(0.022, 0.05),
        new THREE.Vector2(0.028, 0.11),
      ],
      14
    );
    const grip = new THREE.Mesh(gripGeo, gripMat);

    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 1), goldMat);
    pommel.position.y = -0.135;

    // Ornate S-curve swept crossguard
    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.145, 0.145, 0),
      new THREE.Vector3(-0.075, 0.115, 0),
      new THREE.Vector3(0, 0.125, 0),
      new THREE.Vector3(0.075, 0.115, 0),
      new THREE.Vector3(0.145, 0.145, 0),
    ]);
    const guard = new THREE.Mesh(
      new THREE.TubeGeometry(guardCurve, 24, 0.018, 10, false),
      goldMat
    );
    const guardGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.026, 0),
      new THREE.MeshPhysicalMaterial({ color: '#38BDF8', emissive: '#0284C7', emissiveIntensity: 0.7, roughness: 0.1 })
    );
    guardGem.position.set(0, 0.125, 0.018);

    // Tapered Sculpted Steel Blade (ExtrudeGeometry)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.044, 0.13);
    bladeShape.lineTo(0.044, 0.13);
    bladeShape.lineTo(0.032, 0.88);
    bladeShape.lineTo(0, 1.06);
    bladeShape.lineTo(-0.032, 0.88);
    bladeShape.closePath();
    const blade = new THREE.Mesh(
      makeExtrudedGeo(bladeShape, 0.008, 0.008, 0.006, 3, true),
      steelMat
    );

    // Central Blood Fuller Groove Ridge (ร่องเลือดกลางใบดาบ)
    const fullerShape = new THREE.Shape();
    fullerShape.moveTo(-0.01, 0.17);
    fullerShape.lineTo(0.01, 0.17);
    fullerShape.lineTo(0.006, 0.78);
    fullerShape.lineTo(0, 0.81);
    fullerShape.lineTo(-0.006, 0.78);
    fullerShape.closePath();
    const fuller = new THREE.Mesh(
      makeExtrudedGeo(fullerShape, 0.018, 0.003, 0.002, 2, true),
      goldMat
    );

    weaponGroup.add(grip, pommel, guard, guardGem, blade, fuller);
  } else if (weaponId === 'greatsword') {
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: '#1E293B',
      roughness: 0.24,
      metalness: 0.84,
      emissive: '#991B1B',
      emissiveIntensity: 0.35 + glowPower * 0.25,
    });
    const flameEdgeMat = new THREE.MeshStandardMaterial({
      color: '#FB923C',
      emissive: enh >= 20 ? '#FDE047' : '#EA580C',
      emissiveIntensity: Math.max(0.95, glowPower * 1.05),
      roughness: 0.18,
      metalness: 0.3,
    });
    const hilt = new THREE.Mesh(createContouredLimbGeometry(0.028, 0.024, 0.032, 0.3), gripMat);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 1), goldMat);
    pommel.position.y = -0.16;

    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.19, 0.2, 0),
      new THREE.Vector3(-0.09, 0.14, 0),
      new THREE.Vector3(0, 0.16, 0),
      new THREE.Vector3(0.09, 0.14, 0),
      new THREE.Vector3(0.19, 0.2, 0),
    ]);
    const guard = new THREE.Mesh(new THREE.TubeGeometry(guardCurve, 24, 0.026, 10, false), obsidianMat);
    const emberCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), flameEdgeMat);
    emberCore.position.set(0, 0.16, 0.032);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.075, 0.17);
    bladeShape.lineTo(0.075, 0.17);
    bladeShape.lineTo(0.058, 1.08);
    bladeShape.lineTo(0, 1.32);
    bladeShape.lineTo(-0.058, 1.08);
    bladeShape.closePath();
    const mainBlade = new THREE.Mesh(makeExtrudedGeo(bladeShape, 0.016, 0.01, 0.008, 3, true), obsidianMat);
    const flameBlade = new THREE.Mesh(makeExtrudedGeo(bladeShape, 0.006, 0.012, 0.016, 3, true), flameEdgeMat);

    weaponGroup.add(hilt, pommel, guard, emberCore, mainBlade, flameBlade);
  } else if (weaponId === 'spear') {
    const whiteGoldMat = new THREE.MeshPhysicalMaterial({
      color: '#FEF9C3',
      roughness: 0.18,
      metalness: 0.86,
      emissive: '#FACC15',
      emissiveIntensity: 0.25 + glowPower * 0.25,
    });
    const radiantTipMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: enh >= 13 ? '#FDE047' : '#38BDF8',
      emissiveIntensity: Math.max(0.95, glowPower),
      roughness: 0.12,
      metalness: 0.35,
    });
    const shaft = new THREE.Mesh(createContouredLimbGeometry(0.022, 0.024, 0.024, 1.38), whiteGoldMat);
    shaft.position.y = 0.44;
    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.13, 1.15, 0),
      new THREE.Vector3(0, 1.11, 0),
      new THREE.Vector3(0.13, 1.15, 0),
    ]);
    const wingedGuard = new THREE.Mesh(new THREE.TubeGeometry(guardCurve, 16, 0.02, 8, false), goldMat);
    const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 12), makeMat('#DC2626', 0.65));
    tassel.position.set(0, 1.0, 0.03);
    const spearTipShape = new THREE.Shape();
    spearTipShape.moveTo(-0.052, 1.14);
    spearTipShape.quadraticCurveTo(0.055, 1.24, 0, 1.48);
    spearTipShape.quadraticCurveTo(-0.055, 1.24, -0.052, 1.14);
    const spearBlade = new THREE.Mesh(makeExtrudedGeo(spearTipShape, 0.014, 0.01, 0.008, 3, true), radiantTipMat);
    weaponGroup.add(shaft, wingedGuard, tassel, spearBlade);
  } else if (weaponId === 'hammer') {
    const haft = new THREE.Mesh(createContouredLimbGeometry(0.026, 0.028, 0.03, 0.92), gripMat);
    haft.position.y = 0.34;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.016, 10, 18), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.76;
    const headDrum = new THREE.Mesh(
      createContouredLimbGeometry(0.145, 0.158, 0.145, 0.36),
      enh >= 13 ? goldMat : steelMat
    );
    headDrum.rotation.z = Math.PI / 2;
    headDrum.position.y = 0.82;
    for (const sx of [-0.19, 0.19]) {
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 12), goldMat);
      cap.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      cap.position.set(sx, 0.82, 0);
      weaponGroup.add(cap);
    }
    weaponGroup.add(haft, collar, headDrum);
  } else if (weaponId === 'staff') {
    const pole = new THREE.Mesh(createContouredLimbGeometry(0.022, 0.025, 0.028, 1.12), goldMat);
    pole.position.y = 0.44;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.024, 10, 26), goldMat);
    ring.position.y = 1.1;
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 22), goldMat);
    innerRing.position.y = 1.1;
    innerRing.rotation.y = Math.PI / 2;
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.085, 1),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: auraColor ?? '#6366F1',
        emissiveIntensity: Math.max(0.95, glowPower),
        roughness: 0.12,
        metalness: 0.25,
      })
    );
    orb.position.y = 1.1;
    orb.userData.spinCrystal = true;
    weaponGroup.add(pole, ring, innerRing, orb);
  } else {
    const hilt = new THREE.Mesh(createContouredLimbGeometry(0.024, 0.026, 0.028, 0.25), goldMat);
    const guardCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.15, 0.16, 0),
      new THREE.Vector3(0, 0.13, 0),
      new THREE.Vector3(0.15, 0.16, 0),
    ]);
    const guardWing = new THREE.Mesh(new THREE.TubeGeometry(guardCurve, 18, 0.02, 8, false), goldMat);
    const coreGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.042, 0),
      new THREE.MeshStandardMaterial({ color: '#F472B6', emissive: '#EC4899', emissiveIntensity: 1.2 })
    );
    coreGem.position.set(0, 0.14, 0.028);

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.045, 0.15);
    bladeShape.lineTo(0.045, 0.15);
    bladeShape.lineTo(0.036, 1.04);
    bladeShape.lineTo(0, 1.24);
    bladeShape.lineTo(-0.036, 1.04);
    bladeShape.closePath();

    const energyBlade = new THREE.Mesh(
      makeExtrudedGeo(bladeShape, 0.01, 0.008, 0.006, 3, true),
      new THREE.MeshStandardMaterial({
        color: '#67E8F9',
        emissive: enh >= 20 ? '#FACC15' : enh >= 13 ? '#F43F5E' : '#06B6D4',
        emissiveIntensity: Math.max(0.95, glowPower),
        roughness: 0.15,
        metalness: 0.35,
      })
    );
    weaponGroup.add(hilt, guardWing, coreGem, energyBlade);
  }

  let fxGroup: THREE.Group | null = null;
  if (enh >= 7 && auraColor) {
    fxGroup = new THREE.Group();
    const fxMat = new THREE.MeshStandardMaterial({
      color: auraColor,
      emissive: auraColor,
      emissiveIntensity: glowPower,
      transparent: true,
      opacity: enh >= 13 ? 0.72 : 0.45,
      roughness: 0.15,
    });

    const auraRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, enh >= 20 ? 0.022 : 0.014, 10, 26),
      fxMat
    );
    auraRing.rotation.x = Math.PI / 2;
    auraRing.position.y = 0.55;
    auraRing.userData.spinWeaponRing = true;
    fxGroup.add(auraRing);

    if (enh >= 13) {
      const shardCount = enh >= 20 ? 4 : 2;
      for (let i = 0; i < shardCount; i++) {
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), fxMat);
        shard.userData.weaponShardIdx = i;
        shard.userData.weaponShardTotal = shardCount;
        fxGroup.add(shard);
      }
    }
    weaponGroup.add(fxGroup);
  }

  enableShadows(weaponGroup);
  return { weaponGroup, fxGroup };
}

/**
 * 3D Wings (Feathered Angel / Solar / Abyssal Lightning) + Halo + Canvas Magic Circle
 */
export function buildCharacterAura3D(auraId: CharacterAuraId): THREE.Group {
  const auraGroup = new THREE.Group();

  const isHeavenly = auraId === 'heavenly_wings';
  const isSolar = auraId === 'solar_halo';

  const primaryHex = isHeavenly ? '#FEF9C3' : isSolar ? '#FB923C' : '#C084FC';
  const emissiveHex = isHeavenly ? '#FACC15' : isSolar ? '#EA580C' : '#9333EA';

  const featherMat = new THREE.MeshStandardMaterial({
    color: isHeavenly ? '#FFFFFF' : primaryHex,
    emissive: emissiveHex,
    emissiveIntensity: isHeavenly ? 0.35 : 0.75,
    roughness: 0.25,
    metalness: 0.18,
  });

  const magicTex = getMagicCircleTexture(isHeavenly ? '#FACC15' : isSolar ? '#F97316' : '#A855F7');
  const circleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.72, 1.72),
    new THREE.MeshBasicMaterial({
      map: magicTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
      side: THREE.DoubleSide,
    })
  );
  circleMesh.rotation.x = -Math.PI / 2;
  circleMesh.position.y = 0.035;
  circleMesh.userData.spinMagicCircle = true;
  auraGroup.add(circleMesh);

  const wingsMount = new THREE.Group();
  wingsMount.position.set(0, 1.36, -0.16);
  auraGroup.add(wingsMount);

  for (const side of [-1, 1]) {
    const wingRoot = new THREE.Group();
    wingRoot.position.set(side * 0.12, 0, 0);
    wingRoot.userData.wingSide = side;

    for (let f = 0; f < 5; f++) {
      const length = 0.68 - f * 0.085;
      const feather = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.048 - f * 0.005, length, 5, 10),
        featherMat
      );
      feather.rotation.z = side * (-0.95 - f * 0.2);
      feather.position.set(
        side * (0.24 + length * 0.36 - f * 0.035),
        0.16 - f * 0.115,
        -0.06 - f * 0.015
      );
      feather.scale.set(0.75, 1, 0.35);
      wingRoot.add(feather);
    }
    wingsMount.add(wingRoot);
  }

  if (isHeavenly) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.025, 10, 30),
      new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#FACC15',
        emissiveIntensity: 0.9,
        roughness: 0.2,
        metalness: 0.65,
      })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 2.02;
    halo.userData.floatHalo = true;
    auraGroup.add(halo);
  } else if (isSolar) {
    const sunWheel = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 10, 34), featherMat);
    sunWheel.position.set(0, 1.32, -0.22);
    sunWheel.userData.spinBackWheel = true;
    auraGroup.add(sunWheel);
  } else {
    for (let i = 0; i < 4; i++) {
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), featherMat);
      shard.userData.orbitShard = i;
      auraGroup.add(shard);
    }
  }

  return auraGroup;
}

function buildHatAttachment3D(
  hatId: CharacterConfig['hat'],
  outfitStyle: CharacterConfig['outfitStyle'],
  headR: number,
  steelMat: THREE.Material,
  goldMat: THREE.Material
): THREE.Group {
  const hatGroup = new THREE.Group();
  const effectiveHat =
    hatId === 'none' && outfitStyle === 'god'
      ? 'crown'
      : hatId === 'none' && outfitStyle === 'explorer'
      ? 'knight'
      : hatId;

  if (effectiveHat === 'knight') {
    hatGroup.add(buildKnightHelmet3D(headR, steelMat, goldMat));
  } else if (effectiveHat === 'straw') {
    const strawMat = makeFabricMat('straw', '#FACC15', { roughness: 0.85, bumpScale: 0.025 });
    const bandMat = makeMat('#DC2626', 0.55);
    const hatProfile = [
      new THREE.Vector2(headR * 1.88, headR * 0.82),
      new THREE.Vector2(headR * 1.45, headR * 0.88),
      new THREE.Vector2(headR * 1.03, headR * 0.92),
      new THREE.Vector2(headR * 0.98, headR * 1.38),
      new THREE.Vector2(headR * 0.72, headR * 1.44),
      new THREE.Vector2(0.001, headR * 1.44),
    ];
    const strawMesh = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 28), strawMat);
    const band = new THREE.Mesh(new THREE.TorusGeometry(headR * 1.02, headR * 0.065, 10, 26), bandMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = headR * 0.96;
    hatGroup.add(strawMesh, band);
  } else if (effectiveHat === 'cat') {
    const bandMat = makeMat('#334155', 0.65);
    const innerMat = makeMat('#FDA4AF', 0.72);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(headR * 0.96, headR * 0.065, 8, 22, Math.PI),
      bandMat
    );
    band.position.y = headR * 0.48;
    hatGroup.add(band);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.28, headR * 0.54, 12), bandMat);
      ear.position.set(sx * headR * 0.62, headR * 1.16, 0);
      ear.rotation.z = sx * -0.28;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.15, headR * 0.34, 12), innerMat);
      inner.position.set(sx * headR * 0.62, headR * 1.13, headR * 0.08);
      inner.rotation.z = sx * -0.28;
      hatGroup.add(ear, inner);
    }
  } else if (effectiveHat === 'flower') {
    const petalMat = makeMat('#EC4899', 0.45);
    const coreMat = makeMat('#FACC15', 0.35, 0.2);
    const flower = new THREE.Group();
    flower.position.set(headR * 0.72, headR * 0.86, headR * 0.36);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(headR * 0.15, 10, 10), petalMat);
      p.position.set(Math.cos(a) * headR * 0.16, Math.sin(a) * headR * 0.16, 0);
      p.scale.set(1.1, 1.1, 0.6);
      flower.add(p);
    }
    flower.add(new THREE.Mesh(new THREE.SphereGeometry(headR * 0.11, 10, 10), coreMat));
    hatGroup.add(flower);
  } else if (effectiveHat === 'crown') {
    const baseRing = new THREE.Mesh(
      new THREE.TorusGeometry(headR * 0.72, headR * 0.09, 10, 24),
      goldMat
    );
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = headR * 1.05;
    hatGroup.add(baseRing);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(headR * 0.14, headR * 0.32, 8), goldMat);
      spike.position.set(Math.cos(a) * headR * 0.65, headR * 1.24, Math.sin(a) * headR * 0.65);
      hatGroup.add(spike);
    }
    const jewel = new THREE.Mesh(
      new THREE.OctahedronGeometry(headR * 0.12, 0),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 1.0,
      })
    );
    jewel.position.set(0, headR * 1.12, headR * 0.74);
    hatGroup.add(jewel);
  }

  return hatGroup;
}

function buildHairMeshes3D(
  headGroup: THREE.Group,
  character: Pick<CharacterConfig, 'gender' | 'hairStyle' | 'hairColor' | 'hat' | 'outfitStyle'>,
  hairMat: THREE.MeshStandardMaterial,
  steelMat: THREE.Material,
  goldMat: THREE.Material,
  headR: number
) {
  const effectiveHat =
    character.hat === 'none' && character.outfitStyle === 'god'
      ? 'crown'
      : character.hat === 'none' && character.outfitStyle === 'explorer'
      ? 'knight'
      : character.hat;

  // Skip oversized hair spikes when wearing enclosed Knight Greathelm so there is zero clipping
  if (effectiveHat !== 'knight') {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(headR * 1.07, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    cap.position.y = headR * 0.09;
    cap.rotation.x = -0.22;
    headGroup.add(cap);

    if (character.hairStyle === 'short' || character.hairStyle === 'warrior') {
      const spikeCount = character.hairStyle === 'warrior' ? 3 : 2;
      for (let i = -spikeCount; i <= spikeCount; i++) {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(
            headR * (character.hairStyle === 'warrior' ? 0.23 : 0.2),
            headR * (character.hairStyle === 'warrior' ? 0.52 : 0.44),
            10
          ),
          hairMat
        );
        spike.position.set(i * headR * 0.24, headR * 0.84, headR * 0.56);
        spike.rotation.x = 0.58;
        spike.rotation.z = -i * 0.18;
        headGroup.add(spike);
      }
    } else {
      const bangGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(headR * 1.02, 0),
          new THREE.Vector2(headR * 0.99, headR * 0.18),
          new THREE.Vector2(headR * 0.92, headR * 0.34),
        ],
        18,
        -Math.PI * 0.44,
        Math.PI * 0.88
      );
      const bang = new THREE.Mesh(bangGeo, hairMat);
      bang.position.set(0, headR * 0.32, headR * 0.08);
      headGroup.add(bang);
    }

    if (character.hairStyle === 'long') {
      const backCascade = new THREE.Mesh(
        new THREE.CapsuleGeometry(headR * 0.84, headR * 1.65, 8, 16),
        hairMat
      );
      backCascade.position.set(0, -headR * 0.92, -headR * 0.46);
      headGroup.add(backCascade);
      for (const sx of [-1, 1]) {
        const sideLock = new THREE.Mesh(
          new THREE.CapsuleGeometry(headR * 0.19, headR * 1.0, 6, 12),
          hairMat
        );
        sideLock.position.set(sx * headR * 0.88, -headR * 0.44, headR * 0.16);
        headGroup.add(sideLock);
      }
    } else if (character.hairStyle === 'warrior') {
      for (let i = -2; i <= 2; i++) {
        const maneSpike = new THREE.Mesh(
          new THREE.ConeGeometry(headR * 0.32, headR * 0.95, 10),
          hairMat
        );
        maneSpike.position.set(i * headR * 0.34, -headR * 0.25, -headR * 0.88);
        maneSpike.rotation.x = -Math.PI * 0.72;
        maneSpike.rotation.z = i * 0.14;
        headGroup.add(maneSpike);
      }
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(headR * 1.02, headR * 0.075, 8, 26),
        makeMat('#B91C1C', 0.65)
      );
      band.rotation.x = Math.PI / 2 - 0.16;
      band.position.y = headR * 0.42;
      headGroup.add(band);
    } else if (character.hairStyle === 'celestial') {
      const celestialMat = new THREE.MeshStandardMaterial({
        color: character.hairColor || '#FDE68A',
        emissive: character.hairColor || '#FACC15',
        emissiveIntensity: 0.16,
        roughness: 0.42,
        metalness: 0.15,
      });
      const upperFlow = new THREE.Mesh(
        new THREE.CapsuleGeometry(headR * 0.9, headR * 2.1, 10, 16),
        celestialMat
      );
      upperFlow.position.set(0, -headR * 1.18, -headR * 0.52);
      headGroup.add(upperFlow);
      for (const sx of [-1, 1]) {
        const sideFlow = new THREE.Mesh(
          new THREE.CapsuleGeometry(headR * 0.24, headR * 1.45, 8, 12),
          celestialMat
        );
        sideFlow.position.set(sx * headR * 0.94, -headR * 0.65, headR * 0.12);
        sideFlow.rotation.z = sx * 0.08;
        const pin = new THREE.Mesh(new THREE.OctahedronGeometry(headR * 0.14, 0), goldMat);
        pin.position.set(sx * headR * 0.86, headR * 0.52, headR * 0.26);
        headGroup.add(sideFlow, pin);
      }
    } else if (character.hairStyle === 'twin') {
      for (const sx of [-1, 1]) {
        const ribbon = new THREE.Mesh(
          new THREE.TorusGeometry(headR * 0.14, headR * 0.05, 8, 14),
          makeMat('#F43F5E', 0.4)
        );
        ribbon.position.set(sx * headR * 0.96, headR * 0.25, -headR * 0.24);
        ribbon.rotation.y = sx * 0.6;
        const tail = new THREE.Mesh(
          new THREE.CapsuleGeometry(headR * 0.25, headR * 0.96, 8, 14),
          hairMat
        );
        tail.position.set(sx * headR * 1.18, -headR * 0.28, -headR * 0.28);
        tail.rotation.z = sx * -0.26;
        headGroup.add(ribbon, tail);
      }
    } else if (character.hairStyle === 'ponytail') {
      const tie = new THREE.Mesh(
        new THREE.TorusGeometry(headR * 0.16, headR * 0.05, 8, 16),
        goldMat
      );
      tie.position.set(0, headR * 0.42, -headR * 0.98);
      tie.rotation.x = 0.5;
      const tail = new THREE.Mesh(
        new THREE.CapsuleGeometry(headR * 0.28, headR * 1.25, 8, 14),
        hairMat
      );
      tail.position.set(0, -headR * 0.22, -headR * 1.24);
      tail.rotation.x = 0.28;
      headGroup.add(tie, tail);
    } else if (character.hairStyle === 'bob') {
      const bobGeo = createContouredLimbGeometry(headR * 0.94, headR * 1.08, headR * 1.12, headR * 0.96);
      const bob = new THREE.Mesh(bobGeo, hairMat);
      bob.position.set(0, -headR * 0.14, -headR * 0.26);
      headGroup.add(bob);
    } else {
      const taper = new THREE.Mesh(
        new THREE.SphereGeometry(headR * 0.99, 16, 12, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.55),
        hairMat
      );
      taper.position.set(0, 0, -headR * 0.16);
      headGroup.add(taper);
    }
  }

  headGroup.add(
    buildHatAttachment3D(character.hat, character.outfitStyle, headR, steelMat, goldMat)
  );
}

// ============================================================================
// Remote GLTF Skeletal Attachment & Skin Shader Integration
// ============================================================================

function findBoneByKeywords(root: THREE.Object3D, keywords: string[]): THREE.Bone | null {
  const bones: THREE.Bone[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone) {
      bones.push(obj as THREE.Bone);
    }
  });
  for (const kw of keywords) {
    const found = bones.find((b) => b.name.toLowerCase().includes(kw));
    if (found) return found;
  }
  return null;
}

function attachScaledToBone(bone: THREE.Bone, child: THREE.Object3D): THREE.Group {
  const wrapper = new THREE.Group();
  const worldScale = new THREE.Vector3(1, 1, 1);
  bone.getWorldScale(worldScale);
  const invScale = 1 / Math.max(0.001, worldScale.y);
  wrapper.scale.setScalar(invScale);
  wrapper.add(child);
  bone.add(wrapper);
  return wrapper;
}

async function tryUpgradeToRemoteGltf(
  h: HumanoidRig3D,
  params: {
    character: Pick<
      CharacterConfig,
      | 'gender'
      | 'skinTone'
      | 'hairStyle'
      | 'hairColor'
      | 'outfitStyle'
      | 'bottomStyle'
      | 'outfitColor'
      | 'hat'
    >;
    weaponId: WeaponVisualId;
    weaponEnhanceLevel: number;
  },
  steelMat: THREE.Material,
  goldMat: THREE.Material
) {
  const template = await getRemoteHumanoidTemplate(params.character.gender);
  if (!template || h._disposed || !h.root.parent) return;

  const isMale = params.character.gender === 'male';
  const style = params.character.outfitStyle;
  const bottomStyle: BottomStyleId =
    params.character.bottomStyle ?? resolveDefaultBottomStyle(style);
  const accentColor = params.character.outfitColor || '#3B82F6';

  const cloned = SkeletonUtils.clone(template.gltf.scene);
  const remoteContainer = new THREE.Group();
  const innerOrient = new THREE.Group();
  if (template.needsFlipY) {
    innerOrient.rotation.y = Math.PI;
  }
  innerOrient.add(cloned);
  remoteContainer.add(innerOrient);

  // Normalize height (~1.82m male, ~1.72m female) & rest feet smoothly on y = 0
  innerOrient.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(innerOrient);
  const rawHeight = Math.max(0.1, bbox.max.y - bbox.min.y);
  const targetHeight = isMale ? 1.82 : 1.72;
  const normScale = targetHeight / rawHeight;
  innerOrient.scale.setScalar(normScale);
  innerOrient.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(innerOrient);
  innerOrient.position.y -= scaledBox.min.y;
  innerOrient.updateMatrixWorld(true);

  // Clone geometry/materials safely so per-instance disposal never touches cached GLTF assets,
  // and upgrade skin/outfit meshes to MeshPhysicalMaterial with clearcoat & sheen
  const skinColor = new THREE.Color(params.character.skinTone || '#F5CBA7');
  const accentCol = new THREE.Color(accentColor);

  cloned.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (mesh.geometry) {
      mesh.geometry = mesh.geometry.clone();
    }
    const origMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgradedMats = origMats.map((m) => {
      if (!m) return makeSkinPhysicalMat(params.character.skinTone || '#F5CBA7');
      const std = m as THREE.MeshStandardMaterial;
      const matName = (std.name || mesh.name || '').toLowerCase();
      const isJointOrSkin =
        matName.includes('skin') ||
        matName.includes('face') ||
        matName.includes('head') ||
        matName.includes('joint');
      const isSurfaceArmor = matName.includes('surface') || matName.includes('body');

      const phys = new THREE.MeshPhysicalMaterial({
        color: isJointOrSkin
          ? std.map
            ? std.color.clone().lerp(skinColor, 0.32)
            : skinColor
          : isSurfaceArmor && template.sourceKind === 'xbot'
          ? style === 'explorer'
            ? new THREE.Color('#CBD5E1')
            : accentCol
          : std.color
          ? std.color.clone()
          : new THREE.Color('#FFFFFF'),
        map: std.map ?? null,
        normalMap: std.normalMap ?? null,
        roughnessMap: std.roughnessMap ?? null,
        metalness:
          style === 'explorer' && isSurfaceArmor
            ? 0.85
            : std.metalness ?? 0.08,
        roughness:
          style === 'explorer' && isSurfaceArmor
            ? 0.18
            : isJointOrSkin
            ? 0.46
            : std.roughness ?? 0.58,
        clearcoat: isJointOrSkin ? 0.22 : style === 'explorer' ? 0.32 : 0.08,
        clearcoatRoughness: 0.4,
        sheen: isJointOrSkin ? 0.36 : 0.12,
        sheenColor: new THREE.Color('#FF9E80'),
      });
      return phys;
    });
    mesh.material = Array.isArray(mesh.material) ? upgradedMats : upgradedMats[0];
  });

  // Find Skeleton Bones for attaching 3D Curved Armor, Helmet, Cape, Weapon & Shield
  cloned.updateMatrixWorld(true);
  const headBone = findBoneByKeywords(cloned, ['head']);
  const spine2Bone = findBoneByKeywords(cloned, ['spine2', 'chest', 'spine1', 'spine']);
  const rightHandBone = findBoneByKeywords(cloned, ['righthand', 'hand_r', 'hand.r']);
  const leftForeArmBone = findBoneByKeywords(cloned, [
    'leftforearm',
    'forearm_l',
    'lefthand',
    'hand_l',
  ]);

  if (headBone) {
    const hatAttach = buildHatAttachment3D(
      params.character.hat,
      style,
      0.16,
      steelMat,
      goldMat
    );
    hatAttach.position.set(0, 0.08, 0);
    attachScaledToBone(headBone, hatAttach);
  }

  let remoteCapePivot: THREE.Group | null = null;
  if (spine2Bone && (style === 'explorer' || style === 'royal' || style === 'god')) {
    if (style === 'explorer') {
      const { armorGroup, capePivot } = buildKnightArmorAttachmentSet({
        isMale,
        torsoH: 0.46,
        chestTopR: isMale ? 0.175 : 0.145,
        waistR: isMale ? 0.14 : 0.118,
        shoulderSpan: isMale ? 0.42 : 0.34,
        accentColor,
        steelMat,
        goldMat,
        attachBaseBodyShell: false,
      });
      armorGroup.position.set(0, -0.22, 0.02);
      attachScaledToBone(spine2Bone, armorGroup);
      remoteCapePivot = capePivot;
    } else if (style === 'royal') {
      const mageMat = makeFabricMat('mage_cloth', accentColor, {
        roughness: 0.65,
        side: THREE.DoubleSide,
      });
      const cape = buildFlowingCape3D(0.21, 0.34, 0.88, mageMat, goldMat);
      cape.position.set(0, 0.16, -0.14);
      attachScaledToBone(spine2Bone, cape);
      remoteCapePivot = cape;
    }
  }

  if (rightHandBone && params.weaponId !== 'none') {
    const builtWep = buildWeapon3D(params.weaponId, params.weaponEnhanceLevel);
    builtWep.weaponGroup.rotation.x = Math.PI * 0.46;
    builtWep.weaponGroup.position.set(0, 0.04, 0.03);
    attachScaledToBone(rightHandBone, builtWep.weaponGroup);
  }

  const shouldEquipKnightShield = style === 'explorer' || bottomStyle === 'steel_greaves';
  if (leftForeArmBone && shouldEquipKnightShield) {
    const shield = buildTeardropKnightShield3D(steelMat, goldMat, accentColor);
    shield.rotation.y = -Math.PI * 0.45;
    shield.position.set(-0.08, 0.06, 0.02);
    attachScaledToBone(leftForeArmBone, shield);
  }

  // AnimationMixer Setup (Idle <-> Walk/Run smooth crossFade)
  const mixer = new THREE.AnimationMixer(cloned);
  const clips = template.gltf.animations || [];
  const idleClip =
    clips.find((c) => c.name.toLowerCase().includes('idle')) ?? clips[0] ?? null;
  const walkClip =
    clips.find((c) => c.name.toLowerCase().includes('walk')) ??
    clips.find((c) => c.name.toLowerCase().includes('run')) ??
    null;

  const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
  const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
  if (idleAction) {
    idleAction.play();
  }

  h.rig.visible = false;
  h.root.add(remoteContainer);
  h.remoteController = {
    container: remoteContainer,
    mixer,
    idleAction,
    walkAction,
    currentState: 'idle',
  };
  if (remoteCapePivot) {
    h.capePivot = remoteCapePivot;
  }
}

/**
 * Main Dual-Mode 3D Humanoid Builder:
 * - Instantaneous Curved Sculpted Humanoid (LatheGeometry + ExtrudeGeometry + MeshPhysicalMaterial Skin)
 * - Automatic Background Upgrade to Streamed Remote GLTF Skeleton when online
 */
export function buildProceduralHumanoid3D(params: {
  character: Pick<
    CharacterConfig,
    | 'gender'
    | 'skinTone'
    | 'hairStyle'
    | 'hairColor'
    | 'outfitStyle'
    | 'bottomStyle'
    | 'outfitColor'
    | 'hat'
  >;
  equippedAura?: CharacterAuraId | null;
  weaponId?: WeaponVisualId;
  weaponEnhanceLevel?: number;
}): HumanoidRig3D {
  const { character, equippedAura = null, weaponId = 'none', weaponEnhanceLevel = 0 } = params;
  const isMale = character.gender === 'male';
  const style = character.outfitStyle;
  const bottomStyle: BottomStyleId =
    character.bottomStyle ?? resolveDefaultBottomStyle(style);
  const accentColor = character.outfitColor || '#3B82F6';

  const root = new THREE.Group();
  const rig = new THREE.Group();
  root.add(rig);

  // Gender-Differentiated Proportions (~1.82m Male vs ~1.72m Female)
  const shoulderSpan = isMale ? 0.46 : 0.36;
  const chestTopR = isMale ? 0.198 : 0.155;
  const waistR = isMale ? 0.155 : 0.124;
  const hipR = isMale ? 0.158 : 0.178;
  const torsoH = isMale ? 0.54 : 0.49;
  const legSpread = isMale ? 0.106 : 0.094;

  // PBR Materials + MeshPhysicalMaterial Skin Shader
  const skinMat = makeSkinPhysicalMat(character.skinTone || '#F5CBA7');
  const hairMat = makeMat(character.hairColor || '#5C3A21', 0.58, 0.06);
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#FACC15',
    emissive: '#92400E',
    emissiveIntensity: 0.18,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.3,
  });

  const plaidMat = makeFabricMat('plaid', '#FFF7ED');
  const denimMat = makeFabricMat(
    'denim',
    bottomStyle === 'jeans' && style === 'overall' ? accentColor : '#1E3A8A'
  );
  const leatherMat = makeFabricMat('leather', '#27272A', {
    roughness: 0.42,
    metalness: 0.14,
    bumpScale: 0.022,
  });
  const mageClothMat = makeFabricMat('mage_cloth', accentColor, {
    roughness: 0.62,
    metalness: 0.14,
    bumpScale: 0.02,
    side: THREE.DoubleSide,
  });
  const knightPlateMat = makeKnightSteelMat();
  const adventurerClothMat = makeFabricMat('adventurer_cloth', '#4A3B2C', {
    roughness: 0.82,
    metalness: 0.05,
    bumpScale: 0.022,
  });
  const godSilkMat = makeFabricMat('god_silk', '#FFFDF7', {
    roughness: 0.32,
    metalness: 0.35,
    emissive: '#FEF08A',
    emissiveIntensity: 0.26,
  });

  // 1. Sculpted Pelvis & Independent Bottom Selection (LatheGeometry)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.84;
  rig.add(pelvis);

  const pelvisPantMat =
    bottomStyle === 'steel_greaves'
      ? knightPlateMat
      : bottomStyle === 'god_silk'
      ? godSilkMat
      : bottomStyle === 'adventurer'
      ? adventurerClothMat
      : denimMat;

  const hipMesh = new THREE.Mesh(
    createSculptedPelvisGeometry(isMale, waistR, hipR),
    pelvisPantMat
  );
  hipMesh.scale.set(1.12, 1, 0.78);
  pelvis.add(hipMesh);

  if (bottomStyle === 'adventurer') {
    const utilityBelt = new THREE.Mesh(
      createContouredLimbGeometry(waistR * 1.18, waistR * 1.18, waistR * 1.18, 0.055),
      leatherMat
    );
    utilityBelt.scale.set(1.14, 1, 0.8);
    utilityBelt.position.y = 0.06;
    const buckle = new THREE.Mesh(
      makeExtrudedGeo(makeRoundedRectShape(0.065, 0.052, 0.014), 0.018, 0.006, 0.006, 3, true),
      goldMat
    );
    buckle.position.set(0, 0.06, hipR * 0.82);
    const hipPouch = new THREE.Mesh(
      makeExtrudedGeo(makeRoundedRectShape(0.075, 0.1, 0.02), 0.045, 0.012, 0.01, 3, true),
      leatherMat
    );
    hipPouch.position.set(hipR * 1.05, -0.02, 0.02);
    pelvis.add(utilityBelt, buckle, hipPouch);
  } else if (bottomStyle === 'steel_greaves') {
    const steelBelt = new THREE.Mesh(
      new THREE.TorusGeometry(waistR * 1.04, 0.026, 10, 26),
      goldMat
    );
    steelBelt.rotation.x = Math.PI / 2;
    steelBelt.scale.set(1.14, 0.82, 1);
    steelBelt.position.y = 0.07;
    pelvis.add(steelBelt);
  } else if (bottomStyle === 'god_silk') {
    const goldSash = new THREE.Mesh(
      new THREE.TorusGeometry(waistR * 1.06, 0.032, 10, 26),
      goldMat
    );
    goldSash.rotation.x = Math.PI / 2;
    goldSash.scale.set(1.14, 0.82, 1);
    goldSash.position.y = 0.06;
    pelvis.add(goldSash);
  }

  // 2. Contoured Articulated Legs (LatheGeometry + Sculpted Boots — Zero BoxGeometry!)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * legSpread, -0.05, 0);

    const thigh = new THREE.Mesh(
      createContouredLimbGeometry(isMale ? 0.082 : 0.076, isMale ? 0.076 : 0.07, isMale ? 0.064 : 0.058, 0.36),
      pelvisPantMat
    );
    thigh.position.y = -0.19;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.38;
    hip.add(knee);

    if (bottomStyle === 'steel_greaves') {
      const poleyn = new THREE.Mesh(new THREE.SphereGeometry(0.084, 14, 10), goldMat);
      poleyn.position.set(0, 0.01, 0.025);
      poleyn.scale.set(0.95, 0.9, 0.85);
      knee.add(poleyn);
    }

    const shin = new THREE.Mesh(
      createContouredLimbGeometry(isMale ? 0.064 : 0.058, isMale ? 0.07 : 0.062, isMale ? 0.052 : 0.046, 0.34),
      pelvisPantMat
    );
    shin.position.y = -0.18;
    knee.add(shin);

    if (bottomStyle === 'jeans') {
      const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 8, 18), makeMat('#93C5FD', 0.8));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.32;
      knee.add(cuff);
    }

    const shoeMat =
      bottomStyle === 'steel_greaves'
        ? knightPlateMat
        : bottomStyle === 'god_silk'
        ? goldMat
        : bottomStyle === 'adventurer'
        ? leatherMat
        : makeMat('#7C3F1D', 0.68);

    const boot = buildSculptedBoot3D(shoeMat, goldMat, bottomStyle === 'steel_greaves');
    boot.position.set(0, -0.38, 0.02);
    knee.add(boot);

    pelvis.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // 3. Sculpted Torso + Chest + Curved Armor & Outfits (Zero BoxGeometry!)
  const torso = new THREE.Group();
  torso.position.y = 0.09;
  pelvis.add(torso);

  const chest = new THREE.Group();
  torso.add(chest);

  const torsoBaseMat =
    style === 'overall'
      ? plaidMat
      : style === 'casual'
      ? leatherMat
      : style === 'royal'
      ? mageClothMat
      : style === 'explorer'
      ? knightPlateMat
      : godSilkMat;

  const bodyMesh = new THREE.Mesh(
    createSculptedTorsoGeometry(isMale, torsoH, chestTopR, waistR),
    torsoBaseMat
  );
  bodyMesh.scale.set(1.14, 1, 0.76);
  chest.add(bodyMesh);

  let capePivot: THREE.Group | null = null;
  let ribbonsGroup: THREE.Group | null = null;

  if (style === 'overall') {
    const bib = new THREE.Mesh(
      makeExtrudedGeo(makeRoundedRectShape(0.21, 0.24, 0.035), 0.032, 0.012, 0.01, 4, true),
      denimMat
    );
    bib.position.set(0, 0.24, chestTopR * 0.65);

    const pocket = new THREE.Mesh(
      makeExtrudedGeo(makeRoundedRectShape(0.1, 0.085, 0.018), 0.012, 0.005, 0.005, 3, true),
      denimMat
    );
    pocket.position.set(0, 0.22, chestTopR * 0.78);
    chest.add(bib, pocket);

    for (const sx of [-1, 1]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.088, 0.32, chestTopR * 0.72),
        new THREE.Vector3(sx * 0.095, torsoH + 0.01, 0),
        new THREE.Vector3(sx * 0.088, 0.28, -chestTopR * 0.65),
      ]);
      const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.022, 8, false), denimMat);
      const brassButton = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), goldMat);
      brassButton.position.set(sx * 0.088, 0.34, chestTopR * 0.75);
      chest.add(strap, brassButton);
    }
  } else if (style === 'casual') {
    const innerTee = new THREE.Mesh(
      makeExtrudedGeo(makeRoundedRectShape(0.11, torsoH * 0.68, 0.028), 0.024, 0.008, 0.008, 3, true),
      makeMat(accentColor, 0.75)
    );
    innerTee.position.set(0, torsoH * 0.56, chestTopR * 0.72);
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.04, 10, 20, Math.PI * 1.2),
      leatherMat
    );
    collar.position.set(0, torsoH - 0.01, -0.02);
    collar.rotation.x = 0.9;
    const zipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.058, torsoH * 0.14, chestTopR * 0.77),
      new THREE.Vector3(0.058, torsoH * 0.84, chestTopR * 0.77),
    ]);
    const silverZip = new THREE.Mesh(new THREE.TubeGeometry(zipCurve, 10, 0.01, 6, false), knightPlateMat);
    chest.add(innerTee, collar, silverZip);
  } else if (style === 'royal') {
    const collarCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, torsoH - 0.01, 0.08),
      new THREE.Vector3(-0.18, torsoH + 0.06, -0.08),
      new THREE.Vector3(0, torsoH + 0.09, -0.15),
      new THREE.Vector3(0.18, torsoH + 0.06, -0.08),
      new THREE.Vector3(0.14, torsoH - 0.01, 0.08),
    ]);
    const mysticCollar = new THREE.Mesh(
      new THREE.TubeGeometry(collarCurve, 24, 0.028, 10, false),
      goldMat
    );
    const chestGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055, 0),
      new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        emissive: '#0284C7',
        emissiveIntensity: 0.95,
        roughness: 0.15,
      })
    );
    chestGem.position.set(0, torsoH * 0.72, chestTopR * 0.78);
    const sash = new THREE.Mesh(
      new THREE.TorusGeometry(waistR * 1.05, 0.026, 10, 24),
      goldMat
    );
    sash.rotation.x = Math.PI / 2;
    sash.scale.set(1.14, 0.78, 1);
    sash.position.y = 0.03;
    chest.add(mysticCollar, chestGem, sash);

    capePivot = buildFlowingCape3D(0.21, 0.34, 0.86, mageClothMat, goldMat);
    capePivot.position.set(0, torsoH - 0.04, -0.13);
    chest.add(capePivot);
  } else if (style === 'explorer') {
    // High-Detail Curved Silver Knight Breastplate, Layered Pauldrons, Tassets & Flowing Crimson Cape
    const { armorGroup, capePivot: knightCape } = buildKnightArmorAttachmentSet({
      isMale,
      torsoH,
      chestTopR,
      waistR,
      shoulderSpan,
      accentColor,
      steelMat: knightPlateMat,
      goldMat,
      attachBaseBodyShell: false,
    });
    chest.add(armorGroup);
    capePivot = knightCape;
  } else if (style === 'god') {
    const mantle = new THREE.Mesh(
      new THREE.TorusGeometry(chestTopR * 1.15, 0.055, 10, 24),
      goldMat
    );
    mantle.rotation.x = Math.PI / 2;
    mantle.scale.set(1.12, 0.82, 1);
    mantle.position.y = torsoH - 0.04;
    const runeCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.068, 0),
      new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        emissive: '#FACC15',
        emissiveIntensity: 1.1,
        roughness: 0.15,
      })
    );
    runeCore.position.set(0, torsoH * 0.62, chestTopR * 0.84);
    chest.add(mantle, runeCore);

    for (const sx of [-1, 1]) {
      const wingPauldron = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.24, 12), goldMat);
      wingPauldron.position.set(sx * (shoulderSpan * 0.56), torsoH + 0.02, 0);
      wingPauldron.rotation.z = sx * -0.95;
      chest.add(wingPauldron);
    }

    ribbonsGroup = new THREE.Group();
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: '#FEF9C3',
      emissive: '#FACC15',
      emissiveIntensity: 0.78,
      roughness: 0.25,
      side: THREE.DoubleSide,
    });
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.42, 0.05, 0.16),
      new THREE.Vector3(-0.48, 0.52, -0.22),
      new THREE.Vector3(0, 0.76, -0.34),
      new THREE.Vector3(0.48, 0.52, -0.22),
      new THREE.Vector3(0.42, 0.05, 0.16),
    ]);
    const ribbonMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.028, 8, false), ribbonMat);
    ribbonsGroup.add(ribbonMesh);
    chest.add(ribbonsGroup);
  }

  // 4. Contoured Articulated Arms (LatheGeometry + Weapon & Teardrop Knight Shield Mount)
  const sleeveMat =
    style === 'overall'
      ? plaidMat
      : style === 'casual'
      ? leatherMat
      : style === 'royal'
      ? mageClothMat
      : style === 'explorer'
      ? knightPlateMat
      : godSilkMat;

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (shoulderSpan * 0.54), torsoH - 0.06, 0);

    const upperArm = new THREE.Mesh(
      createContouredLimbGeometry(isMale ? 0.06 : 0.05, isMale ? 0.056 : 0.046, isMale ? 0.048 : 0.04, 0.26),
      sleeveMat
    );
    upperArm.position.y = -0.12;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      createContouredLimbGeometry(isMale ? 0.052 : 0.044, isMale ? 0.048 : 0.04, isMale ? 0.038 : 0.032, 0.24),
      style === 'overall' ? skinMat : sleeveMat
    );
    forearm.position.y = -0.11;
    elbow.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(isMale ? 0.05 : 0.043, 12, 12),
      style === 'explorer' ? knightPlateMat : skinMat
    );
    hand.position.y = -0.24;
    elbow.add(hand);

    shoulder.rotation.z = side * 0.12;
    chest.add(shoulder);
    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Right-Hand Weapon Mount
  const weaponMount = new THREE.Group();
  weaponMount.position.set(0, -0.24, 0.02);
  weaponMount.rotation.x = Math.PI * 0.42;
  rightArm.elbow.add(weaponMount);

  const builtWeapon = buildWeapon3D(weaponId, weaponEnhanceLevel);
  weaponMount.add(builtWeapon.weaponGroup);

  // Left-Forearm Teardrop Heraldic Knight Shield Mount (when wearing Knight Armor or Steel Greaves)
  const shieldMount = new THREE.Group();
  leftArm.elbow.add(shieldMount);
  if (style === 'explorer' || bottomStyle === 'steel_greaves') {
    const shield = buildTeardropKnightShield3D(knightPlateMat, goldMat, accentColor);
    shield.position.set(-0.075, -0.13, 0.04);
    shield.rotation.y = -Math.PI * 0.44;
    shieldMount.add(shield);
  }

  // 5. Contoured Neck + Rounded Head with MeshPhysicalMaterial Skin Shader + 3D Hair & Knight Helmet
  const neck = new THREE.Mesh(
    createContouredLimbGeometry(0.06, 0.064, 0.072, 0.12),
    skinMat
  );
  neck.position.y = torsoH + 0.04;
  chest.add(neck);

  const head = new THREE.Group();
  head.position.y = torsoH + 0.25;
  chest.add(head);

  const headR = 0.205;
  const faceTex = getProceduralFaceTexture(
    character.gender,
    character.skinTone || '#F5CBA7',
    character.hairColor || '#5C3A21'
  );
  const faceMat = makeSkinPhysicalMat(character.skinTone || '#F5CBA7', faceTex);

  const skull = new THREE.Mesh(
    new THREE.SphereGeometry(headR, 28, 24, -Math.PI / 2, Math.PI * 2),
    faceMat
  );
  skull.scale.set(isMale ? 0.96 : 0.91, 1.04, 0.98);
  head.add(skull);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.048, 10), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.015, headR * 0.99);
  head.add(nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), skinMat);
    ear.position.set(sx * headR * 0.94, -0.01, 0);
    ear.scale.set(0.55, 1.0, 0.8);
    head.add(ear);
  }

  buildHairMeshes3D(head, character, hairMat, knightPlateMat, goldMat, headR);

  // 6. Optional 3D Feathered Wings, Halo & Canvas Magic Circle
  let auraGroup: THREE.Group | null = null;
  if (equippedAura) {
    auraGroup = buildCharacterAura3D(equippedAura);
    root.add(auraGroup);
  }

  enableShadows(root);

  const rigObj: HumanoidRig3D = {
    root,
    rig,
    pelvis,
    torso,
    chest,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    weaponMount,
    shieldMount,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    capePivot,
    ribbonsGroup,
    auraGroup,
    weaponFxGroup: builtWeapon.fxGroup,
    remoteController: null,
    _lastElapsed: 0,
    _disposed: false,
  };

  // Trigger non-blocking Remote GLTF/GLB Streaming upgrade (graceful fallback retained if offline/blocked)
  void tryUpgradeToRemoteGltf(
    rigObj,
    { character, weaponId, weaponEnhanceLevel },
    knightPlateMat,
    goldMat
  );

  return rigObj;
}

/**
 * Smooth Zero-GC Joint & Skeletal AnimationMixer Driver (Idle Breathing & Walking/Running)
 */
export function updateHumanoidAnimation(
  h: HumanoidRig3D,
  elapsed: number,
  isMoving: boolean,
  walkPhase: number
) {
  const prevElapsed = h._lastElapsed ?? elapsed;
  const dt = Math.min(0.05, Math.max(0.001, elapsed - prevElapsed || 0.016));
  h._lastElapsed = elapsed;

  if (h.remoteController) {
    const rc = h.remoteController;
    const targetState = isMoving ? 'walk' : 'idle';
    if (rc.currentState !== targetState && rc.idleAction && rc.walkAction) {
      const from = rc.currentState === 'idle' ? rc.idleAction : rc.walkAction;
      const to = targetState === 'idle' ? rc.idleAction : rc.walkAction;
      to.reset();
      to.enabled = true;
      to.play();
      from.crossFadeTo(to, 0.24, true);
      rc.currentState = targetState;
    }
    rc.mixer.update(dt);

    if (h.capePivot) {
      h.capePivot.rotation.x = isMoving
        ? 0.34 + Math.sin(walkPhase * 2) * 0.11
        : 0.12 + Math.sin(elapsed * 1.9) * 0.04;
    }
  } else if (isMoving) {
    const swing = Math.sin(walkPhase);
    const strideBob = Math.abs(Math.cos(walkPhase)) * 0.045;

    h.rig.position.y = strideBob;
    h.pelvis.rotation.y = swing * 0.07;

    h.leftHip.rotation.x = swing * 0.62;
    h.rightHip.rotation.x = -swing * 0.62;
    h.leftKnee.rotation.x = Math.max(0, -swing * 0.55);
    h.rightKnee.rotation.x = Math.max(0, swing * 0.55);

    h.leftShoulder.rotation.x = -swing * 0.48;
    h.leftElbow.rotation.x = -0.25 - Math.max(0, swing * 0.25);

    h.rightShoulder.rotation.x = swing * 0.34 - 0.16;
    h.rightElbow.rotation.x = -0.35;

    h.chest.scale.set(1, 1, 1);
    h.head.rotation.y = Math.sin(walkPhase * 0.5) * 0.04;

    if (h.capePivot) {
      h.capePivot.rotation.x = 0.38 + Math.sin(walkPhase * 2) * 0.12;
    }
  } else {
    const breath = Math.sin(elapsed * 2.1);
    h.rig.position.y = 0;
    h.pelvis.rotation.y = 0;

    h.chest.position.y = breath * 0.01;
    h.chest.scale.set(1 + breath * 0.015, 1, 1 + breath * 0.02);

    h.leftHip.rotation.x = 0;
    h.rightHip.rotation.x = 0;
    h.leftKnee.rotation.x = 0;
    h.rightKnee.rotation.x = 0;

    h.leftShoulder.rotation.x = breath * 0.035;
    h.leftElbow.rotation.x = -0.14;
    h.rightShoulder.rotation.x = -0.12 - breath * 0.035;
    h.rightElbow.rotation.x = -0.26;

    h.head.rotation.y = Math.sin(elapsed * 0.85) * 0.065;
    h.head.rotation.x = breath * 0.02;

    if (h.capePivot) {
      h.capePivot.rotation.x = 0.14 + Math.sin(elapsed * 1.9) * 0.045;
    }
  }

  if (h.ribbonsGroup) {
    h.ribbonsGroup.position.y = Math.sin(elapsed * 2.4) * 0.045;
    h.ribbonsGroup.rotation.y = Math.sin(elapsed * 1.1) * 0.14;
  }

  // Weapon Crystals & +7..+20 Orbiting Shards (works on both procedural rig & remote bone attachment)
  h.root.traverse((child) => {
    if (child.userData.spinCrystal) {
      child.rotation.y = elapsed * 2.2;
    } else if (child.userData.spinWeaponRing) {
      child.rotation.z = elapsed * 2.6;
    } else if (child.userData.weaponShardIdx !== undefined) {
      const idx = child.userData.weaponShardIdx as number;
      const total = (child.userData.weaponShardTotal as number) || 2;
      const a = elapsed * 3.0 + (idx / total) * Math.PI * 2;
      child.position.set(
        Math.cos(a) * 0.14,
        0.55 + Math.sin(elapsed * 4 + idx) * 0.2,
        Math.sin(a) * 0.14
      );
      child.rotation.y = a;
    }
  });

  if (h.auraGroup) {
    h.auraGroup.traverse((child) => {
      if (child.userData.wingSide) {
        const s = child.userData.wingSide as number;
        child.rotation.y = s * (-0.22 + Math.sin(elapsed * 3.6) * 0.18);
      } else if (child.userData.spinMagicCircle) {
        child.rotation.z = elapsed * 0.65;
      } else if (child.userData.spinBackWheel) {
        child.rotation.z = elapsed * 1.15;
      } else if (child.userData.floatHalo) {
        child.position.y = 2.02 + Math.sin(elapsed * 2.4) * 0.035;
      } else if (child.userData.orbitShard !== undefined) {
        const idx = child.userData.orbitShard as number;
        const a = elapsed * 2.2 + (idx / 4) * Math.PI * 2;
        child.position.set(
          Math.cos(a) * 0.68,
          1.05 + Math.sin(elapsed * 3.5 + idx) * 0.16,
          Math.sin(a) * 0.68
        );
        child.rotation.y = a;
      }
    });
  }
}
