import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Coins,
  Droplets,
  Expand,
  Gift,
  Hammer,
  Hand,
  Home,
  Lock,
  PawPrint,
  Sparkles,
  Sprout,
  Trees,
  UserCheck,
  X,
} from 'lucide-react';
import {
  ANIMAL_PRODUCTS,
  ANIMAL_SPECIES,
  ActiveTool,
  AnimalProductId,
  BUILDINGS,
  BUILDING_ORDER,
  BreederAnimal,
  BuildItemKind,
  CROPS,
  CROP_ORDER,
  CharacterConfig,
  CropId,
  EXPAND_COST_PEG,
  EXPAND_COST_PLANK,
  FRUIT_TREE_INTERVAL_SEC,
  FloatingPopup,
  HOUSE_MAX_PENS,
  MAP_GRID_SIZE,
  MapEntity,
  MaterialId,
  NpcCustomerOrder,
  OffspringAnimal,
  getUnlockedBounds,
  isTileUnlocked,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';
import { CharacterAvatar } from './CharacterArtwork';
import { CropIcon, CropStageVisual, SeedPacketIcon } from './CropArtwork';
import {
  AnimalPenSprite,
  AnimalProductIcon,
  FarmHouseSprite,
  FarmStallSprite,
  FruitIcon,
  FruitTreeSprite,
  MaterialIcon,
  NpcCustomerSprite,
} from './WorldArtwork';

interface GridFarmMapProps {
  character: CharacterConfig;
  unlockedSize: number;
  houseLevel: number;
  playerPos: { row: number; col: number };
  mapEntities: MapEntity[];
  pets: OffspringAnimal[];
  fatherBreeder: BreederAnimal | null;
  motherBreeder: BreederAnimal | null;
  nowMs: number;
  coins: number;
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  fruitCount: number;
  animalProducts: Record<AnimalProductId, number>;
  materials: Record<MaterialId, number>;
  npcCustomer: NpcCustomerOrder | null;
  nextNpcAtMs: number;
  lastNpcRewardNote: string | null;
  activeTool: ActiveTool;
  buildKind: BuildItemKind | null;
  quickPickerEntityId: string | null;
  popups: FloatingPopup[];
  onSelectTool: (tool: ActiveTool) => void;
  onSelectBuildKind: (kind: BuildItemKind | null) => void;
  onWalkToTile: (row: number, col: number) => void;
  onPlaceBuilding: (row: number, col: number, kind: BuildItemKind) => void;
  onExpandLand: () => void;
  onEntityClick: (entityId: string) => void;
  onQuickPlant: (entityId: string, cropId: CropId) => void;
  onCloseQuickPicker: () => void;
  onWaterAll: () => void;
  onHarvestAll: () => void;
  onOpenHouseModal: () => void;
  onOpenPetManager: (petId?: string) => void;
  onCollectPetProduct: (petId: string) => void;
  onSellToNpc: () => void;
  onDismissNpc: () => void;
  onGoToRanch: () => void;
}

const TILE_PX = 48;

interface RoamPoint {
  dx: number;
  dy: number;
  flip: boolean;
}

export const GridFarmMap: React.FC<GridFarmMapProps> = ({
  character,
  unlockedSize,
  houseLevel,
  playerPos,
  mapEntities,
  pets,
  fatherBreeder,
  motherBreeder,
  nowMs,
  coins,
  seeds,
  harvested,
  fruitCount,
  animalProducts,
  materials,
  npcCustomer,
  nextNpcAtMs,
  lastNpcRewardNote,
  activeTool,
  buildKind,
  quickPickerEntityId,
  popups,
  onSelectTool,
  onSelectBuildKind,
  onWalkToTile,
  onPlaceBuilding,
  onExpandLand,
  onEntityClick,
  onQuickPlant,
  onCloseQuickPicker,
  onWaterAll,
  onHarvestAll,
  onOpenHouseModal,
  onOpenPetManager,
  onCollectPetProduct,
  onSellToNpc,
  onDismissNpc,
  onGoToRanch,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [hoverTile, setHoverTile] = useState<{ row: number; col: number } | null>(null);
  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState<boolean>(false);
  const [roamPositions, setRoamPositions] = useState<Record<string, RoamPoint>>({});
  const [npcWalkPhase, setNpcWalkPhase] = useState<'ENTERING' | 'WAITING'>('ENTERING');
  const [isNpcOrderOpen, setIsNpcOrderOpen] = useState<boolean>(false);

  const bounds = useMemo(() => getUnlockedBounds(unlockedSize), [unlockedSize]);

  // Smooth walk-in transition when a new NPC customer arrives
  useEffect(() => {
    if (!npcCustomer) {
      setIsNpcOrderOpen(false);
      return;
    }
    setNpcWalkPhase('ENTERING');
    const timer = window.setTimeout(() => {
      setNpcWalkPhase('WAITING');
    }, 60);
    return () => window.clearTimeout(timer);
  }, [npcCustomer?.id]);

  // Center the scrollable 16x16 viewport on the unlocked 8x8 center on mount
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const worldPx = MAP_GRID_SIZE * TILE_PX;
    el.scrollLeft = Math.max(0, (worldPx - el.clientWidth) / 2);
    el.scrollTop = Math.max(0, (worldPx - el.clientHeight) / 2);
  }, []);

  // Keyboard WASD / Arrow movement within unlocked bounds
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dc = 1;
      else return;

      e.preventDefault();
      onWalkToTile(playerPos.row + dr, playerPos.col + dc);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playerPos.row, playerPos.col, onWalkToTile]);

  // Build lookup set of occupied tiles for fast validation
  const occupiedTileKeys = useMemo(() => {
    const set = new Set<string>();
    mapEntities.forEach((ent) => {
      for (let r = ent.row; r < ent.row + ent.size; r++) {
        for (let c = ent.col; c < ent.col + ent.size; c++) {
          set.add(`${r}-${c}`);
        }
      }
    });
    return set;
  }, [mapEntities]);

  const canPlaceAt = (row: number, col: number, kind: BuildItemKind): boolean => {
    const size = BUILDINGS[kind].size;
    for (let r = row; r < row + size; r++) {
      for (let c = col; c < col + size; c++) {
        if (r < 0 || r >= MAP_GRID_SIZE || c < 0 || c >= MAP_GRID_SIZE) return false;
        if (!isTileUnlocked(r, c, unlockedSize)) return false;
        if (occupiedTileKeys.has(`${r}-${c}`)) return false;
      }
    }
    return true;
  };

  const penEntities = useMemo(
    () => mapEntities.filter((e) => e.kind === 'pen'),
    [mapEntities]
  );
  const penCount = penEntities.length;
  const houseCount = mapEntities.filter((e) => e.kind === 'house').length;
  const maxPens = HOUSE_MAX_PENS[houseLevel] ?? 1;

  // Build list of animals roaming inside built animal pens
  const roamingAnimals = useMemo(() => {
    if (penEntities.length === 0) return [];
    const list: Array<{
      key: string;
      pet?: OffspringAnimal;
      breeder?: BreederAnimal;
      pen: MapEntity;
    }> = [];

    pets.forEach((pet, idx) => {
      list.push({
        key: pet.id,
        pet,
        pen: penEntities[idx % penEntities.length],
      });
    });

    if (fatherBreeder) {
      list.push({
        key: `breeder-${fatherBreeder.id}`,
        breeder: fatherBreeder,
        pen: penEntities[0],
      });
    }
    if (motherBreeder) {
      list.push({
        key: `breeder-${motherBreeder.id}`,
        breeder: motherBreeder,
        pen: penEntities[1 % penEntities.length],
      });
    }

    return list;
  }, [penEntities, pets, fatherBreeder, motherBreeder]);

  // Periodically randomize roaming positions within each pen's 2x2 radius
  const roamingKeysSignature = roamingAnimals.map((a) => a.key).join('|');
  useEffect(() => {
    if (roamingAnimals.length === 0) return;

    const pickRandomPoint = (prev?: RoamPoint): RoamPoint => {
      const dx = 6 + Math.round(Math.random() * 48); // inside 96px pen width for 38px sprite
      const dy = 14 + Math.round(Math.random() * 40);
      return {
        dx,
        dy,
        flip: prev ? dx < prev.dx : Math.random() < 0.5,
      };
    };

    setRoamPositions((prev) => {
      const next = { ...prev };
      roamingAnimals.forEach((item) => {
        if (!next[item.key]) {
          next[item.key] = pickRandomPoint();
        }
      });
      return next;
    });

    const interval = window.setInterval(() => {
      setRoamPositions((prev) => {
        const next: Record<string, RoamPoint> = {};
        roamingAnimals.forEach((item) => {
          const current = prev[item.key];
          // Move 1-2 pets per tick or stagger naturally
          if (!current || Math.random() < 0.65) {
            next[item.key] = pickRandomPoint(current);
          } else {
            next[item.key] = current;
          }
        });
        return next;
      });
    }, 1700);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roamingKeysSignature, penCount]);

  const needsWaterCount = mapEntities.filter(
    (e) => e.kind === 'plot' && e.plotStatus === 'NEEDS_WATER'
  ).length;

  const readyPetProductsCount =
    penCount > 0
      ? pets.filter((p) => p.productReadyAt != null && nowMs >= p.productReadyAt).length
      : 0;

  const readyHarvestCount =
    mapEntities.filter((e) => {
      if (e.kind === 'plot') {
        return (
          e.plotStatus === 'READY' ||
          (e.plotStatus === 'GROWING' &&
            e.readyAt !== null &&
            e.readyAt !== undefined &&
            nowMs >= e.readyAt)
        );
      }
      if (e.kind === 'tree') {
        return e.treeReadyAt !== null && e.treeReadyAt !== undefined && nowMs >= e.treeReadyAt;
      }
      return false;
    }).length + readyPetProductsCount;

  const canExpand =
    unlockedSize < MAP_GRID_SIZE &&
    materials.plank >= EXPAND_COST_PLANK &&
    materials.peg >= EXPAND_COST_PEG;

  const selectedSeedCropId: CropId | null = activeTool.startsWith('SEED_')
    ? (activeTool.replace('SEED_', '') as CropId)
    : null;

  const toggleBuildMenu = () => {
    const next = !isBuildMenuOpen;
    setIsBuildMenuOpen(next);
    if (!next) {
      onSelectBuildKind(null);
    } else if (!buildKind) {
      onSelectBuildKind('plot');
    }
  };

  const centerOnFarm = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const worldPx = MAP_GRID_SIZE * TILE_PX;
    el.scrollTo({
      left: Math.max(0, (worldPx - el.clientWidth) / 2),
      top: Math.max(0, (worldPx - el.clientHeight) / 2),
      behavior: 'smooth',
    });
  };

  const houseEntity = useMemo(
    () => mapEntities.find((e) => e.kind === 'house') ?? null,
    [mapEntities]
  );
  const stallTile = useMemo(
    () => ({
      row: houseEntity ? Math.min(MAP_GRID_SIZE - 1, houseEntity.row + houseEntity.size) : 6,
      col: houseEntity ? houseEntity.col : 4,
    }),
    [houseEntity]
  );
  const npcTargetTile = useMemo(
    () => ({
      row: stallTile.row,
      col: Math.min(MAP_GRID_SIZE - 1, stallTile.col + 1),
    }),
    [stallTile]
  );
  const npcStartCol = Math.min(MAP_GRID_SIZE - 1, bounds.maxCol);

  const npcOrderDetails = useMemo(() => {
    if (!npcCustomer) return null;
    let itemNameTh = '';
    let ownedCount = 0;

    if (npcCustomer.itemKind === 'crop' && npcCustomer.cropId) {
      itemNameTh = CROPS[npcCustomer.cropId].nameTh;
      ownedCount = harvested[npcCustomer.cropId] ?? 0;
    } else if (npcCustomer.itemKind === 'fruit') {
      itemNameTh = 'ผลไม้สด';
      ownedCount = fruitCount;
    } else if (npcCustomer.itemKind === 'animalProduct' && npcCustomer.productId) {
      itemNameTh = ANIMAL_PRODUCTS[npcCustomer.productId].nameTh;
      ownedCount = animalProducts[npcCustomer.productId] ?? 0;
    }

    return {
      itemNameTh,
      ownedCount,
      canSell: ownedCount >= npcCustomer.quantity,
      remainingWaitSec: Math.max(0, Math.ceil((npcCustomer.expiresAt - nowMs) / 1000)),
    };
  }, [npcCustomer, harvested, fruitCount, animalProducts, nowMs]);

  const nextNpcSec = Math.max(0, Math.ceil((nextNpcAtMs - nowMs) / 1000));

  const renderNpcItemIcon = (order: NpcCustomerOrder, size: number) => {
    if (order.itemKind === 'crop' && order.cropId) {
      return <CropIcon cropId={order.cropId} size={size} />;
    }
    if (order.itemKind === 'animalProduct' && order.productId) {
      return <AnimalProductIcon id={order.productId} size={size} />;
    }
    return <FruitIcon size={size} />;
  };

  return (
    <section
      aria-label="แผนที่ฟาร์ม 16x16 และโหมดก่อสร้าง"
      className="flex flex-col gap-3.5"
      onClick={onCloseQuickPicker}
    >
      {/* Top Map Control & Land Expansion Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Expand Land Button */}
          <button
            type="button"
            disabled={!canExpand}
            onClick={(e) => {
              e.stopPropagation();
              onExpandLand();
            }}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              unlockedSize >= MAP_GRID_SIZE
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                : canExpand
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                : 'bg-stone-100 text-stone-500 border border-stone-200 cursor-not-allowed'
            }`}
          >
            <Expand className="h-4 w-4" />
            <span>
              {unlockedSize >= MAP_GRID_SIZE
                ? 'ขยายพื้นที่ครบ 16×16 แล้ว'
                : `ขยายพื้นที่ (${unlockedSize}×${unlockedSize} → ${unlockedSize + 1}×${unlockedSize + 1})`}
            </span>
          </button>

          {unlockedSize < MAP_GRID_SIZE && (
            <div className="flex items-center gap-2 text-xs text-[#6F553C] tabular-nums">
              <span className="inline-flex items-center gap-1">
                <MaterialIcon id="plank" size={18} />
                <strong className={materials.plank >= EXPAND_COST_PLANK ? 'text-emerald-700' : 'text-rose-700'}>
                  {materials.plank}/{EXPAND_COST_PLANK}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MaterialIcon id="peg" size={18} />
                <strong className={materials.peg >= EXPAND_COST_PEG ? 'text-emerald-700' : 'text-rose-700'}>
                  {materials.peg}/{EXPAND_COST_PEG}
                </strong>
              </span>
            </div>
          )}
        </div>

        {/* Right Controls: Build Mode + Quick Helpers */}
        <div className="flex flex-wrap items-center gap-2">
          {needsWaterCount >= 2 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onWaterAll();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-900 hover:bg-sky-100 cursor-pointer whitespace-nowrap"
            >
              <Droplets className="h-3.5 w-3.5 text-sky-500" />
              <span>รดน้ำทั้งหมด ({needsWaterCount})</span>
            </button>
          )}

          {readyHarvestCount >= 2 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onHarvestAll();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap"
            >
              <Sprout className="h-3.5 w-3.5" />
              <span>เก็บทั้งหมด ({readyHarvestCount})</span>
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenPetManager();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap tabular-nums"
          >
            <PawPrint className="h-4 w-4 text-amber-700" />
            <span>
              สัตว์เลี้ยง ({pets.length}){readyPetProductsCount > 0 ? ` · เก็บ ${readyPetProductsCount}` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              centerOnFarm();
            }}
            className="min-h-[40px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
          >
            จัดกึ่งกลาง
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleBuildMenu();
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBuildMenuOpen
                ? 'bg-amber-500 text-amber-950 shadow-xs'
                : 'border border-[#8B5E3C] bg-[#5C3D24] text-white hover:bg-[#4A301C]'
            }`}
          >
            <Hammer className="h-4 w-4" />
            <span>{isBuildMenuOpen ? 'ปิดโหมดก่อสร้าง' : 'โหมดก่อสร้าง'}</span>
          </button>
        </div>
      </div>

      {/* NPC Customer Live Arrival & Trade Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] px-3.5 py-2.5 text-xs shadow-xs"
        onClick={(e) => e.stopPropagation()}
      >
        {npcCustomer && npcOrderDetails ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-[#3B2818]">
              <UserCheck className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="font-semibold">
                {npcCustomer.persona.nameTh} ({npcCustomer.persona.roleTh})
              </span>
              <span className="text-[#C9B397]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#5C4028] tabular-nums">
                ต้องการ {renderNpcItemIcon(npcCustomer, 18)}
                <strong className="text-[#3B2818]">
                  {npcOrderDetails.itemNameTh} ×{npcCustomer.quantity}
                </strong>
                <span>
                  (มี {npcOrderDetails.ownedCount}/{npcCustomer.quantity})
                </span>
              </span>
              <span className="text-[#C9B397]" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-amber-800 tabular-nums">
                <Coins className="h-3.5 w-3.5 text-amber-500" />
                +{npcCustomer.totalPrice} บาท + สุ่มไอเทมพิเศษ
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!npcOrderDetails.canSell}
                onClick={onSellToNpc}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  npcOrderDetails.canSell
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                {npcOrderDetails.canSell
                  ? `ขายให้ NPC (+${npcCustomer.totalPrice}฿)`
                  : 'ของยังไม่พอ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  centerOnFarm();
                  setIsNpcOrderOpen((prev) => !prev);
                }}
                className="min-h-[34px] rounded-lg border border-[#DFCBB0] bg-[#FAF4EA] px-2.5 py-1 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
              >
                ดูที่แผงขายของ
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 w-full">
            <div className="flex flex-wrap items-center gap-2 text-[#5C4028]">
              <UserCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="tabular-nums">
                ลูกค้า NPC (AI) คนถัดไปจะเดินมาที่หน้าบ้าน/แผงขายของในอีก{' '}
                <strong className="text-[#3B2818]">{nextNpcSec} วินาที</strong>
              </span>
              {lastNpcRewardNote && (
                <>
                  <span className="text-[#C9B397]" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <Gift className="h-3.5 w-3.5" />
                    {lastNpcRewardNote}
                  </span>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Helpful banner when player owns animals but hasn't built an Animal Pen yet */}
      {penCount === 0 && (pets.length > 0 || fatherBreeder || motherBreeder) && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-950"
          onClick={(e) => e.stopPropagation()}
        >
          <span>
            ยังไม่มีคอกสัตว์เลี้ยงบนฟาร์ม · สร้างคอกขนาด 2×2 ช่อง (150 บาท) เพื่อให้สัตว์ออกมาวิ่งเล่นและผลิตไข่/นม/ขนแกะ!
          </span>
          <button
            type="button"
            onClick={() => {
              setIsBuildMenuOpen(true);
              onSelectBuildKind('pen');
            }}
            className="min-h-[34px] rounded-lg bg-amber-500 px-3 py-1 font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
          >
            เลือกสร้างคอกสัตว์
          </button>
        </div>
      )}

      {/* Build Menu Panel */}
      {isBuildMenuOpen && (
        <div
          className="rounded-2xl border border-amber-300 bg-[#FFFDF7] p-3.5 shadow-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-sm font-bold text-[#3B2818]">
              เลือกสิ่งก่อสร้างเพื่อวางลงบนช่องว่างในฟาร์ม
            </p>
            <span className="text-xs text-[#7A5E42] tabular-nums">
              บ้าน Lv.{houseLevel} · คอกสัตว์ {penCount}/{maxPens} คอก
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {BUILDING_ORDER.map((kind) => {
              const def = BUILDINGS[kind];
              const isSelected = buildKind === kind;
              const isHouseFull = kind === 'house' && houseCount >= 1;
              const isPenFull = kind === 'pen' && penCount >= maxPens;
              const cannotAfford = def.price > 0 && coins < def.price;
              const disabled = isHouseFull || isPenFull;

              return (
                <button
                  key={kind}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectBuildKind(isSelected ? null : kind)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all ${
                    disabled
                      ? 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                      : isSelected
                      ? 'border-amber-600 bg-amber-50 ring-2 ring-amber-400/70 cursor-pointer'
                      : 'border-[#E6D6C0] bg-[#FAF4EA] hover:bg-[#F3E7D4] cursor-pointer'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-[#3B2818]">
                      {def.nameTh}
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums whitespace-nowrap ${
                        cannotAfford ? 'text-rose-700' : 'text-amber-800'
                      }`}
                    >
                      {kind === 'house'
                        ? `มี ${houseCount}/1`
                        : `${def.price} บาท`}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-[#6F553C]">
                    {isHouseFull
                      ? 'วางได้ 1 หลังเริ่มต้น (คลิกที่บ้านเพื่ออัปเกรด)'
                      : isPenFull
                      ? `สร้างครบ ${maxPens}/${maxPens} คอกแล้ว (อัปเกรดบ้านเพื่อเพิ่ม)`
                      : def.descriptionTh}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 16x16 2.5D Top-Down Scrollable Farm World */}
      <div className="relative rounded-3xl border-2 border-[#72A54E] bg-[#649B42] p-2 sm:p-3 shadow-[0_14px_30px_-10px_rgba(61,106,42,0.35)]">
        <div
          ref={scrollContainerRef}
          className="relative max-h-[540px] overflow-auto rounded-2xl bg-[#6EA74A]"
        >
          <div
            className="relative mx-auto select-none"
            style={{
              width: MAP_GRID_SIZE * TILE_PX,
              height: MAP_GRID_SIZE * TILE_PX,
            }}
            onMouseLeave={() => setHoverTile(null)}
          >
            {/* Base 16x16 Tile Grid */}
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${MAP_GRID_SIZE}, ${TILE_PX}px)`,
                gridTemplateRows: `repeat(${MAP_GRID_SIZE}, ${TILE_PX}px)`,
              }}
            >
              {Array.from({ length: MAP_GRID_SIZE * MAP_GRID_SIZE }, (_, idx) => {
                const r = Math.floor(idx / MAP_GRID_SIZE);
                const c = idx % MAP_GRID_SIZE;
                const unlocked = isTileUnlocked(r, c, unlockedSize);
                const isCheckerAlt = (r + c) % 2 === 0;
                const isBorderUnlocked =
                  unlocked &&
                  (r === bounds.minRow ||
                    r === bounds.maxRow ||
                    c === bounds.minCol ||
                    c === bounds.maxCol);

                // Build mode highlight check
                let buildHighlight: 'valid' | 'invalid' | null = null;
                if (buildKind && hoverTile) {
                  const bSize = BUILDINGS[buildKind].size;
                  const inFootprint =
                    r >= hoverTile.row &&
                    r < hoverTile.row + bSize &&
                    c >= hoverTile.col &&
                    c < hoverTile.col + bSize;
                  if (inFootprint) {
                    buildHighlight = canPlaceAt(hoverTile.row, hoverTile.col, buildKind)
                      ? 'valid'
                      : 'invalid';
                  }
                }

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onMouseEnter={() => setHoverTile({ row: r, col: c })}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (buildKind) {
                        onPlaceBuilding(r, c, buildKind);
                      } else if (unlocked) {
                        onWalkToTile(r, c);
                      }
                    }}
                    aria-label={
                      unlocked
                        ? `ช่อง ${r + 1},${c + 1} ปลดล็อกแล้ว`
                        : `ช่อง ${r + 1},${c + 1} พื้นที่ล็อก`
                    }
                    className={`relative flex items-center justify-center border border-black/5 transition-colors ${
                      unlocked
                        ? isCheckerAlt
                          ? 'bg-[#8FD15E] hover:bg-[#9BE069]'
                          : 'bg-[#85C755] hover:bg-[#93D762]'
                        : isCheckerAlt
                        ? 'bg-[#5A8644] cursor-not-allowed'
                        : 'bg-[#527C3E] cursor-not-allowed'
                    } ${isBorderUnlocked ? 'ring-1 ring-inset ring-amber-200/45' : ''}`}
                    style={{ width: TILE_PX, height: TILE_PX }}
                  >
                    {/* Locked Outer Region Visual */}
                    {!unlocked && (
                      <div className="pointer-events-none flex flex-col items-center justify-center opacity-60">
                        {(r + c) % 3 === 0 ? (
                          <Trees className="h-5 w-5 text-[#2C471D]" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-[#D9EAD3]/75" />
                        )}
                      </div>
                    )}

                    {/* Build placement preview highlight */}
                    {buildHighlight === 'valid' && (
                      <div className="pointer-events-none absolute inset-0.5 rounded-md border-2 border-emerald-300 bg-emerald-400/40" />
                    )}
                    {buildHighlight === 'invalid' && (
                      <div className="pointer-events-none absolute inset-0.5 rounded-md border-2 border-rose-400 bg-rose-500/45" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Placed 2.5D Structures Layer (Plots, Fruit Trees, 2x2 Pens, 2x2 House) */}
            {mapEntities.map((entity) => {
              const left = entity.col * TILE_PX;
              const top = entity.row * TILE_PX;
              const sizePx = entity.size * TILE_PX;
              const entityPopups = popups.filter((p) => p.targetId === entity.id);

              return (
                <div
                  key={entity.id}
                  style={{
                    left,
                    top,
                    width: sizePx,
                    height: sizePx,
                  }}
                  className="pointer-events-none absolute z-10"
                >
                  {/* Floating popups */}
                  {entityPopups.map((p) => (
                    <div
                      key={p.id}
                      className={`pointer-events-none absolute left-1/2 -top-2 z-40 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-md animate-float-up ${
                        p.tone === 'coin'
                          ? 'bg-amber-400 text-amber-950'
                          : p.tone === 'water'
                          ? 'bg-sky-500 text-white'
                          : p.tone === 'harvest'
                          ? 'bg-emerald-500 text-white'
                          : p.tone === 'warn'
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#FFFDF7] text-[#3F2E21] border border-[#D8C3A5]'
                      }`}
                    >
                      {p.text}
                    </div>
                  ))}

                  {/* 1x1 Garden Plot */}
                  {entity.kind === 'plot' && (
                    <PlotEntityTile
                      entity={entity}
                      nowMs={nowMs}
                      seeds={seeds}
                      selectedSeedCropId={selectedSeedCropId}
                      isQuickPickerOpen={quickPickerEntityId === entity.id}
                      isBuildMode={Boolean(buildKind)}
                      onEntityClick={onEntityClick}
                      onQuickPlant={onQuickPlant}
                      onCloseQuickPicker={onCloseQuickPicker}
                    />
                  )}

                  {/* 1x1 Fruit Tree */}
                  {entity.kind === 'tree' && (
                    <FruitTreeEntityTile
                      entity={entity}
                      nowMs={nowMs}
                      isBuildMode={Boolean(buildKind)}
                      onEntityClick={onEntityClick}
                    />
                  )}

                  {/* 2x2 Animal Pen */}
                  {entity.kind === 'pen' && (
                    <button
                      type="button"
                      disabled={Boolean(buildKind)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onGoToRanch();
                      }}
                      title="คลิกเพื่อไปคอกสัตว์และผสมพันธุ์"
                      className="pointer-events-auto relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none"
                    >
                      <AnimalPenSprite index={entity.row + entity.col} />
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-[#FFFDF7]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#5C4028] shadow-xs whitespace-nowrap">
                        คอกสัตว์
                      </span>
                    </button>
                  )}

                  {/* 2x2 Farm House (Clickable to Upgrade Lv.1 -> Lv.2 -> Lv.3) */}
                  {entity.kind === 'house' && (
                    <button
                      type="button"
                      disabled={Boolean(buildKind)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenHouseModal();
                      }}
                      title="คลิกที่บ้านเพื่ออัปเกรดเลเวล"
                      className="pointer-events-auto relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-1 focus:outline-none"
                    >
                      <FarmHouseSprite level={houseLevel} />
                      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-md border border-amber-300 bg-[#FFFDF7] px-2 py-0.5 text-[10px] font-bold text-[#3B2818] shadow-xs whitespace-nowrap">
                        <Home className="h-3 w-3 text-amber-600" />
                        <span>บ้าน Lv.{houseLevel}</span>
                      </span>
                    </button>
                  )}
                </div>
              );
            })}

            {/* Roaming Animals inside Built 2x2 Animal Pens */}
            {roamingAnimals.map((item) => {
              const point = roamPositions[item.key] ?? { dx: 24, dy: 28, flip: false };
              const baseLeft = item.pen.col * TILE_PX;
              const baseTop = item.pen.row * TILE_PX;

              if (item.pet) {
                const pet = item.pet;
                const spDef = ANIMAL_SPECIES[pet.species];
                const prodDef = ANIMAL_PRODUCTS[spDef.productId];
                const petLvl = pet.level ?? 1;
                const isProdReady =
                  pet.productReadyAt != null && nowMs >= pet.productReadyAt;
                const petPopups = popups.filter((p) => p.targetId === pet.id);

                return (
                  <div
                    key={item.key}
                    style={{
                      left: baseLeft,
                      top: baseTop,
                      transform: `translate3d(${point.dx}px, ${point.dy}px, 0)`,
                      transition: 'transform 1.5s ease-in-out',
                    }}
                    className="pointer-events-none absolute z-30 w-10 h-10"
                  >
                    {petPopups.map((p) => (
                      <div
                        key={p.id}
                        className="pointer-events-none absolute left-1/2 -top-4 z-50 whitespace-nowrap rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-float-up"
                      >
                        {p.text}
                      </div>
                    ))}

                    {/* Ready Animal Product Bubble */}
                    {isProdReady && !buildKind && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCollectPetProduct(pet.id);
                        }}
                        title={`คลิกเก็บ${prodDef.nameTh} จาก ${pet.name}`}
                        className="pointer-events-auto absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-amber-400 bg-[#FFFDF7] shadow-md animate-bob-soft cursor-pointer hover:scale-110 transition-transform"
                      >
                        <AnimalProductIcon id={spDef.productId} size={18} />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={Boolean(buildKind)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenPetManager(pet.id);
                      }}
                      title={`${pet.name} (Lv.${petLvl}) · คลิกเพื่ออัปเกรดหรือจัดการ`}
                      className="pointer-events-auto relative flex h-10 w-10 items-center justify-center cursor-pointer focus:outline-none group"
                    >
                      <div
                        style={{
                          transform: point.flip ? 'scaleX(-1)' : 'scaleX(1)',
                          transition: 'transform 200ms ease',
                        }}
                      >
                        <AnimalSprite
                          species={pet.species}
                          size={38}
                          rarity={pet.rarity}
                          isBaby
                          className="animate-sway"
                        />
                      </div>
                      <span className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded bg-[#3B2818]/85 px-1 text-[8px] font-bold text-amber-200 whitespace-nowrap tabular-nums">
                        Lv.{petLvl}
                      </span>
                    </button>
                  </div>
                );
              }

              if (item.breeder) {
                const br = item.breeder;
                return (
                  <div
                    key={item.key}
                    style={{
                      left: baseLeft,
                      top: baseTop,
                      transform: `translate3d(${point.dx}px, ${point.dy}px, 0)`,
                      transition: 'transform 1.7s ease-in-out',
                    }}
                    className="pointer-events-none absolute z-20 w-10 h-10"
                  >
                    <button
                      type="button"
                      disabled={Boolean(buildKind)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onGoToRanch();
                      }}
                      title={`${br.name} (พ่อแม่พันธุ์) · คลิกเพื่อไปคอกผสมพันธุ์`}
                      className="pointer-events-auto flex h-10 w-10 items-center justify-center cursor-pointer focus:outline-none"
                    >
                      <div
                        style={{
                          transform: point.flip ? 'scaleX(-1)' : 'scaleX(1)',
                          transition: 'transform 200ms ease',
                        }}
                      >
                        <AnimalSprite species={br.species} size={40} className="animate-sway" />
                      </div>
                    </button>
                  </div>
                );
              }

              return null;
            })}

            {/* Farm Market Stall in front of the Farm House */}
            <div
              className="pointer-events-none absolute z-10 flex flex-col items-center justify-center"
              style={{
                left: stallTile.col * TILE_PX,
                top: stallTile.row * TILE_PX - 4,
                width: TILE_PX,
                height: TILE_PX,
              }}
            >
              <FarmStallSprite size={44} />
              <span className="-mt-1 rounded bg-[#FFFDF7]/90 px-1 text-[8px] font-bold text-[#5C4028] shadow-xs whitespace-nowrap">
                แผงขายของ
              </span>
            </div>

            {/* Walking AI NPC Customer stopping at the House / Stall */}
            {npcCustomer && npcOrderDetails && (
              <div
                style={{
                  left: 0,
                  top: npcTargetTile.row * TILE_PX - 10,
                  width: TILE_PX,
                  height: TILE_PX + 10,
                  transform: `translate3d(${
                    (npcWalkPhase === 'ENTERING' ? npcStartCol : npcTargetTile.col) * TILE_PX
                  }px, 0, 0)`,
                  transition: 'transform 1.35s cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className="pointer-events-none absolute z-30"
              >
                {/* Floating popups anchored to NPC */}
                {popups
                  .filter((p) => p.targetId === 'npc-customer')
                  .map((p) => (
                    <div
                      key={p.id}
                      className={`pointer-events-none absolute left-1/2 -top-6 z-50 whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-md animate-float-up ${
                        p.tone === 'coin'
                          ? 'bg-amber-400 text-amber-950'
                          : 'bg-emerald-500 text-white'
                      }`}
                    >
                      {p.text}
                    </div>
                  ))}

                {/* Overhead Product Request Speech Bubble */}
                {npcWalkPhase === 'WAITING' && (
                  <button
                    type="button"
                    disabled={Boolean(buildKind)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsNpcOrderOpen((prev) => !prev);
                    }}
                    title={`${npcCustomer.persona.nameTh} ขอซื้อ ${npcOrderDetails.itemNameTh} ×${npcCustomer.quantity}`}
                    className={`pointer-events-auto absolute -top-9 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1 rounded-xl border-2 px-1.5 py-0.5 shadow-md animate-bob-soft cursor-pointer whitespace-nowrap ${
                      npcOrderDetails.canSell
                        ? 'border-emerald-500 bg-[#FFFDF7] text-emerald-800'
                        : 'border-amber-400 bg-[#FFFDF7] text-[#3B2818]'
                    }`}
                  >
                    {renderNpcItemIcon(npcCustomer, 20)}
                    <span className="text-[11px] font-bold tabular-nums">
                      ×{npcCustomer.quantity}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsNpcOrderOpen((prev) => !prev);
                  }}
                  title={`คลิกคุยกับ ${npcCustomer.persona.nameTh}`}
                  className="pointer-events-auto relative flex h-full w-full flex-col items-center justify-end cursor-pointer focus:outline-none"
                >
                  <NpcCustomerSprite
                    persona={npcCustomer.persona}
                    size={46}
                    className={npcWalkPhase === 'ENTERING' ? 'animate-sway' : ''}
                  />
                  <span className="-mt-1 rounded bg-[#3B2818]/90 px-1.5 py-0.5 text-[8px] font-bold text-amber-200 whitespace-nowrap">
                    {npcCustomer.persona.nameTh}
                  </span>
                </button>
              </div>
            )}

            {/* Player Character Sprite walking on unlocked tiles */}
            <div
              className="pointer-events-none absolute z-20 transition-all duration-200 ease-out"
              style={{
                left: playerPos.col * TILE_PX - 4,
                top: playerPos.row * TILE_PX - 12,
                width: TILE_PX + 8,
                height: TILE_PX + 8,
              }}
            >
              <CharacterAvatar character={character} size={TILE_PX + 8} />
            </div>
          </div>
        </div>

        {/* Clickable NPC Order Overlay Card (Clean, never clips outside viewport) */}
        {isNpcOrderOpen && npcCustomer && npcOrderDetails && (
          <div
            className="absolute bottom-11 left-4 z-40 w-[310px] max-w-[calc(100%-2rem)] rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#EADBC8] bg-[#FAF4EA]">
                  <NpcCustomerSprite persona={npcCustomer.persona} size={40} />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-[#3B2818]">
                    {npcCustomer.persona.nameTh}
                  </p>
                  <p className="text-[11px] text-[#7A5E42] tabular-nums">
                    {npcCustomer.persona.roleTh} · รออีก {npcOrderDetails.remainingWaitSec} วิ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNpcOrderOpen(false)}
                className="rounded-lg p-1 text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
                aria-label="ปิดออเดอร์ NPC"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl border border-[#EADBC8] bg-[#FAF4EA] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-[#3B2818]">
                  {renderNpcItemIcon(npcCustomer, 24)}
                  <span>
                    ขอซื้อ {npcOrderDetails.itemNameTh} ×{npcCustomer.quantity}
                  </span>
                </span>
                <span
                  className={`text-xs font-bold tabular-nums ${
                    npcOrderDetails.canSell ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  มี {npcOrderDetails.ownedCount} / {npcCustomer.quantity}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#5C4028] tabular-nums border-t border-[#E6D6C0] pt-2">
                <span>เงินที่จะได้รับ:</span>
                <strong className="text-amber-800">+{npcCustomer.totalPrice} บาท</strong>
              </div>
              <div className="flex items-center justify-between text-[11px] text-emerald-800">
                <span>รางวัลพิเศษ (สุ่ม 1 ชิ้น):</span>
                <span className="font-semibold">ไม้กระดาน / ตะปู / หมุดปักเขต</span>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                disabled={!npcOrderDetails.canSell}
                onClick={() => {
                  onSellToNpc();
                  setIsNpcOrderOpen(false);
                }}
                className={`flex-1 min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  npcOrderDetails.canSell
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                    : 'bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                {npcOrderDetails.canSell
                  ? `ขายให้ลูกค้า (+${npcCustomer.totalPrice}฿)`
                  : 'สินค้ายังไม่พอ'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDismissNpc();
                  setIsNpcOrderOpen(false);
                }}
                className="min-h-[38px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer whitespace-nowrap"
              >
                ขอผ่าน
              </button>
            </div>
          </div>
        )}

        {/* Bottom Map Hint */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-2 text-[11px] font-medium text-[#EFF8E6]">
          <span>
            เดินสำรวจ: คลิกช่องหญ้าหรือ W A S D · คลิก NPC ที่แผงขายของเพื่อขายสินค้าและรับไอเทมพิเศษ
          </span>
          <span>คลิกที่บ้านเพื่ออัปเกรด Lv.1 → Lv.2 → Lv.3</span>
        </div>
      </div>

      {/* Bottom Farming Tool & Seed Hotbar */}
      <div
        className="rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-3 shadow-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectBuildKind(null);
                setIsBuildMenuOpen(false);
                onSelectTool('SMART');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !buildKind && activeTool === 'SMART'
                  ? 'border-[#8B5E3C] bg-[#5C3D24] text-white'
                  : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F2E7D6]'
              }`}
            >
              <Hand className="h-4 w-4" />
              <span>มืออัตโนมัติ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectBuildKind(null);
                setIsBuildMenuOpen(false);
                onSelectTool('WATER');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !buildKind && activeTool === 'WATER'
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-sky-50'
              }`}
            >
              <Droplets className="h-4 w-4" />
              <span>บัวรดน้ำ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectBuildKind(null);
                setIsBuildMenuOpen(false);
                onSelectTool('HARVEST');
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !buildKind && activeTool === 'HARVEST'
                  ? 'border-emerald-700 bg-emerald-600 text-white'
                  : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-emerald-50'
              }`}
            >
              <Sprout className="h-4 w-4" />
              <span>เก็บเกี่ยว</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {CROP_ORDER.map((cropId) => {
              const crop = CROPS[cropId];
              const count = seeds[cropId];
              const toolKey: ActiveTool = `SEED_${cropId}`;
              const isSelected = !buildKind && activeTool === toolKey;

              return (
                <button
                  key={cropId}
                  type="button"
                  onClick={() => {
                    onSelectBuildKind(null);
                    setIsBuildMenuOpen(false);
                    onSelectTool(toolKey);
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'border-amber-600 bg-amber-100 text-amber-950 ring-2 ring-amber-400/70'
                      : count > 0
                      ? 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F3E7D4]'
                      : 'border-stone-200 bg-stone-50 text-stone-400 hover:bg-stone-100'
                  }`}
                >
                  <SeedPacketIcon cropId={cropId} size={22} />
                  <span>{crop.nameTh}</span>
                  <span className="tabular-nums rounded bg-white/90 px-1.5 py-0.5 text-[11px] text-[#4A3525]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

/* --- Sub-components for 1x1 Map Entities --- */

const PlotEntityTile: React.FC<{
  entity: MapEntity;
  nowMs: number;
  seeds: Record<CropId, number>;
  selectedSeedCropId: CropId | null;
  isQuickPickerOpen: boolean;
  isBuildMode: boolean;
  onEntityClick: (id: string) => void;
  onQuickPlant: (id: string, cropId: CropId) => void;
  onCloseQuickPicker: () => void;
}> = ({
  entity,
  nowMs,
  seeds,
  isQuickPickerOpen,
  isBuildMode,
  onEntityClick,
  onQuickPlant,
  onCloseQuickPicker,
}) => {
  const status = entity.plotStatus ?? 'EMPTY';
  const crop = entity.cropId ? CROPS[entity.cropId] : null;
  const wateredAt = entity.wateredAt ?? null;
  const readyAt = entity.readyAt ?? null;

  let progress = 0;
  let remainingSec = crop ? crop.growthSeconds : 0;
  if (crop && wateredAt && readyAt) {
    const total = Math.max(1000, readyAt - wateredAt);
    progress = Math.min(1, Math.max(0, nowMs - wateredAt) / total);
    remainingSec = Math.max(0, Math.ceil((readyAt - nowMs) / 1000));
  }

  const isWatered = status === 'GROWING' || status === 'READY';
  const isReady = status === 'READY' || (status === 'GROWING' && progress >= 1);

  return (
    <div className="relative h-full w-full p-0.5">
      {/* Inline Quick Seed Picker */}
      {isQuickPickerOpen && status === 'EMPTY' && (
        <div
          className="pointer-events-auto absolute left-1/2 -top-2 z-50 -translate-x-1/2 -translate-y-full rounded-xl border border-[#C6A782] bg-[#FFFDF7] p-2 shadow-xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="mb-1 flex items-center justify-between gap-3 px-1">
            <span className="text-[11px] font-bold text-[#5C4028] whitespace-nowrap">เลือกเมล็ด</span>
            <button
              type="button"
              onClick={onCloseQuickPicker}
              className="text-[11px] text-[#8C6D4F] hover:text-[#3F2E21]"
            >
              ✕
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            {CROP_ORDER.map((cid) => (
              <button
                key={cid}
                type="button"
                disabled={seeds[cid] <= 0}
                onClick={() => onQuickPlant(entity.id, cid)}
                className={`flex flex-col items-center rounded-lg border px-2 py-1 text-[11px] min-w-[54px] ${
                  seeds[cid] > 0
                    ? 'border-[#E2CEB5] bg-[#FAF4EA] hover:bg-[#F3E7D4] text-[#3F2E21] cursor-pointer'
                    : 'border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                }`}
              >
                <CropIcon cropId={cid} size={20} />
                <span className="font-semibold">{CROPS[cid].nameTh}</span>
                <span className="tabular-nums text-[10px]">มี {seeds[cid]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={isBuildMode}
        onClick={(e) => {
          e.stopPropagation();
          onEntityClick(entity.id);
        }}
        className={`pointer-events-auto relative h-full w-full rounded-lg border-2 border-[#6B4123] bg-[#9E6E49] p-0.5 shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer ${
          isWatered ? 'bg-[#5C3A24] border-[#3C2415]' : ''
        }`}
      >
        <div className="relative h-full w-full overflow-hidden rounded">
          {status !== 'EMPTY' && crop && (
            <CropStageVisual
              cropId={crop.id}
              progress={progress}
              isWatered={isWatered}
              isReady={isReady}
            />
          )}

          {status === 'NEEDS_WATER' && (
            <span className="absolute right-0.5 top-0.5 rounded-full bg-sky-500 p-0.5 text-white shadow-xs animate-bob-soft">
              <Droplets className="h-2.5 w-2.5" />
            </span>
          )}

          {status === 'GROWING' && !isReady && (
            <span className="absolute bottom-0 inset-x-0 bg-black/55 text-center text-[9px] font-bold text-white tabular-nums">
              {remainingSec}วิ
            </span>
          )}

          {isReady && (
            <span className="absolute -top-0.5 right-0.5 rounded-full bg-emerald-500 p-0.5 text-white shadow-xs animate-bob-soft">
              <Sparkles className="h-2.5 w-2.5" />
            </span>
          )}
        </div>
      </button>
    </div>
  );
};

const FruitTreeEntityTile: React.FC<{
  entity: MapEntity;
  nowMs: number;
  isBuildMode: boolean;
  onEntityClick: (id: string) => void;
}> = ({ entity, nowMs, isBuildMode, onEntityClick }) => {
  const readyAt = entity.treeReadyAt ?? nowMs + FRUIT_TREE_INTERVAL_SEC * 1000;
  const totalMs = FRUIT_TREE_INTERVAL_SEC * 1000;
  const remainingMs = Math.max(0, readyAt - nowMs);
  const progress = Math.min(1, Math.max(0, 1 - remainingMs / totalMs));
  const remainingSec = Math.ceil(remainingMs / 1000);
  const isReady = remainingMs <= 0;

  return (
    <button
      type="button"
      disabled={isBuildMode}
      onClick={(e) => {
        e.stopPropagation();
        onEntityClick(entity.id);
      }}
      title={isReady ? 'คลิกเก็บผลไม้สด!' : `รอผลไม้สุกอีก ${remainingSec} วินาที`}
      className="pointer-events-auto relative h-full w-full cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none"
    >
      <FruitTreeSprite isReady={isReady} progress={progress} />
      {isReady ? (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-emerald-500 px-1.5 py-0.5 text-[9px] font-bold text-white shadow-xs whitespace-nowrap animate-bob-soft">
          เก็บผลไม้
        </span>
      ) : (
        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded bg-black/60 px-1 text-[9px] font-semibold text-white tabular-nums whitespace-nowrap">
          {remainingSec}วิ
        </span>
      )}
    </button>
  );
};
