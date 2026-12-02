// Emberlight — all sound is synthesized with WebAudio: short oscillator
// blips, no audio files, nothing fetched. Safe to call before any user
// gesture; the context stays suspended until the first one.

export function createAudio() {
  const audio = {
    muted: false,
    context: null,
    master: null,
  };

  audio.unlock = function unlock() {
    if (audio.context) {
      if (audio.context.state === 'suspended') audio.context.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      audio.context = new Ctor();
      audio.master = audio.context.createGain();
      audio.master.gain.value = 0.16;
      audio.master.connect(audio.context.destination);
    } catch {
      audio.context = null;
    }
  };

  function blip(freqStart, freqEnd, duration, type, volume) {
    if (audio.muted || !audio.context || !audio.master) return;
    if (audio.context.state !== 'running') return;
    try {
      const now = audio.context.currentTime;
      const osc = audio.context.createOscillator();
      const gain = audio.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + duration);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  audio.pickup = function pickup(combo) {
    const base = 620 + Math.min(combo, 8) * 45;
    blip(base, base * 1.6, 0.12, 'sine', 0.5);
  };

  audio.golden = function golden() {
    blip(880, 1760, 0.22, 'triangle', 0.5);
    setTimeout(() => blip(1320, 2200, 0.18, 'sine', 0.35), 70);
  };

  audio.dash = function dash() {
    blip(300, 900, 0.14, 'sawtooth', 0.16);
  };

  audio.hurt = function hurt() {
    blip(220, 55, 0.35, 'sawtooth', 0.5);
  };

  audio.waveClear = function waveClear() {
    blip(523, 523, 0.12, 'triangle', 0.4);
    setTimeout(() => blip(659, 659, 0.12, 'triangle', 0.4), 110);
    setTimeout(() => blip(784, 1046, 0.25, 'triangle', 0.45), 220);
  };

  audio.gameOver = function gameOver() {
    blip(392, 392, 0.2, 'triangle', 0.4);
    setTimeout(() => blip(330, 330, 0.2, 'triangle', 0.4), 180);
    setTimeout(() => blip(262, 131, 0.5, 'triangle', 0.45), 360);
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    return audio.muted;
  };

  return audio;
}
