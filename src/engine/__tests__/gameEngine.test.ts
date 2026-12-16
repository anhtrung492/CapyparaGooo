import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../rng';
import {
  EPIC_PITY_THRESHOLD,
  HARD_PITY_THRESHOLD,
  NORMAL_GACHA_RATES,
  SOFT_PITY_START,
  createInitialPityState,
  rollBaseRarity,
  rollRarityWithPity,
} from '../gacha';
import { simulateBattle } from '../battle';
import { calculatePlayerStats } from '../stats';
import {
  canPurchasePack,
  evaluateMonthlyCardDailyDispatch,
  getVipConfigForTotalVnd,
  resolvePackRewards,
} from '../topup';
import {
  calculateIdleIncome,
  calculateStaminaRegen,
  mergeThreeEquipment,
} from '../economy';
import { DAILY_WEEKLY_PACKS, GEM_PACKS } from '../../data/shop';
import { EquipmentItem, MonthlyCardState, Rarity } from '../../types/game';
import { deserializeSave, serializeSave } from '../../store/saveLoad';

describe('Gacha probability & pity engine', () => {
  it('matches the declared rate table across 100,000 base pulls', () => {
    const rng = createSeededRng(20261216);
    const total = 100_000;
    const counts: Record<Rarity, number> = {
      common: 0,
      uncommon: 0,
      rare: 0,
      epic: 0,
      legendary: 0,
      mythic: 0,
    };

    for (let i = 0; i < total; i++) {
      counts[rollBaseRarity(NORMAL_GACHA_RATES, rng)] += 1;
    }

    expect(counts.common / total).toBeCloseTo(0.5, 2);
    expect(counts.uncommon / total).toBeCloseTo(0.3, 2);
    expect(counts.rare / total).toBeCloseTo(0.14, 2);
    expect(counts.epic / total).toBeCloseTo(0.05, 2);
    expect(counts.legendary / total).toBeCloseTo(0.009, 2);
    expect(counts.mythic / total).toBeGreaterThan(0.0005);
    expect(counts.mythic / total).toBeLessThan(0.0018);
  });

  it('always triggers Epic+ pity on pull 10 and Legendary+ hard pity on pull 80', () => {
    // Worst-case RNG always returning 0.9999 (would normally roll mythic? No: 0.01 always rolls common!)
    const worstRng = () => 0.01;
    let pity = createInitialPityState();

    // Pulls 1..9 roll common
    for (let i = 1; i < EPIC_PITY_THRESHOLD; i++) {
      const res = rollRarityWithPity(pity, false, worstRng);
      expect(res.rarity).toBe('common');
      pity = res.nextPity;
    }

    // 10th pull MUST trigger epic+ pity and reset epicCounter
    const tenth = rollRarityWithPity(pity, false, () => 0.99);
    expect(['epic', 'legendary', 'mythic']).toContain(tenth.rarity);
    expect(tenth.triggeredPity).toBe('epic');
    expect(tenth.nextPity.epicCounter).toBe(0);

    // Force legendaryCounter to 79 -> 80th pull MUST guarantee Legendary or Mythic
    const nearHardPity = {
      epicCounter: 3,
      legendaryCounter: HARD_PITY_THRESHOLD - 1,
      totalPulls: 79,
    };
    const eightieth = rollRarityWithPity(nearHardPity, false, () => 0.5);
    expect(['legendary', 'mythic']).toContain(eightieth.rarity);
    expect(eightieth.triggeredPity).toBe('legendary');
    expect(eightieth.nextPity.legendaryCounter).toBe(0);
    expect(eightieth.nextPity.epicCounter).toBe(0);
  });

  it('increases Legendary+ rate during Soft Pity (pulls 60..79)', () => {
    const rng = createSeededRng(42);
    let hits = 0;
    const trials = 5000;
    const softPityState = {
      epicCounter: 0,
      legendaryCounter: SOFT_PITY_START + 9, // pull 70
      totalPulls: 69,
    };
    for (let i = 0; i < trials; i++) {
      const res = rollRarityWithPity(softPityState, false, rng);
      if (res.rarity === 'legendary' || res.rarity === 'mythic') hits += 1;
    }
    // At pull 70, boost is 11 * 2.5% = +27.5%, total ~28.5% (way above base 1%)
    expect(hits / trials).toBeGreaterThan(0.22);
  });
});

