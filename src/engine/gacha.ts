import {
  BannerType,
  GachaPityState,
  GachaPullResult,
  RARITY_ORDER,
  Rarity,
} from '../types/game';
import { EQUIPMENT_TEMPLATES } from '../data/equipment';
import { COMPANION_TEMPLATES } from '../data/companions';
import { defaultRng, generateId, pickRandom, RngFn } from './rng';

export interface RarityRateTable {
  common: number;
  uncommon: number;
  rare: number;
  epic: number;
  legendary: number;
  mythic: number;
}

// Rates from approved implementation plan (sum = 1.0)
export const NORMAL_GACHA_RATES: RarityRateTable = {
  common: 0.5,
  uncommon: 0.3,
  rare: 0.14,
  epic: 0.05,
  legendary: 0.009,
  mythic: 0.001,
};

// Optional generous mode toggleable in Dev settings (sum = 1.0)
export const GENEROUS_GACHA_RATES: RarityRateTable = {
  common: 0.25,
  uncommon: 0.28,
  rare: 0.25,
  epic: 0.15,
  legendary: 0.055,
  mythic: 0.015,
};

export const EPIC_PITY_THRESHOLD = 10;
export const SOFT_PITY_START = 60;
export const HARD_PITY_THRESHOLD = 80;

export interface BannerConfig {
  id: BannerType;
  name: string;
  subtitle: string;
  icon: string;
  currencyKey: 'equipKeys' | 'petEggs' | 'heroTickets' | 'eventCoins';
  currencyLabel: string;
  currencyIcon: string;
  gemCostSingle: number;
  gemCostTen: number;
  accentColor: string;
  rateUpIds?: string[];
}

export const BANNER_CONFIGS: Record<BannerType, BannerConfig> = {
  equipment: {
    id: 'equipment',
    name: 'Rương Trang Bị',
    subtitle: 'Vũ khí, giáp, mũ, nhẫn, dây chuyền & giày',
    icon: '🧰',
    currencyKey: 'equipKeys',
    currencyLabel: 'Chìa khóa',
    currencyIcon: '🗝️',
    gemCostSingle: 80,
    gemCostTen: 720,
    accentColor: '#EF6C00',
  },
  pet: {
    id: 'pet',
    name: 'Ấp Trứng Thú Cưng',
    subtitle: 'Ấp ra bạn đồng hành xuất chiến cùng Caby',
    icon: '🥚',
    currencyKey: 'petEggs',
    currencyLabel: 'Trứng thú',
    currencyIcon: '🥚',
    gemCostSingle: 90,
    gemCostTen: 810,
    accentColor: '#2E7D32',
  },
  hero: {
    id: 'hero',
    name: 'Chiêu Mộ Anh Hùng',
    subtitle: 'Chiêu mộ đồng đội kỹ năng cực đỉnh',
    icon: '🛡️',
    currencyKey: 'heroTickets',
    currencyLabel: 'Vé chiêu mộ',
    currencyIcon: '🎟️',
    gemCostSingle: 120,
    gemCostTen: 1080,
    accentColor: '#1565C0',
  },
  event: {
    id: 'event',
    name: 'Banner Sự Kiện: Long & Thần Khí',
    subtitle: 'Tăng tỉ lệ Thú Cưỡi & Thần Khí hiếm!',
    icon: '✨',
    currencyKey: 'eventCoins',
    currencyLabel: 'Xu sự kiện',
    currencyIcon: '🪙',
    gemCostSingle: 150,
    gemCostTen: 1350,
    accentColor: '#8E24AA',
    rateUpIds: ['mnt_inferno_wyrm', 'art_chrono_orb', 'mnt_cloud_kirin', 'art_thunder_hammer'],
  },
};

export function createInitialPityState(): GachaPityState {
  return {
    epicCounter: 0,
    legendaryCounter: 0,
    totalPulls: 0,
  };
}

/**
 * Pure base rarity roll without pity modifiers.
 */
export function rollBaseRarity(
  rates: RarityRateTable = NORMAL_GACHA_RATES,
  rng: RngFn = defaultRng
): Rarity {
  const r = rng();
  let acc = 0;
  for (const rarity of RARITY_ORDER) {
    acc += rates[rarity];
    if (r < acc) {
      return rarity;
    }
  }
  return 'mythic';
}

/**
 * Roll rarity with Epic (10) pity, Legendary Soft Pity (60..79) & Hard Pity (80).
 */
