export type CropId = 'carrot' | 'corn' | 'tomato';

export type PlotStatus = 'EMPTY' | 'NEEDS_WATER' | 'GROWING' | 'READY';

export type ActiveTool =
  | 'SMART'
  | 'WATER'
  | 'HARVEST'
  | `SEED_${CropId}`;

export type BuildItemKind =
  | 'plot'
  | 'tree'
  | 'pen'
  | 'house'
  | 'windmill'
  | 'fountain'
  | 'shrine'
  | 'warehouse'
  | 'fence_wood'
  | 'fence_gold'
  | 'lamp';

export type MaterialId = 'plank' | 'peg' | 'nail' | 'stone' | 'hammer';

export type MainScreen = 'CHARACTER' | 'FARM' | 'RANCH' | 'DUNGEON';

export type Gender = 'female' | 'male';

export type HairStyleId = 'short' | 'long' | 'twin' | 'bob';
export type OutfitStyleId = 'overall' | 'casual' | 'explorer' | 'royal';
export type HatId = 'none' | 'straw' | 'cat' | 'flower';

export interface CharacterConfig {
  name: string;
  gender: Gender;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  outfitStyle: OutfitStyleId;
  outfitColor: string;
  hat: HatId;
}

export type AnimalSpeciesId =
  | 'pig'
  | 'sheep'
  | 'chick'
  | 'cow'
  | 'bunny'
  | 'fire_dragon'
  | 'phoenix'
  | 'qilin'
  | 'sun_god'
  | 'primal_beast'
  | 'lightning_sovereign'
  | 'cosmic_emperor'
  | 'astral_deity';

export type AnimalProductId =
  | 'egg'
  | 'milk'
  | 'wool'
  | 'truffle'
  | 'fluff'
  | 'dragon_scale'
  | 'god_dust';

export type AnimalRarity =
  | 'Common'
  | 'Rare'
  | 'Legendary'
  | 'God'
  | 'godS'
  | 'godSS'
  | 'godSSS';

export type PassiveSkillId =
  | 'crit_double'
  | 'regen_turn'
  | 'ember_thorns'
  | 'god_crit_fury'
  | 'god_immortal_regen'
  | 'gods_thunder_pierce'
  | 'godss_cosmic_drain'
  | 'godsss_omni_double';

export interface PassiveSkillDef {
  id: PassiveSkillId;
  nameTh: string;
  descriptionTh: string;
  tier: 'Legendary' | 'God' | 'godS' | 'godSS' | 'godSSS';
}

export interface RarityMeta {
  id: AnimalRarity;
  labelTh: string;
  shortLabel: string;
  atkRangeLabel: string;
  hpRangeLabel: string;
  badgeClass: string;
  cardClass: string;
  textClass: string;
}

export interface AnimalSpeciesDef {
  id: AnimalSpeciesId;
  nameTh: string;
  traitTh: string;
  tier: AnimalRarity;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  buyPrice: number;
  buyable: boolean;
  productId: AnimalProductId;
  defaultPassive?: PassiveSkillId;
  accentHex: string;
  softBgHex: string;
}

export interface AnimalProductDef {
  id: AnimalProductId;
  nameTh: string;
  sellPrice: number;
  speciesNameTh: string;
}

export interface PetUpgradeCost {
  targetLevel: number;
  coinCost: number;
  cropsCost: Partial<Record<CropId, number>>;
  fruitCost: number;
  hpGain: number;
  atkGain: number;
  defGain: number;
}

export interface BreederAnimal {
  id: string;
  name: string;
  species: AnimalSpeciesId;
  gender: Gender;
  affection: number;
}

export interface OffspringAnimal {
  id: string;
  name: string;
  species: AnimalSpeciesId;
  fatherSpecies: AnimalSpeciesId;
  motherSpecies: AnimalSpeciesId;
  rarity: AnimalRarity;
  passiveSkill?: PassiveSkillId;
  level?: number;
  productReadyAt?: number | null;
  origin?: 'bred' | 'bought';
  hp: number;
  maxHp: number;
  atk: number;
  def: number;
  wins: number;
  createdAt: number;
}

export type BossDifficulty =
  | 'Easy'
  | 'Normal'
  | 'Hard'
  | 'Hell'
  | 'Impossible'
  | 'Abyssal'
  | 'Destroyer'
  | 'Primordial'
  | 'VoidMonarch'
  | 'CosmicCreator';

export function formatCompactNumber(value: number): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1e12) return `${sign}${parseFloat((abs / 1e12).toFixed(2))}T`;
  if (abs >= 1e9) return `${sign}${parseFloat((abs / 1e9).toFixed(2))}B`;
  if (abs >= 1e6) return `${sign}${parseFloat((abs / 1e6).toFixed(2))}M`;
  if (abs >= 10000) return `${sign}${parseFloat((abs / 1e3).toFixed(1))}K`;
  return `${sign}${Math.round(abs).toLocaleString('th-TH')}`;
}

export type GearSlot = 'weapon' | 'armor';
export type GearTier = 1 | 2 | 3 | 4 | 5;
export type GearRarity = AnimalRarity | 'Mythic-God';

export interface GearRarityMeta {
  id: GearRarity;
  labelTh: string;
  badgeClass: string;
  cardClass: string;
}

export const GEAR_RARITY_META: Record<GearRarity, GearRarityMeta> = {
  Common: {
    id: 'Common',
    labelTh: 'Common (ระดับ 1)',
    badgeClass: 'border border-stone-300 bg-white text-stone-700',
    cardClass: 'border-[#E6DAC8] bg-white',
  },
  Rare: {
    id: 'Rare',
    labelTh: 'Rare (ระดับ 2)',
    badgeClass: 'border border-sky-300 bg-sky-100 text-sky-900',
    cardClass: 'border-sky-300 bg-sky-50/70',
  },
  Legendary: {
    id: 'Legendary',
    labelTh: 'Legendary (ระดับ 3)',
    badgeClass: 'border border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-200 text-amber-950',
    cardClass: 'border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFBEB] to-yellow-50 shadow-sm',
  },
  God: {
    id: 'God',
    labelTh: 'God (ระดับ 4)',
    badgeClass: 'border border-rose-500 bg-gradient-to-r from-rose-600 via-amber-500 to-fuchsia-600 text-white',
    cardClass: 'border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-amber-50 to-fuchsia-50 shadow-md',
  },
  godS: {
    id: 'godS',
    labelTh: 'godS',
    badgeClass: 'border border-yellow-300 bg-amber-400 text-amber-950',
    cardClass: 'border-2 border-amber-400 bg-amber-50',
  },
  godSS: {
    id: 'godSS',
    labelTh: 'godSS',
    badgeClass: 'border border-violet-300 bg-purple-700 text-white',
    cardClass: 'border-2 border-purple-400 bg-purple-50',
  },
  godSSS: {
    id: 'godSSS',
    labelTh: 'godSSS',
    badgeClass: 'border border-white bg-fuchsia-600 text-white',
    cardClass: 'border-2 border-fuchsia-400 bg-fuchsia-50',
  },
  'Mythic-God': {
    id: 'Mythic-God',
    labelTh: 'Mythic-God (ระดับ 5 จักรวาล)',
    badgeClass:
      'border border-amber-300 bg-gradient-to-r from-rose-700 via-fuchsia-700 to-amber-500 text-white shadow-sm font-extrabold',
    cardClass:
      'border-2 border-fuchsia-500 bg-gradient-to-br from-rose-50 via-fuchsia-50 to-amber-50 shadow-md ring-1 ring-amber-300/70',
  },
};

export interface GearItemDef {
  id: string;
  slot: GearSlot;
  tier: GearTier;
  rarity: GearRarity;
  nameTh: string;
  descriptionTh: string;
  bonusAtk: number;
  bonusHp: number;
}

export interface OwnedGearItem {
  uid: string;
  defId: string;
  quantity: number;
  enhanceLevel?: number;
  obtainedAt: number;
}

export interface EquippedGearState {
  weaponUid: string | null;
  armorUid: string | null;
}

export const MAX_GEAR_ENHANCE_LEVEL = 999;
export const ENHANCE_STONE_PRICE = 500;
export const ADV_ENHANCE_STONE_PRICE = 15000;

export type EquipmentBossMechanic =
  | 'stun_charge'
  | 'evade_double'
  | 'aoe_def_break'
  | 'enrage_lifesteal'
  | 'abyssal_nightmare'
  | 'endgame_destroyer'
  | 'endgame_primordial'
  | 'endgame_void'
  | 'endgame_cosmic';

export type DungeonTier =
  | 'low'
  | 'mid'
  | 'high'
  | 'abyssal'
  | 'destroyer'
  | 'primordial'
  | 'void_monarch'
  | 'cosmic_creator';

export const DUNGEON_TIER_ORDER: DungeonTier[] = [
  'low',
  'mid',
  'high',
  'abyssal',
  'destroyer',
  'primordial',
  'void_monarch',
  'cosmic_creator',
];

export interface DungeonTierMeta {
  id: DungeonTier;
  labelTh: string;
  shortLabelTh: string;
  badgeText: string;
  statMult: number;
  coinMult: number;
  summaryTh: string;
  requirementHintTh: string;
}

export const DUNGEON_TIERS: Record<DungeonTier, DungeonTierMeta> = {
  low: {
    id: 'low',
    labelTh: 'ระดับล่าง (Low)',
    shortLabelTh: 'ระดับล่าง',
    badgeText: '1× มาตรฐาน',
    statMult: 1,
    coinMult: 1,
    summaryTh: 'ค่าพลังและรางวัลมาตรฐาน (1×) · เหมาะสำหรับทีมสัตว์เลี้ยงเริ่มต้นถึงกลาง',
    requirementHintTh: 'ทีม Common / Rare / Legendary เริ่มต้น',
  },
  mid: {
    id: 'mid',
    labelTh: 'ระดับกลาง (Mid)',
    shortLabelTh: 'ระดับกลาง',
    badgeText: '5× โหดขึ้น',
    statMult: 5,
    coinMult: 5,
    summaryTh: 'บอส HP & ATK ×5 · เงินรางวัล ×5 · ดรอปไอเทม Legendary, หินตีบวก & อุปกรณ์ระดับกลาง!',
    requirementHintTh: 'แนะนำสัตว์ Legendary+ พร้อมอุปกรณ์ตีบวก',
  },
  high: {
    id: 'high',
    labelTh: 'ระดับสูง (High)',
    shortLabelTh: 'ระดับสูง',
    badgeText: '25× ท้าทายสุดขีด',
    statMult: 25,
    coinMult: 25,
    summaryTh: 'บอส HP & ATK ×25 · เงินรางวัล ×25 · ดรอปไอเทม God, หินตีบวกขั้นสูง & อุปกรณ์ God!',
    requirementHintTh: 'สำหรับทีมสัตว์เทพเจ้า (God/godS) & อุปกรณ์ตีบวกสูง',
  },
  abyssal: {
    id: 'abyssal',
    labelTh: 'ระดับอเวจี (Abyssal)',
    shortLabelTh: 'ระดับอเวจี',
    badgeText: '100M HP',
    statMult: 1000,
    coinMult: 250,
    summaryTh:
      'บอส HP 100M · ลดดาเมจ 85% · ATK 50K–150K + สกิลลบล้างเทพเจ้า, คำสาปพิษ 15% & สะท้อน 20% · ดรอปหินขั้นสูง & อุปกรณ์ Mythic-God!',
    requirementHintTh: 'ทีม godSS / godSSS เจาะเกราะ พร้อมอาวุธ-เกราะตีบวก +20 ขึ้นไป',
  },
  destroyer: {
    id: 'destroyer',
    labelTh: 'ผู้ทำลายล้าง (Destroyer)',
    shortLabelTh: 'ผู้ทำลายล้าง',
    badgeText: '500M · ลด 90%',
    statMult: 5000,
    coinMult: 800,
    summaryTh:
      'End-Game ขั้น 1 · บอส HP 500M | ATK 300K | ลดดาเมจที่ได้รับ 90% · ดรอปหินตีบวกจำนวนมาก & อุปกรณ์ Tier 5 Mythic-God!',
    requirementHintTh: 'ทีม godSS / godSSS + อาวุธเกราะตีบวก +35 ขึ้นไป',
  },
  primordial: {
    id: 'primordial',
    labelTh: 'จอมมารบรรพกาล (Primordial)',
    shortLabelTh: 'จอมมารบรรพกาล',
    badgeText: '1B · ลด 93%',
    statMult: 10000,
    coinMult: 1600,
    summaryTh:
      'End-Game ขั้น 2 · บอส HP 1B | ATK 800K | ลดดาเมจ 93% + สกิลดูดเลือด 10% ทุกเทิร์นที่โจมตี!',
    requirementHintTh: 'ทีม godSSS + อาวุธเกราะตีบวก +50 ขึ้นไป',
  },
  void_monarch: {
    id: 'void_monarch',
    labelTh: 'ราชันย์ความว่างเปล่า (Void Monarch)',
    shortLabelTh: 'ราชันย์ว่างเปล่า',
    badgeText: '5B · ลด 95%',
    statMult: 50000,
    coinMult: 3500,
    summaryTh:
      'End-Game ขั้น 3 · บอส HP 5B | ATK 2.5M | ลดดาเมจ 95% + สกิลลบล้างบัฟและลดพลังโจมตีทีม 60%!',
    requirementHintTh: 'ทีม godSSS ×3 + อาวุธเกราะตีบวก +75 ขึ้นไป',
  },
  cosmic_creator: {
    id: 'cosmic_creator',
    labelTh: 'พระเจ้าผู้สร้างโลก (Cosmic Creator)',
    shortLabelTh: 'พระเจ้าสร้างโลก',
    badgeText: '10B · ลด 97%',
    statMult: 100000,
    coinMult: 8000,
    summaryTh:
      'End-Game ขั้น 4 สูงสุด · บอส HP 10B | ATK 8M | ลดดาเมจ 97% + พิษเผาผลาญเลือด 20%/เทิร์น & ฟื้นฟูเลือดตัวเอง 100M ทุก 3 เทิร์น!',
    requirementHintTh: 'ระดับตำนานสูงสุด! ทีม godSSS เต็มขั้น + อุปกรณ์ตีบวก +100 ขึ้นไป',
  },
};

export interface BossDef {
  id: string;
  baseBossId?: string;
  tier?: DungeonTier;
  statMultiplier?: number;
  tierLabelTh?: string;
  stage: number;
  difficulty: BossDifficulty;
  dungeonNameTh: string;
  nameTh: string;
  subtitleTh: string;
  maxHp: number;
  atk: number;
  hasArmor?: boolean;
  armorReductionPct?: number;
  abyssalArmorPct?: number;
  damageReductionPct?: number;
  lifestealPct?: number;
  dispelAtkDebuffPct?: number;
  poisonMaxHpPct?: number;
  selfHealEveryTurns?: number;
  selfHealAmount?: number;
  hasAbyssalDebuffs?: boolean;
  ultimateEveryTurns: number;
  ultimateMultiplier: number;
  rewardCoins: number;
  rewardPotions: number;
  rewardDragonPotions?: number;
  dragonPotionChance?: number;
  rewardSacredPotions?: number;
  sacredPotionChance?: number;
  rewardGodEssence?: number;
  godEssenceChance?: number;
  rewardChronoCrystals?: number;
  chronoCrystalChance?: number;
  rewardCosmicHearts?: number;
  cosmicHeartChance?: number;
  rewardEnhanceStones?: number;
  enhanceStoneChance?: number;
  rewardAdvEnhanceStones?: number;
  advEnhanceStoneChance?: number;
  rewardMaterials?: Partial<Record<MaterialId, number>>;
  rareLandItemLabelTh?: string;
  recommendedAtk: number;
  isEquipmentDungeon?: boolean;
  mechanic?: EquipmentBossMechanic;
  skillTitleTh?: string;
  skillDescTh?: string;
  dropGearTier?: GearTier;
  dropWeaponId?: string;
  dropArmorId?: string;
  mythicGearChance?: number;
}

