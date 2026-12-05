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

export type HairStyleId =
  | 'short'
  | 'long'
  | 'ponytail'
  | 'warrior'
  | 'celestial'
  | 'twin'
  | 'bob';
export type OutfitStyleId = 'overall' | 'casual' | 'explorer' | 'royal' | 'god';
export type BottomStyleId = 'jeans' | 'adventurer' | 'steel_greaves' | 'god_silk';
export type HatId = 'none' | 'straw' | 'cat' | 'flower' | 'crown' | 'knight';
export type WeaponVisualId =
  | 'none'
  | 'sword'
  | 'greatsword'
  | 'staff'
  | 'spear'
  | 'hammer'
  | 'cosmic_sword';

export interface CharacterConfig {
  name: string;
  gender: Gender;
  skinTone: string;
  hairStyle: HairStyleId;
  hairColor: string;
  outfitStyle: OutfitStyleId;
  bottomStyle?: BottomStyleId;
  outfitColor: string;
  hat: HatId;
  weaponStyle?: WeaponVisualId;
}

export function resolveDefaultBottomStyle(outfitStyle: OutfitStyleId): BottomStyleId {
  if (outfitStyle === 'overall') return 'jeans';
  if (outfitStyle === 'casual') return 'jeans';
  if (outfitStyle === 'royal') return 'adventurer';
  if (outfitStyle === 'explorer') return 'steel_greaves';
  return 'god_silk';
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
  | 'Nightmare'
  | 'Abyssal'
  | 'Ragnarok'
  | 'Transcendence'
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
  bonusDef: number;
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

export const MAX_GEAR_ENHANCE_LEVEL = 20;
export const ENHANCE_STONE_PRICE = 10000;
export const ADV_ENHANCE_STONE_PRICE = 10000;

export type EquipmentBossMechanic =
  | 'stun_charge'
  | 'evade_double'
  | 'aoe_def_break'
  | 'enrage_lifesteal'
  | 'abyssal_nightmare'
  | 'endgame_destroyer'
  | 'endgame_primordial'
  | 'endgame_void'
  | 'endgame_cosmic'
  | 'tier_nightmare'
  | 'tier_abyssal'
  | 'tier_ragnarok'
  | 'tier_transcendence';

export type DungeonTier =
  | 'low'
  | 'mid'
  | 'high'
  | 'nightmare'
  | 'abyssal'
  | 'ragnarok'
  | 'transcendence'
  | 'destroyer'
  | 'primordial'
  | 'void_monarch'
  | 'cosmic_creator';

export const DUNGEON_TIER_ORDER: DungeonTier[] = [
  'low',
  'mid',
  'high',
  'nightmare',
  'abyssal',
  'ragnarok',
  'transcendence',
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
    badgeText: '1× เริ่มต้น',
    statMult: 1,
    coinMult: 1,
    summaryTh: 'ค่าพลังเริ่มต้น · เหมาะสำหรับสัตว์เลี้ยง Common ถึง Rare และอุปกรณ์พื้นฐาน',
    requirementHintTh: 'ทีม Common / Rare พร้อมเกราะพื้นฐาน',
  },
  mid: {
    id: 'mid',
    labelTh: 'ระดับกลาง (Mid)',
    shortLabelTh: 'ระดับกลาง',
    badgeText: 'ATK/DEF 100–350',
    statMult: 1.8,
    coinMult: 1.8,
    summaryTh: 'บอส ATK & DEF ระดับกลาง · ดรอปไอเทม Legendary, หินตีบวก & อุปกรณ์ระดับกลาง',
    requirementHintTh: 'ทีม Rare / Legendary + อุปกรณ์ตีบวก +1 ถึง +7',
  },
  high: {
    id: 'high',
    labelTh: 'ระดับสูง (High)',
    shortLabelTh: 'ระดับสูง',
    badgeText: 'ATK/DEF 250–520',
    statMult: 2.8,
    coinMult: 2.8,
    summaryTh: 'บอส ATK & DEF สูง · ดรอปไอเทม God, หินตีบวก & อุปกรณ์ระดับสูง',
    requirementHintTh: 'ทีม Legendary / God + อุปกรณ์ตีบวก +5 ถึง +10',
  },
  nightmare: {
    id: 'nightmare',
    labelTh: 'ระดับฝันร้าย (Nightmare)',
    shortLabelTh: 'ฝันร้าย',
    badgeText: 'ATK 5K · DEF 4.5K',
    statMult: 8,
    coinMult: 5,
    summaryTh:
      'ขั้น 1 · บอส ATK 5,000 | DEF 4,500 | HP 250,000 · สัตว์เลี้ยงที่ไม่มีของตีบวกและบัฟจะตีแทบไม่เข้า!',
    requirementHintTh: 'ทีม godS–godSSS พร้อมอาวุธ-เกราะตีบวก +10 ขึ้นไป + บัฟรูปปั้น & คอสตูม',
  },
  abyssal: {
    id: 'abyssal',
    labelTh: 'ระดับขุมนรกอเวจี (Abyssal)',
    shortLabelTh: 'ขุมนรกอเวจี',
    badgeText: 'ATK 12K · DEF 10K',
    statMult: 16,
    coinMult: 6.5,
    summaryTh:
      'ขั้น 2 · บอส ATK 12,000 | DEF 10,000 | HP 1,000,000 + สกิลลดเกราะ DEF ทีมเรา 30%!',
    requirementHintTh: 'ทีม godSS / godSSS + อุปกรณ์ตีบวก +13 ถึง +16 + รูปปั้นและออร่า',
  },
  ragnarok: {
    id: 'ragnarok',
    labelTh: 'ระดับจุดจบแห่งทวยเทพ (Ragnarok)',
    shortLabelTh: 'จุดจบทวยเทพ',
    badgeText: 'ATK 22K · DEF 18K',
    statMult: 28,
    coinMult: 8,
    summaryTh:
      'ขั้น 3 · บอส ATK 22,000 | DEF 18,000 | HP 3,500,000 + ลบล้างบัฟทีม + พิษ 15% Max HP ทุกเทิร์น!',
    requirementHintTh: 'ทีม godSSS + อุปกรณ์ +16 ถึง +18 + บัฟรูปปั้น + ฉายา & ออร่า',
  },
  transcendence: {
    id: 'transcendence',
    labelTh: 'ระดับไร้เทียมทาน (Transcendence)',
    shortLabelTh: 'ไร้เทียมทาน',
    badgeText: 'ATK 35K · DEF 28K',
    statMult: 45,
    coinMult: 10,
    summaryTh:
      'ขั้น 4 สูงสุด · บอส ATK 35,000 | DEF 28,000 | HP 10,000,000 + เกราะลดดาเมจ 70% + ไม้ตายหมู่ ×2.5 ทุก 3 เทิร์น!',
    requirementHintTh: 'End-Game สูงสุด: ทีม godSSS + อาวุธเกราะ +18 ถึง +20 + บัฟครบชุด!',
  },
  destroyer: {
    id: 'destroyer',
    labelTh: 'ระดับฝันร้าย (Nightmare)',
    shortLabelTh: 'ฝันร้าย',
    badgeText: 'ATK 5K · DEF 4.5K',
    statMult: 8,
    coinMult: 5,
    summaryTh:
      'ขั้น 1 · บอส ATK 5,000 | DEF 4,500 | HP 250,000 · สัตว์เลี้ยงที่ไม่มีของตีบวกและบัฟจะตีแทบไม่เข้า!',
    requirementHintTh: 'ทีม godS–godSSS พร้อมอาวุธ-เกราะตีบวก +10 ขึ้นไป',
  },
  primordial: {
    id: 'primordial',
    labelTh: 'ระดับขุมนรกอเวจี (Abyssal)',
    shortLabelTh: 'ขุมนรกอเวจี',
    badgeText: 'ATK 12K · DEF 10K',
    statMult: 16,
    coinMult: 6.5,
    summaryTh:
      'ขั้น 2 · บอส ATK 12,000 | DEF 10,000 | HP 1,000,000 + สกิลลด DEF ทีม 30%!',
    requirementHintTh: 'ทีม godSS / godSSS + อุปกรณ์ตีบวก +13 ขึ้นไป',
  },
  void_monarch: {
    id: 'void_monarch',
    labelTh: 'ระดับจุดจบแห่งทวยเทพ (Ragnarok)',
    shortLabelTh: 'จุดจบทวยเทพ',
    badgeText: 'ATK 22K · DEF 18K',
    statMult: 28,
    coinMult: 8,
    summaryTh:
      'ขั้น 3 · บอส ATK 22,000 | DEF 18,000 | HP 3,500,000 + ลบล้างบัฟ + พิษ 15%/เทิร์น!',
    requirementHintTh: 'ทีม godSSS + อุปกรณ์ตีบวก +16 ขึ้นไป',
  },
  cosmic_creator: {
    id: 'cosmic_creator',
    labelTh: 'ระดับไร้เทียมทาน (Transcendence)',
    shortLabelTh: 'ไร้เทียมทาน',
    badgeText: 'ATK 35K · DEF 28K',
    statMult: 45,
    coinMult: 10,
    summaryTh:
      'ขั้น 4 สูงสุด · บอส ATK 35,000 | DEF 28,000 | HP 10,000,000 + ลดดาเมจ 70% + ไม้ตายหมู่ ×2.5 ทุก 3 เทิร์น!',
    requirementHintTh: 'ทีม godSSS + อุปกรณ์ตีบวก +18 ถึง +20',
  },
};

/**
 * Shared Minimum Damage Floor Formula:
 * Math.max(Math.floor(ATK * 0.05), ATK - (DEF * 0.8)), floored at 1 if ATK > 0.
 * Optionally applies defender damageReductionPct (e.g. Transcendence 70% DR armor).
 */
export function computeDungeonDamage(
  rawAtk: number,
  defenderDef: number,
  damageReductionPct: number = 0
): { damage: number; usedMinimumFloor: boolean; preReductionDamage: number } {
  const safeAtk = Math.max(0, rawAtk);
  if (safeAtk <= 0) {
    return { damage: 0, usedMinimumFloor: false, preReductionDamage: 0 };
  }
  const minFloor = Math.max(1, Math.floor(safeAtk * 0.05));
  const rawAfterDef = Math.round(safeAtk - Math.max(0, defenderDef) * 0.8);
  const usedMinimumFloor = rawAfterDef < minFloor;
  const preReductionDamage = Math.max(minFloor, rawAfterDef);
  const drMult =
    damageReductionPct > 0 ? Math.max(0.05, 1 - damageReductionPct / 100) : 1;
  const damage = Math.max(1, Math.round(preReductionDamage * drMult));
  return { damage, usedMinimumFloor, preReductionDamage };
}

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
  def: number;
  hasArmor?: boolean;
  armorReductionPct?: number;
  abyssalArmorPct?: number;
  damageReductionPct?: number;
  lifestealPct?: number;
  hasDispelSkill?: boolean;
  dispelAtkDebuffPct?: number;
  defDebuffSkillPct?: number;
  poisonMaxHpPct?: number;
  isUltimateAoe?: boolean;
  selfHealEveryTurns?: number;
  selfHealAmount?: number;
  hasAbyssalDebuffs?: boolean;
  isExtremeAbyss?: boolean;
  ultimateEveryTurns: number;
  ultimateMultiplier: number;
  rewardCoins: number;
  rewardCoinsMin?: number;
  rewardCoinsMax?: number;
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

export type CosmicTitleId =
  | 'farm_deity'
  | 'god_slayer'
  | 'immortal_king'
  | 'world_creator_admin';
export type CharacterAuraId = 'heavenly_wings' | 'solar_halo' | 'dark_lightning';

export interface CosmicTitleDef {
  id: CosmicTitleId;
  nameTh: string;
  tagTh: string;
  descriptionTh: string;
  statSummaryTh: string;
  incomeBonusPct: number;
  petAtkBonusPct: number;
  petHpBonusPct: number;
  bossArmorPiercePct: number;
  turnRegenPct: number;
  themeColors: [string, string, string];
}

