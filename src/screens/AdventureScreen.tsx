import React, { useMemo } from 'react';
import { Footprints, LogOut, Sparkles } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { getChapter } from '../engine/adventure';
import { SKILL_MAP } from '../data/skills';
import { RARITY_COLORS, RARITY_LABELS } from '../types/game';
import { BattleView } from '../components/BattleView';
import { sound } from '../engine/sound';

export const AdventureScreen: React.FC = () => {
  const run = usePlayerStore((s) => s.activeRun);
  const advanceAdventureDay = usePlayerStore((s) => s.advanceAdventureDay);
  const chooseAdventureOption = usePlayerStore((s) => s.chooseAdventureOption);
  const chooseAdventureSkill = usePlayerStore((s) => s.chooseAdventureSkill);
  const finishAdventureBattle = usePlayerStore((s) => s.finishAdventureBattle);
  const endAdventureRun = usePlayerStore((s) => s.endAdventureRun);
  const getStats = usePlayerStore((s) => s.getStats);
  const stats = useMemo(() => getStats(true), [getStats, run]);

  if (!run) {
    return (
      <div className="rpg-card" style={{ textAlign: 'center', padding: 24 }}>
        <div style={{ fontSize: 36 }}>🗺️</div>
        <div className="font-display" style={{ fontSize: 18, marginTop: 6 }}>
          Chưa có chuyến phiêu lưu nào đang diễn ra
        </div>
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
  const hpPct = Math.max(0, Math.min(100, (run.hp / run.maxHp) * 100));
  const dayPct = Math.max(0, Math.min(100, (run.day / run.maxDays) * 100));
  const skillEntries = Object.entries(run.skills);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Top Run Status Bar */}
      <div className="rpg-card-warm" style={{ padding: '10px 12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-muted)' }}>
              CHƯƠNG {chapter.id} · {chapter.icon} {chapter.name}
            </div>
            <div className="font-display" style={{ fontSize: 18, fontWeight: 800 }}>
              Ngày {run.day} / {run.maxDays} · Lv.{run.level}
            </div>
          </div>
          <button
            type="button"
            className="btn-rpg btn-ghost btn-sm"
            onClick={() => {
              sound.playClick();
              endAdventureRun();
            }}
            title="Rút lui về Trang chủ"
          >
            <LogOut size={14} /> Rời đi
          </button>
        </div>

        {/* Day progress */}
        <div style={{ marginTop: 6 }}>
          <div className="bar-track" style={{ height: 8 }}>
            <div
              className="bar-fill"
              style={{
                width: `${dayPct}%`,
                background: 'linear-gradient(90deg, #ff922b, #ffd43b)',
              }}
            />
          </div>
        </div>

        {/* HP + Stats */}
        <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: 1 }}>
            <div className="bar-track" style={{ height: 12 }}>
              <div
                className="bar-fill"
                style={{
                  width: `${hpPct}%`,
                  background: hpPct > 30 ? 'linear-gradient(90deg, #40c057, #74b816)' : '#fa5252',
                }}
              />
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, marginTop: 2 }}>
              ❤️ {run.hp} / {run.maxHp} · ⚔️ {stats.atk} · 🛡️ {stats.def}
            </div>
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: '#fff9ed',
              padding: '4px 8px',
              borderRadius: 9,
              border: '1px solid #dcc08f',
            }}
          >
            🪙 +{run.runGold} · 💎 +{run.runGems}
          </div>
        </div>

        {/* Active skills chips */}
        {skillEntries.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 8 }}>
            {skillEntries.map(([id, stack]) => {
              const sk = SKILL_MAP[id];
              if (!sk) return null;
              const col = RARITY_COLORS[sk.rarity];
              return (
                <span
                  key={id}
                  className="pill"
                  style={{
                    background: col.bg,
                    color: col.text,
                    border: `1px solid ${col.border}`,
                  }}
                >
                  {sk.icon} {sk.name} {stack > 1 ? `x${stack}` : ''}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Dynamic Area */}
      {run.status === 'in_battle' && run.activeBattle ? (
        <BattleView
          battle={run.activeBattle}
          title={run.pendingEvent?.title ?? 'Chiến đấu'}
          onFinish={finishAdventureBattle}
        />
      ) : run.status === 'choosing_skill' ? (
        <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ textAlign: 'center' }}>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800, color: '#8e24aa' }}>
              <Sparkles size={17} style={{ verticalAlign: -3 }} /> CHỌN 1 TRONG 3 KỸ NĂNG
            </div>
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              Kỹ năng có hiệu lực suốt chuyến phiêu lưu này
            </div>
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
                  padding: '10px 12px',
                  borderRadius: 14,
                  border: `2px solid ${col.border}`,
                  background: col.bg,
                  cursor: 'pointer',
                  boxShadow: `0 3px 0 ${col.border}`,
                }}
              >
                <div
                  style={{
                    fontSize: 28,
                    width: 46,
                    height: 46,
                    borderRadius: 12,
                    background: '#fff',
                    display: 'grid',
                    placeItems: 'center',
                    border: `1.5px solid ${col.border}`,
                    flexShrink: 0,
                  }}
                >
                  {sk.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 14, color: 'var(--ink)' }}>{sk.name}</strong>
                    <span
                      className="pill"
                      style={{ background: col.badge, color: '#fff', fontSize: 10 }}
                    >
                      {RARITY_LABELS[sk.rarity]}
                    </span>
                    {owned > 0 && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: col.text }}>
                        Lv.{owned} → {owned + 1}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {sk.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      ) : run.status === 'event_choice' && run.pendingEvent ? (
        <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 40 }}>{run.pendingEvent.icon}</div>
            <div className="font-display" style={{ fontSize: 19, fontWeight: 800 }}>
              {run.pendingEvent.title}
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
              {run.pendingEvent.description}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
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
                style={{
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  padding: '10px 14px',
                  textAlign: 'left',
                }}
              >
                <span style={{ fontSize: 14.5 }}>{ch.label}</span>
                <span style={{ fontSize: 11.5, opacity: 0.88, fontWeight: 500, fontFamily: 'Be Vietnam Pro' }}>
                  {ch.detail}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : run.status === 'victory' || run.status === 'defeat' ? (
        <div
          className="rpg-card-warm"
          style={{
            textAlign: 'center',
            padding: 18,
            borderColor: run.status === 'victory' ? '#37b24d' : '#e03131',
          }}
        >
          <div style={{ fontSize: 46 }}>{run.status === 'victory' ? '🏆' : '💫'}</div>
          <div
            className="font-display"
            style={{
              fontSize: 22,
              fontWeight: 800,
              color: run.status === 'victory' ? '#2b8a3e' : '#c92a2a',
            }}
          >
            {run.status === 'victory'
              ? `HOÀN THÀNH ${chapter.name.toUpperCase()}!`
              : `DỪNG CHÂN Ở NGÀY ${run.day}`}
          </div>
          <div style={{ fontSize: 13, color: 'var(--ink-muted)', margin: '8px 0 14px' }}>
            Chiến lợi phẩm mang về: <strong>🪙 {run.runGold}</strong> ·{' '}
            <strong>💎 {run.runGems}</strong> · <strong>🗝️ {run.runKeys}</strong> ·{' '}
            <strong>🪨 {run.runStones}</strong>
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
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Visual Travel Card */}
          <div
            style={{
              borderRadius: 16,
              border: '2px solid #b5834a',
              backgroundImage: `linear-gradient(180deg, rgba(255,250,235,0.2), rgba(50,30,10,0.45)), url('assets/bg-meadow.jpg')`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              padding: 16,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <img
              src="assets/capy-hero.jpg"
              alt="Caby"
              className="float-gentle"
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                border: '3px solid #fff8e7',
                objectFit: 'cover',
              }}
            />
            <div style={{ color: '#fff', textShadow: '0 2px 5px rgba(0,0,0,0.6)' }}>
              <div className="font-display" style={{ fontSize: 17, fontWeight: 800 }}>
                {run.day + 1 >= run.maxDays
                  ? '⚠️ Boss đang đợi phía trước!'
                  : `Sẵn sàng bước sang Ngày ${run.day + 1}`}
              </div>
              <div style={{ fontSize: 12 }}>
                Gặp quái, rương báu, thiên thần hay vòng quay may rủi?
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`btn-rpg btn-lg ${run.day + 1 >= run.maxDays ? 'btn-red' : 'btn-green'}`}
            style={{ width: '100%' }}
            onClick={() => {
              sound.playClick();
              advanceAdventureDay();
            }}
          >
            <Footprints size={19} />
            {run.day + 1 >= run.maxDays
              ? `KHIÊU CHIẾN BOSS (Ngày ${run.maxDays})`
              : `NGÀY TIẾP THEO (${run.day + 1}/${run.maxDays})`}
          </button>
        </div>
      )}

      {/* Adventure Journal Log */}
      <div className="rpg-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--ink-muted)' }}>
          NHẬT KÝ PHIÊU LƯU
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 190, overflowY: 'auto' }}>
          {run.logs.slice(0, 14).map((entry, idx) => (
            <div
              key={`${entry.day}-${idx}`}
              style={{
                fontSize: 12.5,
                padding: '6px 9px',
                borderRadius: 9,
                background:
                  entry.tone === 'boss'
                    ? '#ffe3e3'
                    : entry.tone === 'skill'
                      ? '#f3d9fa'
                      : entry.tone === 'good'
                        ? '#ebfbee'
                        : entry.tone === 'bad'
                          ? '#fff4e6'
                          : '#f8f0df',
              }}
            >
              <strong style={{ marginRight: 6, color: 'var(--ink-muted)' }}>N.{entry.day}</strong>
              <span style={{ marginRight: 5 }}>{entry.icon}</span>
              <span>{entry.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
