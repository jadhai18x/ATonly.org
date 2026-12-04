import { User } from '@supabase/supabase-js';
import {
  AnimalProductId,
  CHARACTER_AURA_ORDER,
  COSMIC_TITLE_ORDER,
  CharacterAuraId,
  CosmicTitleId,
  CropId,
  DIVINE_ASCENSION_PITY_MAX,
  DailyDungeonTrackerData,
  DungeonBattleHistoryRecord,
  EQUIPMENT_ITEMS,
  EquippedGearState,
  GameState,
  INITIAL_CHARACTER,
  INITIAL_GAME_STATE,
  INITIAL_MAP_ENTITIES,
  INITIAL_PLOTS,
  MAX_GEAR_ENHANCE_LEVEL,
  MapEntity,
  MaterialId,
  OffspringAnimal,
  OwnedGearItem,
  PlotData,
  TOWER_MAX_FLOORS,
  TowerProgressData,
  clampPetStatsToRebalance,
  getPetProductionSeconds,
  getWorldLayout,
  normalizeExpansionNumbers,
  normalizeRarity,
} from '../types/game';
import {
  getAllLocalPlayerSaves,
  getLocalPlayerSave,
  upsertLocalPlayerSave,
} from './localAuthStore';
import {
  PLAYER_SAVES_TABLE,
  isAdminAccountUser,
  isLocalPreviewMode,
  isNetworkOrFetchError,
  isSupabaseConfigured,
  sb,
  setLocalPreviewMode,
} from './supabase';

export type AccountRole = 'admin' | 'user';

export interface PlayerSaveGameDataPayload {
  email?: string;
  username?: string;
  coins?: number;
  potions?: number;
  dragonPotions?: number;
  sacredPotions?: number;
  godEssence?: number;
  chronoCrystals?: number;
  cosmicHearts?: number;
  enhanceStones?: number;
  advEnhanceStones?: number;
  towerPetBoxes?: number;
  unlockedTitles?: CosmicTitleId[];
  unlockedAuras?: CharacterAuraId[];
  equippedTitle?: CosmicTitleId | null;
  equippedAura?: CharacterAuraId | null;
  divineGachaPity?: number;
  divineGachaTotalPulls?: number;
  isAdminMode?: boolean;
  ascensionPity?: {
    godS?: number;
    godSS?: number;
    godSSS?: number;
  };
  fruitCount?: number;
  animalProducts?: Record<AnimalProductId, number>;
  unlockedSize?: number;
  farmSize?: number;
  expansionLevel?: number;
  houseLevel?: number;
  playerPos?: { row: number; col: number };
  materials?: Record<MaterialId, number>;
  seeds?: Record<CropId, number>;
  harvested?: Record<CropId, number>;
  mapEntities?: MapEntity[];
  plots?: PlotData[];
  character?: GameState['character'];
  fatherBreeder?: GameState['fatherBreeder'];
  motherBreeder?: GameState['motherBreeder'];
  offspring?: GameState['offspring'];
  selectedPartyIds?: string[];
  totalHarvestedCount?: number;
  totalEarnedCoins?: number;
  breedSuccessCount?: number;
  breedFailCount?: number;
  bossClears?: Record<string, number>;
  gearInventory?: OwnedGearItem[];
  equippedGear?: EquippedGearState;
  towerProgress?: TowerProgressData;
  dungeonDailyTracker?: DailyDungeonTrackerData;
  dungeonBattleHistory?: DungeonBattleHistoryRecord[];
}

export interface PlayerSaveRow {
  user_id: string;
  has_character: boolean;
  game_data: PlayerSaveGameDataPayload | null;
  updated_at?: string;
}

export interface AdminPlayerSummary {
  uid: string;
  email: string;
  role: AccountRole;
  hasCharacter: boolean;
  coins: number;
  potions: number;
  houseLevel: number;
  highestTowerFloor: number;
  seeds: Record<CropId, number>;
  plots: PlotData[];
}

