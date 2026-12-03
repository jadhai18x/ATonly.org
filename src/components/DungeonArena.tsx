import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Anvil,
  CalendarClock,
  Crown,
  Flame,
  Heart,
  PackagePlus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ANIMAL_SPECIES,
  BossDef,
  BossDifficulty,
  CharacterConfig,
  DAILY_DUNGEON_MAX_ENTRIES,
  DUNGEON_BOSSES,
  DUNGEON_TIERS,
  DUNGEON_TIER_ORDER,
  DungeonTier,
  EQUIPMENT_DUNGEON_BOSSES,
  EQUIPMENT_ITEMS,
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
  getDungeonClearKey,
  getGearEffectiveStats,
  getScaledBoss,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite, BossSprite, GearSprite } from './AnimalArtwork';
import { CharacterAvatar } from './CharacterArtwork';
import { EquipmentGearPanel } from './EquipmentGearPanel';

export interface BossLootDrops {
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
  def: number;
  stunTurns?: number;
  defBreakTurns?: number;
  atkDebuffTurns?: number;
  corrodeTurns?: number;
  dispelledTurns?: number;
}

type DungeonSubTab = 'MAIN_DUNGEON' | 'EQUIPMENT_DUNGEON' | 'GEAR' | 'BLACKSMITH';

interface DailyDungeonTracker {
  dateKey: string;
  remaining: Record<string, number>;
}

