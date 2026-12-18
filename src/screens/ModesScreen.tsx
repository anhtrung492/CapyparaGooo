import React from 'react';
import { Flame, Pickaxe, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { getDayKey, getVipConfigForTotalVnd } from '../engine/topup';
import { formatNumber } from '../engine/economy';
import { BattleView } from '../components/BattleView';
import { sound } from '../engine/sound';

export const ModesScreen: React.FC = () => {
  const towerFloor = usePlayerStore((s) => s.towerFloor);
  const weeklyBossBestDamage = usePlayerStore((s) => s.weeklyBossBestDamage);
  const weeklyBossAttemptsDayKey = usePlayerStore((s) => s.weeklyBossAttemptsDayKey);
  const weeklyBossAttemptsUsed = usePlayerStore((s) => s.weeklyBossAttemptsUsed);
  const arenaRank = usePlayerStore((s) => s.arenaRank);
  const dungeonClearsTodayKey = usePlayerStore((s) => s.dungeonClearsTodayKey);
  const dungeonClearsToday = usePlayerStore((s) => s.dungeonClearsToday);
  const treasureDigsTodayKey = usePlayerStore((s) => s.treasureDigsTodayKey);
  const treasureDigsToday = usePlayerStore((s) => s.treasureDigsToday);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const modeBattle = usePlayerStore((s) => s.modeBattle);

  const fightTowerFloor = usePlayerStore((s) => s.fightTowerFloor);
  const fightWeeklyBoss = usePlayerStore((s) => s.fightWeeklyBoss);
  const fightArenaRival = usePlayerStore((s) => s.fightArenaRival);
  const clearDungeon = usePlayerStore((s) => s.clearDungeon);
  const digTreasure = usePlayerStore((s) => s.digTreasure);
  const closeModeBattle = usePlayerStore((s) => s.closeModeBattle);

  if (modeBattle) {
    return (
      <BattleView
        battle={modeBattle.result}
        title={modeBattle.title}
        rewardText={modeBattle.rewardText}
        onFinish={closeModeBattle}
      />
    );
  }

  const today = getDayKey();
  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const bossUsed = weeklyBossAttemptsDayKey === today ? weeklyBossAttemptsUsed : 0;
  const bossMax = 2 + Math.floor(vip.extraDailySweeps / 2);
  const dungeonUsed = dungeonClearsTodayKey === today ? dungeonClearsToday : 0;
  const dungeonMax = 2 + vip.extraDailySweeps;
  const digsUsed = treasureDigsTodayKey === today ? treasureDigsToday : 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="rpg-banner-dark" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="font-display" style={{ fontSize: 18 }}>
          🏰 Chế Độ Thử Thách
        </div>
        <span style={{ fontSize: 11, opacity: 0.85 }}>Không tốn ⚡</span>
      </div>

      <ModeCard
        icon={<Trophy size={20} color="#e67700" />}
        title={`Tháp Thử Thách`}
        desc={towerFloor % 5 === 0 ? 'Tầng BOSS · 💎 🗝️ 🪙' : '💎 + 🪙 + 🪨'}
        badge={`T.${towerFloor}`}
        btnLabel="Đánh"
        btnClass="btn-orange"
        onAction={() => {
          sound.playClick();
          fightTowerFloor();
        }}
      />

      <ModeCard
        icon={<Flame size={20} color="#d92b2b" />}
        title="Boss Tuần — Ignis"
        desc={`Kỷ lục: ${formatNumber(weeklyBossBestDamage)} ST`}
        badge={`${bossMax - bossUsed}/${bossMax}`}
        btnLabel="Đánh Boss"
        btnClass="btn-red"
        disabled={bossUsed >= bossMax}
        onAction={() => {
          sound.playClick();
          fightWeeklyBoss();
        }}
      />

      <ModeCard
        icon={<Swords size={20} color="#1c7ed6" />}
        title="Đấu Trường AI"
        desc="Leo hạng nhận 💎 + 🎟️"
        badge={`#${arenaRank}`}
        btnLabel="So tài"
        btnClass="btn-blue"
        onAction={() => {
          sound.playClick();
          fightArenaRival();
        }}
      />

      <ModeCard
        icon={<ShieldAlert size={20} color="#7b1fa2" />}
        title="Ngục Tối"
        desc="Quét nhanh 🪨 + 🗝️ + 💎"
        badge={`${dungeonMax - dungeonUsed}/${dungeonMax}`}
        btnLabel="Quét"
        btnClass="btn-purple"
        disabled={dungeonUsed >= dungeonMax}
        onAction={() => {
          sound.playTing();
          clearDungeon();
        }}
      />

      <ModeCard
        icon={<Pickaxe size={20} color="#2b8a3e" />}
        title="Đào Kho Báu"
        desc="Săn Tượng Vàng 💎 🥚 🪙"
        badge={`${5 - digsUsed}/5`}
        btnLabel="Đào ⛏️"
        btnClass="btn-green"
        disabled={digsUsed >= 5}
        onAction={() => {
          sound.playTing();
          digTreasure();
        }}
      />
    </div>
  );
};

const ModeCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
  badge: string;
  btnLabel: string;
  btnClass: string;
  disabled?: boolean;
  onAction: () => void;
}> = ({ icon, title, desc, badge, btnLabel, btnClass, disabled, onAction }) => (
  <div
    className="rpg-card-warm"
    style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 11px' }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: 11,
          background: '#fff',
          border: '2px solid #dfc192',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <strong style={{ fontSize: 13.5 }}>{title}</strong>
          <span className="pill" style={{ background: '#efe0c1', color: 'var(--wood-dark)', fontSize: 10 }}>
            {badge}
          </span>
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 1 }}>{desc}</div>
      </div>
    </div>
    <button
      type="button"
      className={`btn-rpg ${btnClass} btn-sm`}
      disabled={disabled}
      onClick={onAction}
      style={{ flexShrink: 0, minWidth: 82 }}
    >
      {btnLabel}
    </button>
  </div>
);