function clampInt(value: unknown, min: number, max: number, fallback = 0): number {
  const parsed =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim() !== ''
      ? Number(value)
      : NaN;
  const n = Number.isFinite(parsed) ? Math.floor(parsed) : fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeCropCounts(
  raw?: Partial<Record<CropId, number>>,
  fallback: Record<CropId, number> = { carrot: 0, corn: 0, tomato: 0 }
): Record<CropId, number> {
  return {
    carrot: clampInt(raw?.carrot, 0, 1000000, fallback.carrot),
    corn: clampInt(raw?.corn, 0, 1000000, fallback.corn),
    tomato: clampInt(raw?.tomato, 0, 1000000, fallback.tomato),
  };
}

function sanitizeMaterials(raw?: Partial<Record<MaterialId, number>>): Record<MaterialId, number> {
  return {
    plank: clampInt(raw?.plank, 0, 1000000, 3),
    peg: clampInt(raw?.peg, 0, 1000000, 3),
    nail: clampInt(raw?.nail, 0, 1000000, 2),
    stone: clampInt(raw?.stone, 0, 1000000, 1),
    hammer: clampInt(raw?.hammer, 0, 1000000, 0),
  };
}

function sanitizeAnimalProducts(
  raw?: Partial<Record<AnimalProductId, number>>
): Record<AnimalProductId, number> {
  return {
    egg: clampInt(raw?.egg, 0, 1000000, 0),
    milk: clampInt(raw?.milk, 0, 1000000, 0),
    wool: clampInt(raw?.wool, 0, 1000000, 0),
    truffle: clampInt(raw?.truffle, 0, 1000000, 0),
    fluff: clampInt(raw?.fluff, 0, 1000000, 0),
    dragon_scale: clampInt(raw?.dragon_scale, 0, 1000000, 0),
    god_dust: clampInt(raw?.god_dust, 0, 1000000, 0),
  };
}

function sanitizeOffspringList(raw?: OffspringAnimal[]): OffspringAnimal[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  return raw.slice(0, 60).map((pet) => {
    const level = clampInt(pet.level, 1, 99, 1);
    const rarity = normalizeRarity(pet.rarity);
    const intervalSec = getPetProductionSeconds(level);
    const clampedStats = clampPetStatsToRebalance(rarity, {
      hp: pet.hp,
      maxHp: pet.maxHp,
      atk: pet.atk,
      def: pet.def,
      level,
    });
    return {
      ...pet,
      rarity,
      level,
      hp: clampedStats.hp,
      maxHp: clampedStats.maxHp,
      atk: clampedStats.atk,
      def: clampedStats.def,
      productReadyAt:
        typeof pet.productReadyAt === 'number'
          ? pet.productReadyAt
          : now + intervalSec * 1000,
      origin: pet.origin === 'bought' ? 'bought' : 'bred',
    };
  });
}

function sanitizeGearInventory(raw?: OwnedGearItem[]): OwnedGearItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: OwnedGearItem[] = [];
  for (const item of raw.slice(0, 120)) {
    if (!item || typeof item.defId !== 'string' || !EQUIPMENT_ITEMS[item.defId]) continue;
    const uid = String(item.uid || `gear-${item.defId}`);
    if (seen.has(uid)) continue;
    seen.add(uid);
    out.push({
      uid,
      defId: item.defId,
      quantity: clampInt(item.quantity, 1, 9999, 1),
      enhanceLevel: clampInt(item.enhanceLevel, 0, MAX_GEAR_ENHANCE_LEVEL, 0),
      obtainedAt: typeof item.obtainedAt === 'number' ? item.obtainedAt : Date.now(),
    });
  }
  return out;
}

function sanitizeEquippedGear(
  raw: EquippedGearState | undefined,
  gearInventory: OwnedGearItem[]
): EquippedGearState {
  const validUids = new Set(gearInventory.map((g) => g.uid));
  return {
    weaponUid:
      raw?.weaponUid && validUids.has(raw.weaponUid) ? raw.weaponUid : null,
    armorUid:
      raw?.armorUid && validUids.has(raw.armorUid) ? raw.armorUid : null,
  };
}

