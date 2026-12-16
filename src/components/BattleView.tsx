import React, { useEffect, useState } from 'react';
import { FastForward, SkipForward } from 'lucide-react';
import { BattleResult, BattleStep } from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { sound } from '../engine/sound';

interface BattleViewProps {
  battle: BattleResult;
  title: string;
  rewardText?: string;
  onFinish: () => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  battle,
  title,
  rewardText,
  onFinish,
}) => {
  const battleSpeed = usePlayerStore((s) => s.battleSpeed);
  const setBattleSpeed = usePlayerStore((s) => s.setBattleSpeed);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const devEnabled = usePlayerStore((s) => s.dev.panelEnabled);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const canUse4x = vip.unlockSpeed4x || devEnabled;

  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState(battle.steps.length === 0);

  const currentStep: BattleStep | null =
    stepIdx > 0 ? battle.steps[Math.min(stepIdx - 1, battle.steps.length - 1)] : null;

  const playerHp = currentStep ? currentStep.playerHpAfter : battle.playerStart.hp;
  const playerShield = currentStep ? currentStep.playerShieldAfter : battle.playerStart.shield;
  const enemyHp = currentStep ? currentStep.enemyHpAfter : battle.enemyStart.hp;

  useEffect(() => {
    if (done) return;
    const intervalMs = battleSpeed === 4 ? 170 : battleSpeed === 2 ? 360 : 680;
    const t = window.setTimeout(() => {
      const next = stepIdx + 1;
      const step = battle.steps[stepIdx];
      if (step && step.damage > 0) {
        sound.playHit(step.actionType === 'crit' || step.actionType === 'skill');
      }
      if (next >= battle.steps.length) {
        setStepIdx(battle.steps.length);
        setDone(true);
        if (battle.victory) sound.playVictory();
        else sound.playDefeat();
      } else {
        setStepIdx(next);
      }
    }, intervalMs);
    return () => window.clearTimeout(t);
  }, [stepIdx, done, battleSpeed, battle]);

  const cycleSpeed = () => {
    sound.playClick();
    if (battleSpeed === 1) {
      setBattleSpeed(2);
    } else if (battleSpeed === 2) {
      if (canUse4x) {
        setBattleSpeed(4);
      } else {
        pushToast('Tốc độ x4 mở khóa từ VIP 2!', 'info');
        setBattleSpeed(1);
      }
    } else {
      setBattleSpeed(1);
    }
  };

  const skipBattle = () => {
    sound.playClick();
    setStepIdx(battle.steps.length);
    setDone(true);
    if (battle.victory) sound.playVictory();
    else sound.playDefeat();
  };

  const playerHpPct = Math.max(0, Math.min(100, (playerHp / battle.playerStart.maxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (enemyHp / battle.enemyStart.maxHp) * 100));
  const playerHit = Boolean(currentStep && currentStep.actor === 'enemy' && currentStep.damage > 0);
  const enemyHit = Boolean(currentStep && currentStep.actor !== 'enemy' && currentStep.damage > 0);

  const visibleLogs = battle.steps.slice(Math.max(0, stepIdx - 5), stepIdx).reverse();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Header */}
      <div
        className="rpg-banner-dark"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px' }}
      >
        <div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>
            Lượt {currentStep?.turn ?? 0}/{battle.totalTurns}
          </div>
          <div className="font-display" style={{ fontSize: 15, fontWeight: 800 }}>
            {title}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="btn-rpg btn-gold btn-sm" onClick={cycleSpeed}>
            <FastForward size={13} /> x{battleSpeed}
          </button>
          {!done && (
            <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={skipBattle}>
              <SkipForward size={13} /> Bỏ qua
            </button>
          )}
        </div>
      </div>

      {/* Arena Stage */}
      <div
        style={{
          position: 'relative',
          borderRadius: 18,
          border: '2.5px solid #9e6b35',
          background:
            'linear-gradient(180deg, #b8e4ff 0%, #dff5c8 55%, #8ec966 56%, #68a545 100%)',
          padding: '18px 12px 14px',
          display: 'grid',
          gridTemplateColumns: '1fr auto 1fr',
          alignItems: 'center',
          gap: 8,
          minHeight: 195,
          overflow: 'hidden',
        }}
      >
        {/* Player Side */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div
            style={{
              position: 'relative',
              width: 82,
              height: 82,
              borderRadius: 18,
              border: '3px solid #fff6e0',
              overflow: 'hidden',
              boxShadow: '0 6px 14px rgba(0,0,0,0.22)',
              transform: playerHit ? 'translateX(-6px) scale(0.95)' : 'translateX(0)',
              transition: 'transform 0.12s ease',
              background: '#fff3d6',
            }}
          >
            <img
              src="assets/capy-hero.jpg"
              alt="Caby"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {playerHit && currentStep && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(229,57,53,0.45)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: 16,
                  textShadow: '0 2px 4px #000',
                }}
              >
                -{currentStep.damage}
              </div>
            )}
          </div>
          <div style={{ fontWeight: 800, fontSize: 12.5, textAlign: 'center', color: '#2b1b0d' }}>
            {battle.playerStart.name}
          </div>
          <div style={{ width: '100%' }}>
            <div className="bar-track" style={{ height: 11, background: 'rgba(0,0,0,0.28)' }}>
              <div
                className="bar-fill"
                style={{
                  width: `${playerHpPct}%`,
                  background: 'linear-gradient(90deg, #40c057, #82c91e)',
                }}
              />
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, textAlign: 'center', marginTop: 2 }}>
              ❤️ {playerHp}/{battle.playerStart.maxHp}
              {playerShield > 0 && <span style={{ color: '#0b7285' }}> (+{playerShield}🛡️)</span>}
            </div>
            <div style={{ fontSize: 10, textAlign: 'center', opacity: 0.78 }}>
              ⚡ Tốc {battle.playerStart.speed}
            </div>
          </div>
        </div>

        {/* VS */}
        <div
          className="font-display"
          style={{
            fontSize: 22,
            fontWeight: 800,
            color: '#fff9e6',
            textShadow: '0 2px 0 #7a3e00, 0 4px 10px rgba(0,0,0,0.35)',
          }}
        >
          VS
        </div>

        {/* Enemy Side */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
          <div
            style={{
              position: 'relative',
              width: 82,
              height: 82,
              borderRadius: 18,
              border: '3px solid #ffd4c2',
              overflow: 'hidden',
              boxShadow: '0 6px 14px rgba(0,0,0,0.22)',
              transform: enemyHit ? 'translateX(6px) scale(0.95)' : 'translateX(0)',
              transition: 'transform 0.12s ease',
              background: '#3d1c14',
              display: 'grid',
              placeItems: 'center',
              fontSize: 44,
            }}
          >
            {battle.enemyStart.image ? (
              <img
                src={battle.enemyStart.image}
                alt={battle.enemyStart.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span>{battle.enemyStart.icon}</span>
            )}
            {enemyHit && currentStep && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background:
                    currentStep.actionType === 'crit'
                      ? 'rgba(255,193,7,0.52)'
                      : 'rgba(229,57,53,0.42)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: currentStep.actionType === 'crit' ? 18 : 15,
                  textShadow: '0 2px 4px #000',
                }}
              >
                -{currentStep.damage}
                {currentStep.actionType === 'crit' ? '!' : ''}
              </div>
            )}
          </div>
          <div style={{ fontWeight: 800, fontSize: 12.5, textAlign: 'center', color: '#2b1b0d' }}>
            {battle.enemyStart.name}
          </div>
          <div style={{ width: '100%' }}>
            <div className="bar-track" style={{ height: 11, background: 'rgba(0,0,0,0.28)' }}>
              <div
                className="bar-fill"
                style={{
                  width: `${enemyHpPct}%`,
                  background: 'linear-gradient(90deg, #fa5252, #ff8787)',
                }}
              />
            </div>
            <div style={{ fontSize: 10.5, fontWeight: 700, textAlign: 'center', marginTop: 2 }}>
              ❤️ {enemyHp}/{battle.enemyStart.maxHp}
            </div>
            <div style={{ fontSize: 10, textAlign: 'center', opacity: 0.78 }}>
              ⚡ Tốc {battle.enemyStart.speed}
            </div>
          </div>
        </div>
      </div>

      {/* Live Battle Feed */}
      <div className="rpg-card" style={{ minHeight: 112, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
          DIỄN BIẾN TRẬN ĐẤU
        </div>
        {visibleLogs.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            {battle.playerStart.speed >= battle.enemyStart.speed
              ? '⚡ Caby nhanh hơn và giành quyền ra đòn trước!'
              : `⚡ ${battle.enemyStart.name} ra đòn trước!`}
          </div>
        ) : (
          visibleLogs.map((st, idx) => (
            <div
              key={`${st.turn}-${idx}-${st.text}`}
              style={{
                fontSize: 12,
                padding: '4px 8px',
                borderRadius: 8,
                background:
                  st.actionType === 'crit'
                    ? '#fff3bf'
                    : st.actionType === 'heal' || st.actionType === 'revive'
                      ? '#ebfbee'
                      : st.actor === 'enemy'
                        ? '#fff5f5'
                        : '#f8f0df',
                fontWeight: idx === 0 ? 700 : 500,
              }}
            >
              <span style={{ marginRight: 5 }}>{st.actorIcon}</span>
              <span>{st.text}</span>
            </div>
          ))
        )}
      </div>

      {/* Finish Banner */}
      {done && (
        <div
          className="rpg-card-warm"
          style={{
            borderColor: battle.victory ? '#37b24d' : '#e03131',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: battle.victory ? '#2b8a3e' : '#c92a2a',
            }}
          >
            {battle.victory ? '🏆 CHIẾN THẮNG!' : '💫 THẤT BẠI!'}
          </div>
          {rewardText && (
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}>
              {rewardText}
            </div>
          )}
          <button
            type="button"
            className={`btn-rpg ${battle.victory ? 'btn-green' : 'btn-orange'}`}
            onClick={() => {
              sound.playClick();
              onFinish();
            }}
          >
            Tiếp tục
          </button>
        </div>
      )}
    </div>
  );
};