export interface CharacterAuraDef {
  id: CharacterAuraId;
  nameTh: string;
  subtitleTh: string;
  descriptionTh: string;
  statSummaryTh: string;
  allStatsBonusPct: number;
  moveSpeedBonusPct: number;
  accentHex: string;
  glowHex: string;
}

export interface DivineGachaPullEntry {
  pullNumber: number;
  isJackpot: boolean;
  isPityTriggered: boolean;
  rewardKind:
    | 'aura'
    | 'title'
    | 'duplicate_jackpot'
    | 'advEnhanceStones'
    | 'sacredPotions'
    | 'cosmicHearts';
  auraId?: CharacterAuraId;
  titleId?: CosmicTitleId;
  amount?: number;
  labelTh: string;
}

export interface TowerProgressData {
  highestClearedFloor: number;
  selectedFloor: number;
}

export interface DailyDungeonTrackerData {
  dateKey: string;
  remaining: Record<string, number>;
}

export interface DungeonBattleHistoryRecord {
  id: string;
  timestamp: number;
  modeLabel: string;
  targetName: string;
  outcome: 'VICTORY' | 'DEFEAT';
  note?: string;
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
  unlockedTitles?: CosmicTitleId[];
  unlockedAuras?: CharacterAuraId[];
  equippedTitle?: CosmicTitleId | null;
  equippedAura?: CharacterAuraId | null;
  divineGachaPity?: number;
  divineGachaTotalPulls?: number;
  isAdminMode?: boolean;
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
  towerProgress?: TowerProgressData;
  dungeonDailyTracker?: DailyDungeonTrackerData;
  dungeonBattleHistory?: DungeonBattleHistoryRecord[];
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
    atkRangeLabel: 'ATK 10-50 · DEF 10-35',
    hpRangeLabel: 'HP 100-250',
    badgeClass: 'border border-stone-300 bg-white text-stone-700',
    cardClass: 'border-[#E6DAC8] bg-white',
    textClass: 'text-stone-700',
  },
  Rare: {
    id: 'Rare',
    labelTh: 'Rare (กลายพันธุ์)',
    shortLabel: 'Rare',
    atkRangeLabel: 'ATK 50-120 · DEF 45-100',
    hpRangeLabel: 'HP 300-750',
    badgeClass: 'border border-sky-300 bg-sky-100 text-sky-900',
    cardClass: 'border-sky-300 bg-sky-50/70',
    textClass: 'text-sky-700',
  },
  Legendary: {
    id: 'Legendary',
    labelTh: 'Legendary (ตำนาน)',
    shortLabel: 'Legendary',
    atkRangeLabel: 'ATK 120-250 · DEF 110-220',
    hpRangeLabel: 'HP 850-1,800',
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
    atkRangeLabel: 'ATK 300-500 · DEF 260-440',
    hpRangeLabel: 'HP 2,000-3,800',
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
    atkRangeLabel: 'ATK 500-700 · DEF 460-650',
    hpRangeLabel: 'HP 4,000-5,800',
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
    atkRangeLabel: 'ATK 700-850 · DEF 660-820',
    hpRangeLabel: 'HP 6,000-7,800',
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
    atkRangeLabel: 'ATK 850-999 · DEF 830-999',
    hpRangeLabel: 'HP 8,000-9,999',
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
    descriptionTh: 'โอกาส 35% โจมตีติดคริติคอลแรง 1.75 เท่า (หลังหัก DEF)',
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
    descriptionTh: 'เพิ่มความต้านทานดาเมจ +15% และสะท้อนไฟ 15% ATK กลับใส่ศัตรู',
    tier: 'Legendary',
  },
  god_crit_fury: {
    id: 'god_crit_fury',
    nameTh: 'พิพากษาสุริยัน',
    descriptionTh: 'โอกาส 45% คริติคอล 2.0 เท่า และเพิ่มพลังโจมตีให้ทีม +10%',
    tier: 'God',
  },
  god_immortal_regen: {
    id: 'god_immortal_regen',
    nameTh: 'พรแห่งนิรันดร์',
    descriptionTh: 'ฟื้นฟูเลือดตัวเอง +12% และฟื้นฟูเพื่อนร่วมทีม +5% ทุกเทิร์น',
    tier: 'God',
  },
  gods_thunder_pierce: {
    id: 'gods_thunder_pierce',
    nameTh: 'สายฟ้าทลายเกราะ',
    descriptionTh: 'เจาะเกราะ DEF ศัตรู 20% และมีโอกาสติดคริติคอล 2.2 เท่า',
    tier: 'godS',
  },
  godss_cosmic_drain: {
    id: 'godss_cosmic_drain',
    nameTh: 'คลื่นจักรวาลดูดพลัง',
    descriptionTh: 'ลดพลังโจมตีศัตรู -15% และฟื้นฟูเลือดทั้งทีม +8% ทุกเทิร์น',
    tier: 'godSS',
  },
  godsss_omni_double: {
    id: 'godsss_omni_double',
    nameTh: 'พิพากษาคอสมิกอนันต์',
    descriptionTh: 'โจมตีเบิ้ล 2 ครั้งรวดทุกเทิร์น เจาะ DEF ศัตรู 25% และเพิ่มเงินรางวัลดันเจียน (เพดาน 10,000 บาท)',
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

  const marketStallCol = maxCol + 2;
  const worldMinRow = Math.min(0, minRow - 3);
  const worldMaxRow = Math.max(15, maxRow + 3);
  const worldMinCol = Math.min(0, minCol - 3);
  const worldMaxCol = maxCol + 6;

  // Kept for compatibility across legacy layout helpers
  const ranchStartCol = maxCol + 2;
  const ranchEndCol = worldMaxCol;
  const dungeonStartCol = worldMaxCol;
  const dungeonEndCol = worldMaxCol;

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
    roadMinCol: minCol,
    roadMaxCol: maxCol + 5,
    worldMinRow,
    worldMaxRow,
    worldMinCol,
    worldMaxCol,
    worldCols: worldMaxCol - worldMinCol + 1,
    worldRows: worldMaxRow - worldMinRow + 1,
    ranchPavilion: { row: 4, col: maxCol + 2, size: 2 },
    marketStall: { row: 5, col: marketStallCol, size: 1 },
    dungeonPortal: { row: 4, col: maxCol + 4, size: 2 },
    npcStartCol: maxCol + 5,
  };
}

export function isTileUnlocked(row: number, col: number, farmSize: number): boolean {
  const b = getUnlockedBounds(farmSize);
  return row >= b.minRow && row <= b.maxRow && col >= b.minCol && col <= b.maxCol;
}

export function isFixedWorldLandmark(row: number, col: number, farmSize: number): boolean {
  const layout = getWorldLayout(farmSize);
  return row === layout.marketStall.row && col === layout.marketStall.col;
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
  // Unlocked infinite farm grid
  if (isTileUnlocked(row, col, farmSize)) return true;
  // Connecting scenic road from farm gate to NPC market stall
  if (row >= 6 && row <= 8 && col >= layout.roadMinCol && col <= layout.roadMaxCol) {
    return true;
  }
  // Farm-side NPC market plaza & roaming meadow beside east gate
  if (
    col >= layout.maxCol + 1 &&
    col <= layout.maxCol + 5 &&
    row >= 4 &&
    row <= 11
  ) {
    return true;
  }
  return false;
}

