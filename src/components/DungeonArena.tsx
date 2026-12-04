import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anvil,
  Building2,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Crown,
  Flame,
  Gift,
  Heart,
  Lock,
  PackagePlus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ANIMAL_SPECIES,
  BOSS_MAX_COIN_CAP,
  BossDef,
  BossDifficulty,
  CharacterAuraId,
  CharacterConfig,
  CosmicTitleId,
  DAILY_DUNGEON_MAX_ENTRIES,
  DUNGEON_BOSSES,
  DUNGEON_TIERS,
  DUNGEON_TIER_ORDER,
  DailyDungeonTrackerData,
  DungeonBattleHistoryRecord,
  DungeonTier,
  EQUIPMENT_DUNGEON_BOSSES,
  EQUIPMENT_ITEMS,
  EXTREME_ABYSS_BOSSES,
  EquippedGearState,
  GEAR_RARITY_META,
  GearSlot,
  MATERIALS,
  MATERIAL_ORDER,
  MaterialId,
  OffspringAnimal,
  OwnedGearItem,
  PASSIVE_SKILLS,
  PassiveSkillId,
  RARITY_META,
  TOWER_BOSS_SPECIAL_SKILLS,
  TOWER_MAX_FLOORS,
  TowerBossSpecialSkillId,
  TowerEnemyTemplate,
  TowerFloorConfig,
  TowerProgressData,
  computeDungeonDamage,
  formatCompactNumber,
  getDungeonClearKey,
  getGearEffectiveStats,
  getScaledBoss,
  getTowerFloorConfig,
  normalizeRarity,
  rollCappedBossCoins,
} from '../types/game';
import { AnimalSprite, BossSprite, GearSprite, TowerMonsterSprite } from './AnimalArtwork';
import { BattleVfxBurst, BattleVfxCanvas, BattleVfxKind } from './BattleVfxCanvas';
import { CharacterWithCosmetics } from './CharacterAuraOverlay';
import { EquipmentGearPanel } from './EquipmentGearPanel';
import { MahathepBankSprite } from './MahathepBankArtwork';

export interface BossLootDrops {
  actualCoins?: number;
  dragonPotions: number;
  sacredPotions: number;
  godEssence: number;
  chronoCrystals: number;
  cosmicHearts: number;
  enhanceStones: number;
  advEnhanceStones: number;
  coinMultiplier: number;
  materials: Partial<Record<MaterialId, number>>;
  gearDefIds: string[];
  towerPetBoxes?: number;
  towerFloor?: number;
  rescuedByHero?: string;
}

interface CombatUnit {
  id: string;
  name: string;
  species: OffspringAnimal['species'];
  rarity: OffspringAnimal['rarity'];
  passiveSkill?: PassiveSkillId;
  hp: number;
  maxHp: number;
  atk: number;
  dispelledAtk?: number;
  def: number;
  stunTurns?: number;
  isFrozen?: boolean;
  defBreakTurns?: number;
  defDebuffPct?: number;
  atkDebuffTurns?: number;
  atkDebuffPct?: number;
  corrodeTurns?: number;
  dispelledTurns?: number;
}

interface FloatingDmgEntry {
  id: string;
  target: 'boss' | 'team';
  kind: 'normal' | 'crit' | 'poison' | 'heal' | 'rainbow_crit';
  text: string;
  subLabel?: string;
  xOffsetPct: number;
  yOffsetPx: number;
}

interface SecretRescueState {
  stage: 'CUTIN' | 'BEAM';
  mode: 'BOSS' | 'TOWER';
  targetName: string;
}

interface DungeonBattleRecord {
  id: string;
  timestamp: number;
  modeLabel: string;
  targetName: string;
  outcome: 'VICTORY' | 'DEFEAT';
  note?: string;
}

type DungeonSubTab =
  | 'MAIN_DUNGEON'
  | 'EQUIPMENT_DUNGEON'
  | 'EXTREME_ABYSS'
  | 'ENDLESS_TOWER'
  | 'GEAR'
  | 'BLACKSMITH';

interface DailyDungeonTracker {
  dateKey: string;
  remaining: Record<string, number>;
}

interface TowerProgressState {
  highestClearedFloor: number;
  selectedFloor: number;
}

interface ActiveTowerEnemy extends TowerEnemyTemplate {
  hp: number;
}

const DAILY_LIMIT_STORAGE_KEY = 'happy_meadow_dungeon_daily_v2';
const LEGACY_DAILY_LIMIT_STORAGE_KEY = 'happy_meadow_dungeon_daily_v1';
const SELECTED_TIER_STORAGE_KEY = 'happy_meadow_dungeon_tier_v1';
const TOWER_PROGRESS_STORAGE_KEY = 'happy_meadow_tower_progress_v1';
const BATTLE_HISTORY_STORAGE_KEY = 'happy_meadow_dungeon_history_v1';

function loadBattleHistory(): DungeonBattleRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(BATTLE_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DungeonBattleRecord[]).slice(0, 20) : [];
  } catch {
    return [];
  }
}

function loadTowerProgress(): TowerProgressState {
  if (typeof window === 'undefined') {
    return { highestClearedFloor: 0, selectedFloor: 1 };
  }
  try {
    const raw = window.localStorage.getItem(TOWER_PROGRESS_STORAGE_KEY);
    if (!raw) return { highestClearedFloor: 0, selectedFloor: 1 };
    const parsed = JSON.parse(raw) as Partial<TowerProgressState>;
    const highestClearedFloor = Math.max(
      0,
      Math.min(TOWER_MAX_FLOORS, Math.floor(Number(parsed.highestClearedFloor ?? 0) || 0))
    );
    const maxAllowed = Math.min(TOWER_MAX_FLOORS, highestClearedFloor + 1);
    const selectedFloor = Math.max(
      1,
      Math.min(maxAllowed, Math.floor(Number(parsed.selectedFloor ?? maxAllowed) || maxAllowed))
    );
    return { highestClearedFloor, selectedFloor };
  } catch {
    return { highestClearedFloor: 0, selectedFloor: 1 };
  }
}

function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildFreshDailyTracker(dateKey: string = getLocalDateKey()): DailyDungeonTracker {
  const remaining: Record<string, number> = {};
  EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
    DUNGEON_TIER_ORDER.forEach((tier) => {
      remaining[getDungeonClearKey(b.id, tier)] = DAILY_DUNGEON_MAX_ENTRIES;
    });
  });
  return { dateKey, remaining };
}

function loadDailyTracker(): DailyDungeonTracker {
  const today = getLocalDateKey();
  if (typeof window === 'undefined') return buildFreshDailyTracker(today);
  try {
    const rawV2 = window.localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<DailyDungeonTracker>;
      if (parsed && parsed.dateKey === today && parsed.remaining) {
        const remaining: Record<string, number> = {};
        EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
          DUNGEON_TIER_ORDER.forEach((tier) => {
            const key = getDungeonClearKey(b.id, tier);
            const val = parsed.remaining?.[key];
            remaining[key] =
              typeof val === 'number' && Number.isFinite(val)
                ? Math.max(0, Math.min(DAILY_DUNGEON_MAX_ENTRIES, Math.floor(val)))
                : DAILY_DUNGEON_MAX_ENTRIES;
          });
        });
        return { dateKey: today, remaining };
      }
    }

    // Migrate today's v1 quota into :low tier if present
    const rawV1 = window.localStorage.getItem(LEGACY_DAILY_LIMIT_STORAGE_KEY);
    const fresh = buildFreshDailyTracker(today);
    if (rawV1) {
      const parsedV1 = JSON.parse(rawV1) as Partial<DailyDungeonTracker>;
      if (parsedV1 && parsedV1.dateKey === today && parsedV1.remaining) {
        EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
          const val = parsedV1.remaining?.[b.id];
          if (typeof val === 'number' && Number.isFinite(val)) {
            fresh.remaining[getDungeonClearKey(b.id, 'low')] = Math.max(
              0,
              Math.min(DAILY_DUNGEON_MAX_ENTRIES, Math.floor(val))
            );
          }
        });
      }
    }
    return fresh;
  } catch {
    return buildFreshDailyTracker(today);
  }
}

function loadSavedTier(): DungeonTier {
  if (typeof window === 'undefined') return 'low';
  try {
    const raw = window.localStorage.getItem(SELECTED_TIER_STORAGE_KEY);
    if (
      raw === 'low' ||
      raw === 'mid' ||
      raw === 'high' ||
      raw === 'nightmare' ||
      raw === 'abyssal' ||
      raw === 'ragnarok' ||
      raw === 'transcendence'
    ) {
      return raw;
    }
    if (raw === 'destroyer') return 'nightmare';
    if (raw === 'primordial') return 'abyssal';
    if (raw === 'void_monarch') return 'ragnarok';
    if (raw === 'cosmic_creator') return 'transcendence';
  } catch {
    // Ignore storage read error
  }
  return 'low';
}

interface DungeonArenaProps {
  character: CharacterConfig;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  bossClears: Record<string, number>;
  gearInventory: OwnedGearItem[];
  equippedGear: EquippedGearState;
  coins?: number;
  enhanceStones?: number;
  advEnhanceStones?: number;
  towerPetBoxes?: number;
  petStatMultiplier?: number;
  cosmeticPetAtkMultiplier?: number;
  cosmeticPetHpMultiplier?: number;
  cosmeticArmorPiercePct?: number;
  cosmeticTurnRegenPct?: number;
  equippedAura?: CharacterAuraId | null;
  equippedTitle?: CosmicTitleId | null;
  onEquipGear: (uid: string) => void;
  onUnequipGear: (slot: GearSlot) => void;
  onEnhanceGear?: (
    uid: string,
    useDuplicate: boolean
  ) => {
    success: boolean;
    outcome?: 'success' | 'keep' | 'downgrade' | 'destroy';
    newLevel: number;
    messageTh: string;
  } | void;
  onOpenTowerPetBox?: (highestFloorCleared: number) => OffspringAnimal | null;
  onGoToShop?: () => void;
  onTogglePartyMember: (id: string) => void;
  onGoToRanch: () => void;
  onBattleVictory: (boss: BossDef, participantIds: string[], drops: BossLootDrops) => void;
  onPlayHit: () => void;
  onPlayCritHit?: () => void;
  onPlayBossUlt?: () => void;
  onPlayHeal: () => void;
  onPlayVictory: () => void;
  onPlayFail: () => void;
  onPlayDivineRescueIntro?: () => void;
  onPlayDivineBeam?: () => void;
  savedTowerProgress?: TowerProgressData;
  onTowerProgressChange?: (next: TowerProgressData) => void;
  savedDailyTracker?: DailyDungeonTrackerData;
  onDailyTrackerChange?: (next: DailyDungeonTrackerData) => void;
  savedBattleHistory?: DungeonBattleHistoryRecord[];
  onBattleHistoryChange?: (next: DungeonBattleHistoryRecord[]) => void;
  adminCommand?: { nonce: number; type: 'RESET_DAILY' | 'WARP_TOWER_100' } | null;
}

const STANDARD_TIERS: DungeonTier[] = ['low', 'mid', 'high'];
const ENDGAME_TIERS: DungeonTier[] = [
  'nightmare',
  'abyssal',
  'ragnarok',
  'transcendence',
];

const TIER_UI_STYLES: Record<
  DungeonTier,
  {
    activeBtnClass: string;
    inactiveBtnClass: string;
    badgeClass: string;
    bannerClass: string;
  }
> = {
  low: {
    activeBtnClass:
      'border-emerald-600 bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-300/60',
    inactiveBtnClass:
      'border-[#DFCBB0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F3E7D4]',
    badgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    bannerClass: 'border-emerald-200 bg-emerald-50/80 text-emerald-950',
  },
  mid: {
    activeBtnClass:
      'border-amber-600 bg-amber-500 text-amber-950 shadow-sm ring-2 ring-amber-300/70',
    inactiveBtnClass:
      'border-[#DFCBB0] bg-[#FAF4EA] text-[#4A3525] hover:bg-amber-50',
    badgeClass: 'bg-amber-100 text-amber-950 border border-amber-400',
    bannerClass: 'border-amber-300 bg-amber-50 text-amber-950',
  },
  high: {
    activeBtnClass:
      'border-rose-700 bg-gradient-to-r from-rose-700 via-red-600 to-amber-600 text-white shadow-sm ring-2 ring-rose-300/70',
    inactiveBtnClass:
      'border-[#DFCBB0] bg-[#FAF4EA] text-[#4A3525] hover:bg-rose-50',
    badgeClass: 'bg-rose-600 text-white border border-rose-700',
    bannerClass: 'border-rose-300 bg-rose-50 text-rose-950',
  },
  nightmare: {
    activeBtnClass:
      'border-red-500 bg-gradient-to-r from-red-700 via-orange-600 to-amber-600 text-white shadow-md ring-2 ring-red-400/75',
    inactiveBtnClass:
      'border-red-300 bg-gradient-to-br from-red-50 via-orange-50 to-amber-50 text-red-950 hover:brightness-98',
    badgeClass: 'bg-gradient-to-r from-red-700 to-orange-600 text-white border border-red-400',
    bannerClass:
      'border-red-400 bg-gradient-to-r from-[#450A0A] via-[#7C2D12] to-[#451A03] text-amber-100',
  },
  abyssal: {
    activeBtnClass:
      'border-fuchsia-500 bg-gradient-to-r from-[#3B0764] via-[#7F1D1D] to-[#9D174D] text-white shadow-md ring-2 ring-fuchsia-400/70',
    inactiveBtnClass:
      'border-fuchsia-300 bg-gradient-to-br from-rose-50 via-purple-50 to-amber-50 text-[#3B0764] hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#581C87] via-[#9F1239] to-[#B45309] text-white border border-fuchsia-400',
    bannerClass:
      'border-fuchsia-400 bg-gradient-to-r from-[#2E1065] via-[#4C0519] to-[#450A0A] text-amber-100',
  },
  ragnarok: {
    activeBtnClass:
      'border-violet-400 bg-gradient-to-r from-[#1E1B4B] via-[#581C87] to-[#312E81] text-white shadow-md ring-2 ring-violet-400/80',
    inactiveBtnClass:
      'border-violet-300 bg-gradient-to-br from-indigo-50 via-purple-50 to-slate-100 text-indigo-950 hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#312E81] via-[#6D28D9] to-[#4C1D95] text-white border border-violet-300',
    bannerClass:
      'border-violet-400 bg-gradient-to-r from-[#0F172A] via-[#3B0764] to-[#1E1B4B] text-violet-100',
  },
  transcendence: {
    activeBtnClass:
      'border-amber-300 bg-gradient-to-r from-[#4C1D95] via-[#BE185D] to-[#D97706] text-white shadow-lg ring-2 ring-amber-300/90',
    inactiveBtnClass:
      'border-amber-300 bg-gradient-to-br from-amber-50 via-fuchsia-50 to-indigo-50 text-[#3B0764] hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#6D28D9] via-[#DB2777] to-[#F59E0B] text-white border border-amber-300',
    bannerClass:
      'border-amber-300 bg-gradient-to-r from-[#1E1B4B] via-[#701A75] to-[#78350F] text-amber-100',
  },
  destroyer: {
    activeBtnClass:
      'border-red-500 bg-gradient-to-r from-red-700 via-orange-600 to-amber-600 text-white shadow-md ring-2 ring-red-400/75',
    inactiveBtnClass:
      'border-red-300 bg-gradient-to-br from-red-50 via-orange-50 to-amber-50 text-red-950 hover:brightness-98',
    badgeClass: 'bg-gradient-to-r from-red-700 to-orange-600 text-white border border-red-400',
    bannerClass:
      'border-red-400 bg-gradient-to-r from-[#450A0A] via-[#7C2D12] to-[#451A03] text-amber-100',
  },
  primordial: {
    activeBtnClass:
      'border-rose-400 bg-gradient-to-r from-[#4C0519] via-[#9F1239] to-[#7F1D1D] text-white shadow-md ring-2 ring-rose-400/80',
    inactiveBtnClass:
      'border-rose-300 bg-gradient-to-br from-rose-50 via-pink-50 to-red-50 text-rose-950 hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#881337] to-[#DC2626] text-amber-100 border border-rose-400',
    bannerClass:
      'border-rose-400 bg-gradient-to-r from-[#3B0719] via-[#6B0F2B] to-[#450A0A] text-rose-100',
  },
  void_monarch: {
    activeBtnClass:
      'border-violet-400 bg-gradient-to-r from-[#1E1B4B] via-[#581C87] to-[#312E81] text-white shadow-md ring-2 ring-violet-400/80',
    inactiveBtnClass:
      'border-violet-300 bg-gradient-to-br from-indigo-50 via-purple-50 to-slate-100 text-indigo-950 hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#312E81] via-[#6D28D9] to-[#4C1D95] text-white border border-violet-300',
    bannerClass:
      'border-violet-400 bg-gradient-to-r from-[#0F172A] via-[#3B0764] to-[#1E1B4B] text-violet-100',
  },
  cosmic_creator: {
    activeBtnClass:
      'border-amber-300 bg-gradient-to-r from-[#4C1D95] via-[#BE185D] to-[#D97706] text-white shadow-lg ring-2 ring-amber-300/90',
    inactiveBtnClass:
      'border-amber-300 bg-gradient-to-br from-amber-50 via-fuchsia-50 to-indigo-50 text-[#3B0764] hover:brightness-98',
    badgeClass:
      'bg-gradient-to-r from-[#6D28D9] via-[#DB2777] to-[#F59E0B] text-white border border-amber-300',
    bannerClass:
      'border-amber-300 bg-gradient-to-r from-[#1E1B4B] via-[#701A75] to-[#78350F] text-amber-100',
  },
};

const DIFFICULTY_STYLES: Record<
  BossDifficulty,
  { badgeClass: string; cardAccent: string; labelTh: string }
> = {
  Easy: {
    badgeClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
    cardAccent: 'border-emerald-300',
    labelTh: 'ง่าย · Easy',
  },
  Normal: {
    badgeClass: 'bg-sky-100 text-sky-900 border border-sky-300',
    cardAccent: 'border-sky-300',
    labelTh: 'ปานกลาง · Normal',
  },
  Hard: {
    badgeClass: 'bg-amber-100 text-amber-950 border border-amber-300',
    cardAccent: 'border-amber-300',
    labelTh: 'ยากมาก · Hard',
  },
  Hell: {
    badgeClass: 'bg-rose-600 text-white border border-rose-700',
    cardAccent: 'border-rose-300',
    labelTh: 'นรกแตก · Hell',
  },
  Impossible: {
    badgeClass: 'bg-gradient-to-r from-rose-700 via-purple-700 to-amber-600 text-white border border-amber-400',
    cardAccent: 'border-rose-400',
    labelTh: 'Impossible - แทบสู้ไม่ได้',
  },
  Nightmare: {
    badgeClass: 'bg-gradient-to-r from-red-700 to-orange-600 text-white border border-red-400',
    cardAccent: 'border-red-400',
    labelTh: 'ฝันร้าย · Nightmare',
  },
  Abyssal: {
    badgeClass:
      'bg-gradient-to-r from-[#4C0519] via-[#7E22CE] to-[#BE123C] text-amber-200 border border-fuchsia-400 shadow-xs',
    cardAccent: 'border-fuchsia-400',
    labelTh: 'ขุมนรกอเวจี · Abyssal',
  },
  Ragnarok: {
    badgeClass: 'bg-gradient-to-r from-indigo-900 to-purple-700 text-white border border-violet-300',
    cardAccent: 'border-violet-400',
    labelTh: 'จุดจบแห่งทวยเทพ · Ragnarok',
  },
  Transcendence: {
    badgeClass:
      'bg-gradient-to-r from-purple-700 via-rose-600 to-amber-500 text-white border border-amber-300 shadow-xs',
    cardAccent: 'border-amber-400',
    labelTh: 'ไร้เทียมทาน · Transcendence',
  },
  Destroyer: {
    badgeClass: 'bg-gradient-to-r from-red-700 to-orange-600 text-white border border-red-400',
    cardAccent: 'border-red-400',
    labelTh: 'ฝันร้าย · Nightmare',
  },
  Primordial: {
    badgeClass: 'bg-gradient-to-r from-rose-800 to-red-600 text-amber-100 border border-rose-400',
    cardAccent: 'border-rose-400',
    labelTh: 'ขุมนรกอเวจี · Abyssal',
  },
  VoidMonarch: {
    badgeClass: 'bg-gradient-to-r from-indigo-900 to-purple-700 text-white border border-violet-300',
    cardAccent: 'border-violet-400',
    labelTh: 'จุดจบทวยเทพ · Ragnarok',
  },
  CosmicCreator: {
    badgeClass:
      'bg-gradient-to-r from-purple-700 via-rose-600 to-amber-500 text-white border border-amber-300 shadow-xs',
    cardAccent: 'border-amber-400',
    labelTh: 'ไร้เทียมทาน · Transcendence',
  },
};

function rollBossDrops(boss: BossDef, finalParty: CombatUnit[]): BossLootDrops {
  let dragonPotions = boss.rewardDragonPotions ?? 0;
  if (boss.dragonPotionChance && Math.random() < boss.dragonPotionChance) {
    dragonPotions += 1;
  }

  let sacredPotions = boss.rewardSacredPotions ?? 0;
  if (boss.sacredPotionChance && Math.random() < boss.sacredPotionChance) {
    sacredPotions += 1;
  }

  let godEssence = boss.rewardGodEssence ?? 0;
  if (boss.godEssenceChance && Math.random() < boss.godEssenceChance) {
    godEssence += 1;
  }

  let chronoCrystals = boss.rewardChronoCrystals ?? 0;
  if (boss.chronoCrystalChance && Math.random() < boss.chronoCrystalChance) {
    chronoCrystals += 1;
  }

  let cosmicHearts = boss.rewardCosmicHearts ?? 0;
  if (boss.cosmicHeartChance && Math.random() < boss.cosmicHeartChance) {
    cosmicHearts += 1;
  }

  let enhanceStones = boss.rewardEnhanceStones ?? 0;
  if (boss.enhanceStoneChance && Math.random() < boss.enhanceStoneChance) {
    enhanceStones += 1;
  }

  let advEnhanceStones = boss.rewardAdvEnhanceStones ?? 0;
  if (boss.advEnhanceStoneChance && Math.random() < boss.advEnhanceStoneChance) {
    advEnhanceStones += 1;
  }

  const hasGodSSSCoinBoost = finalParty.some(
    (u) =>
      normalizeRarity(u.rarity) === 'godSSS' ||
      u.passiveSkill === 'godsss_omni_double'
  );

  const materials: Partial<Record<MaterialId, number>> = {
    ...(boss.rewardMaterials ?? {}),
  };

  const gearDefIds: string[] = [];
  const shouldDropGear =
    Boolean(boss.isEquipmentDungeon) ||
    (boss.mythicGearChance != null && Math.random() < boss.mythicGearChance);

  if (shouldDropGear) {
    if (boss.dropWeaponId && EQUIPMENT_ITEMS[boss.dropWeaponId]) {
      gearDefIds.push(boss.dropWeaponId);
    }
    if (boss.dropArmorId && EQUIPMENT_ITEMS[boss.dropArmorId]) {
      gearDefIds.push(boss.dropArmorId);
    }
  }

  const coinMult = hasGodSSSCoinBoost ? 2 : 1;
  const actualCoins = rollCappedBossCoins(
    boss.rewardCoinsMin ?? Math.round(boss.rewardCoins * 0.75),
    boss.rewardCoinsMax ?? boss.rewardCoins,
    coinMult
  );

  return {
    actualCoins,
    dragonPotions,
    sacredPotions,
    godEssence,
    chronoCrystals,
    cosmicHearts,
    enhanceStones,
    advEnhanceStones,
    coinMultiplier: coinMult,
    materials,
    gearDefIds,
  };
}