function sanitizeMapEntities(
  entities?: MapEntity[],
  fallbackPlots?: PlotData[]
): MapEntity[] {
  if (!Array.isArray(entities) || entities.length === 0) {
    if (Array.isArray(fallbackPlots) && fallbackPlots.length > 0) {
      let plotIdx = 0;
      return INITIAL_MAP_ENTITIES.map((e) => {
        if (e.kind !== 'plot') return { ...e };
        const savedPlot = fallbackPlots[plotIdx++];
        if (!savedPlot) return { ...e };
        return {
          ...e,
          plotStatus: savedPlot.status ?? 'EMPTY',
          cropId: savedPlot.cropId ?? null,
          wateredAt: typeof savedPlot.wateredAt === 'number' ? savedPlot.wateredAt : null,
          readyAt: typeof savedPlot.readyAt === 'number' ? savedPlot.readyAt : null,
          splashNonce: 0,
        };
      });
    }
    return INITIAL_MAP_ENTITIES.map((e) => ({ ...e }));
  }

  return entities.slice(0, 5000).map((e, idx) => ({
    id: String(e.id || `ent-${idx + 1}`),
    kind: e.kind ?? 'plot',
    row: clampInt(e.row, -1000, 1000, 0),
    col: clampInt(e.col, -1000, 1000, 0),
    size: e.size === 2 ? 2 : 1,
    plotStatus: e.plotStatus ?? 'EMPTY',
    cropId: e.cropId ?? null,
    wateredAt: typeof e.wateredAt === 'number' ? e.wateredAt : null,
    readyAt: typeof e.readyAt === 'number' ? e.readyAt : null,
    splashNonce: 0,
    treeReadyAt: typeof e.treeReadyAt === 'number' ? e.treeReadyAt : null,
  }));
}

function derivePlotsFromEntities(entities: MapEntity[]): PlotData[] {
  const plotEntities = entities.filter((e) => e.kind === 'plot');
  if (plotEntities.length === 0) return INITIAL_PLOTS.map((p) => ({ ...p }));
  return plotEntities.map((e, idx) => ({
    id: idx + 1,
    status: e.plotStatus ?? 'EMPTY',
    cropId: e.cropId ?? null,
    wateredAt: e.wateredAt ?? null,
    readyAt: e.readyAt ?? null,
    splashNonce: 0,
  }));
}

function sanitizeCharacter(raw?: GameState['character']): GameState['character'] {
  const name = (raw?.name ?? INITIAL_CHARACTER.name).slice(0, 30);
  const gender = raw?.gender === 'male' ? 'male' : 'female';
  return {
    name,
    gender,
    skinTone: (raw?.skinTone ?? INITIAL_CHARACTER.skinTone).slice(0, 20),
    hairStyle: raw?.hairStyle ?? INITIAL_CHARACTER.hairStyle,
    hairColor: (raw?.hairColor ?? INITIAL_CHARACTER.hairColor).slice(0, 20),
    outfitStyle: raw?.outfitStyle ?? INITIAL_CHARACTER.outfitStyle,
    outfitColor: (raw?.outfitColor ?? INITIAL_CHARACTER.outfitColor).slice(0, 20),
    hat: raw?.hat ?? INITIAL_CHARACTER.hat,
  };
}

function sanitizeTowerProgress(raw?: Partial<TowerProgressData>): TowerProgressData {
  const highestClearedFloor = clampInt(raw?.highestClearedFloor, 0, TOWER_MAX_FLOORS, 0);
  const maxAllowed = Math.min(TOWER_MAX_FLOORS, highestClearedFloor + 1);
  const selectedFloor = clampInt(raw?.selectedFloor, 1, maxAllowed, maxAllowed);
  return {
    highestClearedFloor,
    selectedFloor,
  };
}

function sanitizeDailyTracker(
  raw?: Partial<DailyDungeonTrackerData>
): DailyDungeonTrackerData | undefined {
  if (!raw || typeof raw.dateKey !== 'string' || !raw.remaining || typeof raw.remaining !== 'object') {
    return undefined;
  }
  const remaining: Record<string, number> = {};
  Object.entries(raw.remaining).forEach(([k, v]) => {
    remaining[k] = clampInt(v, 0, 5, 5);
  });
  return {
    dateKey: raw.dateKey.slice(0, 20),
    remaining,
  };
}

function sanitizeBattleHistory(
  raw?: DungeonBattleHistoryRecord[]
): DungeonBattleHistoryRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 20).map((r, idx) => ({
    id: String(r?.id || `hist-${idx}`),
    timestamp: typeof r?.timestamp === 'number' ? r.timestamp : Date.now(),
    modeLabel: String(r?.modeLabel || '').slice(0, 80),
    targetName: String(r?.targetName || '').slice(0, 80),
    outcome: r?.outcome === 'DEFEAT' ? 'DEFEAT' : 'VICTORY',
    ...(typeof r?.note === 'string' && r.note.trim() ? { note: r.note.slice(0, 120) } : {}),
  }));
}

