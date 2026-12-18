import React, { useEffect, useRef, useState } from 'react';
import { FastForward, SkipForward } from 'lucide-react';
import { BattleResult, BattleStep, OwnedCompanion } from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { sound } from '../engine/sound';
import { ActiveVfxType, FloatingPopup, LiveStage } from './LiveStage';
import { SpritePose } from './CapySprites';

interface BattleViewProps {
  battle: BattleResult;
  title: string;
  chapterId?: number;
  rewardText?: string;
  autoContinue?: boolean;
  onFinish: () => void;
}

function resolveVfxForStep(step: BattleStep): ActiveVfxType {
  if (step.actionType === 'dodge') return null;
  if (step.actionType === 'revive') return 'revive';
  if (step.actionType === 'heal') return 'heal';
  if (step.actionType === 'shield') return 'shield';
  if (step.actor === 'enemy') return 'enemy_slash';
  if (step.actorName.includes('Sấm') || step.actorName.includes('Lôi') || step.actorIcon === '🌩️') {
    return 'lightning';
  }
  if (step.actorName.includes('Phi Đao') || step.actorIcon === '🔪') return 'dagger';
  if (step.actionType === 'burn' || step.actorIcon === '🔥') return 'fire';
  if (step.actorName.includes('Băng') || step.actorIcon === '❄️') return 'frost';
  if (step.actionType === 'crit' || step.actor === 'artifact') return 'crit_slash';
  return 'slash';
}

