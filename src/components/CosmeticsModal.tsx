import React from 'react';
import { Check, Crown, Lock, Sparkles, Store, Zap } from 'lucide-react';
import {
  CHARACTER_AURAS,
  CHARACTER_AURA_ORDER,
  COSMIC_TITLES,
  DIVINE_BOX_TITLE_ORDER,
  CharacterAuraId,
  CharacterConfig,
  CosmicTitleId,
  getCosmeticBuffs,
} from '../types/game';
import {
  CharacterWithCosmetics,
  CosmeticPreviewIcon,
} from './CharacterAuraOverlay';

interface CosmeticsModalProps {
  character: CharacterConfig;
  unlockedTitles: CosmicTitleId[];
  unlockedAuras: CharacterAuraId[];
  equippedTitle: CosmicTitleId | null;
  equippedAura: CharacterAuraId | null;
  onEquipTitle: (titleId: CosmicTitleId | null) => void;
  onEquipAura: (auraId: CharacterAuraId | null) => void;
  onGoToDivineBox: () => void;
}

export const CosmeticsModal: React.FC<CosmeticsModalProps> = ({
  character,
  unlockedTitles,
  unlockedAuras,
  equippedTitle,
  equippedAura,
  onEquipTitle,
  onEquipAura,
  onGoToDivineBox,
}) => {
  const buffs = getCosmeticBuffs(equippedTitle, equippedAura);
  const visibleTitleOrder: CosmicTitleId[] = unlockedTitles.includes('world_creator_admin')
    ? [...DIVINE_BOX_TITLE_ORDER, 'world_creator_admin']
    : DIVINE_BOX_TITLE_ORDER;
  const ownedTotal = unlockedTitles.filter((t) => visibleTitleOrder.includes(t)).length + unlockedAuras.length;
  const maxTotal = visibleTitleOrder.length + CHARACTER_AURA_ORDER.length;

  return (
    <div className="space-y-6">
      {/* Top Showcase: Live Character Preview + Combined Active Buffs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 rounded-3xl border border-amber-300/60 bg-gradient-to-br from-[#1E1B4B] via-[#3B0764] to-[#4C0519] p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-[250px] shadow-md">
          <div className="mt-8 mb-3 flex items-center justify-center">
            <CharacterWithCosmetics
              character={character}
              size={128}
              equippedAura={equippedAura}
              equippedTitle={equippedTitle}
              showNameplate
            />
          </div>

          <div className="mt-2 text-center text-xs text-amber-100/90 tabular-nums">
            <span>สะสมครบ {ownedTotal} / {maxTotal} ชิ้น</span>
            <span aria-hidden="true"> · </span>
            <span>เดินในฟาร์ม 2.5D เห็นออร่าและชื่อเรืองแสงทันที</span>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-bold text-[#3B2818]">
                  พลังพิเศษที่กำลังแสดงผล (Active Cosmetic Buffs)
                </h3>
                <p className="text-xs text-[#7A5E42] mt-0.5">
                  สเตตัสจากฉายาและออร่า 3D ซ้อนทับกันได้ทันทีทั้งในฟาร์มและดันเจียน
                </p>
              </div>
              <button
                type="button"
                onClick={onGoToDivineBox}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Store className="h-3.5 w-3.5" />
                <span>ไปเปิดกล่องจุติเทพเจ้า</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">พลังโจมตีสัตว์เลี้ยง</p>
                <p className="font-display text-lg font-extrabold text-rose-700 tabular-nums mt-0.5">
                  +{buffs.petAtkBonusPct}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">พลังชีวิตสัตว์เลี้ยง</p>
                <p className="font-display text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5">
                  +{buffs.petHpBonusPct}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">รายได้ขายผัก & สัตว์</p>
                <p className="font-display text-lg font-extrabold text-amber-700 tabular-nums mt-0.5">
                  +{buffs.farmIncomeBonusPct}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">เจาะเกราะบอสเพิ่ม</p>
                <p className="font-display text-lg font-extrabold text-orange-700 tabular-nums mt-0.5">
                  +{buffs.bossArmorPierceBonusPct}%
                </p>
              </div>
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">ฟื้นฟูทีมทุกเทิร์น</p>
                <p className="font-display text-lg font-extrabold text-sky-700 tabular-nums mt-0.5">
                  +{buffs.turnRegenPct}% HP
                </p>
              </div>
              <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] px-3.5 py-2.5">
                <p className="text-[11px] font-medium text-[#7A5E42]">ความเร็วเดินผู้เล่น</p>
                <p className="font-display text-lg font-extrabold text-purple-700 tabular-nums mt-0.5">
                  +{buffs.moveSpeedBonusPct}%
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE3D2] pt-3 text-xs text-[#5C4028]">
            <span>
              ฉายาที่ใส่:{' '}
              <strong className="text-[#3B2818]">
                {equippedTitle ? COSMIC_TITLES[equippedTitle].tagTh : 'ยังไม่สวมใส่'}
              </strong>
              <span aria-hidden="true"> · </span>
              ออร่า 3D:{' '}
              <strong className="text-[#3B2818]">
                {equippedAura ? CHARACTER_AURAS[equippedAura].nameTh : 'ยังไม่สวมใส่'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Section 1: 3D Character Auras */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#3B2818] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>ไอเทมออร่าติดตัวละคร 3D (Character Auras · 0.1%)</span>
            </h3>
            <p className="text-xs text-[#7A5E42]">
              เมื่อสวมใส่จะแสดงปีกหรือวงแหวนแสง 3D หมุนวนรอบตัวละคร พร้อมเพิ่ม ATK & HP +250% และเดินไว +50%
            </p>
          </div>
          {equippedAura && (
            <button
              type="button"
              onClick={() => onEquipAura(null)}
              className="min-h-[36px] rounded-xl border border-[#DFCBB0] bg-[#FFFDF7] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#FAF4EA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              ถอดออร่าออก
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {CHARACTER_AURA_ORDER.map((auraId) => {
            const def = CHARACTER_AURAS[auraId];
            const unlocked = unlockedAuras.includes(auraId);
            const isEquipped = equippedAura === auraId;

            return (
              <div
                key={auraId}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isEquipped
                    ? 'border-amber-500 bg-gradient-to-br from-[#2E1065] via-[#3B0764] to-[#451A03] text-white shadow-md'
                    : unlocked
                    ? 'border-[#DFCBB0] bg-[#FFFDF7] text-[#3B2818]'
                    : 'border-stone-200 bg-stone-50/85 text-stone-500'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${
                      isEquipped
                        ? 'border-amber-300 bg-black/30'
                        : unlocked
                        ? 'border-purple-200 bg-purple-50'
                        : 'border-stone-200 bg-stone-100 opacity-60'
                    }`}
                  >
                    <CosmeticPreviewIcon kind="aura" auraId={auraId} size={36} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-display text-sm font-bold truncate">
                      {def.nameTh}
                    </h4>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        isEquipped ? 'text-amber-200' : unlocked ? 'text-[#7A5E42]' : 'text-stone-400'
                      }`}
                    >
                      {def.subtitleTh} · โอกาส 0.1%
                    </p>
                  </div>
                </div>

                <p
                  className={`text-xs leading-relaxed ${
                    isEquipped ? 'text-purple-100' : unlocked ? 'text-[#5C4028]' : 'text-stone-500'
                  }`}
                >
                  {def.descriptionTh}
                </p>

                <div
                  className={`rounded-xl px-3 py-2 text-xs font-bold tabular-nums ${
                    isEquipped
                      ? 'bg-black/30 text-amber-300'
                      : unlocked
                      ? 'bg-amber-50 text-amber-900 border border-amber-200'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 shrink-0" />
                    <span>{def.statSummaryTh}</span>
                  </span>
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipAura(isEquipped ? null : auraId)}
                    className={`w-full min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isEquipped
                        ? 'bg-amber-400 text-amber-950 hover:bg-amber-300'
                        : 'bg-[#5C3D24] text-white hover:bg-[#4A301C]'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>กำลังสวมใส่ (คลิกเพื่อถอด)</span>
                      </>
                    ) : (
                      <span>สวมใส่ออร่านี้</span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToDivineBox}
                    className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>ปลดล็อกจากกล่องจุติเทพเจ้า</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Cosmic Glowing Titles */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#3B2818] flex items-center gap-2">
              <Crown className="h-4 w-4 text-rose-600" />
              <span>ฉายาชื่อเรืองแสงระดับจักรวาล (Cosmic Glowing Titles · 0.1%)</span>
            </h3>
            <p className="text-xs text-[#7A5E42]">
              เปลี่ยนชื่อบนหัวตัวละครให้เรืองแสงสีรุ้ง/สีทองวิบวับ พร้อมบัฟสุดแกร่งให้ฟาร์มและทีมสัตว์เลี้ยง
            </p>
          </div>
          {equippedTitle && (
            <button
              type="button"
              onClick={() => onEquipTitle(null)}
              className="min-h-[36px] rounded-xl border border-[#DFCBB0] bg-[#FFFDF7] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#FAF4EA] whitespace-nowrap shrink-0 cursor-pointer"
            >
              ถอดฉายาออก
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {visibleTitleOrder.map((titleId) => {
            const def = COSMIC_TITLES[titleId];
            const unlocked = unlockedTitles.includes(titleId);
            const isEquipped = equippedTitle === titleId;

            return (
              <div
                key={titleId}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isEquipped
                    ? 'border-fuchsia-400 bg-gradient-to-br from-[#0F172A] via-[#311042] to-[#4C0519] text-white shadow-md'
                    : unlocked
                    ? 'border-[#DFCBB0] bg-[#FFFDF7] text-[#3B2818]'
                    : 'border-stone-200 bg-stone-50/85 text-stone-500'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="rounded-lg bg-[#0F172A] px-2.5 py-1 border border-amber-300/60">
                      <span className="rainbow-cosmic-text font-display text-xs font-extrabold whitespace-nowrap">
                        {def.tagTh}
                      </span>
                    </div>
                    <CosmeticPreviewIcon kind="title" titleId={titleId} size={32} />
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${
                      isEquipped ? 'text-amber-100' : unlocked ? 'text-[#5C4028]' : 'text-stone-500'
                    }`}
                  >
                    {def.descriptionTh}
                  </p>
                </div>

                <div
                  className={`rounded-xl px-3 py-2 text-xs font-bold tabular-nums ${
                    isEquipped
                      ? 'bg-black/35 text-amber-300'
                      : unlocked
                      ? 'bg-purple-50 text-purple-950 border border-purple-200'
                      : 'bg-stone-100 text-stone-500'
                  }`}
                >
                  {def.statSummaryTh}
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipTitle(isEquipped ? null : titleId)}
                    className={`w-full min-h-[40px] rounded-xl px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                      isEquipped
                        ? 'bg-gradient-to-r from-amber-400 to-rose-400 text-amber-950 hover:opacity-95'
                        : 'bg-purple-700 text-white hover:bg-purple-800'
                    }`}
                  >
                    {isEquipped ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>กำลังสวมใส่ (คลิกเพื่อถอด)</span>
                      </>
                    ) : (
                      <span>สวมใส่ฉายานี้</span>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onGoToDivineBox}
                    className="w-full min-h-[40px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 transition-colors whitespace-nowrap cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>ปลดล็อกจากกล่องจุติเทพเจ้า</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