export function buildGameDataPayload(
  state: GameState,
  email?: string,
  username?: string
): PlayerSaveGameDataPayload {
  const cleanEntities = sanitizeMapEntities(state.mapEntities);
  const { farmSize, expansionLevel } = normalizeExpansionNumbers(
    state.farmSize ?? state.unlockedSize,
    state.expansionLevel
  );
  const layout = getWorldLayout(farmSize);
  const cleanGear = sanitizeGearInventory(state.gearInventory);

  return {
    ...(email ? { email: email.slice(0, 254) } : {}),
    ...(username ? { username: username.slice(0, 60) } : {}),
    coins: clampInt(state.coins, 0, 999999999999, 160),
    potions: clampInt(state.potions, 0, 1000000, 2),
    dragonPotions: clampInt(state.dragonPotions, 0, 1000000, 0),
    sacredPotions: clampInt(state.sacredPotions, 0, 1000000, 0),
    godEssence: clampInt(state.godEssence, 0, 1000000, 0),
    chronoCrystals: clampInt(state.chronoCrystals, 0, 1000000, 0),
    cosmicHearts: clampInt(state.cosmicHearts, 0, 1000000, 0),
    enhanceStones: clampInt(state.enhanceStones, 0, 1000000, 0),
    advEnhanceStones: clampInt(state.advEnhanceStones, 0, 1000000, 0),
    towerPetBoxes: clampInt(state.towerPetBoxes, 0, 1000000, 0),
    unlockedTitles: Array.isArray(state.unlockedTitles)
      ? state.unlockedTitles.filter((t): t is CosmicTitleId => COSMIC_TITLE_ORDER.includes(t))
      : [],
    unlockedAuras: Array.isArray(state.unlockedAuras)
      ? state.unlockedAuras.filter((a): a is CharacterAuraId => CHARACTER_AURA_ORDER.includes(a))
      : [],
    equippedTitle:
      state.equippedTitle && COSMIC_TITLE_ORDER.includes(state.equippedTitle)
        ? state.equippedTitle
        : null,
    equippedAura:
      state.equippedAura && CHARACTER_AURA_ORDER.includes(state.equippedAura)
        ? state.equippedAura
        : null,
    divineGachaPity: clampInt(state.divineGachaPity, 0, DIVINE_ASCENSION_PITY_MAX, 0),
    divineGachaTotalPulls: clampInt(state.divineGachaTotalPulls, 0, 100000000, 0),
    isAdminMode: Boolean(state.isAdminMode),
    ascensionPity: {
      godS: clampInt(state.ascensionPity?.godS, 0, 15, 0),
      godSS: clampInt(state.ascensionPity?.godSS, 0, 15, 0),
      godSSS: clampInt(state.ascensionPity?.godSSS, 0, 15, 0),
    },
    fruitCount: clampInt(state.fruitCount, 0, 1000000, 0),
    animalProducts: sanitizeAnimalProducts(state.animalProducts),
    unlockedSize: farmSize,
    farmSize,
    expansionLevel,
    houseLevel: clampInt(state.houseLevel, 1, 999999, 1),
    playerPos: {
      row: clampInt(state.playerPos?.row, layout.worldMinRow, layout.worldMaxRow, 7),
      col: clampInt(state.playerPos?.col, layout.worldMinCol, layout.worldMaxCol, 5),
    },
    materials: sanitizeMaterials(state.materials),
    seeds: sanitizeCropCounts(state.seeds, INITIAL_GAME_STATE.seeds),
    harvested: sanitizeCropCounts(state.harvested),
    mapEntities: cleanEntities,
    plots: derivePlotsFromEntities(cleanEntities),
    character: sanitizeCharacter(state.character),
    fatherBreeder: state.fatherBreeder ?? null,
    motherBreeder: state.motherBreeder ?? null,
    offspring: sanitizeOffspringList(state.offspring),
    selectedPartyIds: (state.selectedPartyIds ?? []).slice(0, 3),
    totalHarvestedCount: clampInt(state.totalHarvestedCount, 0, 100000000, 0),
    totalEarnedCoins: clampInt(state.totalEarnedCoins, 0, 999999999999, 0),
    breedSuccessCount: clampInt(state.breedSuccessCount, 0, 1000000, 0),
    breedFailCount: clampInt(state.breedFailCount, 0, 1000000, 0),
    bossClears: state.bossClears ?? {},
    gearInventory: cleanGear,
    equippedGear: sanitizeEquippedGear(state.equippedGear, cleanGear),
    towerProgress: sanitizeTowerProgress(state.towerProgress),
    ...(state.dungeonDailyTracker ? { dungeonDailyTracker: sanitizeDailyTracker(state.dungeonDailyTracker) } : {}),
    dungeonBattleHistory: sanitizeBattleHistory(state.dungeonBattleHistory),
  };
}