export interface CropDefinition {
  id: CropId;
  nameTh: string;
  seedNameTh: string;
  descriptionTh: string;
  seedPrice: number;
  sellPrice: number;
  growthSeconds: number;
  accentHex: string;
  softBgHex: string;
  borderHex: string;
}

export interface MaterialDefinition {
  id: MaterialId;
  nameTh: string;
  descriptionTh: string;
  price: number;
}

export interface BuildingDefinition {
  kind: BuildItemKind;
  nameTh: string;
  descriptionTh: string;
  price: number;
  size: 1 | 2;
  category: 'farm' | 'buff' | 'decor';
}

export interface HouseUpgradeConfig {
  currentLevel: number;
  targetLevel: number;
  titleTh: string;
  descriptionTh: string;
  coinCost: number;
  materialsCost: Partial<Record<MaterialId, number>>;
  maxPensUnlocked: number;
  maxBuildingsUnlocked: number;
  incomeBonusPct: number;
  nextIncomeBonusPct: number;
}

export interface MapEntity {
  id: string;
  kind: BuildItemKind;
  row: number;
  col: number;
  size: 1 | 2;
  // Plot-specific state (when kind === 'plot')
  plotStatus?: PlotStatus;
  cropId?: CropId | null;
  wateredAt?: number | null;
  readyAt?: number | null;
  splashNonce?: number;
  // Fruit tree state (when kind === 'tree')
  treeReadyAt?: number | null;
}

export interface PlotData {
  id: number;
  status: PlotStatus;
  cropId: CropId | null;
  wateredAt: number | null;
  readyAt: number | null;
  splashNonce: number;
}

export interface FloatingPopup {
  id: string;
  targetId: string; // entity id or plot key
  text: string;
  tone: 'coin' | 'water' | 'plant' | 'harvest' | 'warn';
}

export type NpcOrderItemKind = 'crop' | 'fruit' | 'animalProduct';

export interface NpcPersona {
  id: string;
  nameTh: string;
  roleTh: string;
  outfitColor: string;
  hairColor: string;
  hat: HatId;
}

export interface NpcCustomerOrder {
  id: string;
  persona: NpcPersona;
  itemKind: NpcOrderItemKind;
  cropId?: CropId;
  productId?: AnimalProductId;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  arrivedAt: number;
  expiresAt: number;
}

export type AscensionMaterialId = 'godEssence' | 'chronoCrystal' | 'cosmicHeart';

export interface AscensionMaterialDef {
  id: AscensionMaterialId;
  nameTh: string;
  nameEn: string;
  descriptionTh: string;
  price: number;
  targetTier: 'godS' | 'godSS' | 'godSSS';
}

export interface AscensionPityState {
  godS: number;
  godSS: number;
  godSSS: number;
}

export interface GameState {
  coins: number;
  potions: number;
  dragonPotions: number;
  sacredPotions: number;
  godEssence: number;
  chronoCrystals: number;
  cosmicHearts: number;
  enhanceStones: number;
  advEnhanceStones: number;
  towerPetBoxes?: number;
  ascensionPity: AscensionPityState;
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  fruitCount: number;
  animalProducts: Record<AnimalProductId, number>;
  materials: Record<MaterialId, number>;
  unlockedSize: number; // Mirror of farmSize (starts at 8, grows by +2 infinitely)
  farmSize: number; // Current farm grid dimension (8 -> 10 -> 12 -> 14 ...)
  expansionLevel: number; // Number of expansions performed (0, 1, 2, ...)
  houseLevel: number; // 1..3
  playerPos: { row: number; col: number };
  mapEntities: MapEntity[];
  plots: PlotData[]; // Kept synced for summary compatibility
  totalHarvestedCount: number;
  totalEarnedCoins: number;
  character: CharacterConfig;
  fatherBreeder: BreederAnimal | null;
  motherBreeder: BreederAnimal | null;
  offspring: OffspringAnimal[];
  selectedPartyIds: string[];
  breedSuccessCount: number;
  breedFailCount: number;
  bossClears: Record<string, number>;
  gearInventory: OwnedGearItem[];
  equippedGear: EquippedGearState;
}

export const STARTER_FARM_SIZE = 8;
export const EXPAND_STEP = 2;
export const MAP_GRID_SIZE = 16; // Legacy baseline reference only (no longer caps expansion)
export const WORLD_COLS = 36;
export const WORLD_ROWS = 16;
export const FRUIT_TREE_INTERVAL_SEC = 15;
export const FRUIT_SELL_PRICE = 35;

export const EXPAND_COST_PLANK = 3;
export const EXPAND_COST_PEG = 3;

export interface ExpansionCost {
  expansionLevel: number;
  currentFarmSize: number;
  nextFarmSize: number;
  planks: number;
  pegs: number;
  coins: number;
}

export function normalizeExpansionNumbers(
  farmSizeRaw: unknown,
  expansionLevelRaw?: unknown
): { farmSize: number; expansionLevel: number } {
  const parsedSize = Number(farmSizeRaw);
  const hasValidSize = Number.isFinite(parsedSize) && parsedSize >= STARTER_FARM_SIZE;
  const parsedLevel = Number(expansionLevelRaw);
  const hasValidLevel = Number.isFinite(parsedLevel) && parsedLevel >= 0;

  if (hasValidLevel && !hasValidSize) {
    const level = Math.floor(parsedLevel);
    return {
      expansionLevel: level,
      farmSize: STARTER_FARM_SIZE + level * EXPAND_STEP,
    };
  }

  const farmSize = hasValidSize ? Math.floor(parsedSize) : STARTER_FARM_SIZE;
  const expansionLevel = hasValidLevel
    ? Math.floor(parsedLevel)
    : Math.max(0, Math.floor((farmSize - STARTER_FARM_SIZE) / EXPAND_STEP));

  return { farmSize, expansionLevel };
}

export function getExpansionCost(
  expansionLevel: number,
  currentFarmSize?: number
): ExpansionCost {
  const safeLevel = Math.max(0, Math.floor(Number(expansionLevel) || 0));
  const safeSize = Math.max(
    STARTER_FARM_SIZE,
    Math.floor(Number(currentFarmSize) || STARTER_FARM_SIZE + safeLevel * EXPAND_STEP)
  );
  return {
    expansionLevel: safeLevel,
    currentFarmSize: safeSize,
    nextFarmSize: safeSize + EXPAND_STEP,
    planks: 3 + safeLevel * 2,
    pegs: 3 + safeLevel * 2,
    coins: 500 * (safeLevel + 1),
  };
}

export const BREEDING_POTION_PRICE = 40;
export const BREEDING_POTION_PACK3_PRICE = 110;
export const DRAGON_POTION_PRICE = 500;
export const SACRED_POTION_PRICE = 2000;

export const GOD_ESSENCE_PRICE = 15000;
export const CHRONO_CRYSTAL_PRICE = 80000;
export const COSMIC_HEART_PRICE = 350000;

export const ASCENSION_MATERIAL_ORDER: AscensionMaterialId[] = [
  'godEssence',
  'chronoCrystal',
  'cosmicHeart',
];

export const ASCENSION_MATERIALS: Record<AscensionMaterialId, AscensionMaterialDef> = {
  godEssence: {
    id: 'godEssence',
    nameTh: 'แก่นแท้เทพเจ้า',
    nameEn: 'God Essence',
    descriptionTh: 'ใช้หลอมรวม God Lv.10+ 2 ตัว ลุ้นจุติ godS (15% · การันตีครั้งที่ 16)',
    price: GOD_ESSENCE_PRICE,
    targetTier: 'godS',
  },
  chronoCrystal: {
    id: 'chronoCrystal',
    nameTh: 'ผลึกแห่งกาลเวลา',
    nameEn: 'Chrono Crystal',
    descriptionTh: 'ใช้หลอมรวม godS Lv.10+ 2 ตัว ลุ้นวิวัฒนาการ godSS (10% · การันตีครั้งที่ 16)',
    price: CHRONO_CRYSTAL_PRICE,
    targetTier: 'godSS',
  },
  cosmicHeart: {
    id: 'cosmicHeart',
    nameTh: 'หัวใจจักรวาล',
    nameEn: 'Cosmic Heart',
    descriptionTh: 'ใช้หลอมรวม godSS Lv.10+ 2 ตัว ลุ้นจุติสูงสุด godSSS (5% · การันตีครั้งที่ 16)',
    price: COSMIC_HEART_PRICE,
    targetTier: 'godSSS',
  },
};

export const LEGENDARY_BREED_MIN_LEVEL = 5;
export const LEGENDARY_BREED_CHANCE = 25;
export const GOD_BREED_MIN_LEVEL = 10;
export const GOD_BREED_CHANCE = 10;

export const ASCENSION_MIN_LEVEL = 10;
export const ASCENSION_PITY_MAX = 15;
export const GOD_S_BREED_CHANCE = 15;
export const GOD_SS_BREED_CHANCE = 10;
export const GOD_SSS_BREED_CHANCE = 5;

export function normalizeRarity(raw?: string | null): AnimalRarity {
  if (!raw) return 'Common';
  const r = raw.trim();
  const lower = r.toLowerCase();
  if (lower === 'godsss') return 'godSSS';
  if (lower === 'godss') return 'godSS';
  if (lower === 'gods') return 'godS';
  if (lower === 'god' || r === 'เทพเจ้า') return 'God';
  if (lower === 'legendary' || r === 'ตำนาน') return 'Legendary';
  if (lower === 'rare' || r === 'หายาก') return 'Rare';
  return 'Common';
}

export const RARITY_META: Record<AnimalRarity, RarityMeta> = {
  Common: {
    id: 'Common',
    labelTh: 'Common (ทั่วไป)',
    shortLabel: 'Common',
    atkRangeLabel: 'ATK 10-50',
    hpRangeLabel: 'HP 50-150',
    badgeClass: 'border border-stone-300 bg-white text-stone-700',
    cardClass: 'border-[#E6DAC8] bg-white',
    textClass: 'text-stone-700',
  },
  Rare: {
    id: 'Rare',
    labelTh: 'Rare (กลายพันธุ์)',
    shortLabel: 'Rare',
    atkRangeLabel: 'ATK 60-150',
    hpRangeLabel: 'HP 200-500',
    badgeClass: 'border border-sky-300 bg-sky-100 text-sky-900',
    cardClass: 'border-sky-300 bg-sky-50/70',
    textClass: 'text-sky-700',
  },
  Legendary: {
    id: 'Legendary',
    labelTh: 'Legendary (ตำนาน)',
    shortLabel: 'Legendary',
    atkRangeLabel: 'ATK 300-800',
    hpRangeLabel: 'HP 1,000-3,000',
    badgeClass:
      'border border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-100 to-amber-200 text-amber-950 shadow-xs',
    cardClass:
      'border-amber-400 bg-gradient-to-br from-amber-50 via-[#FFFBEB] to-yellow-50 shadow-sm',
    textClass: 'text-amber-700',
  },
  God: {
    id: 'God',
    labelTh: 'God (เทพเจ้า)',
    shortLabel: 'God',
    atkRangeLabel: 'ATK 1,500-5,000',
    hpRangeLabel: 'HP 8,000-20,000',
    badgeClass:
      'border border-rose-500 bg-gradient-to-r from-rose-600 via-amber-500 to-fuchsia-600 text-white shadow-sm',
    cardClass:
      'border-2 border-rose-400 bg-gradient-to-br from-rose-50 via-amber-50 to-fuchsia-50 shadow-md',
    textClass: 'text-rose-700',
  },
  godS: {
    id: 'godS',
    labelTh: 'godS (เทพสายฟ้าทองคำ)',
    shortLabel: 'godS',
    atkRangeLabel: 'ATK 10,000-25,000',
    hpRangeLabel: 'HP 50,000-120,000',
    badgeClass:
      'border border-yellow-300 bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-amber-950 shadow-sm font-extrabold',
    cardClass:
      'border-2 border-amber-400 bg-gradient-to-br from-yellow-50 via-amber-50 to-orange-50 shadow-md ring-1 ring-yellow-300/70',
    textClass: 'text-amber-700',
  },
  godSS: {
    id: 'godSS',
    labelTh: 'godSS (เทพม่วงจักรวาล)',
    shortLabel: 'godSS',
    atkRangeLabel: 'ATK 60,000-150,000',
    hpRangeLabel: 'HP 300,000-800,000',
    badgeClass:
      'border border-violet-300 bg-gradient-to-r from-violet-700 via-purple-600 to-indigo-700 text-white shadow-sm font-extrabold',
    cardClass:
      'border-2 border-purple-400 bg-gradient-to-br from-purple-50 via-violet-50 to-indigo-50 shadow-md ring-1 ring-purple-300/70',
    textClass: 'text-purple-800',
  },
  godSSS: {
    id: 'godSSS',
    labelTh: 'godSSS (มหาเทพคอสมิกรุ้ง)',
    shortLabel: 'godSSS',
    atkRangeLabel: 'ATK 500,000-1,200,000',
    hpRangeLabel: 'HP 3,000,000-8,000,000',
    badgeClass:
      'border border-white/80 bg-gradient-to-r from-rose-500 via-amber-400 via-emerald-400 to-violet-600 text-white shadow-md font-extrabold',
    cardClass:
      'border-2 border-fuchsia-400 bg-gradient-to-br from-rose-50 via-amber-50 to-cyan-50 shadow-lg ring-2 ring-fuchsia-300/60',
    textClass: 'text-fuchsia-800',
  },
};

export const PASSIVE_SKILLS: Record<PassiveSkillId, PassiveSkillDef> = {
  crit_double: {
    id: 'crit_double',
    nameTh: 'คมเขี้ยวคริติคอล',
    descriptionTh: 'โอกาส 35% โจมตีติดคริติคอลแรง 2 เท่า (×2.0)',
    tier: 'Legendary',
  },
  regen_turn: {
    id: 'regen_turn',
    nameTh: 'กายาอมตะ',
    descriptionTh: 'ฟื้นฟูเลือดตัวเอง +8% ของ Max HP ทุกเทิร์น',
    tier: 'Legendary',
  },
  ember_thorns: {
    id: 'ember_thorns',
    nameTh: 'เกราะเปลวเพลิง',
    descriptionTh: 'ลดดาเมจที่โดน 20% และสะท้อนไฟ 15% ATK กลับใส่บอส',
    tier: 'Legendary',
  },
  god_crit_fury: {
    id: 'god_crit_fury',
    nameTh: 'พิพากษาสุริยัน',
    descriptionTh: 'โอกาส 50% คริติคอล 2.5 เท่า และเพิ่มพลังโจมตีให้ทีม +15%',
    tier: 'God',
  },
  god_immortal_regen: {
    id: 'god_immortal_regen',
    nameTh: 'พรแห่งนิรันดร์',
    descriptionTh: 'ฟื้นฟูเลือดตัวเอง +15% และฟื้นฟูเพื่อนร่วมทีม +5% ทุกเทิร์น',
    tier: 'God',
  },
  gods_thunder_pierce: {
    id: 'gods_thunder_pierce',
    nameTh: 'สายฟ้าทลายเกราะ',
    descriptionTh: 'โจมตีทะลุเกราะบอส 50% (ตีบอสมีเกราะแรง +50%) และมีโอกาสติดคริติคอล 3 เท่า (×3.0)',
    tier: 'godS',
  },
  godss_cosmic_drain: {
    id: 'godss_cosmic_drain',
    nameTh: 'คลื่นจักรวาลดูดพลัง',
    descriptionTh: 'โจมตีหมู่โดนบอสพร้อมลดพลังโจมตีบอส -20% และฟื้นฟูเลือดทั้งทีม +10% ทุกเทิร์น',
    tier: 'godSS',
  },
  godsss_omni_double: {
    id: 'godsss_omni_double',
    nameTh: 'พิพากษาคอสมิกอนันต์',
    descriptionTh: 'โจมตีเบิ้ล 2 ครั้งรวดทุกเทิร์น เจาะเกราะบอส 100% และเพิ่มเงินรางวัลดันเจียน +100%',
    tier: 'godSSS',
  },
};

