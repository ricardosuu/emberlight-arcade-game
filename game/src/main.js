// Emberlight — the frame loop and the state machine: title, playing,
// paused, game over. Wires input, audio, the simulation and the renderer
// together, and nothing else.

import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, startRun, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();
const world = createWorld(960, 540);

// Exposed for play-testing and screenshots: window.__emberlight.world
// is the live simulation state.
window.__emberlight = { world };

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(640, canvas.clientWidth);
  const h = Math.max(360, canvas.clientHeight);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  world.width = w;
  world.height = h;
  world.player.x = Math.min(world.player.x, w - 16);
  world.player.y = Math.min(world.player.y, h - 16);
}

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function beginRun() {
  audio.unlock();
  startRun(world);
  announce(`Wave 1. Score 0. ${world.lives} lives.`);
}

function togglePause() {
  if (world.mode === 'playing') {
    world.mode = 'paused';
    announce('Paused.');
  } else if (world.mode === 'paused') {
    world.mode = 'playing';
    announce('Resumed.');
  }
}

function onConfirm() {
  if (world.mode === 'title' || world.mode === 'gameover') beginRun();
}

let last = performance.now();
let lastAnnouncedScore = -1;
let lastAnnouncedWave = -1;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const once = input.consume();

  if (once.mute) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (once.pause) togglePause();
  if (once.confirm) onConfirm();

  if (world.mode === 'playing') {
    updateWorld(world, { ...input, dash: once.dash }, dt, audio);
    if (world.score !== lastAnnouncedScore || world.wave !== lastAnnouncedWave) {
      lastAnnouncedScore = world.score;
      lastAnnouncedWave = world.wave;
      announce(`Score ${world.score}. Wave ${world.wave}. ${world.lives} lives.`);
    }
    if (world.mode === 'gameover') {
      announce(`Game over. Final score ${world.score}. Wave ${world.wave}.`);
    }
  } else if (world.mode === 'title') {
    // The title screen's garden stays alive: embers drift behind the panel.
    world.time += dt;
    for (const e of world.embers) {
      e.age += dt;
      e.y += e.fall * dt * 0.6;
      e.x = e.baseX + Math.sin(e.age * e.swaySpeed) * e.swayAmp;
      if (e.y > world.height + 20) {
        e.y = -14;
        e.baseX = 30 + Math.random() * (world.width - 60);
      }
    }
  } else {
    // Paused and game-over scenes still age their particles and banners.
    updateWorld(world, { ...input, dash: false }, 0, audio);
    world.time += dt;
  }

  drawWorld(ctx, world);
  requestAnimationFrame(frame);
}

function boot() {
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  const staged = stageShot(world);
  if (!staged) {
    world.mode = 'title';
    // A quiet garden behind the title: a few embers already drifting.
    for (let i = 0; i < 12; i++) {
      world.embers.push({
        x: 40 + Math.random() * (world.width - 80),
        y: 40 + Math.random() * (world.height - 120),
        baseX: 0,
        phase: Math.random() * Math.PI * 2,
        golden: i === 4,
        fall: 26 + Math.random() * 36,
        swayAmp: 10 + Math.random() * 16,
        swaySpeed: 0.8 + Math.random() * 0.8,
        age: Math.random() * 10,
      });
      world.embers[i].baseX = world.embers[i].x;
    }
  }
  announce('Emberlight. Press Enter or click to begin.');
  requestAnimationFrame(frame);
}

boot();
