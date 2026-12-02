import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowUpCircle,
  Check,
  FlaskConical,
  Heart,
  PawPrint,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  ANIMAL_SPECIES,
  AnimalSpeciesId,
  BREEDING_POTION_PRICE,
  BreederAnimal,
  OffspringAnimal,
  SPECIES_ORDER,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';

export interface BreedOutcome {
  success: boolean;
  offspring?: OffspringAnimal;
  message: string;
}

interface RanchBreedingViewProps {
  coins: number;
  potions: number;
  fatherBreeder: BreederAnimal | null;
  motherBreeder: BreederAnimal | null;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  breedSuccessCount: number;
  breedFailCount: number;
  lastOutcome: BreedOutcome | null;
  onSelectStarterBreeders: (
    fatherSpecies: AnimalSpeciesId,
    fatherName: string,
    motherSpecies: AnimalSpeciesId,
    motherName: string
  ) => void;
  onResetBreedersSelection: () => void;
  onCareBreeder: (gender: 'male' | 'female') => void;
  onBreedWithPotion: () => void;
  onBuyPotionQuick: () => void;
  onTogglePartyMember: (offspringId: string) => void;
  onOpenPetManager: (petId?: string) => void;
  onGoToDungeon: () => void;
}

export const RanchBreedingView: React.FC<RanchBreedingViewProps> = ({
  coins,
  potions,
  fatherBreeder,
  motherBreeder,
  offspring,
  selectedPartyIds,
  breedSuccessCount,
  breedFailCount,
  lastOutcome,
  onSelectStarterBreeders,
  onResetBreedersSelection,
  onCareBreeder,
  onBreedWithPotion,
  onBuyPotionQuick,
  onTogglePartyMember,
  onOpenPetManager,
  onGoToDungeon,
}) => {
  const [starterMale, setStarterMale] = useState<AnimalSpeciesId>('pig');
  const [starterFemale, setStarterFemale] = useState<AnimalSpeciesId>('sheep');
  const [maleName, setMaleName] = useState<string>('เจ้าหมูบึก');
  const [femaleName, setFemaleName] = useState<string>('น้องปุยนุ่น');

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
              เลือกสัตว์ตัวผู้ 1 ตัว และตัวเมีย 1 ตัวเข้าคอกฟาร์ม เพื่อใช้ผสมพันธุ์สุ่มลูกสัตว์ออกไปลุยบอสในดันเจียน (สามารถผสมข้ามสายพันธุ์ได้!)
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
                        ATK {def.baseAtk} · HP {def.baseHp}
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
                        ATK {def.baseAtk} · HP {def.baseHp}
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

  return (
    <section aria-label="คอกเลี้ยงสัตว์และผสมพันธุ์" className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_390px] items-start">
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
                  ดูแลและลูบหัวสัตว์เพื่อเพิ่มความสนิท ช่วยเพิ่มโอกาสผสมพันธุ์สำเร็จ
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
                  คอกลูกสัตว์สำหรับลงดันเจียน ({offspring.length} ตัว)
                </h2>
                <p className="text-xs text-[#7A5E42] tabular-nums">
                  เลือกจัดลงทีมต่อสู้ได้สูงสุด 3 ตัว (เลือกแล้ว {selectedPartyIds.length}/3 ตัว)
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
                  return (
                    <div
                      key={child.id}
                      className={`rounded-2xl border p-3.5 transition-colors ${
                        inParty
                          ? 'border-purple-400 bg-purple-50/50'
                          : 'border-[#EFE3D2] bg-[#FAF4EA]'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white border border-[#EADBC8]">
                          <AnimalSprite
                            species={child.species}
                            size={56}
                            rarity={child.rarity}
                            isBaby
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-sm font-bold text-[#3B2818] truncate">
                              {child.name}
                            </h3>
                            <span className="text-[11px] font-bold text-amber-800 whitespace-nowrap tabular-nums">
                              Lv.{child.level ?? 1} · {child.rarity}
                            </span>
                          </div>
                          <p className="text-xs text-[#7A5E42]">
                            {child.origin === 'bought'
                              ? `สัตว์เลี้ยงซื้อมา · ${spDef.nameTh}`
                              : `สายพันธุ์${spDef.nameTh} · ${ANIMAL_SPECIES[child.fatherSpecies].nameTh} × ${ANIMAL_SPECIES[child.motherSpecies].nameTh}`}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 text-xs font-semibold text-[#4A3525] tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3 w-3 text-rose-500" />
                              {child.maxHp}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Swords className="h-3 w-3 text-amber-600" />
                              {child.atk}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Shield className="h-3 w-3 text-sky-600" />
                              {child.def}
                            </span>
                          </div>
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

        {/* Right Column: Potion Breeding Altar */}
        <aside className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-sm">
          <div className="flex items-center gap-2.5 border-b border-[#EFE3D2] pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-700 border border-purple-200">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-[#3B2818]">
                แท่นผสมพันธุ์สัตว์ด้วยน้ำยา
              </h2>
              <p className="text-xs text-[#7A5E42] tabular-nums">
                น้ำยาในคลัง: <strong className="text-purple-800">{potions} ขวด</strong> · สำเร็จ{' '}
                {breedSuccessCount} · พลาด {breedFailCount}
              </p>
            </div>
          </div>

          {/* Pairing Preview */}
          <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-4">
            <div className="flex flex-col items-center text-center">
              <AnimalSprite species={fatherBreeder.species} size={54} />
              <span className="text-xs font-semibold text-sky-900 mt-1">{fatherBreeder.name}</span>
              <span className="text-[11px] text-[#7A5E42]">ตัวผู้ ♂</span>
            </div>

            <div className="flex flex-col items-center gap-1 text-center">
              <span className="font-display text-sm font-bold text-purple-700">+ น้ำยา 1 ขวด</span>
              <span className="text-xs font-semibold text-emerald-700 tabular-nums">
                โอกาสสำเร็จ {successChance}%
              </span>
            </div>

            <div className="flex flex-col items-center text-center">
              <AnimalSprite species={motherBreeder.species} size={54} />
              <span className="text-xs font-semibold text-rose-900 mt-1">{motherBreeder.name}</span>
              <span className="text-[11px] text-[#7A5E42]">ตัวเมีย ♀</span>
            </div>
          </div>

          {/* Clear Rule Box (No thick left accent border!) */}
          <div className="mt-4 rounded-xl border border-[#EADBC8] bg-[#FAF4EA] p-3.5 text-xs leading-relaxed text-[#5C4028]">
            <p className="font-semibold text-[#3B2818]">กติกาการผสมพันธุ์:</p>
            <p className="mt-1">
              • ใช้ <strong>น้ำยาผสมพันธุ์ 1 ขวด</strong> ต่อการสุ่ม 1 ครั้ง
            </p>
            <p>
              • หาก <strong>ผสมล้มเหลว</strong> น้ำยาจะหายไป แต่พ่อพันธุ์และแม่พันธุ์ที่เลือก <strong>จะไม่หาย</strong>
            </p>
            <p>• มีโอกาสสุ่มได้ลูกสัตว์ระดับ ธรรมดา, หายาก และ ตำนาน</p>
          </div>

          {/* Breed Action Button */}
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
                  ? `ซื้อน้ำยาผสมพันธุ์ 1 ขวด (${BREEDING_POTION_PRICE} เหรียญ)`
                  : `เหรียญไม่พอซื้อน้ำยา (ต้องใช้ ${BREEDING_POTION_PRICE} เหรียญ · ปลูกผักขายก่อนนะ)`}
              </button>
            )}
          </div>

          {/* Latest Breeding Result */}
          {lastOutcome && (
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

                  {lastOutcome.success && lastOutcome.offspring && (
                    <div className="mt-2.5 flex items-center gap-3 rounded-xl bg-white/90 p-2.5 border border-emerald-200">
                      <AnimalSprite
                        species={lastOutcome.offspring.species}
                        size={44}
                        rarity={lastOutcome.offspring.rarity}
                        isBaby
                      />
                      <div className="text-xs">
                        <p className="font-semibold text-[#3B2818]">
                          {lastOutcome.offspring.name} ({lastOutcome.offspring.rarity})
                        </p>
                        <p className="text-[#6F553C] tabular-nums">
                          HP {lastOutcome.offspring.maxHp} · ATK {lastOutcome.offspring.atk} · DEF{' '}
                          {lastOutcome.offspring.def}
                        </p>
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
