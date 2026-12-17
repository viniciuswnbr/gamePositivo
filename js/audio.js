// ============================================================
// CLÍNICA LUMINA — Áudio Procedural Aconchegante (Web Audio)
// ============================================================
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainVal, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gainVal || 0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.03);
  }

  return {
    setMuted(v) {
      muted = !!v;
    },
    isMuted() {
      return muted;
    },
    click() {
      playTone(540, 0.09, 'triangle', 0.05, 0);
    },
    build() {
      playTone(392, 0.14, 'triangle', 0.08, 0);
      playTone(523.25, 0.18, 'triangle', 0.08, 0.07);
      playTone(659.25, 0.24, 'sine', 0.07, 0.14);
    },
    hire() {
      playTone(440, 0.14, 'sine', 0.07, 0);
      playTone(554.37, 0.16, 'sine', 0.07, 0.08);
      playTone(659.25, 0.22, 'sine', 0.07, 0.16);
    },
    cure() {
      // Acorde luminoso de kalimba
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => playTone(n, 0.32, 'sine', 0.07, i * 0.07));
    },
    milestone() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5];
      notes.forEach((n, i) => playTone(n, 0.42, 'triangle', 0.08, i * 0.08));
    },
    error() {
      playTone(240, 0.15, 'sawtooth', 0.035, 0);
      playTone(195, 0.18, 'sawtooth', 0.035, 0.09);
    },
    sparkle() {
      playTone(880, 0.16, 'sine', 0.05, 0);
      playTone(1174.66, 0.22, 'sine', 0.045, 0.07);
    }
  };
})();
