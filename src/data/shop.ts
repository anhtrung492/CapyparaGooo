import { TopUpPack, VipLevelConfig, RewardBundle } from '../types/game';

export const GEM_PACKS: TopUpPack[] = [
  {
    id: 'gem_60',
    category: 'gems',
    name: 'Túi Kim Cương Nhỏ',
    subtitle: 'Khởi động nhẹ nhàng',
    icon: '💎',
    displayPriceVnd: 20_000,
    baseGems: 60,
    firstTimeDouble: true,
    rewards: { gems: 60 },
    limitType: 'unlimited',
  },
  {
    id: 'gem_300',
    category: 'gems',
    name: 'Hộp Kim Cương',
    subtitle: 'Tặng kèm 30 KC thưởng thêm',
    icon: '💎',
    displayPriceVnd: 100_000,
    baseGems: 300,
    firstTimeDouble: true,
    rewards: { gems: 300 },
    limitType: 'unlimited',
  },
  {
    id: 'gem_680',
    category: 'gems',
    name: 'Rương Kim Cương',
    subtitle: 'Đủ quay ngay 1 lượt x10',
    icon: '💠',
    displayPriceVnd: 220_000,
    baseGems: 680,
    firstTimeDouble: true,
    rewards: { gems: 680 },
    limitType: 'unlimited',
  },
  {
    id: 'gem_1280',
    category: 'gems',
    name: 'Kho Báu Kim Cương',
    subtitle: 'Phổ biến nhất',
    icon: '💠',
    displayPriceVnd: 450_000,
    baseGems: 1280,
    firstTimeDouble: true,
    discountBadge: 'HOT',
    rewards: { gems: 1280 },
    limitType: 'unlimited',
  },
  {
    id: 'gem_3280',
    category: 'gems',
    name: 'Rương Hoàng Gia',
    subtitle: 'Quay rương thả ga',
    icon: '👑',
    displayPriceVnd: 1_000_000,
    baseGems: 3280,
    firstTimeDouble: true,
    rewards: { gems: 3280 },
    limitType: 'unlimited',
  },
  {
    id: 'gem_6480',
    category: 'gems',
    name: 'Kho Tàng Đế Vương',
    subtitle: 'Siêu giá trị · Lên VIP cực nhanh',
    icon: '🏆',
    displayPriceVnd: 2_000_000,
    baseGems: 6480,
    firstTimeDouble: true,
    discountBadge: 'VIP+',
    rewards: { gems: 6480 },
    limitType: 'unlimited',
  },
];

export const PASS_PACKS: TopUpPack[] = [
  {
    id: 'pass_monthly',
    category: 'pass',
    name: 'Thẻ Tháng Capy',
    subtitle: 'Nhận ngay 300 KC + 100 KC mỗi ngày qua Hộp Thư (30 ngày)',
    icon: '🗓️',
    displayPriceVnd: 99_000,
    discountBadge: 'x11 GIÁ TRỊ',
    rewards: { gems: 300, equipKeys: 2 },
    limitType: 'unlimited',
  },
  {
    id: 'pass_permanent',
    category: 'pass',
    name: 'Thẻ Vĩnh Viễn Hoàng Kim',
    subtitle: 'Nhận ngay 1.500 KC + 150 KC mỗi ngày mãi mãi',
    icon: '🌟',
    displayPriceVnd: 499_000,
    discountBadge: 'VĨNH VIỄN',
    rewards: { gems: 1500, equipKeys: 10, heroTickets: 5 },
    limitType: 'once',
  },
  {
    id: 'pass_growth_fund',
    category: 'pass',
    name: 'Quỹ Trưởng Thành',
    subtitle: 'Mở khóa tổng 6.600 KC khi vượt các chương phiêu lưu',
    icon: '📈',
    displayPriceVnd: 199_000,
    discountBadge: 'x20 GIÁ TRỊ',
    rewards: { gems: 400 },
    limitType: 'once',
  },
  {
    id: 'pass_battle_pass',
    category: 'pass',
    name: 'Thẻ Phiêu Lưu (Battle Pass)',
    subtitle: 'Mở dòng thưởng cao cấp: Chìa khóa, Trứng, Vé & Vũ khí Sử Thi',
    icon: '🎖️',
    displayPriceVnd: 149_000,
    discountBadge: 'MÙA 1',
    rewards: { gems: 300, heroTickets: 3 },
    limitType: 'once',
  },
];

