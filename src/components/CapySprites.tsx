import React from 'react';

export type SpritePose =
  | 'idle'
  | 'walk'
  | 'attack'
  | 'hit'
  | 'dodge'
  | 'cast'
  | 'victory'
  | 'defeat';

interface CapySpriteProps {
  pose?: SpritePose;
  hasMount?: boolean;
  mountIcon?: string;
  size?: number;
}

/**
 * Animated hand-crafted chibi Capybara adventurer sprite with blinking eyes,
 * bouncing yuzu orange, fluttering scarf, stepping legs, and swinging sword.
 */
export const CapyHeroSprite: React.FC<CapySpriteProps> = ({
  pose = 'idle',
  hasMount = false,
  size = 96,
}) => {
  const poseClass = `sprite-capy pose-${pose}`;
  return (
    <div
      className={poseClass}
      style={{
        width: size,
        height: size,
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <svg
        viewBox="0 0 120 120"
        width={size}
        height={size}
        style={{ overflow: 'visible' }}
        aria-label="Capybara Dũng Sĩ"
      >
        {/* Ground shadow */}
        <ellipse
          cx="58"
          cy="108"
          rx={pose === 'dodge' ? 22 : 31}
          ry="7"
          fill="rgba(35, 25, 10, 0.28)"
          className="sprite-shadow"
        />

        {/* Optional cute tortoise/mount platform */}
        {hasMount && (
          <g className="mount-layer" transform="translate(0, 6)">
            <ellipse cx="58" cy="94" rx="34" ry="14" fill="#4f9d53" stroke="#3b2312" strokeWidth="3.2" />
            <path d="M32 94 Q58 76 84 94" fill="#6cc067" stroke="#3b2312" strokeWidth="2.5" />
            <circle cx="94" cy="91" r="8" fill="#81c784" stroke="#3b2312" strokeWidth="2.8" />
            <circle cx="97" cy="89" r="1.8" fill="#2b190c" />
          </g>
        )}

        {/* Main bouncing body group */}
        <g className="capy-body-group" transform={hasMount ? 'translate(0, -14)' : undefined}>
          {/* Back legs */}
          <rect
            x="34"
            y="84"
            width="12"
            height="19"
            rx="6"
            fill="#8d5832"
            stroke="#3b2312"
            strokeWidth="3"
            className="capy-leg-back"
          />
          <rect
            x="68"
            y="84"
            width="12"
            height="19"
            rx="6"
            fill="#8d5832"
            stroke="#3b2312"
            strokeWidth="3"
            className="capy-leg-front"
          />

          {/* Fluttering red scarf tail */}
          <path
            d="M34 64 Q16 58 10 68 Q18 75 34 72 Z"
            fill="#e53935"
            stroke="#3b2312"
            strokeWidth="2.8"
            className="capy-scarf-tail"
          />

          {/* Chubby round Capybara body */}
          <ellipse
            cx="57"
            cy="72"
            rx="31"
            ry="24"
            fill="#b67a48"
            stroke="#3b2312"
            strokeWidth="3.4"
          />
          {/* Soft cream belly highlight */}
          <ellipse cx="62" cy="78" rx="18" ry="12" fill="#d39b6a" opacity="0.65" />

          {/* Front legs */}
          <rect
            x="43"
            y="86"
            width="12"
            height="19"
            rx="6"
            fill="#9d643a"
            stroke="#3b2312"
            strokeWidth="3"
            className="capy-leg-front"
          />
          <rect
            x="76"
            y="86"
            width="12"
            height="19"
            rx="6"
            fill="#9d643a"
            stroke="#3b2312"
            strokeWidth="3"
            className="capy-leg-back"
          />

          {/* Red adventurer scarf wrap */}
          <path
            d="M36 62 Q58 72 82 62 Q84 69 78 72 Q58 80 38 71 Z"
            fill="#ef4444"
            stroke="#3b2312"
            strokeWidth="2.8"
          />

          {/* Cute Capybara Head */}
          <g className="capy-head">
            {/* Ears */}
            <ellipse
              cx="46"
              cy="32"
              rx="6.5"
              ry="8"
              fill="#9d643a"
              stroke="#3b2312"
              strokeWidth="3"
              className="capy-ear"
            />
            <ellipse
              cx="74"
              cy="31"
              rx="6.5"
              ry="8"
              fill="#9d643a"
              stroke="#3b2312"
              strokeWidth="3"
            />

            {/* Snout & head shape */}
            <rect
              x="40"
              y="30"
              width="48"
              height="36"
              rx="17"
              fill="#c58854"
              stroke="#3b2312"
              strokeWidth="3.4"
            />
            {/* Darker snout muzzle */}
            <ellipse cx="80" cy="50" rx="11" ry="10" fill="#a66c3e" />
            {/* Cute nose & chill smile */}
            <ellipse cx="84" cy="46" rx="3.4" ry="2.4" fill="#3b2312" />
            <path
              d="M78 54 Q82 58 86 54"
              fill="none"
              stroke="#3b2312"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            {/* Rosy cheek */}
            <ellipse cx="67" cy="53" rx="4.5" ry="2.8" fill="#ff8a80" opacity="0.7" />

            {/* Expressive eyes (chill happy / fierce on attack / X on defeat) */}
            {pose === 'defeat' ? (
              <g stroke="#3b2312" strokeWidth="2.6" strokeLinecap="round">
                <line x1="62" y1="41" x2="68" y2="47" />
                <line x1="68" y1="41" x2="62" y2="47" />
              </g>
            ) : pose === 'attack' || pose === 'cast' ? (
              <g>
                <ellipse cx="65" cy="44" rx="3.5" ry="4" fill="#2a170a" />
                <circle cx="66.2" cy="42.5" r="1.2" fill="#fff" />
                <line x1="60" y1="38" x2="70" y2="41" stroke="#3b2312" strokeWidth="2.6" strokeLinecap="round" />
              </g>
            ) : (
              <g className="capy-eye">
                <ellipse cx="65" cy="44" rx="3.2" ry="3.5" fill="#2a170a" />
                <circle cx="66.2" cy="42.8" r="1.1" fill="#fff" />
              </g>
            )}

            {/* Signature Yuzu Orange bouncing on head! */}
            <g className="capy-orange">
              <circle
                cx="61"
                cy="21"
                r="10.5"
                fill="#ff9800"
                stroke="#3b2312"
                strokeWidth="2.8"
              />
              <circle cx="57" cy="18" r="2.6" fill="#ffd54f" opacity="0.8" />
              <path
                d="M61 11 Q68 4 72 10 Q66 14 61 11 Z"
                fill="#43a047"
                stroke="#255d27"
                strokeWidth="1.8"
              />
            </g>
          </g>

          {/* Swinging Sword & Buckler */}
          <g className="capy-weapon" transform="translate(82, 54)">
            {/* Blade */}
            <path
              d="M4 12 L24 -16 L30 -12 L10 16 Z"
              fill="#e9f2ff"
              stroke="#3b2312"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <line x1="8" y1="12" x2="25" y2="-11" stroke="#90caf9" strokeWidth="2" />
            {/* Crossguard & handle */}
            <rect
              x="-2"
              y="10"
              width="16"
              height="5"
              rx="2.5"
              transform="rotate(35 6 12)"
              fill="#f5b400"
              stroke="#3b2312"
              strokeWidth="2.2"
            />
            <rect
              x="-4"
              y="15"
              width="6"
              height="10"
              rx="2"
              transform="rotate(35 0 18)"
              fill="#7a4b23"
              stroke="#3b2312"
              strokeWidth="2.2"
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

interface EnemySpriteProps {
  icon: string;
  image?: string;
  isBoss?: boolean;
  isElite?: boolean;
  pose?: SpritePose;
  size?: number;
}

/**
 * Animated enemy/boss actor with breathing squash, lunge, hit flash, and defeat pop.
 */
export const EnemyActorSprite: React.FC<EnemySpriteProps> = ({
  icon,
  image,
  isBoss = false,
  isElite = false,
  pose = 'idle',
  size = 92,
}) => {
  const actualSize = isBoss ? Math.round(size * 1.18) : size;
  return (
    <div
      className={`sprite-enemy pose-${pose}`}
      style={{
        width: actualSize,
        height: actualSize,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Ground shadow */}
      <div
        style={{
          position: 'absolute',
          bottom: 2,
          width: actualSize * 0.68,
          height: 12,
          borderRadius: '50%',
          background: isBoss ? 'rgba(180, 30, 15, 0.36)' : 'rgba(35, 25, 10, 0.26)',
        }}
      />

      {/* Boss / Elite glowing aura ring */}
      {(isBoss || isElite) && (
        <div
          className="enemy-aura"
          style={{
            position: 'absolute',
            inset: 4,
            borderRadius: '50%',
            border: `2.5px dashed ${isBoss ? '#ff5722' : '#ab47bc'}`,
            boxShadow: isBoss
              ? '0 0 22px rgba(255, 87, 34, 0.55)'
              : '0 0 16px rgba(171, 71, 188, 0.45)',
          }}
        />
      )}

      {image ? (
        <div
          style={{
            width: actualSize * 0.84,
            height: actualSize * 0.84,
            borderRadius: '50%',
            overflow: 'hidden',
            border: `3px solid ${isBoss ? '#ff7043' : '#fff3d6'}`,
            boxShadow: '0 8px 18px rgba(0,0,0,0.3)',
            background: '#3d1c14',
            position: 'relative',
          }}
        >
          <img
            src={image}
            alt="Boss"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      ) : (
        <div
          style={{
            width: actualSize * 0.78,
            height: actualSize * 0.78,
            borderRadius: '50%',
            background: isBoss
              ? 'radial-gradient(circle, #ffab91 0%, #c62828 100%)'
              : isElite
                ? 'radial-gradient(circle, #e1bee7 0%, #6a1b9a 100%)'
                : 'radial-gradient(circle, #fff8e1 0%, #ffe0b2 100%)',
            border: `3px solid ${isBoss ? '#ffd54f' : isElite ? '#ce93d8' : '#7a4b23'}`,
            display: 'grid',
            placeItems: 'center',
            fontSize: isBoss ? 48 : 42,
            boxShadow: '0 8px 16px rgba(0,0,0,0.24)',
          }}
        >
          <span style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.22))' }}>{icon}</span>
        </div>
      )}
    </div>
  );
};

interface CompanionMiniSpriteProps {
  icon: string;
  image?: string;
  casting?: boolean;
  label?: string;
  size?: number;
}

export const CompanionMiniSprite: React.FC<CompanionMiniSpriteProps> = ({
  icon,
  image,
  casting = false,
  size = 40,
}) => (
  <div
    className={`companion-bob ${casting ? 'companion-cast' : ''}`}
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      border: `2px solid ${casting ? '#ffd43b' : '#fff7e6'}`,
      background: '#fff3d6',
      overflow: 'hidden',
      display: 'grid',
      placeItems: 'center',
      fontSize: Math.round(size * 0.56),
      boxShadow: casting
        ? '0 0 16px #ffd43b, 0 4px 10px rgba(0,0,0,0.3)'
        : '0 4px 8px rgba(0,0,0,0.22)',
      flexShrink: 0,
    }}
  >
    {image ? (
      <img src={image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    ) : (
      icon
    )}
  </div>
);