function hydrateGameStateFromPayload(raw?: PlayerSaveGameDataPayload | null): GameState {
  const data = raw ?? {};
  const cleanEntities = sanitizeMapEntities(data.mapEntities, data.plots);
  const { farmSize, expansionLevel } = normalizeExpansionNumbers(
    data.farmSize ?? data.unlockedSize,
    data.expansionLevel
  );
  const layout = getWorldLayout(farmSize);
  const cleanGear = sanitizeGearInventory(data.gearInventory);

  return {
    coins: clampInt(data.coins, 0, 999999999999, INITIAL_GAME_STATE.coins),
    potions: clampInt(data.potions, 0, 1000000, INITIAL_GAME_STATE.potions),
    dragonPotions: clampInt(data.dragonPotions, 0, 1000000, 0),
    sacredPotions: clampInt(data.sacredPotions, 0, 1000000, 0),
    godEssence: clampInt(data.godEssence, 0, 1000000, 0),
    chronoCrystals: clampInt(data.chronoCrystals, 0, 1000000, 0),
    cosmicHearts: clampInt(data.cosmicHearts, 0, 1000000, 0),
    enhanceStones: clampInt(data.enhanceStones, 0, 1000000, 0),
    advEnhanceStones: clampInt(data.advEnhanceStones, 0, 1000000, 0),
    towerPetBoxes: clampInt(data.towerPetBoxes, 0, 1000000, 0),
    unlockedTitles: Array.isArray(data.unlockedTitles)
      ? Array.from(
          new Set(data.unlockedTitles.filter((t): t is CosmicTitleId => COSMIC_TITLE_ORDER.includes(t)))
        )
      : [],
    unlockedAuras: Array.isArray(data.unlockedAuras)
      ? Array.from(
          new Set(data.unlockedAuras.filter((a): a is CharacterAuraId => CHARACTER_AURA_ORDER.includes(a)))
        )
      : [],
    equippedTitle:
      data.equippedTitle && COSMIC_TITLE_ORDER.includes(data.equippedTitle)
        ? data.equippedTitle
        : null,
    equippedAura:
      data.equippedAura && CHARACTER_AURA_ORDER.includes(data.equippedAura)
        ? data.equippedAura
        : null,
    divineGachaPity: clampInt(data.divineGachaPity, 0, DIVINE_ASCENSION_PITY_MAX, 0),
    divineGachaTotalPulls: clampInt(data.divineGachaTotalPulls, 0, 100000000, 0),
    isAdminMode: Boolean(data.isAdminMode),
    ascensionPity: {
      godS: clampInt(data.ascensionPity?.godS, 0, 15, 0),
      godSS: clampInt(data.ascensionPity?.godSS, 0, 15, 0),
      godSSS: clampInt(data.ascensionPity?.godSSS, 0, 15, 0),
    },
    fruitCount: clampInt(data.fruitCount, 0, 1000000, 0),
    animalProducts: sanitizeAnimalProducts(data.animalProducts),
    unlockedSize: farmSize,
    farmSize,
    expansionLevel,
    houseLevel: clampInt(data.houseLevel, 1, 999999, 1),
    playerPos: {
      row: clampInt(data.playerPos?.row, layout.worldMinRow, layout.worldMaxRow, 7),
      col: clampInt(data.playerPos?.col, layout.worldMinCol, layout.worldMaxCol, 5),
    },
    materials: sanitizeMaterials(data.materials),
    seeds: sanitizeCropCounts(data.seeds, INITIAL_GAME_STATE.seeds),
    harvested: sanitizeCropCounts(data.harvested),
    mapEntities: cleanEntities,
    plots: derivePlotsFromEntities(cleanEntities),
    character: sanitizeCharacter(data.character),
    fatherBreeder: data.fatherBreeder ?? null,
    motherBreeder: data.motherBreeder ?? null,
    offspring: sanitizeOffspringList(data.offspring),
    selectedPartyIds: Array.isArray(data.selectedPartyIds)
      ? data.selectedPartyIds.slice(0, 3)
      : [],
    totalHarvestedCount: clampInt(data.totalHarvestedCount, 0, 100000000, 0),
    totalEarnedCoins: clampInt(data.totalEarnedCoins, 0, 999999999999, 0),
    breedSuccessCount: clampInt(data.breedSuccessCount, 0, 1000000, 0),
    breedFailCount: clampInt(data.breedFailCount, 0, 1000000, 0),
    bossClears: data.bossClears ?? {},
    gearInventory: cleanGear,
    equippedGear: sanitizeEquippedGear(data.equippedGear, cleanGear),
    towerProgress: sanitizeTowerProgress(data.towerProgress),
    dungeonDailyTracker: sanitizeDailyTracker(data.dungeonDailyTracker),
    dungeonBattleHistory: sanitizeBattleHistory(data.dungeonBattleHistory),
  };
}

