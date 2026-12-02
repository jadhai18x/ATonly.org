import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  Coins,
  Crown,
  Flame,
  FlaskConical,
  HelpCircle,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { AuthModal } from './components/AuthModal';
import { CharacterStudio } from './components/CharacterStudio';
import { BossLootDrops, DungeonArena } from './components/DungeonArena';
import { GridFarmMap } from './components/GridFarmMap';
import { HouseUpgradeModal } from './components/HouseUpgradeModal';
import { PetManagerModal } from './components/PetManagerModal';
import { BreedOutcome, RanchBreedingView } from './components/RanchBreedingView';
import { ShopMarketPanel, ShopTab } from './components/ShopMarketPanel';
import {
  AccountRole,
  saveFarmStateToCloud,
  syncUserAndLoadFarm,
} from './lib/farmRepository';
import { supabase } from './lib/supabase';
import {
  ANIMAL_PRODUCTS,
  ANIMAL_PRODUCT_ORDER,
  ANIMAL_SPECIES,
  ActiveTool,
  AnimalProductId,
  AnimalRarity,
  AnimalSpeciesId,
  BREEDING_POTION_PRICE,
  BUILDINGS,
  BossDef,
  BuildItemKind,
  CROPS,
  CROP_ORDER,
  CharacterConfig,
  CropId,
  DRAGON_POTION_PRICE,
  EXPAND_COST_PEG,
  EXPAND_COST_PLANK,
  FRUIT_SELL_PRICE,
  FRUIT_TREE_INTERVAL_SEC,
  FloatingPopup,
  GOD_BREED_CHANCE,
  GOD_BREED_MIN_LEVEL,
  GOD_SPECIES_ORDER,
  GameState,
  HOUSE_MAX_PENS,
  HOUSE_UPGRADES,
  INITIAL_CHARACTER,
  INITIAL_GAME_STATE,
  INITIAL_MAP_ENTITIES,
  INITIAL_PLOTS,
  LEGENDARY_BREED_CHANCE,
  LEGENDARY_BREED_MIN_LEVEL,
  LEGENDARY_SPECIES_ORDER,
  MAP_GRID_SIZE,
  MATERIAL_ORDER,
  MATERIALS,
  MainScreen,
  MapEntity,
  MaterialId,
  NPC_BONUS_MATERIALS,
  NPC_PERSONAS,
  NPC_SPAWN_INTERVAL_SEC,
  NPC_WAIT_DURATION_SEC,
  NpcCustomerOrder,
  OffspringAnimal,
  PASSIVE_SKILLS,
  PET_MAX_LEVEL,
  PET_PRODUCTION_SECONDS_BY_LEVEL,
  PET_UPGRADE_COSTS,
  PassiveSkillId,
  PlotData,
  RARITY_META,
  SACRED_POTION_PRICE,
  isTileUnlocked,
  normalizeRarity,
} from './types/game';
import { farmSound } from './utils/sound';

const STORAGE_KEY = 'happy_meadow_farm_v2';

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

function loadSavedState(): GameState {
  if (typeof window === 'undefined') return INITIAL_GAME_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_GAME_STATE;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    if (
      typeof parsed.coins !== 'number' ||
      !parsed.seeds ||
      !parsed.harvested
    ) {
      return INITIAL_GAME_STATE;
    }

    let mapEntities: MapEntity[];
    if (Array.isArray(parsed.mapEntities) && parsed.mapEntities.length > 0) {
      mapEntities = parsed.mapEntities.map((e, idx) => ({
        id: String(e.id || `ent-${idx + 1}`),
        kind: e.kind ?? 'plot',
        row: Number(e.row ?? 0),
        col: Number(e.col ?? 0),
        size: e.size === 2 ? 2 : 1,
        plotStatus: e.plotStatus ?? 'EMPTY',
        cropId: e.cropId ?? null,
        wateredAt: e.wateredAt ?? null,
        readyAt: e.readyAt ?? null,
        splashNonce: 0,
        treeReadyAt: e.treeReadyAt ?? null,
      }));
    } else {
      // Migrate older 6-plot saves onto the 16x16 grid
      const oldPlots = Array.isArray(parsed.plots) ? parsed.plots : [];
      let plotIdx = 0;
      mapEntities = INITIAL_MAP_ENTITIES.map((e) => {
        if (e.kind !== 'plot') return { ...e };
        const old = oldPlots[plotIdx++];
        if (!old) return { ...e };
        return {
          ...e,
          plotStatus: old.status ?? 'EMPTY',
          cropId: old.cropId ?? null,
          wateredAt: old.wateredAt ?? null,
          readyAt: old.readyAt ?? null,
          splashNonce: 0,
        };
      });
    }

    const unlockedSize = Math.max(
      8,
      Math.min(MAP_GRID_SIZE, Number(parsed.unlockedSize ?? 8))
    );
    const houseLevel = Math.max(1, Math.min(3, Number(parsed.houseLevel ?? 1)));

    return {
      coins: parsed.coins,
      potions: typeof parsed.potions === 'number' ? parsed.potions : 2,
      dragonPotions: typeof parsed.dragonPotions === 'number' ? parsed.dragonPotions : 0,
      sacredPotions: typeof parsed.sacredPotions === 'number' ? parsed.sacredPotions : 0,
      seeds: {
        carrot: Number(parsed.seeds.carrot ?? 0),
        corn: Number(parsed.seeds.corn ?? 0),
        tomato: Number(parsed.seeds.tomato ?? 0),
      },
      harvested: {
        carrot: Number(parsed.harvested.carrot ?? 0),
        corn: Number(parsed.harvested.corn ?? 0),
        tomato: Number(parsed.harvested.tomato ?? 0),
      },
      fruitCount: Number(parsed.fruitCount ?? 0),
      animalProducts: {
        egg: Number(parsed.animalProducts?.egg ?? 0),
        milk: Number(parsed.animalProducts?.milk ?? 0),
        wool: Number(parsed.animalProducts?.wool ?? 0),
        truffle: Number(parsed.animalProducts?.truffle ?? 0),
        fluff: Number(parsed.animalProducts?.fluff ?? 0),
      },
      materials: {
        plank: Number(parsed.materials?.plank ?? 3),
        peg: Number(parsed.materials?.peg ?? 3),
        nail: Number(parsed.materials?.nail ?? 2),
        stone: Number(parsed.materials?.stone ?? 1),
        hammer: Number(parsed.materials?.hammer ?? 0),
      },
      unlockedSize,
      houseLevel,
      playerPos: {
        row: Math.max(0, Math.min(15, Number(parsed.playerPos?.row ?? 7))),
        col: Math.max(0, Math.min(15, Number(parsed.playerPos?.col ?? 5))),
      },
      mapEntities,
      plots: syncPlotsFromEntities(mapEntities),
      totalHarvestedCount: Number(parsed.totalHarvestedCount ?? 0),
      totalEarnedCoins: Number(parsed.totalEarnedCoins ?? 0),
      character: parsed.character ?? INITIAL_CHARACTER,
      fatherBreeder: parsed.fatherBreeder ?? null,
      motherBreeder: parsed.motherBreeder ?? null,
      offspring: Array.isArray(parsed.offspring)
        ? parsed.offspring.map((pet) => {
            const lvl = Math.max(1, Math.min(PET_MAX_LEVEL, Number(pet.level ?? 1)));
            const intervalSec = PET_PRODUCTION_SECONDS_BY_LEVEL[lvl] ?? 20;
            const species = ANIMAL_SPECIES[pet.species] ? pet.species : 'pig';
            return {
              ...pet,
              species,
              rarity: normalizeRarity(pet.rarity),
              passiveSkill: pet.passiveSkill ?? ANIMAL_SPECIES[species].defaultPassive,
              level: lvl,
              origin: pet.origin === 'bought' ? ('bought' as const) : ('bred' as const),
              productReadyAt:
                typeof pet.productReadyAt === 'number'
                  ? pet.productReadyAt
                  : Date.now() + intervalSec * 1000,
            };
          })
        : [],
      selectedPartyIds: Array.isArray(parsed.selectedPartyIds) ? parsed.selectedPartyIds : [],
      breedSuccessCount: Number(parsed.breedSuccessCount ?? 0),
      breedFailCount: Number(parsed.breedFailCount ?? 0),
      bossClears: parsed.bossClears ?? {},
    };
  } catch {
    return INITIAL_GAME_STATE;
  }
}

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

