// Emberlight — the simulation: the wisp, the embers, the shadow moths,
// waves, combos, dashes and lives. No drawing here; render.js reads the
// state this module owns.

import { COLORS, COMBO, EMBER, LIVES, MOTH, PLAYER, WAVES } from './config.js';
import { chance, mulberry32, range } from './random.js';

export function createWorld(width, height) {
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
  return {
    rng,
    width,
    height,
    time: 0,
    mode: 'title',
    score: 0,
    best: 0,
    wave: 1,
    lives: LIVES,
    combo: 0,
    comboTimer: 0,
    collected: 0,
    quota: 0,
    quotaGot: 0,
    dashReady: true,
    player: freshPlayer(width, height),
    embers: [],
    moths: [],
    particles: [],
    floaters: [],
    shake: 0,
    flash: 0,
    banner: null,
    deathReason: '',
    emberClock: 0,
  };
}

function freshPlayer(width, height) {
  return {
    x: width / 2,
    y: height * 0.62,
    vx: 0,
    vy: 0,
    dirX: 0,
    dirY: -1,
    trail: [],
    dashTime: 0,
    dashCooldown: 0,
    invuln: 0,
  };
}

export function quotaFor(wave) {
  return WAVES.quotaBase + wave * WAVES.quotaPerWave;
}

export function mothCountFor(wave) {
  return Math.min(WAVES.mothsBase + wave * WAVES.mothsPerWave, WAVES.mothsMax);
}

function speedScale(wave) {
  return 1 + (wave - 1) * WAVES.speedPerWave;
}

export function startRun(world) {
  world.score = 0;
  world.wave = 1;
  world.lives = LIVES;
  world.combo = 0;
  world.comboTimer = 0;
  world.collected = 0;
  world.quota = quotaFor(1);
  world.quotaGot = 0;
  world.player = freshPlayer(world.width, world.height);
  world.embers = [];
  world.moths = [];
  world.particles = [];
  world.floaters = [];
  world.shake = 0;
  world.flash = 0;
  world.banner = null;
  world.deathReason = '';
  world.mode = 'playing';
  seedField(world, WAVES.emberTarget);
  seedMoths(world, mothCountFor(1));
}

function seedField(world, count) {
  for (let i = 0; i < count; i++) spawnEmber(world, true);
}

function seedMoths(world, count) {
  for (let i = 0; i < count; i++) spawnMoth(world, true);
}

function spawnEmber(world, anywhere) {
  const { rng, width, height } = world;
  const golden = chance(rng, EMBER.goldenChance);
  let x = range(rng, 30, width - 30);
  let y = anywhere ? range(rng, 40, height - 60) : -14;
  if (golden && world.moths.length > 0) {
    // Golden embers pay five times the points, so they bloom near danger.
    const moth = world.moths[Math.floor(rng() * world.moths.length)];
    x = Math.max(30, Math.min(width - 30, moth.x + range(rng, -90, 90)));
    y = Math.max(40, Math.min(height - 60, moth.y + range(rng, -70, 70)));
  }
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

function spawnMoth(world, anywhere) {
  const { rng, width, height } = world;
  const fromLeft = rng() < 0.5;
  const speed = range(rng, MOTH.speedMin, MOTH.speedMax) * speedScale(world.wave);
  world.moths.push({
    x: anywhere ? range(rng, 40, width - 40) : fromLeft ? -24 : width + 24,
    y: range(rng, 70, height - 90),
    vx: fromLeft ? speed : -speed,
    phase: rng() * Math.PI * 2,
    radius: range(rng, MOTH.radiusMin, MOTH.radiusMax),
    swayAmp: range(rng, 30, MOTH.swayAmp),
    swaySpeed: range(rng, 0.6, MOTH.swaySpeed),
    baseY: 0,
  });
  const moth = world.moths[world.moths.length - 1];
  moth.baseY = moth.y;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: range(world.rng, 0.35, 0.7),
      maxLife: 0.7,
      color,
      size: range(world.rng, 2, 4.5),
    });
  }
}

function floater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 0.9 });
}

function multiplier(world) {
  return 1 + Math.min(world.combo, 8) * COMBO.step;
}

function collectEmber(world, ember, audio) {
  const mult = multiplier(world);
  const points = (ember.golden ? EMBER.goldenScore : EMBER.score) * mult;
  world.score += points;
  world.collected += 1;
  world.quotaGot += 1;
  world.combo += 1;
  world.comboTimer = COMBO.window;
  burst(world, ember.x, ember.y, ember.golden ? COLORS.golden : COLORS.ember, ember.golden ? 14 : 8, 130);
  floater(world, ember.x, ember.y - 12, `+${points}`, ember.golden ? COLORS.golden : COLORS.emberCore);
  if (ember.golden) audio.golden();
  else audio.pickup(world.combo);
  if (world.quotaGot >= world.quota) clearWave(world, audio);
}

function clearWave(world, audio) {
  const bonus = WAVES.clearBonus * world.wave;
  world.score += bonus;
  world.banner = { text: `WAVE ${world.wave} CLEAR`, sub: `+${bonus} bonus`, timer: 2.2 };
  audio.waveClear();
  world.wave += 1;
  world.quota = quotaFor(world.wave);
  world.quotaGot = 0;
  seedMoths(world, Math.max(0, mothCountFor(world.wave) - world.moths.length));
}

