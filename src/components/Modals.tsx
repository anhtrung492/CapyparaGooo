import React, { useState } from 'react';
import { Download, Gift, Mail, RotateCcw, Upload, Wrench, X } from 'lucide-react';
import { LOGIN_7DAY_REWARDS, usePlayerStore } from '../store/playerStore';
import { FIRST_TOPUP_REWARD } from '../data/shop';
import { formatRewardSummary, getDayKey } from '../engine/topup';
import { formatVnd } from '../engine/economy';
import { sound } from '../engine/sound';

export const MailModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const mails = usePlayerStore((s) => s.mails);
  const claimMail = usePlayerStore((s) => s.claimMail);
  const claimAllMails = usePlayerStore((s) => s.claimAllMails);

  const hasUnclaimed = mails.some((m) => !m.claimed);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 className="font-display" style={{ fontSize: 19 }}>
            <Mail size={18} style={{ verticalAlign: -3 }} /> Hộp Thư ({mails.length})
          </h3>
          <div style={{ display: 'flex', gap: 6 }}>
            {hasUnclaimed && (
              <button
                type="button"
                className="btn-rpg btn-gold btn-sm"
                onClick={() => {
                  sound.playTing();
                  claimAllMails();
                }}
              >
                Nhận tất cả
              </button>
            )}
            <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {mails.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 20, color: 'var(--ink-muted)' }}>
              Hộp thư trống.
            </div>
          ) : (
            mails.map((mail) => (
              <div
                key={mail.id}
                className="rpg-card-warm"
                style={{ opacity: mail.claimed ? 0.65 : 1, display: 'flex', flexDirection: 'column', gap: 6 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <strong style={{ fontSize: 13.5 }}>{mail.title}</strong>
                  <span style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                    {new Date(mail.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{mail.body}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: '#1864ab' }}>
                    🎁 {formatRewardSummary(mail.rewards)}
                  </span>
                  <button
                    type="button"
                    className={`btn-rpg btn-sm ${mail.claimed ? 'btn-ghost' : 'btn-green'}`}
                    disabled={mail.claimed}
                    onClick={() => {
                      sound.playTing();
                      claimMail(mail.id);
                    }}
                  >
                    {mail.claimed ? 'Đã nhận' : 'Nhận quà'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const QuestsLoginModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [sub, setSub] = useState<'daily' | 'achievement' | 'login'>('daily');
  const quests = usePlayerStore((s) => s.quests);
  const claimQuest = usePlayerStore((s) => s.claimQuest);
  const loginDaysClaimed = usePlayerStore((s) => s.loginDaysClaimed);
  const lastLoginClaimDayKey = usePlayerStore((s) => s.lastLoginClaimDayKey);
  const claimLoginReward = usePlayerStore((s) => s.claimLoginReward);

  const today = getDayKey();
  const canClaimLogin = loginDaysClaimed < 7 && lastLoginClaimDayKey !== today;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 className="font-display" style={{ fontSize: 19 }}>
            <Gift size={18} style={{ verticalAlign: -3 }} /> Nhiệm Vụ & Quà 7 Ngày
          </h3>
          <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div className="subtabs" style={{ marginBottom: 10 }}>
          <button type="button" className={`subtab ${sub === 'daily' ? 'active' : ''}`} onClick={() => setSub('daily')}>
            Hằng ngày
          </button>
          <button type="button" className={`subtab ${sub === 'achievement' ? 'active' : ''}`} onClick={() => setSub('achievement')}>
            Thành tựu
          </button>
          <button type="button" className={`subtab ${sub === 'login' ? 'active' : ''}`} onClick={() => setSub('login')}>
            Quà 7 Ngày
          </button>
        </div>

        {sub === 'login' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              {LOGIN_7DAY_REWARDS.map((item, idx) => {
                const claimed = idx < loginDaysClaimed;
                const isNext = idx === loginDaysClaimed;
                return (
                  <div
                    key={item.day}
                    className="rpg-card-warm"
                    style={{
                      gridColumn: item.day === 7 ? 'span 2' : undefined,
                      borderColor: isNext ? '#f59f00' : claimed ? '#adb5bd' : '#d4a66a',
                      opacity: claimed ? 0.65 : 1,
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--ink-muted)' }}>
                      NGÀY {item.day} {claimed ? '✓' : ''}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 13, marginTop: 2 }}>{item.label}</div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="btn-rpg btn-gold"
              disabled={!canClaimLogin}
              onClick={() => {
                sound.playPaymentSuccess();
                claimLoginReward();
              }}
            >
              {loginDaysClaimed >= 7
                ? 'Đã nhận đủ 7 ngày!'
                : canClaimLogin
                  ? `Điểm danh Ngày ${loginDaysClaimed + 1}`
                  : 'Đã điểm danh hôm nay'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {quests
              .filter((q) => q.type === sub)
              .map((q) => {
                const done = q.progress >= q.target;
                return (
                  <div
                    key={q.id}
                    className="rpg-card-warm"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>
                        {q.icon} {q.title} ({q.progress}/{q.target})
                      </div>
                      <div style={{ fontSize: 11.5, color: '#1864ab', fontWeight: 700, marginTop: 2 }}>
                        {formatRewardSummary(q.rewards)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`btn-rpg btn-sm ${q.claimed ? 'btn-ghost' : done ? 'btn-green' : 'btn-ghost'}`}
                      disabled={!done || q.claimed}
                      onClick={() => {
                        sound.playTing();
                        claimQuest(q.id);
                      }}
                    >
                      {q.claimed ? 'Đã nhận' : done ? 'Nhận' : 'Chưa xong'}
                    </button>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    </div>
  );
};

export const FirstTopUpModal: React.FC<{ onClose: () => void; onGoShop: () => void }> = ({
  onClose,
  onGoShop,
}) => {
  const firstTopUpUnlocked = usePlayerStore((s) => s.firstTopUpUnlocked);
  const firstTopUpClaimed = usePlayerStore((s) => s.firstTopUpClaimed);
  const claimFirstTopUpGift = usePlayerStore((s) => s.claimFirstTopUpGift);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="btn-rpg btn-ghost btn-sm"
          style={{ position: 'absolute', top: 12, right: 12 }}
          onClick={onClose}
        >
          <X size={15} />
        </button>

        <img
          src="assets/pet-duck.jpg"
          alt="Vịt Cam Sử Thi"
          style={{
            width: 96,
            height: 96,
            borderRadius: 20,
            border: '3px solid #9c36b5',
            objectFit: 'cover',
            marginBottom: 8,
          }}
        />
        <h3 className="font-display" style={{ fontSize: 22, color: '#7b1fa2' }}>
          🎁 Quà Nạp Đầu Tân Thủ
        </h3>
        <div style={{ fontSize: 13, color: 'var(--ink-muted)', margin: '6px 0 12px' }}>
          Chỉ cần nạp bất kỳ gói nào (từ 10.000đ mô phỏng) để mở khóa trọn bộ quà cực phẩm:
        </div>
        <div className="rpg-card-warm" style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>
          🐤 Thú cưng Sử Thi: Vịt Cam May Mắn
          <br />
          ⚔️ Vũ khí Sử Thi: Đao Long Viêm
          <br />
          ✨ {formatRewardSummary({ gems: FIRST_TOPUP_REWARD.gems, heroTickets: FIRST_TOPUP_REWARD.heroTickets, equipKeys: FIRST_TOPUP_REWARD.equipKeys })}
        </div>

        {firstTopUpClaimed ? (
          <button type="button" className="btn-rpg btn-ghost" style={{ width: '100%' }} disabled>
            Đã nhận Quà Nạp Đầu
          </button>
        ) : firstTopUpUnlocked ? (
          <button
            type="button"
            className="btn-rpg btn-gold btn-lg"
            style={{ width: '100%' }}
            onClick={() => {
              sound.playPaymentSuccess();
              claimFirstTopUpGift();
              onClose();
            }}
          >
            Nhận Quà Nạp Đầu Ngay!
          </button>
        ) : (
          <button
            type="button"
            className="btn-rpg btn-purple btn-lg"
            style={{ width: '100%' }}
            onClick={() => {
              sound.playClick();
              onClose();
              onGoShop();
            }}
          >
            Tới Cửa Hàng Nạp Ngay
          </button>
        )}
      </div>
    </div>
  );
};

export const LimitedOfferPopup: React.FC = () => {
  const offer = usePlayerStore((s) => s.limitedOffer);
  const pending = usePlayerStore((s) => s.pendingLimitedPopup);
  const dismiss = usePlayerStore((s) => s.dismissLimitedPopup);
  const openCheckout = usePlayerStore((s) => s.openCheckout);

  if (!pending || !offer || offer.purchased || offer.expiresAt <= Date.now()) {
    return null;
  }

  return (
    <div className="modal-overlay" onClick={dismiss}>
      <div
        className="modal-sheet"
        style={{ textAlign: 'center', borderColor: '#e03131' }}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="pill" style={{ background: '#e03131', color: '#fff', fontSize: 12 }}>
          🔥 ƯU ĐÃI GIỚI HẠN {offer.discountBadge} · 2 GIỜ
        </span>
        <h3 className="font-display" style={{ fontSize: 22, marginTop: 8 }}>
          {offer.title}
        </h3>
        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', margin: '6px 0 12px' }}>
          {offer.subtitle}
        </div>
        <div className="rpg-card-warm" style={{ fontWeight: 800, fontSize: 14, color: '#1864ab', marginBottom: 14 }}>
          {formatRewardSummary(offer.rewards)}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn-rpg btn-ghost" style={{ flex: 1 }} onClick={dismiss}>
            Để sau
          </button>
          <button
            type="button"
            className="btn-rpg btn-red"
            style={{ flex: 1.5 }}
            onClick={() => {
              sound.playClick();
              dismiss();
              openCheckout({
                id: offer.packId,
                category: 'limited',
                name: offer.title,
                subtitle: offer.subtitle,
                icon: '🔥',
                displayPriceVnd: offer.displayPriceVnd,
                discountBadge: offer.discountBadge,
                rewards: offer.rewards,
                limitType: 'once',
              });
            }}
          >
            Mua {formatVnd(offer.displayPriceVnd)}
          </button>
        </div>
      </div>
    </div>
  );
};

export const SettingsDevModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const dev = usePlayerStore((s) => s.dev);
  const updateDevSettings = usePlayerStore((s) => s.updateDevSettings);
  const devAddResources = usePlayerStore((s) => s.devAddResources);
  const devResetTopUpAndVip = usePlayerStore((s) => s.devResetTopUpAndVip);
  const devTriggerLimitedOffer = usePlayerStore((s) => s.devTriggerLimitedOffer);
  const redeemGiftcode = usePlayerStore((s) => s.redeemGiftcode);
  const exportSaveJson = usePlayerStore((s) => s.exportSaveJson);
  const importSaveJson = usePlayerStore((s) => s.importSaveJson);
  const resetAllProgress = usePlayerStore((s) => s.resetAllProgress);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const [code, setCode] = useState('');
  const [codeMsg, setCodeMsg] = useState('');
  const [importText, setImportText] = useState('');
  const [showImportBox, setShowImportBox] = useState(false);

  const handleGiftcode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = redeemGiftcode(code);
    setCodeMsg(res.message);
    if (res.ok) {
      sound.playTing();
      setCode('');
    }
  };

  const handleExport = () => {
    const json = exportSaveJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `capy-phieu-luu-save-${getDayKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Đã tải xuống file save!', 'success');
  };

  const handleImport = () => {
    const res = importSaveJson(importText);
    pushToast(res.message, res.ok ? 'success' : 'error');
    if (res.ok) {
      setShowImportBox(false);
      setImportText('');
      onClose();
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 className="font-display" style={{ fontSize: 19 }}>
            ⚙️ Cài Đặt, Giftcode & Bảng Dev
          </h3>
          <button type="button" className="btn-rpg btn-ghost btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {/* Giftcode */}
          <form onSubmit={handleGiftcode} className="rpg-card-warm" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <strong style={{ fontSize: 13.5 }}>🎁 Nhập Giftcode</strong>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
              Gợi ý code: <code>CAPY999</code>, <code>TANTHU</code>, <code>GACHA2026</code>, <code>CAPYBARA</code>, <code>VIPFREE</code>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Nhập mã giftcode..."
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: '1.5px solid #cba876',
                  fontFamily: 'inherit',
                  fontSize: 13,
                }}
              />
              <button type="submit" className="btn-rpg btn-green btn-sm">
                Đổi quà
              </button>
            </div>
            {codeMsg && <div style={{ fontSize: 12, fontWeight: 700, color: '#2b8a3e' }}>{codeMsg}</div>}
          </form>

          {/* Save / Load */}
          <div className="rpg-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ fontSize: 13.5 }}>💾 Sao lưu & Khôi phục Save</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className="btn-rpg btn-blue btn-sm" onClick={handleExport}>
                <Download size={14} /> Xuất file Save
              </button>
              <button
                type="button"
                className="btn-rpg btn-ghost btn-sm"
                onClick={() => setShowImportBox((v) => !v)}
              >
                <Upload size={14} /> Nhập JSON Save
              </button>
              <button
                type="button"
                className="btn-rpg btn-red btn-sm"
                onClick={() => {
                  if (window.confirm('Xóa toàn bộ tiến độ và chơi lại từ đầu?')) {
                    resetAllProgress();
                    onClose();
                  }
                }}
              >
                <RotateCcw size={14} /> Chơi lại từ đầu
              </button>
            </div>
            {showImportBox && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <textarea
                  rows={4}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder="Dán nội dung file JSON save vào đây..."
                  style={{
                    width: '100%',
                    borderRadius: 9,
                    border: '1.5px solid #cba876',
                    padding: 8,
                    fontSize: 11.5,
                    fontFamily: 'monospace',
                  }}
                />
                <button type="button" className="btn-rpg btn-green btn-sm" onClick={handleImport}>
                  Áp dụng file Save
                </button>
              </div>
            )}
          </div>

          {/* Dev / Sandbox Controls */}
          <div className="rpg-card" style={{ borderColor: '#7b1fa2', background: '#faf5ff', display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 13.5, color: '#6a1b9a' }}>
                <Wrench size={14} style={{ verticalAlign: -2 }} /> Bảng Dev / Cài đặt Mô phỏng Nạp
              </strong>
              <label style={{ fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <input
                  type="checkbox"
                  checked={dev.panelEnabled}
                  onChange={(e) => updateDevSettings({ panelEnabled: e.target.checked })}
                />
                Bật
              </label>
            </div>

            {dev.panelEnabled && (
              <>
                <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span>
                    Thời gian chờ xử lý nạp: <strong>{(dev.paymentDelayMs / 1000).toFixed(1)} giây</strong>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={5000}
                    step={200}
                    value={dev.paymentDelayMs}
                    onChange={(e) => updateDevSettings({ paymentDelayMs: Number(e.target.value) })}
                  />
                </label>

                <label style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <span>
                    Tỉ lệ "giao dịch thất bại" giả lập: <strong>{Math.round(dev.paymentFailRate * 100)}%</strong>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.05}
                    value={dev.paymentFailRate}
                    onChange={(e) => updateDevSettings({ paymentFailRate: Number(e.target.value) })}
                  />
                </label>

                <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={dev.showTopUpEffects}
                    onChange={(e) => updateDevSettings({ showTopUpEffects: e.target.checked })}
                  />
                  Bật pháo giấy & hiệu ứng nạp thành công
                </label>

                <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={dev.generousGacha}
                    onChange={(e) => updateDevSettings({ generousGacha: e.target.checked })}
                  />
                  Chế độ Gacha Hào Phóng (tăng tỉ lệ Sử Thi / Huyền Thoại / Thần Thoại)
                </label>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-rpg btn-gold btn-sm"
                    onClick={() => {
                      sound.playTing();
                      devAddResources();
                    }}
                  >
                    + Tài nguyên Dev
                  </button>
                  <button
                    type="button"
                    className="btn-rpg btn-purple btn-sm"
                    onClick={() => {
                      sound.playClick();
                      devTriggerLimitedOffer();
                      onClose();
                    }}
                  >
                    Bật Gói Giới Hạn
                  </button>
                  <button
                    type="button"
                    className="btn-rpg btn-ghost btn-sm"
                    onClick={() => {
                      sound.playClick();
                      devResetTopUpAndVip();
                    }}
                  >
                    Đặt lại Tổng Nạp & VIP
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