export const CROP_ORDER: CropId[] = ['carrot', 'corn', 'tomato'];

export const CROPS: Record<CropId, CropDefinition> = {
  carrot: {
    id: 'carrot',
    nameTh: 'แครอท',
    seedNameTh: 'เมล็ดแครอท',
    descriptionTh: 'โตไว ปลูกง่าย สีส้มกรอบอร่อย',
    seedPrice: 10,
    sellPrice: 25,
    growthSeconds: 8,
    accentHex: '#EA580C',
    softBgHex: '#FFF4ED',
    borderHex: '#FDBA74',
  },
  corn: {
    id: 'corn',
    nameTh: 'ข้าวโพด',
    seedNameTh: 'เมล็ดข้าวโพด',
    descriptionTh: 'ฝักสีทองหวานฉ่ำ ให้ผลตอบแทนดี',
    seedPrice: 25,
    sellPrice: 60,
    growthSeconds: 14,
    accentHex: '#CA8A04',
    softBgHex: '#FEFCE8',
    borderHex: '#FDE047',
  },
  tomato: {
    id: 'tomato',
    nameTh: 'มะเขือเทศ',
    seedNameTh: 'เมล็ดมะเขือเทศ',
    descriptionTh: 'ผลสีแดงสดฉ่ำ กำไรงามที่สุดในฟาร์ม',
    seedPrice: 45,
    sellPrice: 110,
    growthSeconds: 20,
    accentHex: '#DC2626',
    softBgHex: '#FEF2F2',
    borderHex: '#FCA5A5',
  },
};

export const MATERIAL_ORDER: MaterialId[] = ['plank', 'peg', 'nail', 'stone', 'hammer'];

export const MATERIALS: Record<MaterialId, MaterialDefinition> = {
  plank: {
    id: 'plank',
    nameTh: 'ไม้กระดาน',
    descriptionTh: 'ใช้ขยายพื้นที่ฟาร์มและอัปเกรดบ้าน',
    price: 15,
  },
  peg: {
    id: 'peg',
    nameTh: 'หมุดปักเขต',
    descriptionTh: 'ใช้คู่กับไม้กระดานเพื่อปลดล็อกพื้นที่เพิ่มทีละแถว',
    price: 15,
  },
  nail: {
    id: 'nail',
    nameTh: 'ตะปู',
    descriptionTh: 'วัสดุพิเศษสำหรับก่อสร้างและอัปเกรดบ้านฟาร์ม',
    price: 20,
  },
  stone: {
    id: 'stone',
    nameTh: 'หินแกรนิต',
    descriptionTh: 'วัสดุก่อสร้างจาก NPC สำหรับอัปเกรดบ้าน Lv.2–3',
    price: 40,
  },
  hammer: {
    id: 'hammer',
    nameTh: 'ค้อนทองช่างไม้',
    descriptionTh: 'เครื่องมือพิเศษจาก NPC สำหรับอัปเกรดบ้าน Lv.3',
    price: 90,
  },
};

export const NPC_SPAWN_INTERVAL_SEC = 20;
export const NPC_WAIT_DURATION_SEC = 45;

export const NPC_PERSONAS: NpcPersona[] = [
  {
    id: 'auntie-jam',
    nameTh: 'ป้าแจ่ม',
    roleTh: 'แม่ครัวประจำหมู่บ้าน',
    outfitColor: '#EA580C',
    hairColor: '#5C3A21',
    hat: 'flower',
  },
  {
    id: 'uncle-somchai',
    nameTh: 'ลุงสมชาย',
    roleTh: 'ช่างไม้ใจดี',
    outfitColor: '#2563EB',
    hairColor: '#475569',
    hat: 'straw',
  },
  {
    id: 'sister-fah',
    nameTh: 'พี่ฟ้า',
    roleTh: 'เจ้าของร้านขนม',
    outfitColor: '#DB2777',
    hairColor: '#3B2314',
    hat: 'cat',
  },
  {
    id: 'traveler-ken',
    nameTh: 'พี่เคน',
    roleTh: 'นักเดินทางสายฟาร์ม',
    outfitColor: '#059669',
    hairColor: '#1E293B',
    hat: 'none',
  },
];

export const NPC_BONUS_MATERIALS: Array<{ id: MaterialId; weight: number }> = [
  { id: 'plank', weight: 35 },
  { id: 'nail', weight: 30 },
  { id: 'peg', weight: 25 },
  { id: 'stone', weight: 10 },
];

export const BUILDING_ORDER: BuildItemKind[] = [
  'plot',
  'tree',
  'pen',
  'windmill',
  'fountain',
  'shrine',
  'warehouse',
  'fence_wood',
  'fence_gold',
  'lamp',
  'house',
];

export const BUILDINGS: Record<BuildItemKind, BuildingDefinition> = {
  plot: {
    kind: 'plot',
    nameTh: 'แปลงผัก',
    descriptionTh: 'ขนาด 1×1 · สำหรับปลูกแครอท ข้าวโพด มะเขือเทศ',
    price: 20,
    size: 1,
    category: 'farm',
  },
  tree: {
    kind: 'tree',
    nameTh: 'ต้นไม้ผล',
    descriptionTh: 'ขนาด 1×1 · ออกผลให้เก็บได้ทุก 15 วิโดยไม่ต้องปลูกใหม่',
    price: 100,
    size: 1,
    category: 'farm',
  },
  pen: {
    kind: 'pen',
    nameTh: 'คอกสัตว์เลี้ยง',
    descriptionTh: 'ขนาด 2×2 · เพิ่มที่เลี้ยงสัตว์ (ปลดล็อกเพิ่มตามเลเวลบ้าน)',
    price: 150,
    size: 2,
    category: 'farm',
  },
  windmill: {
    kind: 'windmill',
    nameTh: 'โรงสีแปรรูป',
    descriptionTh: 'เพิ่มราคาขายผักทั้งหมดในฟาร์ม +20% (ซ้อนทับได้)',
    price: 300,
    size: 1,
    category: 'buff',
  },
  fountain: {
    kind: 'fountain',
    nameTh: 'บ่อน้ำพุศักดิ์สิทธิ์',
    descriptionTh: 'ลดเวลาโตของผักและต้นไม้ลง 25% ต่อบ่อ',
    price: 400,
    size: 1,
    category: 'buff',
  },
  shrine: {
    kind: 'shrine',
    nameTh: 'รูปปั้นเทพเจ้าสัตว์เลี้ยง',
    descriptionTh: 'เพิ่มค่าพลัง ATK และ HP ให้สัตว์เลี้ยงทุกตัว +15%',
    price: 500,
    size: 1,
    category: 'buff',
  },
  warehouse: {
    kind: 'warehouse',
    nameTh: 'โกดังเก็บของ',
    descriptionTh: 'เพิ่มโบนัสไอเทมพิเศษจากลูกค้า NPC เป็น 2 เท่า',
    price: 350,
    size: 1,
    category: 'buff',
  },
  fence_wood: {
    kind: 'fence_wood',
    nameTh: 'รั้วไม้',
    descriptionTh: 'ของตกแต่งวางกั้นแนวสวนและคอกสัตว์สุดอบอุ่น',
    price: 30,
    size: 1,
    category: 'decor',
  },
  fence_gold: {
    kind: 'fence_gold',
    nameTh: 'รั้วทองคำ',
    descriptionTh: 'รั้วทองคำหรูหราสำหรับตกแต่งฟาร์มระดับเศรษฐี',
    price: 120,
    size: 1,
    category: 'decor',
  },
  lamp: {
    kind: 'lamp',
    nameTh: 'โคมไฟสวน',
    descriptionTh: 'ของตกแต่งโคมไฟเรืองแสงอบอุ่นสวยงาม',
    price: 60,
    size: 1,
    category: 'decor',
  },
  house: {
    kind: 'house',
    nameTh: 'บ้านฟาร์ม',
    descriptionTh: 'ขนาด 2×2 · คลิกที่บ้านเพื่ออัปเกรดไม่จำกัดเลเวล',
    price: 0,
    size: 2,
    category: 'farm',
  },
};

export function getHouseMaxPens(houseLevel: number): number {
  const lvl = Math.max(1, Math.floor(Number(houseLevel) || 1));
  if (lvl === 1) return 1;
  if (lvl === 2) return 3;
  return 6 + (lvl - 3) * 2;
}

export function getHouseMaxBuildings(houseLevel: number): number {
  const lvl = Math.max(1, Math.floor(Number(houseLevel) || 1));
  return 10 + (lvl - 1) * 6;
}

export function getHouseIncomeBonusPct(houseLevel: number): number {
  const lvl = Math.max(1, Math.floor(Number(houseLevel) || 1));
  return lvl * 5;
}

export function getHouseIncomeMultiplier(houseLevel: number): number {
  return Math.round((1 + getHouseIncomeBonusPct(houseLevel) / 100) * 100) / 100;
}

export interface HouseVisualTierInfo {
  milestoneTier: number;
  tierNameTh: string;
  roofPaletteLabel: string;
  hasAura: boolean;
}

const HOUSE_MILESTONE_NAMES: string[] = [
  'บ้านไม้ฟาร์มอบอุ่น',
  'คฤหาสน์ไพลินราชันย์ (ออร่าทองคำ)',
  'ปราสาทอเมทิสต์มนตรา (ออร่าม่วงทอง)',
  'วิหารฟีนิกซ์ทับทิม (ออร่าเพลิงสุริยัน)',
  'พระราชวังทองคำสวรรค์ (ออร่าสว่างนิรันดร์)',
  'มหาวิหารคอสมิกรุ้งอนันต์ (ออร่าสายรุ้ง)',
];

export function getHouseVisualTierInfo(houseLevel: number): HouseVisualTierInfo {
  const lvl = Math.max(1, Math.floor(Number(houseLevel) || 1));
  if (lvl < 5) {
    return {
      milestoneTier: 0,
      tierNameTh:
        lvl === 1
          ? 'กระท่อมไม้เริ่มต้น'
          : lvl === 2
          ? 'บ้านไม้สองชั้น'
          : 'คฤหาสน์หลังคามรกต',
      roofPaletteLabel:
        lvl === 1 ? 'หลังคาไม้ส้ม' : lvl === 2 ? 'หลังคาเทอร์ราคอตตา' : 'หลังคามรกตทอง',
      hasAura: false,
    };
  }
  const milestone = Math.floor(lvl / 5);
  const paletteIdx = ((milestone - 1) % (HOUSE_MILESTONE_NAMES.length - 1)) + 1;
  return {
    milestoneTier: milestone,
    tierNameTh: HOUSE_MILESTONE_NAMES[paletteIdx],
    roofPaletteLabel: `วิวัฒนาการขั้นที่ ${milestone} (ทุก 5 เลเวล)`,
    hasAura: true,
  };
}

export function getHouseUpgradeConfig(currentLevelRaw: number): HouseUpgradeConfig {
  const currentLevel = Math.max(1, Math.floor(Number(currentLevelRaw) || 1));
  const targetLevel = currentLevel + 1;
  const maxPensUnlocked = getHouseMaxPens(targetLevel);
  const maxBuildingsUnlocked = getHouseMaxBuildings(targetLevel);
  const incomeBonusPct = getHouseIncomeBonusPct(currentLevel);
  const nextIncomeBonusPct = getHouseIncomeBonusPct(targetLevel);

  if (targetLevel === 2) {
    return {
      currentLevel,
      targetLevel,
      titleTh: 'บ้านไม้สองชั้นอบอุ่น (Lv.2)',
      descriptionTh:
        'เพิ่มโบนัสรายได้ฟาร์มเป็น +10% ปลดล็อกคอกสัตว์ 3 คอก และวางสิ่งปลูกสร้างได้ 16 ชิ้น',
      coinCost: 150,
      materialsCost: { plank: 4, nail: 2, peg: 2 },
      maxPensUnlocked,
      maxBuildingsUnlocked,
      incomeBonusPct,
      nextIncomeBonusPct,
    };
  }

  if (targetLevel === 3) {
    return {
      currentLevel,
      targetLevel,
      titleTh: 'คฤหาสน์ฟาร์มมรกต (Lv.3)',
      descriptionTh:
        'เพิ่มโบนัสรายได้ฟาร์มเป็น +15% ปลดล็อกคอกสัตว์ 6 คอก และวางสิ่งปลูกสร้างได้ 22 ชิ้น',
      coinCost: 350,
      materialsCost: { plank: 6, nail: 4, peg: 3 },
      maxPensUnlocked,
      maxBuildingsUnlocked,
      incomeBonusPct,
      nextIncomeBonusPct,
    };
  }

  const step = targetLevel - 3;
  const coinCost = Math.round(350 + step * 350 + Math.pow(step, 1.35) * 180);
  const plank = 6 + step * 2;
  const nail = 4 + Math.floor(step * 1.5);
  const peg = 3 + Math.floor(step * 1.5);
  const isMilestone = targetLevel % 5 === 0;
  const tierInfo = getHouseVisualTierInfo(targetLevel);

  return {
    currentLevel,
    targetLevel,
    titleTh: isMilestone
      ? `วิวัฒนาการบ้าน Lv.${targetLevel} — ${tierInfo.tierNameTh}`
      : `อัปเกรดบ้านฟาร์ม Lv.${targetLevel}`,
    descriptionTh: isMilestone
      ? `เปลี่ยนสีหลังคา & เปิดออร่าใหม่สุดอลังการ! รายได้ฟาร์ม +${nextIncomeBonusPct}% · คอกสัตว์สูงสุด ${maxPensUnlocked} คอก · สิ่งปลูกสร้าง ${maxBuildingsUnlocked} ชิ้น`
      : `เพิ่มโบนัสรายได้จากฟาร์มเป็น +${nextIncomeBonusPct}% · คอกสัตว์สูงสุด ${maxPensUnlocked} คอก · สิ่งปลูกสร้าง ${maxBuildingsUnlocked} ชิ้น`,
    coinCost,
    materialsCost: { plank, nail, peg },
    maxPensUnlocked,
    maxBuildingsUnlocked,
    incomeBonusPct,
    nextIncomeBonusPct,
  };
}

export const HOUSE_MAX_PENS: Record<number, number> = {
  1: 1,
  2: 3,
  3: 6,
};

export const HOUSE_UPGRADES: Record<number, HouseUpgradeConfig> = {
  2: getHouseUpgradeConfig(1),
  3: getHouseUpgradeConfig(2),
};

export interface WorldLayout {
  farmSize: number;
  expansionLevel: number;
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
  ranchStartCol: number;
  ranchEndCol: number;
  dungeonStartCol: number;
  dungeonEndCol: number;
  roadMinCol: number;
  roadMaxCol: number;
  worldMinRow: number;
  worldMaxRow: number;
  worldMinCol: number;
  worldMaxCol: number;
  worldCols: number;
  worldRows: number;
  ranchPavilion: { row: number; col: number; size: number };
  marketStall: { row: number; col: number; size: number };
  dungeonPortal: { row: number; col: number; size: number };
  npcStartCol: number;
}

export function getUnlockedBounds(farmSize: number): {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
} {
  const safeSize = Math.max(STARTER_FARM_SIZE, Math.floor(Number(farmSize) || STARTER_FARM_SIZE));
  const extra = safeSize - STARTER_FARM_SIZE;
  const growBefore = Math.floor(extra / 2);
  const growAfter = Math.ceil(extra / 2);
  return {
    minRow: 4 - growBefore,
    maxRow: 11 + growAfter,
    minCol: 4 - growBefore,
    maxCol: 11 + growAfter,
  };
}

