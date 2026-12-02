// Emberlight — everything the player sees: the night garden, the wisp,
// the embers and moths, and the HUD (score on top, lives in a corner,
// the wave number, and the game-over panel). Canvas 2D, no images.

import { COLORS, EMBER, HUD, LIVES, PLAYER } from './config.js';
import { mulberry32 } from './random.js';

const STAR_SEED = 20261201;

function starfield(width, height) {
  const rng = mulberry32(STAR_SEED);
  const stars = [];
  const count = Math.floor((width * height) / 9000);
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * width,
      y: rng() * height * 0.75,
      r: 0.6 + rng() * 1.6,
      twinkle: rng() * Math.PI * 2,
    });
  }
  return stars;
}

let cachedStars = null;
let cachedSize = '';

function starsFor(width, height) {
  const key = `${width}x${height}`;
  if (!cachedStars || cachedSize !== key) {
    cachedStars = starfield(width, height);
    cachedSize = key;
  }
  return cachedStars;
}

function glowCircle(ctx, x, y, radius, inner, outer) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawBackground(ctx, world) {
  const { width, height } = world;
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, COLORS.skyTop);
  sky.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  for (const s of starsFor(width, height)) {
    const a = 0.35 + 0.35 * Math.sin(world.time * 1.4 + s.twinkle);
    ctx.globalAlpha = Math.max(0.08, a);
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Low garden silhouettes: dark rolling hills at the bottom.
  ctx.fillStyle = 'rgba(8, 10, 26, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height - 46);
  ctx.bezierCurveTo(width * 0.25, height - 78, width * 0.45, height - 22, width * 0.7, height - 52);
  ctx.bezierCurveTo(width * 0.85, height - 70, width * 0.95, height - 40, width, height - 48);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawEmber(ctx, e) {
  const r = e.golden ? EMBER.goldenRadius : EMBER.radius;
  const pulse = 1 + 0.18 * Math.sin(e.age * 5);
  glowCircle(ctx, e.x, e.y, r * 3.4 * pulse, e.golden ? 'rgba(255, 179, 0, 0.55)' : 'rgba(255, 201, 77, 0.5)', 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = e.golden ? COLORS.goldenCore : COLORS.emberCore;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * pulse, 0, Math.PI * 2);
  ctx.fill();
  if (e.golden) {
    ctx.strokeStyle = COLORS.golden;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r * 1.7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMoth(ctx, m, time) {
  // A shadow moth: dark body, broad wings, two red eyes. It must read as
  // danger at a glance, even shrunk to a thumbnail.
  ctx.save();
  ctx.translate(m.x, m.y);
  const flap = Math.sin(time * 6 + m.phase) * 0.35;
  ctx.fillStyle = COLORS.mothWing;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap));
    ctx.beginPath();
    ctx.ellipse(side * m.radius * 0.7, -m.radius * 0.25, m.radius * 0.85, m.radius * 0.5, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  glowCircle(ctx, 0, 0, m.radius * 1.9, 'rgba(255, 77, 109, 0.16)', 'rgba(255, 77, 109, 0)');
  ctx.fillStyle = COLORS.mothBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, m.radius * 0.62, m.radius * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.mothEye;
  ctx.beginPath();
  ctx.arc(-m.radius * 0.22, -m.radius * 0.28, 2.6, 0, Math.PI * 2);
  ctx.arc(m.radius * 0.22, -m.radius * 0.28, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const blink = p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return;
  // Trail of cooling light.
  for (let i = p.trail.length - 1; i >= 1; i--) {
    const t = p.trail[i];
    const fade = (1 - i / p.trail.length) * 0.35;
    ctx.globalAlpha = fade;
    ctx.fillStyle = COLORS.wispGlow;
    ctx.beginPath();
    ctx.arc(t.x, t.y, PLAYER.radius * (0.4 + 0.5 * (1 - i / p.trail.length)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const dashing = p.dashTime > 0;
  const glowR = dashing ? PLAYER.radius * 4.4 : PLAYER.radius * 3.2;
  glowCircle(ctx, p.x, p.y, glowR, 'rgba(255, 217, 122, 0.65)', 'rgba(255, 217, 122, 0)');
  // Lantern cage: two arcs around a bright core.
  ctx.strokeStyle = COLORS.wispGlow;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = COLORS.wispCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius * 0.52, 0, Math.PI * 2);
  ctx.fill();
  // Eyes: the wisp looks where it flies.
  ctx.fillStyle = '#3a2a12';
  ctx.beginPath();
  ctx.arc(p.x + p.dirX * 4 - 3.4, p.y + p.dirY * 4 - 1, 2.1, 0, Math.PI * 2);
  ctx.arc(p.x + p.dirX * 4 + 3.4, p.y + p.dirY * 4 - 1, 2.1, 0, Math.PI * 2);
  ctx.fill();
  if (p.dashCooldown <= 0) {
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = '700 20px "Trebuchet MS", Verdana, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 0.9);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function lanternIcon(ctx, x, y, lit) {
  if (lit) {
    glowCircle(ctx, x, y, 13, 'rgba(255, 217, 122, 0.7)', 'rgba(255, 217, 122, 0)');
    ctx.fillStyle = COLORS.wispCore;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLORS.wispGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(185, 174, 214, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 9.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 5);
    ctx.lineTo(x + 5, y + 5);
    ctx.moveTo(x + 5, y - 5);
    ctx.lineTo(x - 5, y + 5);
    ctx.stroke();
  }
}

function drawHud(ctx, world) {
  const { width } = world;
  // Top band so the numbers stay readable over any background.
  ctx.fillStyle = 'rgba(4, 6, 18, 0.42)';
  ctx.fillRect(0, 0, width, 66);

  // Lives, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 ${HUD.labelSize}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText('LIVES', 20, 26);
  for (let i = 0; i < LIVES; i++) {
    lanternIcon(ctx, 34 + i * 30, 46, i < world.lives);
  }

  // Score, top-center and big.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 ${HUD.labelSize}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText('SCORE', width / 2, 24);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 ${HUD.scoreSize}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.shadowColor = 'rgba(255, 201, 77, 0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score), width / 2, 62);
  ctx.shadowBlur = 0;

  // Wave and quota, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 ${HUD.labelSize}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText('WAVE', width - 20, 26);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 ${HUD.cornerSize}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText(String(world.wave), width - 20, 56);

  // Ember quota under the score, and the combo beneath it.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.textDim;
  ctx.font = `600 15px "Trebuchet MS", Verdana, sans-serif`;
  ctx.fillText(`EMBERS ${world.quotaGot}/${world.quota}`, width / 2, 88);
  if (world.combo >= 2) {
    const mult = 1 + Math.min(world.combo, 8) * 0.5;
    ctx.fillStyle = COLORS.golden;
    ctx.font = `800 ${HUD.comboSize}px "Trebuchet MS", Verdana, sans-serif`;
    ctx.fillText(`COMBO x${mult.toFixed(1)}`, width / 2, 114);
    const barW = 110;
    const frac = Math.max(0, world.comboTimer / 2.5);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.fillRect(width / 2 - barW / 2, 122, barW, 5);
    ctx.fillStyle = COLORS.golden;
    ctx.fillRect(width / 2 - barW / 2, 122, barW * frac, 5);
  }

  // Dash readiness, bottom-center.
  const p = world.player;
  ctx.textAlign = 'center';
  ctx.font = '600 13px "Trebuchet MS", Verdana, sans-serif';
  if (p.dashCooldown <= 0) {
    ctx.fillStyle = COLORS.ok;
    ctx.fillText('DASH READY  [SPACE]', width / 2, world.height - 14);
  } else {
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(`DASH ${p.dashCooldown.toFixed(1)}s`, width / 2, world.height - 14);
  }
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const { width, height } = world;
  const a = Math.min(1, world.banner.timer);
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.ok;
  ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = 'rgba(125, 255, 176, 0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner.text, width / 2, height * 0.42);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(world.banner.sub, width / 2, height * 0.42 + 38);
  ctx.globalAlpha = 1;
}

function panel(ctx, world, lines) {
  const { width, height } = world;
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  let y = height * 0.26;
  for (const line of lines) {
    ctx.fillStyle = line.color;
    ctx.font = line.font;
    if (line.glow) {
      ctx.shadowColor = line.glow;
      ctx.shadowBlur = 20;
    }
    ctx.fillText(line.text, width / 2, y);
    ctx.shadowBlur = 0;
    y += line.gap;
  }
}

function drawTitle(ctx, world) {
  const { width, height } = world;
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  panel(ctx, world, [
    { text: 'EMBERLIGHT', color: COLORS.text, font: '800 72px "Trebuchet MS", Verdana, sans-serif', gap: 84, glow: 'rgba(255, 201, 77, 0.7)' },
    { text: 'Keep the light alive.', color: COLORS.ember, font: 'italic 600 24px "Trebuchet MS", Verdana, sans-serif', gap: 52 },
    { text: 'Gather embers. Dodge the shadow moths.', color: COLORS.textDim, font: '600 19px "Trebuchet MS", Verdana, sans-serif', gap: 34 },
    { text: 'Golden embers are worth 5x — but they bloom near danger.', color: COLORS.textDim, font: '600 19px "Trebuchet MS", Verdana, sans-serif', gap: 34 },
    { text: 'Move: WASD / arrows / mouse    Dash: SPACE or click    Pause: P', color: COLORS.textDim, font: '600 17px "Trebuchet MS", Verdana, sans-serif', gap: 62 },
  ]);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', width / 2, height * 0.26 + 84 + 52 + 34 + 34 + 62 + 30);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '600 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST SCORE  ${world.best}`, width / 2, height - 28);
  }
}

function drawGameOver(ctx, world) {
  const { width, height } = world;
  panel(ctx, world, [
    { text: 'GAME OVER', color: COLORS.danger, font: '800 64px "Trebuchet MS", Verdana, sans-serif', gap: 76, glow: 'rgba(255, 93, 115, 0.6)' },
    { text: world.deathReason, color: COLORS.textDim, font: '600 20px "Trebuchet MS", Verdana, sans-serif', gap: 58 },
    { text: 'FINAL SCORE', color: COLORS.textDim, font: `600 ${HUD.labelSize}px "Trebuchet MS", Verdana, sans-serif`, gap: 56 },
    { text: String(world.score), color: COLORS.text, font: `800 64px "Trebuchet MS", Verdana, sans-serif`, gap: 44, glow: 'rgba(255, 201, 77, 0.7)' },
    { text: `WAVE ${world.wave}   ·   EMBERS GATHERED ${world.collected}   ·   BEST ${world.best}`, color: COLORS.textDim, font: '600 19px "Trebuchet MS", Verdana, sans-serif', gap: 66 },
  ]);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', width / 2, height * 0.26 + 76 + 58 + 56 + 44 + 66 + 26);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx, world) {
  const { width, height } = world;
  ctx.fillStyle = 'rgba(4, 6, 18, 0.6)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', width / 2, height / 2 - 8);
  ctx.fillStyle = COLORS.textDim;
  ctx.font = '600 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P to resume', width / 2, height / 2 + 34);
}

export function drawWorld(ctx, world) {
  ctx.save();
  if (world.shake > 0.2) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, world);
  for (const e of world.embers) drawEmber(ctx, e);
  for (const m of world.moths) drawMoth(ctx, m, world.time);
  if (world.mode !== 'title') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  // Vignette to keep the eye in the middle of the garden.
  const v = ctx.createRadialGradient(
    world.width / 2, world.height / 2, Math.min(world.width, world.height) * 0.42,
    world.width / 2, world.height / 2, Math.max(world.width, world.height) * 0.75,
  );
  v.addColorStop(0, 'rgba(4, 6, 18, 0)');
  v.addColorStop(1, COLORS.vignette);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, world.width, world.height);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${world.flash * 0.32})`;
    ctx.fillRect(0, 0, world.width, world.height);
  }
  ctx.restore();

  if (world.mode === 'playing' || world.mode === 'paused' || world.mode === 'gameover') drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.mode === 'title') drawTitle(ctx, world);
  if (world.mode === 'gameover') drawGameOver(ctx, world);
  if (world.mode === 'paused') drawPaused(ctx, world);
}