export function buildFreshInitialState(): GameState {
  return {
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
    offspring: [],
    selectedPartyIds: [],
    bossClears: {},
    gearInventory: [],
    equippedGear: { weaponUid: null, armorUid: null },
    towerProgress: { highestClearedFloor: 0, selectedFloor: 1 },
    dungeonBattleHistory: [],
  };
}

function syncLocalSaveAndLoad(
  uid: string,
  email: string,
  metaUsername: string,
  resolvedRole: AccountRole,
  isAdminUser: boolean,
  applyAdminMaxOut?: (base: GameState) => GameState
): {
  role: AccountRole;
  hasCharacter: boolean;
  farmState: GameState;
} {
  const existingLocal = getLocalPlayerSave(uid);
  if (!existingLocal) {
    let defaultNewState = buildFreshInitialState();
    if (isAdminUser && applyAdminMaxOut) {
      defaultNewState = applyAdminMaxOut({
        ...defaultNewState,
        character: { ...defaultNewState.character, name: 'ADMIN' },
      });
    }
    const payload = buildGameDataPayload(defaultNewState, email, metaUsername);
    upsertLocalPlayerSave({
      user_id: uid,
      has_character: false,
      game_data: payload as unknown as Record<string, unknown>,
      updated_at: new Date().toISOString(),
    });
    return {
      role: resolvedRole,
      hasCharacter: false,
      farmState: defaultNewState,
    };
  }

  let loadedState = hydrateGameStateFromPayload(
    existingLocal.game_data as unknown as PlayerSaveGameDataPayload
  );
  if (isAdminUser && applyAdminMaxOut && !loadedState.isAdminMode) {
    loadedState = applyAdminMaxOut(loadedState);
    upsertLocalPlayerSave({
      user_id: uid,
      has_character: Boolean(existingLocal.has_character),
      game_data: buildGameDataPayload(loadedState, email, metaUsername) as unknown as Record<
        string,
        unknown
      >,
      updated_at: new Date().toISOString(),
    });
  }
  return {
    role: resolvedRole,
    hasCharacter: Boolean(existingLocal.has_character),
    farmState: loadedState,
  };
}

