import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Gift, Play, Sparkles } from 'lucide-react';
import { OwnedCompanion } from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { CHAPTERS } from '../data/chapters';
import { calculateIdleIncome, formatNumber } from '../engine/economy';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { LiveStage } from '../components/LiveStage';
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
  const power = useMemo(() => getCombatPower(), [getCombatPower, stats]);
  const vip = getVipConfigForTotalVnd(totalTopUpVnd);

  const pet = equippedPetId ? companions[equippedPetId] : undefined;
  const heroes = equippedHeroIds
    .map((id) => companions[id])
    .filter((c): c is OwnedCompanion => Boolean(c));
  const mount = equippedMountId ? companions[equippedMountId] : undefined;
  const artifact = equippedArtifactId ? companions[equippedArtifactId] : undefined;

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
    if (!res.ok && res.error) pushToast(res.error, 'error');
  };

  const offerRemainingSec =
    limitedOffer && !limitedOffer.purchased
      ? Math.max(0, Math.floor((limitedOffer.expiresAt - now) / 1000))
      : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* LIVE ANIMATED CAPYBARA WORLD STAGE */}
      <LiveStage
        chapterId={chapter.id}
        walking={false}
        playerPose="idle"
        playerHp={stats.hp}
        playerMaxHp={stats.hp}
        pet={pet}
        heroes={heroes}
        mount={mount}
        artifact={artifact}
        height={264}
        topLeftSlot={
          <div
            style={{
              background: 'rgba(38, 22, 10, 0.82)',
              color: '#fff6e0',
              border: '1.5px solid #ffd43b',
              borderRadius: 12,
              padding: '4px 10px',
            }}
          >
            <div style={{ fontSize: 9.5, color: '#ffd43b', fontWeight: 800 }}>
              LV.{playerLevel} · LỰC CHIẾN
            </div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 800, lineHeight: 1.1 }}>
              ⚔️ {formatNumber(power)}
            </div>
          </div>
        }
        topRightSlot={
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, alignItems: 'flex-end' }}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                onOpenQuests();
              }}
              className="btn-rpg btn-gold btn-sm"
              style={{ position: 'relative', padding: '5px 9px' }}
            >
              <Gift size={13} /> Quà & NV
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
                style={{ padding: '5px 9px' }}
              >
                <Sparkles size={13} /> {firstTopUpUnlocked ? 'Nhận Nạp Đầu!' : 'Nạp Đầu'}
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
                style={{ padding: '5px 9px' }}
              >
                <Clock size={12} /> {limitedOffer.discountBadge} {Math.floor(offerRemainingSec / 60)}p
              </button>
            )}
          </div>
        }
      />

      {/* Compact 1-Line Stats Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 6,
          background: '#f5e7cb',
          border: '1.5px solid #dec499',
          borderRadius: 12,
          padding: '6px 8px',
          fontSize: 12,
          fontWeight: 800,
          textAlign: 'center',
        }}
      >
        <span>⚔️ {formatNumber(stats.atk)}</span>
        <span>❤️ {formatNumber(stats.hp)}</span>
        <span>🛡️ {formatNumber(stats.def)}</span>
        <span>⚡ {stats.speed}</span>
      </div>

      {/* Clean Chapter Picker + Big Play CTA */}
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
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>
              {chapter.icon} Ch.{chapter.id}: {chapter.name}
              {chapter.id <= highestChapterCleared && (
                <span style={{ color: '#2b8a3e', marginLeft: 5 }}>✓</span>
              )}
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
              {chapter.days} ngày · Đề xuất ⚔️ {formatNumber(chapter.recommendedPower)}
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
            ? `TIẾP TỤC (N.${activeRun.day}/${activeRun.maxDays})`
            : isLocked
              ? `KHÓA · VƯỢT CH.${chapter.id - 1}`
              : `PHIÊU LƯU NGAY (⚡${chapter.staminaCost})`}
        </button>
      </div>

      {/* Compact Idle Reward + Gacha Keys Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button
          type="button"
          className="rpg-card"
          onClick={() => {
            sound.playTing();
            claimIdleIncome();
          }}
          style={{
            cursor: 'pointer',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '10px 11px',
            background: 'linear-gradient(180deg, #fff9e6, #f8e5b8)',
            borderColor: '#e0a943',
          }}
        >
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800 }}>
              ⛺ Treo máy ({Math.min(12, idle.cappedHours).toFixed(1)}h)
            </div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#9c5a00', marginTop: 2 }}>
              🪙+{formatNumber(idle.gold)} · 🪨+{idle.upgradeStones}
            </div>
          </div>
          <span className="pill" style={{ background: '#f59f00', color: '#fff' }}>
            Nhận
          </span>
        </button>

        <button
          type="button"
          className="rpg-card"
          onClick={() => {
            sound.playClick();
            setActiveTab('gacha');
          }}
          style={{
            cursor: 'pointer',
            padding: '8px 10px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 4,
            fontSize: 12,
            fontWeight: 800,
            color: 'var(--ink)',
          }}
        >
          <span>🗝️ {currencies.equipKeys}</span>
          <span>🥚 {currencies.petEggs}</span>
          <span>🎟️ {currencies.heroTickets}</span>
          <span>🪙 {currencies.eventCoins}</span>
        </button>
      </div>
    </div>
  );
};