export function getWorldLayout(farmSize: number): WorldLayout {
  const safeSize = Math.max(STARTER_FARM_SIZE, Math.floor(Number(farmSize) || STARTER_FARM_SIZE));
  const expansionLevel = Math.max(0, Math.floor((safeSize - STARTER_FARM_SIZE) / EXPAND_STEP));
  const { minRow, maxRow, minCol, maxCol } = getUnlockedBounds(safeSize);

  // Keep Ranch & Dungeon at classic cols 16..35 until farm east edge approaches col 15, then shift smoothly east
  const ranchStartCol = Math.max(16, maxCol + 2);
  const ranchEndCol = ranchStartCol + 9;
  const dungeonStartCol = ranchStartCol + 10;
  const dungeonEndCol = dungeonStartCol + 9;

  const worldMinRow = Math.min(0, minRow - 2);
  const worldMaxRow = Math.max(15, maxRow + 2);
  const worldMinCol = Math.min(0, minCol - 2);
  const worldMaxCol = dungeonEndCol;

  return {
    farmSize: safeSize,
    expansionLevel,
    minRow,
    maxRow,
    minCol,
    maxCol,
    ranchStartCol,
    ranchEndCol,
    dungeonStartCol,
    dungeonEndCol,
    roadMinCol: 4,
    roadMaxCol: dungeonEndCol - 2,
    worldMinRow,
    worldMaxRow,
    worldMinCol,
    worldMaxCol,
    worldCols: worldMaxCol - worldMinCol + 1,
    worldRows: worldMaxRow - worldMinRow + 1,
    ranchPavilion: { row: 4, col: ranchStartCol + 4, size: 2 },
    marketStall: { row: 5, col: dungeonStartCol + 1, size: 1 },
    dungeonPortal: { row: 4, col: dungeonStartCol + 5, size: 2 },
    npcStartCol: dungeonEndCol - 1,
  };
}

export function isTileUnlocked(row: number, col: number, farmSize: number): boolean {
  const b = getUnlockedBounds(farmSize);
  return row >= b.minRow && row <= b.maxRow && col >= b.minCol && col <= b.maxCol;
}

export function isFixedWorldLandmark(row: number, col: number, farmSize: number): boolean {
  const layout = getWorldLayout(farmSize);
  const inPavilion =
    row >= layout.ranchPavilion.row &&
    row < layout.ranchPavilion.row + layout.ranchPavilion.size &&
    col >= layout.ranchPavilion.col &&
    col < layout.ranchPavilion.col + layout.ranchPavilion.size;
  const inStall = row === layout.marketStall.row && col === layout.marketStall.col;
  const inPortal =
    row >= layout.dungeonPortal.row &&
    row < layout.dungeonPortal.row + layout.dungeonPortal.size &&
    col >= layout.dungeonPortal.col &&
    col < layout.dungeonPortal.col + layout.dungeonPortal.size;
  return inPavilion || inStall || inPortal;
}

export function isTileWalkable(row: number, col: number, farmSize: number): boolean {
  const layout = getWorldLayout(farmSize);
  if (
    row < layout.worldMinRow ||
    row > layout.worldMaxRow ||
    col < layout.worldMinCol ||
    col > layout.worldMaxCol
  ) {
    return false;
  }
  // Left Zone: unlocked infinite farm grid
  if (isTileUnlocked(row, col, farmSize)) return true;
  // Connecting scenic road from farm plaza through ranch to dungeon plaza
  if (row >= 6 && row <= 8 && col >= layout.roadMinCol && col <= layout.roadMaxCol) {
    return true;
  }
  // Middle Zone: Animal Ranch meadow
  if (
    col >= layout.ranchStartCol &&
    col <= layout.ranchEndCol &&
    row >= 3 &&
    row <= 12
  ) {
    return true;
  }
  // Right Zone: NPC Market & Dungeon entrance plaza
  if (
    col >= layout.dungeonStartCol &&
    col <= layout.dungeonEndCol - 1 &&
    row >= 3 &&
    row <= 12
  ) {
    return true;
  }
  return false;
}

export const SPECIES_ORDER: AnimalSpeciesId[] = ['pig', 'sheep', 'chick', 'cow', 'bunny'];
export const LEGENDARY_SPECIES_ORDER: AnimalSpeciesId[] = ['fire_dragon', 'phoenix', 'qilin'];
export const GOD_SPECIES_ORDER: AnimalSpeciesId[] = ['sun_god', 'primal_beast'];
export const GOD_S_SPECIES_ORDER: AnimalSpeciesId[] = ['lightning_sovereign'];
export const GOD_SS_SPECIES_ORDER: AnimalSpeciesId[] = ['cosmic_emperor'];
export const GOD_SSS_SPECIES_ORDER: AnimalSpeciesId[] = ['astral_deity'];

export const FUSION_SOURCE_ORDER: AnimalRarity[] = [
  'Common',
  'Rare',
  'Legendary',
  'God',
  'godS',
  'godSS',
];

export const FUSION_NEXT_TIER: Partial<Record<AnimalRarity, AnimalRarity>> = {
  Common: 'Rare',
  Rare: 'Legendary',
  Legendary: 'God',
  God: 'godS',
  godS: 'godSS',
  godSS: 'godSSS',
};

export function getNextFusionTier(
  rarity: AnimalRarity | string | undefined
): AnimalRarity | null {
  const normalized = normalizeRarity(rarity);
  return FUSION_NEXT_TIER[normalized] ?? null;
}

export function getSpeciesPoolForTier(tier: AnimalRarity): AnimalSpeciesId[] {
  if (tier === 'godSSS') return GOD_SSS_SPECIES_ORDER;
  if (tier === 'godSS') return GOD_SS_SPECIES_ORDER;
  if (tier === 'godS') return GOD_S_SPECIES_ORDER;
  if (tier === 'God') return GOD_SPECIES_ORDER;
  if (tier === 'Legendary') return LEGENDARY_SPECIES_ORDER;
  return SPECIES_ORDER;
}

const FUSION_PREFIXES = ['น้อง', 'จิ๋ว', 'สายฟ้า', 'ดาวน้อย', 'ออร่า'];

export function createFusedPetForTier(
  targetTier: AnimalRarity,
  petNumber: number,
  parents: OffspringAnimal[],
  nowMs: number = Date.now(),
  nonce: number = 0
): OffspringAnimal {
  const pool = getSpeciesPoolForTier(targetTier);
  const species = pool[Math.floor(Math.random() * pool.length)];
  const sDef = ANIMAL_SPECIES[species];

  const rollRange = (min: number, max: number) =>
    Math.round(min + Math.random() * (max - min));

  let maxHp = 100;
  let atk = 30;
  let def = 8;
  let passiveSkill: PassiveSkillId | undefined = sDef.defaultPassive;

  if (targetTier === 'Rare') {
    maxHp = rollRange(220, 500);
    atk = rollRange(65, 150);
    def = rollRange(14, 24);
    passiveSkill = undefined;
  } else if (targetTier === 'Legendary') {
    maxHp = rollRange(1000, 3000);
    atk = rollRange(300, 800);
    def = rollRange(32, 52);
    const legPassives: PassiveSkillId[] = ['crit_double', 'regen_turn', 'ember_thorns'];
    passiveSkill =
      sDef.defaultPassive ?? legPassives[Math.floor(Math.random() * legPassives.length)];
  } else if (targetTier === 'God') {
    maxHp = rollRange(8000, 20000);
    atk = rollRange(1500, 5000);
    def = rollRange(110, 150);
    const godPassives: PassiveSkillId[] = ['god_crit_fury', 'god_immortal_regen'];
    passiveSkill =
      sDef.defaultPassive ?? godPassives[Math.floor(Math.random() * godPassives.length)];
  } else if (targetTier === 'godS') {
    maxHp = rollRange(50000, 120000);
    atk = rollRange(10000, 25000);
    def = rollRange(280, 360);
    passiveSkill = sDef.defaultPassive ?? 'gods_thunder_pierce';
  } else if (targetTier === 'godSS') {
    maxHp = rollRange(300000, 800000);
    atk = rollRange(60000, 150000);
    def = rollRange(850, 1150);
    passiveSkill = sDef.defaultPassive ?? 'godss_cosmic_drain';
  } else if (targetTier === 'godSSS') {
    maxHp = rollRange(3000000, 8000000);
    atk = rollRange(500000, 1200000);
    def = rollRange(2800, 3800);
    passiveSkill = sDef.defaultPassive ?? 'godsss_omni_double';
  } else {
    maxHp = rollRange(60, 150);
    atk = rollRange(15, 50);
    def = rollRange(5, 12);
    passiveSkill = undefined;
  }

  const fatherSpecies = parents[0]?.species ?? species;
  const motherSpecies = parents[1]?.species ?? species;
  const prefix =
    targetTier === 'Rare' || targetTier === 'Common'
      ? FUSION_PREFIXES[Math.floor(Math.random() * FUSION_PREFIXES.length)]
      : '';

  return {
    id: `pet-fuse-${nowMs}-${nonce}-${petNumber}`,
    name: `${prefix}${sDef.nameTh} #${petNumber}`,
    species,
    fatherSpecies,
    motherSpecies,
    rarity: targetTier,
    ...(passiveSkill ? { passiveSkill } : {}),
    level: 1,
    origin: 'bred',
    productReadyAt: nowMs + PET_PRODUCTION_SECONDS_BY_LEVEL[1] * 1000,
    hp: maxHp,
    maxHp,
    atk,
    def,
    wins: 0,
    createdAt: nowMs,
  };
}

export interface FarmBuildingBuffs {
  windmillCount: number;
  fountainCount: number;
  shrineCount: number;
  warehouseCount: number;
  houseIncomePct: number;
  houseIncomeMultiplier: number;
  windmillBonusPct: number;
  petGodMultiplier: number;
  cropSellMultiplier: number;
  growthTimeMultiplier: number;
  growthReductionPct: number;
  petStatMultiplier: number;
  petStatBonusPct: number;
  npcBonusMultiplier: number;
}

export function getFarmBuildingBuffs(
  mapEntities: MapEntity[] = [],
  houseLevel: number = 1,
  offspring: OffspringAnimal[] = []
): FarmBuildingBuffs {
  let windmillCount = 0;
  let fountainCount = 0;
  let shrineCount = 0;
  let warehouseCount = 0;

  for (const ent of mapEntities) {
    if (ent.kind === 'windmill') windmillCount += 1;
    else if (ent.kind === 'fountain') fountainCount += 1;
    else if (ent.kind === 'shrine') shrineCount += 1;
    else if (ent.kind === 'warehouse') warehouseCount += 1;
  }

  let petGodBonus = 0;
  for (const pet of offspring) {
    const r = normalizeRarity(pet.rarity);
    if (r === 'godS') petGodBonus += 0.5;
    else if (r === 'godSS') petGodBonus += 2.0;
    else if (r === 'godSSS') petGodBonus += 5.0;
  }

  const houseIncomePct = getHouseIncomeBonusPct(houseLevel);
  const houseIncomeMultiplier = Math.round((1 + houseIncomePct / 100) * 100) / 100;
  const windmillBonusPct = windmillCount * 20;
  const cropSellMultiplier =
    Math.round((1 + petGodBonus + windmillCount * 0.2 + houseIncomePct / 100) * 100) / 100;
  const growthTimeMultiplier =
    fountainCount > 0 ? Math.max(0.25, Math.pow(0.75, fountainCount)) : 1;
  const growthReductionPct = Math.round((1 - growthTimeMultiplier) * 100);
  const petStatBonusPct = shrineCount * 15;
  const petStatMultiplier = Math.round((1 + shrineCount * 0.15) * 100) / 100;
  const npcBonusMultiplier = warehouseCount > 0 ? 2 : 1;

  return {
    windmillCount,
    fountainCount,
    shrineCount,
    warehouseCount,
    houseIncomePct,
    houseIncomeMultiplier,
    windmillBonusPct,
    petGodMultiplier: Math.round((1 + petGodBonus) * 100) / 100,
    cropSellMultiplier,
    growthTimeMultiplier,
    growthReductionPct,
    petStatMultiplier,
    petStatBonusPct,
    npcBonusMultiplier,
  };
}

export function getFarmCropSellMultiplier(
  offspring: OffspringAnimal[],
  mapEntities: MapEntity[] = [],
  houseLevel: number = 1
): number {
  return getFarmBuildingBuffs(mapEntities, houseLevel, offspring).cropSellMultiplier;
}

export function getCropSellPriceWithBonus(
  baseSellPrice: number,
  cropMultiplier: number
): number {
  return Math.max(baseSellPrice, Math.round(baseSellPrice * cropMultiplier));
}

export const ANIMAL_PRODUCT_ORDER: AnimalProductId[] = [
  'egg',
  'milk',
  'wool',
  'truffle',
  'fluff',
  'dragon_scale',
  'god_dust',
];

export const ANIMAL_PRODUCTS: Record<AnimalProductId, AnimalProductDef> = {
  egg: {
    id: 'egg',
    nameTh: 'ไข่ไก่สด',
    sellPrice: 30,
    speciesNameTh: 'ไก่น้อยทอง',
  },
  milk: {
    id: 'milk',
    nameTh: 'นมวัวสด',
    sellPrice: 45,
    speciesNameTh: 'วัวนมจอมพลัง',
  },
  wool: {
    id: 'wool',
    nameTh: 'ขนแกะนุ่ม',
    sellPrice: 40,
    speciesNameTh: 'แกะขนปุย',
  },
  truffle: {
    id: 'truffle',
    nameTh: 'เห็ดทรัฟเฟิล',
    sellPrice: 55,
    speciesNameTh: 'หมูชมพู',
  },
  fluff: {
    id: 'fluff',
    nameTh: 'ขนปุยนำโชค',
    sellPrice: 45,
    speciesNameTh: 'กระต่ายสายฟ้า',
  },
  dragon_scale: {
    id: 'dragon_scale',
    nameTh: 'เกล็ดมังกร',
    sellPrice: 350,
    speciesNameTh: 'สัตว์ระดับ Legendary',
  },
  god_dust: {
    id: 'god_dust',
    nameTh: 'ผงเทพเจ้า',
    sellPrice: 1500,
    speciesNameTh: 'สัตว์ระดับ God ขึ้นไป',
  },
};

export function getPetProductReward(
  pet: OffspringAnimal,
  houseLevel: number = 1
): {
  productId: AnimalProductId;
  productNameTh: string;
  quantity: number;
  coinPayout: number;
} {
  const rarity = normalizeRarity(pet.rarity);
  const speciesDef = ANIMAL_SPECIES[pet.species];
  let productId: AnimalProductId = speciesDef?.productId ?? 'egg';
  let quantity = 1;

  if (rarity === 'Rare') {
    quantity = 2;
  } else if (rarity === 'Legendary') {
    productId = 'dragon_scale';
    quantity = 1;
  } else if (rarity === 'God') {
    productId = 'god_dust';
    quantity = 1;
  } else if (rarity === 'godS') {
    productId = 'god_dust';
    quantity = 2;
  } else if (rarity === 'godSS') {
    productId = 'god_dust';
    quantity = 4;
  } else if (rarity === 'godSSS') {
    productId = 'god_dust';
    quantity = 8;
  }

  const prod = ANIMAL_PRODUCTS[productId];
  const incomeMult = getHouseIncomeMultiplier(houseLevel);
  const coinPayout = Math.max(prod.sellPrice, Math.round(quantity * prod.sellPrice * incomeMult));

  return {
    productId,
    productNameTh: prod.nameTh,
    quantity,
    coinPayout,
  };
}