export default function App() {
  const [game, setGame] = useState<GameState>(loadSavedState);
  const [screen, setScreen] = useState<MainScreen>(() =>
    loadSavedState().fatherBreeder ? 'FARM' : 'CHARACTER'
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [activeTool, setActiveTool] = useState<ActiveTool>('SMART');
  const [buildKind, setBuildKind] = useState<BuildItemKind | null>(null);
  const [shopTab, setShopTab] = useState<ShopTab>('BUY');
  const [quickPickerEntityId, setQuickPickerEntityId] = useState<string | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [statusMessage, setStatusMessage] = useState<string>(
    'เลือกเมล็ดพันธุ์ปลูกผัก ขยายพื้นที่ 16×16 หรือคอยขายสินค้าให้ลูกค้า NPC หน้าบ้าน'
  );
  const [lastBreedOutcome, setLastBreedOutcome] = useState<BreedOutcome | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [showHouseModal, setShowHouseModal] = useState<boolean>(false);
  const [showPetModal, setShowPetModal] = useState<boolean>(false);
  const [selectedPetId, setSelectedPetId] = useState<string | null>(null);
  const [npcCustomer, setNpcCustomer] = useState<NpcCustomerOrder | null>(null);
  const [nextNpcAtMs, setNextNpcAtMs] = useState<number>(() => Date.now() + 6000);
  const [lastNpcRewardNote, setLastNpcRewardNote] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Supabase Auth & Cloud Sync State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [pendingAuthEmail, setPendingAuthEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [accountRole, setAccountRole] = useState<AccountRole>('user');
  const [cloudReady, setCloudReady] = useState<boolean>(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);

  const popupCounterRef = useRef(0);
  const skipNextCloudSaveRef = useRef(false);
  const lastHydratedUidRef = useRef<string | null>(null);
  const latestGameRef = useRef(game);
  latestGameRef.current = game;

  // Listen to Supabase Auth session and hydrate cloud farm save on login
  const hydrateCloudForUser = useCallback(async (user: User | null) => {
    setCloudError(null);
    if (!user) {
      lastHydratedUidRef.current = null;
      setCloudReady(false);
      setAccountRole('user');
      return;
    }

    try {
      const { role, farmState } = await syncUserAndLoadFarm(user, latestGameRef.current);
      skipNextCloudSaveRef.current = true;
      setAccountRole(role);
      setGame(farmState);
      setCloudReady(true);
      setPendingAuthEmail(null);
      setStatusMessage(
        `เชื่อมต่อบัญชี ${user.email ?? ''} แล้ว · โหลดและบันทึกข้อมูลลง Supabase อัตโนมัติ`
      );
    } catch (err) {
      setCloudReady(false);
      setCloudError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลจาก Supabase ได้');
    }
  }, []);

  useEffect(() => {
    let active = true;

    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const user = data.session?.user ?? null;
      setAuthUser(user);
      setAuthReady(true);
      if (user && lastHydratedUidRef.current !== user.id) {
        lastHydratedUidRef.current = user.id;
        void hydrateCloudForUser(user);
      }
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      const user = session?.user ?? null;
      setAuthUser(user);
      setAuthReady(true);
      if (event === 'SIGNED_OUT' || !user) {
        lastHydratedUidRef.current = null;
        void hydrateCloudForUser(null);
        return;
      }
      if (lastHydratedUidRef.current !== user.id) {
        lastHydratedUidRef.current = user.id;
        void hydrateCloudForUser(user);
      }
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [hydrateCloudForUser]);

  // Persist locally as offline fallback
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(game));
    } catch {
      // Ignore storage quota errors
    }
  }, [game]);

  // Auto-save coins (gold), inventory, and plots to Supabase whenever player plants, waters, harvests, or buys/sells
  useEffect(() => {
    if (!authReady || !cloudReady || !authUser) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const timer = window.setTimeout(() => {
      void saveFarmStateToCloud(
        authUser.id,
        accountRole,
        game,
        authUser.email ?? undefined
      )
        .then(() => setCloudError(null))
        .catch((err) => {
          setCloudError(err instanceof Error ? err.message : 'บันทึกข้อมูลลง Supabase ไม่สำเร็จ');
        });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [game, authReady, cloudReady, authUser, accountRole]);

  // Precision timer tick whenever any plot is GROWING, fruit tree is ripening, or pen pets are producing
  useEffect(() => {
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
  }, [game.mapEntities, game.offspring]);

  // AI NPC Customer 20-second arrival & waiting countdown loop while on Farm
  useEffect(() => {
    if (screen !== 'FARM') return;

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
  }, [screen, npcCustomer, nextNpcAtMs]);

  useEffect(() => {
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
  }, []);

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
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user ?? null;
    if (user) {
      lastHydratedUidRef.current = user.id;
      setAuthUser(user);
      setPendingAuthEmail(null);
      setShowAuthModal(false);
      await hydrateCloudForUser(user);
    }
  };

  const handleSignOut = async () => {
    if (authUser && cloudReady) {
      try {
        await saveFarmStateToCloud(
          authUser.id,
          accountRole,
          latestGameRef.current,
          authUser.email ?? undefined
        );
      } catch {
        // Proceed with sign-out even if final flush fails
      }
    }
    await supabase.auth.signOut();
    lastHydratedUidRef.current = null;
    setAuthUser(null);
    setPendingAuthEmail(null);
    setCloudReady(false);
    setAccountRole('user');
    setShowAdminModal(false);
    setStatusMessage('ออกจากระบบแล้ว · เข้าสู่ระบบเพื่อซิงค์ข้อมูลกับ Supabase');
  };

  // --- Map Movement, Expansion & Construction Handlers ---
  const handleWalkToTile = useCallback((row: number, col: number) => {
    setGame((prev) => {
      if (!isTileUnlocked(row, col, prev.unlockedSize)) return prev;
      const blocked = prev.mapEntities.some(
        (ent) =>
          row >= ent.row &&
          row < ent.row + ent.size &&
          col >= ent.col &&
          col < ent.col + ent.size
      );
      if (blocked) return prev;
      return { ...prev, playerPos: { row, col } };
    });
  }, []);

  const handleExpandLand = useCallback(() => {
    setGame((prev) => {
      if (prev.unlockedSize >= MAP_GRID_SIZE) {
        farmSound.playSoftWarn();
        setStatusMessage('พื้นที่ฟาร์มขยายครบ 16×16 ช่องแล้ว!');
        return prev;
      }
      if (
        prev.materials.plank < EXPAND_COST_PLANK ||
        prev.materials.peg < EXPAND_COST_PEG
      ) {
        farmSound.playSoftWarn();
        setStatusMessage(
          `ต้องใช้ไม้กระดาน ${EXPAND_COST_PLANK} ชิ้น และหมุดปักเขต ${EXPAND_COST_PEG} ชิ้น (ซื้อได้ที่แท็บ NPC วัสดุ)`
        );
        setShopTab('NPC');
        return prev;
      }

      const nextSize = prev.unlockedSize + 1;
      farmSound.playBuy();
      setStatusMessage(
        `ขยายพื้นที่เป็น ${nextSize}×${nextSize} ช่องเรียบร้อย!`
      );
      return {
        ...prev,
        unlockedSize: nextSize,
        materials: {
          ...prev.materials,
          plank: prev.materials.plank - EXPAND_COST_PLANK,
          peg: prev.materials.peg - EXPAND_COST_PEG,
        },
      };
    });
  }, []);

  const handlePlaceBuilding = useCallback(
    (row: number, col: number, kind: BuildItemKind) => {
      const def = BUILDINGS[kind];
      const now = Date.now();
      setNowMs(now);

      setGame((prev) => {
        if (kind === 'house' && prev.mapEntities.some((e) => e.kind === 'house')) {
          farmSound.playSoftWarn();
          setStatusMessage('มีบ้านฟาร์มครบ 1 หลังแล้ว · คลิกที่บ้านบนแผนที่เพื่ออัปเกรดเลเวล');
          return prev;
        }

        const currentPens = prev.mapEntities.filter((e) => e.kind === 'pen').length;
        const maxPens = HOUSE_MAX_PENS[prev.houseLevel] ?? 1;
        if (kind === 'pen' && currentPens >= maxPens) {
          farmSound.playSoftWarn();
          setStatusMessage(
            `บ้าน Lv.${prev.houseLevel} สร้างคอกสัตว์ได้สูงสุด ${maxPens} คอก · อัปเกรดบ้านเพื่อเพิ่มจำนวนคอก`
          );
          return prev;
        }

        // Check footprint bounds & collision
        for (let r = row; r < row + def.size; r++) {
          for (let c = col; c < col + def.size; c++) {
            if (!isTileUnlocked(r, c, prev.unlockedSize)) {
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
                treeReadyAt: now + FRUIT_TREE_INTERVAL_SEC * 1000,
              }
            : {}),
        };

        const nextEntities = [...prev.mapEntities, newEntity];
        // Move player if standing on newly built footprint
        let nextPlayerPos = prev.playerPos;
        if (
          prev.playerPos.row >= row &&
          prev.playerPos.row < row + def.size &&
          prev.playerPos.col >= col &&
          prev.playerPos.col < col + def.size
        ) {
          nextPlayerPos = {
            row: Math.max(0, row - 1),
            col,
          };
        }

        const nextOffspring =
          kind === 'pen' && currentPens === 0
            ? prev.offspring.map((pet) => {
                if (pet.productReadyAt != null) return pet;
                const lvl = Math.max(1, Math.min(PET_MAX_LEVEL, pet.level ?? 1));
                const sec = PET_PRODUCTION_SECONDS_BY_LEVEL[lvl] ?? 20;
                return { ...pet, productReadyAt: now + sec * 1000 };
              })
            : prev.offspring;

        farmSound.playBuy();
        pushPopup(newId, `สร้าง${def.nameTh}!`, 'plant');
        setStatusMessage(
          kind === 'tree'
            ? `ปลูกต้นไม้ผลเรียบร้อย! ออกผลให้เก็บทุก ${FRUIT_TREE_INTERVAL_SEC} วินาที`
            : kind === 'pen'
            ? 'สร้างคอกสัตว์เลี้ยงเรียบร้อย! สัตว์เลี้ยงจะวิ่งเล่นในคอกและผลิตไอเทมให้เก็บขาย'
            : `สร้าง${def.nameTh}บนแผนที่เรียบร้อย!`
        );

        return {
          ...prev,
          coins: prev.coins - def.price,
          playerPos: nextPlayerPos,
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
        farmSound.playWater();
        setStatusMessage(
          `รดน้ำ${crop.nameTh}แล้ว · รอเติบโต ${crop.growthSeconds} วินาที`
        );
        pushPopup(entityId, 'รดน้ำแล้ว!', 'water');

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                plotStatus: 'GROWING' as const,
                wateredAt: now,
                readyAt: now + crop.growthSeconds * 1000,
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

        farmSound.playHarvest();
        pushPopup(entityId, '+1 ผลไม้สด', 'harvest');
        setStatusMessage(
          `เก็บผลไม้สด +1 (ขายได้ ${FRUIT_SELL_PRICE} บาท) · ต้นไม้กำลังออกผลรอบใหม่ใน ${FRUIT_TREE_INTERVAL_SEC} วินาที`
        );

        const nextEntities = prev.mapEntities.map((e) =>
          e.id === entityId
            ? {
                ...e,
                treeReadyAt: now + FRUIT_TREE_INTERVAL_SEC * 1000,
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

      if (entity.kind !== 'plot') return;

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

  const handleWaterAll = () => {
    const now = Date.now();
    setNowMs(now);
    const waiting = game.mapEntities.filter(
      (e) => e.kind === 'plot' && e.plotStatus === 'NEEDS_WATER'
    );
    if (waiting.length === 0) return;

    farmSound.playWater();
    waiting.forEach((e) => pushPopup(e.id, 'รดน้ำแล้ว!', 'water'));

    setGame((prev) => {
      const nextEntities = prev.mapEntities.map((e) => {
        if (e.kind !== 'plot' || e.plotStatus !== 'NEEDS_WATER' || !e.cropId) return e;
        const crop = CROPS[e.cropId];
        return {
          ...e,
          plotStatus: 'GROWING' as const,
          wateredAt: now,
          readyAt: now + crop.growthSeconds * 1000,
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
    const hasPen = game.mapEntities.some((e) => e.kind === 'pen');
    const ripePlots = game.mapEntities.filter(
      (e) =>
        e.kind === 'plot' &&
        (e.plotStatus === 'READY' ||
          (e.plotStatus === 'GROWING' &&
            e.readyAt !== null &&
            e.readyAt !== undefined &&
            now >= e.readyAt))
    );
    const ripeTrees = game.mapEntities.filter(
      (e) =>
        e.kind === 'tree' &&
        e.treeReadyAt !== null &&
        e.treeReadyAt !== undefined &&
        now >= e.treeReadyAt
    );
    const ripePets = hasPen
      ? game.offspring.filter(
          (p) => p.productReadyAt !== null && p.productReadyAt !== undefined && now >= p.productReadyAt
        )
      : [];

    const totalCount = ripePlots.length + ripeTrees.length + ripePets.length;
    if (totalCount === 0) return;

    farmSound.playHarvest();
    setGame((prev) => {
      const nextHarvested = { ...prev.harvested };
      const nextAnimalProducts = { ...prev.animalProducts };
      let harvestedPlots = 0;
      let harvestedFruits = 0;
      let harvestedPetItems = 0;

      const nextEntities = prev.mapEntities.map((e) => {
        if (e.kind === 'plot') {
          const isDone =
            e.plotStatus === 'READY' ||
            (e.plotStatus === 'GROWING' &&
              e.readyAt !== null &&
              e.readyAt !== undefined &&
              now >= e.readyAt);
          if (!isDone || !e.cropId) return e;
          nextHarvested[e.cropId] += 1;
          harvestedPlots += 1;
          pushPopup(e.id, `+1 ${CROPS[e.cropId].nameTh}`, 'harvest');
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
          harvestedFruits += 1;
          pushPopup(e.id, '+1 ผลไม้สด', 'harvest');
          return {
            ...e,
            treeReadyAt: now + FRUIT_TREE_INTERVAL_SEC * 1000,
          };
        }

        return e;
      });

      const prevHasPen = prev.mapEntities.some((e) => e.kind === 'pen');
      const nextOffspring = prevHasPen
        ? prev.offspring.map((pet) => {
            if (pet.productReadyAt == null || now < pet.productReadyAt) return pet;
            const prodId = ANIMAL_SPECIES[pet.species].productId;
            const prod = ANIMAL_PRODUCTS[prodId];
            const lvl = Math.max(1, Math.min(PET_MAX_LEVEL, pet.level ?? 1));
            const intervalSec = PET_PRODUCTION_SECONDS_BY_LEVEL[lvl] ?? 20;
            nextAnimalProducts[prodId] = (nextAnimalProducts[prodId] ?? 0) + 1;
            harvestedPetItems += 1;
            pushPopup(pet.id, `+1 ${prod.nameTh}`, 'harvest');
            return {
              ...pet,
              productReadyAt: now + intervalSec * 1000,
            };
          })
        : prev.offspring;

      return {
        ...prev,
        harvested: nextHarvested,
        fruitCount: prev.fruitCount + harvestedFruits,
        animalProducts: nextAnimalProducts,
        totalHarvestedCount:
          prev.totalHarvestedCount + harvestedPlots + harvestedFruits + harvestedPetItems,
        mapEntities: nextEntities,
        plots: syncPlotsFromEntities(nextEntities),
        offspring: nextOffspring,
      };
    });
    setStatusMessage(
      `เก็บเกี่ยวผลผลิตทั้งหมด ${totalCount} จุดแล้ว · นำไปขายรับเหรียญได้เลย`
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

  const handleSellCrop = (cropId: CropId, qty: number) => {
    const owned = game.harvested[cropId];
    const sellQty = Math.min(owned, qty);
    if (sellQty <= 0) return;

    const crop = CROPS[cropId];
    const earned = sellQty * crop.sellPrice;
    farmSound.playCoin();

    setGame((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      totalEarnedCoins: prev.totalEarnedCoins + earned,
      harvested: {
        ...prev.harvested,
        [cropId]: prev.harvested[cropId] - sellQty,
      },
    }));
    setStatusMessage(`ขาย${crop.nameTh} ×${sellQty} ได้รับ +${earned} เหรียญ!`);
  };

  const handleSellFruit = (qty: number) => {
    const sellQty = Math.min(game.fruitCount, qty);
    if (sellQty <= 0) return;

    const earned = sellQty * FRUIT_SELL_PRICE;
    farmSound.playCoin();

    setGame((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      totalEarnedCoins: prev.totalEarnedCoins + earned,
      fruitCount: prev.fruitCount - sellQty,
    }));
    setStatusMessage(`ขายผลไม้สด ×${sellQty} ได้รับ +${earned} เหรียญ!`);
  };

  const handleSellAnimalProduct = (prodId: AnimalProductId, qty: number) => {
    const owned = game.animalProducts[prodId] ?? 0;
    const sellQty = Math.min(owned, qty);
    if (sellQty <= 0) return;

    const prod = ANIMAL_PRODUCTS[prodId];
    const earned = sellQty * prod.sellPrice;
    farmSound.playCoin();

    setGame((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      totalEarnedCoins: prev.totalEarnedCoins + earned,
      animalProducts: {
        ...prev.animalProducts,
        [prodId]: prev.animalProducts[prodId] - sellQty,
      },
    }));
    setStatusMessage(`ขาย${prod.nameTh} ×${sellQty} ได้รับ +${earned} เหรียญ!`);
  };

  const handleSellAll = () => {
    const cropEarned = CROP_ORDER.reduce(
      (sum, id) => sum + game.harvested[id] * CROPS[id].sellPrice,
      0
    );
    const fruitEarned = game.fruitCount * FRUIT_SELL_PRICE;
    const animalEarned = ANIMAL_PRODUCT_ORDER.reduce(
      (sum, id) => sum + game.animalProducts[id] * ANIMAL_PRODUCTS[id].sellPrice,
      0
    );
    const totalEarned = cropEarned + fruitEarned + animalEarned;
    if (totalEarned <= 0) return;

    farmSound.playCoin();
    setGame((prev) => ({
      ...prev,
      coins: prev.coins + totalEarned,
      totalEarnedCoins: prev.totalEarnedCoins + totalEarned,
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
      },
    }));
    setStatusMessage(`ขายผลผลิตทั้งหมดเรียบร้อย ได้รับ +${totalEarned} เหรียญ!`);
  };

  // --- Pet Management, Purchase, Upgrade & Production Handlers ---
  const handleOpenPetManager = useCallback((petId?: string) => {
    if (petId) {
      setSelectedPetId(petId);
    }
    setShowPetModal(true);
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

      setGame((prev) => {
        const target = prev.offspring.find((p) => p.id === petId);
        if (!target) return prev;
        const currentLvl = Math.max(1, Math.min(PET_MAX_LEVEL, target.level ?? 1));
        if (currentLvl >= PET_MAX_LEVEL) {
          farmSound.playSoftWarn();
          return prev;
        }

        const cfg = PET_UPGRADE_COSTS[currentLvl + 1];
        if (!cfg) return prev;

        const hasCoins = prev.coins >= cfg.coinCost;
        const hasCrops = CROP_ORDER.every(
          (cid) => prev.harvested[cid] >= (cfg.cropsCost[cid] ?? 0)
        );
        const hasFruits = prev.fruitCount >= cfg.fruitCost;

        if (!hasCoins || !hasCrops || !hasFruits) {
          farmSound.playSoftWarn();
          setStatusMessage('เหรียญหรือผลผลิตฟาร์มยังไม่พอสำหรับอัปเกรดสัตว์เลี้ยง');
          return prev;
        }

        const nextHarvested = { ...prev.harvested };
        CROP_ORDER.forEach((cid) => {
          const req = cfg.cropsCost[cid] ?? 0;
          if (req > 0) nextHarvested[cid] = Math.max(0, nextHarvested[cid] - req);
        });

        const nextProdIntervalMs =
          (PET_PRODUCTION_SECONDS_BY_LEVEL[cfg.targetLevel] ?? 6) * 1000;

        const nextOffspring = prev.offspring.map((p) => {
          if (p.id !== petId) return p;
          const nextMaxHp = p.maxHp + cfg.hpGain;
          const nextReadyAt =
            p.productReadyAt != null && p.productReadyAt > now
              ? Math.min(p.productReadyAt, now + nextProdIntervalMs)
              : p.productReadyAt ?? now + nextProdIntervalMs;

          return {
            ...p,
            level: cfg.targetLevel,
            maxHp: nextMaxHp,
            hp: nextMaxHp,
            atk: p.atk + cfg.atkGain,
            def: p.def + cfg.defGain,
            productReadyAt: nextReadyAt,
          };
        });

        farmSound.playBreedSuccess();
        pushPopup(petId, `Lv.${cfg.targetLevel}!`, 'harvest');
        setStatusMessage(
          `อัปเกรด ${target.name} เป็น Lv.${cfg.targetLevel} แล้ว! HP +${cfg.hpGain} · ATK +${cfg.atkGain} และผลิตไอเทมเร็วขึ้น`
        );

        return {
          ...prev,
          coins: prev.coins - cfg.coinCost,
          harvested: nextHarvested,
          fruitCount: prev.fruitCount - cfg.fruitCost,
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

        const sp = ANIMAL_SPECIES[target.species];
        const prod = ANIMAL_PRODUCTS[sp.productId];
        const lvl = Math.max(1, Math.min(PET_MAX_LEVEL, target.level ?? 1));
        const intervalSec = PET_PRODUCTION_SECONDS_BY_LEVEL[lvl] ?? 20;

        farmSound.playHarvest();
        pushPopup(petId, `+1 ${prod.nameTh}`, 'harvest');
        setStatusMessage(
          `เก็บ ${prod.nameTh} +1 จาก ${target.name} (ขายได้ ${prod.sellPrice} บาท)`
        );

        return {
          ...prev,
          animalProducts: {
            ...prev.animalProducts,
            [prod.id]: (prev.animalProducts[prod.id] ?? 0) + 1,
          },
          totalHarvestedCount: prev.totalHarvestedCount + 1,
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

    const bonusMat = pickRandomBonusMaterial();
    const bonusMatName = MATERIALS[bonusMat].nameTh;
    const now = Date.now();

    farmSound.playCoin();
    window.setTimeout(() => farmSound.playBreedSuccess(), 140);

    pushPopup('npc-customer', `+${npcCustomer.totalPrice} บาท`, 'coin');
    window.setTimeout(() => {
      pushPopup('npc-customer', `+1 ${bonusMatName}!`, 'harvest');
    }, 180);

    setGame((prev) => {
      const nextHarvested = { ...prev.harvested };
      let nextFruitCount = prev.fruitCount;
      const nextAnimalProducts = { ...prev.animalProducts };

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

      return {
        ...prev,
        coins: prev.coins + npcCustomer.totalPrice,
        totalEarnedCoins: prev.totalEarnedCoins + npcCustomer.totalPrice,
        harvested: nextHarvested,
        fruitCount: nextFruitCount,
        animalProducts: nextAnimalProducts,
        materials: {
          ...prev.materials,
          [bonusMat]: (prev.materials[bonusMat] ?? 0) + 1,
        },
      };
    });

    const rewardSummary = `ขาย ${itemLabel} ×${npcCustomer.quantity} ให้ ${npcCustomer.persona.nameTh} ได้ +${npcCustomer.totalPrice} บาท และสุ่มรับ +1 ${bonusMatName}!`;
    setLastNpcRewardNote(`+1 ${bonusMatName} จาก ${npcCustomer.persona.nameTh}`);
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
    const nextLvl = game.houseLevel === 1 ? 2 : game.houseLevel === 2 ? 3 : null;
    if (!nextLvl) return;
    const cfg = HOUSE_UPGRADES[nextLvl];

    if (game.coins < cfg.coinCost) {
      farmSound.playSoftWarn();
      return;
    }

    const hasAllMats = MATERIAL_ORDER.every(
      (id) => game.materials[id] >= (cfg.materialsCost[id] ?? 0)
    );
    if (!hasAllMats) {
      farmSound.playSoftWarn();
      return;
    }

    farmSound.playBreedSuccess();
    setGame((prev) => {
      const nextMats = { ...prev.materials };
      MATERIAL_ORDER.forEach((id) => {
        const req = cfg.materialsCost[id] ?? 0;
        if (req > 0) nextMats[id] = Math.max(0, nextMats[id] - req);
      });
      return {
        ...prev,
        coins: prev.coins - cfg.coinCost,
        materials: nextMats,
        houseLevel: nextLvl,
      };
    });
    setStatusMessage(
      `อัปเกรดบ้านเป็น Lv.${nextLvl} แล้ว! สร้างคอกสัตว์เลี้ยงได้สูงสุด ${cfg.maxPensUnlocked} คอก`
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

  // --- Character Handler ---
  const handleCharacterChange = (next: CharacterConfig) => {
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
      ? Math.max(200, Math.min(500, Math.round(220 + Math.random() * 240 + avgHp * 0.25)))
      : Math.max(50, Math.min(150, Math.round(avgHp + (Math.random() * 26 - 10))));
    const atk = isRare
      ? Math.max(60, Math.min(150, Math.round(65 + Math.random() * 60 + avgAtk * 0.6)))
      : Math.max(10, Math.min(50, Math.round(avgAtk + (Math.random() * 14 - 4))));
    const def = isRare
      ? Math.round(avgDef * 1.8 + 6 + Math.random() * 6)
      : Math.round(avgDef + (Math.random() * 4 - 1));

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
      1000,
      Math.min(3000, Math.round(sDef.baseHp + (Math.random() * 800 - 350)))
    );
    const atk = Math.max(
      300,
      Math.min(800, Math.round(sDef.baseAtk + (Math.random() * 240 - 100)))
    );
    const def = Math.round(sDef.baseDef + Math.random() * 14);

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
      8000,
      Math.min(20000, Math.round(sDef.baseHp + (Math.random() * 5000 - 2000)))
    );
    const atk = Math.max(
      1500,
      Math.min(5000, Math.round(sDef.baseAtk + (Math.random() * 1600 - 700)))
    );
    const def = Math.round(sDef.baseDef + Math.random() * 35);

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

      return {
        ...prev,
        coins: prev.coins + boss.rewardCoins,
        potions: prev.potions + boss.rewardPotions,
        dragonPotions: prev.dragonPotions + drops.dragonPotions,
        sacredPotions: prev.sacredPotions + drops.sacredPotions,
        materials: nextMaterials,
        totalEarnedCoins: prev.totalEarnedCoins + boss.rewardCoins,
        offspring: prev.offspring.map((child) =>
          participantIds.includes(child.id)
            ? { ...child, wins: child.wins + 1 }
            : child
        ),
        bossClears: {
          ...prev.bossClears,
          [boss.id]: (prev.bossClears[boss.id] ?? 0) + 1,
        },
      };
    });
  };

  const handleResetGame = () => {
    const fresh: GameState = {
      ...INITIAL_GAME_STATE,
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
    setShowPetModal(false);
    setSelectedPetId(null);
    setNpcCustomer(null);
    setNextNpcAtMs(Date.now() + 6000);
    setLastNpcRewardNote(null);
    setLastBreedOutcome(null);
    setShowResetConfirm(false);
    setScreen('CHARACTER');
    setStatusMessage('เริ่มฟาร์มใหม่เรียบร้อย แต่งตัวตัวละครและเลือกพ่อแม่พันธุ์ได้เลย!');
  };

  const navItems: { id: MainScreen; label: string }[] = [
    { id: 'CHARACTER', label: 'ตัวละคร' },
    { id: 'FARM', label: 'ฟาร์มผัก' },
    { id: 'RANCH', label: 'เลี้ยงสัตว์' },
    { id: 'DUNGEON', label: 'ดันเจียน' },
  ];

  return (
    <div className="min-h-screen bg-[#F4F8EC] text-[#2B241D]">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b border-[#DFCBB0] bg-[#FFFDF7]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 sm:gap-6 px-4 sm:px-6 py-3">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#3B2818] whitespace-nowrap shrink-0">
            ฟาร์มตามใจฉัน
          </span>

          {/* Zone 2: 4 Clean Single-Line Navigation Links */}
          <nav
            aria-label="เมนูหลัก"
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
          >
            {navItems.map((item) => {
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setScreen(item.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#5C3D24] text-white'
                      : 'text-[#5C4028] hover:bg-[#FAF4EA] hover:text-[#3B2818]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Account Role + Resources + Utility Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#5C4028]">
              <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums" title="เหรียญทอง">
                <Coins className="h-4 w-4 text-amber-500" />
                <strong className="font-display text-[#3B2818]">
                  {game.coins.toLocaleString('th-TH')}
                </strong>
              </span>

              <span className="text-[#C9B397]" aria-hidden="true">
                ·
              </span>

              <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums" title="น้ำยาผสมพันธุ์ปกติ">
                <FlaskConical className="h-4 w-4 text-purple-600" />
                <strong className="font-display text-[#3B2818]">{game.potions}</strong>
              </span>

              <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums" title="น้ำยามังกร (Legendary)">
                <Flame className="h-4 w-4 text-amber-600" />
                <strong className="font-display text-[#3B2818]">{game.dragonPotions}</strong>
              </span>

              <span className="inline-flex items-center gap-1 whitespace-nowrap tabular-nums" title="น้ำยาศักดิ์สิทธิ์ (God)">
                <Crown className="h-4 w-4 text-rose-600" />
                <strong className="font-display text-[#3B2818]">{game.sacredPotions}</strong>
              </span>
            </div>

            {authUser ? (
              <div className="flex items-center gap-2">
                <span className="hidden md:inline text-xs font-medium text-[#6F553C] whitespace-nowrap">
                  {authUser.email} · <strong className="text-[#3B2818]">ID: {accountRole}</strong>
                </span>

                {accountRole === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setShowAdminModal(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>จัดการผู้เล่น</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="ออกจากระบบ"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-3 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>{pendingAuthEmail ? 'ยืนยันอีเมล' : 'เข้าสู่ระบบ / สมัคร'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              aria-label="วิธีเล่น"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? 'เปิดเสียงเอฟเฟกต์' : 'ปิดเสียงเอฟเฟกต์'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] text-[#5C4028] hover:bg-[#EFE3D2] cursor-pointer"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowResetConfirm(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#DFCBB0] bg-[#FAF4EA] px-2.5 py-1.5 text-xs font-semibold text-[#5C4028] hover:bg-[#EFE3D2] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">เริ่มใหม่</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-[1280px] px-4 sm:px-6 py-5 sm:py-7">
        {/* Account Sync Banner if guest or error */}
        {cloudError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-900">
            <span>เกิดข้อผิดพลาดในการซิงค์ข้อมูล: {cloudError}</span>
            {authUser && (
              <button
                type="button"
                onClick={() => void hydrateCloudForUser(authUser)}
                className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                ลองซิงค์ใหม่
              </button>
            )}
          </div>
        )}

        {authReady && !authUser && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFCBB0] bg-[#FFFDF7] px-4 py-3 text-xs text-[#5C4028]">
            <span>
              {pendingAuthEmail
                ? `บัญชี ${pendingAuthEmail} รอยืนยันอีเมลเพื่อบันทึกข้อมูลลง Supabase อัตโนมัติ`
                : 'เข้าสู่ระบบหรือสมัครสมาชิกด้วยอีเมลเพื่อบันทึกเหรียญ เมล็ดพันธุ์ และสถานะแปลงผักลง Supabase อัตโนมัติ'}
            </span>
            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="min-h-[34px] rounded-lg bg-amber-500 px-3 py-1 font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
            >
              {pendingAuthEmail ? 'ยืนยันอีเมลเลย' : 'เข้าสู่ระบบ / สมัครสมาชิก'}
            </button>
          </div>
        )}

        {screen === 'CHARACTER' && (
          <CharacterStudio
            character={game.character}
            hasBreeders={Boolean(game.fatherBreeder && game.motherBreeder)}
            onChange={handleCharacterChange}
            onGoToFarm={() => setScreen('FARM')}
            onGoToRanch={() => setScreen('RANCH')}
          />
        )}

        {screen === 'FARM' && (
          <>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-xs sm:text-sm font-medium text-[#4D6437]">{statusMessage}</p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_385px] items-start">
              <GridFarmMap
                character={game.character}
                unlockedSize={game.unlockedSize}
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
                nextNpcAtMs={nextNpcAtMs}
                lastNpcRewardNote={lastNpcRewardNote}
                activeTool={activeTool}
                buildKind={buildKind}
                quickPickerEntityId={quickPickerEntityId}
                popups={popups}
                onSelectTool={(tool) => {
                  setActiveTool(tool);
                  setQuickPickerEntityId(null);
                }}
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
                onWaterAll={handleWaterAll}
                onHarvestAll={handleHarvestAll}
                onOpenHouseModal={() => setShowHouseModal(true)}
                onOpenPetManager={handleOpenPetManager}
                onCollectPetProduct={handleCollectPetProduct}
                onSellToNpc={handleSellToNpc}
                onDismissNpc={handleDismissNpc}
                onGoToRanch={() => setScreen('RANCH')}
              />

              <ShopMarketPanel
                activeTab={shopTab}
                coins={game.coins}
                potions={game.potions}
                dragonPotions={game.dragonPotions}
                sacredPotions={game.sacredPotions}
                seeds={game.seeds}
                harvested={game.harvested}
                fruitCount={game.fruitCount}
                animalProducts={game.animalProducts}
                materials={game.materials}
                canRescueSeed={canRescueSeed}
                onTabChange={setShopTab}
                onBuySeed={handleBuySeed}
                onBuyPotion={handleBuyPotion}
                onBuyDragonPotion={handleBuyDragonPotion}
                onBuySacredPotion={handleBuySacredPotion}
                onBuyMaterial={handleBuyMaterial}
                onSellCrop={handleSellCrop}
                onSellFruit={handleSellFruit}
                onSellAnimalProduct={handleSellAnimalProduct}
                onSellAll={handleSellAll}
                onClaimRescueSeed={handleClaimRescueSeed}
              />
            </div>
          </>
        )}

        {screen === 'RANCH' && (
          <RanchBreedingView
            coins={game.coins}
            potions={game.potions}
            dragonPotions={game.dragonPotions}
            sacredPotions={game.sacredPotions}
            fatherBreeder={game.fatherBreeder}
            motherBreeder={game.motherBreeder}
            offspring={game.offspring}
            selectedPartyIds={game.selectedPartyIds}
            breedSuccessCount={game.breedSuccessCount}
            breedFailCount={game.breedFailCount}
            lastOutcome={lastBreedOutcome}
            onSelectStarterBreeders={handleSelectStarterBreeders}
            onResetBreedersSelection={handleResetBreedersSelection}
            onCareBreeder={handleCareBreeder}
            onBreedWithPotion={handleBreedWithPotion}
            onBreedLegendary={handleBreedLegendary}
            onBreedGod={handleBreedGod}
            onBuyPotionQuick={() => handleBuyPotion(1, BREEDING_POTION_PRICE)}
            onBuyDragonPotionQuick={() => handleBuyDragonPotion(1)}
            onBuySacredPotionQuick={() => handleBuySacredPotion(1)}
            onTogglePartyMember={handleTogglePartyMember}
            onOpenPetManager={handleOpenPetManager}
            onGoToDungeon={() => setScreen('DUNGEON')}
          />
        )}

        {screen === 'DUNGEON' && (
          <DungeonArena
            character={game.character}
            offspring={game.offspring}
            selectedPartyIds={game.selectedPartyIds}
            bossClears={game.bossClears}
            onTogglePartyMember={handleTogglePartyMember}
            onGoToRanch={() => setScreen('RANCH')}
            onBattleVictory={handleBattleVictory}
            onPlayHit={() => farmSound.playHit()}
            onPlayHeal={() => farmSound.playHeal()}
            onPlayVictory={() => farmSound.playBreedSuccess()}
            onPlayFail={() => farmSound.playBreedFail()}
          />
        )}
      </main>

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
          coins={game.coins}
          materials={game.materials}
          onUpgradeHouse={handleUpgradeHouse}
          onGoToNpcShop={() => {
            setScreen('FARM');
            setShopTab('NPC');
          }}
          onClose={() => setShowHouseModal(false)}
        />
      )}

      {/* Pet Management & Upgrade Modal */}
      {showPetModal && (
        <PetManagerModal
          pets={game.offspring}
          selectedPetId={selectedPetId}
          selectedPartyIds={game.selectedPartyIds}
          penCount={game.mapEntities.filter((e) => e.kind === 'pen').length}
          nowMs={nowMs}
          coins={game.coins}
          harvested={game.harvested}
          fruitCount={game.fruitCount}
          onSelectPet={setSelectedPetId}
          onUpgradePet={handleUpgradePet}
          onCollectProduct={handleCollectPetProduct}
          onBuyPet={handleBuyPet}
          onTogglePartyMember={handleTogglePartyMember}
          onGoToRanch={() => setScreen('RANCH')}
          onClose={() => setShowPetModal(false)}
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
                วิธีเล่นฟาร์มตามใจฉัน 16×16 & ดันเจียน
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
                <strong className="font-semibold text-[#3B2818]">1. ขยายพื้นที่ 16×16:</strong>{' '}
                เริ่มต้นเดินและสร้างได้ 8×8 ช่อง · กดปุ่มขยายพื้นที่ (ไม้กระดาน 3 + หมุดปักเขต 3) เพื่อปลดล็อกเพิ่มทีละแถว
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">2. โหมดก่อสร้าง & ต้นไม้ผล:</strong>{' '}
                สร้างแปลงผัก ต้นไม้ผล (ออกผลเก็บได้ทุก 15 วิโดยไม่ต้องปลูกใหม่) และคอกสัตว์ 2×2 ช่อง
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">3. อัปเกรดบ้านฟาร์ม:</strong>{' '}
                คลิกที่บ้านเพื่ออัปเกรด Lv.1 → Lv.2 → Lv.3 ด้วยเงินและไอเทมจาก NPC เพื่อปลดล็อกจำนวนคอกสัตว์สูงสุด
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">4. สัตว์เลี้ยงในคอก & อัปเกรด:</strong>{' '}
                สัตว์ที่ซื้อหรือผสมพันธุ์จะวิ่งเล่นในคอกและผลิตไอเทม (ไข่ นม ขนแกะ ฯลฯ) · คลิกตัวสัตว์เพื่ออัปเกรดเลเวล เพิ่ม ATK/HP ลุยดันเจียนและเร่งความเร็วผลิต!
              </li>
              <li>
                <strong className="font-semibold text-[#3B2818]">5. ลูกค้า NPC (AI) หน้าบ้าน:</strong>{' '}
                ทุกๆ 20 วินาทีจะมี NPC เดินมาหยุดที่แผงขายของพร้อมไอคอนสินค้าที่ต้องการ กดขายเพื่อรับเงินและสุ่มไอเทมพิเศษ (ไม้กระดาน, ตะปู, หมุดปักเขต)!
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
    </div>
  );
}
