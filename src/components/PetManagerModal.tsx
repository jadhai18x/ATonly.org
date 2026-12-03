import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  Check,
  Clock,
  Coins,
  Heart,
  Layers,
  PawPrint,
  Plus,
  Shield,
  Sparkles,
  Swords,
  X,
} from 'lucide-react';
import {
  ANIMAL_PRODUCTS,
  ANIMAL_SPECIES,
  AnimalSpeciesId,
  CROPS,
  CROP_ORDER,
  CosmicTitleId,
  CropId,
  OffspringAnimal,
  PASSIVE_SKILLS,
  PET_MAX_LEVEL,
  PET_PRODUCTION_SECONDS_BY_LEVEL,
  RARITY_META,
  SPECIES_ORDER,
  checkPetUpgradeRequirements,
  getPetProductReward,
  getPetProductionSeconds,
  getPetUpgradeStatGains,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';
import { CropIcon } from './CropArtwork';
import { FusionOutcome, PetFusionPanel } from './PetFusionPanel';
import { AnimalProductIcon, FruitIcon } from './WorldArtwork';

interface PetManagerModalProps {
  pets: OffspringAnimal[];
  selectedPetId: string | null;
  selectedPartyIds: string[];
  penCount: number;
  nowMs: number;
  coins: number;
  harvested: Record<CropId, number>;
  fruitCount: number;
  petStatMultiplier?: number;
  cosmeticPetAtkMultiplier?: number;
  cosmeticPetHpMultiplier?: number;
  equippedTitle?: CosmicTitleId | null;
  houseLevel?: number;
  lastFusionOutcome: FusionOutcome | null;
  onSelectPet: (id: string) => void;
  onUpgradePet: (petId: string) => void;
  onCollectProduct: (petId: string) => void;
  onBuyPet: (species: AnimalSpeciesId) => void;
  onTogglePartyMember: (petId: string) => void;
  onFuseThreePets: (petIds: [string, string, string]) => void;
  onAutoMergeTier: (sourceTier: 'Common' | 'Rare') => void;
  onGoToRanch: () => void;
  onClose: () => void;
  embedded?: boolean;
}

export const PetManagerModal: React.FC<PetManagerModalProps> = ({
  pets,
  selectedPetId,
  selectedPartyIds,
  penCount,
  nowMs,
  coins,
  harvested,
  fruitCount,
  petStatMultiplier = 1,
  cosmeticPetAtkMultiplier = 1,
  cosmeticPetHpMultiplier = 1,
  equippedTitle = null,
  houseLevel = 1,
  lastFusionOutcome,
  onSelectPet,
  onUpgradePet,
  onCollectProduct,
  onBuyPet,
  onTogglePartyMember,
  onFuseThreePets,
  onAutoMergeTier,
  onGoToRanch,
  onClose,
  embedded = false,
}) => {
  const [viewMode, setViewMode] = useState<'MANAGE' | 'BUY' | 'MERGE'>(
    pets.length === 0 ? 'BUY' : 'MANAGE'
  );
  const [upgradeWarning, setUpgradeWarning] = useState<string | null>(null);

  const activePet =
    pets.find((p) => p.id === selectedPetId) ?? pets[0] ?? null;

  useEffect(() => {
    setUpgradeWarning(null);
  }, [activePet?.id, activePet?.level]);

  const upgradeCheck = activePet
    ? checkPetUpgradeRequirements(activePet.level, coins, harvested, fruitCount)
    : null;
  const petLevel = upgradeCheck?.currentLevel ?? 1;
  const nextUpgrade = upgradeCheck?.nextUpgrade ?? null;
  const prodSec = getPetProductionSeconds(petLevel);
  const nextProdSec = nextUpgrade
    ? PET_PRODUCTION_SECONDS_BY_LEVEL[nextUpgrade.targetLevel] ?? prodSec
    : null;

  const activeSpecies = activePet ? ANIMAL_SPECIES[activePet.species] : null;
  const activeReward = activePet ? getPetProductReward(activePet, houseLevel, equippedTitle) : null;
  const activeProduct = activeReward
    ? ANIMAL_PRODUCTS[activeReward.productId]
    : activeSpecies
    ? ANIMAL_PRODUCTS[activeSpecies.productId]
    : null;
  const activeRarity = activePet ? normalizeRarity(activePet.rarity) : 'Common';
  const activeRarityMeta = RARITY_META[activeRarity];
  const shrineBonusPct = Math.round((petStatMultiplier - 1) * 100);
  const displayHp = activePet
    ? Math.round(activePet.maxHp * petStatMultiplier * cosmeticPetHpMultiplier)
    : 0;
  const displayAtk = activePet
    ? Math.round(activePet.atk * petStatMultiplier * cosmeticPetAtkMultiplier)
    : 0;
  const activePassive = activePet?.passiveSkill
    ? PASSIVE_SKILLS[activePet.passiveSkill]
    : activeSpecies?.defaultPassive
    ? PASSIVE_SKILLS[activeSpecies.defaultPassive]
    : null;
  const statGains = nextUpgrade ? getPetUpgradeStatGains(activeRarity, nextUpgrade) : null;

  const isProductReady = Boolean(
    activePet &&
      penCount > 0 &&
      activePet.productReadyAt != null &&
      nowMs >= activePet.productReadyAt
  );
  const remProdSec =
    activePet && activePet.productReadyAt != null
      ? Math.max(0, Math.ceil((activePet.productReadyAt - nowMs) / 1000))
      : prodSec;

  const safeCoins = Number(coins ?? 0) || 0;
  const safeFruitCount = Number(fruitCount ?? 0) || 0;
  const canAffordCoins = nextUpgrade ? safeCoins >= Number(nextUpgrade.coinCost ?? 0) : false;
  const hasFruits = nextUpgrade ? safeFruitCount >= Number(nextUpgrade.fruitCost ?? 0) : false;
  const canUpgrade = Boolean(upgradeCheck?.canUpgrade);
  const missingIssues = upgradeCheck?.issues ?? [];

  const content = (
    <div
      role={embedded ? undefined : 'dialog'}
      aria-modal={embedded ? undefined : 'true'}
      aria-labelledby="pet-manager-title"
      className={
        embedded
          ? 'w-full rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm'
          : `w-full ${
              viewMode === 'MERGE' ? 'max-w-3xl' : 'max-w-2xl'
            } max-h-[90vh] overflow-y-auto rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-2xl`
      }
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-800 border border-amber-200">
            <PawPrint className="h-5 w-5" />
          </div>
          <div>
            <h2 id="pet-manager-title" className="font-display text-lg font-bold text-[#3B2818]">
              จัดการ & อัปเกรดสัตว์เลี้ยง ({pets.length} ตัว)
            </h2>
            <p className="text-xs text-[#7A5E42] tabular-nums">
              คอกสัตว์เลี้ยงที่สร้างไว้: {penCount} คอก · อัปเกรดสัตว์เพื่อเพิ่มพลังลุยดันเจียนและผลิตไอเทมเร็วขึ้น
            </p>
          </div>
        </div>

        {!embedded && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
            aria-label="ปิดหน้าต่างจัดการสัตว์เลี้ยง"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#EFE3D2] p-1">
            <button
              type="button"
              onClick={() => setViewMode('MANAGE')}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'MANAGE'
                  ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                  : 'text-[#6F553C] hover:text-[#3B2818]'
              }`}
            >
              สัตว์เลี้ยงของฉัน ({pets.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('MERGE')}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'MERGE'
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white shadow-xs'
                  : 'text-[#6F553C] hover:text-[#3B2818]'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>หลอมรวม 3 ตัว (Merge)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('BUY')}
              className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                viewMode === 'BUY'
                  ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                  : 'text-[#6F553C] hover:text-[#3B2818]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ซื้อสัตว์เลี้ยงเข้าคอก</span>
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C4028] tabular-nums">
            <Coins className="h-4 w-4 text-amber-500" />
            <span>เงินคงเหลือ {coins.toLocaleString('th-TH')} บาท</span>
          </span>
        </div>

        {viewMode === 'MERGE' ? (
          <div className="mt-4">
            <PetFusionPanel
              pets={pets}
              selectedPartyIds={selectedPartyIds}
              lastFusionOutcome={lastFusionOutcome}
              onFuseThreePets={onFuseThreePets}
              onAutoMergeTier={onAutoMergeTier}
            />
          </div>
        ) : viewMode === 'BUY' ? (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-[#6F553C]">
              ซื้อสัตว์เลี้ยงใหม่เข้าคอกฟาร์มได้เลย! สัตว์ทุกตัวจะวิ่งเล่นในคอก ผลิตไอเทมให้เก็บขาย และร่วมทีมตีบอสได้
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPECIES_ORDER.map((spId) => {
                const sp = ANIMAL_SPECIES[spId];
                const prod = ANIMAL_PRODUCTS[sp.productId];
                const canBuy = coins >= sp.buyPrice && pets.length < 50;

                return (
                  <div
                    key={spId}
                    className="flex flex-col justify-between rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#DFCBB0] bg-white">
                        <AnimalSprite species={spId} size={56} isBaby />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="font-display text-sm font-bold text-[#3B2818]">
                            {sp.nameTh}
                          </h3>
                          <span className="text-xs font-bold text-amber-800 tabular-nums whitespace-nowrap">
                            {sp.buyPrice} บาท
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#6F553C]">{sp.traitTh}</p>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px] font-semibold text-[#4A3525] tabular-nums">
                          <span>HP {sp.baseHp}</span>
                          <span aria-hidden="true">·</span>
                          <span>ATK {sp.baseAtk}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <AnimalProductIcon id={sp.productId} size={14} />
                            {prod.nameTh} ({prod.sellPrice}฿)
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => {
                        onBuyPet(spId);
                        setViewMode('MANAGE');
                      }}
                      className={`mt-3 w-full min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                        canBuy
                          ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      {pets.length >= 50
                        ? 'สัตว์เลี้ยงเต็มคลังแล้ว (สูงสุด 50 ตัว)'
                        : canBuy
                        ? `ซื้อ${sp.nameTh} (${sp.buyPrice} บาท)`
                        : `เหรียญไม่พอ (ต้องการ ${sp.buyPrice} บาท)`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : !activePet || !activeSpecies || !activeProduct ? (
          <div className="mt-5 rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-8 text-center">
            <p className="font-display text-base font-bold text-[#3B2818]">
              ยังไม่มีสัตว์เลี้ยงในคอก
            </p>
            <p className="mt-1 text-xs text-[#6F553C]">
              ซื้อสัตว์เลี้ยงใหม่ทันที หรือไปที่หน้า “เลี้ยงสัตว์” เพื่อผสมพันธุ์สุ่มลูกสัตว์
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setViewMode('BUY')}
                className="min-h-[40px] rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer"
              >
                ซื้อสัตว์เลี้ยงตัวแรก
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToRanch();
                }}
                className="min-h-[40px] rounded-xl border border-[#DFCBB0] bg-white px-4 py-2 text-xs font-semibold text-[#5C4028] hover:bg-[#FAF4EA] cursor-pointer"
              >
                ไปหน้าผสมพันธุ์สัตว์
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-[205px_minmax(0,1fr)] gap-4 items-start">
            {/* Left Selector List */}
            <div className="max-h-[380px] overflow-y-auto space-y-1.5 pr-1">
              {pets.map((pet) => {
                const lvl = Math.max(1, Math.min(99, Math.floor(Number(pet.level ?? 1) || 1)));
                const isSelected = pet.id === activePet.id;
                const ready =
                  penCount > 0 &&
                  pet.productReadyAt != null &&
                  nowMs >= pet.productReadyAt;
                return (
                  <button
                    key={pet.id}
                    type="button"
                    onClick={() => onSelectPet(pet.id)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-amber-600 bg-amber-50 ring-1 ring-amber-400'
                        : 'border-[#EFE3D2] bg-[#FAF4EA] hover:bg-[#F3E7D4]'
                    }`}
                  >
                    <AnimalSprite
                      species={pet.species}
                      size={36}
                      rarity={pet.rarity}
                      isBaby
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-xs font-bold text-[#3B2818] truncate">
                        {pet.name}
                      </p>
                      <p className="text-[11px] text-[#7A5E42] tabular-nums">
                        Lv.{lvl} ·{' '}
                        {ready
                          ? 'เก็บไอเทมได้!'
                          : `ATK ${Math.round(pet.atk * petStatMultiplier).toLocaleString('th-TH')}`}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Selected Pet Detail & Upgrade Panel */}
            <div className={`rounded-2xl border p-4 space-y-4 ${activeRarityMeta.cardClass}`}>
              {/* Pet Header & Stats */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#DFCBB0] bg-white">
                    <AnimalSprite
                      species={activePet.species}
                      size={58}
                      rarity={activeRarity}
                      isBaby
                      className="animate-bob-soft"
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-display text-base font-bold text-[#3B2818]">
                        {activePet.name}
                      </h3>
                      <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-amber-950 tabular-nums">
                        Lv.{petLevel}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${activeRarityMeta.badgeClass}`}>
                        {activeRarityMeta.shortLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#7A5E42]">
                      {activeSpecies.nameTh} · {activeRarityMeta.labelTh}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs font-semibold text-[#4A3525] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Heart className="h-3.5 w-3.5 text-rose-500" />
                        HP {displayHp.toLocaleString('th-TH')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Swords className="h-3.5 w-3.5 text-amber-600" />
                        ATK {displayAtk.toLocaleString('th-TH')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Shield className="h-3.5 w-3.5 text-sky-600" />
                        DEF {activePet.def}
                      </span>
                      {shrineBonusPct > 0 && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                          รูปปั้นเทพเจ้า +{shrineBonusPct}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onTogglePartyMember(activePet.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    selectedPartyIds.includes(activePet.id)
                      ? 'bg-purple-600 text-white hover:bg-purple-700'
                      : 'border border-[#D8C3A5] bg-white text-[#4A3525] hover:bg-[#F3E7D4]'
                  }`}
                >
                  {selectedPartyIds.includes(activePet.id) ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>อยู่ในทีมดันเจียน</span>
                    </>
                  ) : (
                    <span>เลือกเข้าทีมดันเจียน</span>
                  )}
                </button>
              </div>

              {/* Passive Skill Card (for Legendary, God & Cosmic God tiers) */}
              {activePassive && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                    activeRarity === 'godSSS'
                      ? 'border-fuchsia-400 bg-gradient-to-r from-rose-50 via-amber-50 to-cyan-50'
                      : activeRarity === 'godSS'
                      ? 'border-purple-400 bg-purple-50/90'
                      : activeRarity === 'godS'
                      ? 'border-yellow-400 bg-amber-50/95'
                      : activeRarity === 'God'
                      ? 'border-rose-300 bg-rose-50/85'
                      : 'border-amber-300 bg-white/90'
                  }`}
                >
                  <p
                    className={`font-display font-bold flex items-center gap-1.5 ${
                      activeRarity === 'godSSS'
                        ? 'text-fuchsia-900'
                        : activeRarity === 'godSS'
                        ? 'text-purple-900'
                        : activeRarity === 'godS'
                        ? 'text-amber-900'
                        : activeRarity === 'God'
                        ? 'text-rose-900'
                        : 'text-amber-900'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>สกิลติดตัว ({activePassive.tier}): {activePassive.nameTh}</span>
                  </p>
                  <p className="mt-0.5 text-[#5C4028]">{activePassive.descriptionTh}</p>
                </div>
              )}

              {/* Animal Product Production Card */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DFCBB0] bg-white p-3">
                <div className="flex items-center gap-2.5">
                  <AnimalProductIcon id={activeProduct.id} size={32} />
                  <div>
                    <p className="text-xs font-bold text-[#3B2818] tabular-nums">
                      ผลิต: {activeProduct.nameTh} ×{activeReward?.quantity ?? 1} (มูลค่า{' '}
                      {(activeReward?.coinPayout ?? activeProduct.sellPrice).toLocaleString('th-TH')}{' '}
                      บาท)
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-[#7A5E42] tabular-nums">
                      <Clock className="h-3 w-3" />
                      <span>
                        ความเร็วปัจจุบัน: ทุก {prodSec} วินาที
                        {penCount === 0
                          ? ' · (สร้างคอกสัตว์บนแผนที่เพื่อเริ่มผลิต)'
                          : isProductReady
                          ? ' · พร้อมเก็บแล้ว!'
                          : ` · เหลือ ${remProdSec} วิ`}
                      </span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!isProductReady}
                  onClick={() => onCollectProduct(activePet.id)}
                  className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isProductReady
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  {isProductReady
                    ? `เก็บ ${activeProduct.nameTh} ×${activeReward?.quantity ?? 1}`
                    : 'กำลังผลิต...'}
                </button>
              </div>

              {/* Upgrade Section */}
              {nextUpgrade ? (
                <div className="rounded-xl border border-amber-200 bg-white p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold text-[#3B2818]">
                      <ArrowUpCircle className="h-4 w-4 text-emerald-600" />
                      อัปเกรดเป็น Lv.{nextUpgrade.targetLevel}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                      HP +{(statGains?.hpGain ?? nextUpgrade.hpGain).toLocaleString('th-TH')} · ATK +{(statGains?.atkGain ?? nextUpgrade.atkGain).toLocaleString('th-TH')} · DEF +{(statGains?.defGain ?? nextUpgrade.defGain).toLocaleString('th-TH')} · ผลิตเร็วขึ้น ({prodSec}วิ → {nextProdSec}วิ)
                    </span>
                  </div>

                  {/* Cost list: Coins + Farm Crops/Fruit */}
                  <div className="space-y-1.5 border-t border-[#EFE3D2] pt-2.5 text-xs tabular-nums">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#5C4028]">
                        <Coins className="h-4 w-4 text-amber-500" />
                        เงินเหรียญ
                      </span>
                      <span className={canAffordCoins ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                        {safeCoins.toLocaleString('th-TH')} / {Number(nextUpgrade.coinCost).toLocaleString('th-TH')} บาท
                      </span>
                    </div>

                    {CROP_ORDER.map((cid) => {
                      const req = Number(nextUpgrade.cropsCost[cid] ?? 0);
                      if (req <= 0) return null;
                      const owned = Number(harvested?.[cid] ?? 0) || 0;
                      const ok = owned >= req;
                      return (
                        <div key={cid} className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[#5C4028]">
                            <CropIcon cropId={cid} size={18} />
                            {CROPS[cid].nameTh} (ผลผลิตฟาร์ม)
                          </span>
                          <span className={ok ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                            {owned} / {req}
                          </span>
                        </div>
                      );
                    })}

                    {Number(nextUpgrade.fruitCost ?? 0) > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[#5C4028]">
                          <FruitIcon size={18} />
                          ผลไม้สด (จากต้นไม้ผล)
                        </span>
                        <span className={hasFruits ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                          {safeFruitCount} / {Number(nextUpgrade.fruitCost)}
                        </span>
                      </div>
                    )}
                  </div>

                  {missingIssues.length > 0 && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-900 space-y-0.5">
                      <p className="inline-flex items-center gap-1 font-bold text-rose-800">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>ยังขาดไอเทมสำหรับอัปเกรดเป็น Lv.{nextUpgrade.targetLevel}:</span>
                      </p>
                      {missingIssues.map((issue) => (
                        <p key={issue.key} className="pl-4 font-medium tabular-nums">
                          • {issue.messageTh}
                        </p>
                      ))}
                    </div>
                  )}

                  {upgradeWarning && (
                    <div className="rounded-xl border border-rose-400 bg-rose-100 px-3 py-2 text-xs font-bold text-rose-900">
                      ⚠️ {upgradeWarning}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (!canUpgrade) {
                        setUpgradeWarning(
                          upgradeCheck?.summaryMessageTh ||
                            'ไอเทมหรือเหรียญไม่เพียงพอสำหรับอัปเกรด'
                        );
                      } else {
                        setUpgradeWarning(null);
                      }
                      onUpgradePet(activePet.id);
                    }}
                    className={`inline-flex w-full min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      canUpgrade
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-rose-100 text-rose-800 border border-rose-300 hover:bg-rose-200'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>อัปเกรดเลเวลสัตว์เป็น Lv.{nextUpgrade.targetLevel}</span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center text-xs font-semibold text-emerald-800">
                  สัตว์เลี้ยงตัวนี้อยู่ระดับสูงสุด (Lv.{Math.max(PET_MAX_LEVEL, petLevel)}) แล้ว! พลังสูงสุดและผลิตไอเทมเร็วที่สุด
                </div>
              )}
            </div>
          </div>
        )}
      </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      {content}
    </div>
  );
};
