import React from 'react';
import { ArrowUpCircle, Check, Coins, Home, X } from 'lucide-react';
import {
  HOUSE_MAX_PENS,
  HOUSE_UPGRADES,
  MATERIAL_ORDER,
  MATERIALS,
  MaterialId,
} from '../types/game';
import { FarmHouseSprite, MaterialIcon } from './WorldArtwork';

interface HouseUpgradeModalProps {
  houseLevel: number;
  currentPenCount: number;
  coins: number;
  materials: Record<MaterialId, number>;
  onUpgradeHouse: () => void;
  onGoToNpcShop: () => void;
  onClose: () => void;
}

export const HouseUpgradeModal: React.FC<HouseUpgradeModalProps> = ({
  houseLevel,
  currentPenCount,
  coins,
  materials,
  onUpgradeHouse,
  onGoToNpcShop,
  onClose,
}) => {
  const nextConfig =
    houseLevel === 1 ? HOUSE_UPGRADES[2] : houseLevel === 2 ? HOUSE_UPGRADES[3] : null;

  const canAffordCoins = nextConfig ? coins >= nextConfig.coinCost : false;
  const hasAllMaterials = nextConfig
    ? MATERIAL_ORDER.every((id) => {
        const req = nextConfig.materialsCost[id] ?? 0;
        return materials[id] >= req;
      })
    : false;
  const canUpgrade = Boolean(nextConfig && canAffordCoins && hasAllMaterials);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="house-upgrade-title"
        className="w-full max-w-lg rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE3D2] pb-4">
          <div className="flex items-center gap-2.5">
            <Home className="h-5 w-5 text-amber-600" />
            <div>
              <h2 id="house-upgrade-title" className="font-display text-lg font-bold text-[#3B2818]">
                บ้านฟาร์ม (เลเวล {houseLevel})
              </h2>
              <p className="text-xs text-[#7A5E42] tabular-nums">
                คอกสัตว์เลี้ยงที่สร้างได้: {currentPenCount} / {HOUSE_MAX_PENS[houseLevel]} คอก
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA]"
            aria-label="ปิดหน้าต่างอัปเกรดบ้าน"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Visual Upgrade Comparison */}
        {nextConfig ? (
          <div className="mt-5 space-y-5">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-[#EFE3D2] bg-[#FAF4EA] p-4">
              <div className="flex flex-col items-center text-center">
                <div className="h-24 w-24">
                  <FarmHouseSprite level={houseLevel} />
                </div>
                <span className="mt-1 text-xs font-semibold text-[#5C4028]">
                  ปัจจุบัน Lv.{houseLevel}
                </span>
                <span className="text-[11px] text-[#7A5E42] tabular-nums">
                  คอกสัตว์สูงสุด {HOUSE_MAX_PENS[houseLevel]} คอก
                </span>
              </div>

              <ArrowUpCircle className="h-6 w-6 text-emerald-600 shrink-0" />

              <div className="flex flex-col items-center text-center">
                <div className="h-24 w-24">
                  <FarmHouseSprite level={nextConfig.targetLevel} />
                </div>
                <span className="mt-1 text-xs font-bold text-emerald-800">
                  ใหม่ Lv.{nextConfig.targetLevel}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                  คอกสัตว์สูงสุด {nextConfig.maxPensUnlocked} คอก
                </span>
              </div>
            </div>

            <div>
              <h3 className="font-display text-sm font-bold text-[#3B2818]">
                {nextConfig.titleTh}
              </h3>
              <p className="mt-0.5 text-xs text-[#6F553C]">{nextConfig.descriptionTh}</p>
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
                      {owned} / {req} ชิ้น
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
                className={`flex-1 min-h-[44px] rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                  canUpgrade
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                อัปเกรดเป็น Lv.{nextConfig.targetLevel}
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
                  ไปซื้อไอเทมจาก NPC
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5 text-center py-4">
            <div className="mx-auto h-28 w-28">
              <FarmHouseSprite level={3} />
            </div>
            <div className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-700">
              <Check className="h-4 w-4" />
              <span>บ้านฟาร์มอยู่ระดับสูงสุด (Lv.3) แล้ว!</span>
            </div>
            <p className="mt-1 text-xs text-[#6F553C]">
              คุณปลดล็อกสิทธิ์สร้างคอกสัตว์เลี้ยงได้สูงสุดถึง 6 คอกบนฟาร์มของคุณแล้ว
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
