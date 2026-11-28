(function () {
  window.Leoparle = window.Leoparle || {};

  let audioCtx = null;
  let cachedFrVoice = null;

  function pickFrenchVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;

    // Priorité : voix fr-FR locale ou naturelle, puis n'importe quelle voix fr
    const frVoices = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('fr'));
    if (!frVoices.length) return null;

    const preferred =
      frVoices.find((v) => /fr-fr/i.test(v.lang) && /hortense|denise|julie|thomas|google|natural/i.test(v.name)) ||
      frVoices.find((v) => /fr-fr/i.test(v.lang)) ||
      frVoices[0];

    cachedFrVoice = preferred;
    return preferred;
  }

  if ('speechSynthesis' in window) {
    pickFrenchVoice();
    if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
      window.speechSynthesis.onvoiceschanged = pickFrenchVoice;
    }
  }

  function speak(text, slowMode) {
    if (!text || !('speechSynthesis' in window)) return false;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'fr-FR';
      utter.rate = slowMode ? 0.72 : 0.88;
      utter.pitch = 1.04;
      const voice = cachedFrVoice || pickFrenchVoice();
      if (voice) utter.voice = voice;
      window.speechSynthesis.speak(utter);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function stopSpeaking() {
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (_err) {
        // ignore
      }
    }
  }

  function isSpeechSupported() {
    return 'speechSynthesis' in window;
  }

  function getAudioContext() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function playTone(freq, duration, volume, type, delaySec) {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const now = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playStepSound(enabled) {
    if (!enabled) return;
    playTone(540, 0.075, 0.055, 'sine', 0);
  }

  function playReviewSound(enabled) {
    if (!enabled) return;
    playTone(410, 0.09, 0.05, 'triangle', 0);
  }

  function playStartSound(enabled) {
    if (!enabled) return;
    playTone(440, 0.09, 0.06, 'sine', 0);
    playTone(660, 0.13, 0.07, 'sine', 0.08);
  }

  function playFanfare(enabled) {
    if (!enabled) return;
    // Petit accord joyeux (Do - Mi - Sol - Do)
    playTone(523.25, 0.16, 0.07, 'triangle', 0);
    playTone(659.25, 0.16, 0.07, 'triangle', 0.1);
    playTone(783.99, 0.18, 0.075, 'triangle', 0.2);
    playTone(1046.5, 0.34, 0.08, 'sine', 0.32);
  }

  window.Leoparle.speech = {
    speak,
    stopSpeaking,
    isSpeechSupported,
    playStepSound,
    playReviewSound,
    playStartSound,
    playFanfare
  };
})();
