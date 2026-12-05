import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudUpload,
  Coins,
  Droplets,
  Expand,
  Hammer,
  Home,
  LogOut,
  Package,
  PawPrint,
  RotateCcw,
  Settings,
  Sparkles,
  Sprout,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ANIMAL_PRODUCTS,
  ActiveTool,
  AnimalProductId,
  BUILDINGS,
  BUILDING_ORDER,
  BreederAnimal,
  BuildItemKind,
  CROPS,
  CROP_ORDER,
  CharacterAuraId,
  CharacterConfig,
  CosmicTitleId,
  CropId,
  FRUIT_TREE_INTERVAL_SEC,
  FloatingPopup,
  MapEntity,
  MaterialId,
  NpcCustomerOrder,
  OffspringAnimal,
  getExpansionCost,
  getFarmBuildingBuffs,
  getHouseMaxBuildings,
  getHouseMaxPens,
  getPetProductReward,
  normalizeRarity,
} from '../types/game';
import { CharacterNameplate } from './CharacterAuraOverlay';
import { CropIcon, SeedPacketIcon } from './CropArtwork';
import {
  FarmThreeScene,
  FarmThreeSceneHandle,
  ProjectedAnchorEntry,
} from './FarmThreeScene';
import {
  AnimalProductIcon,
  BuildingPreviewIcon,
  FruitIcon,
  NpcCustomerSprite,
} from './WorldArtwork';

interface GridFarmMapProps {
  character: CharacterConfig;
  equippedAura?: CharacterAuraId | null;
  equippedTitle?: CosmicTitleId | null;
  equippedWeaponDefId?: string | null;
  equippedWeaponEnhance?: number;
  farmSize: number;
  expansionLevel: number;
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
  activeTool: ActiveTool;
  plantAllCropId: CropId;
  buildKind: BuildItemKind | null;
  quickPickerEntityId: string | null;
  popups: FloatingPopup[];
  isAnyModalOpen: boolean;
  onSelectPlantAllCrop: (cropId: CropId) => void;
  onSelectBuildKind: (kind: BuildItemKind | null) => void;
  onWalkToTile: (row: number, col: number) => void;
  onPlaceBuilding: (row: number, col: number, kind: BuildItemKind) => void;
  onExpandLand: () => void;
  onEntityClick: (entityId: string) => void;
  onQuickPlant: (entityId: string, cropId: CropId) => void;
  onCloseQuickPicker: () => void;
  onPlantAll: (cropId: CropId) => void;
  onWaterAll: () => void;
  onHarvestAll: () => void;
  onOpenHouseModal: () => void;
  onOpenPetManager: (petId?: string) => void;
  onCollectPetProduct: (petId: string) => void;
  onCollectAllPets: () => void;
  onSellToNpc: () => void;
  onDismissNpc: () => void;
  onGoToRanch: () => void;
  onOpenGmPrompt: () => void;
  onSaveCloud?: () => void;
  isSavingCloud?: boolean;
  cloudSaveStatus?: string | null;
  cloudSaveError?: string | null;
  onLogout?: () => void;
  isLoggingOut?: boolean;
  playerAccountLabel?: string;
}

