/**
 * Procedural Web Audio API synthesizer for NEURAL//LINK: SIGNAL SHIFT
 * Starts only after explicit user interaction; respects mute toggle.
 */
(function (global) {
  "use strict";

  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (AudioCtx) ctx = new AudioCtx();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "sine", gainVal = 0.08, delay = 0) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSuccess(combo = 1) {
    const base = 440 + Math.min(combo, 8) * 35;
    playTone(base, 0.14, "triangle", 0.09, 0);
    playTone(base * 1.25, 0.2, "sine", 0.09, 0.08);
  }

  function playClick() {
    playTone(620, 0.05, "sine", 0.04, 0);
  }

  function playError() {
    playTone(190, 0.16, "sawtooth", 0.04, 0);
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    return muted;
  }

  function isMuted() {
    return muted;
  }

  global.SignalAudio = {
    ensureContext,
    playSuccess,
    playClick,
    playError,
    setMuted,
    isMuted
  };
})(window);
