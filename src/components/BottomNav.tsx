import React from 'react';
import {
  Home,
  Backpack,
  Sparkles,
  Users,
  Castle,
  ShoppingBag,
} from 'lucide-react';
import { ScreenTab } from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { GEM_PACKS } from '../data/shop';
import { sound } from '../engine/sound';

const NAV_ITEMS: {
  id: ScreenTab;
  label: string;
  Icon: React.FC<{ size?: number }>;
}[] = [
  { id: 'home', label: 'Trang chủ', Icon: Home },
  { id: 'inventory', label: 'Túi đồ', Icon: Backpack },
  { id: 'companions', label: 'Đồng hành', Icon: Users },
  { id: 'gacha', label: 'Gacha', Icon: Sparkles },
  { id: 'modes', label: 'Chế độ', Icon: Castle },
  { id: 'shop', label: 'Nạp', Icon: ShoppingBag },
];

export const BottomNav: React.FC = () => {
  const activeTab = usePlayerStore((s) => s.activeTab);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const activeRun = usePlayerStore((s) => s.activeRun);
  const usedFirstDoubleIds = usePlayerStore((s) => s.usedFirstDoubleIds);
  const firstTopUpUnlocked = usePlayerStore((s) => s.firstTopUpUnlocked);
  const firstTopUpClaimed = usePlayerStore((s) => s.firstTopUpClaimed);

  const hasDoubleLeft = GEM_PACKS.some((p) => !usedFirstDoubleIds.includes(p.id));
  const hasShopBadge = (firstTopUpUnlocked && !firstTopUpClaimed) || hasDoubleLeft;

  return (
    <nav
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(6, 1fr)',
        background: 'linear-gradient(180deg, #5a361a 0%, #3d220e 100%)',
        borderTop: '2.5px solid #c48a47',
        padding: '6px 4px max(8px, env(safe-area-inset-bottom))',
        gap: 3,
        zIndex: 20,
      }}
    >
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id || (id === 'home' && activeTab === 'adventure');
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              sound.playClick();
              if (id === 'home' && activeRun) {
                setActiveTab('adventure');
              } else {
                setActiveTab(id);
              }
            }}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              padding: '6px 2px',
              borderRadius: 11,
              border: isActive ? '1.5px solid #ffd43b' : '1.5px solid transparent',
              background: isActive
                ? 'linear-gradient(180deg, #8c5324 0%, #633815 100%)'
                : 'transparent',
              color: isActive ? '#ffe066' : '#e6cfb3',
              cursor: 'pointer',
              transition: 'all 0.14s ease',
            }}
          >
            <Icon size={18} />
            <span style={{ fontSize: 10.5, fontWeight: 700, lineHeight: 1.1 }}>{label}</span>
            {id === 'shop' && hasShopBadge && (
              <span
                style={{
                  position: 'absolute',
                  top: 1,
                  right: 3,
                  background: '#ff3b30',
                  color: '#fff',
                  fontSize: 8.5,
                  fontWeight: 800,
                  padding: '1px 4px',
                  borderRadius: 999,
                  border: '1px solid #ffd43b',
                }}
              >
                {firstTopUpUnlocked && !firstTopUpClaimed ? 'QUÀ' : 'x2'}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
};
