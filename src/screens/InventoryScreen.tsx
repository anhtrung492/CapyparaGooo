import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Layers, Trash2 } from 'lucide-react';
import {
  EQUIP_SLOT_ICONS,
  EQUIP_SLOT_LABELS,
  EquipSlot,
  EquipmentItem,
  RARITY_COLORS,
  RARITY_LABELS,
  RARITY_ORDER,
} from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { EQUIPMENT_MAP } from '../data/equipment';
import { getEquipmentStats } from '../engine/stats';
import {
  findMergeGroups,
  formatNumber,
  getEquipmentDismantleValue,
  getEquipmentUpgradeCost,
  getNextRarity,
} from '../engine/economy';
import { sound } from '../engine/sound';

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'helmet', 'ring', 'necklace', 'boots'];

export const InventoryScreen: React.FC = () => {
  const inventory = usePlayerStore((s) => s.inventory);
  const equippedIds = usePlayerStore((s) => s.equippedIds);
  const currencies = usePlayerStore((s) => s.currencies);
  const equipItem = usePlayerStore((s) => s.equipItem);
  const unequipSlot = usePlayerStore((s) => s.unequipSlot);
  const upgradeEquipment = usePlayerStore((s) => s.upgradeEquipment);
  const dismantleEquipment = usePlayerStore((s) => s.dismantleEquipment);
  const mergeEquipmentGroup = usePlayerStore((s) => s.mergeEquipmentGroup);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'bag' | 'merge'>('bag');

  const mergeGroups = useMemo(() => findMergeGroups(inventory), [inventory]);

  const sortedInventory = useMemo(() => {
    return [...inventory].sort((a, b) => {
      const aEq = Object.values(equippedIds).includes(a.id) ? 1 : 0;
      const bEq = Object.values(equippedIds).includes(b.id) ? 1 : 0;
      if (aEq !== bEq) return bEq - aEq;
      const rDiff = RARITY_ORDER.indexOf(b.rarity) - RARITY_ORDER.indexOf(a.rarity);
      if (rDiff !== 0) return rDiff;
      return b.level - a.level;
    });
  }, [inventory, equippedIds]);

  const selectedItem: EquipmentItem | null =
    inventory.find((i) => i.id === selectedId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Equipped 6 Slots Grid */}
      <div className="rpg-card-warm">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 className="font-display" style={{ fontSize: 18 }}>
            🎒 Trang bị đang mặc
          </h2>
          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 700 }}>
            {inventory.length} món trong túi
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          {SLOTS.map((slot) => {
            const itemId = equippedIds[slot];
            const item = inventory.find((i) => i.id === itemId);
            const tpl = item ? EQUIPMENT_MAP[item.templateId] : null;
            const col = item ? RARITY_COLORS[item.rarity] : null;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (item) setSelectedId(item.id);
                }}
                className={
                  item?.rarity === 'mythic'
                    ? 'rarity-mythic'
                    : item?.rarity === 'legendary'
                      ? 'rarity-legendary'
                      : ''
                }
                style={{
                  borderRadius: 13,
                  border: `2px solid ${col ? col.border : '#d7be95'}`,
                  background: col ? col.bg : '#f6ead4',
                  padding: '8px 6px',
                  textAlign: 'center',
                  cursor: item ? 'pointer' : 'default',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                }}
              >
                <div style={{ fontSize: 24 }}>{tpl ? tpl.icon : EQUIP_SLOT_ICONS[slot]}</div>
                <div style={{ fontSize: 11, fontWeight: 800, color: col ? col.text : 'var(--ink-muted)' }}>
                  {tpl ? tpl.name : EQUIP_SLOT_LABELS[slot]}
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  {item ? `Lv.${item.level} · ${RARITY_LABELS[item.rarity]}` : 'Trống'}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-tabs: Bag vs Merge */}
      <div className="subtabs">
        <button
          type="button"
          className={`subtab ${viewMode === 'bag' ? 'active' : ''}`}
          onClick={() => {
            sound.playClick();
            setViewMode('bag');
          }}
        >
          Túi đồ ({inventory.length})
        </button>
        <button
          type="button"
          className={`subtab ${viewMode === 'merge' ? 'active' : ''}`}
          onClick={() => {
            sound.playClick();
            setViewMode('merge');
          }}
        >
          Ghép đồ 3→1 ({mergeGroups.length})
        </button>
      </div>

      {/* Selected Item Detail Panel */}
      {selectedItem && viewMode === 'bag' && (() => {
        const tpl = EQUIPMENT_MAP[selectedItem.templateId];
        if (!tpl) return null;
        const col = RARITY_COLORS[selectedItem.rarity];
        const eqStats = getEquipmentStats(selectedItem);
        const upgCost = getEquipmentUpgradeCost(selectedItem.level);
        const disVal = getEquipmentDismantleValue(selectedItem);
        const isEquipped = equippedIds[tpl.slot] === selectedItem.id;
        const canUpgrade =
          currencies.gold >= upgCost.gold && currencies.upgradeStones >= upgCost.stones;

        return (
          <div
            className="rpg-card"
            style={{
              borderColor: col.border,
              background: col.bg,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <div
                style={{
                  fontSize: 32,
                  width: 54,
                  height: 54,
                  borderRadius: 13,
                  background: '#fff',
                  border: `2px solid ${col.border}`,
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {tpl.icon}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 15 }}>{tpl.name}</strong>
                  <span className="pill" style={{ background: col.badge, color: '#fff' }}>
                    {RARITY_LABELS[selectedItem.rarity]}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 800 }}>Lv.{selectedItem.level}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {tpl.description}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>
                  ⚔️ +{eqStats.atk} · ❤️ +{eqStats.hp} · 🛡️ +{eqStats.def}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {isEquipped ? (
                <button
                  type="button"
                  className="btn-rpg btn-ghost btn-sm"
                  onClick={() => {
                    sound.playClick();
                    unequipSlot(tpl.slot);
                  }}
                >
                  Tháo ra
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-rpg btn-green btn-sm"
                  onClick={() => {
                    sound.playClick();
                    equipItem(selectedItem.id);
                  }}
                >
                  Mặc ngay
                </button>
              )}

              <button
                type="button"
                className="btn-rpg btn-orange btn-sm"
                disabled={!canUpgrade}
                onClick={() => {
                  sound.playTing();
                  upgradeEquipment(selectedItem.id);
                }}
              >
                <ArrowUpCircle size={14} /> Nâng cấp (🪙{formatNumber(upgCost.gold)} · 🪨{upgCost.stones})
              </button>

              {!isEquipped && (
                <button
                  type="button"
                  className="btn-rpg btn-red btn-sm"
                  onClick={() => {
                    sound.playClick();
                    dismantleEquipment(selectedItem.id);
                    setSelectedId(null);
                  }}
                >
                  <Trash2 size={13} /> Phân giải (+{disVal.stones}🪨)
                </button>
              )}
            </div>
          </div>
        );
      })()}

      {/* Bag Grid or Merge List */}
      {viewMode === 'bag' ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8,
          }}
        >
          {sortedInventory.map((item) => {
            const tpl = EQUIPMENT_MAP[item.templateId];
            if (!tpl) return null;
            const col = RARITY_COLORS[item.rarity];
            const isEquipped = Object.values(equippedIds).includes(item.id);
            const isSelected = selectedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  sound.playClick();
                  setSelectedId(item.id);
                }}
                className={
                  item.rarity === 'mythic'
                    ? 'rarity-mythic'
                    : item.rarity === 'legendary'
                      ? 'rarity-legendary'
                      : ''
                }
                style={{
                  position: 'relative',
                  borderRadius: 12,
                  border: `2px solid ${isSelected ? '#3c2614' : col.border}`,
                  background: col.bg,
                  padding: '8px 4px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  outline: isSelected ? '2px solid #ffd43b' : 'none',
                }}
              >
                {isEquipped && (
                  <span
                    style={{
                      position: 'absolute',
                      top: 2,
                      right: 2,
                      background: '#2b8a3e',
                      color: '#fff',
                      fontSize: 8.5,
                      fontWeight: 800,
                      padding: '1px 4px',
                      borderRadius: 6,
                    }}
                  >
                    MẶC
                  </span>
                )}
                <div style={{ fontSize: 24 }}>{tpl.icon}</div>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    color: col.text,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {tpl.name}
                </div>
                <div style={{ fontSize: 9.5, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  Lv.{item.level}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {mergeGroups.length === 0 ? (
            <div className="rpg-card" style={{ textAlign: 'center', padding: 20, color: 'var(--ink-muted)' }}>
              <Layers size={28} style={{ opacity: 0.5 }} />
              <div style={{ marginTop: 6, fontWeight: 700 }}>
                Chưa có 3 món giống nhau cùng độ hiếm để ghép!
              </div>
              <div style={{ fontSize: 12, marginTop: 3 }}>
                Hãy quay Rương Trang Bị ở mục Gacha để sưu tầm thêm.
              </div>
            </div>
          ) : (
            mergeGroups.map((g) => {
              const tpl = EQUIPMENT_MAP[g.templateId];
              const nextR = getNextRarity(g.rarity);
              if (!tpl || !nextR) return null;
              const curCol = RARITY_COLORS[g.rarity];
              const nextCol = RARITY_COLORS[nextR];
              return (
                <div
                  key={g.key}
                  className="rpg-card"
                  style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        fontSize: 24,
                        width: 44,
                        height: 44,
                        borderRadius: 11,
                        background: curCol.bg,
                        border: `2px solid ${curCol.border}`,
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      {tpl.icon}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                        {tpl.name} (x{g.items.length})
                      </div>
                      <div style={{ fontSize: 11.5, fontWeight: 700 }}>
                        <span style={{ color: curCol.text }}>{RARITY_LABELS[g.rarity]}</span> →{' '}
                        <span style={{ color: nextCol.text }}>{RARITY_LABELS[nextR]}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-rpg btn-purple btn-sm"
                    onClick={() => {
                      sound.playTing();
                      mergeEquipmentGroup([g.items[0].id, g.items[1].id, g.items[2].id]);
                    }}
                  >
                    Ghép 3→1
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
