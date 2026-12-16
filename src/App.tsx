import React, { useEffect, useState } from 'react';
import { usePlayerStore } from './store/playerStore';
import { sound } from './engine/sound';
import { TopCurrencyBar } from './components/TopCurrencyBar';
import { BottomNav } from './components/BottomNav';
import { TopUpCheckoutModal } from './components/TopUpCheckoutModal';
import {
  FirstTopUpModal,
  LimitedOfferPopup,
  MailModal,
  QuestsLoginModal,
  SettingsDevModal,
} from './components/Modals';
import { HomeScreen } from './screens/HomeScreen';
import { AdventureScreen } from './screens/AdventureScreen';
import { GachaScreen } from './screens/GachaScreen';
import { InventoryScreen } from './screens/InventoryScreen';
import { CompanionsScreen } from './screens/CompanionsScreen';
import { ModesScreen } from './screens/ModesScreen';
import { ShopScreen } from './screens/ShopScreen';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            color: '#fff6e4',
            textAlign: 'center',
          }}
        >
          <div className="rpg-card" style={{ maxWidth: 360, color: '#3c2614' }}>
            <h2 className="font-display">Ui, có lỗi nhỏ xảy ra!</h2>
            <p style={{ fontSize: 12.5, wordBreak: 'break-word' }}>
              {this.state.error.message}
            </p>
            <button
              type="button"
              className="btn-rpg btn-orange"
              onClick={() => window.location.reload()}
            >
              Tải lại game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  const activeTab = usePlayerStore((s) => s.activeTab);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);
  const checkoutPack = usePlayerStore((s) => s.checkoutPack);
  const closeCheckout = usePlayerStore((s) => s.closeCheckout);
  const toasts = usePlayerStore((s) => s.toasts);
  const syncRealTime = usePlayerStore((s) => s.syncRealTime);
  const soundMuted = usePlayerStore((s) => s.soundMuted);

  const [showMail, setShowMail] = useState(false);
  const [showQuests, setShowQuests] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showFirstTopUp, setShowFirstTopUp] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState<'gems' | 'vip'>('gems');

  useEffect(() => {
    sound.muted = soundMuted;
  }, [soundMuted]);

  useEffect(() => {
    syncRealTime();
    const timer = window.setInterval(syncRealTime, 15_000);
    return () => window.clearInterval(timer);
  }, [syncRealTime]);

  const openVipTab = () => {
    setShopInitialTab('vip');
    setActiveTab('shop');
  };

  return (
    <ErrorBoundary>
      <div className="app-backdrop">
      <div className="phone-frame">
        <div className="landscape-hint">
          📱 Xoay dọc điện thoại để trải nghiệm Capy Phiêu Lưu tốt nhất nhé!
        </div>
        <TopCurrencyBar
          onOpenMail={() => setShowMail(true)}
          onOpenSettings={() => setShowSettings(true)}
          onOpenVip={openVipTab}
        />

        <main className="screen-scroll">
          {activeTab === 'home' && (
            <HomeScreen
              onOpenQuests={() => setShowQuests(true)}
              onOpenFirstTopUp={() => setShowFirstTopUp(true)}
            />
          )}
          {activeTab === 'adventure' && <AdventureScreen />}
          {activeTab === 'inventory' && <InventoryScreen />}
          {activeTab === 'companions' && <CompanionsScreen />}
          {activeTab === 'gacha' && <GachaScreen />}
          {activeTab === 'modes' && <ModesScreen />}
          {activeTab === 'shop' && (
            <ShopScreen key={shopInitialTab} initialTab={shopInitialTab} />
          )}
        </main>

        <BottomNav />

        {/* Toast Stack */}
        {toasts.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: 86,
              left: 12,
              right: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
              pointerEvents: 'none',
              zIndex: 80,
            }}
          >
            {toasts.map((t) => (
              <div
                key={t.id}
                style={{
                  padding: '8px 12px',
                  borderRadius: 12,
                  fontSize: 12.5,
                  fontWeight: 700,
                  textAlign: 'center',
                  boxShadow: '0 6px 18px rgba(0,0,0,0.28)',
                  color: '#fff',
                  background:
                    t.tone === 'error'
                      ? 'rgba(201, 42, 42, 0.94)'
                      : t.tone === 'gold'
                        ? 'linear-gradient(90deg, rgba(217,119,6,0.96), rgba(180,83,9,0.96))'
                        : t.tone === 'success'
                          ? 'rgba(43, 138, 62, 0.94)'
                          : 'rgba(60, 38, 20, 0.92)',
                  border: '1.5px solid rgba(255,255,255,0.28)',
                }}
              >
                {t.text}
              </div>
            ))}
          </div>
        )}

        {/* Modals */}
        {showMail && <MailModal onClose={() => setShowMail(false)} />}
        {showQuests && <QuestsLoginModal onClose={() => setShowQuests(false)} />}
        {showSettings && <SettingsDevModal onClose={() => setShowSettings(false)} />}
        {showFirstTopUp && (
          <FirstTopUpModal
            onClose={() => setShowFirstTopUp(false)}
            onGoShop={() => {
              setShopInitialTab('gems');
              setActiveTab('shop');
            }}
          />
        )}
        <LimitedOfferPopup />
        {checkoutPack && (
          <TopUpCheckoutModal pack={checkoutPack} onClose={closeCheckout} />
        )}
      </div>
    </div>
    </ErrorBoundary>
  );
};

export default App;
