// Emberlight — staged scenes for screenshots. A `?shot=start|play|end`
// query puts the game into a real state (title, mid-wave, game over) with
// a seeded layout, so the screenshots are true renders of the game's own
// code, framed the same way every time. Normal play never passes a query.

import { EMBER } from './config.js';
import { mulberry32, range } from './random.js';
import { quotaFor, startRun } from './world.js';

function placeEmber(world, rng, golden, x, y) {
  world.embers.push({
    x,
    y,
    baseX: x,
    phase: rng() * Math.PI * 2,
    golden,
    fall: range(rng, EMBER.fallMin, EMBER.fallMax),
    swayAmp: range(rng, 10, EMBER.swayAmp),
    swaySpeed: range(rng, 0.8, EMBER.swaySpeed),
    age: rng() * 10,
  });
}

function placeMoth(world, rng, x, y, vx) {
  world.moths.push({
    x,
    y,
    vx,
    phase: rng() * Math.PI * 2,
    radius: range(rng, 15, 19),
    swayAmp: range(rng, 30, 70),
    swaySpeed: range(rng, 0.6, 1.1),
    baseY: y,
  });
}

function stagePlay(world, seed) {
  const rng = mulberry32(seed);
  startRun(world);
  world.score = 1240;
  world.wave = 3;
  world.lives = 2;
  world.combo = 3;
  world.comboTimer = 2.5;
  world.quota = quotaFor(3);
  world.quotaGot = 7;
  world.collected = 23;
  world.embers = [];
  world.moths = [];
  const { width, height } = world;
  // A busy mid-wave field: embers scattered, one golden ember glowing
  // beside a moth, the wisp mid-flight with a trail behind it.
  const spots = [
    [0.16, 0.3], [0.3, 0.22], [0.44, 0.36], [0.58, 0.24],
    [0.72, 0.34], [0.84, 0.26], [0.24, 0.52], [0.66, 0.55],
    [0.86, 0.58], [0.5, 0.68], [0.12, 0.7], [0.78, 0.74],
  ];
  for (const [fx, fy] of spots) placeEmber(world, rng, false, width * fx, height * fy);
  placeEmber(world, rng, true, width * 0.62, height * 0.42);
  placeMoth(world, rng, width * 0.68, height * 0.44, -70);
  placeMoth(world, rng, width * 0.24, height * 0.3, 85);
  placeMoth(world, rng, width * 0.9, height * 0.62, -95);
  placeMoth(world, rng, width * 0.42, height * 0.78, 60);
  const p = world.player;
  p.x = width * 0.38;
  p.y = height * 0.58;
  p.dirX = 0.7;
  p.dirY = -0.4;
  p.trail = [];
  for (let i = 1; i <= 10; i++) {
    p.trail.push({ x: p.x - i * 9, y: p.y + i * 5 });
  }
  world.floaters = [{ x: width * 0.5, y: height * 0.5, text: '+20', color: '#fff3c4', life: 2.5 }];
  for (let i = 0; i < 10; i++) {
    world.particles.push({
      x: width * 0.5 + range(rng, -30, 30),
      y: height * 0.5 + range(rng, -30, 30),
      vx: range(rng, -60, 60),
      vy: range(rng, -60, 60),
      life: range(rng, 0.3, 0.6),
      maxLife: 0.7,
      color: '#ffc94d',
      size: range(rng, 2, 4),
    });
  }
  // Keep the field alive from here: the moths and embers drift as usual.
  world._staged = true;
}

function stageEnd(world, seed) {
  const rng = mulberry32(seed);
  startRun(world);
  world.score = 2480;
  world.best = 2480;
  world.wave = 4;
  world.lives = 0;
  world.collected = 37;
  world.quota = quotaFor(4);
  world.quotaGot = 11;
  world.deathReason = 'A shadow moth snuffed your light.';
  world.mode = 'gameover';
  world.embers = [];
  world.moths = [];
  const { width, height } = world;
  for (let i = 0; i < 6; i++) {
    placeEmber(world, rng, false, width * (0.12 + i * 0.15), height * (0.3 + (i % 3) * 0.16));
  }
  placeMoth(world, rng, width * 0.82, height * 0.3, -60);
  placeMoth(world, rng, width * 0.18, height * 0.68, 70);
}

function stageStart(world, seed) {
  const rng = mulberry32(seed);
  world.mode = 'title';
  world.best = 1240;
  world.embers = [];
  world.moths = [];
  const { width, height } = world;
  for (let i = 0; i < 12; i++) {
    placeEmber(world, rng, i === 4, width * (0.08 + rng() * 0.84), height * (0.15 + rng() * 0.7));
  }
  world.player.x = width / 2;
  world.player.y = height * 0.62;
}

export function stageShot(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '1') >>> 0 || 1;
  if (shot === 'play') stagePlay(world, seed);
  else if (shot === 'end') stageEnd(world, seed);
  else if (shot === 'start') stageStart(world, seed);
  else return false;
  return true;
}
