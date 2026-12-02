import React from 'react';
import { Check, Shield, Sparkles, Swords, X } from 'lucide-react';
import {
  EQUIPMENT_ITEMS,
  EquippedGearState,
  GearItemDef,
  GearSlot,
  OwnedGearItem,
  RARITY_META,
} from '../types/game';
import { GearSprite } from './AnimalArtwork';

interface EquipmentGearPanelProps {
  gearInventory: OwnedGearItem[];
  equippedGear: EquippedGearState;
  onEquipGear: (uid: string) => void;
  onUnequipGear: (slot: GearSlot) => void;
  onGoToEquipmentDungeon?: () => void;
}

export const EquipmentGearPanel: React.FC<EquipmentGearPanelProps> = ({
  gearInventory,
  equippedGear,
  onEquipGear,
  onUnequipGear,
  onGoToEquipmentDungeon,
}) => {
  const equippedWeaponItem = gearInventory.find((g) => g.uid === equippedGear.weaponUid);
  const equippedArmorItem = gearInventory.find((g) => g.uid === equippedGear.armorUid);

  const equippedWeaponDef: GearItemDef | null = equippedWeaponItem
    ? EQUIPMENT_ITEMS[equippedWeaponItem.defId] ?? null
    : null;
  const equippedArmorDef: GearItemDef | null = equippedArmorItem
    ? EQUIPMENT_ITEMS[equippedArmorItem.defId] ?? null
    : null;

  const totalBonusAtk = (equippedWeaponDef?.bonusAtk ?? 0) + (equippedArmorDef?.bonusAtk ?? 0);
  const totalBonusHp = (equippedWeaponDef?.bonusHp ?? 0) + (equippedArmorDef?.bonusHp ?? 0);

  const sortedGear = [...gearInventory]
    .filter((item) => Boolean(EQUIPMENT_ITEMS[item.defId]))
    .sort((a, b) => {
      const defA = EQUIPMENT_ITEMS[a.defId];
      const defB = EQUIPMENT_ITEMS[b.defId];
      if (defB.tier !== defA.tier) return defB.tier - defA.tier;
      return defA.slot.localeCompare(defB.slot);
    });

  return (
    <div className="space-y-5">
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
                ค่าพลังจากอาวุธและชุดเกราะที่สวมใส่จะบวกเพิ่มให้สัตว์เลี้ยงทุกตัวในปาร์ตี้ดันเจียน
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 tabular-nums">
            <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
            <span>โบนัสทีมปัจจุบัน:</span>
            <span className="text-rose-700">+{totalBonusAtk.toLocaleString('th-TH')} ATK</span>
            <span>·</span>
            <span className="text-emerald-700">+{totalBonusHp.toLocaleString('th-TH')} HP</span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Weapon Slot */}
          <div
            className={`rounded-2xl border p-4 transition-all ${
              equippedWeaponDef
                ? RARITY_META[equippedWeaponDef.rarity].cardClass
                : 'border-dashed border-[#D8C3A5] bg-[#FAF4EA]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4028]">
                <Swords className="h-3.5 w-3.5 text-rose-600" />
                ช่องอาวุธ (Weapon)
              </span>
              {equippedWeaponDef && (
                <button
                  type="button"
                  onClick={() => onUnequipGear('weapon')}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  <span>ถอดออก</span>
                </button>
              )}
            </div>

            {equippedWeaponDef ? (
              <div className="flex items-center gap-3">
                <GearSprite defId={equippedWeaponDef.id} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-display text-sm font-bold text-[#3B2818]">
                      {equippedWeaponDef.nameTh}
                    </p>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        RARITY_META[equippedWeaponDef.rarity].badgeClass
                      }`}
                    >
                      Lv.{equippedWeaponDef.tier} · {equippedWeaponDef.rarity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-rose-700 tabular-nums">
                    +ATK {equippedWeaponDef.bonusAtk.toLocaleString('th-TH')} (ทั้งทีม)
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
                ? RARITY_META[equippedArmorDef.rarity].cardClass
                : 'border-dashed border-[#D8C3A5] bg-[#FAF4EA]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#5C4028]">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
                ช่องชุดเกราะ (Armor)
              </span>
              {equippedArmorDef && (
                <button
                  type="button"
                  onClick={() => onUnequipGear('armor')}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white/90 px-2 py-0.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  <span>ถอดออก</span>
                </button>
              )}
            </div>

            {equippedArmorDef ? (
              <div className="flex items-center gap-3">
                <GearSprite defId={equippedArmorDef.id} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="font-display text-sm font-bold text-[#3B2818]">
                      {equippedArmorDef.nameTh}
                    </p>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        RARITY_META[equippedArmorDef.rarity].badgeClass
                      }`}
                    >
                      Lv.{equippedArmorDef.tier} · {equippedArmorDef.rarity}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-emerald-700 tabular-nums">
                    +HP {equippedArmorDef.bonusHp.toLocaleString('th-TH')} (ทั้งทีม)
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
              ล่าบอสใน “ดันเจียนอุปกรณ์ (4 ระดับ)” เพื่อสะสมอาวุธและชุดเกราะระดับ Common ถึง God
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
              เข้าท้าสู้บอสในดันเจียนอุปกรณ์ 4 ระดับ (ลงได้วันละ 5 ครั้งต่อดันเจียน) เพื่อรับอุปกรณ์แรก!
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
              const rarityMeta = RARITY_META[def.rarity];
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
                    <GearSprite defId={def.id} size={46} className="shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${rarityMeta.badgeClass}`}>
                          ระดับ {def.tier} · {def.rarity}
                        </span>
                        <span className="text-[11px] font-bold text-[#6F553C] tabular-nums">
                          ×{item.quantity}
                        </span>
                      </div>
                      <h4 className="mt-1 font-display text-sm font-bold text-[#3B2818] truncate">
                        {def.nameTh}
                      </h4>
                      <p className="text-[11px] font-bold tabular-nums mt-0.5 text-[#4A3525]">
                        {def.bonusAtk > 0 && (
                          <span className="text-rose-700">
                            +{def.bonusAtk.toLocaleString('th-TH')} ATK
                          </span>
                        )}
                        {def.bonusAtk > 0 && def.bonusHp > 0 && ' · '}
                        {def.bonusHp > 0 && (
                          <span className="text-emerald-700">
                            +{def.bonusHp.toLocaleString('th-TH')} HP
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#6F553C] leading-snug">
                        {def.slot === 'weapon' ? 'อาวุธ' : 'ชุดเกราะ'} · เพิ่มพลังสัตว์ทั้งทีม
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      isEquipped ? onUnequipGear(def.slot) : onEquipGear(item.uid)
                    }
                    className={`inline-flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-[#5C3D24] text-white hover:bg-[#472F1B]'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>กำลังสวมใส่ (กดเพื่อถอด)</span>
                      </>
                    ) : (
                      <span>สวมใส่อุปกรณ์นี้</span>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