export function isWithinWorldBounds(row: number, col: number, farmSize: number): boolean {
  const layout = getWorldLayout(farmSize);
  return (
    row >= layout.worldMinRow &&
    row <= layout.worldMaxRow &&
    col >= layout.worldMinCol &&
    col <= layout.worldMaxCol
  );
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

export interface PetStatBounds {
  minHp: number;
  maxHp: number;
  minAtk: number;
  maxAtk: number;
  minDef: number;
  maxDef: number;
}

export const PET_STAT_BOUNDS_BY_RARITY: Record<AnimalRarity, PetStatBounds> = {
  Common: { minHp: 100, maxHp: 280, minAtk: 10, maxAtk: 50, minDef: 10, maxDef: 40 },
  Rare: { minHp: 300, maxHp: 780, minAtk: 50, maxAtk: 120, minDef: 45, maxDef: 110 },
  Legendary: { minHp: 850, maxHp: 1850, minAtk: 120, maxAtk: 250, minDef: 110, maxDef: 230 },
  God: { minHp: 2000, maxHp: 3800, minAtk: 300, maxAtk: 500, minDef: 260, maxDef: 450 },
  godS: { minHp: 4000, maxHp: 5800, minAtk: 500, maxAtk: 700, minDef: 460, maxDef: 660 },
  godSS: { minHp: 6000, maxHp: 7800, minAtk: 700, maxAtk: 850, minDef: 660, maxDef: 830 },
  godSSS: { minHp: 8000, maxHp: 9999, minAtk: 850, maxAtk: 999, minDef: 830, maxDef: 999 },
};

export function clampPetStatsToRebalance(
  rarityRaw: AnimalRarity | string | undefined,
  raw: { hp?: number; maxHp?: number; atk?: number; def?: number; level?: number },
  enforceTierMax: boolean = false
): { hp: number; maxHp: number; atk: number; def: number } {
  const rarity = normalizeRarity(rarityRaw);
  const bounds = PET_STAT_BOUNDS_BY_RARITY[rarity];
  const level = Math.max(1, Math.min(12, Math.floor(Number(raw.level ?? 1) || 1)));
  const lvRatio = (level - 1) / 11;

  const rawMaxHp = Number(raw.maxHp ?? bounds.minHp) || bounds.minHp;
  const rawAtk = Number(raw.atk ?? bounds.minAtk) || bounds.minAtk;
  const rawDef = Number(raw.def ?? bounds.minDef) || bounds.minDef;

  // If loading legacy inflated save stats (> 999 ATK/DEF or > 9999 HP), map smoothly by tier & level
  const needsRescale = rawAtk > 999 || rawDef > 999 || rawMaxHp > 9999;

  let maxHp: number;
  let atk: number;
  let def: number;

  if (needsRescale) {
    maxHp = Math.round(bounds.minHp + (bounds.maxHp - bounds.minHp) * (0.25 + lvRatio * 0.72));
    atk = Math.round(bounds.minAtk + (bounds.maxAtk - bounds.minAtk) * (0.25 + lvRatio * 0.72));
    def = Math.round(bounds.minDef + (bounds.maxDef - bounds.minDef) * (0.25 + lvRatio * 0.72));
  } else {
    const capHp = enforceTierMax ? bounds.maxHp : 9999;
    const capAtk = enforceTierMax ? bounds.maxAtk : 999;
    const capDef = enforceTierMax ? bounds.maxDef : 999;
    maxHp = Math.max(100, Math.min(capHp, Math.round(rawMaxHp)));
    atk = Math.max(1, Math.min(capAtk, Math.round(rawAtk)));
    def = Math.max(1, Math.min(capDef, Math.round(rawDef)));
  }

  const rawHp = Number(raw.hp ?? maxHp);
  const hpRatio = rawMaxHp > 0 ? Math.max(0, Math.min(1, rawHp / rawMaxHp)) : 1;
  const hp = needsRescale ? Math.max(1, Math.round(maxHp * hpRatio)) : Math.max(1, Math.min(maxHp, Math.round(rawHp)));

  return { hp, maxHp, atk, def };
}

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

  let maxHp = 140;
  let atk = 30;
  let def = 18;
  let passiveSkill: PassiveSkillId | undefined = sDef.defaultPassive;

  if (targetTier === 'Rare') {
    maxHp = rollRange(340, 560);
    atk = rollRange(60, 105);
    def = rollRange(50, 90);
    passiveSkill = undefined;
  } else if (targetTier === 'Legendary') {
    maxHp = rollRange(920, 1450);
    atk = rollRange(145, 225);
    def = rollRange(125, 195);
    const legPassives: PassiveSkillId[] = ['crit_double', 'regen_turn', 'ember_thorns'];
    passiveSkill =
      sDef.defaultPassive ?? legPassives[Math.floor(Math.random() * legPassives.length)];
  } else if (targetTier === 'God') {
    maxHp = rollRange(2200, 3200);
    atk = rollRange(330, 460);
    def = rollRange(280, 410);
    const godPassives: PassiveSkillId[] = ['god_crit_fury', 'god_immortal_regen'];
    passiveSkill =
      sDef.defaultPassive ?? godPassives[Math.floor(Math.random() * godPassives.length)];
  } else if (targetTier === 'godS') {
    maxHp = rollRange(4200, 5200);
    atk = rollRange(520, 660);
    def = rollRange(480, 610);
    passiveSkill = sDef.defaultPassive ?? 'gods_thunder_pierce';
  } else if (targetTier === 'godSS') {
    maxHp = rollRange(6200, 7200);
    atk = rollRange(720, 820);
    def = rollRange(680, 790);
    passiveSkill = sDef.defaultPassive ?? 'godss_cosmic_drain';
  } else if (targetTier === 'godSSS') {
    maxHp = rollRange(8200, 9200);
    atk = rollRange(870, 960);
    def = rollRange(850, 955);
    passiveSkill = sDef.defaultPassive ?? 'godsss_omni_double';
  } else {
    maxHp = rollRange(110, 190);
    atk = rollRange(18, 42);
    def = rollRange(12, 30);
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

export const DIVINE_ASCENSION_BOX_PRICE = 100_000_000;
export const DIVINE_ASCENSION_JACKPOT_RATE = 0.001; // 0.1%
export const DIVINE_ASCENSION_PITY_MAX = 1000;

export const DIVINE_BOX_TITLE_ORDER: CosmicTitleId[] = [
  'farm_deity',
  'god_slayer',
  'immortal_king',
];

export const COSMIC_TITLE_ORDER: CosmicTitleId[] = [
  'farm_deity',
  'god_slayer',
  'immortal_king',
  'world_creator_admin',
];

export const COSMIC_TITLES: Record<CosmicTitleId, CosmicTitleDef> = {
  farm_deity: {
    id: 'farm_deity',
    nameTh: 'มหาเทพแห่งฟาร์ม',
    tagTh: '[มหาเทพแห่งฟาร์ม]',
    descriptionTh: 'ฉายาเรืองแสงระดับจักรวาล เพิ่มรายได้การขายผัก ผลไม้ และผลผลิตสัตว์ทั้งหมด',
    statSummaryTh: 'รายได้ขายผัก & ผลผลิตสัตว์ทั้งหมด +500%',
    incomeBonusPct: 500,
    petAtkBonusPct: 0,
    petHpBonusPct: 0,
    bossArmorPiercePct: 0,
    turnRegenPct: 0,
    themeColors: ['#FDE047', '#34D399', '#F472B6'],
  },
  god_slayer: {
    id: 'god_slayer',
    nameTh: 'ผู้พิชิตพระเจ้า',
    tagTh: '[ผู้พิชิตพระเจ้า]',
    descriptionTh: 'ฉายาผู้สังหารทวยเทพ ปลดปล่อยพลังทำลายล้างและทะลวงเกราะบอสระดับสูง',
    statSummaryTh: 'ATK สัตว์เลี้ยงทุกตัว +15% · เจาะ DEF บอส +10%',
    incomeBonusPct: 0,
    petAtkBonusPct: 15,
    petHpBonusPct: 0,
    bossArmorPiercePct: 10,
    turnRegenPct: 0,
    themeColors: ['#F97316', '#FACC15', '#EC4899'],
  },
  immortal_king: {
    id: 'immortal_king',
    nameTh: 'ราชันย์อมตะ',
    tagTh: '[ราชันย์อมตะ]',
    descriptionTh: 'ฉายาจักรพรรดิผู้เป็นนิรันดร์ มอบพลังชีวิตและฟื้นฟูทีมต่อเนื่อง',
    statSummaryTh: 'HP สัตว์เลี้ยงทุกตัว +25% · ฟื้นฟูเลือด 10% ทุกเทิร์น',
    incomeBonusPct: 0,
    petAtkBonusPct: 0,
    petHpBonusPct: 25,
    bossArmorPiercePct: 0,
    turnRegenPct: 10,
    themeColors: ['#38BDF8', '#C084FC', '#FDE047'],
  },
  world_creator_admin: {
    id: 'world_creator_admin',
    nameTh: 'ผู้สร้างโลก (ADMIN)',
    tagTh: '[ผู้สร้างโลก (ADMIN)]',
    descriptionTh: 'ฉายาลับสูงสุดแห่งผู้ดูแลระบบ เปล่งแสงสีรุ้งเรืองแสงรอบตัวและมอบพลังสูงสุดทุกด้าน',
    statSummaryTh: 'รายได้ +999% · ATK/HP +100% · เจาะเกราะ +35% · ฟื้นฟู 25%/เทิร์น',
    incomeBonusPct: 999,
    petAtkBonusPct: 100,
    petHpBonusPct: 100,
    bossArmorPiercePct: 35,
    turnRegenPct: 25,
    themeColors: ['#F43F5E', '#FACC15', '#06B6D4'],
  },
};

export const CHARACTER_AURA_ORDER: CharacterAuraId[] = [
  'heavenly_wings',
  'solar_halo',
  'dark_lightning',
];

export const CHARACTER_AURAS: Record<CharacterAuraId, CharacterAuraDef> = {
  heavenly_wings: {
    id: 'heavenly_wings',
    nameTh: 'ปีกแสงสวรรค์',
    subtitleTh: 'Heavenly Light Wings',
    descriptionTh: 'ปีกเทพสวรรค์สีทองขาวประกายรุ้ง กางสยายและกระพือรอบตัวตลอดเวลา',
    statSummaryTh: 'All Stats (ATK & HP) +15% · เดินไวขึ้น +50%',
    allStatsBonusPct: 15,
    moveSpeedBonusPct: 50,
    accentHex: '#FDE047',
    glowHex: 'rgba(250, 204, 21, 0.78)',
  },
  solar_halo: {
    id: 'solar_halo',
    nameTh: 'วงแหวนสุริยเทพ',
    subtitleTh: 'Solar Deity Halo',
    descriptionTh: 'วงแหวนสุริยะ 3 มิติพร้อมอักขระแสงหมุนวนรอบตัวละครผู้เล่นตลอดเวลา',
    statSummaryTh: 'All Stats (ATK & HP) +15% · เดินไวขึ้น +50%',
    allStatsBonusPct: 15,
    moveSpeedBonusPct: 50,
    accentHex: '#FB923C',
    glowHex: 'rgba(249, 115, 22, 0.78)',
  },
  dark_lightning: {
    id: 'dark_lightning',
    nameTh: 'ออร่าสายฟ้าทมิฬ',
    subtitleTh: 'Abyssal Dark Lightning Aura',
    descriptionTh: 'คลื่นสายฟ้าสีม่วงดำและอนุภาคพลังงานมืดหมุนวนปะทุรอบตัวละคร',
    statSummaryTh: 'All Stats (ATK & HP) +15% · เดินไวขึ้น +50%',
    allStatsBonusPct: 15,
    moveSpeedBonusPct: 50,
    accentHex: '#A855F7',
    glowHex: 'rgba(168, 85, 247, 0.85)',
  },
};

export interface CosmeticBuffSummary {
  equippedTitle: CosmicTitleId | null;
  equippedAura: CharacterAuraId | null;
  farmIncomeBonusPct: number;
  petAtkBonusPct: number;
  petHpBonusPct: number;
  petAtkMultiplier: number;
  petHpMultiplier: number;
  bossArmorPierceBonusPct: number;
  turnRegenPct: number;
  moveSpeedBonusPct: number;
}

export function getCosmeticBuffs(
  equippedTitle?: CosmicTitleId | null,
  equippedAura?: CharacterAuraId | null
): CosmeticBuffSummary {
  const titleDef = equippedTitle ? COSMIC_TITLES[equippedTitle] ?? null : null;
  const auraDef = equippedAura ? CHARACTER_AURAS[equippedAura] ?? null : null;

  const farmIncomeBonusPct = titleDef?.incomeBonusPct ?? 0;
  const petAtkBonusPct = (titleDef?.petAtkBonusPct ?? 0) + (auraDef?.allStatsBonusPct ?? 0);
  const petHpBonusPct = (titleDef?.petHpBonusPct ?? 0) + (auraDef?.allStatsBonusPct ?? 0);
  const bossArmorPierceBonusPct = titleDef?.bossArmorPiercePct ?? 0;
  const turnRegenPct = titleDef?.turnRegenPct ?? 0;
  const moveSpeedBonusPct = auraDef?.moveSpeedBonusPct ?? 0;

  return {
    equippedTitle: titleDef?.id ?? null,
    equippedAura: auraDef?.id ?? null,
    farmIncomeBonusPct,
    petAtkBonusPct,
    petHpBonusPct,
    petAtkMultiplier: Math.round((1 + petAtkBonusPct / 100) * 100) / 100,
    petHpMultiplier: Math.round((1 + petHpBonusPct / 100) * 100) / 100,
    bossArmorPierceBonusPct,
    turnRegenPct,
    moveSpeedBonusPct,
  };
}

export interface FarmBuildingBuffs {
  windmillCount: number;
  fountainCount: number;
  shrineCount: number;
  warehouseCount: number;
  houseIncomePct: number;
  titleIncomePct: number;
  houseIncomeMultiplier: number;
  farmIncomeMultiplier: number;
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
  offspring: OffspringAnimal[] = [],
  equippedTitle: CosmicTitleId | null = null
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
  const titleIncomePct =
    equippedTitle && COSMIC_TITLES[equippedTitle]
      ? COSMIC_TITLES[equippedTitle].incomeBonusPct
      : 0;
  const houseIncomeMultiplier = Math.round((1 + houseIncomePct / 100) * 100) / 100;
  const farmIncomeMultiplier =
    Math.round((1 + (houseIncomePct + titleIncomePct) / 100) * 100) / 100;
  const windmillBonusPct = windmillCount * 20;
  const cropSellMultiplier =
    Math.round(
      (1 + petGodBonus + windmillCount * 0.2 + (houseIncomePct + titleIncomePct) / 100) * 100
    ) / 100;
  const growthTimeMultiplier =
    fountainCount > 0 ? Math.max(0.25, Math.pow(0.75, fountainCount)) : 1;
  const growthReductionPct = Math.round((1 - growthTimeMultiplier) * 100);
  const petStatBonusPct = Math.min(25, shrineCount * 5);
  const petStatMultiplier = Math.round((1 + petStatBonusPct / 100) * 100) / 100;
  const npcBonusMultiplier = warehouseCount > 0 ? 2 : 1;

  return {
    windmillCount,
    fountainCount,
    shrineCount,
    warehouseCount,
    houseIncomePct,
    titleIncomePct,
    houseIncomeMultiplier,
    farmIncomeMultiplier,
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
  houseLevel: number = 1,
  equippedTitle: CosmicTitleId | null = null
): number {
  return getFarmBuildingBuffs(mapEntities, houseLevel, offspring, equippedTitle).cropSellMultiplier;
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
  houseLevel: number = 1,
  equippedTitle: CosmicTitleId | null = null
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
  const houseIncomePct = getHouseIncomeBonusPct(houseLevel);
  const titleIncomePct =
    equippedTitle && COSMIC_TITLES[equippedTitle]
      ? COSMIC_TITLES[equippedTitle].incomeBonusPct
      : 0;
  const incomeMult = Math.round((1 + (houseIncomePct + titleIncomePct) / 100) * 100) / 100;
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

export function getPetProductionSeconds(levelRaw?: number): number {
  const lvl = Math.max(1, Math.min(99, Math.floor(Number(levelRaw ?? 1) || 1)));
  return PET_PRODUCTION_SECONDS_BY_LEVEL[Math.min(PET_MAX_LEVEL, lvl)] ?? 4;
}

export const PET_UPGRADE_COSTS: Record<number, PetUpgradeCost> = {
  2: {
    targetLevel: 2,
    coinCost: 30,
    cropsCost: { carrot: 2 },
    fruitCost: 0,
    hpGain: 10,
    atkGain: 1,
    defGain: 1,
  },
  3: {
    targetLevel: 3,
    coinCost: 55,
    cropsCost: { carrot: 2, corn: 1 },
    fruitCost: 0,
    hpGain: 12,
    atkGain: 2,
    defGain: 1,
  },
  4: {
    targetLevel: 4,
    coinCost: 85,
    cropsCost: { corn: 2 },
    fruitCost: 1,
    hpGain: 14,
    atkGain: 2,
    defGain: 1,
  },
  5: {
    targetLevel: 5,
    coinCost: 120,
    cropsCost: { tomato: 2 },
    fruitCost: 1,
    hpGain: 16,
    atkGain: 2,
    defGain: 2,
  },
  6: {
    targetLevel: 6,
    coinCost: 180,
    cropsCost: { carrot: 3, tomato: 2 },
    fruitCost: 2,
    hpGain: 18,
    atkGain: 2,
    defGain: 2,
  },
  7: {
    targetLevel: 7,
    coinCost: 250,
    cropsCost: { corn: 3, tomato: 2 },
    fruitCost: 2,
    hpGain: 20,
    atkGain: 3,
    defGain: 2,
  },
  8: {
    targetLevel: 8,
    coinCost: 340,
    cropsCost: { tomato: 3 },
    fruitCost: 3,
    hpGain: 24,
    atkGain: 3,
    defGain: 2,
  },
  9: {
    targetLevel: 9,
    coinCost: 460,
    cropsCost: { tomato: 4 },
    fruitCost: 3,
    hpGain: 28,
    atkGain: 3,
    defGain: 2,
  },
  10: {
    targetLevel: 10,
    coinCost: 600,
    cropsCost: { corn: 4, tomato: 4 },
    fruitCost: 4,
    hpGain: 32,
    atkGain: 4,
    defGain: 3,
  },
  11: {
    targetLevel: 11,
    coinCost: 850,
    cropsCost: { tomato: 5 },
    fruitCost: 5,
    hpGain: 36,
    atkGain: 4,
    defGain: 3,
  },
  12: {
    targetLevel: 12,
    coinCost: 1200,
    cropsCost: { tomato: 6 },
    fruitCost: 6,
    hpGain: 45,
    atkGain: 5,
    defGain: 4,
  },
};

export function getPetUpgradeStatGains(
  rarity: AnimalRarity | string | undefined,
  cost: PetUpgradeCost
): { hpGain: number; atkGain: number; defGain: number } {
  const r = normalizeRarity(rarity);
  const hpMult =
    r === 'godSSS'
      ? 5
      : r === 'godSS'
      ? 4.2
      : r === 'godS'
      ? 3.5
      : r === 'God'
      ? 2.8
      : r === 'Legendary'
      ? 2.0
      : r === 'Rare'
      ? 1.4
      : 1;
  const statMult =
    r === 'godSSS'
      ? 2.2
      : r === 'godSS'
      ? 2.0
      : r === 'godS'
      ? 1.8
      : r === 'God'
      ? 1.6
      : r === 'Legendary'
      ? 1.4
      : r === 'Rare'
      ? 1.2
      : 1;
  return {
    hpGain: Math.round(cost.hpGain * hpMult),
    atkGain: Math.max(1, Math.round(cost.atkGain * statMult)),
    defGain: Math.max(1, Math.round(cost.defGain * statMult)),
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
    Math.min(99, Number.isFinite(parsedLevel) ? Math.floor(parsedLevel) : 1)
  );

  if (currentLevel >= PET_MAX_LEVEL) {
    return {
      currentLevel,
      nextUpgrade: null,
      canUpgrade: false,
      issues: [],
      summaryMessageTh: `สัตว์เลี้ยงอยู่ระดับสูงสุด (Lv.${currentLevel}) แล้ว`,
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
    baseHp: 150,
    baseAtk: 24,
    baseDef: 16,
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
    baseHp: 165,
    baseAtk: 20,
    baseDef: 22,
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
    baseHp: 115,
    baseAtk: 34,
    baseDef: 12,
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
    baseHp: 180,
    baseAtk: 28,
    baseDef: 19,
    buyPrice: 140,
    buyable: true,
    productId: 'milk',
    accentHex: '#475569',
    softBgHex: '#F8FAFC',
  },
  bunny: {
    id: 'bunny',
    nameTh: 'กระต่ายสายฟ้า',
    traitTh: 'Common · คล่องแคล่ว · ผลิตขนปุยนำโชค',
    tier: 'Common',
    baseHp: 125,
    baseAtk: 31,
    baseDef: 14,
    buyPrice: 120,
    buyable: true,
    productId: 'fluff',
    accentHex: '#9333EA',
    softBgHex: '#FAF5FF',
  },
  fire_dragon: {
    id: 'fire_dragon',
    nameTh: 'มังกรเพลิง',
    traitTh: 'Legendary · ออร่าทอง · คริติคอลไฟ',
    tier: 'Legendary',
    baseHp: 1150,
    baseAtk: 205,
    baseDef: 155,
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
    baseHp: 1050,
    baseAtk: 175,
    baseDef: 145,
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
    baseHp: 1320,
    baseAtk: 165,
    baseDef: 185,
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
    traitTh: 'God · ออร่าแดงทอง · คริติคอลสุริยัน & บัฟทีม',
    tier: 'God',
    baseHp: 2550,
    baseAtk: 410,
    baseDef: 330,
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
    traitTh: 'God · ออร่าแดงทอง · ฟื้นฟูอมตะทั้งตัวและทีม',
    tier: 'God',
    baseHp: 2950,
    baseAtk: 355,
    baseDef: 375,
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
    traitTh: 'godS · ทองอร่ามประกายสายฟ้า · เจาะ DEF 20% · เพิ่มราคาผัก +50%',
    tier: 'godS',
    baseHp: 4650,
    baseAtk: 590,
    baseDef: 545,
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
    traitTh: 'godSS · สีม่วงจักรวาล · ลด ATK ศัตรู -15% & ฮีลทีม 8% · เพิ่มราคาผัก +200%',
    tier: 'godSS',
    baseHp: 6600,
    baseAtk: 775,
    baseDef: 735,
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
    traitTh: 'godSSS · สีรุ้งคอสมิกขนาดใหญ่ · ตีเบิ้ล ×2 เจาะ DEF 25% · เพิ่มราคาผัก +500%',
    tier: 'godSSS',
    baseHp: 8700,
    baseAtk: 915,
    baseDef: 895,
    buyPrice: 0,
    buyable: false,
    productId: 'egg',
    defaultPassive: 'godsss_omni_double',
    accentHex: '#EC4899',
    softBgHex: '#FDF2F8',
  },
};

export const BOSS_MAX_COIN_CAP = 10_000;

export function rollCappedBossCoins(
  minCoins: number,
  maxCoins: number,
  multiplier: number = 1
): number {
  const safeMin = Math.max(1, Math.round(Math.min(minCoins, maxCoins)));
  const safeMax = Math.max(safeMin, Math.round(Math.max(minCoins, maxCoins)));
  const rolled = safeMin + Math.floor(Math.random() * (safeMax - safeMin + 1));
  return Math.min(BOSS_MAX_COIN_CAP, Math.max(1, Math.round(rolled * Math.max(1, multiplier))));
}

export const DUNGEON_BOSSES: BossDef[] = [
  {
    id: 'deadly_forest',
    stage: 1,
    difficulty: 'Easy',
    dungeonNameTh: 'ป่ามรณะ',
    nameTh: 'ราชาอสูรป่ามรณะ',
    subtitleTh: 'ชั้นที่ 1 · ป่ามรณะ (ATK 38 · DEF 10)',
    maxHp: 450,
    atk: 38,
    def: 10,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.8,
    rewardCoins: 350,
    rewardCoinsMin: 180,
    rewardCoinsMax: 420,
    rewardPotions: 1,
    recommendedAtk: 40,
  },
  {
    id: 'dragon_nest',
    stage: 2,
    difficulty: 'Hard',
    dungeonNameTh: 'รังมังกร',
    nameTh: 'ราชันย์มังกรเพลิง',
    subtitleTh: 'ชั้นที่ 2 · รังมังกร (ATK 95 · DEF 50)',
    maxHp: 1200,
    atk: 95,
    def: 50,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.0,
    rewardCoins: 900,
    rewardCoinsMin: 500,
    rewardCoinsMax: 1100,
    rewardPotions: 2,
    rewardDragonPotions: 1,
    recommendedAtk: 100,
  },
  {
    id: 'abyss_hell',
    stage: 3,
    difficulty: 'Hell',
    dungeonNameTh: 'หุบเหวอเวจี',
    nameTh: 'บอสจอมมารอเวจี',
    subtitleTh: 'ชั้นที่ 3 · หุบเหวอเวจี (ATK 195 · DEF 110)',
    maxHp: 2800,
    atk: 195,
    def: 110,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.1,
    rewardCoins: 1800,
    rewardCoinsMin: 1100,
    rewardCoinsMax: 2200,
    rewardPotions: 3,
    rewardSacredPotions: 1,
    enhanceStoneChance: 0.08,
    rewardEnhanceStones: 1,
    recommendedAtk: 210,
  },
  {
    id: 'god_temple',
    stage: 4,
    difficulty: 'Impossible',
    dungeonNameTh: 'วิหารเทพเจ้า',
    nameTh: 'บอสมหาเทพสุริยจักร',
    subtitleTh: 'ชั้นที่ 4 · วิหารเทพเจ้า (ATK 320 · DEF 185)',
    maxHp: 5800,
    atk: 320,
    def: 185,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.2,
    rewardCoins: 3000,
    rewardCoinsMin: 1800,
    rewardCoinsMax: 3500,
    rewardPotions: 5,
    enhanceStoneChance: 0.12,
    rewardEnhanceStones: 1,
    rewardMaterials: {
      plank: 6,
      peg: 6,
      stone: 3,
      hammer: 1,
    },
    rareLandItemLabelTh: 'ไอเทมขยายพื้นที่หายาก (ไม้กระดาน +6, หมุด +6, หิน +3, ค้อนทอง +1)',
    recommendedAtk: 340,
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
    descriptionTh: 'อาวุธระดับ 1 (Common) เพิ่ม ATK & เจาะเกราะให้สัตว์เลี้ยงทั้งทีม (ตีบวกสูงสุด +20)',
    bonusAtk: 15,
    bonusDef: 0,
    bonusHp: 25,
  },
  eq_armor_1: {
    id: 'eq_armor_1',
    slot: 'armor',
    tier: 1,
    rarity: 'Common',
    nameTh: 'เสื้อผ้าฝ้ายกันเขี้ยว',
    descriptionTh: 'ชุดเกราะระดับ 1 (Common) เพิ่ม DEF & HP ให้สัตว์เลี้ยงทั้งทีม (ตีบวกสูงสุด +20)',
    bonusAtk: 0,
    bonusDef: 15,
    bonusHp: 120,
  },
  eq_weapon_2: {
    id: 'eq_weapon_2',
    slot: 'weapon',
    tier: 2,
    rarity: 'Rare',
    nameTh: 'ดาบสายลมล่านก',
    descriptionTh: 'อาวุธระดับ 2 (Rare) เพิ่ม ATK & DEF ให้สัตว์เลี้ยงทั้งทีม (ตีบวกสูงสุด +20)',
    bonusAtk: 35,
    bonusDef: 5,
    bonusHp: 60,
  },
  eq_armor_2: {
    id: 'eq_armor_2',
    slot: 'armor',
    tier: 2,
    rarity: 'Rare',
    nameTh: 'เกราะหนังเบาปราดเปรียว',
    descriptionTh: 'ชุดเกราะระดับ 2 (Rare) เพิ่ม DEF & HP ให้สัตว์เลี้ยงทั้งทีม (ตีบวกสูงสุด +20)',
    bonusAtk: 0,
    bonusDef: 35,
    bonusHp: 300,
  },
  eq_weapon_3: {
    id: 'eq_weapon_3',
    slot: 'weapon',
    tier: 3,
    rarity: 'Legendary',
    nameTh: 'หอกทองคำทะลวงปฐพี',
    descriptionTh: 'อาวุธระดับ 3 (Legendary) เพิ่ม ATK แรงขึ้นสำหรับเจาะ DEF บอส (ตีบวก +13..+20 ทะลุขีดจำกัด)',
    bonusAtk: 70,
    bonusDef: 15,
    bonusHp: 140,
  },
  eq_armor_3: {
    id: 'eq_armor_3',
    slot: 'armor',
    tier: 3,
    rarity: 'Legendary',
    nameTh: 'ชุดเกราะราชินีแม่บ้านเหล็ก',
    descriptionTh: 'ชุดเกราะระดับ 3 (Legendary) เพิ่ม DEF & HP สูงสุดสำหรับดันเจียนโหด (ตีบวกสูงสุด +20)',
    bonusAtk: 0,
    bonusDef: 70,
    bonusHp: 650,
  },
  eq_weapon_4: {
    id: 'eq_weapon_4',
    slot: 'weapon',
    tier: 4,
    rarity: 'God',
    nameTh: 'ดาบเพลิงอเวจีเทพเจ้า',
    descriptionTh: 'อาวุธระดับ 4 (God) ตีบวก +13 ถึง +20 เพิ่มพลังโจมตีทะลุเกราะ DEF 999!',
    bonusAtk: 120,
    bonusDef: 30,
    bonusHp: 280,
  },
  eq_armor_4: {
    id: 'eq_armor_4',
    slot: 'armor',
    tier: 4,
    rarity: 'God',
    nameTh: 'เกราะอมตะสุริยเทพ',
    descriptionTh: 'ชุดเกราะระดับ 4 (God) ตีบวก +13 ถึง +20 เพิ่ม DEF มหาศาลกันดาเมจบอสอเวจี!',
    bonusAtk: 0,
    bonusDef: 120,
    bonusHp: 1400,
  },
  eq_weapon_5: {
    id: 'eq_weapon_5',
    slot: 'weapon',
    tier: 5,
    rarity: 'Mythic-God',
    nameTh: 'ศาสตราวุธเอกภพทลายอเวจี',
    descriptionTh: 'อาวุธระดับ 5 (Mythic-God) สูงสุด · ตีบวก +13..+20 เพิ่ม ATK +150 ถึง +650+ เจาะเกราะบอส DEF 999!',
    bonusAtk: 180,
    bonusDef: 45,
    bonusHp: 450,
  },
  eq_armor_5: {
    id: 'eq_armor_5',
    slot: 'armor',
    tier: 5,
    rarity: 'Mythic-God',
    nameTh: 'เกราะมหาจักรวาลอมตะนิรันดร์',
    descriptionTh: 'ชุดเกราะระดับ 5 (Mythic-God) สูงสุด · ตีบวก +13..+20 เพิ่ม DEF +150 ถึง +650+ ต้านทานบอสอเวจี!',
    bonusAtk: 0,
    bonusDef: 180,
    bonusHp: 2400,
  },
};

export function resolveWeaponVisualFromGear(
  defId?: string | null,
  fallbackStyle?: WeaponVisualId
): WeaponVisualId {
  if (!defId) return fallbackStyle ?? 'none';
  if (defId === 'eq_weapon_1') return 'sword';
  if (defId === 'eq_weapon_2') return 'greatsword';
  if (defId === 'eq_weapon_3') return 'staff';
  if (defId === 'eq_weapon_4') return 'greatsword';
  if (defId === 'eq_weapon_5') return 'spear';
  return fallbackStyle ?? 'sword';
}

export function getGearEffectiveStats(
  def: GearItemDef,
  enhanceLevelRaw: number = 0
): {
  enhanceLevel: number;
  multiplier: number;
  breakthroughAtk: number;
  breakthroughDef: number;
  bonusAtk: number;
  bonusDef: number;
  bonusHp: number;
} {
  const enhanceLevel = Math.max(
    0,
    Math.min(MAX_GEAR_ENHANCE_LEVEL, Math.floor(Number(enhanceLevelRaw) || 0))
  );

  // Base scaling +1..+12 (+12% per level), then huge Breakthrough scaling at +13..+20
  const baseSteps = Math.min(enhanceLevel, 12);
  const breakthroughSteps = Math.max(0, enhanceLevel - 12); // 1..8 (+13..+20)
  const multiplier = Math.round((1 + baseSteps * 0.14 + breakthroughSteps * 0.42) * 100) / 100;

  // Flat breakthrough bonus from +13 to +20 (+50 up to +450+ depending on tier & level)
  const tierWeight = 0.55 + def.tier * 0.22; // Tier1: 0.77, Tier3: 1.21, Tier5: 1.65
  const breakthroughFlat =
    breakthroughSteps > 0
      ? Math.round((45 * breakthroughSteps + Math.pow(breakthroughSteps, 1.55) * 18) * tierWeight)
      : 0;

  const breakthroughAtk = def.slot === 'weapon' ? breakthroughFlat : 0;
  const breakthroughDef = def.slot === 'armor' ? breakthroughFlat : Math.round(breakthroughFlat * 0.2);

  const bonusAtk =
    def.bonusAtk > 0 ? Math.round(def.bonusAtk * multiplier + breakthroughAtk) : 0;
  const bonusDef =
    def.bonusDef > 0 || breakthroughDef > 0
      ? Math.round(def.bonusDef * multiplier + breakthroughDef)
      : 0;
  const bonusHp =
    def.bonusHp > 0
      ? Math.round(def.bonusHp * multiplier + breakthroughFlat * (def.slot === 'armor' ? 4 : 1))
      : 0;

  return {
    enhanceLevel,
    multiplier,
    breakthroughAtk,
    breakthroughDef,
    bonusAtk,
    bonusDef,
    bonusHp,
  };
}

export type EnhanceFailOutcome = 'none' | 'keep' | 'downgrade' | 'destroy';

export interface GearEnhanceRequirement {
  currentLevel: number;
  targetLevel: number;
  coinCost: number;
  stoneCost: number;
  advStoneCost: number;
  baseSuccessRate: number;
  successRate: number;
  failOutcome: EnhanceFailOutcome;
  downgradeLevels: number;
  isDangerZone: boolean;
  riskLabelTh: string;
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

  // Coins & Stones scaling across +1..+20 (using standard Enhance Stones at 10,000 baht each)
  const coinCost = Math.round(
    (500 * targetLevel + Math.pow(targetLevel, 2.35) * 280) * (0.65 + tierFactor * 0.25)
  );
  const rawStone =
    targetLevel <= 7
      ? 1 + Math.floor((targetLevel - 1) / 3)
      : targetLevel <= 12
      ? 3 + (targetLevel - 7)
      : targetLevel <= 17
      ? 8 + (targetLevel - 12) * 2
      : 18 + (targetLevel - 17) * 4;

  const canUseDuplicate = ownedQuantity > 1;
  const applyDup = canUseDuplicate && useDuplicate;
  const stoneCost = applyDup ? Math.max(1, Math.floor(rawStone * 0.5)) : rawStone;
  const advStoneCost = 0;

  let baseSuccessRate = 100;
  let failOutcome: EnhanceFailOutcome = 'none';
  let downgradeLevels = 0;
  let isDangerZone = false;
  let riskLabelTh = 'ปลอดภัย 100% (ไม่มีวันพลาด)';

  if (targetLevel <= 7) {
    baseSuccessRate = 100;
    failOutcome = 'none';
    riskLabelTh = 'ปลอดภัย 100% (สำเร็จแน่นอน)';
  } else if (targetLevel <= 12) {
    const midRates: Record<number, number> = { 8: 70, 9: 60, 10: 50, 11: 40, 12: 30 };
    baseSuccessRate = midRates[targetLevel] ?? 30;
    failOutcome = 'keep';
    riskLabelTh = 'ล้มเหลวระดับคงเดิม (ไม่ลดขั้น)';
  } else if (targetLevel <= 17) {
    const highRates: Record<number, number> = { 13: 25, 14: 22, 15: 20, 16: 17, 17: 15 };
    baseSuccessRate = highRates[targetLevel] ?? 15;
    failOutcome = 'downgrade';
    downgradeLevels = 1;
    riskLabelTh = 'เตือน! หากตีพลาดระดับจะลดลง -1 ขั้น';
  } else {
    const dangerRates: Record<number, number> = { 18: 10, 19: 7, 20: 5 };
    baseSuccessRate = dangerRates[targetLevel] ?? 5;
    failOutcome = 'destroy';
    isDangerZone = true;
    riskLabelTh = 'อันตรายสูงสุด! หากตีพลาดอุปกรณ์มีโอกาสแตกสลายหายไปจากคลัง';
  }

  return {
    currentLevel,
    targetLevel,
    coinCost,
    stoneCost,
    advStoneCost,
    baseSuccessRate,
    successRate: baseSuccessRate,
    failOutcome,
    downgradeLevels,
    isDangerZone,
    riskLabelTh,
    duplicateBonusPct: 0,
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
    subtitleTh: 'ระดับที่ 1 (ATK 42 · DEF 14) · ดรอปอาวุธ & เกราะ Common',
    maxHp: 520,
    atk: 42,
    def: 14,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.6,
    rewardCoins: 300,
    rewardCoinsMin: 180,
    rewardCoinsMax: 420,
    rewardPotions: 1,
    recommendedAtk: 45,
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
    subtitleTh: 'ระดับที่ 2 (ATK 110 · DEF 58) · ดรอปอาวุธ & เกราะ Rare',
    maxHp: 1450,
    atk: 110,
    def: 58,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.75,
    rewardCoins: 850,
    rewardCoinsMin: 500,
    rewardCoinsMax: 1150,
    rewardPotions: 1,
    recommendedAtk: 115,
    isEquipmentDungeon: true,
    mechanic: 'evade_double',
    skillTitleTh: 'บินหลบ & กัดซ้ำ 2 ครั้ง',
    skillDescTh: 'บินหลบหลีกการโจมตี 25% และโจมตี 2 ครั้งต่อเทิร์น',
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
    subtitleTh: 'ระดับที่ 3 (ATK 225 · DEF 125) · ดรอปอาวุธ & เกราะ Legendary',
    maxHp: 3400,
    atk: 225,
    def: 125,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.85,
    rewardCoins: 1700,
    rewardCoinsMin: 1000,
    rewardCoinsMax: 2300,
    rewardPotions: 2,
    enhanceStoneChance: 0.08,
    rewardEnhanceStones: 1,
    recommendedAtk: 240,
    isEquipmentDungeon: true,
    mechanic: 'aoe_def_break',
    skillTitleTh: 'ฟาดไม้กวาดหมู่ & ลดเกราะ',
    skillDescTh: 'ฟาดไม้กวาดโดนสัตว์เลี้ยงทุกตัวพร้อมกัน และลด DEF ทีมเรา -20%',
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
    subtitleTh: 'ระดับที่ 4 (ATK 380 · DEF 220) · ดรอปอาวุธ & เกราะ God',
    maxHp: 7200,
    atk: 380,
    def: 220,
    hasArmor: false,
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.0,
    rewardCoins: 3200,
    rewardCoinsMin: 2000,
    rewardCoinsMax: 4200,
    rewardPotions: 3,
    enhanceStoneChance: 0.14,
    rewardEnhanceStones: 1,
    recommendedAtk: 400,
    isEquipmentDungeon: true,
    mechanic: 'enrage_lifesteal',
    skillTitleTh: 'โหมดคลั่ง ×2 & ดูดเลือด',
    skillDescTh: 'เลือดต่ำกว่า 50% ตีแรงขึ้น 2 เท่า และดูดเลือดทุกครั้งที่โจมตี',
    dropGearTier: 4,
    dropWeaponId: 'eq_weapon_4',
    dropArmorId: 'eq_armor_4',
  },
];

export const EXTREME_ABYSS_BOSSES: BossDef[] = [
  {
    id: 'extreme_abyss_1',
    stage: 1,
    difficulty: 'Nightmare',
    dungeonNameTh: 'นรกอเวจีไร้ที่สิ้นสุด · ขั้น 1',
    nameTh: 'ขุนพลอสูรเถ้าถ่านอเวจี',
    subtitleTh: 'นรกอเวจีขั้นต้น · ATK 6,000 | DEF 5,200 | ลด DEF ทีม -20%',
    maxHp: 350000,
    atk: 6000,
    def: 5200,
    hasArmor: false,
    defDebuffSkillPct: 20,
    hasAbyssalDebuffs: true,
    isExtremeAbyss: true,
    mechanic: 'tier_nightmare',
    skillTitleTh: 'คำสาปเถ้าถ่านอเวจี (-20% DEF)',
    skillDescTh: 'บอส ATK 6,000 · DEF 5,200 · ลดเกราะ DEF ทีมเรา -20%',
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.75,
    rewardCoins: 5500,
    rewardCoinsMin: 3500,
    rewardCoinsMax: 6500,
    rewardPotions: 5,
    rewardDragonPotions: 2,
    rewardGodEssence: 1,
    godEssenceChance: 0.55,
    rewardEnhanceStones: 1,
    enhanceStoneChance: 0.2,
    recommendedAtk: 6500,
    dropGearTier: 5,
    dropWeaponId: 'eq_weapon_5',
    dropArmorId: 'eq_armor_5',
    mythicGearChance: 0.55,
  },
  {
    id: 'extreme_abyss_2',
    stage: 2,
    difficulty: 'Abyssal',
    dungeonNameTh: 'นรกอเวจีไร้ที่สิ้นสุด · ขั้น 2',
    nameTh: 'แม่ทัพเพลิงกาฬโลหิตเดือด',
    subtitleTh: 'นรกอเวจีขั้น 2 · ATK 13,500 | DEF 11,500 | ลด DEF ทีม -30%',
    maxHp: 1250000,
    atk: 13500,
    def: 11500,
    hasArmor: false,
    defDebuffSkillPct: 30,
    hasAbyssalDebuffs: true,
    isExtremeAbyss: true,
    mechanic: 'tier_abyssal',
    skillTitleTh: 'เพลิงโลหิตกร่อนเกราะ (-30% DEF)',
    skillDescTh: 'บอส ATK 13,500 · DEF 11,500 · ลด DEF ทีม -30%!',
    ultimateEveryTurns: 3,
    ultimateMultiplier: 1.85,
    rewardCoins: 6800,
    rewardCoinsMin: 4500,
    rewardCoinsMax: 7800,
    rewardPotions: 6,
    rewardSacredPotions: 1,
    rewardGodEssence: 1,
    rewardChronoCrystals: 1,
    chronoCrystalChance: 0.45,
    rewardEnhanceStones: 1,
    enhanceStoneChance: 0.25,
    recommendedAtk: 13500,
    dropGearTier: 5,
    dropWeaponId: 'eq_weapon_5',
    dropArmorId: 'eq_armor_5',
    mythicGearChance: 0.7,
  },
  {
    id: 'extreme_abyss_3',
    stage: 3,
    difficulty: 'Ragnarok',
    dungeonNameTh: 'นรกอเวจีไร้ที่สิ้นสุด · ขั้น 3',
    nameTh: 'ราชันย์มรณะแห่งห้วงอเวจี',
    subtitleTh: 'นรกอเวจีขั้น 3 · ATK 24,000 | DEF 19,500 | ล้างบัฟ + พิษ 15%',
    maxHp: 4000000,
    atk: 24000,
    def: 19500,
    hasArmor: false,
    hasDispelSkill: true,
    dispelAtkDebuffPct: 20,
    defDebuffSkillPct: 20,
    poisonMaxHpPct: 15,
    hasAbyssalDebuffs: true,
    isExtremeAbyss: true,
    mechanic: 'tier_ragnarok',
    skillTitleTh: 'รัตติกาลกลืนพลัง (ล้างบัฟ + พิษ 15%)',
    skillDescTh: 'บอส ATK 24,000 · DEF 19,500 · ลบล้างบัฟทีม + พิษ 15% Max HP ทุกเทิร์น!',
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.0,
    rewardCoins: 8200,
    rewardCoinsMin: 5500,
    rewardCoinsMax: 9200,
    rewardPotions: 7,
    rewardSacredPotions: 2,
    rewardChronoCrystals: 2,
    rewardCosmicHearts: 1,
    cosmicHeartChance: 0.45,
    rewardEnhanceStones: 2,
    enhanceStoneChance: 0.28,
    recommendedAtk: 24000,
    dropGearTier: 5,
    dropWeaponId: 'eq_weapon_5',
    dropArmorId: 'eq_armor_5',
    mythicGearChance: 0.85,
  },
  {
    id: 'extreme_abyss_4',
    stage: 4,
    difficulty: 'Transcendence',
    dungeonNameTh: 'นรกอเวจีไร้ที่สิ้นสุด · ขั้น 4',
    nameTh: 'มหาเทพต้องสาปบัลลังก์ตกสวรรค์',
    subtitleTh: 'นรกอเวจีขั้น 4 · ATK 32,000 | DEF 26,000 | ลดดาเมจ 50% + ไม้ตายหมู่',
    maxHp: 8500000,
    atk: 32000,
    def: 26000,
    hasArmor: false,
    damageReductionPct: 50,
    hasDispelSkill: true,
    dispelAtkDebuffPct: 20,
    defDebuffSkillPct: 25,
    poisonMaxHpPct: 12,
    isUltimateAoe: true,
    hasAbyssalDebuffs: true,
    isExtremeAbyss: true,
    mechanic: 'tier_transcendence',
    skillTitleTh: 'คำสาปตกสวรรค์ (ลดดาเมจ 50% · ไม้ตายหมู่ ×2.2)',
    skillDescTh: 'บอส DEF 26,000 · เกราะลดดาเมจ 50% + ท่าไม้ตายหมู่ ×2.2 ทุก 3 เทิร์น!',
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.2,
    rewardCoins: 9200,
    rewardCoinsMin: 6500,
    rewardCoinsMax: 10000,
    rewardPotions: 8,
    rewardSacredPotions: 2,
    rewardChronoCrystals: 2,
    rewardCosmicHearts: 1,
    cosmicHeartChance: 0.65,
    rewardEnhanceStones: 2,
    enhanceStoneChance: 0.32,
    recommendedAtk: 32000,
    dropGearTier: 5,
    dropWeaponId: 'eq_weapon_5',
    dropArmorId: 'eq_armor_5',
    mythicGearChance: 0.95,
  },
  {
    id: 'extreme_abyss_5',
    stage: 5,
    difficulty: 'Transcendence',
    dungeonNameTh: 'นรกอเวจีไร้ที่สิ้นสุด · สูงสุด',
    nameTh: 'องค์มหาเทพสูงสุดแห่งนรกอเวจี',
    subtitleTh: 'บอสสูงสุด · ATK 42,000 | DEF 34,000 | ลดดาเมจ 70% + ไม้ตายหมู่ ×2.5',
    maxHp: 18000000,
    atk: 42000,
    def: 34000,
    hasArmor: false,
    damageReductionPct: 70,
    lifestealPct: 15,
    hasDispelSkill: true,
    dispelAtkDebuffPct: 25,
    defDebuffSkillPct: 30,
    poisonMaxHpPct: 15,
    isUltimateAoe: true,
    hasAbyssalDebuffs: true,
    isExtremeAbyss: true,
    mechanic: 'tier_transcendence',
    skillTitleTh: 'กฎแห่งนิรันดร์ (ลดดาเมจ 70% · ไม้ตายหมู่ ×2.5)',
    skillDescTh: 'บอส DEF 34,000 · เกราะลดดาเมจ 70% + ท่าไม้ตายหมู่ ×2.5 ทุก 3 เทิร์น + ดูดเลือด 15%!',
    ultimateEveryTurns: 3,
    ultimateMultiplier: 2.5,
    rewardCoins: 10000,
    rewardCoinsMin: 8000,
    rewardCoinsMax: 10000,
    rewardPotions: 10,
    rewardSacredPotions: 3,
    rewardGodEssence: 3,
    rewardChronoCrystals: 3,
    rewardCosmicHearts: 2,
    cosmicHeartChance: 0.9,
    rewardEnhanceStones: 3,
    enhanceStoneChance: 0.4,
    rewardAdvEnhanceStones: 1,
    advEnhanceStoneChance: 0.25,
    recommendedAtk: 42000,
    dropGearTier: 5,
    dropWeaponId: 'eq_weapon_5',
    dropArmorId: 'eq_armor_5',
    mythicGearChance: 1.0,
  },
];

export function getDungeonClearKey(bossId: string, tier: DungeonTier): string {
  return `${bossId}:${tier}`;
}

export function getScaledBoss(baseBoss: BossDef, tier: DungeonTier): BossDef {
  const normalizedTier: DungeonTier =
    tier === 'destroyer'
      ? 'nightmare'
      : tier === 'primordial'
      ? 'abyssal'
      : tier === 'void_monarch'
      ? 'ragnarok'
      : tier === 'cosmic_creator'
      ? 'transcendence'
      : tier;
  const tierMeta = DUNGEON_TIERS[normalizedTier];

  if (baseBoss.isExtremeAbyss) {
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: normalizedTier,
      tierLabelTh: 'นรกอเวจีไร้ที่สิ้นสุด',
    };
  }

  if (normalizedTier === 'low') {
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'low',
      statMultiplier: 1,
      tierLabelTh: tierMeta.labelTh,
      rewardEnhanceStones: 0,
      enhanceStoneChance: baseBoss.stage >= 3 ? 0.08 : 0,
    };
  }

  if (
    normalizedTier === 'nightmare' ||
    normalizedTier === 'abyssal' ||
    normalizedTier === 'ragnarok' ||
    normalizedTier === 'transcendence'
  ) {
    const endWeaponId = baseBoss.isEquipmentDungeon || baseBoss.stage >= 2 ? 'eq_weapon_5' : 'eq_weapon_4';
    const endArmorId = baseBoss.isEquipmentDungeon || baseBoss.stage >= 2 ? 'eq_armor_5' : 'eq_armor_4';

    if (normalizedTier === 'nightmare') {
      const atk = 5000;
      const def = 4500;
      const hp = 250000;
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'nightmare',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'Nightmare',
        subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK 5,000 · DEF 4,500)`,
        maxHp: hp,
        atk,
        def,
        hasArmor: false,
        damageReductionPct: 0,
        lifestealPct: 0,
        hasDispelSkill: false,
        dispelAtkDebuffPct: 0,
        defDebuffSkillPct: 0,
        poisonMaxHpPct: 0,
        isUltimateAoe: false,
        hasAbyssalDebuffs: false,
        mechanic: 'tier_nightmare',
        skillTitleTh: 'เกราะฝันร้าย (DEF 4,500)',
        skillDescTh: 'ATK 5,000 · DEF 4,500 · HP 250,000 · สัตว์เลี้ยงไร้ของตีบวกและบัฟจะตีเข้าขั้นต่ำ!',
        ultimateEveryTurns: 3,
        ultimateMultiplier: 1.65,
        rewardCoins: 5500,
        rewardCoinsMin: 3500,
        rewardCoinsMax: 6500,
        rewardPotions: 5,
        rewardDragonPotions: 2,
        rewardSacredPotions: 1,
        rewardGodEssence: 1,
        godEssenceChance: 0.6,
        rewardChronoCrystals: 1,
        chronoCrystalChance: 0.35,
        rewardEnhanceStones: 1,
        enhanceStoneChance: 0.25,
        rewardMaterials: { plank: 14, peg: 14, nail: 10, stone: 8, hammer: 3 },
        rareLandItemLabelTh: 'หีบสมบัติฝันร้าย (ไม้ +14, หมุด +14, หิน +8, ค้อน +3)',
        recommendedAtk: 5000,
        dropGearTier: 5,
        dropWeaponId: endWeaponId,
        dropArmorId: endArmorId,
        mythicGearChance: baseBoss.isEquipmentDungeon ? 0.9 : 0.65,
      };
    }

    if (normalizedTier === 'abyssal') {
      const atk = 12000;
      const def = 10000;
      const hp = 1000000;
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'abyssal',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'Abyssal',
        subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK 12,000 · DEF 10,000)`,
        maxHp: hp,
        atk,
        def,
        hasArmor: false,
        damageReductionPct: 0,
        lifestealPct: 0,
        hasDispelSkill: false,
        dispelAtkDebuffPct: 0,
        defDebuffSkillPct: 30,
        poisonMaxHpPct: 0,
        isUltimateAoe: false,
        hasAbyssalDebuffs: false,
        mechanic: 'tier_abyssal',
        skillTitleTh: 'คำสาปขุมนรกอเวจี (ลด DEF ทีม -30%)',
        skillDescTh: 'ATK 12,000 · DEF 10,000 · HP 1,000,000 · สกิลลดพลังป้องกัน DEF ทีมเรา 30%!',
        ultimateEveryTurns: 3,
        ultimateMultiplier: 1.8,
        rewardCoins: 7200,
        rewardCoinsMin: 5000,
        rewardCoinsMax: 8200,
        rewardPotions: 6,
        rewardDragonPotions: 3,
        rewardSacredPotions: 2,
        rewardGodEssence: 2,
        rewardChronoCrystals: 1,
        rewardCosmicHearts: 1,
        cosmicHeartChance: 0.4,
        rewardEnhanceStones: 2,
        enhanceStoneChance: 0.3,
        rewardMaterials: { plank: 18, peg: 18, nail: 14, stone: 10, hammer: 4 },
        rareLandItemLabelTh: 'คลังขุมนรกอเวจี (ไม้ +18, หมุด +18, หิน +10, ค้อน +4)',
        recommendedAtk: 10500,
        dropGearTier: 5,
        dropWeaponId: 'eq_weapon_5',
        dropArmorId: 'eq_armor_5',
        mythicGearChance: baseBoss.isEquipmentDungeon ? 1.0 : 0.8,
      };
    }

    if (normalizedTier === 'ragnarok') {
      const atk = 22000;
      const def = 18000;
      const hp = 3500000;
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'ragnarok',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        difficulty: 'Ragnarok',
        subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK 22,000 · DEF 18,000)`,
        maxHp: hp,
        atk,
        def,
        hasArmor: false,
        damageReductionPct: 0,
        lifestealPct: 0,
        hasDispelSkill: true,
        dispelAtkDebuffPct: 20,
        defDebuffSkillPct: 25,
        poisonMaxHpPct: 15,
        isUltimateAoe: false,
        hasAbyssalDebuffs: false,
        mechanic: 'tier_ragnarok',
        skillTitleTh: 'พิพากษาทวยเทพ (ล้างบัฟ + พิษ 15% Max HP/เทิร์น)',
        skillDescTh:
          'ATK 22,000 · DEF 18,000 · HP 3,500,000 · ลบล้างบัฟ (Dispel) + ติดพิษ 15% Max HP ทุกเทิร์น!',
        ultimateEveryTurns: 3,
        ultimateMultiplier: 2.0,
        rewardCoins: 8600,
        rewardCoinsMin: 6000,
        rewardCoinsMax: 9500,
        rewardPotions: 8,
        rewardDragonPotions: 4,
        rewardSacredPotions: 2,
        rewardGodEssence: 2,
        rewardChronoCrystals: 2,
        rewardCosmicHearts: 1,
        cosmicHeartChance: 0.7,
        rewardEnhanceStones: 2,
        enhanceStoneChance: 0.35,
        rewardAdvEnhanceStones: 1,
        advEnhanceStoneChance: 0.15,
        rewardMaterials: { plank: 24, peg: 24, nail: 18, stone: 14, hammer: 5 },
        rareLandItemLabelTh: 'คลังจุดจบทวยเทพ (ไม้ +24, หมุด +24, หิน +14, ค้อน +5)',
        recommendedAtk: 19000,
        dropGearTier: 5,
        dropWeaponId: 'eq_weapon_5',
        dropArmorId: 'eq_armor_5',
        mythicGearChance: 0.9,
      };
    }

    // Transcendence (Level 4 Impossible Challenge Tier)
    const atk = 35000;
    const def = 28000;
    const hp = 10000000;
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'transcendence',
      statMultiplier: tierMeta.statMult,
      tierLabelTh: tierMeta.labelTh,
      difficulty: 'Transcendence',
      subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK 35,000 · DEF 28,000)`,
      maxHp: hp,
      atk,
      def,
      hasArmor: false,
      damageReductionPct: 70,
      lifestealPct: 0,
      hasDispelSkill: false,
      dispelAtkDebuffPct: 0,
      defDebuffSkillPct: 0,
      poisonMaxHpPct: 0,
      isUltimateAoe: true,
      hasAbyssalDebuffs: false,
      mechanic: 'tier_transcendence',
      skillTitleTh: 'เกราะไร้เทียมทาน (ลดดาเมจ 70% · ไม้ตายหมู่ ×2.5 ทุก 3 เทิร์น)',
      skillDescTh:
        'ATK 35,000 · DEF 28,000 · HP 10,000,000 · เกราะลดความเสียหาย 70% + ท่าไม้ตายหมู่ ×2.5 ทุก 3 เทิร์น!',
      ultimateEveryTurns: 3,
      ultimateMultiplier: 2.5,
      rewardCoins: 10000,
      rewardCoinsMin: 7500,
      rewardCoinsMax: 10000,
      rewardPotions: 10,
      rewardDragonPotions: 5,
      rewardSacredPotions: 3,
      rewardGodEssence: 3,
      rewardChronoCrystals: 3,
      rewardCosmicHearts: 2,
      cosmicHeartChance: 0.9,
      rewardEnhanceStones: 3,
      enhanceStoneChance: 0.45,
      rewardAdvEnhanceStones: 1,
      advEnhanceStoneChance: 0.3,
      rewardMaterials: { plank: 30, peg: 30, nail: 22, stone: 16, hammer: 6 },
      rareLandItemLabelTh: 'มหาสมบัติไร้เทียมทาน (ไม้ +30, หมุด +30, หิน +16, ค้อน +6)',
      recommendedAtk: 30000,
      dropGearTier: 5,
      dropWeaponId: 'eq_weapon_5',
      dropArmorId: 'eq_armor_5',
      mythicGearChance: 1.0,
    };
  }

  // Mid & High Tiers strictly scaled inside 1 - 999 ATK & DEF and capped <= 10,000 coins
  const isMid = tier === 'mid';
  const scaledHp = Math.round(baseBoss.maxHp * (isMid ? 2.1 : 3.6));
  const scaledAtk = Math.min(999, Math.round(baseBoss.atk * (isMid ? 1.35 : 1.75) + (isMid ? 35 : 95)));
  const scaledDef = Math.min(999, Math.round(baseBoss.def * (isMid ? 1.65 : 2.35) + (isMid ? 35 : 90)));
  const coinsMin = Math.min(BOSS_MAX_COIN_CAP, Math.round((baseBoss.rewardCoinsMin ?? baseBoss.rewardCoins) * (isMid ? 1.5 : 2.1)));
  const coinsMax = Math.min(BOSS_MAX_COIN_CAP, Math.round((baseBoss.rewardCoinsMax ?? baseBoss.rewardCoins) * (isMid ? 1.6 : 2.2)));
  const scaledCoins = Math.round((coinsMin + coinsMax) / 2);
  const scaledRecAtk = Math.round(scaledDef + 85);

  if (baseBoss.isEquipmentDungeon) {
    const baseGearTier = baseBoss.dropGearTier ?? 1;
    const upgradedGearTier: GearTier = isMid
      ? ((Math.min(4, Math.max(2, baseGearTier + (baseBoss.stage <= 2 ? 1 : 0)))) as GearTier)
      : ((Math.min(4, Math.max(3, baseGearTier + 2))) as GearTier);

    const dropWeaponId = `eq_weapon_${upgradedGearTier}`;
    const dropArmorId = `eq_armor_${upgradedGearTier}`;

    if (isMid) {
      return {
        ...baseBoss,
        baseBossId: baseBoss.id,
        tier: 'mid',
        statMultiplier: tierMeta.statMult,
        tierLabelTh: tierMeta.labelTh,
        subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK ${scaledAtk} · DEF ${scaledDef})`,
        maxHp: scaledHp,
        atk: scaledAtk,
        def: scaledDef,
        rewardCoins: scaledCoins,
        rewardCoinsMin: coinsMin,
        rewardCoinsMax: coinsMax,
        rewardPotions: Math.max(2, baseBoss.rewardPotions * 2),
        rewardDragonPotions: baseBoss.stage >= 3 ? 1 : 0,
        dragonPotionChance: baseBoss.stage < 3 ? 0.5 : 0.4,
        rewardGodEssence: baseBoss.stage >= 3 ? 1 : 0,
        godEssenceChance: 0.3,
        chronoCrystalChance: baseBoss.stage >= 3 ? 0.2 : 0.08,
        rewardEnhanceStones: 1,
        enhanceStoneChance: 0.1,
        recommendedAtk: scaledRecAtk,
        dropGearTier: upgradedGearTier,
        dropWeaponId,
        dropArmorId,
      };
    }

    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'high',
      statMultiplier: tierMeta.statMult,
      tierLabelTh: tierMeta.labelTh,
      subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK ${scaledAtk} · DEF ${scaledDef})`,
      maxHp: scaledHp,
      atk: scaledAtk,
      def: scaledDef,
      rewardCoins: scaledCoins,
      rewardCoinsMin: coinsMin,
      rewardCoinsMax: coinsMax,
      rewardPotions: Math.max(3, baseBoss.rewardPotions * 3),
      rewardDragonPotions: baseBoss.stage >= 3 ? 2 : 1,
      rewardSacredPotions: baseBoss.stage >= 2 ? 1 : 0,
      sacredPotionChance: 0.35,
      rewardGodEssence: 1,
      godEssenceChance: 0.4,
      rewardChronoCrystals: baseBoss.stage >= 2 ? 1 : 0,
      chronoCrystalChance: 0.3,
      rewardEnhanceStones: 1,
      enhanceStoneChance: 0.15,
      recommendedAtk: scaledRecAtk,
      dropGearTier: upgradedGearTier,
      dropWeaponId,
      dropArmorId,
    };
  }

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
    return factor === 2 ? { plank: 2, peg: 2, nail: 2, stone: 1 } : { plank: 6, peg: 6, nail: 4, stone: 3, hammer: 1 };
  };

  if (isMid) {
    const mats = scaleMaterials(baseBoss.rewardMaterials, 2);
    const matLabel = `โบนัสขยายพื้นที่ระดับกลาง (ไม้ +${mats.plank ?? 0}, หมุด +${mats.peg ?? 0}, หิน +${mats.stone ?? 0})`;
    return {
      ...baseBoss,
      baseBossId: baseBoss.id,
      tier: 'mid',
      statMultiplier: tierMeta.statMult,
      tierLabelTh: tierMeta.labelTh,
      subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK ${scaledAtk} · DEF ${scaledDef})`,
      maxHp: scaledHp,
      atk: scaledAtk,
      def: scaledDef,
      rewardCoins: scaledCoins,
      rewardCoinsMin: coinsMin,
      rewardCoinsMax: coinsMax,
      rewardPotions: Math.max(2, baseBoss.rewardPotions * 2),
      rewardDragonPotions: 1,
      dragonPotionChance: 0.45,
      rewardSacredPotions: baseBoss.rewardSacredPotions ?? 0,
      sacredPotionChance: baseBoss.stage >= 3 ? 0.3 : 0,
      rewardGodEssence: baseBoss.stage >= 3 ? 1 : 0,
      godEssenceChance: 0.35,
      rewardEnhanceStones: 1,
      enhanceStoneChance: 0.1,
      rewardMaterials: mats,
      rareLandItemLabelTh: matLabel,
      recommendedAtk: scaledRecAtk,
    };
  }

  const mats = scaleMaterials(baseBoss.rewardMaterials, 3);
  const matLabel = `ไอเทมขยายพื้นที่ระดับสูง (ไม้ +${mats.plank ?? 0}, หมุด +${mats.peg ?? 0}, หิน +${mats.stone ?? 0}, ค้อนทอง +${mats.hammer ?? 0})`;
  return {
    ...baseBoss,
    baseBossId: baseBoss.id,
    tier: 'high',
    statMultiplier: tierMeta.statMult,
    tierLabelTh: tierMeta.labelTh,
    subtitleTh: `${baseBoss.dungeonNameTh} · ${tierMeta.labelTh} (ATK ${scaledAtk} · DEF ${scaledDef})`,
    maxHp: scaledHp,
    atk: scaledAtk,
    def: scaledDef,
    rewardCoins: scaledCoins,
    rewardCoinsMin: coinsMin,
    rewardCoinsMax: coinsMax,
    rewardPotions: Math.max(4, baseBoss.rewardPotions * 3),
    rewardDragonPotions: 2,
    dragonPotionChance: 0.5,
    rewardSacredPotions: 1,
    sacredPotionChance: 0.4,
    rewardGodEssence: 1,
    godEssenceChance: 0.45,
    rewardChronoCrystals: baseBoss.stage >= 2 ? 1 : 0,
    chronoCrystalChance: 0.35,
    rewardEnhanceStones: 1,
    enhanceStoneChance: 0.15,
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
  def: number;
  isBoss: boolean;
  damageReductionPct: number;
}

export type TowerBossSpecialSkillId = 'lifesteal_20' | 'reflect_15' | 'freeze_one';

export interface TowerBossSpecialSkillMeta {
  id: TowerBossSpecialSkillId;
  nameTh: string;
  shortLabelTh: string;
  descTh: string;
}

export const TOWER_BOSS_SPECIAL_SKILLS: Record<
  TowerBossSpecialSkillId,
  TowerBossSpecialSkillMeta
> = {
  lifesteal_20: {
    id: 'lifesteal_20',
    nameTh: 'ดูดเลือด 20%',
    shortLabelTh: '🩸 ดูดเลือด 20%',
    descTh: 'บอสฟื้นฟู HP 20% ของดาเมจที่ทำได้ทุกครั้งที่โจมตี',
  },
  reflect_15: {
    id: 'reflect_15',
    nameTh: 'สะท้อนดาเมจ 15%',
    shortLabelTh: '🪞 สะท้อนดาเมจ 15%',
    descTh: 'สะท้อน 15% ของดาเมจที่บอสได้รับกลับใส่สัตว์เลี้ยงที่โจมตี',
  },
  freeze_one: {
    id: 'freeze_one',
    nameTh: 'แช่แข็งสัตว์เลี้ยง 1 ตัว',
    shortLabelTh: '❄️ แช่แข็ง 1 ตัว',
    descTh: 'ทุกเทิร์นบอสจะสุ่มแช่แข็งสัตว์เลี้ยง 1 ตัวในเทิร์นนั้น (ข้ามเทิร์นโจมตี)',
  },
};

export interface TowerFloorConfig {
  floor: number;
  isBossFloor: boolean;
  waveSize: number;
  zoneNameTh: string;
  titleTh: string;
  enemies: TowerEnemyTemplate[];
  totalHp: number;
  totalAtk: number;
  maxDef: number;
  damageReductionPct: number;
  bossSkillsTh?: string;
  eligibleBossSpecialSkills?: TowerBossSpecialSkillId[];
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
  50: 'อัศวินทมิฬแห่งหอคอยชั้น 50 (ระดับขุมนรกอเวจี)',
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

  const progress = (floor - 1) / (TOWER_MAX_FLOORS - 1);
  // Two-stage smooth curve anchored at Floor 50 = Abyssal (12k ATK / 10k DEF / 1M HP) and Floor 100 = 40k ATK / 32k DEF / 15M HP
  const lowT = Math.min(1, Math.max(0, (floor - 1) / 49));
  const highU = Math.min(1, Math.max(0, (floor - 50) / 50));

  if (isBossFloor) {
    const bossHp =
      floor === 100
        ? 15000000
        : floor === 50
        ? 1000000
        : floor < 50
        ? Math.round(1500 + Math.pow(lowT, 2.35) * (1000000 - 1500))
        : Math.round(1000000 + Math.pow(highU, 1.55) * (15000000 - 1000000));

    const bossAtk =
      floor === 100
        ? 40000
        : floor === 50
        ? 12000
        : floor < 50
        ? Math.round(120 + Math.pow(lowT, 1.85) * (12000 - 120))
        : Math.round(12000 + Math.pow(highU, 1.1) * (40000 - 12000));

    const bossDef =
      floor === 100
        ? 32000
        : floor === 50
        ? 10000
        : floor < 50
        ? Math.round(50 + Math.pow(lowT, 1.85) * (10000 - 50))
        : Math.round(10000 + Math.pow(highU, 1.1) * (32000 - 10000));

    const bossName =
      TOWER_GUARDIAN_BOSS_NAMES[floor] ?? `บอสผู้พิทักษ์หอคอยชั้น ${floor}`;

    const rewardCoins = Math.min(
      BOSS_MAX_COIN_CAP,
      Math.round(1200 + Math.pow(progress, 1.05) * 8800)
    );
    const rewardEnhanceStones = floor >= 70 ? 2 : floor >= 30 ? 1 : 0;
    const rewardAdvEnhanceStones = floor === 100 ? 2 : floor >= 80 ? 1 : 0;
    const rewardGodEssence = floor >= 40 ? (floor >= 80 ? 2 : 1) : 0;
    const rewardChronoCrystals = floor >= 60 ? (floor >= 90 ? 2 : 1) : 0;
    const rewardCosmicHearts = floor === 100 ? 2 : floor >= 80 ? 1 : 0;
    const rewardTowerPetBoxes = floor === 100 ? 2 : 1;
    const dropGearDefIds: string[] =
      floor >= 60
        ? ['eq_weapon_5', 'eq_armor_5']
        : floor >= 40
        ? ['eq_weapon_4', 'eq_armor_4']
        : [];

    const hasRandomSpecialPool = floor >= 60;
    const eligibleBossSpecialSkills: TowerBossSpecialSkillId[] | undefined = hasRandomSpecialPool
      ? ['lifesteal_20', 'reflect_15', 'freeze_one']
      : undefined;
    const ultMult = floor === 100 ? 2.5 : floor >= 60 ? 2.0 : 1.8;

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
          def: bossDef,
          isBoss: true,
          damageReductionPct: 0,
        },
      ],
      totalHp: bossHp,
      totalAtk: bossAtk,
      maxDef: bossDef,
      damageReductionPct: 0,
      eligibleBossSpecialSkills,
      bossSkillsTh: hasRandomSpecialPool
        ? `ATK ${formatCompactNumber(bossAtk)} · DEF ${formatCompactNumber(bossDef)} · สุ่มสกิลพิเศษทุกเข้าสู้ (ดูดเลือด 20% / สะท้อนดาเมจ 15% / แช่แข็ง 1 ตัว) + ไม้ตายหมู่ ×${ultMult}`
        : `ATK ${formatCompactNumber(bossAtk)} · DEF ${formatCompactNumber(bossDef)} · สกิลลด ATK/DEF ทีม + ท่าไม้ตายหมู่ ×${ultMult} (ทุก 3 เทิร์น)`,
      ultimateEveryTurns: 3,
      ultimateMultiplier: ultMult,
      rewardCoins,
      rewardEnhanceStones,
      rewardAdvEnhanceStones,
      rewardGodEssence,
      rewardChronoCrystals,
      rewardCosmicHearts,
      rewardTowerPetBoxes,
      dropGearDefIds,
      recommendedAtk: Math.round(bossDef * 0.9),
    };
  }

  // Normal Multi-Monster Wave floor (3 to 5 enemies simultaneously)
  const waveSize = 3 + ((floor - 1) % 3); // 3, 4, 5 monsters
  const totalHp =
    floor < 50
      ? Math.round(1200 + Math.pow(lowT, 2.35) * (850000 - 1200))
      : Math.round(850000 + Math.pow(highU, 1.55) * (11500000 - 850000));
  const baseMobAtk =
    floor < 50
      ? Math.round(60 + Math.pow(lowT, 1.85) * (9600 - 60))
      : Math.round(9600 + Math.pow(highU, 1.1) * (32000 - 9600));
  const baseMobDef =
    floor < 50
      ? Math.round(25 + Math.pow(lowT, 1.85) * (8000 - 25))
      : Math.round(8000 + Math.pow(highU, 1.1) * (26000 - 8000));

  const roleMultipliers =
    waveSize === 3
      ? [1.14, 0.98, 0.88]
      : waveSize === 4
      ? [1.18, 1.02, 0.92, 0.88]
      : [1.2, 1.06, 0.96, 0.9, 0.86];

  const enemies: TowerEnemyTemplate[] = Array.from({ length: waveSize }, (_, idx) => {
    const mult = roleMultipliers[idx] ?? 1;
    const mobHp = Math.max(90, Math.round((totalHp / waveSize) * mult));
    const mobAtk = Math.max(15, Math.round(baseMobAtk * (1.08 - idx * 0.04)));
    const mobDef = Math.max(5, Math.round(baseMobDef * (1.06 - idx * 0.04)));
    const spriteId = zone.sprites[idx % zone.sprites.length];
    const baseName = zone.mobNames[idx % zone.mobNames.length];
    return {
      id: `tower-f${floor}-m${idx + 1}`,
      nameTh: `${baseName} #${idx + 1}`,
      spriteId,
      maxHp: mobHp,
      atk: mobAtk,
      def: mobDef,
      isBoss: false,
      damageReductionPct: 0,
    };
  });

  const sumHp = enemies.reduce((s, e) => s + e.maxHp, 0);
  const maxMobAtk = Math.max(...enemies.map((e) => e.atk));
  const maxMobDef = Math.max(...enemies.map((e) => e.def));
  const rewardCoins = Math.min(
    BOSS_MAX_COIN_CAP,
    Math.round(220 + Math.pow(progress, 1.05) * 4500)
  );

  return {
    floor,
    isBossFloor: false,
    waveSize,
    zoneNameTh: zone.nameTh,
    titleTh: `หอคอยชั้นที่ ${floor} (กองทัพ ${waveSize} ตัว)`,
    enemies,
    totalHp: sumHp,
    totalAtk: maxMobAtk,
    maxDef: maxMobDef,
    damageReductionPct: 0,
    ultimateEveryTurns: 4,
    ultimateMultiplier: 1.4,
    rewardCoins,
    rewardEnhanceStones: floor >= 50 && floor % 15 === 0 ? 1 : 0,
    rewardAdvEnhanceStones: 0,
    rewardGodEssence: floor >= 60 && floor % 10 === 5 ? 1 : 0,
    rewardChronoCrystals: 0,
    rewardCosmicHearts: 0,
    rewardTowerPetBoxes: 0,
    dropGearDefIds: [],
    recommendedAtk: Math.round(maxMobDef * 0.85),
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
  bottomStyle: 'jeans',
  outfitColor: '#3B82F6',
  hat: 'straw',
  weaponStyle: 'sword',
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
  coins: 100,
  potions: 2,
  dragonPotions: 0,
  sacredPotions: 0,
  godEssence: 0,
  chronoCrystals: 0,
  cosmicHearts: 0,
  enhanceStones: 0,
  advEnhanceStones: 0,
  towerPetBoxes: 0,
  unlockedTitles: [],
  unlockedAuras: [],
  equippedTitle: null,
  equippedAura: null,
  divineGachaPity: 0,
  divineGachaTotalPulls: 0,
  isAdminMode: false,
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
  towerProgress: {
    highestClearedFloor: 0,
    selectedFloor: 1,
  },
  dungeonBattleHistory: [],
};
