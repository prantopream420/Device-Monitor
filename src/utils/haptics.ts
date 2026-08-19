// Flagship Haptic Feedback & Tactile Acoustic Synthesis Engine

class HapticEngine {
  private audioCtx: AudioContext | null = null;
  private soundEnabled: boolean = true;

  constructor() {
    // Lazy audio context init on first user gesture
    if (typeof window !== 'undefined') {
      const initAudio = () => {
        if (!this.audioCtx) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            this.audioCtx = new AudioContextClass();
          }
        }
        window.removeEventListener('click', initAudio);
        window.removeEventListener('touchstart', initAudio);
      };
      window.addEventListener('click', initAudio, { once: true });
      window.addEventListener('touchstart', initAudio, { once: true });
    }
  }

  private playAcousticTick(frequency: number = 800, durationMs: number = 25, volume: number = 0.04) {
    try {
      if (!this.soundEnabled) return;
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, this.audioCtx.currentTime + durationMs / 1000);

      gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.audioCtx.currentTime + durationMs / 1000);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start();
      osc.stop(this.audioCtx.currentTime + durationMs / 1000);
    } catch {
      // Ignore audio synthesis errors in silent environments
    }
  }

  public trigger(type: 'selection' | 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'slide') {
    // 1. Hardware Motor Vibration
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        switch (type) {
          case 'slide':
          case 'selection':
            navigator.vibrate(8);
            break;
          case 'light':
            navigator.vibrate(12);
            break;
          case 'medium':
            navigator.vibrate(22);
            break;
          case 'heavy':
            navigator.vibrate([35, 20, 20]);
            break;
          case 'success':
            navigator.vibrate([15, 40, 25]);
            break;
          case 'warning':
            navigator.vibrate([30, 40, 30, 40, 50]);
            break;
        }
      } catch {
        // Safe catch
      }
    }

    // 2. Tactile Glass Acoustic Sound (Apple / Flagship feel)
    switch (type) {
      case 'slide':
      case 'selection':
        this.playAcousticTick(920, 18, 0.035);
        break;
      case 'light':
        this.playAcousticTick(750, 22, 0.03);
        break;
      case 'medium':
        this.playAcousticTick(550, 35, 0.05);
        break;
      case 'heavy':
        this.playAcousticTick(320, 50, 0.08);
        break;
      case 'success':
        this.playAcousticTick(1100, 30, 0.06);
        setTimeout(() => this.playAcousticTick(1450, 45, 0.07), 40);
        break;
      case 'warning':
        this.playAcousticTick(260, 60, 0.09);
        setTimeout(() => this.playAcousticTick(220, 70, 0.09), 80);
        break;
    }
  }

  public toggleSound(enabled?: boolean) {
    this.soundEnabled = enabled !== undefined ? enabled : !this.soundEnabled;
    return this.soundEnabled;
  }
}

export const haptics = new HapticEngine();
