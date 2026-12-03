import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Expand,
  Flame,
  Gift,
  Hammer,
  Hand,
  Home,
  MapPin,
  Package,
  PawPrint,
  Sparkles,
  Sprout,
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
  getWorldLayout,
  isTileUnlocked,
  isTileWalkable,
  normalizeRarity,
} from '../types/game';
import { AnimalSprite } from './AnimalArtwork';
import { CharacterWithCosmetics } from './CharacterAuraOverlay';
import { CropIcon, CropStageVisual, SeedPacketIcon } from './CropArtwork';
import { FarmThreeGround, FarmThreeGroundHandle } from './FarmThreeGround';
import {
  AnimalPenSprite,
  AnimalProductIcon,
  BuildingPreviewIcon,
  DungeonPortalSprite,
  FarmHouseSprite,
  FarmStallSprite,
  FenceSprite,
  FruitIcon,
  FruitTreeSprite,
  GardenLampSprite,
  NpcCustomerSprite,
  PetShrineSprite,
  RanchPavilionSprite,
  SacredFountainSprite,
  WarehouseSprite,
  WindmillSprite,
} from './WorldArtwork';

interface GridFarmMapProps {
  character: CharacterConfig;
  equippedAura?: CharacterAuraId | null;
  equippedTitle?: CosmicTitleId | null;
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
  nextNpcAtMs: number;
  lastNpcRewardNote: string | null;
  activeTool: ActiveTool;
  plantAllCropId: CropId;
  buildKind: BuildItemKind | null;
  quickPickerEntityId: string | null;
  popups: FloatingPopup[];
  isAnyModalOpen: boolean;
  onSelectTool: (tool: ActiveTool) => void;
  onSelectPlantAllCrop: (cropId: CropId) => void;
  onSelectBuildKind: (kind: BuildItemKind | null) => void;
  onWalkToTile: (row: number, col: number) => void;
  onWalkToZone: (zone: 'FARM' | 'RANCH' | 'DUNGEON') => void;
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
  onOpenDungeon: () => void;
}

const TILE_PX = 54;

interface RoamPoint {
  dx: number;
  dy: number;
  flip: boolean;
}

