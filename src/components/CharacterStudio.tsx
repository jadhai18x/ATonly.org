import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Heart,
  LogOut,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Sprout,
  User as UserIcon,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CharacterConfig,
  Gender,
  HairStyleId,
  HatId,
  OutfitStyleId,
} from '../types/game';
import { farmSound } from '../utils/sound';
import {
  CharacterStudioScene3D,
  CharacterStudioSceneHandle,
  StudioCameraPreset,
} from './CharacterStudioScene3D';

interface CharacterStudioProps {
  character: CharacterConfig;
  hasBreeders: boolean;
  creationMode?: boolean;
  userLabel?: string;
  isAdminAccount?: boolean;
  savingCharacter?: boolean;
  saveError?: string | null;
  onChange: (next: CharacterConfig) => void;
  onConfirmCreateCharacter?: () => void;
  onLogout?: () => void;
  onGoToFarm: () => void;
  onGoToRanch: () => void;
}

const SKIN_TONES = [
  { label: 'ขาวอมชมพู', hex: '#FDE2C8' },
  { label: 'ครีมอุ่น', hex: '#F5CBA7' },
  { label: 'น้ำผึ้ง', hex: '#E0AC69' },
  { label: 'แทนเข้ม', hex: '#B97A57' },
];

const HAIR_STYLES: { id: HairStyleId; label: string }[] = [
  { id: 'long', label: 'ผมยาวลอน' },
  { id: 'twin', label: 'มัดแกละคู่' },
  { id: 'bob', label: 'ทรงบ๊อบน่ารัก' },
  { id: 'short', label: 'ผมสั้นซน' },
];

const HAIR_COLORS = [
  { label: 'น้ำตาล', hex: '#5C3A21' },
  { label: 'ดำขลับ', hex: '#27272A' },
  { label: 'ทองคาราเมล', hex: '#D97706' },
  { label: 'ชมพูซากุระ', hex: '#EC4899' },
  { label: 'ฟ้าพาสเทล', hex: '#38BDF8' },
];

const OUTFIT_STYLES: { id: OutfitStyleId; label: string; desc: string }[] = [
  {
    id: 'overall',
    label: 'ชุดชาวไร่คลาสสิก',
    desc: 'เชิ้ตลายสก็อต + เอี๊ยมยีนส์ + หมวกฟาง',
  },
  {
    id: 'casual',
    label: 'ชุดลำลองทันสมัย',
    desc: 'เสื้อยืด + แจ็คเก็ต + ยีนส์ + ผ้าใบ',
  },
  {
    id: 'explorer',
    label: 'ชุดนักผจญภัยดันเจี้ยน',
    desc: 'เกราะหนัง + ผ้าคลุมไหล่ + รองเท้าบูท',
  },
  {
    id: 'royal',
    label: 'ชุดแฟชั่นหรูหรา',
    desc: 'ชุดราชา/ราชินีขลิบทองอลังการ',
  },
];

const OUTFIT_COLORS = [
  { label: 'น้ำเงินยีนส์', hex: '#3B82F6' },
  { label: 'เขียวมรกต', hex: '#10B981' },
  { label: 'ชมพูกุหลาบ', hex: '#F43F5E' },
  { label: 'ส้มแครอท', hex: '#F97316' },
  { label: 'ม่วงลาเวนเดอร์', hex: '#8B5CF6' },
];

const HATS: { id: HatId; label: string }[] = [
  { id: 'none', label: 'ไม่ใส่หมวก' },
  { id: 'straw', label: 'หมวกฟางชาวไร่' },
  { id: 'cat', label: 'ที่คาดหูแมว' },
  { id: 'flower', label: 'กิ๊บดอกไม้' },
];

