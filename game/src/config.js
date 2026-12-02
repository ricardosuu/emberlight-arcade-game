// Emberlight — tuning constants and the wave table.
// One place for every number that shapes how the game feels.

export const VIEW = {
  minWidth: 640,
  minHeight: 360,
};

export const COLORS = {
  skyTop: '#0b1030',
  skyBottom: '#1a1440',
  vignette: 'rgba(4, 6, 18, 0.55)',
  ember: '#ffc94d',
  emberCore: '#fff3c4',
  golden: '#ffb300',
  goldenCore: '#ffe082',
  mothBody: '#241a3a',
  mothWing: '#3a2a5e',
  mothEye: '#ff4d6d',
  wispGlow: '#ffd97a',
  wispCore: '#fff8e1',
  text: '#fff6d8',
  textDim: '#b9aed6',
  danger: '#ff5d73',
  ok: '#7dffb0',
};

export const PLAYER = {
  radius: 15,
  accel: 2600, // px/s^2 toward the desired velocity
  maxSpeed: 330, // px/s
  drag: 6.0, // velocity damping when no input
  dashSpeed: 980, // px/s during a dash
  dashTime: 0.18, // seconds of burst
  dashCooldown: 2.5, // seconds between dashes
  dashInvuln: 0.6, // seconds of safety after a dash
  hurtInvuln: 1.6, // seconds of safety after taking a hit
  trail: 14, // afterimages kept behind the wisp
};

export const EMBER = {
  radius: 7,
  goldenRadius: 11,
  fallMin: 26,
  fallMax: 62, // px/s downward drift
  swayAmp: 26, // px of horizontal sine sway
  swaySpeed: 1.6,
  score: 10,
  goldenScore: 50,
  goldenChance: 0.16, // share of spawned embers that are golden
};

export const MOTH = {
  radiusMin: 14,
  radiusMax: 19,
  speedMin: 55,
  speedMax: 135, // px/s, scaled by wave
  swayAmp: 70,
  swaySpeed: 1.1,
};

export const COMBO = {
  window: 2.5, // seconds to chain the next ember
  step: 0.5, // multiplier added per chained ember
  max: 5,
};

export const WAVES = {
  quotaBase: 6, // wave 1 asks for 8 embers
  quotaPerWave: 2,
  mothsBase: 2, // wave 1 fields 3 moths
  mothsPerWave: 1,
  mothsMax: 9,
  speedPerWave: 0.08, // +8% moth speed each wave
  clearBonus: 100, // times the wave number
  emberTarget: 14, // embers kept floating at once
};

export const LIVES = 3;

export const HUD = {
  scoreSize: 46,
  labelSize: 15,
  cornerSize: 26,
  comboSize: 22,
};
