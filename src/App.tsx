import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Anvil,
  ArrowLeft,
  Building2,
  Coins,
  HelpCircle,
  Lock,
  LogIn,
  LogOut,
  Package,
  PawPrint,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Sprout,
  Store,
  Swords,
  User as UserIcon,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AuthModal } from './components/AuthModal';
import { CharacterStudio } from './components/CharacterStudio';
import { CosmeticsModal } from './components/CosmeticsModal';
import { BossLootDrops, DungeonArena } from './components/DungeonArena';
import { EquipmentGearPanel, GearPanelMode } from './components/EquipmentGearPanel';
import { GridFarmMap } from './components/GridFarmMap';
import { HouseUpgradeModal } from './components/HouseUpgradeModal';
import { InventoryModal } from './components/InventoryModal';
import { FusionOutcome } from './components/PetFusionPanel';
import { PetManagerModal } from './components/PetManagerModal';
import { BreedOutcome, RanchBreedingView } from './components/RanchBreedingView';
import { ShopMarketPanel, ShopTab } from './components/ShopMarketPanel';
import {
  AccountRole,
  buildFreshInitialState,
  confirmCharacterCreationInCloud,
  saveFarmStateToCloud,
  syncUserAndLoadFarm,
} from './lib/farmRepository';
import { clearLocalSession, getLocalSession } from './lib/localAuthStore';
import {
  isLocalPreviewMode,
  isNetworkOrFetchError,
  sb,
  setLocalPreviewMode,
  subscribeLocalPreviewMode,
} from './lib/supabase';
import {
  ADV_ENHANCE_STONE_PRICE,
  ANIMAL_PRODUCTS,
  ANIMAL_PRODUCT_ORDER,
  ANIMAL_SPECIES,
  ASCENSION_MATERIALS,
  ASCENSION_MIN_LEVEL,
  ASCENSION_PITY_MAX,
  ActiveTool,
  AnimalProductId,
  AnimalRarity,
  AnimalSpeciesId,
  AscensionMaterialId,
  BOSS_MAX_COIN_CAP,
  BREEDING_POTION_PRICE,
  BUILDINGS,
  BossDef,
  BuildItemKind,
  CHARACTER_AURAS,
  CHARACTER_AURA_ORDER,
  COSMIC_TITLES,
  COSMIC_TITLE_ORDER,
  CROPS,
  CROP_ORDER,
  CharacterAuraId,
  CharacterConfig,
  CosmicTitleId,
  CropId,
  DIVINE_ASCENSION_BOX_PRICE,
  DIVINE_ASCENSION_JACKPOT_RATE,
  DIVINE_ASCENSION_PITY_MAX,
  DIVINE_BOX_TITLE_ORDER,
  DRAGON_POTION_PRICE,
  DUNGEON_TIER_ORDER,
  DailyDungeonTrackerData,
  DivineGachaPullEntry,
  DungeonBattleHistoryRecord,
  ENHANCE_STONE_PRICE,
  EQUIPMENT_DUNGEON_BOSSES,
  EQUIPMENT_ITEMS,
  FRUIT_SELL_PRICE,
  FRUIT_TREE_INTERVAL_SEC,
  FloatingPopup,
  GOD_BREED_CHANCE,
  GOD_BREED_MIN_LEVEL,
  GOD_SPECIES_ORDER,
  GOD_SS_BREED_CHANCE,
  GOD_SS_SPECIES_ORDER,
  GOD_SSS_BREED_CHANCE,
  GOD_SSS_SPECIES_ORDER,
  GOD_S_BREED_CHANCE,
  GOD_S_SPECIES_ORDER,
  GameState,
  GearSlot,
  INITIAL_CHARACTER,
  INITIAL_GAME_STATE,
  INITIAL_MAP_ENTITIES,
  INITIAL_PLOTS,
  LEGENDARY_BREED_CHANCE,
  LEGENDARY_BREED_MIN_LEVEL,
  LEGENDARY_SPECIES_ORDER,
  MATERIAL_ORDER,
  MATERIALS,
  MAX_GEAR_ENHANCE_LEVEL,
  MapEntity,
  MaterialId,
  NPC_BONUS_MATERIALS,
  NPC_PERSONAS,
  NPC_SPAWN_INTERVAL_SEC,
  NPC_WAIT_DURATION_SEC,
  NpcCustomerOrder,
  OffspringAnimal,
  OwnedGearItem,
  PASSIVE_SKILLS,
  PET_MAX_LEVEL,
  PET_PRODUCTION_SECONDS_BY_LEVEL,
  PassiveSkillId,
  PlotData,
  RARITY_META,
  SACRED_POTION_PRICE,
  TowerProgressData,
  checkPetUpgradeRequirements,
  clampPetStatsToRebalance,
  createFusedPetForTier,
  getCosmeticBuffs,
  getCropSellPriceWithBonus,
  getDungeonClearKey,
  getExpansionCost,
  getFarmBuildingBuffs,
  getFarmCropSellMultiplier,
  getGearEnhanceRequirement,
  getHouseMaxBuildings,
  getHouseMaxPens,
  getHouseUpgradeConfig,
  getNextFusionTier,
  getPetProductReward,
  getPetProductionSeconds,
  getPetUpgradeStatGains,
  getWorldLayout,
  isTileUnlocked,
  normalizeExpansionNumbers,
  normalizeRarity,
  openTowerPetBox,
} from './types/game';
import { farmSound } from './utils/sound';

const STORAGE_KEY_PREFIX = 'happy_meadow_farm_v2_';

function syncPlotsFromEntities(entities: MapEntity[]): PlotData[] {
  const plotEntities = entities.filter((e) => e.kind === 'plot');
  if (plotEntities.length === 0) return INITIAL_PLOTS.map((p) => ({ ...p }));
  return plotEntities.map((e, idx) => ({
    id: idx + 1,
    status: e.plotStatus ?? 'EMPTY',
    cropId: e.cropId ?? null,
    wateredAt: e.wateredAt ?? null,
    readyAt: e.readyAt ?? null,
    splashNonce: e.splashNonce ?? 0,
  }));
}

// Offline per-account fallback is written only while authenticated.

const BABY_PREFIXES = ['น้อง', 'จิ๋ว', 'ปุ๊กปิ๊ก', 'สายฟ้า', 'เจ้าตัวเล็ก', 'ดาวน้อย'];

function pickRandomBonusMaterial(): MaterialId {
  const totalWeight = NPC_BONUS_MATERIALS.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const item of NPC_BONUS_MATERIALS) {
    if (roll < item.weight) return item.id;
    roll -= item.weight;
  }
  return 'plank';
}

function buildRandomNpcOrder(state: GameState, now: number): NpcCustomerOrder {
  const persona = NPC_PERSONAS[Math.floor(Math.random() * NPC_PERSONAS.length)];
  const hasTree = state.mapEntities.some((e) => e.kind === 'tree') || state.fruitCount > 0;
  const hasPen =
    state.mapEntities.some((e) => e.kind === 'pen') ||
    ANIMAL_PRODUCT_ORDER.some((id) => state.animalProducts[id] > 0);

  type Candidate = Omit<NpcCustomerOrder, 'id' | 'persona' | 'arrivedAt' | 'expiresAt'> & {
    owned: number;
  };

  const candidates: Candidate[] = CROP_ORDER.map((cropId) => {
    const owned = state.harvested[cropId] ?? 0;
    const maxQty = cropId === 'carrot' ? 3 : cropId === 'corn' ? 3 : 2;
    const minQty = cropId === 'carrot' ? 2 : 1;
    const qty =
      owned >= 1 && owned <= maxQty
        ? Math.max(minQty, Math.min(maxQty, owned))
        : minQty + Math.floor(Math.random() * (maxQty - minQty + 1));
    const unitPrice = CROPS[cropId].sellPrice;
    return {
      itemKind: 'crop',
      cropId,
      quantity: qty,
      unitPrice,
      totalPrice: qty * unitPrice,
      owned,
    };
  });

  if (hasTree || Math.random() < 0.35) {
    const qty = state.fruitCount >= 2 ? 2 : 1 + Math.floor(Math.random() * 2);
    candidates.push({
      itemKind: 'fruit',
      quantity: qty,
      unitPrice: FRUIT_SELL_PRICE,
      totalPrice: qty * FRUIT_SELL_PRICE,
      owned: state.fruitCount,
    });
  }

  if (hasPen) {
    const ownedProds = ANIMAL_PRODUCT_ORDER.filter((id) => state.animalProducts[id] > 0);
    const prodId =
      ownedProds.length > 0
        ? ownedProds[Math.floor(Math.random() * ownedProds.length)]
        : ANIMAL_PRODUCT_ORDER[Math.floor(Math.random() * ANIMAL_PRODUCT_ORDER.length)];
    const qty = (state.animalProducts[prodId] ?? 0) >= 2 ? 2 : 1;
    const unitPrice = ANIMAL_PRODUCTS[prodId].sellPrice;
    candidates.push({
      itemKind: 'animalProduct',
      productId: prodId,
      quantity: qty,
      unitPrice,
      totalPrice: qty * unitPrice,
      owned: state.animalProducts[prodId] ?? 0,
    });
  }

  const inStock = candidates.filter((c) => c.owned > 0);
  const pool = inStock.length > 0 && Math.random() < 0.65 ? inStock : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  return {
    id: `npc-${now}-${Math.floor(Math.random() * 1000)}`,
    persona,
    itemKind: chosen.itemKind,
    cropId: chosen.cropId,
    productId: chosen.productId,
    quantity: chosen.quantity,
    unitPrice: chosen.unitPrice,
    totalPrice: chosen.totalPrice,
    arrivedAt: now,
    expiresAt: now + NPC_WAIT_DURATION_SEC * 1000,
  };
}

type MainScreenTab = 'FARM' | 'PETS' | 'DUNGEONS' | 'GEAR' | 'SHOP';
type PetsSubTab = 'MANAGE' | 'BREED' | 'MERGE';
type ShopSubTab = 'SHOP' | 'COSMETICS' | 'INVENTORY' | 'CHARACTER';

