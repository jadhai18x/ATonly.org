import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  getWorldLayout,
  isTileUnlocked,
  isWithinWorldBounds,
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
  FarmHouseSprite,
  FarmStallSprite,
  FenceSprite,
  FruitIcon,
  FruitTreeSprite,
  GardenLampSprite,
  NpcCustomerSprite,
  PetShrineSprite,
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

const TILE_PX = 54;
const DEFAULT_ZOOM = 1;
const MAX_ZOOM = 2.4;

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
  activeTool,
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
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldLayerRef = useRef<HTMLDivElement | null>(null);
  const threeGroundRef = useRef<FarmThreeGroundHandle | null>(null);
  const cameraRef = useRef<{ x: number; y: number; zoom: number; initialized: boolean }>({
    x: 0,
    y: 0,
    zoom: DEFAULT_ZOOM,
    initialized: false,
  });
  const targetZoomRef = useRef<number>(DEFAULT_ZOOM);
  const pinchRef = useRef<{
    active: boolean;
    lastDist: number;
    suppressClickUntil: number;
  }>({
    active: false,
    lastDist: 0,
    suppressClickUntil: 0,
  });
  const isAnyModalOpenRef = useRef<boolean>(isAnyModalOpen);
  isAnyModalOpenRef.current = isAnyModalOpen;
  const onWalkToTileRef = useRef(onWalkToTile);
  onWalkToTileRef.current = onWalkToTile;

  const playerPosRef = useRef(playerPos);
  playerPosRef.current = playerPos;
  const hasSpeedAura = Boolean(equippedAura);
  const camSpeedRef = useRef(hasSpeedAura ? 0.22 : 0.14);
  camSpeedRef.current = hasSpeedAura ? 0.22 : 0.14;

  const layout = useMemo(() => getWorldLayout(farmSize), [farmSize]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const [zoomDisplayPct, setZoomDisplayPct] = useState<number>(100);
  const [hoverTile, setHoverTile] = useState<{ row: number; col: number } | null>(null);
  const [isBuildMenuOpen, setIsBuildMenuOpen] = useState<boolean>(false);
  const [roamPositions, setRoamPositions] = useState<Record<string, RoamPoint>>({});
  const [meadowRoamPositions, setMeadowRoamPositions] = useState<Record<string, RoamPoint>>({});
  const [npcWalkPhase, setNpcWalkPhase] = useState<'ENTERING' | 'WAITING'>('ENTERING');
  const [isNpcOrderOpen, setIsNpcOrderOpen] = useState<boolean>(false);

  const computeMinZoom = (vw: number, vh: number, l: ReturnType<typeof getWorldLayout>) => {
    const worldW = l.worldCols * TILE_PX;
    const worldH = l.worldRows * TILE_PX;
    if (vw <= 0 || vh <= 0 || worldW <= 0 || worldH <= 0) return 0.35;
    const fitWholeWorld = Math.min(vw / worldW, vh / worldH) * 0.92;
    return Math.max(0.16, Math.min(0.45, fitWholeWorld));
  };

  const applyTargetZoom = (nextZoom: number) => {
    const vp = viewportRef.current;
    const vw = vp ? vp.clientWidth : window.innerWidth;
    const vh = vp ? vp.clientHeight : window.innerHeight;
    const minZoom = computeMinZoom(vw, vh, layoutRef.current);
    const clamped = Math.max(minZoom, Math.min(MAX_ZOOM, nextZoom));
    targetZoomRef.current = clamped;
    setZoomDisplayPct(Math.round(clamped * 100));
  };

  const handleZoomIn = () => {
    applyTargetZoom(targetZoomRef.current * 1.25);
  };

  const handleZoomOut = () => {
    applyTargetZoom(targetZoomRef.current / 1.25);
  };

  const handleZoomReset = () => {
    applyTargetZoom(DEFAULT_ZOOM);
  };

  // Clamp zoom gracefully if world grows/resizes
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const minZ = computeMinZoom(vp.clientWidth, vp.clientHeight, layout);
    if (targetZoomRef.current < minZ) {
      targetZoomRef.current = minZ;
      setZoomDisplayPct(Math.round(minZ * 100));
    }
  }, [layout]);

  // Smooth rAF Camera Follow & Smooth Zoom centered on playerPos, clamped to dynamic infinite world bounds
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
        const cam = cameraRef.current;

        const minZ = computeMinZoom(vw, vh, l);
        const goalZoom = Math.max(minZ, Math.min(MAX_ZOOM, targetZoomRef.current));
        const dz = goalZoom - cam.zoom;
        cam.zoom = Math.abs(dz) < 0.0005 ? goalZoom : cam.zoom + dz * 0.18;

        const viewWorldW = vw / cam.zoom;
        const viewWorldH = vh / cam.zoom;

        const minCamX = l.worldMinCol * TILE_PX;
        const maxCamX = (l.worldMaxCol + 1) * TILE_PX;
        const worldWidth = maxCamX - minCamX;

        const minCamY = l.worldMinRow * TILE_PX;
        const maxCamY = (l.worldMaxRow + 1) * TILE_PX;
        const worldHeight = maxCamY - minCamY;

        const focusX = (p.col + 0.5) * TILE_PX;
        const focusY = (p.row + 0.5) * TILE_PX;

        const targetX =
          worldWidth <= viewWorldW
            ? minCamX - (viewWorldW - worldWidth) / 2
            : Math.max(minCamX, Math.min(maxCamX - viewWorldW, focusX - viewWorldW / 2));

        const targetY =
          worldHeight <= viewWorldH
            ? minCamY - (viewWorldH - worldHeight) / 2
            : Math.max(minCamY, Math.min(maxCamY - viewWorldH, focusY - viewWorldH / 2));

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

        worldEl.style.transform = `scale(${cam.zoom.toFixed(5)}) translate3d(${-cam.x.toFixed(2)}px, ${-cam.y.toFixed(2)}px, 0)`;
        threeGroundRef.current?.syncCamera(cam.x, cam.y, cam.zoom);
      }
      rafId = window.requestAnimationFrame(tickCamera);
    };

    rafId = window.requestAnimationFrame(tickCamera);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Mouse Wheel & Mobile Two-Finger Pinch-to-Zoom on the game viewport
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const handleWheel = (e: WheelEvent) => {
      if (isAnyModalOpenRef.current) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest('[data-hud-scrollable="true"]')) {
        return;
      }
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.0014);
      const minZ = computeMinZoom(vp.clientWidth, vp.clientHeight, layoutRef.current);
      const next = Math.max(minZ, Math.min(MAX_ZOOM, targetZoomRef.current * factor));
      targetZoomRef.current = next;
      setZoomDisplayPct(Math.round(next * 100));
    };

    const getTouchDist = (t1: Touch, t2: Touch) =>
      Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    const handleTouchStart = (e: TouchEvent) => {
      if (isAnyModalOpenRef.current) return;
      if (e.touches.length === 2) {
        pinchRef.current.active = true;
        pinchRef.current.lastDist = getTouchDist(e.touches[0], e.touches[1]);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isAnyModalOpenRef.current) return;
      if (e.touches.length === 2 && pinchRef.current.active) {
        e.preventDefault();
        const dist = getTouchDist(e.touches[0], e.touches[1]);
        const prevDist = pinchRef.current.lastDist;
        if (prevDist > 10 && dist > 10) {
          const ratio = dist / prevDist;
          const minZ = computeMinZoom(vp.clientWidth, vp.clientHeight, layoutRef.current);
          const next = Math.max(minZ, Math.min(MAX_ZOOM, targetZoomRef.current * ratio));
          targetZoomRef.current = next;
          setZoomDisplayPct(Math.round(next * 100));
        }
        pinchRef.current.lastDist = dist;
        pinchRef.current.suppressClickUntil = performance.now() + 260;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        pinchRef.current.active = false;
        pinchRef.current.lastDist = 0;
      }
    };

    vp.addEventListener('wheel', handleWheel, { passive: false });
    vp.addEventListener('touchstart', handleTouchStart, { passive: true });
    vp.addEventListener('touchmove', handleTouchMove, { passive: false });
    vp.addEventListener('touchend', handleTouchEnd, { passive: true });
    vp.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      vp.removeEventListener('wheel', handleWheel);
      vp.removeEventListener('touchstart', handleTouchStart);
      vp.removeEventListener('touchmove', handleTouchMove);
      vp.removeEventListener('touchend', handleTouchEnd);
      vp.removeEventListener('touchcancel', handleTouchEnd);
    };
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

  // Unrestricted Keyboard WASD / Arrow movement + Zoom shortcuts (+/- / 0)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isAnyModalOpenRef.current) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
        return;
      }
      if (e.key === '0') {
        e.preventDefault();
        handleZoomReset();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // Animals roaming freely in the farm-side meadow next to the east gate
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
      const dx = Math.round(Math.random() * (3.2 * TILE_PX));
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
    const cam = cameraRef.current;
    const zoom = cam.zoom || 1;
    const worldX = (clientX - rect.left) / zoom + cam.x;
    const worldY = (clientY - rect.top) / zoom + cam.y;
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
    if (performance.now() < pinchRef.current.suppressClickUntil) return;
    const tile = resolveTileFromPointer(clientX, clientY);
    if (tile && isWithinWorldBounds(tile.row, tile.col, farmSize)) {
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
    ? isWithinWorldBounds(hoverTile.row, hoverTile.col, farmSize)
    : false;

  const viewportW = viewportRef.current?.clientWidth ?? (typeof window !== 'undefined' ? window.innerWidth : 1280);
  const viewportH = viewportRef.current?.clientHeight ?? (typeof window !== 'undefined' ? window.innerHeight : 720);
  const currentMinZoomPct = Math.round(computeMinZoom(viewportW, viewportH, layout) * 100);
  const isMinZoom = zoomDisplayPct <= currentMinZoomPct + 1;
  const isMaxZoom = zoomDisplayPct >= Math.round(MAX_ZOOM * 100) - 1;

  return (
    <div
      ref={viewportRef}
      className={`relative w-screen h-screen overflow-hidden bg-[#527C3E] select-none touch-none ${
        hoverTile ? (buildKind || hoverWalkable ? 'cursor-pointer' : 'cursor-default') : ''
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
        if (performance.now() < pinchRef.current.suppressClickUntil) return;
        onCloseQuickPicker();
        const tile = resolveTileFromPointer(e.clientX, e.clientY);
        if (!tile) return;
        if (buildKind) {
          onPlaceBuilding(tile.row, tile.col, buildKind);
        } else if (isWithinWorldBounds(tile.row, tile.col, farmSize)) {
          onWalkToTile(tile.row, tile.col);
        }
      }}
    >
      {/* Three.js InstancedMesh 3D Ground, Wooden Fences & Outer Forest Layer */}
      <FarmThreeGround ref={threeGroundRef} farmSize={farmSize} tilePx={TILE_PX} />

      {/* Smooth GPU-Translated & Scaled Interactive Entity & Character Layer */}
      <div
        ref={worldLayerRef}
        className="pointer-events-none absolute left-0 top-0 z-10 will-change-transform"
        style={{
          width: layout.worldCols * TILE_PX,
          height: layout.worldRows * TILE_PX,
          transformOrigin: '0 0',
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

        {/* Farm Zone Signpost */}
        <div
          className="pointer-events-none absolute z-10 flex items-center gap-1.5 rounded-xl border border-[#8B5E3C] bg-[#FFFDF7]/94 px-3 py-1 text-xs font-bold text-[#3B2818] shadow-md whitespace-nowrap"
          style={{
            left: (layout.minCol + 2.1) * TILE_PX,
            top: (layout.minRow - 0.9) * TILE_PX,
          }}
        >
          <Home className="h-3.5 w-3.5 text-amber-600" />
          <span>โซนฟาร์มผัก &amp; บ้าน ({farmSize}×{farmSize})</span>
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

        {/* Roaming Animals in the Farm-Side Meadow */}
        {meadowAnimals.map((item) => {
          const point = meadowRoamPositions[item.key] ?? { dx: 40, dy: 30, flip: false };
          const baseLeft = (layout.maxCol + 1.0) * TILE_PX;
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

        {/* Farm East Gate: Farm Market Stall */}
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
          className={`pointer-events-none absolute z-[60] transition-all ease-out ${
            hasSpeedAura ? 'duration-[95ms]' : 'duration-150'
          }`}
          style={{
            left: playerPos.col * TILE_PX - 4,
            top: playerPos.row * TILE_PX - 12,
            width: TILE_PX + 8,
            height: TILE_PX + 8,
            zIndex: 60,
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

      {/* 1. Top-Left HUD: Coins, House Level (clickable), and Expand Land */}
      <div
        className="pointer-events-none fixed top-3 left-3 z-30 flex flex-col items-start gap-1.5 max-w-[calc(100vw-180px)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/86 px-3 py-2 shadow-lg">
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
      </div>

      {/* 2. Top-Right HUD: Camera Zoom Controls, Save Cloud & Logout Button */}
      <div
        className="pointer-events-none fixed top-3 right-3 z-30 flex flex-col items-end gap-1.5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-end gap-2">
          <div
            className="pointer-events-auto inline-flex items-center gap-1 rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/86 p-1 shadow-lg"
            role="group"
            aria-label="ปุ่มซูมเข้า-ออกมุมกล้อง"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={isMinZoom}
              title="ซูมออก (เห็นภาพรวมฟาร์ม)"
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
              title="รีเซ็ตระยะซูมมาตรฐาน (100%)"
              aria-label="รีเซ็ตระยะซูมมาตรฐาน"
              className="inline-flex h-9 min-w-[52px] items-center justify-center rounded-xl border border-[#E6D6C0] bg-white/90 px-2 text-xs font-bold text-[#3B2818] hover:bg-[#FAF4EA] cursor-pointer tabular-nums"
            >
              {zoomDisplayPct}%
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={isMaxZoom}
              title="ซูมเข้า (ดูตัวละครและออร่าใกล้ๆ)"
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
          className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-[#DFCBB0]/80 bg-[#FFFDF7]/80 px-2.5 py-1.5 text-[11px] font-bold text-[#5C4028] shadow-md hover:bg-[#FFFDF7] hover:text-[#3B2818] cursor-pointer transition-colors"
        >
          <Settings className="h-3.5 w-3.5 text-[#7A5E42]" />
          <span>GM</span>
        </button>
      </div>

      {/* Anchored NPC Order Popover Card (only opens when clicking NPC customer/stall on map) */}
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

        <div className="pointer-events-auto w-[256px] rounded-2xl border border-[#DFCBB0]/85 bg-[#FFFDF7]/86 p-2.5 shadow-xl">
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
