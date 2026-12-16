import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  CreditCard,
  QrCode,
  ShieldCheck,
  Wallet,
  X,
  AlertTriangle,
} from 'lucide-react';
import {
  PaymentMethod,
  RewardBundle,
  TopUpPack,
  TopUpTransaction,
} from '../types/game';
import { usePlayerStore } from '../store/playerStore';
import { formatRewardSummary, resolvePackRewards } from '../engine/topup';
import { formatVnd } from '../engine/economy';
import { sound } from '../engine/sound';

type CheckoutStep = 'confirm' | 'processing' | 'success' | 'failed';

const METHOD_OPTIONS: {
  id: PaymentMethod;
  label: string;
  desc: string;
  Icon: React.FC<{ size?: number }>;
}[] = [
  {
    id: 'ewallet',
    label: 'Ví điện tử',
    desc: 'Xác nhận nhanh trong 1 chạm',
    Icon: Wallet,
  },
  {
    id: 'card',
    label: 'Thẻ ngân hàng',
    desc: 'Thẻ nội địa / Thẻ quốc tế',
    Icon: CreditCard,
  },
  {
    id: 'qr',
    label: 'Quét mã QR',
    desc: 'Quét mã chuyển khoản tức thì',
    Icon: QrCode,
  },
];

export const TopUpCheckoutModal: React.FC<{
  pack: TopUpPack;
  onClose: () => void;
}> = ({ pack, onClose }) => {
  const usedFirstDoubleIds = usePlayerStore((s) => s.usedFirstDoubleIds);
  const dev = usePlayerStore((s) => s.dev);
  const completeSimulatedTopUp = usePlayerStore((s) => s.completeSimulatedTopUp);

  const [step, setStep] = useState<CheckoutStep>('confirm');
  const [method, setMethod] = useState<PaymentMethod>('ewallet');
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('Đang kết nối cổng thanh toán...');
  const [txResult, setTxResult] = useState<TopUpTransaction | null>(null);
  const [rewardResult, setRewardResult] = useState<RewardBundle | null>(null);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const preview = resolvePackRewards(pack, usedFirstDoubleIds);

  useEffect(() => {
    if (step !== 'processing') return;

    const totalDelay = Math.max(150, dev.paymentDelayMs);
    const startAt = Date.now();

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      const pct = Math.min(100, Math.round((elapsed / totalDelay) * 100));
      setProgress(pct);
      if (pct < 38) {
        setStatusLabel(
          method === 'qr'
            ? 'Đang chờ xác nhận quét mã QR...'
            : 'Đang kết nối cổng thanh toán...'
        );
      } else if (pct < 75) {
        setStatusLabel('Đang xác thực giao dịch...');
      } else {
        setStatusLabel('Đang cộng vật phẩm vào tài khoản...');
      }

      if (elapsed >= totalDelay) {
        window.clearInterval(interval);

        // Optional simulated payment failure rate from Dev settings
        if (dev.paymentFailRate > 0 && Math.random() < dev.paymentFailRate) {
          sound.playPaymentFail();
          setErrorMsg('Kết nối thanh toán bị gián đoạn. Vui lòng thử lại!');
          setStep('failed');
          return;
        }

        const res = completeSimulatedTopUp(pack, method);
        if (!res.ok || !res.tx) {
          sound.playPaymentFail();
          setErrorMsg(res.error ?? 'Không thể hoàn tất giao dịch.');
          setStep('failed');
          return;
        }

        setTxResult(res.tx);
        setRewardResult(res.rewards ?? preview.rewards);
        setStep('success');

        if (dev.showTopUpEffects) {
          sound.playPaymentSuccess();
          window.setTimeout(() => sound.playTing(), 320);
          confetti({
            particleCount: 95,
            spread: 80,
            origin: { y: 0.52 },
            colors: ['#ffd43b', '#4dabf7', '#51cf66', '#ff922b', '#ffffff'],
          });
        } else {
          sound.playTing();
        }
      }
    }, 55);

    return () => window.clearInterval(interval);
  }, [step, method, dev.paymentDelayMs, dev.paymentFailRate, dev.showTopUpEffects, pack]);

  const startProcessing = () => {
    sound.playClick();
    setProgress(0);
    setErrorMsg('');
    setStep('processing');
  };

  const methodName =
    METHOD_OPTIONS.find((m) => m.id === method)?.label ?? 'Ví điện tử';

  return (
    <div className="modal-overlay" onClick={step === 'processing' ? undefined : onClose}>
      <div
        className="modal-sheet"
        style={{ padding: 16, maxWidth: 400 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Subtle simulation tag required by plan */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              color: 'var(--ink-muted)',
              background: '#efe0c1',
              padding: '2px 8px',
              borderRadius: 999,
            }}
          >
            Mô phỏng
          </span>
          {step !== 'processing' && (
            <button
              type="button"
              className="btn-rpg btn-ghost btn-sm"
              onClick={onClose}
              aria-label="Đóng"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* STEP 1: ORDER CONFIRMATION & METHOD PICKER */}
        {step === 'confirm' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 38 }}>{pack.icon}</div>
              <h3 className="font-display" style={{ fontSize: 20 }}>
                {pack.name}
              </h3>
              {preview.isFirstTimeDouble && (
                <span
                  className="pill"
                  style={{
                    background: 'linear-gradient(90deg, #ff3b30, #ff9500)',
                    color: '#fff',
                    marginTop: 4,
                  }}
                >
                  🔥 ÁP DỤNG x2 NẠP LẦN ĐẦU!
                </span>
              )}
            </div>

            <div
              className="rpg-card-warm"
              style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Vật phẩm nhận được:</span>
                <strong style={{ color: '#1864ab', textAlign: 'right' }}>
                  {formatRewardSummary(preview.rewards)}
                </strong>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px dashed #d6ba8b',
                  paddingTop: 6,
                }}
              >
                <span style={{ color: 'var(--ink-muted)' }}>Tổng thanh toán:</span>
                <strong className="font-display" style={{ fontSize: 19, color: '#2b8a3e' }}>
                  {formatVnd(pack.displayPriceVnd)}
                </strong>
              </div>
            </div>

            <div>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink-muted)', marginBottom: 6 }}>
                CHỌN PHƯƠNG THỨC THANH TOÁN
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {METHOD_OPTIONS.map(({ id, label, desc, Icon }) => {
                  const selected = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setMethod(id);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 11px',
                        borderRadius: 12,
                        border: `2px solid ${selected ? '#2b8a3e' : '#dec499'}`,
                        background: selected ? '#ebfbee' : '#fff',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 9,
                          background: selected ? '#2b8a3e' : '#f1e4ca',
                          color: selected ? '#fff' : 'var(--wood-dark)',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Icon size={18} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--ink)' }}>
                          {label}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{desc}</div>
                      </div>
                      <div
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          border: `2px solid ${selected ? '#2b8a3e' : '#bbb'}`,
                          background: selected ? '#2b8a3e' : 'transparent',
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="btn-rpg btn-green btn-lg"
              style={{ width: '100%' }}
              onClick={startProcessing}
            >
              <ShieldCheck size={19} /> Thanh toán {formatVnd(pack.displayPriceVnd)}
            </button>
          </div>
        )}

        {/* STEP 2: PROCESSING / QR SCAN */}
        {step === 'processing' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              padding: '12px 6px',
              textAlign: 'center',
            }}
          >
            {method === 'qr' ? (
              <div
                style={{
                  position: 'relative',
                  width: 158,
                  height: 158,
                  padding: 12,
                  borderRadius: 16,
                  background: '#fff',
                  border: '2.5px solid #2b8a3e',
                  overflow: 'hidden',
                }}
              >
                <FauxQrSvg />
                <div
                  style={{
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    height: 3,
                    background: '#37b24d',
                    boxShadow: '0 0 10px #40c057',
                    animation: 'scanLine 1.2s ease-in-out infinite',
                  }}
                />
              </div>
            ) : (
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  background: '#ebfbee',
                  border: '3px solid #37b24d',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#2b8a3e',
                }}
              >
                <ShieldCheck size={38} />
              </div>
            )}

            <div>
              <div className="font-display" style={{ fontSize: 19 }}>
                Đang xử lý giao dịch...
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                {statusLabel}
              </div>
            </div>

            <div style={{ width: '100%' }}>
              <div className="bar-track" style={{ height: 11 }}>
                <div
                  className="bar-fill"
                  style={{
                    width: `${progress}%`,
                    background: 'linear-gradient(90deg, #37b24d, #82c91e)',
                  }}
                />
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, marginTop: 4, color: '#2b8a3e' }}>
                {progress}% · {methodName} · {formatVnd(pack.displayPriceVnd)}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3A: FAILED (when Dev fail rate enabled) */}
        {step === 'failed' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
              padding: '10px 4px',
            }}
          >
            <AlertTriangle size={48} color="#e03131" />
            <div className="font-display" style={{ fontSize: 20, color: '#c92a2a' }}>
              Giao dịch không thành công
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{errorMsg}</div>
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <button type="button" className="btn-rpg btn-ghost" style={{ flex: 1 }} onClick={onClose}>
                Hủy
              </button>
              <button
                type="button"
                className="btn-rpg btn-orange"
                style={{ flex: 1.4 }}
                onClick={startProcessing}
              >
                Thử thanh toán lại
              </button>
            </div>
          </div>
        )}

        {/* STEP 3B: SUCCESS RECEIPT */}
        {step === 'success' && txResult && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 11,
              textAlign: 'center',
            }}
          >
            <CheckCircle2 size={54} color="#2b8a3e" />
            <div className="font-display" style={{ fontSize: 22, color: '#2b8a3e' }}>
              Thanh toán thành công!
            </div>

            <div
              className="rpg-card-warm"
              style={{
                width: '100%',
                textAlign: 'left',
                fontSize: 12,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Mã giao dịch:</span>
                <code>{txResult.txId}</code>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Thời gian:</span>
                <strong>{new Date(txResult.timestamp).toLocaleString('vi-VN')}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Phương thức:</span>
                <strong>{methodName}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-muted)' }}>Số tiền:</span>
                <strong style={{ color: '#2b8a3e' }}>
                  {formatVnd(txResult.displayPriceVnd)}
                </strong>
              </div>
              <div
                style={{
                  borderTop: '1px dashed #d6ba8b',
                  paddingTop: 6,
                  textAlign: 'center',
                  fontSize: 13.5,
                  fontWeight: 800,
                  color: '#1864ab',
                }}
              >
                🎉 Đã nhận: {rewardResult ? formatRewardSummary(rewardResult) : txResult.rewardsSummary}
              </div>
            </div>

            <button
              type="button"
              className="btn-rpg btn-gold btn-lg"
              style={{ width: '100%' }}
              onClick={() => {
                sound.playClick();
                onClose();
              }}
            >
              Tuyệt vời! Nhận quà
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/** Decorative faux QR pattern (pure visual simulation, encodes no real payment URI) */
const FauxQrSvg: React.FC = () => {
  const cells: [number, number][] = [
    [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [4, 1], [0, 2], [2, 2], [4, 2], [0, 3], [4, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4],
    [10, 0], [11, 0], [12, 0], [13, 0], [14, 0], [10, 1], [14, 1], [10, 2], [12, 2], [14, 2], [10, 3], [14, 3], [10, 4], [11, 4], [12, 4], [13, 4], [14, 4],
    [0, 10], [1, 10], [2, 10], [3, 10], [4, 10], [0, 11], [4, 11], [0, 12], [2, 12], [4, 12], [0, 13], [4, 13], [0, 14], [1, 14], [2, 14], [3, 14], [4, 14],
    [6, 1], [8, 1], [7, 2], [6, 4], [8, 4], [7, 5], [2, 6], [4, 6], [6, 6], [9, 6], [11, 6], [13, 6],
    [1, 7], [5, 7], [7, 7], [8, 7], [10, 7], [12, 7], [14, 7],
    [3, 8], [6, 8], [9, 8], [11, 8], [13, 8],
    [6, 10], [8, 10], [10, 10], [12, 10], [14, 10],
    [7, 11], [9, 11], [11, 11], [13, 11],
    [6, 12], [8, 12], [10, 12], [12, 12],
    [7, 13], [10, 13], [13, 13], [14, 13],
    [6, 14], [8, 14], [9, 14], [11, 14], [14, 14],
  ];
  return (
    <svg viewBox="0 0 15 15" style={{ width: '100%', height: '100%' }} aria-label="Mã QR mô phỏng">
      <rect width="15" height="15" fill="#fff" />
      {cells.map(([x, y], idx) => (
        <rect key={idx} x={x} y={y} width={1} height={1} fill="#2b1b0d" />
      ))}
    </svg>
  );
};
