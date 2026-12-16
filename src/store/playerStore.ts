import { create } from 'zustand';
import {
  AdventureRunState,
  BannerType,
  BattlePassState,
  BattleResult,
  CombatStats,
  Currencies,
  DevSettings,
  EquipSlot,
  EquipmentItem,
  GachaPityState,
  GachaPullResult,
  GrowthFundState,
  LimitedOfferState,
  MailItem,
  MonthlyCardState,
  OwnedCompanion,
  PaymentMethod,
  QuestProgress,
  RARITY_ORDER,
  Rarity,
  RewardBundle,
  ScreenTab,
  TopUpPack,
  TopUpTransaction,
} from '../types/game';
import { EQUIPMENT_MAP } from '../data/equipment';
import { COMPANION_MAP } from '../data/companions';
import {
  CHAPTERS,
  createAiArenaRival,
  createTowerGuardian,
  createWeeklyBoss,
} from '../data/chapters';
import {
  BATTLE_PASS_TIERS,
  CUMULATIVE_RECHARGE_MILESTONES,
  FIRST_TOPUP_REWARD,
  GIFTCODES,
  GROWTH_FUND_MILESTONES,
  VIP_CONFIGS,
} from '../data/shop';
import {
  BANNER_CONFIGS,
  createInitialPityState,
  getDiscountedGemCost,
  performGachaPulls,
} from '../engine/gacha';
import { calculateCombatPower, calculatePlayerStats } from '../engine/stats';
import { simulateBattle } from '../engine/battle';
import {
  applyChosenSkill,
  createAdventureRun,
  generateNextDayEvent,
  getChapter,
  resolveNonBattleChoice,
  rollSkillChoices,
} from '../engine/adventure';
import {
  canPurchasePack,
  createLimitedOffer,
  createTransactionRecord,
  evaluateMonthlyCardDailyDispatch,
  formatRewardSummary,
  getDayKey,
  getVipConfigForTotalVnd,
  getWeekKey,
  resolvePackRewards,
} from '../engine/topup';
import {
  calculateIdleIncome,
  calculateStaminaRegen,
  canStarUpCompanion,
  getCompanionStarUpShards,
  getCompanionUpgradeCost,
  getEquipmentDismantleValue,
  getEquipmentUpgradeCost,
  getMaxStamina,
  mergeThreeEquipment,
} from '../engine/economy';
import { generateId } from '../engine/rng';
import {
  clearLocalStorageSave,
  deserializeSave,
  loadFromLocalStorage,
  saveToLocalStorage,
  serializeSave,
} from './saveLoad';

export interface PersistentPlayerData {
  playerName: string;
  playerLevel: number;
  playerXp: number;
  currencies: Currencies;
  lastStaminaRegenAt: number;
  lastIdleClaimAt: number;
  highestChapterCleared: number;
  selectedChapterId: number;
  towerFloor: number;
  weeklyBossBestDamage: number;
  weeklyBossAttemptsDayKey: string | null;
  weeklyBossAttemptsUsed: number;
  arenaRank: number;
  dungeonClearsTodayKey: string | null;
  dungeonClearsToday: number;
  treasureDigsTodayKey: string | null;
  treasureDigsToday: number;

  inventory: EquipmentItem[];
  equippedIds: Partial<Record<EquipSlot, string>>;
  companions: Record<string, OwnedCompanion>;
  equippedPetId: string | null;
  equippedHeroIds: string[];
  equippedMountId: string | null;
  equippedArtifactId: string | null;
  ownedRelics: string[];

  pity: Record<BannerType, GachaPityState>;
  gachaHistory: GachaPullResult[];

  // Simulated Top-up & VIP state
  totalTopUpVnd: number;
  usedFirstDoubleIds: string[];
  purchasedOnceIds: string[];
  dailyPurchases: Record<string, string>;
  weeklyPurchases: Record<string, string>;
  firstTopUpUnlocked: boolean;
  firstTopUpClaimed: boolean;
  claimedVipChests: number[];
  claimedCumulativeIds: number[];
  monthlyCard: MonthlyCardState;
  growthFund: GrowthFundState;
  battlePass: BattlePassState;
  limitedOffer: LimitedOfferState | null;
  transactions: TopUpTransaction[];

  // Mail, Quests, Login, Giftcodes
  mails: MailItem[];
  quests: QuestProgress[];
  lastDailyQuestResetKey: string;
  loginDaysClaimed: number; // 0..7
  lastLoginClaimDayKey: string | null;
  redeemedGiftcodes: string[];

  // Preferences & Dev settings
  soundMuted: boolean;
  battleSpeed: 1 | 2 | 4;
  dev: DevSettings;
}

export interface ToastNotice {
  id: string;
  text: string;
  tone?: 'info' | 'success' | 'gold' | 'error';
}

export interface PlayerStore extends PersistentPlayerData {
  activeTab: ScreenTab;
  activeRun: AdventureRunState | null;
  modeBattle: {
    result: BattleResult;
    title: string;
    rewardText: string;
  } | null;
  pendingLimitedPopup: boolean;
  checkoutPack: TopUpPack | null;
  gemFlyTrigger: number;
  toasts: ToastNotice[];

  // Derived helpers
  getStats: (includeRun?: boolean) => CombatStats;
  getCombatPower: () => number;
  getVipLevel: () => number;

  // Navigation & UI
  setActiveTab: (tab: ScreenTab) => void;
  pushToast: (text: string, tone?: ToastNotice['tone']) => void;
  dismissToast: (id: string) => void;
  openCheckout: (pack: TopUpPack) => void;
  closeCheckout: () => void;
  dismissLimitedPopup: () => void;
  closeModeBattle: () => void;
  setSoundMuted: (muted: boolean) => void;
  setBattleSpeed: (speed: 1 | 2 | 4) => void;

  // Tickers & Economy
  syncRealTime: () => void;
  claimIdleIncome: () => void;
  redeemGiftcode: (code: string) => { ok: boolean; message: string };
  claimLoginReward: () => void;
  claimMail: (mailId: string) => void;
  claimAllMails: () => void;
  claimQuest: (questId: string) => void;

  // Inventory & Companions
  equipItem: (itemId: string) => void;
  unequipSlot: (slot: EquipSlot) => void;
  upgradeEquipment: (itemId: string) => void;
  dismantleEquipment: (itemId: string) => void;
  mergeEquipmentGroup: (itemIds: [string, string, string]) => void;
  equipCompanion: (templateId: string) => void;
  unequipCompanion: (templateId: string) => void;
  upgradeCompanion: (templateId: string) => void;
  starUpCompanion: (templateId: string) => void;

  // Gacha
  pullGacha: (
    banner: BannerType,
    count: 1 | 10,
    useGems: boolean
  ) => { ok: boolean; results?: GachaPullResult[]; error?: string };

  // Adventure
  setSelectedChapter: (chapterId: number) => void;
  startAdventure: (chapterId?: number) => { ok: boolean; error?: string };
  advanceAdventureDay: () => void;
  chooseAdventureOption: (choiceId: string) => void;
  chooseAdventureSkill: (skillId: string) => void;
  finishAdventureBattle: () => void;
  endAdventureRun: () => void;

  // Modes
  fightTowerFloor: () => void;
  fightWeeklyBoss: () => void;
  fightArenaRival: () => void;
  clearDungeon: () => void;
  digTreasure: () => void;

  // Simulated Top-Up & VIP
  completeSimulatedTopUp: (
    pack: TopUpPack,
    method: PaymentMethod
  ) => { ok: boolean; tx?: TopUpTransaction; rewards?: RewardBundle; error?: string };
  claimFirstTopUpGift: () => void;
  claimVipChest: (vipLevel: number) => void;
  claimCumulativeMilestone: (milestoneId: number) => void;
  claimGrowthFundChapter: (chapter: number) => void;
  claimBattlePassTier: (level: number, track: 'free' | 'premium') => void;

  // Dev & Save/Load
  updateDevSettings: (patch: Partial<DevSettings>) => void;
  devAddResources: () => void;
  devResetTopUpAndVip: () => void;
  devTriggerLimitedOffer: () => void;
  exportSaveJson: () => string;
  importSaveJson: (json: string) => { ok: boolean; message: string };
  resetAllProgress: () => void;
}

