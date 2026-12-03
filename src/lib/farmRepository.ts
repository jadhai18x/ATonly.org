import { User } from '@supabase/supabase-js';
import {
  AnimalProductId,
  CHARACTER_AURA_ORDER,
  COSMIC_TITLE_ORDER,
  CharacterAuraId,
  CosmicTitleId,
  CropId,
  DIVINE_ASCENSION_PITY_MAX,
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
  clampPetStatsToRebalance,
  getPetProductionSeconds,
  getWorldLayout,
  normalizeExpansionNumbers,
  normalizeRarity,
} from '../types/game';
import { ADMIN_EMAIL, requireSupabase } from './supabase';

export type AccountRole = 'admin' | 'user';

export interface PlayerInventoryPayload {
  email?: string;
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
}

export interface PlayerProgressRow {
  user_id: string;
  gold: number;
  inventory: PlayerInventoryPayload;
  plots: PlotData[];
  updated_at?: string;
}

export interface AdminPlayerSummary {
  uid: string;
  email: string;
  role: AccountRole;
  coins: number;
  potions: number;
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
  return raw.slice(0, 50).map((pet) => {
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
  for (const item of raw.slice(0, 100)) {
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

function buildPlayerProgressPayload(
  uid: string,
  state: GameState,
  email?: string
): Omit<PlayerProgressRow, 'updated_at'> {
  const cleanEntities = sanitizeMapEntities(state.mapEntities);
  const { farmSize, expansionLevel } = normalizeExpansionNumbers(
    state.farmSize ?? state.unlockedSize,
    state.expansionLevel
  );
  const layout = getWorldLayout(farmSize);
  return {
    user_id: uid,
    gold: clampInt(state.coins, 0, 999999999999, 100),
    inventory: {
      ...(email ? { email: email.slice(0, 254) } : {}),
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
      gearInventory: sanitizeGearInventory(state.gearInventory),
      equippedGear: sanitizeEquippedGear(state.equippedGear, sanitizeGearInventory(state.gearInventory)),
    },
    plots: derivePlotsFromEntities(cleanEntities),
  };
}

export async function syncUserAndLoadFarm(
  user: User,
  _fallbackLocalState?: GameState
): Promise<{
  role: AccountRole;
  farmState: GameState;
}> {
  const client = requireSupabase();
  const uid = user.id;
  const email = (user.email ?? `${uid}@player.local`).slice(0, 254);
  const resolvedRole: AccountRole =
    email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';

  const { data: existingProgress, error: fetchErr } = await client
    .from('player_progress')
    .select('user_id, gold, inventory, plots')
    .eq('user_id', uid)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(`โหลดข้อมูลผู้เล่นจาก Supabase ไม่สำเร็จ: ${fetchErr.message}`);
  }

  if (!existingProgress) {
    const defaultNewState: GameState = {
      ...INITIAL_GAME_STATE,
      coins: 100,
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
    };

    const initialRow = buildPlayerProgressPayload(uid, defaultNewState, email);
    const { data: createdRow, error: insertErr } = await client
      .from('player_progress')
      .upsert(initialRow, { onConflict: 'user_id' })
      .select('user_id, gold, inventory, plots')
      .single();

    if (insertErr) {
      throw new Error(`สร้างข้อมูลผู้เล่นเริ่มต้นไม่สำเร็จ: ${insertErr.message}`);
    }

    const saved = (createdRow ?? initialRow) as PlayerProgressRow;
    const cleanEntities = sanitizeMapEntities(defaultNewState.mapEntities, saved.plots);
    return {
      role: resolvedRole,
      farmState: {
        ...defaultNewState,
        coins: clampInt(saved.gold, 0, 100000000, 100),
        mapEntities: cleanEntities,
        plots: derivePlotsFromEntities(cleanEntities),
      },
    };
  }

  const cloud = existingProgress as PlayerProgressRow;
  const inv = (cloud.inventory ?? {}) as PlayerInventoryPayload;
  const cleanEntities = sanitizeMapEntities(inv.mapEntities, cloud.plots);
  const { farmSize, expansionLevel } = normalizeExpansionNumbers(
    inv.farmSize ?? inv.unlockedSize,
    inv.expansionLevel
  );
  const layout = getWorldLayout(farmSize);

  const loadedState: GameState = {
    coins: clampInt(cloud.gold, 0, 999999999999, 100),
    potions: clampInt(inv.potions, 0, 1000000, INITIAL_GAME_STATE.potions),
    dragonPotions: clampInt(inv.dragonPotions, 0, 1000000, 0),
    sacredPotions: clampInt(inv.sacredPotions, 0, 1000000, 0),
    godEssence: clampInt(inv.godEssence, 0, 1000000, 0),
    chronoCrystals: clampInt(inv.chronoCrystals, 0, 1000000, 0),
    cosmicHearts: clampInt(inv.cosmicHearts, 0, 1000000, 0),
    enhanceStones: clampInt(inv.enhanceStones, 0, 1000000, 0),
    advEnhanceStones: clampInt(inv.advEnhanceStones, 0, 1000000, 0),
    towerPetBoxes: clampInt(inv.towerPetBoxes, 0, 1000000, 0),
    unlockedTitles: Array.isArray(inv.unlockedTitles)
      ? Array.from(
          new Set(inv.unlockedTitles.filter((t): t is CosmicTitleId => COSMIC_TITLE_ORDER.includes(t)))
        )
      : [],
    unlockedAuras: Array.isArray(inv.unlockedAuras)
      ? Array.from(
          new Set(inv.unlockedAuras.filter((a): a is CharacterAuraId => CHARACTER_AURA_ORDER.includes(a)))
        )
      : [],
    equippedTitle:
      inv.equippedTitle && COSMIC_TITLE_ORDER.includes(inv.equippedTitle)
        ? inv.equippedTitle
        : null,
    equippedAura:
      inv.equippedAura && CHARACTER_AURA_ORDER.includes(inv.equippedAura)
        ? inv.equippedAura
        : null,
    divineGachaPity: clampInt(inv.divineGachaPity, 0, DIVINE_ASCENSION_PITY_MAX, 0),
    divineGachaTotalPulls: clampInt(inv.divineGachaTotalPulls, 0, 100000000, 0),
    isAdminMode: Boolean(inv.isAdminMode),
    ascensionPity: {
      godS: clampInt(inv.ascensionPity?.godS, 0, 15, 0),
      godSS: clampInt(inv.ascensionPity?.godSS, 0, 15, 0),
      godSSS: clampInt(inv.ascensionPity?.godSSS, 0, 15, 0),
    },
    fruitCount: clampInt(inv.fruitCount, 0, 1000000, 0),
    animalProducts: sanitizeAnimalProducts(inv.animalProducts),
    unlockedSize: farmSize,
    farmSize,
    expansionLevel,
    houseLevel: clampInt(inv.houseLevel, 1, 999999, 1),
    playerPos: {
      row: clampInt(inv.playerPos?.row, layout.worldMinRow, layout.worldMaxRow, 7),
      col: clampInt(inv.playerPos?.col, layout.worldMinCol, layout.worldMaxCol, 5),
    },
    materials: sanitizeMaterials(inv.materials),
    seeds: sanitizeCropCounts(inv.seeds, INITIAL_GAME_STATE.seeds),
    harvested: sanitizeCropCounts(inv.harvested),
    mapEntities: cleanEntities,
    plots: derivePlotsFromEntities(cleanEntities),
    character: sanitizeCharacter(inv.character),
    fatherBreeder: inv.fatherBreeder ?? null,
    motherBreeder: inv.motherBreeder ?? null,
    offspring: sanitizeOffspringList(inv.offspring),
    selectedPartyIds: Array.isArray(inv.selectedPartyIds)
      ? inv.selectedPartyIds.slice(0, 3)
      : [],
    totalHarvestedCount: clampInt(inv.totalHarvestedCount, 0, 100000000, 0),
    totalEarnedCoins: clampInt(inv.totalEarnedCoins, 0, 999999999999, 0),
    breedSuccessCount: clampInt(inv.breedSuccessCount, 0, 1000000, 0),
    breedFailCount: clampInt(inv.breedFailCount, 0, 1000000, 0),
    bossClears: inv.bossClears ?? {},
    gearInventory: sanitizeGearInventory(inv.gearInventory),
    equippedGear: sanitizeEquippedGear(
      inv.equippedGear,
      sanitizeGearInventory(inv.gearInventory)
    ),
  };

  return {
    role: resolvedRole,
    farmState: loadedState,
  };
}

export async function saveFarmStateToCloud(
  uid: string,
  _roleId: AccountRole,
  state: GameState,
  email?: string
): Promise<void> {
  const client = requireSupabase();
  const payload = buildPlayerProgressPayload(uid, state, email);

  const { error } = await client
    .from('player_progress')
    .upsert(payload, { onConflict: 'user_id' });

  if (error) {
    throw new Error(`บันทึกข้อมูลลง Supabase ไม่สำเร็จ: ${error.message}`);
  }
}

export async function fetchAllPlayersForAdmin(): Promise<AdminPlayerSummary[]> {
  const client = requireSupabase();

  const { data: rows, error } = await client
    .from('player_progress')
    .select('user_id, gold, inventory, plots');

  if (error) {
    throw new Error(`โหลดข้อมูลผู้เล่นทั้งหมดไม่สำเร็จ: ${error.message}`);
  }

  return (rows ?? []).map((row) => {
    const r = row as Partial<PlayerProgressRow>;
    const inv = (r.inventory ?? {}) as PlayerInventoryPayload;
    const email = inv.email ?? r.user_id ?? 'unknown';
    const role: AccountRole =
      email.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
    return {
      uid: r.user_id ?? '',
      email,
      role,
      coins: clampInt(r.gold, 0, 100000000, 0),
      potions: clampInt(inv.potions, 0, 1000000, 0),
      seeds: sanitizeCropCounts(inv.seeds),
      plots: Array.isArray(r.plots) && r.plots.length > 0 ? r.plots : INITIAL_PLOTS,
    };
  });
}
