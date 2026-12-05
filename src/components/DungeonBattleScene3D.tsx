import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  AnimalRarity,
  AnimalSpeciesId,
  CharacterAuraId,
  CharacterConfig,
  TowerEnemySpriteId,
  resolveWeaponVisualFromGear,
} from '../types/game';
import {
  createCloudCluster3D,
  createContactShadowTexture,
  createMagicDustSystem,
  getWorldPbrTextures,
  makeBeveledExtrudeBox,
  updateMagicDustSystem,
} from './farm3d/farmModels3D';
import {
  HumanoidRig3D,
  buildProceduralHumanoid3D,
  updateHumanoidAnimation,
} from './farm3d/character3DSystem';
import {
  BattleMotionMode,
  DungeonBossRig3D,
  FantasyPetRig3D,
  buildDungeonBoss3D,
  buildFantasyPet3D,
  createHpBarSprite,
  updateDungeonBossAnimation,
  updateFantasyPetAnimation,
  updateHpBarSprite,
} from './farm3d/battleEntities3D';

export type BattleArenaThemeId =
  | 'lava_cave'
  | 'ancient_temple'
  | 'celestial_altar'
  | 'abyss_void';

export interface BattlePetVisualUnit {
  id: string;
  name: string;
  species: AnimalSpeciesId;
  rarity: AnimalRarity;
  hp: number;
  maxHp: number;
  isTank: boolean;
  isStunned?: boolean;
  isFrozen?: boolean;
}

export interface BattleEnemyVisualUnit {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  bossId?: string;
  towerSpriteId?: TowerEnemySpriteId;
  isBoss: boolean;
  isExtremeAbyss?: boolean;
  isEnraged?: boolean;
  isFocused?: boolean;
}

export interface BattlePopupDatum {
  target: 'boss' | 'team';
  enemyId?: string;
  petId?: string;
  text: string;
  subLabel?: string;
  kind: 'normal' | 'crit' | 'skill' | 'heal' | 'poison' | 'rainbow_crit';
}

export interface BattleActionEvent {
  nonce: number;
  kind:
    | 'PLAYER_ATTACK'
    | 'PLAYER_SPECIAL'
    | 'SKILL_SWORD_WAVE'
    | 'SKILL_DRAGON_WRATH'
    | 'SKILL_HOLY_SHIELD'
    | 'SKILL_DIVINE_HEAL'
    | 'ENEMY_ATTACK'
    | 'ENEMY_ULT'
    | 'HEAL'
    | 'DIVINE_CUTIN'
    | 'DIVINE_BEAM';
  attackerIds?: string[];
  targetIds?: string[];
  crit?: boolean;
  popups?: BattlePopupDatum[];
}

interface DungeonBattleScene3DProps {
  arenaTheme: BattleArenaThemeId;
  character: CharacterConfig;
  equippedAura?: CharacterAuraId | null;
  equippedWeaponDefId?: string | null;
  weaponEnhanceLevel?: number;
  party: BattlePetVisualUnit[];
  enemies: BattleEnemyVisualUnit[];
  battleActionEvent: BattleActionEvent | null;
  shieldActive?: boolean;
  bossDefDebuffActive?: boolean;
  onSelectPet?: (petId: string) => void;
  onSelectEnemy?: (enemyId: string) => void;
}

function disposeObjectSubtree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Sprite) {
      if (child instanceof THREE.Mesh && child.geometry) {
        child.geometry.dispose();
      }
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m) {
          const tex = (m as THREE.SpriteMaterial).map;
          if (tex && child instanceof THREE.Sprite && tex.dispose) {
            tex.dispose();
          }
          if (typeof m.dispose === 'function') m.dispose();
        }
      }
    }
  });
}