export const LOGIN_7DAY_REWARDS: { day: number; label: string; rewards: RewardBundle }[] = [
  { day: 1, label: '300 KC + 3 Chìa', rewards: { gems: 300, equipKeys: 3, gold: 1500 } },
  { day: 2, label: '3 Trứng Thú + 20 Đá', rewards: { petEggs: 3, upgradeStones: 20, gold: 2000 } },
  { day: 3, label: '5 Vé Anh Hùng', rewards: { heroTickets: 5, gems: 250 } },
  { day: 4, label: 'Giáp Sắt Sử Thi', rewards: { equipment: [{ templateId: 'ar_iron_mail', rarity: 'epic' }], gems: 200 } },
  { day: 5, label: '5 Xu Sự Kiện', rewards: { eventCoins: 5, equipKeys: 5 } },
  { day: 6, label: '600 Kim Cương', rewards: { gems: 600, upgradeStones: 50 } },
  { day: 7, label: 'Hiệp Sĩ Shiba + 1000 KC', rewards: { gems: 1000, companions: [{ templateId: 'hero_shiba_paladin', rarity: 'epic' }] } },
];

function createDefaultQuests(): QuestProgress[] {
  return [
    {
      id: 'dq_adv_1',
      type: 'daily',
      title: 'Tham gia 1 chuyến phiêu lưu',
      icon: '🗺️',
      target: 1,
      progress: 0,
      rewards: { gems: 120, gold: 1000 },
      claimed: false,
    },
    {
      id: 'dq_gacha_3',
      type: 'daily',
      title: 'Quay Gacha 3 lần bất kỳ',
      icon: '🎁',
      target: 3,
      progress: 0,
      rewards: { gems: 150, equipKeys: 2 },
      claimed: false,
    },
    {
      id: 'dq_upgrade_2',
      type: 'daily',
      title: 'Nâng cấp trang bị hoặc đồng hành 2 lần',
      icon: '⚒️',
      target: 2,
      progress: 0,
      rewards: { gold: 1800, upgradeStones: 15 },
      claimed: false,
    },
    {
      id: 'dq_mode_1',
      type: 'daily',
      title: 'Thử thách Tháp hoặc Đấu trường 1 lần',
      icon: '🗼',
      target: 1,
      progress: 0,
      rewards: { gems: 120, petEggs: 2 },
      claimed: false,
    },
    {
      id: 'ach_ch1',
      type: 'achievement',
      title: 'Chinh phục Chương 1: Đồng Cỏ Nắng Mai',
      icon: '🏆',
      target: 1,
      progress: 0,
      rewards: { gems: 400, heroTickets: 5 },
      claimed: false,
    },
    {
      id: 'ach_gacha_30',
      type: 'achievement',
      title: 'Tích lũy quay 30 lần Gacha',
      icon: '🌟',
      target: 30,
      progress: 0,
      rewards: { gems: 600, eventCoins: 5 },
      claimed: false,
    },
    {
      id: 'ach_tower_10',
      type: 'achievement',
      title: 'Leo tới Tầng 10 Tháp Thử Thách',
      icon: '🏰',
      target: 10,
      progress: 1,
      rewards: { gems: 500, equipKeys: 8 },
      claimed: false,
    },
  ];
}

export function createInitialPlayerData(now = Date.now()): PersistentPlayerData {
  const starterWeapon: EquipmentItem = {
    id: 'starter_wp_1',
    templateId: 'wp_wood_sword',
    rarity: 'uncommon',
    level: 1,
    obtainedAt: now,
  };
  const starterArmor: EquipmentItem = {
    id: 'starter_ar_1',
    templateId: 'ar_leaf_tunic',
    rarity: 'common',
    level: 1,
    obtainedAt: now,
  };
  const starterHat: EquipmentItem = {
    id: 'starter_hm_1',
    templateId: 'hm_orange_hat',
    rarity: 'uncommon',
    level: 1,
    obtainedAt: now,
  };

  return {
    playerName: 'Caby Dũng Sĩ',
    playerLevel: 1,
    playerXp: 0,
    currencies: {
      gold: 2500,
      gems: 1200,
      equipKeys: 12,
      petEggs: 5,
      heroTickets: 5,
      eventCoins: 3,
      upgradeStones: 35,
      stamina: 30,
    },
    lastStaminaRegenAt: now,
    lastIdleClaimAt: now - 45 * 60 * 1000, // 45 mins starter idle gift ready to try
    highestChapterCleared: 0,
    selectedChapterId: 1,
    towerFloor: 1,
    weeklyBossBestDamage: 0,
    weeklyBossAttemptsDayKey: null,
    weeklyBossAttemptsUsed: 0,
    arenaRank: 80,
    dungeonClearsTodayKey: null,
    dungeonClearsToday: 0,
    treasureDigsTodayKey: null,
    treasureDigsToday: 0,

    inventory: [starterWeapon, starterArmor, starterHat],
    equippedIds: {
      weapon: starterWeapon.id,
      armor: starterArmor.id,
      helmet: starterHat.id,
    },
    companions: {
      pet_gem_frog: {
        templateId: 'pet_gem_frog',
        category: 'pet',
        rarity: 'common',
        level: 1,
        stars: 1,
        shards: 0,
      },
    },
    equippedPetId: 'pet_gem_frog',
    equippedHeroIds: [],
    equippedMountId: null,
    equippedArtifactId: null,
    ownedRelics: [],

    pity: {
      equipment: createInitialPityState(),
      pet: createInitialPityState(),
      hero: createInitialPityState(),
      event: createInitialPityState(),
    },
    gachaHistory: [],

    totalTopUpVnd: 0,
    usedFirstDoubleIds: [],
    purchasedOnceIds: [],
    dailyPurchases: {},
    weeklyPurchases: {},
    firstTopUpUnlocked: false,
    firstTopUpClaimed: false,
    claimedVipChests: [],
    claimedCumulativeIds: [],
    monthlyCard: {
      active: false,
      daysRemaining: 0,
      lastClaimDayKey: null,
      isPermanent: false,
    },
    growthFund: {
      purchased: false,
      claimedChapters: [],
    },
    battlePass: {
      premiumUnlocked: false,
      xp: 0,
      claimedFreeLevels: [],
      claimedPremiumLevels: [],
    },
    limitedOffer: null,
    transactions: [],

    mails: [
      {
        id: 'mail_welcome',
        title: 'Chào mừng tới Capy Phiêu Lưu!',
        body: 'Chúc bạn có những giờ phiêu lưu thật thư giãn cùng chú Capybara. Nhận ngay quà khởi hành và đừng quên thử nhập Giftcode CAPY999 nhé!',
        rewards: { gems: 500, gold: 2000, equipKeys: 5 },
        createdAt: now,
        claimed: false,
      },
    ],
    quests: createDefaultQuests(),
    lastDailyQuestResetKey: getDayKey(now),
    loginDaysClaimed: 0,
    lastLoginClaimDayKey: null,
    redeemedGiftcodes: [],

    soundMuted: false,
    battleSpeed: 2,
    dev: {
      panelEnabled: true,
      paymentDelayMs: 1800,
      showTopUpEffects: true,
      paymentFailRate: 0,
      generousGacha: false,
    },
  };
}

function extractPersistent(state: PlayerStore): PersistentPlayerData {
  return {
    playerName: state.playerName,
    playerLevel: state.playerLevel,
    playerXp: state.playerXp,
    currencies: state.currencies,
    lastStaminaRegenAt: state.lastStaminaRegenAt,
    lastIdleClaimAt: state.lastIdleClaimAt,
    highestChapterCleared: state.highestChapterCleared,
    selectedChapterId: state.selectedChapterId,
    towerFloor: state.towerFloor,
    weeklyBossBestDamage: state.weeklyBossBestDamage,
    weeklyBossAttemptsDayKey: state.weeklyBossAttemptsDayKey,
    weeklyBossAttemptsUsed: state.weeklyBossAttemptsUsed,
    arenaRank: state.arenaRank,
    dungeonClearsTodayKey: state.dungeonClearsTodayKey,
    dungeonClearsToday: state.dungeonClearsToday,
    treasureDigsTodayKey: state.treasureDigsTodayKey,
    treasureDigsToday: state.treasureDigsToday,
    inventory: state.inventory,
    equippedIds: state.equippedIds,
    companions: state.companions,
    equippedPetId: state.equippedPetId,
    equippedHeroIds: state.equippedHeroIds,
    equippedMountId: state.equippedMountId,
    equippedArtifactId: state.equippedArtifactId,
    ownedRelics: state.ownedRelics,
    pity: state.pity,
    gachaHistory: state.gachaHistory,
    totalTopUpVnd: state.totalTopUpVnd,
    usedFirstDoubleIds: state.usedFirstDoubleIds,
    purchasedOnceIds: state.purchasedOnceIds,
    dailyPurchases: state.dailyPurchases,
    weeklyPurchases: state.weeklyPurchases,
    firstTopUpUnlocked: state.firstTopUpUnlocked,
    firstTopUpClaimed: state.firstTopUpClaimed,
    claimedVipChests: state.claimedVipChests,
    claimedCumulativeIds: state.claimedCumulativeIds,
    monthlyCard: state.monthlyCard,
    growthFund: state.growthFund,
    battlePass: state.battlePass,
    limitedOffer: state.limitedOffer,
    transactions: state.transactions,
    mails: state.mails,
    quests: state.quests,
    lastDailyQuestResetKey: state.lastDailyQuestResetKey,
    loginDaysClaimed: state.loginDaysClaimed,
    lastLoginClaimDayKey: state.lastLoginClaimDayKey,
    redeemedGiftcodes: state.redeemedGiftcodes,
    soundMuted: state.soundMuted,
    battleSpeed: state.battleSpeed,
    dev: state.dev,
  };
}