export const PET_MAX_LEVEL = 12;

export const PET_PRODUCTION_SECONDS_BY_LEVEL: Record<number, number> = {
  1: 15,
  2: 14,
  3: 13,
  4: 12,
  5: 11,
  6: 10,
  7: 9,
  8: 8,
  9: 7,
  10: 6,
  11: 5,
  12: 4,
};

export const PET_UPGRADE_COSTS: Record<number, PetUpgradeCost> = {
  2: {
    targetLevel: 2,
    coinCost: 30,
    cropsCost: { carrot: 2 },
    fruitCost: 0,
    hpGain: 18,
    atkGain: 6,
    defGain: 2,
  },
  3: {
    targetLevel: 3,
    coinCost: 55,
    cropsCost: { carrot: 2, corn: 1 },
    fruitCost: 0,
    hpGain: 22,
    atkGain: 7,
    defGain: 2,
  },
  4: {
    targetLevel: 4,
    coinCost: 85,
    cropsCost: { corn: 2 },
    fruitCost: 1,
    hpGain: 26,
    atkGain: 8,
    defGain: 3,
  },
  5: {
    targetLevel: 5,
    coinCost: 120,
    cropsCost: { tomato: 2 },
    fruitCost: 1,
    hpGain: 34,
    atkGain: 10,
    defGain: 4,
  },
  6: {
    targetLevel: 6,
    coinCost: 180,
    cropsCost: { carrot: 3, tomato: 2 },
    fruitCost: 2,
    hpGain: 120,
    atkGain: 35,
    defGain: 6,
  },
  7: {
    targetLevel: 7,
    coinCost: 250,
    cropsCost: { corn: 3, tomato: 2 },
    fruitCost: 2,
    hpGain: 150,
    atkGain: 45,
    defGain: 7,
  },
  8: {
    targetLevel: 8,
    coinCost: 340,
    cropsCost: { tomato: 3 },
    fruitCost: 3,
    hpGain: 180,
    atkGain: 55,
    defGain: 8,
  },
  9: {
    targetLevel: 9,
    coinCost: 460,
    cropsCost: { tomato: 4 },
    fruitCost: 3,
    hpGain: 220,
    atkGain: 70,
    defGain: 10,
  },
  10: {
    targetLevel: 10,
    coinCost: 600,
    cropsCost: { corn: 4, tomato: 4 },
    fruitCost: 4,
    hpGain: 280,
    atkGain: 90,
    defGain: 12,
  },
  11: {
    targetLevel: 11,
    coinCost: 850,
    cropsCost: { tomato: 5 },
    fruitCost: 5,
    hpGain: 360,
    atkGain: 120,
    defGain: 15,
  },
  12: {
    targetLevel: 12,
    coinCost: 1200,
    cropsCost: { tomato: 6 },
    fruitCost: 6,
    hpGain: 480,
    atkGain: 160,
    defGain: 18,
  },
};

export function getPetUpgradeStatGains(
  rarity: AnimalRarity | string | undefined,
  cost: PetUpgradeCost
): { hpGain: number; atkGain: number; defGain: number } {
  const r = normalizeRarity(rarity);
  const mult =
    r === 'godSSS'
      ? 6000
      : r === 'godSS'
      ? 900
      : r === 'godS'
      ? 150
      : r === 'God'
      ? 25
      : r === 'Legendary'
      ? 5
      : 1;
  const defMult =
    r === 'godSSS'
      ? 30
      : r === 'godSS'
      ? 16
      : r === 'godS'
      ? 8
      : r === 'God'
      ? 4
      : r === 'Legendary'
      ? 2
      : 1;
  return {
    hpGain: cost.hpGain * mult,
    atkGain: cost.atkGain * mult,
    defGain: cost.defGain * defMult,
  };
}

export interface PetUpgradeRequirementIssue {
  key: string;
  labelTh: string;
  required: number;
  owned: number;
  unitTh: string;
  messageTh: string;
}

export function checkPetUpgradeRequirements(
  currentLevelRaw: unknown,
  coinsRaw: unknown,
  harvestedRaw: Partial<Record<CropId, unknown>> | undefined,
  fruitCountRaw: unknown
): {
  currentLevel: number;
  nextUpgrade: PetUpgradeCost | null;
  canUpgrade: boolean;
  issues: PetUpgradeRequirementIssue[];
  summaryMessageTh: string;
} {
  const parsedLevel = Number(currentLevelRaw ?? 1);
  const currentLevel = Math.max(
    1,
    Math.min(PET_MAX_LEVEL, Number.isFinite(parsedLevel) ? Math.floor(parsedLevel) : 1)
  );

  if (currentLevel >= PET_MAX_LEVEL) {
    return {
      currentLevel,
      nextUpgrade: null,
      canUpgrade: false,
      issues: [],
      summaryMessageTh: `สัตว์เลี้ยงอยู่ระดับสูงสุด (Lv.${PET_MAX_LEVEL}) แล้ว`,
    };
  }

  const nextUpgrade = PET_UPGRADE_COSTS[currentLevel + 1] ?? null;
  if (!nextUpgrade) {
    return {
      currentLevel,
      nextUpgrade: null,
      canUpgrade: false,
      issues: [],
      summaryMessageTh: `ไม่พบข้อมูลอัปเกรดสำหรับ Lv.${currentLevel + 1}`,
    };
  }

  const issues: PetUpgradeRequirementIssue[] = [];

  const ownedCoins = Number(coinsRaw ?? 0);
  const safeCoins = Number.isFinite(ownedCoins) ? ownedCoins : 0;
  const reqCoins = Number(nextUpgrade.coinCost ?? 0);
  if (safeCoins < reqCoins) {
    issues.push({
      key: 'coins',
      labelTh: 'เหรียญทอง',
      required: reqCoins,
      owned: safeCoins,
      unitTh: 'บาท',
      messageTh: `ต้องการ เหรียญทอง ${reqCoins.toLocaleString('th-TH')} บาท (คุณมี ${safeCoins.toLocaleString('th-TH')} บาท)`,
    });
  }

  CROP_ORDER.forEach((cid) => {
    const req = Number(nextUpgrade.cropsCost?.[cid] ?? 0);
    if (req <= 0) return;
    const rawOwned = Number(harvestedRaw?.[cid] ?? 0);
    const owned = Number.isFinite(rawOwned) ? rawOwned : 0;
    if (owned < req) {
      const nameTh = CROPS[cid].nameTh;
      issues.push({
        key: `harvested.${cid}`,
        labelTh: nameTh,
        required: req,
        owned,
        unitTh: 'ชิ้น',
        messageTh: `ต้องการ ${nameTh} [${cid}] ${req} ชิ้น (คุณมี ${owned} ชิ้น)`,
      });
    }
  });

  const reqFruit = Number(nextUpgrade.fruitCost ?? 0);
  if (reqFruit > 0) {
    const rawFruit = Number(fruitCountRaw ?? 0);
    const ownedFruit = Number.isFinite(rawFruit) ? rawFruit : 0;
    if (ownedFruit < reqFruit) {
      issues.push({
        key: 'fruitCount',
        labelTh: 'ผลไม้สด',
        required: reqFruit,
        owned: ownedFruit,
        unitTh: 'ชิ้น',
        messageTh: `ต้องการ ผลไม้สด [fruitCount] ${reqFruit} ชิ้น (คุณมี ${ownedFruit} ชิ้น)`,
      });
    }
  }

  return {
    currentLevel,
    nextUpgrade,
    canUpgrade: issues.length === 0,
    issues,
    summaryMessageTh: issues.map((i) => i.messageTh).join(' · '),
  };
}

export const ANIMAL_SPECIES: Record<AnimalSpeciesId, AnimalSpeciesDef> = {
  pig: {
    id: 'pig',
    nameTh: 'หมูชมพู',
    traitTh: 'Common · HP สูง · ผลิตเห็ดทรัฟเฟิล',
    tier: 'Common',
    baseHp: 115,
    baseAtk: 22,
    baseDef: 8,
    buyPrice: 100,
    buyable: true,
    productId: 'truffle',
    accentHex: '#EC4899',
    softBgHex: '#FDF2F8',
  },
  sheep: {
    id: 'sheep',
    nameTh: 'แกะขนปุย',
    traitTh: 'Common · ป้องกันเหนียวแน่น · ผลิตขนแกะนุ่ม',
    tier: 'Common',
    baseHp: 125,
    baseAtk: 18,
    baseDef: 11,
    buyPrice: 110,
    buyable: true,
    productId: 'wool',
    accentHex: '#0EA5E9',
    softBgHex: '#F0F9FF',
  },
  chick: {
    id: 'chick',
    nameTh: 'ไก่น้อยทอง',
    traitTh: 'Common · โจมตีไว · ผลิตไข่ไก่สด',
    tier: 'Common',
    baseHp: 85,
    baseAtk: 34,
    baseDef: 5,
    buyPrice: 80,
    buyable: true,
    productId: 'egg',
    accentHex: '#D97706',
    softBgHex: '#FFFBEB',
  },
  cow: {
    id: 'cow',
    nameTh: 'วัวนมจอมพลัง',
    traitTh: 'Common · ถึกทน · ผลิตนมวัวสด',
    tier: 'Common',
    baseHp: 140,
    baseAtk: 26,
    baseDef: 9,
    buyPrice: 140,
    buyable: true,
    productId: 'milk',
    accentHex: '#475569',
    softBgHex: '#F8FAFC',
  },
  bunny: {
    id: 'bunny',
    nameTh: 'กระต่ายสายฟ้า',
    traitTh: 'Common · คริติคอลสูง · ผลิตขนปุยนำโชค',
    tier: 'Common',
    baseHp: 95,
    baseAtk: 30,
    baseDef: 6,
    buyPrice: 120,
    buyable: true,
    productId: 'fluff',
    accentHex: '#9333EA',
    softBgHex: '#FAF5FF',
  },
  fire_dragon: {
    id: 'fire_dragon',
    nameTh: 'มังกรเพลิง',
    traitTh: 'Legendary · ออร่าทอง · คริติคอลไฟ 2 เท่า',
    tier: 'Legendary',
    baseHp: 2100,
    baseAtk: 560,
    baseDef: 36,
    buyPrice: 0,
    buyable: false,
    productId: 'truffle',
    defaultPassive: 'crit_double',
    accentHex: '#F59E0B',
    softBgHex: '#FFFBEB',
  },
  phoenix: {
    id: 'phoenix',
    nameTh: 'ฟีนิกซ์',
    traitTh: 'Legendary · ออร่าทอง · ฟื้นฟูเลือดทุกเทิร์น',
    tier: 'Legendary',
    baseHp: 1850,
    baseAtk: 480,
    baseDef: 32,
    buyPrice: 0,
    buyable: false,
    productId: 'egg',
    defaultPassive: 'regen_turn',
    accentHex: '#EA580C',
    softBgHex: '#FFF7ED',
  },
  qilin: {
    id: 'qilin',
    nameTh: 'กิเลน',
    traitTh: 'Legendary · ออร่าทอง · เกราะเปลวเพลิงสะท้อนดาเมจ',
    tier: 'Legendary',
    baseHp: 2450,
    baseAtk: 440,
    baseDef: 45,
    buyPrice: 0,
    buyable: false,
    productId: 'fluff',
    defaultPassive: 'ember_thorns',
    accentHex: '#CA8A04',
    softBgHex: '#FEFCE8',
  },
  sun_god: {
    id: 'sun_god',
    nameTh: 'เทพเจ้าสุริยัน',
    traitTh: 'God · ออร่าแดงทอง · คริติคอลสุริยัน 2.5 เท่า & บัฟทีม',
    tier: 'God',
    baseHp: 12500,
    baseAtk: 3400,
    baseDef: 110,
    buyPrice: 0,
    buyable: false,
    productId: 'fluff',
    defaultPassive: 'god_crit_fury',
    accentHex: '#DC2626',
    softBgHex: '#FEF2F2',
  },
  primal_beast: {
    id: 'primal_beast',
    nameTh: 'อสูรบรรพกาล',
    traitTh: 'God · ออร่าแดงทอง · ฟื้นฟูอมตะ +15% ทั้งตัวและทีม',
    tier: 'God',
    baseHp: 16500,
    baseAtk: 2800,
    baseDef: 135,
    buyPrice: 0,
    buyable: false,
    productId: 'truffle',
    defaultPassive: 'god_immortal_regen',
    accentHex: '#9333EA',
    softBgHex: '#FAF5FF',
  },
  lightning_sovereign: {
    id: 'lightning_sovereign',
    nameTh: 'ราชันย์สายฟ้าทองคำ',
    traitTh: 'godS · ทองอร่ามประกายสายฟ้า · ทะลุเกราะ 50% & คริต 3 เท่า · เพิ่มราคาผัก +50%',
    tier: 'godS',
    baseHp: 85000,
    baseAtk: 17500,
    baseDef: 320,
    buyPrice: 0,
    buyable: false,
    productId: 'fluff',
    defaultPassive: 'gods_thunder_pierce',
    accentHex: '#F59E0B',
    softBgHex: '#FFFBEB',
  },
  cosmic_emperor: {
    id: 'cosmic_emperor',
    nameTh: 'จักรพรรดิจักรวาล',
    traitTh: 'godSS · สีม่วงจักรวาล · ลด ATK บอส 20% & ฮีลทีม 10% · เพิ่มราคาผัก +200%',
    tier: 'godSS',
    baseHp: 550000,
    baseAtk: 105000,
    baseDef: 950,
    buyPrice: 0,
    buyable: false,
    productId: 'truffle',
    defaultPassive: 'godss_cosmic_drain',
    accentHex: '#7C3AED',
    softBgHex: '#F5F3FF',
  },
  astral_deity: {
    id: 'astral_deity',
    nameTh: 'มหาเทพคอสมิกรุ้ง',
    traitTh: 'godSSS · สีรุ้งคอสมิกขนาดใหญ่ · ตีเบิ้ล ×2 ทะลุเกราะ 100% & เงินดันเจียน +100% · เพิ่มราคาผัก +500%',
    tier: 'godSSS',
    baseHp: 5500000,
    baseAtk: 850000,
    baseDef: 3200,
    buyPrice: 0,
    buyable: false,
    productId: 'egg',
    defaultPassive: 'godsss_omni_double',
    accentHex: '#EC4899',
    softBgHex: '#FDF2F8',
  },
};

export const DUNGEON_BOSSES: BossDef[] = [
  {
    id: 'deadly_forest',
    stage: 1,
    difficulty: 'Easy',
    dungeonNameTh: 'ป่ามรณะ',
    nameTh: 'ราชาอสูรป่ามรณะ',
    subtitleTh: 'ชั้นที่ 1 · ป่ามรณะ (Easy)',
    maxHp: 500,
    atk: 30,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.5,
    rewardCoins: 200,
    rewardPotions: 1,
    recommendedAtk: 60,
  },
  {
    id: 'dragon_nest',
    stage: 2,
    difficulty: 'Hard',
    dungeonNameTh: 'รังมังกร',
    nameTh: 'ราชันย์มังกรเพลิง',
    subtitleTh: 'ชั้นที่ 2 · รังมังกร (Hard)',
    maxHp: 5000,
    atk: 250,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.5,
    rewardCoins: 1500,
    rewardPotions: 2,
    rewardDragonPotions: 1,
    recommendedAtk: 500,
  },
  {
    id: 'abyss_hell',
    stage: 3,
    difficulty: 'Hell',
    dungeonNameTh: 'หุบเหวอเวจี',
    nameTh: 'บอสจอมมารอเวจี',
    subtitleTh: 'ชั้นที่ 3 · หุบเหวอเวจี (Hell - โหดมาก)',
    maxHp: 25000,
    atk: 1200,
    hasArmor: true,
    armorReductionPct: 90,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.5,
    rewardCoins: 10000,
    rewardPotions: 3,
    rewardSacredPotions: 1,
    recommendedAtk: 2500,
  },
  {
    id: 'god_temple',
    stage: 4,
    difficulty: 'Impossible',
    dungeonNameTh: 'วิหารเทพเจ้า',
    nameTh: 'บอสมหาเทพสุริยจักร',
    subtitleTh: 'ชั้นที่ 4 · วิหารเทพเจ้า (Impossible - แทบสู้ไม่ได้)',
    maxHp: 100000,
    atk: 4500,
    hasArmor: true,
    armorReductionPct: 90,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.5,
    rewardCoins: 50000,
    rewardPotions: 5,
    rewardMaterials: {
      plank: 6,
      peg: 6,
      stone: 3,
      hammer: 1,
    },
    rareLandItemLabelTh: 'ไอเทมขยายพื้นที่หายาก (ไม้กระดาน +6, หมุด +6, หิน +3, ค้อนทอง +1)',
    recommendedAtk: 8500,
  },
];

