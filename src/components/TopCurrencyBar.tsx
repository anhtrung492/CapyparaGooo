import React, { useEffect, useState } from 'react';
import { Mail, Settings, Volume2, VolumeX, Plus, Crown } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { formatNumber, getMaxStamina } from '../engine/economy';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { sound } from '../engine/sound';

interface TopCurrencyBarProps {
  onOpenMail: () => void;
  onOpenSettings: () => void;
  onOpenVip: () => void;
}

export const TopCurrencyBar: React.FC<TopCurrencyBarProps> = ({
  onOpenMail,
  onOpenSettings,
  onOpenVip,
}) => {
  const currencies = usePlayerStore((s) => s.currencies);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const mails = usePlayerStore((s) => s.mails);
  const soundMuted = usePlayerStore((s) => s.soundMuted);
  const setSoundMuted = usePlayerStore((s) => s.setSoundMuted);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const gemFlyTrigger = usePlayerStore((s) => s.gemFlyTrigger);

  // Smooth rolling counter for Gems when receiving top-up!
  const [displayedGems, setDisplayedGems] = useState(currencies.gems);
  const [flyingGems, setFlyingGems] = useState<number[]>([]);

  useEffect(() => {
    if (displayedGems === currencies.gems) return;
    const diff = currencies.gems - displayedGems;
    const steps = 16;
    let step = 0;
    const start = displayedGems;
    const timer = window.setInterval(() => {
      step += 1;
      if (step >= steps) {
        setDisplayedGems(currencies.gems);
        window.clearInterval(timer);
      } else {
        setDisplayedGems(Math.round(start + (diff * step) / steps));
      }
    }, 24);
    return () => window.clearInterval(timer);
  }, [currencies.gems]);

  useEffect(() => {
    if (gemFlyTrigger === 0) return;
    const batch = [1, 2, 3, 4, 5, 6].map((n) => gemFlyTrigger * 10 + n);
    setFlyingGems(batch);
    const t = window.setTimeout(() => setFlyingGems([]), 900);
    return () => window.clearTimeout(t);
  }, [gemFlyTrigger]);

  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const maxStam = getMaxStamina(vip.maxStaminaBonus);
  const unreadMails = mails.filter((m) => !m.claimed).length;

  const toggleMute = () => {
    const next = !soundMuted;
    sound.muted = next;
    setSoundMuted(next);
    if (!next) sound.playClick();
  };

  return (
    <header
      style={{
        background: 'linear-gradient(180deg, #5a361a 0%, #442710 100%)',
        color: '#fff6e4',
        padding: 'max(8px, env(safe-area-inset-top)) 10px 8px',
        borderBottom: '2.5px solid #c48a47',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        position: 'relative',
        zIndex: 20,
      }}
    >
      {/* Row 1: VIP + Stamina + Quick Icons */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenVip();
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'linear-gradient(180deg, #ffd43b 0%, #e69100 100%)',
              color: '#4a2500',
              border: '1.5px solid #fff3b0',
              borderRadius: 999,
              padding: '3px 9px',
              fontWeight: 800,
              fontSize: 12,
              cursor: 'pointer',
            }}
            title="Xem đặc quyền VIP"
          >
            <Crown size={13} />
            VIP {vip.level}
          </button>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: 'rgba(0,0,0,0.28)',
              border: '1px solid rgba(255,255,255,0.16)',
              borderRadius: 999,
              padding: '3px 9px',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            <span>⚡</span>
            <span>
              {currencies.stamina}/{maxStam}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={toggleMute}
            aria-label="Âm thanh"
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#fff6e4',
              width: 28,
              height: 28,
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            {soundMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenMail();
            }}
            aria-label="Hộp thư"
            style={{
              position: 'relative',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#fff6e4',
              width: 28,
              height: 28,
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <Mail size={15} />
            {unreadMails > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: -4,
                  right: -4,
                  background: '#ff3b30',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 800,
                  minWidth: 15,
                  height: 15,
                  borderRadius: 999,
                  display: 'grid',
                  placeItems: 'center',
                  padding: '0 3px',
                }}
              >
                {unreadMails}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              sound.playClick();
              onOpenSettings();
            }}
            aria-label="Cài đặt & Dev"
            style={{
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.18)',
              color: '#fff6e4',
              width: 28,
              height: 28,
              borderRadius: 8,
              display: 'grid',
              placeItems: 'center',
              cursor: 'pointer',
            }}
          >
            <Settings size={15} />
          </button>
        </div>
      </div>

      {/* Row 2: Gold, Upgrade Stones, Gems (+ Top-up shortcut) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            background: 'rgba(0,0,0,0.32)',
            border: '1px solid rgba(255,215,100,0.28)',
            borderRadius: 10,
            padding: '4px 8px',
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          <span>🪙</span>
          <span>{formatNumber(currencies.gold)}</span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            background: 'rgba(0,0,0,0.32)',
            border: '1px solid rgba(255,255,255,0.18)',
            borderRadius: 10,
            padding: '4px 8px',
            fontSize: 12.5,
            fontWeight: 700,
          }}
          title="Đá nâng cấp"
        >
          <span>🪨</span>
          <span>{formatNumber(currencies.upgradeStones)}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.playClick();
            setActiveTab('shop');
          }}
          style={{
            flex: 1.15,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 5,
            background: 'linear-gradient(90deg, rgba(16,80,128,0.85), rgba(32,120,180,0.85))',
            border: '1.5px solid #74c0fc',
            borderRadius: 10,
            padding: '3px 6px 3px 8px',
            color: '#fff',
            fontSize: 13,
            fontWeight: 800,
            cursor: 'pointer',
          }}
          title="Mở Cửa hàng nạp Kim Cương"
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <span>💎</span>
            <span>{displayedGems.toLocaleString('vi-VN')}</span>
          </span>
          <span
            style={{
              background: '#37b24d',
              borderRadius: 6,
              width: 19,
              height: 19,
              display: 'grid',
              placeItems: 'center',
              border: '1px solid #b2f2bb',
            }}
          >
            <Plus size={13} strokeWidth={3} />
          </span>

          {/* Flying gem sparkles on top-up */}
          {flyingGems.map((key, idx) => (
            <span
              key={key}
              style={
                {
                  position: 'absolute',
                  right: 14 + idx * 8,
                  top: 30,
                  fontSize: 16,
                  pointerEvents: 'none',
                  animation: 'flyGemUp 0.8s ease-out forwards',
                  '--dx': `${(idx - 2.5) * 18}px`,
                } as React.CSSProperties
              }
            >
              💎
            </span>
          ))}
        </button>
      </div>
    </header>
  );
};
