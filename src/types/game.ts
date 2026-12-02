export type CropId = 'carrot' | 'corn' | 'tomato';

export type PlotStatus = 'EMPTY' | 'NEEDS_WATER' | 'GROWING' | 'READY';

export type ActiveTool =
  | 'SMART'
  | 'WATER'
  | 'HARVEST'
  | `SEED_${CropId}`;

export type BuildItemKind = 'plot' | 'tree' | 'pen' | 'house';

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
  | 'primal_beast';

export type AnimalProductId = 'egg' | 'milk' | 'wool' | 'truffle' | 'fluff';

export type AnimalRarity = 'Common' | 'Rare' | 'Legendary' | 'God';

export type PassiveSkillId =
  | 'crit_double'
  | 'regen_turn'
  | 'ember_thorns'
  | 'god_crit_fury'
  | 'god_immortal_regen';

export interface PassiveSkillDef {
  id: PassiveSkillId;
  nameTh: string;
  descriptionTh: string;
  tier: 'Legendary' | 'God';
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

export type BossDifficulty = 'Easy' | 'Normal' | 'Hard' | 'Hell' | 'Impossible';

export type GearSlot = 'weapon' | 'armor';
export type GearTier = 1 | 2 | 3 | 4;

export interface GearItemDef {
  id: string;
  slot: GearSlot;
  tier: GearTier;
  rarity: AnimalRarity;
  nameTh: string;
  descriptionTh: string;
  bonusAtk: number;
  bonusHp: number;
}

export interface OwnedGearItem {
  uid: string;
  defId: string;
  quantity: number;
  obtainedAt: number;
}

export interface EquippedGearState {
  weaponUid: string | null;
  armorUid: string | null;
}

export type EquipmentBossMechanic =
  | 'stun_charge'
  | 'evade_double'
  | 'aoe_def_break'
  | 'enrage_lifesteal';

export interface BossDef {
  id: string;
  stage: number;
  difficulty: BossDifficulty;
  dungeonNameTh: string;
  nameTh: string;
  subtitleTh: string;
  maxHp: number;
  atk: number;
  hasArmor?: boolean;
  armorReductionPct?: number;
  ultimateEveryTurns: number;
  ultimateMultiplier: number;
  rewardCoins: number;
  rewardPotions: number;
  rewardDragonPotions?: number;
  dragonPotionChance?: number;
  rewardSacredPotions?: number;
  sacredPotionChance?: number;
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
}

export interface HouseUpgradeConfig {
  targetLevel: 2 | 3;
  titleTh: string;
  descriptionTh: string;
  coinCost: number;
  materialsCost: Partial<Record<MaterialId, number>>;
  maxPensUnlocked: number;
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

export interface GameState {
  coins: number;
  potions: number;
  dragonPotions: number;
  sacredPotions: number;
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

export const LEGENDARY_BREED_MIN_LEVEL = 5;
export const LEGENDARY_BREED_CHANCE = 25;
export const GOD_BREED_MIN_LEVEL = 10;
export const GOD_BREED_CHANCE = 10;

export function normalizeRarity(raw?: string | null): AnimalRarity {
  if (!raw) return 'Common';
  const r = raw.trim();
  if (r === 'God' || r === 'เทพเจ้า') return 'God';
  if (r === 'Legendary' || r === 'ตำนาน') return 'Legendary';
  if (r === 'Rare' || r === 'หายาก') return 'Rare';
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

export const BUILDING_ORDER: BuildItemKind[] = ['plot', 'tree', 'pen', 'house'];

export const BUILDINGS: Record<BuildItemKind, BuildingDefinition> = {
  plot: {
    kind: 'plot',
    nameTh: 'แปลงผัก',
    descriptionTh: 'ขนาด 1×1 ช่อง · สำหรับปลูกแครอท ข้าวโพด มะเขือเทศ',
    price: 20,
    size: 1,
  },
  tree: {
    kind: 'tree',
    nameTh: 'ต้นไม้ผล',
    descriptionTh: 'ขนาด 1×1 ช่อง · ออกผลให้เก็บได้ทุก 15 วิโดยไม่ต้องปลูกใหม่',
    price: 100,
    size: 1,
  },
  pen: {
    kind: 'pen',
    nameTh: 'คอกสัตว์เลี้ยง',
    descriptionTh: 'ขนาด 2×2 ช่อง · เพิ่มที่เลี้ยงสัตว์ (จำกัดตามเลเวลบ้าน)',
    price: 150,
    size: 2,
  },
  house: {
    kind: 'house',
    nameTh: 'บ้านฟาร์ม',
    descriptionTh: 'ขนาด 2×2 ช่อง · วางได้ 1 หลังเริ่มต้น เลเวล 1',
    price: 0,
    size: 2,
  },
};

export const HOUSE_MAX_PENS: Record<number, number> = {
  1: 1,
  2: 3,
  3: 6,
};

export const HOUSE_UPGRADES: Record<2 | 3, HouseUpgradeConfig> = {
  2: {
    targetLevel: 2,
    titleTh: 'บ้านไม้สองชั้นอบอุ่น (Lv.2)',
    descriptionTh: 'บ้านหลังใหญ่ขึ้นโทนฟ้า-เทอร์ราคอตตา พร้อมปลดล็อกคอกสัตว์สูงสุด 3 คอก',
    coinCost: 150,
    materialsCost: { plank: 4, nail: 2, stone: 2 },
    maxPensUnlocked: 3,
  },
  3: {
    targetLevel: 3,
    titleTh: 'คฤหาสน์ฟาร์มหรูหรา (Lv.3)',
    descriptionTh: 'คฤหาสน์หลังใหญ่หลังคามรกตขลิบทอง พร้อมปลดล็อกคอกสัตว์สูงสุด 6 คอก',
    coinCost: 350,
    materialsCost: { plank: 6, nail: 4, stone: 4, hammer: 1 },
    maxPensUnlocked: 6,
  },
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

export const ANIMAL_PRODUCT_ORDER: AnimalProductId[] = [
  'egg',
  'milk',
  'wool',
  'truffle',
  'fluff',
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
};

export const PET_MAX_LEVEL = 12;

export const PET_PRODUCTION_SECONDS_BY_LEVEL: Record<number, number> = {
  1: 20,
  2: 17,
  3: 15,
  4: 13,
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
};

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