function createRunesCircleTexture(hexColor: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const cx = 256;
  const cy = 256;

  ctx.clearRect(0, 0, 512, 512);
  const radial = ctx.createRadialGradient(cx, cy, 40, cx, cy, 245);
  radial.addColorStop(0, `rgba(${r},${g},${b},0.05)`);
  radial.addColorStop(0.65, `rgba(${r},${g},${b},0.16)`);
  radial.addColorStop(0.9, `rgba(${r},${g},${b},0.35)`);
  radial.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = `rgba(${r},${g},${b},0.82)`;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 224, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 194, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.strokeStyle = `rgba(${r},${g},${b},0.55)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -194);
    ctx.lineTo(168, 96);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.fillStyle = `rgba(${Math.min(255, r + 55)},${Math.min(255, g + 55)},${Math.min(255, b + 55)},0.85)`;
    ctx.fillRect(-2, -214, 4, 12);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ActorMotionSlot {
  mode: BattleMotionMode;
  delay: number;
  timer: number;
  duration: number;
  homeX: number;
  homeZ: number;
  curX: number;
  curZ: number;
  strikeX: number;
  strikeZ: number;
  hitFlash: number;
  impactFired: boolean;
  onImpactKind: 'normal' | 'crit' | 'special' | 'boss' | 'boss_ult';
}

interface PetRuntimeRecord {
  id: string;
  signature: string;
  rig3d: FantasyPetRig3D;
  hpSprite: THREE.Sprite;
  motion: ActorMotionSlot;
  seedOffset: number;
  hp: number;
  maxHp: number;
  isFrozen: boolean;
  isStunned: boolean;
}

interface EnemyRuntimeRecord {
  id: string;
  signature: string;
  rig3d: DungeonBossRig3D;
  hpSprite: THREE.Sprite;
  motion: ActorMotionSlot;
  seedOffset: number;
  hp: number;
  maxHp: number;
  isBoss: boolean;
  isEnraged: boolean;
}

interface SparkSlot {
  mesh: THREE.Mesh;
  active: boolean;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  gravity: number;
}

interface ShockwaveSlot {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
  maxScale: number;
}

interface MeteorSlot {
  mesh: THREE.Mesh;
  ring: THREE.Mesh;
  active: boolean;
  x: number;
  y: number;
  z: number;
  targetX: number;
  targetZ: number;
  age: number;
  life: number;
  impacted: boolean;
}

interface LightningBoltSlot {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
}

interface HealPillarSlot {
  mesh: THREE.Mesh;
  active: boolean;
  age: number;
  life: number;
}

interface PopupSpriteSlot {
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  active: boolean;
  age: number;
  life: number;
  startY: number;
  baseScale: number;
  vx: number;
}

function buildArenaEnvironmentGroup(
  theme: BattleArenaThemeId,
  shadowTex: THREE.Texture
): {
  group: THREE.Group;
  lavaMesh: THREE.Mesh | null;
  magicCircle: THREE.Mesh;
  floatingCrystals: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const stoneTex = getWorldPbrTextures('stone');
  const floatingCrystals: THREE.Mesh[] = [];
  let lavaMesh: THREE.Mesh | null = null;

  const groundColor =
    theme === 'lava_cave'
      ? 0x262022
      : theme === 'celestial_altar'
      ? 0x1e293b
      : theme === 'abyss_void'
      ? 0x1a1426
      : 0x3b3c36;

  // Main Sculpted Circular Stone Battle Dais
  const platformMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    roughness: 0.76,
    metalness: 0.16,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.045,
    roughnessMap: stoneTex.roughnessMap,
  });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 9.8, 0.75, 42), platformMat);
  dais.position.y = -0.375;
  dais.receiveShadow = true;
  group.add(dais);

  // Decorative Stepped Lower Ring
  const lowerStep = new THREE.Mesh(
    new THREE.CylinderGeometry(9.9, 10.6, 0.45, 42),
    platformMat
  );
  lowerStep.position.y = -0.78;
  lowerStep.receiveShadow = true;
  group.add(lowerStep);

  const trimColor =
    theme === 'lava_cave'
      ? 0xf97316
      : theme === 'celestial_altar'
      ? 0xfacc15
      : theme === 'abyss_void'
      ? 0xd946ef
      : 0x38bdf8;
  const trimEmissive = theme === 'ancient_temple' ? 0x0ea5e9 : trimColor;

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(8.7, 0.14, 12, 56),
    new THREE.MeshStandardMaterial({
      color: trimColor,
      emissive: trimEmissive,
      emissiveIntensity: theme === 'ancient_temple' ? 0.45 : 0.85,
      roughness: 0.3,
      metalness: 0.65,
    })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.03;
  group.add(rim);

  // Rotating Glowing Arcane Floor Rune Circle
  const runeTex = createRunesCircleTexture(trimColor);
  const magicCircle = new THREE.Mesh(
    new THREE.PlaneGeometry(11.6, 11.6),
    new THREE.MeshBasicMaterial({
      map: runeTex,
      transparent: true,
      opacity: theme === 'ancient_temple' ? 0.38 : 0.54,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  magicCircle.rotation.x = -Math.PI / 2;
  magicCircle.position.y = 0.02;
  group.add(magicCircle);

  if (theme === 'lava_cave') {
    lavaMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 66),
      new THREE.MeshStandardMaterial({
        color: 0xb91c1c,
        emissive: 0xf97316,
        emissiveIntensity: 1.2,
        roughness: 0.28,
      })
    );
    lavaMesh.rotation.x = -Math.PI / 2;
    lavaMesh.position.y = -0.92;
    group.add(lavaMesh);

    const basaltMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      roughness: 0.85,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.05,
    });
    const magmaVeinsMat = new THREE.MeshStandardMaterial({
      color: 0xfdba74,
      emissive: 0xf97316,
      emissiveIntensity: 1.5,
      roughness: 0.25,
    });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + 0.25;
      if (Math.sin(ang) > 0.65) continue;
      const dist = 10.4 + (i % 3) * 1.4;
      const h = 3.5 + (i % 4) * 1.15;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(1.0, h, 7), basaltMat);
      spike.position.set(Math.cos(ang) * dist, h * 0.4 - 0.65, Math.sin(ang) * dist);
      spike.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
      spike.castShadow = true;
      group.add(spike);

      if (i % 2 === 0) {
        const vein = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), magmaVeinsMat);
        vein.position.set(
          Math.cos(ang) * (dist - 0.8),
          0.65 + (i % 3) * 0.55,
          Math.sin(ang) * (dist - 0.8)
        );
        floatingCrystals.push(vein);
        group.add(vein);
      }
    }
  } else if (theme === 'ancient_temple') {
    const mossFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 66),
      new THREE.MeshStandardMaterial({
        color: 0x18231d,
        roughness: 0.92,
      })
    );
    mossFloor.rotation.x = -Math.PI / 2;
    mossFloor.position.y = -0.9;
    group.add(mossFloor);

    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xd6d3d1,
      roughness: 0.7,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.035,
    });
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    for (let i = 0; i < 9; i++) {
      const ang = -Math.PI * 0.88 + (i / 8) * Math.PI * 1.76;
      if (Math.sin(ang) > 0.6) continue;
      const rad = 9.4;
      const h = i % 2 === 0 ? 4.8 : 2.9;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, h, 12), marbleMat);
      col.position.set(Math.cos(ang) * rad, h * 0.5 - 0.15, Math.sin(ang) * rad);
      col.castShadow = true;
      col.receiveShadow = true;
      group.add(col);

      const base = new THREE.Mesh(
        makeBeveledExtrudeBox(1.35, 0.45, 1.35, 0.18, 0.05, 0.04),
        marbleMat
      );
      base.position.set(col.position.x, 0.08, col.position.z);
      base.receiveShadow = true;
      group.add(base);

      const moss = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), vineMat);
      moss.position.set(col.position.x + 0.35, 0.22, col.position.z + 0.25);
      moss.scale.set(1.2, 0.55, 1.1);
      group.add(moss);

      if (i % 2 === 1) {
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
        orb.position.set(col.position.x, h + 0.35, col.position.z);
        floatingCrystals.push(orb);
        group.add(orb);
      }
    }
  } else if (theme === 'celestial_altar') {
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      if (Math.sin(ang) > 0.65) continue;
      const pillar = new THREE.Mesh(
        makeBeveledExtrudeBox(0.68, 2.5 + (i % 2) * 1.0, 0.68, 0.14, 0.04, 0.04),
        platformMat
      );
      pillar.position.set(Math.cos(ang) * 9.2, 1.0, Math.sin(ang) * 9.2);
      pillar.lookAt(0, 1.0, 0);
      pillar.castShadow = true;
      group.add(pillar);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), starMat);
      orb.position.set(pillar.position.x, pillar.position.y + 1.85, pillar.position.z);
      floatingCrystals.push(orb);
      group.add(orb);
    }

    for (let c = 0; c < 7; c++) {
      const ang = (c / 7) * Math.PI * 2;
      const cloud = createCloudCluster3D(1.5);
      cloud.position.set(Math.cos(ang) * 14.5, -2.4 - (c % 2) * 1.2, Math.sin(ang) * 12.5);
      group.add(cloud);
    }
  } else {
    const voidFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 66),
      new THREE.MeshStandardMaterial({
        color: 0x09050f,
        emissive: 0x3b0764,
        emissiveIntensity: 0.45,
        roughness: 0.6,
      })
    );
    voidFloor.rotation.x = -Math.PI / 2;
    voidFloor.position.y = -0.9;
    group.add(voidFloor);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xa21caf,
      emissive: 0xe11d48,
      emissiveIntensity: 1.25,
      roughness: 0.22,
      metalness: 0.55,
    });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      if (Math.sin(ang) > 0.6) continue;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), crystalMat);
      crystal.scale.set(0.85, 2.5, 0.85);
      crystal.position.set(Math.cos(ang) * 9.8, 1.9 + (i % 2) * 0.8, Math.sin(ang) * 9.8);
      floatingCrystals.push(crystal);
      group.add(crystal);
    }
  }

  const centerGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 6.5),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    })
  );
  centerGlow.rotation.x = -Math.PI / 2;
  centerGlow.position.y = 0.015;
  group.add(centerGlow);

  return { group, lavaMesh, magicCircle, floatingCrystals };
}

function drawPopupTextToCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  datum: BattlePopupDatum
) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cx = canvas.width / 2;

  if (datum.subLabel) {
    ctx.font = '800 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10, 8, 18, 0.92)';
    ctx.strokeText(datum.subLabel, cx, 26);
    ctx.fillStyle =
      datum.kind === 'rainbow_crit'
        ? '#FEF08A'
        : datum.kind === 'skill'
        ? '#BAE6FD'
        : datum.kind === 'crit'
        ? '#FDE047'
        : datum.kind === 'heal'
        ? '#A7F3D0'
        : datum.kind === 'poison'
        ? '#F5D0FE'
        : '#E2E8F0';
    ctx.fillText(datum.subLabel, cx, 26);
  }

  const mainFontSize =
    datum.kind === 'rainbow_crit'
      ? 54
      : datum.kind === 'skill' || datum.kind === 'crit'
      ? 48
      : 40;
  ctx.font = `900 ${mainFontSize}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const yPos = datum.subLabel ? 68 : 54;

  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(8, 6, 16, 0.96)';
  ctx.strokeText(datum.text, cx, yPos);

  if (datum.kind === 'rainbow_crit') {
    const grad = ctx.createLinearGradient(40, yPos - 24, canvas.width - 40, yPos + 24);
    grad.addColorStop(0, '#FEF08A');
    grad.addColorStop(0.28, '#F472B6');
    grad.addColorStop(0.55, '#38BDF8');
    grad.addColorStop(0.8, '#4ADE80');
    grad.addColorStop(1, '#FDE047');
    ctx.fillStyle = grad;
  } else if (datum.kind === 'skill') {
    const grad = ctx.createLinearGradient(0, yPos - 22, 0, yPos + 22);
    grad.addColorStop(0, '#FFFBEB');
    grad.addColorStop(0.45, '#FDE047');
    grad.addColorStop(1, '#F97316');
    ctx.fillStyle = grad;
  } else if (datum.kind === 'crit') {
    ctx.fillStyle = '#FACC15';
  } else if (datum.kind === 'heal') {
    ctx.fillStyle = '#34D399';
  } else if (datum.kind === 'poison') {
    ctx.fillStyle = '#D8B4FE';
  } else {
    ctx.fillStyle = '#FFFFFF';
  }
  ctx.fillText(datum.text, cx, yPos);
}

function buildLightningTubeGeometry(startY: number, endY: number, seed: number): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = THREE.MathUtils.lerp(startY, endY, t);
    const jitter = i === 0 || i === steps ? 0 : Math.sin(seed * 7.3 + i * 2.9) * 0.42;
    const jitterZ = i === 0 || i === steps ? 0 : Math.cos(seed * 5.1 + i * 3.4) * 0.36;
    pts.push(new THREE.Vector3(jitter, y, jitterZ));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 14, 0.085, 6, false);
}

