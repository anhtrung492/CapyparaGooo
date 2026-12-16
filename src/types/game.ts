export type Rarity =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic';

export const RARITY_ORDER: Rarity[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
];

export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Thường',
  uncommon: 'Tốt',
  rare: 'Hiếm',
  epic: 'Sử thi',
  legendary: 'Huyền thoại',
  mythic: 'Thần thoại',
};

export const RARITY_COLORS: Record<
  Rarity,
  { bg: string; border: string; text: string; glow: string; badge: string }
> = {
  common: {
    bg: '#F3F1EC',
    border: '#9E9E9E',
    text: '#5D5A54',
    glow: 'rgba(158, 158, 158, 0.25)',
    badge: '#78746C',
  },
  uncommon: {
    bg: '#E8F7EA',
    border: '#43A047',
    text: '#226B27',
    glow: 'rgba(67, 160, 71, 0.35)',
    badge: '#2E7D32',
  },
  rare: {
    bg: '#E5F2FF',
    border: '#1E88E5',
    text: '#125496',
    glow: 'rgba(30, 136, 229, 0.4)',
    badge: '#1565C0',
  },
  epic: {
    bg: '#F5E8FF',
    border: '#8E24AA',
    text: '#6A1B9A',
    glow: 'rgba(142, 36, 170, 0.5)',
    badge: '#7B1FA2',
  },
  legendary: {
    bg: '#FFF3DC',
    border: '#FB8C00',
    text: '#B85600',
    glow: 'rgba(251, 140, 0, 0.6)',
    badge: '#EF6C00',
  },
  mythic: {
    bg: '#FFE5E7',
    border: '#E53935',
    text: '#B71C1C',
    glow: 'rgba(229, 57, 53, 0.7)',
    badge: '#C62828',
  },
};

export type EquipSlot =
  | 'weapon'
  | 'armor'
  | 'helmet'
  | 'ring'
  | 'necklace'
  | 'boots';

export const EQUIP_SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'Vũ khí',
  armor: 'Áo giáp',
  helmet: 'Mũ',
  ring: 'Nhẫn',
  necklace: 'Dây chuyền',
  boots: 'Giày',
};

export const EQUIP_SLOT_ICONS: Record<EquipSlot, string> = {
  weapon: '⚔️',
  armor: '🛡️',
  helmet: '🪖',
  ring: '💍',
  necklace: '📿',
  boots: '🥾',
};

export type BannerType = 'equipment' | 'pet' | 'hero' | 'event';

export interface CombatStats {
  atk: number;
  hp: number;
  def: number;
  critRate: number; // 0..1
  critDmg: number; // multiplier, e.g. 1.6
  comboRate: number; // 0..1
  counterRate: number; // 0..1
  lifesteal: number; // 0..1
  dodgeRate: number; // 0..1
  speed: number;
}

export interface EquipmentTemplate {
  templateId: string;
  name: string;
  slot: EquipSlot;
  icon: string;
  baseAtk: number;
  baseHp: number;
  baseDef: number;
  bonusStat?: Partial<CombatStats>;
  description: string;
}

export interface EquipmentItem {
  id: string;
  templateId: string;
  rarity: Rarity;
  level: number;
  obtainedAt: number;
}

export type CompanionCategory = 'pet' | 'hero' | 'mount' | 'artifact';

export interface CompanionTemplate {
  templateId: string;
  category: CompanionCategory;
  name: string;
  icon: string;
  image?: string;
  baseRarity: Rarity;
  baseAtk: number;
  baseHp: number;
  baseDef: number;
  baseSpeed: number;
  skillName: string;
  skillDesc: string;
  skillType:
    | 'damage_burst'
    | 'heal_party'
    | 'shield_party'
    | 'crit_buff'
    | 'burn_dot'
    | 'lightning_strike'
    | 'speed_boost'
    | 'ultimate_aoe';
  skillMultiplier: number;
  skillCooldown: number;
}

export interface OwnedCompanion {
  templateId: string;
  category: CompanionCategory;
  rarity: Rarity;
  level: number;
  stars: number; // 1..5
  shards: number; // duplicates for star-up
}

