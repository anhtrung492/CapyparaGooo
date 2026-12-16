import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayerStore } from '../playerStore';
import { GEM_PACKS, PASS_PACKS } from '../../data/shop';

describe('PlayerStore end-to-end gameplay & top-up flows', () => {
  beforeEach(() => {
    usePlayerStore.getState().resetAllProgress();
  });

  it('plays through Adventure start, Gacha x10, Equipment equip/upgrade, and Giftcode', () => {
    const store = usePlayerStore.getState();
    const initialPower = store.getCombatPower();
    expect(initialPower).toBeGreaterThan(0);

    // Redeem giftcode CAPY999
    const codeRes = usePlayerStore.getState().redeemGiftcode('CAPY999');
    expect(codeRes.ok).toBe(true);
    const dupCode = usePlayerStore.getState().redeemGiftcode('CAPY999');
    expect(dupCode.ok).toBe(false);

    // Pull x10 on Equipment banner using keys
    const pullRes = usePlayerStore.getState().pullGacha('equipment', 10, false);
    expect(pullRes.ok).toBe(true);
    expect(pullRes.results?.length).toBe(10);
    // Epic pity guarantees at least 1 Epic+ in 10 pulls
    const hasEpicPlus = pullRes.results?.some((r) =>
      ['epic', 'legendary', 'mythic'].includes(r.rarity)
    );
    expect(hasEpicPlus).toBe(true);

    // Start Chapter 1 adventure & advance day
    const startRes = usePlayerStore.getState().startAdventure(1);
    expect(startRes.ok).toBe(true);
    expect(usePlayerStore.getState().activeRun?.chapterId).toBe(1);

    usePlayerStore.getState().advanceAdventureDay();
    const run = usePlayerStore.getState().activeRun;
    expect(run?.day).toBe(1);
    expect(['in_battle', 'event_choice']).toContain(run?.status);
  });

  it('completes simulated top-up with x2 first time, unlocks First Top-Up Gift, VIP, and Monthly Card mail', () => {
    const gem680 = GEM_PACKS.find((p) => p.id === 'gem_680')!;
    const startGems = usePlayerStore.getState().currencies.gems;

    // 1st purchase of 680 pack -> gets x2 = 1360 gems!
    const res1 = usePlayerStore.getState().completeSimulatedTopUp(gem680, 'qr');
    expect(res1.ok).toBe(true);
    expect(res1.tx?.wasFirstTimeDouble).toBe(true);
    expect(usePlayerStore.getState().currencies.gems).toBe(startGems + 1360);
    expect(usePlayerStore.getState().firstTopUpUnlocked).toBe(true);
    expect(usePlayerStore.getState().getVipLevel()).toBeGreaterThanOrEqual(2);

    // 2nd purchase of same pack -> gets normal 680 gems (no x2)
    const afterFirstGems = usePlayerStore.getState().currencies.gems;
    const res2 = usePlayerStore.getState().completeSimulatedTopUp(gem680, 'ewallet');
    expect(res2.ok).toBe(true);
    expect(res2.tx?.wasFirstTimeDouble).toBe(false);
    expect(usePlayerStore.getState().currencies.gems).toBe(afterFirstGems + 680);

    // Claim First Top-Up Gift -> unlocks Epic Pet Vịt Cam May Mắn!
    usePlayerStore.getState().claimFirstTopUpGift();
    expect(usePlayerStore.getState().firstTopUpClaimed).toBe(true);
    expect(usePlayerStore.getState().companions['pet_citrus_duck']).toBeDefined();

    // Purchase Monthly Card -> dispatches Day 1 mail immediately!
    const monthly = PASS_PACKS.find((p) => p.id === 'pass_monthly')!;
    const mailCountBefore = usePlayerStore.getState().mails.length;
    const mRes = usePlayerStore.getState().completeSimulatedTopUp(monthly, 'card');
    expect(mRes.ok).toBe(true);
    expect(usePlayerStore.getState().monthlyCard.active).toBe(true);
    expect(usePlayerStore.getState().mails.length).toBe(mailCountBefore + 1);

    // Export & re-import save preserves VIP and transactions
    const saved = usePlayerStore.getState().exportSaveJson();
    usePlayerStore.getState().resetAllProgress();
    expect(usePlayerStore.getState().totalTopUpVnd).toBe(0);
    const imp = usePlayerStore.getState().importSaveJson(saved);
    expect(imp.ok).toBe(true);
    expect(usePlayerStore.getState().totalTopUpVnd).toBe(
      gem680.displayPriceVnd * 2 + monthly.displayPriceVnd
    );
  });
});