export const DAILY_DUNGEON_MAX_ENTRIES = 5;

export const EQUIPMENT_ITEMS: Record<string, GearItemDef> = {
  eq_weapon_1: {
    id: 'eq_weapon_1',
    slot: 'weapon',
    tier: 1,
    rarity: 'Common',
    nameTh: 'ไม้ตีหมาฟาร์มบ้าน',
    descriptionTh: 'อาวุธระดับ 1 (Common) เพิ่ม ATK +50 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 50,
    bonusHp: 0,
  },
  eq_armor_1: {
    id: 'eq_armor_1',
    slot: 'armor',
    tier: 1,
    rarity: 'Common',
    nameTh: 'เสื้อผ้าฝ้ายกันเขี้ยว',
    descriptionTh: 'ชุดเกราะระดับ 1 (Common) เพิ่ม HP +200 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 0,
    bonusHp: 200,
  },
  eq_weapon_2: {
    id: 'eq_weapon_2',
    slot: 'weapon',
    tier: 2,
    rarity: 'Rare',
    nameTh: 'ดาบสายลมล่านก',
    descriptionTh: 'อาวุธระดับ 2 (Rare) เพิ่ม ATK +250 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 250,
    bonusHp: 0,
  },
  eq_armor_2: {
    id: 'eq_armor_2',
    slot: 'armor',
    tier: 2,
    rarity: 'Rare',
    nameTh: 'เกราะหนังเบาปราดเปรียว',
    descriptionTh: 'ชุดเกราะระดับ 2 (Rare) เพิ่ม HP +1,000 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 0,
    bonusHp: 1000,
  },
  eq_weapon_3: {
    id: 'eq_weapon_3',
    slot: 'weapon',
    tier: 3,
    rarity: 'Legendary',
    nameTh: 'หอกทองคำทะลวงปฐพี',
    descriptionTh: 'อาวุธระดับ 3 (Legendary) เพิ่ม ATK +1,200 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 1200,
    bonusHp: 0,
  },
  eq_armor_3: {
    id: 'eq_armor_3',
    slot: 'armor',
    tier: 3,
    rarity: 'Legendary',
    nameTh: 'ชุดเกราะราชินีแม่บ้านเหล็ก',
    descriptionTh: 'ชุดเกราะระดับ 3 (Legendary) เพิ่ม HP +5,000 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 0,
    bonusHp: 5000,
  },
  eq_weapon_4: {
    id: 'eq_weapon_4',
    slot: 'weapon',
    tier: 4,
    rarity: 'God',
    nameTh: 'ดาบเพลิงอเวจีเทพเจ้า',
    descriptionTh: 'อาวุธระดับ 4 (God) เพิ่ม ATK +5,000 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 5000,
    bonusHp: 0,
  },
  eq_armor_4: {
    id: 'eq_armor_4',
    slot: 'armor',
    tier: 4,
    rarity: 'God',
    nameTh: 'เกราะอมตะสุริยเทพ',
    descriptionTh: 'ชุดเกราะระดับ 4 (God) เพิ่ม HP +25,000 ให้สัตว์เลี้ยงทั้งทีม',
    bonusAtk: 0,
    bonusHp: 25000,
  },
  eq_weapon_5: {
    id: 'eq_weapon_5',
    slot: 'weapon',
    tier: 5,
    rarity: 'Mythic-God',
    nameTh: 'ศาสตราวุธเอกภพทลายอเวจี',
    descriptionTh: 'อาวุธระดับ 5 (Mythic-God) ดรอปจากดันเจียนอเวจี · เพิ่ม ATK +35,000 (ตีบวกทวีคูณได้ถึงหลักล้าน+)',
    bonusAtk: 35000,
    bonusHp: 0,
  },
  eq_armor_5: {
    id: 'eq_armor_5',
    slot: 'armor',
    tier: 5,
    rarity: 'Mythic-God',
    nameTh: 'เกราะมหาจักรวาลอมตะนิรันดร์',
    descriptionTh: 'ชุดเกราะระดับ 5 (Mythic-God) ดรอปจากดันเจียนอเวจี · เพิ่ม HP +200,000 (ตีบวกทวีคูณได้ถึงหลักล้าน+)',
    bonusAtk: 0,
    bonusHp: 200000,
  },
};

export function getGearEffectiveStats(
  def: GearItemDef,
  enhanceLevelRaw: number = 0
): {
  enhanceLevel: number;
  multiplier: number;
  bonusAtk: number;
  bonusHp: number;
} {
  const enhanceLevel = Math.max(
    0,
    Math.min(MAX_GEAR_ENHANCE_LEVEL, Math.floor(Number(enhanceLevelRaw) || 0))
  );
  const rawMult = Math.pow(1.25, enhanceLevel);
  const multiplier = Number.isFinite(rawMult) ? rawMult : Number.MAX_SAFE_INTEGER;
  const safeClamp = (val: number) =>
    Number.isFinite(val) ? Math.min(Number.MAX_SAFE_INTEGER, Math.round(val)) : Number.MAX_SAFE_INTEGER;

  return {
    enhanceLevel,
    multiplier,
    bonusAtk: def.bonusAtk > 0 ? safeClamp(def.bonusAtk * multiplier) : 0,
    bonusHp: def.bonusHp > 0 ? safeClamp(def.bonusHp * multiplier) : 0,
  };
}

export interface GearEnhanceRequirement {
  currentLevel: number;
  targetLevel: number;
  coinCost: number;
  stoneCost: number;
  advStoneCost: number;
  baseSuccessRate: number;
  successRate: number;
  duplicateBonusPct: number;
  canUseDuplicate: boolean;
}

export function getGearEnhanceRequirement(
  def: GearItemDef,
  currentLevelRaw: number,
  ownedQuantity: number = 1,
  useDuplicate: boolean = false
): GearEnhanceRequirement {
  const currentLevel = Math.max(
    0,
    Math.min(MAX_GEAR_ENHANCE_LEVEL, Math.floor(Number(currentLevelRaw) || 0))
  );
  const targetLevel = Math.min(MAX_GEAR_ENHANCE_LEVEL, currentLevel + 1);
  const tierFactor = def.tier;
  const expStep = Math.min(targetLevel - 1, 55);
  const extraLinear = Math.max(0, targetLevel - 56) * 250000 * tierFactor;
  const coinCost = Math.round(
    150 * tierFactor * Math.pow(1.18, expStep) + targetLevel * 120 * tierFactor + extraLinear
  );

  const rawStone = Math.max(1, 1 + Math.floor(currentLevel / 3));
  const rawAdvStone = targetLevel >= 15 ? Math.max(1, Math.floor((targetLevel - 12) / 3)) : 0;

  const canUseDuplicate = ownedQuantity > 1;
  const applyDup = canUseDuplicate && useDuplicate;

  const stoneCost = applyDup ? Math.max(1, Math.floor(rawStone * 0.5)) : rawStone;
  const advStoneCost =
    rawAdvStone > 0 ? (applyDup ? Math.max(1, Math.floor(rawAdvStone * 0.5)) : rawAdvStone) : 0;

  const baseSuccessRate =
    targetLevel <= 10 ? 100 : Math.max(15, 100 - (targetLevel - 10) * 4);
  const duplicateBonusPct = applyDup ? 15 : 0;
  const successRate = Math.min(100, baseSuccessRate + duplicateBonusPct);

  return {
    currentLevel,
    targetLevel,
    coinCost,
    stoneCost,
    advStoneCost,
    baseSuccessRate,
    successRate,
    duplicateBonusPct,
    canUseDuplicate,
  };
}

export const EQUIPMENT_DUNGEON_BOSSES: BossDef[] = [
  {
    id: 'fat_hound_chase',
    stage: 1,
    difficulty: 'Easy',
    dungeonNameTh: 'ลานหมาอ้วน (ระดับ 1)',
    nameTh: 'หมาอ้วนไล่ล่า',
    subtitleTh: 'ระดับที่ 1 (ง่าย - Easy) · ดรอปอาวุธ & เกราะ Common',
    maxHp: 3000,
    atk: 150,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.8,
    rewardCoins: 300,
    rewardPotions: 1,
    recommendedAtk: 120,
    isEquipmentDungeon: true,
    mechanic: 'stun_charge',
    skillTitleTh: 'พุ่งชนมึนงง',
    skillDescTh: 'พุ่งชนเป้าหมาย ทำให้สัตว์ตัวนั้นติดมึนงง 1 เทิร์น',
    dropGearTier: 1,
    dropWeaponId: 'eq_weapon_1',
    dropArmorId: 'eq_armor_1',
  },
  {
    id: 'skinny_flying_dog',
    stage: 2,
    difficulty: 'Normal',
    dungeonNameTh: 'หุบเขาลมกรด (ระดับ 2)',
    nameTh: 'หมาผอมบินเลี่ยน',
    subtitleTh: 'ระดับที่ 2 (ปานกลาง - Normal) · ดรอปอาวุธ & เกราะ Rare',
    maxHp: 15000,
    atk: 800,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.0,
    rewardCoins: 1200,
    rewardPotions: 1,
    recommendedAtk: 650,
    isEquipmentDungeon: true,
    mechanic: 'evade_double',
    skillTitleTh: 'บินหลบ & กัดซ้ำ 2 ครั้ง',
    skillDescTh: 'บินหลบหลีกการโจมตี 30% และโจมตี 2 ครั้งต่อเทิร์น',
    dropGearTier: 2,
    dropWeaponId: 'eq_weapon_2',
    dropArmorId: 'eq_armor_2',
  },
  {
    id: 'chubby_housekeeper',
    stage: 3,
    difficulty: 'Hard',
    dungeonNameTh: 'คฤหาสน์ปัดกวาด (ระดับ 3)',
    nameTh: 'แม่บ้านจอมอ้วน',
    subtitleTh: 'ระดับที่ 3 (ยากมาก - Hard) · ดรอปอาวุธ & เกราะ Legendary',
    maxHp: 60000,
    atk: 3000,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.0,
    rewardCoins: 5000,
    rewardPotions: 2,
    recommendedAtk: 2800,
    isEquipmentDungeon: true,
    mechanic: 'aoe_def_break',
    skillTitleTh: 'ฟาดไม้กวาดหมู่ & ลดเกราะ',
    skillDescTh: 'ฟาดไม้กวาดโดนสัตว์เลี้ยงทุกตัวพร้อมกัน และลดพลังป้องกันทีมเรา',
    dropGearTier: 3,
    dropWeaponId: 'eq_weapon_3',
    dropArmorId: 'eq_armor_3',
  },
  {
    id: 'hell_ex_wife',
    stage: 4,
    difficulty: 'Hell',
    dungeonNameTh: 'ขุมนรกอเวจี (ระดับ 4)',
    nameTh: 'เมียเก่านรกแตก',
    subtitleTh: 'ระดับที่ 4 (นรกแตก - Hell) · ดรอปอาวุธ & เกราะ God',
    maxHp: 250000,
    atk: 12000,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.2,
    rewardCoins: 20000,
    rewardPotions: 3,
    recommendedAtk: 9500,
    isEquipmentDungeon: true,
    mechanic: 'enrage_lifesteal',
    skillTitleTh: 'โหมดคลั่ง ×3 & ดูดเลือด',
    skillDescTh: 'เลือดต่ำกว่า 50% ตีแรงขึ้น 3 เท่า และดูดเลือดทุกครั้งที่โจมตี',
    dropGearTier: 4,
    dropWeaponId: 'eq_weapon_4',
    dropArmorId: 'eq_armor_4',
  },
];

export function getDungeonClearKey(bossId: string, tier: DungeonTier): string {
  return `${bossId}:${tier}`;
}