function applyRewardsToState(
  state: PersistentPlayerData,
  rewards: RewardBundle
): Partial<PersistentPlayerData> {
  const currencies = { ...state.currencies };
  if (rewards.gold) currencies.gold += rewards.gold;
  if (rewards.gems) currencies.gems += rewards.gems;
  if (rewards.equipKeys) currencies.equipKeys += rewards.equipKeys;
  if (rewards.petEggs) currencies.petEggs += rewards.petEggs;
  if (rewards.heroTickets) currencies.heroTickets += rewards.heroTickets;
  if (rewards.eventCoins) currencies.eventCoins += rewards.eventCoins;
  if (rewards.upgradeStones) currencies.upgradeStones += rewards.upgradeStones;
  if (rewards.stamina) currencies.stamina += rewards.stamina;

  const inventory = [...state.inventory];
  if (rewards.equipment) {
    for (const eq of rewards.equipment) {
      inventory.push({
        id: generateId('eq'),
        templateId: eq.templateId,
        rarity: eq.rarity,
        level: 1,
        obtainedAt: Date.now(),
      });
    }
  }

  const companions = { ...state.companions };
  if (rewards.companions) {
    for (const c of rewards.companions) {
      const tpl = COMPANION_MAP[c.templateId];
      if (!tpl) continue;
      const existing = companions[c.templateId];
      const targetRarity = c.rarity ?? tpl.baseRarity;
      if (existing) {
        const bestRarity =
          RARITY_ORDER.indexOf(targetRarity) > RARITY_ORDER.indexOf(existing.rarity)
            ? targetRarity
            : existing.rarity;
        companions[c.templateId] = {
          ...existing,
          rarity: bestRarity,
          shards: existing.shards + 20,
        };
      } else {
        companions[c.templateId] = {
          templateId: tpl.templateId,
          category: tpl.category,
          rarity: targetRarity,
          level: 1,
          stars: 1,
          shards: 0,
        };
      }
    }
  }

  const ownedRelics = [...state.ownedRelics];
  if (rewards.relicIds) {
    for (const rId of rewards.relicIds) {
      if (!ownedRelics.includes(rId)) {
        ownedRelics.push(rId);
      }
    }
  }

  return { currencies, inventory, companions, ownedRelics };
}

function bumpQuest(
  quests: QuestProgress[],
  id: string,
  amount = 1,
  absolute?: number
): QuestProgress[] {
  return quests.map((q) => {
    if (q.id !== id) return q;
    const nextProgress = absolute !== undefined ? Math.max(q.progress, absolute) : q.progress + amount;
    return { ...q, progress: Math.min(q.target, nextProgress) };
  });
}

function getEquippedGearMap(state: PersistentPlayerData): Partial<Record<EquipSlot, EquipmentItem>> {
  const map: Partial<Record<EquipSlot, EquipmentItem>> = {};
  for (const [slot, id] of Object.entries(state.equippedIds)) {
    if (!id) continue;
    const found = state.inventory.find((i) => i.id === id);
    if (found) {
      map[slot as EquipSlot] = found;
    }
  }
  return map;
}

const savedData = loadFromLocalStorage<PersistentPlayerData>();
const initialData: PersistentPlayerData = savedData
  ? {
      ...createInitialPlayerData(),
      ...savedData,
      dev: { ...createInitialPlayerData().dev, ...(savedData.dev ?? {}) },
      pity: { ...createInitialPlayerData().pity, ...(savedData.pity ?? {}) },
    }
  : createInitialPlayerData();

