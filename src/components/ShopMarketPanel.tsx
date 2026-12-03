import React from 'react';
import { Coins, Crown, Flame, FlaskConical, Hammer, ShoppingBag, Sparkles, Store } from 'lucide-react';
import {
  ADV_ENHANCE_STONE_PRICE,
  ANIMAL_PRODUCTS,
  ANIMAL_PRODUCT_ORDER,
  ASCENSION_MATERIALS,
  ASCENSION_MATERIAL_ORDER,
  AnimalProductId,
  AscensionMaterialId,
  BREEDING_POTION_PACK3_PRICE,
  BREEDING_POTION_PRICE,
  CROPS,
  CROP_ORDER,
  CropId,
  DRAGON_POTION_PRICE,
  ENHANCE_STONE_PRICE,
  FRUIT_SELL_PRICE,
  MATERIALS,
  MATERIAL_ORDER,
  MaterialId,
  SACRED_POTION_PRICE,
  getCropSellPriceWithBonus,
} from '../types/game';
import { CropIcon } from './CropArtwork';
import {
  AnimalProductIcon,
  AscensionMaterialIcon,
  EnhanceStoneIcon,
  FruitIcon,
  MaterialIcon,
} from './WorldArtwork';

export type ShopTab = 'BUY' | 'NPC' | 'SELL';

interface ShopMarketPanelProps {
  activeTab: ShopTab;
  coins: number;
  potions: number;
  dragonPotions: number;
  sacredPotions: number;
  godEssence: number;
  chronoCrystals: number;
  cosmicHearts: number;
  enhanceStones?: number;
  advEnhanceStones?: number;
  cropPriceMultiplier: number;
  farmIncomeMultiplier?: number;
  growthTimeMultiplier?: number;
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  fruitCount: number;
  animalProducts: Record<AnimalProductId, number>;
  materials: Record<MaterialId, number>;
  canRescueSeed: boolean;
  onTabChange: (tab: ShopTab) => void;
  onBuySeed: (cropId: CropId, qty: number) => void;
  onBuyPotion: (qty: number, totalCost: number) => void;
  onBuyDragonPotion: (qty: number) => void;
  onBuySacredPotion: (qty: number) => void;
  onBuyAscensionMaterial: (matId: AscensionMaterialId, qty: number) => void;
  onBuyEnhanceStone?: (isAdvanced: boolean, qty: number) => void;
  onBuyMaterial: (matId: MaterialId, qty: number) => void;
  onSellCrop: (cropId: CropId, qty: number) => void;
  onSellFruit: (qty: number) => void;
  onSellAnimalProduct: (prodId: AnimalProductId, qty: number) => void;
  onSellAll: () => void;
  onClaimRescueSeed: () => void;
}

