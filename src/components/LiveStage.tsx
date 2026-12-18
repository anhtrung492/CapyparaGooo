import React from 'react';
import {
  AdventureEventType,
  BattleStep,
  OwnedCompanion,
} from '../types/game';
import { COMPANION_MAP } from '../data/companions';
import {
  CapyHeroSprite,
  CompanionMiniSprite,
  EnemyActorSprite,
  SpritePose,
} from './CapySprites';

export interface FloatingPopup {
  id: number;
  side: 'player' | 'enemy';
  text: string;
  tone: 'dmg' | 'crit' | 'heal' | 'shield' | 'dodge' | 'skill';
}

export type ActiveVfxType =
  | null
  | 'slash'
  | 'crit_slash'
  | 'lightning'
  | 'dagger'
  | 'fire'
  | 'frost'
  | 'heal'
  | 'shield'
  | 'enemy_slash'
  | 'revive';

export interface LiveStageProps {
  themeColor?: string;
  chapterId?: number;
  walking?: boolean;
  shake?: boolean;
  playerPose: SpritePose;
  enemyPose?: SpritePose;
  playerHp: number;
  playerMaxHp: number;
  playerShield?: number;
  playerRagePct?: number; // 0..100
  enemy?: {
    name: string;
    icon: string;
    image?: string;
    hp: number;
    maxHp: number;
    isBoss?: boolean;
    isElite?: boolean;
  } | null;
  eventProp?: {
    type: AdventureEventType;
    icon: string;
    label: string;
  } | null;
  pet?: OwnedCompanion;
  heroes?: OwnedCompanion[];
  mount?: OwnedCompanion;
  artifact?: OwnedCompanion;
  castingActor?: BattleStep['actor'] | null;
  activeVfx?: ActiveVfxType;
  popups?: FloatingPopup[];
  topLeftSlot?: React.ReactNode;
  topRightSlot?: React.ReactNode;
  height?: number;
}

const CHAPTER_SKIES: Record<number, { sky: string; hill1: string; hill2: string; road: string }> = {
  1: {
    sky: 'linear-gradient(180deg, #6ec6ff 0%, #c8f0ff 60%, #e7f9d4 100%)',
    hill1: '#7bc65e',
    hill2: '#5aa644',
    road: '#d9b37c',
  },
  2: {
    sky: 'linear-gradient(180deg, #5e35b1 0%, #9575cd 62%, #d1c4e9 100%)',
    hill1: '#6f52a8',
    hill2: '#4d357c',
    road: '#b09172',
  },
  3: {
    sky: 'linear-gradient(180deg, #ff8a65 0%, #ffcc80 62%, #ffe0b2 100%)',
    hill1: '#9c7853',
    hill2: '#75563b',
    road: '#d4a373',
  },
  4: {
    sky: 'linear-gradient(180deg, #29b6f6 0%, #81d4fa 58%, #b3e5fc 100%)',
    hill1: '#26a69a',
    hill2: '#00897b',
    road: '#f2d399',
  },
  5: {
    sky: 'linear-gradient(180deg, #4e1a12 0%, #a52a16 58%, #ef6c00 100%)',
    hill1: '#6d3124',
    hill2: '#4a1d16',
    road: '#8d5b4c',
  },
  6: {
    sky: 'linear-gradient(180deg, #101947 0%, #283593 60%, #5c6bc0 100%)',
    hill1: '#3949ab',
    hill2: '#252f75',
    road: '#7986cb',
  },
};