export const GridFarmMap: React.FC<GridFarmMapProps> = ({
  character,
  equippedAura = null,
  equippedTitle = null,
  equippedWeaponDefId = null,
  equippedWeaponEnhance = 0,
  farmSize,
  expansionLevel,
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
  plantAllCropId,
  buildKind,
  quickPickerEntityId,
  popups,
  isAnyModalOpen,
  onSelectPlantAllCrop,
  onSelectBuildKind,
  onWalkToTile,
  onPlaceBuilding,
  onExpandLand,
  onEntityClick,
  onQuickPlant,
  onCloseQuickPicker,
  onPlantAll,
  onWaterAll,
  onHarvestAll,
  onOpenHouseModal,
  onOpenPetManager,
  onCollectPetProduct,
  onCollectAllPets,
  onSellToNpc,
  onDismissNpc,
  onGoToRanch,
  onOpenGmPrompt,
  onSaveCloud,
  isSavingCloud = false,
  cloudSaveStatus = null,
  cloudSaveError = null,
  onLogout,
  isLoggingOut = false,
  playerAccountLabel,
}) => {
  const threeSceneRef = useRef<FarmThreeSceneHandle | null>(null);
  const anchorsMapRef = useRef<Map<string, ProjectedAnchorEntry>>(new Map());

  const isAnyModalOpenRef = useRef<boolean>(isAnyModalOpen);
  isAnyModalOpenRef.current = isAnyModalOpen;
  const onWalkToTileRef = useRef(onWalkToTile);
  onWalkToTileRef.current = onWalkToTile;
  const playerPosRef = useRef(playerPos);
  playerPosRef.current = playerPos;

  const [zoomDisplayPct, setZoomDisplayPct] = useState<number>(100);
  const [hoverTile, setHoverTile] = useState<{ row: number; col: number } | null>(null);
  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState<boolean>(false);
  const [isNpcOrderOpen, setIsNpcOrderOpen] = useState<boolean>(false);

  const registerAnchor = useCallback((key: string, yOffset = 0) => {
    return (el: HTMLElement | null) => {
      if (el) {
        anchorsMapRef.current.set(key, { el, yOffset });
      } else {
        anchorsMapRef.current.delete(key);
      }
    };
  }, []);

  const handleZoomIn = () => threeSceneRef.current?.zoomIn();
  const handleZoomOut = () => threeSceneRef.current?.zoomOut();
  const handleZoomReset = () => {
    threeSceneRef.current?.zoomReset();
    threeSceneRef.current?.resetCameraAngle();
  };

  useEffect(() => {
    if (!npcCustomer) {
      setIsNpcOrderOpen(false);
    }
  }, [npcCustomer]);

  // Unrestricted Keyboard WASD / Arrow movement + Zoom shortcuts (+/- / 0)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnyModalOpenRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        threeSceneRef.current?.zoomIn();
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        threeSceneRef.current?.zoomOut();
        return;
      }
      if (e.key === '0') {
        e.preventDefault();
        threeSceneRef.current?.zoomReset();
        return;
      }

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'KeyW') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.code === 'KeyS') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.code === 'KeyA') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.code === 'KeyD') dc = 1;
      else return;

      e.preventDefault();
      onWalkToTileRef.current(playerPosRef.current.row + dr, playerPosRef.current.col + dc);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const penEntities = useMemo(
    () => mapEntities.filter((e) => e.kind === 'pen'),
    [mapEntities]
  );
  const penCount = penEntities.length;
  const houseCount = mapEntities.filter((e) => e.kind === 'house').length;
  const maxPens = getHouseMaxPens(houseLevel);
  const nonPlotBuildingCount = useMemo(
    () => mapEntities.filter((e) => e.kind !== 'plot' && e.kind !== 'house').length,
    [mapEntities]
  );
  const maxBuildings = getHouseMaxBuildings(houseLevel);

  const emptyPlotsCount = mapEntities.filter(
    (e) => e.kind === 'plot' && (e.plotStatus ?? 'EMPTY') === 'EMPTY'
  ).length;

  const needsWaterCount = mapEntities.filter(
    (e) => e.kind === 'plot' && e.plotStatus === 'NEEDS_WATER'
  ).length;

  const readyPlotsAndTrees = mapEntities.filter((e) => {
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
  });

  const readyHarvestCount = readyPlotsAndTrees.length;

  const readyPets = useMemo(
    () =>
      penCount > 0
        ? pets.filter((p) => p.productReadyAt != null && nowMs >= p.productReadyAt)
        : [],
    [penCount, pets, nowMs]
  );

  const readyPetPayout = useMemo(
    () =>
      readyPets.reduce(
        (sum, p) => sum + getPetProductReward(p, houseLevel, equippedTitle).coinPayout,
        0
      ),
    [readyPets, houseLevel, equippedTitle]
  );

  const selectedPlantCrop = CROPS[plantAllCropId];
  const totalPlantCost = emptyPlotsCount * selectedPlantCrop.seedPrice;

  const buildingBuffs = useMemo(
    () => getFarmBuildingBuffs(mapEntities, houseLevel, pets, equippedTitle),
    [mapEntities, houseLevel, pets, equippedTitle]
  );

  const expansionCost = useMemo(
    () => getExpansionCost(expansionLevel, farmSize),
    [expansionLevel, farmSize]
  );

  const canExpand =
    materials.plank >= expansionCost.planks &&
    materials.peg >= expansionCost.pegs &&
    coins >= expansionCost.coins;

  const toggleBuildMenu = () => {
    const next = !isBuildMenuOpen;
    setIsBuildMenuOpen(next);
    if (!next) {
      onSelectBuildKind(null);
    } else if (!buildKind) {
      onSelectBuildKind('plot');
    }
  };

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

  const renderNpcItemIcon = (order: NpcCustomerOrder, size: number) => {
    if (order.itemKind === 'crop' && order.cropId) {
      return <CropIcon cropId={order.cropId} size={size} />;
    }
    if (order.itemKind === 'animalProduct' && order.productId) {
      return <AnimalProductIcon id={order.productId} size={size} />;
    }
    return <FruitIcon size={size} />;
  };

  const isMinZoom = zoomDisplayPct <= 40;
  const isMaxZoom = zoomDisplayPct >= 250;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#87CEFA] select-none touch-none">
      {/* Full 3D Hay Day x FarmVille Three.js Scene + OrbitControls */}
      <FarmThreeScene
        ref={threeSceneRef}
        farmSize={farmSize}
        houseLevel={houseLevel}
        playerPos={playerPos}
        character={character}
        equippedAura={equippedAura}
        equippedWeaponDefId={equippedWeaponDefId}
        equippedWeaponEnhance={equippedWeaponEnhance}
        mapEntities={mapEntities}
        pets={pets}
        fatherBreeder={fatherBreeder}
        motherBreeder={motherBreeder}
        npcCustomer={npcCustomer}
        buildKind={buildKind}
        nowMs={nowMs}
        anchorsMapRef={anchorsMapRef}
        onHoverTileChange={setHoverTile}
        onWalkToTile={onWalkToTile}
        onPlaceBuilding={onPlaceBuilding}
        onEntityClick={onEntityClick}
        onOpenHouseModal={onOpenHouseModal}
        onGoToRanch={onGoToRanch}
        onOpenPetManager={(petId) => onOpenPetManager(petId)}
        onMarketStallClick={() => {
          if (npcCustomer) setIsNpcOrderOpen((prev) => !prev);
        }}
        onNpcClick={() => setIsNpcOrderOpen((prev) => !prev)}
        onCloseQuickPicker={onCloseQuickPicker}
        onZoomPctChange={setZoomDisplayPct}
      />

      {/* 3D-Projected Floating Nameplates, Crop Timers, Badges & Quick Picker Layer */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {/* Farm Signpost */}
        <div
          ref={registerAnchor('signpost', 0)}
          className="pointer-events-none absolute left-0 top-0 flex items-center gap-1.5 rounded-xl border border-[#8B5E3C] bg-[#FFFDF7]/92 px-2.5 py-1 text-[11px] font-bold text-[#3B2818] shadow-md whitespace-nowrap"
        >
          <Home className="h-3.5 w-3.5 text-amber-600" />
          <span>โซนฟาร์มผัก &amp; บ้าน ({farmSize}×{farmSize})</span>
        </div>

        {/* Market Stall Label */}
        <div
          ref={registerAnchor('marketStall', 0.15)}
          className="pointer-events-none absolute left-0 top-0"
        >
          <span className="rounded-md border border-[#D8C3A5] bg-[#FFFDF7]/95 px-2 py-0.5 text-[10px] font-bold text-[#5C4028] shadow-sm whitespace-nowrap">
            แผงขายของ NPC
          </span>
        </div>

        {/* NPC Customer Floating Order Bubble & Name */}
        {npcCustomer && npcOrderDetails && (
          <div
            ref={registerAnchor('npc', 0.25)}
            className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
          >
            {popups
              .filter((p) => p.targetId === 'npc-customer')
              .map((p) => (
                <div
                  key={p.id}
                  className={`pointer-events-none whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-md animate-float-up ${
                    p.tone === 'coin'
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-emerald-500 text-white'
                  }`}
                >
                  {p.text}
                </div>
              ))}

            {!buildKind && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsNpcOrderOpen((prev) => !prev);
                }}
                title={`${npcCustomer.persona.nameTh} ขอซื้อ ${npcOrderDetails.itemNameTh} ×${npcCustomer.quantity}`}
                className={`pointer-events-auto flex items-center gap-1 rounded-xl border-2 px-2 py-0.5 shadow-md animate-bob-soft cursor-pointer whitespace-nowrap ${
                  npcOrderDetails.canSell
                    ? 'border-emerald-500 bg-[#FFFDF7] text-emerald-800'
                    : 'border-amber-400 bg-[#FFFDF7] text-[#3B2818]'
                }`}
              >
                {renderNpcItemIcon(npcCustomer, 18)}
                <span className="text-[11px] font-bold tabular-nums">
                  ×{npcCustomer.quantity}
                </span>
              </button>
            )}

            <span className="rounded bg-[#3B2818]/90 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 whitespace-nowrap shadow-sm">
              {npcCustomer.persona.nameTh}
            </span>
          </div>
        )}

        {/* Map Entity Projected Badges (House Lv, Pen, Plot Status, Tree Timer, Quick Seed Picker) */}
        {mapEntities.map((entity) => {
          const entityPopups = popups.filter((p) => p.targetId === entity.id);

          if (entity.kind === 'house') {
            return (
              <div
                key={entity.id}
                ref={registerAnchor(`entity:${entity.id}`, 0.2)}
                className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
              >
                {entityPopups.map((p) => (
                  <PopupChip key={p.id} popup={p} />
                ))}
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenHouseModal();
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-[#FFFDF7]/95 px-2 py-0.5 text-[10px] font-bold text-[#3B2818] shadow-md whitespace-nowrap tabular-nums ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer hover:bg-amber-50'
                  }`}
                >
                  <Home className="h-3 w-3 text-amber-600" />
                  <span>บ้าน Lv.{houseLevel}</span>
                </button>
              </div>
            );
          }

          if (entity.kind === 'pen') {
            return (
              <div
                key={entity.id}
                ref={registerAnchor(`entity:${entity.id}`, 0.1)}
                className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
              >
                {entityPopups.map((p) => (
                  <PopupChip key={p.id} popup={p} />
                ))}
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoToRanch();
                  }}
                  className={`rounded-md border border-[#D8C3A5] bg-[#FFFDF7]/92 px-2 py-0.5 text-[10px] font-bold text-[#5C4028] shadow-sm whitespace-nowrap ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer hover:bg-[#FAF4EA]'
                  }`}
                >
                  คอกสัตว์
                </button>
              </div>
            );
          }

          if (entity.kind === 'tree') {
            const intervalMs = Math.max(
              2000,
              Math.round(FRUIT_TREE_INTERVAL_SEC * buildingBuffs.growthTimeMultiplier * 1000)
            );
            const readyAt = entity.treeReadyAt ?? nowMs + intervalMs;
            const remainingMs = Math.max(0, readyAt - nowMs);
            const remainingSec = Math.ceil(remainingMs / 1000);
            const isReady = remainingMs <= 0;

            return (
              <div
                key={entity.id}
                ref={registerAnchor(`entity:${entity.id}`, 0.15)}
                className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
              >
                {entityPopups.map((p) => (
                  <PopupChip key={p.id} popup={p} />
                ))}
                {isReady ? (
                  <button
                    type="button"
                    disabled={Boolean(buildKind)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEntityClick(entity.id);
                    }}
                    className={`rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md whitespace-nowrap animate-bob-soft ${
                      buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer hover:bg-emerald-600'
                    }`}
                  >
                    เก็บผลไม้
                  </button>
                ) : (
                  <span className="rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold text-white tabular-nums whitespace-nowrap">
                    {remainingSec}วิ
                  </span>
                )}
              </div>
            );
          }

          if (entity.kind === 'plot') {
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
            const isReady = status === 'READY' || (status === 'GROWING' && progress >= 1);
            const isQuickPickerOpen = quickPickerEntityId === entity.id && status === 'EMPTY';

            return (
              <div
                key={entity.id}
                ref={registerAnchor(`entity:${entity.id}`, 0.1)}
                className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
              >
                {entityPopups.map((p) => (
                  <PopupChip key={p.id} popup={p} />
                ))}

                {isQuickPickerOpen && (
                  <div
                    className="pointer-events-auto rounded-xl border border-[#C6A782] bg-[#FFFDF7] p-2 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mb-1 flex items-center justify-between gap-3 px-1">
                      <span className="text-[11px] font-bold text-[#5C4028] whitespace-nowrap">
                        เลือกเมล็ด
                      </span>
                      <button
                        type="button"
                        onClick={onCloseQuickPicker}
                        className="text-[11px] text-[#8C6D4F] hover:text-[#3F2E21] cursor-pointer"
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

                {status === 'NEEDS_WATER' && (
                  <button
                    type="button"
                    disabled={Boolean(buildKind)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEntityClick(entity.id);
                    }}
                    title="คลิกรดน้ำ"
                    className={`rounded-full bg-sky-500 p-1 text-white shadow-md animate-bob-soft ${
                      buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer hover:bg-sky-600'
                    }`}
                  >
                    <Droplets className="h-3 w-3" />
                  </button>
                )}

                {status === 'GROWING' && !isReady && (
                  <span className="rounded-md bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums whitespace-nowrap shadow-sm">
                    {remainingSec}วิ
                  </span>
                )}

                {isReady && (
                  <button
                    type="button"
                    disabled={Boolean(buildKind)}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEntityClick(entity.id);
                    }}
                    title="คลิกเก็บเกี่ยว"
                    className={`rounded-full bg-emerald-500 p-1 text-white shadow-md animate-bob-soft ${
                      buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer hover:bg-emerald-600'
                    }`}
                  >
                    <Sparkles className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          }

          if (entityPopups.length === 0) return null;

          return (
            <div
              key={entity.id}
              ref={registerAnchor(`entity:${entity.id}`, 0.2)}
              className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
            >
              {entityPopups.map((p) => (
                <PopupChip key={p.id} popup={p} />
              ))}
            </div>
          );
        })}

        {/* Roaming 3D Pets Projected Level Badges & Product Ready Bubbles */}
        {pets.map((pet) => {
          const normRarity = normalizeRarity(pet.rarity);
          const petLvl = pet.level ?? 1;
          const petReward = getPetProductReward(pet, houseLevel, equippedTitle);
          const isProdReady =
            penCount > 0 && pet.productReadyAt != null && nowMs >= pet.productReadyAt;
          const petPopups = popups.filter((p) => p.targetId === pet.id);

          return (
            <div
              key={pet.id}
              ref={registerAnchor(`pet:${pet.id}`, 0.25)}
              className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
            >
              {petPopups.map((p) => (
                <div
                  key={p.id}
                  className="pointer-events-none whitespace-nowrap rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-float-up"
                >
                  {p.text}
                </div>
              ))}

              {isProdReady && !buildKind && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCollectPetProduct(pet.id);
                  }}
                  title={`คลิกเก็บ ${petReward.productNameTh} ×${petReward.quantity} (+${petReward.coinPayout.toLocaleString('th-TH')}฿) จาก ${pet.name}`}
                  className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border-2 border-amber-400 bg-[#FFFDF7] shadow-lg animate-bob-soft cursor-pointer hover:scale-110 transition-transform"
                >
                  <AnimalProductIcon id={petReward.productId} size={18} />
                </button>
              )}

              <button
                type="button"
                disabled={Boolean(buildKind)}
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenPetManager(pet.id);
                }}
                className={`rounded px-1.5 py-0.5 text-[9px] font-bold whitespace-nowrap tabular-nums shadow-sm ${
                  normRarity === 'godSSS'
                    ? 'bg-gradient-to-r from-rose-600 via-amber-500 to-violet-600 text-white'
                    : normRarity === 'godSS'
                    ? 'bg-purple-800 text-purple-100'
                    : normRarity === 'godS'
                    ? 'bg-amber-500 text-amber-950'
                    : 'bg-[#3B2818]/85 text-amber-200'
                } ${buildKind ? 'pointer-events-none' : 'pointer-events-auto cursor-pointer'}`}
              >
                {pet.name} Lv.{petLvl}
              </button>
            </div>
          );
        })}

        {/* Player Projected Glowing Nameplate, Cosmic Title & HUD Popups */}
        <div
          ref={registerAnchor('player', 0.35)}
          className="pointer-events-none absolute left-0 top-0 flex flex-col items-center gap-1"
        >
          {popups
            .filter((p) => p.targetId === 'player-hud')
            .map((p) => (
              <div
                key={p.id}
                className={`pointer-events-none whitespace-nowrap rounded-xl px-2.5 py-1 text-xs font-extrabold shadow-lg animate-float-up ${
                  p.tone === 'coin'
                    ? 'bg-amber-400 text-amber-950 border border-amber-200'
                    : p.tone === 'warn'
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {p.text}
              </div>
            ))}
          <CharacterNameplate
            name={character.name}
            equippedTitle={equippedTitle}
            compact
          />
        </div>
      </div>

      {/* 1. Top-Left HUD: Coins, House Level (clickable), and Expand Land */}
      <div
        className="pointer-events-none fixed top-3 left-3 z-30 flex flex-col items-start gap-1.5 max-w-[calc(100vw-180px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/90 px-3 py-2 shadow-lg">
          {/* Coins */}
          <div
            className="inline-flex items-center gap-1.5 pr-1 text-sm font-bold text-[#3B2818] tabular-nums whitespace-nowrap"
            title="จำนวนเงินคงเหลือ"
          >
            <Coins className="h-4 w-4 text-amber-500 shrink-0" />
            <span className="font-display">{coins.toLocaleString('th-TH')}</span>
            <span className="text-xs font-semibold text-[#7A5E42]">บาท</span>
          </div>

          <div className="h-5 w-px bg-[#DFCBB0]" aria-hidden="true" />

          {/* House Level (opens infinite house upgrade modal) */}
          <button
            type="button"
            onClick={onOpenHouseModal}
            title="คลิกเพื่ออัปเกรดบ้าน"
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-[#3B2818] hover:bg-amber-100 cursor-pointer whitespace-nowrap tabular-nums transition-colors"
          >
            <Home className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>บ้าน Lv.{houseLevel}</span>
          </button>

          {/* Expand Land */}
          <button
            type="button"
            onClick={onExpandLand}
            title={`ขยายพื้นที่ฟาร์ม (${farmSize}×${farmSize} → ${expansionCost.nextFarmSize}×${expansionCost.nextFarmSize}) · ไม้ ${materials.plank}/${expansionCost.planks} · หมุด ${materials.peg}/${expansionCost.pegs} · เงิน ${coins.toLocaleString('th-TH')}/${expansionCost.coins.toLocaleString('th-TH')}฿`}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap tabular-nums cursor-pointer ${
              canExpand
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2]'
            }`}
          >
            <Expand className="h-3.5 w-3.5 shrink-0" />
            <span>
              ขยายพื้นที่ {farmSize}×{farmSize}→{expansionCost.nextFarmSize}×{expansionCost.nextFarmSize}
            </span>
          </button>
        </div>

        {/* Subtle 3D Camera Control Hint & Hover Tile Readout */}
        <div className="pointer-events-none flex items-center gap-2 rounded-xl border border-[#DFCBB0]/80 bg-[#FFFDF7]/86 px-2.5 py-1 text-[10px] font-semibold text-[#5C4028] shadow-sm">
          <span>คลิกซ้ายเดิน/ปลูก · คลิกขวาค้าง (หรือ 1 นิ้วลาก) หมุนมุมกล้อง 360° · เลื่อนล้อเมาส์ซูม</span>
          {hoverTile && (
            <span className="hidden sm:inline rounded bg-[#EFE3D2] px-1.5 py-0.2 text-[9px] font-bold tabular-nums">
              ช่อง {hoverTile.row},{hoverTile.col}
            </span>
          )}
        </div>
      </div>

      {/* 2. Top-Right HUD: Camera Zoom & 360 Reset Controls, Save Cloud & Logout Button */}
      <div
        className="pointer-events-none fixed top-3 right-3 z-30 flex flex-col items-end gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div
            className="pointer-events-auto inline-flex items-center gap-1 rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/90 p-1 shadow-lg"
            role="group"
            aria-label="ปุ่มซูมและหมุนมุมกล้อง 3D"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={isMinZoom}
              title="ซูมออก (เห็นภาพรวมฟาร์ม 3D)"
              aria-label="ซูมออก"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isMinZoom
                  ? 'text-stone-400 cursor-not-allowed'
                  : 'bg-[#FAF4EA] text-[#3B2818] hover:bg-[#EFE3D2] cursor-pointer'
              }`}
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleZoomReset}
              title="รีเซ็ตมุมกล้องและระยะซูมมาตรฐาน (100%)"
              aria-label="รีเซ็ตมุมกล้องและระยะซูมมาตรฐาน"
              className="inline-flex h-9 min-w-[60px] items-center justify-center gap-1 rounded-xl border border-[#E6D6C0] bg-white/95 px-2 text-xs font-bold text-[#3B2818] hover:bg-[#FAF4EA] cursor-pointer tabular-nums"
            >
              <RotateCcw className="h-3 w-3 text-[#7A5E42]" />
              <span>{zoomDisplayPct}%</span>
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={isMaxZoom}
              title="ซูมเข้า (ดูตัวละครและออร่า 3D ใกล้ๆ)"
              aria-label="ซูมเข้า"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                isMaxZoom
                  ? 'text-stone-400 cursor-not-allowed'
                  : 'bg-[#5C3D24] text-white hover:bg-[#4A301C] cursor-pointer'
              }`}
            >
              <ZoomIn className="h-4 w-4" />
            </button>
          </div>

          {onSaveCloud && (
            <button
              type="button"
              disabled={isSavingCloud}
              onClick={onSaveCloud}
              title="บันทึกข้อมูลฟาร์มล่าสุดขึ้น Supabase ทันที"
              aria-label="บันทึกข้อมูลขึ้นคลาวด์ (Save Cloud)"
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-sky-300 bg-[#FFFDF7]/94 px-3 sm:px-3.5 py-2 text-xs font-bold text-sky-900 shadow-lg hover:bg-sky-50 hover:border-sky-400 disabled:opacity-60 cursor-pointer whitespace-nowrap transition-colors"
            >
              <CloudUpload
                className={`h-4 w-4 shrink-0 text-sky-600 ${isSavingCloud ? 'animate-pulse' : ''}`}
              />
              <span className="hidden md:inline">
                {isSavingCloud ? 'กำลังบันทึก...' : 'บันทึกข้อมูลขึ้นคลาวด์ (Save Cloud)'}
              </span>
              <span className="md:hidden">
                {isSavingCloud ? 'บันทึก...' : 'Save Cloud'}
              </span>
            </button>
          )}

          {onLogout && (
            <button
              type="button"
              disabled={isLoggingOut}
              onClick={onLogout}
              title={
                playerAccountLabel
                  ? `บันทึกข้อมูลและออกจากระบบ (${playerAccountLabel})`
                  : 'บันทึกข้อมูลและออกจากระบบ'
              }
              aria-label="ออกจากระบบ (Logout)"
              className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-rose-300 bg-[#FFFDF7]/92 px-3 sm:px-3.5 py-2 text-xs font-bold text-rose-800 shadow-lg hover:bg-rose-50 hover:border-rose-400 disabled:opacity-60 cursor-pointer whitespace-nowrap transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0 text-rose-600" />
              <span className="hidden sm:inline">
                {isLoggingOut ? 'กำลังบันทึก...' : 'ออกจากระบบ (Logout)'}
              </span>
              <span className="sm:hidden">{isLoggingOut ? 'บันทึก...' : 'Logout'}</span>
            </button>
          )}
        </div>

        {(cloudSaveStatus || cloudSaveError) && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-auto rounded-xl border px-3 py-1 text-[11px] font-bold shadow-md whitespace-nowrap ${
              cloudSaveError
                ? 'border-rose-300 bg-rose-50/95 text-rose-800'
                : 'border-emerald-300 bg-emerald-50/95 text-emerald-900'
            }`}
          >
            {cloudSaveError ? `⚠️ บันทึกไม่สำเร็จ: ${cloudSaveError}` : cloudSaveStatus}
          </div>
        )}
      </div>

      {/* Secret GM / Admin Access Button at Bottom-Left Corner */}
      <div
        className="pointer-events-none fixed bottom-[76px] left-3 z-30"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onOpenGmPrompt}
          title="เข้าสู่ระบบผู้ดูแล (GM)"
          aria-label="ปุ่ม GM สำหรับผู้ดูแลระบบ"
          className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#DFCBB0]/80 bg-[#FFFDF7]/85 px-2.5 py-1.5 text-[11px] font-bold text-[#5C4028] shadow-md hover:bg-[#FFFDF7] hover:text-[#3B2818] cursor-pointer transition-colors"
        >
          <Settings className="h-3.5 w-3.5 text-[#7A5E42]" />
          <span>GM</span>
        </button>
      </div>

      {/* Anchored NPC Order Popover Card */}
      {isNpcOrderOpen && npcCustomer && npcOrderDetails && (
        <div
          className="pointer-events-auto fixed bottom-[120px] left-3 z-30 w-[320px] max-w-[calc(100vw-24px)] rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7]/96 p-4 shadow-2xl"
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
              <span>
                รางวัลพิเศษ (สุ่ม {buildingBuffs.npcBonusMultiplier > 1 ? '×2 โกดัง!' : '1 ชิ้น'}):
              </span>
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

      {/* 3. Bottom-Right HUD: Build Drawer, Quick Farm Actions & Build Button */}
      <aside
        aria-label="แผงปุ่มลัดจัดการแปลงผักและก่อสร้าง"
        className="pointer-events-none fixed bottom-[76px] right-3 z-30 flex flex-col items-end gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Active Build Mode Hint */}
        {buildKind && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-amber-400 bg-amber-50/96 px-3 py-1.5 text-xs font-bold text-amber-950 shadow-lg">
            <span>กำลังวาง: {BUILDINGS[buildKind].nameTh} (คลิกช่องหญ้าในฟาร์ม)</span>
            <button
              type="button"
              onClick={() => onSelectBuildKind(null)}
              className="rounded-lg bg-amber-500/25 px-2 py-0.5 text-[11px] font-bold hover:bg-amber-500/40 cursor-pointer"
            >
              ยกเลิก
            </button>
          </div>
        )}

        {/* Anchored Floating Build Drawer */}
        {isBuildMenuOpen && (
          <div className="pointer-events-auto w-[min(92vw,720px)] rounded-2xl border border-amber-300 bg-[#FFFDF7]/96 p-3.5 shadow-2xl">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-sm font-bold text-[#3B2818]">
                  เลือกสิ่งก่อสร้าง &amp; ของตกแต่งฟาร์ม
                </p>
                <span className="text-xs text-[#7A5E42] tabular-nums">
                  · บ้าน Lv.{houseLevel} · คอก {penCount}/{maxPens} · สิ่งปลูกสร้าง {nonPlotBuildingCount}/{maxBuildings}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsBuildMenuOpen(false);
                  onSelectBuildKind(null);
                }}
                className="rounded-lg p-1 text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
                aria-label="ปิดเมนูสร้างของ"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              data-hud-scrollable="true"
              className="grid max-h-[38vh] overflow-y-auto pr-1 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2"
            >
              {BUILDING_ORDER.map((kind) => {
                const def = BUILDINGS[kind];
                const isSelected = buildKind === kind;
                const isHouseFull = kind === 'house' && houseCount >= 1;
                const isPenFull = kind === 'pen' && penCount >= maxPens;
                const isBuildingCapFull =
                  kind !== 'plot' &&
                  kind !== 'house' &&
                  nonPlotBuildingCount >= maxBuildings;
                const cannotAfford = def.price > 0 && coins < def.price;
                const disabled = isHouseFull || isPenFull || isBuildingCapFull;

                const catBadge =
                  def.category === 'buff'
                    ? { label: 'บัฟฟาร์ม', cls: 'bg-purple-100 text-purple-900' }
                    : def.category === 'decor'
                    ? { label: 'ตกแต่ง', cls: 'bg-amber-100 text-amber-900' }
                    : { label: 'เกษตร', cls: 'bg-emerald-100 text-emerald-900' };

                return (
                  <button
                    key={kind}
                    type="button"
                    disabled={disabled}
                    onClick={() => onSelectBuildKind(isSelected ? null : kind)}
                    className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                      disabled
                        ? 'border-stone-200 bg-stone-50 text-stone-400 cursor-not-allowed'
                        : isSelected
                        ? 'border-amber-600 bg-amber-50 ring-2 ring-amber-400/70 cursor-pointer'
                        : 'border-[#E6D6C0] bg-[#FAF4EA] hover:bg-[#F3E7D4] cursor-pointer'
                    }`}
                  >
                    <div className="flex w-full items-center gap-2">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E5D2B5] bg-white">
                        <BuildingPreviewIcon kind={kind} size={26} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display text-xs font-bold text-[#3B2818] truncate">
                            {def.nameTh}
                          </span>
                          <span
                            className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                              cannotAfford ? 'text-rose-700' : 'text-amber-800'
                            }`}
                          >
                            {kind === 'house' ? `${houseCount}/1` : `${def.price}฿`}
                          </span>
                        </div>
                        <span className={`inline-block rounded px-1.5 py-0.2 text-[9px] font-bold ${catBadge.cls}`}>
                          {catBadge.label}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[10px] leading-snug text-[#6F553C]">
                      {isHouseFull
                        ? 'คลิกที่บ้านเพื่ออัปเกรดไม่จำกัดเลเวล'
                        : isPenFull
                        ? `คอกครบ ${maxPens}/${maxPens} (อัปบ้านเพิ่ม)`
                        : isBuildingCapFull
                        ? `เต็มโควต้าสิ่งปลูกสร้าง (${maxBuildings}) อัปบ้านเพิ่ม`
                        : def.descriptionTh}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Floating Money & Warning Popups anchored above Quick Farm Actions */}
        <div className="relative h-0 w-full">
          {popups
            .filter((p) => p.targetId === 'quick-actions-hud')
            .map((p) => (
              <div
                key={p.id}
                className={`pointer-events-none absolute right-2 -top-8 z-50 whitespace-nowrap rounded-xl px-3 py-1 text-xs font-extrabold shadow-lg animate-float-up tabular-nums ${
                  p.tone === 'coin'
                    ? 'bg-amber-400 text-amber-950 border-2 border-amber-200 text-sm'
                    : p.tone === 'water'
                    ? 'bg-sky-500 text-white'
                    : p.tone === 'warn'
                    ? 'bg-rose-600 text-white'
                    : 'bg-emerald-600 text-white'
                }`}
              >
                {p.text}
              </div>
            ))}
        </div>

        <div className="pointer-events-auto w-[256px] rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/90 p-2.5 shadow-xl">
          {/* Header + Seed Chooser for Plant All */}
          <div className="mb-2 flex items-center justify-between gap-1.5">
            <span className="font-display text-[11px] font-bold text-[#3B2818] whitespace-nowrap">
              คำสั่งด่วน &amp; ก่อสร้าง
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="เลือกเมล็ดสำหรับปลูกทั้งหมด">
              {CROP_ORDER.map((cid) => {
                const active = plantAllCropId === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onSelectPlantAllCrop(cid)}
                    title={`เลือก${CROPS[cid].nameTh} (${CROPS[cid].seedPrice}฿/แปลง)`}
                    className={`inline-flex items-center gap-0.5 rounded-lg border px-1.5 py-0.5 text-[10px] font-semibold transition-all cursor-pointer tabular-nums ${
                      active
                        ? 'border-amber-600 bg-amber-100 text-amber-950 shadow-2xs'
                        : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#F3E7D4]'
                    }`}
                  >
                    <SeedPacketIcon cropId={cid} size={13} />
                    <span>{CROPS[cid].seedPrice}฿</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Farm Actions + Build Button */}
          <div className="flex flex-col gap-1.5">
            {/* 1. Plant All */}
            <button
              type="button"
              disabled={emptyPlotsCount === 0}
              onClick={() => onPlantAll(plantAllCropId)}
              className={`flex w-full min-h-[34px] items-center justify-between gap-2 rounded-xl px-3 py-1 text-xs font-semibold transition-all tabular-nums ${
                emptyPlotsCount === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : coins < totalPlantCost
                  ? 'border border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100 cursor-pointer'
                  : 'bg-[#5C3D24] text-white hover:bg-[#4A301C] shadow-xs cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Sprout className="h-3.5 w-3.5 shrink-0" />
                <span>ปลูกทั้งหมด ({emptyPlotsCount})</span>
              </span>
              <span className="text-[11px] opacity-90 whitespace-nowrap">
                {emptyPlotsCount > 0 ? `${totalPlantCost.toLocaleString('th-TH')}฿` : 'เต็ม'}
              </span>
            </button>

            {/* 2. Water All */}
            <button
              type="button"
              disabled={needsWaterCount === 0}
              onClick={onWaterAll}
              className={`flex w-full min-h-[34px] items-center justify-between gap-2 rounded-xl px-3 py-1 text-xs font-semibold transition-all tabular-nums ${
                needsWaterCount === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : 'bg-sky-600 text-white hover:bg-sky-700 shadow-xs cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Droplets className="h-3.5 w-3.5 shrink-0" />
                <span>รดน้ำทั้งหมด</span>
              </span>
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                {needsWaterCount} แปลง
              </span>
            </button>

            {/* 3. Harvest All */}
            <button
              type="button"
              disabled={readyHarvestCount === 0}
              onClick={onHarvestAll}
              className={`flex w-full min-h-[34px] items-center justify-between gap-2 rounded-xl px-3 py-1 text-xs font-semibold transition-all tabular-nums ${
                readyHarvestCount === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Package className="h-3.5 w-3.5 shrink-0" />
                <span>เก็บผักทั้งหมด ({readyHarvestCount})</span>
              </span>
              <span className="text-[11px] font-bold whitespace-nowrap">
                {readyHarvestCount > 0 ? `+${readyHarvestCount}` : '0'}
              </span>
            </button>

            {/* 4. Collect All Pet Products */}
            <button
              type="button"
              disabled={readyPets.length === 0}
              onClick={onCollectAllPets}
              title="เก็บผลผลิตจากสัตว์เลี้ยงทุกตัวในฟาร์มพร้อมรับเงินทันที"
              className={`flex w-full min-h-[34px] items-center justify-between gap-2 rounded-xl px-3 py-1 text-xs font-bold transition-all tabular-nums ${
                readyPets.length === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 text-amber-950 hover:from-amber-400 hover:to-orange-400 shadow-sm cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <PawPrint className="h-3.5 w-3.5 shrink-0" />
                <span>เก็บของสัตว์ทั้งหมด ({readyPets.length})</span>
              </span>
              <span className="text-[10px] font-extrabold whitespace-nowrap">
                {penCount === 0
                  ? 'สร้างคอกก่อน'
                  : readyPets.length > 0
                  ? `+${readyPetPayout.toLocaleString('th-TH')}฿`
                  : 'รอผลิต'}
              </span>
            </button>

            <div className="my-0.5 h-px bg-[#DFCBB0]" aria-hidden="true" />

            {/* 5. Build Toggle */}
            <button
              type="button"
              onClick={toggleBuildMenu}
              className={`flex w-full min-h-[36px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                isBuildMenuOpen || buildKind
                  ? 'bg-amber-500 text-amber-950 shadow-xs'
                  : 'border border-[#8B5E3C] bg-[#5C3D24] text-white hover:bg-[#4A301C]'
              }`}
            >
              <Hammer className="h-3.5 w-3.5" />
              <span>{isBuildMenuOpen ? 'ปิดเมนูก่อสร้าง' : 'ก่อสร้าง & ตกแต่งฟาร์ม'}</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};

const PopupChip: React.FC<{ popup: FloatingPopup }> = ({ popup }) => (
  <div
    className={`pointer-events-none whitespace-nowrap rounded-lg px-2 py-0.5 text-[11px] font-bold shadow-md animate-float-up ${
      popup.tone === 'coin'
        ? 'bg-amber-400 text-amber-950'
        : popup.tone === 'water'
        ? 'bg-sky-500 text-white'
        : popup.tone === 'harvest'
        ? 'bg-emerald-500 text-white'
        : popup.tone === 'warn'
        ? 'bg-rose-600 text-white'
        : 'bg-[#FFFDF7] text-[#3F2E21] border border-[#D8C3A5]'
    }`}
  >
    {popup.text}
  </div>
);
