import React from 'react';
import { Anvil, Coins, Hammer, Package, PawPrint, Sparkles, Sprout, Trees } from 'lucide-react';
import {
  ANIMAL_PRODUCTS,
  ANIMAL_PRODUCT_ORDER,
  ASCENSION_MATERIALS,
  ASCENSION_MATERIAL_ORDER,
  AnimalProductId,
  AscensionMaterialId,
  CROPS,
  CROP_ORDER,
  CropId,
  FRUIT_SELL_PRICE,
  MATERIALS,
  MATERIAL_ORDER,
  MaterialId,
  getCropSellPriceWithBonus,
} from '../types/game';
import { CropIcon, SeedPacketIcon } from './CropArtwork';
import {
  AnimalProductIcon,
  AscensionMaterialIcon,
  EnhanceStoneIcon,
  FruitIcon,
  MaterialIcon,
} from './WorldArtwork';

interface InventoryModalProps {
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
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  fruitCount: number;
  animalProducts: Record<AnimalProductId, number>;
  materials: Record<MaterialId, number>;
  onSellCrop: (cropId: CropId, qty: number) => void;
  onSellFruit: (qty: number) => void;
  onSellAnimalProduct: (prodId: AnimalProductId, qty: number) => void;
  onSellAll: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  godEssence,
  chronoCrystals,
  cosmicHearts,
  enhanceStones = 0,
  advEnhanceStones = 0,
  cropPriceMultiplier,
  farmIncomeMultiplier = 1,
  seeds,
  harvested,
  fruitCount,
  animalProducts,
  materials,
  onSellCrop,
  onSellFruit,
  onSellAnimalProduct,
  onSellAll,
}) => {
  const ascensionOwnedMap: Record<AscensionMaterialId, number> = {
    godEssence,
    chronoCrystal: chronoCrystals,
    cosmicHeart: cosmicHearts,
  };

  const totalVegetableCount = CROP_ORDER.reduce(
    (sum, id) => sum + Math.max(0, Number(harvested[id] ?? 0)),
    0
  );
  const totalVegetableValue = CROP_ORDER.reduce(
    (sum, id) =>
      sum +
      Math.max(0, Number(harvested[id] ?? 0)) *
        getCropSellPriceWithBonus(CROPS[id].sellPrice, cropPriceMultiplier),
    0
  );

  const safeFruitCount = Math.max(0, Number(fruitCount ?? 0));
  const unitFruitPrice = Math.max(
    FRUIT_SELL_PRICE,
    Math.round(FRUIT_SELL_PRICE * farmIncomeMultiplier)
  );
  const totalFruitValue = safeFruitCount * unitFruitPrice;

  const totalAnimalProductCount = ANIMAL_PRODUCT_ORDER.reduce(
    (sum, id) => sum + Math.max(0, Number(animalProducts[id] ?? 0)),
    0
  );
  const totalAnimalProductValue = ANIMAL_PRODUCT_ORDER.reduce((sum, id) => {
    const unitPrice = Math.max(
      ANIMAL_PRODUCTS[id].sellPrice,
      Math.round(ANIMAL_PRODUCTS[id].sellPrice * farmIncomeMultiplier)
    );
    return sum + Math.max(0, Number(animalProducts[id] ?? 0)) * unitPrice;
  }, 0);

  const totalProduceCount =
    totalVegetableCount + safeFruitCount + totalAnimalProductCount;
  const totalProduceValue =
    totalVegetableValue + totalFruitValue + totalAnimalProductValue;

  return (
    <div className="space-y-5">
      {/* Top Inventory Summary + Sell All Harvested Produce CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700">
            <Package className="h-6 w-6" />
          </div>
          <div>
            <p className="font-display text-sm sm:text-base font-bold text-[#3B2818]">
              คลังผลผลิตที่เก็บเกี่ยวได้ ({totalProduceCount.toLocaleString('th-TH')} ชิ้น)
            </p>
            <p className="text-xs text-[#7A5E42] tabular-nums">
              ผักสด {totalVegetableCount} · ผลไม้ {safeFruitCount} · ผลผลิตสัตว์{' '}
              {totalAnimalProductCount} · มูลค่าขายรวม{' '}
              <strong className="text-amber-800">
                +{totalProduceValue.toLocaleString('th-TH')} บาท
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={totalProduceValue <= 0}
          onClick={onSellAll}
          className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors tabular-nums whitespace-nowrap ${
            totalProduceValue > 0
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-xs cursor-pointer'
              : 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
          }`}
        >
          <Coins className="h-4 w-4 shrink-0" />
          <span>
            ขายผลผลิตทั้งหมด (+{totalProduceValue.toLocaleString('th-TH')} บาท)
          </span>
        </button>
      </div>

      {/* Category 1: Harvested Vegetables (Separated clearly per crop type) */}
      <section className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EADBC8] bg-[#FAF4EA] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Sprout className="h-4 w-4 text-emerald-700" />
            <h3 className="font-display text-sm font-bold text-[#3B2818]">
              ผลผลิตที่เก็บเกี่ยวได้ — ผักสดแต่ละชนิด
            </h3>
            {cropPriceMultiplier > 1 && (
              <span className="inline-flex items-center gap-1 rounded-lg bg-purple-700 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                <Sparkles className="h-3 w-3" />
                โบนัสฟาร์ม ×{cropPriceMultiplier}
              </span>
            )}
          </div>
          <span className="text-xs font-semibold text-[#7A5E42] tabular-nums">
            รวม {totalVegetableCount.toLocaleString('th-TH')} ชิ้น ({totalVegetableValue.toLocaleString('th-TH')} บาท)
          </span>
        </div>

        <div className="divide-y divide-[#EFE3D2]">
          {CROP_ORDER.map((cropId) => {
            const crop = CROPS[cropId];
            const count = Math.max(0, Number(harvested[cropId] ?? 0));
            const unitSellPrice = getCropSellPriceWithBonus(
              crop.sellPrice,
              cropPriceMultiplier
            );
            const subtotal = count * unitSellPrice;

            return (
              <div
                key={cropId}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      backgroundColor: crop.softBgHex,
                      borderColor: crop.borderHex,
                    }}
                  >
                    <CropIcon cropId={cropId} size={34} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-display text-sm font-bold text-[#3B2818]">
                        {crop.nameTh}
                      </p>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${
                          count > 0
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        มี {count.toLocaleString('th-TH')} ชิ้น
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#7A5E42] tabular-nums">
                      ราคาขายชิ้นละ {unitSellPrice.toLocaleString('th-TH')} บาท · มูลค่าในคลัง{' '}
                      <strong className="text-[#3B2818]">
                        {subtotal.toLocaleString('th-TH')} บาท
                      </strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={count <= 0}
                    onClick={() => onSellCrop(cropId, 1)}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                      count > 0
                        ? 'border-[#D8C3A5] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer'
                        : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    ขาย 1 ชิ้น (+{unitSellPrice.toLocaleString('th-TH')}฿)
                  </button>

                  <button
                    type="button"
                    disabled={count <= 0}
                    onClick={() => onSellCrop(cropId, count)}
                    className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap tabular-nums ${
                      count > 0
                        ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer shadow-2xs'
                        : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                    }`}
                  >
                    ขายทั้งหมด ({subtotal.toLocaleString('th-TH')}฿)
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category 2: Harvested Tree Fruits & Animal Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Fruits */}
        <section className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#EADBC8] bg-[#FAF4EA] px-4 py-3">
            <div className="flex items-center gap-2">
              <Trees className="h-4 w-4 text-orange-600" />
              <h3 className="font-display text-sm font-bold text-[#3B2818]">
                ผลผลิตจากต้นไม้ผล
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#7A5E42] tabular-nums">
              {safeFruitCount.toLocaleString('th-TH')} ลูก
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-orange-200 bg-orange-50">
                <FruitIcon size={32} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-bold text-[#3B2818]">ผลไม้สด</p>
                  <span
                    className={`rounded-lg px-2 py-0.5 text-xs font-bold tabular-nums ${
                      safeFruitCount > 0
                        ? 'bg-orange-100 text-orange-900'
                        : 'bg-stone-100 text-stone-500'
                    }`}
                  >
                    มี {safeFruitCount.toLocaleString('th-TH')} ลูก
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#7A5E42] tabular-nums">
                  ลูกละ {unitFruitPrice.toLocaleString('th-TH')} บาท · รวม{' '}
                  <strong className="text-[#3B2818]">
                    {totalFruitValue.toLocaleString('th-TH')} บาท
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={safeFruitCount <= 0}
                onClick={() => onSellFruit(1)}
                className={`min-h-[36px] rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap tabular-nums ${
                  safeFruitCount > 0
                    ? 'border-[#D8C3A5] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer'
                    : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                }`}
              >
                ขาย 1
              </button>
              <button
                type="button"
                disabled={safeFruitCount <= 0}
                onClick={() => onSellFruit(safeFruitCount)}
                className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-bold whitespace-nowrap tabular-nums ${
                  safeFruitCount > 0
                    ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                ขายทั้งหมด ({totalFruitValue.toLocaleString('th-TH')}฿)
              </button>
            </div>
          </div>
        </section>

        {/* Animal Products */}
        <section className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#EADBC8] bg-[#FAF4EA] px-4 py-3">
            <div className="flex items-center gap-2">
              <PawPrint className="h-4 w-4 text-rose-600" />
              <h3 className="font-display text-sm font-bold text-[#3B2818]">
                ผลผลิตจากสัตว์เลี้ยง
              </h3>
            </div>
            <span className="text-xs font-semibold text-[#7A5E42] tabular-nums">
              รวม {totalAnimalProductCount.toLocaleString('th-TH')} ชิ้น
            </span>
          </div>

          <div className="divide-y divide-[#EFE3D2]">
            {ANIMAL_PRODUCT_ORDER.map((prodId) => {
              const prod = ANIMAL_PRODUCTS[prodId];
              const count = Math.max(0, Number(animalProducts[prodId] ?? 0));
              const unitPrice = Math.max(
                prod.sellPrice,
                Math.round(prod.sellPrice * farmIncomeMultiplier)
              );
              const subtotal = count * unitPrice;

              return (
                <div
                  key={prodId}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-50">
                      <AnimalProductIcon id={prodId} size={24} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-bold text-[#3B2818] truncate">
                          {prod.nameTh}
                        </p>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                            count > 0
                              ? 'bg-amber-100 text-amber-950'
                              : 'bg-stone-100 text-stone-400'
                          }`}
                        >
                          ×{count}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#7A5E42] tabular-nums">
                        {unitPrice.toLocaleString('th-TH')}฿/ชิ้น
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onSellAnimalProduct(prodId, 1)}
                      className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                        count > 0
                          ? 'border-[#D8C3A5] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer'
                          : 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ขาย 1
                    </button>
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => onSellAnimalProduct(prodId, count)}
                      className={`min-h-[32px] rounded-lg px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                        count > 0
                          ? 'bg-amber-500 text-amber-950 hover:bg-amber-400 cursor-pointer'
                          : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      ขายทั้งหมด ({subtotal.toLocaleString('th-TH')}฿)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Category 3: Seeds & Construction Materials in Stock */}
      <section className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-[#EADBC8] bg-[#FAF4EA] px-4 py-3">
          <Hammer className="h-4 w-4 text-[#7A5E42]" />
          <h3 className="font-display text-sm font-bold text-[#3B2818]">
            เมล็ดพันธุ์ & วัสดุก่อสร้างในคลัง
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-4">
          {CROP_ORDER.map((cropId) => (
            <div
              key={`seed-${cropId}`}
              className="flex items-center gap-2.5 rounded-xl border border-[#EADBC8] bg-[#FAF4EA]/70 px-3 py-2"
            >
              <SeedPacketIcon cropId={cropId} size={24} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#3B2818] truncate">
                  {CROPS[cropId].seedNameTh}
                </p>
                <p className="text-xs font-bold text-amber-800 tabular-nums">
                  {Number(seeds[cropId] ?? 0).toLocaleString('th-TH')} ซอง
                </p>
              </div>
            </div>
          ))}

          {MATERIAL_ORDER.map((matId) => (
            <div
              key={`mat-${matId}`}
              className="flex items-center gap-2.5 rounded-xl border border-[#EADBC8] bg-[#FAF4EA]/70 px-3 py-2"
            >
              <MaterialIcon id={matId} size={24} />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#3B2818] truncate">
                  {MATERIALS[matId].nameTh}
                </p>
                <p className="text-xs font-bold text-[#5C4028] tabular-nums">
                  {Number(materials[matId] ?? 0).toLocaleString('th-TH')} ชิ้น
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category 4: Cosmic Ascension Materials */}
      <section className="rounded-2xl border border-purple-300 bg-[#FFFDF7] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-purple-200 bg-gradient-to-r from-amber-50 via-purple-50 to-rose-50 px-4 py-3">
          <Sparkles className="h-4 w-4 text-fuchsia-600" />
          <h3 className="font-display text-sm font-bold text-purple-950">
            วัตถุดิบวิวัฒนาการระดับเทพ (Ascension Materials)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-4">
          {ASCENSION_MATERIAL_ORDER.map((matId) => {
            const def = ASCENSION_MATERIALS[matId];
            const owned = Math.max(0, Number(ascensionOwnedMap[matId] ?? 0));
            return (
              <div
                key={`asc-${matId}`}
                className="flex items-center gap-2.5 rounded-xl border border-purple-200 bg-purple-50/50 px-3 py-2.5"
              >
                <AscensionMaterialIcon id={matId} size={28} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#3B2818] truncate">
                    {def.nameTh}
                  </p>
                  <p className="text-xs font-bold text-purple-800 tabular-nums">
                    {owned.toLocaleString('th-TH')} ชิ้น ({def.targetTier})
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Category 5: Blacksmith Enhancement Stones */}
      <section className="rounded-2xl border border-orange-300 bg-[#FFFDF7] overflow-hidden">
        <div className="flex items-center gap-2 border-b border-orange-200 bg-gradient-to-r from-orange-50 via-amber-50 to-rose-50 px-4 py-3">
          <Anvil className="h-4 w-4 text-orange-600" />
          <h3 className="font-display text-sm font-bold text-orange-950">
            หินตีบวกอุปกรณ์ (โรงตีเหล็ก Blacksmith)
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-4">
          <div className="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50/50 px-3 py-2.5">
            <EnhanceStoneIcon kind="enhance" size={28} />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#3B2818] truncate">
                หินตีบวก (Enhancement Stone)
              </p>
              <p className="text-xs font-bold text-sky-800 tabular-nums">
                {enhanceStones.toLocaleString('th-TH')} ชิ้น (ใช้ตีบวก +1 ถึง +999)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl border border-fuchsia-200 bg-fuchsia-50/50 px-3 py-2.5">
            <EnhanceStoneIcon kind="adv_enhance" size={28} />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#3B2818] truncate">
                หินตีบวกขั้นสูง (Adv. Enhancement Stone)
              </p>
              <p className="text-xs font-bold text-fuchsia-800 tabular-nums">
                {advEnhanceStones.toLocaleString('th-TH')} ชิ้น (ใช้ตีบวก +15 ขึ้นไป)
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
