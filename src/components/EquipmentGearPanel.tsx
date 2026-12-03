import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Anvil,
  ArrowRight,
  Check,
  Coins,
  Flame,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Skull,
  Sparkles,
  Store,
  Swords,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_ITEMS,
  EquippedGearState,
  GEAR_RARITY_META,
  GearItemDef,
  GearSlot,
  MAX_GEAR_ENHANCE_LEVEL,
  OwnedGearItem,
  formatCompactNumber,
  getGearEffectiveStats,
  getGearEnhanceRequirement,
} from '../types/game';
import { GearSprite } from './AnimalArtwork';
import { EnhanceStoneIcon } from './WorldArtwork';

export type GearPanelMode = 'EQUIP' | 'BLACKSMITH';

interface EquipmentGearPanelProps {
  gearInventory: OwnedGearItem[];
  equippedGear: EquippedGearState;
  coins?: number;
  enhanceStones?: number;
  advEnhanceStones?: number;
  initialMode?: GearPanelMode;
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
  onGoToEquipmentDungeon?: () => void;
  onGoToShop?: () => void;
}

export const EquipmentGearPanel: React.FC<EquipmentGearPanelProps> = ({
  gearInventory,
  equippedGear,
  coins = 0,
  enhanceStones = 0,
  initialMode = 'EQUIP',
  onEquipGear,
  onUnequipGear,
  onEnhanceGear,
  onGoToEquipmentDungeon,
  onGoToShop,
}) => {
  const [viewMode, setViewMode] = useState<GearPanelMode>(initialMode);
  const [selectedGearUid, setSelectedGearUid] = useState<string | null>(
    equippedGear.weaponUid ?? equippedGear.armorUid ?? gearInventory[0]?.uid ?? null
  );
  const [useDuplicate, setUseDuplicate] = useState<boolean>(false);
  const [confirmDangerForge, setConfirmDangerForge] = useState<boolean>(false);
  const [lastForgeResult, setLastForgeResult] = useState<{
    success: boolean;
    outcome: 'success' | 'keep' | 'downgrade' | 'destroy';
    messageTh: string;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    setViewMode(initialMode);
    setConfirmDangerForge(false);
  }, [initialMode]);

  const sortedGear = [...gearInventory]
    .filter((item) => Boolean(EQUIPMENT_ITEMS[item.defId]))
    .sort((a, b) => {
      const defA = EQUIPMENT_ITEMS[a.defId];
      const defB = EQUIPMENT_ITEMS[b.defId];
      if (defB.tier !== defA.tier) return defB.tier - defA.tier;
      const lvlDiff = (b.enhanceLevel ?? 0) - (a.enhanceLevel ?? 0);
      if (lvlDiff !== 0) return lvlDiff;
      return defA.slot.localeCompare(defB.slot);
    });

  useEffect(() => {
    if (sortedGear.length === 0) {
      setSelectedGearUid(null);
      setConfirmDangerForge(false);
      return;
    }
    if (!selectedGearUid || !sortedGear.some((g) => g.uid === selectedGearUid)) {
      setSelectedGearUid(
        equippedGear.weaponUid ?? equippedGear.armorUid ?? sortedGear[0].uid
      );
      setConfirmDangerForge(false);
    }
  }, [sortedGear, selectedGearUid, equippedGear.weaponUid, equippedGear.armorUid]);

  const equippedWeaponItem = gearInventory.find((g) => g.uid === equippedGear.weaponUid);
  const equippedArmorItem = gearInventory.find((g) => g.uid === equippedGear.armorUid);

  const equippedWeaponDef: GearItemDef | null = equippedWeaponItem
    ? EQUIPMENT_ITEMS[equippedWeaponItem.defId] ?? null
    : null;
  const equippedArmorDef: GearItemDef | null = equippedArmorItem
    ? EQUIPMENT_ITEMS[equippedArmorItem.defId] ?? null
    : null;

  const weaponStats = equippedWeaponDef
    ? getGearEffectiveStats(equippedWeaponDef, equippedWeaponItem?.enhanceLevel ?? 0)
    : null;
  const armorStats = equippedArmorDef
    ? getGearEffectiveStats(equippedArmorDef, equippedArmorItem?.enhanceLevel ?? 0)
    : null;

  const totalBonusAtk = (weaponStats?.bonusAtk ?? 0) + (armorStats?.bonusAtk ?? 0);
  const totalBonusDef = (weaponStats?.bonusDef ?? 0) + (armorStats?.bonusDef ?? 0);
  const totalBonusHp = (weaponStats?.bonusHp ?? 0) + (armorStats?.bonusHp ?? 0);

  const selectedGearItem =
    sortedGear.find((g) => g.uid === selectedGearUid) ?? sortedGear[0] ?? null;
  const selectedGearDef = selectedGearItem
    ? EQUIPMENT_ITEMS[selectedGearItem.defId] ?? null
    : null;
  const selectedEnhanceLvl = Math.max(0, selectedGearItem?.enhanceLevel ?? 0);
  const isMaxEnhanced = selectedEnhanceLvl >= MAX_GEAR_ENHANCE_LEVEL;
  const selectedCanDup = (selectedGearItem?.quantity ?? 1) > 1;
  const effectiveUseDup = selectedCanDup && useDuplicate;

  const enhanceReq =
    selectedGearItem && selectedGearDef
      ? getGearEnhanceRequirement(
          selectedGearDef,
          selectedEnhanceLvl,
          selectedGearItem.quantity,
          effectiveUseDup
        )
      : null;

  const currentEffective = selectedGearDef
    ? getGearEffectiveStats(selectedGearDef, selectedEnhanceLvl)
    : null;
  const nextEffective =
    selectedGearDef && !isMaxEnhanced
      ? getGearEffectiveStats(selectedGearDef, selectedEnhanceLvl + 1)
      : null;

  const hasEnoughCoins = enhanceReq ? coins >= enhanceReq.coinCost : false;
  const hasEnoughStones = enhanceReq ? enhanceStones >= enhanceReq.stoneCost : false;
  const canAttemptForge = Boolean(
    onEnhanceGear &&
      selectedGearItem &&
      enhanceReq &&
      !isMaxEnhanced &&
      hasEnoughCoins &&
      hasEnoughStones
  );

  const handleOpenBlacksmithForItem = (uid: string) => {
    setSelectedGearUid(uid);
    setUseDuplicate(false);
    setConfirmDangerForge(false);
    setLastForgeResult(null);
    setViewMode('BLACKSMITH');
  };

  const executeForge = () => {
    if (!onEnhanceGear || !selectedGearItem || !canAttemptForge) return;
    const result = onEnhanceGear(selectedGearItem.uid, effectiveUseDup);
    if (result) {
      setLastForgeResult({
        success: result.success,
        outcome: result.outcome ?? (result.success ? 'success' : 'keep'),
        messageTh: result.messageTh,
        nonce: Date.now(),
      });
    }
    setConfirmDangerForge(false);
    if ((selectedGearItem.quantity ?? 1) <= 2 && effectiveUseDup) {
      setUseDuplicate(false);
    }
  };

  const handleForgeClick = () => {
    if (!canAttemptForge || !enhanceReq) return;
    if (enhanceReq.isDangerZone && !confirmDangerForge) {
      setConfirmDangerForge(true);
      return;
    }
    executeForge();
  };

  return (
    <div className="space-y-5">
      {/* Top Sub-Mode Bar: Equip vs Blacksmith */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmDangerForge(false);
              setViewMode('EQUIP');
            }}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'EQUIP'
                ? 'bg-[#5C3D24] text-white shadow-xs'
                : 'border border-[#E5D2B5] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
            }`}
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span>คลัง &amp; สวมใส่อุปกรณ์</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmDangerForge(false);
              setViewMode('BLACKSMITH');
            }}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              viewMode === 'BLACKSMITH'
                ? 'bg-gradient-to-r from-orange-600 via-rose-600 to-amber-500 text-white shadow-xs'
                : 'border border-orange-300 bg-orange-50 text-orange-950 hover:bg-orange-100'
            }`}
          >
            <Anvil className="h-4 w-4 shrink-0" />
            <span>โรงตีเหล็ก (+1 ถึง +20)</span>
          </button>
        </div>

        {/* Live Forge Resources Summary */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#4A3525] tabular-nums">
          <span className="inline-flex items-center gap-1" title="เหรียญทอง">
            <Coins className="h-3.5 w-3.5 text-amber-500" />
            <span>{coins.toLocaleString('th-TH')} บาท</span>
          </span>
          <span className="text-[#D4BE9E]" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5" title="หินตีบวก (ก้อนละ 10,000 บาทในร้านค้า)">
            <EnhanceStoneIcon kind="enhance" size={18} />
            <span>หินตีบวก {enhanceStones.toLocaleString('th-TH')} ก้อน</span>
          </span>
          {onGoToShop && (
            <button
              type="button"
              onClick={onGoToShop}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
            >
              <Store className="h-3.5 w-3.5" />
              <span>ซื้อหินตีบวก (10,000 บาท)</span>
            </button>
          )}
        </div>
      </div>

      {viewMode === 'BLACKSMITH' ? (
        /* Blacksmith Workbench (+1 to +20) */
        <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-600 to-rose-600 text-white shadow-xs">
                <Anvil className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-[#3B2818]">
                  โรงตีเหล็กศักดิ์สิทธิ์ (+1 ถึง +20 สูงสุด)
                </h2>
                <p className="text-xs text-[#7A5E42]">
                  ช่วง <strong className="text-fuchsia-700">+13 ถึง +20</strong> จะทะลุขีดจำกัดเพิ่ม ATK/DEF มหาศาลสำหรับเจาะเกราะบอสนรกอเวจี (DEF 999)
                </p>
              </div>
            </div>

            {onGoToEquipmentDungeon && (
              <button
                type="button"
                onClick={onGoToEquipmentDungeon}
                className="min-h-[36px] rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 cursor-pointer whitespace-nowrap"
              >
                ไปฟาร์มอุปกรณ์ &amp; บอส
              </button>
            )}
          </div>

          {/* 4-Tier Risk Table Reference */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-2.5 text-emerald-950">
              <p className="font-bold">+1 ถึง +7 (ปลอดภัย)</p>
              <p className="text-emerald-800">ติด 100% ทุกขั้น</p>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-2.5 text-sky-950">
              <p className="font-bold">+8 ถึง +12 (ปานกลาง)</p>
              <p className="text-sky-800">70% → 30% · พลาดไม่ลดขั้น</p>
            </div>
            <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-2.5 text-amber-950">
              <p className="font-bold">+13 ถึง +17 (ทะลุขีดจำกัด)</p>
              <p className="text-amber-800">25% → 15% · พลาดลด -1 ขั้น</p>
            </div>
            <div className="rounded-xl border border-rose-300 bg-rose-50/90 p-2.5 text-rose-950">
              <p className="font-bold">+18 ถึง +20 (เสี่ยงแตก!)</p>
              <p className="text-rose-800">10% → 5% · พลาดแตกสลาย</p>
            </div>
          </div>

          {sortedGear.length === 0 ? (
            <div className="py-12 text-center">
              <p className="font-display text-sm font-semibold text-[#5C4028]">
                ยังไม่มีอาวุธหรือชุดเกราะสำหรับตีบวก
              </p>
              <p className="mt-1 text-xs text-[#7A5E42]">
                เข้าท้าสู้บอสในดันเจียนอุปกรณ์เพื่อดรอปอาวุธและชุดเกราะมาตีบวกได้เลย
              </p>
              {onGoToEquipmentDungeon && (
                <button
                  type="button"
                  onClick={onGoToEquipmentDungeon}
                  className="mt-4 min-h-[40px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-400 cursor-pointer"
                >
                  ไปดันเจียนอุปกรณ์
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-5 items-start">
              {/* Left: Gear Picker List */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-[#3B2818]">
                  เลือกอุปกรณ์ที่ต้องการตีบวก ({sortedGear.length} ชนิด):
                </p>
                <div className="max-h-[430px] overflow-y-auto space-y-2 pr-1">
                  {sortedGear.map((item) => {
                    const def = EQUIPMENT_ITEMS[item.defId];
                    const meta = GEAR_RARITY_META[def.rarity];
                    const enhLvl = item.enhanceLevel ?? 0;
                    const eff = getGearEffectiveStats(def, enhLvl);
                    const isSelected = selectedGearItem?.uid === item.uid;
                    const isEquipped =
                      (def.slot === 'weapon' && equippedGear.weaponUid === item.uid) ||
                      (def.slot === 'armor' && equippedGear.armorUid === item.uid);

                    return (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() => {
                          setSelectedGearUid(item.uid);
                          setUseDuplicate(false);
                          setConfirmDangerForge(false);
                          setLastForgeResult(null);
                        }}
                        className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all cursor-pointer ${
                          isSelected
                            ? `${meta.cardClass} ring-2 ring-orange-500`
                            : `${meta.cardClass} hover:brightness-98`
                        }`}
                      >
                        <GearSprite
                          defId={def.id}
                          size={44}
                          enhanceLevel={enhLvl}
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-display text-xs font-bold text-[#3B2818] truncate">
                              {def.nameTh}
                              {enhLvl > 0 && (
                                <span className="ml-1 text-orange-600">+{enhLvl}</span>
                              )}
                            </span>
                            {isEquipped && (
                              <span className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                ใส่อยู่
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
                            <span className="font-bold text-[#4A3525]">
                              {eff.bonusAtk > 0 ? `+${eff.bonusAtk} ATK` : ''}
                              {eff.bonusAtk > 0 && eff.bonusDef > 0 ? ' · ' : ''}
                              {eff.bonusDef > 0 ? `+${eff.bonusDef} DEF` : ''}
                            </span>
                            <span className="text-[#7A5E42]">มี ×{item.quantity}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Active Enhancement Anvil */}
              {selectedGearItem && selectedGearDef && enhanceReq && currentEffective && (
                <div className="rounded-3xl border-2 border-[#E2CBB0] bg-gradient-to-b from-[#FAF4EA] to-[#FFFDF7] p-5 space-y-4">
                  {/* Selected Gear Header */}
                  <div className="flex flex-wrap items-center gap-4 border-b border-[#EADBC8] pb-4">
                    <GearSprite
                      defId={selectedGearDef.id}
                      size={74}
                      enhanceLevel={selectedEnhanceLvl}
                      className="shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            GEAR_RARITY_META[selectedGearDef.rarity].badgeClass
                          }`}
                        >
                          {GEAR_RARITY_META[selectedGearDef.rarity].labelTh}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-extrabold text-white tabular-nums ${
                            selectedEnhanceLvl >= 18
                              ? 'bg-rose-600'
                              : selectedEnhanceLvl >= 13
                              ? 'bg-fuchsia-600'
                              : 'bg-orange-600'
                          }`}
                        >
                          +{selectedEnhanceLvl} / +{MAX_GEAR_ENHANCE_LEVEL}
                        </span>
                        <span className="text-xs font-semibold text-[#7A5E42] tabular-nums">
                          มีในกระเป๋า ×{selectedGearItem.quantity} ชิ้น
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-bold text-[#3B2818]">
                        {selectedGearDef.nameTh}
                        {selectedEnhanceLvl > 0 && (
                          <span className="ml-1.5 text-orange-600">+{selectedEnhanceLvl}</span>
                        )}
                      </h3>
                      <p className="text-xs text-[#6F553C]">
                        ตัวคูณปัจจุบัน:{' '}
                        <strong className="text-[#3B2818] tabular-nums">
                          ×{currentEffective.multiplier.toFixed(2)}
                        </strong>{' '}
                        {selectedEnhanceLvl >= 13 && (
                          <span className="ml-1 font-bold text-fuchsia-700">
                            · ปลดล็อกพลังทะลุขีดจำกัด (+13..+20) แล้ว!
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Stat Upgrade Preview */}
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-[#E6D6C0] bg-white p-4">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-semibold text-[#7A5E42]">
                        พลังปัจจุบัน (+{selectedEnhanceLvl})
                      </p>
                      <div className="font-display text-sm font-bold text-[#3B2818] tabular-nums space-y-0.5">
                        {currentEffective.bonusAtk > 0 && (
                          <p className="text-rose-700">+{currentEffective.bonusAtk.toLocaleString('th-TH')} ATK</p>
                        )}
                        {currentEffective.bonusDef > 0 && (
                          <p className="text-sky-700">+{currentEffective.bonusDef.toLocaleString('th-TH')} DEF</p>
                        )}
                        {currentEffective.bonusHp > 0 && (
                          <p className="text-emerald-700">+{currentEffective.bonusHp.toLocaleString('th-TH')} HP</p>
                        )}
                      </div>
                    </div>

                    <ArrowRight className="h-5 w-5 text-orange-600 mx-auto shrink-0" />

                    <div>
                      {isMaxEnhanced || !nextEffective ? (
                        <p className="font-display text-sm font-bold text-fuchsia-700">
                          ถึงระดับสูงสุด +{MAX_GEAR_ENHANCE_LEVEL} แล้ว!
                        </p>
                      ) : (
                        <div className="space-y-0.5">
                          <p className="text-[11px] font-semibold text-orange-700">
                            เมื่อตีบวก +{enhanceReq.targetLevel} สำเร็จ
                            {enhanceReq.targetLevel >= 13 && (
                              <span className="ml-1 rounded bg-fuchsia-100 px-1.5 py-0.5 text-[10px] font-bold text-fuchsia-800">
                                ทะลุขีดจำกัด!
                              </span>
                            )}
                          </p>
                          <div className="font-display text-sm font-bold tabular-nums space-y-0.5">
                            {nextEffective.bonusAtk > 0 && (
                              <p className="text-rose-700">
                                +{nextEffective.bonusAtk.toLocaleString('th-TH')} ATK{' '}
                                <span className="text-xs text-emerald-600">
                                  (+{nextEffective.bonusAtk - currentEffective.bonusAtk})
                                </span>
                              </p>
                            )}
                            {nextEffective.bonusDef > 0 && (
                              <p className="text-sky-700">
                                +{nextEffective.bonusDef.toLocaleString('th-TH')} DEF{' '}
                                <span className="text-xs text-emerald-600">
                                  (+{nextEffective.bonusDef - currentEffective.bonusDef})
                                </span>
                              </p>
                            )}
                            {nextEffective.bonusHp > 0 && (
                              <p className="text-emerald-700">
                                +{nextEffective.bonusHp.toLocaleString('th-TH')} HP{' '}
                                <span className="text-xs text-emerald-600">
                                  (+{nextEffective.bonusHp - currentEffective.bonusHp})
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Duplicate Gear Stone Discount Option */}
                  {!isMaxEnhanced && (
                    <label
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-colors ${
                        selectedCanDup
                          ? effectiveUseDup
                            ? 'border-fuchsia-400 bg-fuchsia-50 cursor-pointer'
                            : 'border-[#DFCBB0] bg-white hover:bg-[#FAF4EA] cursor-pointer'
                          : 'border-stone-200 bg-stone-50 opacity-65 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          disabled={!selectedCanDup}
                          checked={effectiveUseDup}
                          onChange={(e) => setUseDuplicate(e.target.checked)}
                          className="h-4 w-4 accent-fuchsia-600"
                        />
                        <div>
                          <p className="text-xs font-bold text-[#3B2818]">
                            ใช้อุปกรณ์ซ้ำ ×1 ชิ้นช่วยประหยัดหิน (มีซ้ำ {Math.max(0, selectedGearItem.quantity - 1)} ชิ้น)
                          </p>
                          <p className="text-[11px] text-[#6F553C]">
                            ลดจำนวนหินตีบวกที่ใช้ลง <strong className="text-fuchsia-700">50%</strong>
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-fuchsia-100 px-2 py-1 text-[11px] font-bold text-fuchsia-900">
                        ลดหิน 50%
                      </span>
                    </label>
                  )}

                  {/* Required Materials & Success Rate */}
                  {!isMaxEnhanced && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs tabular-nums">
                      <div
                        className={`rounded-xl border p-2.5 ${
                          hasEnoughCoins
                            ? 'border-[#DFCBB0] bg-white'
                            : 'border-rose-300 bg-rose-50'
                        }`}
                      >
                        <p className="text-[10px] text-[#7A5E42]">ค่าตีบวก</p>
                        <p
                          className={`mt-0.5 font-bold ${
                            hasEnoughCoins ? 'text-[#3B2818]' : 'text-rose-700'
                          }`}
                        >
                          {enhanceReq.coinCost.toLocaleString('th-TH')} บาท
                        </p>
                      </div>

                      <div
                        className={`rounded-xl border p-2.5 ${
                          hasEnoughStones
                            ? 'border-[#DFCBB0] bg-white'
                            : 'border-rose-300 bg-rose-50'
                        }`}
                      >
                        <p className="text-[10px] text-[#7A5E42]">หินตีบวกที่ใช้</p>
                        <p
                          className={`mt-0.5 font-bold ${
                            hasEnoughStones ? 'text-sky-800' : 'text-rose-700'
                          }`}
                        >
                          {enhanceReq.stoneCost.toLocaleString('th-TH')} ก้อน (มี {enhanceStones})
                        </p>
                      </div>

                      <div
                        className={`rounded-xl border p-2.5 ${
                          enhanceReq.isDangerZone
                            ? 'border-rose-400 bg-rose-50'
                            : enhanceReq.failOutcome === 'downgrade'
                            ? 'border-amber-400 bg-amber-50'
                            : 'border-emerald-300 bg-emerald-50'
                        }`}
                      >
                        <p className="text-[10px] text-[#5C4028]">โอกาสสำเร็จ (+{enhanceReq.targetLevel})</p>
                        <p
                          className={`mt-0.5 font-extrabold ${
                            enhanceReq.isDangerZone
                              ? 'text-rose-700'
                              : enhanceReq.failOutcome === 'downgrade'
                              ? 'text-amber-900'
                              : 'text-emerald-800'
                          }`}
                        >
                          {enhanceReq.successRate}%
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Tier-specific Risk Banner */}
                  {!isMaxEnhanced && (
                    <div
                      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-[11px] font-semibold ${
                        enhanceReq.failOutcome === 'destroy'
                          ? 'border-rose-400 bg-rose-100 text-rose-950'
                          : enhanceReq.failOutcome === 'downgrade'
                          ? 'border-amber-400 bg-amber-100 text-amber-950'
                          : 'border-emerald-200 bg-emerald-50/90 text-emerald-950'
                      }`}
                    >
                      {enhanceReq.failOutcome === 'destroy' ? (
                        <Skull className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
                      ) : enhanceReq.failOutcome === 'downgrade' ? (
                        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                      ) : (
                        <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      )}
                      <span>{enhanceReq.riskLabelTh}</span>
                    </div>
                  )}

                  {/* Explicit Red Danger Confirmation Box for +18 to +20 */}
                  {!isMaxEnhanced && enhanceReq.isDangerZone && confirmDangerForge && (
                    <div className="rounded-2xl border-2 border-rose-600 bg-gradient-to-br from-rose-50 via-red-50 to-rose-100 p-4 space-y-3 shadow-sm">
                      <div className="flex items-start gap-2.5 text-rose-950">
                        <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
                        <div className="space-y-1 text-xs">
                          <p className="font-display text-sm font-extrabold text-rose-800">
                            คำเตือนอันตรายสูงสุด! ยืนยันการตีบวก +{enhanceReq.targetLevel}
                          </p>
                          <p className="leading-relaxed text-rose-900">
                            การตีบวกขั้นที่ <strong>+{enhanceReq.targetLevel}</strong> มีโอกาสสำเร็จเพียง{' '}
                            <strong className="underline">{enhanceReq.successRate}%</strong> และหากล้มเหลว{' '}
                            <strong>
                              "{selectedGearDef.nameTh} (+{selectedEnhanceLvl})" จะแตกสลายหายไปทันที!
                            </strong>
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={executeForge}
                          className="flex-1 min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-rose-700 cursor-pointer shadow-xs"
                        >
                          ยืนยันตีบวกเสี่ยงแตก (+{enhanceReq.targetLevel})
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDangerForge(false)}
                          className="min-h-[40px] rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-bold text-rose-900 hover:bg-rose-50 cursor-pointer"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    </div>
                  )}

                  {lastForgeResult && (
                    <div
                      key={lastForgeResult.nonce}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold ${
                        lastForgeResult.outcome === 'success'
                          ? 'border-emerald-400 bg-emerald-100 text-emerald-950'
                          : lastForgeResult.outcome === 'destroy'
                          ? 'border-rose-500 bg-rose-100 text-rose-950'
                          : lastForgeResult.outcome === 'downgrade'
                          ? 'border-orange-400 bg-orange-100 text-orange-950'
                          : 'border-amber-300 bg-amber-100 text-amber-950'
                      }`}
                    >
                      {lastForgeResult.messageTh}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    {(!confirmDangerForge || !enhanceReq.isDangerZone) && (
                      <button
                        type="button"
                        disabled={!canAttemptForge}
                        onClick={handleForgeClick}
                        className={`flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-all tabular-nums ${
                          canAttemptForge
                            ? enhanceReq.isDangerZone
                              ? 'bg-gradient-to-r from-rose-700 via-red-600 to-orange-600 text-white hover:brightness-105 shadow-sm cursor-pointer'
                              : 'bg-gradient-to-r from-orange-600 via-rose-600 to-amber-500 text-white hover:brightness-105 shadow-sm cursor-pointer'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                        }`}
                      >
                        <Flame className="h-4 w-4" />
                        <span>
                          {isMaxEnhanced
                            ? `ถึงระดับสูงสุด +${MAX_GEAR_ENHANCE_LEVEL} แล้ว`
                            : !hasEnoughCoins
                            ? 'เหรียญไม่พอตีบวก'
                            : !hasEnoughStones
                            ? 'หินตีบวกไม่พอ (ซื้อก้อนละ 10,000 บาท)'
                            : enhanceReq.isDangerZone
                            ? `ตีบวกเสี่ยงแตกเป็น +${enhanceReq.targetLevel} (สำเร็จ ${enhanceReq.successRate}%)`
                            : `ตีบวกเป็น +${enhanceReq.targetLevel} (สำเร็จ ${enhanceReq.successRate}%)`}
                        </span>
                      </button>
                    )}

                    {selectedGearDef && (
                      <button
                        type="button"
                        onClick={() => onEquipGear(selectedGearItem.uid)}
                        className="min-h-[46px] rounded-xl border border-[#D8C3A5] bg-white px-4 py-2 text-xs font-bold text-[#4A3525] hover:bg-[#FAF4EA] cursor-pointer whitespace-nowrap"
                      >
                        สวมใส่ชิ้นนี้
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Equipped Slots & Total Team Power Summary */}
          <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
              <div className="flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-amber-600" />
                <div>
                  <h2 className="font-display text-lg font-bold text-[#3B2818]">
                    อุปกรณ์สวมใส่ทีมสัตว์เลี้ยง (Gear)
                  </h2>
                  <p className="text-xs text-[#7A5E42]">
                    ค่าพลัง ATK · DEF · HP จากอุปกรณ์ (+1 ถึง +20) จะบวกเพิ่มให้สัตว์เลี้ยงทุกตัวในทีม
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 tabular-nums">
                <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
                <span>โบนัสทีมปัจจุบัน:</span>
                <span className="text-rose-700">+{formatCompactNumber(totalBonusAtk)} ATK</span>
                <span>·</span>
                <span className="text-sky-700">+{formatCompactNumber(totalBonusDef)} DEF</span>
                <span>·</span>
                <span className="text-emerald-700">+{formatCompactNumber(totalBonusHp)} HP</span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Weapon Slot */}
              <div
                className={`rounded-2xl border p-4 transition-all ${
                  equippedWeaponDef
                    ? GEAR_RARITY_META[equippedWeaponDef.rarity].cardClass
                    : 'border-dashed border-[#D8C3A5] bg-[#FAF4EA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4028]">
                    <Swords className="h-3.5 w-3.5 text-rose-600" />
                    ช่องอาวุธ (Weapon)
                  </span>
                  {equippedWeaponDef && equippedWeaponItem && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenBlacksmithForItem(equippedWeaponItem.uid)}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-700 cursor-pointer"
                      >
                        <Anvil className="h-3 w-3" />
                        <span>ตีบวก</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnequipGear('weapon')}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                        <span>ถอดออก</span>
                      </button>
                    </div>
                  )}
                </div>

                {equippedWeaponDef && equippedWeaponItem && weaponStats ? (
                  <div className="flex items-center gap-3">
                    <GearSprite
                      defId={equippedWeaponDef.id}
                      size={52}
                      enhanceLevel={weaponStats.enhanceLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-display text-sm font-bold text-[#3B2818]">
                          {equippedWeaponDef.nameTh}
                          {weaponStats.enhanceLevel > 0 && (
                            <span className="ml-1 text-orange-600">
                              +{weaponStats.enhanceLevel}
                            </span>
                          )}
                        </p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            GEAR_RARITY_META[equippedWeaponDef.rarity].badgeClass
                          }`}
                        >
                          Lv.{equippedWeaponDef.tier} · {equippedWeaponDef.rarity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold tabular-nums">
                        <span className="text-rose-700">
                          +ATK {weaponStats.bonusAtk.toLocaleString('th-TH')}
                        </span>
                        {weaponStats.bonusDef > 0 && (
                          <span className="ml-2 text-sky-700">
                            +DEF {weaponStats.bonusDef.toLocaleString('th-TH')}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-3 text-center text-xs text-[#8C7054]">
                    ยังไม่ได้สวมใส่อาวุธ · เลือกจากกระเป๋าอุปกรณ์ด้านล่าง
                  </p>
                )}
              </div>

              {/* Armor Slot */}
              <div
                className={`rounded-2xl border p-4 transition-all ${
                  equippedArmorDef
                    ? GEAR_RARITY_META[equippedArmorDef.rarity].cardClass
                    : 'border-dashed border-[#D8C3A5] bg-[#FAF4EA]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4028]">
                    <Shield className="h-3.5 w-3.5 text-emerald-600" />
                    ช่องชุดเกราะ (Armor)
                  </span>
                  {equippedArmorDef && equippedArmorItem && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenBlacksmithForItem(equippedArmorItem.uid)}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-orange-700 cursor-pointer"
                      >
                        <Anvil className="h-3 w-3" />
                        <span>ตีบวก</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUnequipGear('armor')}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                        <span>ถอดออก</span>
                      </button>
                    </div>
                  )}
                </div>

                {equippedArmorDef && equippedArmorItem && armorStats ? (
                  <div className="flex items-center gap-3">
                    <GearSprite
                      defId={equippedArmorDef.id}
                      size={52}
                      enhanceLevel={armorStats.enhanceLevel}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-display text-sm font-bold text-[#3B2818]">
                          {equippedArmorDef.nameTh}
                          {armorStats.enhanceLevel > 0 && (
                            <span className="ml-1 text-orange-600">
                              +{armorStats.enhanceLevel}
                            </span>
                          )}
                        </p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            GEAR_RARITY_META[equippedArmorDef.rarity].badgeClass
                          }`}
                        >
                          Lv.{equippedArmorDef.tier} · {equippedArmorDef.rarity}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-bold tabular-nums">
                        <span className="text-sky-700">
                          +DEF {armorStats.bonusDef.toLocaleString('th-TH')}
                        </span>
                        <span className="ml-2 text-emerald-700">
                          +HP {armorStats.bonusHp.toLocaleString('th-TH')}
                        </span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="py-3 text-center text-xs text-[#8C7054]">
                    ยังไม่ได้สวมใส่ชุดเกราะ · เลือกจากกระเป๋าอุปกรณ์ด้านล่าง
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Collected Equipment Bag */}
          <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE3D2] pb-3.5">
              <div>
                <h3 className="font-display text-base font-bold text-[#3B2818]">
                  กระเป๋าอุปกรณ์ทั้งหมด ({sortedGear.length} ชนิด)
                </h3>
                <p className="text-xs text-[#7A5E42]">
                  ล่าบอสใน “ดันเจียนอุปกรณ์” หรือ “นรกอเวจีไร้ที่สิ้นสุด” แล้วนำมาตีบวกสูงสุด +20 ในโรงตีเหล็ก
                </p>
              </div>
              {onGoToEquipmentDungeon && (
                <button
                  type="button"
                  onClick={onGoToEquipmentDungeon}
                  className="min-h-[36px] rounded-xl bg-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-purple-700 cursor-pointer whitespace-nowrap"
                >
                  ไปล่าอุปกรณ์ในดันเจียน
                </button>
              )}
            </div>

            {sortedGear.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-display text-sm font-semibold text-[#5C4028]">
                  ยังไม่มีอาวุธหรือชุดเกราะในกระเป๋า
                </p>
                <p className="mt-1 text-xs text-[#7A5E42]">
                  เข้าท้าสู้บอสในดันเจียนอุปกรณ์ (ลงได้วันละ 5 ครั้งต่อระดับ) เพื่อรับอุปกรณ์แรก!
                </p>
                {onGoToEquipmentDungeon && (
                  <button
                    type="button"
                    onClick={onGoToEquipmentDungeon}
                    className="mt-4 min-h-[40px] rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-400 cursor-pointer"
                  >
                    เปิดดันเจียนอุปกรณ์
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {sortedGear.map((item) => {
                  const def = EQUIPMENT_ITEMS[item.defId];
                  const rarityMeta = GEAR_RARITY_META[def.rarity];
                  const enhLvl = item.enhanceLevel ?? 0;
                  const eff = getGearEffectiveStats(def, enhLvl);
                  const isEquipped =
                    (def.slot === 'weapon' && equippedGear.weaponUid === item.uid) ||
                    (def.slot === 'armor' && equippedGear.armorUid === item.uid);

                  return (
                    <div
                      key={item.uid}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                        isEquipped
                          ? `${rarityMeta.cardClass} ring-2 ring-amber-400`
                          : `${rarityMeta.cardClass}`
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <GearSprite
                          defId={def.id}
                          size={46}
                          enhanceLevel={enhLvl}
                          className="shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${rarityMeta.badgeClass}`}>
                                ระดับ {def.tier} · {def.rarity}
                              </span>
                              {enhLvl > 0 && (
                                <span className="rounded bg-orange-600 px-1.5 py-0.5 text-[10px] font-extrabold text-white tabular-nums">
                                  +{enhLvl}
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-bold text-[#6F553C] tabular-nums">
                              ×{item.quantity}
                            </span>
                          </div>
                          <h4 className="mt-1 font-display text-sm font-bold text-[#3B2818] truncate">
                            {def.nameTh}
                          </h4>
                          <p className="text-[11px] font-bold tabular-nums mt-0.5 text-[#4A3525]">
                            {eff.bonusAtk > 0 && (
                              <span className="text-rose-700">
                                +{eff.bonusAtk.toLocaleString('th-TH')} ATK
                              </span>
                            )}
                            {eff.bonusAtk > 0 && eff.bonusDef > 0 && ' · '}
                            {eff.bonusDef > 0 && (
                              <span className="text-sky-700">
                                +{eff.bonusDef.toLocaleString('th-TH')} DEF
                              </span>
                            )}
                            {(eff.bonusAtk > 0 || eff.bonusDef > 0) && eff.bonusHp > 0 && ' · '}
                            {eff.bonusHp > 0 && (
                              <span className="text-emerald-700">
                                +{eff.bonusHp.toLocaleString('th-TH')} HP
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#6F553C] leading-snug">
                            {def.slot === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ'} · เพิ่มพลังสัตว์ทั้งทีม
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            isEquipped ? onUnequipGear(def.slot) : onEquipGear(item.uid)
                          }
                          className={`inline-flex flex-1 min-h-[36px] items-center justify-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            isEquipped
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'bg-[#5C3D24] text-white hover:bg-[#472F1B]'
                          }`}
                        >
                          {isEquipped ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>ใส่อยู่ (ถอด)</span>
                            </>
                          ) : (
                            <span>สวมใส่</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenBlacksmithForItem(item.uid)}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-xl bg-orange-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-700 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Anvil className="h-3.5 w-3.5" />
                          <span>ตีบวก</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