export const DungeonArena: React.FC<DungeonArenaProps> = ({
  character,
  offspring,
  selectedPartyIds,
  bossClears,
  gearInventory,
  equippedGear,
  coins = 0,
  enhanceStones = 0,
  advEnhanceStones = 0,
  towerPetBoxes = 0,
  petStatMultiplier = 1,
  cosmeticPetAtkMultiplier = 1,
  cosmeticPetHpMultiplier = 1,
  cosmeticArmorPiercePct = 0,
  cosmeticTurnRegenPct = 0,
  equippedAura = null,
  equippedTitle = null,
  onEquipGear,
  onUnequipGear,
  onEnhanceGear,
  onOpenTowerPetBox,
  onGoToShop,
  onTogglePartyMember,
  onGoToRanch,
  onBattleVictory,
  onPlayHit,
  onPlayCritHit,
  onPlayBossUlt,
  onPlayHeal,
  onPlayVictory,
  onPlayFail,
  onPlayDivineRescueIntro,
  onPlayDivineBeam,
  savedTowerProgress,
  onTowerProgressChange,
  savedDailyTracker,
  onDailyTrackerChange,
  savedBattleHistory,
  onBattleHistoryChange,
  adminCommand = null,
}) => {
  const [subTab, setSubTab] = useState<DungeonSubTab>('MAIN_DUNGEON');
  const [selectedTier, setSelectedTier] = useState<DungeonTier>(loadSavedTier);
  const [selectedBossId, setSelectedBossId] = useState<string>(DUNGEON_BOSSES[0].id);
  const [activeBattleMode, setActiveBattleMode] = useState<'BOSS' | 'TOWER'>('BOSS');
  const [activeBattleBoss, setActiveBattleBoss] = useState<BossDef | null>(null);
  const [towerProgress, setTowerProgress] = useState<TowerProgressState>(
    () => savedTowerProgress ?? (onTowerProgressChange ? { highestClearedFloor: 0, selectedFloor: 1 } : loadTowerProgress())
  );
  const [towerBracket, setTowerBracket] = useState<number>(() => {
    const initial = savedTowerProgress ?? (onTowerProgressChange ? { highestClearedFloor: 0, selectedFloor: 1 } : loadTowerProgress());
    return Math.floor((Math.max(1, initial.selectedFloor) - 1) / 10);
  });
  const [activeTowerFloor, setActiveTowerFloor] = useState<TowerFloorConfig | null>(null);
  const [activeTowerBossSkill, setActiveTowerBossSkill] =
    useState<TowerBossSpecialSkillId | null>(null);
  const [towerEnemies, setTowerEnemies] = useState<ActiveTowerEnemy[]>([]);
  const [focusedEnemyId, setFocusedEnemyId] = useState<string | null>(null);
  const [lastHatchedBoxPet, setLastHatchedBoxPet] = useState<OffspringAnimal | null>(null);
  const [phase, setPhase] = useState<'PREP' | 'BATTLE' | 'VICTORY' | 'DEFEAT'>('PREP');
  const [bossHp, setBossHp] = useState<number>(DUNGEON_BOSSES[0].maxHp);
  const [party, setParty] = useState<CombatUnit[]>([]);
  const [tankUnitId, setTankUnitId] = useState<string | null>(null);
  const [bossTurnCount, setBossTurnCount] = useState<number>(0);
  const [energy, setEnergy] = useState<number>(0);
  const [isBossTurn, setIsBossTurn] = useState<boolean>(false);
  const [combatLog, setCombatLog] = useState<string[]>([]);
  const [bossHitPulse, setBossHitPulse] = useState<boolean>(false);
  const [teamHitPulse, setTeamHitPulse] = useState<boolean>(false);
  const [bossUltPulse, setBossUltPulse] = useState<boolean>(false);
  const [vfxBursts, setVfxBursts] = useState<BattleVfxBurst[]>([]);
  const [floatingDmgs, setFloatingDmgs] = useState<FloatingDmgEntry[]>([]);
  const [shakeIntensity, setShakeIntensity] = useState<'none' | 'light' | 'heavy'>('none');
  const [flashState, setFlashState] = useState<{
    nonce: number;
    tone: 'gold' | 'crimson' | 'purple';
  } | null>(null);
  const [secretRescueState, setSecretRescueState] = useState<SecretRescueState | null>(null);
  const [rescuedThisBattle, setRescuedThisBattle] = useState<boolean>(false);
  const [battleHistory, setBattleHistory] = useState<DungeonBattleRecord[]>(
    () => savedBattleHistory ?? (onBattleHistoryChange ? [] : loadBattleHistory())
  );
  const [lastDrops, setLastDrops] = useState<BossLootDrops>({
    dragonPotions: 0,
    sacredPotions: 0,
    godEssence: 0,
    chronoCrystals: 0,
    cosmicHearts: 0,
    enhanceStones: 0,
    advEnhanceStones: 0,
    coinMultiplier: 1,
    materials: {},
    gearDefIds: [],
    towerPetBoxes: 0,
  });
  const [dailyTracker, setDailyTracker] = useState<DailyDungeonTracker>(() => {
    const today = getLocalDateKey();
    if (savedDailyTracker && savedDailyTracker.dateKey === today) {
      return savedDailyTracker;
    }
    return onDailyTrackerChange ? buildFreshDailyTracker(today) : loadDailyTracker();
  });
  const [dailyResetNotice, setDailyResetNotice] = useState<string | null>(null);

  const onTowerProgressChangeRef = useRef(onTowerProgressChange);
  onTowerProgressChangeRef.current = onTowerProgressChange;
  const onDailyTrackerChangeRef = useRef(onDailyTrackerChange);
  onDailyTrackerChangeRef.current = onDailyTrackerChange;
  const onBattleHistoryChangeRef = useRef(onBattleHistoryChange);
  onBattleHistoryChangeRef.current = onBattleHistoryChange;

  const timerRef = useRef<number | null>(null);
  const rescueTimersRef = useRef<number[]>([]);
  const secretRescueTriggeredRef = useRef<boolean>(false);
  const vfxCounterRef = useRef(0);
  const shakeTimerRef = useRef<number | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  const clearRescueTimers = () => {
    for (const tid of rescueTimersRef.current) {
      window.clearTimeout(tid);
    }
    rescueTimersRef.current = [];
  };

  const appendBattleHistory = (entry: Omit<DungeonBattleRecord, 'id' | 'timestamp'>) => {
    const rec: DungeonBattleRecord = {
      ...entry,
      id: `bh-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      timestamp: Date.now(),
    };
    setBattleHistory((prev) => [rec, ...prev].slice(0, 20));
  };

  const triggerVfxBurst = (kind: BattleVfxKind) => {
    const id = `vfx-${++vfxCounterRef.current}-${Date.now()}`;
    const createdAt = Date.now();
    setVfxBursts((prev) => [...prev.slice(-10), { id, kind, createdAt }]);
    window.setTimeout(() => {
      setVfxBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1400);
  };

  const triggerScreenShake = (intensity: 'light' | 'heavy') => {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setShakeIntensity('none');
    window.requestAnimationFrame(() => {
      setShakeIntensity(intensity);
      shakeTimerRef.current = window.setTimeout(
        () => setShakeIntensity('none'),
        intensity === 'heavy' ? 480 : 300
      );
    });
  };

  const triggerScreenFlash = (tone: 'gold' | 'crimson' | 'purple') => {
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    const nonce = ++vfxCounterRef.current;
    setFlashState({ nonce, tone });
    flashTimerRef.current = window.setTimeout(() => {
      setFlashState((cur) => (cur?.nonce === nonce ? null : cur));
    }, 450);
  };

  const spawnFloatingDmg = (entry: Omit<FloatingDmgEntry, 'id'>) => {
    const id = `fdmg-${++vfxCounterRef.current}-${Date.now()}`;
    setFloatingDmgs((prev) => [...prev.slice(-14), { ...entry, id }]);
    window.setTimeout(() => {
      setFloatingDmgs((prev) => prev.filter((d) => d.id !== id));
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      clearRescueTimers();
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (onBattleHistoryChangeRef.current) {
      if (
        savedBattleHistory &&
        savedBattleHistory.length === battleHistory.length &&
        savedBattleHistory[0]?.id === battleHistory[0]?.id
      ) {
        return;
      }
      onBattleHistoryChangeRef.current(battleHistory);
      return;
    }
    try {
      window.localStorage.setItem(BATTLE_HISTORY_STORAGE_KEY, JSON.stringify(battleHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [battleHistory, savedBattleHistory]);

  // Persist selected tier & 100-floor tower progress into cloud game_data (or localStorage fallback)
  useEffect(() => {
    try {
      window.localStorage.setItem(SELECTED_TIER_STORAGE_KEY, selectedTier);
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedTier]);

  useEffect(() => {
    if (onTowerProgressChangeRef.current) {
      if (
        savedTowerProgress &&
        savedTowerProgress.highestClearedFloor === towerProgress.highestClearedFloor &&
        savedTowerProgress.selectedFloor === towerProgress.selectedFloor
      ) {
        return;
      }
      onTowerProgressChangeRef.current(towerProgress);
      return;
    }
    try {
      window.localStorage.setItem(TOWER_PROGRESS_STORAGE_KEY, JSON.stringify(towerProgress));
    } catch {
      // Ignore storage quota errors
    }
  }, [towerProgress, savedTowerProgress]);

  // Persist daily tracker & auto-reset when crossing midnight
  useEffect(() => {
    if (onDailyTrackerChangeRef.current) {
      if (
        savedDailyTracker &&
        savedDailyTracker.dateKey === dailyTracker.dateKey &&
        JSON.stringify(savedDailyTracker.remaining) === JSON.stringify(dailyTracker.remaining)
      ) {
        return;
      }
      onDailyTrackerChangeRef.current(dailyTracker);
      return;
    }
    try {
      window.localStorage.setItem(DAILY_LIMIT_STORAGE_KEY, JSON.stringify(dailyTracker));
    } catch {
      // Ignore storage quota errors
    }
  }, [dailyTracker, savedDailyTracker]);

  useEffect(() => {
    const checkDateRollover = () => {
      const today = getLocalDateKey();
      setDailyTracker((prev) =>
        prev.dateKey !== today ? buildFreshDailyTracker(today) : prev
      );
    };
    const interval = window.setInterval(checkDateRollover, 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!adminCommand) return;
    if (adminCommand.type === 'RESET_DAILY') {
      const fresh = buildFreshDailyTracker(getLocalDateKey());
      setDailyTracker(fresh);
      setDailyResetNotice('Admin: รีเซ็ตสิทธิ์ลงดันเจียนอาวุธ & ชุดเกราะครบทุกระดับเป็น 5/5 ครั้งแล้ว!');
      window.setTimeout(() => setDailyResetNotice(null), 3500);
    } else if (adminCommand.type === 'WARP_TOWER_100') {
      setTowerProgress({ highestClearedFloor: 100, selectedFloor: 100 });
      setTowerBracket(9);
      setSubTab('ENDLESS_TOWER');
      setPhase('PREP');
      setActiveBattleMode('BOSS');
      setActiveTowerFloor(null);
    }
  }, [adminCommand?.nonce, adminCommand?.type]);

  const allBaseBosses = useMemo(
    () => [...DUNGEON_BOSSES, ...EQUIPMENT_DUNGEON_BOSSES, ...EXTREME_ABYSS_BOSSES],
    []
  );

  const selectedBaseBoss =
    allBaseBosses.find((b) => b.id === selectedBossId) ?? DUNGEON_BOSSES[0];

  const prepScaledBoss = useMemo(
    () => getScaledBoss(selectedBaseBoss, selectedTier),
    [selectedBaseBoss, selectedTier]
  );

  const selectedBoss =
    phase === 'PREP' ? prepScaledBoss : activeBattleBoss ?? prepScaledBoss;

  const selectedBaseBossId = selectedBoss.baseBossId ?? selectedBoss.id;
  const selectedBossTier: DungeonTier = selectedBoss.tier ?? selectedTier;
  const selectedQuotaKey = getDungeonClearKey(selectedBaseBossId, selectedBossTier);

  // Calculate equipped weapon + armor team bonus (+1..+20 enhancement levels!)
  const equippedWeaponStats = useMemo(() => {
    const item = gearInventory.find((g) => g.uid === equippedGear.weaponUid);
    const def = item ? EQUIPMENT_ITEMS[item.defId] ?? null : null;
    return def ? getGearEffectiveStats(def, item?.enhanceLevel ?? 0) : null;
  }, [gearInventory, equippedGear.weaponUid]);

  const equippedArmorStats = useMemo(() => {
    const item = gearInventory.find((g) => g.uid === equippedGear.armorUid);
    const def = item ? EQUIPMENT_ITEMS[item.defId] ?? null : null;
    return def ? getGearEffectiveStats(def, item?.enhanceLevel ?? 0) : null;
  }, [gearInventory, equippedGear.armorUid]);

  const gearBonusAtk =
    (equippedWeaponStats?.bonusAtk ?? 0) + (equippedArmorStats?.bonusAtk ?? 0);
  const gearBonusDef =
    (equippedWeaponStats?.bonusDef ?? 0) + (equippedArmorStats?.bonusDef ?? 0);
  const gearBonusHp =
    (equippedWeaponStats?.bonusHp ?? 0) + (equippedArmorStats?.bonusHp ?? 0);
  const shrineBonusPct = Math.round((petStatMultiplier - 1) * 100);
  const effectivePetAtkMult =
    Math.round(petStatMultiplier * cosmeticPetAtkMultiplier * 100) / 100;
  const effectivePetHpMult =
    Math.round(petStatMultiplier * cosmeticPetHpMultiplier * 100) / 100;

  // Armor pierce capped at 35% so high-DEF Abyss bosses (up to 995 DEF) require +13..+20 weapons
  const getDefenderEffectiveDef = (
    defenderDef: number,
    passiveId: PassiveSkillId | undefined
  ): number => {
    let piercePct = Math.max(0, cosmeticArmorPiercePct);
    if (passiveId === 'godsss_omni_double') piercePct += 25;
    else if (passiveId === 'gods_thunder_pierce') piercePct += 20;
    const clampedPierce = Math.min(35, piercePct) / 100;
    return Math.max(0, Math.round(defenderDef * (1 - clampedPierce)));
  };

  const activePartySource = offspring.filter((o) => selectedPartyIds.includes(o.id));
  const hasGodFuryAura = activePartySource.some(
    (u) => (u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive) === 'god_crit_fury'
  );
  const effectivePrepAtk = activePartySource.reduce((sum, u) => {
    const passiveId = u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive;
    const buffMult = hasGodFuryAura ? 1.1 : 1;
    const baseBuffedAtk = Math.round((Math.round(u.atk * effectivePetAtkMult) + gearBonusAtk) * buffMult);
    const effBossDef = getDefenderEffectiveDef(selectedBoss.def ?? 0, passiveId);
    const hitCalc = computeDungeonDamage(
      baseBuffedAtk,
      effBossDef,
      selectedBoss.damageReductionPct ?? 0
    );
    const hitCount = passiveId === 'godsss_omni_double' ? 2 : 1;
    return sum + hitCalc.damage * hitCount;
  }, 0);

  const hasArmorBlockedUnit =
    (selectedBoss.def ?? 0) >= 200 &&
    activePartySource.some((u) => {
      const passiveId = u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive;
      const baseBuffedAtk = Math.round(u.atk * effectivePetAtkMult) + gearBonusAtk;
      const effBossDef = getDefenderEffectiveDef(selectedBoss.def ?? 0, passiveId);
      return computeDungeonDamage(baseBuffedAtk, effBossDef).usedMinimumFloor;
    });

  const remainingEntriesForSelected = selectedBoss.isEquipmentDungeon
    ? dailyTracker.remaining[selectedQuotaKey] ?? DAILY_DUNGEON_MAX_ENTRIES
    : null;

  const towerCurrentUnlockedFloor = Math.min(
    TOWER_MAX_FLOORS,
    towerProgress.highestClearedFloor + 1
  );
  const prepTowerFloor = useMemo(
    () => getTowerFloorConfig(towerProgress.selectedFloor),
    [towerProgress.selectedFloor]
  );
  const currentTowerFloor =
    activeBattleMode === 'TOWER' && activeTowerFloor ? activeTowerFloor : prepTowerFloor;

  const effectiveTowerPrepAtk = activePartySource.reduce((sum, u) => {
    const passiveId = u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive;
    const buffMult = hasGodFuryAura ? 1.1 : 1;
    const baseBuffedAtk = Math.round((Math.round(u.atk * effectivePetAtkMult) + gearBonusAtk) * buffMult);
    const effTowerDef = getDefenderEffectiveDef(prepTowerFloor.maxDef ?? 0, passiveId);
    const hitCalc = computeDungeonDamage(
      baseBuffedAtk,
      effTowerDef,
      prepTowerFloor.damageReductionPct ?? 0
    );
    const hitCount = passiveId === 'godsss_omni_double' ? 2 : 1;
    return sum + hitCalc.damage * hitCount;
  }, 0);

  const canEnterSelectedBoss =
    activePartySource.length > 0 &&
    (remainingEntriesForSelected === null || remainingEntriesForSelected > 0);

  const handleSelectTab = (tab: DungeonSubTab) => {
    setSubTab(tab);
    if (tab === 'EQUIPMENT_DUNGEON' && !selectedBaseBoss.isEquipmentDungeon) {
      setSelectedBossId(EQUIPMENT_DUNGEON_BOSSES[0].id);
    } else if (tab === 'EXTREME_ABYSS' && !selectedBaseBoss.isExtremeAbyss) {
      setSelectedBossId(EXTREME_ABYSS_BOSSES[0].id);
    } else if (
      tab === 'MAIN_DUNGEON' &&
      (selectedBaseBoss.isEquipmentDungeon || selectedBaseBoss.isExtremeAbyss)
    ) {
      setSelectedBossId(DUNGEON_BOSSES[0].id);
    }
  };

  const handleOpenPetBoxClick = () => {
    if (!onOpenTowerPetBox || towerPetBoxes <= 0) return;
    const hatched = onOpenTowerPetBox(towerProgress.highestClearedFloor);
    if (hatched) {
      setLastHatchedBoxPet(hatched);
      triggerScreenFlash('gold');
      onPlayVictory();
    }
  };

  const handleResetDailyForTesting = () => {
    const fresh = buildFreshDailyTracker(getLocalDateKey());
    setDailyTracker(fresh);
    setDailyResetNotice('รีเซ็ตสิทธิ์ลงดันเจียนอาวุธ & ชุดเกราะครบทุกระดับ (ล่าง/กลาง/สูง/อเวจี) เป็น 5/5 ครั้งแล้ว!');
    window.setTimeout(() => setDailyResetNotice(null), 3500);
  };

  const hasGodSSSCoinBoostPrep = activePartySource.some(
    (u) =>
      normalizeRarity(u.rarity) === 'godSSS' ||
      (u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive) === 'godsss_omni_double'
  );

  const concludeVictory = (
    finalParty: CombatUnit[],
    rescuedBySecretHero = false
  ) => {
    const bossToReward = activeBattleBoss ?? selectedBoss;
    const baseDrops = rollBossDrops(bossToReward, finalParty);
    const drops: BossLootDrops = rescuedBySecretHero
      ? { ...baseDrops, rescuedByHero: 'มหาเทพแบงค์สุดหล่อ' }
      : baseDrops;
    const modeLabel = bossToReward.isExtremeAbyss
      ? 'นรกอเวจีไร้ที่สิ้นสุด'
      : bossToReward.isEquipmentDungeon
      ? 'ดันเจียนอาวุธ & ชุดเกราะ'
      : 'ดันเจียนบอสหลัก';
    appendBattleHistory({
      modeLabel,
      targetName: bossToReward.nameTh,
      outcome: 'VICTORY',
      note: rescuedBySecretHero
        ? 'ผ่านด่านโดยการช่วยเหลือจาก มหาเทพแบงค์สุดหล่อ'
        : undefined,
    });
    setRescuedThisBattle(rescuedBySecretHero);
    setLastDrops(drops);
    setIsBossTurn(false);
    setPhase('VICTORY');
    onPlayVictory();
    onBattleVictory(
      bossToReward,
      finalParty.map((u) => u.id),
      drops
    );
  };

  const startBattle = () => {
    if (activePartySource.length === 0) return;

    const bossToFight = phase === 'PREP' ? prepScaledBoss : activeBattleBoss ?? prepScaledBoss;
    const fightBaseId = bossToFight.baseBossId ?? bossToFight.id;
    const fightTier: DungeonTier = bossToFight.tier ?? selectedTier;
    const quotaKey = getDungeonClearKey(fightBaseId, fightTier);

    // Auto-check midnight rollover before deducting per-tier quota
    const today = getLocalDateKey();
    const currentTracker =
      dailyTracker.dateKey === today ? dailyTracker : buildFreshDailyTracker(today);

    if (bossToFight.isEquipmentDungeon) {
      const rem = currentTracker.remaining[quotaKey] ?? DAILY_DUNGEON_MAX_ENTRIES;
      if (rem <= 0) return;
      setDailyTracker({
        dateKey: today,
        remaining: {
          ...currentTracker.remaining,
          [quotaKey]: Math.max(0, rem - 1),
        },
      });
    } else if (dailyTracker.dateKey !== today) {
      setDailyTracker(currentTracker);
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    clearRescueTimers();
    secretRescueTriggeredRef.current = false;
    setSecretRescueState(null);
    setRescuedThisBattle(false);

    const units: CombatUnit[] = activePartySource.map((o) => {
      const buffedMaxHp = Math.round(o.maxHp * effectivePetHpMult) + gearBonusHp;
      const buffedAtk = Math.round(o.atk * effectivePetAtkMult) + gearBonusAtk;
      const buffedDef = Math.round(o.def * petStatMultiplier) + gearBonusDef;
      return {
        id: o.id,
        name: o.name,
        species: o.species,
        rarity: normalizeRarity(o.rarity),
        passiveSkill: o.passiveSkill ?? ANIMAL_SPECIES[o.species].defaultPassive,
        hp: buffedMaxHp,
        maxHp: buffedMaxHp,
        atk: buffedAtk,
        dispelledAtk: o.atk + gearBonusAtk,
        def: buffedDef,
        stunTurns: 0,
        isFrozen: false,
        defBreakTurns: 0,
        defDebuffPct: 0,
        atkDebuffTurns: 0,
        corrodeTurns: 0,
        dispelledTurns: 0,
      };
    });

    setActiveBattleMode('BOSS');
    setActiveTowerFloor(null);
    setActiveTowerBossSkill(null);
    setTowerEnemies([]);
    setActiveBattleBoss(bossToFight);
    setParty(units);
    setTankUnitId(units[0]?.id ?? null);
    setBossHp(bossToFight.maxHp);
    setBossTurnCount(0);
    setEnergy(1);
    setIsBossTurn(false);
    setBossUltPulse(false);
    setVfxBursts([]);
    setFloatingDmgs([]);
    setShakeIntensity('none');
    setFlashState(null);
    setLastDrops({
      actualCoins: 0,
      dragonPotions: 0,
      sacredPotions: 0,
      godEssence: 0,
      chronoCrystals: 0,
      cosmicHearts: 0,
      enhanceStones: 0,
      advEnhanceStones: 0,
      coinMultiplier: 1,
      materials: {},
      gearDefIds: [],
    });

    const gearNote =
      gearBonusAtk > 0 || gearBonusDef > 0 || gearBonusHp > 0
        ? ` (อุปกรณ์ +${formatCompactNumber(gearBonusAtk)} ATK / +${formatCompactNumber(gearBonusDef)} DEF / +${formatCompactNumber(gearBonusHp)} HP)`
        : '';
    const tierNote = bossToFight.isExtremeAbyss
      ? 'นรกอเวจีไร้ที่สิ้นสุด'
      : DUNGEON_TIERS[fightTier].labelTh;

    setCombatLog([
      `เข้าสู่ ${bossToFight.dungeonNameTh} [${tierNote}]! บอส ATK ${formatCompactNumber(bossToFight.atk)} · DEF ${formatCompactNumber(bossToFight.def)} (ขั้นต่ำ 5% ATK / ATK − DEF×0.8)${gearNote}`,
    ]);
    setPhase('BATTLE');
  };

  const triggerBossTurn = (
    currentParty: CombatUnit[],
    currentBossHp: number,
    activeTankId: string | null,
    currentBossTurnCount: number
  ) => {
    if (currentBossHp <= 0) return;
    setIsBossTurn(true);

    timerRef.current = window.setTimeout(() => {
      // 1. Per-turn passive HP regeneration for alive units & decrement debuffs
      let workingParty = currentParty.map((u) => ({
        ...u,
        defBreakTurns: u.defBreakTurns && u.defBreakTurns > 0 ? u.defBreakTurns - 1 : 0,
        atkDebuffTurns: u.atkDebuffTurns && u.atkDebuffTurns > 0 ? u.atkDebuffTurns - 1 : 0,
        corrodeTurns: u.corrodeTurns && u.corrodeTurns > 0 ? u.corrodeTurns - 1 : 0,
        dispelledTurns: u.dispelledTurns && u.dispelledTurns > 0 ? u.dispelledTurns - 1 : 0,
      }));
      const regenNotes: string[] = [];

      const godHealers = workingParty.filter(
        (u) => u.hp > 0 && u.passiveSkill === 'god_immortal_regen'
      );
      const cosmicDrainHealers = workingParty.filter(
        (u) => u.hp > 0 && u.passiveSkill === 'godss_cosmic_drain'
      );

      if (godHealers.length > 0 || cosmicDrainHealers.length > 0) {
        workingParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          let pct = 0;
          if (godHealers.length > 0) {
            pct += u.passiveSkill === 'god_immortal_regen' ? 0.12 : 0.05;
          }
          if (cosmicDrainHealers.length > 0) {
            pct += 0.08;
          }
          const healAmt = Math.max(1, Math.round(u.maxHp * pct));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        if (cosmicDrainHealers.length > 0) {
          regenNotes.push('คลื่นจักรวาล godSS ฟื้นฟูทีม +8% & ลด ATK บอส -15%!');
        } else {
          regenNotes.push('พรแห่งนิรันดร์ฟื้นฟูเลือดทีมอัตโนมัติ!');
        }
      }

      workingParty = workingParty.map((u) => {
        if (u.hp > 0 && u.passiveSkill === 'regen_turn') {
          const healAmt = Math.max(1, Math.round(u.maxHp * 0.08));
          regenNotes.push(`${u.name} ฟื้นฟู +${healAmt.toLocaleString('th-TH')} HP`);
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        }
        return u;
      });

      if (cosmeticTurnRegenPct > 0 && !workingParty.some((u) => (u.dispelledTurns ?? 0) > 0)) {
        workingParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const healAmt = Math.max(1, Math.round(u.maxHp * (cosmeticTurnRegenPct / 100)));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        regenNotes.push(`ฉายา [ราชันย์อมตะ] ฟื้นฟูทีม +${cosmeticTurnRegenPct}% HP!`);
      }

      const aliveUnits = workingParty.filter((u) => u.hp > 0);
      if (aliveUnits.length === 0) {
        triggerDefeatOrSecretRescue('BOSS', workingParty, null);
        return;
      }

      const nextTurn = currentBossTurnCount + 1;
      const isUltimate = nextTurn % selectedBoss.ultimateEveryTurns === 0;
      const ultMult = isUltimate ? selectedBoss.ultimateMultiplier : 1;

      const isEnraged =
        selectedBoss.mechanic === 'enrage_lifesteal' &&
        currentBossHp < selectedBoss.maxHp * 0.5;
      const enrageMult = isEnraged ? 2.0 : 1;
      const bossAtkDebuffMult = cosmicDrainHealers.length > 0 ? 0.85 : 1;

      const logEntries: string[] = [];
      let reflectDmgTotal = 0;
      let totalDealtToParty = 0;
      let nextParty = [...workingParty];

      // New Damage Floor Formula: Math.max(ATK * 0.05, ATK - DEF * 0.8)
      const computeSingleTargetDamage = (target: CombatUnit, strikeMult: number) => {
        const variance = 0.95 + Math.random() * 0.1;
        const defRedPct =
          (target.corrodeTurns ?? 0) > 0
            ? Math.max(25, selectedBoss.defDebuffSkillPct ?? 30)
            : (target.defBreakTurns ?? 0) > 0
            ? Math.max(15, target.defDebuffPct ?? selectedBoss.defDebuffSkillPct ?? 25)
            : 0;
        const effectiveDef = Math.max(0, Math.round(target.def * (1 - defRedPct / 100)));
        const attackerAtk =
          selectedBoss.atk * ultMult * enrageMult * bossAtkDebuffMult * strikeMult * variance;
        let finalDmg = computeDungeonDamage(attackerAtk, effectiveDef, 0).damage;

        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(1, Math.round(finalDmg * 0.85));
          const effBossDef = getDefenderEffectiveDef(selectedBoss.def ?? 0, target.passiveSkill);
          reflectDmgTotal += computeDungeonDamage(
            target.atk * 0.35,
            effBossDef * 0.25,
            selectedBoss.damageReductionPct ?? 0
          ).damage;
        }
        return finalDmg;
      };

      if (isUltimate && selectedBoss.isUltimateAoe) {
        const aoeHits: string[] = [];
        nextParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const dmg = computeSingleTargetDamage(u, 1);
          totalDealtToParty += dmg;
          aoeHits.push(`${u.name} -${formatCompactNumber(dmg)}`);
          return {
            ...u,
            hp: Math.max(0, u.hp - dmg),
          };
        });
        logEntries.unshift(
          `💀 ท่าไม้ตายหมู่ ×${selectedBoss.ultimateMultiplier}! ${selectedBoss.nameTh} กวาดทั้งทีม (${aoeHits.join(', ')})`
        );
      } else if (selectedBoss.mechanic === 'aoe_def_break') {
        const aoeHitResults: string[] = [];
        nextParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const dmg = computeSingleTargetDamage(u, 0.72);
          totalDealtToParty += dmg;
          aoeHitResults.push(`${u.name} -${formatCompactNumber(dmg)}`);
          return {
            ...u,
            hp: Math.max(0, u.hp - dmg),
            defBreakTurns: 2,
          };
        });
        logEntries.unshift(
          `🧹 ${selectedBoss.nameTh} ฟาดไม้กวาดหมู่โดนทุกตัว (${aoeHitResults.join(', ')}) และลด DEF ทีม!`
        );
      } else if (selectedBoss.mechanic === 'evade_double') {
        const strikeLogParts: string[] = [];
        for (let s = 0; s < 2; s++) {
          const curAlive = nextParty.filter((u) => u.hp > 0);
          if (curAlive.length === 0) break;
          const target = curAlive.find((u) => u.id === activeTankId) ?? curAlive[0];
          const dmg = computeSingleTargetDamage(target, 0.78);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id ? { ...u, hp: Math.max(0, u.hp - dmg) } : u
          );
          strikeLogParts.push(`${target.name} -${formatCompactNumber(dmg)}`);
        }
        logEntries.unshift(
          `💨 ${selectedBoss.nameTh} โจมตีซ้ำ 2 ครั้ง! (${strikeLogParts.join(' / ')})`
        );
      } else {
        const target = aliveUnits.find((u) => u.id === activeTankId) ?? aliveUnits[0];
        const finalDmg = computeSingleTargetDamage(target, 1);
        totalDealtToParty += finalDmg;

        const applyStun = selectedBoss.mechanic === 'stun_charge';
        nextParty = workingParty.map((u) =>
          u.id === target.id
            ? {
                ...u,
                hp: Math.max(0, u.hp - finalDmg),
                stunTurns: applyStun ? 1 : u.stunTurns ?? 0,
              }
            : u
        );

        if (isEnraged) {
          logEntries.unshift(
            `💢 โหมดคลั่ง ×2! ${selectedBoss.nameTh} ฟาด ${target.name} เสียหาย ${formatCompactNumber(finalDmg)}`
          );
        } else if (isUltimate) {
          logEntries.unshift(
            `🔥 ท่าไม้ตายบอส! ${selectedBoss.nameTh} โจมตี ×${selectedBoss.ultimateMultiplier} ใส่ ${target.name} เสียหาย ${formatCompactNumber(finalDmg)}`
          );
        } else {
          logEntries.unshift(
            `${selectedBoss.nameTh} โจมตี ${target.name} เสียหาย ${formatCompactNumber(finalDmg)}`
          );
        }

        if (applyStun && (nextParty.find((u) => u.id === target.id)?.hp ?? 0) > 0) {
          logEntries.unshift(`💫 ${target.name} ถูกพุ่งชนติดมึนงง 1 เทิร์น!`);
        }
      }

      if (totalDealtToParty > 0) {
        spawnFloatingDmg({
          target: 'team',
          kind: isUltimate || isEnraged ? 'crit' : 'normal',
          text: `-${formatCompactNumber(totalDealtToParty)}`,
          subLabel: isUltimate
            ? selectedBoss.isUltimateAoe
              ? `BOSS AOE ×${selectedBoss.ultimateMultiplier}!`
              : 'BOSS ULT!'
            : undefined,
          xOffsetPct: 48 + (Math.random() - 0.5) * 14,
          yOffsetPx: 0,
        });
      }

      // Poison (e.g. Ragnarok 15% Max HP every turn)
      const poisonPct = selectedBoss.poisonMaxHpPct ?? 0;
      let appliedPoison = false;
      if (poisonPct > 0) {
        let totalPoison = 0;
        nextParty = nextParty.map((u) => {
          if (u.hp <= 0) return u;
          const poisonDmg = Math.max(1, Math.round(u.maxHp * (poisonPct / 100)));
          totalPoison += poisonDmg;
          return {
            ...u,
            hp: Math.max(0, u.hp - poisonDmg),
            ...(selectedBoss.hasAbyssalDebuffs ? { corrodeTurns: 2 } : {}),
          };
        });
        if (totalPoison > 0) {
          appliedPoison = true;
          spawnFloatingDmg({
            target: 'team',
            kind: 'poison',
            text: `-${formatCompactNumber(totalPoison)}`,
            subLabel: `พิษ ${poisonPct}% Max HP`,
            xOffsetPct: 54 + (Math.random() - 0.5) * 12,
            yOffsetPx: -26,
          });
          triggerVfxBurst('poison');
          logEntries.unshift(
            `☠️ พิษคำสาป! เผาเลือดทีม ${poisonPct}% Max HP (รวม ${formatCompactNumber(totalPoison)})`
          );
        }
      }

      // Dispel & ATK/DEF Debuffs
      const hasDispelMechanic = Boolean(selectedBoss.hasDispelSkill);
      const dispelAtkPct = selectedBoss.dispelAtkDebuffPct ?? 0;
      const defDebuffSkillPct = selectedBoss.defDebuffSkillPct ?? 0;
      const shouldSkillDebuff =
        (hasDispelMechanic || dispelAtkPct > 0 || defDebuffSkillPct > 0) &&
        nextTurn % 2 === 1;
      const shouldDispel = hasDispelMechanic && nextTurn % 2 === 1;
      if (shouldSkillDebuff) {
        nextParty = nextParty.map((u) =>
          u.hp > 0
            ? {
                ...u,
                atkDebuffTurns: dispelAtkPct > 0 ? 2 : u.atkDebuffTurns ?? 0,
                atkDebuffPct: dispelAtkPct > 0 ? dispelAtkPct : u.atkDebuffPct,
                defBreakTurns: defDebuffSkillPct > 0 ? 2 : u.defBreakTurns ?? 0,
                defDebuffPct: defDebuffSkillPct > 0 ? defDebuffSkillPct : u.defDebuffPct,
                dispelledTurns: shouldDispel ? 2 : u.dispelledTurns ?? 0,
              }
            : u
        );
        const debuffTags: string[] = [];
        if (shouldDispel) debuffTags.push('ล้างบัฟ!');
        if (dispelAtkPct > 0) debuffTags.push(`ATK -${dispelAtkPct}%`);
        if (defDebuffSkillPct > 0) debuffTags.push(`DEF -${defDebuffSkillPct}%`);
        spawnFloatingDmg({
          target: 'team',
          kind: 'poison',
          text: debuffTags.join(' · '),
          subLabel: shouldDispel ? 'DISPEL!' : 'ลดเกราะทีม!',
          xOffsetPct: 42,
          yOffsetPx: -48,
        });
        logEntries.unshift(
          shouldDispel
            ? `🌑 ลบล้างบัฟ (Dispel)! บอสล้างบัฟโจมตี/ฟื้นฟูทีม${defDebuffSkillPct > 0 ? ` และลด DEF -${defDebuffSkillPct}%` : ''} (2 เทิร์น)`
            : `🛡️ คำสาปอเวจี! บอสลดเกราะ DEF ทีมเรา -${defDebuffSkillPct}% (2 เทิร์น)`
        );
      }

      let nextBossHp = currentBossHp;
      if (reflectDmgTotal > 0) {
        nextBossHp = Math.max(0, nextBossHp - reflectDmgTotal);
        spawnFloatingDmg({
          target: 'boss',
          kind: 'poison',
          text: `${formatCompactNumber(reflectDmgTotal)}`,
          subLabel: 'สะท้อนไฟ!',
          xOffsetPct: 50,
          yOffsetPx: -18,
        });
        logEntries.unshift(
          `🔥 เกราะเปลวเพลิงสะท้อนใส่บอส ${formatCompactNumber(reflectDmgTotal)} หน่วย!`
        );
      }

      // Lifesteal (Primordial Demon: 10% of dealt damage; Hell Ex-Wife enraged: 50%)
      const lifestealRate =
        selectedBoss.lifestealPct != null
          ? selectedBoss.lifestealPct / 100
          : selectedBoss.mechanic === 'enrage_lifesteal'
          ? 0.5
          : 0;
      if (lifestealRate > 0 && nextBossHp > 0 && totalDealtToParty > 0) {
        const lifestealHeal = Math.max(1, Math.round(totalDealtToParty * lifestealRate));
        nextBossHp = Math.min(selectedBoss.maxHp, nextBossHp + lifestealHeal);
        spawnFloatingDmg({
          target: 'boss',
          kind: 'poison',
          text: `+${formatCompactNumber(lifestealHeal)}`,
          subLabel: `ดูดเลือด ${Math.round(lifestealRate * 100)}%`,
          xOffsetPct: 56,
          yOffsetPx: -10,
        });
        logEntries.unshift(
          `🩸 ${selectedBoss.nameTh} ดูดเลือด ${Math.round(lifestealRate * 100)}% ฟื้นฟู +${formatCompactNumber(lifestealHeal)} HP!`
        );
      }

      // Self Heal every N turns (Cosmic Creator: +100M every 3 turns)
      let bossSelfHealed = false;
      if (
        selectedBoss.selfHealEveryTurns &&
        selectedBoss.selfHealAmount &&
        nextTurn % selectedBoss.selfHealEveryTurns === 0 &&
        nextBossHp > 0
      ) {
        bossSelfHealed = true;
        nextBossHp = Math.min(selectedBoss.maxHp, nextBossHp + selectedBoss.selfHealAmount);
        spawnFloatingDmg({
          target: 'boss',
          kind: 'heal',
          text: `+${formatCompactNumber(selectedBoss.selfHealAmount)}`,
          subLabel: 'ฟื้นฟูผู้สร้าง!',
          xOffsetPct: 48,
          yOffsetPx: -34,
        });
        logEntries.unshift(
          `✨ ${selectedBoss.nameTh} ฟื้นฟูเลือดตัวเอง +${formatCompactNumber(selectedBoss.selfHealAmount)} HP (ทุก ${selectedBoss.selfHealEveryTurns} เทิร์น)!`
        );
      }

      const isHeavyBossTurn =
        isUltimate ||
        isEnraged ||
        shouldSkillDebuff ||
        bossSelfHealed ||
        Boolean(selectedBoss.hasAbyssalDebuffs);

      if (isHeavyBossTurn) {
        if (onPlayBossUlt) onPlayBossUlt();
        else onPlayHit();
        triggerVfxBurst('boss_ult');
        triggerScreenShake('heavy');
        triggerScreenFlash(shouldSkillDebuff || appliedPoison ? 'purple' : 'crimson');
      } else {
        onPlayHit();
        triggerVfxBurst('boss_hit');
        triggerScreenShake('light');
      }

      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 240);
      if (isHeavyBossTurn) {
        setBossUltPulse(true);
        window.setTimeout(() => setBossUltPulse(false), 450);
      }

      setParty(nextParty);
      setBossTurnCount(nextTurn);

      // Auto-reassign tank if current tank fell
      const tankAfterHit = nextParty.find((u) => u.id === activeTankId);
      const nextAlive = nextParty.filter((u) => u.hp > 0);
      if ((!tankAfterHit || tankAfterHit.hp <= 0) && nextAlive.length > 0) {
        setTankUnitId(nextAlive[0].id);
        logEntries.unshift(`สลับ ${nextAlive[0].name} ขึ้นมารับดาเมจแทน!`);
      }

      if (regenNotes.length > 0) {
        logEntries.push(regenNotes[0]);
      }

      setBossHp(nextBossHp);
      setCombatLog((prev) => [...logEntries, ...prev].slice(0, 4));

      if (nextBossHp <= 0) {
        concludeVictory(nextParty);
        return;
      }

      const stillAlive = nextParty.some((u) => u.hp > 0);
      if (!stillAlive) {
        triggerDefeatOrSecretRescue('BOSS', nextParty, null);
        return;
      }
      setIsBossTurn(false);
    }, 520);
  };

  const handlePlayerAttack = (isSpecial: boolean) => {
    if (phase !== 'BATTLE' || isBossTurn) return;
    if (isSpecial && energy < 2) return;

    const alive = party.filter((u) => u.hp > 0);
    if (alive.length === 0) return;

    const stunnedNames: string[] = [];
    const attackingUnits = alive.filter((u) => {
      if ((u.stunTurns ?? 0) > 0) {
        stunnedNames.push(u.name);
        return false;
      }
      return true;
    });

    // Clear 1-turn stun after this turn
    const partyAfterStunClear = party.map((u) =>
      (u.stunTurns ?? 0) > 0 ? { ...u, stunTurns: 0 } : u
    );

    if (attackingUnits.length === 0) {
      setParty(partyAfterStunClear);
      setCombatLog((prev) =>
        [
          `💫 ${stunnedNames.join(', ')} ติดมึนงง! ข้ามการโจมตี 1 เทิร์น`,
          ...prev,
        ].slice(0, 4)
      );
      triggerBossTurn(partyAfterStunClear, bossHp, tankUnitId, bossTurnCount);
      return;
    }

    const hasDispel = alive.some((u) => (u.dispelledTurns ?? 0) > 0);
    const teamAtkBuff =
      !hasDispel && alive.some((u) => u.passiveSkill === 'god_crit_fury') ? 1.1 : 1;
    const skillMult = isSpecial ? 1.85 : 1;

    let totalDmg = 0;
    let armorBlockedCount = 0;
    let evadedCount = 0;
    let anyCrit = false;
    const critNotes: string[] = [];
    const damageByUnitId: Record<string, number> = {};
    const critByUnitId: Record<string, boolean> = {};
    let appliedCosmicDebuff = false;

    for (const u of attackingUnits) {
      const hitCount = u.passiveSkill === 'godsss_omni_double' ? 2 : 1;
      const atkDebuffMult =
        (u.atkDebuffTurns ?? 0) > 0
          ? Math.max(0.1, 1 - (u.atkDebuffPct ?? 25) / 100)
          : 1;
      const effBossDef = getDefenderEffectiveDef(selectedBoss.def ?? 0, u.passiveSkill);

      for (let h = 0; h < hitCount; h++) {
        if (
          selectedBoss.mechanic === 'evade_double' &&
          u.passiveSkill !== 'godsss_omni_double' &&
          Math.random() < 0.25
        ) {
          evadedCount += 1;
          continue;
        }

        let unitMult = 1;
        let isHitCrit = false;
        if (u.passiveSkill === 'godsss_omni_double') {
          if (Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
            if (h === 0) critNotes.push(`${u.name} ตีเบิ้ลคอสมิก ×2.0!`);
          } else if (h === 1) {
            critNotes.push(`${u.name} โจมตีเบิ้ล 2 ครั้งรวด!`);
          }
        } else if (u.passiveSkill === 'gods_thunder_pierce') {
          if (Math.random() < 0.4) {
            unitMult = 2.2;
            isHitCrit = true;
            critNotes.push(`${u.name} สายฟ้าคริติคอล ×2.2!`);
          }
        } else if (u.passiveSkill === 'godss_cosmic_drain') {
          unitMult = 1.15;
          appliedCosmicDebuff = true;
          if (Math.random() < 0.4) {
            unitMult = 2.0;
            isHitCrit = true;
            critNotes.push(`${u.name} คลื่นจักรวาลคริติคอล!`);
          }
        } else if (u.passiveSkill === 'god_crit_fury') {
          if (Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
            critNotes.push(`${u.name} คริติคอลสุริยัน ×2.0!`);
          }
        } else if (u.passiveSkill === 'crit_double') {
          if (Math.random() < 0.35) {
            unitMult = 1.75;
            isHitCrit = true;
            critNotes.push(`${u.name} คริติคอล ×1.75!`);
          }
        } else if (Math.random() < 0.2) {
          unitMult = 1.45;
          isHitCrit = true;
        }

        if (isHitCrit || isSpecial) {
          anyCrit = true;
          critByUnitId[u.id] = true;
        }

        // Minimum Damage Floor: Math.max(ATK * 0.05, ATK - DEF * 0.8), then apply boss damageReductionPct (e.g. 70%)
        const baseUnitAtk = (u.dispelledTurns ?? 0) > 0 ? u.dispelledAtk ?? u.atk : u.atk;
        const attackerAtk =
          baseUnitAtk * atkDebuffMult * teamAtkBuff * (0.95 + Math.random() * 0.1);
        const hitCalc = computeDungeonDamage(attackerAtk, effBossDef, 0);
        if (hitCalc.usedMinimumFloor) {
          armorBlockedCount += 1;
        }
        const bossDrMult =
          (selectedBoss.damageReductionPct ?? 0) > 0
            ? Math.max(0.05, 1 - (selectedBoss.damageReductionPct ?? 0) / 100)
            : 1;
        const unitDmg = Math.max(1, Math.round(hitCalc.damage * skillMult * unitMult * bossDrMult));
        totalDmg += unitDmg;
        damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + unitDmg;
      }
    }

    const dmg = Math.round(totalDmg);

    attackingUnits.forEach((u, idx) => {
      const uDmg = Math.round(damageByUnitId[u.id] ?? 0);
      if (uDmg <= 0) return;
      const isCritHit = Boolean(critByUnitId[u.id]);
      spawnFloatingDmg({
        target: 'boss',
        kind: isCritHit ? 'crit' : 'normal',
        text: formatCompactNumber(uDmg),
        subLabel: isCritHit ? (isSpecial ? 'ULT CRIT! ⚡' : 'CRIT! ⚡') : undefined,
        xOffsetPct: 36 + ((idx * 16) % 34) + (Math.random() - 0.5) * 6,
        yOffsetPx: -idx * 14,
      });
    });

    if (appliedCosmicDebuff && dmg > 0) {
      spawnFloatingDmg({
        target: 'boss',
        kind: 'poison',
        text: 'ATK -15%',
        subLabel: 'ดีบัฟจักรวาล',
        xOffsetPct: 68,
        yOffsetPx: -24,
      });
    }

    // Extreme Abyss / Abyssal Boss Thorns (15% reflected damage)
    let totalThornsTaken = 0;
    let nextPartyAfterAttack = partyAfterStunClear;
    if (selectedBoss.hasAbyssalDebuffs && dmg > 0) {
      nextPartyAfterAttack = partyAfterStunClear.map((u) => {
        const dealt = damageByUnitId[u.id] ?? 0;
        if (u.hp <= 0 || dealt <= 0) return u;
        const thornsDmg = Math.max(1, Math.round(dealt * 0.12));
        totalThornsTaken += thornsDmg;
        return { ...u, hp: Math.max(0, u.hp - thornsDmg) };
      });
    }

    if (anyCrit || isSpecial) {
      if (onPlayCritHit) onPlayCritHit();
      else onPlayHit();
      triggerVfxBurst(isSpecial ? 'pet_special' : 'pet_crit');
      triggerScreenShake('heavy');
      triggerScreenFlash('gold');
    } else {
      onPlayHit();
      triggerVfxBurst('pet_normal');
      triggerScreenShake('light');
    }

    if (dmg > 0) {
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 220);
    }
    if (totalThornsTaken > 0) {
      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 220);
      spawnFloatingDmg({
        target: 'team',
        kind: 'poison',
        text: `-${formatCompactNumber(totalThornsTaken)}`,
        subLabel: 'สะท้อน 12%',
        xOffsetPct: 50,
        yOffsetPx: -18,
      });
    }

    const nextBossHp = Math.max(0, bossHp - dmg);
    setParty(nextPartyAfterAttack);
    setBossHp(nextBossHp);
    setEnergy((prev) => (isSpecial ? Math.max(0, prev - 2) : Math.min(3, prev + 1)));

    const tankStillAlive = nextPartyAfterAttack.find(
      (u) => u.id === tankUnitId && u.hp > 0
    );
    const nextAliveAfterAttack = nextPartyAfterAttack.filter((u) => u.hp > 0);
    const resolvedTankId =
      tankStillAlive?.id ?? nextAliveAfterAttack[0]?.id ?? tankUnitId;
    if (resolvedTankId !== tankUnitId) {
      setTankUnitId(resolvedTankId);
    }

    const critSuffix = critNotes.length > 0 ? ` (${critNotes[0]})` : '';
    const armorSuffix =
      armorBlockedCount > 0
        ? ` [ติดเพดาน DEF ${formatCompactNumber(selectedBoss.def)} — เข้าขั้นต่ำ 5% ATK!]`
        : '';
    const drSuffix =
      (selectedBoss.damageReductionPct ?? 0) > 0
        ? ` · 🛡️ เกราะบอสลดดาเมจ ${selectedBoss.damageReductionPct}%`
        : '';
    const evadeSuffix = evadedCount > 0 ? ` [บอสบินหลบได้ ${evadedCount} ครั้ง!]` : '';
    const thornsSuffix =
      totalThornsTaken > 0
        ? ` · 🪞 เกราะสะท้อนโดนทีม -${formatCompactNumber(totalThornsTaken)} HP`
        : '';
    const stunPrefix =
      stunnedNames.length > 0 ? `💫 ${stunnedNames.join(', ')} มึนงงไม่ได้ตี · ` : '';

    const msg =
      dmg === 0 && evadedCount > 0
        ? `${stunPrefix}${selectedBoss.nameTh} บินหลบการโจมตีทั้งหมดได้!`
        : isSpecial
        ? `${stunPrefix}ท่าไม้ตายทีม (${attackingUnits.length} ตัว)! เสียหาย ${formatCompactNumber(dmg)}${critSuffix}${armorSuffix}${drSuffix}${evadeSuffix}${thornsSuffix}`
        : `${stunPrefix}ทีมรุมตีบอส (${attackingUnits.length} ตัว)! เสียหาย ${formatCompactNumber(dmg)}${critSuffix}${armorSuffix}${drSuffix}${evadeSuffix}${thornsSuffix}`;
    setCombatLog((prev) => [msg, ...prev].slice(0, 4));

    if (nextBossHp <= 0) {
      concludeVictory(nextPartyAfterAttack);
      return;
    }

    if (nextAliveAfterAttack.length === 0) {
      triggerDefeatOrSecretRescue('BOSS', nextPartyAfterAttack, null);
      return;
    }

    triggerBossTurn(nextPartyAfterAttack, nextBossHp, resolvedTankId, bossTurnCount);
  };

  const handleTeamHeal = () => {
    if (phase !== 'BATTLE' || isBossTurn || energy < 1) return;

    onPlayHeal();
    triggerVfxBurst('heal');
    spawnFloatingDmg({
      target: 'team',
      kind: 'heal',
      text: '+35% HP',
      subLabel: 'ฟื้นพลังทีม',
      xOffsetPct: 50,
      yOffsetPx: -12,
    });
    const nextParty = party.map((u) => {
      if (u.hp <= 0) return u;
      const healAmount = Math.round(u.maxHp * 0.35);
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + healAmount),
        stunTurns: 0,
        isFrozen: false,
      };
    });

    setParty(nextParty);
    setEnergy((prev) => Math.max(0, prev - 1));
    setCombatLog((prev) => ['ฟื้นพลังทีม +35% HP และล้างสถานะมึนงง!', ...prev].slice(0, 4));

    triggerBossTurn(nextParty, bossHp, tankUnitId, bossTurnCount);
  };

  const concludeTowerVictory = (
    finalParty: CombatUnit[],
    floorCfg: TowerFloorConfig,
    rescuedBySecretHero = false
  ) => {
    const hasGodSSSCoinBoost = finalParty.some(
      (u) =>
        normalizeRarity(u.rarity) === 'godSSS' ||
        u.passiveSkill === 'godsss_omni_double'
    );
    const coinMult = hasGodSSSCoinBoost ? 2 : 1;
    const actualCoins = rollCappedBossCoins(
      Math.round(floorCfg.rewardCoins * 0.78),
      floorCfg.rewardCoins,
      coinMult
    );
    const drops: BossLootDrops = {
      actualCoins,
      dragonPotions: floorCfg.isBossFloor ? 2 + Math.floor(floorCfg.floor / 25) : 0,
      sacredPotions: floorCfg.isBossFloor ? 1 + Math.floor(floorCfg.floor / 30) : 0,
      godEssence: floorCfg.rewardGodEssence,
      chronoCrystals: floorCfg.rewardChronoCrystals,
      cosmicHearts: floorCfg.rewardCosmicHearts,
      enhanceStones: floorCfg.rewardEnhanceStones,
      advEnhanceStones: floorCfg.rewardAdvEnhanceStones,
      coinMultiplier: coinMult,
      materials: floorCfg.isBossFloor
        ? {
            plank: 5 + Math.floor(floorCfg.floor / 10) * 2,
            peg: 5 + Math.floor(floorCfg.floor / 10) * 2,
            stone: 2 + Math.floor(floorCfg.floor / 20),
          }
        : {},
      gearDefIds: floorCfg.dropGearDefIds,
      towerPetBoxes: floorCfg.rewardTowerPetBoxes,
      towerFloor: floorCfg.floor,
      ...(rescuedBySecretHero ? { rescuedByHero: 'มหาเทพแบงค์สุดหล่อ' } : {}),
    };

    const syntheticTowerBoss: BossDef = {
      id: `tower_floor_${floorCfg.floor}`,
      baseBossId: `tower_floor_${floorCfg.floor}`,
      tier: 'low',
      stage: floorCfg.floor,
      difficulty:
        floorCfg.floor >= 90
          ? 'Transcendence'
          : floorCfg.floor >= 70
          ? 'Ragnarok'
          : floorCfg.floor >= 50
          ? 'Abyssal'
          : floorCfg.isBossFloor
          ? 'Nightmare'
          : 'Hard',
      dungeonNameTh: `หอคอย 100 ชั้น · ชั้นที่ ${floorCfg.floor}`,
      nameTh: floorCfg.titleTh,
      subtitleTh: floorCfg.zoneNameTh,
      maxHp: floorCfg.totalHp,
      atk: floorCfg.totalAtk,
      def: floorCfg.maxDef,
      hasArmor: false,
      damageReductionPct: 0,
      ultimateEveryTurns: floorCfg.ultimateEveryTurns,
      ultimateMultiplier: floorCfg.ultimateMultiplier,
      rewardCoins: floorCfg.rewardCoins,
      rewardPotions: floorCfg.isBossFloor ? 5 : 1,
      recommendedAtk: floorCfg.recommendedAtk,
    };

    setTowerProgress((prev) => {
      const nextHighest = Math.max(prev.highestClearedFloor, floorCfg.floor);
      const nextUnlocked = Math.min(TOWER_MAX_FLOORS, nextHighest + 1);
      const nextSelected =
        floorCfg.floor < TOWER_MAX_FLOORS ? Math.min(nextUnlocked, floorCfg.floor + 1) : TOWER_MAX_FLOORS;
      setTowerBracket(Math.floor((nextSelected - 1) / 10));
      return {
        highestClearedFloor: nextHighest,
        selectedFloor: nextSelected,
      };
    });

    appendBattleHistory({
      modeLabel: `หอคอย 100 ชั้น · ชั้นที่ ${floorCfg.floor}`,
      targetName: floorCfg.titleTh,
      outcome: 'VICTORY',
      note: rescuedBySecretHero
        ? 'ผ่านด่านโดยการช่วยเหลือจาก มหาเทพแบงค์สุดหล่อ'
        : undefined,
    });
    setRescuedThisBattle(rescuedBySecretHero);
    setLastDrops(drops);
    setLastHatchedBoxPet(null);
    setIsBossTurn(false);
    setPhase('VICTORY');
    onPlayVictory();
    onBattleVictory(
      syntheticTowerBoss,
      finalParty.map((u) => u.id),
      drops
    );
  };

  const triggerDefeatOrSecretRescue = (
    mode: 'BOSS' | 'TOWER',
    finalParty: CombatUnit[],
    towerFloorCfg: TowerFloorConfig | null
  ) => {
    const targetName =
      mode === 'TOWER' && towerFloorCfg
        ? `ชั้นที่ ${towerFloorCfg.floor} (${towerFloorCfg.titleTh})`
        : (activeBattleBoss ?? selectedBoss).nameTh;
    const modeLabel =
      mode === 'TOWER' && towerFloorCfg
        ? `หอคอย 100 ชั้น · ชั้นที่ ${towerFloorCfg.floor}`
        : (activeBattleBoss ?? selectedBoss).isExtremeAbyss
        ? 'นรกอเวจีไร้ที่สิ้นสุด'
        : (activeBattleBoss ?? selectedBoss).isEquipmentDungeon
        ? 'ดันเจียนอาวุธ & ชุดเกราะ'
        : 'ดันเจียนบอสหลัก';

    // 10% Secret Rescue Event chance when the final pet falls to 0 HP
    if (!secretRescueTriggeredRef.current && Math.random() < 0.10) {
      secretRescueTriggeredRef.current = true;
      clearRescueTimers();
      setIsBossTurn(true);
      setSecretRescueState({ stage: 'CUTIN', mode, targetName });
      if (onPlayDivineRescueIntro) onPlayDivineRescueIntro();
      else onPlayVictory();
      triggerScreenShake('heavy');
      triggerScreenFlash('gold');
      setCombatLog((prev) =>
        [
          '⚡ ปาฏิหาริย์! มหาเทพแบงค์สุดหล่อ ปรากฏตัวเข้าช่วยเหลือ!',
          ...prev,
        ].slice(0, 4)
      );

      // After 2 seconds: fire massive rainbow obliteration beam -> 999,999,999! (CRITICAL) -> Boss HP = 0
      const beamTimer = window.setTimeout(() => {
        setSecretRescueState({ stage: 'BEAM', mode, targetName });
        if (onPlayDivineBeam) onPlayDivineBeam();
        else if (onPlayCritHit) onPlayCritHit();
        else onPlayHit();

        triggerVfxBurst('divine_rainbow_beam');
        triggerScreenShake('heavy');
        triggerScreenFlash('gold');
        setBossHitPulse(true);
        const pulseTimer = window.setTimeout(() => setBossHitPulse(false), 360);
        rescueTimersRef.current.push(pulseTimer);

        spawnFloatingDmg({
          target: 'boss',
          kind: 'rainbow_crit',
          text: '999,999,999!',
          subLabel: 'CRITICAL! ⚡ มหาเทพแบงค์สุดหล่อ',
          xOffsetPct: 50,
          yOffsetPx: -26,
        });

        setBossHp(0);
        if (mode === 'TOWER') {
          setTowerEnemies((prev) => prev.map((e) => ({ ...e, hp: 0 })));
        }

        setCombatLog((prev) =>
          [
            'ผ่านด่านโดยการช่วยเหลือจาก มหาเทพแบงค์สุดหล่อ',
            '🌈 มหาเทพแบงค์สุดหล่อ ปล่อยลำแสงทำลายล้าง 999,999,999! (CRITICAL)',
            ...prev,
          ].slice(0, 4)
        );
      }, 2000);

      // Finish rescue transition & award full stage rewards
      const finishTimer = window.setTimeout(() => {
        setSecretRescueState(null);
        if (mode === 'TOWER' && towerFloorCfg) {
          concludeTowerVictory(finalParty, towerFloorCfg, true);
        } else {
          concludeVictory(finalParty, true);
        }
      }, 3400);

      rescueTimersRef.current.push(beamTimer, finishTimer);
      return;
    }

    // 90% normal defeat
    appendBattleHistory({
      modeLabel,
      targetName,
      outcome: 'DEFEAT',
    });
    setIsBossTurn(false);
    setPhase('DEFEAT');
    onPlayFail();
  };

  const startTowerBattle = (overrideFloor?: number) => {
    if (activePartySource.length === 0) return;
    const requestedFloor = overrideFloor ?? towerProgress.selectedFloor;
    const safeFloor = Math.max(1, Math.min(towerCurrentUnlockedFloor, requestedFloor));
    const floorCfg = getTowerFloorConfig(safeFloor);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    clearRescueTimers();
    secretRescueTriggeredRef.current = false;
    setSecretRescueState(null);
    setRescuedThisBattle(false);

    const units: CombatUnit[] = activePartySource.map((o) => {
      const buffedMaxHp = Math.round(o.maxHp * effectivePetHpMult) + gearBonusHp;
      const buffedAtk = Math.round(o.atk * effectivePetAtkMult) + gearBonusAtk;
      const buffedDef = Math.round(o.def * petStatMultiplier) + gearBonusDef;
      return {
        id: o.id,
        name: o.name,
        species: o.species,
        rarity: normalizeRarity(o.rarity),
        passiveSkill: o.passiveSkill ?? ANIMAL_SPECIES[o.species].defaultPassive,
        hp: buffedMaxHp,
        maxHp: buffedMaxHp,
        atk: buffedAtk,
        dispelledAtk: buffedAtk,
        def: buffedDef,
        stunTurns: 0,
        isFrozen: false,
        defBreakTurns: 0,
        defDebuffPct: 0,
        atkDebuffTurns: 0,
        corrodeTurns: 0,
        dispelledTurns: 0,
      };
    });

    const initialEnemies: ActiveTowerEnemy[] = floorCfg.enemies.map((e) => ({
      ...e,
      hp: e.maxHp,
    }));

    let rolledBossSkill: TowerBossSpecialSkillId | null = null;
    if (floorCfg.isBossFloor && floorCfg.floor >= 60) {
      const pool =
        floorCfg.eligibleBossSpecialSkills && floorCfg.eligibleBossSpecialSkills.length > 0
          ? floorCfg.eligibleBossSpecialSkills
          : (['lifesteal_20', 'reflect_15', 'freeze_one'] as TowerBossSpecialSkillId[]);
      rolledBossSkill = pool[Math.floor(Math.random() * pool.length)];
    }

    setActiveBattleMode('TOWER');
    setActiveTowerFloor(floorCfg);
    setActiveTowerBossSkill(rolledBossSkill);
    setTowerEnemies(initialEnemies);
    setFocusedEnemyId(initialEnemies[0]?.id ?? null);
    setParty(units);
    setTankUnitId(units[0]?.id ?? null);
    setBossHp(floorCfg.totalHp);
    setBossTurnCount(0);
    setEnergy(1);
    setIsBossTurn(false);
    setBossUltPulse(false);
    setVfxBursts([]);
    setFloatingDmgs([]);
    setShakeIntensity('none');
    setFlashState(null);
    setLastHatchedBoxPet(null);
    setLastDrops({
      actualCoins: 0,
      dragonPotions: 0,
      sacredPotions: 0,
      godEssence: 0,
      chronoCrystals: 0,
      cosmicHearts: 0,
      enhanceStones: 0,
      advEnhanceStones: 0,
      coinMultiplier: 1,
      materials: {},
      gearDefIds: [],
      towerPetBoxes: 0,
    });

    const skillAnnouncement = rolledBossSkill
      ? ` · สกิลผู้พิทักษ์: ${TOWER_BOSS_SPECIAL_SKILLS[rolledBossSkill].shortLabelTh}!`
      : '';
    setCombatLog([
      floorCfg.isBossFloor
        ? `👑 เข้าสู่หอคอยชั้นที่ ${floorCfg.floor}! เผชิญหน้า ${floorCfg.titleTh} (DEF ${formatCompactNumber(floorCfg.maxDef)} · ไม้ตาย ×${floorCfg.ultimateMultiplier}${skillAnnouncement})`
        : `🗼 เข้าสู่หอคอยชั้นที่ ${floorCfg.floor}! เผชิญหน้ากองทัพมอนสเตอร์ ${floorCfg.waveSize} ตัวพร้อมกัน (DEF สูงสุด ${formatCompactNumber(floorCfg.maxDef)})!`,
    ]);
    setPhase('BATTLE');
  };

  const triggerTowerEnemyTurn = (
    currentParty: CombatUnit[],
    currentEnemies: ActiveTowerEnemy[],
    floorCfg: TowerFloorConfig,
    activeTankId: string | null,
    currentTurnCount: number,
    bossSkill: TowerBossSpecialSkillId | null = activeTowerBossSkill
  ) => {
    const aliveEnemies = currentEnemies.filter((e) => e.hp > 0);
    if (aliveEnemies.length === 0) return;
    setIsBossTurn(true);

    timerRef.current = window.setTimeout(() => {
      const anyPartyDispelled = currentParty.some((u) => (u.dispelledTurns ?? 0) > 0);
      let workingParty = currentParty.map((u) => ({
        ...u,
        defBreakTurns: u.defBreakTurns && u.defBreakTurns > 0 ? u.defBreakTurns - 1 : 0,
        atkDebuffTurns: u.atkDebuffTurns && u.atkDebuffTurns > 0 ? u.atkDebuffTurns - 1 : 0,
        corrodeTurns: u.corrodeTurns && u.corrodeTurns > 0 ? u.corrodeTurns - 1 : 0,
        dispelledTurns: u.dispelledTurns && u.dispelledTurns > 0 ? u.dispelledTurns - 1 : 0,
      }));
      const regenNotes: string[] = [];

      const godHealers = workingParty.filter(
        (u) => u.hp > 0 && u.passiveSkill === 'god_immortal_regen'
      );
      const cosmicDrainHealers = workingParty.filter(
        (u) => u.hp > 0 && u.passiveSkill === 'godss_cosmic_drain'
      );

      if (godHealers.length > 0 || cosmicDrainHealers.length > 0) {
        workingParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          let pct = 0;
          if (godHealers.length > 0) {
            pct += u.passiveSkill === 'god_immortal_regen' ? 0.12 : 0.05;
          }
          if (cosmicDrainHealers.length > 0) {
            pct += 0.08;
          }
          const healAmt = Math.max(1, Math.round(u.maxHp * pct));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        if (cosmicDrainHealers.length > 0) {
          regenNotes.push('คลื่นจักรวาล godSS ฟื้นฟูทีม +8% & ลด ATK ศัตรู -15%!');
        } else {
          regenNotes.push('พรแห่งนิรันดร์ฟื้นฟูเลือดทีมอัตโนมัติ!');
        }
      }

      workingParty = workingParty.map((u) => {
        if (u.hp > 0 && u.passiveSkill === 'regen_turn') {
          const healAmt = Math.max(1, Math.round(u.maxHp * 0.08));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        }
        return u;
      });

      if (cosmeticTurnRegenPct > 0 && !anyPartyDispelled) {
        workingParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const healAmt = Math.max(1, Math.round(u.maxHp * (cosmeticTurnRegenPct / 100)));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        regenNotes.push(`ฉายา [ราชันย์อมตะ] ฟื้นฟูทีม +${cosmeticTurnRegenPct}% HP!`);
      }

      const alivePets = workingParty.filter((u) => u.hp > 0);
      if (alivePets.length === 0) {
        triggerDefeatOrSecretRescue('TOWER', workingParty, floorCfg);
        return;
      }

      const nextTurn = currentTurnCount + 1;
      const enemyAtkDebuffMult = cosmicDrainHealers.length > 0 ? 0.85 : 1;
      const logEntries: string[] = [];
      let nextParty = [...workingParty];
      let nextEnemies = [...currentEnemies];
      let totalDealtToParty = 0;
      let reflectTotal = 0;

      // Damage = max(floor(ATK * 0.05), ATK - DEF * 0.8)
      const strikePet = (target: CombatUnit, rawStrikeAtk: number) => {
        const variance = 0.95 + Math.random() * 0.1;
        const defRedPct =
          (target.defBreakTurns ?? 0) > 0 ? Math.max(15, target.defDebuffPct ?? 20) : 0;
        const effectiveDef = Math.max(0, Math.round(target.def * (1 - defRedPct / 100)));
        const attackerAtk = rawStrikeAtk * enemyAtkDebuffMult * variance;
        let finalDmg = computeDungeonDamage(attackerAtk, effectiveDef, 0).damage;
        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(1, Math.round(finalDmg * 0.85));
          const effMobDef = getDefenderEffectiveDef(floorCfg.maxDef ?? 0, target.passiveSkill);
          reflectTotal += computeDungeonDamage(target.atk * 0.35, effMobDef * 0.25, 0).damage;
        }
        return finalDmg;
      };

      if (floorCfg.isBossFloor) {
        const bossEnemy = aliveEnemies[0];
        const isBossUlt = nextTurn % floorCfg.ultimateEveryTurns === 0;
        const applyDebuff = nextTurn % 2 === 1 || isBossUlt;
        const debuffPct = floorCfg.floor >= 70 ? 25 : 20;

        if (isBossUlt) {
          const hitParts: string[] = [];
          nextParty = nextParty.map((u) => {
            if (u.hp <= 0) return u;
            const dmg = strikePet(u, bossEnemy.atk * floorCfg.ultimateMultiplier * 0.85);
            totalDealtToParty += dmg;
            hitParts.push(`${u.name} -${formatCompactNumber(dmg)}`);
            return {
              ...u,
              hp: Math.max(0, u.hp - dmg),
              defBreakTurns: 2,
              defDebuffPct: debuffPct,
              atkDebuffTurns: 2,
              atkDebuffPct: debuffPct,
              dispelledTurns: 2,
            };
          });
          logEntries.unshift(
            `💀 ท่าไม้ตายหมู่ ×${floorCfg.ultimateMultiplier}! ${bossEnemy.nameTh} กวาดทั้งทีม (${hitParts.join(', ')}) + ลด ATK/DEF -${debuffPct}%!`
          );
          if (onPlayBossUlt) onPlayBossUlt();
          else onPlayHit();
          triggerVfxBurst('boss_ult');
          triggerScreenShake('heavy');
          triggerScreenFlash('crimson');
          setBossUltPulse(true);
          window.setTimeout(() => setBossUltPulse(false), 450);
        } else {
          const target = alivePets.find((u) => u.id === activeTankId) ?? alivePets[0];
          const dmg = strikePet(target, bossEnemy.atk);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id
              ? {
                  ...u,
                  hp: Math.max(0, u.hp - dmg),
                  ...(applyDebuff
                    ? {
                        defBreakTurns: 2,
                        defDebuffPct: debuffPct,
                        atkDebuffTurns: 2,
                        atkDebuffPct: debuffPct,
                        dispelledTurns: 2,
                      }
                    : {}),
                }
              : u
          );
          logEntries.unshift(
            applyDebuff
              ? `🔥 ${bossEnemy.nameTh} โจมตี ${target.name} -${formatCompactNumber(dmg)} พร้อมลด ATK/DEF -${debuffPct}%!`
              : `${bossEnemy.nameTh} โจมตี ${target.name} เสียหาย ${formatCompactNumber(dmg)}`
          );
          onPlayHit();
          triggerVfxBurst('boss_hit');
          triggerScreenShake('light');
        }

        if (totalDealtToParty > 0) {
          spawnFloatingDmg({
            target: 'team',
            kind: isBossUlt ? 'crit' : 'normal',
            text: `-${formatCompactNumber(totalDealtToParty)}`,
            subLabel: isBossUlt ? `BOSS AOE ×${floorCfg.ultimateMultiplier}!` : applyDebuff ? 'ลดบัฟ/ลดเกราะ' : undefined,
            xOffsetPct: 48,
            yOffsetPx: -4,
          });
        }

        // Guardian Floor 60+ Special Skill: Lifesteal 20%
        if (bossSkill === 'lifesteal_20' && totalDealtToParty > 0 && nextEnemies[0]?.hp > 0) {
          const stealAmt = Math.max(1, Math.round(totalDealtToParty * 0.2));
          nextEnemies = nextEnemies.map((e, i) =>
            i === 0 ? { ...e, hp: Math.min(e.maxHp, e.hp + stealAmt) } : e
          );
          spawnFloatingDmg({
            target: 'boss',
            kind: 'heal',
            text: `+${formatCompactNumber(stealAmt)}`,
            subLabel: 'ดูดเลือด 20%!',
            xOffsetPct: 50,
            yOffsetPx: -26,
          });
          logEntries.unshift(
            `🩸 ${bossEnemy.nameTh} ดูดเลือด 20% ฟื้นฟู +${formatCompactNumber(stealAmt)} HP!`
          );
        }

        // Guardian Floor 60+ Special Skill: Freeze 1 random pet for this turn
        if (bossSkill === 'freeze_one' && nextEnemies[0]?.hp > 0) {
          const freezePool = nextParty.filter((u) => u.hp > 0);
          if (freezePool.length > 0) {
            const frozenTarget = freezePool[Math.floor(Math.random() * freezePool.length)];
            nextParty = nextParty.map((u) =>
              u.id === frozenTarget.id ? { ...u, stunTurns: 1, isFrozen: true } : u
            );
            spawnFloatingDmg({
              target: 'team',
              kind: 'poison',
              text: '❄️ แช่แข็ง!',
              subLabel: `${frozenTarget.name} ข้าม 1 เทิร์น`,
              xOffsetPct: 52,
              yOffsetPx: -26,
            });
            logEntries.unshift(
              `❄️ ${bossEnemy.nameTh} แช่แข็ง ${frozenTarget.name} หยุดการโจมตี 1 เทิร์น!`
            );
          }
        }
      } else {
        // Multi-Monster Wave Turn: EVERY alive monster attacks our party!
        const attackerSummaries: string[] = [];
        for (let idx = 0; idx < aliveEnemies.length; idx++) {
          const mob = aliveEnemies[idx];
          const curAlive = nextParty.filter((u) => u.hp > 0);
          if (curAlive.length === 0) break;
          // Tank takes primary hits, with overflow/spread across team
          const preferredTank = curAlive.find((u) => u.id === activeTankId);
          const target =
            idx % 2 === 0 && preferredTank
              ? preferredTank
              : curAlive[idx % curAlive.length];
          const dmg = strikePet(target, mob.atk);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id ? { ...u, hp: Math.max(0, u.hp - dmg) } : u
          );
          attackerSummaries.push(`${mob.nameTh.split(' #')[0]}→${target.name} -${formatCompactNumber(dmg)}`);
        }

        onPlayHit();
        triggerVfxBurst(aliveEnemies.length >= 4 ? 'boss_ult' : 'boss_hit');
        triggerScreenShake(aliveEnemies.length >= 4 ? 'heavy' : 'light');
        if (totalDealtToParty > 0) {
          spawnFloatingDmg({
            target: 'team',
            kind: 'normal',
            text: `-${formatCompactNumber(totalDealtToParty)}`,
            subLabel: `มอนสเตอร์รุม ${aliveEnemies.length} ตัว!`,
            xOffsetPct: 48,
            yOffsetPx: 0,
          });
        }
        logEntries.unshift(
          `⚔️ มอนสเตอร์ ${aliveEnemies.length} ตัวรุมโจมตีรวม ${formatCompactNumber(totalDealtToParty)} (${attackerSummaries.slice(0, 3).join(' · ')})`
        );
      }

      if (reflectTotal > 0) {
        const firstAliveMob = nextEnemies.find((e) => e.hp > 0);
        if (firstAliveMob) {
          nextEnemies = nextEnemies.map((e) =>
            e.id === firstAliveMob.id ? { ...e, hp: Math.max(0, e.hp - reflectTotal) } : e
          );
          spawnFloatingDmg({
            target: 'boss',
            kind: 'poison',
            text: `${formatCompactNumber(reflectTotal)}`,
            subLabel: 'สะท้อนไฟ!',
            xOffsetPct: 50,
            yOffsetPx: -18,
          });
        }
      }

      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 240);

      const tankAfterHit = nextParty.find((u) => u.id === activeTankId);
      const nextAlivePets = nextParty.filter((u) => u.hp > 0);
      if ((!tankAfterHit || tankAfterHit.hp <= 0) && nextAlivePets.length > 0) {
        setTankUnitId(nextAlivePets[0].id);
        logEntries.unshift(`สลับ ${nextAlivePets[0].name} ขึ้นมารับดาเมจแทน!`);
      }

      if (regenNotes.length > 0) {
        logEntries.push(regenNotes[0]);
      }

      const remainingHpSum = nextEnemies.reduce((s, e) => s + e.hp, 0);
      setParty(nextParty);
      setTowerEnemies(nextEnemies);
      setBossHp(remainingHpSum);
      setBossTurnCount(nextTurn);
      setCombatLog((prev) => [...logEntries, ...prev].slice(0, 4));

      if (nextEnemies.every((e) => e.hp <= 0)) {
        concludeTowerVictory(nextParty, floorCfg);
        return;
      }

      if (nextAlivePets.length === 0) {
        triggerDefeatOrSecretRescue('TOWER', nextParty, floorCfg);
        return;
      }
      setIsBossTurn(false);
    }, 520);
  };

  const handleTowerPlayerAttack = (isSpecial: boolean) => {
    if (phase !== 'BATTLE' || isBossTurn || !activeTowerFloor) return;
    if (isSpecial && energy < 2) return;

    const alive = party.filter((u) => u.hp > 0);
    if (alive.length === 0) return;
    const aliveEnemies = towerEnemies.filter((e) => e.hp > 0);
    if (aliveEnemies.length === 0) return;

    const frozenNames = alive.filter((u) => (u.stunTurns ?? 0) > 0).map((u) => u.name);
    const attackingUnits = alive.filter((u) => (u.stunTurns ?? 0) <= 0);
    const partyAfterStunClear = party.map((u) =>
      (u.stunTurns ?? 0) > 0 ? { ...u, stunTurns: 0, isFrozen: false } : u
    );

    if (attackingUnits.length === 0) {
      setParty(partyAfterStunClear);
      setCombatLog((prev) =>
        [
          `❄️ ${frozenNames.join(', ')} ถูกแช่แข็ง/มึนงง ข้ามเทิร์นโจมตีนี้!`,
          ...prev,
        ].slice(0, 4)
      );
      triggerTowerEnemyTurn(
        partyAfterStunClear,
        towerEnemies,
        activeTowerFloor,
        tankUnitId,
        bossTurnCount,
        activeTowerBossSkill
      );
      return;
    }

    const hasDispel = alive.some((u) => (u.dispelledTurns ?? 0) > 0);
    const teamAtkBuff =
      !hasDispel && alive.some((u) => u.passiveSkill === 'god_crit_fury') ? 1.1 : 1;
    const skillMult = isSpecial ? 1.85 : 1;

    let workingEnemies = towerEnemies.map((e) => ({ ...e }));
    let totalDmgAll = 0;
    let anyCrit = false;
    let usedAoeSweep = isSpecial;
    const critNotes: string[] = [];
    const damageByUnitId: Record<string, number> = {};

    for (let uIdx = 0; uIdx < attackingUnits.length; uIdx++) {
      const u = attackingUnits[uIdx];
      const hitCount = u.passiveSkill === 'godsss_omni_double' ? 2 : 1;
      const atkDebuffMult =
        (u.atkDebuffTurns ?? 0) > 0
          ? Math.max(0.1, 1 - (u.atkDebuffPct ?? 25) / 100)
          : 1;
      const isUnitAoe = isSpecial || u.passiveSkill === 'godss_cosmic_drain';
      if (isUnitAoe && workingEnemies.filter((e) => e.hp > 0).length > 1) {
        usedAoeSweep = true;
      }

      for (let h = 0; h < hitCount; h++) {
        const currentAliveTargets = workingEnemies.filter((e) => e.hp > 0);
        if (currentAliveTargets.length === 0) break;

        let unitMult = 1;
        let isHitCrit = false;
        if (u.passiveSkill === 'godsss_omni_double') {
          if (Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
            if (h === 0) critNotes.push(`${u.name} ตีเบิ้ลคอสมิก ×2.0!`);
          }
        } else if (u.passiveSkill === 'gods_thunder_pierce') {
          if (Math.random() < 0.4) {
            unitMult = 2.2;
            isHitCrit = true;
            critNotes.push(`${u.name} สายฟ้าคริติคอล ×2.2!`);
          }
        } else if (u.passiveSkill === 'godss_cosmic_drain') {
          unitMult = 1.15;
          if (Math.random() < 0.4) {
            unitMult = 2.0;
            isHitCrit = true;
            critNotes.push(`${u.name} กวาดหมู่คริติคอล!`);
          }
        } else if (u.passiveSkill === 'god_crit_fury') {
          if (Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
            critNotes.push(`${u.name} คริติคอลสุริยัน!`);
          }
        } else if (u.passiveSkill === 'crit_double') {
          if (Math.random() < 0.35) {
            unitMult = 1.75;
            isHitCrit = true;
          }
        } else if (Math.random() < 0.2) {
          unitMult = 1.45;
          isHitCrit = true;
        }

        if (isHitCrit || isSpecial) anyCrit = true;

        const unitBaseAtk = (u.dispelledTurns ?? 0) > 0 ? u.dispelledAtk ?? u.atk : u.atk;
        const unitAttackPower =
          unitBaseAtk * atkDebuffMult * teamAtkBuff * (0.95 + Math.random() * 0.1);

        if (isUnitAoe) {
          let sampleStrikeDmg = 0;
          workingEnemies = workingEnemies.map((e) => {
            if (e.hp <= 0) return e;
            const effDef = getDefenderEffectiveDef(e.def ?? 0, u.passiveSkill);
            const baseHit = computeDungeonDamage(unitAttackPower, effDef, 0).damage;
            const mobDmg = Math.max(1, Math.round(baseHit * skillMult * unitMult));
            sampleStrikeDmg = Math.max(sampleStrikeDmg, mobDmg);
            totalDmgAll += mobDmg;
            damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + mobDmg;
            return { ...e, hp: Math.max(0, e.hp - mobDmg) };
          });
          if (h === 0 && sampleStrikeDmg > 0) {
            spawnFloatingDmg({
              target: 'boss',
              kind: isHitCrit || isSpecial ? 'crit' : 'normal',
              text: formatCompactNumber(sampleStrikeDmg),
              subLabel: currentAliveTargets.length > 1 ? `AOE ×${currentAliveTargets.length} ตัว!` : isHitCrit ? 'CRIT! ⚡' : undefined,
              xOffsetPct: 38 + ((uIdx * 15) % 32),
              yOffsetPx: -uIdx * 16,
            });
          }
        } else {
          const targetObj =
            currentAliveTargets.find((e) => e.id === focusedEnemyId) ?? currentAliveTargets[0];
          const effDef = getDefenderEffectiveDef(targetObj.def ?? 0, u.passiveSkill);
          const baseHit = computeDungeonDamage(unitAttackPower, effDef, 0).damage;
          const strikeDmg = Math.max(1, Math.round(baseHit * skillMult * unitMult));
          workingEnemies = workingEnemies.map((e) =>
            e.id === targetObj.id ? { ...e, hp: Math.max(0, e.hp - strikeDmg) } : e
          );
          totalDmgAll += strikeDmg;
          damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + strikeDmg;
          if (h === 0) {
            spawnFloatingDmg({
              target: 'boss',
              kind: isHitCrit ? 'crit' : 'normal',
              text: formatCompactNumber(strikeDmg),
              subLabel: isHitCrit ? 'CRIT! ⚡' : undefined,
              xOffsetPct: 40 + ((uIdx * 16) % 34),
              yOffsetPx: -uIdx * 14,
            });
          }
        }
      }
    }

    const dmgRounded = Math.round(totalDmgAll);
    if (usedAoeSweep) {
      if (onPlayCritHit) onPlayCritHit();
      else onPlayHit();
      triggerVfxBurst('pet_aoe');
      triggerScreenShake('heavy');
      triggerScreenFlash('gold');
    } else if (anyCrit) {
      if (onPlayCritHit) onPlayCritHit();
      else onPlayHit();
      triggerVfxBurst('pet_crit');
      triggerScreenShake('heavy');
      triggerScreenFlash('gold');
    } else {
      onPlayHit();
      triggerVfxBurst('pet_normal');
      triggerScreenShake('light');
    }

    setBossHitPulse(true);
    window.setTimeout(() => setBossHitPulse(false), 220);

    // Guardian Floor 60+ Special Skill: Reflect 15% damage back to attacking pets
    let updatedPartyAfterReflect = partyAfterStunClear;
    let totalReflected = 0;
    if (
      activeTowerFloor.isBossFloor &&
      activeTowerBossSkill === 'reflect_15' &&
      dmgRounded > 0
    ) {
      updatedPartyAfterReflect = partyAfterStunClear.map((u) => {
        const dealtByPet = damageByUnitId[u.id] ?? 0;
        if (u.hp <= 0 || dealtByPet <= 0) return u;
        const refl = Math.max(1, Math.round(dealtByPet * 0.15));
        totalReflected += refl;
        return { ...u, hp: Math.max(0, u.hp - refl) };
      });
      if (totalReflected > 0) {
        spawnFloatingDmg({
          target: 'team',
          kind: 'poison',
          text: `-${formatCompactNumber(totalReflected)}`,
          subLabel: 'สะท้อนดาเมจ 15%!',
          xOffsetPct: 45,
          yOffsetPx: -20,
        });
      }
    }

    let nextTankId = tankUnitId;
    const aliveAfterReflect = updatedPartyAfterReflect.filter((u) => u.hp > 0);
    const curTankAlive = updatedPartyAfterReflect.find((u) => u.id === tankUnitId && u.hp > 0);
    if (!curTankAlive && aliveAfterReflect.length > 0) {
      nextTankId = aliveAfterReflect[0].id;
      setTankUnitId(nextTankId);
    }

    if (totalReflected > 0 || frozenNames.length > 0) {
      setParty(updatedPartyAfterReflect);
    }

    const nextAliveEnemies = workingEnemies.filter((e) => e.hp > 0);
    if (focusedEnemyId && !nextAliveEnemies.some((e) => e.id === focusedEnemyId)) {
      setFocusedEnemyId(nextAliveEnemies[0]?.id ?? null);
    }

    const totalRemainingHp = workingEnemies.reduce((s, e) => s + e.hp, 0);
    setTowerEnemies(workingEnemies);
    setBossHp(totalRemainingHp);
    setEnergy((prev) => (isSpecial ? Math.max(0, prev - 2) : Math.min(3, prev + 1)));

    const slainCount = aliveEnemies.length - nextAliveEnemies.length;
    const slainText = slainCount > 0 ? ` · 💥 กำจัดศัตรู ${slainCount} ตัว!` : '';
    const critSuffix = critNotes.length > 0 ? ` (${critNotes[0]})` : '';
    const newLogs: string[] = [
      usedAoeSweep
        ? `⚡ สกิลหมู่กวาดล้าง! ทำดาเมจรวม ${formatCompactNumber(dmgRounded)}${slainText}${critSuffix}`
        : `⚔️ ทีมโจมตี! ทำดาเมจรวม ${formatCompactNumber(dmgRounded)}${slainText}${critSuffix}`,
    ];
    if (totalReflected > 0) {
      newLogs.unshift(`🛡️ เกราะสะท้อนบอส! สะท้อนดาเมจ 15% (-${formatCompactNumber(totalReflected)} HP) ใส่ทีม!`);
    }
    if (frozenNames.length > 0) {
      newLogs.push(`❄️ ${frozenNames.join(', ')} ถูกแช่แข็ง ข้ามเทิร์นโจมตีนี้!`);
    }
    setCombatLog((prev) => [...newLogs, ...prev].slice(0, 4));

    if (nextAliveEnemies.length === 0) {
      concludeTowerVictory(updatedPartyAfterReflect, activeTowerFloor);
      return;
    }

    if (aliveAfterReflect.length === 0) {
      triggerDefeatOrSecretRescue('TOWER', updatedPartyAfterReflect, activeTowerFloor);
      return;
    }

    triggerTowerEnemyTurn(
      updatedPartyAfterReflect,
      workingEnemies,
      activeTowerFloor,
      nextTankId,
      bossTurnCount,
      activeTowerBossSkill
    );
  };

  const handleTowerTeamHeal = () => {
    if (phase !== 'BATTLE' || isBossTurn || energy < 1 || !activeTowerFloor) return;
    onPlayHeal();
    triggerVfxBurst('heal');
    spawnFloatingDmg({
      target: 'team',
      kind: 'heal',
      text: '+35% HP',
      subLabel: 'ฟื้นพลังทีม',
      xOffsetPct: 50,
      yOffsetPx: -12,
    });
    const nextParty = party.map((u) => {
      if (u.hp <= 0) return u;
      const healAmount = Math.round(u.maxHp * 0.35);
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + healAmount),
        stunTurns: 0,
        isFrozen: false,
      };
    });
    setParty(nextParty);
    setEnergy((prev) => Math.max(0, prev - 1));
    setCombatLog((prev) => ['ฟื้นพลังทีม +35% HP และล้างสถานะมึนงง/แช่แข็ง!', ...prev].slice(0, 4));
    triggerTowerEnemyTurn(
      nextParty,
      towerEnemies,
      activeTowerFloor,
      tankUnitId,
      bossTurnCount,
      activeTowerBossSkill
    );
  };

  const isTowerMode = activeBattleMode === 'TOWER' && activeTowerFloor !== null;
  const activeUltEvery = isTowerMode
    ? activeTowerFloor.ultimateEveryTurns
    : selectedBoss.ultimateEveryTurns;
  const activeUltMult = isTowerMode
    ? activeTowerFloor.ultimateMultiplier
    : selectedBoss.ultimateMultiplier;
  const chargeStep = bossTurnCount % activeUltEvery;
  const isUltimateNextTurn = chargeStep === activeUltEvery - 1;
  const isBossEnraged =
    !isTowerMode &&
    selectedBoss.mechanic === 'enrage_lifesteal' &&
    bossHp < selectedBoss.maxHp * 0.5;

  const displayedBaseBosses =
    subTab === 'EXTREME_ABYSS'
      ? EXTREME_ABYSS_BOSSES
      : subTab === 'EQUIPMENT_DUNGEON'
      ? EQUIPMENT_DUNGEON_BOSSES
      : DUNGEON_BOSSES;

  const displayedBossList = useMemo(
    () => displayedBaseBosses.map((base) => getScaledBoss(base, selectedTier)),
    [displayedBaseBosses, selectedTier]
  );

  const activeTierMeta = DUNGEON_TIERS[selectedTier];
  const activeTierStyle = TIER_UI_STYLES[selectedTier];

  return (
    <section aria-label="ดันเจียนและระบบอุปกรณ์" className="space-y-5">
      {/* Top Category Switcher + Gear & Blacksmith Tabs */}
      {phase === 'PREP' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-2.5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSelectTab('MAIN_DUNGEON')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'MAIN_DUNGEON'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'border border-[#E5D2B5] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#F3E7D4]'
              }`}
            >
              <Crown className="h-4 w-4 shrink-0" />
              <span className="text-left leading-tight">
                หมวดที่ 1: ดันเจียนพิชิตบอส &amp; สัตว์เทพ
                <span className={`block text-[10px] font-semibold ${subTab === 'MAIN_DUNGEON' ? 'text-purple-100' : 'text-[#8C6D4F]'}`}>
                  ลงได้ไม่จำกัด · ฟาร์มเงิน &amp; น้ำยาผสม
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('EQUIPMENT_DUNGEON')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'EQUIPMENT_DUNGEON'
                  ? 'bg-amber-500 text-amber-950 shadow-xs'
                  : 'border border-[#E5D2B5] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#F3E7D4]'
              }`}
            >
              <Swords className="h-4 w-4 shrink-0" />
              <span className="text-left leading-tight">
                หมวดที่ 2: ดันเจียนฟาร์มอาวุธ &amp; ชุดเกราะ
                <span className={`block text-[10px] font-semibold ${subTab === 'EQUIPMENT_DUNGEON' ? 'text-amber-900' : 'text-[#8C6D4F]'}`}>
                  จำกัดวันละ 5 ครั้ง/ระดับความยาก
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('EXTREME_ABYSS')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'EXTREME_ABYSS'
                  ? 'bg-gradient-to-r from-[#3B0764] via-[#9F1239] to-[#450A0A] text-amber-100 shadow-md ring-2 ring-rose-400/70'
                  : 'border border-fuchsia-300 bg-gradient-to-r from-rose-50 to-purple-50 text-[#4C0519] hover:brightness-98'
              }`}
            >
              <Flame className="h-4 w-4 shrink-0 text-rose-500" />
              <span className="text-left leading-tight">
                นรกอเวจีไร้ที่สิ้นสุด (Extreme Abyss)
                <span className={`block text-[10px] font-semibold ${subTab === 'EXTREME_ABYSS' ? 'text-amber-200' : 'text-rose-700'}`}>
                  5 ขั้นมหาโหด · DEF สูงถึง 34,000 · เกราะลดดาเมจ 70%
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('ENDLESS_TOWER')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'ENDLESS_TOWER'
                  ? 'bg-gradient-to-r from-rose-700 via-red-700 to-stone-900 text-white shadow-sm ring-1 ring-amber-300/60'
                  : 'border border-rose-300 bg-rose-50 text-rose-950 hover:bg-rose-100'
              }`}
            >
              <Building2 className="h-4 w-4 shrink-0" />
              <span className="text-left leading-tight">
                หอคอย 100 ชั้น (Endless Tower)
                <span className={`block text-[10px] font-semibold ${subTab === 'ENDLESS_TOWER' ? 'text-amber-200' : 'text-rose-700'}`}>
                  ชั้น {towerCurrentUnlockedFloor}/100 · เวฟกลุ่ม &amp; บอสทุก 10 ชั้น
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('GEAR')}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'GEAR'
                  ? 'bg-[#5C3D24] text-white shadow-xs'
                  : 'border border-[#E5D2B5] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#F3E7D4]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>อุปกรณ์ (Gear)</span>
              {(gearBonusAtk > 0 || gearBonusDef > 0 || gearBonusHp > 0) && (
                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                  +{formatCompactNumber(gearBonusAtk)} ATK · +{formatCompactNumber(gearBonusDef)} DEF
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('BLACKSMITH')}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'BLACKSMITH'
                  ? 'bg-gradient-to-r from-orange-600 to-rose-600 text-white shadow-xs'
                  : 'border border-orange-300 bg-orange-50 text-orange-950 hover:bg-orange-100'
              }`}
            >
              <Anvil className="h-3.5 w-3.5" />
              <span>โรงตีเหล็ก (+1 ถึง +20)</span>
            </button>
          </div>

          {subTab === 'EQUIPMENT_DUNGEON' && (
            <button
              type="button"
              onClick={handleResetDailyForTesting}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>รีเซ็ตวัน (สำหรับทดสอบ)</span>
            </button>
          )}
        </div>
      )}

      {dailyResetNotice && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-900">
          ✓ {dailyResetNotice}
        </div>
      )}

      {phase === 'PREP' && (subTab === 'GEAR' || subTab === 'BLACKSMITH') ? (
        <EquipmentGearPanel
          gearInventory={gearInventory}
          equippedGear={equippedGear}
          coins={coins}
          enhanceStones={enhanceStones}
          advEnhanceStones={advEnhanceStones}
          initialMode={subTab === 'BLACKSMITH' ? 'BLACKSMITH' : 'EQUIP'}
          onEquipGear={onEquipGear}
          onUnequipGear={onUnequipGear}
          onEnhanceGear={onEnhanceGear}
          onGoToEquipmentDungeon={() => handleSelectTab('EQUIPMENT_DUNGEON')}
          onGoToShop={onGoToShop}
        />
      ) : phase === 'PREP' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          {/* Left: Tower Floor Selector OR Boss/Tier Selector + Offspring Party Setup */}
          <div className="space-y-6">
            {subTab === 'ENDLESS_TOWER' ? (
              <div className="rounded-3xl border border-rose-300 bg-[#FFFDF7] p-5 sm:p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="h-5 w-5 text-rose-700" />
                    <div>
                      <h1 className="font-display text-lg font-bold text-[#3B2818]">
                        หอคอยนิรันดร์ 100 ชั้น (100-Floor Endless Tower)
                      </h1>
                      <p className="text-xs text-[#7A5E42] tabular-nums">
                        ผ่านสูงสุด: <strong>{towerProgress.highestClearedFloor}/100</strong> ชั้น · ชั้นปัจจุบันที่ลุยได้:{' '}
                        <strong className="text-rose-700">ชั้น {towerCurrentUnlockedFloor}</strong> · ฟาร์มซ้ำชั้นที่ผ่านแล้วได้ไม่จำกัด
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTowerProgress((prev) => ({
                          ...prev,
                          selectedFloor: towerCurrentUnlockedFloor,
                        }));
                        setTowerBracket(Math.floor((towerCurrentUnlockedFloor - 1) / 10));
                      }}
                      className="min-h-[36px] rounded-xl bg-rose-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-800 cursor-pointer whitespace-nowrap"
                    >
                      ไปชั้นปัจจุบัน (ชั้น {towerCurrentUnlockedFloor})
                    </button>

                    {towerPetBoxes > 0 && onOpenTowerPetBox && (
                      <button
                        type="button"
                        onClick={handleOpenPetBoxClick}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-600 to-purple-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer whitespace-nowrap"
                      >
                        <Gift className="h-3.5 w-3.5" />
                        <span>เปิดกล่องสุ่ม godS–godSSS ({towerPetBoxes})</span>
                      </button>
                    )}
                  </div>
                </div>

                {lastHatchedBoxPet && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-50 via-rose-50 to-purple-50 p-3.5 shadow-xs">
                    <div className="flex items-center gap-3">
                      <AnimalSprite
                        species={lastHatchedBoxPet.species}
                        size={52}
                        rarity={lastHatchedBoxPet.rarity}
                        isBaby
                      />
                      <div>
                        <p className="text-[11px] font-bold text-rose-700">
                          🎁 เปิดกล่องสุ่มสัตว์เลี้ยงระดับ {lastHatchedBoxPet.rarity} สำเร็จ!
                        </p>
                        <p className="font-display text-sm font-bold text-[#3B2818]">
                          {lastHatchedBoxPet.name} ({ANIMAL_SPECIES[lastHatchedBoxPet.species].nameTh})
                        </p>
                        <p className="text-xs font-semibold text-[#5C4028] tabular-nums">
                          ATK {formatCompactNumber(lastHatchedBoxPet.atk)} · HP {formatCompactNumber(lastHatchedBoxPet.maxHp)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setLastHatchedBoxPet(null)}
                      className="rounded-lg border border-[#DFCBB0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5C4028] hover:bg-[#FAF4EA] cursor-pointer"
                    >
                      รับทราบ
                    </button>
                  </div>
                )}

                {/* 10 Floor Range Bracket Selector (1-10 .. 91-100) */}
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                  {Array.from({ length: 10 }, (_, bIdx) => {
                    const startF = bIdx * 10 + 1;
                    const endF = bIdx * 10 + 10;
                    const isBracketUnlocked = towerCurrentUnlockedFloor >= startF;
                    const isActiveBracket = towerBracket === bIdx;
                    return (
                      <button
                        key={bIdx}
                        type="button"
                        onClick={() => setTowerBracket(bIdx)}
                        className={`min-h-[34px] rounded-lg border px-1.5 py-1 text-[11px] font-bold tabular-nums transition-colors cursor-pointer ${
                          isActiveBracket
                            ? 'border-rose-700 bg-rose-700 text-white shadow-xs'
                            : isBracketUnlocked
                            ? 'border-[#DFCBB0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F3E7D4]'
                            : 'border-stone-200 bg-stone-100 text-stone-500 hover:bg-stone-200/70'
                        }`}
                      >
                        {startF}–{endF}
                      </button>
                    );
                  })}
                </div>

                {/* 10 Floors in Selected Bracket */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {Array.from({ length: 10 }, (_, idx) => {
                    const floorNum = towerBracket * 10 + idx + 1;
                    const cfg = getTowerFloorConfig(floorNum);
                    const isCleared = floorNum <= towerProgress.highestClearedFloor;
                    const isCurrentFrontier = floorNum === towerCurrentUnlockedFloor;
                    const isLocked = floorNum > towerCurrentUnlockedFloor;
                    const isSelected = towerProgress.selectedFloor === floorNum;

                    return (
                      <button
                        key={floorNum}
                        type="button"
                        disabled={isLocked}
                        onClick={() =>
                          setTowerProgress((prev) => ({ ...prev, selectedFloor: floorNum }))
                        }
                        className={`flex flex-col justify-between rounded-2xl border p-3 text-left transition-all ${
                          isLocked
                            ? 'border-stone-200 bg-stone-100/80 text-stone-400 opacity-65 cursor-not-allowed'
                            : isSelected
                            ? cfg.isBossFloor
                              ? 'border-red-600 bg-gradient-to-br from-rose-950 via-red-950 to-stone-900 text-white ring-2 ring-amber-400 shadow-md cursor-pointer'
                              : 'border-purple-600 bg-purple-50 text-[#3B2818] ring-2 ring-purple-400/70 shadow-xs cursor-pointer'
                            : cfg.isBossFloor
                            ? 'border-red-400 bg-gradient-to-br from-rose-50 via-red-50 to-amber-50 text-red-950 hover:brightness-98 cursor-pointer'
                            : isCleared
                            ? 'border-emerald-300 bg-emerald-50/70 text-[#3B2818] hover:bg-emerald-100/70 cursor-pointer'
                            : 'border-amber-400 bg-amber-50/80 text-[#3B2818] hover:bg-amber-100/70 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-sm font-extrabold tabular-nums">
                            ชั้น {floorNum}
                          </span>
                          {isLocked ? (
                            <Lock className="h-3.5 w-3.5 shrink-0" />
                          ) : cfg.isBossFloor ? (
                            <Crown className={`h-4 w-4 shrink-0 ${isSelected ? 'text-amber-300' : 'text-red-600'}`} />
                          ) : isCleared ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : (
                            <Swords className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          )}
                        </div>

                        <div className="mt-1.5 space-y-0.5 text-[10px] tabular-nums">
                          <p className="font-bold">
                            {cfg.isBossFloor ? 'บอสผู้พิทักษ์ 1 ตัว' : `เวฟ ${cfg.waveSize} ตัว`}
                          </p>
                          <p className={isSelected && cfg.isBossFloor ? 'text-rose-200' : 'opacity-80'}>
                            HP {formatCompactNumber(cfg.totalHp)}
                          </p>
                          <p
                            className={`font-bold ${
                              isLocked
                                ? 'text-stone-400'
                                : isSelected && cfg.isBossFloor
                                ? 'text-amber-300'
                                : isCleared
                                ? 'text-emerald-700'
                                : isCurrentFrontier
                                ? 'text-amber-800'
                                : ''
                            }`}
                          >
                            {isLocked
                              ? 'ล็อก'
                              : isCleared
                              ? 'ผ่านแล้ว · ฟาร์มได้'
                              : isCurrentFrontier
                              ? 'ชั้นปัจจุบัน'
                              : 'พร้อมสู้'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/75 px-3.5 py-2 text-[11px] font-semibold text-rose-950 leading-relaxed">
                  <span>
                    • ชั้นทั่วไปเจอ <strong>กองทัพมอนสเตอร์ 3–5 ตัวพร้อมกัน</strong> (ใช้สกิลหมู่หรือทีมช่วยกันกวาดล้าง) · ทุกๆ ชั้นลงท้ายเลข <strong>0 (ชั้น 10, 20, ..., 100)</strong> เป็น <strong>บอสผู้พิทักษ์ออร่าแดง/ดำ</strong> พร้อมรางวัลหินตีบวกขั้นสูงสุด เงินมหาศาล และ <strong>กล่องสุ่มสัตว์เลี้ยง godS–godSSS!</strong>
                  </span>
                </div>
              </div>
            ) : (
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFE3D2] pb-4">
                <div className="flex items-center gap-2.5">
                  {subTab === 'EXTREME_ABYSS' ? (
                    <Flame className="h-5 w-5 text-rose-600" />
                  ) : subTab === 'MAIN_DUNGEON' ? (
                    <Crown className="h-5 w-5 text-purple-700" />
                  ) : (
                    <Swords className="h-5 w-5 text-amber-600" />
                  )}
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#3B2818]">
                      {subTab === 'EXTREME_ABYSS'
                        ? 'นรกอเวจีไร้ที่สิ้นสุด (Extreme Abyss Mode)'
                        : subTab === 'MAIN_DUNGEON'
                        ? 'หมวดที่ 1: ดันเจียนพิชิตบอส & สัตว์เทพ'
                        : 'หมวดที่ 2: ดันเจียนฟาร์มอาวุธ & ชุดเกราะ'}
                    </h1>
                    <p className="text-xs text-[#7A5E42]">
                      {subTab === 'EXTREME_ABYSS'
                        ? 'บอส 5 ขั้นมหาโหด (ATK 6,000–42,000 · DEF 5,200–34,000) · สูตรขั้นต่ำ 5% ATK หรือ ATK − DEF×0.8 (ต้องตีบวก +20 & รูปปั้น/ออร่าครบ!)'
                        : subTab === 'MAIN_DUNGEON'
                        ? 'ลงได้ไม่จำกัดครั้ง · เลือกระดับความยากเพื่อฟาร์มเงิน (สูงสุด 10,000 บาท/รอบ) น้ำยา และไอเทมเทพ!'
                        : 'แยกสิทธิ์วันละ 5 ครั้งต่อระดับ · ดรอปอาวุธ-เกราะ Common ถึง God (ตีบวก +1 ถึง +20 ที่โรงตีเหล็ก)!'}
                    </p>
                  </div>
                </div>
              </div>

              {subTab === 'EXTREME_ABYSS' ? (
                <div className="rounded-2xl border border-rose-400 bg-gradient-to-r from-[#2E1065] via-[#4C0519] to-[#450A0A] p-4 text-xs text-amber-100 space-y-1.5">
                  <p className="font-bold text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>กติกานรกอเวจีไร้ที่สิ้นสุด (ดาเมจขั้นต่ำ 5% ของ ATK หรือ ATK − DEF×0.8)</span>
                  </p>
                  <p>
                    • บอสทั้ง 5 ขั้นมี <strong>DEF 5,200 ถึง 34,000</strong> พร้อม <strong>ลดเกราะ/ล้างบัฟ/เกราะลดดาเมจสูงสุด 70%</strong> — หากสัตว์เลี้ยงเจาะเกราะไม่เข้า จะติดเพดาน <strong>5% ของ ATK เท่านั้น!</strong>
                  </p>
                  <p>
                    • แนะนำให้ใช้สัตว์ระดับ <strong>godS / godSS / godSSS อัปเกรดเต็ม</strong> ควบคู่กับ <strong>อาวุธ-เกราะตีบวก +15 ถึง +20</strong> รูปปั้นในฟาร์ม ออร่า และฉายา เพื่อพิชิตและรับรางวัลเงินสูงสุด 10,000 บาท/รอบ!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#3B2818]">
                      เลือกระดับความยาก (สมดุลตามพลังทีม &amp; บัฟ +20 · เงินรางวัลดรอปสูงสุด 10,000 บาท):
                    </p>
                    <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${activeTierStyle.badgeClass}`}>
                      กำลังเลือก: {activeTierMeta.labelTh} ({activeTierMeta.badgeText})
                    </span>
                  </div>

                  {/* Row 1: Standard (Low, Mid, High) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {STANDARD_TIERS.map((tierId) => {
                      const meta = DUNGEON_TIERS[tierId];
                      const ui = TIER_UI_STYLES[tierId];
                      const active = selectedTier === tierId;
                      return (
                        <button
                          key={tierId}
                          type="button"
                          onClick={() => setSelectedTier(tierId)}
                          className={`flex flex-col items-start rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer ${
                            active ? ui.activeBtnClass : ui.inactiveBtnClass
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-1.5">
                            <span className="font-display text-xs font-bold">
                              {meta.labelTh}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0 ${
                                active ? 'bg-black/25 text-white' : ui.badgeClass
                              }`}
                            >
                              {meta.badgeText}
                            </span>
                          </div>
                          <span
                            className={`mt-1 text-[10px] font-semibold leading-snug ${
                              active
                                ? tierId === 'mid'
                                  ? 'text-amber-950/90'
                                  : 'text-white/90'
                                : 'text-[#7A5E42]'
                            }`}
                          >
                            {meta.summaryTh}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Row 2: 4 High-Difficulty Challenge Tiers */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-rose-900">
                      ระดับท้าทายมหาโหด 4 ขั้น (สำหรับทีมฟูลบัฟ +20, รูปปั้น, ออร่า &amp; ฉายา 0.1%):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2">
                      {ENDGAME_TIERS.map((tierId) => {
                        const meta = DUNGEON_TIERS[tierId];
                        const ui = TIER_UI_STYLES[tierId];
                        const active = selectedTier === tierId;
                        return (
                          <button
                            key={tierId}
                            type="button"
                            onClick={() => setSelectedTier(tierId)}
                            className={`flex flex-col items-start rounded-2xl border px-3 py-2 text-left transition-all cursor-pointer ${
                              active ? ui.activeBtnClass : ui.inactiveBtnClass
                            }`}
                          >
                            <div className="flex w-full items-center justify-between gap-1.5">
                              <span className="font-display text-xs font-bold truncate">
                                {meta.shortLabelTh}
                              </span>
                              <span
                                className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold tabular-nums shrink-0 ${
                                  active ? 'bg-black/30 text-amber-200' : ui.badgeClass
                                }`}
                              >
                                {meta.badgeText}
                              </span>
                            </div>
                            <span
                              className={`mt-1 text-[10px] font-semibold leading-snug ${
                                active ? 'text-amber-100/95' : 'text-[#5C4028]'
                              }`}
                            >
                              {meta.summaryTh}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className={`rounded-xl border px-3.5 py-2 text-[11px] font-semibold leading-relaxed ${activeTierStyle.bannerClass}`}>
                    <p>
                      {activeTierMeta.summaryTh}
                      {subTab === 'EQUIPMENT_DUNGEON'
                        ? ` · โควต้าแยกเฉพาะระดับนี้: 5 ครั้ง/วันต่อบอส`
                        : ` · ลงได้ไม่จำกัดครั้ง`}
                    </p>
                    <p className="opacity-85">คำแนะนำทีม: {activeTierMeta.requirementHintTh}</p>
                  </div>
                </div>
              )}

              {/* Boss Cards Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {displayedBossList.map((boss) => {
                  const baseId = boss.baseBossId ?? boss.id;
                  const isSelected = selectedBossId === baseId;
                  const diffStyle = DIFFICULTY_STYLES[boss.difficulty];
                  const remEntries = boss.isEquipmentDungeon
                    ? dailyTracker.remaining[getDungeonClearKey(baseId, selectedTier)] ??
                      DAILY_DUNGEON_MAX_ENTRIES
                    : null;
                  const dropWep = boss.dropWeaponId ? EQUIPMENT_ITEMS[boss.dropWeaponId] : null;
                  const dropArm = boss.dropArmorId ? EQUIPMENT_ITEMS[boss.dropArmorId] : null;

                  const anyTierCleared =
                    DUNGEON_TIER_ORDER.some((t) => (bossClears[getDungeonClearKey(baseId, t)] ?? 0) > 0) ||
                    (bossClears[baseId] ?? 0) > 0;
                  const currentTierClears = bossClears[getDungeonClearKey(baseId, selectedTier)] ?? 0;

                  const minC = Math.min(BOSS_MAX_COIN_CAP, boss.rewardCoinsMin ?? Math.round(boss.rewardCoins * 0.75));
                  const maxC = Math.min(BOSS_MAX_COIN_CAP, boss.rewardCoinsMax ?? boss.rewardCoins);

                  return (
                    <button
                      key={`${baseId}-${boss.isExtremeAbyss ? 'ext' : selectedTier}`}
                      type="button"
                      onClick={() => setSelectedBossId(baseId)}
                      className={`flex flex-col items-center rounded-2xl border p-4 text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-400/60 shadow-xs'
                          : `${diffStyle.cardAccent} bg-[#FAF4EA] hover:bg-[#F3E7D4]`
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold text-[#5C4028] truncate">
                          ชั้น {boss.stage} · {boss.dungeonNameTh}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${boss.isExtremeAbyss ? 'bg-rose-900 text-amber-200 border border-rose-400' : activeTierStyle.badgeClass}`}>
                            {boss.isExtremeAbyss ? 'อเวจีสุดโหด' : activeTierMeta.shortLabelTh}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${diffStyle.badgeClass}`}>
                            DEF {formatCompactNumber(boss.def)}
                          </span>
                        </div>
                      </div>

                      <BossSprite bossId={baseId} size={88} className="animate-bob-soft mt-1" />
                      <h2 className="mt-2 font-display text-sm font-bold text-[#3B2818]">
                        {boss.nameTh}
                      </h2>
                      <div className="mt-1 text-xs font-bold text-[#4A3525] tabular-nums">
                        HP {formatCompactNumber(boss.maxHp)} · ATK {formatCompactNumber(boss.atk)} ·{' '}
                        <span className="text-sky-800">DEF {formatCompactNumber(boss.def)}</span>
                      </div>

                      {boss.skillDescTh && (
                        <div className="mt-1.5 rounded-lg bg-amber-100/80 border border-amber-300 px-2 py-1 text-[10px] font-semibold text-amber-950 leading-snug">
                          ⚡ สกิลบอส: {boss.skillDescTh}
                        </div>
                      )}

                      {dropWep && dropArm && (
                        <div className="mt-2 w-full rounded-xl border border-[#E5D2B5] bg-white/80 p-2 text-[10px] font-bold text-[#3B2818] tabular-nums">
                          <p className="text-purple-800">
                            ดรอปอุปกรณ์ระดับ {boss.dropGearTier} ({dropWep.rarity})
                            {!boss.isEquipmentDungeon && boss.mythicGearChance
                              ? ` (${Math.round(boss.mythicGearChance * 100)}%)`
                              : ''}
                          </p>
                          <p className="text-[#5C4028]">
                            อาวุธ +{formatCompactNumber(dropWep.bonusAtk)} ATK · เกราะ +{formatCompactNumber(dropArm.bonusDef)} DEF / +{formatCompactNumber(dropArm.bonusHp)} HP
                          </p>
                        </div>
                      )}

                      <div className="mt-2 text-[11px] font-semibold text-amber-800 tabular-nums space-y-0.5">
                        <p>
                          เงินรางวัล: {formatCompactNumber(minC)}–{formatCompactNumber(maxC)} บาท (เพดาน 10,000)
                          {boss.rewardPotions > 0 ? ` · +${boss.rewardPotions} น้ำยา` : ''}
                        </p>
                        {(boss.rewardEnhanceStones || boss.enhanceStoneChance) && (
                          <p className="text-sky-800">
                            🪨{' '}
                            {boss.enhanceStoneChance
                              ? `โอกาสดรอปหินตีบวก (${Math.round(boss.enhanceStoneChance * 100)}%)`
                              : `หินตีบวก +${boss.rewardEnhanceStones}`}
                          </p>
                        )}
                        {(boss.rewardDragonPotions || boss.dragonPotionChance) && (
                          <p className="text-amber-700 inline-flex items-center justify-center gap-1">
                            <Flame className="h-3 w-3 shrink-0" />
                            <span>
                              {boss.rewardDragonPotions
                                ? `ดรอปน้ำยามังกร +${boss.rewardDragonPotions} ขวด`
                                : `มีโอกาสดรอปน้ำยามังกร (Legendary)`}
                            </span>
                          </p>
                        )}
                        {(boss.rewardSacredPotions || boss.sacredPotionChance) && (
                          <p className="text-rose-700 inline-flex items-center justify-center gap-1">
                            <Crown className="h-3 w-3 shrink-0" />
                            <span>
                              {boss.rewardSacredPotions
                                ? `ดรอปน้ำยาศักดิ์สิทธิ์ +${boss.rewardSacredPotions} ขวด`
                                : `มีโอกาสดรอปน้ำยาศักดิ์สิทธิ์ (God)`}
                            </span>
                          </p>
                        )}
                        {(boss.rewardGodEssence || boss.godEssenceChance || boss.rewardChronoCrystals || boss.chronoCrystalChance || boss.rewardCosmicHearts || boss.cosmicHeartChance) && (
                          <p className="text-fuchsia-700 inline-flex flex-wrap items-center justify-center gap-1">
                            <Sparkles className="h-3 w-3 shrink-0" />
                            <span>
                              ดรอปไอเทมเทพ:{' '}
                              {[
                                boss.rewardGodEssence
                                  ? `แก่นแท้เทพเจ้า +${boss.rewardGodEssence}`
                                  : boss.godEssenceChance
                                  ? 'แก่นแท้เทพเจ้า'
                                  : null,
                                boss.rewardChronoCrystals
                                  ? `ผลึกกาลเวลา +${boss.rewardChronoCrystals}`
                                  : boss.chronoCrystalChance
                                  ? 'ผลึกกาลเวลา'
                                  : null,
                                boss.rewardCosmicHearts
                                  ? `หัวใจจักรวาล +${boss.rewardCosmicHearts}`
                                  : boss.cosmicHeartChance
                                  ? 'หัวใจจักรวาล'
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </p>
                        )}
                        {boss.rareLandItemLabelTh && (
                          <p className="text-emerald-800 inline-flex items-center justify-center gap-1">
                            <PackagePlus className="h-3 w-3 shrink-0" />
                            <span>{boss.rareLandItemLabelTh}</span>
                          </p>
                        )}
                      </div>

                      {remEntries !== null && (
                        <div
                          className={`mt-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            remEntries > 0
                              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                              : 'bg-rose-100 text-rose-800 border border-rose-300'
                          }`}
                        >
                          <CalendarClock className="h-3 w-3" />
                          <span>
                            สิทธิ์{activeTierMeta.shortLabelTh}: {remEntries}/{DAILY_DUNGEON_MAX_ENTRIES} ครั้ง
                          </span>
                        </div>
                      )}

                      {anyTierCleared && (
                        <p className="mt-1.5 text-[10px] font-semibold text-emerald-800 tabular-nums">
                          ชนะระดับนี้ {currentTierClears} ครั้ง
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Offspring Party Selector */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#3B2818]">
                    จัดทีมสัตว์เลี้ยงลงดันเจียน ({activePartySource.length}/3 ตัว)
                  </h2>
                  <p className="text-xs text-[#7A5E42] tabular-nums">
                    {subTab === 'ENDLESS_TOWER' ? (
                      <>
                        ดาเมจสุทธิต่อหอคอยชั้น {prepTowerFloor.floor} (DEF {formatCompactNumber(prepTowerFloor.maxDef)}):{' '}
                        <strong className="text-[#3B2818]">
                          {formatCompactNumber(effectiveTowerPrepAtk)}
                        </strong>
                      </>
                    ) : (
                      <>
                        ดาเมจสุทธิต่อบอสนี้ (DEF {formatCompactNumber(selectedBoss.def)}):{' '}
                        <strong className={effectivePrepAtk <= activePartySource.length ? 'text-rose-700' : 'text-[#3B2818]'}>
                          {formatCompactNumber(effectivePrepAtk)} / เทิร์น
                        </strong>
                      </>
                    )}
                    {(gearBonusAtk > 0 || gearBonusDef > 0 || gearBonusHp > 0) && (
                      <span className="ml-1.5 text-emerald-700 font-semibold">
                        (อุปกรณ์ +{formatCompactNumber(gearBonusAtk)} ATK / +{formatCompactNumber(gearBonusDef)} DEF / +{formatCompactNumber(gearBonusHp)} HP)
                      </span>
                    )}
                    {shrineBonusPct > 0 && (
                      <span className="ml-1 text-amber-700 font-semibold">
                        (รูปปั้นเทพเจ้า +{shrineBonusPct}%)
                      </span>
                    )}
                    {hasGodFuryAura && (
                      <span className="ml-1 text-rose-700 font-semibold">(บัฟเทพ +10%)</span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('GEAR')}
                    className="min-h-[38px] rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                  >
                    สวมใส่อุปกรณ์
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('BLACKSMITH')}
                    className="min-h-[38px] rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700 cursor-pointer whitespace-nowrap"
                  >
                    ตีบวก (+1..+20)
                  </button>
                  <button
                    type="button"
                    onClick={onGoToRanch}
                    className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
                  >
                    ไปผสมพันธุ์เพิ่ม
                  </button>
                </div>
              </div>

              {hasArmorBlockedUnit && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-gradient-to-r from-rose-950 to-purple-950 px-3.5 py-2.5 text-xs text-amber-100">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>
                    <strong>คำเตือนเกราะหนา (DEF {formatCompactNumber(selectedBoss.def)}):</strong> สัตว์บางตัวในทีมยังไม่ทะลุ 80% ของ DEF บอส จะตีเข้าเฉพาะ<strong>ขั้นต่ำ 5% ของ ATK เท่านั้น!</strong> แนะนำให้อัปเกรดสัตว์และ<strong>ตีบวกอาวุธ +15 ถึง +20</strong> พร้อมบัฟรูปปั้น/ออร่า!
                  </span>
                </div>
              )}

              {offspring.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-display text-sm font-semibold text-[#5C4028]">
                    คุณยังไม่มีสัตว์เลี้ยงสำหรับเข้าดันเจียน
                  </p>
                  <p className="mt-1 text-xs text-[#7A5E42]">
                    ไปที่หน้า “เลี้ยงสัตว์” เพื่อเลือกพ่อแม่พันธุ์และใช้น้ำยาผสมลูกสัตว์ออกมาก่อนนะ
                  </p>
                  <button
                    type="button"
                    onClick={onGoToRanch}
                    className="mt-4 min-h-[42px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer"
                  >
                    ไปหน้าเลี้ยงสัตว์และผสมพันธุ์
                  </button>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {offspring.map((child) => {
                    const selected = selectedPartyIds.includes(child.id);
                    const rarity = normalizeRarity(child.rarity);
                    const meta = RARITY_META[rarity];
                    const passiveId = child.passiveSkill ?? ANIMAL_SPECIES[child.species].defaultPassive;
                    const passive = passiveId ? PASSIVE_SKILLS[passiveId] : null;
                    const totalChildHp = Math.round(child.maxHp * effectivePetHpMult) + gearBonusHp;
                    const totalChildAtk = Math.round(child.atk * effectivePetAtkMult) + gearBonusAtk;
                    const totalChildDef = Math.round(child.def * petStatMultiplier) + gearBonusDef;
                    const targetEnemyDef =
                      subTab === 'ENDLESS_TOWER' ? prepTowerFloor.maxDef : selectedBoss.def;
                    const targetDrPct =
                      subTab === 'ENDLESS_TOWER' ? 0 : selectedBoss.damageReductionPct ?? 0;
                    const effEnemyDef = getDefenderEffectiveDef(targetEnemyDef, passiveId);
                    const hitPreview = computeDungeonDamage(totalChildAtk, effEnemyDef, targetDrPct);
                    const canPierce = !hitPreview.usedMinimumFloor;
                    return (
                      <button
                        key={child.id}
                        type="button"
                        onClick={() => onTogglePartyMember(child.id)}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          selected
                            ? 'border-purple-600 bg-purple-50 ring-2 ring-purple-300/60'
                            : `${meta.cardClass} hover:brightness-98`
                        }`}
                      >
                        <AnimalSprite
                          species={child.species}
                          size={48}
                          rarity={rarity}
                          isBaby
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 justify-between">
                            <p className="font-display text-xs font-bold text-[#3B2818] truncate">
                              {child.name}
                            </p>
                            <span className={`shrink-0 rounded px-1 py-0.5 text-[9px] font-bold ${meta.badgeClass}`}>
                              {meta.shortLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#7A5E42] truncate">
                            {ANIMAL_SPECIES[child.species].nameTh} · Lv.{child.level ?? 1}
                          </p>
                          <p className="text-[11px] font-semibold text-[#4A3525] tabular-nums">
                            HP {formatCompactNumber(totalChildHp)} · ATK {formatCompactNumber(totalChildAtk)} · DEF {formatCompactNumber(totalChildDef)}
                          </p>
                          <p
                            className={`text-[10px] font-bold ${
                              canPierce ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {canPierce
                              ? `✓ ทะลุเกราะ (${formatCompactNumber(hitPreview.damage)}/ฮิต)`
                              : `⚠ ขั้นต่ำ 5% (${formatCompactNumber(hitPreview.damage)}/ฮิต)`}
                          </p>
                          {passive && (
                            <p className="text-[10px] font-semibold text-amber-800 truncate">
                              ★ {passive.nameTh}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right: Battle Launch Summary */}
          {subTab === 'ENDLESS_TOWER' ? (
            <aside className="rounded-3xl border border-rose-300 bg-[#FFFDF7] p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#3B2818]">
                  หอคอยชั้นที่ {prepTowerFloor.floor} / {TOWER_MAX_FLOORS}
                </h2>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    prepTowerFloor.isBossFloor
                      ? 'bg-gradient-to-r from-red-700 to-stone-900 text-amber-200 border border-red-400'
                      : 'bg-purple-100 text-purple-900 border border-purple-300'
                  }`}
                >
                  {prepTowerFloor.isBossFloor
                    ? 'บอสผู้พิทักษ์ทุก 10 ชั้น'
                    : `กองทัพ ${prepTowerFloor.waveSize} ตัว`}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#7A5E42]">{prepTowerFloor.zoneNameTh}</p>

              <div className="mt-4 flex flex-col items-center justify-center rounded-2xl border border-[#EFE3D2] bg-gradient-to-b from-[#231528] to-[#110C18] p-4 text-white">
                {prepTowerFloor.isBossFloor ? (
                  <div className="relative flex items-center gap-4">
                    <div className="pt-5">
                      <CharacterWithCosmetics
                        character={character}
                        size={82}
                        equippedAura={equippedAura}
                        equippedTitle={equippedTitle}
                        showNameplate
                      />
                    </div>
                    <span className="font-display text-sm font-bold text-amber-300">VS</span>
                    <div className="relative flex items-center justify-center">
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-red-600/65 via-black/75 to-rose-700/65 blur-md animate-aura-pulse"
                      />
                      <TowerMonsterSprite
                        spriteId="guardian"
                        isBoss
                        size={110}
                        className="relative z-10 animate-bob-soft"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {prepTowerFloor.enemies.map((mob) => (
                        <TowerMonsterSprite
                          key={mob.id}
                          spriteId={mob.spriteId}
                          size={54}
                          className="animate-bob-soft"
                        />
                      ))}
                    </div>
                    <p className="text-[11px] font-semibold text-rose-200">
                      ศัตรู {prepTowerFloor.waveSize} ตัวในฉากเดียว
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-2 text-xs text-[#4A3525]">
                <div className="flex justify-between gap-2">
                  <span>เป้าหมาย</span>
                  <span className="font-semibold text-[#3B2818] text-right">
                    {prepTowerFloor.titleTh}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>พลังศัตรูรวม</span>
                  <span className="font-bold text-rose-800">
                    HP {formatCompactNumber(prepTowerFloor.totalHp)} · ATK{' '}
                    {formatCompactNumber(prepTowerFloor.totalAtk)} · DEF{' '}
                    {formatCompactNumber(prepTowerFloor.maxDef)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>ทีมสัตว์เลี้ยง</span>
                  <span className="font-semibold text-[#3B2818]">
                    {activePartySource.length} / 3 ตัว
                  </span>
                </div>
                <div className="flex justify-between gap-2 tabular-nums">
                  <span>รางวัลเมื่อผ่านชั้น</span>
                  <span className="font-semibold text-amber-700 text-right">
                    สูงสุด +{formatCompactNumber(Math.min(BOSS_MAX_COIN_CAP, prepTowerFloor.rewardCoins * (hasGodSSSCoinBoostPrep ? 2 : 1)))} บาท
                    {prepTowerFloor.rewardEnhanceStones > 0
                      ? ` · +${prepTowerFloor.rewardEnhanceStones} หินตีบวก`
                      : ''}
                    {prepTowerFloor.rewardTowerPetBoxes > 0
                      ? ` · +${prepTowerFloor.rewardTowerPetBoxes} กล่องสุ่ม godS–godSSS!`
                      : ''}
                  </span>
                </div>
              </div>

              {prepTowerFloor.isBossFloor && (
                <div className="mt-3 rounded-xl border border-red-300 bg-gradient-to-r from-red-950 via-stone-950 to-rose-950 p-3 text-[11px] leading-relaxed text-amber-100">
                  <p className="font-bold text-amber-300">👑 สกิลบอสผู้พิทักษ์ชั้น {prepTowerFloor.floor}:</p>
                  <p className="mt-0.5">{prepTowerFloor.bossSkillsTh}</p>
                </div>
              )}

              <button
                type="button"
                disabled={activePartySource.length === 0}
                onClick={() => startTowerBattle(prepTowerFloor.floor)}
                className={`mt-5 inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                  activePartySource.length > 0
                    ? prepTowerFloor.isBossFloor
                      ? 'bg-gradient-to-r from-red-700 via-rose-700 to-stone-900 text-white hover:brightness-110 cursor-pointer'
                      : 'bg-purple-600 text-white hover:bg-purple-700 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                <Swords className="h-4 w-4" />
                <span>
                  {activePartySource.length === 0
                    ? 'กรุณาเลือกสัตว์เลี้ยงเข้าทีมก่อน'
                    : `เข้าท้าทายหอคอยชั้นที่ ${prepTowerFloor.floor}!`}
                </span>
              </button>
            </aside>
          ) : (
            <aside className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#3B2818]">
                  เตรียมพร้อมเข้าดันเจียน
                </h2>
                <div className="flex items-center gap-1.5">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${selectedBoss.isExtremeAbyss ? 'bg-rose-900 text-amber-200 border border-rose-400' : activeTierStyle.badgeClass}`}>
                    {selectedBoss.isExtremeAbyss ? 'อเวจีสุดโหด' : activeTierMeta.shortLabelTh}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      DIFFICULTY_STYLES[selectedBoss.difficulty].badgeClass
                    }`}
                  >
                    DEF {formatCompactNumber(selectedBoss.def)}
                  </span>
                </div>
              </div>
              <p className="mt-1 text-xs text-[#7A5E42]">
                ผู้ฝึกสัตว์: {character.name} · {selectedBoss.dungeonNameTh}
              </p>

              <div className="mt-4 flex items-center justify-center rounded-2xl border border-[#EFE3D2] bg-gradient-to-b from-[#2E2540] to-[#1E192B] p-5 text-white">
                <div className="flex items-center gap-4">
                  <div className="pt-6">
                    <CharacterWithCosmetics
                      character={character}
                      size={96}
                      equippedAura={equippedAura}
                      equippedTitle={equippedTitle}
                      showNameplate
                    />
                  </div>
                  <span className="font-display text-sm font-bold text-amber-300">VS</span>
                  <BossSprite bossId={selectedBaseBossId} size={96} />
                </div>
              </div>

              <div className="mt-4 space-y-2 text-xs text-[#4A3525]">
                <div className="flex justify-between gap-2">
                  <span>บอสประจำชั้น</span>
                  <span className="font-semibold text-[#3B2818] text-right">{selectedBoss.nameTh}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>ระดับความยาก</span>
                  <span className="font-bold text-purple-800 text-right">
                    {selectedBoss.isExtremeAbyss ? 'นรกอเวจีไร้ที่สิ้นสุด' : activeTierMeta.labelTh}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>พลังบอส</span>
                  <span className="font-bold text-rose-800">
                    HP {formatCompactNumber(selectedBoss.maxHp)} · ATK {formatCompactNumber(selectedBoss.atk)} · DEF {formatCompactNumber(selectedBoss.def)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>ทีมสัตว์เลี้ยง</span>
                  <span className="font-semibold text-[#3B2818]">{activePartySource.length} / 3 ตัว</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span>บัฟอุปกรณ์สวมใส่</span>
                  <span className="font-semibold text-emerald-700">
                    +{formatCompactNumber(gearBonusAtk)} ATK · +{formatCompactNumber(gearBonusDef)} DEF · +{formatCompactNumber(gearBonusHp)} HP
                  </span>
                </div>
                {shrineBonusPct > 0 && (
                  <div className="flex justify-between tabular-nums">
                    <span>พรรูปปั้นเทพเจ้าสัตว์เลี้ยง</span>
                    <span className="font-semibold text-amber-700">
                      +{shrineBonusPct}% สเตตัส
                    </span>
                  </div>
                )}
                {remainingEntriesForSelected !== null && (
                  <div className="flex justify-between tabular-nums">
                    <span>สิทธิ์วันนี้ ({activeTierMeta.shortLabelTh})</span>
                    <span
                      className={`font-bold ${
                        remainingEntriesForSelected > 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      เหลือสิทธิ์: {remainingEntriesForSelected}/{DAILY_DUNGEON_MAX_ENTRIES} ครั้ง
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2 tabular-nums">
                  <span>เงินรางวัลสูงสุด/รอบ</span>
                  <span className="font-semibold text-amber-700 text-right">
                    สูงสุด +{formatCompactNumber(Math.min(BOSS_MAX_COIN_CAP, selectedBoss.rewardCoins * (hasGodSSSCoinBoostPrep ? 2 : 1)))} บาท
                    {selectedBoss.dropGearTier ? ` · เกียร์ Lv.${selectedBoss.dropGearTier}` : ''}
                    {selectedBoss.rewardDragonPotions
                      ? ` · +${selectedBoss.rewardDragonPotions} น้ำยามังกร`
                      : ''}
                    {selectedBoss.rewardSacredPotions
                      ? ` · +${selectedBoss.rewardSacredPotions} น้ำยาศักดิ์สิทธิ์`
                      : ''}
                    {selectedBoss.rewardGodEssence
                      ? ` · +${selectedBoss.rewardGodEssence} แก่นแท้เทพเจ้า`
                      : ''}
                    {selectedBoss.rewardChronoCrystals
                      ? ` · +${selectedBoss.rewardChronoCrystals} ผลึกกาลเวลา`
                      : ''}
                    {selectedBoss.rewardCosmicHearts
                      ? ` · +${selectedBoss.rewardCosmicHearts} หัวใจจักรวาล`
                      : ''}
                  </span>
                </div>
                {selectedBoss.rareLandItemLabelTh && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">
                    🎁 {selectedBoss.rareLandItemLabelTh}
                  </p>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-[#EADBC8] bg-[#FAF4EA] p-3 text-[11px] leading-relaxed text-[#5C4028] space-y-1">
                <p className="font-bold text-[#3B2818]">กติกาต่อสู้ (ขั้นต่ำ 5% ATK หรือ ATK − DEF×0.8):</p>
                {selectedBoss.skillDescTh ? (
                  <p>• สกิลพิเศษ: <strong>{selectedBoss.skillDescTh}</strong></p>
                ) : (
                  <p>• ทุกๆ <strong>3 เทิร์น</strong> บอสจะปล่อยท่าไม้ตายรุนแรง</p>
                )}
                {selectedBoss.isEquipmentDungeon && (
                  <p>• หักสิทธิ์เฉพาะ <strong>{activeTierMeta.labelTh}</strong> 1 ครั้งเมื่อเข้าสู้ (แยกโควต้า 5/5 ต่อระดับ)</p>
                )}
                <p>• เงินรางวัลดรอปสูงสุดไม่เกิน <strong>10,000 บาท/รอบ</strong> · คลิกตัวละครในสนามเพื่อสลับตัวรับดาเมจได้</p>
              </div>

              <button
                type="button"
                disabled={!canEnterSelectedBoss}
                onClick={startBattle}
                className={`mt-5 inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  canEnterSelectedBoss
                    ? selectedBoss.isExtremeAbyss
                      ? 'bg-gradient-to-r from-rose-700 via-red-700 to-purple-900 text-white hover:brightness-110 cursor-pointer'
                      : 'bg-purple-600 text-white hover:bg-purple-700 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                <Swords className="h-4 w-4" />
                <span>
                  {remainingEntriesForSelected === 0
                    ? `หมดสิทธิ์${activeTierMeta.shortLabelTh}วันนี้ (0/5)`
                    : remainingEntriesForSelected !== null
                    ? `เข้าต่อสู้ ${activeTierMeta.shortLabelTh}! (${remainingEntriesForSelected}/${DAILY_DUNGEON_MAX_ENTRIES})`
                    : selectedBoss.isExtremeAbyss
                    ? `เข้าท้าทาย ${selectedBoss.nameTh}!`
                    : `เข้าสู่ ${selectedBoss.dungeonNameTh} [${activeTierMeta.shortLabelTh}]!`}
                </span>
              </button>
            </aside>
          )}
        </div>
      ) : (
        /* Active 2.5D Dungeon Combat Arena */
        <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-7 shadow-sm space-y-5">
          {/* Arena Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[#3B2818]">
                    {isTowerMode ? currentTowerFloor.titleTh : selectedBoss.nameTh}
                  </h2>
                  {isTowerMode ? (
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        currentTowerFloor.isBossFloor
                          ? 'bg-gradient-to-r from-red-700 to-stone-900 text-amber-200 border border-red-400'
                          : 'bg-purple-100 text-purple-900 border border-purple-300'
                      }`}
                    >
                      หอคอยชั้น {currentTowerFloor.floor}/{TOWER_MAX_FLOORS}
                    </span>
                  ) : (
                    <>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          TIER_UI_STYLES[selectedBossTier].badgeClass
                        }`}
                      >
                        {DUNGEON_TIERS[selectedBossTier].labelTh}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          DIFFICULTY_STYLES[selectedBoss.difficulty].badgeClass
                        }`}
                      >
                        {selectedBoss.difficulty}
                      </span>
                      {remainingEntriesForSelected !== null && (
                        <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-950 tabular-nums">
                          เหลือสิทธิ์{DUNGEON_TIERS[selectedBossTier].shortLabelTh} {remainingEntriesForSelected}/{DAILY_DUNGEON_MAX_ENTRIES}
                        </span>
                      )}
                    </>
                  )}
                </div>
                <p className="text-xs text-[#7A5E42]">
                  {isTowerMode ? currentTowerFloor.zoneNameTh : selectedBoss.subtitleTh}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                clearRescueTimers();
                setSecretRescueState(null);
                setPhase('PREP');
              }}
              className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              กลับหน้าเตรียมทีม
            </button>
          </div>

          {/* 2.5D Stone Dungeon Stage with Heavy VFX (Screen Shake, Flash, Canvas Particles, Floating Damage) */}
          <div
            className={`relative overflow-hidden rounded-3xl border-2 p-5 sm:p-8 text-white transition-colors duration-200 ${
              shakeIntensity === 'heavy'
                ? 'animate-battle-shake-heavy'
                : shakeIntensity === 'light'
                ? 'animate-battle-shake-light'
                : ''
            } ${
              secretRescueState
                ? 'border-amber-300 bg-gradient-to-b from-[#451A03] via-[#581C87] to-[#1E1B4B] ring-2 ring-amber-300/80'
                : bossUltPulse || isBossEnraged
                ? 'border-rose-500 bg-gradient-to-b from-[#5B1726] via-[#3A1424] to-[#1D1220]'
                : 'border-[#3E3554] bg-gradient-to-b from-[#332B47] via-[#272038] to-[#1D182B]'
            }`}
          >
            {/* Flash Light Overlay on Crit / Boss Ultimate */}
            {flashState && (
              <div
                key={flashState.nonce}
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 z-30 animate-screen-flash ${
                  flashState.tone === 'gold'
                    ? 'bg-gradient-to-r from-amber-300/45 via-yellow-200/55 to-amber-400/45'
                    : flashState.tone === 'purple'
                    ? 'bg-gradient-to-r from-purple-600/45 via-fuchsia-500/45 to-rose-600/45'
                    : 'bg-gradient-to-r from-rose-600/50 via-red-500/55 to-orange-500/45'
                }`}
              />
            )}

            {/* Secret Rescue Hero In-Arena Descent & Rainbow Annihilation Beam */}
            {secretRescueState && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-25 flex items-center justify-center"
              >
                <div className="absolute left-[18%] sm:left-[26%] top-1/2 -translate-y-1/2 animate-divine-cutin">
                  <MahathepBankSprite
                    size={136}
                    firingBeam={secretRescueState.stage === 'BEAM'}
                  />
                </div>
                {secretRescueState.stage === 'BEAM' && (
                  <div
                    className="animate-divine-beam absolute left-[32%] right-[12%] top-1/2 -translate-y-1/2 h-16 sm:h-24 rounded-full shadow-[0_0_48px_rgba(253,224,71,0.95)]"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(253,224,71,0.92), #FFFFFF, #FB7185, #C084FC, #38BDF8, rgba(253,224,71,0.92))',
                    }}
                  />
                )}
              </div>
            )}

            {/* 60FPS Particle Explosions, Laser Beams & Shockwave Rings */}
            <BattleVfxCanvas bursts={vfxBursts} />

            {/* Floating Damage Numbers Layer */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
              {floatingDmgs.map((d) => {
                const leftBase = d.target === 'boss' ? 75 : 26;
                const leftPct = Math.max(12, Math.min(88, leftBase + (d.xOffsetPct - 50) * 0.45));
                const topPx = 110 + d.yOffsetPx;
                const animClass =
                  d.kind === 'rainbow_crit'
                    ? 'animate-dmg-rainbow-crit'
                    : d.kind === 'crit'
                    ? 'animate-dmg-crit'
                    : d.kind === 'poison'
                    ? 'animate-dmg-poison'
                    : 'animate-dmg-normal';
                const colorClass =
                  d.kind === 'rainbow_crit'
                    ? 'rainbow-cosmic-text text-3xl sm:text-5xl font-black drop-shadow-[0_4px_20px_rgba(253,224,71,0.98)]'
                    : d.kind === 'crit'
                    ? 'text-yellow-300 text-2xl sm:text-4xl font-black drop-shadow-[0_3px_12px_rgba(250,204,21,0.95)]'
                    : d.kind === 'poison'
                    ? 'text-purple-300 text-lg sm:text-2xl font-extrabold drop-shadow-[0_2px_10px_rgba(168,85,247,0.9)]'
                    : d.kind === 'heal'
                    ? 'text-emerald-300 text-lg sm:text-2xl font-extrabold drop-shadow-[0_2px_10px_rgba(16,185,129,0.85)]'
                    : 'text-white text-xl sm:text-2xl font-extrabold drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]';

                return (
                  <div
                    key={d.id}
                    style={{ left: `${leftPct}%`, top: `${topPx}px` }}
                    className={`absolute flex flex-col items-center whitespace-nowrap select-none tabular-nums ${animClass}`}
                  >
                    {d.subLabel && (
                      <span
                        className={`text-[10px] sm:text-xs font-black tracking-wide uppercase ${
                          d.kind === 'rainbow_crit'
                            ? 'text-amber-200 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]'
                            : d.kind === 'crit'
                            ? 'text-amber-200'
                            : d.kind === 'poison'
                            ? 'text-fuchsia-200'
                            : d.kind === 'heal'
                            ? 'text-emerald-200'
                            : 'text-rose-200'
                        }`}
                      >
                        {d.subLabel}
                      </span>
                    )}
                    <span
                      className={colorClass}
                      style={
                        d.kind === 'rainbow_crit'
                          ? undefined
                          : { WebkitTextStroke: '1px rgba(15,10,20,0.65)' }
                      }
                    >
                      {d.text}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1.08fr_auto_1fr] items-center gap-6">
              {/* Player's Offspring Team (with Switch Tank Selector) */}
              <div
                className={`space-y-2.5 transition-transform duration-150 ${
                  teamHitPulse ? '-translate-x-2' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-purple-200">
                    ทีมสัตว์เลี้ยง ({party.filter((u) => u.hp > 0).length}/{party.length} ตัว) · รุมตีพร้อมกัน
                  </p>
                  <span className="text-[11px] text-amber-200">
                    คลิกการ์ดเพื่อสลับตัวรับดาเมจ
                  </span>
                </div>
                <div className="space-y-2.5">
                  {party.map((unit) => {
                    const hpPct = Math.max(0, Math.round((unit.hp / unit.maxHp) * 100));
                    const isDead = unit.hp <= 0;
                    const isTank = !isDead && tankUnitId === unit.id;
                    const isStunned = !isDead && (unit.stunTurns ?? 0) > 0;
                    const isDefBroken = !isDead && (unit.defBreakTurns ?? 0) > 0;
                    const isAtkDebuffed = !isDead && (unit.atkDebuffTurns ?? 0) > 0;
                    const isCorroded = !isDead && (unit.corrodeTurns ?? 0) > 0;
                    const isDispelled = !isDead && (unit.dispelledTurns ?? 0) > 0;
                    const passive = unit.passiveSkill ? PASSIVE_SKILLS[unit.passiveSkill] : null;
                    const rarity = normalizeRarity(unit.rarity);
                    const meta = RARITY_META[rarity];
                    const targetDef = isTowerMode
                      ? currentTowerFloor.maxDef ?? 0
                      : selectedBoss.def ?? 0;
                    const targetDrPct = isTowerMode ? 0 : selectedBoss.damageReductionPct ?? 0;
                    const effTargetDef = getDefenderEffectiveDef(targetDef, unit.passiveSkill);
                    const baseAtkToUse =
                      (unit.dispelledTurns ?? 0) > 0 ? unit.dispelledAtk ?? unit.atk : unit.atk;
                    const effUnitAtk = Math.round(
                      baseAtkToUse *
                        ((unit.atkDebuffTurns ?? 0) > 0
                          ? Math.max(0.1, 1 - (unit.atkDebuffPct ?? 25) / 100)
                          : 1)
                    );
                    const hitRes = computeDungeonDamage(effUnitAtk, effTargetDef, targetDrPct);
                    const canPierceDef = !hitRes.usedMinimumFloor;
                    return (
                      <button
                        key={unit.id}
                        type="button"
                        disabled={isDead || isBossTurn || phase !== 'BATTLE'}
                        onClick={() => {
                          if (!isDead && phase === 'BATTLE') {
                            setTankUnitId(unit.id);
                          }
                        }}
                        className={`w-full flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                          isDead
                            ? 'border-white/10 bg-black/30 opacity-45 cursor-not-allowed'
                            : isTank
                            ? 'border-amber-400 bg-amber-500/20 ring-2 ring-amber-400/50 cursor-pointer'
                            : 'border-white/15 bg-white/10 hover:bg-white/15 cursor-pointer'
                        }`}
                      >
                        <AnimalSprite
                          species={unit.species}
                          size={48}
                          rarity={rarity}
                          isBaby
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-display font-semibold truncate flex items-center gap-1.5">
                              <span className="truncate">{unit.name}</span>
                              <span className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-bold ${meta.badgeClass}`}>
                                {meta.shortLabel}
                              </span>
                            </span>
                            <span className="tabular-nums text-emerald-200 shrink-0 font-bold">
                              {formatCompactNumber(unit.hp)}/{formatCompactNumber(unit.maxHp)}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="rounded bg-white/10 px-1.5 py-0.5 text-amber-100 tabular-nums font-semibold">
                              ATK {formatCompactNumber(unit.atk)} · DEF {formatCompactNumber(unit.def)}
                            </span>
                            {isTank ? (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 font-bold text-amber-950">
                                <Shield className="h-2.5 w-2.5" />
                                ตัวรับดาเมจ
                              </span>
                            ) : (
                              !isDead && (
                                <span className="rounded bg-white/15 px-1.5 py-0.5 text-white/80">
                                  สลับมารับดาเมจ
                                </span>
                              )
                            )}
                            {isStunned && (
                              <span
                                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-bold ${
                                  unit.isFrozen
                                    ? 'bg-cyan-300 text-cyan-950'
                                    : 'bg-yellow-400 text-yellow-950'
                                }`}
                              >
                                <Zap className="h-2.5 w-2.5" />
                                {unit.isFrozen ? '❄️ แช่แข็ง (ข้าม 1 เทิร์น)' : 'มึนงง (ข้าม 1 เทิร์น)'}
                              </span>
                            )}
                            {isDefBroken && (
                              <span className="rounded bg-rose-500/70 px-1.5 py-0.5 font-bold text-white">
                                DEF -{unit.defDebuffPct ?? 25}%
                              </span>
                            )}
                            {isAtkDebuffed && (
                              <span className="rounded bg-purple-700 px-1.5 py-0.5 font-bold text-white">
                                ATK -{unit.atkDebuffPct ?? 25}%
                              </span>
                            )}
                            {isCorroded && (
                              <span className="rounded bg-rose-700 px-1.5 py-0.5 font-bold text-amber-100">
                                พิษกัดกร่อน
                              </span>
                            )}
                            {isDispelled && (
                              <span className="rounded bg-black/60 px-1.5 py-0.5 font-bold text-fuchsia-200">
                                ถูกล้างบัฟ
                              </span>
                            )}
                            <span
                              className={`rounded px-1.5 py-0.5 font-semibold ${
                                canPierceDef
                                  ? 'bg-emerald-500/30 text-emerald-200'
                                  : 'bg-amber-500/30 text-amber-200'
                              }`}
                            >
                              {canPierceDef
                                ? `เจาะ DEF (${formatCompactNumber(hitRes.damage)}/ฮิต)`
                                : `ขั้นต่ำ 5% (${formatCompactNumber(hitRes.damage)}/ฮิต)`}
                            </span>
                            {passive && (
                              <span className="text-amber-200 truncate">★ {passive.nameTh}</span>
                            )}
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-black/40">
                            <div
                              className="h-full rounded-full bg-emerald-400 transition-[width] duration-200"
                              style={{ width: `${hpPct}%` }}
                            />
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Center VS divider */}
              <div className="hidden md:flex flex-col items-center justify-center px-2">
                <span className="font-display text-lg font-bold text-amber-300">VS</span>
              </div>

              {/* Right: Multi-Monster Wave OR Giant Guardian / Dungeon Boss */}
              {isTowerMode && !currentTowerFloor.isBossFloor ? (
                <div
                  className={`flex flex-col items-center space-y-3 transition-transform duration-150 ${
                    bossHitPulse ? 'translate-x-2 scale-[0.98]' : ''
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs font-semibold">
                    <span className="text-amber-200">
                      กองทัพมอนสเตอร์ ({towerEnemies.filter((e) => e.hp > 0).length}/{towerEnemies.length} ตัว)
                    </span>
                    <span className="text-[11px] text-rose-200">
                      คลิกตัวมอนสเตอร์เพื่อล็อกเป้าโจมตี
                    </span>
                  </div>

                  <div
                    className={`grid w-full gap-2.5 ${
                      towerEnemies.length <= 3
                        ? 'grid-cols-1 sm:grid-cols-3'
                        : 'grid-cols-2 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {towerEnemies.map((mob) => {
                      const mobAlive = mob.hp > 0;
                      const mobPct = Math.max(0, Math.round((mob.hp / mob.maxHp) * 100));
                      const isFocused = mobAlive && focusedEnemyId === mob.id;
                      return (
                        <button
                          key={mob.id}
                          type="button"
                          disabled={!mobAlive || isBossTurn || phase !== 'BATTLE'}
                          onClick={() => mobAlive && setFocusedEnemyId(mob.id)}
                          className={`flex flex-col items-center rounded-2xl border p-2.5 text-center transition-all ${
                            !mobAlive
                              ? 'border-white/10 bg-black/35 opacity-35 cursor-not-allowed'
                              : isFocused
                              ? 'border-amber-400 bg-rose-950/60 ring-2 ring-amber-400/75 cursor-pointer'
                              : 'border-white/15 bg-white/10 hover:bg-white/15 cursor-pointer'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between text-[10px]">
                            <span className="font-bold text-amber-200 truncate">
                              {isFocused ? '🎯 เป้าหลัก' : mobAlive ? 'พร้อมสู้' : 'กำจัดแล้ว'}
                            </span>
                            <span className="tabular-nums text-rose-200 font-semibold shrink-0">
                              ATK {formatCompactNumber(mob.atk)} · DEF {formatCompactNumber(mob.def)}
                            </span>
                          </div>
                          <TowerMonsterSprite
                            spriteId={mob.spriteId}
                            size={66}
                            className={`my-1 ${mobAlive ? 'animate-bob-soft' : 'grayscale'}`}
                          />
                          <p className="w-full truncate text-[11px] font-bold text-white">
                            {mob.nameTh}
                          </p>
                          <p className="text-[10px] font-bold text-rose-200 tabular-nums">
                            {formatCompactNumber(mob.hp)}/{formatCompactNumber(mob.maxHp)}
                          </p>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
                            <div
                              className="h-full rounded-full bg-rose-500 transition-[width] duration-200"
                              style={{ width: `${mobPct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : isTowerMode && currentTowerFloor.isBossFloor ? (
                (() => {
                  const bossMob = towerEnemies[0];
                  const curHp = bossMob?.hp ?? bossHp;
                  const maxMobHp = bossMob?.maxHp ?? currentTowerFloor.totalHp;
                  return (
                    <div
                      className={`flex flex-col items-center text-center transition-transform duration-150 ${
                        bossHitPulse ? 'translate-x-2 scale-95' : ''
                      }`}
                    >
                      <div className="w-full max-w-[300px] space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold gap-2">
                          <span className="text-amber-200 truncate">{currentTowerFloor.titleTh}</span>
                          <span className="tabular-nums text-rose-200 font-bold shrink-0">
                            {formatCompactNumber(curHp)}/{formatCompactNumber(maxMobHp)} HP
                          </span>
                        </div>
                        <div className="h-3.5 w-full overflow-hidden rounded-full bg-black/55 border border-red-400/50">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 transition-[width] duration-200"
                            style={{
                              width: `${Math.max(0, Math.round((curHp / maxMobHp) * 100))}%`,
                            }}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                          <span className="text-amber-200 font-semibold">
                            ชาร์จท่าไม้ตายหมู่บอส (×{activeUltMult}):
                          </span>
                          <div className="flex items-center gap-1">
                            {Array.from({ length: activeUltEvery }, (_, idx) => (
                              <span
                                key={idx}
                                className={`h-2.5 w-6 rounded-full border ${
                                  idx < chargeStep
                                    ? 'bg-red-600 border-amber-300'
                                    : 'bg-black/40 border-white/20'
                                }`}
                              />
                            ))}
                            <span className="ml-1 tabular-nums text-white/90 font-bold">
                              {chargeStep}/{activeUltEvery}
                            </span>
                          </div>
                        </div>

                        <div className="inline-flex items-center justify-center gap-1 rounded-lg bg-black/60 border border-red-500/60 px-2.5 py-1 text-[10px] font-semibold text-rose-100 tabular-nums">
                          <Zap className="h-3 w-3 text-red-400 shrink-0" />
                          <span>
                            ATK {formatCompactNumber(currentTowerFloor.totalAtk)} · DEF {formatCompactNumber(currentTowerFloor.maxDef)} · ไม้ตายหมู่ ×{activeUltMult}
                          </span>
                        </div>

                        {activeTowerBossSkill && (
                          <div className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-950/85 border border-amber-400/70 px-2.5 py-1 text-[10px] font-bold text-amber-200">
                            <Sparkles className="h-3 w-3 text-amber-300 shrink-0" />
                            <span>
                              สกิลผู้พิทักษ์: {TOWER_BOSS_SPECIAL_SKILLS[activeTowerBossSkill].shortLabelTh} ({TOWER_BOSS_SPECIAL_SKILLS[activeTowerBossSkill].descTh})
                            </span>
                          </div>
                        )}

                        {isUltimateNextTurn && curHp > 0 && phase === 'BATTLE' && (
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-red-700/95 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-white animate-pulse">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                            <span>เทิร์นหน้าบอสปล่อยท่าไม้ตายหมู่ ×{activeUltMult}!</span>
                          </div>
                        )}
                      </div>

                      {/* Giant Tower Guardian Boss with Crimson/Black Aura */}
                      <div className="relative mt-4 flex items-center justify-center">
                        {curHp > 0 && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-5 rounded-full bg-gradient-to-tr from-red-600/70 via-black/85 to-rose-700/70 blur-md opacity-90 animate-aura-pulse"
                          />
                        )}
                        <TowerMonsterSprite
                          spriteId="guardian"
                          isBoss
                          size={188}
                          className={`relative z-10 ${curHp > 0 ? 'animate-bob-soft' : 'opacity-40'}`}
                        />
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div
                  className={`flex flex-col items-center text-center transition-transform duration-150 ${
                    bossHitPulse ? 'translate-x-2 scale-95' : ''
                  }`}
                >
                  <div className="w-full max-w-[290px] space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold gap-2">
                      <span className="text-rose-200 truncate">{selectedBoss.nameTh}</span>
                      <span className="tabular-nums text-rose-100 font-bold shrink-0">
                        {formatCompactNumber(bossHp)}/{formatCompactNumber(selectedBoss.maxHp)} HP
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-black/45 border border-white/15">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-[width] duration-200"
                        style={{
                          width: `${Math.max(0, Math.round((bossHp / selectedBoss.maxHp) * 100))}%`,
                        }}
                      />
                    </div>

                    {/* Ultimate Charge Gauge */}
                    <div className="flex items-center justify-between gap-2 text-[11px] pt-0.5">
                      <span className="text-amber-200 font-semibold">
                        ชาร์จท่าไม้ตายบอส (×{selectedBoss.ultimateMultiplier}):
                      </span>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: selectedBoss.ultimateEveryTurns }, (_, idx) => (
                          <span
                            key={idx}
                            className={`h-2.5 w-6 rounded-full border ${
                              idx < chargeStep
                                ? 'bg-rose-500 border-amber-300'
                                : 'bg-black/40 border-white/20'
                            }`}
                          />
                        ))}
                        <span className="ml-1 tabular-nums text-white/90 font-bold">
                          {chargeStep}/{selectedBoss.ultimateEveryTurns}
                        </span>
                      </div>
                    </div>

                    {selectedBoss.skillTitleTh && (
                      <div className="inline-flex items-center justify-center gap-1 rounded-lg bg-amber-950/75 border border-amber-400/50 px-2.5 py-1 text-[10px] font-semibold text-amber-200">
                        <Zap className="h-3 w-3 text-amber-300 shrink-0" />
                        <span>{selectedBoss.skillTitleTh}: {selectedBoss.skillDescTh}</span>
                      </div>
                    )}

                    {isBossEnraged && bossHp > 0 && (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 border border-yellow-300 px-3 py-1 text-[11px] font-bold text-white animate-pulse">
                        <Flame className="h-3.5 w-3.5 text-yellow-300 shrink-0" />
                        <span>โหมดคลั่ง! ATK ×2 & ดูดเลือดทุกครั้งที่โจมตี</span>
                      </div>
                    )}

                    <div className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-950/80 border border-rose-400/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200 tabular-nums">
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                      <span>
                        ATK {formatCompactNumber(selectedBoss.atk)} · DEF {formatCompactNumber(selectedBoss.def)}
                        {(selectedBoss.damageReductionPct ?? 0) > 0
                          ? ` · ลดดาเมจ ${selectedBoss.damageReductionPct}%`
                          : ''}
                        {selectedBoss.hasAbyssalDebuffs ? ' + สะท้อน 12%' : ''}
                      </span>
                    </div>

                    {isUltimateNextTurn && bossHp > 0 && phase === 'BATTLE' && (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-white animate-pulse">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        <span>
                          เทิร์นหน้าบอสจะปล่อยท่าไม้ตาย{selectedBoss.isUltimateAoe ? 'หมู่' : ''} ×{selectedBoss.ultimateMultiplier}!
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="relative mt-4 flex items-center justify-center">
                    {(selectedBoss.isExtremeAbyss ||
                      selectedBoss.hasAbyssalDebuffs ||
                      selectedBossTier === 'nightmare' ||
                      selectedBossTier === 'abyssal' ||
                      selectedBossTier === 'ragnarok' ||
                      selectedBossTier === 'transcendence') &&
                      bossHp > 0 && (
                        <div
                          aria-hidden="true"
                          className={`pointer-events-none absolute -inset-3 rounded-full blur-md opacity-70 animate-aura-pulse ${
                            selectedBossTier === 'transcendence' ||
                            selectedBossTier === 'cosmic_creator' ||
                            selectedBaseBossId === 'extreme_abyss_5'
                              ? 'bg-gradient-to-tr from-purple-500/45 via-rose-500/45 to-amber-400/50'
                              : selectedBossTier === 'ragnarok' ||
                                selectedBossTier === 'void_monarch' ||
                                selectedBaseBossId === 'extreme_abyss_4'
                              ? 'bg-gradient-to-tr from-indigo-600/45 to-purple-500/45'
                              : 'bg-gradient-to-tr from-rose-600/45 to-amber-500/40'
                          }`}
                        />
                      )}
                    <BossSprite
                      bossId={selectedBaseBossId}
                      size={150}
                      className={`relative z-10 ${bossHp > 0 ? 'animate-bob-soft' : 'opacity-40'}`}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Victory / Defeat Result OR Combat Controls */}
          {phase === 'VICTORY' ? (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-emerald-950">
                {isTowerMode
                  ? `ชัยชนะ! ผ่านหอคอยชั้นที่ ${currentTowerFloor.floor} (${currentTowerFloor.titleTh}) แล้ว`
                  : `ชัยชนะ! ปราบ ${selectedBoss.nameTh} (${selectedBoss.isExtremeAbyss ? 'นรกอเวจีไร้ที่สิ้นสุด' : DUNGEON_TIERS[selectedBossTier].labelTh}) สำเร็จ`}
              </h3>
              {rescuedThisBattle && (
                <div className="mx-auto mt-3 flex max-w-lg items-center justify-center gap-3 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-[#2E1065] via-[#701A75] to-[#78350F] px-4 py-2.5 text-left text-amber-100 shadow-md">
                  <MahathepBankSprite size={48} className="shrink-0" />
                  <div>
                    <p className="font-display text-xs font-extrabold text-amber-300">
                      ⚡ ปาฏิหาริย์แห่งมหาเทพ! (999,999,999 CRITICAL!)
                    </p>
                    <p className="text-xs font-bold text-white">
                      ผ่านด่านโดยการช่วยเหลือจาก มหาเทพแบงค์สุดหล่อ
                    </p>
                  </div>
                </div>
              )}
              <p className="mt-1 text-sm text-emerald-900 tabular-nums">
                ได้รับ +
                {formatCompactNumber(
                  lastDrops.actualCoins ??
                    Math.min(
                      BOSS_MAX_COIN_CAP,
                      (isTowerMode ? currentTowerFloor.rewardCoins : selectedBoss.rewardCoins) *
                        (lastDrops.coinMultiplier || 1)
                    )
                )}{' '}
                บาท
                {lastDrops.coinMultiplier > 1 && (
                  <span className="font-bold text-fuchsia-700"> (โบนัส godSSS ×2 · เพดาน 10,000!)</span>
                )}{' '}
                · +{isTowerMode ? (currentTowerFloor.isBossFloor ? 5 : 1) : selectedBoss.rewardPotions} น้ำยาผสมพันธุ์
                {lastDrops.enhanceStones > 0 && (
                  <span className="font-bold text-sky-800">
                    {' '}
                    · +{lastDrops.enhanceStones} หินตีบวก!
                  </span>
                )}
                {lastDrops.advEnhanceStones > 0 && (
                  <span className="font-bold text-fuchsia-800">
                    {' '}
                    · +{lastDrops.advEnhanceStones} หินตีบวกขั้นสูงสุด!
                  </span>
                )}
                {lastDrops.dragonPotions > 0 && (
                  <span className="font-bold text-amber-800">
                    {' '}
                    · +{lastDrops.dragonPotions} น้ำยามังกร!
                  </span>
                )}
                {lastDrops.sacredPotions > 0 && (
                  <span className="font-bold text-rose-700">
                    {' '}
                    · +{lastDrops.sacredPotions} น้ำยาศักดิ์สิทธิ์!
                  </span>
                )}
                {lastDrops.godEssence > 0 && (
                  <span className="font-bold text-amber-700">
                    {' '}
                    · +{lastDrops.godEssence} แก่นแท้เทพเจ้า!
                  </span>
                )}
                {lastDrops.chronoCrystals > 0 && (
                  <span className="font-bold text-purple-800">
                    {' '}
                    · +{lastDrops.chronoCrystals} ผลึกแห่งกาลเวลา!
                  </span>
                )}
                {lastDrops.cosmicHearts > 0 && (
                  <span className="font-bold text-pink-700">
                    {' '}
                    · +{lastDrops.cosmicHearts} หัวใจจักรวาล!
                  </span>
                )}
                {(lastDrops.towerPetBoxes ?? 0) > 0 && (
                  <span className="font-bold text-rose-700">
                    {' '}
                    · +{lastDrops.towerPetBoxes} กล่องสุ่มสัตว์เลี้ยง godS–godSSS!
                  </span>
                )}
              </p>

              {isTowerMode && lastHatchedBoxPet && (
                <div className="mx-auto mt-3 flex max-w-md items-center justify-center gap-3 rounded-2xl border-2 border-amber-400 bg-white p-3 text-left shadow-sm">
                  <AnimalSprite
                    species={lastHatchedBoxPet.species}
                    size={48}
                    rarity={lastHatchedBoxPet.rarity}
                    isBaby
                  />
                  <div>
                    <p className="text-[11px] font-bold text-rose-700">
                      🎁 ได้รับสัตว์เลี้ยงระดับ {lastHatchedBoxPet.rarity}!
                    </p>
                    <p className="font-display text-xs font-bold text-[#3B2818]">
                      {lastHatchedBoxPet.name} ({ANIMAL_SPECIES[lastHatchedBoxPet.species].nameTh})
                    </p>
                    <p className="text-[11px] font-semibold text-[#5C4028] tabular-nums">
                      ATK {formatCompactNumber(lastHatchedBoxPet.atk)} · HP {formatCompactNumber(lastHatchedBoxPet.maxHp)}
                    </p>
                  </div>
                </div>
              )}

              {lastDrops.gearDefIds.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {lastDrops.gearDefIds.map((defId) => {
                    const def = EQUIPMENT_ITEMS[defId];
                    if (!def) return null;
                    const meta = GEAR_RARITY_META[def.rarity];
                    return (
                      <div
                        key={defId}
                        className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left ${meta.cardClass}`}
                      >
                        <GearSprite defId={def.id} size={38} />
                        <div>
                          <p className="font-display text-xs font-bold text-[#3B2818]">
                            ได้อุปกรณ์: {def.nameTh}
                          </p>
                          <p className="text-[11px] font-semibold text-[#5C4028] tabular-nums">
                            {def.rarity} ·{' '}
                            {def.bonusAtk > 0
                              ? `+${formatCompactNumber(def.bonusAtk)} ATK`
                              : `+${formatCompactNumber(def.bonusDef)} DEF / +${formatCompactNumber(def.bonusHp)} HP`}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {Object.keys(lastDrops.materials).length > 0 && (
                <p className="mt-2 text-xs font-bold text-emerald-800">
                  🎁 ไอเทมขยายพื้นที่หายาก:{' '}
                  {MATERIAL_ORDER.filter((m) => (lastDrops.materials[m] ?? 0) > 0)
                    .map((m) => `${MATERIALS[m].nameTh} +${lastDrops.materials[m]}`)
                    .join(', ')}
                </p>
              )}

              <div className="mt-4 flex flex-wrap justify-center gap-3">
                {isTowerMode && towerPetBoxes > 0 && onOpenTowerPetBox && (
                  <button
                    type="button"
                    onClick={handleOpenPetBoxClick}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 via-rose-600 to-purple-700 px-5 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110 cursor-pointer"
                  >
                    <Gift className="h-4 w-4" />
                    <span>เปิดกล่องสุ่ม godS–godSSS! ({towerPetBoxes})</span>
                  </button>
                )}
                {isTowerMode && currentTowerFloor.floor < TOWER_MAX_FLOORS && (
                  <button
                    type="button"
                    onClick={() => startTowerBattle(currentTowerFloor.floor + 1)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-purple-600 px-5 py-2 text-xs font-bold text-white hover:bg-purple-700 cursor-pointer"
                  >
                    <span>ลุยชั้นถัดไป (ชั้น {currentTowerFloor.floor + 1})</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
                {lastDrops.gearDefIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('PREP');
                      setSubTab('GEAR');
                    }}
                    className="min-h-[42px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-400 cursor-pointer"
                  >
                    ไปสวมใส่อุปกรณ์ใหม่
                  </button>
                )}
                {(lastDrops.enhanceStones > 0 || lastDrops.advEnhanceStones > 0 || lastDrops.gearDefIds.length > 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPhase('PREP');
                      setSubTab('BLACKSMITH');
                    }}
                    className="min-h-[42px] rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer"
                  >
                    ไปโรงตีเหล็ก (ตีบวก +1 ถึง +20)
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    !isTowerMode &&
                    remainingEntriesForSelected !== null &&
                    remainingEntriesForSelected <= 0
                  }
                  onClick={() =>
                    isTowerMode ? startTowerBattle(currentTowerFloor.floor) : startBattle()
                  }
                  className="min-h-[42px] rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-stone-300 disabled:text-stone-500 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isTowerMode
                    ? `ฟาร์มชั้น ${currentTowerFloor.floor} ซ้ำ`
                    : remainingEntriesForSelected === 0
                    ? 'หมดสิทธิ์วันนี้แล้ว (0/5)'
                    : 'ท้าสู้บอสนี้อีกครั้ง'}
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('PREP')}
                  className="min-h-[42px] rounded-xl border border-emerald-300 bg-white px-5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  {isTowerMode ? 'เลือกชั้นหอคอยอื่น' : 'เลือกดันเจียนอื่น'}
                </button>
              </div>
            </div>
          ) : phase === 'DEFEAT' ? (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center">
              <h3 className="font-display text-lg font-bold text-rose-950">
                ทีมสัตว์เลี้ยงพ่ายแพ้ต่อ{' '}
                {isTowerMode ? currentTowerFloor.titleTh : selectedBoss.nameTh}!
              </h3>
              <p className="mt-1 text-sm text-rose-900">
                {(isTowerMode ? currentTowerFloor.maxDef : selectedBoss.def) >= 4500
                  ? 'บอสนี้มีค่าป้องกัน (DEF) และสกิลโหดมาก ลองอัปเกรดสัตว์ godS/godSS/godSSS เต็มขั้น ตีบวกอาวุธ-เกราะ +15 ถึง +20 พร้อมอัปรูปปั้น ออร่า และฉายาเพื่อเจาะเกราะนะ!'
                  : 'ลองสวมใส่อุปกรณ์ระดับสูงขึ้น ตีบวกเพิ่ม ATK/DEF หรือสลับตัวถึกมารับดาเมจ'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  disabled={
                    !isTowerMode &&
                    remainingEntriesForSelected !== null &&
                    remainingEntriesForSelected <= 0
                  }
                  onClick={() =>
                    isTowerMode ? startTowerBattle(currentTowerFloor.floor) : startBattle()
                  }
                  className="min-h-[42px] rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:bg-stone-300 disabled:text-stone-500 cursor-pointer disabled:cursor-not-allowed"
                >
                  {!isTowerMode && remainingEntriesForSelected === 0
                    ? 'หมดสิทธิ์วันนี้แล้ว (0/5)'
                    : 'สู้ใหม่อีกครั้ง'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPhase('PREP');
                    setSubTab('GEAR');
                  }}
                  className="min-h-[42px] rounded-xl border border-amber-300 bg-amber-50 px-5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer"
                >
                  เช็กอุปกรณ์ (Gear)
                </button>
                <button
                  type="button"
                  onClick={onGoToRanch}
                  className="min-h-[42px] rounded-xl border border-rose-300 bg-white px-5 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 cursor-pointer"
                >
                  ไปผสมพันธุ์สัตว์เพิ่ม
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_340px] items-center">
              {/* Action Buttons */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#6F553C]">
                  <span>
                    {isBossTurn
                      ? isTowerMode && !currentTowerFloor.isBossFloor
                        ? 'กองทัพมอนสเตอร์กำลังรุมโจมตี...'
                        : 'บอสกำลังโจมตี...'
                      : isTowerMode && !currentTowerFloor.isBossFloor
                      ? 'ตาของคุณ: คลิกเลือกมอนสเตอร์เพื่อล็อกเป้า หรือใช้ท่าไม้ตายกวาดทั้งกลุ่ม!'
                      : 'ตาของคุณ: รุมตีบอส หรือคลิกสัตว์ในสนามเพื่อสลับตัวรับดาเมจ'}
                  </span>
                  <span className="font-semibold text-purple-800 tabular-nums">
                    พลังงานท่าไม้ตาย: {energy} / 3
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={isBossTurn}
                    onClick={() =>
                      isTowerMode ? handleTowerPlayerAttack(false) : handlePlayerAttack(false)
                    }
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4" />
                    <span>รุมโจมตี (+1 พลัง)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 2}
                    onClick={() =>
                      isTowerMode ? handleTowerPlayerAttack(true) : handlePlayerAttack(true)
                    }
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-700 disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {isTowerMode && !currentTowerFloor.isBossFloor
                        ? 'สกิลหมู่กวาดกลุ่ม (2 พลัง)'
                        : 'ท่าไม้ตาย (ใช้ 2 พลัง)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 1}
                    onClick={() => (isTowerMode ? handleTowerTeamHeal() : handleTeamHeal())}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-900 hover:bg-emerald-100 disabled:border-stone-200 disabled:bg-stone-100 disabled:text-stone-400 cursor-pointer whitespace-nowrap"
                  >
                    <Heart className="h-4 w-4" />
                    <span>ฟื้นพลังทีม (ใช้ 1 พลัง)</span>
                  </button>
                </div>
              </div>

              {/* Recent Combat Log */}
              <div className="rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-3.5 text-xs text-[#5C4028]">
                <p className="font-semibold text-[#3B2818] mb-1">บันทึกการต่อสู้</p>
                <div className="space-y-1">
                  {combatLog.slice(0, 4).map((line, i) => (
                    <p key={i} className={i === 0 ? 'font-semibold text-[#3B2818]' : 'opacity-75'}>
                      • {line}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Persistent Battle History Panel (including Secret Rescue clears) */}
      {phase !== 'BATTLE' && battleHistory.length > 0 && (
        <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 sm:p-5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#3B2818]">
              ประวัติการต่อสู้ล่าสุด ({battleHistory.length})
            </h3>
            <span className="text-[11px] font-semibold text-[#7A5E42]">
              บันทึกอัตโนมัติในเครื่อง
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            {battleHistory.slice(0, 8).map((rec) => {
              const isRescue = Boolean(rec.note);
              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border px-3 py-2 text-xs ${
                    isRescue
                      ? 'border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-rose-50 text-[#3B2818]'
                      : rec.outcome === 'VICTORY'
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-rose-200 bg-rose-50/70 text-rose-950'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-bold">
                    <span className="truncate">
                      {rec.outcome === 'VICTORY' ? '🏆 ชนะ' : '💀 แพ้'} · {rec.targetName}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold opacity-75 tabular-nums">
                      {new Date(rec.timestamp).toLocaleTimeString('th-TH', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <p className="text-[10px] opacity-80 truncate">{rec.modeLabel}</p>
                  {rec.note && (
                    <p className="mt-0.5 text-[11px] font-extrabold text-amber-800">
                      ⚡ {rec.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full-Screen Secret Rescue Cut-In Overlay (10% Miracle Event) */}
      {secretRescueState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="มหาเทพแบงค์สุดหล่อมาช่วยคุณแล้ว"
          className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden p-4 select-none ${
            secretRescueState.stage === 'CUTIN'
              ? 'animate-battle-shake-heavy'
              : 'pointer-events-none'
          }`}
          style={{
            background:
              secretRescueState.stage === 'CUTIN'
                ? 'radial-gradient(circle at center, rgba(250,204,21,0.38) 0%, rgba(126,34,206,0.82) 48%, rgba(15,23,42,0.94) 100%)'
                : 'radial-gradient(circle at center, rgba(254,240,138,0.28) 0%, rgba(15,23,42,0.35) 75%, transparent 100%)',
          }}
        >
          {/* Golden Lightning Screen-Edge Rays */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 700"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-85 animate-lightning-crack"
          >
            <path
              d="M90 0 L180 210 L110 240 L250 480"
              stroke="#FEF08A"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M1110 0 L1020 200 L1095 235 L940 500"
              stroke="#FDE047"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M320 680 L430 470 L375 440 L510 250"
              stroke="#38BDF8"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M880 680 L765 470 L820 440 L690 250"
              stroke="#F472B6"
              strokeWidth="5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          {secretRescueState.stage === 'CUTIN' ? (
            <div className="relative z-10 flex max-w-3xl flex-col items-center text-center animate-divine-cutin space-y-5">
              <MahathepBankSprite size={196} />

              <div className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-[#451A03]/95 via-[#7E22CE]/95 to-[#451A03]/95 px-6 py-4 shadow-[0_0_55px_rgba(253,224,71,0.95)]">
                <p className="font-display text-2xl sm:text-4xl font-black tracking-wide text-amber-200 drop-shadow-[0_3px_14px_rgba(250,204,21,0.95)]">
                  ⚡ มหาเทพแบงค์สุดหล่อมาช่วยคุณแล้ว! ⚡
                </p>
                <p className="mt-1.5 text-xs sm:text-sm font-bold text-amber-100/95">
                  เหตุการณ์ลับปาฏิหาริย์ (10%) · เตรียมปล่อยลำแสงทำลายล้างใส่ {secretRescueState.targetName}!
                </p>
              </div>
            </div>
          ) : (
            <div className="relative z-10 flex w-full flex-col items-center justify-center text-center">
              <div
                className="animate-divine-beam w-full max-w-5xl h-20 sm:h-28 rounded-full shadow-[0_0_70px_rgba(253,224,71,0.98)]"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(253,224,71,0.95), #FFFFFF, #FB7185, #C084FC, #38BDF8, #34D399, rgba(253,224,71,0.95))',
                }}
              />
              <p className="mt-4 rainbow-cosmic-text font-display text-4xl sm:text-6xl font-black tracking-tight tabular-nums drop-shadow-[0_4px_24px_rgba(253,224,71,0.98)]">
                999,999,999! (CRITICAL)
              </p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
