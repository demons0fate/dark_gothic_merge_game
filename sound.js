/**
 * СКЛЕП СЛИЯНИЯ — Процедурный звук Web Audio API (sound.js)
 */
(function (global) {
  'use strict';

  // --- PROCEDURAL WEB AUDIO API ---
  class SoundFX {
    constructor() { this.ctx = null; this.muted = false; }
    init() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) this.ctx = new AC();
        }
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) {}
    }
    tone(f1, f2, dur, type = 'triangle', vol = 0.14, delay = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, now);
        if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
        g.gain.setValueAtTime(vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(now); osc.stop(now + dur);
      } catch (e) {}
    }
    spawn() { this.tone(145, 62, 0.08, 'triangle', 0.13); }
    locked() { this.tone(110, 75, 0.09, 'sawtooth', 0.09); }
    merge(lvl) {
      const b = 300 + lvl * 105;
      this.tone(b, b * 1.05, 0.15, 'triangle', 0.14, 0);
      this.tone(b * 1.5, b * 1.54, 0.2, 'sine', 0.11, 0.05);
    }
    slash(crit) {
      this.tone(crit ? 680 : 420, 90, 0.16, 'sawtooth', 0.17);
      this.tone(110, 38, 0.22, 'triangle', 0.2, 0.03);
    }
    poison() { this.tone(540, 260, 0.18, 'sine', 0.12); this.tone(780, 420, 0.14, 'triangle', 0.08, 0.04); }
    eldritch() { this.tone(180, 88, 0.28, 'sawtooth', 0.15); this.tone(360, 175, 0.22, 'sine', 0.11, 0.05); }
    hit() { this.tone(135, 38, 0.26, 'sawtooth', 0.22); }
    heal() { this.tone(360, 560, 0.18, 'sine', 0.12); this.tone(560, 740, 0.22, 'sine', 0.1, 0.07); }
    torch() { this.tone(190, 380, 0.22, 'triangle', 0.12); }
    step() { this.tone(92, 42, 0.08, 'triangle', 0.12); }
    coin() { this.tone(880, 1320, 0.14, 'sine', 0.12); }
    horn() { this.tone(90, 74, 0.55, 'sawtooth', 0.16); }
    heartbeat() { this.tone(62, 34, 0.12, 'sine', 0.16, 0); this.tone(54, 30, 0.14, 'sine', 0.12, 0.18); }
  }
  const sfx = new SoundFX();

  global.CRYPT_SFX = sfx;
})(window);
