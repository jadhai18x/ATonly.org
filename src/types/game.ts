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

export type AnimalSpeciesId = 'pig' | 'sheep' | 'chick' | 'cow' | 'bunny';

export type AnimalProductId = 'egg' | 'milk' | 'wool' | 'truffle' | 'fluff';

export type AnimalRarity = 'ธรรมดา' | 'หายาก' | 'ตำนาน';

export interface AnimalSpeciesDef {
  id: AnimalSpeciesId;
  nameTh: string;
  traitTh: string;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  buyPrice: number;
  productId: AnimalProductId;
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

export interface BossDef {
  id: string;
  stage: number;
  nameTh: string;
  subtitleTh: string;
  maxHp: number;
  atk: number;
  rewardCoins: number;
  rewardPotions: number;
  recommendedAtk: number;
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
  seeds: Record<CropId, number>;
  harvested: Record<CropId, number>;
  fruitCount: number;
  animalProducts: Record<AnimalProductId, number>;
  materials: Record<MaterialId, number>;
  unlockedSize: number; // 8..16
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
}

export const MAP_GRID_SIZE = 16;
export const FRUIT_TREE_INTERVAL_SEC = 15;
export const FRUIT_SELL_PRICE = 35;

export const EXPAND_COST_PLANK = 3;
export const EXPAND_COST_PEG = 3;

export const BREEDING_POTION_PRICE = 40;
export const BREEDING_POTION_PACK3_PRICE = 110;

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

export function getUnlockedBounds(unlockedSize: number): {
  minRow: number;
  maxRow: number;
  minCol: number;
  maxCol: number;
} {
  const clamped = Math.max(8, Math.min(MAP_GRID_SIZE, unlockedSize));
  const min = Math.floor((MAP_GRID_SIZE - clamped) / 2);
  const max = min + clamped - 1;
  return { minRow: min, maxRow: max, minCol: min, maxCol: max };
}

export function isTileUnlocked(row: number, col: number, unlockedSize: number): boolean {
  const b = getUnlockedBounds(unlockedSize);
  return row >= b.minRow && row <= b.maxRow && col >= b.minCol && col <= b.maxCol;
}

export const SPECIES_ORDER: AnimalSpeciesId[] = ['pig', 'sheep', 'chick', 'cow', 'bunny'];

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

export const PET_MAX_LEVEL = 5;

export const PET_PRODUCTION_SECONDS_BY_LEVEL: Record<number, number> = {
  1: 20,
  2: 16,
  3: 12,
  4: 9,
  5: 6,
};

export const PET_UPGRADE_COSTS: Record<number, PetUpgradeCost> = {
  2: {
    targetLevel: 2,
    coinCost: 40,
    cropsCost: { carrot: 2 },
    fruitCost: 0,
    hpGain: 18,
    atkGain: 5,
    defGain: 2,
  },
  3: {
    targetLevel: 3,
    coinCost: 80,
    cropsCost: { carrot: 2, corn: 2 },
    fruitCost: 0,
    hpGain: 22,
    atkGain: 6,
    defGain: 2,
  },
  4: {
    targetLevel: 4,
    coinCost: 140,
    cropsCost: { tomato: 2 },
    fruitCost: 1,
    hpGain: 26,
    atkGain: 7,
    defGain: 3,
  },
  5: {
    targetLevel: 5,
    coinCost: 220,
    cropsCost: { tomato: 3 },
    fruitCost: 2,
    hpGain: 34,
    atkGain: 9,
    defGain: 4,
  },
};

export const ANIMAL_SPECIES: Record<AnimalSpeciesId, AnimalSpeciesDef> = {
  pig: {
    id: 'pig',
    nameTh: 'หมูชมพู',
    traitTh: 'พลังชีวิตสูง · ผลิตเห็ดทรัฟเฟิล',
    baseHp: 95,
    baseAtk: 16,
    baseDef: 8,
    buyPrice: 100,
    productId: 'truffle',
    accentHex: '#EC4899',
    softBgHex: '#FDF2F8',
  },
  sheep: {
    id: 'sheep',
    nameTh: 'แกะขนปุย',
    traitTh: 'ป้องกันเหนียวแน่น · ผลิตขนแกะนุ่ม',
    baseHp: 85,
    baseAtk: 15,
    baseDef: 11,
    buyPrice: 110,
    productId: 'wool',
    accentHex: '#0EA5E9',
    softBgHex: '#F0F9FF',
  },
  chick: {
    id: 'chick',
    nameTh: 'ไก่น้อยทอง',
    traitTh: 'โจมตีแรง · ผลิตไข่ไก่สด',
    baseHp: 72,
    baseAtk: 22,
    baseDef: 5,
    buyPrice: 80,
    productId: 'egg',
    accentHex: '#D97706',
    softBgHex: '#FFFBEB',
  },
  cow: {
    id: 'cow',
    nameTh: 'วัวนมจอมพลัง',
    traitTh: 'ทั้งอึดและตีหนัก · ผลิตนมวัวสด',
    baseHp: 105,
    baseAtk: 18,
    baseDef: 9,
    buyPrice: 140,
    productId: 'milk',
    accentHex: '#475569',
    softBgHex: '#F8FAFC',
  },
  bunny: {
    id: 'bunny',
    nameTh: 'กระต่ายสายฟ้า',
    traitTh: 'คริติคอลสูง · ผลิตขนปุยนำโชค',
    baseHp: 76,
    baseAtk: 21,
    baseDef: 6,
    buyPrice: 120,
    productId: 'fluff',
    accentHex: '#9333EA',
    softBgHex: '#FAF5FF',
  },
};

export const DUNGEON_BOSSES: BossDef[] = [
  {
    id: 'slime_king',
    stage: 1,
    nameTh: 'ราชาสไลม์เขียว',
    subtitleTh: 'บอสชั้นที่ 1 · ป่ามอสส์',
    maxHp: 140,
    atk: 16,
    rewardCoins: 65,
    rewardPotions: 1,
    recommendedAtk: 16,
  },
  {
    id: 'boar_knight',
    stage: 2,
    nameTh: 'หมูป่าเกราะหนาม',
    subtitleTh: 'บอสชั้นที่ 2 · ถ้ำหินผา',
    maxHp: 240,
    atk: 24,
    rewardCoins: 130,
    rewardPotions: 2,
    recommendedAtk: 30,
  },
  {
    id: 'harvest_dragon',
    stage: 3,
    nameTh: 'มังกรพืชผักโบราณ',
    subtitleTh: 'บอสชั้นที่ 3 · วิหารพฤกษา',
    maxHp: 380,
    atk: 34,
    rewardCoins: 240,
    rewardPotions: 3,
    recommendedAtk: 48,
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
};