export async function syncUserAndLoadFarm(
  user: User,
  applyAdminMaxOut?: (base: GameState) => GameState
): Promise<{
  role: AccountRole;
  hasCharacter: boolean;
  farmState: GameState;
}> {
  const uid = user.id;
  const email = (user.email ?? `${uid}@farmgame.com`).slice(0, 254);
  const metaUsername =
    typeof user.user_metadata?.username === 'string' && user.user_metadata.username.trim()
      ? user.user_metadata.username.trim()
      : email.split('@')[0] || 'farmer';
  const isAdminUser = isAdminAccountUser(user);
  const resolvedRole: AccountRole = isAdminUser ? 'admin' : 'user';

  if (isLocalPreviewMode() || !isSupabaseConfigured || uid.startsWith('local-')) {
    setLocalPreviewMode(true);
    return syncLocalSaveAndLoad(
      uid,
      email,
      metaUsername,
      resolvedRole,
      isAdminUser,
      applyAdminMaxOut
    );
  }

  try {
    const { data: existingSave, error: fetchErr } = await sb
      .from(PLAYER_SAVES_TABLE)
      .select('user_id, has_character, game_data')
      .eq('user_id', uid)
      .maybeSingle();

    if (fetchErr) {
      if (isNetworkOrFetchError(fetchErr)) {
        setLocalPreviewMode(true);
        return syncLocalSaveAndLoad(
          uid,
          email,
          metaUsername,
          resolvedRole,
          isAdminUser,
          applyAdminMaxOut
        );
      }
      throw new Error(`โหลดข้อมูลเซฟจากตาราง player_saves ไม่สำเร็จ: ${fetchErr.message}`);
    }

    if (!existingSave) {
      let defaultNewState = buildFreshInitialState();
      if (isAdminUser && applyAdminMaxOut) {
        defaultNewState = applyAdminMaxOut({
          ...defaultNewState,
          character: { ...defaultNewState.character, name: 'ADMIN' },
        });
      }

      const rowPayload: Omit<PlayerSaveRow, 'updated_at'> & { updated_at: string } = {
        user_id: uid,
        has_character: false,
        game_data: buildGameDataPayload(defaultNewState, email, metaUsername),
        updated_at: new Date().toISOString(),
      };

      const { error: insertErr } = await sb
        .from(PLAYER_SAVES_TABLE)
        .upsert(rowPayload, { onConflict: 'user_id' });

      if (insertErr) {
        if (isNetworkOrFetchError(insertErr)) {
          setLocalPreviewMode(true);
          return syncLocalSaveAndLoad(
            uid,
            email,
            metaUsername,
            resolvedRole,
            isAdminUser,
            applyAdminMaxOut
          );
        }
        throw new Error(`สร้างแถวเซฟเริ่มต้นใน player_saves ไม่สำเร็จ: ${insertErr.message}`);
      }

      return {
        role: resolvedRole,
        hasCharacter: false,
        farmState: defaultNewState,
      };
    }

    const row = existingSave as PlayerSaveRow;
    let loadedState = hydrateGameStateFromPayload(row.game_data);
    let needsSyncBack = false;

    if (isAdminUser && applyAdminMaxOut && !loadedState.isAdminMode) {
      loadedState = applyAdminMaxOut(loadedState);
      needsSyncBack = true;
    }

    if (needsSyncBack) {
      await sb
        .from(PLAYER_SAVES_TABLE)
        .upsert(
          {
            user_id: uid,
            has_character: Boolean(row.has_character),
            game_data: buildGameDataPayload(loadedState, email, metaUsername),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
    }

    return {
      role: resolvedRole,
      hasCharacter: Boolean(row.has_character),
      farmState: loadedState,
    };
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      setLocalPreviewMode(true);
      return syncLocalSaveAndLoad(
        uid,
        email,
        metaUsername,
        resolvedRole,
        isAdminUser,
        applyAdminMaxOut
      );
    }
    throw err;
  }
}

export async function confirmCharacterCreationInCloud(
  uid: string,
  state: GameState,
  email?: string,
  username?: string
): Promise<void> {
  const payload = {
    user_id: uid,
    has_character: true,
    game_data: buildGameDataPayload(state, email, username),
    updated_at: new Date().toISOString(),
  };

  if (isLocalPreviewMode() || !isSupabaseConfigured || uid.startsWith('local-')) {
    setLocalPreviewMode(true);
    upsertLocalPlayerSave({
      user_id: uid,
      has_character: true,
      game_data: payload.game_data as unknown as Record<string, unknown>,
      updated_at: payload.updated_at,
    });
    return;
  }

  try {
    const { error } = await sb
      .from(PLAYER_SAVES_TABLE)
      .upsert(payload, { onConflict: 'user_id' });

    if (error) {
      if (isNetworkOrFetchError(error)) {
        setLocalPreviewMode(true);
        upsertLocalPlayerSave({
          user_id: uid,
          has_character: true,
          game_data: payload.game_data as unknown as Record<string, unknown>,
          updated_at: payload.updated_at,
        });
        return;
      }
      throw new Error(`บันทึกตัวละครลง player_saves ไม่สำเร็จ: ${error.message}`);
    }
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      setLocalPreviewMode(true);
      upsertLocalPlayerSave({
        user_id: uid,
        has_character: true,
        game_data: payload.game_data as unknown as Record<string, unknown>,
        updated_at: payload.updated_at,
      });
      return;
    }
    throw err;
  }
}