export const GridFarmMap: React.FC<GridFarmMapProps> = ({
  character,
  equippedAura = null,
  equippedTitle = null,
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
  nextNpcAtMs,
  lastNpcRewardNote,
  activeTool,
  plantAllCropId,
  buildKind,
  quickPickerEntityId,
  popups,
  isAnyModalOpen,
  onSelectTool,
  onSelectPlantAllCrop,
  onSelectBuildKind,
  onWalkToTile,
  onWalkToZone,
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
  onOpenDungeon,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldLayerRef = useRef<HTMLDivElement | null>(null);
  const threeGroundRef = useRef<FarmThreeGroundHandle | null>(null);
  const cameraRef = useRef<{ x: number; y: number; initialized: boolean }>({
    x: 0,
    y: 0,
    initialized: false,
  });
  const playerPosRef = useRef(playerPos);
  playerPosRef.current = playerPos;
  const hasSpeedAura = Boolean(equippedAura);
  const camSpeedRef = useRef(hasSpeedAura ? 0.22 : 0.14);
  camSpeedRef.current = hasSpeedAura ? 0.22 : 0.14;

  const layout = useMemo(() => getWorldLayout(farmSize), [farmSize]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const [hoverTile, setHoverTile] = useState<{ row: number; col: number } | null>(null);
  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState<boolean>(false);
  const [roamPositions, setRoamPositions] = useState<Record<string, RoamPoint>>({});
  const [meadowRoamPositions, setMeadowRoamPositions] = useState<Record<string, RoamPoint>>({});
  const [npcWalkPhase, setNpcWalkPhase] = useState<'ENTERING' | 'WAITING'>('ENTERING');
  const [isNpcOrderOpen, setIsNpcOrderOpen] = useState<boolean>(false);

  // Smooth rAF Camera Follow centered on playerPos, clamped to dynamic infinite world bounds
  useEffect(() => {
    let rafId = 0;

    const tickCamera = () => {
      const vp = viewportRef.current;
      const worldEl = worldLayerRef.current;
      if (vp && worldEl) {
        const vw = vp.clientWidth;
        const vh = vp.clientHeight;
        const p = playerPosRef.current;
        const l = layoutRef.current;

        const minCamX = l.worldMinCol * TILE_PX;
        const maxCamX = (l.worldMaxCol + 1) * TILE_PX;
        const worldWidth = maxCamX - minCamX;

        const minCamY = l.worldMinRow * TILE_PX;
        const maxCamY = (l.worldMaxRow + 1) * TILE_PX;
        const worldHeight = maxCamY - minCamY;

        const focusX = (p.col + 0.5) * TILE_PX;
        const focusY = (p.row + 0.5) * TILE_PX;

        const targetX =
          worldWidth <= vw
            ? minCamX - (vw - worldWidth) / 2
            : Math.max(minCamX, Math.min(maxCamX - vw, focusX - vw / 2));

        const targetY =
          worldHeight <= vh
            ? minCamY - (vh - worldHeight) / 2
            : Math.max(minCamY, Math.min(maxCamY - vh, focusY - vh / 2));

        const cam = cameraRef.current;
        if (!cam.initialized) {
          cam.x = targetX;
          cam.y = targetY;
          cam.initialized = true;
        } else {
          const dx = targetX - cam.x;
          const dy = targetY - cam.y;
          const lerp = camSpeedRef.current;
          cam.x = Math.abs(dx) < 0.35 ? targetX : cam.x + dx * lerp;
          cam.y = Math.abs(dy) < 0.35 ? targetY : cam.y + dy * lerp;
        }

        worldEl.style.transform = `translate3d(${-cam.x.toFixed(2)}px, ${-cam.y.toFixed(2)}px, 0)`;
        threeGroundRef.current?.syncCamera(cam.x, cam.y);
      }
      rafId = window.requestAnimationFrame(tickCamera);
    };

    rafId = window.requestAnimationFrame(tickCamera);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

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

  // Keyboard WASD / Arrow movement across all 3 zones (paused while modals open)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnyModalOpen) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      let dr = 0;
      let dc = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.code === 'KeyW') dr = -1;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.code === 'KeyS') dr = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.code === 'KeyA') dc = -1;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.code === 'KeyD') dc = 1;
      else return;

      e.preventDefault();
      onWalkToTile(playerPos.row + dr, playerPos.col + dc);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAnyModalOpen, playerPos.row, playerPos.col, onWalkToTile]);

  // Build lookup set of occupied tiles for fast placement validation (Left Zone)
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
        if (!isTileUnlocked(r, c, farmSize)) return false;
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
  const maxPens = getHouseMaxPens(houseLevel);
  const nonPlotBuildingCount = useMemo(
    () => mapEntities.filter((e) => e.kind !== 'plot' && e.kind !== 'house').length,
    [mapEntities]
  );
  const maxBuildings = getHouseMaxBuildings(houseLevel);

  // Animals roaming inside built 2x2 Animal Pens (Left Zone)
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

  const roamingKeysSignature = roamingAnimals.map((a) => a.key).join('|');
  useEffect(() => {
    if (roamingAnimals.length === 0) return;

    const pickRandomPoint = (prev?: RoamPoint): RoamPoint => {
      const dx = 8 + Math.round(Math.random() * 54);
      const dy = 16 + Math.round(Math.random() * 44);
      return {
        dx,
        dy,
        flip: prev ? dx < prev.dx : Math.random() < 0.5,
      };
    };

    setRoamPositions((prev) => {
      const next = { ...prev };
      roamingAnimals.forEach((item) => {
        if (!next[item.key]) next[item.key] = pickRandomPoint();
      });
      return next;
    });

    const interval = window.setInterval(() => {
      setRoamPositions((prev) => {
        const next: Record<string, RoamPoint> = {};
        roamingAnimals.forEach((item) => {
          const current = prev[item.key];
          next[item.key] =
            !current || Math.random() < 0.65 ? pickRandomPoint(current) : current;
        });
        return next;
      });
    }, 1700);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roamingKeysSignature, penCount]);

  // Animals roaming freely in Middle Zone Ranch Meadow (cols 17..24, rows 9..11 & 4..5 sides)
  const meadowAnimals = useMemo(() => {
    const list: Array<{
      key: string;
      pet?: OffspringAnimal;
      breeder?: BreederAnimal;
    }> = [];
    if (fatherBreeder) list.push({ key: `meadow-${fatherBreeder.id}`, breeder: fatherBreeder });
    if (motherBreeder) list.push({ key: `meadow-${motherBreeder.id}`, breeder: motherBreeder });
    pets.slice(0, 6).forEach((pet) => list.push({ key: `meadow-${pet.id}`, pet }));
    return list;
  }, [fatherBreeder, motherBreeder, pets]);

  const meadowSignature = meadowAnimals.map((m) => m.key).join('|');
  useEffect(() => {
    if (meadowAnimals.length === 0) return;

    const pickMeadowPoint = (prev?: RoamPoint): RoamPoint => {
      const dx = Math.round(Math.random() * (7.2 * TILE_PX));
      const dy = Math.round(Math.random() * (2.6 * TILE_PX));
      return {
        dx,
        dy,
        flip: prev ? dx < prev.dx : Math.random() < 0.5,
      };
    };

    setMeadowRoamPositions((prev) => {
      const next = { ...prev };
      meadowAnimals.forEach((item) => {
        if (!next[item.key]) next[item.key] = pickMeadowPoint();
      });
      return next;
    });

    const interval = window.setInterval(() => {
      setMeadowRoamPositions((prev) => {
        const next: Record<string, RoamPoint> = {};
        meadowAnimals.forEach((item) => {
          const current = prev[item.key];
          next[item.key] =
            !current || Math.random() < 0.65 ? pickMeadowPoint(current) : current;
        });
        return next;
      });
    }, 2000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meadowSignature]);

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
  const cropPriceMultiplier = buildingBuffs.cropSellMultiplier;

  const expansionCost = useMemo(
    () => getExpansionCost(expansionLevel, farmSize),
    [expansionLevel, farmSize]
  );

  const canExpand =
    materials.plank >= expansionCost.planks &&
    materials.peg >= expansionCost.pegs &&
    coins >= expansionCost.coins;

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

  const npcTargetTile = useMemo(
    () => ({
      row: layout.marketStall.row,
      col: layout.marketStall.col + 1,
    }),
    [layout.marketStall.row, layout.marketStall.col]
  );
  const npcStartCol = layout.npcStartCol;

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

  const resolveTileFromPointer = (clientX: number, clientY: number) => {
    const vp = viewportRef.current;
    if (!vp) return null;
    const rect = vp.getBoundingClientRect();
    const worldX = clientX - rect.left + cameraRef.current.x;
    const worldY = clientY - rect.top + cameraRef.current.y;
    const col = Math.floor(worldX / TILE_PX);
    const row = Math.floor(worldY / TILE_PX);
    if (
      row < layout.worldMinRow ||
      row > layout.worldMaxRow ||
      col < layout.worldMinCol ||
      col > layout.worldMaxCol
    ) {
      return null;
    }
    return { row, col };
  };

  const walkToPointerTile = (clientX: number, clientY: number) => {
    if (buildKind) return;
    const tile = resolveTileFromPointer(clientX, clientY);
    if (tile && isTileWalkable(tile.row, tile.col, farmSize)) {
      onWalkToTile(tile.row, tile.col);
    }
  };

  const isPlayerInsideArea = (row: number, col: number, size: number) =>
    playerPos.row >= row &&
    playerPos.row < row + size &&
    playerPos.col >= col &&
    playerPos.col < col + size;

  const hoverBuildValid =
    buildKind && hoverTile ? canPlaceAt(hoverTile.row, hoverTile.col, buildKind) : false;
  const hoverWalkable = hoverTile
    ? isTileWalkable(hoverTile.row, hoverTile.col, farmSize)
    : false;

  return (
    <div
      ref={viewportRef}
      className={`relative h-full w-full overflow-hidden bg-[#527C3E] select-none ${
        hoverTile ? (buildKind || hoverWalkable ? 'cursor-pointer' : 'cursor-not-allowed') : ''
      }`}
      onPointerMove={(e) => {
        const tile = resolveTileFromPointer(e.clientX, e.clientY);
        setHoverTile((prev) => {
          if (!tile && !prev) return prev;
          if (tile && prev && tile.row === prev.row && tile.col === prev.col) return prev;
          return tile;
        });
      }}
      onPointerLeave={() => setHoverTile(null)}
      onClick={(e) => {
        onCloseQuickPicker();
        const tile = resolveTileFromPointer(e.clientX, e.clientY);
        if (!tile) return;
        if (buildKind) {
          onPlaceBuilding(tile.row, tile.col, buildKind);
        } else if (isTileWalkable(tile.row, tile.col, farmSize)) {
          onWalkToTile(tile.row, tile.col);
        }
      }}
    >
      {/* Three.js InstancedMesh 3D Ground, Wooden Fences & Outer Forest Layer */}
      <FarmThreeGround ref={threeGroundRef} farmSize={farmSize} tilePx={TILE_PX} />

      {/* Smooth GPU-Translated Interactive Entity & Character Layer */}
      <div
        ref={worldLayerRef}
        className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
        style={{
          width: layout.worldCols * TILE_PX,
          height: layout.worldRows * TILE_PX,
        }}
      >
        {/* O(1) Single Hover / Build Placement Footprint Highlight */}
        {hoverTile && buildKind && (
          <div
            className={`pointer-events-none absolute z-10 rounded-lg border-2 transition-colors ${
              hoverBuildValid
                ? 'border-emerald-300 bg-emerald-400/35'
                : 'border-rose-400 bg-rose-500/40'
            }`}
            style={{
              left: hoverTile.col * TILE_PX + 2,
              top: hoverTile.row * TILE_PX + 2,
              width: BUILDINGS[buildKind].size * TILE_PX - 4,
              height: BUILDINGS[buildKind].size * TILE_PX - 4,
            }}
          />
        )}

        {hoverTile && !buildKind && hoverWalkable && (
          <div
            className="pointer-events-none absolute z-10 rounded-md border border-white/55 bg-white/12"
            style={{
              left: hoverTile.col * TILE_PX + 1,
              top: hoverTile.row * TILE_PX + 1,
              width: TILE_PX - 2,
              height: TILE_PX - 2,
            }}
          />
        )}

        {/* Zone Signposts along the top edge of each zone */}
        <div
          className="pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-xl border border-[#8B5E3C] bg-[#FFFDF7]/94 px-3 py-1 text-xs font-bold text-[#3B2818] shadow-md whitespace-nowrap"
          style={{
            left: (layout.minCol + 2.1) * TILE_PX,
            top: (layout.minRow - 0.9) * TILE_PX,
          }}
        >
          <Home className="h-3.5 w-3.5 text-amber-600" />
          <span>โซนฟาร์มผัก & บ้าน ({farmSize}×{farmSize})</span>
        </div>

        <div
          className="pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-xl border border-[#8B5E3C] bg-[#FFFDF7]/94 px-3 py-1 text-xs font-bold text-[#3B2818] shadow-md whitespace-nowrap"
          style={{ left: (layout.ranchStartCol + 3.2) * TILE_PX, top: 2.6 * TILE_PX }}
        >
          <PawPrint className="h-3.5 w-3.5 text-rose-500" />
          <span>โซนคอกสัตว์ & ผสมพันธุ์</span>
        </div>

        <div
          className="pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-xl border border-[#475569] bg-[#FFFDF7]/94 px-3 py-1 text-xs font-bold text-[#1E293B] shadow-md whitespace-nowrap"
          style={{ left: (layout.dungeonStartCol + 2.4) * TILE_PX, top: 2.6 * TILE_PX }}
        >
          <Flame className="h-3.5 w-3.5 text-purple-600" />
          <span>โซนตลาด NPC & ดันเจียน</span>
        </div>

        {/* Left Zone: Placed 2.5D Structures Layer (Plots, Fruit Trees, 2x2 Pens, 2x2 House) */}
        {mapEntities.map((entity) => {
          const left = entity.col * TILE_PX;
          const top = entity.row * TILE_PX;
          const sizePx = entity.size * TILE_PX;
          const entityPopups = popups.filter((p) => p.targetId === entity.id);
          const isPlayerOverlapping =
            entity.kind !== 'plot' &&
            isPlayerInsideArea(entity.row, entity.col, entity.size);

          return (
            <div
              key={entity.id}
              style={{
                left,
                top,
                width: sizePx,
                height: sizePx,
              }}
              className={`pointer-events-none absolute z-10 transition-opacity duration-150 ${
                isPlayerOverlapping ? 'opacity-65' : 'opacity-100'
              }`}
            >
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

              {entity.kind === 'plot' && (
                <PlotEntityTile
                  entity={entity}
                  nowMs={nowMs}
                  seeds={seeds}
                  selectedSeedCropId={selectedSeedCropId}
                  isQuickPickerOpen={quickPickerEntityId === entity.id}
                  isBuildMode={Boolean(buildKind)}
                  onEntityClick={onEntityClick}
                  onWalkPointer={walkToPointerTile}
                  onQuickPlant={onQuickPlant}
                  onCloseQuickPicker={onCloseQuickPicker}
                />
              )}

              {entity.kind === 'tree' && (
                <FruitTreeEntityTile
                  entity={entity}
                  nowMs={nowMs}
                  growthTimeMultiplier={buildingBuffs.growthTimeMultiplier}
                  isBuildMode={Boolean(buildKind)}
                  onEntityClick={onEntityClick}
                  onWalkPointer={walkToPointerTile}
                />
              )}

              {entity.kind === 'windmill' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="โรงสีแปรรูป (+20% ราคาขายผักทั้งหมด)"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <WindmillSprite />
                </button>
              )}

              {entity.kind === 'fountain' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="บ่อน้ำพุศักดิ์สิทธิ์ (-25% เวลาโตของผักและต้นไม้)"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <SacredFountainSprite />
                </button>
              )}

              {entity.kind === 'shrine' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="รูปปั้นเทพเจ้าสัตว์เลี้ยง (+15% ATK & HP สัตว์เลี้ยงทั้งหมด)"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <PetShrineSprite />
                </button>
              )}

              {entity.kind === 'warehouse' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="โกดังเก็บของ (เพิ่มโบนัสไอเทมจาก NPC ×2)"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <WarehouseSprite />
                </button>
              )}

              {entity.kind === 'fence_wood' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="รั้วไม้ตกแต่ง"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <FenceSprite variant="wood" />
                </button>
              )}

              {entity.kind === 'fence_gold' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="รั้วทองคำตกแต่ง"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <FenceSprite variant="gold" />
                </button>
              )}

              {entity.kind === 'lamp' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onEntityClick(entity.id);
                  }}
                  title="โคมไฟสวนเรืองแสง"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <GardenLampSprite />
                </button>
              )}

              {entity.kind === 'pen' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onGoToRanch();
                  }}
                  title="คลิกเพื่อเปิดหน้าต่างคอกผสมพันธุ์"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <AnimalPenSprite index={entity.row + entity.col} />
                  <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-md bg-[#FFFDF7]/90 px-1.5 py-0.5 text-[10px] font-bold text-[#5C4028] shadow-xs whitespace-nowrap">
                    คอกสัตว์
                  </span>
                </button>
              )}

              {entity.kind === 'house' && (
                <button
                  type="button"
                  disabled={Boolean(buildKind)}
                  onClick={(e) => {
                    e.stopPropagation();
                    walkToPointerTile(e.clientX, e.clientY);
                    onOpenHouseModal();
                  }}
                  title="คลิกที่บ้านเพื่ออัปเกรดเลเวลไม่จำกัด"
                  className={`relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-1 focus:outline-none ${
                    buildKind ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                >
                  <FarmHouseSprite level={houseLevel} />
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-md border border-amber-300 bg-[#FFFDF7] px-2 py-0.5 text-[10px] font-bold text-[#3B2818] shadow-xs whitespace-nowrap tabular-nums">
                    <Home className="h-3 w-3 text-amber-600" />
                    <span>บ้าน Lv.{houseLevel}</span>
                  </span>
                </button>
              )}
            </div>
          );
        })}

        {/* Middle Zone: Ranch Breeding Pavilion (Clickable -> Opens Breeding Modal) */}
        <div
          style={{
            left: layout.ranchPavilion.col * TILE_PX,
            top: layout.ranchPavilion.row * TILE_PX,
            width: layout.ranchPavilion.size * TILE_PX,
            height: layout.ranchPavilion.size * TILE_PX,
          }}
          className={`pointer-events-none absolute z-10 transition-opacity duration-150 ${
            isPlayerInsideArea(
              layout.ranchPavilion.row,
              layout.ranchPavilion.col,
              layout.ranchPavilion.size
            )
              ? 'opacity-65'
              : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkToPointerTile(e.clientX, e.clientY);
              onGoToRanch();
            }}
            title="คลิกเพื่อเปิดโรงผสมพันธุ์สัตว์"
            className="pointer-events-auto relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-1 focus:outline-none"
          >
            <RanchPavilionSprite />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md border border-rose-300 bg-[#FFFDF7] px-2 py-0.5 text-[10px] font-bold text-rose-900 shadow-xs whitespace-nowrap">
              โรงผสมพันธุ์สัตว์
            </span>
          </button>
        </div>

        {/* Middle Zone: Roaming Animals in the Open Meadow */}
        {meadowAnimals.map((item) => {
          const point = meadowRoamPositions[item.key] ?? { dx: 60, dy: 30, flip: false };
          const baseLeft = (layout.ranchStartCol + 0.8) * TILE_PX;
          const baseTop = 9 * TILE_PX;
          const species = item.pet ? item.pet.species : item.breeder!.species;
          const rarity = item.pet ? normalizeRarity(item.pet.rarity) : undefined;
          const label = item.pet ? item.pet.name : item.breeder!.name;
          const spriteSize =
            rarity === 'godSSS' ? 62 : rarity === 'godSS' ? 54 : rarity === 'godS' ? 48 : 40;
          const hasCosmicAura =
            rarity === 'godS' || rarity === 'godSS' || rarity === 'godSSS';

          return (
            <div
              key={item.key}
              style={{
                left: baseLeft,
                top: baseTop,
                transform: `translate3d(${point.dx}px, ${point.dy}px, 0)`,
                transition: 'transform 1.9s ease-in-out',
              }}
              className="pointer-events-none absolute z-20 w-14 h-14 flex items-center justify-center"
            >
              {hasCosmicAura && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2"
                  style={{ transform: 'translateX(-50%) rotateX(64deg)' }}
                >
                  <div
                    className={`rounded-full animate-aura-spin ${
                      rarity === 'godSSS'
                        ? 'h-14 w-14 p-[3px] shadow-[0_0_18px_rgba(236,72,153,0.95)]'
                        : rarity === 'godSS'
                        ? 'h-12 w-12 border-[3px] border-purple-400 bg-purple-500/20 shadow-[0_0_14px_rgba(168,85,247,0.9)]'
                        : 'h-11 w-11 border-[3px] border-yellow-300 bg-amber-300/20 shadow-[0_0_12px_rgba(250,204,21,0.9)]'
                    }`}
                    style={
                      rarity === 'godSSS'
                        ? {
                            background:
                              'conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #8b5cf6, #ec4899, #f43f5e)',
                          }
                        : undefined
                    }
                  />
                </div>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (item.pet) {
                    onOpenPetManager(item.pet.id);
                  } else {
                    onGoToRanch();
                  }
                }}
                title={label}
                className="pointer-events-auto relative flex h-12 w-12 items-center justify-center cursor-pointer focus:outline-none"
              >
                <div
                  style={{
                    transform: point.flip ? 'scaleX(-1)' : 'scaleX(1)',
                    transition: 'transform 200ms ease',
                  }}
                >
                  <AnimalSprite
                    species={species}
                    size={spriteSize}
                    rarity={rarity}
                    isBaby={Boolean(item.pet)}
                    className="animate-sway"
                  />
                </div>
              </button>
            </div>
          );
        })}

        {/* Left Zone: Roaming Animals inside Built 2x2 Animal Pens */}
        {roamingAnimals.map((item) => {
          const point = roamPositions[item.key] ?? { dx: 24, dy: 28, flip: false };
          const baseLeft = item.pen.col * TILE_PX;
          const baseTop = item.pen.row * TILE_PX;

          if (item.pet) {
            const pet = item.pet;
            const petReward = getPetProductReward(pet, houseLevel, equippedTitle);
            const petLvl = pet.level ?? 1;
            const normRarity = normalizeRarity(pet.rarity);
            const spriteSize =
              normRarity === 'godSSS'
                ? 58
                : normRarity === 'godSS'
                ? 50
                : normRarity === 'godS'
                ? 44
                : 38;
            const hasCosmicAura =
              normRarity === 'godS' || normRarity === 'godSS' || normRarity === 'godSSS';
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
                className="pointer-events-none absolute z-30 w-12 h-12 flex items-center justify-center"
              >
                {hasCosmicAura && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-0.5 left-1/2"
                    style={{ transform: 'translateX(-50%) rotateX(64deg)' }}
                  >
                    <div
                      className={`rounded-full animate-aura-spin ${
                        normRarity === 'godSSS'
                          ? 'h-14 w-14 p-[3px] shadow-[0_0_18px_rgba(236,72,153,0.95)]'
                          : normRarity === 'godSS'
                          ? 'h-12 w-12 border-[3px] border-purple-400 bg-purple-500/20 shadow-[0_0_14px_rgba(168,85,247,0.9)]'
                          : 'h-10 w-10 border-[3px] border-yellow-300 bg-amber-300/20 shadow-[0_0_12px_rgba(250,204,21,0.9)]'
                      }`}
                      style={
                        normRarity === 'godSSS'
                          ? {
                              background:
                                'conic-gradient(from 0deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #8b5cf6, #ec4899, #f43f5e)',
                            }
                          : undefined
                      }
                    />
                  </div>
                )}

                {petPopups.map((p) => (
                  <div
                    key={p.id}
                    className="pointer-events-none absolute left-1/2 -top-4 z-50 whitespace-nowrap rounded-lg bg-emerald-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-float-up"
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
                    className="pointer-events-auto absolute -top-5 left-1/2 -translate-x-1/2 z-40 flex h-6 w-6 items-center justify-center rounded-full border border-amber-400 bg-[#FFFDF7] shadow-md animate-bob-soft cursor-pointer hover:scale-110 transition-transform"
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
                  title={`${pet.name} (${normRarity} · Lv.${petLvl}) · คลิกเพื่ออัปเกรดหรือจัดการ`}
                  className="pointer-events-auto relative flex h-12 w-12 items-center justify-center cursor-pointer focus:outline-none group"
                >
                  <div
                    style={{
                      transform: point.flip ? 'scaleX(-1)' : 'scaleX(1)',
                      transition: 'transform 200ms ease',
                    }}
                  >
                    <AnimalSprite
                      species={pet.species}
                      size={spriteSize}
                      rarity={normRarity}
                      isBaby
                      className="animate-sway"
                    />
                  </div>
                  <span
                    className={`pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded px-1 text-[8px] font-bold whitespace-nowrap tabular-nums ${
                      normRarity === 'godSSS'
                        ? 'bg-gradient-to-r from-rose-600 via-amber-500 to-violet-600 text-white shadow-xs'
                        : normRarity === 'godSS'
                        ? 'bg-purple-800 text-purple-100'
                        : normRarity === 'godS'
                        ? 'bg-amber-500 text-amber-950'
                        : 'bg-[#3B2818]/85 text-amber-200'
                    }`}
                  >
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

        {/* Right Zone: Farm Market Stall */}
        <div
          className={`pointer-events-none absolute z-10 flex flex-col items-center justify-center transition-opacity duration-150 ${
            isPlayerInsideArea(
              layout.marketStall.row,
              layout.marketStall.col,
              layout.marketStall.size
            )
              ? 'opacity-65'
              : 'opacity-100'
          }`}
          style={{
            left: layout.marketStall.col * TILE_PX,
            top: layout.marketStall.row * TILE_PX - 6,
            width: TILE_PX,
            height: TILE_PX,
          }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkToPointerTile(e.clientX, e.clientY);
              if (npcCustomer) {
                setIsNpcOrderOpen((prev) => !prev);
              }
            }}
            className="pointer-events-auto flex flex-col items-center cursor-pointer focus:outline-none"
            title="แผงขายของ NPC"
          >
            <FarmStallSprite size={48} />
            <span className="-mt-1 rounded bg-[#FFFDF7]/95 px-1.5 py-0.5 text-[9px] font-bold text-[#5C4028] shadow-xs whitespace-nowrap">
              แผงขายของ NPC
            </span>
          </button>
        </div>

        {/* Right Zone: Dungeon Portal Arch (Clickable -> Opens Dungeon Modal) */}
        <div
          style={{
            left: layout.dungeonPortal.col * TILE_PX,
            top: layout.dungeonPortal.row * TILE_PX,
            width: layout.dungeonPortal.size * TILE_PX,
            height: layout.dungeonPortal.size * TILE_PX,
          }}
          className={`pointer-events-none absolute z-10 transition-opacity duration-150 ${
            isPlayerInsideArea(
              layout.dungeonPortal.row,
              layout.dungeonPortal.col,
              layout.dungeonPortal.size
            )
              ? 'opacity-65'
              : 'opacity-100'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              walkToPointerTile(e.clientX, e.clientY);
              onOpenDungeon();
            }}
            title="คลิกเพื่อเข้าสู่ดันเจียนต่อสู้บอส 4 ระดับ"
            className="pointer-events-auto relative h-full w-full p-0.5 cursor-pointer transition-transform hover:-translate-y-1 focus:outline-none"
          >
            <DungeonPortalSprite />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-md border border-purple-400 bg-[#1E1B4B] px-2 py-0.5 text-[10px] font-bold text-amber-200 shadow-md whitespace-nowrap">
              ทางเข้าดันเจียน
            </span>
          </button>
        </div>

        {/* Right Zone: Walking AI NPC Customer stopping at the Market Stall */}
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

        {/* Player Character Sprite rendered cleanly IN FRONT of all buildings/structures */}
        <div
          className={`pointer-events-none absolute z-40 transition-all ease-out ${
            hasSpeedAura ? 'duration-[95ms]' : 'duration-150'
          }`}
          style={{
            left: playerPos.col * TILE_PX - 4,
            top: playerPos.row * TILE_PX - 12,
            width: TILE_PX + 8,
            height: TILE_PX + 8,
          }}
        >
          {popups
            .filter((p) => p.targetId === 'player-hud')
            .map((p) => (
              <div
                key={p.id}
                className={`pointer-events-none absolute left-1/2 -top-14 -translate-x-1/2 z-50 whitespace-nowrap rounded-xl px-2.5 py-1 text-xs font-extrabold shadow-lg animate-float-up ${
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
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0.5 left-1/2 h-3 w-8 -translate-x-1/2 rounded-full bg-black/25 ring-2 ring-white/65"
          />
          <div className="relative drop-shadow-[0_4px_6px_rgba(0,0,0,0.38)]">
            <CharacterWithCosmetics
              character={character}
              size={TILE_PX + 8}
              equippedAura={equippedAura}
              equippedTitle={equippedTitle}
              showNameplate
            />
          </div>
        </div>
      </div>

      {/* Floating Bottom-Left/Center Tool & Action Dock */}
      <div
        className="pointer-events-none absolute bottom-3 left-3 right-3 sm:right-[272px] z-30 flex flex-col items-start sm:items-center gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Anchored NPC Order Popover Card */}
        {isNpcOrderOpen && npcCustomer && npcOrderDetails && (
          <div className="pointer-events-auto w-[340px] max-w-full rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7]/96 p-4 shadow-2xl">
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

        {/* Anchored Floating Build Drawer */}
        {isBuildMenuOpen && (
          <div className="pointer-events-auto w-full max-w-4xl rounded-2xl border border-amber-300 bg-[#FFFDF7]/96 p-3.5 shadow-2xl">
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

            <div className="grid max-h-[42vh] overflow-y-auto pr-1 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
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

        {/* Translucent Floating Bottom Tool & Action Dock */}
        <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-2xl border border-[#DFCBB0]/95 bg-[#FFFDF7]/94 px-3 py-2 shadow-xl">
          {/* Primary Tools */}
          <button
            type="button"
            onClick={() => {
              onSelectBuildKind(null);
              setIsBuildMenuOpen(false);
              onSelectTool('SMART');
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              !buildKind && activeTool === 'SMART'
                ? 'border-[#8B5E3C] bg-[#5C3D24] text-white'
                : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F2E7D6]'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            <span>มือ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectBuildKind(null);
              setIsBuildMenuOpen(false);
              onSelectTool('WATER');
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              !buildKind && activeTool === 'WATER'
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-sky-50'
            }`}
          >
            <Droplets className="h-3.5 w-3.5" />
            <span>รดน้ำ</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectBuildKind(null);
              setIsBuildMenuOpen(false);
              onSelectTool('HARVEST');
            }}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              !buildKind && activeTool === 'HARVEST'
                ? 'border-emerald-700 bg-emerald-600 text-white'
                : 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-emerald-50'
            }`}
          >
            <Sprout className="h-3.5 w-3.5" />
            <span>เก็บ</span>
          </button>

          <div className="h-6 w-px bg-[#DFCBB0] shrink-0" aria-hidden="true" />

          {/* Seed Hotbar */}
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
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'border-amber-600 bg-amber-100 text-amber-950 ring-2 ring-amber-400/70'
                    : count > 0
                    ? 'border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#F3E7D4]'
                    : 'border-stone-200 bg-stone-50 text-stone-400 hover:bg-stone-100'
                }`}
              >
                <SeedPacketIcon cropId={cropId} size={18} />
                <span className="hidden sm:inline">{crop.nameTh}</span>
                <span className="tabular-nums rounded bg-white/90 px-1.5 py-0.5 text-[11px] text-[#4A3525]">
                  {count}
                </span>
              </button>
            );
          })}

          <div className="h-6 w-px bg-[#DFCBB0] shrink-0" aria-hidden="true" />

          {/* Build Mode Button */}
          <button
            type="button"
            onClick={toggleBuildMenu}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isBuildMenuOpen
                ? 'bg-amber-500 text-amber-950 shadow-xs'
                : 'border border-[#8B5E3C] bg-[#5C3D24] text-white hover:bg-[#4A301C]'
            }`}
          >
            <Hammer className="h-3.5 w-3.5" />
            <span>สร้างของ</span>
          </button>

          {/* Infinite Land Expansion Button with Next Size & Scaling Cost */}
          <button
            type="button"
            onClick={onExpandLand}
            title={`ขยายพื้นที่ฟาร์ม (${farmSize}×${farmSize} → ${expansionCost.nextFarmSize}×${expansionCost.nextFarmSize}) · ไม้ ${materials.plank}/${expansionCost.planks} · หมุด ${materials.peg}/${expansionCost.pegs} · เงิน ${coins.toLocaleString('th-TH')}/${expansionCost.coins.toLocaleString('th-TH')}฿`}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
              canExpand
                ? 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                : 'bg-amber-50 text-amber-950 border border-amber-300 hover:bg-amber-100'
            }`}
          >
            <Expand className="h-3.5 w-3.5 shrink-0" />
            <span>
              ขยายพื้นที่ {farmSize}×{farmSize}→{expansionCost.nextFarmSize}×{expansionCost.nextFarmSize}
            </span>
            <span
              className={`rounded-lg px-1.5 py-0.5 text-[10px] font-bold ${
                canExpand ? 'bg-black/20 text-white' : 'bg-white text-[#5C4028] border border-amber-200'
              }`}
            >
              ไม้ {materials.plank}/{expansionCost.planks} · หมุด {materials.peg}/{expansionCost.pegs} · {expansionCost.coins.toLocaleString('th-TH')}฿
            </span>
          </button>

          {/* Pet Manager Button */}
          <button
            type="button"
            onClick={() => onOpenPetManager()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
          >
            <PawPrint className="h-3.5 w-3.5 text-amber-700" />
            <span>สัตว์ ({pets.length})</span>
          </button>

          {/* NPC Customer Live Indicator / Trade Trigger */}
          {npcCustomer && npcOrderDetails ? (
            <button
              type="button"
              onClick={() => {
                onWalkToZone('DUNGEON');
                setIsNpcOrderOpen(true);
              }}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                npcOrderDetails.canSell
                  ? 'border-emerald-400 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5 text-amber-600" />
              <span>
                {npcCustomer.persona.nameTh} (+{npcCustomer.totalPrice}฿)
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onWalkToZone('DUNGEON')}
              title={lastNpcRewardNote ?? `ลูกค้า NPC คนถัดไปในอีก ${nextNpcSec} วินาที`}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-2.5 py-1.5 text-[11px] font-medium text-[#5C4028] hover:bg-[#EFE3D2] whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {lastNpcRewardNote ? (
                <>
                  <Gift className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{lastNpcRewardNote}</span>
                </>
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5 text-amber-600" />
                  <span>NPC {nextNpcSec}วิ</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Floating Bottom-Right Quick Farm Actions HUD (Plant All / Water All / Harvest All) */}
      <aside
        aria-label="แผงปุ่มลัดจัดการแปลงผัก"
        className="pointer-events-none absolute bottom-[68px] sm:bottom-3 right-3 z-30 flex flex-col items-end gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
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

        {(cropPriceMultiplier > 1 ||
          buildingBuffs.growthReductionPct > 0 ||
          buildingBuffs.petStatBonusPct > 0 ||
          buildingBuffs.warehouseCount > 0) && (
          <div className="pointer-events-auto max-w-[260px] rounded-xl border border-purple-300 bg-gradient-to-r from-amber-50/95 via-purple-50/95 to-rose-50/95 px-2.5 py-1.5 text-[10px] font-bold text-purple-950 shadow-md space-y-0.5 tabular-nums">
            <div className="flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5 text-fuchsia-600 shrink-0" />
              <span>
                บัฟฟาร์ม: บ้าน+{buildingBuffs.houseIncomePct}%
                {buildingBuffs.windmillBonusPct > 0 ? ` · โรงสี+${buildingBuffs.windmillBonusPct}%` : ''}
                {cropPriceMultiplier > 1 ? ` (ผัก×${cropPriceMultiplier})` : ''}
              </span>
            </div>
            {(buildingBuffs.growthReductionPct > 0 ||
              buildingBuffs.petStatBonusPct > 0 ||
              buildingBuffs.warehouseCount > 0) && (
              <p className="text-[10px] text-[#5C4028]">
                {[
                  buildingBuffs.growthReductionPct > 0
                    ? `น้ำพุ -${buildingBuffs.growthReductionPct}% เวลาโต`
                    : null,
                  buildingBuffs.petStatBonusPct > 0
                    ? `รูปปั้น +${buildingBuffs.petStatBonusPct}% พลังสัตว์`
                    : null,
                  buildingBuffs.warehouseCount > 0 ? 'โกดัง ×2 ไอเทม NPC' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        )}

        <div className="pointer-events-auto w-[256px] rounded-2xl border border-[#DFCBB0]/95 bg-[#FFFDF7]/94 p-2.5 shadow-xl">
          {/* Header + Seed Chooser for Plant All */}
          <div className="mb-2 flex items-center justify-between gap-1.5">
            <span className="font-display text-[11px] font-bold text-[#3B2818] whitespace-nowrap">
              จัดการแปลงผัก &amp; สัตว์ด่วน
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

          {/* 4 Quick Farm & Pet Action Buttons */}
          <div className="flex flex-col gap-1.5">
            {/* 1. Plant All */}
            <button
              type="button"
              disabled={emptyPlotsCount === 0}
              onClick={() => onPlantAll(plantAllCropId)}
              className={`flex w-full min-h-[36px] items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all tabular-nums ${
                emptyPlotsCount === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : coins < totalPlantCost
                  ? 'border border-amber-400 bg-amber-50 text-amber-950 hover:bg-amber-100 cursor-pointer'
                  : 'bg-[#5C3D24] text-white hover:bg-[#4A301C] shadow-xs cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Sprout className="h-3.5 w-3.5 shrink-0" />
                <span>
                  ปลูกทั้งหมด ({emptyPlotsCount})
                </span>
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
              className={`flex w-full min-h-[36px] items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all tabular-nums ${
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

            {/* 3. Harvest All -> Store into Inventory */}
            <button
              type="button"
              disabled={readyHarvestCount === 0}
              onClick={onHarvestAll}
              className={`flex w-full min-h-[36px] items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all tabular-nums ${
                readyHarvestCount === 0
                  ? 'border border-stone-200 bg-stone-100 text-stone-400 cursor-not-allowed'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs cursor-pointer'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <Package className="h-3.5 w-3.5 shrink-0" />
                <span>เก็บเกี่ยวทั้งหมด ({readyHarvestCount})</span>
              </span>
              <span className="text-[11px] font-bold whitespace-nowrap">
                {readyHarvestCount > 0 ? `+${readyHarvestCount} เข้าคลัง` : '0 ชิ้น'}
              </span>
            </button>

            {/* 4. Collect All Pet Products -> Instant Coins + Inventory */}
            <button
              type="button"
              disabled={readyPets.length === 0}
              onClick={onCollectAllPets}
              title="เก็บผลผลิตจากสัตว์เลี้ยงทุกตัวในฟาร์มพร้อมรับเงินทันที"
              className={`flex w-full min-h-[38px] items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all tabular-nums ${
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
          </div>
        </div>
      </aside>
    </div>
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
  onWalkPointer: (clientX: number, clientY: number) => void;
  onQuickPlant: (id: string, cropId: CropId) => void;
  onCloseQuickPicker: () => void;
}> = ({
  entity,
  nowMs,
  seeds,
  isQuickPickerOpen,
  isBuildMode,
  onEntityClick,
  onWalkPointer,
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
          onWalkPointer(e.clientX, e.clientY);
          onEntityClick(entity.id);
        }}
        className={`relative h-full w-full rounded-lg border-2 border-[#6B4123] bg-[#9E6E49] p-0.5 shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer ${
          isBuildMode ? 'pointer-events-none' : 'pointer-events-auto'
        } ${isWatered ? 'bg-[#5C3A24] border-[#3C2415]' : ''}`}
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
  growthTimeMultiplier: number;
  isBuildMode: boolean;
  onEntityClick: (id: string) => void;
  onWalkPointer: (clientX: number, clientY: number) => void;
}> = ({
  entity,
  nowMs,
  growthTimeMultiplier,
  isBuildMode,
  onEntityClick,
  onWalkPointer,
}) => {
  const intervalMs = Math.max(2000, Math.round(FRUIT_TREE_INTERVAL_SEC * growthTimeMultiplier * 1000));
  const readyAt = entity.treeReadyAt ?? nowMs + intervalMs;
  const totalMs = intervalMs;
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
        onWalkPointer(e.clientX, e.clientY);
        onEntityClick(entity.id);
      }}
      title={isReady ? 'คลิกเก็บผลไม้สด!' : `รอผลไม้สุกอีก ${remainingSec} วินาที`}
      className={`relative h-full w-full cursor-pointer transition-transform hover:-translate-y-0.5 focus:outline-none ${
        isBuildMode ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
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
