import React from 'react';
import { ArrowUpCircle, Coins, Home, Sparkles, X } from 'lucide-react';
import {
  MATERIAL_ORDER,
  MATERIALS,
  MaterialId,
  getHouseIncomeBonusPct,
  getHouseMaxBuildings,
  getHouseMaxPens,
  getHouseUpgradeConfig,
  getHouseVisualTierInfo,
} from '../types/game';
import { FarmHouseSprite, MaterialIcon } from './WorldArtwork';

interface HouseUpgradeModalProps {
  houseLevel: number;
  currentPenCount: number;
  currentBuildingCount?: number;
  coins: number;
  materials: Record<MaterialId, number>;
  onUpgradeHouse: () => void;
  onGoToNpcShop: () => void;
  onClose: () => void;
}

export const HouseUpgradeModal: React.FC<HouseUpgradeModalProps> = ({
  houseLevel,
  currentPenCount,
  currentBuildingCount = 0,
  coins,
  materials,
  onUpgradeHouse,
  onGoToNpcShop,
  onClose,
}) => {
  const nextConfig = getHouseUpgradeConfig(houseLevel);
  const currentMaxPens = getHouseMaxPens(houseLevel);
  const currentMaxBuildings = getHouseMaxBuildings(houseLevel);
  const currentIncomePct = getHouseIncomeBonusPct(houseLevel);
  const currentVisual = getHouseVisualTierInfo(houseLevel);
  const nextVisual = getHouseVisualTierInfo(nextConfig.targetLevel);
  const isNextMilestone = nextConfig.targetLevel % 5 === 0;
  const nextMilestoneLvl =
    houseLevel < 5 ? 5 : Math.floor(houseLevel / 5) * 5 + 5;
  const levelsUntilMilestone = nextMilestoneLvl - houseLevel;

  const canAffordCoins = coins >= nextConfig.coinCost;
  const hasAllMaterials = MATERIAL_ORDER.every((id) => {
    const req = nextConfig.materialsCost[id] ?? 0;
    return materials[id] >= req;
  });
  const canUpgrade = canAffordCoins && hasAllMaterials;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="house-upgrade-title"
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE3D2] pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-100 text-amber-800">
              <Home className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="house-upgrade-title" className="font-display text-lg font-bold text-[#3B2818]">
                  บ้านฟาร์ม (Lv.{houseLevel})
                </h2>
                <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900 tabular-nums">
                  รายได้ฟาร์ม +{currentIncomePct}%
                </span>
              </div>
              <p className="text-xs text-[#7A5E42] tabular-nums">
                {currentVisual.tierNameTh} · คอกสัตว์ {currentPenCount}/{currentMaxPens} · สิ่งปลูกสร้าง {currentBuildingCount}/{currentMaxBuildings}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
            aria-label="ปิดหน้าต่างอัปเกรดบ้าน"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Infinite Upgrade Preview */}
        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-4">
            <div className="flex flex-col items-center text-center">
              <div className="h-24 w-24">
                <FarmHouseSprite level={houseLevel} />
              </div>
              <span className="mt-1 text-xs font-semibold text-[#5C4028] tabular-nums">
                ปัจจุบัน Lv.{houseLevel}
              </span>
              <span className="text-[11px] text-[#7A5E42] tabular-nums">
                รายได้ +{currentIncomePct}% · คอก {currentMaxPens} · สร้าง {currentMaxBuildings}
              </span>
            </div>

            <ArrowUpCircle className="h-6 w-6 text-emerald-600 shrink-0" />

            <div className="flex flex-col items-center text-center">
              <div className="h-24 w-24">
                <FarmHouseSprite level={nextConfig.targetLevel} />
              </div>
              <span className="mt-1 text-xs font-bold text-emerald-800 tabular-nums">
                ใหม่ Lv.{nextConfig.targetLevel}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                รายได้ +{nextConfig.nextIncomeBonusPct}% · คอก {nextConfig.maxPensUnlocked} · สร้าง {nextConfig.maxBuildingsUnlocked}
              </span>
            </div>
          </div>

          <div
            className={`rounded-2xl border px-4 py-3 ${
              isNextMilestone
                ? 'border-amber-400 bg-gradient-to-r from-amber-50 via-yellow-50 to-purple-50'
                : 'border-[#EFE3D2] bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#3B2818] flex items-center gap-1.5">
                {isNextMilestone && <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />}
                <span>{nextConfig.titleTh}</span>
              </h3>
              <span className="rounded-md bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-900 tabular-nums">
                {isNextMilestone
                  ? `ปลดล็อกวิวัฒนาการ: ${nextVisual.tierNameTh}`
                  : `อีก ${levelsUntilMilestone} Lv. เปลี่ยนสีหลังคา & ออร่า (Lv.${nextMilestoneLvl})`}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6F553C]">{nextConfig.descriptionTh}</p>
            <p className="mt-1 text-[11px] font-semibold text-emerald-800">
              • อัปเกรดได้ไม่จำกัดเลเวล (Lv.1 → Lv.10 → Lv.100+) · ทุกๆ 1 เลเวลเพิ่มรายได้ฟาร์ม +5% และทุกๆ 5 เลเวลเปลี่ยนรูปลักษณ์และออร่าบ้าน!
            </p>
          </div>

          {/* Required Money & NPC Materials */}
          <div className="rounded-2xl border border-[#EADBC8] bg-[#FAF4EA] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#3B2818]">สิ่งที่ต้องใช้ในการอัปเกรด:</p>

            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#5C4028]">
                <Coins className="h-4 w-4 text-amber-500" />
                เงินเหรียญ
              </span>
              <span className={canAffordCoins ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                {coins.toLocaleString('th-TH')} / {nextConfig.coinCost.toLocaleString('th-TH')} บาท
              </span>
            </div>

            {MATERIAL_ORDER.map((matId) => {
              const req = nextConfig.materialsCost[matId];
              if (!req) return null;
              const owned = materials[matId];
              const ok = owned >= req;
              return (
                <div key={matId} className="flex items-center justify-between text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1.5 text-[#5C4028]">
                    <MaterialIcon id={matId} size={18} />
                    {MATERIALS[matId].nameTh} (จาก NPC)
                  </span>
                  <span className={ok ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-700'}>
                    {owned.toLocaleString('th-TH')} / {req.toLocaleString('th-TH')} ชิ้น
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={!canUpgrade}
              onClick={onUpgradeHouse}
              className={`flex-1 min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors tabular-nums ${
                canUpgrade
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                  : 'bg-stone-100 text-stone-400 cursor-not-allowed'
              }`}
            >
              อัปเกรดบ้านเป็น Lv.{nextConfig.targetLevel} (+5% รายได้)
            </button>

            {!hasAllMaterials && (
              <button
                type="button"
                onClick={() => {
                  onGoToNpcShop();
                  onClose();
                }}
                className="min-h-[44px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
              >
                ไปซื้อวัสดุจาก NPC
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