export interface RelicTemplate {
  id: string;
  name: string;
  icon: string;
  rarity: Rarity;
  description: string;
  atkBonus: number;
  hpBonus: number;
  defBonus: number;
  critBonus?: number;
}

export interface GachaPityState {
  epicCounter: number; // 0..9, guaranteed at 10th pull
  legendaryCounter: number; // 0..79, soft pity starts 60, guaranteed at 80th pull
  totalPulls: number;
}

export interface GachaPullResult {
  id: string;
  banner: BannerType;
  rarity: Rarity;
  itemType: 'equipment' | CompanionCategory;
  templateId: string;
  name: string;
  icon: string;
  image?: string;
  isDuplicate: boolean;
  shardsGained?: number;
  triggeredPity?: 'epic' | 'legendary' | 'soft_pity';
  timestamp: number;
}

export interface SkillDefinition {
  id: string;
  name: string;
  icon: string;
  rarity: Rarity;
  category: 'offense' | 'defense' | 'magic' | 'utility';
  description: string;
  maxStacks: number;
  statEffects?: Partial<CombatStats>;
  hpPctBonus?: number;
  atkPctBonus?: number;
  defPctBonus?: number;
  combatTrigger?:
    | 'lightning'
    | 'dagger'
    | 'frost'
    | 'burn'
    | 'regen'
    | 'rage'
    | 'shield_start'
    | 'revive';
}

export interface MonsterTemplate {
  id: string;
  name: string;
  icon: string;
  image?: string;
  isBoss?: boolean;
  isElite?: boolean;
  atk: number;
  hp: number;
  def: number;
  speed: number;
  critRate: number;
  dodgeRate: number;
  skillName?: string;
}

export interface ChapterDefinition {
  id: number;
  name: string;
  subtitle: string;
  themeColor: string;
  icon: string;
  days: number;
  staminaCost: number;
  recommendedPower: number;
  monsterScale: number;
  monsters: MonsterTemplate[];
  elite: MonsterTemplate;
  boss: MonsterTemplate;
  clearReward: RewardBundle;
}

export interface RewardBundle {
  gold?: number;
  gems?: number;
  equipKeys?: number;
  petEggs?: number;
  heroTickets?: number;
  eventCoins?: number;
  upgradeStones?: number;
  stamina?: number;
  vipExp?: number;
  equipment?: { templateId: string; rarity: Rarity }[];
  companions?: { templateId: string; rarity?: Rarity }[];
  relicIds?: string[];
}

export type AdventureEventType =
  | 'monster'
  | 'elite'
  | 'boss'
  | 'angel'
  | 'devil'
  | 'chest'
  | 'merchant'
  | 'wheel'
  | 'campfire';

export interface AdventureEventChoice {
  id: string;
  label: string;
  detail: string;
  style?: 'primary' | 'danger' | 'gold' | 'neutral';
  goldCost?: number;
}

export interface PendingAdventureEvent {
  type: AdventureEventType;
  title: string;
  icon: string;
  description: string;
  choices?: AdventureEventChoice[];
  monster?: MonsterTemplate;
}

export interface AdventureLogEntry {
  day: number;
  icon: string;
  text: string;
  tone: 'normal' | 'good' | 'bad' | 'boss' | 'skill';
}

export interface AdventureRunState {
  chapterId: number;
  day: number;
  maxDays: number;
  hp: number;
  maxHp: number;
  shield: number;
  level: number;
  xp: number;
  xpToNext: number;
  skills: Record<string, number>;
  runGold: number;
  runGems: number;
  runKeys: number;
  runStones: number;
  bonusAtkPct: number;
  bonusDefPct: number;
  reviveUsed: boolean;
  status:
    | 'exploring'
    | 'choosing_skill'
    | 'event_choice'
    | 'in_battle'
    | 'victory'
    | 'defeat';
  skillChoices: string[];
  pendingEvent: PendingAdventureEvent | null;
  activeBattle: BattleResult | null;
  logs: AdventureLogEntry[];
}