export const LiveStage: React.FC<LiveStageProps> = ({
  chapterId = 1,
  walking = false,
  shake = false,
  playerPose,
  enemyPose = 'idle',
  playerHp,
  playerMaxHp,
  playerShield = 0,
  playerRagePct = 0,
  enemy = null,
  eventProp = null,
  pet,
  heroes = [],
  mount,
  artifact,
  castingActor = null,
  activeVfx = null,
  popups = [],
  topLeftSlot,
  topRightSlot,
  height = 248,
}) => {
  const palette = CHAPTER_SKIES[chapterId] ?? CHAPTER_SKIES[1];
  const petTpl = pet ? COMPANION_MAP[pet.templateId] : null;
  const heroTpls = heroes
    .slice(0, 2)
    .map((h) => COMPANION_MAP[h.templateId])
    .filter(Boolean);
  const artTpl = artifact ? COMPANION_MAP[artifact.templateId] : null;

  const pHpPct = Math.max(0, Math.min(100, (playerHp / Math.max(1, playerMaxHp)) * 100));
  const eHpPct = enemy
    ? Math.max(0, Math.min(100, (enemy.hp / Math.max(1, enemy.maxHp)) * 100))
    : 0;

  return (
    <div
      className={`live-stage ${walking ? 'is-walking' : ''} ${shake ? 'stage-shake' : ''}`}
      style={{
        position: 'relative',
        height,
        borderRadius: 20,
        overflow: 'hidden',
        border: '2.5px solid #8a5624',
        background: palette.sky,
        boxShadow: '0 8px 22px rgba(42, 24, 10, 0.28)',
        userSelect: 'none',
      }}
    >
      {/* Parallax Sky Clouds */}
      <div className="stage-clouds">
        <span style={{ left: '8%', top: 24 }}>☁️</span>
        <span style={{ left: '46%', top: 14, fontSize: 30, opacity: 0.85 }}>☁️</span>
        <span style={{ left: '80%', top: 30 }}>☁️</span>
        <span style={{ left: '112%', top: 20 }}>☁️</span>
        <span style={{ left: '152%', top: 28, fontSize: 30, opacity: 0.85 }}>☁️</span>
      </div>

      {/* Far Rolling Hills SVG */}
      <svg
        className="stage-hills-far"
        viewBox="0 0 800 120"
        preserveAspectRatio="none"
        style={{ position: 'absolute', bottom: 52, left: 0, width: '200%', height: 90 }}
      >
        <path
          d="M0 70 Q100 18 200 62 T400 58 T600 62 T800 70 L800 120 L0 120 Z"
          fill={palette.hill1}
        />
        <path
          d="M0 90 Q120 42 240 82 T480 78 T720 82 L800 90 L800 120 L0 120 Z"
          fill={palette.hill2}
        />
      </svg>

      {/* Scrolling Scenic Props (Trees / Bushes) */}
      <div className="stage-trees">
        <span style={{ left: '6%' }}>{chapterId === 2 ? '🍄' : chapterId === 5 ? '🌋' : '🌲'}</span>
        <span style={{ left: '28%' }}>{chapterId === 4 ? '🌴' : chapterId === 6 ? '✨' : '🌳'}</span>
        <span style={{ left: '54%' }}>{chapterId === 2 ? '🍄' : '🌲'}</span>
        <span style={{ left: '78%' }}>{chapterId === 4 ? '🌴' : '🌳'}</span>
        <span style={{ left: '106%' }}>{chapterId === 2 ? '🍄' : '🌲'}</span>
        <span style={{ left: '132%' }}>{chapterId === 4 ? '🌴' : '🌳'}</span>
        <span style={{ left: '162%' }}>{chapterId === 2 ? '🍄' : '🌲'}</span>
      </div>

      {/* Adventure Dirt Road + Scrolling Grass Pebbles */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: 62,
          background: `linear-gradient(180deg, ${palette.hill2} 0%, ${palette.hill2} 14%, ${palette.road} 15%, #b98c55 100%)`,
          borderTop: '2px solid rgba(60, 38, 20, 0.25)',
        }}
      >
        <div className="stage-road-dots" />
      </div>

      {/* Top Overlay HUD Slots (Day badge / Speed / Auto) */}
      <div
        style={{
          position: 'absolute',
          top: 8,
          left: 8,
          right: 8,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          zIndex: 15,
          pointerEvents: 'none',
        }}
      >
        <div style={{ pointerEvents: 'auto' }}>{topLeftSlot}</div>
        <div style={{ pointerEvents: 'auto' }}>{topRightSlot}</div>
      </div>

      {/* Walking Dust Trail under Capybara */}
      {walking && (
        <div
          className="walk-dust"
          style={{ position: 'absolute', bottom: 20, left: '18%', zIndex: 7, fontSize: 18 }}
        >
          💨
        </div>
      )}

      {/* PLAYER SIDE (Capy + Companions + Overhead HP/Rage Bars) */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          left: enemy || eventProp ? '7%' : '26%',
          transition: 'left 0.35s ease',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 8,
        }}
      >
        {/* Overhead HP + Shield + Rage */}
        <div style={{ width: 92, marginBottom: 2 }}>
          <div
            style={{
              height: 9,
              borderRadius: 99,
              background: 'rgba(20,12,6,0.65)',
              border: '1.5px solid #fff8e7',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div
              style={{
                width: `${pHpPct}%`,
                height: '100%',
                background: pHpPct > 30 ? 'linear-gradient(90deg, #40c057, #8ce99a)' : '#ff4d4f',
                transition: 'width 0.2s ease',
              }}
            />
            {playerShield > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: `${Math.min(100, (playerShield / Math.max(1, playerMaxHp)) * 100)}%`,
                  height: '100%',
                  background: 'rgba(51, 154, 240, 0.72)',
                }}
              />
            )}
          </div>
          {enemy && (
            <div
              style={{
                height: 4,
                marginTop: 2,
                borderRadius: 99,
                background: 'rgba(20,12,6,0.45)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, playerRagePct)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ffd43b, #ff922b)',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
          )}
          <div
            style={{
              fontSize: 10,
              fontWeight: 800,
              color: '#fff',
              textAlign: 'center',
              textShadow: '0 1px 3px rgba(0,0,0,0.85)',
              marginTop: 1,
            }}
          >
            {playerHp}/{playerMaxHp}
          </div>
        </div>

        {/* Floating Artifact Orb above Capy */}
        {artTpl && (
          <div
            className={`artifact-float ${castingActor === 'artifact' ? 'artifact-burst' : ''}`}
            style={{
              position: 'absolute',
              top: -8,
              right: -12,
              fontSize: 22,
              filter: 'drop-shadow(0 0 8px rgba(255,215,0,0.9))',
              zIndex: 9,
            }}
          >
            {artTpl.icon}
          </div>
        )}

        {/* Companions + Capybara Actor Row */}
        <div style={{ display: 'flex', alignItems: 'flex-end', position: 'relative' }}>
          {/* Companions cluster behind/beside Caby */}
          {(petTpl || heroTpls.length > 0) && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 3,
                marginRight: -10,
                marginBottom: 8,
                zIndex: 7,
              }}
            >
              {heroTpls.map((h) => (
                <CompanionMiniSprite
                  key={h.templateId}
                  icon={h.icon}
                  image={h.image}
                  casting={castingActor === 'hero'}
                  size={30}
                />
              ))}
              {petTpl && (
                <CompanionMiniSprite
                  icon={petTpl.icon}
                  image={petTpl.image}
                  casting={castingActor === 'pet'}
                  size={34}
                />
              )}
            </div>
          )}

          <div style={{ position: 'relative' }}>
            {/* Shield bubble around Caby */}
            {(playerShield > 0 || activeVfx === 'shield') && (
              <div className="vfx-shield-dome" />
            )}
            {/* Heal / Revive glow */}
            {(activeVfx === 'heal' || activeVfx === 'revive') && (
              <div className="vfx-heal-ring" />
            )}
            <CapyHeroSprite pose={playerPose} hasMount={Boolean(mount)} size={96} />
          </div>
        </div>
      </div>

      {/* ENEMY SIDE (during battle) */}
      {enemy && (
        <div
          className="actor-enter-right"
          style={{
            position: 'absolute',
            bottom: 18,
            right: '8%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            zIndex: 8,
          }}
        >
          {/* Enemy Name & HP Bar */}
          <div style={{ width: 96, marginBottom: 3 }}>
            <div
              style={{
                fontSize: 10.5,
                fontWeight: 800,
                color: '#fff',
                textAlign: 'center',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                textShadow: '0 1px 3px rgba(0,0,0,0.9)',
                marginBottom: 2,
              }}
            >
              {enemy.name}
            </div>
            <div
              style={{
                height: 9,
                borderRadius: 99,
                background: 'rgba(20,12,6,0.68)',
                border: '1.5px solid #ffd8d8',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${eHpPct}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #ff5252, #ff8a65)',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
            <div
              style={{
                fontSize: 10,
                fontWeight: 800,
                color: '#fff',
                textAlign: 'center',
                textShadow: '0 1px 3px rgba(0,0,0,0.85)',
                marginTop: 1,
              }}
            >
              {enemy.hp}/{enemy.maxHp}
            </div>
          </div>

          <EnemyActorSprite
            icon={enemy.icon}
            image={enemy.image}
            isBoss={enemy.isBoss}
            isElite={enemy.isElite}
            pose={enemyPose}
            size={88}
          />
        </div>
      )}

      {/* NON-BATTLE EVENT PROP (Angel / Devil / Chest / Campfire / Wheel / Merchant) */}
      {!enemy && eventProp && (
        <div
          className="actor-enter-right"
          style={{
            position: 'absolute',
            bottom: 28,
            right: '13%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            zIndex: 8,
          }}
        >
          <div
            className="event-prop-bob"
            style={{
              width: 78,
              height: 78,
              borderRadius: '50%',
              background:
                eventProp.type === 'angel'
                  ? 'radial-gradient(circle, #fff9db 0%, #ffd43b 100%)'
                  : eventProp.type === 'devil'
                    ? 'radial-gradient(circle, #e599f7 0%, #5f1875 100%)'
                    : 'radial-gradient(circle, #fff3bf 0%, #f59f00 100%)',
              border: '3px solid #fff8e7',
              boxShadow: '0 0 24px rgba(255, 212, 59, 0.75)',
              display: 'grid',
              placeItems: 'center',
              fontSize: 42,
            }}
          >
            {eventProp.icon}
          </div>
          <span
            style={{
              background: 'rgba(38, 22, 10, 0.82)',
              color: '#ffe066',
              fontSize: 11,
              fontWeight: 800,
              padding: '2px 9px',
              borderRadius: 999,
            }}
          >
            {eventProp.label}
          </span>
        </div>
      )}

      {/* COMBAT VFX LAYER */}
      {activeVfx === 'slash' && (
        <svg className="vfx-slash-enemy" viewBox="0 0 100 100">
          <path
            d="M15 80 Q50 15 88 22"
            fill="none"
            stroke="#fff9db"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M22 86 Q55 25 90 30"
            fill="none"
            stroke="#ffd43b"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      )}

      {activeVfx === 'crit_slash' && (
        <svg className="vfx-slash-enemy vfx-crit-scale" viewBox="0 0 120 120">
          <path d="M12 95 Q58 10 108 20" fill="none" stroke="#ff922b" strokeWidth="14" strokeLinecap="round" />
          <path d="M20 20 Q62 55 104 96" fill="none" stroke="#fff3bf" strokeWidth="10" strokeLinecap="round" />
        </svg>
      )}

      {activeVfx === 'enemy_slash' && (
        <svg className="vfx-slash-player" viewBox="0 0 100 100">
          <path d="M85 20 Q45 55 14 82" fill="none" stroke="#ff6b6b" strokeWidth="10" strokeLinecap="round" />
          <path d="M78 16 Q42 50 10 74" fill="none" stroke="#ffe3e3" strokeWidth="4" strokeLinecap="round" />
        </svg>
      )}

      {activeVfx === 'lightning' && (
        <svg className="vfx-lightning" viewBox="0 0 80 180">
          <polyline
            points="44,0 24,62 46,66 20,132 52,118 32,178"
            fill="none"
            stroke="#74c0fc"
            strokeWidth="11"
            strokeLinejoin="round"
          />
          <polyline
            points="44,0 24,62 46,66 20,132 52,118 32,178"
            fill="none"
            stroke="#ffffff"
            strokeWidth="4.5"
            strokeLinejoin="round"
          />
        </svg>
      )}

      {activeVfx === 'dagger' && (
        <>
          <div className="vfx-projectile" style={{ top: '54%' }}>🔪</div>
          <div className="vfx-projectile" style={{ top: '63%', animationDelay: '0.07s' }}>🔪</div>
        </>
      )}

      {activeVfx === 'fire' && (
        <div className="vfx-projectile" style={{ top: '54%', fontSize: 32 }}>🔥</div>
      )}

      {activeVfx === 'frost' && (
        <div className="vfx-projectile" style={{ top: '56%', fontSize: 30 }}>❄️</div>
      )}

      {/* FLOATING DAMAGE / CRIT / HEAL / DODGE POPUPS */}
      {popups.map((p) => (
        <div
          key={p.id}
          className={`damage-popup tone-${p.tone}`}
          style={{
            left: p.side === 'player' ? '23%' : '68%',
            top: '36%',
          }}
        >
          {p.text}
        </div>
      ))}
    </div>
  );
};
