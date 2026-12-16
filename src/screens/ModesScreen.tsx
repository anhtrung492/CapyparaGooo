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
      <div className="rpg-banner-dark">
        <div className="font-display" style={{ fontSize: 19 }}>
          🏰 Chế Độ Thử Thách & Săn Kho Báu
        </div>
        <div style={{ fontSize: 12, opacity: 0.86 }}>
          Không tốn thể lực · Kiếm thêm Kim Cương, Xu Sự Kiện & Đá Nâng Cấp mỗi ngày!
        </div>
      </div>

      {/* Tower */}
      <ModeCard
        icon={<Trophy size={22} color="#e67700" />}
        title={`Tháp Thử Thách — Tầng ${towerFloor}`}
        desc={
          towerFloor % 5 === 0
            ? 'Tầng BOSS! Vượt qua nhận thưởng lớn Kim Cương, Chìa & Xu Sự Kiện.'
            : 'Leo tầng không giới hạn, càng lên cao thưởng càng lớn.'
        }
        badge={`Tầng ${towerFloor}`}
        btnLabel="Khiêu chiến"
        btnClass="btn-orange"
        onAction={() => {
          sound.playClick();
          fightTowerFloor();
        }}
      />

      {/* Weekly Boss */}
      <ModeCard
        icon={<Flame size={22} color="#d92b2b" />}
        title="Boss Tuần — Hỏa Long Ignis"
        desc={`Kỷ lục sát thương: ${formatNumber(weeklyBossBestDamage)}. Đánh càng nhiều sát thương thưởng càng khủng!`}
        badge={`Lượt: ${bossMax - bossUsed}/${bossMax}`}
        btnLabel="Đánh Boss"
        btnClass="btn-red"
        disabled={bossUsed >= bossMax}
        onAction={() => {
          sound.playClick();
          fightWeeklyBoss();
        }}
      />

      {/* AI Arena */}
      <ModeCard
        icon={<Swords size={22} color="#1c7ed6" />}
        title="Đấu Trường Capy (AI)"
        desc={`Hạng hiện tại: #${arenaRank}. Đấu với các đối thủ Capybara máy tạo để leo lên #1!`}
        badge={`Hạng #${arenaRank}`}
        btnLabel="So tài ngay"
        btnClass="btn-blue"
        onAction={() => {
          sound.playClick();
          fightArenaRival();
        }}
      />

      {/* Dungeon */}
      <ModeCard
        icon={<ShieldAlert size={22} color="#7b1fa2" />}
        title="Ngục Tối Tài Nguyên"
        desc="Quét nhanh bản đồ ngục tối nhận Vàng, Đá nâng cấp, Kim Cương và Chìa khóa."
        badge={`Lượt: ${dungeonMax - dungeonUsed}/${dungeonMax}`}
        btnLabel="Quét Ngục Tối"
        btnClass="btn-purple"
        disabled={dungeonUsed >= dungeonMax}
        onAction={() => {
          sound.playTing();
          clearDungeon();
        }}
      />

      {/* Treasure Dig */}
      <ModeCard
        icon={<Pickaxe size={22} color="#2b8a3e" />}
        title="Đào Kho Báu Tượng Vàng"
        desc="Phá đá săn Tượng Vàng Capybara, Trứng thú và Kim Cương bất ngờ!"
        badge={`Lượt: ${5 - digsUsed}/5`}
        btnLabel="Đào ngay! ⛏️"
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
  <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 12,
          background: '#fff',
          border: '2px solid #dfc192',
          display: 'grid',
          placeItems: 'center',
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <strong style={{ fontSize: 14.5 }}>{title}</strong>
          <span className="pill" style={{ background: '#efe0c1', color: 'var(--wood-dark)' }}>
            {badge}
          </span>
        </div>
        <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>{desc}</div>
      </div>
    </div>
    <button
      type="button"
      className={`btn-rpg ${btnClass} btn-sm`}
      disabled={disabled}
      onClick={onAction}
      style={{ alignSelf: 'flex-end', minWidth: 130 }}
    >
      {btnLabel}
    </button>
  </div>
);
