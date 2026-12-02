import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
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
  EQUIPMENT_DUNGEON_BOSSES,
  EQUIPMENT_ITEMS,
  EquippedGearState,
  GearSlot,
  MATERIALS,
  MATERIAL_ORDER,
  MaterialId,
  OffspringAnimal,
  OwnedGearItem,
  PASSIVE_SKILLS,
  PassiveSkillId,
  RARITY_META,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite, BossSprite, GearSprite } from './AnimalArtwork';
import { CharacterAvatar } from './CharacterArtwork';
import { EquipmentGearPanel } from './EquipmentGearPanel';

export interface BossLootDrops {
  dragonPotions: number;
  sacredPotions: number;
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
}

type DungeonSubTab = 'EQUIPMENT_DUNGEON' | 'MAIN_DUNGEON' | 'GEAR';

interface DailyDungeonTracker {
  dateKey: string;
  remaining: Record<string, number>;
}

const DAILY_LIMIT_STORAGE_KEY = 'happy_meadow_dungeon_daily_v1';

function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildFreshDailyTracker(dateKey: string = getLocalDateKey()): DailyDungeonTracker {
  const remaining: Record<string, number> = {};
  EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
    remaining[b.id] = DAILY_DUNGEON_MAX_ENTRIES;
  });
  return { dateKey, remaining };
}

function loadDailyTracker(): DailyDungeonTracker {
  const today = getLocalDateKey();
  if (typeof window === 'undefined') return buildFreshDailyTracker(today);
  try {
    const raw = window.localStorage.getItem(DAILY_LIMIT_STORAGE_KEY);
    if (!raw) return buildFreshDailyTracker(today);
    const parsed = JSON.parse(raw) as Partial<DailyDungeonTracker>;
    if (!parsed || parsed.dateKey !== today || !parsed.remaining) {
      return buildFreshDailyTracker(today);
    }
    const remaining: Record<string, number> = {};
    EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
      const val = parsed.remaining?.[b.id];
      remaining[b.id] =
        typeof val === 'number' && Number.isFinite(val)
          ? Math.max(0, Math.min(DAILY_DUNGEON_MAX_ENTRIES, Math.floor(val)))
          : DAILY_DUNGEON_MAX_ENTRIES;
    });
    return { dateKey: today, remaining };
  } catch {
    return buildFreshDailyTracker(today);
  }
}

interface DungeonArenaProps {
  character: CharacterConfig;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  bossClears: Record<string, number>;
  gearInventory: OwnedGearItem[];
  equippedGear: EquippedGearState;
  onEquipGear: (uid: string) => void;
  onUnequipGear: (slot: GearSlot) => void;
  onTogglePartyMember: (id: string) => void;
  onGoToRanch: () => void;
  onBattleVictory: (boss: BossDef, participantIds: string[], drops: BossLootDrops) => void;
  onPlayHit: () => void;
  onPlayHeal: () => void;
  onPlayVictory: () => void;
  onPlayFail: () => void;
}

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
};

function rollBossDrops(boss: BossDef): BossLootDrops {
  let dragonPotions = boss.rewardDragonPotions ?? 0;
  if (boss.dragonPotionChance && Math.random() < boss.dragonPotionChance) {
    dragonPotions += 1;
  }

  let sacredPotions = boss.rewardSacredPotions ?? 0;
  if (boss.sacredPotionChance && Math.random() < boss.sacredPotionChance) {
    sacredPotions += 1;
  }

  const materials: Partial<Record<MaterialId, number>> = {
    ...(boss.rewardMaterials ?? {}),
  };

  const gearDefIds: string[] = [];
  if (boss.dropWeaponId && EQUIPMENT_ITEMS[boss.dropWeaponId]) {
    gearDefIds.push(boss.dropWeaponId);
  }
  if (boss.dropArmorId && EQUIPMENT_ITEMS[boss.dropArmorId]) {
    gearDefIds.push(boss.dropArmorId);
  }

  return { dragonPotions, sacredPotions, materials, gearDefIds };
}