export const usePlayerStore = create<PlayerStore>((set, get) => ({
  ...initialData,
  activeTab: 'home',
  activeRun: null,
  modeBattle: null,
  pendingLimitedPopup: false,
  checkoutPack: null,
  gemFlyTrigger: 0,
  toasts: [],

  getVipLevel: () => getVipConfigForTotalVnd(get().totalTopUpVnd).level,

  getStats: (includeRun = false) => {
    const s = get();
    const vipLevel = getVipConfigForTotalVnd(s.totalTopUpVnd).level;
    const equippedGear = getEquippedGearMap(s);
    const equippedPet = s.equippedPetId ? s.companions[s.equippedPetId] : undefined;
    const equippedHeroes = s.equippedHeroIds
      .map((id) => s.companions[id])
      .filter((c): c is OwnedCompanion => Boolean(c));
    const equippedMount = s.equippedMountId ? s.companions[s.equippedMountId] : undefined;
    const equippedArtifact = s.equippedArtifactId ? s.companions[s.equippedArtifactId] : undefined;
    return calculatePlayerStats({
      playerLevel: s.playerLevel,
      equippedGear,
      equippedPet,
      equippedHeroes,
      equippedMount,
      equippedArtifact,
      ownedRelics: s.ownedRelics,
      vipLevel,
      runSkills: includeRun && s.activeRun ? s.activeRun.skills : undefined,
      runBonusAtkPct: includeRun && s.activeRun ? s.activeRun.bonusAtkPct : 0,
      runBonusDefPct: includeRun && s.activeRun ? s.activeRun.bonusDefPct : 0,
    });
  },

  getCombatPower: () => calculateCombatPower(get().getStats(false)),

  setActiveTab: (tab) => set({ activeTab: tab }),

  pushToast: (text, tone = 'info') => {
    const id = generateId('toast');
    set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
      }, 3200);
    }
  },

  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

  openCheckout: (pack) => set({ checkoutPack: pack }),
  closeCheckout: () => set({ checkoutPack: null }),
  dismissLimitedPopup: () => set({ pendingLimitedPopup: false }),
  closeModeBattle: () => set({ modeBattle: null }),
  setSoundMuted: (muted) => set({ soundMuted: muted }),
  setBattleSpeed: (speed) => set({ battleSpeed: speed }),

  syncRealTime: () => {
    const now = Date.now();
    const s = get();
    const vip = getVipConfigForTotalVnd(s.totalTopUpVnd);
    const maxStam = getMaxStamina(vip.maxStaminaBonus);
    const regen = calculateStaminaRegen({
      currentStamina: s.currencies.stamina,
      maxStamina: maxStam,
      lastRegenAt: s.lastStaminaRegenAt,
      now,
    });

    const today = getDayKey(now);
    let quests = s.quests;
    let lastDailyQuestResetKey = s.lastDailyQuestResetKey;
    if (lastDailyQuestResetKey !== today) {
      quests = quests.map((q) =>
        q.type === 'daily' ? { ...q, progress: 0, claimed: false } : q
      );
      lastDailyQuestResetKey = today;
    }

    // Monthly / permanent card daily mail
    const cardEval = evaluateMonthlyCardDailyDispatch(s.monthlyCard, now);
    const mails = [...s.mails];
    if (cardEval.shouldSendMail) {
      mails.unshift({
        id: generateId('mail_card'),
        title: s.monthlyCard.isPermanent
          ? 'Quà Thẻ Vĩnh Viễn & Thẻ Tháng hôm nay'
          : 'Quà Thẻ Tháng Capy hôm nay',
        body: `Cảm ơn bạn đã ủng hộ! Đây là ${cardEval.dailyGems} Kim Cương hằng ngày của bạn.${
          cardEval.nextCardState.active
            ? ` (Còn ${cardEval.nextCardState.daysRemaining} ngày Thẻ Tháng)`
            : ''
        }`,
        rewards: { gems: cardEval.dailyGems },
        createdAt: now,
        claimed: false,
      });
    }

    // Expire limited offer if past deadline
    let limitedOffer = s.limitedOffer;
    if (limitedOffer && (limitedOffer.purchased || limitedOffer.expiresAt <= now)) {
      limitedOffer = null;
    }

    set({
      currencies: { ...s.currencies, stamina: regen.stamina },
      lastStaminaRegenAt: regen.nextLastRegenAt,
      quests,
      lastDailyQuestResetKey,
      monthlyCard: cardEval.nextCardState,
      mails,
      limitedOffer,
    });
  },

  claimIdleIncome: () => {
    const s = get();
    const now = Date.now();
    const vip = getVipConfigForTotalVnd(s.totalTopUpVnd);
    const income = calculateIdleIncome({
      lastClaimAt: s.lastIdleClaimAt,
      highestChapter: s.highestChapterCleared,
      vipIdleBonusPct: vip.idleBonusPct,
      now,
    });
    if (income.gold <= 0 && income.upgradeStones <= 0 && income.equipKeys <= 0) {
      s.pushToast('Treo máy chưa đủ 1 phút, hãy quay lại sau nhé!', 'info');
      return;
    }
    const rewards: RewardBundle = {
      gold: income.gold,
      upgradeStones: income.upgradeStones,
      equipKeys: income.equipKeys,
    };
    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      lastIdleClaimAt: now,
    }));
    s.pushToast(`Nhận quà treo máy: ${formatRewardSummary(rewards)}`, 'gold');
  },

  redeemGiftcode: (rawCode) => {
    const code = rawCode.trim().toUpperCase();
    const s = get();
    const entry = GIFTCODES[code];
    if (!entry) {
      return { ok: false, message: 'Mã Giftcode không tồn tại. Thử: CAPY999, TANTHU, GACHA2026' };
    }
    if (s.redeemedGiftcodes.includes(code)) {
      return { ok: false, message: 'Bạn đã sử dụng mã Giftcode này rồi!' };
    }
    set((cur) => ({
      ...applyRewardsToState(cur, entry.rewards),
      redeemedGiftcodes: [...cur.redeemedGiftcodes, code],
    }));
    s.pushToast(`Nhập code ${code} thành công: ${formatRewardSummary(entry.rewards)}`, 'gold');
    return { ok: true, message: `Nhận thành công: ${formatRewardSummary(entry.rewards)}` };
  },

  claimLoginReward: () => {
    const s = get();
    const today = getDayKey();
    if (s.loginDaysClaimed >= 7) {
      s.pushToast('Bạn đã nhận đủ 7 ngày quà đăng nhập!', 'info');
      return;
    }
    if (s.lastLoginClaimDayKey === today) {
      s.pushToast('Bạn đã nhận quà đăng nhập hôm nay rồi!', 'info');
      return;
    }
    const nextIdx = s.loginDaysClaimed;
    const rewardEntry = LOGIN_7DAY_REWARDS[nextIdx];
    set((cur) => ({
      ...applyRewardsToState(cur, rewardEntry.rewards),
      loginDaysClaimed: cur.loginDaysClaimed + 1,
      lastLoginClaimDayKey: today,
    }));
    s.pushToast(`Quà Ngày ${rewardEntry.day}: ${formatRewardSummary(rewardEntry.rewards)}`, 'gold');
  },

  claimMail: (mailId) => {
    const s = get();
    const mail = s.mails.find((m) => m.id === mailId && !m.claimed);
    if (!mail) return;
    set((cur) => ({
      ...applyRewardsToState(cur, mail.rewards),
      mails: cur.mails.map((m) => (m.id === mailId ? { ...m, claimed: true } : m)),
    }));
    s.pushToast(`Đã nhận thư: ${formatRewardSummary(mail.rewards)}`, 'gold');
  },

  claimAllMails: () => {
    const s = get();
    const unclaimed = s.mails.filter((m) => !m.claimed);
    if (unclaimed.length === 0) return;
    let nextState: PersistentPlayerData = extractPersistent(s);
    for (const mail of unclaimed) {
      nextState = { ...nextState, ...applyRewardsToState(nextState, mail.rewards) };
    }
    set({
      ...nextState,
      mails: s.mails.map((m) => ({ ...m, claimed: true })),
    });
    s.pushToast(`Đã nhận tất cả ${unclaimed.length} thư quà!`, 'gold');
  },

  claimQuest: (questId) => {
    const s = get();
    const quest = s.quests.find((q) => q.id === questId);
    if (!quest || quest.claimed || quest.progress < quest.target) return;
    set((cur) => ({
      ...applyRewardsToState(cur, quest.rewards),
      quests: cur.quests.map((q) => (q.id === questId ? { ...q, claimed: true } : q)),
      battlePass: { ...cur.battlePass, xp: cur.battlePass.xp + 120 },
    }));
    s.pushToast(`Hoàn thành nhiệm vụ: ${formatRewardSummary(quest.rewards)}`, 'gold');
  },

  equipItem: (itemId) => {
    const s = get();
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const tpl = EQUIPMENT_MAP[item.templateId];
    if (!tpl) return;
    set((cur) => ({
      equippedIds: { ...cur.equippedIds, [tpl.slot]: item.id },
    }));
    s.pushToast(`Đã trang bị ${tpl.name}!`, 'success');
  },

  unequipSlot: (slot) => {
    set((cur) => {
      const next = { ...cur.equippedIds };
      delete next[slot];
      return { equippedIds: next };
    });
  },

  upgradeEquipment: (itemId) => {
    const s = get();
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const cost = getEquipmentUpgradeCost(item.level);
    if (s.currencies.gold < cost.gold || s.currencies.upgradeStones < cost.stones) {
      s.pushToast(`Cần ${cost.gold} Vàng và ${cost.stones} Đá nâng cấp!`, 'error');
      return;
    }
    set((cur) => ({
      currencies: {
        ...cur.currencies,
        gold: cur.currencies.gold - cost.gold,
        upgradeStones: cur.currencies.upgradeStones - cost.stones,
      },
      inventory: cur.inventory.map((i) =>
        i.id === itemId ? { ...i, level: i.level + 1 } : i
      ),
      quests: bumpQuest(cur.quests, 'dq_upgrade_2', 1),
      battlePass: { ...cur.battlePass, xp: cur.battlePass.xp + 25 },
    }));
    s.pushToast(`Nâng cấp lên Lv.${item.level + 1} thành công!`, 'success');
  },

  dismantleEquipment: (itemId) => {
    const s = get();
    const isEquipped = Object.values(s.equippedIds).includes(itemId);
    if (isEquipped) {
      s.pushToast('Hãy tháo trang bị trước khi phân giải!', 'error');
      return;
    }
    const item = s.inventory.find((i) => i.id === itemId);
    if (!item) return;
    const val = getEquipmentDismantleValue(item);
    set((cur) => ({
      inventory: cur.inventory.filter((i) => i.id !== itemId),
      currencies: {
        ...cur.currencies,
        gold: cur.currencies.gold + val.gold,
        upgradeStones: cur.currencies.upgradeStones + val.stones,
      },
    }));
    s.pushToast(`Phân giải nhận +${val.gold} Vàng & +${val.stones} Đá NC`, 'info');
  },

  mergeEquipmentGroup: (itemIds) => {
    const s = get();
    const items = itemIds
      .map((id) => s.inventory.find((i) => i.id === id))
      .filter((i): i is EquipmentItem => Boolean(i));
    if (items.length !== 3) return;
    const { mergedItem, refundGold, refundStones } = mergeThreeEquipment([
      items[0],
      items[1],
      items[2],
    ]);
    const tpl = EQUIPMENT_MAP[mergedItem.templateId];
    const wasEquippedSlot = tpl && itemIds.includes(s.equippedIds[tpl.slot] ?? '') ? tpl.slot : null;

    set((cur) => ({
      inventory: [...cur.inventory.filter((i) => !itemIds.includes(i.id)), mergedItem],
      equippedIds: wasEquippedSlot
        ? { ...cur.equippedIds, [wasEquippedSlot]: mergedItem.id }
        : cur.equippedIds,
      currencies: {
        ...cur.currencies,
        gold: cur.currencies.gold + refundGold,
        upgradeStones: cur.currencies.upgradeStones + refundStones,
      },
    }));
    s.pushToast(`Ghép thành công ${tpl?.name ?? 'Trang bị'} phẩm chất mới!`, 'gold');
  },

  equipCompanion: (templateId) => {
    const s = get();
    const comp = s.companions[templateId];
    if (!comp) return;
    if (comp.category === 'pet') {
      set({ equippedPetId: templateId });
    } else if (comp.category === 'mount') {
      set({ equippedMountId: templateId });
    } else if (comp.category === 'artifact') {
      set({ equippedArtifactId: templateId });
    } else if (comp.category === 'hero') {
      if (s.equippedHeroIds.includes(templateId)) return;
      const next = [...s.equippedHeroIds, templateId].slice(-2);
      set({ equippedHeroIds: next });
    }
    const tpl = COMPANION_MAP[templateId];
    s.pushToast(`Đã xuất chiến ${tpl?.name ?? templateId}!`, 'success');
  },

  unequipCompanion: (templateId) => {
    const s = get();
    if (s.equippedPetId === templateId) set({ equippedPetId: null });
    if (s.equippedMountId === templateId) set({ equippedMountId: null });
    if (s.equippedArtifactId === templateId) set({ equippedArtifactId: null });
    if (s.equippedHeroIds.includes(templateId)) {
      set({ equippedHeroIds: s.equippedHeroIds.filter((id) => id !== templateId) });
    }
  },

  upgradeCompanion: (templateId) => {
    const s = get();
    const comp = s.companions[templateId];
    if (!comp) return;
    const cost = getCompanionUpgradeCost(comp.level);
    if (s.currencies.gold < cost.gold || s.currencies.upgradeStones < cost.stones) {
      s.pushToast(`Cần ${cost.gold} Vàng và ${cost.stones} Đá nâng cấp!`, 'error');
      return;
    }
    set((cur) => ({
      currencies: {
        ...cur.currencies,
        gold: cur.currencies.gold - cost.gold,
        upgradeStones: cur.currencies.upgradeStones - cost.stones,
      },
      companions: {
        ...cur.companions,
        [templateId]: { ...comp, level: comp.level + 1 },
      },
      quests: bumpQuest(cur.quests, 'dq_upgrade_2', 1),
    }));
    s.pushToast(`Tăng cấp đồng hành lên Lv.${comp.level + 1}!`, 'success');
  },

  starUpCompanion: (templateId) => {
    const s = get();
    const comp = s.companions[templateId];
    if (!comp || !canStarUpCompanion(comp)) {
      s.pushToast('Chưa đủ mảnh trùng để nâng sao!', 'error');
      return;
    }
    const needed = getCompanionStarUpShards(comp.stars);
    set((cur) => ({
      companions: {
        ...cur.companions,
        [templateId]: {
          ...comp,
          stars: comp.stars + 1,
          shards: comp.shards - needed,
        },
      },
    }));
    s.pushToast(`Đột phá lên ${comp.stars + 1}★ thành công!`, 'gold');
  },

  pullGacha: (banner, count, useGems) => {
    const s = get();
    const cfg = BANNER_CONFIGS[banner];
    const vip = getVipConfigForTotalVnd(s.totalTopUpVnd);
    const currencies = { ...s.currencies };

    if (useGems) {
      const baseCost = count === 10 ? cfg.gemCostTen : cfg.gemCostSingle;
      const finalCost = getDiscountedGemCost(baseCost, vip.gachaDiscountPct);
      if (currencies.gems < finalCost) {
        return { ok: false, error: `Không đủ Kim Cương (cần ${finalCost} 💎).` };
      }
      currencies.gems -= finalCost;
    } else {
      if (currencies[cfg.currencyKey] < count) {
        return {
          ok: false,
          error: `Không đủ ${cfg.currencyLabel} (cần ${count}).`,
        };
      }
      currencies[cfg.currencyKey] -= count;
    }

    const ownedIds = new Set(Object.keys(s.companions));
    const { results, nextPity } = performGachaPulls({
      banner,
      count,
      pity: s.pity[banner],
      ownedCompanionIds: ownedIds,
      generous: s.dev.generousGacha,
    });

    const inventory = [...s.inventory];
    const companions = { ...s.companions };

    for (const r of results) {
      if (r.itemType === 'equipment') {
        inventory.push({
          id: generateId('eq'),
          templateId: r.templateId,
          rarity: r.rarity,
          level: 1,
          obtainedAt: r.timestamp,
        });
      } else {
        const existing = companions[r.templateId];
        if (existing) {
          const betterRarity =
            RARITY_ORDER.indexOf(r.rarity) > RARITY_ORDER.indexOf(existing.rarity)
              ? r.rarity
              : existing.rarity;
          companions[r.templateId] = {
            ...existing,
            rarity: betterRarity,
            shards: existing.shards + (r.shardsGained ?? 10),
          };
        } else {
          companions[r.templateId] = {
            templateId: r.templateId,
            category: r.itemType,
            rarity: r.rarity,
            level: 1,
            stars: 1,
            shards: 0,
          };
        }
      }
    }

    const totalAllPulls =
      Object.values({ ...s.pity, [banner]: nextPity }).reduce(
        (sum, p) => sum + p.totalPulls,
        0
      );

    let quests = bumpQuest(s.quests, 'dq_gacha_3', count);
    quests = bumpQuest(quests, 'ach_gacha_30', 0, totalAllPulls);

    set({
      currencies,
      inventory,
      companions,
      pity: { ...s.pity, [banner]: nextPity },
      gachaHistory: [...results.slice().reverse(), ...s.gachaHistory].slice(0, 120),
      quests,
      battlePass: { ...s.battlePass, xp: s.battlePass.xp + count * 15 },
    });

    return { ok: true, results };
  },

  setSelectedChapter: (chapterId) => set({ selectedChapterId: chapterId }),

  startAdventure: (chapterIdParam) => {
    const s = get();
    s.syncRealTime();
    const fresh = get();
    const chapterId = chapterIdParam ?? fresh.selectedChapterId;
    const chapter = getChapter(chapterId);

    if (chapterId > fresh.highestChapterCleared + 1) {
      return { ok: false, error: `Cần vượt Chương ${chapterId - 1} trước!` };
    }

    if (fresh.currencies.stamina < chapter.staminaCost) {
      // Trigger low stamina limited pop-up offer!
      const offer = createLimitedOffer('low_stamina', fresh.currencies.stamina);
      set({
        limitedOffer: fresh.limitedOffer ?? offer,
        pendingLimitedPopup: true,
      });
      return {
        ok: false,
        error: `Không đủ Thể lực (cần ${chapter.staminaCost} ⚡).`,
      };
    }

    const stats = fresh.getStats(false);
    const run = createAdventureRun(chapterId, stats);

    set({
      selectedChapterId: chapterId,
      currencies: {
        ...fresh.currencies,
        stamina: fresh.currencies.stamina - chapter.staminaCost,
      },
      activeRun: run,
      activeTab: 'adventure',
      quests: bumpQuest(fresh.quests, 'dq_adv_1', 1),
      battlePass: { ...fresh.battlePass, xp: fresh.battlePass.xp + 40 },
    });

    return { ok: true };
  },

  advanceAdventureDay: () => {
    const s = get();
    if (!s.activeRun || s.activeRun.status !== 'exploring') return;
    const { nextDay, event } = generateNextDayEvent(s.activeRun);

    if (event.monster) {
      const stats = s.getStats(true);
      const equippedPet = s.equippedPetId ? s.companions[s.equippedPetId] : undefined;
      const equippedHeroes = s.equippedHeroIds
        .map((id) => s.companions[id])
        .filter((c): c is OwnedCompanion => Boolean(c));
      const equippedMount = s.equippedMountId ? s.companions[s.equippedMountId] : undefined;
      const equippedArtifact = s.equippedArtifactId
        ? s.companions[s.equippedArtifactId]
        : undefined;

      const battle = simulateBattle({
        playerStats: stats,
        playerCurrentHp: s.activeRun.hp,
        playerName: s.playerName,
        enemy: event.monster,
        equippedPet,
        equippedHeroes,
        equippedMount,
        equippedArtifact,
        runSkills: s.activeRun.skills,
        canRevive: !s.activeRun.reviveUsed,
        context: 'adventure',
      });

      const usedReviveNow = battle.steps.some((st) => st.actionType === 'revive');

      set({
        activeRun: {
          ...s.activeRun,
          day: nextDay,
          pendingEvent: event,
          activeBattle: battle,
          reviveUsed: s.activeRun.reviveUsed || usedReviveNow,
          status: 'in_battle',
          logs: [
            {
              day: nextDay,
              icon: event.icon,
              text: event.title,
              tone: event.type === 'boss' ? 'boss' : 'normal',
            },
            ...s.activeRun.logs,
          ],
        },
      });
    } else {
      set({
        activeRun: {
          ...s.activeRun,
          day: nextDay,
          pendingEvent: event,
          status: 'event_choice',
        },
      });
    }
  },

  chooseAdventureOption: (choiceId) => {
    const s = get();
    if (!s.activeRun || s.activeRun.status !== 'event_choice') return;
    const { updatedRun, goldSpent } = resolveNonBattleChoice(s.activeRun, choiceId);
    if (goldSpent > 0) {
      if (s.currencies.gold + s.activeRun.runGold < goldSpent) {
        s.pushToast(`Không đủ ${goldSpent} Vàng để mua!`, 'error');
        return;
      }
      const fromPlayer = Math.max(0, goldSpent - updatedRun.runGold);
      updatedRun.runGold = Math.max(0, updatedRun.runGold - goldSpent);
      set({
        currencies: { ...s.currencies, gold: Math.max(0, s.currencies.gold - fromPlayer) },
        activeRun: updatedRun,
      });
      return;
    }
    set({ activeRun: updatedRun });
  },

  chooseAdventureSkill: (skillId) => {
    const s = get();
    if (!s.activeRun || s.activeRun.status !== 'choosing_skill') return;
    const nextSkills = {
      ...s.activeRun.skills,
      [skillId]: (s.activeRun.skills[skillId] ?? 0) + 1,
    };
    const tempRun = { ...s.activeRun, skills: nextSkills };
    // compute new maxHp with skill
    const vipLevel = getVipConfigForTotalVnd(s.totalTopUpVnd).level;
    const newStats = calculatePlayerStats({
      playerLevel: s.playerLevel,
      equippedGear: getEquippedGearMap(s),
      equippedPet: s.equippedPetId ? s.companions[s.equippedPetId] : undefined,
      equippedHeroes: s.equippedHeroIds
        .map((id) => s.companions[id])
        .filter((c): c is OwnedCompanion => Boolean(c)),
      equippedMount: s.equippedMountId ? s.companions[s.equippedMountId] : undefined,
      equippedArtifact: s.equippedArtifactId ? s.companions[s.equippedArtifactId] : undefined,
      ownedRelics: s.ownedRelics,
      vipLevel,
      runSkills: tempRun.skills,
      runBonusAtkPct: tempRun.bonusAtkPct,
      runBonusDefPct: tempRun.bonusDefPct,
    });
    const updated = applyChosenSkill(s.activeRun, skillId, newStats.hp);
    set({ activeRun: updated });
  },

  finishAdventureBattle: () => {
    const s = get();
    const run = s.activeRun;
    const battle = run?.activeBattle;
    if (!run || !battle) return;
    const chapter = getChapter(run.chapterId);
    const eventType = run.pendingEvent?.type;

    if (!battle.victory) {
      // Defeat! Keep partial run loot
      const partialRewards: RewardBundle = {
        gold: run.runGold,
        gems: run.runGems,
        equipKeys: run.runKeys,
        upgradeStones: run.runStones,
      };
      set((cur) => ({
        ...applyRewardsToState(cur, partialRewards),
        activeRun: {
          ...run,
          hp: 0,
          activeBattle: null,
          pendingEvent: null,
          status: 'defeat',
          logs: [
            {
              day: run.day,
              icon: '💫',
              text: `Caby gục ngã ở Ngày ${run.day}. Mang về ${formatRewardSummary(partialRewards)}!`,
              tone: 'bad',
            },
            ...run.logs,
          ],
        },
      }));
      return;
    }

    // Victory!
    const isBoss = eventType === 'boss';
    const isElite = eventType === 'elite';
    const goldGain = Math.round((isBoss ? 250 : isElite ? 120 : 55) * chapter.monsterScale);
    const stoneGain = isBoss ? 10 : isElite ? 5 : 2;
    const xpGain = isBoss ? 120 : isElite ? 95 : 55;

    let nextXp = run.xp + xpGain;
    let nextLevel = run.level;
    let nextXpToNext = run.xpToNext;
    let leveledUp = false;

    while (nextXp >= nextXpToNext) {
      nextXp -= nextXpToNext;
      nextLevel += 1;
      nextXpToNext = Math.round(nextXpToNext * 1.3);
      leveledUp = true;
    }

    // Small post-battle heal (10% maxHp) so adventure feels fair and fun
    const postHeal = Math.round(run.maxHp * 0.1);
    const nextHp = Math.min(run.maxHp, battle.playerEndHp + postHeal);

    if (isBoss) {
      // Chapter Cleared!
      const isFirstClear = chapter.id > s.highestChapterCleared;
      const totalRewards: RewardBundle = {
        gold: run.runGold + goldGain + (isFirstClear ? chapter.clearReward.gold ?? 0 : Math.round((chapter.clearReward.gold ?? 0) * 0.4)),
        gems: run.runGems + (isFirstClear ? chapter.clearReward.gems ?? 0 : 60),
        equipKeys: run.runKeys + (isFirstClear ? chapter.clearReward.equipKeys ?? 0 : 1),
        petEggs: isFirstClear ? chapter.clearReward.petEggs : 1,
        heroTickets: isFirstClear ? chapter.clearReward.heroTickets : 0,
        eventCoins: isFirstClear ? chapter.clearReward.eventCoins : 0,
        upgradeStones: run.runStones + stoneGain + (isFirstClear ? chapter.clearReward.upgradeStones ?? 0 : 8),
        relicIds: isFirstClear ? chapter.clearReward.relicIds : undefined,
      };

      // Player account XP
      let pLevel = s.playerLevel;
      let pXp = s.playerXp + 100 * chapter.id;
      let playerLeveledUp = false;
      while (pXp >= pLevel * 150) {
        pXp -= pLevel * 150;
        pLevel += 1;
        playerLeveledUp = true;
      }

      const nextHighest = Math.max(s.highestChapterCleared, chapter.id);
      let quests = s.quests;
      if (nextHighest >= 1) {
        quests = bumpQuest(quests, 'ach_ch1', 0, 1);
      }

      // Pop up celebratory limited offer on first chapter clear or level up
      const offer = isFirstClear
        ? createLimitedOffer('chapter_clear', chapter.id)
        : playerLeveledUp
          ? createLimitedOffer('level_up', pLevel)
          : s.limitedOffer;

      set((cur) => ({
        ...applyRewardsToState(cur, totalRewards),
        highestChapterCleared: nextHighest,
        selectedChapterId: Math.min(CHAPTERS.length, nextHighest + 1),
        playerLevel: pLevel,
        playerXp: pXp,
        quests,
        limitedOffer: offer,
        pendingLimitedPopup: isFirstClear || playerLeveledUp,
        battlePass: { ...cur.battlePass, xp: cur.battlePass.xp + 140 },
        activeRun: {
          ...run,
          hp: nextHp,
          runGold: totalRewards.gold ?? 0,
          runGems: totalRewards.gems ?? 0,
          runKeys: totalRewards.equipKeys ?? 0,
          runStones: totalRewards.upgradeStones ?? 0,
          activeBattle: null,
          pendingEvent: null,
          status: 'victory',
          logs: [
            {
              day: run.day,
              icon: '🏆',
              text: `CHIẾN THẮNG! Đã chinh phục ${chapter.name}! Quà: ${formatRewardSummary(totalRewards)}`,
              tone: 'boss',
            },
            ...run.logs,
          ],
        },
      }));
      return;
    }

    // Normal or Elite victory -> check skill draft!
    const shouldDraft = leveledUp || isElite;
    const choices = shouldDraft
      ? rollSkillChoices(run.skills, isElite ? 'epic' : undefined)
      : [];

    set({
      activeRun: {
        ...run,
        hp: nextHp,
        level: nextLevel,
        xp: nextXp,
        xpToNext: nextXpToNext,
        runGold: run.runGold + goldGain,
        runStones: run.runStones + stoneGain,
        activeBattle: null,
        pendingEvent: null,
        skillChoices: choices,
        status: shouldDraft ? 'choosing_skill' : 'exploring',
        logs: [
          {
            day: run.day,
            icon: '⚔️',
            text: `Hạ gục ${battle.enemyStart.name}! +${goldGain} Vàng, +${stoneGain} Đá NC${
              shouldDraft ? ' · Mở chọn kỹ năng mới!' : ''
            }`,
            tone: 'good',
          },
          ...run.logs,
        ],
      },
    });
  },

  endAdventureRun: () => set({ activeRun: null, activeTab: 'home' }),

  fightTowerFloor: () => {
    const s = get();
    const floor = s.towerFloor;
    const enemy = createTowerGuardian(floor);
    const stats = s.getStats(false);
    const battle = simulateBattle({
      playerStats: stats,
      playerName: s.playerName,
      enemy,
      equippedPet: s.equippedPetId ? s.companions[s.equippedPetId] : undefined,
      equippedHeroes: s.equippedHeroIds
        .map((id) => s.companions[id])
        .filter((c): c is OwnedCompanion => Boolean(c)),
      equippedMount: s.equippedMountId ? s.companions[s.equippedMountId] : undefined,
      equippedArtifact: s.equippedArtifactId ? s.companions[s.equippedArtifactId] : undefined,
      context: 'tower',
    });

    let rewardText = 'Thất bại — Hãy nâng cấp trang bị và thử lại!';
    if (battle.victory) {
      const isBoss = floor % 5 === 0;
      const rewards: RewardBundle = {
        gold: 350 + floor * 120,
        gems: isBoss ? 180 + floor * 15 : 40 + floor * 6,
        upgradeStones: 8 + floor * 2,
        equipKeys: isBoss ? 2 : 0,
        eventCoins: isBoss ? 1 : 0,
      };
      rewardText = formatRewardSummary(rewards);
      let quests = bumpQuest(s.quests, 'dq_mode_1', 1);
      quests = bumpQuest(quests, 'ach_tower_10', 0, floor + 1);
      set((cur) => ({
        ...applyRewardsToState(cur, rewards),
        towerFloor: floor + 1,
        quests,
        battlePass: { ...cur.battlePass, xp: cur.battlePass.xp + 60 },
        modeBattle: {
          result: battle,
          title: `Tháp Thử Thách — Tầng ${floor}`,
          rewardText,
        },
      }));
    } else {
      set({
        quests: bumpQuest(s.quests, 'dq_mode_1', 1),
        modeBattle: {
          result: battle,
          title: `Tháp Thử Thách — Tầng ${floor}`,
          rewardText,
        },
      });
    }
  },

  fightWeeklyBoss: () => {
    const s = get();
    const today = getDayKey();
    const used = s.weeklyBossAttemptsDayKey === today ? s.weeklyBossAttemptsUsed : 0;
    const vip = getVipConfigForTotalVnd(s.totalTopUpVnd);
    const maxAttempts = 2 + Math.floor(vip.extraDailySweeps / 2);
    if (used >= maxAttempts) {
      s.pushToast(`Hết lượt đánh Boss hôm nay (${used}/${maxAttempts}).`, 'error');
      return;
    }

    const power = s.getCombatPower();
    const boss = createWeeklyBoss(power);
    const battle = simulateBattle({
      playerStats: s.getStats(false),
      playerName: s.playerName,
      enemy: boss,
      equippedPet: s.equippedPetId ? s.companions[s.equippedPetId] : undefined,
      equippedHeroes: s.equippedHeroIds
        .map((id) => s.companions[id])
        .filter((c): c is OwnedCompanion => Boolean(c)),
      equippedMount: s.equippedMountId ? s.companions[s.equippedMountId] : undefined,
      equippedArtifact: s.equippedArtifactId ? s.companions[s.equippedArtifactId] : undefined,
      context: 'boss',
    });

    const dmg = battle.totalDamageDealt;
    const rewards: RewardBundle = {
      gold: Math.round(600 + dmg * 0.25),
      gems: Math.min(400, Math.round(60 + dmg / 60)),
      eventCoins: battle.victory ? 3 : 1,
      upgradeStones: Math.min(80, Math.round(10 + dmg / 180)),
    };

    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      weeklyBossBestDamage: Math.max(cur.weeklyBossBestDamage, dmg),
      weeklyBossAttemptsDayKey: today,
      weeklyBossAttemptsUsed: used + 1,
      modeBattle: {
        result: battle,
        title: `Boss Tuần — Tổng sát thương: ${dmg.toLocaleString('vi-VN')}`,
        rewardText: formatRewardSummary(rewards),
      },
    }));
  },

  fightArenaRival: () => {
    const s = get();
    const targetRank = Math.max(1, s.arenaRank - Math.floor(2 + Math.random() * 5));
    const rival = createAiArenaRival(targetRank, s.getCombatPower());
    const battle = simulateBattle({
      playerStats: s.getStats(false),
      playerName: s.playerName,
      enemy: rival,
      equippedPet: s.equippedPetId ? s.companions[s.equippedPetId] : undefined,
      equippedHeroes: s.equippedHeroIds
        .map((id) => s.companions[id])
        .filter((c): c is OwnedCompanion => Boolean(c)),
      equippedMount: s.equippedMountId ? s.companions[s.equippedMountId] : undefined,
      equippedArtifact: s.equippedArtifactId ? s.companions[s.equippedArtifactId] : undefined,
      context: 'arena',
    });

    const rewards: RewardBundle = battle.victory
      ? { gold: 900, gems: 100, heroTickets: 1 }
      : { gold: 250, gems: 20 };

    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      arenaRank: battle.victory ? Math.min(cur.arenaRank, targetRank) : cur.arenaRank,
      quests: bumpQuest(cur.quests, 'dq_mode_1', 1),
      modeBattle: {
        result: battle,
        title: `Đấu Trường — Hạng #${targetRank}`,
        rewardText: `${battle.victory ? `Thăng hạng #${targetRank}! ` : ''}${formatRewardSummary(rewards)}`,
      },
    }));
  },

  clearDungeon: () => {
    const s = get();
    const today = getDayKey();
    const used = s.dungeonClearsTodayKey === today ? s.dungeonClearsToday : 0;
    const vip = getVipConfigForTotalVnd(s.totalTopUpVnd);
    const maxClears = 2 + vip.extraDailySweeps;
    if (used >= maxClears) {
      s.pushToast(`Hết lượt Ngục Tối hôm nay (${used}/${maxClears})!`, 'error');
      return;
    }
    const scale = 1 + s.highestChapterCleared * 0.6;
    const rewards: RewardBundle = {
      gold: Math.round(1400 * scale),
      upgradeStones: Math.round(22 * scale),
      equipKeys: 2,
      gems: 80,
    };
    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      dungeonClearsTodayKey: today,
      dungeonClearsToday: used + 1,
    }));
    s.pushToast(`Quét Ngục Tối thành công: ${formatRewardSummary(rewards)}`, 'gold');
  },

  digTreasure: () => {
    const s = get();
    const today = getDayKey();
    const used = s.treasureDigsTodayKey === today ? s.treasureDigsToday : 0;
    const maxDigs = 5;
    if (used >= maxDigs) {
      s.pushToast('Hết lượt Đào Kho Báu hôm nay (5/5)!', 'info');
      return;
    }
    const r = Math.random();
    let rewards: RewardBundle;
    let label = '';
    if (r < 0.2) {
      rewards = { gems: 220, eventCoins: 2, gold: 1500 };
      label = 'Tượng Vàng Capybara!';
    } else if (r < 0.55) {
      rewards = { gems: 90, petEggs: 2, upgradeStones: 15 };
      label = 'Mạch Đá Quý!';
    } else {
      rewards = { gold: 1200, equipKeys: 1, upgradeStones: 10 };
      label = 'Rương Cổ Chôn Sâu!';
    }
    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      treasureDigsTodayKey: today,
      treasureDigsToday: used + 1,
    }));
    s.pushToast(`⛏️ Đào trúng ${label} (${formatRewardSummary(rewards)})`, 'gold');
  },

  completeSimulatedTopUp: (pack, method) => {
    const s = get();
    const now = Date.now();
    const check = canPurchasePack({
      pack,
      purchasedOnceIds: s.purchasedOnceIds,
      dailyPurchases: s.dailyPurchases,
      weeklyPurchases: s.weeklyPurchases,
      now,
    });
    if (!check.allowed) {
      return { ok: false, error: check.reason };
    }

    const { rewards, isFirstTimeDouble } = resolvePackRewards(pack, s.usedFirstDoubleIds);
    const tx = createTransactionRecord({
      packId: pack.id,
      packName: pack.name,
      displayPriceVnd: pack.displayPriceVnd,
      paymentMethod: method,
      wasFirstTimeDouble: isFirstTimeDouble,
      rewards,
      now,
    });

    const nextUsedDouble = isFirstTimeDouble
      ? [...s.usedFirstDoubleIds, pack.id]
      : s.usedFirstDoubleIds;
    const nextPurchasedOnce =
      pack.limitType === 'once'
        ? [...s.purchasedOnceIds, pack.id]
        : s.purchasedOnceIds;
    const nextDaily =
      pack.limitType === 'daily'
        ? { ...s.dailyPurchases, [pack.id]: getDayKey(now) }
        : s.dailyPurchases;
    const nextWeekly =
      pack.limitType === 'weekly'
        ? { ...s.weeklyPurchases, [pack.id]: getWeekKey(now) }
        : s.weeklyPurchases;

    // Special pass activation
    let monthlyCard = { ...s.monthlyCard };
    let growthFund = { ...s.growthFund };
    let battlePass = { ...s.battlePass };
    let limitedOffer = s.limitedOffer;
    const mails = [...s.mails];

    if (pack.id === 'pass_monthly') {
      monthlyCard = {
        ...monthlyCard,
        active: true,
        daysRemaining: monthlyCard.daysRemaining + 30,
      };
      // Dispatch first day mail immediately if not yet claimed today
      const dispatch = evaluateMonthlyCardDailyDispatch(monthlyCard, now);
      if (dispatch.shouldSendMail) {
        monthlyCard = dispatch.nextCardState;
        mails.unshift({
          id: generateId('mail_card'),
          title: 'Quà Thẻ Tháng Capy (Ngày 1)',
          body: `Thẻ Tháng đã kích hoạt! Nhận ngay ${dispatch.dailyGems} 💎 hôm nay (còn ${monthlyCard.daysRemaining} ngày).`,
          rewards: { gems: dispatch.dailyGems },
          createdAt: now,
          claimed: false,
        });
      }
    } else if (pack.id === 'pass_permanent') {
      monthlyCard = { ...monthlyCard, isPermanent: true };
      const dispatch = evaluateMonthlyCardDailyDispatch(monthlyCard, now);
      if (dispatch.shouldSendMail) {
        monthlyCard = dispatch.nextCardState;
        mails.unshift({
          id: generateId('mail_perm'),
          title: 'Quà Thẻ Vĩnh Viễn Hoàng Kim',
          body: `Chúc mừng sở hữu Thẻ Vĩnh Viễn! Nhận ${dispatch.dailyGems} 💎 hằng ngày mãi mãi.`,
          rewards: { gems: dispatch.dailyGems },
          createdAt: now,
          claimed: false,
        });
      }
    } else if (pack.id === 'pass_growth_fund') {
      growthFund = { ...growthFund, purchased: true };
    } else if (pack.id === 'pass_battle_pass') {
      battlePass = { ...battlePass, premiumUnlocked: true };
    } else if (limitedOffer && pack.id === limitedOffer.packId) {
      limitedOffer = { ...limitedOffer, purchased: true };
    }

    const prevVip = getVipConfigForTotalVnd(s.totalTopUpVnd).level;
    const nextTotalVnd = s.totalTopUpVnd + pack.displayPriceVnd;
    const nextVip = getVipConfigForTotalVnd(nextTotalVnd).level;

    set((cur) => ({
      ...applyRewardsToState(cur, rewards),
      totalTopUpVnd: nextTotalVnd,
      usedFirstDoubleIds: nextUsedDouble,
      purchasedOnceIds: nextPurchasedOnce,
      dailyPurchases: nextDaily,
      weeklyPurchases: nextWeekly,
      firstTopUpUnlocked: true,
      monthlyCard,
      growthFund,
      battlePass,
      limitedOffer,
      pendingLimitedPopup: false,
      mails,
      transactions: [tx, ...cur.transactions].slice(0, 100),
      gemFlyTrigger: cur.gemFlyTrigger + 1,
    }));

    if (nextVip > prevVip) {
      s.pushToast(`👑 Chúc mừng thăng cấp VIP ${nextVip}!`, 'gold');
    }

    return { ok: true, tx, rewards };
  },

  claimFirstTopUpGift: () => {
    const s = get();
    if (!s.firstTopUpUnlocked || s.firstTopUpClaimed) return;
    set((cur) => ({
      ...applyRewardsToState(cur, FIRST_TOPUP_REWARD),
      firstTopUpClaimed: true,
    }));
    s.pushToast(`Nhận Quà Nạp Đầu: ${formatRewardSummary(FIRST_TOPUP_REWARD)}!`, 'gold');
  },

  claimVipChest: (vipLevel) => {
    const s = get();
    const currentVip = getVipConfigForTotalVnd(s.totalTopUpVnd).level;
    if (vipLevel <= 0 || vipLevel > currentVip) return;
    if (s.claimedVipChests.includes(vipLevel)) return;
    const cfg = VIP_CONFIGS[vipLevel];
    if (!cfg) return;
    set((cur) => ({
      ...applyRewardsToState(cur, cfg.chestRewards),
      claimedVipChests: [...cur.claimedVipChests, vipLevel],
    }));
    s.pushToast(`Mở Rương VIP ${vipLevel}: ${formatRewardSummary(cfg.chestRewards)}!`, 'gold');
  },

  claimCumulativeMilestone: (milestoneId) => {
    const s = get();
    if (s.claimedCumulativeIds.includes(milestoneId)) return;
    const ms = CUMULATIVE_RECHARGE_MILESTONES.find((m) => m.id === milestoneId);
    if (!ms || s.totalTopUpVnd < ms.requiredVnd) return;
    set((cur) => ({
      ...applyRewardsToState(cur, ms.rewards),
      claimedCumulativeIds: [...cur.claimedCumulativeIds, milestoneId],
    }));
    s.pushToast(`Nhận mốc tích nạp: ${formatRewardSummary(ms.rewards)}!`, 'gold');
  },

  claimGrowthFundChapter: (chapter) => {
    const s = get();
    if (!s.growthFund.purchased) return;
    if (s.highestChapterCleared < chapter) return;
    if (s.growthFund.claimedChapters.includes(chapter)) return;
    const ms = GROWTH_FUND_MILESTONES.find((m) => m.chapter === chapter);
    if (!ms) return;
    set((cur) => ({
      ...applyRewardsToState(cur, { gems: ms.gems }),
      growthFund: {
        ...cur.growthFund,
        claimedChapters: [...cur.growthFund.claimedChapters, chapter],
      },
    }));
    s.pushToast(`Nhận Quỹ Trưởng Thành Chương ${chapter}: +${ms.gems} 💎!`, 'gold');
  },

  claimBattlePassTier: (level, track) => {
    const s = get();
    const tier = BATTLE_PASS_TIERS.find((t) => t.level === level);
    if (!tier || s.battlePass.xp < tier.requiredXp) return;
    if (track === 'free') {
      if (s.battlePass.claimedFreeLevels.includes(level)) return;
      set((cur) => ({
        ...applyRewardsToState(cur, tier.freeReward),
        battlePass: {
          ...cur.battlePass,
          claimedFreeLevels: [...cur.battlePass.claimedFreeLevels, level],
        },
      }));
      s.pushToast(`Nhận quà Battle Pass Cấp ${level}: ${formatRewardSummary(tier.freeReward)}`, 'gold');
    } else {
      if (!s.battlePass.premiumUnlocked || s.battlePass.claimedPremiumLevels.includes(level)) return;
      set((cur) => ({
        ...applyRewardsToState(cur, tier.premiumReward),
        battlePass: {
          ...cur.battlePass,
          claimedPremiumLevels: [...cur.battlePass.claimedPremiumLevels, level],
        },
      }));
      s.pushToast(`Nhận quà Battle Pass Cao Cấp Lv.${level}: ${formatRewardSummary(tier.premiumReward)}`, 'gold');
    }
  },

  updateDevSettings: (patch) =>
    set((cur) => ({ dev: { ...cur.dev, ...patch } })),

  devAddResources: () => {
    set((cur) => ({
      currencies: {
        gold: cur.currencies.gold + 50_000,
        gems: cur.currencies.gems + 10_000,
        equipKeys: cur.currencies.equipKeys + 30,
        petEggs: cur.currencies.petEggs + 30,
        heroTickets: cur.currencies.heroTickets + 30,
        eventCoins: cur.currencies.eventCoins + 30,
        upgradeStones: cur.currencies.upgradeStones + 500,
        stamina: cur.currencies.stamina + 50,
      },
      gemFlyTrigger: cur.gemFlyTrigger + 1,
    }));
    get().pushToast('🛠️ Dev: Đã cộng tài nguyên khủng!', 'gold');
  },

  devResetTopUpAndVip: () => {
    set({
      totalTopUpVnd: 0,
      usedFirstDoubleIds: [],
      purchasedOnceIds: [],
      dailyPurchases: {},
      weeklyPurchases: {},
      firstTopUpUnlocked: false,
      firstTopUpClaimed: false,
      claimedVipChests: [],
      claimedCumulativeIds: [],
      monthlyCard: {
        active: false,
        daysRemaining: 0,
        lastClaimDayKey: null,
        isPermanent: false,
      },
      growthFund: { purchased: false, claimedChapters: [] },
      battlePass: {
        premiumUnlocked: false,
        xp: get().battlePass.xp,
        claimedFreeLevels: get().battlePass.claimedFreeLevels,
        claimedPremiumLevels: [],
      },
      transactions: [],
    });
    get().pushToast('🛠️ Dev: Đã đặt lại toàn bộ tổng nạp, VIP & x2 lần đầu!', 'info');
  },

  devTriggerLimitedOffer: () => {
    const offer = createLimitedOffer('chapter_clear', Math.max(1, get().highestChapterCleared + 1));
    set({ limitedOffer: offer, pendingLimitedPopup: true });
  },

  exportSaveJson: () => serializeSave(extractPersistent(get())),

  importSaveJson: (json) => {
    const res = deserializeSave<PersistentPlayerData>(json);
    if (!res.ok) return { ok: false, message: res.error };
    const merged: PersistentPlayerData = {
      ...createInitialPlayerData(),
      ...res.data,
    };
    set({ ...merged, activeRun: null, modeBattle: null });
    saveToLocalStorage(merged);
    return { ok: true, message: 'Nhập file save thành công!' };
  },

  resetAllProgress: () => {
    clearLocalStorageSave();
    const fresh = createInitialPlayerData();
    set({ ...fresh, activeRun: null, modeBattle: null, activeTab: 'home' });
    get().pushToast('Đã tạo lại hành trình mới!', 'info');
  },
}));

// Auto-save to localStorage on persistent changes (throttled cleanly)
let saveTimer: ReturnType<typeof setTimeout> | null = null;
usePlayerStore.subscribe((state) => {
  if (typeof window === 'undefined') return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveToLocalStorage(extractPersistent(state));
  }, 250);
});
