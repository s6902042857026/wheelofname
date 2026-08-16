/**
 * Audio Engine using Web Audio API
 * Generates ticking sounds, fanfare chimes, and celebration effects purely with synthesis.
 * 100% offline, zero network latency or missing asset errors.
 */

class SoundEngine {
  constructor() {
    this.audioCtx = null;
    this.isMuted = false;
    this.volume = 0.8;
    this.lastTickTime = 0;
  }

  // Initialize AudioContext on first user interaction (browser policy)
  init() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  setMuted(muted) {
    this.isMuted = muted;
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  /**
   * Crisp mechanical click/tick for wheel segment transitions
   */
  playTick() {
    if (this.isMuted) return;
    this.init();
    if (!this.audioCtx) return;

    const now = Date.now();
    // Throttle tick rate to avoid audio clutter on extreme speeds
    if (now - this.lastTickTime < 30) return;
    this.lastTickTime = now;

    try {
      const ctx = this.audioCtx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      // Pitch variation for natural acoustic feel
      const freq = 550 + Math.random() * 80;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.04);

      // Snappy decay
      const peakVol = 0.35 * this.volume;
      gain.gain.setValueAtTime(peakVol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    } catch (e) {
      console.warn('Audio error:', e);
    }
  }

  /**
   * Triumphant Victory Fanfare when winner is selected
   */
  playWinnerFanfare() {
    if (this.isMuted) return;
    this.init();
    if (!this.audioCtx) return;

    try {
      const ctx = this.audioCtx;
      const startTime = ctx.currentTime;

      // Chord notes for victorious fanfare (C major / G major arpeggio / celebratory chord)
      // Notes: G4, C5, E5, G5, C6 (majestic rise)
      const notes = [
        { freq: 392.00, delay: 0.00, duration: 0.18 }, // G4
        { freq: 523.25, delay: 0.14, duration: 0.18 }, // C5
        { freq: 659.25, delay: 0.28, duration: 0.22 }, // E5
        { freq: 783.99, delay: 0.44, duration: 0.70 }, // G5 (sustained)
        { freq: 1046.50, delay: 0.52, duration: 0.90 } // C6 (climax)
      ];

      notes.forEach(({ freq, delay, duration }) => {
        const noteStart = startTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        // Brass-like mix
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, noteStart);

        const peakVol = 0.28 * this.volume;
        gain.gain.setValueAtTime(0.001, noteStart);
        gain.gain.exponentialRampToValueAtTime(peakVol, noteStart + 0.04);
        gain.gain.setValueAtTime(peakVol, noteStart + duration * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, noteStart + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(noteStart);
        osc.stop(noteStart + duration);
      });

      // Add a soft shimmer / sparkle chord
      this.playSparkleChime(startTime + 0.5);
    } catch (e) {
      console.warn('Fanfare error:', e);
    }
  }

  /**
   * Sparkly chimes for celebratory confetti pop
   */
  playSparkleChime(delayTime = 0) {
    if (this.isMuted || !this.audioCtx) return;
    const ctx = this.audioCtx;
    const start = delayTime || ctx.currentTime;

    const sparklePitches = [1318.51, 1567.98, 1760.00, 2093.00, 2637.02];
    sparklePitches.forEach((freq, idx) => {
      const noteStart = start + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteStart);

      const peakVol = 0.15 * this.volume;
      gain.gain.setValueAtTime(0.001, noteStart);
      gain.gain.exponentialRampToValueAtTime(peakVol, noteStart + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(noteStart);
      osc.stop(noteStart + 0.45);
    });
  }
}

// Global instance
window.soundEngine = new SoundEngine();