export const CharacterStudio: React.FC<CharacterStudioProps> = ({
  character,
  hasBreeders,
  creationMode = false,
  userLabel,
  isAdminAccount = false,
  savingCharacter = false,
  saveError = null,
  onChange,
  onConfirmCreateCharacter,
  onLogout,
  onGoToFarm,
  onGoToRanch,
}) => {
  const studioRef = useRef<CharacterStudioSceneHandle | null>(null);
  const [autoRotate, setAutoRotate] = useState(false);
  const [activeCamPreset, setActiveCamPreset] =
    useState<StudioCameraPreset>('full');

  const handleGenderChange = (gender: Gender) => {
    if (gender === character.gender) return;
    const defaultName =
      character.name === 'น้องมิ้นท์' || character.name === 'น้องต้นกล้า'
        ? gender === 'female'
          ? 'น้องมิ้นท์'
          : 'น้องต้นกล้า'
        : character.name;

    if (gender === 'female') {
      farmSound.playWater();
    } else {
      farmSound.playPlant();
    }

    onChange({
      ...character,
      gender,
      name: defaultName,
      hairStyle:
        gender === 'male' && character.hairStyle === 'twin'
          ? 'short'
          : gender === 'female' && character.hairStyle === 'short'
          ? 'long'
          : character.hairStyle,
    });
  };

  const handleOutfitSelect = (styleId: OutfitStyleId) => {
    farmSound.playBuy();
    onChange({
      ...character,
      outfitStyle: styleId,
      hat:
        styleId === 'overall' && character.hat === 'none'
          ? 'straw'
          : character.hat,
    });
  };

  const handleRandomize = () => {
    farmSound.playHarvest();
    const pick = <T,>(arr: T[]): T =>
      arr[Math.floor(Math.random() * arr.length)];
    const gender: Gender = Math.random() > 0.5 ? 'female' : 'male';
    const outfitStyle = pick(OUTFIT_STYLES).id;
    onChange({
      ...character,
      gender,
      skinTone: pick(SKIN_TONES).hex,
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS).hex,
      outfitStyle,
      outfitColor: pick(OUTFIT_COLORS).hex,
      hat: outfitStyle === 'overall' ? 'straw' : pick(HATS).id,
    });
  };

  const handleCameraPreset = (preset: StudioCameraPreset) => {
    setActiveCamPreset(preset);
    studioRef.current?.focusPreset(preset);
  };

  const studioContent = (
    <section
      aria-label={
        creationMode
          ? 'ห้องแต่งตัว 3D สร้างตัวละครใหม่'
          : 'ห้องแต่งตัว 3D ปรับแต่งตัวละคร'
      }
      className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] items-stretch"
    >
      {/* Left: 3D Dressing Room Stage */}
      <div className="relative flex flex-col rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 sm:p-5 shadow-md">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#3B2818]">
              {creationMode
                ? 'ห้องแต่งตัว 3D · สร้างตัวละคร'
                : 'ห้องแต่งตัว 3D · ตัวละครของคุณ'}
            </h1>
            <p className="text-xs text-[#7A5E42]">
              ลากหมุนดูรอบตัว 360° หรือซูมเข้าไปดูรายละเอียดใบหน้าและชุดแต่งกาย
            </p>
          </div>
          <button
            type="button"
            onClick={handleRandomize}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>สุ่มลุค</span>
          </button>
        </div>

        {/* 3D WebGL Stage Viewport + Subtle Overlay Camera Controls */}
        <div className="relative flex-1 min-h-[390px] sm:min-h-[470px] lg:min-h-[540px]">
          <CharacterStudioScene3D
            ref={studioRef}
            character={character}
            autoRotate={autoRotate}
          />

          {/* Top-Left Character Nameplate Overlay */}
          <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-xl bg-black/50 px-3 py-1.5 text-white border border-white/15">
            <p className="font-display text-sm font-bold leading-tight">
              {character.name.trim() || 'นักทำฟาร์ม'}
            </p>
            <p className="text-[11px] text-amber-200">
              {character.gender === 'female' ? '♀ เพศหญิง' : '♂ เพศชาย'} ·{' '}
              {OUTFIT_STYLES.find((o) => o.id === character.outfitStyle)?.label}
            </p>
          </div>

          {/* Top-Right Zoom Controls */}
          <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => studioRef.current?.zoomIn()}
              aria-label="ซูมเข้า"
              title="ซูมเข้า"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/50 text-white border border-white/15 hover:bg-black/70 cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => studioRef.current?.zoomOut()}
              aria-label="ซูมออก"
              title="ซูมออก"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/50 text-white border border-white/15 hover:bg-black/70 cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
          </div>

          {/* Bottom Camera Presets Bar */}
          <div className="absolute inset-x-3 bottom-3 z-10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleCameraPreset('full')}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                  activeCamPreset === 'full'
                    ? 'bg-amber-400 text-amber-950 border-amber-300'
                    : 'bg-black/55 text-white border-white/15 hover:bg-black/75'
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>ดูทั้งตัว</span>
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset('face')}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                  activeCamPreset === 'face'
                    ? 'bg-amber-400 text-amber-950 border-amber-300'
                    : 'bg-black/55 text-white border-white/15 hover:bg-black/75'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>ซูมดูหน้า</span>
              </button>
              <button
                type="button"
                onClick={() => handleCameraPreset('back')}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                  activeCamPreset === 'back'
                    ? 'bg-amber-400 text-amber-950 border-amber-300'
                    : 'bg-black/55 text-white border-white/15 hover:bg-black/75'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>ด้านหลัง</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAutoRotate((v) => !v)}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                autoRotate
                  ? 'bg-emerald-500 text-white border-emerald-300'
                  : 'bg-black/55 text-white border-white/15 hover:bg-black/75'
              }`}
            >
              <RotateCw
                className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`}
              />
              <span>หมุน 360°</span>
            </button>
          </div>
        </div>

        {/* Bottom Primary CTA */}
        {creationMode ? (
          <div className="mt-4 space-y-2">
            {saveError && (
              <p className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {saveError}
              </p>
            )}
            <button
              type="button"
              disabled={savingCharacter}
              onClick={onConfirmCreateCharacter}
              className="inline-flex w-full min-h-[50px] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm sm:text-base font-bold text-white shadow-md transition-colors hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>
                {savingCharacter
                  ? 'กำลังบันทึกตัวละครขึ้น Supabase...'
                  : 'ยืนยันและเริ่มเกม'}
              </span>
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onGoToRanch}
              className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-400 cursor-pointer"
            >
              <Heart className="h-4 w-4" />
              <span>
                {hasBreeders ? 'ไปคอกสัตว์และผสมพันธุ์' : 'เลือกพ่อแม่พันธุ์เริ่มต้น'}
              </span>
            </button>

            <button
              type="button"
              onClick={onGoToFarm}
              className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D8C3A5] bg-[#FAF4EA] px-4 py-2.5 text-sm font-semibold text-[#4A3525] transition-colors hover:bg-[#EFE3D2] cursor-pointer"
            >
              <Sprout className="h-4 w-4 text-emerald-700" />
              <span>กลับไปฟาร์ม 3D</span>
            </button>
          </div>
        )}
      </div>

      {/* Right: Studio Customization Panel */}
      <div className="rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-5 sm:p-6 shadow-md">
        <div className="flex items-center gap-2 border-b border-[#EFE3D2] pb-3.5">
          <Sparkles className="h-5 w-5 text-amber-500" />
          <h2 className="font-display text-base font-bold text-[#3B2818]">
            ปรับแต่งเพศ ใบหน้า ทรงผม และชุด 3D
          </h2>
        </div>

        <div className="mt-4 space-y-5">
          {/* Gender & Character Name */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#5C4028] mb-2">
                เลือกเพศตัวละคร
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleGenderChange('female')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    character.gender === 'female'
                      ? 'border-rose-400 bg-rose-50 text-rose-900 ring-2 ring-rose-300/70'
                      : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                  }`}
                >
                  ♀ เพศหญิง
                </button>
                <button
                  type="button"
                  onClick={() => handleGenderChange('male')}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    character.gender === 'male'
                      ? 'border-sky-400 bg-sky-50 text-sky-900 ring-2 ring-sky-300/70'
                      : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                  }`}
                >
                  ♂ เพศชาย
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="char-name-input"
                className="block text-xs font-semibold text-[#5C4028] mb-2"
              >
                ชื่อตัวละคร
              </label>
              <input
                id="char-name-input"
                type="text"
                maxLength={18}
                value={character.name}
                onChange={(e) =>
                  onChange({ ...character, name: e.target.value })
                }
                placeholder="ตั้งชื่อชาวไร่..."
                className="min-h-[44px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-2 text-sm font-medium text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Skin Tone */}
          <div>
            <p className="text-xs font-semibold text-[#5C4028] mb-2">สีผิว</p>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((tone) => (
                <button
                  key={tone.hex}
                  type="button"
                  onClick={() =>
                    onChange({ ...character, skinTone: tone.hex })
                  }
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    character.skinTone === tone.hex
                      ? 'border-amber-600 bg-amber-50 text-[#3B2818] ring-2 ring-amber-300/70'
                      : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                  }`}
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/20"
                    style={{ backgroundColor: tone.hex }}
                  />
                  <span>{tone.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Hair Style & Hair Color */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-[#5C4028] mb-2">
                ทรงผม
              </p>
              <div className="grid grid-cols-2 gap-2">
                {HAIR_STYLES.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() =>
                      onChange({ ...character, hairStyle: style.id })
                    }
                    className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      character.hairStyle === style.id
                        ? 'border-amber-600 bg-amber-100 text-amber-950'
                        : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5C4028] mb-2">สีผม</p>
              <div className="flex flex-wrap gap-1.5">
                {HAIR_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`สีผม${c.label}`}
                    onClick={() =>
                      onChange({ ...character, hairColor: c.hex })
                    }
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      character.hairColor === c.hex
                        ? 'border-amber-600 bg-amber-50 text-[#3B2818] ring-2 ring-amber-300/70'
                        : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Distinct Outfit Styles */}
          <div>
            <p className="text-xs font-semibold text-[#5C4028] mb-2">
              ชุดแต่งกาย (4 สไตล์พรีวิว 3D ทันที)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {OUTFIT_STYLES.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => handleOutfitSelect(style.id)}
                  className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    character.outfitStyle === style.id
                      ? 'border-amber-600 bg-amber-100/90 text-amber-950 ring-2 ring-amber-300/70'
                      : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                  }`}
                >
                  <span className="text-xs font-bold">{style.label}</span>
                  <span className="mt-0.5 text-[11px] opacity-80 leading-snug">
                    {style.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Outfit Color & Hats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-semibold text-[#5C4028] mb-2">
                สีชุดหลัก
              </p>
              <div className="flex flex-wrap gap-1.5">
                {OUTFIT_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`สีชุด${c.label}`}
                    onClick={() =>
                      onChange({ ...character, outfitColor: c.hex })
                    }
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      character.outfitColor === c.hex
                        ? 'border-amber-600 bg-amber-50 text-[#3B2818] ring-2 ring-amber-300/70'
                        : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028]'
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/20"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#5C4028] mb-2">
                หมวกและเครื่องประดับ
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {HATS.map((hat) => (
                  <button
                    key={hat.id}
                    type="button"
                    onClick={() => onChange({ ...character, hat: hat.id })}
                    className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      character.hat === hat.id
                        ? 'border-amber-600 bg-amber-100 text-amber-950'
                        : 'border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
                    }`}
                  >
                    {hat.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  if (!creationMode) {
    return studioContent;
  }

  return (
    <main
      aria-label="หน้าต่างสร้างตัวละคร 3D เริ่มต้น"
      className="fixed inset-0 z-50 overflow-y-auto bg-gradient-to-b from-[#E5F6D3] via-[#F2F7E9] to-[#DFECCF] p-4 sm:p-6"
    >
      <div className="mx-auto w-full max-w-[1180px] space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] px-5 py-3.5 shadow-sm">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Sprout className="h-5 w-5 text-emerald-700" />
              <h2 className="font-display text-base sm:text-lg font-bold text-[#3B2818]">
                ห้องแต่งตัว 3D · สร้างตัวละครเริ่มต้นของคุณ
              </h2>
              {isAdminAccount && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900 border border-amber-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>โหมด ADMIN พร้อมใช้งาน</span>
                </span>
              )}
            </div>
            {userLabel && (
              <p className="mt-0.5 text-xs text-[#7A5E42]">
                บัญชีผู้เล่น:{' '}
                <strong className="text-[#3B2818]">{userLabel}</strong> ·
                ปรับแต่งเพศและชุด 3D แล้วกดยืนยันเพื่อเข้าสู่ฟาร์ม
              </p>
            )}
          </div>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-1.5 text-xs font-bold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>ออกจากระบบ</span>
            </button>
          )}
        </header>

        {studioContent}
      </div>
    </main>
  );
};
