export class SafetyAudioService {
  private static ctx: AudioContext | null = null;

  private static getCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  /**
   * Piercing Dual-Tone Hi-Lo Siren for CRITICAL incidents.
   * Uses Square waves for maximum attention and harmonic presence.
   */
  static playCriticalAlert() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;

    const playTone = (freq: number, startTime: number, stopTime: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gain.gain.setValueAtTime(0.2, stopTime - 0.05);
      gain.gain.linearRampToValueAtTime(0, stopTime);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(startTime);
      osc.stop(stopTime);
    };

    // Fast 4-beat Hi-Lo pattern (1.6s total)
    for (let i = 0; i < 2; i++) {
      const offset = i * 0.8;
      playTone(960, now + offset, now + offset + 0.4);      // Hi
      playTone(770, now + offset + 0.4, now + offset + 0.8);  // Lo
    }
  }

  /**
   * Urgent pulsing alert for HIGH severity incidents.
   * Uses Triangle waves which are "softer" than square/sawtooth but still urgent.
   */
  static playHighSeverityAlert() {
    const ctx = this.getCtx();
    const now = ctx.currentTime;
    const pulseCount = 3;
    const pulseDuration = 0.3;
    const gap = 0.15;

    for (let i = 0; i < pulseCount; i++) {
      const startTime = now + (i * (pulseDuration + gap));
      const stopTime = startTime + pulseDuration;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, startTime);
      osc.frequency.exponentialRampToValueAtTime(880, startTime + pulseDuration);
      
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.2, startTime + 0.05);
      gain.gain.linearRampToValueAtTime(0, stopTime);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(startTime);
      osc.stop(stopTime);
    }
  }

  /**
   * Legacy emergency alarm - can be used for general warnings.
   */
  static playEmergencyAlarm() {
    const ctx = this.getCtx();
    const duration = 2.0;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    for (let i = 0; i < duration; i += 0.4) {
      osc.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + i + 0.2);
      osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + i + 0.4);
    }

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  /**
   * Subtle success chime for report confirmations.
   */
  static playSuccess() {
    const ctx = this.getCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.exponentialRampToValueAtTime(1046.50, ctx.currentTime + 0.1); // C6

    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  }
}