export default function App() {
  const [game, setGame] = useState<GameState>(buildFreshInitialState);
  const [activeTab, setActiveTab] = useState<MainScreenTab>('FARM');
  const [petsSubTab, setPetsSubTab] = useState<PetsSubTab>('MANAGE');
  const [shopSubTab, setShopSubTab] = useState<ShopSubTab>('SHOP');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeTool, setActiveTool] = useState<ActiveTool>('SMART');
  const [plantAllCropId, setPlantAllCropId] = useState<CropId>('carrot');
  const [buildKind, setBuildKind] = useState<BuildItemKind | null>(null);
  const [shopTab, setShopTab] = useState<ShopTab>('BUY');
  const [gearModalMode, setGearModalMode] = useState<GearPanelMode>('EQUIP');
  const [quickPickerEntityId, setQuickPickerEntityId] = useState<string | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [, setStatusMessage] = useState<string>(
    'เดินอิสระได้ทุกจุดในฟาร์มผัก (คลิกช่องหญ้าหรือ W A S D)'
  );
  const [lastBreedOutcome, setLastBreedOutcome] = useState<BreedOutcome | null>(null);
  const [lastFusionOutcome, setLastFusionOutcome] = useState<FusionOutcome | null>(null);
  const [lastDivinePulls, setLastDivinePulls] = useState<DivineGachaPullEntry[] | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showHouseModal, setShowHouseModal] = useState<boolean>(false);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [npcCustomer, setNpcCustomer] = useState<NpcCustomerOrder | null>(null);
  const [nextNpcAtMs, setNextNpcAtMs] = useState<number>(() => Date.now() + 6000);
  const [, setLastNpcRewardNote] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Supabase Strict Auth Gate & Cloud Sync State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [pendingAuthEmail, setPendingAuthEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isHydratingCloud, setIsHydratingCloud] = useState<boolean>(false);
  const [accountRole, setAccountRole] = useState<AccountRole>('user');
  const [hasCharacter, setHasCharacter] = useState<boolean>(false);
  const [savingCharacter, setSavingCharacter] = useState<boolean>(false);
  const [characterSaveError, setCharacterSaveError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState<boolean>(false);
  const [cloudReady, setCloudReady] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [previewMode, setPreviewMode] = useState<boolean>(() => isLocalPreviewMode());

  // Admin / Developer GM Mode State
  const [showGmModal, setShowGmModal] = useState<boolean>(false);
  const [gmPasswordInput, setGmPasswordInput] = useState<string>('');
  const [gmError, setGmError] = useState<string | null>(null);
  const [showAdminToolsPanel, setShowAdminToolsPanel] = useState<boolean>(false);
  const [adminToolsFeedback, setAdminToolsFeedback] = useState<string | null>(null);
  const [adminDungeonCmd, setAdminDungeonCmd] = useState<{
    nonce: number;
    type: 'RESET_DAILY' | 'WARP_TOWER_100';
  } | null>(null);

  const popupCounterRef = useRef(0);
  const skipNextCloudSaveRef = useRef(false);
  const lastHydratedUidRef = useRef<string | null>(null);
  const latestGameRef = useRef(game);
  latestGameRef.current = game;
  const applyAdminMaxOutRef = useRef<(prev: GameState, overrideCharacter?: CharacterConfig) => GameState>(
    (prev) => prev
  );

  // Strictly block all game loops, menus, and Canvas until Auth + Cloud + Character are verified
  const isGamePlayable = Boolean(authReady && authUser && cloudReady && hasCharacter);

  useEffect(() => {
    setPreviewMode(isLocalPreviewMode());
    return subscribeLocalPreviewMode(setPreviewMode);
  }, []);

  // Listen to Supabase Auth session (with automatic localStorage preview fallback on Failed to fetch)
  const hydrateCloudForUser = useCallback(async (user: User | null) => {
    setCloudError(null);
    setCharacterSaveError(null);
    if (!user) {
      lastHydratedUidRef.current = null;
      setCloudReady(false);
      setIsHydratingCloud(false);
      setHasCharacter(false);
      setAccountRole('user');
      setGame(buildFreshInitialState());
      setActiveTab('FARM');
      setNpcCustomer(null);
      return;
    }

    setIsHydratingCloud(true);
    try {
      const { role, hasCharacter: loadedHasChar, farmState } = await syncUserAndLoadFarm(
        user,
        (base) => applyAdminMaxOutRef.current(base)
      );
      skipNextCloudSaveRef.current = true;
      setAccountRole(role);
      setHasCharacter(loadedHasChar);
      setGame(farmState);
      setCloudReady(true);
      setPendingAuthEmail(null);
      setActiveTab('FARM');
      setNextNpcAtMs(Date.now() + 6000);
      setStatusMessage(
        isLocalPreviewMode()
          ? `เชื่อมต่อบัญชี ${user.email ?? ''} แล้ว (โหมดทดสอบออฟไลน์ - Preview Mode)`
          : `เชื่อมต่อบัญชี ${user.email ?? ''} แล้ว · บันทึกข้อมูลลงตาราง player_saves อัตโนมัติ`
      );
    } catch (err) {
      setCloudReady(false);
      setHasCharacter(false);
      setCloudError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลจาก Supabase ได้');
    } finally {
      setIsHydratingCloud(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const { data, error } = await sb.auth.getSession();
        if (!active) return;
        if (error && isNetworkOrFetchError(error)) {
          const localSess = getLocalSession();
          if (localSess?.user) {
            setLocalPreviewMode(true);
            setAuthUser(localSess.user);
            setAuthReady(true);
            if (lastHydratedUidRef.current !== localSess.user.id) {
              lastHydratedUidRef.current = localSess.user.id;
              void hydrateCloudForUser(localSess.user);
            }
            return;
          }
        }

        const remoteUser = data?.session?.user ?? null;
        if (remoteUser) {
          setLocalPreviewMode(false);
          setAuthUser(remoteUser);
          setAuthReady(true);
          if (lastHydratedUidRef.current !== remoteUser.id) {
            lastHydratedUidRef.current = remoteUser.id;
            void hydrateCloudForUser(remoteUser);
          }
          return;
        }

        const localSess = getLocalSession();
        if (localSess?.user) {
          setLocalPreviewMode(true);
          setAuthUser(localSess.user);
          setAuthReady(true);
          if (lastHydratedUidRef.current !== localSess.user.id) {
            lastHydratedUidRef.current = localSess.user.id;
            void hydrateCloudForUser(localSess.user);
          }
          return;
        }

        setAuthUser(null);
        setAuthReady(true);
      } catch (err) {
        if (!active) return;
        if (isNetworkOrFetchError(err)) {
          const localSess = getLocalSession();
          if (localSess?.user) {
            setLocalPreviewMode(true);
            setAuthUser(localSess.user);
            setAuthReady(true);
            if (lastHydratedUidRef.current !== localSess.user.id) {
              lastHydratedUidRef.current = localSess.user.id;
              void hydrateCloudForUser(localSess.user);
            }
            return;
          }
        }
        setAuthUser(null);
        setAuthReady(true);
      }
    };

    void restoreSession();

    const { data: authListener } = sb.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const remoteUser = session?.user ?? null;
      if (event === 'SIGNED_OUT') {
        clearLocalSession();
        setLocalPreviewMode(false);
        setAuthUser(null);
        setAuthReady(true);
        lastHydratedUidRef.current = null;
        void hydrateCloudForUser(null);
        return;
      }

      if (!remoteUser) {
        const localSess = getLocalSession();
        if (localSess?.user) {
          return;
        }
        setAuthUser(null);
        setAuthReady(true);
        lastHydratedUidRef.current = null;
        void hydrateCloudForUser(null);
        return;
      }

      setLocalPreviewMode(false);
      setAuthUser(remoteUser);
      setAuthReady(true);
      if (lastHydratedUidRef.current !== remoteUser.id) {
        lastHydratedUidRef.current = remoteUser.id;
        void hydrateCloudForUser(remoteUser);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [hydrateCloudForUser]);

  // Persist per-user offline fallback only while logged in and active
  useEffect(() => {
    if (!isGamePlayable || !authUser) return;
    try {
      window.localStorage.setItem(`${STORAGE_KEY_PREFIX}${authUser.id}`, JSON.stringify(game));
    } catch {
      // Ignore storage quota errors
    }
  }, [game, isGamePlayable, authUser]);

  // Auto-save game_data to Supabase player_saves immediately on changes (upgrades, gacha, dungeon clears, farm actions)
  useEffect(() => {
    if (!isGamePlayable || !authUser) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const username =
      typeof authUser.user_metadata?.username === 'string'
        ? authUser.user_metadata.username
        : undefined;

    const timer = window.setTimeout(() => {
      void saveFarmStateToCloud(
        authUser.id,
        accountRole,
        game,
        authUser.email ?? undefined,
        true,
        username
      )
        .then(() => setCloudError(null))
        .catch((err) => {
          setCloudError(err instanceof Error ? err.message : 'บันทึกข้อมูลลง Supabase ไม่สำเร็จ');
        });
    }, 250);

    return () => window.clearTimeout(timer);
  }, [game, isGamePlayable, authUser, accountRole]);

  // Periodic Cloud Auto-Save every 15 seconds while in-game
  useEffect(() => {
    if (!isGamePlayable || !authUser) return;

    const interval = window.setInterval(() => {
      const username =
        typeof authUser.user_metadata?.username === 'string'
          ? authUser.user_metadata.username
          : undefined;

      void saveFarmStateToCloud(
        authUser.id,
        accountRole,
        latestGameRef.current,
        authUser.email ?? undefined,
        true,
        username
      )
        .then(() => setCloudError(null))
        .catch((err) => {
          setCloudError(err instanceof Error ? err.message : 'บันทึกอัตโนมัติ (15 วิ) ไม่สำเร็จ');
        });
    }, 15000);

    return () => window.clearInterval(interval);
  }, [isGamePlayable, authUser, accountRole]);

  // Precision timer tick whenever any plot is GROWING, fruit tree is ripening, or pen pets are producing (gated by isGamePlayable)
  useEffect(() => {
    if (!isGamePlayable) return;

    const checkHasPending = (
      entities: MapEntity[],
      pets: OffspringAnimal[],
      current: number
    ) => {
      const hasPen = entities.some((e) => e.kind === 'pen');
      const hasEntityPending = entities.some(
        (e) =>
          (e.kind === 'plot' && e.plotStatus === 'GROWING') ||
          (e.kind === 'tree' && e.treeReadyAt != null && e.treeReadyAt > current)
      );
      const hasPetPending =
        hasPen && pets.some((p) => p.productReadyAt != null && p.productReadyAt > current);
      return hasEntityPending || hasPetPending;
    };

    if (!checkHasPending(game.mapEntities, game.offspring, Date.now())) return;

    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);

      let anyStillPending = false;
      setGame((prev) => {
        let changed = false;
        const nextEntities = prev.mapEntities.map((e) => {
          if (
            e.kind === 'plot' &&
            e.plotStatus === 'GROWING' &&
            e.readyAt !== null &&
            e.readyAt !== undefined &&
            current >= e.readyAt
          ) {
            changed = true;
            return { ...e, plotStatus: 'READY' as const };
          }
          return e;
        });

        anyStillPending = checkHasPending(nextEntities, prev.offspring, current);
        if (!changed) return prev;
        return {
          ...prev,
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
        };
      });

      if (!anyStillPending) {
        window.clearInterval(interval);
      }
    }, 150);

    return () => window.clearInterval(interval);
  }, [isGamePlayable, game.mapEntities, game.offspring]);

  // AI NPC Customer 20-second arrival & waiting countdown loop (gated by isGamePlayable)
  useEffect(() => {
    if (!isGamePlayable) return;

    const tickNpc = () => {
      const current = Date.now();
      setNowMs(current);

      if (!npcCustomer && current >= nextNpcAtMs) {
        const nextOrder = buildRandomNpcOrder(latestGameRef.current, current);
        setNpcCustomer(nextOrder);
        setNextNpcAtMs(current + NPC_SPAWN_INTERVAL_SEC * 1000);
        setLastNpcRewardNote(null);
        farmSound.playPlant();
      } else if (npcCustomer && current >= npcCustomer.expiresAt) {
        setNpcCustomer(null);
        setNextNpcAtMs(current + NPC_SPAWN_INTERVAL_SEC * 1000);
      }
    };

    const interval = window.setInterval(tickNpc, 1000);
    return () => window.clearInterval(interval);
  }, [isGamePlayable, npcCustomer, nextNpcAtMs]);

  // Return to main Farm View with Escape key
  useEffect(() => {
    if (!isGamePlayable || activeTab === 'FARM') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTab('FARM');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isGamePlayable, activeTab]);

  useEffect(() => {
    if (!isGamePlayable) return;
    const current = Date.now();
    setNowMs(current);
    setGame((prev) => {
      let changed = false;
      const nextEntities = prev.mapEntities.map((e) => {
        if (
          e.kind === 'plot' &&
          e.plotStatus === 'GROWING' &&
          e.readyAt !== null &&
          e.readyAt !== undefined &&
          current >= e.readyAt
        ) {
          changed = true;
          return { ...e, plotStatus: 'READY' as const };
        }
        return e;
      });
      if (!changed) return prev;
      return {
        ...prev,
        mapEntities: nextEntities,
        plots: syncPlotsFromEntities(nextEntities),
      };
    });
  }, [isGamePlayable]);

  const pushPopup = useCallback(
    (targetId: string, text: string, tone: FloatingPopup['tone']) => {
      const id = `pop-${Date.now()}-${popupCounterRef.current++}`;
      setPopups((prev) => [...prev, { id, targetId, text, tone }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((item) => item.id !== id));
      }, 1150);
    },
    []
  );

  const toggleMute = () => {
    const next = !isMuted;
    farmSound.muted = next;
    setIsMuted(next);
  };

  const handleVerifiedRefresh = async () => {
    try {
      const { data } = await sb.auth.getSession();
      const user = data.session?.user ?? null;
      if (user) {
        lastHydratedUidRef.current = user.id;
        setAuthUser(user);
        setPendingAuthEmail(null);
        setShowAuthModal(false);
        await hydrateCloudForUser(user);
      }
    } catch {
      // Ignore transient refresh errors
    }
  };

  const handleLocalAuthSuccess = useCallback(
    (user: User) => {
      setLocalPreviewMode(true);
      lastHydratedUidRef.current = user.id;
      setAuthUser(user);
      setAuthReady(true);
      setPendingAuthEmail(null);
      setShowAuthModal(false);
      void hydrateCloudForUser(user);
    },
    [hydrateCloudForUser]
  );

  const handleConfirmCreateCharacter = async () => {
    if (!authUser) return;
    setSavingCharacter(true);
    setCharacterSaveError(null);
    try {
      const current = latestGameRef.current;
      const cleanChar: CharacterConfig = {
        ...current.character,
        name: current.character.name.trim() || 'นักทำฟาร์ม',
      };
      const nextState: GameState =
        cleanChar.name === 'ADMINTEST' && !current.isAdminMode
          ? applyAdminMaxOutRef.current(current, cleanChar)
          : { ...current, character: cleanChar };
      const username =
        typeof authUser.user_metadata?.username === 'string'
          ? authUser.user_metadata.username
          : undefined;

      await confirmCharacterCreationInCloud(
        authUser.id,
        nextState,
        authUser.email ?? undefined,
        username
      );
      skipNextCloudSaveRef.current = true;
      setGame(nextState);
      setHasCharacter(true);
      setActiveTab('FARM');
      farmSound.playBreedSuccess();
    } catch (err) {
      setCharacterSaveError(
        err instanceof Error ? err.message : 'ไม่สามารถบันทึกตัวละครลง Supabase ได้'
      );
    } finally {
      setSavingCharacter(false);
    }
  };

  const handleSignOut = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      if (authUser && cloudReady) {
        const username =
          typeof authUser.user_metadata?.username === 'string'
            ? authUser.user_metadata.username
            : undefined;
        try {
          await saveFarmStateToCloud(
            authUser.id,
            accountRole,
            latestGameRef.current,
            authUser.email ?? undefined,
            hasCharacter,
            username
          );
        } catch {
          // Proceed with sign-out even if final flush fails
        }
      }
      clearLocalSession();
      setLocalPreviewMode(false);
      try {
        await sb.auth.signOut();
      } catch {
        // Ignore network errors on signOut in offline preview mode
      }
    } finally {
      lastHydratedUidRef.current = null;
      setAuthUser(null);
      setPendingAuthEmail(null);
      setCloudReady(false);
      setHasCharacter(false);
      setAccountRole('user');
      setShowAdminModal(false);
      setShowAdminToolsPanel(false);
      setShowGmModal(false);
      setShowHouseModal(false);
      setShowHelpModal(false);
      setShowResetConfirm(false);
      setActiveTab('FARM');
      setNpcCustomer(null);
      setGame(buildFreshInitialState());
      setIsLoggingOut(false);
      setStatusMessage('ออกจากระบบแล้ว · เข้าสู่ระบบเพื่อซิงค์ข้อมูลกับ Supabase');
    }
  };

  // --- Map Movement, Expansion & Construction Handlers ---
  const handleWalkToTile = useCallback((row: number, col: number) => {
    setGame((prev) => {
      const size = prev.farmSize ?? prev.unlockedSize;
      const layout = getWorldLayout(size);
      const clampedRow = Math.max(
        layout.worldMinRow,
        Math.min(layout.worldMaxRow, Math.round(row))
      );
      const clampedCol = Math.max(
        layout.worldMinCol,
        Math.min(layout.worldMaxCol, Math.round(col))
      );
      if (prev.playerPos.row === clampedRow && prev.playerPos.col === clampedCol) {
        return prev;
      }
      return { ...prev, playerPos: { row: clampedRow, col: clampedCol } };
    });
  }, []);

  const handleExpandLand = useCallback(() => {
    const current = latestGameRef.current;
    const curSize = current.farmSize ?? current.unlockedSize;
    const curLevel = current.expansionLevel ?? 0;
    const cost = getExpansionCost(curLevel, curSize);

    const missing: string[] = [];
    if ((Number(current.materials.plank) || 0) < cost.planks) {
      missing.push(`ไม้กระดาน ${cost.planks} (มี ${current.materials.plank})`);
    }
    if ((Number(current.materials.peg) || 0) < cost.pegs) {
      missing.push(`หมุดปักเขต ${cost.pegs} (มี ${current.materials.peg})`);
    }
    if ((Number(current.coins) || 0) < cost.coins) {
      missing.push(
        `เงิน ${cost.coins.toLocaleString('th-TH')}฿ (มี ${current.coins.toLocaleString('th-TH')}฿)`
      );
    }

    if (missing.length > 0) {
      farmSound.playSoftWarn();
      pushPopup('player-hud', 'ทรัพยากรไม่พอขยายพื้นที่', 'warn');
      setStatusMessage(`ขยายพื้นที่ ${cost.nextFarmSize}×${cost.nextFarmSize} ต้องใช้: ${missing.join(' · ')}`);
      if (
        (Number(current.materials.plank) || 0) < cost.planks ||
        (Number(current.materials.peg) || 0) < cost.pegs
      ) {
        setShopTab('NPC');
      }
      return;
    }

    farmSound.playBuy();
    pushPopup(
      'player-hud',
      `ขยายเป็น ${cost.nextFarmSize}×${cost.nextFarmSize}!`,
      'harvest'
    );
    setStatusMessage(
      `ขยายพื้นที่ฟาร์มเป็น ${cost.nextFarmSize}×${cost.nextFarmSize} ช่องเรียบร้อย! (-${cost.coins.toLocaleString('th-TH')}฿, ไม้ -${cost.planks}, หมุด -${cost.pegs})`
    );

    setGame((prev) => {
      const prevSize = prev.farmSize ?? prev.unlockedSize;
      const prevLevel = prev.expansionLevel ?? 0;
      const innerCost = getExpansionCost(prevLevel, prevSize);
      if (
        (Number(prev.materials.plank) || 0) < innerCost.planks ||
        (Number(prev.materials.peg) || 0) < innerCost.pegs ||
        (Number(prev.coins) || 0) < innerCost.coins
      ) {
        return prev;
      }

      const nextSize = innerCost.nextFarmSize;
      const nextLevel = prevLevel + 1;
      return {
        ...prev,
        coins: Math.max(0, Number(prev.coins) - innerCost.coins),
        unlockedSize: nextSize,
        farmSize: nextSize,
        expansionLevel: nextLevel,
        materials: {
          ...prev.materials,
          plank: Math.max(0, Number(prev.materials.plank) - innerCost.planks),
          peg: Math.max(0, Number(prev.materials.peg) - innerCost.pegs),
        },
      };
    });
  }, [pushPopup]);

  const handlePlaceBuilding = useCallback(
    (row: number, col: number, kind: BuildItemKind) => {
      const def = BUILDINGS[kind];
      const now = Date.now();
      setNowMs(now);

      setGame((prev) => {
        const size = prev.farmSize ?? prev.unlockedSize;
        if (kind === 'house' && prev.mapEntities.some((e) => e.kind === 'house')) {
          farmSound.playSoftWarn();
          setStatusMessage('มีบ้านฟาร์มครบ 1 หลังแล้ว · คลิกที่บ้านบนแผนที่เพื่ออัปเกรดเลเวล');
          return prev;
        }

        const currentPens = prev.mapEntities.filter((e) => e.kind === 'pen').length;
        const maxPens = getHouseMaxPens(prev.houseLevel);
        if (kind === 'pen' && currentPens >= maxPens) {
          farmSound.playSoftWarn();
          setStatusMessage(
            `บ้าน Lv.${prev.houseLevel} สร้างคอกสัตว์ได้สูงสุด ${maxPens} คอก · อัปเกรดบ้านเพื่อเพิ่มจำนวนคอก`
          );
          return prev;
        }

        const currentBuildings = prev.mapEntities.filter(
          (e) => e.kind !== 'plot' && e.kind !== 'house'
        ).length;
        const maxBuildings = getHouseMaxBuildings(prev.houseLevel);
        if (kind !== 'plot' && kind !== 'house' && currentBuildings >= maxBuildings) {
          farmSound.playSoftWarn();
          setStatusMessage(
            `บ้าน Lv.${prev.houseLevel} วางสิ่งปลูกสร้างได้สูงสุด ${maxBuildings} ชิ้น · อัปเกรดบ้านเพื่อขยายโควต้า`
          );
          return prev;
        }

        // Check footprint bounds & collision
        for (let r = row; r < row + def.size; r++) {
          for (let c = col; c < col + def.size; c++) {
            if (!isTileUnlocked(r, c, size)) {
              farmSound.playSoftWarn();
              setStatusMessage('ไม่สามารถสร้างในพื้นที่ล็อกได้ · กดปุ่มขยายพื้นที่ก่อน');
              return prev;
            }
            const occupied = prev.mapEntities.some(
              (ent) =>
                r >= ent.row &&
                r < ent.row + ent.size &&
                c >= ent.col &&
                c < ent.col + ent.size
            );
            if (occupied) {
              farmSound.playSoftWarn();
              setStatusMessage('ช่องนี้มีสิ่งก่อสร้างอยู่แล้ว เลือกช่องว่างอื่น');
              return prev;
            }
          }
        }

        if (prev.coins < def.price) {
          farmSound.playSoftWarn();
          setStatusMessage(`เหรียญไม่พอสร้าง${def.nameTh} (ต้องการ ${def.price} บาท)`);
          return prev;
        }

        const buffs = getFarmBuildingBuffs(prev.mapEntities, prev.houseLevel, prev.offspring);
        const treeIntervalMs = Math.max(
          2000,
          Math.round(FRUIT_TREE_INTERVAL_SEC * buffs.growthTimeMultiplier * 1000)
        );

        const newId = `${kind}-${now}-${Math.floor(Math.random() * 1000)}`;
        const newEntity: MapEntity = {
          id: newId,
          kind,
          row,
          col,
          size: def.size,
          ...(kind === 'plot'
            ? {
                plotStatus: 'EMPTY' as const,
                cropId: null,
                wateredAt: null,
                readyAt: null,
                splashNonce: 0,
              }
            : {}),
          ...(kind === 'tree'
            ? {
                treeReadyAt: now + treeIntervalMs,
              }
            : {}),
        };

        const nextEntities = [...prev.mapEntities, newEntity];

        const nextOffspring =
          kind === 'pen' && currentPens === 0
            ? prev.offspring.map((pet) => {
                if (pet.productReadyAt != null) return pet;
                const sec = getPetProductionSeconds(pet.level);
                return { ...pet, productReadyAt: now + sec * 1000 };
              })
            : prev.offspring;

        farmSound.playBuy();
        pushPopup(newId, `สร้าง${def.nameTh}!`, 'plant');
        setStatusMessage(
          kind === 'tree'
            ? `ปลูกต้นไม้ผลเรียบร้อย! ออกผลให้เก็บทุก ${Math.ceil(treeIntervalMs / 1000)} วินาที`
            : kind === 'pen'
            ? 'สร้างคอกสัตว์เลี้ยงเรียบร้อย! สัตว์เลี้ยงจะวิ่งเล่นในคอกและผลิตไอเทมให้เก็บขาย'
            : `สร้าง${def.nameTh}บนแผนที่เรียบร้อย! (${def.descriptionTh})`
        );

        return {
          ...prev,
          coins: prev.coins - def.price,
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
          offspring: nextOffspring,
        };
      });
    },
    [pushPopup]
  );

  // --- Farming Handlers ---
  const plantSeedOnPlot = useCallback(
    (entityId: string, cropId: CropId) => {
      setGame((prev) => {
        const target = prev.mapEntities.find((e) => e.id === entityId && e.kind === 'plot');
        if (!target || target.plotStatus !== 'EMPTY') return prev;
        if (prev.seeds[cropId] <= 0) {
          farmSound.playSoftWarn();
          setStatusMessage(`ไม่มี${CROPS[cropId].seedNameTh} กรุณาซื้อเพิ่มที่ร้านค้า`);
          setShopTab('BUY');
          return prev;
        }

        farmSound.playPlant();
        const crop = CROPS[cropId];
        setStatusMessage(`ปลูก${crop.nameTh}แล้ว · คลิกที่แปลงเพื่อรดน้ำ`);
        pushPopup(entityId, `ปลูก${crop.nameTh}`, 'plant');

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                plotStatus: 'NEEDS_WATER' as const,
                cropId,
                wateredAt: null,
                readyAt: null,
              }
            : e
        );

        return {
          ...prev,
          seeds: {
            ...prev.seeds,
            [cropId]: prev.seeds[cropId] - 1,
          },
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
        };
      });
      setQuickPickerEntityId(null);
    },
    [pushPopup]
  );

  const waterPlot = useCallback(
    (entityId: string) => {
      const now = Date.now();
      setNowMs(now);
      setGame((prev) => {
        const target = prev.mapEntities.find((e) => e.id === entityId && e.kind === 'plot');
        if (!target || target.plotStatus !== 'NEEDS_WATER' || !target.cropId) return prev;

        const crop = CROPS[target.cropId];
        const buffs = getFarmBuildingBuffs(prev.mapEntities, prev.houseLevel, prev.offspring);
        const growMs = Math.max(1000, Math.round(crop.growthSeconds * buffs.growthTimeMultiplier * 1000));
        const growSec = Math.max(1, Math.ceil(growMs / 1000));
        farmSound.playWater();
        setStatusMessage(
          `รดน้ำ${crop.nameTh}แล้ว · รอเติบโต ${growSec} วินาที${
            buffs.growthReductionPct > 0 ? ` (น้ำพุ -${buffs.growthReductionPct}%)` : ''
          }`
        );
        pushPopup(entityId, 'รดน้ำแล้ว!', 'water');

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                plotStatus: 'GROWING' as const,
                wateredAt: now,
                readyAt: now + growMs,
                splashNonce: (e.splashNonce ?? 0) + 1,
              }
            : e
        );

        return {
          ...prev,
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
        };
      });
    },
    [pushPopup]
  );

  const harvestPlot = useCallback(
    (entityId: string) => {
      setGame((prev) => {
        const target = prev.mapEntities.find((e) => e.id === entityId && e.kind === 'plot');
        if (!target || !target.cropId) return prev;
        const isDone =
          target.plotStatus === 'READY' ||
          (target.plotStatus === 'GROWING' &&
            target.readyAt !== null &&
            target.readyAt !== undefined &&
            Date.now() >= target.readyAt);
        if (!isDone) return prev;

        const crop = CROPS[target.cropId];
        farmSound.playHarvest();
        setStatusMessage(
          `เก็บเกี่ยว${crop.nameTh} +1 แล้ว · นำไปขายที่แท็บ "ขาย" เพื่อรับเหรียญ`
        );
        pushPopup(entityId, `+1 ${crop.nameTh}`, 'harvest');

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                plotStatus: 'EMPTY' as const,
                cropId: null,
                wateredAt: null,
                readyAt: null,
              }
            : e
        );

        return {
          ...prev,
          harvested: {
            ...prev.harvested,
            [target.cropId]: prev.harvested[target.cropId] + 1,
          },
          totalHarvestedCount: prev.totalHarvestedCount + 1,
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
        };
      });
    },
    [pushPopup]
  );

  const harvestFruitTree = useCallback(
    (entityId: string) => {
      const now = Date.now();
      setNowMs(now);
      setGame((prev) => {
        const target = prev.mapEntities.find((e) => e.id === entityId && e.kind === 'tree');
        if (!target || !target.treeReadyAt || now < target.treeReadyAt) {
          if (target?.treeReadyAt) {
            const rem = Math.max(1, Math.ceil((target.treeReadyAt - now) / 1000));
            farmSound.playSoftWarn();
            pushPopup(entityId, `รออีก ${rem}วิ`, 'warn');
            setStatusMessage(`ต้นไม้ผลกำลังออกผล · เหลืออีก ${rem} วินาที`);
          }
          return prev;
        }

        const buffs = getFarmBuildingBuffs(
          prev.mapEntities,
          prev.houseLevel,
          prev.offspring,
          prev.equippedTitle ?? null
        );
        const treeIntervalMs = Math.max(
          2000,
          Math.round(FRUIT_TREE_INTERVAL_SEC * buffs.growthTimeMultiplier * 1000)
        );
        const fruitSellUnit = Math.max(
          FRUIT_SELL_PRICE,
          Math.round(FRUIT_SELL_PRICE * buffs.farmIncomeMultiplier)
        );
        farmSound.playHarvest();
        pushPopup(entityId, '+1 ผลไม้สด', 'harvest');
        setStatusMessage(
          `เก็บผลไม้สด +1 (ขายได้ ${fruitSellUnit} บาท) · ต้นไม้กำลังออกผลรอบใหม่ใน ${Math.ceil(treeIntervalMs / 1000)} วินาที`
        );

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                treeReadyAt: now + treeIntervalMs,
              }
            : e
        );

        return {
          ...prev,
          fruitCount: prev.fruitCount + 1,
          totalHarvestedCount: prev.totalHarvestedCount + 1,
          mapEntities: nextEntities,
        };
      });
    },
    [pushPopup]
  );

  const handleEntityClick = useCallback(
    (entityId: string) => {
      const entity = game.mapEntities.find((e) => e.id === entityId);
      if (!entity) return;

      if (entity.kind === 'tree') {
        harvestFruitTree(entityId);
        return;
      }

      if (entity.kind !== 'plot') {
        const def = BUILDINGS[entity.kind];
        if (def) {
          farmSound.playPlant();
          pushPopup(entityId, def.nameTh, 'plant');
          setStatusMessage(`${def.nameTh}: ${def.descriptionTh}`);
        }
        return;
      }

      const status = entity.plotStatus ?? 'EMPTY';
      const isReadyNow =
        status === 'READY' ||
        (status === 'GROWING' &&
          entity.readyAt !== null &&
          entity.readyAt !== undefined &&
          Date.now() >= entity.readyAt);

      if (activeTool === 'WATER') {
        if (status === 'NEEDS_WATER') {
          waterPlot(entityId);
        } else {
          farmSound.playSoftWarn();
          pushPopup(entityId, 'แปลงนี้ไม่ต้องการน้ำ', 'warn');
        }
        return;
      }

      if (activeTool === 'HARVEST') {
        if (isReadyNow) {
          harvestPlot(entityId);
        } else {
          farmSound.playSoftWarn();
          pushPopup(entityId, 'ยังไม่โตเต็มที่', 'warn');
        }
        return;
      }

      if (activeTool.startsWith('SEED_')) {
        const cropId = activeTool.replace('SEED_', '') as CropId;
        if (status === 'EMPTY') {
          plantSeedOnPlot(entityId, cropId);
          return;
        }
        if (status === 'NEEDS_WATER') {
          waterPlot(entityId);
          return;
        }
        if (isReadyNow) {
          harvestPlot(entityId);
          return;
        }
      }

      if (status === 'EMPTY') {
        const totalSeeds = CROP_ORDER.reduce((sum, id) => sum + game.seeds[id], 0);
        if (totalSeeds === 0) {
          farmSound.playSoftWarn();
          pushPopup(entityId, 'ซื้อเมล็ดที่ร้านค้าก่อนนะ', 'warn');
          setStatusMessage('เมล็ดพันธุ์หมดแล้ว เลือกซื้อเมล็ดใหม่ได้ที่ร้านค้าด้านขวา');
          setShopTab('BUY');
          return;
        }
        setQuickPickerEntityId((prev) => (prev === entityId ? null : entityId));
        return;
      }

      if (status === 'NEEDS_WATER') {
        waterPlot(entityId);
        return;
      }

      if (isReadyNow) {
        harvestPlot(entityId);
        return;
      }

      if (status === 'GROWING' && entity.cropId && entity.readyAt) {
        const rem = Math.max(1, Math.ceil((entity.readyAt - Date.now()) / 1000));
        setStatusMessage(
          `${CROPS[entity.cropId].nameTh} กำลังเติบโต · เหลืออีก ${rem} วินาที`
        );
      }
    },
    [
      activeTool,
      game.mapEntities,
      game.seeds,
      harvestFruitTree,
      harvestPlot,
      plantSeedOnPlot,
      pushPopup,
      waterPlot,
    ]
  );

  const handlePlantAll = useCallback(
    (cropId: CropId) => {
      const current = latestGameRef.current;
      const crop = CROPS[cropId];
      const emptyPlots = current.mapEntities.filter(
        (e) => e.kind === 'plot' && (e.plotStatus ?? 'EMPTY') === 'EMPTY'
      );

      if (emptyPlots.length === 0) {
        farmSound.playSoftWarn();
        pushPopup('quick-actions-hud', 'ไม่มีแปลงผักว่าง', 'warn');
        setStatusMessage('ไม่มีแปลงผักว่างในฟาร์ม');
        return;
      }

      const maxAffordable = Math.floor(current.coins / crop.seedPrice);
      if (maxAffordable <= 0) {
        farmSound.playSoftWarn();
        pushPopup('quick-actions-hud', 'เงินไม่พอปลูกครบทุกแปลง', 'warn');
        pushPopup('player-hud', 'เงินไม่พอ!', 'warn');
        setStatusMessage('เงินไม่พอปลูกครบทุกแปลง');
        return;
      }

      const plantCount = Math.min(emptyPlots.length, maxAffordable);
      const totalSpent = plantCount * crop.seedPrice;
      const isPartial = plantCount < emptyPlots.length;
      const targetIds = new Set(emptyPlots.slice(0, plantCount).map((e) => e.id));

      farmSound.playPlant();
      emptyPlots.slice(0, plantCount).forEach((e) => {
        pushPopup(e.id, `ปลูก${crop.nameTh}`, 'plant');
      });

      if (isPartial) {
        pushPopup('quick-actions-hud', 'เงินไม่พอปลูกครบทุกแปลง', 'warn');
        setStatusMessage(
          `เงินไม่พอปลูกครบทุกแปลง (ปลูก${crop.nameTh}ไป ${plantCount}/${emptyPlots.length} แปลง · -${totalSpent.toLocaleString('th-TH')} บาท)`
        );
      } else {
        pushPopup('quick-actions-hud', `ปลูก ${plantCount} แปลง (-${totalSpent.toLocaleString('th-TH')}฿)`, 'plant');
        setStatusMessage(
          `ปลูก${crop.nameTh}ทั้งหมด ${plantCount} แปลงพร้อมกันแล้ว! (-${totalSpent.toLocaleString('th-TH')} บาท)`
        );
      }

      setGame((prev) => {
        const nextEntities = prev.mapEntities.map((e) =>
          targetIds.has(e.id)
            ? {
                ...e,
                plotStatus: 'NEEDS_WATER' as const,
                cropId,
                wateredAt: null,
                readyAt: null,
              }
            : e
        );
        return {
          ...prev,
          coins: Math.max(0, prev.coins - totalSpent),
          mapEntities: nextEntities,
          plots: syncPlotsFromEntities(nextEntities),
        };
      });
    },
    [pushPopup]
  );

  const handleWaterAll = () => {
    const now = Date.now();
    setNowMs(now);
    const waiting = game.mapEntities.filter(
      (e) => e.kind === 'plot' && e.plotStatus === 'NEEDS_WATER'
    );
    if (waiting.length === 0) {
      farmSound.playSoftWarn();
      pushPopup('quick-actions-hud', 'ไม่มีแปลงที่รอรดน้ำ', 'warn');
      return;
    }

    farmSound.playWater();
    waiting.forEach((e) => pushPopup(e.id, 'รดน้ำแล้ว!', 'water'));
    pushPopup('quick-actions-hud', `รดน้ำ ${waiting.length} แปลง!`, 'water');

    setGame((prev) => {
      const buffs = getFarmBuildingBuffs(prev.mapEntities, prev.houseLevel, prev.offspring);
      const nextEntities = prev.mapEntities.map((e) => {
        if (e.kind !== 'plot' || e.plotStatus !== 'NEEDS_WATER' || !e.cropId) return e;
        const crop = CROPS[e.cropId];
        const growMs = Math.max(1000, Math.round(crop.growthSeconds * buffs.growthTimeMultiplier * 1000));
        return {
          ...e,
          plotStatus: 'GROWING' as const,
          wateredAt: now,
          readyAt: now + growMs,
          splashNonce: (e.splashNonce ?? 0) + 1,
        };
      });
      return {
        ...prev,
        mapEntities: nextEntities,
        plots: syncPlotsFromEntities(nextEntities),
      };
    });
    setStatusMessage(`รดน้ำทั้งหมด ${waiting.length} แปลงเรียบร้อย!`);
  };

  const handleHarvestAll = () => {
    const now = Date.now();
    setNowMs(now);
    const current = latestGameRef.current;

    const ripePlots = current.mapEntities.filter(
      (e) =>
        e.kind === 'plot' &&
        e.cropId &&
        (e.plotStatus === 'READY' ||
          (e.plotStatus === 'GROWING' &&
            e.readyAt !== null &&
            e.readyAt !== undefined &&
            now >= e.readyAt))
    );
    const ripeTrees = current.mapEntities.filter(
      (e) =>
        e.kind === 'tree' &&
        e.treeReadyAt !== null &&
        e.treeReadyAt !== undefined &&
        now >= e.treeReadyAt
    );

    const totalCount = ripePlots.length + ripeTrees.length;
    if (totalCount === 0) {
      farmSound.playSoftWarn();
      pushPopup('quick-actions-hud', 'ยังไม่มีผลผลิตพร้อมเก็บ', 'warn');
      return;
    }

    farmSound.playHarvest();

    ripePlots.forEach((e) => {
      if (e.cropId) {
        pushPopup(e.id, `+1 ${CROPS[e.cropId].nameTh}`, 'harvest');
      }
    });
    ripeTrees.forEach((e) => {
      pushPopup(e.id, '+1 ผลไม้สด', 'harvest');
    });

    setGame((prev) => {
      const buffs = getFarmBuildingBuffs(prev.mapEntities, prev.houseLevel, prev.offspring);
      const treeIntervalMs = Math.max(
        2000,
        Math.round(FRUIT_TREE_INTERVAL_SEC * buffs.growthTimeMultiplier * 1000)
      );
      const gainedCrops: Record<CropId, number> = {
        carrot: 0,
        corn: 0,
        tomato: 0,
      };
      let gainedFruits = 0;

      const nextEntities = prev.mapEntities.map((e) => {
        if (e.kind === 'plot') {
          const isDone =
            e.plotStatus === 'READY' ||
            (e.plotStatus === 'GROWING' &&
              e.readyAt !== null &&
              e.readyAt !== undefined &&
              now >= e.readyAt);
          if (!isDone || !e.cropId) return e;
          gainedCrops[e.cropId] = (gainedCrops[e.cropId] ?? 0) + 1;
          return {
            ...e,
            plotStatus: 'EMPTY' as const,
            cropId: null,
            wateredAt: null,
            readyAt: null,
          };
        }

        if (
          e.kind === 'tree' &&
          e.treeReadyAt !== null &&
          e.treeReadyAt !== undefined &&
          now >= e.treeReadyAt
        ) {
          gainedFruits += 1;
          return {
            ...e,
            treeReadyAt: now + treeIntervalMs,
          };
        }

        return e;
      });

      const harvestedPlots =
        gainedCrops.carrot + gainedCrops.corn + gainedCrops.tomato;

      return {
        ...prev,
        harvested: {
          carrot: Number(prev.harvested.carrot ?? 0) + gainedCrops.carrot,
          corn: Number(prev.harvested.corn ?? 0) + gainedCrops.corn,
          tomato: Number(prev.harvested.tomato ?? 0) + gainedCrops.tomato,
        },
        fruitCount: Number(prev.fruitCount ?? 0) + gainedFruits,
        totalHarvestedCount:
          Number(prev.totalHarvestedCount ?? 0) + harvestedPlots + gainedFruits,
        mapEntities: nextEntities,
        plots: syncPlotsFromEntities(nextEntities),
      };
    });

    pushPopup('quick-actions-hud', `+${totalCount} เข้าคลัง!`, 'harvest');
    pushPopup('player-hud', `เก็บเข้าคลัง +${totalCount}`, 'harvest');
    setStatusMessage(
      `เก็บเกี่ยวทั้งหมด ${totalCount} ชิ้นเข้าคลังเก็บของแล้ว · เปิดปุ่ม "คลังเก็บของ" เพื่อดูหรือขายผลผลิต`
    );
  };

  // --- Shop & House Upgrade Handlers ---
  const handleBuySeed = (cropId: CropId, qty: number) => {
    const crop = CROPS[cropId];
    const totalCost = crop.seedPrice * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage('เหรียญไม่พอสำหรับซื้อเมล็ดพันธุ์นี้');
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      seeds: {
        ...prev.seeds,
        [cropId]: prev.seeds[cropId] + qty,
      },
    }));
    setBuildKind(null);
    setActiveTool(`SEED_${cropId}`);
    setStatusMessage(`ซื้อ${crop.seedNameTh} ×${qty} แล้ว · คลิกที่แปลงว่างเพื่อปลูกได้เลย`);
  };

  const handleBuyPotion = (qty: number, totalCost: number) => {
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage('เหรียญไม่พอซื้อน้ำยาผสมพันธุ์');
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      potions: prev.potions + qty,
    }));
    setStatusMessage(`ซื้อน้ำยาผสมพันธุ์ ×${qty} ขวดแล้ว · นำไปผสมสัตว์ที่หน้า "เลี้ยงสัตว์" ได้เลย`);
  };

  const handleBuyDragonPotion = (qty: number) => {
    const totalCost = DRAGON_POTION_PRICE * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage(`เหรียญไม่พอซื้อน้ำยามังกร (ต้องการ ${totalCost.toLocaleString('th-TH')} บาท)`);
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      dragonPotions: prev.dragonPotions + qty,
    }));
    setStatusMessage(`ซื้อน้ำยามังกร ×${qty} ขวดแล้ว · ใช้ผสมสัตว์ระดับ Legendary (Rare Lv.5+)`);
  };

  const handleBuySacredPotion = (qty: number) => {
    const totalCost = SACRED_POTION_PRICE * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage(`เหรียญไม่พอซื้อน้ำยาศักดิ์สิทธิ์ (ต้องการ ${totalCost.toLocaleString('th-TH')} บาท)`);
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      sacredPotions: prev.sacredPotions + qty,
    }));
    setStatusMessage(`ซื้อน้ำยาศักดิ์สิทธิ์ ×${qty} ขวดแล้ว · ใช้ผสมสัตว์ระดับ God (Legendary Lv.10+)`);
  };

  const handleBuyAscensionMaterial = (matId: AscensionMaterialId, qty: number) => {
    const def = ASCENSION_MATERIALS[matId];
    const totalCost = def.price * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage(
        `เหรียญไม่พอซื้อ${def.nameTh} (ต้องการ ${totalCost.toLocaleString('th-TH')} บาท)`
      );
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      godEssence:
        matId === 'godEssence' ? (prev.godEssence ?? 0) + qty : prev.godEssence ?? 0,
      chronoCrystals:
        matId === 'chronoCrystal'
          ? (prev.chronoCrystals ?? 0) + qty
          : prev.chronoCrystals ?? 0,
      cosmicHearts:
        matId === 'cosmicHeart'
          ? (prev.cosmicHearts ?? 0) + qty
          : prev.cosmicHearts ?? 0,
    }));
    setStatusMessage(
      `ซื้อ ${def.nameTh} ×${qty} จากร้านค้าลับเรียบร้อย! (${def.descriptionTh})`
    );
  };

  const handleBuyEnhanceStone = (isAdvanced: boolean, qty: number) => {
    const unitPrice = isAdvanced ? ADV_ENHANCE_STONE_PRICE : ENHANCE_STONE_PRICE;
    const label = isAdvanced ? 'หินตีบวกขั้นสูง' : 'หินตีบวก';
    const totalCost = unitPrice * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage(
        `เหรียญไม่พอซื้อ${label} (ต้องการ ${totalCost.toLocaleString('th-TH')} บาท)`
      );
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      enhanceStones: isAdvanced
        ? prev.enhanceStones ?? 0
        : (prev.enhanceStones ?? 0) + qty,
      advEnhanceStones: isAdvanced
        ? (prev.advEnhanceStones ?? 0) + qty
        : prev.advEnhanceStones ?? 0,
    }));
    setStatusMessage(
      `ซื้อ ${label} ×${qty} ก้อนเรียบร้อย! นำไปอัปเกรดอุปกรณ์ได้ที่โรงตีเหล็ก (+1 ถึง +20)`
    );
  };

  const handleBuyMaterial = (matId: MaterialId, qty: number) => {
    const mat = MATERIALS[matId];
    const totalCost = mat.price * qty;
    if (game.coins < totalCost) {
      farmSound.playSoftWarn();
      setStatusMessage(`เหรียญไม่พอซื้อ${mat.nameTh}`);
      return;
    }

    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins - totalCost,
      materials: {
        ...prev.materials,
        [matId]: prev.materials[matId] + qty,
      },
    }));
    setStatusMessage(`ซื้อ${mat.nameTh} ×${qty} ชิ้นจากลุงไม้ NPC แล้ว!`);
  };

  const handlePullDivineBox = useCallback(
    (count: 1 | 10) => {
      const current = latestGameRef.current;
      const totalCost = DIVINE_ASCENSION_BOX_PRICE * count;
      if ((current.coins ?? 0) < totalCost) {
        farmSound.playSoftWarn();
        pushPopup('player-hud', 'เหรียญไม่พอ!', 'warn');
        setStatusMessage(
          `เหรียญไม่พอเปิดกล่องสุ่มจุติเทพเจ้า ×${count} (ต้องการ ${totalCost.toLocaleString('th-TH')} บาท)`
        );
        return;
      }

      const ownedTitles = new Set<CosmicTitleId>(current.unlockedTitles ?? []);
      const ownedAuras = new Set<CharacterAuraId>(current.unlockedAuras ?? []);
      let curPity = Math.max(0, Number(current.divineGachaPity ?? 0));
      let curTotalPulls = Math.max(0, Number(current.divineGachaTotalPulls ?? 0));

      let gainedAdvStones = 0;
      let gainedSacredPotions = 0;
      let gainedCosmicHearts = 0;
      let gainedBonusCoins = 0;
      let jackpotCount = 0;

      const pulls: DivineGachaPullEntry[] = [];

      for (let i = 0; i < count; i++) {
        curTotalPulls += 1;
        curPity += 1;

        const isPityTriggered = curPity >= DIVINE_ASCENSION_PITY_MAX;
        const isJackpot = isPityTriggered || Math.random() < DIVINE_ASCENSION_JACKPOT_RATE;

        if (isJackpot) {
          curPity = 0;
          jackpotCount += 1;

          const unownedItems: Array<
            | { kind: 'aura'; id: CharacterAuraId }
            | { kind: 'title'; id: CosmicTitleId }
          > = [
            ...CHARACTER_AURA_ORDER.filter((id) => !ownedAuras.has(id)).map((id) => ({
              kind: 'aura' as const,
              id,
            })),
            ...DIVINE_BOX_TITLE_ORDER.filter((id) => !ownedTitles.has(id)).map((id) => ({
              kind: 'title' as const,
              id,
            })),
          ];

          if (unownedItems.length > 0) {
            const chosen = unownedItems[Math.floor(Math.random() * unownedItems.length)];
            if (chosen.kind === 'aura') {
              ownedAuras.add(chosen.id);
              pulls.push({
                pullNumber: curTotalPulls,
                isJackpot: true,
                isPityTriggered,
                rewardKind: 'aura',
                auraId: chosen.id,
                labelTh: `ออร่า 3D: ${CHARACTER_AURAS[chosen.id].nameTh}`,
              });
            } else {
              ownedTitles.add(chosen.id);
              pulls.push({
                pullNumber: curTotalPulls,
                isJackpot: true,
                isPityTriggered,
                rewardKind: 'title',
                titleId: chosen.id,
                labelTh: `ฉายาเรืองแสง: ${COSMIC_TITLES[chosen.id].tagTh}`,
              });
            }
          } else {
            gainedBonusCoins += 20_000_000;
            gainedCosmicHearts += 3;
            pulls.push({
              pullNumber: curTotalPulls,
              isJackpot: true,
              isPityTriggered,
              rewardKind: 'duplicate_jackpot',
              labelTh: 'ครบทุกชิ้นแล้ว! ชดเชย +20M฿ & +3 หัวใจจักรวาล',
            });
          }
        } else {
          const roll = Math.random();
          if (roll < 0.4) {
            const amt = 5 + Math.floor(Math.random() * 8);
            gainedAdvStones += amt;
            pulls.push({
              pullNumber: curTotalPulls,
              isJackpot: false,
              isPityTriggered: false,
              rewardKind: 'advEnhanceStones',
              amount: amt,
              labelTh: `หินตีบวกขั้นสูง ×${amt}`,
            });
          } else if (roll < 0.72) {
            const amt = 3 + Math.floor(Math.random() * 6);
            gainedSacredPotions += amt;
            pulls.push({
              pullNumber: curTotalPulls,
              isJackpot: false,
              isPityTriggered: false,
              rewardKind: 'sacredPotions',
              amount: amt,
              labelTh: `น้ำยาศักดิ์สิทธิ์ ×${amt}`,
            });
          } else {
            const amt = 2 + Math.floor(Math.random() * 4);
            gainedCosmicHearts += amt;
            pulls.push({
              pullNumber: curTotalPulls,
              isJackpot: false,
              isPityTriggered: false,
              rewardKind: 'cosmicHearts',
              amount: amt,
              labelTh: `หัวใจจักรวาล ×${amt}`,
            });
          }
        }
      }

      const nextUnlockedAuras = Array.from(ownedAuras);
      const nextUnlockedTitles = Array.from(ownedTitles);

      setGame((prev) => {
        if ((prev.coins ?? 0) < totalCost) return prev;
        return {
          ...prev,
          coins: Math.max(0, prev.coins - totalCost + gainedBonusCoins),
          advEnhanceStones: (prev.advEnhanceStones ?? 0) + gainedAdvStones,
          sacredPotions: (prev.sacredPotions ?? 0) + gainedSacredPotions,
          cosmicHearts: (prev.cosmicHearts ?? 0) + gainedCosmicHearts,
          unlockedAuras: nextUnlockedAuras,
          unlockedTitles: nextUnlockedTitles,
          equippedAura:
            prev.equippedAura ??
            pulls.find((p) => p.rewardKind === 'aura')?.auraId ??
            null,
          equippedTitle:
            prev.equippedTitle ??
            pulls.find((p) => p.rewardKind === 'title')?.titleId ??
            null,
          divineGachaPity: curPity,
          divineGachaTotalPulls: curTotalPulls,
        };
      });

      setLastDivinePulls(pulls);

      if (jackpotCount > 0) {
        farmSound.playBreedSuccess();
        pushPopup('player-hud', '🎉 แจ็คพอต 0.1%!', 'harvest');
        const firstJackpot = pulls.find((p) => p.isJackpot);
        setStatusMessage(
          `✨ ยินดีด้วย!! เปิดกล่องจุติเทพเจ้าได้รางวัลใหญ่ 0.1% (${firstJackpot?.labelTh ?? ''})! Pity รีเซ็ตเป็น 0/${DIVINE_ASCENSION_PITY_MAX}`
        );
      } else {
        farmSound.playBuy();
        setStatusMessage(
          `เปิดกล่องจุติเทพเจ้า ×${count} แล้ว! รับวัตถุดิบปลอบใจ · สะสม Pity ${curPity.toLocaleString('th-TH')}/${DIVINE_ASCENSION_PITY_MAX.toLocaleString('th-TH')}`
        );
      }
    },
    [pushPopup]
  );

  const handleEquipTitle = useCallback((titleId: CosmicTitleId | null) => {
    setGame((prev) => {
      if (titleId && !(prev.unlockedTitles ?? []).includes(titleId)) {
        return prev;
      }
      farmSound.playBuy();
      setStatusMessage(
        titleId
          ? `สวมใส่ฉายาเรืองแสง ${COSMIC_TITLES[titleId].tagTh} แล้ว! (${COSMIC_TITLES[titleId].statSummaryTh})`
          : 'ถอดฉายาออกเรียบร้อย'
      );
      return {
        ...prev,
        equippedTitle: titleId,
      };
    });
  }, []);

  const handleEquipAura = useCallback((auraId: CharacterAuraId | null) => {
    setGame((prev) => {
      if (auraId && !(prev.unlockedAuras ?? []).includes(auraId)) {
        return prev;
      }
      farmSound.playBuy();
      setStatusMessage(
        auraId
          ? `สวมใส่ออร่า 3D "${CHARACTER_AURAS[auraId].nameTh}" แล้ว! (ATK & HP +250% · เดินไว +50%)`
          : 'ถอดออร่า 3D ออกเรียบร้อย'
      );
      return {
        ...prev,
        equippedAura: auraId,
      };
    });
  }, []);

  const handleSellCrop = (cropId: CropId, qty: number) => {
    const current = latestGameRef.current;
    const owned = Math.max(0, Number(current.harvested[cropId] ?? 0));
    const sellQty = Math.min(owned, Math.max(0, Math.floor(qty)));
    if (sellQty <= 0) return;

    const crop = CROPS[cropId];
    const cropMult = getFarmCropSellMultiplier(
      current.offspring,
      current.mapEntities,
      current.houseLevel,
      current.equippedTitle ?? null
    );
    const unitPrice = getCropSellPriceWithBonus(crop.sellPrice, cropMult);
    const earned = sellQty * unitPrice;
    farmSound.playCoin();
    pushPopup('player-hud', `+${earned.toLocaleString('th-TH')}฿`, 'coin');

    setGame((prev) => {
      const prevOwned = Math.max(0, Number(prev.harvested[cropId] ?? 0));
      const actualSell = Math.min(prevOwned, sellQty);
      if (actualSell <= 0) return prev;
      const prevMult = getFarmCropSellMultiplier(
        prev.offspring,
        prev.mapEntities,
        prev.houseLevel,
        prev.equippedTitle ?? null
      );
      const prevUnitPrice = getCropSellPriceWithBonus(crop.sellPrice, prevMult);
      const actualEarned = actualSell * prevUnitPrice;
      return {
        ...prev,
        coins: Number(prev.coins ?? 0) + actualEarned,
        totalEarnedCoins: Number(prev.totalEarnedCoins ?? 0) + actualEarned,
        harvested: {
          ...prev.harvested,
          [cropId]: prevOwned - actualSell,
        },
      };
    });
    setStatusMessage(
      `ขาย${crop.nameTh} ×${sellQty} ได้รับ +${earned.toLocaleString('th-TH')} เหรียญ!${
        cropMult > 1 ? ` (รวมโบนัสฟาร์ม ×${cropMult})` : ''
      }`
    );
  };

  const handleSellFruit = (qty: number) => {
    const current = latestGameRef.current;
    const owned = Math.max(0, Number(current.fruitCount ?? 0));
    const sellQty = Math.min(owned, Math.max(0, Math.floor(qty)));
    if (sellQty <= 0) return;

    const incomeMult = getFarmBuildingBuffs(
      current.mapEntities,
      current.houseLevel,
      current.offspring,
      current.equippedTitle ?? null
    ).farmIncomeMultiplier;
    const unitPrice = Math.max(FRUIT_SELL_PRICE, Math.round(FRUIT_SELL_PRICE * incomeMult));
    const earned = sellQty * unitPrice;
    farmSound.playCoin();
    pushPopup('player-hud', `+${earned.toLocaleString('th-TH')}฿`, 'coin');

    setGame((prev) => {
      const prevOwned = Math.max(0, Number(prev.fruitCount ?? 0));
      const actualSell = Math.min(prevOwned, sellQty);
      if (actualSell <= 0) return prev;
      const prevMult = getFarmBuildingBuffs(
        prev.mapEntities,
        prev.houseLevel,
        prev.offspring,
        prev.equippedTitle ?? null
      ).farmIncomeMultiplier;
      const prevUnit = Math.max(FRUIT_SELL_PRICE, Math.round(FRUIT_SELL_PRICE * prevMult));
      const actualEarned = actualSell * prevUnit;
      return {
        ...prev,
        coins: Number(prev.coins ?? 0) + actualEarned,
        totalEarnedCoins: Number(prev.totalEarnedCoins ?? 0) + actualEarned,
        fruitCount: prevOwned - actualSell,
      };
    });
    setStatusMessage(
      `ขายผลไม้สด ×${sellQty} ได้รับ +${earned.toLocaleString('th-TH')} เหรียญ!`
    );
  };

  const handleSellAnimalProduct = (prodId: AnimalProductId, qty: number) => {
    const current = latestGameRef.current;
    const owned = Math.max(0, Number(current.animalProducts[prodId] ?? 0));
    const sellQty = Math.min(owned, Math.max(0, Math.floor(qty)));
    if (sellQty <= 0) return;

    const prod = ANIMAL_PRODUCTS[prodId];
    const incomeMult = getFarmBuildingBuffs(
      current.mapEntities,
      current.houseLevel,
      current.offspring,
      current.equippedTitle ?? null
    ).farmIncomeMultiplier;
    const unitPrice = Math.max(prod.sellPrice, Math.round(prod.sellPrice * incomeMult));
    const earned = sellQty * unitPrice;
    farmSound.playCoin();
    pushPopup('player-hud', `+${earned.toLocaleString('th-TH')}฿`, 'coin');

    setGame((prev) => {
      const prevOwned = Math.max(0, Number(prev.animalProducts[prodId] ?? 0));
      const actualSell = Math.min(prevOwned, sellQty);
      if (actualSell <= 0) return prev;
      const prevMult = getFarmBuildingBuffs(
        prev.mapEntities,
        prev.houseLevel,
        prev.offspring,
        prev.equippedTitle ?? null
      ).farmIncomeMultiplier;
      const prevUnit = Math.max(prod.sellPrice, Math.round(prod.sellPrice * prevMult));
      const actualEarned = actualSell * prevUnit;
      return {
        ...prev,
        coins: Number(prev.coins ?? 0) + actualEarned,
        totalEarnedCoins: Number(prev.totalEarnedCoins ?? 0) + actualEarned,
        animalProducts: {
          ...prev.animalProducts,
          [prodId]: prevOwned - actualSell,
        },
      };
    });
    setStatusMessage(
      `ขาย${prod.nameTh} ×${sellQty} ได้รับ +${earned.toLocaleString('th-TH')} เหรียญ!`
    );
  };

  const handleSellAll = () => {
    const current = latestGameRef.current;
    const buffs = getFarmBuildingBuffs(
      current.mapEntities,
      current.houseLevel,
      current.offspring,
      current.equippedTitle ?? null
    );
    const cropMult = buffs.cropSellMultiplier;
    const incomeMult = buffs.farmIncomeMultiplier;
    const fruitUnit = Math.max(FRUIT_SELL_PRICE, Math.round(FRUIT_SELL_PRICE * incomeMult));
    const cropEarned = CROP_ORDER.reduce(
      (sum, id) =>
        sum +
        Math.max(0, Number(current.harvested[id] ?? 0)) *
          getCropSellPriceWithBonus(CROPS[id].sellPrice, cropMult),
      0
    );
    const fruitEarned = Math.max(0, Number(current.fruitCount ?? 0)) * fruitUnit;
    const animalEarned = ANIMAL_PRODUCT_ORDER.reduce(
      (sum, id) =>
        sum +
        Math.max(0, Number(current.animalProducts[id] ?? 0)) *
          Math.max(
            ANIMAL_PRODUCTS[id].sellPrice,
            Math.round(ANIMAL_PRODUCTS[id].sellPrice * incomeMult)
          ),
      0
    );
    const totalEarned = cropEarned + fruitEarned + animalEarned;
    if (totalEarned <= 0) return;

    farmSound.playCoin();
    pushPopup('player-hud', `+${totalEarned.toLocaleString('th-TH')}฿`, 'coin');
    setGame((prev) => {
      const prevBuffs = getFarmBuildingBuffs(
        prev.mapEntities,
        prev.houseLevel,
        prev.offspring,
        prev.equippedTitle ?? null
      );
      const prevMult = prevBuffs.cropSellMultiplier;
      const prevIncomeMult = prevBuffs.farmIncomeMultiplier;
      const prevFruitUnit = Math.max(
        FRUIT_SELL_PRICE,
        Math.round(FRUIT_SELL_PRICE * prevIncomeMult)
      );
      const prevCrop = CROP_ORDER.reduce(
        (sum, id) =>
          sum +
          Math.max(0, Number(prev.harvested[id] ?? 0)) *
            getCropSellPriceWithBonus(CROPS[id].sellPrice, prevMult),
        0
      );
      const prevFruit = Math.max(0, Number(prev.fruitCount ?? 0)) * prevFruitUnit;
      const prevAnimal = ANIMAL_PRODUCT_ORDER.reduce(
        (sum, id) =>
          sum +
          Math.max(0, Number(prev.animalProducts[id] ?? 0)) *
            Math.max(
              ANIMAL_PRODUCTS[id].sellPrice,
              Math.round(ANIMAL_PRODUCTS[id].sellPrice * prevIncomeMult)
            ),
        0
      );
      const actualEarned = prevCrop + prevFruit + prevAnimal;
      if (actualEarned <= 0) return prev;

      return {
        ...prev,
        coins: Number(prev.coins ?? 0) + actualEarned,
        totalEarnedCoins: Number(prev.totalEarnedCoins ?? 0) + actualEarned,
        fruitCount: 0,
        harvested: {
          carrot: 0,
          corn: 0,
          tomato: 0,
        },
        animalProducts: {
          egg: 0,
          milk: 0,
          wool: 0,
          truffle: 0,
          fluff: 0,
          dragon_scale: 0,
          god_dust: 0,
        },
      };
    });
    setStatusMessage(
      `ขายผลผลิตทั้งหมดเรียบร้อย ได้รับ +${totalEarned.toLocaleString('th-TH')} เหรียญ!${
        cropMult > 1 ? ` (โบนัสฟาร์ม ×${cropMult})` : ''
      }`
    );
  };

  // --- Pet Management, Purchase, Upgrade & Production Handlers ---
  const handleOpenPetManager = useCallback((petId?: string) => {
    if (petId) {
      setSelectedPetId(petId);
    }
    setPetsSubTab('MANAGE');
    setActiveTab('PETS');
  }, []);

  const handleBuyPet = useCallback(
    (species: AnimalSpeciesId) => {
      const sp = ANIMAL_SPECIES[species];
      const now = Date.now();
      setNowMs(now);

      setGame((prev) => {
        if (prev.offspring.length >= 50) {
          farmSound.playSoftWarn();
          setStatusMessage('สัตว์เลี้ยงเต็มคลังแล้ว (สูงสุด 50 ตัว)');
          return prev;
        }
        if (prev.coins < sp.buyPrice) {
          farmSound.playSoftWarn();
          setStatusMessage(`เหรียญไม่พอซื้อ${sp.nameTh} (ต้องการ ${sp.buyPrice} บาท)`);
          return prev;
        }

        const idx = prev.offspring.length + 1;
        const newPet: OffspringAnimal = {
          id: `pet-${now}-${idx}`,
          name: `${sp.nameTh} #${idx}`,
          species,
          fatherSpecies: species,
          motherSpecies: species,
          rarity: 'Common',
          level: 1,
          origin: 'bought',
          productReadyAt: now + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
          hp: sp.baseHp,
          maxHp: sp.baseHp,
          atk: sp.baseAtk,
          def: sp.baseDef,
          wins: 0,
          createdAt: now,
        };

        const nextParty =
          prev.selectedPartyIds.length < 3
            ? [...prev.selectedPartyIds, newPet.id]
            : prev.selectedPartyIds;

        farmSound.playBuy();
        setSelectedPetId(newPet.id);
        setStatusMessage(
          `ซื้อ${sp.nameTh}เข้าคอกเรียบร้อย! จะเริ่มวิ่งเล่นในคอกและผลิต${ANIMAL_PRODUCTS[sp.productId].nameTh}`
        );

        return {
          ...prev,
          coins: prev.coins - sp.buyPrice,
          offspring: [newPet, ...prev.offspring],
          selectedPartyIds: nextParty,
        };
      });
    },
    []
  );

  const handleUpgradePet = useCallback(
    (petId: string) => {
      const now = Date.now();
      setNowMs(now);

      const snapshot = latestGameRef.current;
      const targetSnapshot = snapshot.offspring.find((p) => p.id === petId);
      if (!targetSnapshot) return;

      const check = checkPetUpgradeRequirements(
        targetSnapshot.level,
        snapshot.coins,
        snapshot.harvested,
        snapshot.fruitCount
      );

      if (!check.nextUpgrade) {
        farmSound.playSoftWarn();
        setStatusMessage(check.summaryMessageTh);
        return;
      }

      if (!check.canUpgrade) {
        farmSound.playSoftWarn();
        setStatusMessage(`อัปเกรด ${targetSnapshot.name} เป็น Lv.${check.nextUpgrade.targetLevel} ไม่ได้: ${check.summaryMessageTh}`);
        return;
      }

      const cfg = check.nextUpgrade;
      const gains = getPetUpgradeStatGains(targetSnapshot.rarity, cfg);
      farmSound.playBreedSuccess();
      pushPopup(petId, `Lv.${cfg.targetLevel}!`, 'harvest');
      setStatusMessage(
        `อัปเกรด ${targetSnapshot.name} เป็น Lv.${cfg.targetLevel} แล้ว! HP +${gains.hpGain.toLocaleString('th-TH')} · ATK +${gains.atkGain.toLocaleString('th-TH')} และผลิตไอเทมเร็วขึ้น`
      );

      setGame((prev) => {
        const target = prev.offspring.find((p) => p.id === petId);
        if (!target) return prev;
        const innerCheck = checkPetUpgradeRequirements(
          target.level,
          prev.coins,
          prev.harvested,
          prev.fruitCount
        );
        if (!innerCheck.nextUpgrade || !innerCheck.canUpgrade) {
          return prev;
        }
        const innerCfg = innerCheck.nextUpgrade;
        const innerGains = getPetUpgradeStatGains(target.rarity, innerCfg);

        const nextHarvested = { ...prev.harvested };
        CROP_ORDER.forEach((cid) => {
          const req = Number(innerCfg.cropsCost[cid] ?? 0);
          const curOwned = Number(nextHarvested[cid] ?? 0);
          if (req > 0) nextHarvested[cid] = Math.max(0, curOwned - req);
        });

        const nextProdIntervalMs =
          (PET_PRODUCTION_SECONDS_BY_LEVEL[innerCfg.targetLevel] ?? 6) * 1000;

        const nextOffspring = prev.offspring.map((p) => {
          if (p.id !== petId) return p;
          const clamped = clampPetStatsToRebalance(p.rarity, {
            hp: Number(p.maxHp ?? 0) + Number(innerGains.hpGain),
            maxHp: Number(p.maxHp ?? 0) + Number(innerGains.hpGain),
            atk: Number(p.atk ?? 0) + Number(innerGains.atkGain),
            def: Number(p.def ?? 0) + Number(innerGains.defGain),
            level: innerCfg.targetLevel,
          });
          const nextReadyAt =
            p.productReadyAt != null && p.productReadyAt > now
              ? Math.min(p.productReadyAt, now + nextProdIntervalMs)
              : p.productReadyAt ?? now + nextProdIntervalMs;

          return {
            ...p,
            level: innerCfg.targetLevel,
            maxHp: clamped.maxHp,
            hp: clamped.maxHp,
            atk: clamped.atk,
            def: clamped.def,
            productReadyAt: nextReadyAt,
          };
        });

        return {
          ...prev,
          coins: Math.max(0, Number(prev.coins ?? 0) - Number(innerCfg.coinCost)),
          harvested: nextHarvested,
          fruitCount: Math.max(0, Number(prev.fruitCount ?? 0) - Number(innerCfg.fruitCost)),
          offspring: nextOffspring,
        };
      });
    },
    [pushPopup]
  );

  const handleCollectPetProduct = useCallback(
    (petId: string) => {
      const now = Date.now();
      setNowMs(now);

      setGame((prev) => {
        const hasPen = prev.mapEntities.some((e) => e.kind === 'pen');
        if (!hasPen) {
          farmSound.playSoftWarn();
          setStatusMessage('สร้างคอกสัตว์เลี้ยงบนแผนที่ก่อนเพื่อเก็บไอเทมจากสัตว์');
          return prev;
        }

        const target = prev.offspring.find((p) => p.id === petId);
        if (!target || target.productReadyAt == null || now < target.productReadyAt) {
          return prev;
        }

        const reward = getPetProductReward(
          target,
          prev.houseLevel,
          prev.equippedTitle ?? null
        );
        const intervalSec = getPetProductionSeconds(target.level);

        farmSound.playHarvest();
        pushPopup(petId, `+${reward.quantity} ${reward.productNameTh}`, 'harvest');
        setStatusMessage(
          `เก็บ ${reward.productNameTh} ×${reward.quantity} จาก ${target.name} เข้าคลัง (มูลค่า ${reward.coinPayout.toLocaleString('th-TH')} บาท)`
        );

        return {
          ...prev,
          animalProducts: {
            ...prev.animalProducts,
            [reward.productId]: (prev.animalProducts[reward.productId] ?? 0) + reward.quantity,
          },
          totalHarvestedCount: prev.totalHarvestedCount + reward.quantity,
          offspring: prev.offspring.map((p) =>
            p.id === petId
              ? { ...p, productReadyAt: now + intervalSec * 1000 }
              : p
          ),
        };
      });
    },
    [pushPopup]
  );

  const handleCollectAllPetProducts = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    const current = latestGameRef.current;

    const hasPen = current.mapEntities.some((e) => e.kind === 'pen');
    if (!hasPen) {
      farmSound.playSoftWarn();
      pushPopup('quick-actions-hud', 'สร้างคอกสัตว์ก่อนนะ', 'warn');
      setStatusMessage('สร้างคอกสัตว์เลี้ยงบนแผนที่ก่อนเพื่อเก็บของจากสัตว์ทั้งหมด');
      return;
    }

    const readyPets = current.offspring.filter(
      (p) => p.productReadyAt != null && now >= p.productReadyAt
    );
    if (readyPets.length === 0) {
      farmSound.playSoftWarn();
      pushPopup('quick-actions-hud', 'สัตว์กำลังผลิตของอยู่...', 'warn');
      return;
    }

    let totalCoins = 0;
    let totalItems = 0;
    const collectedByProd: Partial<Record<AnimalProductId, number>> = {};

    readyPets.forEach((pet) => {
      const reward = getPetProductReward(
        pet,
        current.houseLevel,
        current.equippedTitle ?? null
      );
      totalCoins += reward.coinPayout;
      totalItems += reward.quantity;
      collectedByProd[reward.productId] =
        (collectedByProd[reward.productId] ?? 0) + reward.quantity;
      pushPopup(pet.id, `+${reward.coinPayout.toLocaleString('th-TH')}฿`, 'coin');
    });

    farmSound.playCoin();
    window.setTimeout(() => farmSound.playHarvest(), 80);
    pushPopup('quick-actions-hud', `+${totalCoins.toLocaleString('th-TH')}฿ (${readyPets.length} ตัว)`, 'coin');
    pushPopup('player-hud', `+${totalCoins.toLocaleString('th-TH')}฿`, 'coin');

    const summaryParts = ANIMAL_PRODUCT_ORDER.filter((id) => (collectedByProd[id] ?? 0) > 0).map(
      (id) => `${ANIMAL_PRODUCTS[id].nameTh} ×${collectedByProd[id]}`
    );
    setStatusMessage(
      `เก็บของสัตว์ทั้งหมด ${readyPets.length} ตัว! รับ +${totalCoins.toLocaleString('th-TH')} บาท พร้อมเข้าคลัง (${summaryParts.join(', ')})`
    );

    setGame((prev) => {
      if (!prev.mapEntities.some((e) => e.kind === 'pen')) return prev;
      let innerCoins = 0;
      let innerItems = 0;
      const nextProducts = { ...prev.animalProducts };

      const nextOffspring = prev.offspring.map((p) => {
        if (p.productReadyAt == null || now < p.productReadyAt) return p;
        const reward = getPetProductReward(p, prev.houseLevel, prev.equippedTitle ?? null);
        innerCoins += reward.coinPayout;
        innerItems += reward.quantity;
        nextProducts[reward.productId] =
          (nextProducts[reward.productId] ?? 0) + reward.quantity;

        const intervalSec = getPetProductionSeconds(p.level);
        return {
          ...p,
          productReadyAt: now + intervalSec * 1000,
        };
      });

      if (innerCoins <= 0 && innerItems <= 0) return prev;

      return {
        ...prev,
        coins: Number(prev.coins ?? 0) + innerCoins,
        totalEarnedCoins: Number(prev.totalEarnedCoins ?? 0) + innerCoins,
        totalHarvestedCount: Number(prev.totalHarvestedCount ?? 0) + innerItems,
        animalProducts: nextProducts,
        offspring: nextOffspring,
      };
    });
  }, [pushPopup]);

  // --- NPC Customer Trade & Dismiss Handlers ---
  const handleSellToNpc = useCallback(() => {
    if (!npcCustomer) return;

    const current = latestGameRef.current;
    let owned = 0;
    let itemLabel = '';

    if (npcCustomer.itemKind === 'crop' && npcCustomer.cropId) {
      owned = current.harvested[npcCustomer.cropId] ?? 0;
      itemLabel = CROPS[npcCustomer.cropId].nameTh;
    } else if (npcCustomer.itemKind === 'fruit') {
      owned = current.fruitCount;
      itemLabel = 'ผลไม้สด';
    } else if (npcCustomer.itemKind === 'animalProduct' && npcCustomer.productId) {
      owned = current.animalProducts[npcCustomer.productId] ?? 0;
      itemLabel = ANIMAL_PRODUCTS[npcCustomer.productId].nameTh;
    }

    if (owned < npcCustomer.quantity) {
      farmSound.playSoftWarn();
      setStatusMessage(
        `สินค้าไม่พอขายให้ ${npcCustomer.persona.nameTh} (ต้องการ ${itemLabel} ${npcCustomer.quantity} ชิ้น)`
      );
      return;
    }

    const buffs = getFarmBuildingBuffs(current.mapEntities, current.houseLevel, current.offspring);
    const rollCount = buffs.npcBonusMultiplier > 1 ? 2 : 1;
    const bonusMats: MaterialId[] = [];
    for (let i = 0; i < rollCount; i++) {
      bonusMats.push(pickRandomBonusMaterial());
    }
    const bonusCounts: Partial<Record<MaterialId, number>> = {};
    bonusMats.forEach((m) => {
      bonusCounts[m] = (bonusCounts[m] ?? 0) + 1;
    });
    const bonusText = (Object.keys(bonusCounts) as MaterialId[])
      .map((m) => `+${bonusCounts[m]} ${MATERIALS[m].nameTh}`)
      .join(', ');
    const now = Date.now();

    farmSound.playCoin();
    window.setTimeout(() => farmSound.playBreedSuccess(), 140);

    pushPopup('npc-customer', `+${npcCustomer.totalPrice} บาท`, 'coin');
    window.setTimeout(() => {
      pushPopup(
        'npc-customer',
        rollCount > 1 ? `โบนัสโกดัง ×2: ${bonusText}!` : `${bonusText}!`,
        'harvest'
      );
    }, 180);

    setGame((prev) => {
      const nextHarvested = { ...prev.harvested };
      let nextFruitCount = prev.fruitCount;
      const nextAnimalProducts = { ...prev.animalProducts };
      const nextMats = { ...prev.materials };

      if (npcCustomer.itemKind === 'crop' && npcCustomer.cropId) {
        nextHarvested[npcCustomer.cropId] = Math.max(
          0,
          nextHarvested[npcCustomer.cropId] - npcCustomer.quantity
        );
      } else if (npcCustomer.itemKind === 'fruit') {
        nextFruitCount = Math.max(0, nextFruitCount - npcCustomer.quantity);
      } else if (npcCustomer.itemKind === 'animalProduct' && npcCustomer.productId) {
        nextAnimalProducts[npcCustomer.productId] = Math.max(
          0,
          nextAnimalProducts[npcCustomer.productId] - npcCustomer.quantity
        );
      }

      bonusMats.forEach((m) => {
        nextMats[m] = (nextMats[m] ?? 0) + 1;
      });

      return {
        ...prev,
        coins: prev.coins + npcCustomer.totalPrice,
        totalEarnedCoins: prev.totalEarnedCoins + npcCustomer.totalPrice,
        harvested: nextHarvested,
        fruitCount: nextFruitCount,
        animalProducts: nextAnimalProducts,
        materials: nextMats,
      };
    });

    const rewardSummary = `ขาย ${itemLabel} ×${npcCustomer.quantity} ให้ ${npcCustomer.persona.nameTh} ได้ +${npcCustomer.totalPrice} บาท และสุ่มรับ ${bonusText}!${
      rollCount > 1 ? ' (โกดังเก็บของ ×2)' : ''
    }`;
    setLastNpcRewardNote(`${bonusText} จาก ${npcCustomer.persona.nameTh}`);
    setStatusMessage(rewardSummary);
    setNpcCustomer(null);
    setNextNpcAtMs(now + NPC_SPAWN_INTERVAL_SEC * 1000);
  }, [npcCustomer, pushPopup]);

  const handleDismissNpc = useCallback(() => {
    if (!npcCustomer) return;
    const now = Date.now();
    setStatusMessage(
      `${npcCustomer.persona.nameTh} กลับไปแล้ว · ลูกค้าคนถัดไปจะเดินเข้ามาในอีก ${NPC_SPAWN_INTERVAL_SEC} วินาที`
    );
    setNpcCustomer(null);
    setNextNpcAtMs(now + NPC_SPAWN_INTERVAL_SEC * 1000);
  }, [npcCustomer]);

  const handleUpgradeHouse = () => {
    const cfg = getHouseUpgradeConfig(game.houseLevel);
    const nextLvl = cfg.targetLevel;

    if (game.coins < cfg.coinCost) {
      farmSound.playSoftWarn();
      setStatusMessage(
        `เหรียญไม่พออัปเกรดบ้าน Lv.${nextLvl} (ต้องการ ${cfg.coinCost.toLocaleString('th-TH')} บาท)`
      );
      return;
    }

    const hasAllMats = MATERIAL_ORDER.every(
      (id) => (game.materials[id] ?? 0) >= (cfg.materialsCost[id] ?? 0)
    );
    if (!hasAllMats) {
      farmSound.playSoftWarn();
      setStatusMessage(`วัสดุก่อสร้างไม่พออัปเกรดบ้านเป็น Lv.${nextLvl}`);
      return;
    }

    farmSound.playBreedSuccess();
    const houseEntity = game.mapEntities.find((e) => e.kind === 'house');
    if (houseEntity) {
      pushPopup(houseEntity.id, `บ้าน Lv.${nextLvl}!`, 'harvest');
    }

    setGame((prev) => {
      const innerCfg = getHouseUpgradeConfig(prev.houseLevel);
      if (prev.coins < innerCfg.coinCost) return prev;
      const nextMats = { ...prev.materials };
      MATERIAL_ORDER.forEach((id) => {
        const req = innerCfg.materialsCost[id] ?? 0;
        if (req > 0) nextMats[id] = Math.max(0, nextMats[id] - req);
      });
      return {
        ...prev,
        coins: prev.coins - innerCfg.coinCost,
        materials: nextMats,
        houseLevel: innerCfg.targetLevel,
      };
    });
    setStatusMessage(
      nextLvl % 5 === 0
        ? `วิวัฒนาการบ้าน Lv.${nextLvl} สำเร็จ! ปลดล็อกรูปลักษณ์ & ออร่าใหม่ · รายได้ฟาร์ม +${cfg.nextIncomeBonusPct}% · คอกสูงสุด ${cfg.maxPensUnlocked} คอก`
        : `อัปเกรดบ้านเป็น Lv.${nextLvl} แล้ว! รายได้ฟาร์ม +${cfg.nextIncomeBonusPct}% · คอกสูงสุด ${cfg.maxPensUnlocked} คอก · สิ่งปลูกสร้าง ${cfg.maxBuildingsUnlocked} ชิ้น`
    );
  };

  const canRescueSeed = useMemo(() => {
    const hasAnySeeds = CROP_ORDER.some((id) => game.seeds[id] > 0);
    const hasAnyHarvest =
      CROP_ORDER.some((id) => game.harvested[id] > 0) ||
      game.fruitCount > 0 ||
      ANIMAL_PRODUCT_ORDER.some((id) => game.animalProducts[id] > 0);
    const hasActiveCropOrTree = game.mapEntities.some(
      (e) =>
        (e.kind === 'plot' && e.plotStatus !== 'EMPTY') || e.kind === 'tree'
    );
    return (
      game.coins < CROPS.carrot.seedPrice &&
      !hasAnySeeds &&
      !hasAnyHarvest &&
      !hasActiveCropOrTree
    );
  }, [game]);

  const handleClaimRescueSeed = () => {
    farmSound.playBuy();
    setGame((prev) => ({
      ...prev,
      seeds: { ...prev.seeds, carrot: prev.seeds.carrot + 1 },
    }));
    setBuildKind(null);
    setActiveTool('SEED_carrot');
    setStatusMessage('ได้รับเมล็ดแครอทเริ่มต้นฟรี +1 แล้ว!');
  };

  // --- Admin / Developer Max-Out Helper ---
  const applyAdminMaxOut = useCallback(
    (prev: GameState, overrideCharacter?: CharacterConfig): GameState => {
      const now = Date.now();
      const targetSize = 30;
      const nextFarmSize = Math.max(prev.farmSize ?? 8, targetSize);
      const { farmSize, expansionLevel } = normalizeExpansionNumbers(nextFarmSize);
      const layout = getWorldLayout(farmSize);

      const adminPets: OffspringAnimal[] = [1, 2, 3].map((slot) => ({
        id: `admin-godsss-${slot}`,
        name: `เทพดาราเอกภพ (ADMIN #${slot})`,
        species: 'astral_deity',
        fatherSpecies: 'astral_deity',
        motherSpecies: 'astral_deity',
        rarity: 'godSSS',
        passiveSkill: 'godsss_omni_double',
        level: 99,
        origin: 'bred',
        productReadyAt: now + 4000,
        hp: 9999,
        maxHp: 9999,
        atk: 999,
        def: 999,
        wins: 99,
        createdAt: now - slot,
      }));

      const nonAdminPets = prev.offspring.filter((p) => !p.id.startsWith('admin-godsss-'));
      const mergedOffspring = [...adminPets, ...nonAdminPets].slice(0, 50);

      const adminWeapon: OwnedGearItem = {
        uid: 'admin-gear-weapon-20',
        defId: 'eq_weapon_5',
        quantity: 1,
        enhanceLevel: MAX_GEAR_ENHANCE_LEVEL,
        obtainedAt: now,
      };
      const adminArmor: OwnedGearItem = {
        uid: 'admin-gear-armor-20',
        defId: 'eq_armor_5',
        quantity: 1,
        enhanceLevel: MAX_GEAR_ENHANCE_LEVEL,
        obtainedAt: now,
      };
      const filteredGear = prev.gearInventory.filter(
        (g) => g.uid !== 'admin-gear-weapon-20' && g.uid !== 'admin-gear-armor-20'
      );

      return {
        ...prev,
        isAdminMode: true,
        character: overrideCharacter ?? prev.character,
        coins: 999_999_999_999,
        houseLevel: Math.max(prev.houseLevel ?? 1, 100),
        unlockedSize: farmSize,
        farmSize,
        expansionLevel,
        playerPos: {
          row: Math.max(layout.worldMinRow, Math.min(layout.worldMaxRow, prev.playerPos.row)),
          col: Math.max(layout.worldMinCol, Math.min(layout.worldMaxCol, prev.playerPos.col)),
        },
        potions: 9999,
        dragonPotions: 9999,
        sacredPotions: 9999,
        godEssence: 9999,
        chronoCrystals: 9999,
        cosmicHearts: 9999,
        enhanceStones: 9999,
        advEnhanceStones: 9999,
        towerPetBoxes: 9999,
        fruitCount: 9999,
        seeds: {
          carrot: 9999,
          corn: 9999,
          tomato: 9999,
        },
        harvested: {
          carrot: 9999,
          corn: 9999,
          tomato: 9999,
        },
        animalProducts: {
          egg: 9999,
          milk: 9999,
          wool: 9999,
          truffle: 9999,
          fluff: 9999,
          dragon_scale: 9999,
          god_dust: 9999,
        },
        materials: {
          plank: 9999,
          peg: 9999,
          nail: 9999,
          stone: 9999,
          hammer: 9999,
        },
        offspring: mergedOffspring,
        selectedPartyIds: adminPets.map((p) => p.id),
        gearInventory: [adminWeapon, adminArmor, ...filteredGear],
        equippedGear: {
          weaponUid: adminWeapon.uid,
          armorUid: adminArmor.uid,
        },
        unlockedAuras: [...CHARACTER_AURA_ORDER],
        unlockedTitles: [...COSMIC_TITLE_ORDER],
        equippedAura: prev.equippedAura ?? 'heavenly_wings',
        equippedTitle: 'world_creator_admin',
      };
    },
    []
  );
  applyAdminMaxOutRef.current = applyAdminMaxOut;

  const activateAdminMode = useCallback(
    (sourceLabel: string, overrideCharacter?: CharacterConfig) => {
      farmSound.playBreedSuccess();
      setGame((prev) => applyAdminMaxOut(prev, overrideCharacter));
      pushPopup('player-hud', 'เปิดโหมด ADMIN สูงสุด!', 'coin');
      setStatusMessage(
        `เปิดโหมด Admin (${sourceLabel}) แล้ว! เสกเงิน 999B, บ้าน Lv.100, ฟาร์ม 30×30, ไอเทม 9,999, สัตว์ godSSS Lv.99 & อุปกรณ์ +20 ครบ!`
      );
    },
    [applyAdminMaxOut, pushPopup]
  );

  const handleGmPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gmPasswordInput.trim() === 'admin999') {
      activateAdminMode('รหัสผ่าน GM');
      setShowGmModal(false);
      setGmPasswordInput('');
      setGmError(null);
      setShowAdminToolsPanel(true);
      setAdminToolsFeedback('เปิดใช้งานโหมด Admin สำเร็จ! เสกทุกอย่างตันสูงสุดเรียบร้อยแล้ว');
    } else {
      farmSound.playSoftWarn();
      setGmError('รหัสผ่านไม่ถูกต้อง (กรุณาลองใหม่อีกครั้ง)');
    }
  };

  const handleAdminResetDailyDungeons = () => {
    const today = (() => {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    })();
    const remaining: Record<string, number> = {};
    EQUIPMENT_DUNGEON_BOSSES.forEach((b) => {
      DUNGEON_TIER_ORDER.forEach((tier) => {
        remaining[getDungeonClearKey(b.id, tier)] = 5;
      });
    });
    setGame((prev) => ({
      ...prev,
      dungeonDailyTracker: { dateKey: today, remaining },
    }));
    const nonce = Date.now();
    setAdminDungeonCmd({ nonce, type: 'RESET_DAILY' });
    farmSound.playHarvest();
    setAdminToolsFeedback('รีเซ็ตสิทธิ์ลงดันเจียนอาวุธ & ชุดเกราะครบทุกระดับเป็น 5/5 แล้ว!');
  };

  const handleAdminWarpTower100 = () => {
    setGame((prev) => ({
      ...prev,
      towerProgress: { highestClearedFloor: 100, selectedFloor: 100 },
    }));
    const nonce = Date.now();
    setAdminDungeonCmd({ nonce, type: 'WARP_TOWER_100' });
    farmSound.playBreedSuccess();
    setShowAdminToolsPanel(false);
    setActiveTab('DUNGEONS');
    setStatusMessage('วาร์ปไปหอคอย 100 ชั้น (ชั้นที่ 100) เรียบร้อย!');
  };

  const handleAdminAddCoins = (amount?: number) => {
    farmSound.playCoin();
    setGame((prev) => ({
      ...prev,
      coins:
        typeof amount === 'number'
          ? Math.min(999_999_999_999, Number(prev.coins ?? 0) + amount)
          : 999_999_999_999,
    }));
    setAdminToolsFeedback(
      typeof amount === 'number'
        ? `เสกเงินเพิ่ม +${amount.toLocaleString('th-TH')} บาท เรียบร้อย!`
        : 'เติมเงินสูงสุด 999,999,999,999 บาท เรียบร้อย!'
    );
  };

  const handleTowerProgressChange = useCallback((next: TowerProgressData) => {
    setGame((prev) => ({ ...prev, towerProgress: next }));
  }, []);

  const handleDailyTrackerChange = useCallback((next: DailyDungeonTrackerData) => {
    setGame((prev) => ({ ...prev, dungeonDailyTracker: next }));
  }, []);

  const handleBattleHistoryChange = useCallback((next: DungeonBattleHistoryRecord[]) => {
    setGame((prev) => ({ ...prev, dungeonBattleHistory: next }));
  }, []);

  // --- Character Handler ---
  const handleCharacterChange = (next: CharacterConfig) => {
    if (next.name.trim() === 'ADMINTEST' && !latestGameRef.current.isAdminMode) {
      activateAdminMode('ชื่อตัวละคร ADMINTEST', next);
      return;
    }
    setGame((prev) => ({ ...prev, character: next }));
  };

  // --- Ranch & Breeding Handlers ---
  const handleSelectStarterBreeders = (
    fatherSpecies: AnimalSpeciesId,
    fatherName: string,
    motherSpecies: AnimalSpeciesId,
    motherName: string
  ) => {
    farmSound.playHarvest();
    setGame((prev) => ({
      ...prev,
      fatherBreeder: {
        id: 'father-1',
        name: fatherName,
        species: fatherSpecies,
        gender: 'male',
        affection: 20,
      },
      motherBreeder: {
        id: 'mother-1',
        name: motherName,
        species: motherSpecies,
        gender: 'female',
        affection: 20,
      },
    }));
    setLastBreedOutcome(null);
  };

  const handleResetBreedersSelection = () => {
    setGame((prev) => ({
      ...prev,
      fatherBreeder: null,
      motherBreeder: null,
    }));
    setLastBreedOutcome(null);
  };

  const handleCareBreeder = (gender: 'male' | 'female') => {
    farmSound.playWater();
    setGame((prev) => {
      if (gender === 'male' && prev.fatherBreeder) {
        return {
          ...prev,
          fatherBreeder: {
            ...prev.fatherBreeder,
            affection: Math.min(100, prev.fatherBreeder.affection + 10),
          },
        };
      }
      if (gender === 'female' && prev.motherBreeder) {
        return {
          ...prev,
          motherBreeder: {
            ...prev.motherBreeder,
            affection: Math.min(100, prev.motherBreeder.affection + 10),
          },
        };
      }
      return prev;
    });
  };

  const handleBreedWithPotion = () => {
    if (!game.fatherBreeder || !game.motherBreeder || game.potions <= 0) {
      farmSound.playSoftWarn();
      return;
    }

    const father = game.fatherBreeder;
    const mother = game.motherBreeder;
    const avgAffection = Math.round((father.affection + mother.affection) / 2);
    const successChance = Math.min(85, 65 + Math.floor(avgAffection / 5));
    const roll = Math.random() * 100;

    if (roll >= successChance) {
      farmSound.playBreedFail();
      setGame((prev) => ({
        ...prev,
        potions: Math.max(0, prev.potions - 1),
        breedFailCount: prev.breedFailCount + 1,
      }));
      setLastBreedOutcome({
        success: false,
        message: `น้ำยาผสมพันธุ์หายไป 1 ขวด แต่ ${father.name} และ ${mother.name} ยังอยู่ครบปลอดภัยดี! ลองลูบหัวเพิ่มความสนิทแล้วผสมใหม่ได้เลย`,
      });
      return;
    }

    const inheritedSpecies: AnimalSpeciesId =
      Math.random() < 0.5 ? father.species : mother.species;
    const fDef = ANIMAL_SPECIES[father.species];
    const mDef = ANIMAL_SPECIES[mother.species];
    const sDef = ANIMAL_SPECIES[inheritedSpecies];

    const isRare = Math.random() * 100 < 38;
    const rarity: AnimalRarity = isRare ? 'Rare' : 'Common';

    const avgHp = (fDef.baseHp + mDef.baseHp) / 2;
    const avgAtk = (fDef.baseAtk + mDef.baseAtk) / 2;
    const avgDef = (fDef.baseDef + mDef.baseDef) / 2;

    const maxHp = isRare
      ? Math.max(320, Math.min(620, Math.round(330 + Math.random() * 210 + avgHp * 0.3)))
      : Math.max(100, Math.min(220, Math.round(avgHp + (Math.random() * 34 - 12))));
    const atk = isRare
      ? Math.max(55, Math.min(110, Math.round(58 + Math.random() * 34 + avgAtk * 0.4)))
      : Math.max(15, Math.min(48, Math.round(avgAtk + (Math.random() * 14 - 4))));
    const def = isRare
      ? Math.max(48, Math.min(95, Math.round(45 + Math.random() * 30 + avgDef * 0.5)))
      : Math.max(10, Math.min(35, Math.round(avgDef + (Math.random() * 10 - 2))));

    const prefix = BABY_PREFIXES[Math.floor(Math.random() * BABY_PREFIXES.length)];
    const childIndex = game.offspring.length + 1;

    const now = Date.now();
    const newChild: OffspringAnimal = {
      id: `pet-${now}-${childIndex}`,
      name: `${prefix}${sDef.nameTh} #${childIndex}`,
      species: inheritedSpecies,
      fatherSpecies: father.species,
      motherSpecies: mother.species,
      rarity,
      level: 1,
      origin: 'bred',
      productReadyAt: now + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
      hp: maxHp,
      maxHp,
      atk,
      def,
      wins: 0,
      createdAt: now,
    };

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const nextParty =
        prev.selectedPartyIds.length < 3
          ? [...prev.selectedPartyIds, newChild.id]
          : prev.selectedPartyIds;
      return {
        ...prev,
        potions: Math.max(0, prev.potions - 1),
        offspring: [newChild, ...prev.offspring],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + 1,
      };
    });

    setLastBreedOutcome({
      success: true,
      offspring: newChild,
      message: `ได้ลูกสัตว์ใหม่ระดับ "${RARITY_META[rarity].labelTh}" พร้อมส่งลงดันเจียนแล้ว!`,
    });
  };

  const handleBreedLegendary = (parent1Id: string, parent2Id: string) => {
    const parent1 = game.offspring.find((p) => p.id === parent1Id);
    const parent2 = game.offspring.find((p) => p.id === parent2Id);
    if (
      !parent1 ||
      !parent2 ||
      parent1.id === parent2.id ||
      normalizeRarity(parent1.rarity) !== 'Rare' ||
      normalizeRarity(parent2.rarity) !== 'Rare' ||
      (parent1.level ?? 1) < LEGENDARY_BREED_MIN_LEVEL ||
      (parent2.level ?? 1) < LEGENDARY_BREED_MIN_LEVEL ||
      game.dragonPotions < 1
    ) {
      farmSound.playSoftWarn();
      return;
    }

    const roll = Math.random() * 100;
    if (roll >= LEGENDARY_BREED_CHANCE) {
      farmSound.playBreedFail();
      setGame((prev) => ({
        ...prev,
        dragonPotions: Math.max(0, prev.dragonPotions - 1),
        breedFailCount: prev.breedFailCount + 1,
      }));
      setLastBreedOutcome({
        success: false,
        message: `ผสมสัตว์ตำนานพลาด (โอกาส ${LEGENDARY_BREED_CHANCE}%)! น้ำยามังกรหายไป 1 ขวด แต่ ${parent1.name} และ ${parent2.name} ยังอยู่ครบไม่หาย`,
      });
      return;
    }

    const legSpecies =
      LEGENDARY_SPECIES_ORDER[Math.floor(Math.random() * LEGENDARY_SPECIES_ORDER.length)];
    const sDef = ANIMAL_SPECIES[legSpecies];
    const legPassives: PassiveSkillId[] = ['crit_double', 'regen_turn', 'ember_thorns'];
    const passiveSkill =
      sDef.defaultPassive ?? legPassives[Math.floor(Math.random() * legPassives.length)];

    const maxHp = Math.max(
      900,
      Math.min(1550, Math.round(sDef.baseHp + (Math.random() * 340 - 150)))
    );
    const atk = Math.max(
      140,
      Math.min(230, Math.round(sDef.baseAtk + (Math.random() * 44 - 20)))
    );
    const def = Math.max(
      125,
      Math.min(205, Math.round(sDef.baseDef + (Math.random() * 36 - 14)))
    );

    const now = Date.now();
    const childIndex = game.offspring.length + 1;
    const newChild: OffspringAnimal = {
      id: `pet-${now}-${childIndex}`,
      name: `${sDef.nameTh} #${childIndex}`,
      species: legSpecies,
      fatherSpecies: parent1.species,
      motherSpecies: parent2.species,
      rarity: 'Legendary',
      passiveSkill,
      level: 1,
      origin: 'bred',
      productReadyAt: now + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
      hp: maxHp,
      maxHp,
      atk,
      def,
      wins: 0,
      createdAt: now,
    };

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const nextParty =
        prev.selectedPartyIds.length < 3
          ? [...prev.selectedPartyIds, newChild.id]
          : prev.selectedPartyIds;
      return {
        ...prev,
        dragonPotions: Math.max(0, prev.dragonPotions - 1),
        offspring: [newChild, ...prev.offspring],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + 1,
      };
    });

    setLastBreedOutcome({
      success: true,
      offspring: newChild,
      message: `อัญเชิญสัตว์ในตำนาน "${sDef.nameTh}" สำเร็จ! มาพร้อมออร่าสีทองและสกิล "${PASSIVE_SKILLS[passiveSkill].nameTh}"`,
    });
  };

  const handleBreedGod = (parent1Id: string, parent2Id: string) => {
    const parent1 = game.offspring.find((p) => p.id === parent1Id);
    const parent2 = game.offspring.find((p) => p.id === parent2Id);
    if (
      !parent1 ||
      !parent2 ||
      parent1.id === parent2.id ||
      normalizeRarity(parent1.rarity) !== 'Legendary' ||
      normalizeRarity(parent2.rarity) !== 'Legendary' ||
      (parent1.level ?? 1) < GOD_BREED_MIN_LEVEL ||
      (parent2.level ?? 1) < GOD_BREED_MIN_LEVEL ||
      game.sacredPotions < 1
    ) {
      farmSound.playSoftWarn();
      return;
    }

    const roll = Math.random() * 100;
    if (roll >= GOD_BREED_CHANCE) {
      farmSound.playBreedFail();
      setGame((prev) => ({
        ...prev,
        sacredPotions: Math.max(0, prev.sacredPotions - 1),
        breedFailCount: prev.breedFailCount + 1,
      }));
      setLastBreedOutcome({
        success: false,
        message: `อัญเชิญสัตว์เทพเจ้าพลาด (โอกาส ${GOD_BREED_CHANCE}%)! น้ำยาศักดิ์สิทธิ์หายไป 1 ขวด แต่ ${parent1.name} และ ${parent2.name} ยังอยู่ครบไม่หาย`,
      });
      return;
    }

    const godSpecies =
      GOD_SPECIES_ORDER[Math.floor(Math.random() * GOD_SPECIES_ORDER.length)];
    const sDef = ANIMAL_SPECIES[godSpecies];
    const godPassives: PassiveSkillId[] = ['god_crit_fury', 'god_immortal_regen'];
    const passiveSkill =
      sDef.defaultPassive ?? godPassives[Math.floor(Math.random() * godPassives.length)];

    const maxHp = Math.max(
      2150,
      Math.min(3350, Math.round(sDef.baseHp + (Math.random() * 500 - 200)))
    );
    const atk = Math.max(
      320,
      Math.min(470, Math.round(sDef.baseAtk + (Math.random() * 80 - 35)))
    );
    const def = Math.max(
      275,
      Math.min(420, Math.round(sDef.baseDef + (Math.random() * 65 - 25)))
    );

    const now = Date.now();
    const childIndex = game.offspring.length + 1;
    const newChild: OffspringAnimal = {
      id: `pet-${now}-${childIndex}`,
      name: `${sDef.nameTh} #${childIndex}`,
      species: godSpecies,
      fatherSpecies: parent1.species,
      motherSpecies: parent2.species,
      rarity: 'God',
      passiveSkill,
      level: 1,
      origin: 'bred',
      productReadyAt: now + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
      hp: maxHp,
      maxHp,
      atk,
      def,
      wins: 0,
      createdAt: now,
    };

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const nextParty =
        prev.selectedPartyIds.length < 3
          ? [...prev.selectedPartyIds, newChild.id]
          : prev.selectedPartyIds;
      return {
        ...prev,
        sacredPotions: Math.max(0, prev.sacredPotions - 1),
        offspring: [newChild, ...prev.offspring],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + 1,
      };
    });

    setLastBreedOutcome({
      success: true,
      offspring: newChild,
      message: `จุติสัตว์ระดับเทพเจ้า "${sDef.nameTh}" สำเร็จ!! ออร่าแดงทองขนาดใหญ่พร้อมสกิล "${PASSIVE_SKILLS[passiveSkill].nameTh}"`,
    });
  };

  const handleAscendPet = (
    targetTier: 'godS' | 'godSS' | 'godSSS',
    parent1Id: string,
    parent2Id: string
  ) => {
    const parent1 = game.offspring.find((p) => p.id === parent1Id);
    const parent2 = game.offspring.find((p) => p.id === parent2Id);

    const requiredSourceTier: AnimalRarity =
      targetTier === 'godS' ? 'God' : targetTier === 'godSS' ? 'godS' : 'godSS';
    const matKey: 'godEssence' | 'chronoCrystals' | 'cosmicHearts' =
      targetTier === 'godS'
        ? 'godEssence'
        : targetTier === 'godSS'
        ? 'chronoCrystals'
        : 'cosmicHearts';
    const matDef =
      targetTier === 'godS'
        ? ASCENSION_MATERIALS.godEssence
        : targetTier === 'godSS'
        ? ASCENSION_MATERIALS.chronoCrystal
        : ASCENSION_MATERIALS.cosmicHeart;
    const baseChance =
      targetTier === 'godS'
        ? GOD_S_BREED_CHANCE
        : targetTier === 'godSS'
        ? GOD_SS_BREED_CHANCE
        : GOD_SSS_BREED_CHANCE;

    if (
      !parent1 ||
      !parent2 ||
      parent1.id === parent2.id ||
      normalizeRarity(parent1.rarity) !== requiredSourceTier ||
      normalizeRarity(parent2.rarity) !== requiredSourceTier ||
      (parent1.level ?? 1) < ASCENSION_MIN_LEVEL ||
      (parent2.level ?? 1) < ASCENSION_MIN_LEVEL ||
      Number(game[matKey] ?? 0) < 1
    ) {
      farmSound.playSoftWarn();
      return;
    }

    const currentPity = Math.max(0, Number(game.ascensionPity?.[targetTier] ?? 0));
    const isGuaranteed = currentPity >= ASCENSION_PITY_MAX;
    const roll = Math.random() * 100;
    const succeeded = isGuaranteed || roll < baseChance;

    if (!succeeded) {
      const nextPity = currentPity + 1;
      farmSound.playBreedFail();
      setGame((prev) => ({
        ...prev,
        [matKey]: Math.max(0, Number(prev[matKey] ?? 0) - 1),
        ascensionPity: {
          ...prev.ascensionPity,
          [targetTier]: (prev.ascensionPity?.[targetTier] ?? 0) + 1,
        },
        breedFailCount: prev.breedFailCount + 1,
      }));
      setLastBreedOutcome({
        success: false,
        message: `วิวัฒนาการสู่ ${targetTier} พลาด (โอกาส ${baseChance}%)! ${matDef.nameTh} หายไป 1 ชิ้น แต่ ${parent1.name} และ ${parent2.name} ยังอยู่ครบปลอดภัยดี · สะสมการันตี (${nextPity}/${ASCENSION_PITY_MAX})${
          nextPity >= ASCENSION_PITY_MAX ? ' — ครั้งถัดไปการันตีสำเร็จ 100%!' : ''
        }`,
      });
      return;
    }

    const pool =
      targetTier === 'godS'
        ? GOD_S_SPECIES_ORDER
        : targetTier === 'godSS'
        ? GOD_SS_SPECIES_ORDER
        : GOD_SSS_SPECIES_ORDER;
    const species = pool[Math.floor(Math.random() * pool.length)];
    const sDef = ANIMAL_SPECIES[species];
    const passiveSkill: PassiveSkillId =
      sDef.defaultPassive ??
      (targetTier === 'godS'
        ? 'gods_thunder_pierce'
        : targetTier === 'godSS'
        ? 'godss_cosmic_drain'
        : 'godsss_omni_double');

    const rollRange = (min: number, max: number) =>
      Math.round(min + Math.random() * (max - min));

    const maxHp =
      targetTier === 'godS'
        ? rollRange(4150, 5300)
        : targetTier === 'godSS'
        ? rollRange(6150, 7300)
        : rollRange(8150, 9300);
    const atk =
      targetTier === 'godS'
        ? rollRange(520, 670)
        : targetTier === 'godSS'
        ? rollRange(715, 825)
        : rollRange(870, 965);
    const def =
      targetTier === 'godS'
        ? rollRange(480, 620)
        : targetTier === 'godSS'
        ? rollRange(675, 795)
        : rollRange(850, 960);

    const now = Date.now();
    const childIndex = game.offspring.length + 1;
    const newChild: OffspringAnimal = {
      id: `pet-${now}-${childIndex}`,
      name: `${sDef.nameTh} #${childIndex}`,
      species,
      fatherSpecies: parent1.species,
      motherSpecies: parent2.species,
      rarity: targetTier,
      passiveSkill,
      level: 1,
      origin: 'bred',
      productReadyAt: now + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
      hp: maxHp,
      maxHp,
      atk,
      def,
      wins: 0,
      createdAt: now,
    };

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const nextParty =
        prev.selectedPartyIds.length < 3
          ? [...prev.selectedPartyIds, newChild.id]
          : prev.selectedPartyIds;
      return {
        ...prev,
        [matKey]: Math.max(0, Number(prev[matKey] ?? 0) - 1),
        ascensionPity: {
          ...prev.ascensionPity,
          [targetTier]: 0,
        },
        offspring: [newChild, ...prev.offspring],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + 1,
      };
    });

    setLastBreedOutcome({
      success: true,
      offspring: newChild,
      message: `${
        isGuaranteed ? '[การันตีครบ 15 ครั้ง!] ' : ''
      }วิวัฒนาการระดับ ${targetTier} "${sDef.nameTh}" สำเร็จ!! HP ${maxHp.toLocaleString('th-TH')} · ATK ${atk.toLocaleString('th-TH')} · สกิล "${PASSIVE_SKILLS[passiveSkill].nameTh}"`,
    });
  };

  const handleFuseThreePets = (petIds: [string, string, string]) => {
    const uniqueIds = Array.from(new Set(petIds));
    if (uniqueIds.length !== 3) {
      farmSound.playSoftWarn();
      return;
    }

    const parents = uniqueIds
      .map((id) => game.offspring.find((p) => p.id === id))
      .filter((p): p is OffspringAnimal => Boolean(p));

    if (parents.length !== 3) {
      farmSound.playSoftWarn();
      return;
    }

    const sourceTier = normalizeRarity(parents[0].rarity);
    if (!parents.every((p) => normalizeRarity(p.rarity) === sourceTier)) {
      farmSound.playSoftWarn();
      return;
    }

    const targetTier = getNextFusionTier(sourceTier);
    if (!targetTier) {
      farmSound.playSoftWarn();
      return;
    }

    const consumedSet = new Set(uniqueIds);
    const now = Date.now();
    const newPet = createFusedPetForTier(
      targetTier,
      game.offspring.length + 1,
      parents,
      now,
      0
    );

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const remainingPets = prev.offspring.filter((p) => !consumedSet.has(p.id));
      const filteredParty = prev.selectedPartyIds.filter((id) => !consumedSet.has(id));
      const nextParty =
        filteredParty.length < 3 ? [...filteredParty, newPet.id] : filteredParty;
      return {
        ...prev,
        offspring: [newPet, ...remainingPets],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + 1,
      };
    });

    if (selectedPetId && consumedSet.has(selectedPetId)) {
      setSelectedPetId(newPet.id);
    }

    setLastFusionOutcome({
      id: now,
      sourceTier,
      targetTier,
      consumedCount: 3,
      createdPets: [newPet],
      isAutoMerge: false,
    });

    setStatusMessage(
      `หลอมรวมสำเร็จ 100%! รวม ${sourceTier} 3 ตัว → ได้รับ ${newPet.name} (${targetTier} Lv.1)`
    );
  };

  const handleAutoMergeTier = (sourceTier: 'Common' | 'Rare') => {
    const targetTier = getNextFusionTier(sourceTier);
    if (!targetTier) {
      farmSound.playSoftWarn();
      return;
    }

    const matching = game.offspring.filter(
      (p) => normalizeRarity(p.rarity) === sourceTier
    );
    const batches = Math.floor(matching.length / 3);
    if (batches <= 0) {
      farmSound.playSoftWarn();
      return;
    }

    // Preserve active party pets & higher-level pets when there are leftovers
    const sorted = [...matching].sort((a, b) => {
      const aParty = game.selectedPartyIds.includes(a.id) ? 1 : 0;
      const bParty = game.selectedPartyIds.includes(b.id) ? 1 : 0;
      if (aParty !== bParty) return aParty - bParty;
      return (a.level ?? 1) - (b.level ?? 1);
    });

    const now = Date.now();
    const consumedSet = new Set<string>();
    const createdPets: OffspringAnimal[] = [];
    const baseNum = game.offspring.length + 1;

    for (let i = 0; i < batches; i++) {
      const group = sorted.slice(i * 3, i * 3 + 3);
      group.forEach((p) => consumedSet.add(p.id));
      createdPets.push(
        createFusedPetForTier(targetTier, baseNum + i, group, now, i + 1)
      );
    }

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const remainingPets = prev.offspring.filter((p) => !consumedSet.has(p.id));
      const nextParty = prev.selectedPartyIds.filter((id) => !consumedSet.has(id));
      for (const pet of createdPets) {
        if (nextParty.length >= 3) break;
        nextParty.push(pet.id);
      }
      return {
        ...prev,
        offspring: [...createdPets, ...remainingPets],
        selectedPartyIds: nextParty,
        breedSuccessCount: prev.breedSuccessCount + batches,
      };
    });

    if (selectedPetId && consumedSet.has(selectedPetId)) {
      setSelectedPetId(createdPets[0]?.id ?? null);
    }

    setLastFusionOutcome({
      id: now,
      sourceTier,
      targetTier,
      consumedCount: batches * 3,
      createdPets,
      isAutoMerge: true,
    });

    setStatusMessage(
      `หลอมรวมด่วนสำเร็จ! รวม ${sourceTier} ${batches * 3} ตัว → ได้รับ ${targetTier} ${createdPets.length} ตัว (Lv.1)`
    );
  };

  const handleTogglePartyMember = (offspringId: string) => {
    setGame((prev) => {
      const exists = prev.selectedPartyIds.includes(offspringId);
      if (exists) {
        return {
          ...prev,
          selectedPartyIds: prev.selectedPartyIds.filter((id) => id !== offspringId),
        };
      }
      if (prev.selectedPartyIds.length >= 3) {
        farmSound.playSoftWarn();
        return {
          ...prev,
          selectedPartyIds: [...prev.selectedPartyIds.slice(1), offspringId],
        };
      }
      return {
        ...prev,
        selectedPartyIds: [...prev.selectedPartyIds, offspringId],
      };
    });
  };

  const handleEquipGear = useCallback((uid: string) => {
    setGame((prev) => {
      const target = prev.gearInventory.find((g) => g.uid === uid);
      if (!target) return prev;
      const def = EQUIPMENT_ITEMS[target.defId];
      if (!def) return prev;
      farmSound.playBuy();
      setStatusMessage(`สวมใส่ ${def.nameTh} ให้ทีมสัตว์เลี้ยงเรียบร้อย!`);
      return {
        ...prev,
        equippedGear: {
          ...prev.equippedGear,
          ...(def.slot === 'weapon' ? { weaponUid: uid } : { armorUid: uid }),
        },
      };
    });
  }, []);

  const handleUnequipGear = useCallback((slot: GearSlot) => {
    setGame((prev) => ({
      ...prev,
      equippedGear: {
        ...prev.equippedGear,
        ...(slot === 'weapon' ? { weaponUid: null } : { armorUid: null }),
      },
    }));
  }, []);

  const handleEnhanceGear = useCallback(
    (
      uid: string,
      useDuplicate: boolean
    ): {
      success: boolean;
      outcome: 'success' | 'keep' | 'downgrade' | 'destroy';
      newLevel: number;
      messageTh: string;
    } => {
      const current = latestGameRef.current;
      const item = current.gearInventory.find((g) => g.uid === uid);
      const def = item ? EQUIPMENT_ITEMS[item.defId] : undefined;
      if (!item || !def) {
        farmSound.playSoftWarn();
        return {
          success: false,
          outcome: 'keep',
          newLevel: 0,
          messageTh: 'ไม่พบอุปกรณ์ชิ้นนี้ในคลัง',
        };
      }

      const currentLevel = Math.max(0, Math.floor(item.enhanceLevel ?? 0));
      if (currentLevel >= MAX_GEAR_ENHANCE_LEVEL) {
        farmSound.playSoftWarn();
        return {
          success: false,
          outcome: 'keep',
          newLevel: currentLevel,
          messageTh: `ตีบวกถึงระดับสูงสุด +${MAX_GEAR_ENHANCE_LEVEL} แล้ว`,
        };
      }

      const canUseDup = useDuplicate && item.quantity > 1;
      const req = getGearEnhanceRequirement(def, currentLevel, item.quantity, canUseDup);

      if (current.coins < req.coinCost) {
        farmSound.playSoftWarn();
        const msg = `เหรียญไม่พอ (ต้องการ ${req.coinCost.toLocaleString('th-TH')} บาท)`;
        setStatusMessage(msg);
        return { success: false, outcome: 'keep', newLevel: currentLevel, messageTh: msg };
      }
      if ((current.enhanceStones ?? 0) < req.stoneCost) {
        farmSound.playSoftWarn();
        const msg = `หินตีบวกไม่พอ (ต้องการ ${req.stoneCost.toLocaleString('th-TH')} ก้อน)`;
        setStatusMessage(msg);
        return { success: false, outcome: 'keep', newLevel: currentLevel, messageTh: msg };
      }

      const rollSuccess = Math.random() * 100 < req.successRate;
      let outcome: 'success' | 'keep' | 'downgrade' | 'destroy' = 'success';
      let nextLevel = req.targetLevel;
      let outcomeMsg = '';

      if (rollSuccess) {
        outcome = 'success';
        nextLevel = req.targetLevel;
        outcomeMsg = `ตีบวกสำเร็จ! ${def.nameTh} เลื่อนระดับเป็น +${nextLevel}${
          nextLevel >= 13 ? ' (ทะลุขีดจำกัด พลังพุ่งมหาศาล!)' : ''
        }`;
        farmSound.playForgeSuccess();
      } else if (req.failOutcome === 'destroy') {
        outcome = 'destroy';
        nextLevel = 0;
        outcomeMsg = `ตีบวกล้มเหลว! ${def.nameTh} (+${currentLevel}) แตกสลายหายไปจากการตีบวก +${req.targetLevel}!`;
        farmSound.playForgeFail();
      } else if (req.failOutcome === 'downgrade') {
        outcome = 'downgrade';
        nextLevel = Math.max(0, currentLevel - req.downgradeLevels);
        outcomeMsg = `ตีบวกล้มเหลว! ${def.nameTh} ถูกลดระดับจาก +${currentLevel} ลงเป็น +${nextLevel}`;
        farmSound.playForgeFail();
      } else {
        outcome = 'keep';
        nextLevel = currentLevel;
        outcomeMsg = `ตีบวกล้มเหลว! ${def.nameTh} ยังคงอยู่ที่ +${currentLevel} (ระดับไม่ลด)`;
        farmSound.playForgeFail();
      }

      setStatusMessage(outcomeMsg);

      setGame((prev) => {
        const target = prev.gearInventory.find((g) => g.uid === uid);
        const targetDef = target ? EQUIPMENT_ITEMS[target.defId] : undefined;
        if (!target || !targetDef) return prev;
        const prevLevel = Math.max(0, Math.floor(target.enhanceLevel ?? 0));
        if (prevLevel >= MAX_GEAR_ENHANCE_LEVEL) return prev;
        const dupConsumed = canUseDup && target.quantity > 1;
        const liveReq = getGearEnhanceRequirement(
          targetDef,
          prevLevel,
          target.quantity,
          dupConsumed
        );
        if (
          prev.coins < liveReq.coinCost ||
          (prev.enhanceStones ?? 0) < liveReq.stoneCost
        ) {
          return prev;
        }

        let nextEquipped = { ...prev.equippedGear };
        let updatedGear: OwnedGearItem[];

        if (outcome === 'destroy') {
          const remainingQty = Math.max(0, target.quantity - 1 - (dupConsumed ? 1 : 0));
          if (remainingQty <= 0) {
            updatedGear = prev.gearInventory.filter((g) => g.uid !== uid);
            if (nextEquipped.weaponUid === uid) nextEquipped.weaponUid = null;
            if (nextEquipped.armorUid === uid) nextEquipped.armorUid = null;
          } else {
            updatedGear = prev.gearInventory.map((g) =>
              g.uid === uid ? { ...g, quantity: remainingQty, enhanceLevel: 0 } : g
            );
          }
        } else {
          const computedNextLevel =
            outcome === 'success'
              ? liveReq.targetLevel
              : outcome === 'downgrade'
              ? Math.max(0, prevLevel - liveReq.downgradeLevels)
              : prevLevel;
          updatedGear = prev.gearInventory.map((g) => {
            if (g.uid !== uid) return g;
            return {
              ...g,
              quantity: dupConsumed ? Math.max(1, g.quantity - 1) : g.quantity,
              enhanceLevel: computedNextLevel,
            };
          });
        }

        return {
          ...prev,
          coins: prev.coins - liveReq.coinCost,
          enhanceStones: Math.max(0, (prev.enhanceStones ?? 0) - liveReq.stoneCost),
          gearInventory: updatedGear,
          equippedGear: nextEquipped,
        };
      });

      return {
        success: rollSuccess,
        outcome,
        newLevel: nextLevel,
        messageTh: outcomeMsg,
      };
    },
    []
  );

  const handleBattleVictory = (
    boss: BossDef,
    participantIds: string[],
    drops: BossLootDrops
  ) => {
    setGame((prev) => {
      const nextMaterials = { ...prev.materials };
      MATERIAL_ORDER.forEach((matId) => {
        const gain = drops.materials[matId] ?? 0;
        if (gain > 0) {
          nextMaterials[matId] = (nextMaterials[matId] ?? 0) + gain;
        }
      });

      const nextGearInventory: OwnedGearItem[] = [...prev.gearInventory];
      const now = Date.now();
      drops.gearDefIds.forEach((defId, idx) => {
        if (!EQUIPMENT_ITEMS[defId]) return;
        const existingIdx = nextGearInventory.findIndex((g) => g.defId === defId);
        if (existingIdx >= 0) {
          nextGearInventory[existingIdx] = {
            ...nextGearInventory[existingIdx],
            quantity: nextGearInventory[existingIdx].quantity + 1,
          };
        } else {
          nextGearInventory.push({
            uid: `gear-${defId}-${now}-${idx}`,
            defId,
            quantity: 1,
            enhanceLevel: 0,
            obtainedAt: now,
          });
        }
      });

      const clearKey = getDungeonClearKey(
        boss.baseBossId ?? boss.id,
        boss.tier ?? 'low'
      );
      const rawGold =
        drops.actualCoins != null
          ? drops.actualCoins
          : Math.round(boss.rewardCoins * Math.max(1, Number(drops.coinMultiplier ?? 1)));
      const goldReward = Math.min(BOSS_MAX_COIN_CAP, Math.max(0, rawGold));

      return {
        ...prev,
        coins: prev.coins + goldReward,
        potions: prev.potions + boss.rewardPotions,
        dragonPotions: prev.dragonPotions + drops.dragonPotions,
        sacredPotions: prev.sacredPotions + drops.sacredPotions,
        godEssence: (prev.godEssence ?? 0) + (drops.godEssence ?? 0),
        chronoCrystals: (prev.chronoCrystals ?? 0) + (drops.chronoCrystals ?? 0),
        cosmicHearts: (prev.cosmicHearts ?? 0) + (drops.cosmicHearts ?? 0),
        enhanceStones: (prev.enhanceStones ?? 0) + (drops.enhanceStones ?? 0),
        advEnhanceStones:
          (prev.advEnhanceStones ?? 0) + (drops.advEnhanceStones ?? 0),
        towerPetBoxes: (prev.towerPetBoxes ?? 0) + (drops.towerPetBoxes ?? 0),
        materials: nextMaterials,
        gearInventory: nextGearInventory,
        totalEarnedCoins: prev.totalEarnedCoins + goldReward,
        offspring: prev.offspring.map((child) =>
          participantIds.includes(child.id)
            ? { ...child, wins: child.wins + 1 }
            : child
        ),
        bossClears: {
          ...prev.bossClears,
          [clearKey]: (prev.bossClears[clearKey] ?? 0) + 1,
        },
      };
    });
    if (drops.rescuedByHero) {
      setStatusMessage(
        `⚡ ปาฏิหาริย์! ผ่านด่าน ${boss.nameTh} โดยการช่วยเหลือจาก ${drops.rescuedByHero} (999,999,999! CRITICAL)`
      );
    }
  };

  const handleOpenTowerPetBox = useCallback(
    (highestFloorCleared: number): OffspringAnimal | null => {
      const current = latestGameRef.current;
      if ((current.towerPetBoxes ?? 0) <= 0) return null;

      const now = Date.now();
      const petNumber = current.offspring.length + 1;
      const hatchedPet = openTowerPetBox(
        petNumber,
        highestFloorCleared,
        now,
        Math.floor(Math.random() * 100000)
      );

      setGame((prev) => {
        if ((prev.towerPetBoxes ?? 0) <= 0) return prev;
        return {
          ...prev,
          towerPetBoxes: Math.max(0, (prev.towerPetBoxes ?? 0) - 1),
          offspring: [...prev.offspring, hatchedPet],
        };
      });

      farmSound.playBreedSuccess();
      setStatusMessage(
        `เปิดกล่องสุ่มหอคอย 100 ชั้นสำเร็จ! ได้รับ ${hatchedPet.name} (${hatchedPet.rarity}) เข้าร่วมฟาร์มแล้ว!`
      );
      return hatchedPet;
    },
    []
  );

  const handleResetGame = () => {
    const fresh: GameState = {
      ...INITIAL_GAME_STATE,
      ascensionPity: { ...INITIAL_GAME_STATE.ascensionPity },
      seeds: { ...INITIAL_GAME_STATE.seeds },
      harvested: { ...INITIAL_GAME_STATE.harvested },
      animalProducts: { ...INITIAL_GAME_STATE.animalProducts },
      materials: { ...INITIAL_GAME_STATE.materials },
      playerPos: { ...INITIAL_GAME_STATE.playerPos },
      mapEntities: INITIAL_MAP_ENTITIES.map((e) => ({ ...e })),
      plots: INITIAL_PLOTS.map((p) => ({ ...p })),
      character: { ...INITIAL_CHARACTER },
    };
    setGame(fresh);
    setActiveTool('SMART');
    setBuildKind(null);
    setQuickPickerEntityId(null);
    setShowHouseModal(false);
    setSelectedPetId(null);
    setNpcCustomer(null);
    setNextNpcAtMs(Date.now() + 6000);
    setLastNpcRewardNote(null);
    setLastBreedOutcome(null);
    setLastFusionOutcome(null);
    setLastDivinePulls(null);
    setShowResetConfirm(false);
    setShopSubTab('CHARACTER');
    setActiveTab('SHOP');
    setStatusMessage('เริ่มฟาร์มใหม่เรียบร้อย แต่งตัวตัวละครและเลือกพ่อแม่พันธุ์ได้เลย!');
  };

  const isAnyModalOpen = Boolean(
    activeTab !== 'FARM' ||
      showAuthModal ||
      showAdminModal ||
      showGmModal ||
      showAdminToolsPanel ||
      showHouseModal ||
      showHelpModal ||
      showResetConfirm
  );

  const cosmeticBuffs = useMemo(
    () => getCosmeticBuffs(game.equippedTitle ?? null, game.equippedAura ?? null),
    [game.equippedTitle, game.equippedAura]
  );

  const buildingBuffs = useMemo(
    () =>
      getFarmBuildingBuffs(
        game.mapEntities,
        game.houseLevel,
        game.offspring,
        game.equippedTitle ?? null
      ),
    [game.mapEntities, game.houseLevel, game.offspring, game.equippedTitle]
  );
  const cropPriceMultiplier = buildingBuffs.cropSellMultiplier;

  const totalInventoryProduceCount =
    CROP_ORDER.reduce((sum, id) => sum + Math.max(0, Number(game.harvested[id] ?? 0)), 0) +
    Math.max(0, Number(game.fruitCount ?? 0)) +
    ANIMAL_PRODUCT_ORDER.reduce(
      (sum, id) => sum + Math.max(0, Number(game.animalProducts[id] ?? 0)),
      0
    );

  const viewTitleMap: Record<Exclude<MainScreenTab, 'FARM'>, string> = {
    PETS: 'สัตว์เลี้ยง & คอกผสมพันธุ์',
    DUNGEONS: 'ดันเจียน & หอคอย 100 ชั้น',
    GEAR: 'โรงตีเหล็ก (+1 ถึง +20) & อุปกรณ์',
    SHOP: 'ร้านค้า, กล่องสุ่ม 100M & แฟชั่น',
  };

  const previewModeCornerBadge = previewMode ? (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed right-3 z-[60] rounded-lg border border-amber-300/80 bg-[#FFFDF7]/90 px-2.5 py-1 text-[11px] font-semibold text-[#7A5E42] shadow-sm ${
        isGamePlayable ? 'top-[62px]' : 'bottom-3'
      }`}
    >
      (โหมดทดสอบออฟไลน์ - Preview Mode)
    </div>
  ) : null;

  // STRICT AUTH GATE: When unauthenticated or cloud save is not ready, hide game Canvas & menus completely and show ONLY Full-Screen Auth Screen
  if (!authReady || !authUser || !cloudReady) {
    return (
      <>
        <div style={{ display: 'none' }} aria-hidden="true" data-game-locked="auth" />
        <AuthModal
          fullScreenGate
          isCheckingSession={!authReady}
          isHydratingCloud={isHydratingCloud}
          cloudError={cloudError}
          currentUser={authUser}
          pendingEmail={pendingAuthEmail}
          onPendingEmailChange={setPendingAuthEmail}
          onClose={() => setShowAuthModal(false)}
          onVerifiedRefresh={handleVerifiedRefresh}
          onLocalAuthSuccess={handleLocalAuthSuccess}
          onRetryCloudLoad={authUser ? () => hydrateCloudForUser(authUser) : undefined}
          onForceSignOut={authUser ? handleSignOut : undefined}
        />
        {previewModeCornerBadge}
      </>
    );
  }

  // NEW ACCOUNT GATE: If has_character is false, render ONLY Character Creation screen until confirmed
  if (!hasCharacter) {
    const accountDisplay =
      (typeof authUser.user_metadata?.username === 'string' &&
        authUser.user_metadata.username) ||
      authUser.email ||
      'ผู้เล่น';
    return (
      <>
        <div style={{ display: 'none' }} aria-hidden="true" data-game-locked="character" />
        <CharacterStudio
          creationMode
          character={game.character}
          hasBreeders={Boolean(game.fatherBreeder && game.motherBreeder)}
          userLabel={accountDisplay}
          isAdminAccount={Boolean(game.isAdminMode || accountRole === 'admin')}
          savingCharacter={savingCharacter}
          saveError={characterSaveError}
          onChange={handleCharacterChange}
          onConfirmCreateCharacter={handleConfirmCreateCharacter}
          onLogout={handleSignOut}
          onGoToFarm={() => void handleConfirmCreateCharacter()}
          onGoToRanch={() => void handleConfirmCreateCharacter()}
        />
        {previewModeCornerBadge}
      </>
    );
  }

  const accountLabel =
    (typeof authUser.user_metadata?.username === 'string' && authUser.user_metadata.username) ||
    authUser.email ||
    '';

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#527C3E] text-[#2B241D]">
      {previewModeCornerBadge}
      {/* Default Main Screen: Fullscreen 2.5D/3D Farm Zone Only */}
      <GridFarmMap
        character={game.character}
        equippedAura={game.equippedAura ?? null}
        equippedTitle={game.equippedTitle ?? null}
        farmSize={game.farmSize ?? game.unlockedSize}
        expansionLevel={game.expansionLevel ?? 0}
        houseLevel={game.houseLevel}
        playerPos={game.playerPos}
        mapEntities={game.mapEntities}
        pets={game.offspring}
        fatherBreeder={game.fatherBreeder}
        motherBreeder={game.motherBreeder}
        nowMs={nowMs}
        coins={game.coins}
        seeds={game.seeds}
        harvested={game.harvested}
        fruitCount={game.fruitCount}
        animalProducts={game.animalProducts}
        materials={game.materials}
        npcCustomer={npcCustomer}
        activeTool={activeTool}
        plantAllCropId={plantAllCropId}
        buildKind={buildKind}
        quickPickerEntityId={quickPickerEntityId}
        popups={popups}
        isAnyModalOpen={isAnyModalOpen}
        onSelectPlantAllCrop={setPlantAllCropId}
        onSelectBuildKind={(kind) => {
          setBuildKind(kind);
          setQuickPickerEntityId(null);
        }}
        onWalkToTile={handleWalkToTile}
        onPlaceBuilding={handlePlaceBuilding}
        onExpandLand={handleExpandLand}
        onEntityClick={handleEntityClick}
        onQuickPlant={plantSeedOnPlot}
        onCloseQuickPicker={() => setQuickPickerEntityId(null)}
        onPlantAll={handlePlantAll}
        onWaterAll={handleWaterAll}
        onHarvestAll={handleHarvestAll}
        onOpenHouseModal={() => setShowHouseModal(true)}
        onOpenPetManager={handleOpenPetManager}
        onCollectPetProduct={handleCollectPetProduct}
        onCollectAllPets={handleCollectAllPetProducts}
        onSellToNpc={handleSellToNpc}
        onDismissNpc={handleDismissNpc}
        onGoToRanch={() => {
          setPetsSubTab('BREED');
          setActiveTab('PETS');
        }}
        onOpenGmPrompt={() => {
          if (game.isAdminMode) {
            setAdminToolsFeedback(null);
            setShowAdminToolsPanel(true);
          } else {
            setGmError(null);
            setGmPasswordInput('');
            setShowGmModal(true);
          }
        }}
        onLogout={handleSignOut}
        isLoggingOut={isLoggingOut}
        playerAccountLabel={accountLabel}
      />

      {/* Discreet Cloud Sync Error Banner (only rendered if an error happens) */}
      {cloudError && activeTab === 'FARM' && (
        <div className="fixed top-[68px] left-3 z-30 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50/96 px-3 py-1.5 text-[11px] font-medium text-rose-900 shadow-md">
          <span>ซิงค์ข้อมูลไม่สำเร็จ: {cloudError}</span>
          {authUser && (
            <button
              type="button"
              onClick={() => void hydrateCloudForUser(authUser)}
              className="rounded-md bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              ลองใหม่
            </button>
          )}
        </div>
      )}

      {/* Full-Screen View Overlay when switching to Tabs 2–5 */}
      {activeTab !== 'FARM' && (
        <section
          aria-label={viewTitleMap[activeTab]}
          className="fixed inset-0 bottom-[66px] z-40 flex flex-col bg-[#F6F9EE]"
        >
          {/* Sticky Top Bar with Prominent Back to Farm Button & Utility Actions */}
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DFCBB0] bg-[#FFFDF7] px-3 sm:px-6 py-2.5 shadow-xs shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('FARM')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#5C3D24] px-3.5 py-1.5 text-xs sm:text-sm font-bold text-white hover:bg-[#4A301C] shadow-xs cursor-pointer whitespace-nowrap transition-colors"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>กลับสู่ฟาร์มผัก</span>
              </button>

              <div className="flex flex-col">
                <h1 className="font-display text-sm sm:text-lg font-bold text-[#3B2818] leading-tight">
                  {viewTitleMap[activeTab]}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6D6C0] bg-[#FAF4EA] px-2.5 py-1.5 text-xs font-bold text-[#3B2818] tabular-nums whitespace-nowrap">
                <Coins className="h-3.5 w-3.5 text-amber-500" />
                <span>{game.coins.toLocaleString('th-TH')} บาท</span>
              </span>

              {authUser ? (
                <>
                  {accountRole === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setShowAdminModal(true)}
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-400 whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">แอดมิน</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    aria-label="ออกจากระบบ"
                    title={`${authUser.email ?? ''} (${accountRole})`}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-2.5 py-1 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">ออกจากระบบ</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-amber-500 px-2.5 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-400 whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{pendingAuthEmail ? 'ยืนยันอีเมล' : 'เข้าสู่ระบบ'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowHelpModal(true)}
                aria-label="วิธีเล่น"
                title="วิธีเล่น"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              >
                <HelpCircle className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
                title={isMuted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              >
                {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                aria-label="เริ่มใหม่"
                title="เริ่มฟาร์มใหม่"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          {/* Sub-Tab Bar for Multi-Feature Tabs (PETS & SHOP) */}
          {activeTab === 'PETS' && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-[#E6D6C0] bg-[#FAF4EA] px-3 sm:px-6 py-2 shrink-0">
              {(
                [
                  { id: 'MANAGE', label: `จัดการ & อัปเกรดสัตว์ (${game.offspring.length})` },
                  { id: 'BREED', label: 'คอกผสมพันธุ์สุ่มน้ำยา' },
                  { id: 'MERGE', label: 'หลอมรวม 3 ตัวเลื่อนขั้น (ถึง godSSS)' },
                ] as const
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setPetsSubTab(sub.id)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    petsSubTab === sub.id
                      ? 'bg-[#5C3D24] text-white shadow-xs'
                      : 'border border-[#DFCBB0] bg-white text-[#5C4028] hover:bg-[#EFE3D2]'
                  }`}
                >
                  <PawPrint className="h-3.5 w-3.5" />
                  <span>{sub.label}</span>
                </button>
              ))}
            </div>
          )}

          {activeTab === 'SHOP' && (
            <div className="flex items-center gap-2 overflow-x-auto border-b border-[#E6D6C0] bg-[#FAF4EA] px-3 sm:px-6 py-2 shrink-0">
              <button
                type="button"
                onClick={() => setShopSubTab('SHOP')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  shopSubTab === 'SHOP'
                    ? 'bg-amber-500 text-amber-950 shadow-xs'
                    : 'border border-[#DFCBB0] bg-white text-[#5C4028] hover:bg-[#EFE3D2]'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                <span>ร้านค้า &amp; กล่องสุ่ม 100M</span>
              </button>

              <button
                type="button"
                onClick={() => setShopSubTab('COSMETICS')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  shopSubTab === 'COSMETICS'
                    ? 'bg-gradient-to-r from-purple-700 via-fuchsia-600 to-amber-500 text-white shadow-xs'
                    : 'border border-[#DFCBB0] bg-white text-[#5C4028] hover:bg-[#EFE3D2]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>ออร่า &amp; ฉายาเรืองแสง</span>
              </button>

              <button
                type="button"
                onClick={() => setShopSubTab('INVENTORY')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors tabular-nums ${
                  shopSubTab === 'INVENTORY'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'border border-[#DFCBB0] bg-white text-[#5C4028] hover:bg-[#EFE3D2]'
                }`}
              >
                <Package className="h-3.5 w-3.5" />
                <span>
                  คลังเก็บของ
                  {totalInventoryProduceCount > 0 ? ` (${totalInventoryProduceCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShopSubTab('CHARACTER')}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-3 py-1 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  shopSubTab === 'CHARACTER'
                    ? 'bg-[#5C3D24] text-white shadow-xs'
                    : 'border border-[#DFCBB0] bg-white text-[#5C4028] hover:bg-[#EFE3D2]'
                }`}
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span>แต่งตัวละคร</span>
              </button>
            </div>
          )}

          {/* Full-Screen Scrollable Content Body */}
          <div className="flex-1 overflow-y-auto p-3 sm:p-6">
            <div className="mx-auto w-full max-w-[1180px]">
              {activeTab === 'PETS' && petsSubTab === 'MANAGE' && (
                <PetManagerModal
                  embedded
                  pets={game.offspring}
                  selectedPetId={selectedPetId}
                  selectedPartyIds={game.selectedPartyIds}
                  penCount={game.mapEntities.filter((e) => e.kind === 'pen').length}
                  houseLevel={game.houseLevel}
                  petStatMultiplier={buildingBuffs.petStatMultiplier}
                  cosmeticPetAtkMultiplier={cosmeticBuffs.petAtkMultiplier}
                  cosmeticPetHpMultiplier={cosmeticBuffs.petHpMultiplier}
                  equippedTitle={game.equippedTitle ?? null}
                  nowMs={nowMs}
                  coins={game.coins}
                  harvested={game.harvested}
                  fruitCount={game.fruitCount}
                  lastFusionOutcome={lastFusionOutcome}
                  onSelectPet={setSelectedPetId}
                  onUpgradePet={handleUpgradePet}
                  onCollectProduct={handleCollectPetProduct}
                  onBuyPet={handleBuyPet}
                  onTogglePartyMember={handleTogglePartyMember}
                  onFuseThreePets={handleFuseThreePets}
                  onAutoMergeTier={handleAutoMergeTier}
                  onGoToRanch={() => setPetsSubTab('BREED')}
                  onClose={() => setActiveTab('FARM')}
                />
              )}

              {activeTab === 'PETS' && (petsSubTab === 'BREED' || petsSubTab === 'MERGE') && (
                <RanchBreedingView
                  initialTab={petsSubTab === 'MERGE' ? 'MERGE' : 'NORMAL'}
                  coins={game.coins}
                  potions={game.potions}
                  dragonPotions={game.dragonPotions}
                  sacredPotions={game.sacredPotions}
                  godEssence={game.godEssence}
                  chronoCrystals={game.chronoCrystals}
                  cosmicHearts={game.cosmicHearts}
                  ascensionPity={game.ascensionPity}
                  fatherBreeder={game.fatherBreeder}
                  motherBreeder={game.motherBreeder}
                  offspring={game.offspring}
                  selectedPartyIds={game.selectedPartyIds}
                  breedSuccessCount={game.breedSuccessCount}
                  breedFailCount={game.breedFailCount}
                  lastOutcome={lastBreedOutcome}
                  lastFusionOutcome={lastFusionOutcome}
                  onSelectStarterBreeders={handleSelectStarterBreeders}
                  onResetBreedersSelection={handleResetBreedersSelection}
                  onCareBreeder={handleCareBreeder}
                  onBreedWithPotion={handleBreedWithPotion}
                  onBreedLegendary={handleBreedLegendary}
                  onBreedGod={handleBreedGod}
                  onBreedGodS={(p1, p2) => handleAscendPet('godS', p1, p2)}
                  onBreedGodSS={(p1, p2) => handleAscendPet('godSS', p1, p2)}
                  onBreedGodSSS={(p1, p2) => handleAscendPet('godSSS', p1, p2)}
                  onFuseThreePets={handleFuseThreePets}
                  onAutoMergeTier={handleAutoMergeTier}
                  onBuyPotionQuick={() => handleBuyPotion(1, BREEDING_POTION_PRICE)}
                  onBuyDragonPotionQuick={() => handleBuyDragonPotion(1)}
                  onBuySacredPotionQuick={() => handleBuySacredPotion(1)}
                  onBuyAscensionMaterialQuick={(matId) =>
                    handleBuyAscensionMaterial(matId, 1)
                  }
                  onTogglePartyMember={handleTogglePartyMember}
                  onOpenPetManager={handleOpenPetManager}
                  onGoToDungeon={() => setActiveTab('DUNGEONS')}
                />
              )}

              {activeTab === 'DUNGEONS' && (
                <DungeonArena
                  character={game.character}
                  offspring={game.offspring}
                  selectedPartyIds={game.selectedPartyIds}
                  bossClears={game.bossClears}
                  gearInventory={game.gearInventory}
                  equippedGear={game.equippedGear}
                  coins={game.coins}
                  enhanceStones={game.enhanceStones}
                  advEnhanceStones={game.advEnhanceStones}
                  towerPetBoxes={game.towerPetBoxes ?? 0}
                  petStatMultiplier={buildingBuffs.petStatMultiplier}
                  cosmeticPetAtkMultiplier={cosmeticBuffs.petAtkMultiplier}
                  cosmeticPetHpMultiplier={cosmeticBuffs.petHpMultiplier}
                  cosmeticArmorPiercePct={cosmeticBuffs.bossArmorPierceBonusPct}
                  cosmeticTurnRegenPct={cosmeticBuffs.turnRegenPct}
                  equippedAura={game.equippedAura ?? null}
                  equippedTitle={game.equippedTitle ?? null}
                  onEquipGear={handleEquipGear}
                  onUnequipGear={handleUnequipGear}
                  onEnhanceGear={handleEnhanceGear}
                  onOpenTowerPetBox={handleOpenTowerPetBox}
                  onGoToShop={() => {
                    setShopTab('BUY');
                    setShopSubTab('SHOP');
                    setActiveTab('SHOP');
                  }}
                  onTogglePartyMember={handleTogglePartyMember}
                  onGoToRanch={() => {
                    setPetsSubTab('BREED');
                    setActiveTab('PETS');
                  }}
                  onBattleVictory={handleBattleVictory}
                  onPlayHit={() => farmSound.playHit()}
                  onPlayCritHit={() => farmSound.playCritHit()}
                  onPlayBossUlt={() => farmSound.playBossUlt()}
                  onPlayHeal={() => farmSound.playHeal()}
                  onPlayVictory={() => farmSound.playBreedSuccess()}
                  onPlayFail={() => farmSound.playBreedFail()}
                  onPlayDivineRescueIntro={() => farmSound.playDivineRescueIntro()}
                  onPlayDivineBeam={() => farmSound.playDivineBeam()}
                  savedTowerProgress={game.towerProgress}
                  onTowerProgressChange={handleTowerProgressChange}
                  savedDailyTracker={game.dungeonDailyTracker}
                  onDailyTrackerChange={handleDailyTrackerChange}
                  savedBattleHistory={game.dungeonBattleHistory}
                  onBattleHistoryChange={handleBattleHistoryChange}
                  adminCommand={adminDungeonCmd}
                />
              )}

              {activeTab === 'GEAR' && (
                <EquipmentGearPanel
                  gearInventory={game.gearInventory}
                  equippedGear={game.equippedGear}
                  coins={game.coins}
                  enhanceStones={game.enhanceStones}
                  advEnhanceStones={game.advEnhanceStones}
                  initialMode={gearModalMode}
                  onEquipGear={handleEquipGear}
                  onUnequipGear={handleUnequipGear}
                  onEnhanceGear={handleEnhanceGear}
                  onGoToEquipmentDungeon={() => setActiveTab('DUNGEONS')}
                  onGoToShop={() => {
                    setShopTab('BUY');
                    setShopSubTab('SHOP');
                    setActiveTab('SHOP');
                  }}
                />
              )}

              {activeTab === 'SHOP' && shopSubTab === 'SHOP' && (
                <ShopMarketPanel
                  activeTab={shopTab}
                  coins={game.coins}
                  potions={game.potions}
                  dragonPotions={game.dragonPotions}
                  sacredPotions={game.sacredPotions}
                  godEssence={game.godEssence}
                  chronoCrystals={game.chronoCrystals}
                  cosmicHearts={game.cosmicHearts}
                  enhanceStones={game.enhanceStones}
                  advEnhanceStones={game.advEnhanceStones}
                  cropPriceMultiplier={cropPriceMultiplier}
                  farmIncomeMultiplier={buildingBuffs.farmIncomeMultiplier}
                  growthTimeMultiplier={buildingBuffs.growthTimeMultiplier}
                  seeds={game.seeds}
                  harvested={game.harvested}
                  fruitCount={game.fruitCount}
                  animalProducts={game.animalProducts}
                  materials={game.materials}
                  canRescueSeed={canRescueSeed}
                  divineGachaPity={game.divineGachaPity ?? 0}
                  divineGachaTotalPulls={game.divineGachaTotalPulls ?? 0}
                  unlockedAuras={game.unlockedAuras ?? []}
                  unlockedTitles={game.unlockedTitles ?? []}
                  lastDivinePulls={lastDivinePulls}
                  onTabChange={setShopTab}
                  onBuySeed={handleBuySeed}
                  onBuyPotion={handleBuyPotion}
                  onBuyDragonPotion={handleBuyDragonPotion}
                  onBuySacredPotion={handleBuySacredPotion}
                  onBuyAscensionMaterial={handleBuyAscensionMaterial}
                  onBuyEnhanceStone={handleBuyEnhanceStone}
                  onBuyMaterial={handleBuyMaterial}
                  onPullDivineBox={handlePullDivineBox}
                  onOpenCosmetics={() => setShopSubTab('COSMETICS')}
                  onSellCrop={handleSellCrop}
                  onSellFruit={handleSellFruit}
                  onSellAnimalProduct={handleSellAnimalProduct}
                  onSellAll={handleSellAll}
                  onClaimRescueSeed={handleClaimRescueSeed}
                />
              )}

              {activeTab === 'SHOP' && shopSubTab === 'COSMETICS' && (
                <CosmeticsModal
                  character={game.character}
                  unlockedTitles={game.unlockedTitles ?? []}
                  unlockedAuras={game.unlockedAuras ?? []}
                  equippedTitle={game.equippedTitle ?? null}
                  equippedAura={game.equippedAura ?? null}
                  onEquipTitle={handleEquipTitle}
                  onEquipAura={handleEquipAura}
                  onGoToDivineBox={() => {
                    setShopTab('DIVINE_BOX');
                    setShopSubTab('SHOP');
                  }}
                />
              )}

              {activeTab === 'SHOP' && shopSubTab === 'INVENTORY' && (
                <InventoryModal
                  coins={game.coins}
                  potions={game.potions}
                  dragonPotions={game.dragonPotions}
                  sacredPotions={game.sacredPotions}
                  godEssence={game.godEssence}
                  chronoCrystals={game.chronoCrystals}
                  cosmicHearts={game.cosmicHearts}
                  enhanceStones={game.enhanceStones}
                  advEnhanceStones={game.advEnhanceStones}
                  cropPriceMultiplier={cropPriceMultiplier}
                  farmIncomeMultiplier={buildingBuffs.farmIncomeMultiplier}
                  seeds={game.seeds}
                  harvested={game.harvested}
                  fruitCount={game.fruitCount}
                  animalProducts={game.animalProducts}
                  materials={game.materials}
                  onSellCrop={handleSellCrop}
                  onSellFruit={handleSellFruit}
                  onSellAnimalProduct={handleSellAnimalProduct}
                  onSellAll={handleSellAll}
                />
              )}

              {activeTab === 'SHOP' && shopSubTab === 'CHARACTER' && (
                <CharacterStudio
                  character={game.character}
                  hasBreeders={Boolean(game.fatherBreeder && game.motherBreeder)}
                  onChange={handleCharacterChange}
                  onGoToFarm={() => setActiveTab('FARM')}
                  onGoToRanch={() => {
                    setPetsSubTab('BREED');
                    setActiveTab('PETS');
                  }}
                />
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. Bottom Navigation Bar (5-Tab View Switcher) */}
      <nav
        aria-label="แถบเมนูหลักเปลี่ยนหน้า"
        className="fixed bottom-0 inset-x-0 z-50 h-[66px] border-t border-[#DFCBB0] bg-[#FFFDF7]/92 px-2 sm:px-4 shadow-[0_-6px_20px_rgba(43,36,29,0.12)] flex items-center justify-center"
      >
        <div className="grid w-full max-w-[920px] grid-cols-5 gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('FARM')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 py-1.5 min-h-[48px] text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'FARM'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-[#EFE3D2]'
            }`}
          >
            <Sprout className="h-4 w-4 shrink-0" />
            <span className="truncate">หน้าฟาร์ม</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PETS')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 py-1.5 min-h-[48px] text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'PETS'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-rose-50'
            }`}
          >
            <PawPrint className="h-4 w-4 shrink-0" />
            <span className="truncate">สัตว์เลี้ยง &amp; ผสมพันธุ์</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('DUNGEONS')}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 py-1.5 min-h-[48px] text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'DUNGEONS'
                ? 'bg-purple-700 text-white shadow-sm'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-purple-50'
            }`}
          >
            <Swords className="h-4 w-4 shrink-0" />
            <span className="truncate">ดันเจียน &amp; หอคอย</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setGearModalMode('BLACKSMITH');
              setActiveTab('GEAR');
            }}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 py-1.5 min-h-[48px] text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'GEAR'
                ? 'bg-orange-600 text-white shadow-sm'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-orange-50'
            }`}
          >
            <Anvil className="h-4 w-4 shrink-0" />
            <span className="truncate">โรงตีเหล็ก &amp; อุปกรณ์</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShopSubTab('SHOP');
              setActiveTab('SHOP');
            }}
            className={`flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 rounded-xl px-1.5 py-1.5 min-h-[48px] text-[10px] sm:text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'SHOP'
                ? 'bg-amber-500 text-amber-950 shadow-sm'
                : 'border border-[#E6D6C0] bg-[#FAF4EA] text-[#4A3525] hover:bg-amber-50'
            }`}
          >
            <Store className="h-4 w-4 shrink-0" />
            <span className="truncate">ร้านค้า &amp; แฟชั่น</span>
          </button>
        </div>
      </nav>

      {/* Auth Modal */}
      {showAuthModal && (
        <AuthModal
          currentUser={authUser}
          pendingEmail={pendingAuthEmail}
          onPendingEmailChange={setPendingAuthEmail}
          onClose={() => setShowAuthModal(false)}
          onVerifiedRefresh={handleVerifiedRefresh}
        />
      )}

      {/* Admin Dashboard Modal */}
      {showAdminModal && accountRole === 'admin' && (
        <AdminDashboardModal onClose={() => setShowAdminModal(false)} />
      )}

      {/* Farm House Upgrade Modal */}
      {showHouseModal && (
        <HouseUpgradeModal
          houseLevel={game.houseLevel}
          currentPenCount={game.mapEntities.filter((e) => e.kind === 'pen').length}
          currentBuildingCount={
            game.mapEntities.filter((e) => e.kind !== 'plot' && e.kind !== 'house').length
          }
          coins={game.coins}
          materials={game.materials}
          onUpgradeHouse={handleUpgradeHouse}
          onGoToNpcShop={() => {
            setShowHouseModal(false);
            setShopTab('NPC');
            setShopSubTab('SHOP');
            setActiveTab('SHOP');
          }}
          onClose={() => setShowHouseModal(false)}
        />
      )}

      {/* How to Play Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-title"
            className="w-full max-w-md rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4">
              <h2 id="help-title" className="font-display text-lg font-bold text-[#3B2818]">
                วิธีเล่นฟาร์มตามใจฉัน (ขยายพื้นที่ไม่จำกัด) & ดันเจียน
              </h2>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="rounded-lg p-1.5 text-[#7A5E42] hover:bg-[#FAF4EA]"
                aria-label="ปิดหน้าต่างวิธีเล่น"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="mt-4 space-y-2.5 text-sm text-[#4A3525] leading-relaxed">
              <li>
                <strong className="font-semibold text-[#3B2818]">1. ขยายพื้นที่แบบไร้ขีดจำกัด:</strong>{' '}
                เริ่มต้น 8×8 ช่อง · กดปุ่มขยายพื้นที่ (เพิ่มทีละ +2 ช่อง เป็น 10×10, 12×12, 14×14 ไปได้เรื่อยๆ ไม่จำกัด) ด้วยไม้กระดาน หมุดปักเขต และเงิน
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">2. สิ่งปลูกสร้างบัฟ & ของตกแต่ง:</strong>{' '}
                นอกจากแปลงผัก ต้นไม้ผล และคอกสัตว์ ยังสร้างโรงสีแปรรูป (+20% ราคาผัก) บ่อน้ำพุศักดิ์สิทธิ์ (-25% เวลาโต) รูปปั้นเทพเจ้าสัตว์ (+15% ATK/HP) โกดัง (×2 ไอเทม NPC) และรั้ว/โคมไฟตกแต่งได้
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">3. อัปเกรดบ้านไม่จำกัดเลเวล:</strong>{' '}
                คลิกที่บ้านเพื่ออัปเกรด Lv.1 → Lv.10 → Lv.100+ เพิ่มรายได้ฟาร์ม +5% ต่อเลเวล ขยายโควต้าคอกและสิ่งปลูกสร้าง พร้อมเปลี่ยนรูปลักษณ์และออร่าบ้านทุก 5 เลเวล
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">4. สัตว์เลี้ยง & เก็บของสัตว์ทั้งหมด:</strong>{' '}
                สัตว์ผลิตไอเทมทุก 15 วิ (Rare ×2, Legendary ได้เกล็ดมังกร, God ขึ้นไปได้ผงเทพเจ้า) กดปุ่ม &ldquo;เก็บของสัตว์ทั้งหมด&rdquo; เพื่อรับทั้งเงินก้อนและไอเทมเข้าคลังในคลิกเดียว
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">5. ลูกค้า NPC (AI) หน้าบ้าน:</strong>{' '}
                ทุกๆ 20 วินาทีจะมี NPC เดินมาหยุดที่แผงขายของพร้อมไอคอนสินค้าที่ต้องการ กดขายเพื่อรับเงินและสุ่มไอเทมพิเศษ (ไม้กระดาน, ตะปู, หมุดปักเขต)!
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">6. โรงตีเหล็ก (+20), ดันเจียน 4 ระดับมหาโหด & หอคอย 100 ชั้น:</strong>{' '}
                ท้าทายบอสตั้งแต่ระดับ <strong>ฝันร้าย → ขุมนรกอเวจี → จุดจบแห่งทวยเทพ → ไร้เทียมทาน</strong> และ <strong>นรกอเวจี 5 ขั้น</strong> รวมถึง <span className="font-semibold">หอคอย 100 ชั้น</span> (บอสชั้น 60–100 สุ่มสกิลดูดเลือด 20%/สะท้อน 15%/แช่แข็ง) โดยคำนวณดาเมจขั้นต่ำ 5% ของ ATK หรือ ATK − DEF×0.8 ตีบวกเกียร์ได้ถึง +20!
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowHelpModal(false)}
              className="mt-6 w-full min-h-[42px] rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer"
            >
              เข้าใจแล้ว ลุยเลย!
            </button>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          onClick={() => setShowResetConfirm(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-title"
            className="w-full max-w-sm rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reset-title" className="font-display text-lg font-bold text-[#3B2818]">
              เริ่มเล่นใหม่ทั้งหมดใช่ไหม?
            </h2>
            <p className="mt-2 text-sm text-[#6F553C]">
              ข้อมูลฟาร์ม สัตว์เลี้ยง และลูกสัตว์ทั้งหมดจะถูกรีเซ็ตกลับไปเริ่มต้นใหม่
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[40px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#4A3525] hover:bg-[#EFE3D2] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                ยืนยันเริ่มใหม่
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating [Admin Tools] Button (Visible whenever Admin Mode is active) */}
      {game.isAdminMode && (
        <button
          type="button"
          onClick={() => {
            setAdminToolsFeedback(null);
            setShowAdminToolsPanel(true);
          }}
          className={`fixed bottom-[76px] z-50 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-600 via-amber-500 to-violet-600 p-[1.5px] shadow-[0_0_18px_rgba(236,72,153,0.75)] cursor-pointer transition-transform hover:scale-105 ${
            activeTab === 'FARM' ? 'left-[74px]' : 'left-3'
          }`}
          title="เปิดแผงควบคุม Admin Tools"
        >
          <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#0F172A]/95 px-3 py-1.5 text-xs font-extrabold text-white whitespace-nowrap">
            <Wrench className="h-3.5 w-3.5 text-amber-300" />
            <span className="rainbow-cosmic-text">[Admin Tools]</span>
          </span>
        </button>
      )}

      {/* GM Password Prompt Modal (Method 2) */}
      {showGmModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowGmModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gm-login-title"
            className="w-full max-w-sm rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 border border-amber-300">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <h2 id="gm-login-title" className="font-display text-base font-bold text-[#3B2818]">
                    เข้าสู่โหมดผู้ดูแลระบบ (GM)
                  </h2>
                  <p className="text-[11px] text-[#7A5E42]">
                    กรอกรหัสผ่านเพื่อปลดล็อกไอดี Admin สูงสุด
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGmModal(false)}
                className="rounded-lg p-1 text-[#7A5E42] hover:bg-[#FAF4EA] cursor-pointer"
                aria-label="ปิดหน้าต่าง GM"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleGmPasswordSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="gm-password-input"
                  className="block text-xs font-semibold text-[#5C4028] mb-1.5"
                >
                  รหัสผ่าน GM
                </label>
                <input
                  id="gm-password-input"
                  type="password"
                  autoFocus
                  value={gmPasswordInput}
                  onChange={(e) => {
                    setGmPasswordInput(e.target.value);
                    if (gmError) setGmError(null);
                  }}
                  placeholder="ใส่รหัสผ่านผู้ดูแลระบบ..."
                  className="min-h-[42px] w-full rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3.5 py-2 text-sm font-medium text-[#3B2818] focus:border-amber-500 focus:bg-white focus:outline-none"
                />
                {gmError && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">{gmError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGmModal(false)}
                  className="min-h-[40px] rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-4 py-2 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] rounded-xl bg-[#5C3D24] px-4 py-2 text-xs font-bold text-white hover:bg-[#4A301C] cursor-pointer"
                >
                  ยืนยันเปิดโหมด Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Floating [Admin Tools] Control Panel Modal */}
      {showAdminToolsPanel && game.isAdminMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setShowAdminToolsPanel(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-tools-title"
            className="w-full max-w-md rounded-3xl border border-amber-400/70 bg-[#0F172A] p-6 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-700/80 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 via-amber-400 to-cyan-400 text-slate-950">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <h2 id="admin-tools-title" className="font-display text-lg font-extrabold rainbow-cosmic-text">
                    [Admin Tools] ศูนย์ควบคุมผู้สร้างโลก
                  </h2>
                  <p className="text-xs text-slate-300">
                    ไอดีทดสอบระดับสูงสุด · ใช้งานได้ทันทีทุกหน้าจอ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAdminToolsPanel(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                aria-label="ปิดหน้าต่าง Admin Tools"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {adminToolsFeedback && (
              <div className="mt-3 rounded-xl border border-emerald-400/50 bg-emerald-950/60 px-3.5 py-2 text-xs font-semibold text-emerald-200">
                {adminToolsFeedback}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={handleAdminResetDailyDungeons}
                className="flex w-full min-h-[46px] items-center justify-between gap-2 rounded-xl border border-sky-400/50 bg-sky-950/60 px-4 py-2.5 text-left text-xs font-bold text-sky-100 hover:bg-sky-900/70 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-sky-300 shrink-0" />
                  <span>รีเซ็ตสิทธิ์ดันเจียนรายวัน (5/5 ทุกระดับ)</span>
                </span>
                <span className="rounded-md bg-sky-400/20 px-2 py-0.5 text-[10px] text-sky-200">
                  Reset Quota
                </span>
              </button>

              <button
                type="button"
                onClick={handleAdminWarpTower100}
                className="flex w-full min-h-[46px] items-center justify-between gap-2 rounded-xl border border-purple-400/50 bg-purple-950/60 px-4 py-2.5 text-left text-xs font-bold text-purple-100 hover:bg-purple-900/70 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-purple-300 shrink-0" />
                  <span>วาร์ปไปหอคอยชั้น 100 ทันที</span>
                </span>
                <span className="rounded-md bg-purple-400/20 px-2 py-0.5 text-[10px] text-purple-200">
                  Floor 100
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleAdminAddCoins(1_000_000_000)}
                className="flex w-full min-h-[46px] items-center justify-between gap-2 rounded-xl border border-amber-400/50 bg-amber-950/50 px-4 py-2.5 text-left text-xs font-bold text-amber-100 hover:bg-amber-900/60 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Coins className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>เสกเงินเพิ่ม (+1,000,000,000 บาท)</span>
                </span>
                <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200 tabular-nums">
                  +1B ฿
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleAdminAddCoins()}
                className="flex w-full min-h-[46px] items-center justify-between gap-2 rounded-xl border border-amber-300/60 bg-amber-500/20 px-4 py-2.5 text-left text-xs font-bold text-amber-100 hover:bg-amber-500/30 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-yellow-300 shrink-0" />
                  <span>เติมเงินเต็มเพดาน (999,999,999,999 บาท)</span>
                </span>
                <span className="rounded-md bg-amber-400/25 px-2 py-0.5 text-[10px] text-yellow-200 tabular-nums">
                  999B Max
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  activateAdminMode('Admin Tools Re-Max');
                  setAdminToolsFeedback(
                    'เติมบ้าน Lv.100, ฟาร์ม 30×30, ไอเทม 9,999, สัตว์ godSSS Lv.99 & อุปกรณ์ +20 เรียบร้อย!'
                  );
                }}
                className="flex w-full min-h-[46px] items-center justify-between gap-2 rounded-xl border border-emerald-400/50 bg-emerald-950/55 px-4 py-2.5 text-left text-xs font-bold text-emerald-100 hover:bg-emerald-900/65 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <Settings className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>เติมบ้าน Lv.100, ที่ดิน 30×30, สัตว์ &amp; ของตันอีกครั้ง</span>
                </span>
                <span className="rounded-md bg-emerald-400/20 px-2 py-0.5 text-[10px] text-emerald-200">
                  Max All
                </span>
              </button>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAdminToolsPanel(false)}
                className="min-h-[40px] rounded-xl bg-slate-800 px-5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-700 cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