export const DAILY_WEEKLY_PACKS: TopUpPack[] = [
  {
    id: 'daily_10k',
    category: 'daily',
    name: 'Gói Chào Ngày Mới',
    subtitle: 'Làm mới mỗi ngày · 120 KC + 3 Chìa + 15 Thể lực',
    icon: '☀️',
    displayPriceVnd: 10_000,
    discountBadge: '-85%',
    rewards: { gems: 120, equipKeys: 3, stamina: 15, gold: 1000 },
    limitType: 'daily',
  },
  {
    id: 'daily_49k',
    category: 'daily',
    name: 'Gói Ấp Trứng Hằng Ngày',
    subtitle: 'Làm mới mỗi ngày · 350 KC + 5 Trứng + 30 Đá nâng cấp',
    icon: '🥚',
    displayPriceVnd: 49_000,
    discountBadge: '-75%',
    rewards: { gems: 350, petEggs: 5, upgradeStones: 30, gold: 3000 },
    limitType: 'daily',
  },
  {
    id: 'weekly_99k',
    category: 'weekly',
    name: 'Gói Chiêu Mộ Tuần',
    subtitle: 'Làm mới mỗi tuần · 800 KC + 10 Vé Anh Hùng + 5 Xu Sự Kiện',
    icon: '🎟️',
    displayPriceVnd: 99_000,
    discountBadge: '-80%',
    rewards: { gems: 800, heroTickets: 10, eventCoins: 5, gold: 8000 },
    limitType: 'weekly',
  },
  {
    id: 'weekly_199k',
    category: 'weekly',
    name: 'Gói Thần Binh Tuần',
    subtitle: 'Làm mới mỗi tuần · 1.600 KC + 15 Chìa + 10 Xu Sự Kiện + 100 Đá',
    icon: '⚔️',
    displayPriceVnd: 199_000,
    discountBadge: '-80%',
    rewards: { gems: 1600, equipKeys: 15, eventCoins: 10, upgradeStones: 100 },
    limitType: 'weekly',
  },
];

export const FIRST_TOPUP_REWARD: RewardBundle = {
  gems: 300,
  heroTickets: 10,
  equipKeys: 5,
  companions: [{ templateId: 'pet_citrus_duck', rarity: 'epic' }],
  equipment: [{ templateId: 'wp_dragon_blade', rarity: 'epic' }],
};

export const GROWTH_FUND_MILESTONES: { chapter: number; gems: number }[] = [
  { chapter: 1, gems: 600 },
  { chapter: 2, gems: 900 },
  { chapter: 3, gems: 1100 },
  { chapter: 4, gems: 1300 },
  { chapter: 5, gems: 1500 },
  { chapter: 6, gems: 1800 },
];

export interface BattlePassTier {
  level: number;
  requiredXp: number;
  freeReward: RewardBundle;
  premiumReward: RewardBundle;
}

export const BATTLE_PASS_TIERS: BattlePassTier[] = [
  { level: 1, requiredXp: 100, freeReward: { gold: 1000 }, premiumReward: { gems: 200, equipKeys: 3 } },
  { level: 2, requiredXp: 250, freeReward: { equipKeys: 2 }, premiumReward: { petEggs: 4, upgradeStones: 25 } },
  { level: 3, requiredXp: 450, freeReward: { gems: 120 }, premiumReward: { heroTickets: 4, gold: 4000 } },
  { level: 4, requiredXp: 700, freeReward: { petEggs: 2 }, premiumReward: { gems: 350, eventCoins: 3 } },
  { level: 5, requiredXp: 1000, freeReward: { heroTickets: 2 }, premiumReward: { equipment: [{ templateId: 'ar_holy_plate', rarity: 'epic' }], gems: 400 } },
  { level: 6, requiredXp: 1400, freeReward: { upgradeStones: 40 }, premiumReward: { equipKeys: 8, eventCoins: 5 } },
  { level: 7, requiredXp: 1900, freeReward: { gems: 250 }, premiumReward: { companions: [{ templateId: 'hero_shiba_paladin', rarity: 'epic' }], gems: 500 } },
  { level: 8, requiredXp: 2500, freeReward: { eventCoins: 3, equipKeys: 5 }, premiumReward: { equipment: [{ templateId: 'wp_dragon_blade', rarity: 'legendary' }], gems: 1000 } },
];

