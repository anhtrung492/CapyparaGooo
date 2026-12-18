import React, { useEffect, useMemo, useState } from 'react';
import { Footprints, LogOut, Play, Pause, Sparkles } from 'lucide-react';
import { OwnedCompanion, RARITY_COLORS, RARITY_LABELS } from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { getChapter } from '../engine/adventure';
import { SKILL_MAP } from '../data/skills';
import { BattleView } from '../components/BattleView';
import { LiveStage } from '../components/LiveStage';
import { sound } from '../engine/sound';

const EVENT_SHORT_LABELS: Record<string, string> = {
  angel: 'Thiên Thần',
  devil: 'Ác Quỷ',
  chest: 'Rương Báu',
  campfire: 'Suối Nóng',
  merchant: 'Thương Nhân',
  wheel: 'Vòng Quay',
};

export const AdventureScreen: React.FC = () => {
  const run = usePlayerStore((s) => s.activeRun);
  const advanceAdventureDay = usePlayerStore((s) => s.advanceAdventureDay);
  const chooseAdventureOption = usePlayerStore((s) => s.chooseAdventureOption);
  const chooseAdventureSkill = usePlayerStore((s) => s.chooseAdventureSkill);
  const finishAdventureBattle = usePlayerStore((s) => s.finishAdventureBattle);
  const endAdventureRun = usePlayerStore((s) => s.endAdventureRun);
  const getStats = usePlayerStore((s) => s.getStats);

  const companions = usePlayerStore((s) => s.companions);
  const equippedPetId = usePlayerStore((s) => s.equippedPetId);
  const equippedHeroIds = usePlayerStore((s) => s.equippedHeroIds);
  const equippedMountId = usePlayerStore((s) => s.equippedMountId);
  const equippedArtifactId = usePlayerStore((s) => s.equippedArtifactId);

  const [walking, setWalking] = useState(false);
  const [autoWalk, setAutoWalk] = useState(false);

  const stats = useMemo(() => getStats(true), [getStats, run]);

  const pet = equippedPetId ? companions[equippedPetId] : undefined;
  const heroes = equippedHeroIds
    .map((id) => companions[id])
    .filter((c): c is OwnedCompanion => Boolean(c));
  const mount = equippedMountId ? companions[equippedMountId] : undefined;
  const artifact = equippedArtifactId ? companions[equippedArtifactId] : undefined;

  // Trigger walking animation -> then advance day
  const triggerStepForward = () => {
    if (walking || !run || run.status !== 'exploring') return;
    setWalking(true);
    window.setTimeout(() => {
      setWalking(false);
      advanceAdventureDay();
    }, 620);
  };

  // Auto-walk loop when enabled and exploring
  useEffect(() => {
    if (!autoWalk || walking || !run || run.status !== 'exploring') return;
    const t = window.setTimeout(() => {
      triggerStepForward();
    }, 320);
    return () => window.clearTimeout(t);
  }, [autoWalk, walking, run]);

  // Stop auto-walk on end of run
  useEffect(() => {
    if (!run || run.status === 'victory' || run.status === 'defeat') {
      setAutoWalk(false);
    }
  }, [run?.status]);

  if (!run) {
    return (
      <div className="rpg-card" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 40 }}>🗺️</div>
        <button
          type="button"
          className="btn-rpg btn-green"
          style={{ marginTop: 12 }}
          onClick={endAdventureRun}
        >
          Về Trang chủ
        </button>
      </div>
    );
  }

  const chapter = getChapter(run.chapterId);
  const dayPct = Math.max(0, Math.min(100, (run.day / run.maxDays) * 100));
  const skillEntries = Object.entries(run.skills);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* TOP LIVING STAGE (Either BattleView or Exploring/Event LiveStage) */}
      {run.status === 'in_battle' && run.activeBattle ? (
        <BattleView
          battle={run.activeBattle}
          title={`N.${run.day}/${run.maxDays}`}
          chapterId={chapter.id}
          autoContinue={autoWalk}
          onFinish={finishAdventureBattle}
        />
      ) : (
        <LiveStage
          chapterId={chapter.id}
          walking={walking}
          playerPose={
            walking
              ? 'walk'
              : run.status === 'victory'
                ? 'victory'
                : run.status === 'defeat'
                  ? 'defeat'
                  : 'idle'
          }
          playerHp={run.hp}
          playerMaxHp={run.maxHp}
          playerShield={run.shield}
          pet={pet}
          heroes={heroes}
          mount={mount}
          artifact={artifact}
          eventProp={
            run.status === 'event_choice' && run.pendingEvent
              ? {
                  type: run.pendingEvent.type,
                  icon: run.pendingEvent.icon,
                  label: EVENT_SHORT_LABELS[run.pendingEvent.type] ?? run.pendingEvent.title,
                }
              : null
          }
          height={252}
          topLeftSlot={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span
                style={{
                  background: 'rgba(34, 18, 8, 0.8)',
                  color: '#ffe066',
                  border: '1px solid rgba(255,212,59,0.55)',
                  borderRadius: 999,
                  padding: '3px 10px',
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                {chapter.icon} Ngày {run.day}/{run.maxDays} · Lv.{run.level}
              </span>
              <div className="bar-track" style={{ width: 122, height: 6, background: 'rgba(0,0,0,0.4)' }}>
                <div
                  className="bar-fill"
                  style={{ width: `${dayPct}%`, background: 'linear-gradient(90deg, #ff922b, #ffd43b)' }}
                />
              </div>
            </div>
          }
          topRightSlot={
            <div style={{ display: 'flex', gap: 5 }}>
              <span
                style={{
                  background: 'rgba(34, 18, 8, 0.78)',
                  color: '#fff',
                  borderRadius: 999,
                  padding: '4px 8px',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                🪙{run.runGold} · 💎{run.runGems}
              </span>
              <button
                type="button"
                className="btn-rpg btn-ghost btn-sm"
                style={{ padding: '4px 7px' }}
                onClick={() => {
                  sound.playClick();
                  endAdventureRun();
                }}
                aria-label="Rời đi"
              >
                <LogOut size={13} />
              </button>
            </div>
          }
        />
      )}

      {/* Compact Stats & Active Skill Icon Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          padding: '6px 10px',
          borderRadius: 12,
          background: '#f6ebd4',
          border: '1.5px solid #dec499',
          fontSize: 11.5,
          fontWeight: 800,
          overflowX: 'auto',
        }}
      >
        <div style={{ display: 'flex', gap: 9, whiteSpace: 'nowrap' }}>
          <span>⚔️ {stats.atk}</span>
          <span>🛡️ {stats.def}</span>
          <span>⚡ {stats.speed}</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {skillEntries.map(([id, stack]) => {
            const sk = SKILL_MAP[id];
            if (!sk) return null;
            const col = RARITY_COLORS[sk.rarity];
            return (
              <span
                key={id}
                title={`${sk.name} Lv.${stack}`}
                style={{
                  background: col.bg,
                  border: `1.5px solid ${col.border}`,
                  borderRadius: 8,
                  padding: '1px 5px',
                  fontSize: 12,
                  whiteSpace: 'nowrap',
                }}
              >
                {sk.icon}
                {stack > 1 ? <sub style={{ fontWeight: 900 }}>{stack}</sub> : null}
              </span>
            );
          })}
        </div>
      </div>

      {/* DYNAMIC ACTION AREA (Clean, concise, visual-first) */}
      {run.status === 'choosing_skill' && (
        <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="font-display" style={{ textAlign: 'center', fontSize: 17, color: '#8e24aa' }}>
            <Sparkles size={15} style={{ verticalAlign: -2 }} /> CHỌN KỸ NĂNG
          </div>
          {run.skillChoices.map((skId) => {
            const sk = SKILL_MAP[skId];
            if (!sk) return null;
            const col = RARITY_COLORS[sk.rarity];
            const owned = run.skills[skId] ?? 0;
            return (
              <button
                key={skId}
                type="button"
                onClick={() => {
                  sound.playTing();
                  chooseAdventureSkill(skId);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'left',
                  padding: '9px 11px',
                  borderRadius: 13,
                  border: `2px solid ${col.border}`,
                  background: col.bg,
                  cursor: 'pointer',
                  boxShadow: `0 3px 0 ${col.border}`,
                }}
              >
                <div
                  style={{
                    fontSize: 26,
                    width: 42,
                    height: 42,
                    borderRadius: 11,
                    background: '#fff',
                    border: `1.5px solid ${col.border}`,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {sk.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{sk.name}</strong>
                    <span className="pill" style={{ background: col.badge, color: '#fff', fontSize: 9.5 }}>
                      {RARITY_LABELS[sk.rarity]}
                    </span>
                    {owned > 0 && (
                      <span style={{ fontSize: 11, fontWeight: 800, color: col.text }}>
                        +{owned + 1}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {sk.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {run.status === 'event_choice' && run.pendingEvent && (
        <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="font-display" style={{ textAlign: 'center', fontSize: 17 }}>
            {run.pendingEvent.icon} {run.pendingEvent.title}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {run.pendingEvent.choices?.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  chooseAdventureOption(ch.id);
                }}
                className={`btn-rpg ${
                  ch.style === 'danger'
                    ? 'btn-red'
                    : ch.style === 'gold'
                      ? 'btn-gold'
                      : ch.style === 'primary'
                        ? 'btn-green'
                        : 'btn-ghost'
                }`}
                style={{ width: '100%', justifyContent: 'space-between', padding: '10px 14px' }}
              >
                <span style={{ fontSize: 14 }}>{ch.label}</span>
                <span style={{ fontSize: 11, opacity: 0.88, fontFamily: 'Be Vietnam Pro' }}>
                  {ch.detail}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {(run.status === 'victory' || run.status === 'defeat') && (
        <div
          className="rpg-card-warm"
          style={{
            textAlign: 'center',
            padding: 16,
            borderColor: run.status === 'victory' ? '#37b24d' : '#e03131',
          }}
        >
          <div
            className="font-display"
            style={{
              fontSize: 22,
              color: run.status === 'victory' ? '#2b8a3e' : '#c92a2a',
            }}
          >
            {run.status === 'victory' ? `🏆 VƯỢT CHƯƠNG ${chapter.id}!` : `💫 DỪNG Ở NGÀY ${run.day}`}
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 800, margin: '8px 0 12px' }}>
            🪙 {run.runGold} · 💎 {run.runGems} · 🗝️ {run.runKeys} · 🪨 {run.runStones}
          </div>
          <button
            type="button"
            className="btn-rpg btn-green btn-lg"
            style={{ width: '100%' }}
            onClick={() => {
              sound.playClick();
              endAdventureRun();
            }}
          >
            Về Trang chủ
          </button>
        </div>
      )}

      {run.status === 'exploring' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`btn-rpg btn-lg ${run.day + 1 >= run.maxDays ? 'btn-red' : 'btn-green'}`}
            style={{ flex: 2 }}
            disabled={walking}
            onClick={() => {
              sound.playClick();
              triggerStepForward();
            }}
          >
            <Footprints size={18} />
            {walking
              ? 'Đang đi...'
              : run.day + 1 >= run.maxDays
                ? 'ĐẤU BOSS!'
                : `ĐI TIẾP (${run.day + 1}/${run.maxDays})`}
          </button>
          <button
            type="button"
            className={`btn-rpg btn-lg ${autoWalk ? 'btn-orange' : 'btn-gold'}`}
            style={{ flex: 1 }}
            onClick={() => {
              sound.playClick();
              setAutoWalk((v) => !v);
            }}
          >
            {autoWalk ? <Pause size={17} /> : <Play size={17} />}
            {autoWalk ? 'Dừng' : 'Tự đi'}
          </button>
        </div>
      )}

      {/* Ultra-compact 3-line Recent Log Strip (instead of huge text wall) */}
      {run.status === 'exploring' && run.logs.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {run.logs.slice(0, 3).map((entry, idx) => (
            <div
              key={`${entry.day}-${idx}`}
              style={{
                fontSize: 12,
                padding: '5px 9px',
                borderRadius: 9,
                background: idx === 0 ? '#fff9ed' : 'rgba(255,249,237,0.65)',
                border: '1px solid #e6d2ad',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                opacity: idx === 0 ? 1 : 0.78,
              }}
            >
              <strong style={{ marginRight: 5, color: 'var(--ink-muted)' }}>N.{entry.day}</strong>
              <span style={{ marginRight: 4 }}>{entry.icon}</span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