export function rollRarityWithPity(
  pity: GachaPityState,
  generous = false,
  rng: RngFn = defaultRng
): {
  rarity: Rarity;
  nextPity: GachaPityState;
  triggeredPity?: 'epic' | 'legendary' | 'soft_pity';
} {
  const rates = generous ? GENEROUS_GACHA_RATES : NORMAL_GACHA_RATES;
  const nextEpic = pity.epicCounter + 1;
  const nextLeg = pity.legendaryCounter + 1;

  let rarity: Rarity;
  let triggeredPity: 'epic' | 'legendary' | 'soft_pity' | undefined;

  // Hard Pity at 80th pull -> Guaranteed Legendary or Mythic
  if (nextLeg >= HARD_PITY_THRESHOLD) {
    const mythicShare = rates.mythic / (rates.legendary + rates.mythic);
    rarity = rng() < mythicShare ? 'mythic' : 'legendary';
    triggeredPity = 'legendary';
  } else {
    // Soft Pity from 60th pull onwards linearly boosts Legendary+ rate up to 50% by pull 79
    let legPlusChance = rates.legendary + rates.mythic;
    let inSoftPity = false;
    if (nextLeg >= SOFT_PITY_START) {
      inSoftPity = true;
      const stepsIn = nextLeg - SOFT_PITY_START + 1; // 1..20
      const boost = stepsIn * 0.025; // +2.5% per pull
      legPlusChance = Math.min(0.65, legPlusChance + boost);
    }

    const roll = rng();
    if (inSoftPity && roll < legPlusChance) {
      const mythicShare = rates.mythic / (rates.legendary + rates.mythic);
      rarity = rng() < mythicShare ? 'mythic' : 'legendary';
      triggeredPity = 'soft_pity';
    } else if (nextEpic >= EPIC_PITY_THRESHOLD) {
      // Guaranteed Epic or better on 10th pull
      const highRoll = rng();
      const totalHigh = rates.epic + rates.legendary + rates.mythic;
      const mythCut = rates.mythic / totalHigh;
      const legCut = (rates.mythic + rates.legendary) / totalHigh;
      if (highRoll < mythCut) {
        rarity = 'mythic';
      } else if (highRoll < legCut) {
        rarity = 'legendary';
      } else {
        rarity = 'epic';
      }
      triggeredPity = 'epic';
    } else {
      rarity = rollBaseRarity(rates, rng);
    }
  }

  const isEpicOrHigher =
    rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';
  const isLegOrHigher = rarity === 'legendary' || rarity === 'mythic';

  const nextPity: GachaPityState = {
    epicCounter: isEpicOrHigher ? 0 : nextEpic,
    legendaryCounter: isLegOrHigher ? 0 : nextLeg,
    totalPulls: pity.totalPulls + 1,
  };

  return { rarity, nextPity, triggeredPity };
}

function pickCompanionForBanner(
  banner: Exclude<BannerType, 'equipment'>,
  rolledRarity: Rarity,
  rng: RngFn
) {
  const allowedCategories =
    banner === 'pet'
      ? ['pet']
      : banner === 'hero'
        ? ['hero']
        : ['mount', 'artifact'];

  const pool = COMPANION_TEMPLATES.filter((c) => allowedCategories.includes(c.category));

  // Prefer matching rarity; if none exact, pick nearest base rarity in pool
  const exact = pool.filter((c) => c.baseRarity === rolledRarity);
  if (exact.length > 0) {
    return pickRandom(exact, rng);
  }

  const targetIdx = RARITY_ORDER.indexOf(rolledRarity);
  const sorted = [...pool].sort((a, b) => {
    const da = Math.abs(RARITY_ORDER.indexOf(a.baseRarity) - targetIdx);
    const db = Math.abs(RARITY_ORDER.indexOf(b.baseRarity) - targetIdx);
    return da - db;
  });

  const bestDist = Math.abs(RARITY_ORDER.indexOf(sorted[0].baseRarity) - targetIdx);
  const nearest = sorted.filter(
    (c) => Math.abs(RARITY_ORDER.indexOf(c.baseRarity) - targetIdx) === bestDist
  );
  return pickRandom(nearest, rng);
}

export function performGachaPulls(params: {
  banner: BannerType;
  count: 1 | 10;
  pity: GachaPityState;
  ownedCompanionIds: Set<string>;
  generous?: boolean;
  rng?: RngFn;
}): {
  results: GachaPullResult[];
  nextPity: GachaPityState;
} {
  const { banner, count, generous = false, rng = defaultRng } = params;
  const ownedSet = new Set(params.ownedCompanionIds);
  let currentPity = { ...params.pity };
  const results: GachaPullResult[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    const { rarity, nextPity, triggeredPity } = rollRarityWithPity(
      currentPity,
      generous,
      rng
    );
    currentPity = nextPity;

    if (banner === 'equipment') {
      const tpl = pickRandom(EQUIPMENT_TEMPLATES, rng);
      results.push({
        id: generateId('pull'),
        banner,
        rarity,
        itemType: 'equipment',
        templateId: tpl.templateId,
        name: tpl.name,
        icon: tpl.icon,
        isDuplicate: false,
        triggeredPity,
        timestamp: now + i,
      });
    } else {
      const comp = pickCompanionForBanner(banner, rarity, rng);
      const isDuplicate = ownedSet.has(comp.templateId);
      ownedSet.add(comp.templateId);
      // Shards gained on duplicate scales with rolled rarity
      const shardMap: Record<Rarity, number> = {
        common: 5,
        uncommon: 8,
        rare: 12,
        epic: 20,
        legendary: 35,
        mythic: 60,
      };
      // Companion keeps at least its own baseRarity or rolledRarity if higher
      const finalRarity =
        RARITY_ORDER.indexOf(rarity) >= RARITY_ORDER.indexOf(comp.baseRarity)
          ? rarity
          : comp.baseRarity;

      results.push({
        id: generateId('pull'),
        banner,
        rarity: finalRarity,
        itemType: comp.category,
        templateId: comp.templateId,
        name: comp.name,
        icon: comp.icon,
        image: comp.image,
        isDuplicate,
        shardsGained: isDuplicate ? shardMap[finalRarity] : 0,
        triggeredPity,
        timestamp: now + i,
      });
    }
  }

  return { results, nextPity: currentPity };
}

export function getDiscountedGemCost(baseCost: number, vipGachaDiscountPct: number): number {
  const factor = Math.max(0.5, 1 - vipGachaDiscountPct / 100);
  return Math.max(10, Math.round(baseCost * factor));
}