export function getScaledBoss(baseBoss: BossDef, tier: DungeonTier): BossDef {
  const tierMeta = DUNGEON_TIERS[tier];
  if (tier === 'low') {
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'low',
      statMultiplier: 1,
      tierLabelTh: tierMeta.labelTh,
      rewardEnhanceStones: baseBoss.stage >= 3 ? 1 : 0,
      enhanceStoneChance: baseBoss.stage < 3 ? 0.55 : 0.4,
    };
  }

  if (tier === 'abyssal') {
    const atkByStage: Record<number, number> = {
      1: 50000,
      2: 80000,
      3: 115000,
      4: 150000,
    };
    const abyssalAtk = atkByStage[baseBoss.stage] ?? 100000;
    const abyssalCoins = Math.max(250000, Math.round(baseBoss.rewardCoins * 50));
    const abyssalWeaponId = baseBoss.isEquipmentDungeon
      ? 'eq_weapon_5'
      : baseBoss.stage >= 3
      ? 'eq_weapon_5'
      : 'eq_weapon_4';
    const abyssalArmorId = baseBoss.isEquipmentDungeon
      ? 'eq_armor_5'
      : baseBoss.stage >= 3
      ? 'eq_armor_5'
      : 'eq_armor_4';

    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'abyssal',
      statMultiplier: tierMeta.statMult,
      tierLabelTh: tierMeta.labelTh,
      difficulty: 'Abyssal',
      subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} [Nightmare / Impossible]`,
      maxHp: 100000000,
      atk: abyssalAtk,
      hasArmor: true,
      armorReductionPct: 90,
      abyssalArmorPct: 85,
      damageReductionPct: 85,
      dispelAtkDebuffPct: 50,
      poisonMaxHpPct: 15,
      hasAbyssalDebuffs: true,
      mechanic: 'abyssal_nightmare',
      skillTitleTh: 'ไตรคำสาปอเวจี (Dispel · กัดกร่อน · สะท้อน 20%)',
      skillDescTh:
        'เกราะลดดาเมจ 85% · ทุก 2 เทิร์นล้างบัฟ & ลด ATK ทีม -50% · คำสาปลด DEF -70% + พิษ 15% Max HP/เทิร์น · สะท้อนดาเมจ 20%',
      rewardCoins: abyssalCoins,
      rewardPotions: Math.max(8, baseBoss.rewardPotions * 5),
      rewardDragonPotions: Math.max(3, baseBoss.stage + 1),
      rewardSacredPotions: Math.max(2, baseBoss.stage),
      rewardGodEssence: Math.max(2, baseBoss.stage),
      rewardChronoCrystals: Math.max(1, Math.floor((baseBoss.stage + 1) / 2)),
      rewardCosmicHearts: baseBoss.stage >= 3 ? 2 : 1,
      cosmicHeartChance: 1.0,
      rewardEnhanceStones: 8 + baseBoss.stage * 2,
      rewardAdvEnhanceStones: 3 + baseBoss.stage,
      advEnhanceStoneChance: 0.75,
      rewardMaterials: {
        plank: 16,
        peg: 16,
        nail: 12,
        stone: 8,
        hammer: 3,
      },
      rareLandItemLabelTh: 'คลังมหาสมบัติจักรวาล (ไม้ +16, หมุด +16, หิน +8, ค้อนทอง +3)',
      recommendedAtk: 1500000,
      dropGearTier: 5,
      dropWeaponId: abyssalWeaponId,
      dropArmorId: abyssalArmorId,
      mythicGearChance: baseBoss.isEquipmentDungeon ? 1.0 : 0.65,
    };
  }

  if (
    tier === 'destroyer' ||
    tier === 'primordial' ||
    tier === 'void_monarch' ||
    tier === 'cosmic_creator'
  ) {
    const stageFactor = 1 + (baseBoss.stage - 1) * 0.25;
    const endGameWeaponId = 'eq_weapon_5';
    const endGameArmorId = 'eq_armor_5';

    if (tier === 'destroyer') {
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'destroyer',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'Destroyer',
        subtitleTh: `${baseBoss.dungeonNameTh} · End-Game ระดับ 1 (ผู้ทำลายล้าง)`,
        maxHp: 500_000_000,
        atk: 300_000,
        hasArmor: true,
        armorReductionPct: 90,
        damageReductionPct: 90,
        mechanic: 'endgame_destroyer',
        skillTitleTh: 'เกราะผู้ทำลายล้าง (ลดดาเมจ 90%)',
        skillDescTh: 'ลดความเสียหายที่ได้รับทั้งหมด 90% และโจมตีทำลายล้างอย่างรุนแรง',
        rewardCoins: Math.round(2_000_000 * stageFactor),
        rewardPotions: 15 + baseBoss.stage * 2,
        rewardDragonPotions: 5 + baseBoss.stage,
        rewardSacredPotions: 3 + baseBoss.stage,
        rewardGodEssence: 4 + baseBoss.stage,
        rewardChronoCrystals: 2 + baseBoss.stage,
        rewardCosmicHearts: 2,
        cosmicHeartChance: 1.0,
        rewardEnhanceStones: 20 + baseBoss.stage * 4,
        rewardAdvEnhanceStones: 8 + baseBoss.stage * 2,
        advEnhanceStoneChance: 1.0,
        rewardMaterials: { plank: 24, peg: 24, nail: 16, stone: 12, hammer: 5 },
        rareLandItemLabelTh: 'หีบมหาสมบัติผู้ทำลายล้าง (ไม้ +24, หมุด +24, หิน +12, ค้อน +5)',
        recommendedAtk: 8_000_000,
        dropGearTier: 5,
        dropWeaponId: endGameWeaponId,
        dropArmorId: endGameArmorId,
        mythicGearChance: baseBoss.isEquipmentDungeon ? 1.0 : 0.85,
      };
    }

    if (tier === 'primordial') {
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'primordial',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'Primordial',
        subtitleTh: `${baseBoss.dungeonNameTh} · End-Game ระดับ 2 (จอมมารบรรพกาล)`,
        maxHp: 1_000_000_000,
        atk: 800_000,
        hasArmor: true,
        armorReductionPct: 93,
        damageReductionPct: 93,
        lifestealPct: 10,
        mechanic: 'endgame_primordial',
        skillTitleTh: 'โลหิตบรรพกาล (ลดดาเมจ 93% · ดูดเลือด 10%)',
        skillDescTh: 'ลดความเสียหายที่ได้รับ 93% และดูดเลือด 10% ของความเสียหายที่ทำได้ทุกเทิร์น',
        rewardCoins: Math.round(5_000_000 * stageFactor),
        rewardPotions: 25 + baseBoss.stage * 3,
        rewardDragonPotions: 8 + baseBoss.stage * 2,
        rewardSacredPotions: 5 + baseBoss.stage,
        rewardGodEssence: 6 + baseBoss.stage * 2,
        rewardChronoCrystals: 4 + baseBoss.stage,
        rewardCosmicHearts: 3,
        cosmicHeartChance: 1.0,
        rewardEnhanceStones: 35 + baseBoss.stage * 5,
        rewardAdvEnhanceStones: 15 + baseBoss.stage * 3,
        advEnhanceStoneChance: 1.0,
        rewardMaterials: { plank: 35, peg: 35, nail: 24, stone: 18, hammer: 8 },
        rareLandItemLabelTh: 'คลังจอมมารบรรพกาล (ไม้ +35, หมุด +35, หิน +18, ค้อน +8)',
        recommendedAtk: 25_000_000,
        dropGearTier: 5,
        dropWeaponId: endGameWeaponId,
        dropArmorId: endGameArmorId,
        mythicGearChance: baseBoss.isEquipmentDungeon ? 1.0 : 0.9,
      };
    }

    if (tier === 'void_monarch') {
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'void_monarch',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'VoidMonarch',
        subtitleTh: `${baseBoss.dungeonNameTh} · End-Game ระดับ 3 (ราชันย์แห่งความว่างเปล่า)`,
        maxHp: 5_000_000_000,
        atk: 2_500_000,
        hasArmor: true,
        armorReductionPct: 95,
        damageReductionPct: 95,
        dispelAtkDebuffPct: 60,
        mechanic: 'endgame_void',
        skillTitleTh: 'ความว่างเปล่ากลืนกิน (ลดดาเมจ 95% · ล้างบัฟ & ATK -60%)',
        skillDescTh: 'ลดความเสียหายที่ได้รับ 95% พร้อมสกิลลบล้างบัฟและลดพลังโจมตีทีมเรา 60%',
        rewardCoins: Math.round(15_000_000 * stageFactor),
        rewardPotions: 40 + baseBoss.stage * 5,
        rewardDragonPotions: 12 + baseBoss.stage * 2,
        rewardSacredPotions: 8 + baseBoss.stage * 2,
        rewardGodEssence: 10 + baseBoss.stage * 2,
        rewardChronoCrystals: 6 + baseBoss.stage * 2,
        rewardCosmicHearts: 5,
        cosmicHeartChance: 1.0,
        rewardEnhanceStones: 60 + baseBoss.stage * 10,
        rewardAdvEnhanceStones: 25 + baseBoss.stage * 5,
        advEnhanceStoneChance: 1.0,
        rewardMaterials: { plank: 50, peg: 50, nail: 36, stone: 25, hammer: 12 },
        rareLandItemLabelTh: 'มหาคลังราชันย์ความว่างเปล่า (ไม้ +50, หมุด +50, หิน +25, ค้อน +12)',
        recommendedAtk: 100_000_000,
        dropGearTier: 5,
        dropWeaponId: endGameWeaponId,
        dropArmorId: endGameArmorId,
        mythicGearChance: 1.0,
      };
    }

    // Cosmic Creator (Level 4 End-Game Boss)
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'cosmic_creator',
      statMultiplier: tierMeta.statMult,
      tierLabelTh: tierMeta.labelTh,
      difficulty: 'CosmicCreator',
      subtitleTh: `${baseBoss.dungeonNameTh} · End-Game ระดับ 4 (พระเจ้าผู้สร้างโลก)`,
      maxHp: 10_000_000_000,
      atk: 8_000_000,
      hasArmor: true,
      armorReductionPct: 97,
      damageReductionPct: 97,
      poisonMaxHpPct: 20,
      selfHealEveryTurns: 3,
      selfHealAmount: 100_000_000,
      mechanic: 'endgame_cosmic',
      skillTitleTh: 'พันธนาการผู้สร้าง (ลดดาเมจ 97% · พิษ 20% · ฮีล 100M/3 เทิร์น)',
      skillDescTh:
        'ลดดาเมจ 97% · เผาผลาญเลือด 20% Max HP ทุกเทิร์น และฟื้นฟูเลือดตัวเอง 100M ทุก 3 เทิร์น!',
      rewardCoins: Math.round(50_000_000 * stageFactor),
      rewardPotions: 80 + baseBoss.stage * 10,
      rewardDragonPotions: 20 + baseBoss.stage * 4,
      rewardSacredPotions: 15 + baseBoss.stage * 3,
      rewardGodEssence: 18 + baseBoss.stage * 3,
      rewardChronoCrystals: 12 + baseBoss.stage * 2,
      rewardCosmicHearts: 10,
      cosmicHeartChance: 1.0,
      rewardEnhanceStones: 100 + baseBoss.stage * 15,
      rewardAdvEnhanceStones: 50 + baseBoss.stage * 10,
      advEnhanceStoneChance: 1.0,
      rewardMaterials: { plank: 80, peg: 80, nail: 60, stone: 40, hammer: 20 },
      rareLandItemLabelTh: 'มหาสมบัติพระเจ้าผู้สร้างโลก (ไม้ +80, หมุด +80, หิน +40, ค้อน +20)',
      recommendedAtk: 400_000_000,
      dropGearTier: 5,
      dropWeaponId: endGameWeaponId,
      dropArmorId: endGameArmorId,
      mythicGearChance: 1.0,
    };
  }

  const mult = tierMeta.statMult;
  const scaledHp = Math.round(baseBoss.maxHp * mult);
  const scaledAtk = Math.round(baseBoss.atk * mult);
  const scaledCoins = Math.round(baseBoss.rewardCoins * tierMeta.coinMult);
  const scaledRecAtk = Math.round(baseBoss.recommendedAtk * mult);

  if (baseBoss.isEquipmentDungeon) {
    const baseGearTier = baseBoss.dropGearTier ?? 1;
    const upgradedGearTier: GearTier =
      tier === 'mid'
        ? ((Math.min(4, Math.max(2, baseGearTier + (baseBoss.stage <= 2 ? 1 : 0)))) as GearTier)
        : ((Math.min(4, Math.max(3, baseGearTier + 2))) as GearTier);

    const dropWeaponId = `eq_weapon_${upgradedGearTier}`;
    const dropArmorId = `eq_armor_${upgradedGearTier}`;

    if (tier === 'mid') {
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'mid',
        statMultiplier: mult,
        tierLabelTh: tierMeta.labelTh,
        subtitleTh: `${baseBoss.subtitleTh} · ${tierMeta.labelTh}`,
        maxHp: scaledHp,
        atk: scaledAtk,
        rewardCoins: scaledCoins,
        rewardPotions: Math.max(2, baseBoss.rewardPotions * 2),
        rewardDragonPotions: baseBoss.stage >= 3 ? 1 : 0,
        dragonPotionChance: baseBoss.stage < 3 ? 0.65 : 0.45,
        rewardGodEssence: baseBoss.stage >= 3 ? 1 : 0,
        godEssenceChance: baseBoss.stage < 3 ? 0.45 : 0.35,
        chronoCrystalChance: baseBoss.stage >= 3 ? 0.35 : 0.12,
        cosmicHeartChance: baseBoss.stage === 4 ? 0.15 : 0,
        rewardEnhanceStones: 2 + Math.floor(baseBoss.stage / 2),
        enhanceStoneChance: 0.6,
        advEnhanceStoneChance: baseBoss.stage >= 3 ? 0.35 : 0.1,
        recommendedAtk: scaledRecAtk,
        dropGearTier: upgradedGearTier,
        dropWeaponId,
        dropArmorId,
      };
    }

    // High tier (25x) equipment dungeon
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'high',
      statMultiplier: mult,
      tierLabelTh: tierMeta.labelTh,
      subtitleTh: `${baseBoss.subtitleTh} · ${tierMeta.labelTh}`,
      maxHp: scaledHp,
      atk: scaledAtk,
      rewardCoins: scaledCoins,
      rewardPotions: Math.max(3, baseBoss.rewardPotions * 3),
      rewardDragonPotions: baseBoss.stage >= 3 ? 2 : 1,
      rewardSacredPotions: baseBoss.stage >= 2 ? (baseBoss.stage === 4 ? 2 : 1) : 0,
      sacredPotionChance: baseBoss.stage === 1 ? 0.55 : 0.35,
      rewardGodEssence: baseBoss.stage >= 3 ? 2 : 1,
      godEssenceChance: 0.5,
      rewardChronoCrystals: baseBoss.stage >= 2 ? 1 : 0,
      chronoCrystalChance: baseBoss.stage === 1 ? 0.45 : 0.55,
      rewardCosmicHearts: baseBoss.stage === 4 ? 1 : 0,
      cosmicHeartChance: baseBoss.stage >= 3 ? 0.45 : 0.25,
      rewardEnhanceStones: 4 + baseBoss.stage,
      rewardAdvEnhanceStones: baseBoss.stage >= 3 ? 2 : 1,
      advEnhanceStoneChance: 0.55,
      recommendedAtk: scaledRecAtk,
      dropGearTier: upgradedGearTier,
      dropWeaponId,
      dropArmorId,
    };
  }

  // Main Dungeon (Boss & God Pets)
  const scaleMaterials = (
    raw: Partial<Record<MaterialId, number>> | undefined,
    factor: number
  ): Partial<Record<MaterialId, number>> => {
    if (raw) {
      const out: Partial<Record<MaterialId, number>> = {};
      (Object.keys(raw) as MaterialId[]).forEach((key) => {
        const val = raw[key] ?? 0;
        if (val > 0) out[key] = val * factor;
      });
      return out;
    }
    if (factor === 2) {
      return { plank: 2, peg: 2, nail: 2, stone: 1 };
    }
    return { plank: 6, peg: 6, nail: 4, stone: 3, hammer: 1 };
  };

  if (tier === 'mid') {
    const mats = scaleMaterials(baseBoss.rewardMaterials, 2);
    const matLabel = baseBoss.rewardMaterials
      ? `ไอเทมขยายพื้นที่หายาก ×2 (ไม้ +${mats.plank ?? 0}, หมุด +${mats.peg ?? 0}, หิน +${mats.stone ?? 0}, ค้อนทอง +${mats.hammer ?? 0})`
      : `โบนัสขยายพื้นที่ระดับกลาง (ไม้ +${mats.plank ?? 0}, หมุด +${mats.peg ?? 0}, ตะปู +${mats.nail ?? 0}, หิน +${mats.stone ?? 0})`;

    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'mid',
      statMultiplier: mult,
      tierLabelTh: tierMeta.labelTh,
      subtitleTh: `${baseBoss.subtitleTh} · ${tierMeta.labelTh}`,
      maxHp: scaledHp,
      atk: scaledAtk,
      rewardCoins: scaledCoins,
      rewardPotions: Math.max(2, baseBoss.rewardPotions * 2),
      rewardDragonPotions: Math.max(1, (baseBoss.rewardDragonPotions ?? 0) + (baseBoss.stage >= 2 ? 1 : 0)),
      dragonPotionChance: 0.5,
      rewardSacredPotions: baseBoss.rewardSacredPotions ?? 0,
      sacredPotionChance: baseBoss.stage >= 3 ? 0.35 : 0,
      rewardGodEssence: baseBoss.stage >= 3 ? 1 : 0,
      godEssenceChance: baseBoss.stage < 3 ? 0.5 : 0.4,
      chronoCrystalChance: baseBoss.stage >= 3 ? 0.35 : 0.12,
      cosmicHeartChance: baseBoss.stage === 4 ? 0.15 : 0,
      rewardEnhanceStones: 2 + Math.floor(baseBoss.stage / 2),
      enhanceStoneChance: 0.5,
      advEnhanceStoneChance: baseBoss.stage >= 3 ? 0.3 : 0.1,
      rewardMaterials: mats,
      rareLandItemLabelTh: matLabel,
      recommendedAtk: scaledRecAtk,
    };
  }

  // High tier (25x) main dungeon
  const mats = scaleMaterials(baseBoss.rewardMaterials, 3);
  const matLabel = `ไอเทมขยายพื้นที่ระดับสูง (ไม้ +${mats.plank ?? 0}, หมุด +${mats.peg ?? 0}, หิน +${mats.stone ?? 0}, ค้อนทอง +${mats.hammer ?? 0})`;

  return {
    ...baseBoss,
    baseBossId: baseBoss.id,
    tier: 'high',
    statMultiplier: mult,
    tierLabelTh: tierMeta.labelTh,
    subtitleTh: `${baseBoss.subtitleTh} · ${tierMeta.labelTh}`,
    maxHp: scaledHp,
    atk: scaledAtk,
    rewardCoins: scaledCoins,
    rewardPotions: Math.max(4, baseBoss.rewardPotions * 3),
    rewardDragonPotions: Math.max(2, (baseBoss.rewardDragonPotions ?? 1) * 2),
    dragonPotionChance: 0.5,
    rewardSacredPotions: Math.max(1, (baseBoss.rewardSacredPotions ?? 0) + (baseBoss.stage >= 3 ? 1 : 0)),
    sacredPotionChance: 0.5,
    rewardGodEssence: baseBoss.stage >= 3 ? 2 : 1,
    godEssenceChance: 0.55,
    rewardChronoCrystals: baseBoss.stage >= 2 ? 1 : 0,
    chronoCrystalChance: baseBoss.stage === 1 ? 0.5 : 0.55,
    rewardCosmicHearts: baseBoss.stage === 4 ? 1 : 0,
    cosmicHeartChance: baseBoss.stage >= 3 ? 0.5 : 0.25,
    rewardEnhanceStones: 4 + baseBoss.stage,
    rewardAdvEnhanceStones: baseBoss.stage >= 3 ? 2 : 1,
    advEnhanceStoneChance: 0.5,
    rewardMaterials: mats,
    rareLandItemLabelTh: matLabel,
    recommendedAtk: scaledRecAtk,
  };
}

export const TOWER_MAX_FLOORS = 100;

export type TowerEnemySpriteId =
  | 'slime'
  | 'goblin'
  | 'bat'
  | 'golem'
  | 'drake'
  | 'knight'
  | 'guardian';

export interface TowerEnemyTemplate {
  id: string;
  nameTh: string;
  spriteId: TowerEnemySpriteId;
  maxHp: number;
  atk: number;
  isBoss: boolean;
  damageReductionPct: number;
}

export interface TowerFloorConfig {
  floor: number;
  isBossFloor: boolean;
  waveSize: number;
  zoneNameTh: string;
  titleTh: string;
  enemies: TowerEnemyTemplate[];
  totalHp: number;
  totalAtk: number;
  damageReductionPct: number;
  bossSkillsTh?: string;
  ultimateEveryTurns: number;
  ultimateMultiplier: number;
  rewardCoins: number;
  rewardEnhanceStones: number;
  rewardAdvEnhanceStones: number;
  rewardGodEssence: number;
  rewardChronoCrystals: number;
  rewardCosmicHearts: number;
  rewardTowerPetBoxes: number;
  dropGearDefIds: string[];
  recommendedAtk: number;
}

const TOWER_ZONE_NAMES: Array<{ minFloor: number; nameTh: string; sprites: TowerEnemySpriteId[]; mobNames: string[] }> = [
  {
    minFloor: 1,
    nameTh: 'ชั้นล่าง · ป่าหมอกหอคอย',
    sprites: ['slime', 'goblin', 'bat'],
    mobNames: ['สไลม์หอคอย', 'ก็อบลินลาดตระเวน', 'ค้างคาวเขี้ยวเงิน'],
  },
  {
    minFloor: 21,
    nameTh: 'ชั้นศิลา · ปราการโกเลม',
    sprites: ['goblin', 'golem', 'bat'],
    mobNames: ['นักรบก็อบลินคลั่ง', 'โกเลมหินผา', 'ค้างคาวอเวจี'],
  },
  {
    minFloor: 41,
    nameTh: 'ชั้นเพลิง · รังมังกรดำ',
    sprites: ['golem', 'drake', 'bat'],
    mobNames: ['โกเลมหลอมลาวา', 'ไวเวิร์นเพลิงดำ', 'ภูตเงาหอคอย'],
  },
  {
    minFloor: 61,
    nameTh: 'ชั้นทมิฬ · อัศวินอเวจี',
    sprites: ['knight', 'drake', 'golem'],
    mobNames: ['อัศวินเกราะทมิฬ', 'มังกรอเวจี', 'ยักษ์ศิลาต้องสาป'],
  },
  {
    minFloor: 81,
    nameTh: 'ชั้นดาราจักร · มหาเทพผู้คุมกฎ',
    sprites: ['knight', 'drake', 'guardian'],
    mobNames: ['ราชองครักษ์คอสมิก', 'มังกรดาราจักร', 'จอมเวทแห่งความว่างเปล่า'],
  },
];

const TOWER_GUARDIAN_BOSS_NAMES: Record<number, string> = {
  10: 'ขุนพลสไลม์ยักษ์ผู้พิทักษ์ชั้น 10',
  20: 'ราชาโกเลมศิลาผู้พิทักษ์ชั้น 20',
  30: 'แม่ทัพค้างคาวเลือดผู้พิทักษ์ชั้น 30',
  40: 'มังกรดำเพลิงนรกผู้พิทักษ์ชั้น 40',
  50: 'อัศวินทมิฬแห่งหอคอยชั้น 50',
  60: 'จอมมารเงาอเวจีผู้พิทักษ์ชั้น 60',
  70: 'เทพสงครามสุริยคราสชั้น 70',
  80: 'จักรพรรดิมังกรความว่างเปล่าชั้น 80',
  90: 'ราชันย์ผู้ทำลายล้างดาราจักรชั้น 90',
  100: 'มหาเทพจักรพรรดิแห่งหอคอยนิรันดร์ (ชั้น 100)',
};

export function getTowerFloorConfig(floorRaw: number): TowerFloorConfig {
  const floor = Math.max(1, Math.min(TOWER_MAX_FLOORS, Math.floor(Number(floorRaw) || 1)));
  const isBossFloor = floor % 10 === 0;
  const zone =
    [...TOWER_ZONE_NAMES].reverse().find((z) => floor >= z.minFloor) ?? TOWER_ZONE_NAMES[0];

  // Smooth exponential growth from 12,000 (Floor 1) to 10,000,000,000 (Floor 100 Boss)
  const progress = (floor - 1) / (TOWER_MAX_FLOORS - 1);
  const rawCurveHp = 12_000 * Math.pow(10_000_000_000 / 12_000, progress);

  if (isBossFloor) {
    const bossHp =
      floor === 100
        ? 10_000_000_000
        : Math.round(rawCurveHp * (floor <= 30 ? 1.55 : floor <= 70 ? 1.35 : 1.15));
    const bossAtk =
      floor === 100
        ? 7_500_000
        : Math.max(650, Math.round(650 * Math.pow(7_500_000 / 650, progress)));
    const damageReductionPct =
      floor >= 100
        ? 95
        : floor >= 90
        ? 92
        : floor >= 80
        ? 88
        : floor >= 70
        ? 82
        : floor >= 60
        ? 72
        : floor >= 50
        ? 60
        : floor >= 40
        ? 45
        : floor >= 30
        ? 25
        : 0;
    const bossName =
      TOWER_GUARDIAN_BOSS_NAMES[floor] ?? `บอสผู้พิทักษ์หอคอยชั้น ${floor}`;

    const rewardCoins = Math.round(120_000 * Math.pow(100_000_000 / 120_000, (floor - 10) / 90));
    const rewardAdvEnhanceStones = 4 + Math.floor(floor / 10) * 5 + (floor === 100 ? 30 : 0);
    const rewardEnhanceStones = 10 + Math.floor(floor / 10) * 8;
    const rewardGodEssence = 1 + Math.floor(floor / 20);
    const rewardChronoCrystals = floor >= 30 ? Math.floor(floor / 25) + (floor === 100 ? 6 : 0) : 1;
    const rewardCosmicHearts = floor >= 50 ? Math.floor((floor - 30) / 20) + (floor === 100 ? 5 : 0) : 1;
    const rewardTowerPetBoxes = floor === 100 ? 2 : 1;
    const dropGearDefIds: string[] =
      floor >= 70
        ? ['eq_weapon_5', 'eq_armor_5']
        : floor >= 40
        ? ['eq_weapon_4', 'eq_armor_4']
        : [];

    return {
      floor,
      isBossFloor: true,
      waveSize: 1,
      zoneNameTh: zone.nameTh,
      titleTh: bossName,
      enemies: [
        {
          id: `tower-boss-${floor}`,
          nameTh: bossName,
          spriteId: 'guardian',
          maxHp: bossHp,
          atk: bossAtk,
          isBoss: true,
          damageReductionPct,
        },
      ],
      totalHp: bossHp,
      totalAtk: bossAtk,
      damageReductionPct,
      bossSkillsTh:
        'ออร่าแดง/ดำ · สกิลลดบัฟ (-ATK ทีม) & ลดเกราะ (-50% DEF) + ท่าไม้ตายหมู่แรง 5 เท่า (ทุก 3 เทิร์น)',
      ultimateEveryTurns: 3,
      ultimateMultiplier: 5,
      rewardCoins,
      rewardEnhanceStones,
      rewardAdvEnhanceStones,
      rewardGodEssence,
      rewardChronoCrystals,
      rewardCosmicHearts,
      rewardTowerPetBoxes,
      dropGearDefIds,
      recommendedAtk: Math.max(500, Math.round(bossHp / 35)),
    };
  }

  // Normal Multi-Monster Wave floor (3 to 5 enemies simultaneously)
  const waveSize = 3 + ((floor - 1) % 3); // 3, 4, 5 monsters
  const totalHp = Math.round(rawCurveHp);
  const totalWaveAtk = Math.max(160, Math.round(160 * Math.pow(3_500_000 / 160, progress)));
  const damageReductionPct =
    floor >= 90 ? 85 : floor >= 80 ? 75 : floor >= 70 ? 65 : floor >= 60 ? 50 : floor >= 50 ? 30 : 0;

  const roleMultipliers =
    waveSize === 3
      ? [1.18, 0.96, 0.86]
      : waveSize === 4
      ? [1.22, 1.0, 0.92, 0.86]
      : [1.25, 1.05, 0.95, 0.9, 0.85];

  const enemies: TowerEnemyTemplate[] = Array.from({ length: waveSize }, (_, idx) => {
    const mult = roleMultipliers[idx] ?? 1;
    const mobHp = Math.max(500, Math.round((totalHp / waveSize) * mult));
    const mobAtk = Math.max(35, Math.round((totalWaveAtk / waveSize) * (2 - mult * 0.8)));
    const spriteId = zone.sprites[idx % zone.sprites.length];
    const baseName = zone.mobNames[idx % zone.mobNames.length];
    return {
      id: `tower-f${floor}-m${idx + 1}`,
      nameTh: `${baseName} #${idx + 1}`,
      spriteId,
      maxHp: mobHp,
      atk: mobAtk,
      isBoss: false,
      damageReductionPct,
    };
  });

  const sumHp = enemies.reduce((s, e) => s + e.maxHp, 0);
  const sumAtk = enemies.reduce((s, e) => s + e.atk, 0);
  const rewardCoins = Math.round(3500 * Math.pow(12_000_000 / 3500, progress));

  return {
    floor,
    isBossFloor: false,
    waveSize,
    zoneNameTh: zone.nameTh,
    titleTh: `หอคอยชั้นที่ ${floor} (กองทัพ ${waveSize} ตัว)`,
    enemies,
    totalHp: sumHp,
    totalAtk: sumAtk,
    damageReductionPct,
    ultimateEveryTurns: 4,
    ultimateMultiplier: 1.5,
    rewardCoins,
    rewardEnhanceStones: floor >= 20 ? 2 + Math.floor(floor / 20) : 1,
    rewardAdvEnhanceStones: floor >= 40 ? 1 + Math.floor((floor - 30) / 20) : 0,
    rewardGodEssence: floor >= 50 && floor % 5 === 0 ? 1 : 0,
    rewardChronoCrystals: 0,
    rewardCosmicHearts: 0,
    rewardTowerPetBoxes: 0,
    dropGearDefIds: [],
    recommendedAtk: Math.max(200, Math.round(sumHp / 30)),
  };
}

