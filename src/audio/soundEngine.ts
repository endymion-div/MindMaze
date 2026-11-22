class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambienceEnabled = false;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(val: boolean) {
    this.enabled = val;
    if (!val) {
      this.stopAmbience();
    } else if (this.ambienceEnabled) {
      this.startAmbience();
    }
  }

  setAmbience(val: boolean) {
    this.ambienceEnabled = val;
    if (val && this.enabled) {
      this.startAmbience();
    } else {
      this.stopAmbience();
    }
  }

  private startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.droneOsc) return;
    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(55, ctx.currentTime); // Deep A1 drone
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, ctx.currentTime);

      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 1.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start();

      this.droneOsc = osc;
      this.droneGain = gain;
    } catch {
      // ignore audio init restrictions before user gesture
    }
  }

  stopAmbience() {
    if (this.droneOsc && this.ctx && this.droneGain) {
      try {
        this.droneGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.25);
        const osc = this.droneOsc;
        setTimeout(() => {
          try {
            osc.stop();
            osc.disconnect();
          } catch {
            // noop
          }
        }, 280);
      } catch {
        // noop
      }
    }
    this.droneOsc = null;
    this.droneGain = null;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  playClick() {
    this.tone(520, 0.06, 'triangle', 0.045);
  }

  playTick() {
    this.tone(880, 0.03, 'sine', 0.025);
  }

  playMemoryTone(index: number) {
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    const freq = pentatonic[index % pentatonic.length];
    this.tone(freq, 0.28, 'triangle', 0.09);
  }

  playSuccess() {
    this.tone(392, 0.18, 'triangle', 0.07, 0);
    this.tone(493.88, 0.18, 'triangle', 0.07, 0.09);
    this.tone(587.33, 0.28, 'sine', 0.09, 0.18);
  }

  playDoorUnlock() {
    this.tone(196, 0.22, 'sawtooth', 0.04, 0);
    this.tone(293.66, 0.22, 'triangle', 0.07, 0.1);
    this.tone(440, 0.35, 'sine', 0.08, 0.2);
    this.tone(587.33, 0.45, 'sine', 0.08, 0.32);
  }

  playFailure() {
    this.tone(190, 0.16, 'sawtooth', 0.05, 0);
    this.tone(145, 0.22, 'sawtooth', 0.045, 0.12);
  }

  playSecretFound() {
    this.tone(523.25, 0.16, 'sine', 0.07, 0);
    this.tone(659.25, 0.16, 'sine', 0.07, 0.1);
    this.tone(783.99, 0.24, 'sine', 0.08, 0.2);
    this.tone(1046.5, 0.4, 'triangle', 0.07, 0.3);
  }

  playLevelUp() {
    [329.63, 392, 493.88, 659.25].forEach((f, i) => {
      this.tone(f, 0.24, 'triangle', 0.08, i * 0.09);
    });
  }

  playBossDefeated() {
    [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => {
      this.tone(f, 0.32, 'triangle', 0.085, i * 0.11);
    });
  }
}

export const soundEngine = new SoundEngine();