describe('Battle & Stats simulation', () => {
  it('respects Speed initiative and resolves deterministic combat cleanly', () => {
    const stats = calculatePlayerStats({
      playerLevel: 3,
      equippedGear: {},
      equippedHeroes: [],
      ownedRelics: [],
      vipLevel: 0,
    });

    const slowEnemy = {
      id: 'test_slow',
      name: 'Slime Chậm',
      icon: '🟢',
      atk: 15,
      hp: 120,
      def: 5,
      speed: 5,
      critRate: 0,
      dodgeRate: 0,
    };

    const result = simulateBattle({
      playerStats: stats,
      enemy: slowEnemy,
      rng: createSeededRng(99),
    });

    expect(result.victory).toBe(true);
    expect(result.steps[0].actor).toBe('player');
    expect(result.enemyEndHp).toBe(0);
    expect(result.playerEndHp).toBeGreaterThan(0);

    // Faster enemy strikes first
    const fastEnemy = { ...slowEnemy, speed: stats.speed + 50 };
    const resultFast = simulateBattle({
      playerStats: stats,
      enemy: fastEnemy,
      rng: createSeededRng(99),
    });
    expect(resultFast.steps[0].actor).toBe('enemy');
  });

  it('triggers Phoenix Revive once when fatal blow lands', () => {
    const stats = calculatePlayerStats({
      playerLevel: 1,
      equippedGear: {},
      equippedHeroes: [],
      ownedRelics: [],
      vipLevel: 0,
      runSkills: { sk_phoenix_revive: 1 },
    });

    const deadlyBoss = {
      id: 'deadly',
      name: 'Boss Hủy Diệt',
      icon: '🐉',
      atk: 9999,
      hp: 99999,
      def: 50,
      speed: 999,
      critRate: 0,
      dodgeRate: 0,
    };

    const res = simulateBattle({
      playerStats: stats,
      enemy: deadlyBoss,
      runSkills: { sk_phoenix_revive: 1 },
      canRevive: true,
      rng: createSeededRng(7),
    });

    const revives = res.steps.filter((s) => s.actionType === 'revive');
    expect(revives.length).toBe(1);
    expect(revives[0].heal).toBeGreaterThan(0);
  });
});