export function openTowerPetBox(
  petNumber: number,
  highestFloorCleared: number = 10,
  nowMs: number = Date.now(),
  nonce: number = 0
): OffspringAnimal {
  const roll = Math.random();
  const godSSSChance = highestFloorCleared >= 80 ? 0.18 : highestFloorCleared >= 50 ? 0.14 : 0.10;
  const godSSChance = highestFloorCleared >= 60 ? 0.32 : 0.26;
  const rolledTier: AnimalRarity =
    roll < godSSSChance ? 'godSSS' : roll < godSSSChance + godSSChance ? 'godSS' : 'godS';
  return createFusedPetForTier(rolledTier, petNumber, [], nowMs, nonce);
}

export const INITIAL_CHARACTER: CharacterConfig = {
  name: 'น้องมิ้นท์',
  gender: 'female',
  skinTone: '#FDE2C8',
  hairStyle: 'long',
  hairColor: '#5C3A21',
  outfitStyle: 'overall',
  outfitColor: '#3B82F6',
  hat: 'straw',
};

export const INITIAL_MAP_ENTITIES: MapEntity[] = [
  // Starter Farm House (Lv.1, 2x2) inside 8x8 unlocked center (4..11)
  {
    id: 'house-starter',
    kind: 'house',
    row: 4,
    col: 4,
    size: 2,
  },
  // 6 Starter Garden Plots inside 8x8 unlocked center
  { id: 'plot-1', kind: 'plot', row: 6, col: 7, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
  { id: 'plot-2', kind: 'plot', row: 6, col: 8, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
  { id: 'plot-3', kind: 'plot', row: 6, col: 9, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
  { id: 'plot-4', kind: 'plot', row: 7, col: 7, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
  { id: 'plot-5', kind: 'plot', row: 7, col: 8, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
  { id: 'plot-6', kind: 'plot', row: 7, col: 9, size: 1, plotStatus: 'EMPTY', cropId: null, wateredAt: null, readyAt: null, splashNonce: 0 },
];

export const INITIAL_PLOTS: PlotData[] = Array.from({ length: 6 }, (_, index) => ({
  id: index + 1,
  status: 'EMPTY',
  cropId: null,
  wateredAt: null,
  readyAt: null,
  splashNonce: 0,
}));

export const INITIAL_GAME_STATE: GameState = {
  coins: 160,
  potions: 2,
  dragonPotions: 0,
  sacredPotions: 0,
  godEssence: 0,
  chronoCrystals: 0,
  cosmicHearts: 0,
  enhanceStones: 0,
  advEnhanceStones: 0,
  towerPetBoxes: 0,
  ascensionPity: {
    godS: 0,
    godSS: 0,
    godSSS: 0,
  },
  seeds: {
    carrot: 2,
    corn: 0,
    tomato: 0,
  },
  harvested: {
    carrot: 0,
    corn: 0,
    tomato: 0,
  },
  fruitCount: 0,
  animalProducts: {
    egg: 0,
    milk: 0,
    wool: 0,
    truffle: 0,
    fluff: 0,
    dragon_scale: 0,
    god_dust: 0,
  },
  materials: {
    plank: 3,
    peg: 3,
    nail: 2,
    stone: 1,
    hammer: 0,
  },
  unlockedSize: 8,
  farmSize: 8,
  expansionLevel: 0,
  houseLevel: 1,
  playerPos: { row: 7, col: 5 },
  mapEntities: INITIAL_MAP_ENTITIES,
  plots: INITIAL_PLOTS,
  totalHarvestedCount: 0,
  totalEarnedCoins: 0,
  character: INITIAL_CHARACTER,
  fatherBreeder: null,
  motherBreeder: null,
  offspring: [],
  selectedPartyIds: [],
  breedSuccessCount: 0,
  breedFailCount: 0,
  bossClears: {},
  gearInventory: [],
  equippedGear: {
    weaponUid: null,
    armorUid: null,
  },
};