export const DungeonArena: React.FC<DungeonArenaProps> = ({
  character,
  offspring,
  selectedPartyIds,
  bossClears,
  gearInventory,
  equippedGear,
  onEquipGear,
  onUnequipGear,
  onTogglePartyMember,
  onGoToRanch,
  onBattleVictory,
  onPlayHit,
  onPlayHeal,
  onPlayVictory,
  onPlayFail,
}) => {
  const [subTab, setSubTab] = useState<DungeonSubTab>('EQUIPMENT_DUNGEON');
  const [selectedBossId, setSelectedBossId] = useState<string>(EQUIPMENT_DUNGEON_BOSSES[0].id);
  const [phase, setPhase] = useState<'PREP' | 'BATTLE' | 'VICTORY' | 'DEFEAT'>('PREP');
  const [bossHp, setBossHp] = useState<number>(EQUIPMENT_DUNGEON_BOSSES[0].maxHp);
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

  const allBosses = useMemo(
    () => [...EQUIPMENT_DUNGEON_BOSSES, ...DUNGEON_BOSSES],
    []
  );

  const selectedBoss =
    allBosses.find((b) => b.id === selectedBossId) ?? EQUIPMENT_DUNGEON_BOSSES[0];

  // Calculate equipped weapon + armor team bonus
  const equippedWeapon = useMemo(() => {
    const item = gearInventory.find((g) => g.uid === equippedGear.weaponUid);
    return item ? EQUIPMENT_ITEMS[item.defId] ?? null : null;
  }, [gearInventory, equippedGear.weaponUid]);

  const equippedArmor = useMemo(() => {
    const item = gearInventory.find((g) => g.uid === equippedGear.armorUid);
    return item ? EQUIPMENT_ITEMS[item.defId] ?? null : null;
  }, [gearInventory, equippedGear.armorUid]);

  const gearBonusAtk = (equippedWeapon?.bonusAtk ?? 0) + (equippedArmor?.bonusAtk ?? 0);
  const gearBonusHp = (equippedWeapon?.bonusHp ?? 0) + (equippedArmor?.bonusHp ?? 0);

  const activePartySource = offspring.filter((o) => selectedPartyIds.includes(o.id));
  const hasGodFuryAura = activePartySource.some(
    (u) => (u.passiveSkill ?? ANIMAL_SPECIES[u.species].defaultPassive) === 'god_crit_fury'
  );
  const effectivePrepAtk = activePartySource.reduce((sum, u) => {
    const r = normalizeRarity(u.rarity);
    const armorMult = selectedBoss.hasArmor && (r === 'Common' || r === 'Rare') ? 0.1 : 1;
    const buffMult = hasGodFuryAura ? 1.15 : 1;
    return sum + Math.round((u.atk + gearBonusAtk) * buffMult * armorMult);
  }, 0);

  const hasArmorBlockedUnit =
    Boolean(selectedBoss.hasArmor) &&
    activePartySource.some((u) => {
      const r = normalizeRarity(u.rarity);
      return r === 'Common' || r === 'Rare';
    });

  const remainingEntriesForSelected = selectedBoss.isEquipmentDungeon
    ? dailyTracker.remaining[selectedBoss.id] ?? DAILY_DUNGEON_MAX_ENTRIES
    : null;

  const canEnterSelectedBoss =
    activePartySource.length > 0 &&
    (remainingEntriesForSelected === null || remainingEntriesForSelected > 0);

  const handleSelectTab = (tab: DungeonSubTab) => {
    setSubTab(tab);
    if (tab === 'EQUIPMENT_DUNGEON' && !selectedBoss.isEquipmentDungeon) {
      setSelectedBossId(EQUIPMENT_DUNGEON_BOSSES[0].id);
    } else if (tab === 'MAIN_DUNGEON' && selectedBoss.isEquipmentDungeon) {
      setSelectedBossId(DUNGEON_BOSSES[0].id);
    }
  };

  const handleResetDailyForTesting = () => {
    const fresh = buildFreshDailyTracker(getLocalDateKey());
    setDailyTracker(fresh);
    setDailyResetNotice('รีเซ็ตสิทธิ์ลงดันเจียนอุปกรณ์ทั้งหมดเป็น 5/5 ครั้งแล้ว!');
    window.setTimeout(() => setDailyResetNotice(null), 3500);
  };

  const concludeVictory = (finalParty: CombatUnit[]) => {
    const drops = rollBossDrops(selectedBoss);
    setLastDrops(drops);
    setIsBossTurn(false);
    setPhase('VICTORY');
    onPlayVictory();
    onBattleVictory(
      selectedBoss,
      finalParty.map((u) => u.id),
      drops
    );
  };

  const startBattle = () => {
    if (activePartySource.length === 0) return;

    // Auto-check midnight rollover before deducting quota
    const today = getLocalDateKey();
    const currentTracker =
      dailyTracker.dateKey === today ? dailyTracker : buildFreshDailyTracker(today);

    if (selectedBoss.isEquipmentDungeon) {
      const rem = currentTracker.remaining[selectedBoss.id] ?? DAILY_DUNGEON_MAX_ENTRIES;
      if (rem <= 0) return;
      setDailyTracker({
        dateKey: today,
        remaining: {
          ...currentTracker.remaining,
          [selectedBoss.id]: Math.max(0, rem - 1),
        },
      });
    } else if (dailyTracker.dateKey !== today) {
      setDailyTracker(currentTracker);
    }

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const units: CombatUnit[] = activePartySource.map((o) => ({
      id: o.id,
      name: o.name,
      species: o.species,
      rarity: normalizeRarity(o.rarity),
      passiveSkill: o.passiveSkill ?? ANIMAL_SPECIES[o.species].defaultPassive,
      hp: o.maxHp + gearBonusHp,
      maxHp: o.maxHp + gearBonusHp,
      atk: o.atk + gearBonusAtk,
      def: o.def,
      stunTurns: 0,
      defBreakTurns: 0,
    }));

    setParty(units);
    setTankUnitId(units[0]?.id ?? null);
    setBossHp(selectedBoss.maxHp);
    setBossTurnCount(0);
    setEnergy(1);
    setIsBossTurn(false);
    setBossUltPulse(false);
    setLastDrops({
      dragonPotions: 0,
      sacredPotions: 0,
      materials: {},
      gearDefIds: [],
    });

    const gearNote =
      gearBonusAtk > 0 || gearBonusHp > 0
        ? ` (โบนัสอุปกรณ์ +${gearBonusAtk.toLocaleString('th-TH')} ATK / +${gearBonusHp.toLocaleString('th-TH')} HP)`
        : '';

    setCombatLog([
      selectedBoss.hasArmor
        ? `เข้าสู่ ${selectedBoss.dungeonNameTh}! บอสมีเกราะกัน Common/Rare -90% DMG${gearNote}`
        : `เข้าสู่ ${selectedBoss.dungeonNameTh}! ทีม ${units.length} ตัวพร้อมรุมตีบอส${gearNote}`,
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
      // 1. Per-turn passive HP regeneration for alive units & decrement defBreak
      let workingParty = currentParty.map((u) => ({
        ...u,
        defBreakTurns: u.defBreakTurns && u.defBreakTurns > 0 ? u.defBreakTurns - 1 : 0,
      }));
      const regenNotes: string[] = [];

      const godHealers = workingParty.filter(
        (u) => u.hp > 0 && u.passiveSkill === 'god_immortal_regen'
      );
      if (godHealers.length > 0) {
        workingParty = workingParty.map((u) => {
          if (u.hp <= 0) return u;
          const pct = u.passiveSkill === 'god_immortal_regen' ? 0.15 : 0.05;
          const healAmt = Math.max(1, Math.round(u.maxHp * pct));
          return { ...u, hp: Math.min(u.maxHp, u.hp + healAmt) };
        });
        regenNotes.push('พรแห่งนิรันดร์ฟื้นฟูเลือดทีมอัตโนมัติ!');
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

      const logEntries: string[] = [];
      let reflectDmgTotal = 0;
      let totalDealtToParty = 0;
      let nextParty = [...workingParty];

      const computeSingleTargetDamage = (target: CombatUnit, strikeMult: number) => {
        const variance = 0.92 + Math.random() * 0.16;
        const effectiveDef =
          (target.defBreakTurns ?? 0) > 0 ? Math.floor(target.def * 0.5) : target.def;
        const rawDmg = selectedBoss.atk * ultMult * enrageMult * strikeMult * variance;
        let finalDmg = Math.max(4, Math.round(rawDmg - effectiveDef * 0.45));

        if (target.passiveSkill === 'ember_thorns') {
          finalDmg = Math.max(4, Math.round(finalDmg * 0.8));
          const rawReflect = Math.max(5, Math.round(target.atk * 0.15));
          const targetArmorMult =
            selectedBoss.hasArmor &&
            (normalizeRarity(target.rarity) === 'Common' ||
              normalizeRarity(target.rarity) === 'Rare')
              ? 0.1
              : 1;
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

      onPlayHit();
      setTeamHitPulse(true);
      window.setTimeout(() => setTeamHitPulse(false), 240);
      if (isUltimate || isEnraged) {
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

    const teamAtkBuff = alive.some((u) => u.passiveSkill === 'god_crit_fury') ? 1.15 : 1;
    const skillMult = isSpecial ? 1.85 : 1;

    let totalDmg = 0;
    let armorBlockedCount = 0;
    let evadedCount = 0;
    const critNotes: string[] = [];

    for (const u of attackingUnits) {
      // Boss Evasion (30%) for skinny_flying_dog
      if (selectedBoss.mechanic === 'evade_double' && Math.random() < 0.3) {
        evadedCount += 1;
        continue;
      }

      let unitMult = 1;
      if (u.passiveSkill === 'god_crit_fury') {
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

      const r = normalizeRarity(u.rarity);
      const armorPenMult =
        selectedBoss.hasArmor && (r === 'Common' || r === 'Rare') ? 0.1 : 1;
      if (armorPenMult < 1) {
        armorBlockedCount += 1;
      }

      const unitDmg =
        u.atk * teamAtkBuff * skillMult * unitMult * armorPenMult * (0.94 + Math.random() * 0.12);
      totalDmg += Math.max(1, unitDmg);
    }

    const dmg = Math.round(totalDmg);

    onPlayHit();
    if (dmg > 0) {
      setBossHitPulse(true);
      window.setTimeout(() => setBossHitPulse(false), 220);
    }

    const nextBossHp = Math.max(0, bossHp - dmg);
    setParty(partyAfterStunClear);
    setBossHp(nextBossHp);
    setEnergy((prev) => (isSpecial ? Math.max(0, prev - 2) : Math.min(3, prev + 1)));

    const critSuffix = critNotes.length > 0 ? ` (${critNotes[0]})` : '';
    const armorSuffix =
      armorBlockedCount > 0 ? ' [เกราะบอสลดดาเมจ Common/Rare -90%]' : '';
    const evadeSuffix = evadedCount > 0 ? ` [บอสบินหลบได้ ${evadedCount} ครั้ง!]` : '';
    const stunPrefix =
      stunnedNames.length > 0 ? `💫 ${stunnedNames.join(', ')} มึนงงไม่ได้ตี · ` : '';

    const msg =
      dmg === 0 && evadedCount > 0
        ? `${stunPrefix}${selectedBoss.nameTh} บินหลบการโจมตีทั้งหมดได้!`
        : isSpecial
        ? `${stunPrefix}ท่าไม้ตายทีม (${attackingUnits.length} ตัว)! เสียหาย ${dmg.toLocaleString('th-TH')}${critSuffix}${armorSuffix}${evadeSuffix}`
        : `${stunPrefix}ทีมรุมตีบอส (${attackingUnits.length} ตัว)! เสียหาย ${dmg.toLocaleString('th-TH')}${critSuffix}${armorSuffix}${evadeSuffix}`;
    setCombatLog((prev) => [msg, ...prev].slice(0, 4));

    if (nextBossHp <= 0) {
      concludeVictory(partyAfterStunClear);
      return;
    }

    triggerBossTurn(partyAfterStunClear, nextBossHp, tankUnitId, bossTurnCount);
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

  const displayedBossList =
    subTab === 'MAIN_DUNGEON' ? DUNGEON_BOSSES : EQUIPMENT_DUNGEON_BOSSES;

  return (
    <section aria-label="ดันเจียนและระบบอุปกรณ์" className="space-y-5">
      {/* Top Sub-Tab Switcher (only shown when in PREP so player isn't distracted mid-fight) */}
      {phase === 'PREP' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-2.5 shadow-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectTab('EQUIPMENT_DUNGEON')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'EQUIPMENT_DUNGEON'
                  ? 'bg-amber-500 text-amber-950 shadow-xs'
                  : 'text-[#5C4028] hover:bg-[#FAF4EA]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" />
              <span>ดันเจียนอุปกรณ์ (4 ระดับ)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('MAIN_DUNGEON')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'MAIN_DUNGEON'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-[#5C4028] hover:bg-[#FAF4EA]'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>ดันเจียนบอสหลัก (4 ชั้น)</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab('GEAR')}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                subTab === 'GEAR'
                  ? 'bg-[#5C3D24] text-white shadow-xs'
                  : 'text-[#5C4028] hover:bg-[#FAF4EA]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>อุปกรณ์ (Gear)</span>
              {(gearBonusAtk > 0 || gearBonusHp > 0) && (
                <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900 bg-emerald-100">
                  +{gearBonusAtk.toLocaleString('th-TH')} ATK
                </span>
              )}
            </button>
          </div>

          {subTab === 'EQUIPMENT_DUNGEON' && (
            <button
              type="button"
              onClick={handleResetDailyForTesting}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer"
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

      {phase === 'PREP' && subTab === 'GEAR' ? (
        <EquipmentGearPanel
          gearInventory={gearInventory}
          equippedGear={equippedGear}
          onEquipGear={onEquipGear}
          onUnequipGear={onUnequipGear}
          onGoToEquipmentDungeon={() => handleSelectTab('EQUIPMENT_DUNGEON')}
        />
      ) : phase === 'PREP' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] items-start">
          {/* Left: Dungeon Picker & Offspring Party Setup */}
          <div className="space-y-6">
            {/* Boss Selection */}
            <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#EFE3D2] pb-4">
                <div className="flex items-center gap-2.5">
                  <Swords className="h-5 w-5 text-purple-700" />
                  <div>
                    <h1 className="font-display text-lg font-bold text-[#3B2818]">
                      {subTab === 'EQUIPMENT_DUNGEON'
                        ? 'ดันเจียนอาวุธ & ชุดเกราะ 4 ระดับ'
                        : 'ดันเจียนบอสหลัก 4 ระดับความโหด'}
                    </h1>
                    <p className="text-xs text-[#7A5E42]">
                      {subTab === 'EQUIPMENT_DUNGEON'
                        ? 'ลงได้วันละ 5 ครั้งต่อดันเจียน (รีเซ็ตอัตโนมัติทุกเที่ยงคืน) · ชนะรับอาวุธและชุดเกราะบวกพลังทั้งทีม!'
                        : 'จัดทีมสัตว์เลี้ยงสูงสุด 3 ตัวเพื่อรุมตีบอสและสลับตัวรับดาเมจ · บอสปล่อยท่าไม้ตาย ×2.5 ทุกๆ 3 เทิร์น!'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {displayedBossList.map((boss) => {
                  const isSelected = selectedBossId === boss.id;
                  const clears = bossClears[boss.id] ?? 0;
                  const diffStyle = DIFFICULTY_STYLES[boss.difficulty];
                  const remEntries = boss.isEquipmentDungeon
                    ? dailyTracker.remaining[boss.id] ?? DAILY_DUNGEON_MAX_ENTRIES
                    : null;
                  const dropWep = boss.dropWeaponId ? EQUIPMENT_ITEMS[boss.dropWeaponId] : null;
                  const dropArm = boss.dropArmorId ? EQUIPMENT_ITEMS[boss.dropArmorId] : null;

                  return (
                    <button
                      key={boss.id}
                      type="button"
                      onClick={() => setSelectedBossId(boss.id)}
                      className={`flex flex-col items-center rounded-2xl border p-4 text-center transition-all cursor-pointer ${
                        isSelected
                          ? 'border-purple-600 bg-purple-50/70 ring-2 ring-purple-400/60 shadow-xs'
                          : `${diffStyle.cardAccent} bg-[#FAF4EA] hover:bg-[#F3E7D4]`
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-bold text-[#5C4028] truncate">
                          ระดับ {boss.stage} · {boss.dungeonNameTh}
                        </span>
                        <span className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold ${diffStyle.badgeClass}`}>
                          {diffStyle.labelTh}
                        </span>
                      </div>

                      <BossSprite bossId={boss.id} size={88} className="animate-bob-soft mt-1" />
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
                          <span>เกราะป้องกัน Common/Rare -90% DMG</span>
                        </div>
                      )}

                      {dropWep && dropArm && (
                        <div className="mt-2 w-full rounded-xl border border-[#E5D2B5] bg-white/80 p-2 text-[10px] font-bold text-[#3B2818] tabular-nums">
                          <p className="text-purple-800">
                            ดรอปอุปกรณ์ระดับ {boss.dropGearTier} ({dropWep.rarity})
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
                        {boss.rewardDragonPotions && (
                          <p className="text-amber-700 inline-flex items-center justify-center gap-1">
                            <Flame className="h-3 w-3" />
                            <span>ดรอปน้ำยามังกร +{boss.rewardDragonPotions} ขวด</span>
                          </p>
                        )}
                        {boss.rewardSacredPotions && (
                          <p className="text-rose-700 inline-flex items-center justify-center gap-1">
                            <Crown className="h-3 w-3" />
                            <span>ดรอปน้ำยาศักดิ์สิทธิ์ +{boss.rewardSacredPotions} ขวด</span>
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
                            เหลือสิทธิ์: {remEntries}/{DAILY_DUNGEON_MAX_ENTRIES} ครั้ง
                          </span>
                        </div>
                      )}

                      {clears > 0 && (
                        <p className="mt-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
                          ชนะแล้ว {clears} ครั้ง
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
                    {hasGodFuryAura && (
                      <span className="ml-1 text-rose-700 font-semibold">(บัฟเทพ +15%)</span>
                    )}{' '}
                    · แนะนำ {selectedBoss.recommendedAtk.toLocaleString('th-TH')}+
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('GEAR')}
                    className="min-h-[38px] rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                  >
                    สวมใส่อุปกรณ์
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
                    const isPiercer = rarity === 'Legendary' || rarity === 'God';
                    const totalChildHp = child.maxHp + gearBonusHp;
                    const totalChildAtk = child.atk + gearBonusAtk;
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
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                  DIFFICULTY_STYLES[selectedBoss.difficulty].badgeClass
                }`}
              >
                {selectedBoss.difficulty}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#7A5E42]">
              ผู้ฝึกสัตว์: {character.name} · {selectedBoss.dungeonNameTh}
            </p>

            <div className="mt-4 flex items-center justify-center rounded-2xl border border-[#EFE3D2] bg-gradient-to-b from-[#2E2540] to-[#1E192B] p-5 text-white">
              <div className="flex items-center gap-4">
                <CharacterAvatar character={character} size={96} />
                <span className="font-display text-sm font-bold text-amber-300">VS</span>
                <BossSprite bossId={selectedBoss.id} size={96} />
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs text-[#4A3525]">
              <div className="flex justify-between gap-2">
                <span>บอสประจำชั้น</span>
                <span className="font-semibold text-[#3B2818] text-right">{selectedBoss.nameTh}</span>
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
              {remainingEntriesForSelected !== null && (
                <div className="flex justify-between tabular-nums">
                  <span>สิทธิ์เข้าสู้วันนี้</span>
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
                  +{selectedBoss.rewardCoins.toLocaleString('th-TH')} บาท
                  {selectedBoss.dropGearTier ? ` · อาวุธ & เกราะ Lv.${selectedBoss.dropGearTier}` : ''}
                  {selectedBoss.rewardDragonPotions
                    ? ` · +${selectedBoss.rewardDragonPotions} น้ำยามังกร`
                    : ''}
                  {selectedBoss.rewardSacredPotions
                    ? ` · +${selectedBoss.rewardSacredPotions} น้ำยาศักดิ์สิทธิ์`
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
                <p>• หักสิทธิ์ 1 ครั้งทันทีที่เข้าต่อสู้ (ลงได้วันละ 5 ครั้งต่อดันเจียน)</p>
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
                  ? 'หมดสิทธิ์ลงดันเจียนนี้วันนี้ (0/5)'
                  : remainingEntriesForSelected !== null
                  ? `เข้าต่อสู้! (เหลือสิทธิ์ ${remainingEntriesForSelected}/${DAILY_DUNGEON_MAX_ENTRIES})`
                  : `เข้าสู่ ${selectedBoss.dungeonNameTh}!`}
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
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-[#3B2818]">
                    {selectedBoss.nameTh}
                  </h2>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      DIFFICULTY_STYLES[selectedBoss.difficulty].badgeClass
                    }`}
                  >
                    {selectedBoss.difficulty}
                  </span>
                  {remainingEntriesForSelected !== null && (
                    <span className="rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-950 tabular-nums">
                      เหลือสิทธิ์วันนี้ {remainingEntriesForSelected}/{DAILY_DUNGEON_MAX_ENTRIES}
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
                    const passive = unit.passiveSkill ? PASSIVE_SKILLS[unit.passiveSkill] : null;
                    const rarity = normalizeRarity(unit.rarity);
                    const meta = RARITY_META[rarity];
                    const armorBlocked =
                      Boolean(selectedBoss.hasArmor) &&
                      (rarity === 'Common' || rarity === 'Rare');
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
                            {selectedBoss.hasArmor && (
                              <span
                                className={`rounded px-1.5 py-0.5 font-semibold ${
                                  armorBlocked
                                    ? 'bg-rose-500/30 text-rose-200'
                                    : 'bg-emerald-500/30 text-emerald-200'
                                }`}
                              >
                                {armorBlocked ? 'ติดเกราะ -90%' : 'เจาะเกราะ 100%'}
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
                      <span>เกราะป้องกัน: ลดดาเมจ Common/Rare 90%</span>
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
                    bossId={selectedBoss.id}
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
                ชัยชนะ! ปราบ {selectedBoss.nameTh} ({selectedBoss.difficulty}) สำเร็จ
              </h3>
              <p className="mt-1 text-sm text-emerald-900 tabular-nums">
                ได้รับ +{selectedBoss.rewardCoins.toLocaleString('th-TH')} บาท · +
                {selectedBoss.rewardPotions} น้ำยาผสมพันธุ์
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
              </p>

              {lastDrops.gearDefIds.length > 0 && (
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {lastDrops.gearDefIds.map((defId) => {
                    const def = EQUIPMENT_ITEMS[defId];
                    if (!def) return null;
                    const meta = RARITY_META[def.rarity];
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
