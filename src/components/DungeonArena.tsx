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
import { CharacterWithCosmetics } from './CharacterAuraOverlay';
import { EquipmentGearPanel } from './EquipmentGearPanel';
import { MahathepBankSprite } from './MahathepBankArtwork';
import {
  BattleActionEvent,
  BattleArenaThemeId,
  BattleEnemyVisualUnit,
  BattlePetVisualUnit,
  BattlePopupDatum,
  DungeonBattleScene3D,
} from './DungeonBattleScene3D';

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

interface SecretRescueState {
  stage: 'CUTIN' | 'BEAM';
  mode: 'BOSS' | 'TOWER';
  targetName: string;
}

const HERO_SKILLS = [
  {
    slot: 1 as const,
    icon: '⚔️',
    nameTh: 'คลื่นดาบทำลายล้าง',
    descTh: 'พุ่งฟันคลื่นดาบ 300% ATK รวมทุกตัว',
    cooldownMs: 5000,
    accentClass:
      'from-amber-500 via-orange-500 to-rose-600 border-amber-300 text-amber-950 shadow-amber-500/25',
  },
  {
    slot: 2 as const,
    icon: '🐉',
    nameTh: 'อัญเชิญราชันย์มังกรพิโรธ',
    descTh: 'อุกกาบาต+สายฟ้า & ลด DEF ศัตรู -30% (5วิ)',
    cooldownMs: 8000,
    accentClass:
      'from-rose-600 via-fuchsia-600 to-purple-700 border-fuchsia-300 text-white shadow-fuchsia-500/25',
  },
  {
    slot: 3 as const,
    icon: '🛡️',
    nameTh: 'เกราะศักดิ์สิทธิ์อมตะ',
    descTh: 'กางโดมพลังงานลดดาเมจที่ได้รับ 80% (4วิ)',
    cooldownMs: 10000,
    accentClass:
      'from-sky-500 via-cyan-500 to-blue-600 border-cyan-300 text-white shadow-cyan-500/25',
  },
  {
    slot: 4 as const,
    icon: '✨',
    nameTh: 'พรแห่งเทพเจ้าฟื้นฟู',
    descTh: 'ฮีลทุกตัว +50% Max HP & ล้างดีบัฟทั้งหมด',
    cooldownMs: 12000,
    accentClass:
      'from-emerald-500 via-teal-500 to-lime-500 border-emerald-200 text-emerald-950 shadow-emerald-500/25',
  },
] as const;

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
  const [selectedTier, setSelectedTier] = useState<DungeonTier>('low');
  const [selectedBossId, setSelectedBossId] = useState<string>(DUNGEON_BOSSES[0].id);
  const [activeBattleMode, setActiveBattleMode] = useState<'BOSS' | 'TOWER'>('BOSS');
  const [activeBattleBoss, setActiveBattleBoss] = useState<BossDef | null>(null);
  const [towerProgress, setTowerProgress] = useState<TowerProgressState>(
    () => savedTowerProgress ?? { highestClearedFloor: 0, selectedFloor: 1 }
  );
  const [towerBracket, setTowerBracket] = useState<number>(() => {
    const initial = savedTowerProgress ?? { highestClearedFloor: 0, selectedFloor: 1 };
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
  const [shakeIntensity, setShakeIntensity] = useState<'none' | 'light' | 'heavy'>('none');
  const [flashState, setFlashState] = useState<{
    nonce: number;
    tone: 'gold' | 'crimson' | 'purple';
  } | null>(null);
  const [secretRescueState, setSecretRescueState] = useState<SecretRescueState | null>(null);
  const [rescuedThisBattle, setRescuedThisBattle] = useState<boolean>(false);
  const [battleActionEvent, setBattleActionEvent] = useState<BattleActionEvent | null>(null);
  const [battleClockNow, setBattleClockNow] = useState<number>(() => Date.now());
  const [showSquadTray, setShowSquadTray] = useState<boolean>(false);
  const [battleHistory, setBattleHistory] = useState<DungeonBattleRecord[]>(
    () => savedBattleHistory ?? []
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
    return buildFreshDailyTracker(today);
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
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const skillCooldownEndsRef = useRef<Record<1 | 2 | 3 | 4, number>>({
    1: 0,
    2: 0,
    3: 0,
    4: 0,
  });
  const bossDefDebuffEndRef = useRef<number>(0);
  const holyShieldEndRef = useRef<number>(0);

  const combatRef = useRef<{
    mode: 'BOSS' | 'TOWER';
    boss: BossDef;
    towerFloor: TowerFloorConfig | null;
    towerBossSkill: TowerBossSpecialSkillId | null;
    party: CombatUnit[];
    bossHp: number;
    towerEnemies: ActiveTowerEnemy[];
    tankUnitId: string | null;
    focusedEnemyId: string | null;
    bossTurnCount: number;
    settled: boolean;
  }>({
    mode: 'BOSS',
    boss: DUNGEON_BOSSES[0],
    towerFloor: null,
    towerBossSkill: null,
    party: [],
    bossHp: DUNGEON_BOSSES[0].maxHp,
    towerEnemies: [],
    tankUnitId: null,
    focusedEnemyId: null,
    bossTurnCount: 0,
    settled: true,
  });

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

  const emitBattleAction = (ev: Omit<BattleActionEvent, 'nonce'>) => {
    const nonce = ++vfxCounterRef.current;
    setBattleActionEvent({ ...ev, nonce });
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
    }
  }, [battleHistory, savedBattleHistory]);

  // Persist 100-floor tower progress into Supabase game_data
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
    }
  }, [towerProgress, savedTowerProgress]);

  // Persist daily tracker into Supabase game_data & auto-reset when crossing midnight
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
  const equippedWeaponItem = useMemo(
    () => gearInventory.find((g) => g.uid === equippedGear.weaponUid) ?? null,
    [gearInventory, equippedGear.weaponUid]
  );

  const equippedWeaponStats = useMemo(() => {
    const def = equippedWeaponItem ? EQUIPMENT_ITEMS[equippedWeaponItem.defId] ?? null : null;
    return def ? getGearEffectiveStats(def, equippedWeaponItem?.enhanceLevel ?? 0) : null;
  }, [equippedWeaponItem]);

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

    combatRef.current = {
      mode: 'BOSS',
      boss: bossToFight,
      towerFloor: null,
      towerBossSkill: null,
      party: units,
      bossHp: bossToFight.maxHp,
      towerEnemies: [],
      tankUnitId: units[0]?.id ?? null,
      focusedEnemyId: null,
      bossTurnCount: 0,
      settled: false,
    };
    skillCooldownEndsRef.current = { 1: 0, 2: 0, 3: 0, 4: 0 };
    bossDefDebuffEndRef.current = 0;
    holyShieldEndRef.current = 0;
    setBattleClockNow(Date.now());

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
    setShakeIntensity('none');
    setFlashState(null);
    setShowSquadTray(false);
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
      `⚡ เริ่ม Auto-Battle! ${bossToFight.dungeonNameTh} [${tierNote}] · กดใช้ 4 สกิลพิเศษด้านล่างได้ตลอดเวลา!${gearNote}`,
    ]);
    setPhase('BATTLE');
  };

  const syncCombatSnapshotToUi = () => {
    const snap = combatRef.current;
    setParty([...snap.party]);
    setBossHp(snap.bossHp);
    if (snap.mode === 'TOWER') {
      setTowerEnemies([...snap.towerEnemies]);
    }
    setTankUnitId(snap.tankUnitId);
    setFocusedEnemyId(snap.focusedEnemyId);
    setBossTurnCount(snap.bossTurnCount);
  };

  const handleSelectBattleTank = (petId: string) => {
    const snap = combatRef.current;
    if (phaseRef.current !== 'BATTLE' || snap.settled) return;
    const found = snap.party.find((u) => u.id === petId && u.hp > 0);
    if (!found) return;
    snap.tankUnitId = petId;
    setTankUnitId(petId);
  };

  const handleSelectFocusedEnemy = (enemyId: string) => {
    const snap = combatRef.current;
    if (phaseRef.current !== 'BATTLE' || snap.settled || snap.mode !== 'TOWER') return;
    const found = snap.towerEnemies.find((e) => e.id === enemyId && e.hp > 0);
    if (!found) return;
    snap.focusedEnemyId = enemyId;
    setFocusedEnemyId(enemyId);
  };

  const computeEffectiveEnemyDefWithSkillDebuff = (
    rawDef: number,
    passiveId: PassiveSkillId | undefined
  ) => {
    const afterPierce = getDefenderEffectiveDef(rawDef, passiveId);
    const hasDefShred = Date.now() < bossDefDebuffEndRef.current;
    return hasDefShred ? Math.max(0, Math.round(afterPierce * 0.7)) : afterPierce;
  };

  // Real-Time Auto-Run Player/Pet Clash & Enemy Counter-Attack + 4 Hero Skills
  const runAutoPlayerClash = () => {
    const snap = combatRef.current;
    if (phaseRef.current !== 'BATTLE' || snap.settled || secretRescueTriggeredRef.current) return;

    const alive = snap.party.filter((u) => u.hp > 0);
    if (alive.length === 0) return;

    const stunnedNames: string[] = [];
    const attackingUnits = alive.filter((u) => {
      if ((u.stunTurns ?? 0) > 0) {
        stunnedNames.push(u.name);
        return false;
      }
      return true;
    });

    snap.party = snap.party.map((u) =>
      (u.stunTurns ?? 0) > 0 ? { ...u, stunTurns: 0, isFrozen: false } : u
    );

    if (attackingUnits.length === 0) {
      syncCombatSnapshotToUi();
      setCombatLog((prev) =>
        [`💫 ${stunnedNames.join(', ')} ติดสถานะหยุดชะงัก ข้ามจังหวะโจมตีนี้!`, ...prev].slice(0, 4)
      );
      return;
    }

    const hasDispel = alive.some((u) => (u.dispelledTurns ?? 0) > 0);
    const teamAtkBuff =
      !hasDispel && alive.some((u) => u.passiveSkill === 'god_crit_fury') ? 1.1 : 1;
    const popups: BattlePopupDatum[] = [];

    if (snap.mode === 'BOSS') {
      const curBoss = snap.boss;
      if (snap.bossHp <= 0) return;

      let totalDmg = 0;
      let evadedCount = 0;
      let anyCrit = false;
      const damageByUnitId: Record<string, number> = {};
      const critByUnitId: Record<string, boolean> = {};

      for (const u of attackingUnits) {
        const hitCount = u.passiveSkill === 'godsss_omni_double' ? 2 : 1;
        const atkDebuffMult =
          (u.atkDebuffTurns ?? 0) > 0
            ? Math.max(0.1, 1 - (u.atkDebuffPct ?? 25) / 100)
            : 1;
        const effBossDef = computeEffectiveEnemyDefWithSkillDebuff(
          curBoss.def ?? 0,
          u.passiveSkill
        );

        for (let h = 0; h < hitCount; h++) {
          if (
            curBoss.mechanic === 'evade_double' &&
            u.passiveSkill !== 'godsss_omni_double' &&
            Math.random() < 0.25
          ) {
            evadedCount++;
            continue;
          }
          let unitMult = 1;
          let isHitCrit = false;
          if (u.passiveSkill === 'godsss_omni_double' && Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
          } else if (u.passiveSkill === 'gods_thunder_pierce' && Math.random() < 0.4) {
            unitMult = 2.2;
            isHitCrit = true;
          } else if (u.passiveSkill === 'godss_cosmic_drain') {
            unitMult = 1.15;
            if (Math.random() < 0.4) {
              unitMult = 2.0;
              isHitCrit = true;
            }
          } else if (u.passiveSkill === 'god_crit_fury' && Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
          } else if (u.passiveSkill === 'crit_double' && Math.random() < 0.35) {
            unitMult = 1.75;
            isHitCrit = true;
          } else if (Math.random() < 0.22) {
            unitMult = 1.45;
            isHitCrit = true;
          }

          if (isHitCrit) {
            anyCrit = true;
            critByUnitId[u.id] = true;
          }

          const baseUnitAtk = (u.dispelledTurns ?? 0) > 0 ? u.dispelledAtk ?? u.atk : u.atk;
          const attackerAtk =
            baseUnitAtk * atkDebuffMult * teamAtkBuff * (0.95 + Math.random() * 0.1);
          const hitCalc = computeDungeonDamage(attackerAtk, effBossDef, 0);
          const bossDrMult =
            (curBoss.damageReductionPct ?? 0) > 0
              ? Math.max(0.05, 1 - (curBoss.damageReductionPct ?? 0) / 100)
              : 1;
          const unitDmg = Math.max(1, Math.round(hitCalc.damage * unitMult * bossDrMult));
          totalDmg += unitDmg;
          damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + unitDmg;
        }
      }

      attackingUnits.forEach((u) => {
        const uDmg = Math.round(damageByUnitId[u.id] ?? 0);
        if (uDmg <= 0) return;
        const isCritHit = Boolean(critByUnitId[u.id]);
        popups.push({
          target: 'boss',
          kind: isCritHit ? 'crit' : 'normal',
          text: formatCompactNumber(uDmg),
          subLabel: isCritHit ? 'CRIT! ⚡' : undefined,
        });
      });

      let totalThorns = 0;
      if (curBoss.hasAbyssalDebuffs && totalDmg > 0) {
        snap.party = snap.party.map((u) => {
          const dealt = damageByUnitId[u.id] ?? 0;
          if (u.hp <= 0 || dealt <= 0) return u;
          const thornsDmg = Math.max(1, Math.round(dealt * 0.12));
          totalThorns += thornsDmg;
          return { ...u, hp: Math.max(0, u.hp - thornsDmg) };
        });
        if (totalThorns > 0) {
          popups.push({
            target: 'team',
            kind: 'poison',
            text: `-${formatCompactNumber(totalThorns)}`,
            subLabel: 'สะท้อน 12%',
          });
        }
      }

      if (anyCrit) {
        if (onPlayCritHit) onPlayCritHit();
        else onPlayHit();
        triggerScreenShake('light');
      } else {
        onPlayHit();
      }

      emitBattleAction({
        kind: 'PLAYER_ATTACK',
        attackerIds: attackingUnits.map((u) => u.id),
        targetIds: [curBoss.baseBossId ?? curBoss.id],
        crit: anyCrit,
        popups,
      });

      snap.bossHp = Math.max(0, snap.bossHp - Math.round(totalDmg));
      const nextAlive = snap.party.filter((u) => u.hp > 0);
      if (nextAlive.length > 0 && !nextAlive.some((u) => u.id === snap.tankUnitId)) {
        snap.tankUnitId = nextAlive[0].id;
      }

      syncCombatSnapshotToUi();
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 180);

      const evadeStr = evadedCount > 0 ? ` (หลบ ${evadedCount})` : '';
      setCombatLog((prev) =>
        [
          `⚔️ ออโต้ตี! ทีมรุมโจมตีรวม ${formatCompactNumber(Math.round(totalDmg))} ดาเมจ${evadeStr}`,
          ...prev,
        ].slice(0, 4)
      );

      if (snap.bossHp <= 0) {
        snap.settled = true;
        concludeVictory(snap.party);
        return;
      }
      if (nextAlive.length === 0) {
        snap.settled = true;
        triggerDefeatOrSecretRescue('BOSS', snap.party, null);
      }
    } else if (snap.towerFloor) {
      const floorCfg = snap.towerFloor;
      const aliveEnemies = snap.towerEnemies.filter((e) => e.hp > 0);
      if (aliveEnemies.length === 0) return;

      let workingEnemies = snap.towerEnemies.map((e) => ({ ...e }));
      let totalDmgAll = 0;
      let anyCrit = false;
      let usedAoe = false;
      const damageByUnitId: Record<string, number> = {};

      for (const u of attackingUnits) {
        const hitCount = u.passiveSkill === 'godsss_omni_double' ? 2 : 1;
        const atkDebuffMult =
          (u.atkDebuffTurns ?? 0) > 0
            ? Math.max(0.1, 1 - (u.atkDebuffPct ?? 25) / 100)
            : 1;
        const isUnitAoe = u.passiveSkill === 'godss_cosmic_drain';
        if (isUnitAoe) usedAoe = true;

        for (let h = 0; h < hitCount; h++) {
          const curAliveTargets = workingEnemies.filter((e) => e.hp > 0);
          if (curAliveTargets.length === 0) break;

          let unitMult = 1;
          let isHitCrit = false;
          if (u.passiveSkill === 'godsss_omni_double' && Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
          } else if (u.passiveSkill === 'gods_thunder_pierce' && Math.random() < 0.4) {
            unitMult = 2.2;
            isHitCrit = true;
          } else if (u.passiveSkill === 'godss_cosmic_drain') {
            unitMult = 1.15;
            if (Math.random() < 0.4) {
              unitMult = 2.0;
              isHitCrit = true;
            }
          } else if (u.passiveSkill === 'god_crit_fury' && Math.random() < 0.45) {
            unitMult = 2.0;
            isHitCrit = true;
          } else if (u.passiveSkill === 'crit_double' && Math.random() < 0.35) {
            unitMult = 1.75;
            isHitCrit = true;
          } else if (Math.random() < 0.22) {
            unitMult = 1.45;
            isHitCrit = true;
          }
          if (isHitCrit) anyCrit = true;

          const unitBaseAtk = (u.dispelledTurns ?? 0) > 0 ? u.dispelledAtk ?? u.atk : u.atk;
          const unitAttackPower =
            unitBaseAtk * atkDebuffMult * teamAtkBuff * (0.95 + Math.random() * 0.1);

          if (isUnitAoe) {
            let sampleStrike = 0;
            let sampleId: string | undefined;
            workingEnemies = workingEnemies.map((e) => {
              if (e.hp <= 0) return e;
              const effDef = computeEffectiveEnemyDefWithSkillDebuff(
                e.def ?? 0,
                u.passiveSkill
              );
              const hit = computeDungeonDamage(unitAttackPower, effDef, 0).damage;
              const mobDmg = Math.max(1, Math.round(hit * unitMult));
              if (!sampleId) sampleId = e.id;
              sampleStrike = Math.max(sampleStrike, mobDmg);
              totalDmgAll += mobDmg;
              damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + mobDmg;
              return { ...e, hp: Math.max(0, e.hp - mobDmg) };
            });
            if (h === 0 && sampleStrike > 0) {
              popups.push({
                target: 'boss',
                enemyId: sampleId,
                kind: isHitCrit ? 'crit' : 'normal',
                text: formatCompactNumber(sampleStrike),
                subLabel: curAliveTargets.length > 1 ? `AOE ×${curAliveTargets.length}` : undefined,
              });
            }
          } else {
            const targetObj =
              curAliveTargets.find((e) => e.id === snap.focusedEnemyId) ?? curAliveTargets[0];
            const effDef = computeEffectiveEnemyDefWithSkillDebuff(
              targetObj.def ?? 0,
              u.passiveSkill
            );
            const hit = computeDungeonDamage(unitAttackPower, effDef, 0).damage;
            const strikeDmg = Math.max(1, Math.round(hit * unitMult));
            workingEnemies = workingEnemies.map((e) =>
              e.id === targetObj.id ? { ...e, hp: Math.max(0, e.hp - strikeDmg) } : e
            );
            totalDmgAll += strikeDmg;
            damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + strikeDmg;
            if (h === 0) {
              popups.push({
                target: 'boss',
                enemyId: targetObj.id,
                kind: isHitCrit ? 'crit' : 'normal',
                text: formatCompactNumber(strikeDmg),
                subLabel: isHitCrit ? 'CRIT! ⚡' : undefined,
              });
            }
          }
        }
      }

      if (anyCrit || usedAoe) {
        if (onPlayCritHit) onPlayCritHit();
        else onPlayHit();
        triggerScreenShake('light');
      } else {
        onPlayHit();
      }

      // Guardian Floor 60+ reflect 15%
      let totalReflected = 0;
      if (floorCfg.isBossFloor && snap.towerBossSkill === 'reflect_15' && totalDmgAll > 0) {
        snap.party = snap.party.map((u) => {
          const dealt = damageByUnitId[u.id] ?? 0;
          if (u.hp <= 0 || dealt <= 0) return u;
          const refl = Math.max(1, Math.round(dealt * 0.15));
          totalReflected += refl;
          return { ...u, hp: Math.max(0, u.hp - refl) };
        });
        if (totalReflected > 0) {
          popups.push({
            target: 'team',
            kind: 'poison',
            text: `-${formatCompactNumber(totalReflected)}`,
            subLabel: 'สะท้อน 15%',
          });
        }
      }

      emitBattleAction({
        kind: usedAoe ? 'PLAYER_SPECIAL' : 'PLAYER_ATTACK',
        attackerIds: attackingUnits.map((u) => u.id),
        targetIds: usedAoe
          ? aliveEnemies.map((e) => e.id)
          : [snap.focusedEnemyId ?? aliveEnemies[0]?.id ?? ''],
        crit: anyCrit,
        popups,
      });

      snap.towerEnemies = workingEnemies;
      const nextAliveEnemies = workingEnemies.filter((e) => e.hp > 0);
      if (snap.focusedEnemyId && !nextAliveEnemies.some((e) => e.id === snap.focusedEnemyId)) {
        snap.focusedEnemyId = nextAliveEnemies[0]?.id ?? null;
      }
      snap.bossHp = workingEnemies.reduce((s, e) => s + e.hp, 0);

      const nextAlivePets = snap.party.filter((u) => u.hp > 0);
      if (nextAlivePets.length > 0 && !nextAlivePets.some((u) => u.id === snap.tankUnitId)) {
        snap.tankUnitId = nextAlivePets[0].id;
      }

      syncCombatSnapshotToUi();
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 180);

      setCombatLog((prev) =>
        [`⚔️ ออโต้ตี! รวม ${formatCompactNumber(Math.round(totalDmgAll))} ดาเมจ`, ...prev].slice(0, 4)
      );

      if (nextAliveEnemies.length === 0) {
        snap.settled = true;
        concludeTowerVictory(snap.party, floorCfg);
        return;
      }
      if (nextAlivePets.length === 0) {
        snap.settled = true;
        triggerDefeatOrSecretRescue('TOWER', snap.party, floorCfg);
      }
    }
  };

  const runAutoEnemyTurn = () => {
    const snap = combatRef.current;
    if (phaseRef.current !== 'BATTLE' || snap.settled || secretRescueTriggeredRef.current) return;

    // 1. Per-turn passive healing & debuff decay
    let workingParty = snap.party.map((u) => ({
      ...u,
      defBreakTurns: u.defBreakTurns && u.defBreakTurns > 0 ? u.defBreakTurns - 1 : 0,
      atkDebuffTurns: u.atkDebuffTurns && u.atkDebuffTurns > 0 ? u.atkDebuffTurns - 1 : 0,
      corrodeTurns: u.corrodeTurns && u.corrodeTurns > 0 ? u.corrodeTurns - 1 : 0,
      dispelledTurns: u.dispelledTurns && u.dispelledTurns > 0 ? u.dispelledTurns - 1 : 0,
    }));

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
        if (godHealers.length > 0) pct += u.passiveSkill === 'god_immortal_regen' ? 0.12 : 0.05;
        if (cosmicDrainHealers.length > 0) pct += 0.08;
        const healAmt = Math.max(1, Math.round(u.maxHp * pct));
        return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
      });
    }
    workingParty = workingParty.map((u) =>
      u.hp > 0 && u.passiveSkill === 'regen_turn'
        ? { ...u, hp: Math.min(u.maxHp, u.hp + Math.max(1, Math.round(u.maxHp * 0.08))) }
        : u
    );
    if (cosmeticTurnRegenPct > 0 && !workingParty.some((u) => (u.dispelledTurns ?? 0) > 0)) {
      workingParty = workingParty.map((u) =>
        u.hp > 0
          ? {
              ...u,
              hp: Math.min(u.maxHp, u.hp + Math.max(1, Math.round(u.maxHp * (cosmeticTurnRegenPct / 100)))),
            }
          : u
      );
    }

    const aliveUnits = workingParty.filter((u) => u.hp > 0);
    if (aliveUnits.length === 0) {
      snap.settled = true;
      triggerDefeatOrSecretRescue(snap.mode, workingParty, snap.towerFloor);
      return;
    }

    const isShieldActive = Date.now() < holyShieldEndRef.current;
    const shieldDmgMult = isShieldActive ? 0.2 : 1.0; // Holy Shield: -80% incoming damage!
    const nextTurn = snap.bossTurnCount + 1;
    const popups: BattlePopupDatum[] = [];
    const logEntries: string[] = [];

    if (snap.mode === 'BOSS') {
      const curBoss = snap.boss;
      if (snap.bossHp <= 0) return;

      const isUltimate = nextTurn % curBoss.ultimateEveryTurns === 0;
      const ultMult = isUltimate ? curBoss.ultimateMultiplier : 1;
      const isEnraged = curBoss.mechanic === 'enrage_lifesteal' && snap.bossHp < curBoss.maxHp * 0.5;
      const enrageMult = isEnraged ? 2.0 : 1;
      const bossAtkDebuffMult = cosmicDrainHealers.length > 0 ? 0.85 : 1;

      let reflectDmgTotal = 0;
      let totalDealtToParty = 0;
      let nextParty = [...workingParty];

      const strikeUnit = (target: CombatUnit, strikeMult: number) => {
        const variance = 0.95 + Math.random() * 0.1;
        const defRedPct =
          (target.corrodeTurns ?? 0) > 0
            ? Math.max(25, curBoss.defDebuffSkillPct ?? 30)
            : (target.defBreakTurns ?? 0) > 0
            ? Math.max(15, target.defDebuffPct ?? curBoss.defDebuffSkillPct ?? 25)
            : 0;
        const effectiveDef = Math.max(0, Math.round(target.def * (1 - defRedPct / 100)));
        const attackerAtk =
          curBoss.atk * ultMult * enrageMult * bossAtkDebuffMult * strikeMult * variance;
        let finalDmg = computeDungeonDamage(attackerAtk, effectiveDef, 0).damage;
        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(1, Math.round(finalDmg * 0.85));
          const effBossDef = computeEffectiveEnemyDefWithSkillDebuff(
            curBoss.def ?? 0,
            target.passiveSkill
          );
          reflectDmgTotal += computeDungeonDamage(
            target.atk * 0.35,
            effBossDef * 0.25,
            curBoss.damageReductionPct ?? 0
          ).damage;
        }
        return Math.max(1, Math.round(finalDmg * shieldDmgMult));
      };

      if (isUltimate && curBoss.isUltimateAoe) {
        nextParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const dmg = strikeUnit(u, 1);
          totalDealtToParty += dmg;
          return { ...u, hp: Math.max(0, u.hp - dmg) };
        });
        logEntries.unshift(
          `💀 ไม้ตายหมู่ ×${curBoss.ultimateMultiplier}! ${curBoss.nameTh} โจมตีทั้งทีม -${formatCompactNumber(totalDealtToParty)}${isShieldActive ? ' (🛡️ เกราะอมตะลด 80%!)' : ''}`
        );
      } else if (curBoss.mechanic === 'aoe_def_break') {
        nextParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const dmg = strikeUnit(u, 0.72);
          totalDealtToParty += dmg;
          return { ...u, hp: Math.max(0, u.hp - dmg), defBreakTurns: 2 };
        });
        logEntries.unshift(
          `🧹 ${curBoss.nameTh} ฟาดหมู่ -${formatCompactNumber(totalDealtToParty)} + ลด DEF ทีม!`
        );
      } else if (curBoss.mechanic === 'evade_double') {
        for (let s = 0; s < 2; s++) {
          const curAlive = nextParty.filter((u) => u.hp > 0);
          if (curAlive.length === 0) break;
          const target = curAlive.find((u) => u.id === snap.tankUnitId) ?? curAlive[0];
          const dmg = strikeUnit(target, 0.78);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id ? { ...u, hp: Math.max(0, u.hp - dmg) } : u
          );
        }
        logEntries.unshift(
          `💨 ${curBoss.nameTh} โจมตีซ้ำ 2 ครั้ง รวม -${formatCompactNumber(totalDealtToParty)}!`
        );
      } else {
        const target = aliveUnits.find((u) => u.id === snap.tankUnitId) ?? aliveUnits[0];
        const finalDmg = strikeUnit(target, 1);
        totalDealtToParty += finalDmg;
        const applyStun = curBoss.mechanic === 'stun_charge';
        nextParty = workingParty.map((u) =>
          u.id === target.id
            ? {
                ...u,
                hp: Math.max(0, u.hp - finalDmg),
                stunTurns: applyStun ? 1 : u.stunTurns ?? 0,
              }
            : u
        );
        logEntries.unshift(
          `${isUltimate ? '🔥 ไม้ตาย! ' : ''}${curBoss.nameTh} ฟาด ${target.name} -${formatCompactNumber(finalDmg)}${isShieldActive ? ' (🛡️ -80%)' : ''}`
        );
      }

      if (totalDealtToParty > 0) {
        popups.push({
          target: 'team',
          kind: isUltimate || isEnraged ? 'crit' : 'normal',
          text: `-${formatCompactNumber(totalDealtToParty)}`,
          subLabel: isShieldActive ? '🛡️ เกราะลด 80%!' : isUltimate ? 'BOSS ULT!' : undefined,
        });
      }

      const poisonPct = curBoss.poisonMaxHpPct ?? 0;
      if (poisonPct > 0) {
        let totalPoison = 0;
        nextParty = nextParty.map((u) => {
          if (u.hp <= 0) return u;
          const poisonDmg = Math.max(1, Math.round(u.maxHp * (poisonPct / 100) * shieldDmgMult));
          totalPoison += poisonDmg;
          return {
            ...u,
            hp: Math.max(0, u.hp - poisonDmg),
            ...(curBoss.hasAbyssalDebuffs ? { corrodeTurns: 2 } : {}),
          };
        });
        if (totalPoison > 0) {
          popups.push({
            target: 'team',
            kind: 'poison',
            text: `-${formatCompactNumber(totalPoison)}`,
            subLabel: `พิษ ${poisonPct}%`,
          });
        }
      }

      const hasDispelMechanic = Boolean(curBoss.hasDispelSkill);
      const dispelAtkPct = curBoss.dispelAtkDebuffPct ?? 0;
      const defDebuffSkillPct = curBoss.defDebuffSkillPct ?? 0;
      const shouldSkillDebuff =
        (hasDispelMechanic || dispelAtkPct > 0 || defDebuffSkillPct > 0) && nextTurn % 2 === 1;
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
      }

      let nextBossHp = snap.bossHp;
      if (reflectDmgTotal > 0) {
        nextBossHp = Math.max(0, nextBossHp - reflectDmgTotal);
        popups.push({
          target: 'boss',
          kind: 'poison',
          text: formatCompactNumber(reflectDmgTotal),
          subLabel: 'สะท้อนไฟ!',
        });
      }

      const lifestealRate =
        curBoss.lifestealPct != null
          ? curBoss.lifestealPct / 100
          : curBoss.mechanic === 'enrage_lifesteal'
          ? 0.5
          : 0;
      if (lifestealRate > 0 && nextBossHp > 0 && totalDealtToParty > 0) {
        const heal = Math.max(1, Math.round(totalDealtToParty * lifestealRate));
        nextBossHp = Math.min(curBoss.maxHp, nextBossHp + heal);
        popups.push({
          target: 'boss',
          kind: 'heal',
          text: `+${formatCompactNumber(heal)}`,
          subLabel: 'ดูดเลือด',
        });
      }

      if (
        curBoss.selfHealEveryTurns &&
        curBoss.selfHealAmount &&
        nextTurn % curBoss.selfHealEveryTurns === 0 &&
        nextBossHp > 0
      ) {
        nextBossHp = Math.min(curBoss.maxHp, nextBossHp + curBoss.selfHealAmount);
        popups.push({
          target: 'boss',
          kind: 'heal',
          text: `+${formatCompactNumber(curBoss.selfHealAmount)}`,
          subLabel: 'ฟื้นฟูบอส',
        });
      }

      const isHeavy = isUltimate || isEnraged || shouldSkillDebuff;
      if (isHeavy) {
        if (onPlayBossUlt) onPlayBossUlt();
        else onPlayHit();
        triggerScreenShake('heavy');
        triggerScreenFlash('crimson');
        setBossUltPulse(true);
        window.setTimeout(() => setBossUltPulse(false), 400);
      } else {
        onPlayHit();
      }

      emitBattleAction({
        kind: isHeavy ? 'ENEMY_ULT' : 'ENEMY_ATTACK',
        attackerIds: [curBoss.baseBossId ?? curBoss.id],
        targetIds:
          isUltimate && curBoss.isUltimateAoe
            ? aliveUnits.map((u) => u.id)
            : [snap.tankUnitId ?? aliveUnits[0]?.id ?? ''],
        popups,
      });

      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 200);

      snap.party = nextParty;
      snap.bossHp = nextBossHp;
      snap.bossTurnCount = nextTurn;
      const nextAlive = nextParty.filter((u) => u.hp > 0);
      if (nextAlive.length > 0 && !nextAlive.some((u) => u.id === snap.tankUnitId)) {
        snap.tankUnitId = nextAlive[0].id;
      }
      syncCombatSnapshotToUi();
      setCombatLog((prev) => [...logEntries, ...prev].slice(0, 4));

      if (nextBossHp <= 0) {
        snap.settled = true;
        concludeVictory(nextParty);
        return;
      }
      if (nextAlive.length === 0) {
        snap.settled = true;
        triggerDefeatOrSecretRescue('BOSS', nextParty, null);
      }
    } else if (snap.towerFloor) {
      const floorCfg = snap.towerFloor;
      const aliveEnemies = snap.towerEnemies.filter((e) => e.hp > 0);
      if (aliveEnemies.length === 0) return;

      let nextParty = [...workingParty];
      let nextEnemies = [...snap.towerEnemies];
      let totalDealtToParty = 0;
      let reflectTotal = 0;

      const strikePet = (target: CombatUnit, rawAtk: number) => {
        const variance = 0.95 + Math.random() * 0.1;
        const defRedPct =
          (target.defBreakTurns ?? 0) > 0 ? Math.max(15, target.defDebuffPct ?? 20) : 0;
        const effectiveDef = Math.max(0, Math.round(target.def * (1 - defRedPct / 100)));
        const attackerAtk = rawAtk * (cosmicDrainHealers.length > 0 ? 0.85 : 1) * variance;
        let finalDmg = computeDungeonDamage(attackerAtk, effectiveDef, 0).damage;
        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(1, Math.round(finalDmg * 0.85));
          const effMobDef = computeEffectiveEnemyDefWithSkillDebuff(
            floorCfg.maxDef ?? 0,
            target.passiveSkill
          );
          reflectTotal += computeDungeonDamage(target.atk * 0.35, effMobDef * 0.25, 0).damage;
        }
        return Math.max(1, Math.round(finalDmg * shieldDmgMult));
      };

      if (floorCfg.isBossFloor) {
        const bossEnemy = aliveEnemies[0];
        const isBossUlt = nextTurn % floorCfg.ultimateEveryTurns === 0;
        const applyDebuff = nextTurn % 2 === 1 || isBossUlt;
        const debuffPct = floorCfg.floor >= 70 ? 25 : 20;

        if (isBossUlt) {
          nextParty = nextParty.map((u) => {
            if (u.hp <= 0) return u;
            const dmg = strikePet(u, bossEnemy.atk * floorCfg.ultimateMultiplier * 0.85);
            totalDealtToParty += dmg;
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
          if (onPlayBossUlt) onPlayBossUlt();
          else onPlayHit();
          triggerScreenShake('heavy');
          triggerScreenFlash('crimson');
          setBossUltPulse(true);
          window.setTimeout(() => setBossUltPulse(false), 400);
          logEntries.unshift(
            `💀 บอสหอคอยปล่อยไม้ตายหมู่! รวม -${formatCompactNumber(totalDealtToParty)}${isShieldActive ? ' (🛡️ -80%)' : ''}`
          );
        } else {
          const target = aliveUnits.find((u) => u.id === snap.tankUnitId) ?? aliveUnits[0];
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
          onPlayHit();
          logEntries.unshift(
            `🔥 ${bossEnemy.nameTh} โจมตี ${target.name} -${formatCompactNumber(dmg)}${isShieldActive ? ' (🛡️ -80%)' : ''}`
          );
        }

        if (snap.towerBossSkill === 'lifesteal_20' && totalDealtToParty > 0 && nextEnemies[0]?.hp > 0) {
          const steal = Math.max(1, Math.round(totalDealtToParty * 0.2));
          nextEnemies = nextEnemies.map((e, i) =>
            i === 0 ? { ...e, hp: Math.min(e.maxHp, e.hp + steal) } : e
          );
          popups.push({ target: 'boss', kind: 'heal', text: `+${formatCompactNumber(steal)}`, subLabel: 'ดูดเลือด' });
        }

        if (snap.towerBossSkill === 'freeze_one' && nextEnemies[0]?.hp > 0) {
          const freezePool = nextParty.filter((u) => u.hp > 0);
          if (freezePool.length > 0) {
            const frozenTarget = freezePool[Math.floor(Math.random() * freezePool.length)];
            nextParty = nextParty.map((u) =>
              u.id === frozenTarget.id ? { ...u, stunTurns: 1, isFrozen: true } : u
            );
            popups.push({ target: 'team', kind: 'poison', text: '❄️ แช่แข็ง!' });
          }
        }

        if (totalDealtToParty > 0) {
          popups.push({
            target: 'team',
            kind: isBossUlt ? 'crit' : 'normal',
            text: `-${formatCompactNumber(totalDealtToParty)}`,
            subLabel: isShieldActive ? '🛡️ เกราะลด 80%!' : isBossUlt ? 'BOSS ULT!' : undefined,
          });
        }

        emitBattleAction({
          kind: isBossUlt ? 'ENEMY_ULT' : 'ENEMY_ATTACK',
          attackerIds: [bossEnemy.id],
          targetIds: aliveUnits.map((u) => u.id),
          popups,
        });
      } else {
        for (let idx = 0; idx < aliveEnemies.length; idx++) {
          const mob = aliveEnemies[idx];
          const curAlive = nextParty.filter((u) => u.hp > 0);
          if (curAlive.length === 0) break;
          const preferredTank = curAlive.find((u) => u.id === snap.tankUnitId);
          const target =
            idx % 2 === 0 && preferredTank
              ? preferredTank
              : curAlive[idx % curAlive.length];
          const dmg = strikePet(target, mob.atk);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id ? { ...u, hp: Math.max(0, u.hp - dmg) } : u
          );
        }
        onPlayHit();
        if (totalDealtToParty > 0) {
          popups.push({
            target: 'team',
            kind: 'normal',
            text: `-${formatCompactNumber(totalDealtToParty)}`,
            subLabel: isShieldActive ? '🛡️ เกราะลด 80%!' : `มอนรุม ${aliveEnemies.length} ตัว`,
          });
        }
        emitBattleAction({
          kind: aliveEnemies.length >= 4 ? 'ENEMY_ULT' : 'ENEMY_ATTACK',
          attackerIds: aliveEnemies.map((e) => e.id),
          targetIds: aliveUnits.map((u) => u.id),
          popups,
        });
        logEntries.unshift(
          `⚔️ มอนสเตอร์ ${aliveEnemies.length} ตัวรุมโจมตี -${formatCompactNumber(totalDealtToParty)}${isShieldActive ? ' (🛡️ -80%)' : ''}`
        );
      }

      if (reflectTotal > 0) {
        const firstMob = nextEnemies.find((e) => e.hp > 0);
        if (firstMob) {
          nextEnemies = nextEnemies.map((e) =>
            e.id === firstMob.id ? { ...e, hp: Math.max(0, e.hp - reflectTotal) } : e
          );
        }
      }

      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 200);

      snap.party = nextParty;
      snap.towerEnemies = nextEnemies;
      snap.bossHp = nextEnemies.reduce((s, e) => s + e.hp, 0);
      snap.bossTurnCount = nextTurn;
      const nextAlive = nextParty.filter((u) => u.hp > 0);
      if (nextAlive.length > 0 && !nextAlive.some((u) => u.id === snap.tankUnitId)) {
        snap.tankUnitId = nextAlive[0].id;
      }
      syncCombatSnapshotToUi();
      setCombatLog((prev) => [...logEntries, ...prev].slice(0, 4));

      if (nextEnemies.every((e) => e.hp <= 0)) {
        snap.settled = true;
        concludeTowerVictory(nextParty, floorCfg);
        return;
      }
      if (nextAlive.length === 0) {
        snap.settled = true;
        triggerDefeatOrSecretRescue('TOWER', nextParty, floorCfg);
      }
    }
  };

  // Interactive 4-Skill Bar Handler (works instantaneously anytime during real-time auto-combat!)
  const handleTriggerHeroSkill = (slot: 1 | 2 | 3 | 4) => {
    const snap = combatRef.current;
    if (phaseRef.current !== 'BATTLE' || snap.settled || secretRescueTriggeredRef.current) return;

    const now = Date.now();
    if (now < skillCooldownEndsRef.current[slot]) return;

    const alivePets = snap.party.filter((u) => u.hp > 0);
    if (alivePets.length === 0) return;

    const skillCfg = HERO_SKILLS.find((s) => s.slot === slot)!;
    skillCooldownEndsRef.current[slot] = now + skillCfg.cooldownMs;
    setBattleClockNow(now);

    const totalTeamAtk = alivePets.reduce((s, u) => s + u.atk, 0);

    if (slot === 1) {
      // Skill 1: คลื่นดาบทำลายล้าง (Cooldown 5s) - 300% Total Team ATK AoE to ALL enemies!
      const rawWaveAtk = totalTeamAtk * 3.0;
      const popups: BattlePopupDatum[] = [];
      let totalDealt = 0;

      if (snap.mode === 'BOSS') {
        const effBossDef = computeEffectiveEnemyDefWithSkillDebuff(snap.boss.def ?? 0, undefined);
        const drMult =
          (snap.boss.damageReductionPct ?? 0) > 0
            ? Math.max(0.05, 1 - (snap.boss.damageReductionPct ?? 0) / 100)
            : 1;
        const dmg = Math.max(
          1,
          Math.round(computeDungeonDamage(rawWaveAtk, effBossDef, 0).damage * drMult)
        );
        totalDealt = dmg;
        snap.bossHp = Math.max(0, snap.bossHp - dmg);
        popups.push({
          target: 'boss',
          kind: 'skill',
          text: formatCompactNumber(dmg),
          subLabel: '⚔️ คลื่นดาบ 300%!',
        });
      } else {
        snap.towerEnemies = snap.towerEnemies.map((e) => {
          if (e.hp <= 0) return e;
          const effDef = computeEffectiveEnemyDefWithSkillDebuff(e.def ?? 0, undefined);
          const dmg = computeDungeonDamage(rawWaveAtk, effDef, 0).damage;
          totalDealt += dmg;
          popups.push({
            target: 'boss',
            enemyId: e.id,
            kind: 'skill',
            text: formatCompactNumber(dmg),
            subLabel: '⚔️ คลื่นดาบ 300%!',
          });
          return { ...e, hp: Math.max(0, e.hp - dmg) };
        });
        snap.bossHp = snap.towerEnemies.reduce((s, e) => s + e.hp, 0);
      }

      if (onPlayCritHit) onPlayCritHit();
      else onPlayHit();
      triggerScreenShake('heavy');
      triggerScreenFlash('gold');
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 260);

      emitBattleAction({ kind: 'SKILL_SWORD_WAVE', popups });
      syncCombatSnapshotToUi();
      setCombatLog((prev) =>
        [
          `⚔️ คลื่นดาบทำลายล้าง (300% ATK)! ฟันกวาดศัตรูรวม ${formatCompactNumber(totalDealt)} ดาเมจ!`,
          ...prev,
        ].slice(0, 4)
      );

      if (snap.mode === 'BOSS' && snap.bossHp <= 0) {
        snap.settled = true;
        concludeVictory(snap.party);
      } else if (
        snap.mode === 'TOWER' &&
        snap.towerFloor &&
        snap.towerEnemies.every((e) => e.hp <= 0)
      ) {
        snap.settled = true;
        concludeTowerVictory(snap.party, snap.towerFloor);
      }
    } else if (slot === 2) {
      // Skill 2: อัญเชิญราชันย์มังกรพิโรธ (Cooldown 8s) - Heavy damage + reduces enemy DEF by 30% for 5s!
      bossDefDebuffEndRef.current = now + 5000;
      const rawDragonAtk = totalTeamAtk * 2.45;
      const popups: BattlePopupDatum[] = [];
      let totalDealt = 0;

      if (snap.mode === 'BOSS') {
        const effBossDef = computeEffectiveEnemyDefWithSkillDebuff(snap.boss.def ?? 0, undefined);
        const drMult =
          (snap.boss.damageReductionPct ?? 0) > 0
            ? Math.max(0.05, 1 - (snap.boss.damageReductionPct ?? 0) / 100)
            : 1;
        const dmg = Math.max(
          1,
          Math.round(computeDungeonDamage(rawDragonAtk, effBossDef, 0).damage * drMult)
        );
        totalDealt = dmg;
        snap.bossHp = Math.max(0, snap.bossHp - dmg);
        popups.push({
          target: 'boss',
          kind: 'skill',
          text: formatCompactNumber(dmg),
          subLabel: '🐉 มังกรพิโรธ · DEF -30%!',
        });
      } else {
        snap.towerEnemies = snap.towerEnemies.map((e) => {
          if (e.hp <= 0) return e;
          const effDef = computeEffectiveEnemyDefWithSkillDebuff(e.def ?? 0, undefined);
          const dmg = computeDungeonDamage(rawDragonAtk, effDef, 0).damage;
          totalDealt += dmg;
          popups.push({
            target: 'boss',
            enemyId: e.id,
            kind: 'skill',
            text: formatCompactNumber(dmg),
            subLabel: '🐉 DEF -30% (5วิ)!',
          });
          return { ...e, hp: Math.max(0, e.hp - dmg) };
        });
        snap.bossHp = snap.towerEnemies.reduce((s, e) => s + e.hp, 0);
      }

      if (onPlayBossUlt) onPlayBossUlt();
      else if (onPlayCritHit) onPlayCritHit();
      else onPlayHit();
      triggerScreenShake('heavy');
      triggerScreenFlash('purple');
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 300);

      emitBattleAction({ kind: 'SKILL_DRAGON_WRATH', popups });
      syncCombatSnapshotToUi();
      setCombatLog((prev) =>
        [
          `🐉 อัญเชิญราชันย์มังกรพิโรธ! ฟาดสายฟ้า & อุกกาบาต ${formatCompactNumber(totalDealt)} ดาเมจ + ลด DEF ศัตรู 30% นาน 5 วิ!`,
          ...prev,
        ].slice(0, 4)
      );

      if (snap.mode === 'BOSS' && snap.bossHp <= 0) {
        snap.settled = true;
        concludeVictory(snap.party);
      } else if (
        snap.mode === 'TOWER' &&
        snap.towerFloor &&
        snap.towerEnemies.every((e) => e.hp <= 0)
      ) {
        snap.settled = true;
        concludeTowerVictory(snap.party, snap.towerFloor);
      }
    } else if (slot === 3) {
      // Skill 3: เกราะศักดิ์สิทธิ์อมตะ (Cooldown 10s) - 3D Dome reducing incoming damage by 80% for 4s!
      holyShieldEndRef.current = now + 4000;
      onPlayHeal();
      emitBattleAction({
        kind: 'SKILL_HOLY_SHIELD',
        popups: [
          {
            target: 'team',
            kind: 'skill',
            text: 'SHIELD -80%',
            subLabel: '🛡️ เกราะอมตะ 4 วิ!',
          },
        ],
      });
      setCombatLog((prev) =>
        ['🛡️ เกราะศักดิ์สิทธิ์อมตะ! กางโดมพลังงานลดดาเมจที่ได้รับ 80% นาน 4 วินาที!', ...prev].slice(0, 4)
      );
    } else {
      // Skill 4: พรแห่งเทพเจ้าฟื้นฟู (Cooldown 12s) - Heals +50% Max HP to all living pets & clears ALL debuffs!
      const popups: BattlePopupDatum[] = [];
      snap.party = snap.party.map((u) => {
        if (u.hp <= 0) return u;
        const healAmt = Math.max(1, Math.round(u.maxHp * 0.5));
        popups.push({
          target: 'team',
          petId: u.id,
          kind: 'heal',
          text: `+${formatCompactNumber(healAmt)}`,
          subLabel: '✨ +50% & ล้างดีบัฟ!',
        });
        return {
          ...u,
          hp: Math.min(u.maxHp, u.hp + healAmt),
          stunTurns: 0,
          isFrozen: false,
          defBreakTurns: 0,
          defDebuffPct: 0,
          atkDebuffTurns: 0,
          atkDebuffPct: 0,
          corrodeTurns: 0,
          dispelledTurns: 0,
        };
      });
      onPlayHeal();
      triggerScreenFlash('gold');
      emitBattleAction({ kind: 'SKILL_DIVINE_HEAL', popups });
      syncCombatSnapshotToUi();
      setCombatLog((prev) =>
        ['✨ พรแห่งเทพเจ้าฟื้นฟู! ฟื้นฟูเลือดทีม +50% Max HP และล้างดีบัฟทั้งหมด!', ...prev].slice(0, 4)
      );
    }
  };

  const autoPlayerClashRef = useRef(runAutoPlayerClash);
  autoPlayerClashRef.current = runAutoPlayerClash;
  const autoEnemyTurnRef = useRef(runAutoEnemyTurn);
  autoEnemyTurnRef.current = runAutoEnemyTurn;

  // Continuous Real-Time Auto-Battle Intervals during phase === 'BATTLE'
  useEffect(() => {
    if (phase !== 'BATTLE') return;

    const clockTick = window.setInterval(() => {
      setBattleClockNow(Date.now());
    }, 100);

    const firstClashTimer = window.setTimeout(() => {
      autoPlayerClashRef.current();
    }, 480);

    const playerLoop = window.setInterval(() => {
      autoPlayerClashRef.current();
    }, 1450);

    const enemyLoop = window.setInterval(() => {
      autoEnemyTurnRef.current();
    }, 2250);

    return () => {
      window.clearInterval(clockTick);
      window.clearTimeout(firstClashTimer);
      window.clearInterval(playerLoop);
      window.clearInterval(enemyLoop);
    };
  }, [phase]);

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

      // 50% Secret Rescue Event chance when the final pet falls to 0 HP
    if (!secretRescueTriggeredRef.current && Math.random() < 0.50) {
      secretRescueTriggeredRef.current = true;
      combatRef.current.settled = true;
      clearRescueTimers();
      setIsBossTurn(true);
      setSecretRescueState({ stage: 'CUTIN', mode, targetName });
      emitBattleAction({ kind: 'DIVINE_CUTIN' });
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

      // After 4 seconds: fire massive rainbow obliteration beam -> 999,999,999! (CRITICAL) -> Boss HP = 0
      const beamTimer = window.setTimeout(() => {
        setSecretRescueState({ stage: 'BEAM', mode, targetName });
        emitBattleAction({
          kind: 'DIVINE_BEAM',
          popups: [
            {
              target: 'boss',
              kind: 'rainbow_crit',
              text: '999,999,999!',
              subLabel: 'CRITICAL! ⚡ มหาเทพแบงค์สุดหล่อ',
            },
          ],
        });
        if (onPlayDivineBeam) onPlayDivineBeam();
        else if (onPlayCritHit) onPlayCritHit();
        else onPlayHit();

        triggerScreenShake('heavy');
        triggerScreenFlash('gold');
        setBossHitPulse(true);
        const pulseTimer = window.setTimeout(() => setBossHitPulse(false), 360);
        rescueTimersRef.current.push(pulseTimer);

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
      }, 4000);

      // Finish rescue transition & award full stage rewards
      const finishTimer = window.setTimeout(() => {
        setSecretRescueState(null);
        if (mode === 'TOWER' && towerFloorCfg) {
          concludeTowerVictory(finalParty, towerFloorCfg, true);
        } else {
          concludeVictory(finalParty, true);
        }
      }, 5400);

      rescueTimersRef.current.push(beamTimer, finishTimer);
      return;
    }

    // 50% normal defeat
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

    combatRef.current = {
      mode: 'TOWER',
      boss: selectedBoss,
      towerFloor: floorCfg,
      towerBossSkill: rolledBossSkill,
      party: units,
      bossHp: floorCfg.totalHp,
      towerEnemies: initialEnemies,
      tankUnitId: units[0]?.id ?? null,
      focusedEnemyId: initialEnemies[0]?.id ?? null,
      bossTurnCount: 0,
      settled: false,
    };
    skillCooldownEndsRef.current = { 1: 0, 2: 0, 3: 0, 4: 0 };
    bossDefDebuffEndRef.current = 0;
    holyShieldEndRef.current = 0;
    setBattleClockNow(Date.now());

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
    setShakeIntensity('none');
    setFlashState(null);
    setShowSquadTray(false);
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
        ? `⚡ Auto-Battle! หอคอยชั้นที่ ${floorCfg.floor}: ${floorCfg.titleTh}${skillAnnouncement}`
        : `⚡ Auto-Battle! หอคอยชั้นที่ ${floorCfg.floor}: กองทัพมอนสเตอร์ ${floorCfg.waveSize} ตัว!`,
    ]);
    setPhase('BATTLE');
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
                combatRef.current.settled = true;
                clearRescueTimers();
                setSecretRescueState(null);
                setPhase('PREP');
              }}
              className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              กลับหน้าเตรียมทีม
            </button>
          </div>

          {/* Full 3D Real-Time Action Battle Arena (Fantasy-Realistic PBR + Dynamic Combat Choreography) */}
          <div
            className={`relative overflow-hidden rounded-3xl border-2 p-3 sm:p-5 text-white transition-colors duration-200 space-y-4 ${
              shakeIntensity === 'heavy'
                ? 'animate-battle-shake-heavy'
                : shakeIntensity === 'light'
                ? 'animate-battle-shake-light'
                : ''
            } ${
              secretRescueState
                ? 'border-amber-300 bg-[#1B102E] ring-2 ring-amber-300/80'
                : bossUltPulse || isBossEnraged
                ? 'border-rose-500 bg-[#25101A]'
                : 'border-[#3E3554] bg-[#181224]'
            }`}
          >
            {/* 3D Battle Viewport + Floating Damage & Secret Rescue Overlays */}
            <div className="relative">
              {(() => {
                const arenaTheme: BattleArenaThemeId = isTowerMode
                  ? currentTowerFloor.floor >= 81
                    ? 'celestial_altar'
                    : currentTowerFloor.floor >= 61
                    ? 'abyss_void'
                    : currentTowerFloor.floor >= 41
                    ? 'lava_cave'
                    : 'ancient_temple'
                  : selectedBaseBossId === 'dragon_nest' || selectedBaseBossId === 'fat_hound_chase'
                  ? 'lava_cave'
                  : selectedBaseBossId === 'god_temple' || selectedBaseBossId === 'skinny_flying_dog'
                  ? 'celestial_altar'
                  : selectedBaseBossId === 'abyss_hell' ||
                    selectedBaseBossId === 'hell_ex_wife' ||
                    selectedBoss.isExtremeAbyss
                  ? 'abyss_void'
                  : 'ancient_temple';

                const arenaLabelTh =
                  arenaTheme === 'lava_cave'
                    ? '🌋 สนามประลองถ้ำลาวาอเวจี'
                    : arenaTheme === 'celestial_altar'
                    ? '✨ แท่นบูชาลอยฟ้าดาราจักร'
                    : arenaTheme === 'abyss_void'
                    ? '🌑 มิติรอยแยกแห่งความว่างเปล่า'
                    : '🏛️ วิหารโบราณพังทลาย';

                const visualParty: BattlePetVisualUnit[] = party.map((u) => ({
                  id: u.id,
                  name: u.name,
                  species: u.species,
                  rarity: normalizeRarity(u.rarity),
                  hp: u.hp,
                  maxHp: u.maxHp,
                  isTank: u.hp > 0 && tankUnitId === u.id,
                  isStunned: (u.stunTurns ?? 0) > 0,
                  isFrozen: Boolean(u.isFrozen),
                }));

                const visualEnemies: BattleEnemyVisualUnit[] = isTowerMode
                  ? towerEnemies.map((mob) => ({
                      id: mob.id,
                      name: mob.nameTh,
                      hp: mob.hp,
                      maxHp: mob.maxHp,
                      towerSpriteId: mob.spriteId,
                      isBoss: mob.isBoss,
                      isExtremeAbyss: currentTowerFloor.floor >= 70,
                      isFocused: mob.hp > 0 && focusedEnemyId === mob.id,
                    }))
                  : [
                      {
                        id: selectedBaseBossId,
                        name: selectedBoss.nameTh,
                        hp: bossHp,
                        maxHp: selectedBoss.maxHp,
                        bossId: selectedBaseBossId,
                        isBoss: true,
                        isExtremeAbyss: Boolean(selectedBoss.isExtremeAbyss),
                        isEnraged: isBossEnraged,
                      },
                    ];

                return (
                  <>
                    <DungeonBattleScene3D
                      arenaTheme={arenaTheme}
                      character={character}
                      equippedAura={equippedAura}
                      equippedWeaponDefId={equippedWeaponItem?.defId ?? null}
                      weaponEnhanceLevel={equippedWeaponItem?.enhanceLevel ?? 0}
                      party={visualParty}
                      enemies={visualEnemies}
                      battleActionEvent={battleActionEvent}
                      shieldActive={battleClockNow < holyShieldEndRef.current}
                      bossDefDebuffActive={battleClockNow < bossDefDebuffEndRef.current}
                      onSelectPet={(petId) => handleSelectBattleTank(petId)}
                      onSelectEnemy={(enemyId) => handleSelectFocusedEnemy(enemyId)}
                    />

                    {/* Compact Top-Left Arena & Active Buff HUD (zero backdrop-filter over WebGL) */}
                    <div className="pointer-events-none absolute left-3 top-3 z-20 flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-amber-300/40 bg-[#140d1d]/92 px-2.5 py-1 text-[11px] font-bold text-amber-200">
                        {arenaLabelTh}
                      </span>
                      <span className="rounded-lg border border-emerald-400/50 bg-[#0d1f18]/92 px-2.5 py-1 text-[10px] font-bold text-emerald-300">
                        ⚡ Auto-Battle
                      </span>
                      {battleClockNow < holyShieldEndRef.current && (
                        <span className="rounded-lg border border-cyan-300 bg-[#0b2738]/95 px-2.5 py-1 text-[10px] font-extrabold text-cyan-200 tabular-nums">
                          🛡️ เกราะอมตะ -80% ({((holyShieldEndRef.current - battleClockNow) / 1000).toFixed(1)}s)
                        </span>
                      )}
                      {battleClockNow < bossDefDebuffEndRef.current && (
                        <span className="rounded-lg border border-fuchsia-400 bg-[#2c0d36]/95 px-2.5 py-1 text-[10px] font-extrabold text-fuchsia-200 tabular-nums">
                          🐉 ลด DEF ศัตรู -30% ({((bossDefDebuffEndRef.current - battleClockNow) / 1000).toFixed(1)}s)
                        </span>
                      )}
                    </div>

                    {/* Top-Right Live Enemy HP Summary HUD (zero backdrop-filter over WebGL) */}
                    {phase === 'BATTLE' && (
                      <div className="pointer-events-none absolute right-3 top-3 z-20 w-[235px] sm:w-[270px] rounded-xl border border-rose-400/45 bg-[#1b0e19]/92 px-3 py-2 text-white">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                          <span className="truncate text-rose-200">
                            {isTowerMode ? currentTowerFloor.titleTh : selectedBoss.nameTh}
                          </span>
                          <span className="shrink-0 tabular-nums text-amber-200">
                            {formatCompactNumber(bossHp)}/
                            {formatCompactNumber(
                              isTowerMode ? currentTowerFloor.totalHp : selectedBoss.maxHp
                            )}
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-black/60">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400 transition-[width] duration-150"
                            style={{
                              width: `${Math.max(
                                0,
                                Math.min(
                                  100,
                                  Math.round(
                                    (bossHp /
                                      Math.max(
                                        1,
                                        isTowerMode ? currentTowerFloor.totalHp : selectedBoss.maxHp
                                      )) *
                                      100
                                  )
                                )
                              )}%`,
                            }}
                          />
                        </div>
                        <p className="mt-1 text-[10px] text-white/75 truncate">
                          คลิกสัตว์/มอนสเตอร์ในฉาก 3D เพื่อสลับแทงค์หรือล็อกเป้า
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Flash Light Overlay on Crit / Boss Ultimate */}
              {flashState && (
                <div
                  key={flashState.nonce}
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-0 z-30 rounded-2xl animate-screen-flash ${
                    flashState.tone === 'gold'
                      ? 'bg-gradient-to-r from-amber-300/40 via-yellow-200/45 to-amber-400/40'
                      : flashState.tone === 'purple'
                      ? 'bg-gradient-to-r from-purple-600/40 via-fuchsia-500/40 to-rose-600/40'
                      : 'bg-gradient-to-r from-rose-600/45 via-red-500/50 to-orange-500/40'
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

              {/* Bottom-Docked 4 Hero Skills Action Bar inside Active Battle */}
              {phase === 'BATTLE' && !secretRescueState && (
                <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {HERO_SKILLS.map((skill) => {
                    const remainingMs = Math.max(
                      0,
                      skillCooldownEndsRef.current[skill.slot] - battleClockNow
                    );
                    const onCooldown = remainingMs > 0;
                    const cdPct = onCooldown
                      ? Math.min(100, Math.round((remainingMs / skill.cooldownMs) * 100))
                      : 0;
                    return (
                      <button
                        key={skill.slot}
                        type="button"
                        disabled={onCooldown}
                        onClick={() => handleTriggerHeroSkill(skill.slot)}
                        className={`relative overflow-hidden flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 text-left transition-transform ${
                          onCooldown
                            ? 'border-white/15 bg-[#1f192d] text-white/60 cursor-not-allowed'
                            : `bg-gradient-to-br ${skill.accentClass} shadow-lg hover:scale-[1.02] active:scale-[0.98] cursor-pointer`
                        }`}
                      >
                        {onCooldown && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 bg-white/10 transition-[width] duration-100"
                            style={{ width: `${100 - cdPct}%` }}
                          />
                        )}
                        <span className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-black/30 text-2xl">
                          {skill.icon}
                        </span>
                        <div className="relative z-10 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-display text-xs sm:text-sm font-extrabold truncate">
                              {skill.nameTh}
                            </span>
                            {onCooldown ? (
                              <span className="shrink-0 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-black text-amber-300 tabular-nums">
                                {(remainingMs / 1000).toFixed(1)}s
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-md bg-black/30 px-1.5 py-0.5 text-[10px] font-bold uppercase">
                                {skill.cooldownMs / 1000}s CD
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[10px] font-semibold opacity-90 truncate">
                            {skill.descTh}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Compact Collapsible Tactical Details & Live Feed */}
            {phase === 'BATTLE' && (
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-black/30 px-3.5 py-2 text-xs">
                <p className="min-w-0 flex-1 truncate font-semibold text-amber-100">
                  {combatLog[0] ?? 'กำลังประสานการโจมตีอัตโนมัติ...'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowSquadTray((v) => !v)}
                  className="shrink-0 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
                >
                  {showSquadTray ? 'ซ่อนสถานะทีม/บอส ▲' : 'ดูสถานะทีม & บอส ▼'}
                </button>
              </div>
            )}

            {/* Tactical Team & Enemy Status Strip below 3D Stage (Collapsed during Battle unless toggled, always visible if needed) */}
            {(showSquadTray || phase !== 'BATTLE') && (
            <div className="relative z-10 grid grid-cols-1 md:grid-cols-[1.08fr_auto_1fr] items-start gap-4">
              {/* Player's Offspring Team (with Switch Tank Selector) */}
              <div
                className={`space-y-2 transition-transform duration-150 ${
                  teamHitPulse ? '-translate-x-1.5' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-purple-200">
                    ทีมสัตว์เลี้ยง ({party.filter((u) => u.hp > 0).length}/{party.length} ตัว) · รุมตีอัตโนมัติ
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
                        disabled={isDead || phase !== 'BATTLE'}
                        onClick={() => handleSelectBattleTank(unit.id)}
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
                          disabled={!mobAlive || phase !== 'BATTLE'}
                          onClick={() => mobAlive && handleSelectFocusedEnemy(mob.id)}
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
                          <div className="flex items-center justify-center gap-1.5 rounded-xl bg-red-700/95 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-white">
                            <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                            <span>เทิร์นหน้าบอสปล่อยท่าไม้ตายหมู่ ×{activeUltMult}!</span>
                          </div>
                        )}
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
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 border border-yellow-300 px-3 py-1 text-[11px] font-bold text-white">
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
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-white">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                        <span>
                          เทิร์นหน้าบอสจะปล่อยท่าไม้ตาย{selectedBoss.isUltimateAoe ? 'หมู่' : ''} ×{selectedBoss.ultimateMultiplier}!
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            )}
          </div>

          {/* Victory / Defeat Result */}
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
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6F553C] pt-1">
              <span>
                ⚡ ระบบ Auto-Run Combat กำลังต่อสู้อัตโนมัติ · กดใช้ 4 สกิลพิเศษด้านบนได้ทันที
              </span>
              <span className="font-semibold text-[#5C4028]">
                {combatLog.slice(1, 3).join(' · ')}
              </span>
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

      {/* Full-Screen Secret Rescue Cut-In Overlay (50% Miracle Event) */}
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
                  เหตุการณ์ลับปาฏิหาริย์ (50%) · เตรียมปล่อยลำแสงทำลายล้างใส่ {secretRescueState.targetName}!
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
