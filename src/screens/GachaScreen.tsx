import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { History, Info, Sparkles, X } from 'lucide-react';
import {
  BannerType,
  GachaPullResult,
  RARITY_COLORS,
  RARITY_LABELS,
  RARITY_ORDER,
  Rarity,
} from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import {
  BANNER_CONFIGS,
  EPIC_PITY_THRESHOLD,
  GENEROUS_GACHA_RATES,
  HARD_PITY_THRESHOLD,
  NORMAL_GACHA_RATES,
  SOFT_PITY_START,
  getDiscountedGemCost,
} from '../engine/gacha';
import { getVipConfigForTotalVnd } from '../engine/topup';
import { sound } from '../engine/sound';

const BANNERS: BannerType[] = ['equipment', 'pet', 'hero', 'event'];

function getHighestRarity(results: GachaPullResult[]): Rarity {
  return results.reduce<Rarity>((best, item) => {
    return RARITY_ORDER.indexOf(item.rarity) > RARITY_ORDER.indexOf(best)
      ? item.rarity
      : best;
  }, 'common');
}

export const GachaScreen: React.FC = () => {
  const [banner, setBanner] = useState<BannerType>('equipment');
  const [showRates, setShowRates] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [revealResults, setRevealResults] = useState<GachaPullResult[] | null>(null);
  const [openingAnim, setOpeningAnim] = useState(false);

  const currencies = usePlayerStore((s) => s.currencies);
  const pityMap = usePlayerStore((s) => s.pity);
  const history = usePlayerStore((s) => s.gachaHistory);
  const totalTopUpVnd = usePlayerStore((s) => s.totalTopUpVnd);
  const generousGacha = usePlayerStore((s) => s.dev.generousGacha);
  const pullGacha = usePlayerStore((s) => s.pullGacha);
  const pushToast = usePlayerStore((s) => s.pushToast);
  const setActiveTab = usePlayerStore((s) => s.setActiveTab);

  const cfg = BANNER_CONFIGS[banner];
  const pity = pityMap[banner];
  const vip = getVipConfigForTotalVnd(totalTopUpVnd);
  const ticketCount = currencies[cfg.currencyKey];

  const singleGemCost = getDiscountedGemCost(cfg.gemCostSingle, vip.gachaDiscountPct);
  const tenGemCost = getDiscountedGemCost(cfg.gemCostTen, vip.gachaDiscountPct);

  useEffect(() => {
    if (!openingAnim || !revealResults) return;
    const best = getHighestRarity(revealResults);
    const t = window.setTimeout(() => {
      setOpeningAnim(false);
      sound.playGachaOpen(best);
      if (best === 'legendary' || best === 'mythic') {
        confetti({
          particleCount: best === 'mythic' ? 110 : 65,
          spread: 75,
          origin: { y: 0.55 },
          colors:
            best === 'mythic'
              ? ['#ff1744', '#ffd740', '#ff6d00', '#ffffff']
              : ['#ffa000', '#ffd54f', '#fff8e1'],
        });
      }
    }, 850);
    return () => window.clearTimeout(t);
  }, [openingAnim, revealResults]);

  const handlePull = (count: 1 | 10, useGems: boolean) => {
    sound.playClick();
    const res = pullGacha(banner, count, useGems);
    if (!res.ok) {
      pushToast(res.error ?? 'Không đủ tài nguyên!', 'error');
      return;
    }
    if (res.results) {
      setRevealResults(res.results);
      setOpeningAnim(true);
    }
  };

  const skipRevealAnim = () => {
    if (!revealResults) return;
    setOpeningAnim(false);
    sound.playGachaOpen(getHighestRarity(revealResults));
  };

  const rates = generousGacha ? GENEROUS_GACHA_RATES : NORMAL_GACHA_RATES;
  const bestRevealRarity = revealResults ? getHighestRarity(revealResults) : 'common';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Banner Selector */}
      <div className="subtabs">
        {BANNERS.map((b) => {
          const bc = BANNER_CONFIGS[b];
          return (
            <button
              key={b}
              type="button"
              className={`subtab ${banner === b ? 'active' : ''}`}
              onClick={() => {
                sound.playClick();
                setBanner(b);
              }}
            >
              {bc.icon} {b === 'equipment' ? 'Trang bị' : b === 'pet' ? 'Thú cưng' : b === 'hero' ? 'Anh hùng' : 'Sự kiện'}
            </button>
          );
        })}
      </div>

      {/* Main Banner Visual Card */}
      <div
        style={{
          position: 'relative',
          borderRadius: 20,
          overflow: 'hidden',
          border: `2.5px solid ${cfg.accentColor}`,
          background: `linear-gradient(155deg, #2d1b36 0%, ${cfg.accentColor} 100%)`,
          color: '#fff',
          padding: 14,
          boxShadow: '0 10px 24px rgba(45,27,54,0.32)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <span
              className="pill"
              style={{ background: 'rgba(0,0,0,0.38)', color: '#ffe066', border: '1px solid #ffd43b' }}
            >
              {generousGacha ? '🌟 Tỉ lệ Hào Phóng (Dev)' : '✨ Có bảo hiểm 10 & 80'}
            </span>
            <h2 className="font-display" style={{ fontSize: 21, marginTop: 4, lineHeight: 1.15 }}>
              {cfg.name}
            </h2>
            <div style={{ fontSize: 12, opacity: 0.9 }}>{cfg.subtitle}</div>
          </div>

          <div style={{ display: 'flex', gap: 5 }}>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowRates(true);
              }}
              style={{
                background: 'rgba(0,0,0,0.35)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: 9,
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <Info size={13} /> Tỉ lệ
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowHistory(true);
              }}
              style={{
                background: 'rgba(0,0,0,0.35)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: 9,
                padding: '6px 8px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              <History size={13} /> Lịch sử
            </button>
          </div>
        </div>

        {/* Center Chest Artwork */}
        <div style={{ display: 'flex', justifyContent: 'center', margin: '12px 0' }}>
          <div
            className="float-gentle"
            style={{
              width: 132,
              height: 132,
              borderRadius: 22,
              overflow: 'hidden',
              border: '3px solid #ffe066',
              boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
            }}
          >
            <img
              src={
                banner === 'pet'
                  ? 'assets/pet-duck.jpg'
                  : banner === 'hero'
                    ? 'assets/hero-shiba.jpg'
                    : 'assets/chest-gacha.jpg'
              }
              alt={cfg.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        </div>

        {/* Pity Trackers */}
        <div
          style={{
            background: 'rgba(0,0,0,0.34)',
            borderRadius: 13,
            padding: '8px 10px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: 11.5,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>💜 Bảo hiểm Sử Thi (mỗi {EPIC_PITY_THRESHOLD} lượt):</span>
            <strong>
              {pity.epicCounter}/{EPIC_PITY_THRESHOLD}
            </strong>
          </div>
          <div className="bar-track" style={{ height: 7, background: 'rgba(255,255,255,0.18)' }}>
            <div
              className="bar-fill"
              style={{
                width: `${(pity.epicCounter / EPIC_PITY_THRESHOLD) * 100}%`,
                background: 'linear-gradient(90deg, #da77f2, #ae3ec9)',
              }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
            <span>
              🧡 Bảo hiểm Huyền Thoại+{' '}
              {pity.legendaryCounter >= SOFT_PITY_START - 1 && (
                <span style={{ color: '#ffe066' }}>(ĐANG TĂNG TỈ LỆ!)</span>
              )}
            </span>
            <strong>
              {pity.legendaryCounter}/{HARD_PITY_THRESHOLD}
            </strong>
          </div>
          <div className="bar-track" style={{ height: 7, background: 'rgba(255,255,255,0.18)' }}>
            <div
              className="bar-fill"
              style={{
                width: `${(pity.legendaryCounter / HARD_PITY_THRESHOLD) * 100}%`,
                background: 'linear-gradient(90deg, #ff922b, #ffd43b)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Ticket balance + Pull Controls */}
      <div className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
          <span>
            Đang có: <strong>{cfg.currencyIcon} {ticketCount} {cfg.currencyLabel}</strong>
          </span>
          <button
            type="button"
            className="btn-rpg btn-ghost btn-sm"
            onClick={() => {
              sound.playClick();
              setActiveTab('shop');
            }}
          >
            + Nạp Kim Cương
          </button>
        </div>

        {/* Pull using tickets if available, otherwise Gems */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button
            type="button"
            className="btn-rpg btn-blue"
            style={{ flexDirection: 'column', padding: '11px 8px', gap: 3 }}
            onClick={() => handlePull(1, ticketCount < 1)}
          >
            <span style={{ fontSize: 15 }}>QUAY x1</span>
            <span style={{ fontSize: 12, fontFamily: 'Be Vietnam Pro', opacity: 0.92 }}>
              {ticketCount >= 1
                ? `${cfg.currencyIcon} 1 ${cfg.currencyLabel}`
                : `💎 ${singleGemCost}${vip.gachaDiscountPct > 0 ? ` (-${vip.gachaDiscountPct}%)` : ''}`}
            </span>
          </button>

          <button
            type="button"
            className="btn-rpg btn-gold"
            style={{ flexDirection: 'column', padding: '11px 8px', gap: 3 }}
            onClick={() => handlePull(10, ticketCount < 10)}
          >
            <span style={{ fontSize: 15 }}>
              <Sparkles size={14} style={{ verticalAlign: -2 }} /> QUAY x10
            </span>
            <span style={{ fontSize: 12, fontFamily: 'Be Vietnam Pro', opacity: 0.92 }}>
              {ticketCount >= 10
                ? `${cfg.currencyIcon} 10 ${cfg.currencyLabel}`
                : `💎 ${tenGemCost} (Giảm 10%)`}
            </span>
          </button>
        </div>

        {ticketCount > 0 && ticketCount < 10 && (
          <div style={{ fontSize: 11.5, textAlign: 'center', color: 'var(--ink-muted)' }}>
            Mẹo: Nút x10 tự dùng Kim Cương khi bạn chưa đủ 10 {cfg.currencyLabel.toLowerCase()}.
          </div>
        )}
      </div>

      {/* Gacha Opening & Results Overlay */}
      {revealResults && (
        <div className="modal-overlay">
          <div
            className="modal-sheet"
            style={{
              textAlign: 'center',
              borderColor: RARITY_COLORS[bestRevealRarity].border,
              background: openingAnim ? '#22142b' : 'var(--cream)',
              color: openingAnim ? '#fff' : 'var(--ink)',
            }}
          >
            {openingAnim ? (
              <div style={{ padding: '26px 10px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 140,
                    height: 140,
                    borderRadius: 24,
                    overflow: 'hidden',
                    border: `4px solid ${RARITY_COLORS[bestRevealRarity].border}`,
                    boxShadow: `0 0 38px ${RARITY_COLORS[bestRevealRarity].glow}`,
                    animation: 'floatGentle 0.35s ease-in-out infinite',
                  }}
                >
                  <img
                    src="assets/chest-gacha.jpg"
                    alt="Mở rương"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div className="font-display" style={{ fontSize: 22, color: '#ffe066' }}>
                  Ánh sáng {RARITY_LABELS[bestRevealRarity]} đang lóe lên...
                </div>
                <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={skipRevealAnim}>
                  Bỏ qua hiệu ứng
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="font-display" style={{ fontSize: 22, color: RARITY_COLORS[bestRevealRarity].text }}>
                  🎉 KẾT QUẢ QUAY ({revealResults.length} LẦN)
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: revealResults.length === 1 ? '1fr' : 'repeat(2, 1fr)',
                    gap: 8,
                    maxHeight: 360,
                    overflowY: 'auto',
                    padding: 2,
                  }}
                >
                  {revealResults.map((item) => {
                    const col = RARITY_COLORS[item.rarity];
                    return (
                      <div
                        key={item.id}
                        className={
                          item.rarity === 'mythic'
                            ? 'rarity-mythic'
                            : item.rarity === 'legendary'
                              ? 'rarity-legendary'
                              : ''
                        }
                        style={{
                          borderRadius: 13,
                          border: `2px solid ${col.border}`,
                          background: col.bg,
                          padding: 8,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          textAlign: 'left',
                        }}
                      >
                        <div
                          style={{
                            width: 42,
                            height: 42,
                            borderRadius: 10,
                            background: '#fff',
                            border: `1.5px solid ${col.border}`,
                            overflow: 'hidden',
                            display: 'grid',
                            placeItems: 'center',
                            fontSize: 24,
                            flexShrink: 0,
                          }}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            item.icon
                          )}
                        </div>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 800, fontSize: 12.5, color: col.text }}>
                            {item.name}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
                            <span
                              className="pill"
                              style={{ background: col.badge, color: '#fff', fontSize: 9.5 }}
                            >
                              {RARITY_LABELS[item.rarity]}
                            </span>
                            {item.isDuplicate && item.shardsGained ? (
                              <span style={{ fontSize: 10, fontWeight: 700, color: '#6b4220' }}>
                                +{item.shardsGained} mảnh
                              </span>
                            ) : null}
                            {item.triggeredPity && (
                              <span style={{ fontSize: 9.5, fontWeight: 800, color: '#e65100' }}>
                                BẢO HIỂM
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-rpg btn-ghost"
                    style={{ flex: 1 }}
                    onClick={() => setRevealResults(null)}
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    className="btn-rpg btn-gold"
                    style={{ flex: 1.3 }}
                    onClick={() => {
                      const count = revealResults.length === 10 ? 10 : 1;
                      handlePull(count, ticketCount < count);
                    }}
                  >
                    Quay tiếp x{revealResults.length === 10 ? 10 : 1}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rates Modal */}
      {showRates && (
        <div className="modal-overlay" onClick={() => setShowRates(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 className="font-display" style={{ fontSize: 19 }}>
                📊 Bảng Tỉ Lệ & Cơ Chế Bảo Hiểm
              </h3>
              <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={() => setShowRates(false)}>
                <X size={15} />
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {RARITY_ORDER.map((r) => {
                const col = RARITY_COLORS[r];
                return (
                  <div
                    key={r}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '7px 10px',
                      borderRadius: 10,
                      background: col.bg,
                      border: `1.5px solid ${col.border}`,
                      fontWeight: 700,
                      fontSize: 13,
                      color: col.text,
                    }}
                  >
                    <span>{RARITY_LABELS[r]}</span>
                    <span>{(rates[r] * 100).toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
            <ul style={{ fontSize: 12.5, color: 'var(--ink-muted)', paddingLeft: 18, marginTop: 10, lineHeight: 1.55 }}>
              <li>Chắc chắn nhận <strong>Sử thi trở lên</strong> sau mỗi <strong>10 lần</strong> quay.</li>
              <li>Từ lần thứ <strong>60</strong>, tỉ lệ Huyền thoại+ tăng dần (+2.5% mỗi lượt — Soft Pity).</li>
              <li>Chắc chắn nhận <strong>Huyền thoại hoặc Thần thoại</strong> ở lần thứ <strong>80</strong> (Hard Pity).</li>
              <li>Đồ trùng có thể ghép 3→1 lên độ hiếm cao hơn; đồng hành trùng chuyển thành mảnh nâng sao.</li>
            </ul>
          </div>
        </div>
      )}

      {/* History Modal */}
      {showHistory && (
        <div className="modal-overlay" onClick={() => setShowHistory(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 className="font-display" style={{ fontSize: 19 }}>
                📜 Lịch Sử Quay ({history.length})
              </h3>
              <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={() => setShowHistory(false)}>
                <X size={15} />
              </button>
            </div>
            {history.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 20, color: 'var(--ink-muted)' }}>
                Bạn chưa quay lần nào!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 380, overflowY: 'auto' }}>
                {history.slice(0, 60).map((h) => {
                  const col = RARITY_COLORS[h.rarity];
                  return (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '6px 9px',
                        borderRadius: 9,
                        background: col.bg,
                        border: `1px solid ${col.border}`,
                        fontSize: 12,
                      }}
                    >
                      <span>
                        {h.icon} <strong style={{ color: col.text }}>{h.name}</strong>{' '}
                        <span style={{ opacity: 0.75 }}>({RARITY_LABELS[h.rarity]})</span>
                      </span>
                      <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                        {new Date(h.timestamp).toLocaleTimeString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