export async function saveFarmStateToCloud(
  uid: string,
  _roleId: AccountRole,
  state: GameState,
  email?: string,
  hasCharacter = true,
  username?: string
): Promise<void> {
  const payload = {
    user_id: uid,
    has_character: hasCharacter,
    game_data: buildGameDataPayload(state, email, username),
    updated_at: new Date().toISOString(),
  };

  if (isLocalPreviewMode() || !isSupabaseConfigured || uid.startsWith('local-')) {
    setLocalPreviewMode(true);
    upsertLocalPlayerSave({
      user_id: uid,
      has_character: hasCharacter,
      game_data: payload.game_data as unknown as Record<string, unknown>,
      updated_at: payload.updated_at,
    });
    return;
  }

  try {
    const { error } = await sb
      .from(PLAYER_SAVES_TABLE)
      .upsert(payload, { onConflict: 'user_id' });

    if (error) {
      if (isNetworkOrFetchError(error)) {
        setLocalPreviewMode(true);
        upsertLocalPlayerSave({
          user_id: uid,
          has_character: hasCharacter,
          game_data: payload.game_data as unknown as Record<string, unknown>,
          updated_at: payload.updated_at,
        });
        return;
      }
      throw new Error(`บันทึกข้อมูลลงตาราง player_saves ไม่สำเร็จ: ${error.message}`);
    }
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      setLocalPreviewMode(true);
      upsertLocalPlayerSave({
        user_id: uid,
        has_character: hasCharacter,
        game_data: payload.game_data as unknown as Record<string, unknown>,
        updated_at: payload.updated_at,
      });
      return;
    }
    throw err;
  }
}

function mapRowsToAdminSummary(rows: Partial<PlayerSaveRow>[]): AdminPlayerSummary[] {
  return rows.map((row) => {
    const gd = (row.game_data ?? {}) as PlayerSaveGameDataPayload;
    const email = gd.email ?? gd.username ?? row.user_id ?? 'unknown';
    const isAdmin =
      (gd.username ?? '').toUpperCase() === 'ADMIN' ||
      isAdminAccountUser({ email, user_metadata: { username: gd.username } });
    const entities = sanitizeMapEntities(gd.mapEntities, gd.plots);
    return {
      uid: row.user_id ?? '',
      email,
      role: isAdmin ? 'admin' : 'user',
      hasCharacter: Boolean(row.has_character),
      coins: clampInt(gd.coins, 0, 999999999999, 0),
      potions: clampInt(gd.potions, 0, 1000000, 0),
      houseLevel: clampInt(gd.houseLevel, 1, 999999, 1),
      highestTowerFloor: clampInt(gd.towerProgress?.highestClearedFloor, 0, TOWER_MAX_FLOORS, 0),
      seeds: sanitizeCropCounts(gd.seeds),
      plots: derivePlotsFromEntities(entities),
    };
  });
}

export async function fetchAllPlayersForAdmin(): Promise<AdminPlayerSummary[]> {
  if (isLocalPreviewMode() || !isSupabaseConfigured) {
    setLocalPreviewMode(true);
    return mapRowsToAdminSummary(
      getAllLocalPlayerSaves() as unknown as Partial<PlayerSaveRow>[]
    );
  }

  try {
    const { data: rows, error } = await sb
      .from(PLAYER_SAVES_TABLE)
      .select('user_id, has_character, game_data');

    if (error) {
      if (isNetworkOrFetchError(error)) {
        setLocalPreviewMode(true);
        return mapRowsToAdminSummary(
          getAllLocalPlayerSaves() as unknown as Partial<PlayerSaveRow>[]
        );
      }
      throw new Error(`โหลดข้อมูลผู้เล่นทั้งหมดจาก player_saves ไม่สำเร็จ: ${error.message}`);
    }

    return mapRowsToAdminSummary((rows ?? []) as Partial<PlayerSaveRow>[]);
  } catch (err) {
    if (isNetworkOrFetchError(err)) {
      setLocalPreviewMode(true);
      return mapRowsToAdminSummary(
        getAllLocalPlayerSaves() as unknown as Partial<PlayerSaveRow>[]
      );
    }
    throw err;
  }
}
