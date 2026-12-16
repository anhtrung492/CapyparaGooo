import {
  EquipmentItem,
  OwnedCompanion,
  RARITY_ORDER,
  Rarity,
} from '../types/game';
import { generateId } from './rng';

export const BASE_MAX_STAMINA = 30;
export const STAMINA_REGEN_MS = 5 * 60 * 1000; // 1 stamina every 5 mins
export const MAX_IDLE_HOURS = 12;

export function getMaxStamina(vipMaxStaminaBonus: number): number {
  return BASE_MAX_STAMINA + vipMaxStaminaBonus;
}

export function calculateStaminaRegen(params: {
  currentStamina: number;
  maxStamina: number;
  lastRegenAt: number;
  now?: number;
}): { stamina: number; nextLastRegenAt: number } {
  const { currentStamina, maxStamina, lastRegenAt, now = Date.now() } = params;
  if (currentStamina >= maxStamina) {
    return { stamina: currentStamina, nextLastRegenAt: now };
  }
  const elapsed = Math.max(0, now - lastRegenAt);
  const gained = Math.floor(elapsed / STAMINA_REGEN_MS);
  if (gained <= 0) {
    return { stamina: currentStamina, nextLastRegenAt: lastRegenAt };
  }
  const nextStamina = Math.min(maxStamina, currentStamina + gained);
  const remainder = elapsed % STAMINA_REGEN_MS;
  return {
    stamina: nextStamina,
    nextLastRegenAt: nextStamina >= maxStamina ? now : now - remainder,
  };
}

export function calculateIdleIncome(params: {
  lastClaimAt: number;
  highestChapter: number;
  vipIdleBonusPct: number;
  now?: number;
}): {
  elapsedMinutes: number;
  cappedHours: number;
  gold: number;
  upgradeStones: number;
  equipKeys: number;
} {
  const { lastClaimAt, highestChapter, vipIdleBonusPct, now = Date.now() } = params;
  const elapsedMs = Math.max(0, now - lastClaimAt);
  const maxMs = MAX_IDLE_HOURS * 60 * 60 * 1000;
  const effectiveMs = Math.min(elapsedMs, maxMs);
  const elapsedMinutes = Math.floor(effectiveMs / 60000);
  const cappedHours = effectiveMs / 3600000;

  const chScale = 1 + Math.max(0, highestChapter) * 0.55;
  const vipMult = 1 + vipIdleBonusPct / 100;

  const gold = Math.floor(elapsedMinutes * 16 * chScale * vipMult);
  const upgradeStones = Math.floor((elapsedMinutes / 12) * chScale * vipMult);
  const equipKeys = Math.floor(cappedHours / 4); // 1 key per 4h AFK (up to 3 keys)

  return {
    elapsedMinutes,
    cappedHours,
    gold,
    upgradeStones,
    equipKeys,
  };
}

export function getEquipmentUpgradeCost(level: number): {
  gold: number;
  stones: number;
} {
  return {
    gold: Math.round(80 * Math.pow(1.22, level - 1)),
    stones: Math.max(2, Math.round(2 + (level - 1) * 1.4)),
  };
}

export function getEquipmentDismantleValue(item: EquipmentItem): {
  gold: number;
  stones: number;
} {
  const rarityIdx = RARITY_ORDER.indexOf(item.rarity);
  const baseGold = [60, 140, 320, 750, 1800, 4500][rarityIdx] ?? 60;
  const baseStones = [3, 6, 14, 30, 65, 150][rarityIdx] ?? 3;
  // Refund 70% of level upgrades
  let refundGold = 0;
  let refundStones = 0;
  for (let l = 1; l < item.level; l++) {
    const c = getEquipmentUpgradeCost(l);
    refundGold += Math.round(c.gold * 0.7);
    refundStones += Math.round(c.stones * 0.7);
  }
  return {
    gold: baseGold + refundGold,
    stones: baseStones + refundStones,
  };
}

export function getNextRarity(rarity: Rarity): Rarity | null {
  const idx = RARITY_ORDER.indexOf(rarity);
  if (idx < 0 || idx >= RARITY_ORDER.length - 1) return null;
  return RARITY_ORDER[idx + 1];
}

/**
 * Find mergeable groups of 3 identical (templateId + rarity) items.
 */
export function findMergeGroups(
  inventory: EquipmentItem[]
): { key: string; templateId: string; rarity: Rarity; items: EquipmentItem[] }[] {
  const map = new Map<string, EquipmentItem[]>();
  for (const item of inventory) {
    if (!getNextRarity(item.rarity)) continue;
    const key = `${item.templateId}::${item.rarity}`;
    const list = map.get(key) ?? [];
    list.push(item);
    map.set(key, list);
  }
  const groups: { key: string; templateId: string; rarity: Rarity; items: EquipmentItem[] }[] = [];
  for (const [key, items] of map.entries()) {
    if (items.length >= 3) {
      groups.push({
        key,
        templateId: items[0].templateId,
        rarity: items[0].rarity,
        items: [...items].sort((a, b) => b.level - a.level),
      });
    }
  }
  return groups;
}

export function mergeThreeEquipment(items: [EquipmentItem, EquipmentItem, EquipmentItem]): {
  mergedItem: EquipmentItem;
  refundGold: number;
  refundStones: number;
} {
  const nextRarity = getNextRarity(items[0].rarity);
  if (!nextRarity) {
    throw new Error('Đã đạt độ hiếm tối đa (Thần thoại).');
  }
  const sorted = [...items].sort((a, b) => b.level - a.level);
  const keepLevel = sorted[0].level;
  let refundGold = 0;
  let refundStones = 0;
  for (const extra of sorted.slice(1)) {
    for (let l = 1; l < extra.level; l++) {
      const c = getEquipmentUpgradeCost(l);
      refundGold += c.gold;
      refundStones += c.stones;
    }
  }
  const mergedItem: EquipmentItem = {
    id: generateId('eq'),
    templateId: sorted[0].templateId,
    rarity: nextRarity,
    level: keepLevel,
    obtainedAt: Date.now(),
  };
  return { mergedItem, refundGold, refundStones };
}

export function getCompanionUpgradeCost(level: number): { gold: number; stones: number } {
  return {
    gold: Math.round(110 * Math.pow(1.24, level - 1)),
    stones: Math.max(3, Math.round(3 + (level - 1) * 1.6)),
  };
}

export function getCompanionStarUpShards(currentStars: number): number {
  const costs = [0, 10, 20, 35, 60]; // 1->2: 10, 2->3: 20, 3->4: 35, 4->5: 60
  return costs[currentStars] ?? 999;
}

export function canStarUpCompanion(comp: OwnedCompanion): boolean {
  if (comp.stars >= 5) return false;
  return comp.shards >= getCompanionStarUpShards(comp.stars);
}

export function formatVnd(amount: number): string {
  return `${amount.toLocaleString('vi-VN')}đ`;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  return Math.round(n).toLocaleString('vi-VN');
}