export const DungeonBattleScene3D: React.FC<DungeonBattleScene3DProps> = ({
  arenaTheme,
  character,
  equippedAura = null,
  equippedWeaponDefId = null,
  weaponEnhanceLevel = 0,
  party,
  enemies,
  battleActionEvent,
  shieldActive = false,
  bossDefDebuffActive = false,
  onSelectPet,
  onSelectEnemy,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    arenaTheme,
    character,
    equippedAura,
    equippedWeaponDefId,
    weaponEnhanceLevel,
    party,
    enemies,
    shieldActive,
    bossDefDebuffActive,
    onSelectPet,
    onSelectEnemy,
  });
  propsRef.current = {
    arenaTheme,
    character,
    equippedAura,
    equippedWeaponDefId,
    weaponEnhanceLevel,
    party,
    enemies,
    shieldActive,
    bossDefDebuffActive,
    onSelectPet,
    onSelectEnemy,
  };

  const pendingActionRef = useRef<BattleActionEvent | null>(null);
  const lastHandledNonceRef = useRef<number>(-1);
  if (battleActionEvent && battleActionEvent.nonce !== lastHandledNonceRef.current) {
    pendingActionRef.current = battleActionEvent;
    lastHandledNonceRef.current = battleActionEvent.nonce;
  }

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let isSoftwareGl = false;
    try {
      const probeCanvas = document.createElement('canvas');
      const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
      if (probeGl) {
        const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
        const unmasked = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
        isSoftwareGl = /SwiftShader|llvmpipe|Software Rasterizer/i.test(unmasked);
        probeGl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      isSoftwareGl = false;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.72;

    // Post-Processing Bloom for GPU WebGL (bypassed cleanly on SwiftShader software GL)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(width, height);
      const renderPass = new RenderPass(scene, new THREE.PerspectiveCamera());
      // We attach real camera below right after camera creation
      void renderPass;
    }

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.2, 160);
    const baseCamPos = new THREE.Vector3(0.15, 5.15, 12.2);
    const baseLookAt = new THREE.Vector3(0.15, 1.3, 0);
    camera.position.copy(baseCamPos);
    camera.lookAt(baseLookAt);

    if (composer) {
      composer.passes.length = 0;
      const renderPass = new RenderPass(scene, camera);
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.34, 0.4, 0.88);
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);
    }

    // Three-point Dramatic Fantasy-Realistic Lighting
    const hemi = new THREE.HemisphereLight(0xfde68a, 0x1e1b4b, 0.78);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(7.5, 13.5, 9.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(isSoftwareGl ? 512 : 1024, isSoftwareGl ? 512 : 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0008;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf43f5e, 1.2);
    rimLight.position.set(-9, 6, -8);
    scene.add(rimLight);

    const shadowTex = createContactShadowTexture();

    const arenaGroup = new THREE.Group();
    const actorsGroup = new THREE.Group();
    const vfxGroup = new THREE.Group();
    scene.add(arenaGroup, actorsGroup, vfxGroup);

    let activeArenaTheme: BattleArenaThemeId | null = null;
    let arenaRefs: {
      group: THREE.Group;
      lavaMesh: THREE.Mesh | null;
      magicCircle: THREE.Mesh;
      floatingCrystals: THREE.Mesh[];
    } | null = null;

    const dustSystem = createMagicDustSystem({
      count: 72,
      width: 17,
      depth: 12,
      height: 5.8,
      centerX: 0,
      centerY: 0.4,
      centerZ: 0,
      colorHex: '#FEF08A',
    });
    scene.add(dustSystem.points);

    // Pre-allocated 3D Spark Burst Pool
    const sparkPool: SparkSlot[] = [];
    const sparkGeom = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 84; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(sparkGeom, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      sparkPool.push({
        mesh,
        active: false,
        vx: 0,
        vy: 0,
        vz: 0,
        age: 0,
        life: 0.45,
        gravity: 11.5,
      });
    }

    // Pre-allocated 3D Expanding Shockwave Ring Pool
    const shockwavePool: ShockwaveSlot[] = [];
    const ringGeom = new THREE.RingGeometry(0.45, 0.74, 36);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(ringGeom, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      vfxGroup.add(mesh);
      shockwavePool.push({ mesh, active: false, age: 0, life: 0.48, maxScale: 3.4 });
    }

    // Skill 1: Golden Crescent Sword Wave Projectile Mesh
    const swordWaveGroup = new THREE.Group();
    const crescentOuter = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.16, 10, 28, Math.PI * 0.85),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    crescentOuter.rotation.z = -Math.PI * 0.425;
    const crescentInner = new THREE.Mesh(
      new THREE.TorusGeometry(1.4, 0.08, 8, 28, Math.PI * 0.78),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    crescentInner.rotation.z = -Math.PI * 0.39;
    swordWaveGroup.add(crescentOuter, crescentInner);
    swordWaveGroup.visible = false;
    vfxGroup.add(swordWaveGroup);
    let swordWaveTimer = 0;
    let swordWaveHitTriggered = false;

    // Skill 2: Dragon Wrath Meteors + Lightning Bolts + Boss DEF-Break Curse Ring
    const meteorPool: MeteorSlot[] = [];
    const meteorGeom = new THREE.SphereGeometry(0.44, 14, 14);
    const meteorRingGeom = new THREE.TorusGeometry(0.56, 0.06, 8, 20);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xfacc15,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      });
      const mesh = new THREE.Mesh(meteorGeom, mat);
      const ring = new THREE.Mesh(
        meteorRingGeom,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.rotation.x = Math.PI / 2;
      mesh.add(ring);
      mesh.visible = false;
      vfxGroup.add(mesh);
      meteorPool.push({
        mesh,
        ring,
        active: false,
        x: 0,
        y: 8,
        z: 0,
        targetX: 3.4,
        targetZ: 0,
        age: 0,
        life: 0.48,
        impacted: false,
      });
    }

    const lightningPool: LightningBoltSlot[] = [];
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(
        buildLightningTubeGeometry(10.5, 0.2, i + 1),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x7dd3fc : 0xfde047,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      mesh.visible = false;
      vfxGroup.add(mesh);
      lightningPool.push({ mesh, active: false, age: 0, life: 0.42 });
    }

    const bossDefCurseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.25, 36),
      new THREE.MeshBasicMaterial({
        color: 0xc026d3,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    bossDefCurseRing.rotation.x = -Math.PI / 2;
    bossDefCurseRing.position.set(3.4, 0.08, 0);
    bossDefCurseRing.visible = false;
    vfxGroup.add(bossDefCurseRing);

    // Skill 3: Persistent Translucent 3D Dome Barrier over Player Team
    const shieldDomeGroup = new THREE.Group();
    shieldDomeGroup.position.set(-3.2, 0.05, 0);
    const shieldShell = new THREE.Mesh(
      new THREE.SphereGeometry(3.15, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const shieldWire = new THREE.Mesh(
      new THREE.SphereGeometry(3.18, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.4,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const shieldBaseRim = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.075, 10, 48),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shieldBaseRim.rotation.x = Math.PI / 2;
    shieldDomeGroup.add(shieldShell, shieldWire, shieldBaseRim);
    shieldDomeGroup.visible = false;
    vfxGroup.add(shieldDomeGroup);

    // Skill 4: Divine Heal Rising Emerald-Gold Light Pillars Pool
    const healPillarPool: HealPillarSlot[] = [];
    const pillarGeom = new THREE.CylinderGeometry(0.68, 0.92, 6.2, 20, 1, true);
    for (let i = 0; i < 4; i++) {
      const mesh = new THREE.Mesh(
        pillarGeom,
        new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      mesh.visible = false;
      vfxGroup.add(mesh);
      healPillarPool.push({ mesh, active: false, age: 0, life: 0.85 });
    }

    // Secret Rescue 3D Rainbow-Gold Divine Obliteration Beam + Hero Halo
    const divineBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 10.5, 22),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    divineBeamMesh.rotation.z = Math.PI / 2;
    divineBeamMesh.position.set(0.5, 1.45, 0);
    divineBeamMesh.visible = false;

    const divineBeamOuterMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 10.5, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    divineBeamOuterMesh.rotation.z = Math.PI / 2;
    divineBeamOuterMesh.position.set(0.5, 1.45, 0);
    divineBeamOuterMesh.visible = false;
    vfxGroup.add(divineBeamOuterMesh, divineBeamMesh);
    let divineBeamTimer = 0;

    // Pooled 3D Mid-Air Floating Damage Number Sprites (Zero Per-Frame Allocations)
    const popupPool: PopupSpriteSlot[] = [];
    for (let i = 0; i < 18; i++) {
      const canvas = document.createElement('canvas');
      canvas.width = 360;
      canvas.height = 112;
      const ctx = canvas.getContext('2d')!;
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.renderOrder = 25;
      sprite.visible = false;
      vfxGroup.add(sprite);
      popupPool.push({
        sprite,
        canvas,
        ctx,
        texture,
        active: false,
        age: 0,
        life: 1.05,
        startY: 2.2,
        baseScale: 2.6,
        vx: 0,
      });
    }

    const spawnSparks = (
      x: number,
      y: number,
      z: number,
      hex: number,
      count: number,
      gravity = 11.5
    ) => {
      let spawned = 0;
      for (let i = 0; i < sparkPool.length && spawned < count; i++) {
        const s = sparkPool[i];
        if (s.active) continue;
        s.active = true;
        s.age = 0;
        s.gravity = gravity;
        s.life = 0.34 + Math.random() * 0.28;
        const speed = 3.4 + Math.random() * 5.2;
        const ang = Math.random() * Math.PI * 2;
        const pitch = 0.25 + Math.random() * 0.92;
        s.vx = Math.cos(ang) * speed;
        s.vy = pitch * speed;
        s.vz = Math.sin(ang) * speed;
        s.mesh.position.set(x, y, z);
        s.mesh.scale.setScalar(1);
        const mat = s.mesh.material as THREE.MeshStandardMaterial;
        mat.color.setHex(hex);
        mat.emissive.setHex(hex);
        s.mesh.visible = true;
        spawned++;
      }
    };

    const spawnShockwave = (x: number, y: number, z: number, hex: number, maxScale = 3.2) => {
      for (let i = 0; i < shockwavePool.length; i++) {
        const w = shockwavePool[i];
        if (w.active) continue;
        w.active = true;
        w.age = 0;
        w.life = 0.45;
        w.maxScale = maxScale;
        w.mesh.position.set(x, Math.max(0.06, y), z);
        w.mesh.scale.setScalar(0.35);
        const mat = w.mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(hex);
        mat.opacity = 0.92;
        w.mesh.visible = true;
        return;
      }
    };

    const spawn3dPopup = (datum: BattlePopupDatum, x: number, y: number, z: number) => {
      for (let i = 0; i < popupPool.length; i++) {
        const slot = popupPool[i];
        if (slot.active) continue;
        slot.active = true;
        slot.age = 0;
        slot.life = datum.kind === 'rainbow_crit' ? 1.45 : 1.05;
        slot.startY = y + Math.random() * 0.45;
        slot.baseScale =
          datum.kind === 'rainbow_crit'
            ? 3.8
            : datum.kind === 'skill' || datum.kind === 'crit'
            ? 3.0
            : 2.35;
        slot.vx = (Math.random() - 0.5) * 0.65;
        drawPopupTextToCanvas(slot.ctx, slot.canvas, datum);
        slot.texture.needsUpdate = true;
        slot.sprite.position.set(x + (Math.random() - 0.5) * 0.75, slot.startY, z + 0.25);
        slot.sprite.scale.set(slot.baseScale, slot.baseScale * 0.31, 1);
        slot.sprite.material.opacity = 1;
        slot.sprite.visible = true;
        return;
      }
    };

    // Player Commander 3D Rig + Dash-and-Slash Motion State
    let commanderRig: HumanoidRig3D | null = null;
    let commanderSignature = '';
    const cmdMotion = {
      mode: 'IDLE' as 'IDLE' | 'DASH' | 'SLASH' | 'RETREAT',
      timer: 0,
      duration: 0.2,
      homeX: -5.4,
      curX: -5.4,
      targetX: -1.1,
      swingTimer: 0,
      isSwordWave: false,
    };

    const petRecords = new Map<string, PetRuntimeRecord>();
    const enemyRecords = new Map<string, EnemyRuntimeRecord>();

    // Dynamic Action Camera Envelopes
    let shakePower = 0;
    let zoomPulse = 0;
    let camFocusTargetX = 0;
    let camFocusCurrentX = 0;
    let camZoomCurrent = 0;
    let camFocusCooldown = 0;

    const applyThemeAtmosphere = (theme: BattleArenaThemeId) => {
      if (activeArenaTheme === theme && arenaRefs) return;
      activeArenaTheme = theme;
      if (arenaRefs) {
        arenaGroup.remove(arenaRefs.group);
        disposeObjectSubtree(arenaRefs.group);
      }
      arenaRefs = buildArenaEnvironmentGroup(theme, shadowTex);
      arenaGroup.add(arenaRefs.group);

      if (theme === 'lava_cave') {
        scene.background = new THREE.Color(0x1f0d0c);
        scene.fog = new THREE.FogExp2(0x2a100c, 0.024);
        keyLight.color.setHex(0xffedd5);
        rimLight.color.setHex(0xf97316);
        hemi.color.setHex(0xfdba74);
        hemi.groundColor.setHex(0x450a0a);
      } else if (theme === 'ancient_temple') {
        scene.background = new THREE.Color(0x182234);
        scene.fog = new THREE.FogExp2(0x213047, 0.019);
        keyLight.color.setHex(0xfffbeb);
        rimLight.color.setHex(0x38bdf8);
        hemi.color.setHex(0xfef3c7);
        hemi.groundColor.setHex(0x1e2923);
      } else if (theme === 'celestial_altar') {
        scene.background = new THREE.Color(0x0f172a);
        scene.fog = new THREE.FogExp2(0x1e1b4b, 0.017);
        keyLight.color.setHex(0xfef9c3);
        rimLight.color.setHex(0xa855f7);
        hemi.color.setHex(0xe0e7ff);
        hemi.groundColor.setHex(0x312e81);
      } else {
        scene.background = new THREE.Color(0x12091c);
        scene.fog = new THREE.FogExp2(0x1b0b28, 0.024);
        keyLight.color.setHex(0xfce7f3);
        rimLight.color.setHex(0xe11d48);
        hemi.color.setHex(0xf5d0fe);
        hemi.groundColor.setHex(0x0f0518);
      }
    };

    const syncEntities = () => {
      const {
        arenaTheme: curTheme,
        character: ch,
        equippedAura: aura,
        equippedWeaponDefId: wDefId,
        weaponEnhanceLevel: wEnh,
        party: curParty,
        enemies: curEnemies,
      } = propsRef.current;

      applyThemeAtmosphere(curTheme);

      // 1. Sync Player Commander 3D Character
      const weaponId = resolveWeaponVisualFromGear(wDefId ?? null, ch.weaponStyle);
      const chSig = `${JSON.stringify(ch)}|${aura ?? 'none'}|${weaponId}|${wEnh ?? 0}`;
      if (!commanderRig || commanderSignature !== chSig) {
        if (commanderRig) {
          actorsGroup.remove(commanderRig.root);
          disposeObjectSubtree(commanderRig.root);
        }
        commanderRig = buildProceduralHumanoid3D({
          character: ch,
          equippedAura: aura ?? null,
          weaponId,
          weaponEnhanceLevel: wEnh ?? 0,
        });
        const cmdShadow = new THREE.Mesh(
          new THREE.PlaneGeometry(1.2, 1.2),
          new THREE.MeshBasicMaterial({
            map: shadowTex,
            transparent: true,
            opacity: 0.45,
            depthWrite: false,
          })
        );
        cmdShadow.rotation.x = -Math.PI / 2;
        cmdShadow.position.y = 0.02;
        commanderRig.root.add(cmdShadow);
        commanderRig.root.position.set(cmdMotion.homeX, 0, 0);
        commanderRig.root.rotation.y = Math.PI / 2;
        commanderRig.root.scale.setScalar(1.08);
        actorsGroup.add(commanderRig.root);
        commanderSignature = chSig;
      }

      // 2. Sync Player Pets (Left Vanguard)
      const desiredPetIds = new Set<string>();
      const petCount = Math.max(1, curParty.length);
      curParty.forEach((u, idx) => {
        desiredPetIds.add(u.id);
        const zSlot =
          petCount === 1
            ? 0
            : petCount === 2
            ? idx === 0
              ? -1.25
              : 1.25
            : (idx - 1) * 1.75;
        const homeX = u.isTank ? -2.25 : -3.2;
        const homeZ = zSlot;
        const sig = `${u.species}-${u.rarity}`;
        let rec = petRecords.get(u.id);

        if (!rec || rec.signature !== sig) {
          if (rec) {
            actorsGroup.remove(rec.rig3d.root);
            disposeObjectSubtree(rec.rig3d.root);
            actorsGroup.remove(rec.hpSprite);
            disposeObjectSubtree(rec.hpSprite);
          }
          const built = buildFantasyPet3D(u.species, u.rarity, true, shadowTex);
          built.root.position.set(homeX, 0, homeZ);
          built.root.rotation.y = Math.PI / 2;
          built.root.traverse((c) => {
            c.userData.selectPetId = u.id;
          });
          actorsGroup.add(built.root);

          const hpSprite = createHpBarSprite();
          actorsGroup.add(hpSprite);

          rec = {
            id: u.id,
            signature: sig,
            rig3d: built,
            hpSprite,
            seedOffset: idx * 1.7,
            hp: u.hp,
            maxHp: u.maxHp,
            isFrozen: Boolean(u.isFrozen),
            isStunned: Boolean(u.isStunned),
            motion: {
              mode: u.hp <= 0 ? 'DEAD' : 'IDLE',
              delay: 0,
              timer: 0,
              duration: 0,
              homeX,
              homeZ,
              curX: homeX,
              curZ: homeZ,
              strikeX: homeX,
              strikeZ: homeZ,
              hitFlash: 0,
              impactFired: false,
              onImpactKind: 'normal',
            },
          };
          petRecords.set(u.id, rec);
        }

        rec.motion.homeX = homeX;
        rec.motion.homeZ = homeZ;
        if (rec.motion.mode === 'IDLE') {
          rec.motion.curX = homeX;
          rec.motion.curZ = homeZ;
        }
        rec.hp = u.hp;
        rec.maxHp = u.maxHp;
        rec.isFrozen = Boolean(u.isFrozen);
        rec.isStunned = Boolean(u.isStunned);
        if (u.hp <= 0) {
          rec.motion.mode = 'DEAD';
        } else if (rec.motion.mode === 'DEAD') {
          rec.motion.mode = 'IDLE';
        }

        updateHpBarSprite(rec.hpSprite, {
          name: u.name,
          hp: u.hp,
          maxHp: u.maxHp,
          variant: 'pet',
          badge: u.isTank ? 'TANK' : u.isFrozen ? '❄️' : u.isStunned ? '💫' : undefined,
          isTank: u.isTank,
        });
      });

      for (const [id, rec] of petRecords.entries()) {
        if (!desiredPetIds.has(id)) {
          actorsGroup.remove(rec.rig3d.root);
          disposeObjectSubtree(rec.rig3d.root);
          actorsGroup.remove(rec.hpSprite);
          disposeObjectSubtree(rec.hpSprite);
          petRecords.delete(id);
        }
      }

      // 3. Sync Giant Boss OR Tower Wave Enemies (Right Side)
      const desiredEnemyIds = new Set<string>();
      const enemyCount = Math.max(1, curEnemies.length);
      curEnemies.forEach((en, idx) => {
        desiredEnemyIds.add(en.id);
        let homeX = 3.45;
        let homeZ = 0;
        if (enemyCount > 1) {
          const rowIdx = idx % 3;
          const colIdx = Math.floor(idx / 3);
          homeX = 2.6 + colIdx * 1.55;
          homeZ = (rowIdx - 1) * 1.9 + (colIdx > 0 ? 0.85 : 0);
        }

        const sig = `${en.bossId ?? ''}-${en.towerSpriteId ?? ''}-${en.isBoss}-${Boolean(
          en.isExtremeAbyss
        )}`;
        let rec = enemyRecords.get(en.id);

        if (!rec || rec.signature !== sig) {
          if (rec) {
            actorsGroup.remove(rec.rig3d.root);
            disposeObjectSubtree(rec.rig3d.root);
            actorsGroup.remove(rec.hpSprite);
            disposeObjectSubtree(rec.hpSprite);
          }
          const built = buildDungeonBoss3D({
            bossId: en.bossId,
            towerSpriteId: en.towerSpriteId,
            isBoss: en.isBoss,
            isExtremeAbyss: en.isExtremeAbyss,
            shadowTex,
          });
          built.root.position.set(homeX, 0, homeZ);
          built.root.rotation.y = -Math.PI / 2;
          built.root.traverse((c) => {
            c.userData.selectEnemyId = en.id;
          });
          actorsGroup.add(built.root);

          const hpSprite = createHpBarSprite();
          if (en.isBoss) {
            hpSprite.scale.set(3.0, 0.68, 1);
          }
          actorsGroup.add(hpSprite);

          rec = {
            id: en.id,
            signature: sig,
            rig3d: built,
            hpSprite,
            seedOffset: idx * 1.35 + 0.5,
            hp: en.hp,
            maxHp: en.maxHp,
            isBoss: en.isBoss,
            isEnraged: Boolean(en.isEnraged),
            motion: {
              mode: en.hp <= 0 ? 'DEAD' : 'IDLE',
              delay: 0,
              timer: 0,
              duration: 0,
              homeX,
              homeZ,
              curX: homeX,
              curZ: homeZ,
              strikeX: homeX,
              strikeZ: homeZ,
              hitFlash: 0,
              impactFired: false,
              onImpactKind: 'boss',
            },
          };
          enemyRecords.set(en.id, rec);
        }

        rec.motion.homeX = homeX;
        rec.motion.homeZ = homeZ;
        if (rec.motion.mode === 'IDLE') {
          rec.motion.curX = homeX;
          rec.motion.curZ = homeZ;
        }
        rec.hp = en.hp;
        rec.maxHp = en.maxHp;
        rec.isEnraged = Boolean(en.isEnraged);
        if (en.hp <= 0) {
          rec.motion.mode = 'DEAD';
        } else if (rec.motion.mode === 'DEAD') {
          rec.motion.mode = 'IDLE';
        }

        updateHpBarSprite(rec.hpSprite, {
          name: en.name,
          hp: en.hp,
          maxHp: en.maxHp,
          variant: en.isBoss ? 'boss' : 'mob',
          badge: en.isEnraged ? 'คลั่ง!' : en.isFocused ? '🎯' : en.isBoss ? 'BOSS' : undefined,
          isFocused: en.isFocused,
        });
      });

      for (const [id, rec] of enemyRecords.entries()) {
        if (!desiredEnemyIds.has(id)) {
          actorsGroup.remove(rec.rig3d.root);
          disposeObjectSubtree(rec.rig3d.root);
          actorsGroup.remove(rec.hpSprite);
          disposeObjectSubtree(rec.hpSprite);
          enemyRecords.delete(id);
        }
      }
    };

    const emitPopupsForEvent = (popups?: BattlePopupDatum[]) => {
      if (!popups || popups.length === 0) return;
      const aliveEnemies = Array.from(enemyRecords.values()).filter((e) => e.hp > 0);
      const fallbackEnemy = aliveEnemies[0] ?? Array.from(enemyRecords.values())[0];
      const alivePets = Array.from(petRecords.values()).filter((p) => p.hp > 0);
      const fallbackPet = alivePets[0] ?? Array.from(petRecords.values())[0];

      popups.forEach((p, idx) => {
        if (p.target === 'boss') {
          const rec =
            (p.enemyId ? enemyRecords.get(p.enemyId) : undefined) ??
            aliveEnemies[idx % Math.max(1, aliveEnemies.length)] ??
            fallbackEnemy;
          const x = rec ? rec.motion.curX : 3.4;
          const z = rec ? rec.motion.curZ : 0;
          const y = rec ? (rec.isBoss ? 2.65 : 2.05) : 2.3;
          spawn3dPopup(p, x, y + idx * 0.35, z);
        } else {
          const rec =
            (p.petId ? petRecords.get(p.petId) : undefined) ??
            alivePets[idx % Math.max(1, alivePets.length)] ??
            fallbackPet;
          const x = rec ? rec.motion.curX : -2.8;
          const z = rec ? rec.motion.curZ : 0;
          spawn3dPopup(p, x, 2.05 + idx * 0.32, z);
        }
      });
    };

    const consumeBattleAction = (ev: BattleActionEvent) => {
      const aliveEnemies = Array.from(enemyRecords.values()).filter((e) => e.hp > 0);
      const alivePets = Array.from(petRecords.values()).filter((p) => p.hp > 0);
      emitPopupsForEvent(ev.popups);

      if (ev.kind === 'PLAYER_ATTACK' || ev.kind === 'PLAYER_SPECIAL') {
        cmdMotion.swingTimer = 0.55;
        if (cmdMotion.mode === 'IDLE') {
          cmdMotion.mode = 'DASH';
          cmdMotion.timer = 0;
          cmdMotion.duration = 0.14;
          cmdMotion.targetX = -3.8;
          cmdMotion.isSwordWave = false;
        }
        camFocusTargetX = 1.15;
        camFocusCooldown = 0.85;

        const primaryTarget =
          aliveEnemies.find((e) => ev.targetIds?.includes(e.id)) ??
          aliveEnemies[0] ??
          Array.from(enemyRecords.values())[0];
        if (!primaryTarget) return;

        let attackerIdx = 0;
        for (const p of petRecords.values()) {
          const canAttack =
            ev.attackerIds && ev.attackerIds.length > 0
              ? ev.attackerIds.includes(p.id)
              : p.hp > 0;
          if (!canAttack) continue;
          p.motion.mode = 'DASH';
          p.motion.delay = attackerIdx * 0.045;
          p.motion.timer = 0;
          p.motion.duration = 0.14;
          p.motion.strikeX = primaryTarget.motion.homeX - (primaryTarget.isBoss ? 1.85 : 1.15);
          p.motion.strikeZ = primaryTarget.motion.homeZ + (attackerIdx - 1) * 0.45;
          p.motion.impactFired = false;
          p.motion.onImpactKind =
            ev.kind === 'PLAYER_SPECIAL' ? 'special' : ev.crit ? 'crit' : 'normal';
          attackerIdx++;
        }

        if (ev.kind === 'PLAYER_SPECIAL' || ev.crit) {
          zoomPulse = Math.max(zoomPulse, ev.kind === 'PLAYER_SPECIAL' ? 0.72 : 0.45);
        }
      } else if (ev.kind === 'SKILL_SWORD_WAVE') {
        // Skill 1: Commander Dashes Forward & Launches Giant Golden Crescent Sword Wave!
        cmdMotion.mode = 'DASH';
        cmdMotion.timer = 0;
        cmdMotion.duration = 0.18;
        cmdMotion.targetX = -0.65;
        cmdMotion.swingTimer = 0.65;
        cmdMotion.isSwordWave = true;

        swordWaveTimer = 0.62;
        swordWaveHitTriggered = false;
        swordWaveGroup.position.set(-0.5, 1.4, 0);
        swordWaveGroup.scale.setScalar(1.0);
        swordWaveGroup.visible = true;

        camFocusTargetX = 1.6;
        camFocusCooldown = 1.1;
        zoomPulse = 0.95;
        shakePower = Math.max(shakePower, 0.36);

        spawnShockwave(-0.5, 0.12, 0, 0xfde047, 4.2);
        spawnSparks(-0.5, 1.35, 0, 0xfef08a, 18);
      } else if (ev.kind === 'SKILL_DRAGON_WRATH') {
        // Skill 2: Dragon King Meteorites + Lightning Strikes onto Right-Side Enemies!
        cmdMotion.swingTimer = 0.65;
        camFocusTargetX = 2.0;
        camFocusCooldown = 1.25;
        zoomPulse = 1.05;
        shakePower = Math.max(shakePower, 0.55);

        const targets =
          aliveEnemies.length > 0 ? aliveEnemies : Array.from(enemyRecords.values());
        for (let i = 0; i < meteorPool.length; i++) {
          const m = meteorPool[i];
          const t = targets[i % Math.max(1, targets.length)];
          const tx = t ? t.motion.homeX : 3.4;
          const tz = t ? t.motion.homeZ + ((i % 3) - 1) * 0.55 : ((i % 3) - 1) * 0.7;
          m.active = true;
          m.age = 0;
          m.life = 0.38 + i * 0.06;
          m.impacted = false;
          m.targetX = tx;
          m.targetZ = tz;
          m.x = tx - 2.4;
          m.y = 7.6 + i * 1.1;
          m.z = tz;
          m.mesh.position.set(m.x, m.y, m.z);
          m.mesh.visible = true;
        }

        for (let i = 0; i < lightningPool.length; i++) {
          const lb = lightningPool[i];
          const t = targets[i % Math.max(1, targets.length)];
          const tx = (t ? t.motion.homeX : 3.4) + (i - 1.5) * 0.35;
          const tz = (t ? t.motion.homeZ : 0) + ((i % 2) * 2 - 1) * 0.35;
          lb.active = true;
          lb.age = 0;
          lb.life = 0.44;
          lb.mesh.position.set(tx, 0, tz);
          (lb.mesh.material as THREE.MeshBasicMaterial).opacity = 0.96;
          lb.mesh.visible = true;
          spawnSparks(tx, 1.3, tz, 0x38bdf8, 12);
          spawnShockwave(tx, 0.12, tz, 0xf97316, 4.4);
        }
      } else if (ev.kind === 'SKILL_HOLY_SHIELD') {
        // Skill 3: Immortal Holy Shield Dome Activation!
        camFocusTargetX = -1.6;
        camFocusCooldown = 0.95;
        zoomPulse = 0.52;
        spawnShockwave(-3.0, 0.14, 0, 0x38bdf8, 4.8);
        spawnSparks(-3.0, 1.25, 0, 0xbae6fd, 22, 4.0);
      } else if (ev.kind === 'SKILL_DIVINE_HEAL' || ev.kind === 'HEAL') {
        // Skill 4: Divine Emerald-Gold Restoration Pillars over Every Living Pet!
        const isDivine = ev.kind === 'SKILL_DIVINE_HEAL';
        camFocusTargetX = -1.7;
        camFocusCooldown = 1.0;
        if (isDivine) zoomPulse = 0.6;

        let pIdx = 0;
        for (const p of petRecords.values()) {
          if (p.hp <= 0) continue;
          spawnSparks(p.motion.curX, 0.9, p.motion.curZ, isDivine ? 0xfde047 : 0x34d399, isDivine ? 16 : 10, -2.5);
          spawnShockwave(p.motion.curX, 0.08, p.motion.curZ, 0x34d399, isDivine ? 2.8 : 2.1);
          if (isDivine && pIdx < healPillarPool.length) {
            const pil = healPillarPool[pIdx++];
            pil.active = true;
            pil.age = 0;
            pil.life = 0.85;
            pil.mesh.position.set(p.motion.curX, 3.0, p.motion.curZ);
            (pil.mesh.material as THREE.MeshBasicMaterial).opacity = 0.78;
            pil.mesh.visible = true;
          }
        }
        if (commanderRig) {
          spawnShockwave(
            commanderRig.root.position.x,
            0.08,
            commanderRig.root.position.z,
            0xfde047,
            2.3
          );
        }
      } else if (ev.kind === 'ENEMY_ATTACK' || ev.kind === 'ENEMY_ULT') {
        const isUlt = ev.kind === 'ENEMY_ULT';
        camFocusTargetX = -1.1;
        camFocusCooldown = 0.85;

        const targetPet =
          alivePets.find((p) => ev.targetIds?.includes(p.id)) ??
          alivePets[0] ??
          Array.from(petRecords.values())[0];
        if (!targetPet) return;

        let eIdx = 0;
        for (const e of enemyRecords.values()) {
          const shouldStrike =
            ev.attackerIds && ev.attackerIds.length > 0
              ? ev.attackerIds.includes(e.id)
              : e.hp > 0 || eIdx === 0;
          if (!shouldStrike) continue;
          e.motion.mode = 'DASH';
          e.motion.delay = eIdx * 0.045;
          e.motion.timer = 0;
          e.motion.duration = 0.16;
          e.motion.strikeX = targetPet.motion.homeX + 1.65;
          e.motion.strikeZ = isUlt ? 0 : targetPet.motion.homeZ;
          e.motion.impactFired = false;
          e.motion.onImpactKind = isUlt ? 'boss_ult' : 'boss';
          eIdx++;
        }
        if (isUlt) {
          zoomPulse = Math.max(zoomPulse, 0.85);
        }
      } else if (ev.kind === 'DIVINE_CUTIN') {
        camFocusTargetX = -0.4;
        camFocusCooldown = 3.8;
        shakePower = 0.52;
        zoomPulse = 1.05;
        spawnShockwave(-2.4, 0.12, 0, 0xfde047, 5.4);
        spawnSparks(-2.4, 1.4, 0, 0xfef08a, 28);
      } else if (ev.kind === 'DIVINE_BEAM') {
        camFocusTargetX = 1.6;
        camFocusCooldown = 1.6;
        divineBeamTimer = 1.25;
        divineBeamMesh.visible = true;
        divineBeamOuterMesh.visible = true;
        shakePower = 0.9;
        zoomPulse = 1.2;
        for (const e of enemyRecords.values()) {
          e.motion.mode = 'HIT';
          e.motion.timer = 0;
          e.motion.duration = 0.52;
          e.motion.hitFlash = 1.0;
          spawnSparks(e.motion.curX, 1.4, e.motion.curZ, 0xfde047, 28);
          spawnShockwave(e.motion.curX, 0.15, e.motion.curZ, 0xf43f5e, 5.8);
        }
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const handlePointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(actorsGroup.children, true);
      for (const hit of hits) {
        const petId = hit.object.userData?.selectPetId as string | undefined;
        if (petId && propsRef.current.onSelectPet) {
          propsRef.current.onSelectPet(petId);
          return;
        }
        const enemyId = hit.object.userData?.selectEnemyId as string | undefined;
        if (enemyId && propsRef.current.onSelectEnemy) {
          propsRef.current.onSelectEnemy(enemyId);
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    const handleContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, Math.floor(entry.contentRect.width));
      const h = Math.max(1, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (composer && bloomPass) {
        composer.setSize(w, h);
        bloomPass.resolution.set(w, h);
      }
    });
    ro.observe(container);

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const afterDraw = (cb: FrameRequestCallback) => {
      if (isSoftwareGl) {
        const wgl = renderer.getContext();
        if (wgl instanceof WebGL2RenderingContext) {
          const sync = wgl.fenceSync(wgl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          if (sync) {
            const poll = () => {
              if (disposed) {
                wgl.deleteSync(sync);
                return;
              }
              const status = wgl.clientWaitSync(sync, 0, 0);
              if (status === wgl.TIMEOUT_EXPIRED) {
                rafId = window.requestAnimationFrame(poll);
                return;
              }
              wgl.deleteSync(sync);
              rafId = window.requestAnimationFrame(cb);
            };
            rafId = window.requestAnimationFrame(poll);
            return;
          }
        }
      }
      rafId = window.requestAnimationFrame(cb);
    };

    const advanceSlot = (slot: ActorMotionSlot, dt: number, isPetSide: boolean) => {
      if (slot.hitFlash > 0) {
        slot.hitFlash = Math.max(0, slot.hitFlash - dt * 3.8);
      }

      if (slot.mode === 'DEAD' || slot.mode === 'IDLE') {
        slot.curX += (slot.homeX - slot.curX) * Math.min(1, dt * 10);
        slot.curZ += (slot.homeZ - slot.curZ) * Math.min(1, dt * 10);
        return 0;
      }

      if (slot.delay > 0) {
        slot.delay -= dt;
        return 0;
      }

      slot.timer += dt;
      const p = Math.min(1, slot.timer / Math.max(0.01, slot.duration));

      if (slot.mode === 'DASH') {
        const ease = 1 - Math.pow(1 - p, 2);
        slot.curX = slot.homeX + (slot.strikeX - slot.homeX) * ease;
        slot.curZ = slot.homeZ + (slot.strikeZ - slot.homeZ) * ease;
        if (p >= 1) {
          slot.mode = 'STRIKE';
          slot.timer = 0;
          slot.duration = 0.18;
          slot.impactFired = false;
        }
      } else if (slot.mode === 'STRIKE') {
        if (!slot.impactFired && p >= 0.4) {
          slot.impactFired = true;
          if (isPetSide) {
            const impactHex =
              slot.onImpactKind === 'special'
                ? 0xc084fc
                : slot.onImpactKind === 'crit'
                ? 0xfde047
                : 0xfb923c;
            const ringScale =
              slot.onImpactKind === 'special' ? 4.4 : slot.onImpactKind === 'crit' ? 3.5 : 2.4;
            spawnSparks(
              slot.strikeX + 0.7,
              1.15,
              slot.strikeZ,
              impactHex,
              slot.onImpactKind === 'normal' ? 10 : 18
            );
            spawnShockwave(slot.strikeX + 0.7, 0.1, slot.strikeZ, impactHex, ringScale);
            shakePower = Math.max(shakePower, slot.onImpactKind === 'normal' ? 0.15 : 0.35);

            for (const er of enemyRecords.values()) {
              if (er.motion.mode === 'IDLE' || er.motion.mode === 'HIT') {
                er.motion.mode = 'HIT';
                er.motion.timer = 0;
                er.motion.duration = 0.24;
                er.motion.hitFlash = 1.0;
              }
            }
          } else {
            const isUlt = slot.onImpactKind === 'boss_ult';
            const impactHex = propsRef.current.shieldActive
              ? 0x38bdf8
              : isUlt
              ? 0xf43f5e
              : 0xf97316;
            spawnSparks(slot.strikeX - 0.65, 0.95, slot.strikeZ, impactHex, isUlt ? 22 : 12);
            spawnShockwave(
              slot.strikeX - 0.65,
              0.1,
              slot.strikeZ,
              impactHex,
              isUlt ? 4.8 : 2.6
            );
            shakePower = Math.max(shakePower, isUlt ? 0.45 : 0.2);

            for (const pr of petRecords.values()) {
              if (pr.hp > 0 && (isUlt || Math.abs(pr.motion.homeZ - slot.strikeZ) < 1.25)) {
                pr.motion.mode = 'HIT';
                pr.motion.timer = 0;
                pr.motion.duration = 0.24;
                pr.motion.hitFlash = 1.0;
              }
            }
          }
        }
        if (p >= 1) {
          slot.mode = 'RETREAT';
          slot.timer = 0;
          slot.duration = 0.2;
        }
      } else if (slot.mode === 'RETREAT') {
        const ease = p * p * (3 - 2 * p);
        slot.curX = slot.strikeX + (slot.homeX - slot.strikeX) * ease;
        slot.curZ = slot.strikeZ + (slot.homeZ - slot.strikeZ) * ease;
        if (p >= 1) {
          slot.mode = 'IDLE';
          slot.curX = slot.homeX;
          slot.curZ = slot.homeZ;
        }
      } else if (slot.mode === 'HIT') {
        const recoilDir = isPetSide ? -1 : 1;
        slot.curX = slot.homeX + recoilDir * Math.sin(p * Math.PI) * 0.42;
        slot.curZ = slot.homeZ;
        if (p >= 1) {
          slot.mode = 'IDLE';
          slot.curX = slot.homeX;
          slot.curZ = slot.homeZ;
        }
      }

      return p;
    };

    const animate = (now: number) => {
      if (disposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = now * 0.001;

      syncEntities();

      if (pendingActionRef.current) {
        const ev = pendingActionRef.current;
        pendingActionRef.current = null;
        consumeBattleAction(ev);
      }

      // Arena idle motion
      updateMagicDustSystem(dustSystem, elapsed);
      if (arenaRefs) {
        arenaRefs.magicCircle.rotation.z = elapsed * 0.16;
        if (arenaRefs.lavaMesh) {
          const mat = arenaRefs.lavaMesh.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 1.05 + Math.sin(elapsed * 2.5) * 0.25;
        }
        for (let i = 0; i < arenaRefs.floatingCrystals.length; i++) {
          const c = arenaRefs.floatingCrystals[i];
          c.rotation.y = elapsed * 0.9 + i;
          c.position.y += Math.sin(elapsed * 2.2 + i) * 0.003;
        }
      }

      // Commander Dash & Slash Motion + Rig Articulation
      if (commanderRig) {
        let isRunning = false;
        if (cmdMotion.mode === 'DASH') {
          isRunning = true;
          cmdMotion.timer += dt;
          const p = Math.min(1, cmdMotion.timer / cmdMotion.duration);
          const ease = 1 - Math.pow(1 - p, 2);
          cmdMotion.curX = cmdMotion.homeX + (cmdMotion.targetX - cmdMotion.homeX) * ease;
          if (p >= 1) {
            cmdMotion.mode = 'SLASH';
            cmdMotion.timer = 0;
            cmdMotion.duration = cmdMotion.isSwordWave ? 0.28 : 0.16;
          }
        } else if (cmdMotion.mode === 'SLASH') {
          cmdMotion.timer += dt;
          if (cmdMotion.timer >= cmdMotion.duration) {
            cmdMotion.mode = 'RETREAT';
            cmdMotion.timer = 0;
            cmdMotion.duration = 0.26;
          }
        } else if (cmdMotion.mode === 'RETREAT') {
          isRunning = true;
          cmdMotion.timer += dt;
          const p = Math.min(1, cmdMotion.timer / cmdMotion.duration);
          const ease = p * p * (3 - 2 * p);
          cmdMotion.curX = cmdMotion.targetX + (cmdMotion.homeX - cmdMotion.targetX) * ease;
          if (p >= 1) {
            cmdMotion.mode = 'IDLE';
            cmdMotion.curX = cmdMotion.homeX;
          }
        } else {
          cmdMotion.curX = cmdMotion.homeX;
        }

        commanderRig.root.position.x = cmdMotion.curX;
        updateHumanoidAnimation(commanderRig, elapsed, isRunning, isRunning ? 1.35 : 0);

        if (cmdMotion.swingTimer > 0) {
          cmdMotion.swingTimer = Math.max(0, cmdMotion.swingTimer - dt);
          const sp = 1 - cmdMotion.swingTimer / 0.65;
          commanderRig.rightShoulder.rotation.x = -0.15 - Math.sin(sp * Math.PI) * 1.35;
          commanderRig.rightElbow.rotation.x = -0.28 - Math.sin(sp * Math.PI) * 0.42;
        }
      }

      // Skill 1 Projectile: Golden Crescent Sword Wave Flight
      if (swordWaveTimer > 0) {
        swordWaveTimer = Math.max(0, swordWaveTimer - dt);
        const prog = 1 - swordWaveTimer / 0.62;
        swordWaveGroup.position.x = THREE.MathUtils.lerp(-0.5, 5.4, prog);
        swordWaveGroup.scale.setScalar(1.0 + prog * 0.75);
        (crescentOuter.material as THREE.MeshBasicMaterial).opacity = Math.sin((1 - prog) * Math.PI * 0.5) * 0.95;
        (crescentInner.material as THREE.MeshBasicMaterial).opacity = Math.sin((1 - prog) * Math.PI * 0.5) * 0.95;
        if (!swordWaveHitTriggered && prog >= 0.48) {
          swordWaveHitTriggered = true;
          for (const er of enemyRecords.values()) {
            if (er.hp <= 0) continue;
            er.motion.mode = 'HIT';
            er.motion.timer = 0;
            er.motion.duration = 0.34;
            er.motion.hitFlash = 1.0;
            spawnSparks(er.motion.curX, 1.35, er.motion.curZ, 0xfde047, 16);
            spawnShockwave(er.motion.curX, 0.14, er.motion.curZ, 0xf59e0b, 4.6);
          }
        }
        if (swordWaveTimer <= 0) swordWaveGroup.visible = false;
      }

      // Skill 2 Projectiles: Dragon Meteors & Lightning Bolts + Boss Curse Ring
      for (let i = 0; i < meteorPool.length; i++) {
        const m = meteorPool[i];
        if (!m.active) continue;
        m.age += dt;
        const p = Math.min(1, m.age / m.life);
        m.mesh.position.set(
          THREE.MathUtils.lerp(m.x, m.targetX, p),
          THREE.MathUtils.lerp(m.y, 0.45, p * p),
          THREE.MathUtils.lerp(m.z, m.targetZ, p)
        );
        m.ring.rotation.z += dt * 12;
        if (p >= 1) {
          m.active = false;
          m.mesh.visible = false;
          spawnSparks(m.targetX, 0.65, m.targetZ, 0xf97316, 16);
          spawnShockwave(m.targetX, 0.12, m.targetZ, 0xfde047, 4.0);
          for (const er of enemyRecords.values()) {
            if (er.hp <= 0) continue;
            er.motion.mode = 'HIT';
            er.motion.timer = 0;
            er.motion.duration = 0.32;
            er.motion.hitFlash = 1.0;
          }
        }
      }

      for (let i = 0; i < lightningPool.length; i++) {
        const lb = lightningPool[i];
        if (!lb.active) continue;
        lb.age += dt;
        const p = lb.age / lb.life;
        if (p >= 1) {
          lb.active = false;
          lb.mesh.visible = false;
        } else {
          (lb.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.96;
          lb.mesh.scale.x = 0.8 + Math.sin(elapsed * 55 + i) * 0.25;
        }
      }

      bossDefCurseRing.visible = Boolean(propsRef.current.bossDefDebuffActive);
      if (bossDefCurseRing.visible) {
        bossDefCurseRing.rotation.z = -elapsed * 1.8;
        const pScale = 1 + Math.sin(elapsed * 5) * 0.08;
        bossDefCurseRing.scale.setScalar(pScale);
      }

      // Skill 3 Persistent 3D Dome Barrier
      const isShieldOn = Boolean(propsRef.current.shieldActive);
      shieldDomeGroup.visible = isShieldOn;
      if (isShieldOn) {
        shieldWire.rotation.y = elapsed * 0.45;
        (shieldShell.material as THREE.MeshBasicMaterial).opacity =
          0.19 + Math.sin(elapsed * 4.5) * 0.06;
        (shieldBaseRim.material as THREE.MeshBasicMaterial).opacity =
          0.7 + Math.sin(elapsed * 6) * 0.22;
      }

      // Skill 4 Rising Heal Light Pillars
      for (let i = 0; i < healPillarPool.length; i++) {
        const pil = healPillarPool[i];
        if (!pil.active) continue;
        pil.age += dt;
        const p = pil.age / pil.life;
        if (p >= 1) {
          pil.active = false;
          pil.mesh.visible = false;
        } else {
          pil.mesh.rotation.y += dt * 3.2;
          const fade = Math.sin(p * Math.PI);
          (pil.mesh.material as THREE.MeshBasicMaterial).opacity = fade * 0.72;
          pil.mesh.scale.set(1 + p * 0.35, 1, 1 + p * 0.35);
        }
      }

      // Update Player Pets Motion & Articulation
      for (const rec of petRecords.values()) {
        const prog = advanceSlot(rec.motion, dt, true);
        rec.rig3d.root.position.set(rec.motion.curX, 0, rec.motion.curZ);
        updateFantasyPetAnimation(
          rec.rig3d,
          elapsed,
          rec.seedOffset,
          rec.motion.mode,
          prog,
          rec.motion.hitFlash
        );
        rec.hpSprite.position.set(
          rec.motion.curX,
          1.72 * rec.rig3d.baseScale + 0.28,
          rec.motion.curZ
        );
      }

      // Update Bosses / Tower Wave Enemies Motion & Articulation
      for (const rec of enemyRecords.values()) {
        const prog = advanceSlot(rec.motion, dt, false);
        rec.rig3d.root.position.set(rec.motion.curX, 0, rec.motion.curZ);
        updateDungeonBossAnimation(
          rec.rig3d,
          elapsed,
          rec.seedOffset,
          rec.motion.mode,
          prog,
          rec.motion.hitFlash
        );
        rec.hpSprite.position.set(
          rec.motion.curX,
          (rec.isBoss ? 2.8 : 2.1) * rec.rig3d.bossScale * 0.72 + rec.rig3d.hoverHeight,
          rec.motion.curZ
        );
      }

      // Update Pooled 3D Spark Particles
      for (let i = 0; i < sparkPool.length; i++) {
        const s = sparkPool[i];
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.life) {
          s.active = false;
          s.mesh.visible = false;
          continue;
        }
        s.vy -= s.gravity * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y = Math.max(0.05, s.mesh.position.y + s.vy * dt);
        s.mesh.position.z += s.vz * dt;
        s.mesh.rotation.x += dt * 9;
        s.mesh.rotation.y += dt * 7;
        const sc = Math.max(0.05, 1 - s.age / s.life);
        s.mesh.scale.setScalar(sc);
      }

      // Update Pooled 3D Shockwave Rings
      for (let i = 0; i < shockwavePool.length; i++) {
        const w = shockwavePool[i];
        if (!w.active) continue;
        w.age += dt;
        if (w.age >= w.life) {
          w.active = false;
          w.mesh.visible = false;
          continue;
        }
        const t = w.age / w.life;
        w.mesh.scale.setScalar(0.35 + t * w.maxScale);
        (w.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.92;
      }

      // Update Pooled 3D Mid-Air Floating Damage Number Sprites
      for (let i = 0; i < popupPool.length; i++) {
        const slot = popupPool[i];
        if (!slot.active) continue;
        slot.age += dt;
        const p = slot.age / slot.life;
        if (p >= 1) {
          slot.active = false;
          slot.sprite.visible = false;
          continue;
        }
        slot.sprite.position.x += slot.vx * dt;
        slot.sprite.position.y = slot.startY + (1 - Math.pow(1 - p, 2)) * 1.45;
        const punch = p < 0.14 ? 0.65 + (p / 0.14) * 0.55 : Math.max(0.95, 1.2 - (p - 0.14) * 0.25);
        slot.sprite.scale.set(slot.baseScale * punch, slot.baseScale * 0.31 * punch, 1);
        slot.sprite.material.opacity = p > 0.68 ? Math.max(0, 1 - (p - 0.68) / 0.32) : 1;
      }

      // Divine Secret Rescue Beam Fade
      if (divineBeamTimer > 0) {
        divineBeamTimer = Math.max(0, divineBeamTimer - dt);
        const pulse = 0.85 + Math.sin(elapsed * 45) * 0.28;
        divineBeamMesh.scale.set(pulse, 1, pulse);
        divineBeamOuterMesh.scale.set(pulse * 1.22, 1, pulse * 1.22);
        const op = Math.min(1, divineBeamTimer * 1.4);
        (divineBeamMesh.material as THREE.MeshBasicMaterial).opacity = op;
        (divineBeamOuterMesh.material as THREE.MeshBasicMaterial).opacity = op * 0.58;
        if (divineBeamTimer <= 0) {
          divineBeamMesh.visible = false;
          divineBeamOuterMesh.visible = false;
        }
      }

      // Dynamic Cinematic Action Camera (`THREE.MathUtils.damp` tracking clash + zoom + shake)
      if (shakePower > 0) shakePower = Math.max(0, shakePower - dt * 1.9);
      if (zoomPulse > 0) zoomPulse = Math.max(0, zoomPulse - dt * 1.45);
      if (camFocusCooldown > 0) {
        camFocusCooldown = Math.max(0, camFocusCooldown - dt);
        if (camFocusCooldown === 0) camFocusTargetX = 0;
      }

      camFocusCurrentX = THREE.MathUtils.damp(camFocusCurrentX, camFocusTargetX, 4.5, dt);
      camZoomCurrent = THREE.MathUtils.damp(camZoomCurrent, zoomPulse, 6.0, dt);

      const shakeX = shakePower > 0 ? Math.sin(elapsed * 58) * shakePower : 0;
      const shakeY = shakePower > 0 ? Math.cos(elapsed * 64) * shakePower * 0.65 : 0;
      const idleDriftX = Math.sin(elapsed * 0.45) * 0.42;
      const idleDriftY = Math.cos(elapsed * 0.38) * 0.14;

      camera.position.set(
        baseCamPos.x + camFocusCurrentX * 0.72 + idleDriftX + shakeX,
        baseCamPos.y + idleDriftY - camZoomCurrent * 0.42 + shakeY,
        baseCamPos.z - camZoomCurrent * 1.65
      );
      camera.lookAt(
        baseLookAt.x + camFocusCurrentX * 0.58 + shakeX * 0.25,
        baseLookAt.y + shakeY * 0.2,
        baseLookAt.z
      );

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
      afterDraw(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      if (composer) {
        composer.dispose();
      }
      disposeObjectSubtree(scene);
      envRT.dispose();
      pmrem.dispose();
      shadowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="relative h-[440px] sm:h-[540px] lg:h-[620px] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#120b1c]"
      aria-label="3D Real-Time Action Battle Stage"
    />
  );
};