function hurtPlayer(world, moth, audio) {
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.shake = 14;
  world.flash = 0.55;
  world.player.invuln = PLAYER.hurtInvuln;
  burst(world, world.player.x, world.player.y, COLORS.danger, 22, 220);
  audio.hurt();
  if (world.lives <= 0) {
    world.mode = 'gameover';
    world.deathReason = 'A shadow moth snuffed your light.';
    world.best = Math.max(world.best, world.score);
    audio.gameOver();
  } else {
    world.deathReason = 'A shadow moth snuffed your light!';
    // Shove the wisp away from the moth so the next hit is not instant.
    const dx = world.player.x - moth.x;
    const dy = world.player.y - moth.y;
    const d = Math.hypot(dx, dy) || 1;
    world.player.vx = (dx / d) * 420;
    world.player.vy = (dy / d) * 420;
  }
}

function steerPlayer(world, input, dt) {
  const p = world.player;
  const axis = input.axis();
  if (axis.x !== 0 || axis.y !== 0) {
    const len = Math.hypot(axis.x, axis.y);
    const tx = (axis.x / len) * PLAYER.maxSpeed;
    const ty = (axis.y / len) * PLAYER.maxSpeed;
    p.vx += (tx - p.vx) * Math.min(1, PLAYER.accel * dt / PLAYER.maxSpeed);
    p.vy += (ty - p.vy) * Math.min(1, PLAYER.accel * dt / PLAYER.maxSpeed);
    p.dirX = axis.x / len;
    p.dirY = axis.y / len;
  } else if (input.pointerActive && input.pointerX !== null) {
    // No keys: glide toward the pointer.
    const dx = input.pointerX - p.x;
    const dy = input.pointerY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      const speed = Math.min(PLAYER.maxSpeed, d * 6);
      p.vx += ((dx / d) * speed - p.vx) * Math.min(1, 10 * dt);
      p.vy += ((dy / d) * speed - p.vy) * Math.min(1, 10 * dt);
      p.dirX = dx / d;
      p.dirY = dy / d;
    } else {
      p.vx *= Math.max(0, 1 - PLAYER.drag * dt);
      p.vy *= Math.max(0, 1 - PLAYER.drag * dt);
    }
  } else {
    p.vx *= Math.max(0, 1 - PLAYER.drag * dt);
    p.vy *= Math.max(0, 1 - PLAYER.drag * dt);
  }

  if (p.dashTime > 0) {
    p.vx = p.dirX * PLAYER.dashSpeed;
    p.vy = p.dirY * PLAYER.dashSpeed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PLAYER.radius, Math.min(world.width - PLAYER.radius, p.x));
  p.y = Math.max(PLAYER.radius + 56, Math.min(world.height - PLAYER.radius, p.y));

  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > PLAYER.trail) p.trail.pop();
}

function tryDash(world, input, audio) {
  const p = world.player;
  if (input.dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
    burst(world, p.x, p.y, COLORS.wispGlow, 10, 160);
    audio.dash();
  }
}

export function updateWorld(world, input, dt, audio) {
  world.time += dt;
  if (world.banner) {
    world.banner.timer -= dt;
    if (world.banner.timer <= 0) world.banner = null;
  }
  world.shake = Math.max(0, world.shake - 40 * dt);
  world.flash = Math.max(0, world.flash - 1.4 * dt);

  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const f of world.floaters) {
    f.y -= 42 * dt;
    f.life -= dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);

  if (world.mode !== 'playing') return;

  const p = world.player;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.dashTime = Math.max(0, p.dashTime - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  tryDash(world, input, audio);
  steerPlayer(world, input, dt);

  // Embers drift down and sway; the field is topped up as they are eaten.
  for (const e of world.embers) {
    e.age += dt;
    e.y += e.fall * dt;
    e.x = e.baseX + Math.sin(e.age * e.swaySpeed) * e.swayAmp;
  }
  world.embers = world.embers.filter((e) => e.y < world.height + 20);
  world.emberClock += dt;
  if (world.embers.length < WAVES.emberTarget && world.emberClock > 0.25) {
    world.emberClock = 0;
    spawnEmber(world, false);
  }

  // Moths cruise across the garden, wobbling as they go.
  for (const m of world.moths) {
    m.phase += dt * m.swaySpeed;
    m.x += m.vx * dt;
    m.y = m.baseY + Math.sin(m.phase) * m.swayAmp * 0.4;
    if (m.y < 70) m.y = 70;
    if (m.y > world.height - 60) m.y = world.height - 60;
  }
  world.moths = world.moths.filter((m) => m.x > -60 && m.x < world.width + 60);
  while (world.moths.length < mothCountFor(world.wave)) spawnMoth(world, false);

  // Pickups.
  for (let i = world.embers.length - 1; i >= 0; i--) {
    const e = world.embers[i];
    const r = e.golden ? EMBER.goldenRadius : EMBER.radius;
    if (Math.hypot(e.x - p.x, e.y - p.y) < PLAYER.radius + r + 6) {
      world.embers.splice(i, 1);
      collectEmber(world, e, audio);
    }
  }

  // Moth hits — only when the wisp is not shielded.
  if (p.invuln <= 0) {
    for (const m of world.moths) {
      if (Math.hypot(m.x - p.x, m.y - p.y) < PLAYER.radius + m.radius - 4) {
        hurtPlayer(world, m, audio);
        break;
      }
    }
  }
}