const DAILY_LIMIT_STORAGE_KEY = 'happy_meadow_dungeon_daily_v2';
const LEGACY_DAILY_LIMIT_STORAGE_KEY = 'happy_meadow_dungeon_daily_v1';
const SELECTED_TIER_STORAGE_KEY = 'happy_meadow_dungeon_tier_v1';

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
    if (raw === 'low' || raw === 'mid' || raw === 'high' || raw === 'abyssal') {
      return raw;
    }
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
  petStatMultiplier?: number;
  onEquipGear: (uid: string) => void;
  onUnequipGear: (slot: GearSlot) => void;
  onEnhanceGear?: (
    uid: string,
    useDuplicate: boolean
  ) => { success: boolean; newLevel: number; messageTh: string } | void;
  onGoToShop?: () => void;
  onTogglePartyMember: (id: string) => void;
  onGoToRanch: () => void;
  onBattleVictory: (boss: BossDef, participantIds: string[], drops: BossLootDrops) => void;
  onPlayHit: () => void;
  onPlayHeal: () => void;
  onPlayVictory: () => void;
  onPlayFail: () => void;
}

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
  Abyssal: {
    badgeClass:
      'bg-gradient-to-r from-[#4C0519] via-[#7E22CE] to-[#BE123C] text-amber-200 border border-fuchsia-400 shadow-xs',
    cardAccent: 'border-fuchsia-400',
    labelTh: 'อเวจี · Nightmare',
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

  return {
    dragonPotions,
    sacredPotions,
    godEssence,
    chronoCrystals,
    cosmicHearts,
    enhanceStones,
    advEnhanceStones,
    coinMultiplier: hasGodSSSCoinBoost ? 2 : 1,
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
  petStatMultiplier = 1,
  onEquipGear,
  onUnequipGear,
  onEnhanceGear,
  onGoToShop,
  onTogglePartyMember,
  onGoToRanch,
  onBattleVictory,
  onPlayHit,
  onPlayHeal,
  onPlayVictory,
  onPlayFail,
}) => {
  const [subTab, setSubTab] = useState<DungeonSubTab>('MAIN_DUNGEON');
  const [selectedTier, setSelectedTier] = useState<DungeonTier>(loadSavedTier);
  const [selectedBossId, setSelectedBossId] = useState<string>(DUNGEON_BOSSES[0].id);
  const [activeBattleBoss, setActiveBattleBoss] = useState<BossDef | null>(null);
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
  });
  const [dailyTracker, setDailyTracker] = useState<DailyDungeonTracker>(loadDailyTracker);
  const [dailyResetNotice, setDailyResetNotice] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Persist selected tier
  useEffect(() => {
    try {
      window.localStorage.setItem(SELECTED_TIER_STORAGE_KEY, selectedTier);
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedTier]);

  // Persist daily tracker & auto-reset when crossing midnight
  useEffect(() => {
    try {
      window.localStorage.setItem(DAILY_LIMIT_STORAGE_KEY, JSON.stringify(dailyTracker));
    } catch {
      // Ignore storage quota errors
    }
  }, [dailyTracker]);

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

  const allBaseBosses = useMemo(
    () => [...DUNGEON_BOSSES, ...EQUIPMENT_DUNGEON_BOSSES],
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

  // Calculate equipped weapon + armor team bonus (including +1..+999 enhancement levels!)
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
  const gearBonusHp =
    (equippedWeaponStats?.bonusHp ?? 0) + (equippedArmorStats?.bonusHp ?? 0);
  const shrineBonusPct = Math.round((petStatMultiplier - 1) * 100);

  const getUnitBossDamageFactor = (
    rarityRaw: string,
    passiveId: PassiveSkillId | undefined,
    boss: BossDef
  ): number => {
    const r = normalizeRarity(rarityRaw);
    if (boss.abyssalArmorPct) {
      if (passiveId === 'godsss_omni_double') return 1.1;
      if (passiveId === 'godss_cosmic_drain') return 0.745;
      if (passiveId === 'gods_thunder_pierce') return 0.575;
      if (r === 'Common' || r === 'Rare') return 0.1;
      return 0.15;
    }
    if (boss.hasArmor) {
      if (passiveId === 'gods_thunder_pierce') return 1.5;
      if (passiveId === 'godsss_omni_double') return 1.35;
      if (r === 'Common' || r === 'Rare') return 0.1;
    }
    return 1;
  };

  const activePartySource = offspring.filter((o) => selectedPartyIds.includes(o.id));
  const hasGodFuryAura = activePartySource.some(
    (u) => (u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive) === 'god_crit_fury'
  );
  const effectivePrepAtk = activePartySource.reduce((sum, u) => {
    const passiveId = u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive;
    const armorMult = getUnitBossDamageFactor(u.rarity, passiveId, selectedBoss);
    const buffMult = hasGodFuryAura ? 1.15 : 1;
    const baseBuffedAtk = Math.round(u.atk * petStatMultiplier) + gearBonusAtk;
    return sum + Math.round(baseBuffedAtk * buffMult * armorMult);
  }, 0);

  const hasArmorBlockedUnit =
    Boolean(selectedBoss.hasArmor) &&
    activePartySource.some((u) => {
      const r = normalizeRarity(u.rarity);
      return r === 'Common' || r === 'Rare';
    });

  const remainingEntriesForSelected = selectedBoss.isEquipmentDungeon
    ? dailyTracker.remaining[selectedQuotaKey] ?? DAILY_DUNGEON_MAX_ENTRIES
    : null;

  const canEnterSelectedBoss =
    activePartySource.length > 0 &&
    (remainingEntriesForSelected === null || remainingEntriesForSelected > 0);

  const handleSelectTab = (tab: DungeonSubTab) => {
    setSubTab(tab);
    if (tab === 'EQUIPMENT_DUNGEON' && !selectedBaseBoss.isEquipmentDungeon) {
      setSelectedBossId(EQUIPMENT_DUNGEON_BOSSES[0].id);
    } else if (tab === 'MAIN_DUNGEON' && selectedBaseBoss.isEquipmentDungeon) {
      setSelectedBossId(DUNGEON_BOSSES[0].id);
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

  const concludeVictory = (finalParty: CombatUnit[]) => {
    const bossToReward = activeBattleBoss ?? selectedBoss;
    const drops = rollBossDrops(bossToReward, finalParty);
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

    const units: CombatUnit[] = activePartySource.map((o) => {
      const buffedMaxHp = Math.round(o.maxHp * petStatMultiplier) + gearBonusHp;
      const buffedAtk = Math.round(o.atk * petStatMultiplier) + gearBonusAtk;
      return {
        id: o.id,
        name: o.name,
        species: o.species,
        rarity: normalizeRarity(o.rarity),
        passiveSkill: o.passiveSkill ?? ANIMAL_SPECIES[o.species].defaultPassive,
        hp: buffedMaxHp,
        maxHp: buffedMaxHp,
        atk: buffedAtk,
        def: o.def,
        stunTurns: 0,
        defBreakTurns: 0,
        atkDebuffTurns: 0,
        corrodeTurns: 0,
        dispelledTurns: 0,
      };
    });

    setActiveBattleBoss(bossToFight);
    setParty(units);
    setTankUnitId(units[0]?.id ?? null);
    setBossHp(bossToFight.maxHp);
    setBossTurnCount(0);
    setEnergy(1);
    setIsBossTurn(false);
    setBossUltPulse(false);
    setLastDrops({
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
      gearBonusAtk > 0 || gearBonusHp > 0
        ? ` (โบนัสอุปกรณ์ +${gearBonusAtk.toLocaleString('th-TH')} ATK / +${gearBonusHp.toLocaleString('th-TH')} HP)`
        : '';
    const tierNote = DUNGEON_TIERS[fightTier].labelTh;

    setCombatLog([
      bossToFight.hasAbyssalDebuffs
        ? `เข้าสู่ ${bossToFight.dungeonNameTh} [${tierNote}]! เกราะอเวจี 85% + ไตรคำสาปทำงาน${gearNote}`
        : bossToFight.hasArmor
        ? `เข้าสู่ ${bossToFight.dungeonNameTh} [${tierNote}]! บอสมีเกราะกัน Common/Rare -90% DMG${gearNote}`
        : `เข้าสู่ ${bossToFight.dungeonNameTh} [${tierNote}]! ทีม ${units.length} ตัวพร้อมรุมตีบอส${gearNote}`,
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
            pct += u.passiveSkill === 'god_immortal_regen' ? 0.15 : 0.05;
          }
          if (cosmicDrainHealers.length > 0) {
            pct += 0.10;
          }
          const healAmt = Math.max(1, Math.round(u.maxHp * pct));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        if (cosmicDrainHealers.length > 0) {
          regenNotes.push('คลื่นจักรวาล godSS ฟื้นฟูทีม +10% & ลด ATK บอส -20%!');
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

      const aliveUnits = workingParty.filter((u) => u.hp > 0);
      if (aliveUnits.length === 0) {
        setIsBossTurn(false);
        setPhase('DEFEAT');
        onPlayFail();
        return;
      }

      const nextTurn = currentBossTurnCount + 1;
      const isUltimate = nextTurn % selectedBoss.ultimateEveryTurns === 0;
      const ultMult = isUltimate ? selectedBoss.ultimateMultiplier : 1;

      const isEnraged =
        selectedBoss.mechanic === 'enrage_lifesteal' &&
        currentBossHp < selectedBoss.maxHp * 0.5;
      const enrageMult = isEnraged ? 3 : 1;
      const bossAtkDebuffMult = cosmicDrainHealers.length > 0 ? 0.8 : 1;

      const logEntries: string[] = [];
      let reflectDmgTotal = 0;
      let totalDealtToParty = 0;
      let nextParty = [...workingParty];

      const computeSingleTargetDamage = (target: CombatUnit, strikeMult: number) => {
        const variance = 0.92 + Math.random() * 0.16;
        const effectiveDef =
          (target.corrodeTurns ?? 0) > 0
            ? Math.floor(target.def * 0.3)
            : (target.defBreakTurns ?? 0) > 0
            ? Math.floor(target.def * 0.5)
            : target.def;
        const rawDmg =
          selectedBoss.atk * ultMult * enrageMult * bossAtkDebuffMult * strikeMult * variance;
        let finalDmg = Math.max(4, Math.round(rawDmg - effectiveDef * 0.45));

        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(4, Math.round(finalDmg * 0.8));
          const rawReflect = Math.max(5, Math.round(target.atk * 0.15));
          const targetArmorMult = getUnitBossDamageFactor(
            target.rarity,
            target.passiveSkill,
            selectedBoss
          );
          reflectDmgTotal += Math.max(1, Math.round(rawReflect * targetArmorMult));
        }
        return finalDmg;
      };

      if (selectedBoss.mechanic === 'aoe_def_break') {
        // Boss hits ALL alive party units simultaneously & applies DEF break
        const aoeHitResults: string[] = [];
        nextParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const dmg = computeSingleTargetDamage(u, 0.72);
          totalDealtToParty += dmg;
          aoeHitResults.push(`${u.name} -${dmg.toLocaleString('th-TH')}`);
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
        // Boss strikes 2 times per turn!
        let strikeLogParts: string[] = [];
        for (let s = 0; s < 2; s++) {
          const curAlive = nextParty.filter((u) => u.hp > 0);
          if (curAlive.length === 0) break;
          const target = curAlive.find((u) => u.id === activeTankId) ?? curAlive[0];
          const dmg = computeSingleTargetDamage(target, 0.78);
          totalDealtToParty += dmg;
          nextParty = nextParty.map((u) =>
            u.id === target.id ? { ...u, hp: Math.max(0, u.hp - dmg) } : u
          );
          strikeLogParts.push(`${target.name} -${dmg.toLocaleString('th-TH')}`);
        }
        logEntries.unshift(
          `💨 ${selectedBoss.nameTh} โจมตีซ้ำ 2 ครั้ง! (${strikeLogParts.join(' / ')})`
        );
      } else {
        // Single-target hit on Frontline Tank (with stun_charge or enrage_lifesteal)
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
            `💢 โหมดคลั่ง ×3! ${selectedBoss.nameTh} ฟาด ${target.name} เสียหาย ${finalDmg.toLocaleString('th-TH')} หน่วย!`
          );
        } else if (isUltimate) {
          logEntries.unshift(
            `🔥 ท่าไม้ตายบอส! ${selectedBoss.nameTh} โจมตี ×${selectedBoss.ultimateMultiplier} ใส่ ${target.name} เสียหาย ${finalDmg.toLocaleString('th-TH')} หน่วย!`
          );
        } else {
          logEntries.unshift(
            `${selectedBoss.nameTh} โจมตี ${target.name} เสียหาย ${finalDmg.toLocaleString('th-TH')} หน่วย`
          );
        }

        if (applyStun && (nextParty.find((u) => u.id === target.id)?.hp ?? 0) > 0) {
          logEntries.unshift(`💫 ${target.name} ถูกพุ่งชนติดมึนงง 1 เทิร์น!`);
        }
      }

      // Abyssal Nightmare Debuffs:
      // 1) Corrode & Poison (every boss turn: -70% DEF & 15% Max HP poison)
      // 2) Dispel (every 2 turns: clears team buffs & -50% ATK for 2 turns)
      if (selectedBoss.hasAbyssalDebuffs) {
        const applyDispel = nextTurn % 2 === 0;
        let totalPoison = 0;
        nextParty = nextParty.map((u) => {
          if (u.hp <= 0) return u;
          const poisonDmg = Math.max(1, Math.round(u.maxHp * 0.15));
          totalPoison += poisonDmg;
          return {
            ...u,
            hp: Math.max(0, u.hp - poisonDmg),
            corrodeTurns: 2,
            ...(applyDispel ? { atkDebuffTurns: 2, dispelledTurns: 2 } : {}),
          };
        });
        logEntries.unshift(
          `☠️ คำสาปกัดกร่อน! ลด DEF ทีม -70% & พิษกัดเลือด 15% Max HP (รวม ${totalPoison.toLocaleString('th-TH')})`
        );
        if (applyDispel) {
          logEntries.unshift(
            `🌑 ลบล้างเทพเจ้า! บอสล้างบัฟทีมทั้งหมดและลด ATK ทีม -50% (2 เทิร์น)`
          );
        }
      }

      onPlayHit();
      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 240);
      if (isUltimate || isEnraged || selectedBoss.hasAbyssalDebuffs) {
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

      let nextBossHp = currentBossHp;
      if (reflectDmgTotal > 0) {
        nextBossHp = Math.max(0, nextBossHp - reflectDmgTotal);
        logEntries.unshift(
          `🔥 เกราะเปลวเพลิงสะท้อนใส่บอส ${reflectDmgTotal.toLocaleString('th-TH')} หน่วย!`
        );
      }

      if (selectedBoss.mechanic === 'enrage_lifesteal' && nextBossHp > 0 && totalDealtToParty > 0) {
        const lifestealHeal = Math.max(1, Math.round(totalDealtToParty * 0.5));
        nextBossHp = Math.min(selectedBoss.maxHp, nextBossHp + lifestealHeal);
        logEntries.unshift(
          `🩸 ${selectedBoss.nameTh} ดูดเลือดฟื้นฟู +${lifestealHeal.toLocaleString('th-TH')} HP!`
        );
      }

      setBossHp(nextBossHp);
      setCombatLog((prev) => [...logEntries, ...prev].slice(0, 4));

      if (nextBossHp <= 0) {
        concludeVictory(nextParty);
        return;
      }

      const stillAlive = nextParty.some((u) => u.hp > 0);
      setIsBossTurn(false);
      if (!stillAlive) {
        setPhase('DEFEAT');
        onPlayFail();
      }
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
      !hasDispel && alive.some((u) => u.passiveSkill === 'god_crit_fury') ? 1.15 : 1;
    const skillMult = isSpecial ? 1.85 : 1;

    let totalDmg = 0;
    let armorBlockedCount = 0;
    let evadedCount = 0;
    const critNotes: string[] = [];
    const damageByUnitId: Record<string, number> = {};

    for (const u of attackingUnits) {
      const hitCount = u.passiveSkill === 'godsss_omni_double' ? 2 : 1;
      const atkDebuffMult = (u.atkDebuffTurns ?? 0) > 0 ? 0.5 : 1;

      for (let h = 0; h < hitCount; h++) {
        // Boss Evasion (30%) for skinny_flying_dog (godSSS omni double cannot be dodged)
        if (
          selectedBoss.mechanic === 'evade_double' &&
          u.passiveSkill !== 'godsss_omni_double' &&
          Math.random() < 0.3
        ) {
          evadedCount += 1;
          continue;
        }

        let unitMult = 1;
        if (u.passiveSkill === 'godsss_omni_double') {
          if (Math.random() < 0.55) {
            unitMult = 2.5;
            if (h === 0) critNotes.push(`${u.name} ตีเบิ้ลคอสมิก ×2.5!`);
          } else if (h === 1) {
            critNotes.push(`${u.name} โจมตีเบิ้ล 2 ครั้งรวด!`);
          }
        } else if (u.passiveSkill === 'gods_thunder_pierce') {
          if (Math.random() < 0.4) {
            unitMult = 3.0;
            critNotes.push(`${u.name} สายฟ้าคริติคอล ×3.0!`);
          }
        } else if (u.passiveSkill === 'godss_cosmic_drain') {
          // Cosmic AoE wave adds +25% cosmic splash damage
          unitMult = 1.25;
          if (Math.random() < 0.45) {
            unitMult = 2.6;
            critNotes.push(`${u.name} คลื่นจักรวาลคริติคอล!`);
          }
        } else if (u.passiveSkill === 'god_crit_fury') {
          if (Math.random() < 0.5) {
            unitMult = 2.5;
            critNotes.push(`${u.name} คริติคอลสุริยัน ×2.5!`);
          }
        } else if (u.passiveSkill === 'crit_double') {
          if (Math.random() < 0.35) {
            unitMult = 2.0;
            critNotes.push(`${u.name} คริติคอล ×2.0!`);
          }
        } else if (Math.random() < 0.18) {
          unitMult = 1.35;
        }

        const armorPenMult = getUnitBossDamageFactor(
          u.rarity,
          u.passiveSkill,
          selectedBoss
        );

        if (armorPenMult < 0.5) {
          armorBlockedCount += 1;
        }

        const unitDmg = Math.max(
          1,
          u.atk *
            atkDebuffMult *
            teamAtkBuff *
            skillMult *
            unitMult *
            armorPenMult *
            (0.94 + Math.random() * 0.12)
        );
        totalDmg += unitDmg;
        damageByUnitId[u.id] = (damageByUnitId[u.id] ?? 0) + unitDmg;
      }
    }

    const dmg = Math.round(totalDmg);

    // Abyssal Boss Thorns (20% damage reflected back onto attacking pets)
    let totalThornsTaken = 0;
    let nextPartyAfterAttack = partyAfterStunClear;
    if (selectedBoss.hasAbyssalDebuffs && dmg > 0) {
      nextPartyAfterAttack = partyAfterStunClear.map((u) => {
        const dealt = damageByUnitId[u.id] ?? 0;
        if (u.hp <= 0 || dealt <= 0) return u;
        const thornsDmg = Math.max(1, Math.round(dealt * 0.2));
        totalThornsTaken += thornsDmg;
        return { ...u, hp: Math.max(0, u.hp - thornsDmg) };
      });
    }

    onPlayHit();
    if (dmg > 0) {
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 220);
    }
    if (totalThornsTaken > 0) {
      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 220);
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
        ? selectedBoss.abyssalArmorPct
          ? ' [เกราะอเวจีลดดาเมจ 85%!]'
          : ' [เกราะบอสลดดาเมจ Common/Rare -90%]'
        : '';
    const evadeSuffix = evadedCount > 0 ? ` [บอสบินหลบได้ ${evadedCount} ครั้ง!]` : '';
    const thornsSuffix =
      totalThornsTaken > 0
        ? ` · 🪞 เกราะสะท้อนโดนทีม -${totalThornsTaken.toLocaleString('th-TH')} HP`
        : '';
    const stunPrefix =
      stunnedNames.length > 0 ? `💫 ${stunnedNames.join(', ')} มึนงงไม่ได้ตี · ` : '';

    const msg =
      dmg === 0 && evadedCount > 0
        ? `${stunPrefix}${selectedBoss.nameTh} บินหลบการโจมตีทั้งหมดได้!`
        : isSpecial
        ? `${stunPrefix}ท่าไม้ตายทีม (${attackingUnits.length} ตัว)! เสียหาย ${dmg.toLocaleString('th-TH')}${critSuffix}${armorSuffix}${evadeSuffix}${thornsSuffix}`
        : `${stunPrefix}ทีมรุมตีบอส (${attackingUnits.length} ตัว)! เสียหาย ${dmg.toLocaleString('th-TH')}${critSuffix}${armorSuffix}${evadeSuffix}${thornsSuffix}`;
    setCombatLog((prev) => [msg, ...prev].slice(0, 4));

    if (nextBossHp <= 0) {
      concludeVictory(nextPartyAfterAttack);
      return;
    }

    if (nextAliveAfterAttack.length === 0) {
      setPhase('DEFEAT');
      onPlayFail();
      return;
    }

    triggerBossTurn(nextPartyAfterAttack, nextBossHp, resolvedTankId, bossTurnCount);
  };

  const handleTeamHeal = () => {
    if (phase !== 'BATTLE' || isBossTurn || energy < 1) return;

    onPlayHeal();
    const nextParty = party.map((u) => {
      if (u.hp <= 0) return u;
      const healAmount = Math.round(u.maxHp * 0.35);
      return {
        ...u,
        hp: Math.min(u.maxHp, u.hp + healAmount),
        stunTurns: 0,
      };
    });

    setParty(nextParty);
    setEnergy((prev) => Math.max(0, prev - 1));
    setCombatLog((prev) => ['ฟื้นพลังทีม +35% HP และล้างสถานะมึนงง!', ...prev].slice(0, 4));

    triggerBossTurn(nextParty, bossHp, tankUnitId, bossTurnCount);
  };

  const chargeStep = bossTurnCount % selectedBoss.ultimateEveryTurns;
  const isUltimateNextTurn = chargeStep === selectedBoss.ultimateEveryTurns - 1;
  const isBossEnraged =
    selectedBoss.mechanic === 'enrage_lifesteal' && bossHp < selectedBoss.maxHp * 0.5;

  const displayedBaseBosses =
    subTab === 'MAIN_DUNGEON' ? DUNGEON_BOSSES : EQUIPMENT_DUNGEON_BOSSES;

  const displayedBossList = useMemo(
    () => displayedBaseBosses.map((base) => getScaledBoss(base, selectedTier)),
    [displayedBaseBosses, selectedTier]
  );

  const activeTierMeta = DUNGEON_TIERS[selectedTier];
  const activeTierStyle = TIER_UI_STYLES[selectedTier];

  return (
    <section aria-label="ดันเจียนและระบบอุปกรณ์" className="space-y-5">
      {/* Top 2-Category Switcher + Gear Tab */}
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
                  ลงได้ไม่จำกัด · ฟาร์มเงิน น้ำยาผสม &amp; ขยายพื้นที่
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
              onClick={() => handleSelectTab('GEAR')}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'GEAR'
                  ? 'bg-[#5C3D24] text-white shadow-xs'
                  : 'border border-[#E5D2B5] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#F3E7D4]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>อุปกรณ์ (Gear)</span>
              {(gearBonusAtk > 0 || gearBonusHp > 0) && (
                <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">
                  +{gearBonusAtk.toLocaleString('th-TH')} ATK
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
              <span>โรงตีเหล็ก (+1~+999)</span>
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
          {/* Left: Tier Selector, Dungeon Picker & Offspring Party Setup */}
          <div className="space-y-6">
            {/* Boss Selection + 4-Tier Difficulty Selector */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFE3D2] pb-4">
                <div className="flex items-center gap-2.5">
                  {subTab === 'MAIN_DUNGEON' ? (
                    <Crown className="h-5 w-5 text-purple-700" />
                  ) : (
                    <Swords className="h-5 w-5 text-amber-600" />
                  )}
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#3B2818]">
                      {subTab === 'MAIN_DUNGEON'
                        ? 'หมวดที่ 1: ดันเจียนพิชิตบอส & สัตว์เทพ'
                        : 'หมวดที่ 2: ดันเจียนฟาร์มอาวุธ & ชุดเกราะ'}
                    </h1>
                    <p className="text-xs text-[#7A5E42]">
                      {subTab === 'MAIN_DUNGEON'
                        ? 'ลงได้ไม่จำกัดครั้ง · เลือกระดับล่าง / กลาง / สูง / อเวจี (Abyssal) เพื่อฟาร์มเงิน น้ำยา หินตีบวก และไอเทมเทพ!'
                        : 'แยกสิทธิ์วันละ 5 ครั้งต่อระดับ (ล่าง / กลาง / สูง / อเวจี) · ดรอปอาวุธ-เกราะระดับ Common ถึง Mythic-God!'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4-Tier Difficulty Selector (Low / Mid / High / Abyssal) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#3B2818]">
                    เลือกระดับความยาก (Difficulty Tier):
                  </p>
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${activeTierStyle.badgeClass}`}>
                    กำลังเลือก: {activeTierMeta.labelTh} ({activeTierMeta.badgeText})
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {DUNGEON_TIER_ORDER.map((tierId) => {
                    const meta = DUNGEON_TIERS[tierId];
                    const ui = TIER_UI_STYLES[tierId];
                    const active = selectedTier === tierId;
                    return (
                      <button
                        key={tierId}
                        type="button"
                        onClick={() => setSelectedTier(tierId)}
                        className={`flex flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition-all cursor-pointer ${
                          active ? ui.activeBtnClass : ui.inactiveBtnClass
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-1.5">
                          <span className="font-display text-xs font-bold">
                            {meta.labelTh}
                          </span>
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              active ? 'bg-black/25 text-white' : ui.badgeClass
                            }`}
                          >
                            {tierId === 'abyssal' ? '100M' : `×${meta.statMult}`}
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
                          {tierId === 'low'
                            ? 'พลัง & เงิน 1× · ดรอปพื้นฐาน'
                            : tierId === 'mid'
                            ? 'HP/ATK ×5 · ดรอป Legendary + หิน'
                            : tierId === 'high'
                            ? 'HP/ATK ×25 · ดรอป God + หินขั้นสูง'
                            : 'HP 100M · DEF 85% · Mythic-God'}
                        </span>
                      </button>
                    );
                  })}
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

                  const lowClears =
                    (bossClears[getDungeonClearKey(baseId, 'low')] ?? 0) +
                    (bossClears[baseId] ?? 0);
                  const midClears = bossClears[getDungeonClearKey(baseId, 'mid')] ?? 0;
                  const highClears = bossClears[getDungeonClearKey(baseId, 'high')] ?? 0;
                  const abyssalClears = bossClears[getDungeonClearKey(baseId, 'abyssal')] ?? 0;
                  const currentTierClears =
                    selectedTier === 'low'
                      ? lowClears
                      : selectedTier === 'mid'
                      ? midClears
                      : selectedTier === 'high'
                      ? highClears
                      : abyssalClears;

                  return (
                    <button
                      key={`${baseId}-${selectedTier}`}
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
                          <span className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold ${activeTierStyle.badgeClass}`}>
                            {activeTierMeta.shortLabelTh}
                          </span>
                          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${diffStyle.badgeClass}`}>
                            {diffStyle.labelTh}
                          </span>
                        </div>
                      </div>

                      <BossSprite bossId={baseId} size={88} className="animate-bob-soft mt-1" />
                      <h2 className="mt-2 font-display text-sm font-bold text-[#3B2818]">
                        {boss.nameTh}
                      </h2>
                      <div className="mt-1 text-xs font-semibold text-[#4A3525] tabular-nums">
                        HP {boss.maxHp.toLocaleString('th-TH')} · ATK {boss.atk.toLocaleString('th-TH')}
                      </div>

                      {boss.skillDescTh && (
                        <div className="mt-1.5 rounded-lg bg-amber-100/80 border border-amber-300 px-2 py-1 text-[10px] font-semibold text-amber-950 leading-snug">
                          ⚡ สกิลบอส: {boss.skillDescTh}
                        </div>
                      )}

                      {boss.hasArmor && (
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-900 border border-rose-300">
                          <ShieldAlert className="h-3 w-3 shrink-0" />
                          <span>
                            {boss.abyssalArmorPct
                              ? `เกราะอเวจีลดดาเมจ ${boss.abyssalArmorPct}% (ต้องใช้ godSS/godSSS เจาะเกราะ)`
                              : 'เกราะป้องกัน Common/Rare -90% DMG'}
                          </span>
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
                            อาวุธ +{dropWep.bonusAtk.toLocaleString('th-TH')} ATK · เกราะ +{dropArm.bonusHp.toLocaleString('th-TH')} HP
                          </p>
                        </div>
                      )}

                      <div className="mt-2 text-[11px] font-semibold text-amber-800 tabular-nums space-y-0.5">
                        <p>
                          รางวัล: +{boss.rewardCoins.toLocaleString('th-TH')} บาท
                          {boss.rewardPotions > 0 ? ` · +${boss.rewardPotions} น้ำยา` : ''}
                        </p>
                        {(boss.rewardEnhanceStones ||
                          boss.enhanceStoneChance ||
                          boss.rewardAdvEnhanceStones ||
                          boss.advEnhanceStoneChance) && (
                          <p className="text-sky-800">
                            🪨{' '}
                            {[
                              boss.rewardEnhanceStones
                                ? `หินตีบวก +${boss.rewardEnhanceStones}`
                                : boss.enhanceStoneChance
                                ? 'โอกาสหินตีบวก'
                                : null,
                              boss.rewardAdvEnhanceStones
                                ? `หินขั้นสูง +${boss.rewardAdvEnhanceStones}`
                                : boss.advEnhanceStoneChance
                                ? 'โอกาสหินขั้นสูง'
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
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

                      {(lowClears > 0 || midClears > 0 || highClears > 0 || abyssalClears > 0) && (
                        <p className="mt-1.5 text-[10px] font-semibold text-emerald-800 tabular-nums">
                          ชนะ{activeTierMeta.shortLabelTh} {currentTierClears} ครั้ง (รวม: ล่าง {lowClears} · กลาง {midClears} · สูง {highClears} · อเวจี {abyssalClears})
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Offspring Party Selector */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-[#3B2818]">
                    จัดทีมสัตว์เลี้ยงลงดันเจียน ({activePartySource.length}/3 ตัว)
                  </h2>
                  <p className="text-xs text-[#7A5E42] tabular-nums">
                    พลังโจมตีจริงต่อบอสนี้:{' '}
                    <strong className="text-[#3B2818]">
                      {effectivePrepAtk.toLocaleString('th-TH')}
                    </strong>
                    {(gearBonusAtk > 0 || gearBonusHp > 0) && (
                      <span className="ml-1.5 text-emerald-700 font-semibold">
                        (อุปกรณ์ +{gearBonusAtk.toLocaleString('th-TH')} ATK / +{gearBonusHp.toLocaleString('th-TH')} HP ต่อตัว)
                      </span>
                    )}
                    {shrineBonusPct > 0 && (
                      <span className="ml-1 text-amber-700 font-semibold">
                        (รูปปั้นเทพเจ้า +{shrineBonusPct}% ATK/HP)
                      </span>
                    )}
                    {hasGodFuryAura && (
                      <span className="ml-1 text-rose-700 font-semibold">(บัฟเทพ +15%)</span>
                    )}{' '}
                    · แนะนำ {selectedBoss.recommendedAtk.toLocaleString('th-TH')}+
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
                    ตีบวกอุปกรณ์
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

              {selectedBoss.hasAbyssalDebuffs && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-fuchsia-400 bg-gradient-to-r from-purple-950 via-rose-950 to-red-950 px-3.5 py-2.5 text-xs text-amber-100">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-fuchsia-300 mt-0.5" />
                  <span>
                    <strong>บอสระดับอเวจี (Nightmare):</strong> เกราะลดดาเมจ 85% · ลบล้างบัฟ &amp; ลด ATK ทีม -50% ทุก 2 เทิร์น · คำสาปพิษ 15%/เทิร์น + ลด DEF -70% · สะท้อนดาเมจ 20%! ต้องใช้ <strong>godSS / godSSS เจาะเกราะ</strong> และอุปกรณ์ตีบวก +20 ขึ้นไป
                  </span>
                </div>
              )}

              {hasArmorBlockedUnit && !selectedBoss.hasAbyssalDebuffs && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>
                    บอสระดับ <strong>{selectedBoss.difficulty}</strong> มีเกราะลดดาเมจของสัตว์ระดับ Common / Rare ลง 90% · แนะนำให้นำสัตว์ระดับ{' '}
                    <strong>Legendary</strong> หรือ <strong>God</strong> เข้าทีมเพื่อเจาะเกราะ!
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
                    const isPiercer = rarity !== 'Common' && rarity !== 'Rare';
                    const totalChildHp = Math.round(child.maxHp * petStatMultiplier) + gearBonusHp;
                    const totalChildAtk = Math.round(child.atk * petStatMultiplier) + gearBonusAtk;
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
                            HP {totalChildHp.toLocaleString('th-TH')} · ATK {totalChildAtk.toLocaleString('th-TH')}
                          </p>
                          {selectedBoss.hasArmor && (
                            <p
                              className={`text-[10px] font-bold ${
                                isPiercer ? 'text-emerald-700' : 'text-rose-600'
                              }`}
                            >
                              {isPiercer ? '✓ เจาะเกราะบอส 100%' : '✕ ติดเกราะ -90% DMG'}
                            </p>
                          )}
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
          <aside className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#3B2818]">
                เตรียมพร้อมเข้าดันเจียน
              </h2>
              <div className="flex items-center gap-1.5">
                <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${activeTierStyle.badgeClass}`}>
                  {activeTierMeta.shortLabelTh} (×{activeTierMeta.statMult})
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                    DIFFICULTY_STYLES[selectedBoss.difficulty].badgeClass
                  }`}
                >
                  {selectedBoss.difficulty}
                </span>
              </div>
            </div>
            <p className="mt-1 text-xs text-[#7A5E42]">
              ผู้ฝึกสัตว์: {character.name} · {selectedBoss.dungeonNameTh} · {activeTierMeta.labelTh}
            </p>

            <div className="mt-4 flex items-center justify-center rounded-2xl border border-[#EFE3D2] bg-gradient-to-b from-[#2E2540] to-[#1E192B] p-5 text-white">
              <div className="flex items-center gap-4">
                <CharacterAvatar character={character} size={96} />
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
                <span>ความยากที่เลือก</span>
                <span className="font-bold text-purple-800 text-right">
                  {activeTierMeta.labelTh} (HP/ATK ×{activeTierMeta.statMult})
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>พลังบอส</span>
                <span className="font-semibold text-rose-800">
                  HP {selectedBoss.maxHp.toLocaleString('th-TH')} · ATK {selectedBoss.atk.toLocaleString('th-TH')}
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>ทีมสัตว์เลี้ยง</span>
                <span className="font-semibold text-[#3B2818]">{activePartySource.length} / 3 ตัว</span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>บัฟอุปกรณ์สวมใส่</span>
                <span className="font-semibold text-emerald-700">
                  +{gearBonusAtk.toLocaleString('th-TH')} ATK · +{gearBonusHp.toLocaleString('th-TH')} HP
                </span>
              </div>
              {shrineBonusPct > 0 && (
                <div className="flex justify-between tabular-nums">
                  <span>พรรูปปั้นเทพเจ้าสัตว์เลี้ยง</span>
                  <span className="font-semibold text-amber-700">
                    +{shrineBonusPct}% ATK &amp; HP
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
                <span>รางวัลเมื่อชนะ</span>
                <span className="font-semibold text-amber-700 text-right">
                  +{(selectedBoss.rewardCoins * (hasGodSSSCoinBoostPrep ? 2 : 1)).toLocaleString('th-TH')} บาท
                  {hasGodSSSCoinBoostPrep ? ' (โบนัส godSSS ×2!)' : ''}
                  {selectedBoss.dropGearTier ? ` · อาวุธ & เกราะ Lv.${selectedBoss.dropGearTier}` : ''}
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
              <p className="font-bold text-[#3B2818]">ข้อมูลบอส & กติกา:</p>
              {selectedBoss.skillDescTh ? (
                <p>• สกิลพิเศษ: <strong>{selectedBoss.skillDescTh}</strong></p>
              ) : (
                <p>• ทุกๆ <strong>3 เทิร์น</strong> บอสจะปล่อยท่าไม้ตายรุนแรง</p>
              )}
              {selectedBoss.isEquipmentDungeon && (
                <p>• หักสิทธิ์เฉพาะ <strong>{activeTierMeta.labelTh}</strong> 1 ครั้งเมื่อเข้าสู้ (แยกโควต้า 5/5 ต่อระดับ)</p>
              )}
              {selectedBoss.hasArmor && (
                <p>• ระดับ <strong>Hell / Impossible</strong> ลดดาเมจ Common/Rare ลง <strong>90%</strong></p>
              )}
              <p>• ในสนามรบสามารถคลิกเลือก <strong>สลับตัวรับดาเมจ</strong> ก่อนเทิร์นบอสได้</p>
            </div>

            <button
              type="button"
              disabled={!canEnterSelectedBoss}
              onClick={startBattle}
              className={`mt-5 inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                canEnterSelectedBoss
                  ? 'bg-purple-600 text-white hover:bg-purple-700 cursor-pointer'
                  : 'bg-stone-100 text-stone-400 cursor-not-allowed'
              }`}
            >
              <Swords className="h-4 w-4" />
              <span>
                {remainingEntriesForSelected === 0
                  ? `หมดสิทธิ์${activeTierMeta.shortLabelTh}วันนี้ (0/5)`
                  : remainingEntriesForSelected !== null
                  ? `เข้าต่อสู้ ${activeTierMeta.shortLabelTh}! (${remainingEntriesForSelected}/${DAILY_DUNGEON_MAX_ENTRIES})`
                  : `เข้าสู่ ${selectedBoss.dungeonNameTh} [${activeTierMeta.shortLabelTh}]!`}
              </span>
            </button>
          </aside>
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
                    {selectedBoss.nameTh}
                  </h2>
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
                </div>
                <p className="text-xs text-[#7A5E42]">{selectedBoss.subtitleTh}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPhase('PREP')}
              className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              กลับหน้าเตรียมทีม
            </button>
          </div>

          {/* 2.5D Stone Dungeon Stage */}
          <div
            className={`relative overflow-hidden rounded-3xl border-2 p-5 sm:p-8 text-white transition-colors duration-200 ${
              bossUltPulse || isBossEnraged
                ? 'border-rose-500 bg-gradient-to-b from-[#5B1726] via-[#3A1424] to-[#1D1220]'
                : 'border-[#3E3554] bg-gradient-to-b from-[#332B47] via-[#272038] to-[#1D182B]'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-[1.08fr_auto_1fr] items-center gap-6">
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
                    const dmgFactor = getUnitBossDamageFactor(
                      rarity,
                      unit.passiveSkill,
                      selectedBoss
                    );
                    const armorBlocked = Boolean(selectedBoss.hasArmor) && dmgFactor < 0.5;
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
                            <span className="tabular-nums text-emerald-200 shrink-0">
                              {unit.hp.toLocaleString('th-TH')}/{unit.maxHp.toLocaleString('th-TH')}
                            </span>
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]">
                            {isTank ? (
                              <span className="inline-flex items-center gap-1 rounded bg-amber-400 px-1.5 py-0.5 font-bold text-amber-950">
                                <Shield className="h-2.5 w-2.5" />
                                ตัวรับดาเมจหลัก
                              </span>
                            ) : (
                              !isDead && (
                                <span className="rounded bg-white/15 px-1.5 py-0.5 text-white/80">
                                  สลับมารับดาเมจ
                                </span>
                              )
                            )}
                            {isStunned && (
                              <span className="inline-flex items-center gap-1 rounded bg-yellow-400 px-1.5 py-0.5 font-bold text-yellow-950">
                                <Zap className="h-2.5 w-2.5" />
                                มึนงง (ข้าม 1 เทิร์น)
                              </span>
                            )}
                            {isDefBroken && (
                              <span className="rounded bg-rose-500/70 px-1.5 py-0.5 font-bold text-white">
                                DEF ลด 50%
                              </span>
                            )}
                            {isAtkDebuffed && (
                              <span className="rounded bg-purple-700 px-1.5 py-0.5 font-bold text-white">
                                ATK -50%
                              </span>
                            )}
                            {isCorroded && (
                              <span className="rounded bg-rose-700 px-1.5 py-0.5 font-bold text-amber-100">
                                พิษ &amp; DEF -70%
                              </span>
                            )}
                            {isDispelled && (
                              <span className="rounded bg-black/60 px-1.5 py-0.5 font-bold text-fuchsia-200">
                                ถูกล้างบัฟ
                              </span>
                            )}
                            {selectedBoss.hasArmor && (
                              <span
                                className={`rounded px-1.5 py-0.5 font-semibold ${
                                  armorBlocked
                                    ? 'bg-rose-500/30 text-rose-200'
                                    : 'bg-emerald-500/30 text-emerald-200'
                                }`}
                              >
                                {selectedBoss.abyssalArmorPct
                                  ? `เจาะเกราะอเวจี ${Math.round(dmgFactor * 100)}%`
                                  : armorBlocked
                                  ? 'ติดเกราะ -90%'
                                  : 'เจาะเกราะ 100%'}
                              </span>
                            )}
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

              {/* Boss Display & Ultimate / Skill Status */}
              <div
                className={`flex flex-col items-center text-center transition-transform duration-150 ${
                  bossHitPulse ? 'translate-x-2 scale-95' : ''
                }`}
              >
                <div className="w-full max-w-[290px] space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-rose-200">{selectedBoss.nameTh}</span>
                    <span className="tabular-nums text-rose-100">
                      {bossHp.toLocaleString('th-TH')}/{selectedBoss.maxHp.toLocaleString('th-TH')} HP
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
                      <span>โหมดคลั่ง! ATK ×3 & ดูดเลือดทุกครั้งที่โจมตี</span>
                    </div>
                  )}

                  {selectedBoss.hasArmor && (
                    <div className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-950/80 border border-rose-400/50 px-2.5 py-1 text-[11px] font-semibold text-rose-200">
                      <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                      <span>
                        {selectedBoss.abyssalArmorPct
                          ? `เกราะอเวจีลดดาเมจ 85% + สะท้อน 20%`
                          : 'เกราะป้องกัน: ลดดาเมจ Common/Rare 90%'}
                      </span>
                    </div>
                  )}

                  {isUltimateNextTurn && bossHp > 0 && phase === 'BATTLE' && (
                    <div className="flex items-center justify-center gap-1.5 rounded-xl bg-rose-600/90 border border-amber-300 px-3 py-1.5 text-[11px] font-bold text-white animate-pulse">
                      <AlertTriangle className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                      <span>เทิร์นหน้าบอสจะปล่อยท่าไม้ตาย ×{selectedBoss.ultimateMultiplier}!</span>
                    </div>
                  )}
                </div>

                <div className="mt-4">
                  <BossSprite
                    bossId={selectedBaseBossId}
                    size={150}
                    className={bossHp > 0 ? 'animate-bob-soft' : 'opacity-40'}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Victory / Defeat Result OR Combat Controls */}
          {phase === 'VICTORY' ? (
            <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-emerald-950">
                ชัยชนะ! ปราบ {selectedBoss.nameTh} ({DUNGEON_TIERS[selectedBossTier].labelTh}) สำเร็จ
              </h3>
              <p className="mt-1 text-sm text-emerald-900 tabular-nums">
                ได้รับ +{(selectedBoss.rewardCoins * (lastDrops.coinMultiplier || 1)).toLocaleString('th-TH')} บาท
                {lastDrops.coinMultiplier > 1 && (
                  <span className="font-bold text-fuchsia-700"> (โบนัส godSSS +100% ×2!)</span>
                )}{' '}
                · +{selectedBoss.rewardPotions} น้ำยาผสมพันธุ์
                {lastDrops.enhanceStones > 0 && (
                  <span className="font-bold text-sky-800">
                    {' '}
                    · +{lastDrops.enhanceStones} หินตีบวก!
                  </span>
                )}
                {lastDrops.advEnhanceStones > 0 && (
                  <span className="font-bold text-fuchsia-800">
                    {' '}
                    · +{lastDrops.advEnhanceStones} หินตีบวกขั้นสูง!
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
              </p>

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
                              ? `+${def.bonusAtk.toLocaleString('th-TH')} ATK`
                              : `+${def.bonusHp.toLocaleString('th-TH')} HP`}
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
                    ไปโรงตีเหล็ก (ตีบวก +1~+999)
                  </button>
                )}
                <button
                  type="button"
                  disabled={
                    remainingEntriesForSelected !== null && remainingEntriesForSelected <= 0
                  }
                  onClick={startBattle}
                  className="min-h-[42px] rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-stone-300 disabled:text-stone-500 cursor-pointer disabled:cursor-not-allowed"
                >
                  {remainingEntriesForSelected === 0
                    ? 'หมดสิทธิ์วันนี้แล้ว (0/5)'
                    : 'ท้าสู้บอสนี้อีกครั้ง'}
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('PREP')}
                  className="min-h-[42px] rounded-xl border border-emerald-300 bg-white px-5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                >
                  เลือกดันเจียนอื่น
                </button>
              </div>
            </div>
          ) : phase === 'DEFEAT' ? (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 p-6 text-center">
              <h3 className="font-display text-lg font-bold text-rose-950">
                ทีมสัตว์เลี้ยงพ่ายแพ้ต่อ {selectedBoss.nameTh}!
              </h3>
              <p className="mt-1 text-sm text-rose-900">
                {selectedBoss.hasArmor
                  ? 'บอสระดับนี้มีเกราะลดดาเมจ Common/Rare 90% ลองผสมและอัปเกรดสัตว์ Legendary หรือ God มาลุยนะ!'
                  : 'ลองสวมใส่อุปกรณ์ระดับสูงขึ้น สลับตัวถึกมารับดาเมจ หรืออัปเกรดสัตว์เลี้ยงเพิ่มเติม'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  disabled={
                    remainingEntriesForSelected !== null && remainingEntriesForSelected <= 0
                  }
                  onClick={startBattle}
                  className="min-h-[42px] rounded-xl bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:bg-stone-300 disabled:text-stone-500 cursor-pointer disabled:cursor-not-allowed"
                >
                  {remainingEntriesForSelected === 0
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
                      ? 'บอสกำลังโจมตี...'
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
                    onClick={() => handlePlayerAttack(false)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-amber-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4" />
                    <span>รุมโจมตี (+1 พลัง)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 2}
                    onClick={() => handlePlayerAttack(true)}
                    className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-purple-700 disabled:bg-stone-200 disabled:text-stone-400 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>ท่าไม้ตาย (ใช้ 2 พลัง)</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBossTurn || energy < 1}
                    onClick={handleTeamHeal}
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
    </section>
  );
};
