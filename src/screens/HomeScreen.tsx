import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Gift, Play, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { CHAPTERS } from '../data/chapters';
import { calculateIdleIncome, formatNumber } from '../engine/economy';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { sound } from '../engine/sound';

interface HomeScreenProps {
  onOpenQuests: () => void;
  onOpenFirstTopUp: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenQuests,
  onOpenFirstTopUp,
}) => {
  const playerLevel = usePlayerStore((s) => s.playerLevel);
  const highestChapterCleared = usePlayerStore((s) => s.highestChapterCleared);
  const selectedChapterId = usePlayerStore((s) => s.selectedChapterId);
  const setSelectedChapter = usePlayerStore((s) => s.setSelectedChapter);
  const startAdventure = usePlayerStore((s) => s.startAdventure);
  const activeRun = usePlayerStore((s) => s.activeRun);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const lastIdleClaimAt = usePlayerStore((s) => s.lastIdleClaimAt);
  const claimIdleIncome = usePlayerStore((s) => s.claimIdleIncome);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const quests = usePlayerStore((s) => s.quests);
  const firstTopUpClaimed = usePlayerStore((s) => s.firstTopUpClaimed);
  const firstTopUpUnlocked = usePlayerStore((s) => s.firstTopUpUnlocked);
  const limitedOffer = usePlayerStore((s) => s.limitedOffer);
  const openCheckout = usePlayerStore((s) => s.openCheckout);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const currencies = usePlayerStore((s) => s.currencies);
  const inventory = usePlayerStore((s) => s.inventory);
  const equippedIds = usePlayerStore((s) => s.equippedIds);
  const companions = usePlayerStore((s) => s.companions);
  const equippedPetId = usePlayerStore((s) => s.equippedPetId);
  const equippedHeroIds = usePlayerStore((s) => s.equippedHeroIds);
  const equippedMountId = usePlayerStore((s) => s.equippedMountId);
  const equippedArtifactId = usePlayerStore((s) => s.equippedArtifactId);
  const ownedRelics = usePlayerStore((s) => s.ownedRelics);
  const getStats = usePlayerStore((s) => s.getStats);
  const getCombatPower = usePlayerStore((s) => s.getCombatPower);

  const stats = useMemo(
    () => getStats(false),
    [
      getStats,
      playerLevel,
      inventory,
      equippedIds,
      companions,
      equippedPetId,
      equippedHeroIds,
      equippedMountId,
      equippedArtifactId,
      ownedRelics,
      totalTopUpVnd,
    ]
  );
  const power = useMemo(
    () => getCombatPower(),
    [getCombatPower, stats]
  );
  const vip = getVipConfigForTotalVnd(totalTopUpVnd);

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  const idle = calculateIdleIncome({
    lastClaimAt: lastIdleClaimAt,
    highestChapter: highestChapterCleared,
    vipIdleBonusPct: vip.idleBonusPct,
    now,
  });

  const chapter = CHAPTERS.find((c) => c.id === selectedChapterId) ?? CHAPTERS[0];
  const isLocked = chapter.id > highestChapterCleared + 1;
  const claimableQuests = quests.filter((q) => !q.claimed && q.progress >= q.target).length;

  const handleStart = () => {
    sound.playClick();
    if (activeRun) {
      setActiveTab('adventure');
      return;
    }
    const res = startAdventure(chapter.id);
    if (!res.ok && res.error) {
      pushToast(res.error, 'error');
    }
  };

  const offerRemainingSec =
    limitedOffer && !limitedOffer.purchased
      ? Math.max(0, Math.floor((limitedOffer.expiresAt - now) / 1000))
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Scenic Capy Hero Stage */}
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          overflow: 'hidden',
          border: '2.5px solid #96612b',
          minHeight: 245,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 12,
          backgroundImage: `linear-gradient(180deg, rgba(28,46,20,0.22) 0%, rgba(28,46,20,0.12) 45%, rgba(42,26,11,0.78) 100%), url('assets/bg-meadow.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          boxShadow: '0 8px 20px rgba(60,38,20,0.25)',
        }}
      >
        {/* Top Row: Power badge + Side Event Buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div
            style={{
              background: 'rgba(42, 24, 10, 0.82)',
              color: '#fff6e0',
              border: '1.5px solid #ffd43b',
              borderRadius: 12,
              padding: '5px 10px',
            }}
          >
            <div style={{ fontSize: 10, color: '#ffd43b', fontWeight: 700 }}>
              LV.{playerLevel} · LỰC CHIẾN
            </div>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.1 }}>
              ⚔️ {formatNumber(power)}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenQuests();
              }}
              className="btn-rpg btn-gold btn-sm"
              style={{ position: 'relative' }}
            >
              <Gift size={14} /> Nhiệm vụ & 7 Ngày
              {claimableQuests > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -5,
                    right: -5,
                    background: '#ff3b30',
                    color: '#fff',
                    fontSize: 10,
                    minWidth: 16,
                    height: 16,
                    borderRadius: 999,
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  {claimableQuests}
                </span>
              )}
            </button>

            {!firstTopUpClaimed && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  onOpenFirstTopUp();
                }}
                className="btn-rpg btn-purple btn-sm"
              >
                <Sparkles size={14} />
                {firstTopUpUnlocked ? 'Nhận Quà Nạp Đầu!' : 'Quà Nạp Đầu'}
              </button>
            )}

            {limitedOffer && !limitedOffer.purchased && offerRemainingSec > 0 && (
              <button
                type="button"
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
                className="btn-rpg btn-red btn-sm"
              >
                <Clock size={13} /> {limitedOffer.discountBadge}{' '}
                {Math.floor(offerRemainingSec / 60)}p
              </button>
            )}
          </div>
        </div>

        {/* Center Floating Chibi Capybara */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            margin: '8px 0',
          }}
        >
          <div
            className="float-gentle"
            style={{
              width: 112,
              height: 112,
              borderRadius: '50%',
              border: '4px solid #fff8e7',
              overflow: 'hidden',
              boxShadow: '0 10px 26px rgba(0,0,0,0.38)',
              background: '#fff3d6',
            }}
          >
            <img
              src="assets/capy-hero.jpg"
              alt="Capybara Dũng Sĩ"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>

        {/* Bottom Stats Ribbon inside Stage */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 6,
            background: 'rgba(38, 22, 10, 0.78)',
            borderRadius: 12,
            padding: '6px 8px',
            color: '#fff6e4',
            fontSize: 11.5,
            fontWeight: 700,
            textAlign: 'center',
          }}
        >
          <div>
            <Swords size={12} style={{ verticalAlign: -2 }} /> {formatNumber(stats.atk)}
          </div>
          <div>❤️ {formatNumber(stats.hp)}</div>
          <div>
            <Shield size={12} style={{ verticalAlign: -2 }} /> {formatNumber(stats.def)}
          </div>
          <div>
            <Zap size={12} style={{ verticalAlign: -2 }} /> {stats.speed}
          </div>
        </div>
      </div>

      {/* Chapter Selector & Main Adventure CTA */}
      <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <button
            type="button"
            className="btn-rpg btn-ghost btn-sm"
            disabled={chapter.id <= 1}
            onClick={() => {
              sound.playClick();
              setSelectedChapter(Math.max(1, chapter.id - 1));
            }}
          >
            <ChevronLeft size={16} />
          </button>

          <div style={{ textAlign: 'center', flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
              CHƯƠNG {chapter.id} / {CHAPTERS.length} · {chapter.days} NGÀY
              {chapter.id <= highestChapterCleared && (
                <span style={{ color: '#2b8a3e', marginLeft: 6 }}>✓ Đã vượt</span>
              )}
            </div>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>
              {chapter.icon} {chapter.name}
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
              {chapter.subtitle} · Đề xuất ⚔️ {formatNumber(chapter.recommendedPower)}
            </div>
          </div>

          <button
            type="button"
            className="btn-rpg btn-ghost btn-sm"
            disabled={chapter.id >= CHAPTERS.length}
            onClick={() => {
              sound.playClick();
              setSelectedChapter(Math.min(CHAPTERS.length, chapter.id + 1));
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          className={`btn-rpg btn-lg ${activeRun ? 'btn-orange' : 'btn-green'}`}
          disabled={!activeRun && isLocked}
          onClick={handleStart}
          style={{ width: '100%' }}
        >
          <Play size={18} fill="currentColor" />
          {activeRun
            ? `Tiếp tục Phiêu Lưu (Ngày ${activeRun.day}/${activeRun.maxDays})`
            : isLocked
              ? `Cần vượt Chương ${chapter.id - 1}`
              : `PHIÊU LƯU NGAY (⚡ ${chapter.staminaCost})`}
        </button>
      </div>

      {/* Idle / AFK Income Card */}
      <div
        className="rpg-card"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 800 }}>
            ⛺ Thu nhập treo máy ({Math.min(12, idle.cappedHours).toFixed(1)}h / 12h)
          </div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
            🪙 +{formatNumber(idle.gold)} · 🪨 +{idle.upgradeStones} Đá
            {idle.equipKeys > 0 ? ` · 🗝️ +${idle.equipKeys}` : ''}
            {vip.idleBonusPct > 0 && (
              <span style={{ color: '#e67700', fontWeight: 700 }}>
                {' '}
                (VIP +{vip.idleBonusPct}%)
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          className="btn-rpg btn-gold btn-sm"
          onClick={() => {
            sound.playTing();
            claimIdleIncome();
          }}
        >
          Nhận quà
        </button>
      </div>

      {/* Quick Resource Summary Strip */}
      <div
        className="rpg-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          textAlign: 'center',
          padding: '9px 8px',
        }}
      >
        <QuickKeyChip icon="🗝️" label="Chìa" count={currencies.equipKeys} onClick={() => setActiveTab('gacha')} />
        <QuickKeyChip icon="🥚" label="Trứng" count={currencies.petEggs} onClick={() => setActiveTab('gacha')} />
        <QuickKeyChip icon="🎟️" label="Vé AH" count={currencies.heroTickets} onClick={() => setActiveTab('gacha')} />
        <QuickKeyChip icon="🪙" label="Xu SK" count={currencies.eventCoins} onClick={() => setActiveTab('gacha')} />
      </div>
    </div>
  );
};

const QuickKeyChip: React.FC<{
  icon: string;
  label: string;
  count: number;
  onClick: () => void;
}> = ({ icon, label, count, onClick }) => (
  <button
    type="button"
    onClick={() => {
      sound.playClick();
      onClick();
    }}
    style={{
      border: '1.5px solid #e2cba3',
      background: '#fbf2e0',
      borderRadius: 10,
      padding: '6px 4px',
      cursor: 'pointer',
      color: 'var(--ink)',
    }}
  >
    <div style={{ fontSize: 15 }}>
      {icon} <strong>{count}</strong>
    </div>
    <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', fontWeight: 700 }}>{label}</div>
  </button>
);
