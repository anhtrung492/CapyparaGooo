import React, { useState } from 'react';
import { ArrowUpCircle, Star } from 'lucide-react';
import {
  CompanionCategory,
  RARITY_COLORS,
  RARITY_LABELS,
} from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { COMPANION_TEMPLATES, RELIC_TEMPLATES } from '../data/companions';
import { getCompanionStats } from '../engine/stats';
import {
  canStarUpCompanion,
  formatNumber,
  getCompanionStarUpShards,
  getCompanionUpgradeCost,
} from '../engine/economy';
import { sound } from '../engine/sound';

type CompTab = CompanionCategory | 'relic';

export const CompanionsScreen: React.FC = () => {
  const [tab, setTab] = useState<CompTab>('pet');
  const companions = usePlayerStore((s) => s.companions);
  const currencies = usePlayerStore((s) => s.currencies);
  const equippedPetId = usePlayerStore((s) => s.equippedPetId);
  const equippedHeroIds = usePlayerStore((s) => s.equippedHeroIds);
  const equippedMountId = usePlayerStore((s) => s.equippedMountId);
  const equippedArtifactId = usePlayerStore((s) => s.equippedArtifactId);
  const ownedRelics = usePlayerStore((s) => s.ownedRelics);

  const equipCompanion = usePlayerStore((s) => s.equipCompanion);
  const unequipCompanion = usePlayerStore((s) => s.unequipCompanion);
  const upgradeCompanion = usePlayerStore((s) => s.upgradeCompanion);
  const starUpCompanion = usePlayerStore((s) => s.starUpCompanion);

  const isEquipped = (id: string) =>
    id === equippedPetId ||
    id === equippedMountId ||
    id === equippedArtifactId ||
    equippedHeroIds.includes(id);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Squad Overview */}
      <div className="rpg-card-warm">
        <div className="font-display" style={{ fontSize: 17, marginBottom: 6 }}>
          🐾 Đội hình xuất chiến
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 5, textAlign: 'center' }}>
          <SquadBadge label="Thú cưng" id={equippedPetId} />
          <SquadBadge label="Anh hùng 1" id={equippedHeroIds[0] ?? null} />
          <SquadBadge label="Anh hùng 2" id={equippedHeroIds[1] ?? null} />
          <SquadBadge label="Thú cưỡi" id={equippedMountId} />
          <SquadBadge label="Thần khí" id={equippedArtifactId} />
        </div>
      </div>

      {/* Category tabs */}
      <div className="subtabs">
        {(
          [
            ['pet', '🐣 Thú cưng'],
            ['hero', '🛡️ Anh hùng'],
            ['mount', '🦌 Thú cưỡi'],
            ['artifact', '🔮 Thần khí'],
            ['relic', '🏺 Cổ vật'],
          ] as [CompTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`subtab ${tab === id ? 'active' : ''}`}
            onClick={() => {
              sound.playClick();
              setTab(id);
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'relic' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', padding: '0 4px' }}>
            Sưu tầm cổ vật bằng cách chinh phục các Chương phiêu lưu để cộng chỉ số vĩnh viễn! ({ownedRelics.length}/{RELIC_TEMPLATES.length})
          </div>
          {RELIC_TEMPLATES.map((relic) => {
            const owned = ownedRelics.includes(relic.id);
            const col = RARITY_COLORS[relic.rarity];
            return (
              <div
                key={relic.id}
                className="rpg-card"
                style={{
                  opacity: owned ? 1 : 0.58,
                  borderColor: owned ? col.border : '#d7be95',
                  background: owned ? col.bg : '#f4ece0',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    fontSize: 30,
                    width: 50,
                    height: 50,
                    borderRadius: 13,
                    background: '#fff',
                    border: `2px solid ${col.border}`,
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  {relic.icon}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 14 }}>{relic.name}</strong>
                    <span className="pill" style={{ background: col.badge, color: '#fff' }}>
                      {owned ? 'Đã sở hữu' : 'Chưa mở'}
                    </span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                    {relic.description}
                  </div>
                  <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 3 }}>
                    ⚔️ +{relic.atkBonus} · ❤️ +{relic.hpBonus} · 🛡️ +{relic.defBonus}
                    {relic.critBonus ? ` · 🎯 +${Math.round(relic.critBonus * 100)}%` : ''}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {COMPANION_TEMPLATES.filter((c) => c.category === tab).map((tpl) => {
            const owned = companions[tpl.templateId];
            const rarity = owned?.rarity ?? tpl.baseRarity;
            const col = RARITY_COLORS[rarity];
            const stats = owned ? getCompanionStats(owned) : null;
            const upgCost = owned ? getCompanionUpgradeCost(owned.level) : null;
            const starNeed = owned ? getCompanionStarUpShards(owned.stars) : 0;
            const equipped = isEquipped(tpl.templateId);

            return (
              <div
                key={tpl.templateId}
                className={`rpg-card ${
                  owned && rarity === 'mythic'
                    ? 'rarity-mythic'
                    : owned && rarity === 'legendary'
                      ? 'rarity-legendary'
                      : ''
                }`}
                style={{
                  opacity: owned ? 1 : 0.62,
                  borderColor: owned ? col.border : '#d7be95',
                  background: owned ? col.bg : '#f4ece0',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: 14,
                      background: '#fff',
                      border: `2px solid ${col.border}`,
                      overflow: 'hidden',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: 32,
                      flexShrink: 0,
                    }}
                  >
                    {tpl.image ? (
                      <img
                        src={tpl.image}
                        alt={tpl.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      tpl.icon
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14.5 }}>{tpl.name}</strong>
                      <span className="pill" style={{ background: col.badge, color: '#fff' }}>
                        {RARITY_LABELS[rarity]}
                      </span>
                      {owned && (
                        <span style={{ fontSize: 12, fontWeight: 800, color: '#e67700' }}>
                          {'★'.repeat(owned.stars)} Lv.{owned.level}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                      <strong>{tpl.skillName}:</strong> {tpl.skillDesc}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 3 }}>
                      ⚔️ {stats ? stats.atk : tpl.baseAtk} · ❤️ {stats ? stats.hp : tpl.baseHp} · 🛡️{' '}
                      {stats ? stats.def : tpl.baseDef} · ⚡ +{stats ? stats.speed : tpl.baseSpeed} Tốc
                    </div>
                  </div>
                </div>

                {owned ? (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    {equipped ? (
                      <button
                        type="button"
                        className="btn-rpg btn-ghost btn-sm"
                        onClick={() => {
                          sound.playClick();
                          unequipCompanion(tpl.templateId);
                        }}
                      >
                        Nghỉ ngơi
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn-rpg btn-green btn-sm"
                        onClick={() => {
                          sound.playClick();
                          equipCompanion(tpl.templateId);
                        }}
                      >
                        Xuất chiến
                      </button>
                    )}

                    {upgCost && (
                      <button
                        type="button"
                        className="btn-rpg btn-orange btn-sm"
                        disabled={
                          currencies.gold < upgCost.gold ||
                          currencies.upgradeStones < upgCost.stones
                        }
                        onClick={() => {
                          sound.playTing();
                          upgradeCompanion(tpl.templateId);
                        }}
                      >
                        <ArrowUpCircle size={13} /> Lv+ (🪙{formatNumber(upgCost.gold)} · 🪨{upgCost.stones})
                      </button>
                    )}

                    {owned.stars < 5 && (
                      <button
                        type="button"
                        className="btn-rpg btn-gold btn-sm"
                        disabled={!canStarUpCompanion(owned)}
                        onClick={() => {
                          sound.playTing();
                          starUpCompanion(tpl.templateId);
                        }}
                      >
                        <Star size={13} /> Nâng sao ({owned.shards}/{starNeed})
                      </button>
                    )}
                  </div>
                ) : (
                  <div style={{ fontSize: 11.5, fontStyle: 'italic', color: 'var(--ink-muted)' }}>
                    Chưa sở hữu — Chiêu mộ tại Gacha hoặc nhận qua sự kiện!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const SquadBadge: React.FC<{ label: string; id: string | null }> = ({ label, id }) => {
  const tpl = id ? COMPANION_TEMPLATES.find((c) => c.templateId === id) : null;
  return (
    <div
      style={{
        background: tpl ? '#fff9ed' : '#f1e4ca',
        border: `1.5px solid ${tpl ? '#d4a66a' : '#d6c19c'}`,
        borderRadius: 10,
        padding: '5px 3px',
      }}
    >
      <div style={{ fontSize: 20, height: 24, display: 'grid', placeItems: 'center' }}>
        {tpl ? tpl.icon : '➕'}
      </div>
      <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--ink-muted)' }}>{label}</div>
    </div>
  );
};