export const ShopMarketPanel: React.FC<ShopMarketPanelProps> = ({
  activeTab,
  coins,
  potions,
  dragonPotions,
  sacredPotions,
  godEssence,
  chronoCrystals,
  cosmicHearts,
  enhanceStones = 0,
  advEnhanceStones = 0,
  cropPriceMultiplier,
  farmIncomeMultiplier = 1,
  growthTimeMultiplier = 1,
  seeds,
  harvested,
  fruitCount,
  animalProducts,
  materials,
  canRescueSeed,
  onTabChange,
  onBuySeed,
  onBuyPotion,
  onBuyDragonPotion,
  onBuySacredPotion,
  onBuyAscensionMaterial,
  onBuyEnhanceStone,
  onBuyMaterial,
  onSellCrop,
  onSellFruit,
  onSellAnimalProduct,
  onSellAll,
  onClaimRescueSeed,
}) => {
  const ascensionOwnedMap: Record<AscensionMaterialId, number> = {
    godEssence,
    chronoCrystal: chronoCrystals,
    cosmicHeart: cosmicHearts,
  };

  const unitFruitPrice = Math.max(
    FRUIT_SELL_PRICE,
    Math.round(FRUIT_SELL_PRICE * farmIncomeMultiplier)
  );

  const totalAnimalProductCount = ANIMAL_PRODUCT_ORDER.reduce(
    (sum, id) => sum + animalProducts[id],
    0
  );
  const totalAnimalProductValue = ANIMAL_PRODUCT_ORDER.reduce((sum, id) => {
    const unitPrice = Math.max(
      ANIMAL_PRODUCTS[id].sellPrice,
      Math.round(ANIMAL_PRODUCTS[id].sellPrice * farmIncomeMultiplier)
    );
    return sum + animalProducts[id] * unitPrice;
  }, 0);

  const totalHarvestCount =
    CROP_ORDER.reduce((sum, id) => sum + harvested[id], 0) +
    fruitCount +
    totalAnimalProductCount;
  const totalHarvestValue =
    CROP_ORDER.reduce(
      (sum, id) =>
        sum +
        harvested[id] * getCropSellPriceWithBonus(CROPS[id].sellPrice, cropPriceMultiplier),
      0
    ) +
    fruitCount * unitFruitPrice +
    totalAnimalProductValue;

  return (
    <aside
      aria-label="ร้านค้าเมล็ดพันธุ์ NPC ช่างไม้ และตลาดขายผลผลิต"
      className="flex flex-col rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] shadow-sm overflow-hidden"
    >
      {/* Cute Wooden Market Header */}
      <div className="border-b border-[#EADBC8] bg-[#FAF4EA] px-4 sm:px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 border border-amber-200">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-[#3B2818]">
              ร้านค้า & NPC ช่างไม้
            </h2>
            <p className="text-xs text-[#7A5E42]">
              ซื้อเมล็ด น้ำยา วัสดุก่อสร้าง และขายผลผลิต
            </p>
          </div>
        </div>

        {/* 3 Segmented Control Tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-[#EFE3D2] p-1">
          <button
            type="button"
            onClick={() => onTabChange('BUY')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'BUY'
                ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                : 'text-[#6F553C] hover:text-[#3B2818]'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span>เมล็ด</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('NPC')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'NPC'
                ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                : 'text-[#6F553C] hover:text-[#3B2818]'
            }`}
          >
            <Hammer className="h-3.5 w-3.5 shrink-0" />
            <span>NPC วัสดุ</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('SELL')}
            className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'SELL'
                ? 'bg-[#FFFDF7] text-[#3B2818] shadow-xs'
                : 'text-[#6F553C] hover:text-[#3B2818]'
            }`}
          >
            <Coins className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">
              ขาย{totalHarvestCount > 0 ? ` (${totalHarvestCount})` : ''}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 px-4 sm:px-5 py-2">
        {activeTab === 'BUY' && (
          <div className="divide-y divide-[#EFE3D2]">
            {canRescueSeed && (
              <div className="py-4">
                <p className="text-xs font-medium text-[#5C4028]">
                  เหรียญและเมล็ดพันธุ์หมดแล้ว รับเมล็ดแครอทเริ่มต้นฟรีเพื่อปลูกต่อได้เลย
                </p>
                <button
                  type="button"
                  onClick={onClaimRescueSeed}
                  className="mt-2.5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer"
                >
                  รับเมล็ดแครอทฟรี +1
                </button>
              </div>
            )}

            {CROP_ORDER.map((cropId) => {
              const crop = CROPS[cropId];
              const owned = seeds[cropId];
              const unitSellPrice = getCropSellPriceWithBonus(
                crop.sellPrice,
                cropPriceMultiplier
              );
              const profit = unitSellPrice - crop.seedPrice;
              const effectiveGrowthSec = Math.max(
                1,
                Math.round(crop.growthSeconds * growthTimeMultiplier)
              );
              const canBuy1 = coins >= crop.seedPrice;
              const canBuy5 = coins >= crop.seedPrice * 5;

              return (
                <div key={cropId} className="py-3.5 first:pt-3">
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: crop.softBgHex,
                        borderColor: crop.borderHex,
                      }}
                    >
                      <CropIcon cropId={cropId} size={32} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#3B2818]">
                          {crop.seedNameTh}
                        </h3>
                        <span className="tabular-nums text-xs font-medium text-[#7A5E42] whitespace-nowrap">
                          มี {owned}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#7A5E42] tabular-nums">
                        <span>
                          โต {effectiveGrowthSec} วิ
                          {growthTimeMultiplier < 1 && (
                            <span className="ml-1 text-[10px] font-bold text-sky-700">
                              (บ่อน้ำพุ)
                            </span>
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          ขาย {unitSellPrice} บาท
                          {cropPriceMultiplier > 1 && (
                            <span className="ml-1 text-[10px] font-bold text-purple-700">
                              (×{cropPriceMultiplier})
                            </span>
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-emerald-700">กำไร +{profit}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canBuy1}
                      onClick={() => onBuySeed(cropId, 1)}
                      className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        canBuy1
                          ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ซื้อ 1 · {crop.seedPrice} บาท
                    </button>

                    <button
                      type="button"
                      disabled={!canBuy5}
                      onClick={() => onBuySeed(cropId, 5)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        canBuy5
                          ? 'border-[#D8C3A5] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer'
                          : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ×5 ({crop.seedPrice * 5})
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Breeding Potion Item */}
            <div className="py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-purple-200 bg-purple-50 text-purple-700">
                  <FlaskConical className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#3B2818]">
                      น้ำยาผสมพันธุ์สัตว์
                    </h3>
                    <span className="tabular-nums text-xs font-medium text-purple-800 whitespace-nowrap">
                      มี {potions} ขวด
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6F553C]">
                    ใช้ผสมพ่อแม่พันธุ์เพื่อสุ่มลูกสัตว์ไปตีบอส
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={coins < BREEDING_POTION_PRICE}
                  onClick={() => onBuyPotion(1, BREEDING_POTION_PRICE)}
                  className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    coins >= BREEDING_POTION_PRICE
                      ? 'bg-purple-600 text-white hover:bg-purple-700 cursor-pointer'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  ซื้อ 1 ขวด · {BREEDING_POTION_PRICE} บาท
                </button>

                <button
                  type="button"
                  disabled={coins < BREEDING_POTION_PACK3_PRICE}
                  onClick={() => onBuyPotion(3, BREEDING_POTION_PACK3_PRICE)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                    coins >= BREEDING_POTION_PACK3_PRICE
                      ? 'border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100 cursor-pointer'
                      : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  ×3 ({BREEDING_POTION_PACK3_PRICE})
                </button>
              </div>
            </div>

            {/* Dragon Potion Item (500฿) */}
            <div className="py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-700">
                  <Flame className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#3B2818]">
                      น้ำยามังกร
                    </h3>
                    <span className="tabular-nums text-xs font-medium text-amber-800 whitespace-nowrap">
                      มี {dragonPotions} ขวด
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6F553C]">
                    ผสม Rare Lv.5+ 2 ตัว ลุ้นสัตว์ระดับ <strong className="text-amber-700">Legendary</strong> (25%)
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={coins < DRAGON_POTION_PRICE}
                  onClick={() => onBuyDragonPotion(1)}
                  className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    coins >= DRAGON_POTION_PRICE
                      ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  ซื้อ 1 ขวด · {DRAGON_POTION_PRICE.toLocaleString('th-TH')} บาท
                </button>
              </div>
            </div>

            {/* Sacred Potion Item (2000฿) */}
            <div className="py-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-300 bg-gradient-to-br from-rose-50 to-amber-50 text-rose-700">
                  <Crown className="h-6 w-6" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-[#3B2818]">
                      น้ำยาศักดิ์สิทธิ์
                    </h3>
                    <span className="tabular-nums text-xs font-medium text-rose-800 whitespace-nowrap">
                      มี {sacredPotions} ขวด
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6F553C]">
                    ผสม Legendary Lv.10+ 2 ตัว ลุ้นสัตว์ระดับ <strong className="text-rose-700">God</strong> (10%)
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={coins < SACRED_POTION_PRICE}
                  onClick={() => onBuySacredPotion(1)}
                  className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    coins >= SACRED_POTION_PRICE
                      ? 'bg-gradient-to-r from-rose-600 to-amber-500 text-white hover:from-rose-700 hover:to-amber-600 cursor-pointer'
                      : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                  }`}
                >
                  ซื้อ 1 ขวด · {SACRED_POTION_PRICE.toLocaleString('th-TH')} บาท
                </button>
              </div>
            </div>

            {/* Secret Shop: Cosmic Ascension Materials */}
            <div className="py-4 space-y-3">
              <div className="rounded-2xl border border-purple-300 bg-gradient-to-r from-amber-50 via-purple-50 to-rose-50 px-3.5 py-2.5">
                <p className="font-display text-xs font-bold text-purple-950 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-fuchsia-600 shrink-0" />
                  <span>ร้านค้าลับ (Secret Shop) — วัตถุดิบวิวัฒนาการระดับเทพ</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C4028]">
                  ใช้หลอมรวมสัตว์เทพ Lv.10+ เพื่อก้าวข้ามขีดจำกัดสู่ระดับ <strong className="text-amber-700">godS</strong> · <strong className="text-purple-700">godSS</strong> · <strong className="text-fuchsia-700">godSSS</strong> (การันตีเมื่อครบ 15 ครั้ง!)
                </p>
              </div>

              <div className="space-y-3">
                {ASCENSION_MATERIAL_ORDER.map((matId) => {
                  const def = ASCENSION_MATERIALS[matId];
                  const owned = ascensionOwnedMap[matId] ?? 0;
                  const canAfford = coins >= def.price;

                  const iconBg =
                    matId === 'godEssence'
                      ? 'border-yellow-300 bg-amber-50'
                      : matId === 'chronoCrystal'
                      ? 'border-purple-300 bg-purple-50'
                      : 'border-fuchsia-300 bg-gradient-to-br from-rose-50 via-amber-50 to-cyan-50';

                  const btnClass = !canAfford
                    ? 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    : matId === 'godEssence'
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950 hover:from-amber-400 hover:to-yellow-300 cursor-pointer shadow-xs'
                    : matId === 'chronoCrystal'
                    ? 'bg-gradient-to-r from-purple-700 to-violet-600 text-white hover:from-purple-600 hover:to-violet-500 cursor-pointer shadow-xs'
                    : 'bg-gradient-to-r from-rose-600 via-amber-500 to-purple-600 text-white hover:opacity-95 cursor-pointer shadow-xs';

                  return (
                    <div
                      key={matId}
                      className="rounded-2xl border border-[#E6D6C0] bg-[#FAF4EA]/70 p-3"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconBg}`}
                        >
                          <AscensionMaterialIcon id={matId} size={30} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <h3 className="font-display text-sm font-bold text-[#3B2818]">
                              {def.nameTh}
                            </h3>
                            <span className="tabular-nums text-xs font-bold text-purple-900 whitespace-nowrap">
                              มี {owned} ชิ้น
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5C4028]">{def.descriptionTh}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyAscensionMaterial(matId, 1)}
                        className={`mt-2.5 w-full min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition-all tabular-nums ${btnClass}`}
                      >
                        ซื้อ {def.nameTh} ×1 · {def.price.toLocaleString('th-TH')} บาท
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Blacksmith Enhancement Stones */}
            {onBuyEnhanceStone && (
              <div className="py-4 space-y-3">
                <div className="rounded-2xl border border-orange-300 bg-gradient-to-r from-orange-50 via-amber-50 to-rose-50 px-3.5 py-2.5">
                  <p className="font-display text-xs font-bold text-orange-950 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-orange-600 shrink-0" />
                    <span>วัตถุดิบโรงตีเหล็ก — หินตีบวกอาวุธ & ชุดเกราะ (+1 ถึง +999)</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#5C4028]">
                    ใช้อัปเกรดอุปกรณ์ในหน้า “โรงตีเหล็ก (Blacksmith)” เพื่อสู้ดันเจียนระดับอเวจี
                  </p>
                </div>

                {/* Enhancement Stone */}
                <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-sky-300 bg-sky-50">
                      <EnhanceStoneIcon kind="enhance" size={30} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#3B2818]">
                          หินตีบวก (Enhancement Stone)
                        </h3>
                        <span className="tabular-nums text-xs font-bold text-sky-900 whitespace-nowrap">
                          มี {enhanceStones.toLocaleString('th-TH')} ชิ้น
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5C4028]">
                        ใช้ตีบวกอาวุธและชุดเกราะทุกขั้น (+1 ถึง +999) เพิ่ม ATK/HP +25% ต่อขั้น
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={coins < ENHANCE_STONE_PRICE}
                      onClick={() => onBuyEnhanceStone(false, 1)}
                      className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition-colors tabular-nums ${
                        coins >= ENHANCE_STONE_PRICE
                          ? 'bg-sky-600 text-white hover:bg-sky-700 cursor-pointer'
                          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ซื้อ ×1 · {ENHANCE_STONE_PRICE.toLocaleString('th-TH')} บาท
                    </button>
                    <button
                      type="button"
                      disabled={coins < ENHANCE_STONE_PRICE * 5}
                      onClick={() => onBuyEnhanceStone(false, 5)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        coins >= ENHANCE_STONE_PRICE * 5
                          ? 'border-sky-300 bg-sky-100 text-sky-950 hover:bg-sky-200 cursor-pointer'
                          : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ×5 ({(ENHANCE_STONE_PRICE * 5).toLocaleString('th-TH')})
                    </button>
                  </div>
                </div>

                {/* Advanced Enhancement Stone */}
                <div className="rounded-2xl border border-fuchsia-300 bg-fuchsia-50/50 p-3">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-fuchsia-300 bg-fuchsia-50">
                      <EnhanceStoneIcon kind="adv_enhance" size={30} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[#3B2818]">
                          หินตีบวกขั้นสูง (Adv. Enhancement Stone)
                        </h3>
                        <span className="tabular-nums text-xs font-bold text-fuchsia-900 whitespace-nowrap">
                          มี {advEnhanceStones.toLocaleString('th-TH')} ชิ้น
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5C4028]">
                        ใช้ตีบวกอุปกรณ์ระดับสูงตั้งแต่ +15 ขึ้นไป (ดรอปจากบอสระดับกลาง–อเวจี)
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={coins < ADV_ENHANCE_STONE_PRICE}
                      onClick={() => onBuyEnhanceStone(true, 1)}
                      className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition-colors tabular-nums ${
                        coins >= ADV_ENHANCE_STONE_PRICE
                          ? 'bg-gradient-to-r from-fuchsia-700 to-rose-600 text-white hover:opacity-95 cursor-pointer'
                          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ซื้อ ×1 · {ADV_ENHANCE_STONE_PRICE.toLocaleString('th-TH')} บาท
                    </button>
                    <button
                      type="button"
                      disabled={coins < ADV_ENHANCE_STONE_PRICE * 5}
                      onClick={() => onBuyEnhanceStone(true, 5)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        coins >= ADV_ENHANCE_STONE_PRICE * 5
                          ? 'border-fuchsia-300 bg-fuchsia-100 text-fuchsia-950 hover:bg-fuchsia-200 cursor-pointer'
                          : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ×5 ({(ADV_ENHANCE_STONE_PRICE * 5).toLocaleString('th-TH')})
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'NPC' && (
          <div className="divide-y divide-[#EFE3D2]">
            <div className="py-3 text-xs text-[#6F553C]">
              <strong className="font-semibold text-[#3B2818]">ร้านลุงไม้ (NPC ช่างไม้):</strong>{' '}
              จำหน่ายไอเทมสำหรับขยายพื้นที่ฟาร์มแบบไม่จำกัดและอัปเกรดบ้านฟาร์ม
            </div>

            {MATERIAL_ORDER.map((matId) => {
              const mat = MATERIALS[matId];
              const owned = materials[matId];
              const canBuy1 = coins >= mat.price;
              const canBuy3 = coins >= mat.price * 3;

              return (
                <div key={matId} className="py-3.5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA]">
                      <MaterialIcon id={matId} size={30} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-display text-sm font-semibold text-[#3B2818]">
                          {mat.nameTh}
                        </h3>
                        <span className="tabular-nums text-xs font-medium text-[#7A5E42]">
                          มี {owned} ชิ้น
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6F553C]">{mat.descriptionTh}</p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canBuy1}
                      onClick={() => onBuyMaterial(matId, 1)}
                      className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                        canBuy1
                          ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ซื้อ 1 · {mat.price} บาท
                    </button>

                    <button
                      type="button"
                      disabled={!canBuy3}
                      onClick={() => onBuyMaterial(matId, 3)}
                      className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        canBuy3
                          ? 'border-[#D8C3A5] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer'
                          : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ×3 ({mat.price * 3})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'SELL' && (
          <div className="flex h-full flex-col justify-between py-3">
            {totalHarvestCount === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FAF4EA] text-[#9E7E5E]">
                  <Coins className="h-7 w-7" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-[#3B2818]">
                  ยังไม่มีผลผลิตในตะกร้า
                </p>
                <p className="mt-1 max-w-[24ch] text-xs leading-relaxed text-[#7A5E42]">
                  เก็บเกี่ยวผักหรือผลไม้จากต้นไม้ผลในฟาร์มมาขายที่นี่ได้เลย
                </p>
                <button
                  type="button"
                  onClick={() => onTabChange('BUY')}
                  className="mt-4 rounded-xl border border-[#D8C3A5] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer"
                >
                  ไปดูเมล็ดพันธุ์
                </button>
              </div>
            ) : (
              <>
                {cropPriceMultiplier > 1 && (
                  <div className="mb-2 rounded-xl border border-purple-300 bg-gradient-to-r from-amber-50 via-purple-50 to-rose-50 px-3 py-2 text-xs font-semibold text-purple-950 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-fuchsia-600" />
                      <span>โบนัสฟาร์ม &amp; สัตว์เทพ: ราคาขายผัก</span>
                    </span>
                    <span className="rounded-lg bg-purple-700 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      ×{cropPriceMultiplier}
                    </span>
                  </div>
                )}
                <div className="divide-y divide-[#EFE3D2]">
                  {CROP_ORDER.map((cropId) => {
                    const count = harvested[cropId];
                    if (count <= 0) return null;
                    const crop = CROPS[cropId];
                    const unitSellPrice = getCropSellPriceWithBonus(
                      crop.sellPrice,
                      cropPriceMultiplier
                    );
                    const subtotal = count * unitSellPrice;

                    return (
                      <div
                        key={cropId}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                            style={{
                              backgroundColor: crop.softBgHex,
                              borderColor: crop.borderHex,
                            }}
                          >
                            <CropIcon cropId={cropId} size={30} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold text-[#3B2818] truncate">
                              {crop.nameTh} × {count}
                            </p>
                            <p className="text-xs text-[#7A5E42] tabular-nums">
                              ชิ้นละ {unitSellPrice.toLocaleString('th-TH')} บาท · รวม{' '}
                              {subtotal.toLocaleString('th-TH')} บาท
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSellCrop(cropId, 1)}
                            className="min-h-[38px] rounded-xl border border-[#D8C3A5] bg-[#FAF4EA] px-2.5 py-1.5 text-xs font-semibold text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
                          >
                            ขาย 1
                          </button>
                          {count > 1 && (
                            <button
                              type="button"
                              onClick={() => onSellCrop(cropId, count)}
                              className="min-h-[38px] rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap tabular-nums"
                            >
                              ขาย ({subtotal.toLocaleString('th-TH')})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Harvested Fruits from Fruit Trees */}
                  {fruitCount > 0 && (
                    <div className="flex items-center justify-between gap-3 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50">
                          <FruitIcon size={30} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-[#3B2818] truncate">
                            ผลไม้สด × {fruitCount}
                          </p>
                          <p className="text-xs text-[#7A5E42] tabular-nums">
                            ผลละ {unitFruitPrice.toLocaleString('th-TH')} บาท · รวม{' '}
                            {(fruitCount * unitFruitPrice).toLocaleString('th-TH')} บาท
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSellFruit(1)}
                          className="min-h-[38px] rounded-xl border border-[#D8C3A5] bg-[#FAF4EA] px-2.5 py-1.5 text-xs font-semibold text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
                        >
                          ขาย 1
                        </button>
                        {fruitCount > 1 && (
                          <button
                            type="button"
                            onClick={() => onSellFruit(fruitCount)}
                            className="min-h-[38px] rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap tabular-nums"
                          >
                            ขาย ({(fruitCount * unitFruitPrice).toLocaleString('th-TH')})
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Harvested Animal Products */}
                  {ANIMAL_PRODUCT_ORDER.map((prodId) => {
                    const count = animalProducts[prodId];
                    if (count <= 0) return null;
                    const prod = ANIMAL_PRODUCTS[prodId];
                    const unitPrice = Math.max(
                      prod.sellPrice,
                      Math.round(prod.sellPrice * farmIncomeMultiplier)
                    );
                    const subtotal = count * unitPrice;

                    return (
                      <div
                        key={prodId}
                        className="flex items-center justify-between gap-3 py-3.5"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-200 bg-amber-50">
                            <AnimalProductIcon id={prodId} size={28} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-display text-sm font-semibold text-[#3B2818] truncate">
                              {prod.nameTh} × {count}
                            </p>
                            <p className="text-xs text-[#7A5E42] tabular-nums">
                              ชิ้นละ {unitPrice.toLocaleString('th-TH')} บาท · รวม{' '}
                              {subtotal.toLocaleString('th-TH')} บาท
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onSellAnimalProduct(prodId, 1)}
                            className="min-h-[38px] rounded-xl border border-[#D8C3A5] bg-[#FAF4EA] px-2.5 py-1.5 text-xs font-semibold text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
                          >
                            ขาย 1
                          </button>
                          {count > 1 && (
                            <button
                              type="button"
                              onClick={() => onSellAnimalProduct(prodId, count)}
                              className="min-h-[38px] rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap tabular-nums"
                            >
                              ขาย ({subtotal.toLocaleString('th-TH')})
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 border-t border-[#EADBC8] pt-4">
                  <div className="mb-3 flex items-center justify-between text-xs text-[#6F553C]">
                    <span>มูลค่ารวมทั้งหมด</span>
                    <span className="font-display text-base font-bold text-amber-700 tabular-nums">
                      +{totalHarvestValue.toLocaleString('th-TH')} บาท
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onSellAll}
                    className="w-full min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 active:bg-emerald-800 cursor-pointer tabular-nums"
                  >
                    ขายผลผลิตทั้งหมด (+{totalHarvestValue.toLocaleString('th-TH')} บาท)
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
