import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Flame,
  Heart,
  Layers,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  ANIMAL_SPECIES,
  AnimalRarity,
  FUSION_SOURCE_ORDER,
  OffspringAnimal,
  PASSIVE_SKILLS,
  RARITY_META,
  getNextFusionTier,
  getSpeciesPoolForTier,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';

export interface FusionOutcome {
  id: number;
  sourceTier: AnimalRarity;
  targetTier: AnimalRarity;
  consumedCount: number;
  createdPets: OffspringAnimal[];
  isAutoMerge: boolean;
}

interface PetFusionPanelProps {
  pets: OffspringAnimal[];
  selectedPartyIds: string[];
  lastFusionOutcome: FusionOutcome | null;
  onFuseThreePets: (petIds: [string, string, string]) => void;
  onAutoMergeTier: (sourceTier: 'Common' | 'Rare') => void;
  compact?: boolean;
}

export const PetFusionPanel: React.FC<PetFusionPanelProps> = ({
  pets,
  selectedPartyIds,
  lastFusionOutcome,
  onFuseThreePets,
  onAutoMergeTier,
  compact = false,
}) => {
  const countsByTier = useMemo(() => {
    const map: Record<AnimalRarity, number> = {
      Common: 0,
      Rare: 0,
      Legendary: 0,
      God: 0,
      godS: 0,
      godSS: 0,
      godSSS: 0,
    };
    pets.forEach((p) => {
      const r = normalizeRarity(p.rarity);
      map[r] = (map[r] ?? 0) + 1;
    });
    return map;
  }, [pets]);

  const initialTier = useMemo<AnimalRarity>(() => {
    return (
      FUSION_SOURCE_ORDER.find((t) => (countsByTier[t] ?? 0) >= 3) ??
      FUSION_SOURCE_ORDER.find((t) => (countsByTier[t] ?? 0) > 0) ??
      'Common'
    );
  }, [countsByTier]);

  const [activeTier, setActiveTier] = useState<AnimalRarity>(initialTier);
  const [slotIds, setSlotIds] = useState<[string | null, string | null, string | null]>([
    null,
    null,
    null,
  ]);

  // Keep slotIds synced with live pets & activeTier (drops consumed pets automatically)
  const resolvedSlots = useMemo<[OffspringAnimal | null, OffspringAnimal | null, OffspringAnimal | null]>(
    () => {
      const findValid = (id: string | null): OffspringAnimal | null => {
        if (!id) return null;
        const found = pets.find((p) => p.id === id);
        if (!found) return null;
        if (normalizeRarity(found.rarity) !== activeTier) return null;
        return found;
      };
      const s0 = findValid(slotIds[0]);
      const s1 = findValid(slotIds[1]);
      const s2 = findValid(slotIds[2]);
      return [
        s0,
        s1 && s1.id !== s0?.id ? s1 : null,
        s2 && s2.id !== s0?.id && s2.id !== s1?.id ? s2 : null,
      ];
    },
    [pets, slotIds, activeTier]
  );

  const filledCount = resolvedSlots.filter(Boolean).length;
  const targetTier = getNextFusionTier(activeTier) ?? 'Rare';
  const sourceMeta = RARITY_META[activeTier];
  const targetMeta = RARITY_META[targetTier];
  const targetSpeciesPool = getSpeciesPoolForTier(targetTier);
  const previewSpecies = targetSpeciesPool[0] ?? 'pig';
  const previewSpeciesNames = targetSpeciesPool
    .map((sp) => ANIMAL_SPECIES[sp].nameTh)
    .join(', ');
  const previewPassiveId = ANIMAL_SPECIES[previewSpecies]?.defaultPassive;
  const previewPassive = previewPassiveId ? PASSIVE_SKILLS[previewPassiveId] : null;

  const eligiblePetsForTier = useMemo(
    () => pets.filter((p) => normalizeRarity(p.rarity) === activeTier),
    [pets, activeTier]
  );

  const commonBatchCount = Math.floor((countsByTier.Common ?? 0) / 3);
  const rareBatchCount = Math.floor((countsByTier.Rare ?? 0) / 3);

  const canConfirmFusion = Boolean(
    resolvedSlots[0] && resolvedSlots[1] && resolvedSlots[2] && getNextFusionTier(activeTier)
  );

  const handleSelectTier = (tier: AnimalRarity) => {
    setActiveTier(tier);
    setSlotIds([null, null, null]);
  };

  const handleTogglePetInSlot = (petId: string) => {
    const curIds: [string | null, string | null, string | null] = [
      resolvedSlots[0]?.id ?? null,
      resolvedSlots[1]?.id ?? null,
      resolvedSlots[2]?.id ?? null,
    ];
    const existingIndex = curIds.indexOf(petId);
    if (existingIndex >= 0) {
      curIds[existingIndex] = null;
      setSlotIds(curIds);
      return;
    }
    const emptyIdx = curIds.indexOf(null);
    if (emptyIdx >= 0) {
      curIds[emptyIdx] = petId;
      setSlotIds(curIds);
    } else {
      // Replace Slot 3 if already full
      curIds[2] = petId;
      setSlotIds(curIds);
    }
  };

  const handleClearSlot = (idx: 0 | 1 | 2) => {
    const next: [string | null, string | null, string | null] = [
      resolvedSlots[0]?.id ?? null,
      resolvedSlots[1]?.id ?? null,
      resolvedSlots[2]?.id ?? null,
    ];
    next[idx] = null;
    setSlotIds(next);
  };

  const handleAutoFillThree = () => {
    if (eligiblePetsForTier.length < 3) return;
    // Prefer pets not currently in active dungeon party first
    const sorted = [...eligiblePetsForTier].sort((a, b) => {
      const aParty = selectedPartyIds.includes(a.id) ? 1 : 0;
      const bParty = selectedPartyIds.includes(b.id) ? 1 : 0;
      return aParty - bParty;
    });
    setSlotIds([sorted[0].id, sorted[1].id, sorted[2].id]);
  };

  const handleConfirmFusion = () => {
    if (!resolvedSlots[0] || !resolvedSlots[1] || !resolvedSlots[2]) return;
    const ids: [string, string, string] = [
      resolvedSlots[0].id,
      resolvedSlots[1].id,
      resolvedSlots[2].id,
    ];
    setSlotIds([null, null, null]);
    onFuseThreePets(ids);
  };

  return (
    <div className="space-y-4">
      {/* Header & Guarantee Summary */}
      <div className="rounded-2xl border border-[#DFCBB0] bg-[#FAF4EA] p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-[#3B2818] flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-amber-600 shrink-0" />
              <span>หลอมรวมสัตว์เลี้ยง 3 ตัวเลื่อนระดับ (การันตี 100%)</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#6F553C]">
              เลือกสัตว์ระดับเดียวกัน 3 ตัว หลอมเป็นสัตว์ระดับถัดไป 1 ตัว (สุ่มสายพันธุ์ · เริ่มต้น Lv.1 · ไม่ใช้น้ำยาผสมพันธุ์)
            </p>
          </div>
          <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 whitespace-nowrap">
            โอกาสสำเร็จ 100%
          </span>
        </div>

        {/* Auto-Merge Quick Actions for Common & Rare */}
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            disabled={commonBatchCount <= 0}
            onClick={() => {
              setSlotIds([null, null, null]);
              onAutoMergeTier('Common');
            }}
            className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all tabular-nums ${
              commonBatchCount > 0
                ? 'border-sky-400 bg-sky-600 text-white hover:bg-sky-700 cursor-pointer shadow-xs'
                : 'border-stone-200 bg-white/70 text-stone-400 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Zap className="h-3.5 w-3.5 shrink-0" />
              <span>หลอมรวมด่วน Common → Rare</span>
            </span>
            <span className="rounded-md bg-black/15 px-2 py-0.5 text-[11px] whitespace-nowrap">
              {commonBatchCount > 0
                ? `${commonBatchCount * 3} ตัว → +${commonBatchCount} Rare`
                : `มี ${countsByTier.Common}/3`}
            </span>
          </button>

          <button
            type="button"
            disabled={rareBatchCount <= 0}
            onClick={() => {
              setSlotIds([null, null, null]);
              onAutoMergeTier('Rare');
            }}
            className={`flex min-h-[42px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-all tabular-nums ${
              rareBatchCount > 0
                ? 'border-amber-500 bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer shadow-xs'
                : 'border-stone-200 bg-white/70 text-stone-400 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Flame className="h-3.5 w-3.5 shrink-0" />
              <span>หลอมรวมด่วน Rare → Legendary</span>
            </span>
            <span className="rounded-md bg-black/10 px-2 py-0.5 text-[11px] whitespace-nowrap">
              {rareBatchCount > 0
                ? `${rareBatchCount * 3} ตัว → +${rareBatchCount} Legend`
                : `มี ${countsByTier.Rare}/3`}
            </span>
          </button>
        </div>
      </div>

      {/* Fusion Tier Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {FUSION_SOURCE_ORDER.map((tier) => {
          const count = countsByTier[tier] ?? 0;
          const next = getNextFusionTier(tier);
          const active = activeTier === tier;
          return (
            <button
              key={tier}
              type="button"
              onClick={() => handleSelectTier(tier)}
              className={`min-h-[36px] rounded-xl border px-2.5 py-1 text-xs font-bold transition-all tabular-nums whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#5C3D24] bg-[#5C3D24] text-white shadow-xs'
                  : count >= 3
                  ? 'border-amber-300 bg-amber-50 text-[#3B2818] hover:bg-amber-100'
                  : 'border-[#E6D6C0] bg-white text-[#6F553C] hover:bg-[#FAF4EA]'
              }`}
            >
              {tier} → {next} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Stage: 3 Input Slots (Left) + Next Tier Preview (Right) */}
      <div
        className={`grid grid-cols-1 gap-4 items-stretch ${
          compact ? '' : 'md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'
        }`}
      >
        {/* Left: 3 Slots + Confirm Button */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#DFCBB0] bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-xs font-bold text-[#3B2818]">
              ช่องหลอมรวม ({filledCount}/3) · ระดับ {sourceMeta.shortLabel}
            </span>
            {eligiblePetsForTier.length >= 3 && filledCount < 3 && (
              <button
                type="button"
                onClick={handleAutoFillThree}
                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
              >
                ใส่ด่วน 3 ตัวแรก
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {([0, 1, 2] as const).map((slotIdx) => {
              const pet = resolvedSlots[slotIdx];
              const slotNum = slotIdx + 1;

              if (!pet) {
                return (
                  <div
                    key={slotIdx}
                    className="flex min-h-[118px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8C3A5] bg-[#FAF4EA]/60 p-2 text-center"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DFCBB0] bg-white text-xs font-bold text-[#9E7E5E]">
                      {slotNum}
                    </span>
                    <span className="mt-2 text-[11px] font-semibold text-[#7A5E42]">
                      Slot {slotNum}
                    </span>
                    <span className="text-[10px] text-[#9E7E5E]">
                      คลิกเลือกสัตว์ด้านล่าง
                    </span>
                  </div>
                );
              }

              return (
                <button
                  key={slotIdx}
                  type="button"
                  onClick={() => handleClearSlot(slotIdx)}
                  title="คลิกเพื่อนำออกจากช่อง"
                  className={`group relative flex min-h-[118px] flex-col items-center justify-center rounded-xl border-2 p-2 text-center transition-all cursor-pointer ${sourceMeta.cardClass} hover:brightness-95`}
                >
                  <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/15 text-[#3B2818] group-hover:bg-rose-600 group-hover:text-white transition-colors">
                    <X className="h-3 w-3" />
                  </span>
                  <AnimalSprite
                    species={pet.species}
                    size={46}
                    rarity={pet.rarity}
                    isBaby
                  />
                  <p className="mt-1 w-full truncate text-[11px] font-bold text-[#3B2818]">
                    {pet.name}
                  </p>
                  <p className="text-[10px] font-semibold text-[#6F553C] tabular-nums">
                    Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')} · DEF {pet.def.toLocaleString('th-TH')}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={!canConfirmFusion}
            onClick={handleConfirmFusion}
            className={`inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
              canConfirmFusion
                ? 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white hover:brightness-105 cursor-pointer shadow-sm'
                : 'bg-stone-100 text-stone-400 cursor-not-allowed'
            }`}
          >
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>
              {canConfirmFusion
                ? `ยืนยันหลอมรวม 3 ตัว → ${targetMeta.shortLabel} (100%)`
                : `เลือก ${activeTier} ให้ครบ 3 ช่อง (${filledCount}/3)`}
            </span>
          </button>
        </div>

        {/* Right: Next Tier Preview Card */}
        <div
          className={`flex flex-col justify-between rounded-2xl border-2 p-4 ${targetMeta.cardClass}`}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5C4028]">
                <span>ผลลัพธ์ระดับถัดไป</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
              <span
                className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${targetMeta.badgeClass}`}
              >
                {targetMeta.shortLabel}
              </span>
            </div>

            <div className="mt-3 flex items-center gap-3">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DFCBB0] bg-white">
                <AnimalSprite
                  species={previewSpecies}
                  size={54}
                  rarity={targetTier}
                  isBaby
                  className="animate-bob-soft"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-[#3B2818]">
                  {targetMeta.labelTh}
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C4028]">
                  สุ่มสายพันธุ์: {previewSpeciesNames}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-[#3B2818] tabular-nums">
                  Lv.1 · {targetMeta.hpRangeLabel} · {targetMeta.atkRangeLabel}
                </p>
              </div>
            </div>

            {previewPassive && (
              <div className="mt-3 rounded-xl border border-[#DFCBB0]/80 bg-white/85 px-3 py-2 text-[11px]">
                <p className="font-bold text-[#3B2818]">
                  ★ สกิลติดตัว: {previewPassive.nameTh}
                </p>
                <p className="mt-0.5 text-[#5C4028]">{previewPassive.descriptionTh}</p>
              </div>
            )}
          </div>

          <p className="mt-3 border-t border-black/10 pt-2 text-[11px] font-semibold text-emerald-800">
            • ลบสัตว์ที่เลือก 3 ตัว และรับ {targetMeta.shortLabel} Lv.1 ตัวใหม่ทันที (การันตี 100%)
          </p>
        </div>
      </div>

      {/* Latest Fusion Outcome Banner */}
      {lastFusionOutcome && lastFusionOutcome.createdPets.length > 0 && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50/90 p-3.5">
          <p className="font-display text-xs sm:text-sm font-bold text-emerald-900 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>
              {lastFusionOutcome.isAutoMerge
                ? `หลอมรวมด่วนสำเร็จ! รวม ${lastFusionOutcome.sourceTier} ×${lastFusionOutcome.consumedCount} → ได้รับ ${lastFusionOutcome.targetTier} ×${lastFusionOutcome.createdPets.length} ตัว`
                : `หลอมรวมสำเร็จ 100%! รวม ${lastFusionOutcome.sourceTier} ×3 → ได้รับ ${lastFusionOutcome.createdPets[0].name}`}
            </span>
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {lastFusionOutcome.createdPets.slice(0, 6).map((pet) => {
              const pRarity = normalizeRarity(pet.rarity);
              const pMeta = RARITY_META[pRarity];
              return (
                <div
                  key={pet.id}
                  className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  <AnimalSprite species={pet.species} size={32} rarity={pRarity} isBaby />
                  <div className="min-w-0">
                    <p className="font-bold text-[#3B2818] truncate">
                      {pet.name}{' '}
                      <span className={`ml-1 rounded px-1 py-0.2 text-[10px] ${pMeta.badgeClass}`}>
                        {pMeta.shortLabel}
                      </span>
                    </p>
                    <p className="text-[10px] text-[#6F553C] tabular-nums">
                      HP {pet.maxHp.toLocaleString('th-TH')} · ATK {pet.atk.toLocaleString('th-TH')} · DEF {pet.def.toLocaleString('th-TH')}
                    </p>
                  </div>
                </div>
              );
            })}
            {lastFusionOutcome.createdPets.length > 6 && (
              <span className="self-center text-xs font-semibold text-emerald-800 tabular-nums">
                และอีก +{lastFusionOutcome.createdPets.length - 6} ตัว...
              </span>
            )}
          </div>
        </div>
      )}

      {/* Selectable Pet Pool for Active Tier */}
      <div className="rounded-2xl border border-[#DFCBB0] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <p className="font-display text-xs sm:text-sm font-bold text-[#3B2818]">
            เลือกสัตว์ระดับ {activeTier} เพื่อใส่ช่องหลอมรวม ({eligiblePetsForTier.length} ตัว)
          </p>
          <span className="text-[11px] text-[#7A5E42]">
            คลิกที่สัตว์เพื่อใส่/นำออกจาก Slot 1–3
          </span>
        </div>

        {eligiblePetsForTier.length === 0 ? (
          <div className="rounded-xl border border-[#EFE3D2] bg-[#FAF4EA] p-6 text-center text-xs text-[#6F553C]">
            ยังไม่มีสัตว์เลี้ยงระดับ <strong>{activeTier}</strong> ในคลัง ·
            เลือกดูระดับอื่นด้านบนหรือผสมพันธุ์เพื่อหาสัตว์เพิ่มได้เลย
          </div>
        ) : (
          <div
            className={`grid gap-2.5 max-h-[260px] overflow-y-auto pr-1 ${
              compact ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {eligiblePetsForTier.map((pet) => {
              const slotIdx = resolvedSlots.findIndex((s) => s?.id === pet.id);
              const isSelected = slotIdx >= 0;
              const isInParty = selectedPartyIds.includes(pet.id);
              const spDef = ANIMAL_SPECIES[pet.species];

              return (
                <button
                  key={pet.id}
                  type="button"
                  onClick={() => handleTogglePetInSlot(pet.id)}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-400/70'
                      : 'border-[#EADBC8] bg-[#FAF4EA]/70 hover:bg-[#F3E7D4]'
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#DFCBB0] bg-white">
                    <AnimalSprite
                      species={pet.species}
                      size={38}
                      rarity={pet.rarity}
                      isBaby
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-display text-xs font-bold text-[#3B2818] truncate">
                        {pet.name}
                      </p>
                      {isSelected && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                          <Check className="h-2.5 w-2.5" />
                          Slot {slotIdx + 1}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#7A5E42] truncate tabular-nums">
                      {spDef.nameTh} · Lv.{pet.level ?? 1}
                      {isInParty ? ' · อยู่ในทีม' : ''}
                    </p>
                    <p className="text-[10px] font-semibold text-[#5C4028] tabular-nums flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5">
                        <Heart className="h-2.5 w-2.5 text-rose-500" />
                        {pet.maxHp.toLocaleString('th-TH')}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <Swords className="h-2.5 w-2.5 text-amber-600" />
                        {pet.atk.toLocaleString('th-TH')}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-sky-700">
                        DEF {pet.def.toLocaleString('th-TH')}
                      </span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
