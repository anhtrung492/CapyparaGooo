import { Rarity } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.055, 'triangle', 0.08, 0, 680);
  }

  /** Signature crystalline "ting!" when receiving gems */
  playTing() {
    this.playTone(1318.5, 0.22, 'sine', 0.16, 0);
    this.playTone(1760, 0.35, 'sine', 0.14, 0.06);
    this.playTone(2637, 0.45, 'triangle', 0.08, 0.1);
  }

  /** Realistic celebratory payment success chime */
  playPaymentSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.28, idx > 3 ? 'sine' : 'triangle', 0.13, idx * 0.065);
    });
  }

  playPaymentFail() {
    this.playTone(300, 0.18, 'sawtooth', 0.09, 0, 220);
    this.playTone(210, 0.25, 'sawtooth', 0.09, 0.18, 150);
  }

  playGachaOpen(bestRarity: Rarity) {
    if (bestRarity === 'mythic' || bestRarity === 'legendary') {
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093];
      fanfare.forEach((f, i) => {
        this.playTone(f, 0.38, 'triangle', 0.15, i * 0.07);
      });
    } else if (bestRarity === 'epic') {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.playTone(f, 0.25, 'sine', 0.12, i * 0.07);
      });
    } else {
      this.playTone(440, 0.12, 'triangle', 0.1, 0, 587);
      this.playTone(659, 0.18, 'sine', 0.1, 0.08);
    }
  }

  playHit(isCrit = false) {
    if (isCrit) {
      this.playTone(260, 0.11, 'sawtooth', 0.12, 0, 90);
      this.playTone(980, 0.14, 'square', 0.07, 0.02, 520);
    } else {
      this.playTone(180, 0.07, 'triangle', 0.09, 0, 80);
    }
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.playTone(f, 0.3, 'triangle', 0.13, i * 0.1);
    });
  }

  playDefeat() {
    [392, 349.23, 311.13, 261.63].forEach((f, i) => {
      this.playTone(f, 0.28, 'sine', 0.11, i * 0.12);
    });
  }
}

export const sound = new SoundEngine();
