import React, { useState } from 'react';
import { Crown, Gift, Receipt, Sparkles, Check } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import {
  BATTLE_PASS_TIERS,
  CUMULATIVE_RECHARGE_MILESTONES,
  DAILY_WEEKLY_PACKS,
  FIRST_TOPUP_REWARD,
  GEM_PACKS,
  GROWTH_FUND_MILESTONES,
  PASS_PACKS,
  VIP_CONFIGS,
} from '../data/shop';
import {
  canPurchasePack,
  formatRewardSummary,
  getNextVipConfig,
  getVipConfigForTotalVnd,
} from '../engine/topup';
import { formatVnd } from '../engine/economy';
import { sound } from '../engine/sound';

type ShopTab = 'gems' | 'passes' | 'daily' | 'vip' | 'history';

export const ShopScreen: React.FC<{ initialTab?: ShopTab }> = ({ initialTab = 'gems' }) => {
  const [tab, setTab] = useState<ShopTab>(initialTab);

  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const usedFirstDoubleIds = usePlayerStore((s) => s.usedFirstDoubleIds);
  const purchasedOnceIds = usePlayerStore((s) => s.purchasedOnceIds);
  const dailyPurchases = usePlayerStore((s) => s.dailyPurchases);
  const weeklyPurchases = usePlayerStore((s) => s.weeklyPurchases);
  const firstTopUpUnlocked = usePlayerStore((s) => s.firstTopUpUnlocked);
  const firstTopUpClaimed = usePlayerStore((s) => s.firstTopUpClaimed);
  const monthlyCard = usePlayerStore((s) => s.monthlyCard);
  const growthFund = usePlayerStore((s) => s.growthFund);
  const battlePass = usePlayerStore((s) => s.battlePass);
  const highestChapterCleared = usePlayerStore((s) => s.highestChapterCleared);
  const claimedVipChests = usePlayerStore((s) => s.claimedVipChests);
  const claimedCumulativeIds = usePlayerStore((s) => s.claimedCumulativeIds);
  const limitedOffer = usePlayerStore((s) => s.limitedOffer);
  const transactions = usePlayerStore((s) => s.transactions);

  const openCheckout = usePlayerStore((s) => s.openCheckout);
  const claimFirstTopUpGift = usePlayerStore((s) => s.claimFirstTopUpGift);
  const claimVipChest = usePlayerStore((s) => s.claimVipChest);
  const claimCumulativeMilestone = usePlayerStore((s) => s.claimCumulativeMilestone);
  const claimGrowthFundChapter = usePlayerStore((s) => s.claimGrowthFundChapter);
  const claimBattlePassTier = usePlayerStore((s) => s.claimBattlePassTier);

  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const nextVip = getNextVipConfig(vip.level);
  const vipPct = nextVip
    ? Math.min(
        100,
        ((totalTopUpVnd - vip.requiredVnd) /
          Math.max(1, nextVip.requiredVnd - vip.requiredVnd)) *
          100
      )
    : 100;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* VIP Banner Header */}
      <div className="rpg-banner-dark" style={{ position: 'relative' }}>
        <span
          style={{
            position: 'absolute',
            top: 8,
            right: 10,
            fontSize: 10,
            fontWeight: 700,
            background: 'rgba(255,255,255,0.14)',
            padding: '2px 7px',
            borderRadius: 999,
            color: '#ffe066',
          }}
        >
          Mô phỏng · Không tốn tiền thật
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              background: 'linear-gradient(180deg, #ffd43b, #e68a00)',
              color: '#4a2500',
              fontWeight: 900,
              fontSize: 14,
              padding: '5px 10px',
              borderRadius: 10,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Crown size={15} /> VIP {vip.level}
          </div>
          <div>
            <div className="font-display" style={{ fontSize: 16 }}>
              {vip.title}
            </div>
            <div style={{ fontSize: 11, opacity: 0.85 }}>
              Tổng đã nạp: <strong>{formatVnd(totalTopUpVnd)}</strong>
              {nextVip ? ` · Còn ${formatVnd(nextVip.requiredVnd - totalTopUpVnd)} lên VIP ${nextVip.level}` : ' · ĐẠT VIP TỐI ĐA!'}
            </div>
          </div>
        </div>
        <div className="bar-track" style={{ height: 8, marginTop: 8, background: 'rgba(255,255,255,0.2)' }}>
          <div
            className="bar-fill"
            style={{
              width: `${vipPct}%`,
              background: 'linear-gradient(90deg, #ffd43b, #ff922b)',
            }}
          />
        </div>
      </div>

      {/* First Top-Up Banner */}
      {!firstTopUpClaimed && (
        <div
          style={{
            borderRadius: 16,
            border: '2px solid #9c36b5',
            background: 'linear-gradient(135deg, #4a1569 0%, #862e9c 100%)',
            color: '#fff',
            padding: '10px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div>
            <div className="font-display" style={{ fontSize: 16, color: '#ffe066' }}>
              🎁 QUÀ NẠP ĐẦU SIÊU KHỦNG
            </div>
            <div style={{ fontSize: 11.5, opacity: 0.92 }}>
              Nạp bất kỳ gói nào → Nhận ngay <strong>Vịt Cam Sử Thi</strong> + <strong>Đao Long Viêm</strong> + <strong>10 Vé AH</strong>!
            </div>
          </div>
          {firstTopUpUnlocked ? (
            <button
              type="button"
              className="btn-rpg btn-gold btn-sm"
              onClick={() => {
                sound.playPaymentSuccess();
                claimFirstTopUpGift();
              }}
            >
              Nhận ngay!
            </button>
          ) : (
            <span className="pill" style={{ background: 'rgba(0,0,0,0.35)', color: '#ffe066' }}>
              Chưa nạp
            </span>
          )}
        </div>
      )}

      {/* Sub-tabs */}
      <div className="subtabs">
        {(
          [
            ['gems', '💎 Kim Cương'],
            ['passes', '🗓️ Thẻ & Quỹ'],
            ['daily', '🔥 Ngày/Tuần'],
            ['vip', '👑 VIP & Tích nạp'],
            ['history', '🧾 Lịch sử'],
          ] as [ShopTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`subtab ${tab === id ? 'active' : ''}`}
            onClick={() => {
              sound.playClick();
              setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: GEM PACKS */}
      {tab === 'gems' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          {GEM_PACKS.map((pack) => {
            const isDouble = Boolean(
              pack.firstTimeDouble && !usedFirstDoubleIds.includes(pack.id)
            );
            const totalGems = isDouble && pack.baseGems ? pack.baseGems * 2 : pack.baseGems ?? 0;
            return (
              <div
                key={pack.id}
                className="rpg-card-warm"
                style={{
                  position: 'relative',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 6,
                  padding: '14px 10px 10px',
                  borderColor: isDouble ? '#f59f00' : '#d4a66a',
                }}
              >
                {isDouble ? (
                  <span
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: 8,
                      background: 'linear-gradient(90deg, #ff3b30, #ff9500)',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 900,
                      padding: '2px 8px',
                      borderRadius: 999,
                      border: '1.5px solid #fff3bf',
                    }}
                  >
                    x2 LẦN ĐẦU
                  </span>
                ) : pack.discountBadge ? (
                  <span
                    style={{
                      position: 'absolute',
                      top: -8,
                      right: 8,
                      background: '#7b1fa2',
                      color: '#fff',
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    {pack.discountBadge}
                  </span>
                ) : null}

                <div style={{ fontSize: 34 }}>{pack.icon}</div>
                <div className="font-display" style={{ fontSize: 18, color: '#1864ab', lineHeight: 1.1 }}>
                  {totalGems.toLocaleString('vi-VN')} 💎
                </div>
                {isDouble && pack.baseGems && (
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#d9480f' }}>
                    ({pack.baseGems.toLocaleString('vi-VN')} + Tặng {pack.baseGems.toLocaleString('vi-VN')})
                  </div>
                )}
                <div style={{ fontSize: 12, fontWeight: 700 }}>{pack.name}</div>
                <button
                  type="button"
                  className="btn-rpg btn-green btn-sm"
                  style={{ width: '100%', marginTop: 2 }}
                  onClick={() => {
                    sound.playClick();
                    openCheckout(pack);
                  }}
                >
                  {formatVnd(pack.displayPriceVnd)}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: PASSES, GROWTH FUND & BATTLE PASS */}
      {tab === 'passes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {PASS_PACKS.map((pack) => {
            const status = canPurchasePack({
              pack,
              purchasedOnceIds,
              dailyPurchases,
              weeklyPurchases,
            });
            return (
              <div
                key={pack.id}
                className="rpg-card-warm"
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span style={{ fontSize: 30 }}>{pack.icon}</span>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 14.5 }}>{pack.name}</strong>
                        {pack.discountBadge && (
                          <span className="pill" style={{ background: '#e8590c', color: '#fff' }}>
                            {pack.discountBadge}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {pack.subtitle}
                      </div>
                      {pack.id === 'pass_monthly' && monthlyCard.active && (
                        <div style={{ fontSize: 11.5, fontWeight: 800, color: '#2b8a3e', marginTop: 2 }}>
                          ✓ Đang hiệu lực: còn {monthlyCard.daysRemaining} ngày
                        </div>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-rpg btn-gold btn-sm"
                    disabled={!status.allowed}
                    onClick={() => {
                      sound.playClick();
                      openCheckout(pack);
                    }}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    {status.allowed ? formatVnd(pack.displayPriceVnd) : 'Đã sở hữu'}
                  </button>
                </div>
              </div>
            );
          })}

          {/* Growth Fund Milestones */}
          <div className="rpg-card">
            <div className="font-display" style={{ fontSize: 16, marginBottom: 6 }}>
              📈 Mốc Quỹ Trưởng Thành ({growthFund.purchased ? 'Đã kích hoạt' : 'Chưa mua'})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
              {GROWTH_FUND_MILESTONES.map((m) => {
                const claimed = growthFund.claimedChapters.includes(m.chapter);
                const canClaim =
                  growthFund.purchased && highestChapterCleared >= m.chapter && !claimed;
                return (
                  <button
                    key={m.chapter}
                    type="button"
                    disabled={!canClaim}
                    onClick={() => {
                      sound.playTing();
                      claimGrowthFundChapter(m.chapter);
                    }}
                    style={{
                      borderRadius: 11,
                      border: `1.5px solid ${claimed ? '#adb5bd' : canClaim ? '#2b8a3e' : '#d7be95'}`,
                      background: claimed ? '#e9ecef' : canClaim ? '#ebfbee' : '#faf3e4',
                      padding: 7,
                      textAlign: 'center',
                      cursor: canClaim ? 'pointer' : 'default',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 700 }}>Vượt Ch.{m.chapter}</div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: '#1864ab' }}>
                      💎 {m.gems}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: claimed ? '#666' : canClaim ? '#2b8a3e' : '#888' }}>
                      {claimed ? 'Đã nhận' : canClaim ? 'Nhận ngay' : 'Khóa'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Battle Pass Tracks */}
          <div className="rpg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <div className="font-display" style={{ fontSize: 16 }}>
                🎖️ Thẻ Phiêu Lưu (EXP: {battlePass.xp})
              </div>
              <span className="pill" style={{ background: battlePass.premiumUnlocked ? '#2b8a3e' : '#868e96', color: '#fff' }}>
                {battlePass.premiumUnlocked ? 'Cao Cấp Đã Mở' : 'Bản Miễn Phí'}
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {BATTLE_PASS_TIERS.map((tier) => {
                const unlocked = battlePass.xp >= tier.requiredXp;
                const freeClaimed = battlePass.claimedFreeLevels.includes(tier.level);
                const premClaimed = battlePass.claimedPremiumLevels.includes(tier.level);
                return (
                  <div
                    key={tier.level}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '48px 1fr 1fr',
                      gap: 6,
                      alignItems: 'center',
                      padding: 6,
                      borderRadius: 10,
                      background: '#faf2e1',
                      border: '1px solid #e0ca9f',
                      fontSize: 11,
                    }}
                  >
                    <div style={{ textAlign: 'center', fontWeight: 800 }}>
                      Lv.{tier.level}
                      <div style={{ fontSize: 9.5, color: 'var(--ink-muted)' }}>{tier.requiredXp}xp</div>
                    </div>
                    <button
                      type="button"
                      disabled={!unlocked || freeClaimed}
                      onClick={() => {
                        sound.playTing();
                        claimBattlePassTier(tier.level, 'free');
                      }}
                      className="btn-rpg btn-ghost btn-sm"
                      style={{ fontSize: 10.5, padding: '5px 6px' }}
                    >
                      {freeClaimed ? '✓ Miễn phí' : formatRewardSummary(tier.freeReward)}
                    </button>
                    <button
                      type="button"
                      disabled={!unlocked || !battlePass.premiumUnlocked || premClaimed}
                      onClick={() => {
                        sound.playTing();
                        claimBattlePassTier(tier.level, 'premium');
                      }}
                      className="btn-rpg btn-gold btn-sm"
                      style={{ fontSize: 10.5, padding: '5px 6px' }}
                    >
                      {premClaimed ? '✓ Cao cấp' : `👑 ${formatRewardSummary(tier.premiumReward)}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DAILY / WEEKLY & LIMITED */}
      {tab === 'daily' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {limitedOffer && !limitedOffer.purchased && limitedOffer.expiresAt > Date.now() && (
            <div
              className="rpg-card"
              style={{
                borderColor: '#e03131',
                background: 'linear-gradient(135deg, #fff5f5, #ffe8cc)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div>
                <span className="pill" style={{ background: '#e03131', color: '#fff' }}>
                  🔥 ƯU ĐÃI GIỚI HẠN {limitedOffer.discountBadge}
                </span>
                <div style={{ fontWeight: 800, fontSize: 14, marginTop: 4 }}>{limitedOffer.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                  {formatRewardSummary(limitedOffer.rewards)}
                </div>
              </div>
              <button
                type="button"
                className="btn-rpg btn-red btn-sm"
                onClick={() => {
                  sound.playClick();
                  openCheckout({
                    id: limitedOffer.packId,
                    category: 'limited',
                    name: limitedOffer.title,
                    subtitle: limitedOffer.subtitle,
                    icon: '🔥',
                    displayPriceVnd: limitedOffer.displayPriceVnd,
                    discountBadge: limitedOffer.discountBadge,
                    rewards: limitedOffer.rewards,
                    limitType: 'once',
                  });
                }}
              >
                {formatVnd(limitedOffer.displayPriceVnd)}
              </button>
            </div>
          )}

          {DAILY_WEEKLY_PACKS.map((pack) => {
            const check = canPurchasePack({
              pack,
              purchasedOnceIds,
              dailyPurchases,
              weeklyPurchases,
            });
            return (
              <div
                key={pack.id}
                className="rpg-card-warm"
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ fontSize: 28 }}>{pack.icon}</span>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13.5 }}>{pack.name}</strong>
                      {pack.discountBadge && (
                        <span className="pill" style={{ background: '#e03131', color: '#fff' }}>
                          {pack.discountBadge}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {pack.subtitle}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-rpg btn-orange btn-sm"
                  disabled={!check.allowed}
                  onClick={() => {
                    sound.playClick();
                    openCheckout(pack);
                  }}
                >
                  {check.allowed ? formatVnd(pack.displayPriceVnd) : 'Đã mua'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: VIP & CUMULATIVE RECHARGE */}
      {tab === 'vip' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Cumulative Recharge Milestones */}
          <div className="rpg-card-warm">
            <div className="font-display" style={{ fontSize: 17, marginBottom: 6 }}>
              <Sparkles size={15} style={{ verticalAlign: -2 }} /> Tích Nạp Sự Kiện ({formatVnd(totalTopUpVnd)})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {CUMULATIVE_RECHARGE_MILESTONES.map((ms) => {
                const reached = totalTopUpVnd >= ms.requiredVnd;
                const claimed = claimedCumulativeIds.includes(ms.id);
                return (
                  <div
                    key={ms.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 11,
                      background: '#fff',
                      border: `1.5px solid ${reached && !claimed ? '#f59f00' : '#e0caa0'}`,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 12.5 }}>{ms.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {formatRewardSummary(ms.rewards)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn-rpg btn-sm ${claimed ? 'btn-ghost' : reached ? 'btn-gold' : 'btn-ghost'}`}
                      disabled={!reached || claimed}
                      onClick={() => {
                        sound.playPaymentSuccess();
                        claimCumulativeMilestone(ms.id);
                      }}
                    >
                      {claimed ? <Check size={14} /> : reached ? 'Nhận' : formatVnd(ms.requiredVnd)}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* VIP Tiers 1..15 */}
          <div className="rpg-card">
            <div className="font-display" style={{ fontSize: 17, marginBottom: 6 }}>
              👑 Đặc Quyền & Rương Quà VIP (VIP 1 → VIP 15)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {VIP_CONFIGS.slice(1).map((cfg) => {
                const unlocked = vip.level >= cfg.level;
                const claimed = claimedVipChests.includes(cfg.level);
                return (
                  <div
                    key={cfg.level}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 11,
                      background: unlocked ? '#fff9db' : '#f5eee0',
                      border: `1.5px solid ${unlocked ? '#f59f00' : '#dcc69e'}`,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: 13 }}>
                        👑 VIP {cfg.level} — {cfg.title} ({formatVnd(cfg.requiredVnd)})
                      </strong>
                      <button
                        type="button"
                        className={`btn-rpg btn-sm ${claimed ? 'btn-ghost' : unlocked ? 'btn-purple' : 'btn-ghost'}`}
                        disabled={!unlocked || claimed}
                        onClick={() => {
                          sound.playTing();
                          claimVipChest(cfg.level);
                        }}
                      >
                        <Gift size={13} /> {claimed ? 'Đã mở' : 'Rương VIP'}
                      </button>
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      +{cfg.maxStaminaBonus} Thể lực tối đa · +{cfg.idleBonusPct}% Treo máy
                      {cfg.unlockSpeed4x ? ' · Tốc độ x4' : ''}
                      {cfg.extraDailySweeps > 0 ? ` · +${cfg.extraDailySweeps} lượt quét` : ''}
                      {cfg.gachaDiscountPct > 0 ? ` · Giảm ${cfg.gachaDiscountPct}% quay KC` : ''}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#862e9c' }}>
                      Rương: {formatRewardSummary(cfg.chestRewards)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: TRANSACTION HISTORY */}
      {tab === 'history' && (
        <div className="rpg-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div className="font-display" style={{ fontSize: 17 }}>
              <Receipt size={16} style={{ verticalAlign: -2 }} /> Lịch Sử Giao Dịch ({transactions.length})
            </div>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#d9480f' }}>
              Tổng: {formatVnd(totalTopUpVnd)}
            </span>
          </div>
          {transactions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--ink-muted)' }}>
              Chưa có giao dịch nạp giả lập nào.
            </div>
          ) : (
            transactions.map((tx) => (
              <div
                key={tx.txId}
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: '#faf2e1',
                  border: '1px solid #dec499',
                  fontSize: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>
                    {tx.packName} {tx.wasFirstTimeDouble ? '(x2)' : ''}
                  </span>
                  <span style={{ color: '#2b8a3e' }}>{formatVnd(tx.displayPriceVnd)}</span>
                </div>
                <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
                  Mã đơn: <code>{tx.txId}</code> ·{' '}
                  {new Date(tx.timestamp).toLocaleString('vi-VN')}
                </div>
                <div style={{ fontSize: 11.5, fontWeight: 600, marginTop: 2 }}>
                  Quà: {tx.rewardsSummary}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