describe('Simulated Top-Up, VIP, Daily/Weekly & Monthly Card rules', () => {
  it('applies x2 bonus ONLY on the first purchase of each gem tier', () => {
    const pack = GEM_PACKS[2]; // 680 gems
    const first = resolvePackRewards(pack, []);
    expect(first.isFirstTimeDouble).toBe(true);
    expect(first.rewards.gems).toBe(1360);

    const second = resolvePackRewards(pack, [pack.id]);
    expect(second.isFirstTimeDouble).toBe(false);
    expect(second.rewards.gems).toBe(680);
  });

  it('advances VIP level accurately across cumulative VND thresholds (VIP 0 -> VIP 15)', () => {
    expect(getVipConfigForTotalVnd(0).level).toBe(0);
    expect(getVipConfigForTotalVnd(20_000).level).toBe(1);
    expect(getVipConfigForTotalVnd(99_999).level).toBe(1);
    expect(getVipConfigForTotalVnd(100_000).level).toBe(2);
    expect(getVipConfigForTotalVnd(100_000).unlockSpeed4x).toBe(true);
    expect(getVipConfigForTotalVnd(1_000_000).level).toBe(5);
    expect(getVipConfigForTotalVnd(70_000_000).level).toBe(15);
  });

  it('enforces daily and weekly pack purchase limits and resets properly', () => {
    const dailyPack = DAILY_WEEKLY_PACKS.find((p) => p.limitType === 'daily')!;
    const weeklyPack = DAILY_WEEKLY_PACKS.find((p) => p.limitType === 'weekly')!;

    const day1 = new Date('2026-12-16T10:00:00Z').getTime();
    const day2 = new Date('2026-12-17T10:00:00Z').getTime();
    const nextWeek = new Date('2026-12-23T10:00:00Z').getTime();

    const sameDayBlocked = canPurchasePack({
      pack: dailyPack,
      purchasedOnceIds: [],
      dailyPurchases: { [dailyPack.id]: '2026-12-16' },
      weeklyPurchases: {},
      now: day1,
    });
    expect(sameDayBlocked.allowed).toBe(false);

    const nextDayAllowed = canPurchasePack({
      pack: dailyPack,
      purchasedOnceIds: [],
      dailyPurchases: { [dailyPack.id]: '2026-12-16' },
      weeklyPurchases: {},
      now: day2,
    });
    expect(nextDayAllowed.allowed).toBe(true);

    const sameWeekBlocked = canPurchasePack({
      pack: weeklyPack,
      purchasedOnceIds: [],
      dailyPurchases: {},
      weeklyPurchases: { [weeklyPack.id]: '2026-W51' },
      now: day1,
    });
    expect(sameWeekBlocked.allowed).toBe(false);

    const nextWeekAllowed = canPurchasePack({
      pack: weeklyPack,
      purchasedOnceIds: [],
      dailyPurchases: {},
      weeklyPurchases: { [weeklyPack.id]: '2026-W51' },
      now: nextWeek,
    });
    expect(nextWeekAllowed.allowed).toBe(true);
  });

  it('dispatches Monthly Card rewards for exactly 30 distinct calendar days', () => {
    let card: MonthlyCardState = {
      active: true,
      daysRemaining: 30,
      lastClaimDayKey: null,
      isPermanent: false,
    };
    const startMs = new Date('2026-01-01T08:00:00Z').getTime();
    const dayMs = 24 * 60 * 60 * 1000;
    let totalGemsDispatched = 0;
    let mailsSent = 0;

    for (let d = 0; d < 35; d++) {
      const now = startMs + d * dayMs;
      // Calling twice on same day should never double-send
      const firstCheck = evaluateMonthlyCardDailyDispatch(card, now);
      if (firstCheck.shouldSendMail) {
        mailsSent += 1;
        totalGemsDispatched += firstCheck.dailyGems;
      }
      card = firstCheck.nextCardState;

      const duplicateCheck = evaluateMonthlyCardDailyDispatch(card, now + 3600_000);
      expect(duplicateCheck.shouldSendMail).toBe(false);
    }

    expect(mailsSent).toBe(30);
    expect(totalGemsDispatched).toBe(3000);
    expect(card.active).toBe(false);
    expect(card.daysRemaining).toBe(0);
  });
});

describe('Economy, Merging & Save/Load serialization', () => {
  it('merges 3 identical items into next rarity, keeping highest level & refunding extras', () => {
    const items: [EquipmentItem, EquipmentItem, EquipmentItem] = [
      { id: 'a', templateId: 'wp_wood_sword', rarity: 'rare', level: 5, obtainedAt: 1 },
      { id: 'b', templateId: 'wp_wood_sword', rarity: 'rare', level: 3, obtainedAt: 2 },
      { id: 'c', templateId: 'wp_wood_sword', rarity: 'rare', level: 1, obtainedAt: 3 },
    ];
    const res = mergeThreeEquipment(items);
    expect(res.mergedItem.rarity).toBe('epic');
    expect(res.mergedItem.level).toBe(5);
    expect(res.refundGold).toBeGreaterThan(0);
    expect(res.refundStones).toBeGreaterThan(0);
  });

  it('caps idle income at 12 hours and regens stamina accurately', () => {
    const now = Date.now();
    const income12h = calculateIdleIncome({
      lastClaimAt: now - 12 * 3600_000,
      highestChapter: 2,
      vipIdleBonusPct: 20,
      now,
    });
    const income48h = calculateIdleIncome({
      lastClaimAt: now - 48 * 3600_000,
      highestChapter: 2,
      vipIdleBonusPct: 20,
      now,
    });
    expect(income48h.gold).toBe(income12h.gold);
    expect(income12h.equipKeys).toBe(3);

    const stam = calculateStaminaRegen({
      currentStamina: 10,
      maxStamina: 35,
      lastRegenAt: now - 26 * 60_000, // 26 mins -> +5 stamina
      now,
    });
    expect(stam.stamina).toBe(15);
  });

  it('round-trips Save JSON cleanly and rejects invalid JSON', () => {
    const payload = { playerName: 'Caby Test', gems: 9999, vip: 5 };
    const serialized = serializeSave(payload);
    const loaded = deserializeSave<typeof payload>(serialized);
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.data).toEqual(payload);
    }

    const bad = deserializeSave('{not valid json');
    expect(bad.ok).toBe(false);
  });
});
