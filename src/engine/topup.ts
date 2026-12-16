import {
  LimitedOfferState,
  MonthlyCardState,
  PaymentMethod,
  RewardBundle,
  TopUpPack,
  TopUpTransaction,
  VipLevelConfig,
} from '../types/game';
import { VIP_CONFIGS } from '../data/shop';
import { generateId } from './rng';

export function getDayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekKey(now = Date.now()): string {
  const d = new Date(now);
  // ISO-ish week starting Monday
  const temp = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getVipConfigForTotalVnd(totalVnd: number): VipLevelConfig {
  let current = VIP_CONFIGS[0];
  for (const cfg of VIP_CONFIGS) {
    if (totalVnd >= cfg.requiredVnd) {
      current = cfg;
    } else {
      break;
    }
  }
  return current;
}

export function getNextVipConfig(currentLevel: number): VipLevelConfig | null {
  return VIP_CONFIGS.find((c) => c.level === currentLevel + 1) ?? null;
}

/**
 * Checks whether a pack can be purchased given current limit state.
 */
export function canPurchasePack(params: {
  pack: TopUpPack;
  purchasedOnceIds: string[];
  dailyPurchases: Record<string, string>; // packId -> dayKey
  weeklyPurchases: Record<string, string>; // packId -> weekKey
  now?: number;
}): { allowed: boolean; reason?: string } {
  const { pack, purchasedOnceIds, dailyPurchases, weeklyPurchases, now = Date.now() } = params;
  if (pack.limitType === 'once' && purchasedOnceIds.includes(pack.id)) {
    return { allowed: false, reason: 'Bạn đã mua gói này rồi.' };
  }
  if (pack.limitType === 'daily') {
    const today = getDayKey(now);
    if (dailyPurchases[pack.id] === today) {
      return { allowed: false, reason: 'Đã mua hôm nay (làm mới lúc 00:00).' };
    }
  }
  if (pack.limitType === 'weekly') {
    const week = getWeekKey(now);
    if (weeklyPurchases[pack.id] === week) {
      return { allowed: false, reason: 'Đã mua tuần này (làm mới Thứ 2).' };
    }
  }
  return { allowed: true };
}

/**
 * Computes effective rewards for a pack, applying x2 first-time bonus for gem tiers.
 */
export function resolvePackRewards(
  pack: TopUpPack,
  usedFirstDoubleIds: string[]
): { rewards: RewardBundle; isFirstTimeDouble: boolean } {
  const isFirstTimeDouble = Boolean(
    pack.firstTimeDouble && pack.baseGems && !usedFirstDoubleIds.includes(pack.id)
  );
  const rewards: RewardBundle = { ...pack.rewards };
  if (isFirstTimeDouble && pack.baseGems) {
    rewards.gems = pack.baseGems * 2;
  }
  return { rewards, isFirstTimeDouble };
}

/**
 * Checks if Monthly/Permanent Card daily mail should be dispatched today.
 * Supports up to 30 distinct daily claims for Monthly Card, unlimited for Permanent Card.
 */
export function evaluateMonthlyCardDailyDispatch(
  card: MonthlyCardState,
  now = Date.now()
): {
  shouldSendMail: boolean;
  nextCardState: MonthlyCardState;
  dailyGems: number;
} {
  if (!card.active && !card.isPermanent) {
    return { shouldSendMail: false, nextCardState: card, dailyGems: 0 };
  }
  const today = getDayKey(now);
  if (card.lastClaimDayKey === today) {
    return { shouldSendMail: false, nextCardState: card, dailyGems: 0 };
  }

  let dailyGems = 0;
  let nextDays = card.daysRemaining;
  let stillActive = card.active;

  if (card.isPermanent) {
    dailyGems += 150;
  }
  if (card.active && card.daysRemaining > 0) {
    dailyGems += 100;
    nextDays = card.daysRemaining - 1;
    if (nextDays <= 0) {
      stillActive = false;
    }
  }

  if (dailyGems <= 0) {
    return { shouldSendMail: false, nextCardState: card, dailyGems: 0 };
  }

  return {
    shouldSendMail: true,
    dailyGems,
    nextCardState: {
      ...card,
      active: stillActive,
      daysRemaining: nextDays,
      lastClaimDayKey: today,
    },
  };
}

export function generateSimulatedTxId(now = Date.now()): string {
  const d = new Date(now);
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate()
  ).padStart(2, '0')}`;
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `SIM-CAPY-${stamp}-${rand}`;
}

export function formatRewardSummary(rewards: RewardBundle): string {
  const parts: string[] = [];
  if (rewards.gems) parts.push(`${rewards.gems.toLocaleString('vi-VN')} 💎`);
  if (rewards.gold) parts.push(`${rewards.gold.toLocaleString('vi-VN')} 🪙`);
  if (rewards.equipKeys) parts.push(`${rewards.equipKeys} Chìa`);
  if (rewards.petEggs) parts.push(`${rewards.petEggs} Trứng`);
  if (rewards.heroTickets) parts.push(`${rewards.heroTickets} Vé AH`);
  if (rewards.eventCoins) parts.push(`${rewards.eventCoins} Xu SK`);
  if (rewards.upgradeStones) parts.push(`${rewards.upgradeStones} Đá NC`);
  if (rewards.stamina) parts.push(`${rewards.stamina} Thể lực`);
  if (rewards.equipment?.length) parts.push(`${rewards.equipment.length} Trang bị`);
  if (rewards.companions?.length) parts.push(`${rewards.companions.length} Đồng hành`);
  if (rewards.relicIds?.length) parts.push(`${rewards.relicIds.length} Cổ vật`);
  return parts.join(' · ') || 'Quà đặc biệt';
}

export function createTransactionRecord(params: {
  packId: string;
  packName: string;
  displayPriceVnd: number;
  paymentMethod: PaymentMethod;
  wasFirstTimeDouble: boolean;
  rewards: RewardBundle;
  now?: number;
}): TopUpTransaction {
  const now = params.now ?? Date.now();
  return {
    txId: generateSimulatedTxId(now),
    packId: params.packId,
    packName: params.packName,
    displayPriceVnd: params.displayPriceVnd,
    paymentMethod: params.paymentMethod,
    wasFirstTimeDouble: params.wasFirstTimeDouble,
    rewardsSummary: formatRewardSummary(params.rewards),
    timestamp: now,
  };
}

export function createLimitedOffer(
  trigger: 'chapter_clear' | 'level_up' | 'low_stamina',
  contextValue: number,
  now = Date.now()
): LimitedOfferState {
  const twoHoursMs = 2 * 60 * 60 * 1000;
  if (trigger === 'chapter_clear') {
    return {
      id: generateId('offer'),
      packId: `limited_ch_${contextValue}`,
      title: `Gói Chinh Phục Chương ${contextValue}`,
      subtitle: 'Ưu đãi giới hạn sau khi hạ Boss! Giảm cực sâu trong 2 giờ.',
      discountBadge: '-85%',
      displayPriceVnd: Math.min(499_000, 49_000 + contextValue * 40_000),
      rewards: {
        gems: 450 + contextValue * 220,
        equipKeys: 5 + contextValue * 2,
        petEggs: 3 + contextValue,
        heroTickets: 2 + contextValue,
        upgradeStones: 40 + contextValue * 20,
      },
      expiresAt: now + twoHoursMs,
      purchased: false,
    };
  }
  if (trigger === 'low_stamina') {
    return {
      id: generateId('offer'),
      packId: `limited_stam_${now}`,
      title: 'Gói Tiếp Sức Khẩn Cấp',
      subtitle: 'Hết thể lực? Bổ sung ngay 40 Thể lực + Kim Cương cực hời!',
      discountBadge: '-80%',
      displayPriceVnd: 29_000,
      rewards: {
        stamina: 40,
        gems: 260,
        gold: 2500,
        equipKeys: 3,
      },
      expiresAt: now + twoHoursMs,
      purchased: false,
    };
  }
  return {
    id: generateId('offer'),
    packId: `limited_lv_${contextValue}`,
    title: `Gói Thăng Cấp Lv.${contextValue}`,
    subtitle: 'Mừng Caby đạt cấp độ mới! Tăng lực chiến thần tốc.',
    discountBadge: '-82%',
    displayPriceVnd: 69_000,
    rewards: {
      gems: 520,
      equipKeys: 6,
      heroTickets: 4,
      upgradeStones: 50,
    },
    expiresAt: now + twoHoursMs,
    purchased: false,
  };
}