export interface BattleUnitSnapshot {
  name: string;
  icon: string;
  image?: string;
  hp: number;
  maxHp: number;
  shield: number;
  atk: number;
  def: number;
  speed: number;
}

export interface BattleStep {
  turn: number;
  actor: 'player' | 'enemy' | 'pet' | 'hero' | 'artifact';
  actorName: string;
  actorIcon: string;
  actionType:
    | 'attack'
    | 'crit'
    | 'combo'
    | 'counter'
    | 'dodge'
    | 'skill'
    | 'heal'
    | 'shield'
    | 'burn'
    | 'revive';
  damage: number;
  heal: number;
  shieldGain: number;
  playerHpAfter: number;
  playerShieldAfter: number;
  enemyHpAfter: number;
  text: string;
}

export interface BattleResult {
  victory: boolean;
  totalTurns: number;
  totalDamageDealt: number;
  playerStart: BattleUnitSnapshot;
  enemyStart: BattleUnitSnapshot;
  playerEndHp: number;
  enemyEndHp: number;
  steps: BattleStep[];
  context?: 'adventure' | 'tower' | 'boss' | 'arena' | 'dungeon';
}

export type PaymentMethod = 'ewallet' | 'card' | 'qr';

export type TopUpCategory =
  | 'gems'
  | 'pass'
  | 'daily'
  | 'weekly'
  | 'limited'
  | 'vip_chest';

export interface TopUpPack {
  id: string;
  category: TopUpCategory;
  name: string;
  subtitle: string;
  icon: string;
  displayPriceVnd: number;
  baseGems?: number;
  firstTimeDouble?: boolean;
  discountBadge?: string;
  rewards: RewardBundle;
  limitType?: 'once' | 'daily' | 'weekly' | 'unlimited';
  vipTierRequired?: number;
}

export interface TopUpTransaction {
  txId: string;
  packId: string;
  packName: string;
  displayPriceVnd: number;
  paymentMethod: PaymentMethod;
  wasFirstTimeDouble: boolean;
  rewardsSummary: string;
  timestamp: number;
}

export interface VipLevelConfig {
  level: number;
  requiredVnd: number;
  title: string;
  maxStaminaBonus: number;
  unlockSpeed4x: boolean;
  extraDailySweeps: number;
  idleBonusPct: number;
  gachaDiscountPct: number;
  chestPriceVnd: number;
  chestRewards: RewardBundle;
}

export interface MonthlyCardState {
  active: boolean;
  daysRemaining: number;
  lastClaimDayKey: string | null;
  isPermanent: boolean;
}

export interface GrowthFundState {
  purchased: boolean;
  claimedChapters: number[];
}

export interface BattlePassState {
  premiumUnlocked: boolean;
  xp: number;
  claimedFreeLevels: number[];
  claimedPremiumLevels: number[];
}

export interface LimitedOfferState {
  id: string;
  packId: string;
  title: string;
  subtitle: string;
  discountBadge: string;
  displayPriceVnd: number;
  rewards: RewardBundle;
  expiresAt: number;
  purchased: boolean;
}

export interface MailItem {
  id: string;
  title: string;
  body: string;
  rewards: RewardBundle;
  createdAt: number;
  claimed: boolean;
}

export interface QuestProgress {
  id: string;
  type: 'daily' | 'achievement';
  title: string;
  icon: string;
  target: number;
  progress: number;
  rewards: RewardBundle;
  claimed: boolean;
}

export interface DevSettings {
  panelEnabled: boolean;
  paymentDelayMs: number; // 0..5000
  showTopUpEffects: boolean;
  paymentFailRate: number; // 0..0.5
  generousGacha: boolean;
}

export interface Currencies {
  gold: number;
  gems: number;
  equipKeys: number;
  petEggs: number;
  heroTickets: number;
  eventCoins: number;
  upgradeStones: number;
  stamina: number;
}

export type ScreenTab =
  | 'home'
  | 'adventure'
  | 'gacha'
  | 'inventory'
  | 'companions'
  | 'modes'
  | 'shop';