export const CUMULATIVE_RECHARGE_MILESTONES: {
  id: number;
  requiredVnd: number;
  title: string;
  rewards: RewardBundle;
}[] = [
  {
    id: 1,
    requiredVnd: 100_000,
    title: 'Mốc 100K — Khởi Đầu May Mắn',
    rewards: { gems: 300, equipKeys: 5, petEggs: 5 },
  },
  {
    id: 2,
    requiredVnd: 500_000,
    title: 'Mốc 500K — Hươu Sao Cực Quang',
    rewards: { gems: 800, companions: [{ templateId: 'mnt_aurora_deer', rarity: 'epic' }], eventCoins: 5 },
  },
  {
    id: 3,
    requiredVnd: 1_000_000,
    title: 'Mốc 1 TRIỆU — Thánh Kiếm Mặt Trời',
    rewards: { gems: 1500, companions: [{ templateId: 'art_solar_blade', rarity: 'epic' }], heroTickets: 10 },
  },
  {
    id: 4,
    requiredVnd: 2_000_000,
    title: 'Mốc 2 TRIỆU — Kỳ Lân Mây Trắng',
    rewards: { gems: 3000, companions: [{ templateId: 'mnt_cloud_kirin', rarity: 'legendary' }], eventCoins: 15 },
  },
  {
    id: 5,
    requiredVnd: 5_000_000,
    title: 'Mốc 5 TRIỆU — Quả Cầu Thời Không',
    rewards: { gems: 6480, companions: [{ templateId: 'art_chrono_orb', rarity: 'mythic' }], equipKeys: 30 },
  },
];

// VIP 0 -> VIP 15
const VIP_THRESHOLDS = [
  0,
  20_000,
  100_000,
  250_000,
  500_000,
  1_000_000,
  1_800_000,
  3_000_000,
  5_000_000,
  8_000_000,
  12_000_000,
  18_000_000,
  26_000_000,
  36_000_000,
  50_000_000,
  70_000_000,
];

const VIP_TITLES = [
  'Tân Thủ',
  'Lữ Khách Đồng',
  'Lữ Khách Bạc',
  'Lữ Khách Vàng',
  'Hiệp Sĩ Cam',
  'Hiệp Sĩ Bạch Kim',
  'Quý Tộc Suối Nóng',
  'Nam Tước Thảo Nguyên',
  'Bá Tước Tinh Tú',
  'Công Tước Hoàng Kim',
  'Thân Vương Caby',
  'Thánh Giả Rương Vàng',
  'Đại Đế Phiêu Lưu',
  'Chí Tôn Thần Thoại',
  'Huyền Thoại Bất Diệt',
  'Vua Capybara Tối Thượng',
];

export const VIP_CONFIGS: VipLevelConfig[] = VIP_THRESHOLDS.map((requiredVnd, level) => ({
  level,
  requiredVnd,
  title: VIP_TITLES[level],
  maxStaminaBonus: level * 5,
  unlockSpeed4x: level >= 2,
  extraDailySweeps: Math.floor(level / 2),
  idleBonusPct: level * 10,
  gachaDiscountPct: level >= 6 ? Math.min(20, (level - 5) * 2) : 0,
  chestPriceVnd: level === 0 ? 0 : Math.min(499_000, 19_000 + level * 20_000),
  chestRewards: {
    gems: 150 + level * 150,
    equipKeys: 2 + level,
    petEggs: 2 + Math.floor(level * 0.8),
    heroTickets: 1 + Math.floor(level * 0.7),
    eventCoins: level >= 4 ? Math.floor(level / 2) : 0,
    upgradeStones: 20 + level * 20,
    ...(level === 5 ? { companions: [{ templateId: 'hero_silver_ferret', rarity: 'legendary' as const }] } : {}),
    ...(level === 10 ? { companions: [{ templateId: 'pet_celestial_dragon', rarity: 'mythic' as const }] } : {}),
    ...(level === 15 ? { companions: [{ templateId: 'mnt_inferno_wyrm', rarity: 'mythic' as const }] } : {}),
  },
}));

export const GIFTCODES: Record<string, { description: string; rewards: RewardBundle }> = {
  CAPY999: {
    description: 'Quà Tân Thủ Caby Phiêu Lưu',
    rewards: { gems: 999, gold: 5000, equipKeys: 10, petEggs: 5 },
  },
  TANTHU: {
    description: 'Quà Khởi Hành Lữ Khách',
    rewards: { gems: 500, heroTickets: 5, stamina: 30, upgradeStones: 30 },
  },
  GACHA2026: {
    description: 'Quà Siêu Quay Rương 2026',
    rewards: { gems: 1200, equipKeys: 10, eventCoins: 5 },
  },
  CAPYBARA: {
    description: 'Quà Yêu Thương Capybara',
    rewards: { gems: 666, petEggs: 10, gold: 6666 },
  },
  VIPFREE: {
    description: 'Quà Trải Nghiệm Đặc Biệt',
    rewards: { gems: 2000, heroTickets: 10, eventCoins: 10 },
  },
};

export const ALL_SHOP_PACKS: TopUpPack[] = [
  ...GEM_PACKS,
  ...PASS_PACKS,
  ...DAILY_WEEKLY_PACKS,
];
