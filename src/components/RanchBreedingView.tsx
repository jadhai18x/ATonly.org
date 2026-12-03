import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  Check,
  Crown,
  Flame,
  FlaskConical,
  Heart,
  Layers,
  PawPrint,
  Shield,
  Sparkles,
  Swords,
  Zap,
} from 'lucide-react';
import {
  ANIMAL_SPECIES,
  ASCENSION_MATERIALS,
  ASCENSION_MIN_LEVEL,
  ASCENSION_PITY_MAX,
  AnimalSpeciesId,
  AscensionMaterialId,
  AscensionPityState,
  BREEDING_POTION_PRICE,
  BreederAnimal,
  CHRONO_CRYSTAL_PRICE,
  COSMIC_HEART_PRICE,
  DRAGON_POTION_PRICE,
  GOD_BREED_CHANCE,
  GOD_BREED_MIN_LEVEL,
  GOD_ESSENCE_PRICE,
  GOD_SS_BREED_CHANCE,
  GOD_SSS_BREED_CHANCE,
  GOD_S_BREED_CHANCE,
  LEGENDARY_BREED_CHANCE,
  LEGENDARY_BREED_MIN_LEVEL,
  OffspringAnimal,
  PASSIVE_SKILLS,
  RARITY_META,
  SACRED_POTION_PRICE,
  SPECIES_ORDER,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';
import { FusionOutcome, PetFusionPanel } from './PetFusionPanel';
import { AscensionMaterialIcon } from './WorldArtwork';

export interface BreedOutcome {
  success: boolean;
  offspring?: OffspringAnimal;
  message: string;
}

type BreedingTierTab =
  | 'NORMAL'
  | 'LEGENDARY'
  | 'GOD'
  | 'GOD_S'
  | 'GOD_SS'
  | 'GOD_SSS'
  | 'MERGE';

interface RanchBreedingViewProps {
  coins: number;
  potions: number;
  dragonPotions: number;
  sacredPotions: number;
  godEssence: number;
  chronoCrystals: number;
  cosmicHearts: number;
  ascensionPity: AscensionPityState;
  fatherBreeder: BreederAnimal | null;
  motherBreeder: BreederAnimal | null;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  breedSuccessCount: number;
  breedFailCount: number;
  lastOutcome: BreedOutcome | null;
  lastFusionOutcome: FusionOutcome | null;
  onSelectStarterBreeders: (
    fatherSpecies: AnimalSpeciesId,
    fatherName: string,
    motherSpecies: AnimalSpeciesId,
    motherName: string
  ) => void;
  onResetBreedersSelection: () => void;
  onCareBreeder: (gender: 'male' | 'female') => void;
  onBreedWithPotion: () => void;
  onBreedLegendary: (parent1Id: string, parent2Id: string) => void;
  onBreedGod: (parent1Id: string, parent2Id: string) => void;
  onBreedGodS: (parent1Id: string, parent2Id: string) => void;
  onBreedGodSS: (parent1Id: string, parent2Id: string) => void;
  onBreedGodSSS: (parent1Id: string, parent2Id: string) => void;
  onFuseThreePets: (petIds: [string, string, string]) => void;
  onAutoMergeTier: (sourceTier: 'Common' | 'Rare') => void;
  onBuyPotionQuick: () => void;
  onBuyDragonPotionQuick: () => void;
  onBuySacredPotionQuick: () => void;
  onBuyAscensionMaterialQuick: (matId: AscensionMaterialId) => void;
  onTogglePartyMember: (offspringId: string) => void;
  onOpenPetManager: (petId?: string) => void;
  onGoToDungeon: () => void;
  initialTab?: BreedingTierTab;
}

export const RanchBreedingView: React.FC<RanchBreedingViewProps> = ({
  coins,
  potions,
  dragonPotions,
  sacredPotions,
  godEssence,
  chronoCrystals,
  cosmicHearts,
  ascensionPity,
  fatherBreeder,
  motherBreeder,
  offspring,
  selectedPartyIds,
  breedSuccessCount,
  breedFailCount,
  lastOutcome,
  lastFusionOutcome,
  onSelectStarterBreeders,
  onResetBreedersSelection,
  onCareBreeder,
  onBreedWithPotion,
  onBreedLegendary,
  onBreedGod,
  onBreedGodS,
  onBreedGodSS,
  onBreedGodSSS,
  onFuseThreePets,
  onAutoMergeTier,
  onBuyPotionQuick,
  onBuyDragonPotionQuick,
  onBuySacredPotionQuick,
  onBuyAscensionMaterialQuick,
  onTogglePartyMember,
  onOpenPetManager,
  onGoToDungeon,
  initialTab,
}) => {
  const [starterMale, setStarterMale] = useState<AnimalSpeciesId>('pig');
  const [starterFemale, setStarterFemale] = useState<AnimalSpeciesId>('sheep');
  const [maleName, setMaleName] = useState<string>('เจ้าหมูบึก');
  const [femaleName, setFemaleName] = useState<string>('น้องปุยนุ่น');

  const [breedTab, setBreedTab] = useState<BreedingTierTab>(initialTab ?? 'NORMAL');
  useEffect(() => {
    if (initialTab) {
      setBreedTab(initialTab);
    }
  }, [initialTab]);
  const [legendaryParent1Id, setLegendaryParent1Id] = useState<string>('');
  const [legendaryParent2Id, setLegendaryParent2Id] = useState<string>('');
  const [godParent1Id, setGodParent1Id] = useState<string>('');
  const [godParent2Id, setGodParent2Id] = useState<string>('');
  const [godSParent1Id, setGodSParent1Id] = useState<string>('');
  const [godSParent2Id, setGodSParent2Id] = useState<string>('');
  const [godSSParent1Id, setGodSSParent1Id] = useState<string>('');
  const [godSSParent2Id, setGodSSParent2Id] = useState<string>('');
  const [godSSSParent1Id, setGodSSSParent1Id] = useState<string>('');
  const [godSSSParent2Id, setGodSSSParent2Id] = useState<string>('');

  const rareEligiblePets = useMemo(
    () =>
      offspring.filter(
        (pet) =>
          normalizeRarity(pet.rarity) === 'Rare' &&
          (pet.level ?? 1) >= LEGENDARY_BREED_MIN_LEVEL
      ),
    [offspring]
  );

  const legendaryEligiblePets = useMemo(
    () =>
      offspring.filter(
        (pet) =>
          normalizeRarity(pet.rarity) === 'Legendary' &&
          (pet.level ?? 1) >= GOD_BREED_MIN_LEVEL
      ),
    [offspring]
  );

  const godEligiblePets = useMemo(
    () =>
      offspring.filter(
        (pet) =>
          normalizeRarity(pet.rarity) === 'God' &&
          (pet.level ?? 1) >= ASCENSION_MIN_LEVEL
      ),
    [offspring]
  );

  const godSEligiblePets = useMemo(
    () =>
      offspring.filter(
        (pet) =>
          normalizeRarity(pet.rarity) === 'godS' &&
          (pet.level ?? 1) >= ASCENSION_MIN_LEVEL
      ),
    [offspring]
  );

  const godSSEligiblePets = useMemo(
    () =>
      offspring.filter(
        (pet) =>
          normalizeRarity(pet.rarity) === 'godSS' &&
          (pet.level ?? 1) >= ASCENSION_MIN_LEVEL
      ),
    [offspring]
  );

  const resolvedLegP1 = useMemo(() => {
    if (rareEligiblePets.some((p) => p.id === legendaryParent1Id)) {
      return legendaryParent1Id;
    }
    return rareEligiblePets[0]?.id ?? '';
  }, [rareEligiblePets, legendaryParent1Id]);

  const resolvedLegP2 = useMemo(() => {
    if (
      rareEligiblePets.some((p) => p.id === legendaryParent2Id) &&
      legendaryParent2Id !== resolvedLegP1
    ) {
      return legendaryParent2Id;
    }
    return rareEligiblePets.find((p) => p.id !== resolvedLegP1)?.id ?? '';
  }, [rareEligiblePets, legendaryParent2Id, resolvedLegP1]);

  const resolvedGodP1 = useMemo(() => {
    if (legendaryEligiblePets.some((p) => p.id === godParent1Id)) {
      return godParent1Id;
    }
    return legendaryEligiblePets[0]?.id ?? '';
  }, [legendaryEligiblePets, godParent1Id]);

  const resolvedGodP2 = useMemo(() => {
    if (
      legendaryEligiblePets.some((p) => p.id === godParent2Id) &&
      godParent2Id !== resolvedGodP1
    ) {
      return godParent2Id;
    }
    return legendaryEligiblePets.find((p) => p.id !== resolvedGodP1)?.id ?? '';
  }, [legendaryEligiblePets, godParent2Id, resolvedGodP1]);

  const resolvedGodSP1 = useMemo(() => {
    if (godEligiblePets.some((p) => p.id === godSParent1Id)) return godSParent1Id;
    return godEligiblePets[0]?.id ?? '';
  }, [godEligiblePets, godSParent1Id]);

  const resolvedGodSP2 = useMemo(() => {
    if (godEligiblePets.some((p) => p.id === godSParent2Id) && godSParent2Id !== resolvedGodSP1) {
      return godSParent2Id;
    }
    return godEligiblePets.find((p) => p.id !== resolvedGodSP1)?.id ?? '';
  }, [godEligiblePets, godSParent2Id, resolvedGodSP1]);

  const resolvedGodSSP1 = useMemo(() => {
    if (godSEligiblePets.some((p) => p.id === godSSParent1Id)) return godSSParent1Id;
    return godSEligiblePets[0]?.id ?? '';
  }, [godSEligiblePets, godSSParent1Id]);

  const resolvedGodSSP2 = useMemo(() => {
    if (
      godSEligiblePets.some((p) => p.id === godSSParent2Id) &&
      godSSParent2Id !== resolvedGodSSP1
    ) {
      return godSSParent2Id;
    }
    return godSEligiblePets.find((p) => p.id !== resolvedGodSSP1)?.id ?? '';
  }, [godSEligiblePets, godSSParent2Id, resolvedGodSSP1]);

  const resolvedGodSSSP1 = useMemo(() => {
    if (godSSEligiblePets.some((p) => p.id === godSSSParent1Id)) return godSSSParent1Id;
    return godSSEligiblePets[0]?.id ?? '';
  }, [godSSEligiblePets, godSSSParent1Id]);

  const resolvedGodSSSP2 = useMemo(() => {
    if (
      godSSEligiblePets.some((p) => p.id === godSSSParent2Id) &&
      godSSSParent2Id !== resolvedGodSSSP1
    ) {
      return godSSSParent2Id;
    }
    return godSSEligiblePets.find((p) => p.id !== resolvedGodSSSP1)?.id ?? '';
  }, [godSSEligiblePets, godSSSParent2Id, resolvedGodSSSP1]);

  const handleChooseMaleSpecies = (sp: AnimalSpeciesId) => {
    setStarterMale(sp);
    setMaleName(`พ่อ${ANIMAL_SPECIES[sp].nameTh}`);
  };

  const handleChooseFemaleSpecies = (sp: AnimalSpeciesId) => {
    setStarterFemale(sp);
    setFemaleName(`แม่${ANIMAL_SPECIES[sp].nameTh}`);
  };

  // Starter Breeder Picker when not chosen yet
  if (!fatherBreeder || !motherBreeder) {
    return (
      <section aria-label="เลือกพ่อแม่พันธุ์สัตว์เริ่มต้น" className="space-y-6">
        <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 sm:p-8 shadow-sm">
          <div className="max-w-2xl">
            <h1 className="font-display text-xl font-bold text-[#3B2818]">
              เลือกสัตว์พ่อพันธุ์ (ตัวผู้) และแม่พันธุ์ (ตัวเมีย) เริ่มต้น
            </h1>
            <p className="mt-1.5 text-sm text-[#6F553C]">
              เลือกสัตว์ตัวผู้ 1 ตัว และตัวเมีย 1 ตัวเข้าคอกฟาร์ม เพื่อใช้ผสมพันธุ์สุ่มลูกสัตว์ระดับ Common / Rare แล้วพัฒนาต่อสู่ระดับ Legendary และ God!
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Father (Male) Selection */}
            <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-sky-950">
                  ♂ พ่อพันธุ์ (ตัวผู้)
                </h2>
                <span className="text-xs font-medium text-sky-800">
                  สายพันธุ์ที่เลือก: {ANIMAL_SPECIES[starterMale].nameTh}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SPECIES_ORDER.map((sp) => {
                  const def = ANIMAL_SPECIES[sp];
                  const active = starterMale === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => handleChooseMaleSpecies(sp)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-white ring-2 ring-sky-400/70 shadow-xs'
                          : 'border-sky-200/80 bg-white/70 hover:bg-white'
                      }`}
                    >
                      <AnimalSprite species={sp} size={56} />
                      <span className="font-display text-xs font-semibold text-[#3B2818]">
                        {def.nameTh}
                      </span>
                      <span className="text-[11px] text-[#7A5E42] tabular-nums">
                        ATK {def.baseAtk} · DEF {def.baseDef} · HP {def.baseHp}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-sky-950 mb-1.5">
                  ตั้งชื่อพ่อพันธุ์
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={maleName}
                  onChange={(e) => setMaleName(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-sky-200 bg-white px-3.5 py-2 text-sm text-[#3B2818] focus:border-sky-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Mother (Female) Selection */}
            <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-base font-bold text-rose-950">
                  ♀ แม่พันธุ์ (ตัวเมีย)
                </h2>
                <span className="text-xs font-medium text-rose-800">
                  สายพันธุ์ที่เลือก: {ANIMAL_SPECIES[starterFemale].nameTh}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SPECIES_ORDER.map((sp) => {
                  const def = ANIMAL_SPECIES[sp];
                  const active = starterFemale === sp;
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => handleChooseFemaleSpecies(sp)}
                      className={`flex flex-col items-center gap-1 rounded-xl border p-2.5 text-center transition-all cursor-pointer ${
                        active
                          ? 'border-rose-600 bg-white ring-2 ring-rose-400/70 shadow-xs'
                          : 'border-rose-200/80 bg-white/70 hover:bg-white'
                      }`}
                    >
                      <AnimalSprite species={sp} size={56} />
                      <span className="font-display text-xs font-semibold text-[#3B2818]">
                        {def.nameTh}
                      </span>
                      <span className="text-[11px] text-[#7A5E42] tabular-nums">
                        ATK {def.baseAtk} · DEF {def.baseDef} · HP {def.baseHp}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label className="block text-xs font-semibold text-rose-950 mb-1.5">
                  ตั้งชื่อแม่พันธุ์
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={femaleName}
                  onChange={(e) => setFemaleName(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm text-[#3B2818] focus:border-rose-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#EFE3D2] pt-5">
            <p className="text-xs text-[#6F553C]">
              คุณได้รับ <strong className="font-semibold text-purple-800">น้ำยาผสมพันธุ์ 2 ขวด</strong> ฟรีสำหรับเริ่มต้นผสมลูกสัตว์!
            </p>
            <button
              type="button"
              onClick={() =>
                onSelectStarterBreeders(
                  starterMale,
                  maleName.trim() || `พ่อ${ANIMAL_SPECIES[starterMale].nameTh}`,
                  starterFemale,
                  femaleName.trim() || `แม่${ANIMAL_SPECIES[starterFemale].nameTh}`
                )
              }
              className="min-h-[46px] rounded-xl bg-amber-500 px-6 py-2.5 text-sm font-semibold text-amber-950 shadow-xs transition-colors hover:bg-amber-400 cursor-pointer whitespace-nowrap"
            >
              รับพ่อพันธุ์และแม่พันธุ์เข้าฟาร์ม
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Active Ranch + Breeding Lab + Offspring Roster
  const avgAffection = Math.round((fatherBreeder.affection + motherBreeder.affection) / 2);
  const successChance = Math.min(85, 65 + Math.floor(avgAffection / 5));

  const legP1Obj = rareEligiblePets.find((p) => p.id === resolvedLegP1) ?? null;
  const legP2Obj = rareEligiblePets.find((p) => p.id === resolvedLegP2) ?? null;
  const canBreedLegendary = Boolean(
    legP1Obj && legP2Obj && legP1Obj.id !== legP2Obj.id && dragonPotions > 0
  );

  const godP1Obj = legendaryEligiblePets.find((p) => p.id === resolvedGodP1) ?? null;
  const godP2Obj = legendaryEligiblePets.find((p) => p.id === resolvedGodP2) ?? null;
  const canBreedGod = Boolean(
    godP1Obj && godP2Obj && godP1Obj.id !== godP2Obj.id && sacredPotions > 0
  );

  const godSP1Obj = godEligiblePets.find((p) => p.id === resolvedGodSP1) ?? null;
  const godSP2Obj = godEligiblePets.find((p) => p.id === resolvedGodSP2) ?? null;
  const canBreedGodS = Boolean(
    godSP1Obj && godSP2Obj && godSP1Obj.id !== godSP2Obj.id && godEssence > 0
  );

  const godSSP1Obj = godSEligiblePets.find((p) => p.id === resolvedGodSSP1) ?? null;
  const godSSP2Obj = godSEligiblePets.find((p) => p.id === resolvedGodSSP2) ?? null;
  const canBreedGodSS = Boolean(
    godSSP1Obj && godSSP2Obj && godSSP1Obj.id !== godSSP2Obj.id && chronoCrystals > 0
  );

  const godSSSP1Obj = godSSEligiblePets.find((p) => p.id === resolvedGodSSSP1) ?? null;
  const godSSSP2Obj = godSSEligiblePets.find((p) => p.id === resolvedGodSSSP2) ?? null;
  const canBreedGodSSS = Boolean(
    godSSSP1Obj && godSSSP2Obj && godSSSP1Obj.id !== godSSSP2Obj.id && cosmicHearts > 0
  );

  const outcomeRarity = lastOutcome?.offspring
    ? normalizeRarity(lastOutcome.offspring.rarity)
    : null;
  const outcomeMeta = outcomeRarity ? RARITY_META[outcomeRarity] : null;
  const outcomePassiveId = lastOutcome?.offspring
    ? lastOutcome.offspring.passiveSkill ??
      ANIMAL_SPECIES[lastOutcome.offspring.species].defaultPassive
    : undefined;
  const outcomePassive = outcomePassiveId ? PASSIVE_SKILLS[outcomePassiveId] : null;

  return (
    <section aria-label="คอกเลี้ยงสัตว์และผสมพันธุ์" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_410px] items-start">
        {/* Left Column: Breeders Pen + Offspring Roster */}
        <div className="space-y-6">
          {/* Ranch Pen for Father & Mother */}
          <div className="rounded-3xl border-2 border-[#72A54E] bg-gradient-to-b from-[#9AD36B] via-[#88C658] to-[#74B347] p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h1 className="font-display text-lg font-bold text-[#234114]">
                  คอกเลี้ยงสัตว์พ่อแม่พันธุ์
                </h1>
                <p className="text-xs text-[#2E541B]">
                  ดูแลและลูบหัวสัตว์เพื่อเพิ่มความสนิท ช่วยเพิ่มโอกาสผสมพันธุ์ระดับ Common / Rare สำเร็จ
                </p>
              </div>
              <button
                type="button"
                onClick={onResetBreedersSelection}
                className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FFFDF7] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#FAF4EA] cursor-pointer whitespace-nowrap"
              >
                เปลี่ยนสายพันธุ์พ่อแม่
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Father Card */}
              <div className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-sky-50 border border-sky-200">
                    <AnimalSprite species={fatherBreeder.species} size={70} className="animate-sway" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-sky-700">♂ พ่อพันธุ์ (ตัวผู้)</p>
                    <h2 className="font-display text-base font-bold text-[#3B2818] truncate">
                      {fatherBreeder.name}
                    </h2>
                    <p className="text-xs text-[#7A5E42]">
                      {ANIMAL_SPECIES[fatherBreeder.species].nameTh} · ความสนิท{' '}
                      <span className="tabular-nums font-semibold">{fatherBreeder.affection}%</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCareBreeder('male')}
                  disabled={fatherBreeder.affection >= 100}
                  className={`mt-3 w-full min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    fatherBreeder.affection >= 100
                      ? 'bg-emerald-50 text-emerald-700 cursor-default'
                      : 'bg-sky-50 text-sky-900 border border-sky-200 hover:bg-sky-100 cursor-pointer'
                  }`}
                >
                  {fatherBreeder.affection >= 100 ? 'ความสนิทเต็ม 100% แล้ว' : 'ลูบหัว & ให้อาหาร (+10%)'}
                </button>
              </div>

              {/* Mother Card */}
              <div className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-rose-50 border border-rose-200">
                    <AnimalSprite species={motherBreeder.species} size={70} className="animate-sway" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-rose-700">♀ แม่พันธุ์ (ตัวเมีย)</p>
                    <h2 className="font-display text-base font-bold text-[#3B2818] truncate">
                      {motherBreeder.name}
                    </h2>
                    <p className="text-xs text-[#7A5E42]">
                      {ANIMAL_SPECIES[motherBreeder.species].nameTh} · ความสนิท{' '}
                      <span className="tabular-nums font-semibold">{motherBreeder.affection}%</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCareBreeder('female')}
                  disabled={motherBreeder.affection >= 100}
                  className={`mt-3 w-full min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                    motherBreeder.affection >= 100
                      ? 'bg-emerald-50 text-emerald-700 cursor-default'
                      : 'bg-rose-50 text-rose-900 border border-rose-200 hover:bg-rose-100 cursor-pointer'
                  }`}
                >
                  {motherBreeder.affection >= 100 ? 'ความสนิทเต็ม 100% แล้ว' : 'ลูบหัว & ให้อาหาร (+10%)'}
                </button>
              </div>
            </div>
          </div>

          {/* Offspring Roster */}
          <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE3D2] pb-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#3B2818]">
                  คอกสัตว์เลี้ยงสำหรับผสมขั้นสูง & ลงดันเจียน ({offspring.length} ตัว)
                </h2>
                <p className="text-xs text-[#7A5E42] tabular-nums">
                  เลือกจัดลงทีมต่อสู้ได้สูงสุด 3 ตัว (เลือกแล้ว {selectedPartyIds.length}/3 ตัว) · Rare Lv.5+ ใช้ผสมตำนาน · Legendary Lv.10+ ใช้ผสมเทพเจ้า
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenPetManager()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                >
                  <PawPrint className="h-4 w-4 text-amber-700" />
                  <span>ซื้อ / อัปเกรดสัตว์</span>
                </button>

                {offspring.length > 0 && (
                  <button
                    type="button"
                    onClick={onGoToDungeon}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 cursor-pointer whitespace-nowrap"
                  >
                    <Swords className="h-4 w-4" />
                    <span>ไปลุยดันเจียนบอส</span>
                  </button>
                )}
              </div>
            </div>

            {offspring.length === 0 ? (
              <div className="py-10 text-center">
                <p className="font-display text-sm font-semibold text-[#5C4028]">
                  ยังไม่มีสัตว์เลี้ยงในคอก
                </p>
                <p className="mt-1 text-xs text-[#7A5E42]">
                  ใช้น้ำยาผสมพันธุ์ทางด้านขวา หรือกดปุ่ม “ซื้อ / อัปเกรดสัตว์” เพื่อรับสัตว์ตัวแรกเข้าคอกได้เลย!
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {offspring.map((child) => {
                  const inParty = selectedPartyIds.includes(child.id);
                  const spDef = ANIMAL_SPECIES[child.species];
                  const rarity = normalizeRarity(child.rarity);
                  const meta = RARITY_META[rarity];
                  const passiveId = child.passiveSkill ?? spDef.defaultPassive;
                  const passive = passiveId ? PASSIVE_SKILLS[passiveId] : null;
                  return (
                    <div
                      key={child.id}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        inParty
                          ? 'border-purple-500 ring-2 ring-purple-200/70 bg-purple-50/40'
                          : meta.cardClass
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white border border-[#EADBC8]">
                          <AnimalSprite
                            species={child.species}
                            size={56}
                            rarity={rarity}
                            isBaby
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <h3 className="font-display text-sm font-bold text-[#3B2818] truncate">
                              {child.name}
                            </h3>
                            <span
                              className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${meta.badgeClass}`}
                            >
                              Lv.{child.level ?? 1} · {meta.shortLabel}
                            </span>
                          </div>
                          <p className="text-xs text-[#7A5E42] truncate">
                            {spDef.nameTh}
                            {child.origin === 'bought'
                              ? ' · ซื้อจากร้าน'
                              : ` · ${ANIMAL_SPECIES[child.fatherSpecies].nameTh} × ${ANIMAL_SPECIES[child.motherSpecies].nameTh}`}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-[#4A3525] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3 w-3 text-rose-500" />
                              {child.maxHp.toLocaleString('th-TH')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Swords className="h-3 w-3 text-amber-600" />
                              {child.atk.toLocaleString('th-TH')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Shield className="h-3 w-3 text-sky-600" />
                              {child.def}
                            </span>
                          </div>
                          {passive && (
                            <p
                              className={`mt-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                rarity === 'God'
                                  ? 'bg-rose-100/80 text-rose-900'
                                  : 'bg-amber-100/80 text-amber-900'
                              }`}
                            >
                              ★ {passive.nameTh}: {passive.descriptionTh}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onTogglePartyMember(child.id)}
                          className={`flex flex-1 min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            inParty
                              ? 'bg-purple-600 text-white hover:bg-purple-700'
                              : 'border border-[#D8C3A5] bg-white text-[#4A3525] hover:bg-[#F3E7D4]'
                          }`}
                        >
                          {inParty ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              <span>อยู่ในทีม</span>
                            </>
                          ) : (
                            <span>เข้าทีมดันเจียน</span>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onOpenPetManager(child.id)}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
                        >
                          <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>อัปเกรด</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Tiered Potion Breeding Altar */}
        <aside className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#EFE3D2] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700 border border-purple-200">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#3B2818]">
                แท่นผสมพันธุ์สัตว์ & วิวัฒนาการ
              </h2>
              <p className="text-xs text-[#7A5E42] tabular-nums">
                สำเร็จ {breedSuccessCount} · พลาด {breedFailCount}
              </p>
            </div>
          </div>

          {/* 6-Tier Mode Selector (Normal, Legendary, God + Cosmic godS, godSS, godSSS) */}
          <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3E7D4] p-1.5">
            <button
              type="button"
              onClick={() => setBreedTab('NORMAL')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-semibold transition-all cursor-pointer ${
                breedTab === 'NORMAL'
                  ? 'bg-white text-purple-900 shadow-xs'
                  : 'text-[#5C4028] hover:text-[#3B2818]'
              }`}
            >
              <FlaskConical className="h-3.5 w-3.5 text-purple-600" />
              <span>ปกติ</span>
            </button>
            <button
              type="button"
              onClick={() => setBreedTab('LEGENDARY')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-semibold transition-all cursor-pointer ${
                breedTab === 'LEGENDARY'
                  ? 'bg-amber-400 text-amber-950 shadow-xs'
                  : 'text-[#5C4028] hover:text-[#3B2818]'
              }`}
            >
              <Flame className="h-3.5 w-3.5 text-amber-700" />
              <span>ตำนาน 25%</span>
            </button>
            <button
              type="button"
              onClick={() => setBreedTab('GOD')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-semibold transition-all cursor-pointer ${
                breedTab === 'GOD'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white shadow-xs'
                  : 'text-[#5C4028] hover:text-[#3B2818]'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>เทพเจ้า 10%</span>
            </button>

            <button
              type="button"
              onClick={() => setBreedTab('GOD_S')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                breedTab === 'GOD_S'
                  ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-amber-950 shadow-sm ring-1 ring-amber-600/40'
                  : 'text-amber-900 bg-amber-100/70 hover:bg-amber-200/80'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>godS 15%</span>
            </button>
            <button
              type="button"
              onClick={() => setBreedTab('GOD_SS')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                breedTab === 'GOD_SS'
                  ? 'bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-700 text-white shadow-sm'
                  : 'text-purple-900 bg-purple-100/80 hover:bg-purple-200/80'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>godSS 10%</span>
            </button>
            <button
              type="button"
              onClick={() => setBreedTab('GOD_SSS')}
              className={`flex items-center justify-center gap-1 rounded-xl py-2 px-2 text-xs font-bold transition-all cursor-pointer ${
                breedTab === 'GOD_SSS'
                  ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-violet-600 text-white shadow-sm'
                  : 'text-fuchsia-900 bg-fuchsia-100/80 hover:bg-fuchsia-200/80'
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              <span>godSSS 5%</span>
            </button>
            <button
              type="button"
              onClick={() => setBreedTab('MERGE')}
              className={`col-span-3 flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all cursor-pointer ${
                breedTab === 'MERGE'
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-600 text-white shadow-sm'
                  : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
              }`}
            >
              <Layers className="h-3.5 w-3.5 shrink-0" />
              <span>หลอมรวม 3 ตัว (Merge · การันตี 100%)</span>
            </button>
          </div>

          {breedTab === 'MERGE' && (
            <div className="mt-4">
              <PetFusionPanel
                compact
                pets={offspring}
                selectedPartyIds={selectedPartyIds}
                lastFusionOutcome={lastFusionOutcome}
                onFuseThreePets={onFuseThreePets}
                onAutoMergeTier={onAutoMergeTier}
              />
            </div>
          )}

          {breedTab === 'NORMAL' && (
            <>
              <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-4">
                <div className="flex flex-col items-center text-center">
                  <AnimalSprite species={fatherBreeder.species} size={52} />
                  <span className="text-xs font-semibold text-sky-900 mt-1">{fatherBreeder.name}</span>
                  <span className="text-[11px] text-[#7A5E42]">ตัวผู้ ♂</span>
                </div>

                <div className="flex flex-col items-center gap-1 text-center">
                  <span className="font-display text-xs font-bold text-purple-700">
                    น้ำยาปกติ: {potions} ขวด
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                    โอกาสสำเร็จ {successChance}%
                  </span>
                </div>

                <div className="flex flex-col items-center text-center">
                  <AnimalSprite species={motherBreeder.species} size={52} />
                  <span className="text-xs font-semibold text-rose-900 mt-1">{motherBreeder.name}</span>
                  <span className="text-[11px] text-[#7A5E42]">ตัวเมีย ♀</span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#EADBC8] bg-[#FAF4EA] p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-[#3B2818]">กติกาผสมพันธุ์เริ่มต้น:</p>
                <p className="mt-1">• ใช้ <strong>น้ำยาผสมพันธุ์ 1 ขวด</strong> ต่อการสุ่ม 1 ครั้ง</p>
                <p>• สุ่มได้ระดับ <strong>Common</strong> (ATK 10–50) หรือ <strong>Rare</strong> กลายพันธุ์ (ATK 60–150, HP 200–500)</p>
                <p>• หากพลาด น้ำยาหาย 1 ขวด แต่พ่อแม่พันธุ์ยังอยู่ครบ</p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={potions <= 0}
                  onClick={onBreedWithPotion}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    potions > 0
                      ? 'bg-purple-600 text-white hover:bg-purple-700 active:bg-purple-800 cursor-pointer'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>เริ่มผสมพันธุ์ (ใช้น้ำยา 1 ขวด)</span>
                </button>

                {potions === 0 && (
                  <button
                    type="button"
                    disabled={coins < BREEDING_POTION_PRICE}
                    onClick={onBuyPotionQuick}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= BREEDING_POTION_PRICE
                        ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= BREEDING_POTION_PRICE
                      ? `ซื้อน้ำยาผสมพันธุ์ 1 ขวด (${BREEDING_POTION_PRICE} บาท)`
                      : `เหรียญไม่พอซื้อน้ำยา (${BREEDING_POTION_PRICE} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {breedTab === 'LEGENDARY' && (
            <>
              <div className="mt-4 rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 to-yellow-50 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-amber-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Flame className="h-4 w-4 text-amber-600" />
                    ผสมสัตว์ในตำนาน (Legendary)
                  </span>
                  <span className="tabular-nums">น้ำยามังกร: {dragonPotions} ขวด</span>
                </div>

                {rareEligiblePets.length < 2 ? (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-white/90 p-3 text-xs text-[#5C4028]">
                    <p className="font-semibold text-amber-900 tabular-nums">
                      ต้องใช้สัตว์ Rare เลเวล {LEGENDARY_BREED_MIN_LEVEL}+ จำนวน 2 ตัว (มีแล้ว {rareEligiblePets.length}/2 ตัว)
                    </p>
                    <p className="mt-1 text-[#7A5E42]">
                      ผสมสัตว์ปกติให้ได้ระดับ Rare แล้วนำไปอัปเกรดเป็น Lv.5 ขึ้นไปก่อนนะ
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPetManager()}
                      className="mt-2.5 w-full min-h-[38px] rounded-lg border border-amber-300 bg-amber-100/80 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-200/80 cursor-pointer"
                    >
                      เปิดหน้าอัปเกรดสัตว์เลี้ยง
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                        สัตว์ Rare Lv.5+ ตัวที่ 1
                      </label>
                      <select
                        value={resolvedLegP1}
                        onChange={(e) => setLegendaryParent1Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {rareEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedLegP2}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                        สัตว์ Rare Lv.5+ ตัวที่ 2
                      </label>
                      <select
                        value={resolvedLegP2}
                        onChange={(e) => setLegendaryParent2Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {rareEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedLegP1}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-amber-950">กติกาผสมระดับตำนาน (Legendary):</p>
                <p className="mt-1">• ใช้ <strong>สัตว์ Rare Lv.5+ 2 ตัว</strong> + <strong>น้ำยามังกร 1 ขวด</strong></p>
                <p>• โอกาสสำเร็จ <strong>{LEGENDARY_BREED_CHANCE}%</strong> — สุ่มได้ มังกรเพลิง, ฟีนิกซ์ หรือ กิเลน (ATK 300–800, HP 1,000–3,000 + สกิลติดตัว)</p>
                <p>• หากพลาด <strong>น้ำยามังกรหาย 1 ขวด พ่อแม่ไม่หาย</strong></p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!canBreedLegendary}
                  onClick={() => onBreedLegendary(resolvedLegP1, resolvedLegP2)}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    canBreedLegendary
                      ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer shadow-xs'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  <span>ผสมพันธุ์ตำนาน ({LEGENDARY_BREED_CHANCE}% · ใช้น้ำยามังกร 1)</span>
                </button>

                {dragonPotions === 0 && (
                  <button
                    type="button"
                    disabled={coins < DRAGON_POTION_PRICE}
                    onClick={onBuyDragonPotionQuick}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= DRAGON_POTION_PRICE
                        ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= DRAGON_POTION_PRICE
                      ? `ซื้อน้ำยามังกร 1 ขวด (${DRAGON_POTION_PRICE.toLocaleString('th-TH')} บาท)`
                      : `เหรียญไม่พอซื้อน้ำยามังกร (${DRAGON_POTION_PRICE.toLocaleString('th-TH')} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {breedTab === 'GOD' && (
            <>
              <div className="mt-4 rounded-2xl border-2 border-rose-300 bg-gradient-to-br from-rose-50 via-amber-50 to-fuchsia-50 p-4">
                <div className="flex items-center justify-between text-xs font-semibold text-rose-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Crown className="h-4 w-4 text-rose-600" />
                    อัญเชิญสัตว์เทพเจ้า (God)
                  </span>
                  <span className="tabular-nums">น้ำยาศักดิ์สิทธิ์: {sacredPotions} ขวด</span>
                </div>

                {legendaryEligiblePets.length < 2 ? (
                  <div className="mt-3 rounded-xl border border-rose-200 bg-white/90 p-3 text-xs text-[#5C4028]">
                    <p className="font-semibold text-rose-900 tabular-nums">
                      ต้องใช้สัตว์ Legendary เลเวล {GOD_BREED_MIN_LEVEL}+ จำนวน 2 ตัว (มีแล้ว {legendaryEligiblePets.length}/2 ตัว)
                    </p>
                    <p className="mt-1 text-[#7A5E42]">
                      ผสมให้ได้สัตว์ตำนาน 2 ตัว แล้วอัปเกรดเป็น Lv.10 ขึ้นไปเพื่อปลดล็อกพิธีผสมเทพเจ้า
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPetManager()}
                      className="mt-2.5 w-full min-h-[38px] rounded-lg border border-rose-300 bg-rose-100/80 px-3 py-1.5 text-xs font-semibold text-rose-950 hover:bg-rose-200/80 cursor-pointer"
                    >
                      เปิดหน้าอัปเกรดสัตว์ Legendary
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-rose-950 mb-1">
                        สัตว์ Legendary Lv.10+ ตัวที่ 1
                      </label>
                      <select
                        value={resolvedGodP1}
                        onChange={(e) => setGodParent1Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {legendaryEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodP2}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-rose-950 mb-1">
                        สัตว์ Legendary Lv.10+ ตัวที่ 2
                      </label>
                      <select
                        value={resolvedGodP2}
                        onChange={(e) => setGodParent2Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {legendaryEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodP1}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-rose-950">กติกาผสมระดับเทพเจ้า (God):</p>
                <p className="mt-1">• ใช้ <strong>สัตว์ Legendary Lv.10+ 2 ตัว</strong> + <strong>น้ำยาศักดิ์สิทธิ์ 1 ขวด</strong></p>
                <p>• โอกาสสำเร็จ <strong>{GOD_BREED_CHANCE}%</strong> — สุ่มได้ เทพเจ้าสุริยัน หรือ อสูรบรรพกาล (ATK 1,500–5,000, HP 8,000–20,000 + สกิลเทพ)</p>
                <p>• หากพลาด <strong>น้ำยาศักดิ์สิทธิ์หาย 1 ขวด พ่อแม่ไม่หาย</strong></p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!canBreedGod}
                  onClick={() => onBreedGod(resolvedGodP1, resolvedGodP2)}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                    canBreedGod
                      ? 'bg-gradient-to-r from-rose-600 via-amber-500 to-fuchsia-600 text-white hover:brightness-110 cursor-pointer shadow-sm'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Crown className="h-4 w-4" />
                  <span>ผสมพันธุ์เทพเจ้า ({GOD_BREED_CHANCE}% · ใช้น้ำยาศักดิ์สิทธิ์ 1)</span>
                </button>

                {sacredPotions === 0 && (
                  <button
                    type="button"
                    disabled={coins < SACRED_POTION_PRICE}
                    onClick={onBuySacredPotionQuick}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= SACRED_POTION_PRICE
                        ? 'border-rose-300 bg-rose-50 text-rose-950 hover:bg-rose-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= SACRED_POTION_PRICE
                      ? `ซื้อน้ำยาศักดิ์สิทธิ์ 1 ขวด (${SACRED_POTION_PRICE.toLocaleString('th-TH')} บาท)`
                      : `เหรียญไม่พอซื้อน้ำยาศักดิ์สิทธิ์ (${SACRED_POTION_PRICE.toLocaleString('th-TH')} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {/* godS Cosmic Ascension Panel */}
          {breedTab === 'GOD_S' && (
            <>
              <div className="mt-4 rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-amber-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-amber-600" />
                    จุติเทพสายฟ้าทองคำ (godS)
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <AscensionMaterialIcon id="godEssence" size={18} />
                    แก่นแท้เทพเจ้า: {godEssence} ชิ้น
                  </span>
                </div>

                {/* Pity Tracker Bar */}
                <div className="rounded-xl border border-amber-300 bg-white/90 px-3 py-2 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between font-bold text-amber-950">
                    <span>ระบบการันตี (Pity Counter):</span>
                    <span className={ascensionPity.godS >= ASCENSION_PITY_MAX ? 'text-emerald-700' : 'text-amber-800'}>
                      {ascensionPity.godS >= ASCENSION_PITY_MAX
                        ? '⚡ ครั้งนี้การันตีสำเร็จ 100%!'
                        : `พลาดสะสม ${ascensionPity.godS}/${ASCENSION_PITY_MAX} (ครั้งที่ 16 การันตี 100%)`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-amber-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 transition-[width] duration-300"
                      style={{ width: `${Math.min(100, Math.round((ascensionPity.godS / ASCENSION_PITY_MAX) * 100))}%` }}
                    />
                  </div>
                </div>

                {godEligiblePets.length < 2 ? (
                  <div className="rounded-xl border border-amber-200 bg-white/90 p-3 text-xs text-[#5C4028]">
                    <p className="font-semibold text-amber-900 tabular-nums">
                      ต้องใช้สัตว์ระดับ God เลเวล {ASCENSION_MIN_LEVEL}+ จำนวน 2 ตัว (มีแล้ว {godEligiblePets.length}/2 ตัว)
                    </p>
                    <p className="mt-1 text-[#7A5E42]">
                      ผสมให้ได้สัตว์ God 2 ตัว แล้วอัปเกรดเป็น Lv.10 ขึ้นไปก่อนนะ
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPetManager()}
                      className="mt-2.5 w-full min-h-[38px] rounded-lg border border-amber-300 bg-amber-100/80 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-200/80 cursor-pointer"
                    >
                      เปิดหน้าอัปเกรดสัตว์ God
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                        สัตว์ God Lv.10+ ตัวที่ 1
                      </label>
                      <select
                        value={resolvedGodSP1}
                        onChange={(e) => setGodSParent1Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSP2}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-amber-950 mb-1">
                        สัตว์ God Lv.10+ ตัวที่ 2
                      </label>
                      <select
                        value={resolvedGodSP2}
                        onChange={(e) => setGodSParent2Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSP1}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-amber-950">รายละเอียดระดับ godS:</p>
                <p className="mt-1">• พลัง: <strong>ATK 10,000–25,000 | HP 50,000–120,000</strong></p>
                <p>• สกิลติดตัว: <strong>ทะลุเกราะบอส 50% + คริติคอล ×3.0</strong> · เพิ่มราคาขายผักฟาร์ม <strong>+50%/ตัว</strong></p>
                <p>• โอกาสสำเร็จ <strong>{ascensionPity.godS >= ASCENSION_PITY_MAX ? '100% (การันตี!)' : `${GOD_S_BREED_CHANCE}%`}</strong> · หากพลาดเสียเฉพาะ <strong>แก่นแท้เทพเจ้า 1 ชิ้น</strong> พ่อแม่ยังอยู่ครบ!</p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!canBreedGodS}
                  onClick={() => onBreedGodS(resolvedGodSP1, resolvedGodSP2)}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                    canBreedGodS
                      ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-amber-950 hover:brightness-105 cursor-pointer shadow-sm'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Zap className="h-4 w-4" />
                  <span>
                    {ascensionPity.godS >= ASCENSION_PITY_MAX
                      ? 'หลอมจุติ godS (การันตี 100%! · ใช้แก่นแท้ 1)'
                      : `หลอมจุติ godS (${GOD_S_BREED_CHANCE}% · ใช้แก่นแท้เทพเจ้า 1)`}
                  </span>
                </button>

                {godEssence === 0 && (
                  <button
                    type="button"
                    disabled={coins < GOD_ESSENCE_PRICE}
                    onClick={() => onBuyAscensionMaterialQuick('godEssence')}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= GOD_ESSENCE_PRICE
                        ? 'border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= GOD_ESSENCE_PRICE
                      ? `ซื้อแก่นแท้เทพเจ้า (ร้านค้าลับ · ${GOD_ESSENCE_PRICE.toLocaleString('th-TH')} บาท)`
                      : `หาได้จากดันเจียนระดับกลาง/สูง หรือซื้อ (${GOD_ESSENCE_PRICE.toLocaleString('th-TH')} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {/* godSS Cosmic Ascension Panel */}
          {breedTab === 'GOD_SS' && (
            <>
              <div className="mt-4 rounded-2xl border-2 border-purple-400 bg-gradient-to-br from-purple-50 via-violet-50 to-indigo-50 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-purple-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    วิวัฒนาการม่วงจักรวาล (godSS)
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <AscensionMaterialIcon id="chronoCrystal" size={18} />
                    ผลึกกาลเวลา: {chronoCrystals} ชิ้น
                  </span>
                </div>

                {/* Pity Tracker Bar */}
                <div className="rounded-xl border border-purple-300 bg-white/90 px-3 py-2 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between font-bold text-purple-950">
                    <span>ระบบการันตี (Pity Counter):</span>
                    <span className={ascensionPity.godSS >= ASCENSION_PITY_MAX ? 'text-emerald-700' : 'text-purple-800'}>
                      {ascensionPity.godSS >= ASCENSION_PITY_MAX
                        ? '⚡ ครั้งนี้การันตีสำเร็จ 100%!'
                        : `พลาดสะสม ${ascensionPity.godSS}/${ASCENSION_PITY_MAX} (ครั้งที่ 16 การันตี 100%)`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-purple-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-[width] duration-300"
                      style={{ width: `${Math.min(100, Math.round((ascensionPity.godSS / ASCENSION_PITY_MAX) * 100))}%` }}
                    />
                  </div>
                </div>

                {godSEligiblePets.length < 2 ? (
                  <div className="rounded-xl border border-purple-200 bg-white/90 p-3 text-xs text-[#5C4028]">
                    <p className="font-semibold text-purple-900 tabular-nums">
                      ต้องใช้สัตว์ระดับ godS เลเวล {ASCENSION_MIN_LEVEL}+ จำนวน 2 ตัว (มีแล้ว {godSEligiblePets.length}/2 ตัว)
                    </p>
                    <p className="mt-1 text-[#7A5E42]">
                      อัปเกรดสัตว์ godS 2 ตัวให้ถึง Lv.10 ขึ้นไปก่อนเพื่อวิวัฒนาการเป็น godSS
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPetManager()}
                      className="mt-2.5 w-full min-h-[38px] rounded-lg border border-purple-300 bg-purple-100/80 px-3 py-1.5 text-xs font-semibold text-purple-950 hover:bg-purple-200/80 cursor-pointer"
                    >
                      เปิดหน้าอัปเกรดสัตว์ godS
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-purple-950 mb-1">
                        สัตว์ godS Lv.10+ ตัวที่ 1
                      </label>
                      <select
                        value={resolvedGodSSP1}
                        onChange={(e) => setGodSSParent1Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-purple-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godSEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSSP2}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-purple-950 mb-1">
                        สัตว์ godS Lv.10+ ตัวที่ 2
                      </label>
                      <select
                        value={resolvedGodSSP2}
                        onChange={(e) => setGodSSParent2Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-purple-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godSEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSSP1}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-purple-200 bg-purple-50/70 p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-purple-950">รายละเอียดระดับ godSS:</p>
                <p className="mt-1">• พลัง: <strong>ATK 60,000–150,000 | HP 300,000–800,000</strong></p>
                <p>• สกิลติดตัว: <strong>ตีหมู่ + ลด ATK บอส 20% + ฮีลทีม 10% ทุกเทิร์น</strong> · เพิ่มราคาขายผักฟาร์ม <strong>+200%/ตัว</strong></p>
                <p>• โอกาสสำเร็จ <strong>{ascensionPity.godSS >= ASCENSION_PITY_MAX ? '100% (การันตี!)' : `${GOD_SS_BREED_CHANCE}%`}</strong> · หากพลาดเสียเฉพาะ <strong>ผลึกแห่งกาลเวลา 1 ชิ้น</strong> พ่อแม่ยังอยู่ครบ!</p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!canBreedGodSS}
                  onClick={() => onBreedGodSS(resolvedGodSSP1, resolvedGodSSP2)}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                    canBreedGodSS
                      ? 'bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-700 text-white hover:brightness-110 cursor-pointer shadow-sm'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {ascensionPity.godSS >= ASCENSION_PITY_MAX
                      ? 'วิวัฒนาการ godSS (การันตี 100%! · ใช้ผลึก 1)'
                      : `วิวัฒนาการ godSS (${GOD_SS_BREED_CHANCE}% · ใช้ผลึกกาลเวลา 1)`}
                  </span>
                </button>

                {chronoCrystals === 0 && (
                  <button
                    type="button"
                    disabled={coins < CHRONO_CRYSTAL_PRICE}
                    onClick={() => onBuyAscensionMaterialQuick('chronoCrystal')}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= CHRONO_CRYSTAL_PRICE
                        ? 'border-purple-400 bg-purple-50 text-purple-950 hover:bg-purple-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= CHRONO_CRYSTAL_PRICE
                      ? `ซื้อผลึกแห่งกาลเวลา (ร้านค้าลับ · ${CHRONO_CRYSTAL_PRICE.toLocaleString('th-TH')} บาท)`
                      : `หาได้จากดันเจียนระดับกลาง/สูง หรือซื้อ (${CHRONO_CRYSTAL_PRICE.toLocaleString('th-TH')} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {/* godSSS Supreme Cosmic Ascension Panel */}
          {breedTab === 'GOD_SSS' && (
            <>
              <div className="mt-4 rounded-2xl border-2 border-fuchsia-400 bg-gradient-to-br from-rose-50 via-amber-50 to-cyan-50 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-fuchsia-950">
                  <span className="inline-flex items-center gap-1.5">
                    <Crown className="h-4 w-4 text-fuchsia-600" />
                    จุติมหาเทพคอสมิกรุ้ง (godSSS)
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <AscensionMaterialIcon id="cosmicHeart" size={18} />
                    หัวใจจักรวาล: {cosmicHearts} ชิ้น
                  </span>
                </div>

                {/* Pity Tracker Bar */}
                <div className="rounded-xl border border-fuchsia-300 bg-white/95 px-3 py-2 text-[11px] tabular-nums">
                  <div className="flex items-center justify-between font-bold text-fuchsia-950">
                    <span>ระบบการันตี (Pity Counter):</span>
                    <span className={ascensionPity.godSSS >= ASCENSION_PITY_MAX ? 'text-emerald-700' : 'text-fuchsia-800'}>
                      {ascensionPity.godSSS >= ASCENSION_PITY_MAX
                        ? '🌈 ครั้งนี้การันตีสำเร็จ 100%!'
                        : `พลาดสะสม ${ascensionPity.godSSS}/${ASCENSION_PITY_MAX} (ครั้งที่ 16 การันตี 100%)`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-fuchsia-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 via-amber-400 to-violet-600 transition-[width] duration-300"
                      style={{ width: `${Math.min(100, Math.round((ascensionPity.godSSS / ASCENSION_PITY_MAX) * 100))}%` }}
                    />
                  </div>
                </div>

                {godSSEligiblePets.length < 2 ? (
                  <div className="rounded-xl border border-fuchsia-200 bg-white/90 p-3 text-xs text-[#5C4028]">
                    <p className="font-semibold text-fuchsia-900 tabular-nums">
                      ต้องใช้สัตว์ระดับ godSS เลเวล {ASCENSION_MIN_LEVEL}+ จำนวน 2 ตัว (มีแล้ว {godSSEligiblePets.length}/2 ตัว)
                    </p>
                    <p className="mt-1 text-[#7A5E42]">
                      อัปเกรดสัตว์ godSS 2 ตัวให้ถึง Lv.10 ขึ้นไปก่อนเพื่อจุติสู่ระดับสูงสุด godSSS!
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPetManager()}
                      className="mt-2.5 w-full min-h-[38px] rounded-lg border border-fuchsia-300 bg-fuchsia-100/80 px-3 py-1.5 text-xs font-semibold text-fuchsia-950 hover:bg-fuchsia-200/80 cursor-pointer"
                    >
                      เปิดหน้าอัปเกรดสัตว์ godSS
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-fuchsia-950 mb-1">
                        สัตว์ godSS Lv.10+ ตัวที่ 1
                      </label>
                      <select
                        value={resolvedGodSSSP1}
                        onChange={(e) => setGodSSSParent1Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-fuchsia-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godSSEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSSSP2}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-fuchsia-950 mb-1">
                        สัตว์ godSS Lv.10+ ตัวที่ 2
                      </label>
                      <select
                        value={resolvedGodSSSP2}
                        onChange={(e) => setGodSSSParent2Id(e.target.value)}
                        className="w-full min-h-[38px] rounded-xl border border-fuchsia-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B2818]"
                      >
                        {godSSEligiblePets.map((pet) => (
                          <option key={pet.id} value={pet.id} disabled={pet.id === resolvedGodSSSP1}>
                            {pet.name} (Lv.{pet.level ?? 1} · ATK {pet.atk.toLocaleString('th-TH')})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-fuchsia-200 bg-fuchsia-50/70 p-3.5 text-xs leading-relaxed text-[#5C4028]">
                <p className="font-semibold text-fuchsia-950">รายละเอียดระดับสูงสุด godSSS:</p>
                <p className="mt-1">• พลัง: <strong>ATK 500,000–1,200,000 | HP 3,000,000–8,000,000</strong></p>
                <p>• สกิลติดตัว: <strong>ตีเบิ้ล 2 ครั้งรวด + ทะลุเกราะ 100% + เงินดันเจียน +100% (×2)</strong> · เพิ่มราคาขายผักฟาร์ม <strong>+500%/ตัว</strong></p>
                <p>• โอกาสสำเร็จ <strong>{ascensionPity.godSSS >= ASCENSION_PITY_MAX ? '100% (การันตี!)' : `${GOD_SSS_BREED_CHANCE}%`}</strong> · หากพลาดเสียเฉพาะ <strong>{ASCENSION_MATERIALS.cosmicHeart.nameTh} 1 ชิ้น</strong> พ่อแม่ยังอยู่ครบ!</p>
              </div>

              <div className="mt-4 space-y-2.5">
                <button
                  type="button"
                  disabled={!canBreedGodSSS}
                  onClick={() => onBreedGodSSS(resolvedGodSSSP1, resolvedGodSSSP2)}
                  className={`inline-flex w-full min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
                    canBreedGodSSS
                      ? 'bg-gradient-to-r from-rose-500 via-amber-400 to-violet-600 text-white hover:brightness-110 cursor-pointer shadow-md'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  <Crown className="h-4 w-4" />
                  <span>
                    {ascensionPity.godSSS >= ASCENSION_PITY_MAX
                      ? 'จุติสูงสุด godSSS (การันตี 100%! · ใช้หัวใจ 1)'
                      : `จุติสูงสุด godSSS (${GOD_SSS_BREED_CHANCE}% · ใช้หัวใจจักรวาล 1)`}
                  </span>
                </button>

                {cosmicHearts === 0 && (
                  <button
                    type="button"
                    disabled={coins < COSMIC_HEART_PRICE}
                    onClick={() => onBuyAscensionMaterialQuick('cosmicHeart')}
                    className={`w-full min-h-[42px] rounded-xl border px-4 py-2 text-xs font-semibold transition-colors tabular-nums ${
                      coins >= COSMIC_HEART_PRICE
                        ? 'border-fuchsia-400 bg-fuchsia-50 text-fuchsia-950 hover:bg-fuchsia-100 cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    {coins >= COSMIC_HEART_PRICE
                      ? `ซื้อหัวใจจักรวาล (ร้านค้าลับ · ${COSMIC_HEART_PRICE.toLocaleString('th-TH')} บาท)`
                      : `หาได้จากดันเจียนระดับกลาง/สูง หรือซื้อ (${COSMIC_HEART_PRICE.toLocaleString('th-TH')} บาท)`}
                  </button>
                )}
              </div>
            </>
          )}

          {/* Latest Breeding Result */}
          {breedTab !== 'MERGE' && lastOutcome && (
            <div
              className={`mt-4 rounded-2xl border p-4 ${
                lastOutcome.success
                  ? 'border-emerald-300 bg-emerald-50/80'
                  : 'border-amber-300 bg-amber-50/80'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {lastOutcome.success ? (
                  <Sparkles className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertCircle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
                )}
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-display text-sm font-bold ${
                      lastOutcome.success ? 'text-emerald-900' : 'text-amber-950'
                    }`}
                  >
                    {lastOutcome.success ? 'ผสมพันธุ์สำเร็จ!' : 'ผสมล้มเหลว!'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4A3525] leading-relaxed">
                    {lastOutcome.message}
                  </p>

                  {lastOutcome.success && lastOutcome.offspring && outcomeMeta && (
                    <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-white/95 p-2.5 border border-emerald-200">
                      <AnimalSprite
                        species={lastOutcome.offspring.species}
                        size={48}
                        rarity={lastOutcome.offspring.rarity}
                        isBaby
                      />
                      <div className="min-w-0 text-xs">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-[#3B2818]">
                            {lastOutcome.offspring.name}
                          </p>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${outcomeMeta.badgeClass}`}>
                            {outcomeMeta.shortLabel}
                          </span>
                        </div>
                        <p className="text-[#6F553C] tabular-nums">
                          HP {lastOutcome.offspring.maxHp.toLocaleString('th-TH')} · ATK{' '}
                          {lastOutcome.offspring.atk.toLocaleString('th-TH')} · DEF{' '}
                          {lastOutcome.offspring.def}
                        </p>
                        {outcomePassive && (
                          <p className="mt-0.5 text-[11px] font-semibold text-amber-800">
                            ★ {outcomePassive.nameTh}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