export const BattleView: React.FC<BattleViewProps> = ({
  battle,
  title,
  chapterId = 1,
  rewardText,
  autoContinue = false,
  onFinish,
}) => {
  const battleSpeed = usePlayerStore((s) => s.battleSpeed);
  const setBattleSpeed = usePlayerStore((s) => s.setBattleSpeed);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const devEnabled = usePlayerStore((s) => s.dev.panelEnabled);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const companions = usePlayerStore((s) => s.companions);
  const equippedPetId = usePlayerStore((s) => s.equippedPetId);
  const equippedHeroIds = usePlayerStore((s) => s.equippedHeroIds);
  const equippedMountId = usePlayerStore((s) => s.equippedMountId);
  const equippedArtifactId = usePlayerStore((s) => s.equippedArtifactId);

  const pet = equippedPetId ? companions[equippedPetId] : undefined;
  const heroes = equippedHeroIds
    .map((id) => companions[id])
    .filter((c): c is OwnedCompanion => Boolean(c));
  const mount = equippedMountId ? companions[equippedMountId] : undefined;
  const artifact = equippedArtifactId ? companions[equippedArtifactId] : undefined;

  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const canUse4x = vip.unlockSpeed4x || devEnabled;

  const [stepIdx, setStepIdx] = useState(0);
  const [done, setDone] = useState(battle.steps.length === 0);
  const [playerPose, setPlayerPose] = useState<SpritePose>('idle');
  const [enemyPose, setEnemyPose] = useState<SpritePose>('idle');
  const [castingActor, setCastingActor] = useState<BattleStep['actor'] | null>(null);
  const [activeVfx, setActiveVfx] = useState<ActiveVfxType>(null);
  const [shake, setShake] = useState(false);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const popupIdRef = useRef(0);

  const currentStep: BattleStep | null =
    stepIdx > 0 ? battle.steps[Math.min(stepIdx - 1, battle.steps.length - 1)] : null;

  const playerHp = currentStep ? currentStep.playerHpAfter : battle.playerStart.hp;
  const playerShield = currentStep ? currentStep.playerShieldAfter : battle.playerStart.shield;
  const enemyHp = currentStep ? currentStep.enemyHpAfter : battle.enemyStart.hp;
  const ragePct = Math.min(100, ((currentStep?.turn ?? 0) % 3) * 38 + 20);

  const pushPopup = (side: FloatingPopup['side'], text: string, tone: FloatingPopup['tone']) => {
    popupIdRef.current += 1;
    const id = popupIdRef.current;
    setPopups((prev) => [...prev.slice(-4), { id, side, text, tone }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 680);
  };

  useEffect(() => {
    if (done) {
      setPlayerPose(battle.victory ? 'victory' : 'defeat');
      setEnemyPose(battle.victory ? 'defeat' : 'idle');
      setActiveVfx(null);
      setCastingActor(null);
      if (autoContinue && battle.victory) {
        const autoT = window.setTimeout(onFinish, 720);
        return () => window.clearTimeout(autoT);
      }
      return;
    }

    const intervalMs = battleSpeed === 4 ? 230 : battleSpeed === 2 ? 430 : 720;
    const t = window.setTimeout(() => {
      const step = battle.steps[stepIdx];
      const next = stepIdx + 1;

      if (step) {
        const vfx = resolveVfxForStep(step);
        setActiveVfx(vfx);
        setCastingActor(step.actor === 'pet' || step.actor === 'hero' || step.actor === 'artifact' ? step.actor : null);

        if (step.actionType === 'dodge') {
          if (step.actor === 'enemy') {
            setEnemyPose('attack');
            setPlayerPose('dodge');
            pushPopup('player', 'NÉ!', 'dodge');
          } else {
            setPlayerPose('attack');
            setEnemyPose('dodge');
            pushPopup('enemy', 'NÉ!', 'dodge');
          }
        } else if (step.actionType === 'revive') {
          setPlayerPose('cast');
          pushPopup('player', `TÁI SINH +${step.heal}`, 'heal');
          sound.playTing();
        } else if (step.actionType === 'heal') {
          setPlayerPose('idle');
          pushPopup('player', `+${step.heal}`, 'heal');
        } else if (step.actionType === 'shield') {
          setPlayerPose('idle');
          pushPopup('player', `+${step.shieldGain} 🛡️`, 'shield');
          if (step.damage > 0) {
            setEnemyPose('hit');
            pushPopup('enemy', `-${step.damage}`, 'skill');
          }
        } else if (step.actor === 'enemy') {
          setEnemyPose('attack');
          setPlayerPose('hit');
          sound.playHit(step.actionType === 'crit' || step.actionType === 'skill');
          pushPopup(
            'player',
            step.actionType === 'crit' ? `💥 -${step.damage}` : `-${step.damage}`,
            step.actionType === 'crit' ? 'crit' : 'dmg'
          );
          if (step.actionType === 'crit' || step.actionType === 'skill') {
            setShake(true);
            window.setTimeout(() => setShake(false), 260);
          }
        } else {
          // Player or Companion attacking enemy
          setPlayerPose(step.actor === 'player' ? 'attack' : 'idle');
          setEnemyPose('hit');
          const isBig = step.actionType === 'crit' || step.actionType === 'skill';
          sound.playHit(isBig);
          const tag =
            step.actionType === 'crit'
              ? `💥 -${step.damage}!`
              : step.actionType === 'combo'
                ? `⚡ -${step.damage}`
                : step.actionType === 'counter'
                  ? `↩ -${step.damage}`
                  : `-${step.damage}`;
          pushPopup('enemy', tag, step.actionType === 'crit' ? 'crit' : isBig ? 'skill' : 'dmg');
          if (step.heal > 0) {
            pushPopup('player', `+${step.heal}`, 'heal');
          }
          if (isBig) {
            setShake(true);
            window.setTimeout(() => setShake(false), 260);
          }
        }

        // Reset pose cleanly right before next beat
        const resetMs = Math.max(150, intervalMs - 90);
        window.setTimeout(() => {
          setPlayerPose('idle');
          setEnemyPose('idle');
          setActiveVfx(null);
          setCastingActor(null);
        }, resetMs);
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
  }, [stepIdx, done, battleSpeed, battle, autoContinue, onFinish]);

  const cycleSpeed = () => {
    sound.playClick();
    if (battleSpeed === 1) setBattleSpeed(2);
    else if (battleSpeed === 2) {
      if (canUse4x) setBattleSpeed(4);
      else {
        pushToast('Tốc độ x4 mở ở VIP 2', 'info');
        setBattleSpeed(1);
      }
    } else setBattleSpeed(1);
  };

  const skipBattle = () => {
    sound.playClick();
    setStepIdx(battle.steps.length);
    setDone(true);
    if (battle.victory) sound.playVictory();
    else sound.playDefeat();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* LIVE 2D ANIMATED BATTLE STAGE */}
      <LiveStage
        chapterId={chapterId}
        shake={shake}
        playerPose={playerPose}
        enemyPose={enemyPose}
        playerHp={playerHp}
        playerMaxHp={battle.playerStart.maxHp}
        playerShield={playerShield}
        playerRagePct={ragePct}
        enemy={{
          name: battle.enemyStart.name,
          icon: battle.enemyStart.icon,
          image: battle.enemyStart.image,
          hp: enemyHp,
          maxHp: battle.enemyStart.maxHp,
          isBoss: battle.enemyStart.maxHp >= battle.playerStart.maxHp * 1.4,
        }}
        pet={pet}
        heroes={heroes}
        mount={mount}
        artifact={artifact}
        castingActor={castingActor}
        activeVfx={activeVfx}
        popups={popups}
        height={264}
        topLeftSlot={
          <span
            style={{
              background: 'rgba(34, 18, 8, 0.78)',
              color: '#ffe066',
              border: '1px solid rgba(255,212,59,0.55)',
              borderRadius: 999,
              padding: '3px 9px',
              fontSize: 11,
              fontWeight: 800,
            }}
          >
            Lượt {currentStep?.turn ?? 1} · {title}
          </span>
        }
        topRightSlot={
          <div style={{ display: 'flex', gap: 5 }}>
            <button type="button" className="btn-rpg btn-gold btn-sm" onClick={cycleSpeed} style={{ padding: '4px 8px' }}>
              <FastForward size={12} /> x{battleSpeed}
            </button>
            {!done && (
              <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={skipBattle} style={{ padding: '4px 8px' }}>
                <SkipForward size={12} />
              </button>
            )}
          </div>
        }
      />

      {/* Single Compact Live Action Pill (NO messy text wall!) */}
      {!done ? (
        <div
          className="rpg-card"
          style={{
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            fontSize: 13,
            fontWeight: 700,
            minHeight: 42,
          }}
        >
          <span>{currentStep?.actorIcon ?? '⚔️'}</span>
          <span>{currentStep ? currentStep.text : 'Sẵn sàng giao chiến!'}</span>
        </div>
      ) : (
        <div
          className="rpg-card-warm"
          style={{
            borderColor: battle.victory ? '#37b24d' : '#e03131',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            padding: 12,
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: 21,
              fontWeight: 800,
              color: battle.victory ? '#2b8a3e' : '#c92a2a',
            }}
          >
            {battle.victory ? '🏆 CHIẾN THẮNG!' : '💫 THẤT BẠI!'}
          </div>
          {rewardText && (
            <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink)' }}>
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
