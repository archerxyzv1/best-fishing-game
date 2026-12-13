// Last Light Lagoon boot: canvas sizing, the fixed-step loop, sound events,
// and the ?shot= screenshot scenes (staged once, then held still).

import { ensureAudio, isMuted, playEvent, toggleMute } from './audio.js';
import { attachInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, update } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const world = createWorld(seed);
const shot = params.get('shot');
if (shot) stageShot(shot, world);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
  canvas.width = Math.round(1280 * scale * dpr);
  canvas.height = Math.round(720 * scale * dpr);
  ctx.setTransform(canvas.width / 1280, 0, 0, canvas.height / 720, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const input = attachInput(canvas, world, {
  onGesture: ensureAudio,
  onMute: () => { toggleMute(); },
});

const PHASE_LINES = {
  title: 'Last Light Lagoon. Press space or click to start day one.',
  aim: 'Hold space or the mouse to charge your cast.',
  wait: 'Waiting for a bite.',
  bite: 'A fish is biting. Press now to hook it.',
  reel: 'Reeling. Hold to pull, ease off when the fish fights.',
  caught: 'Caught one. Click to cast again.',
  dayend: 'Day complete. Choose an upgrade.',
  gameover: 'The day fell short of quota. Press R to fish again.',
};
let lastPhase = '';

const STEP = 1 / 120;
let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  if (shot) { draw(ctx, world, isMuted()); return; } // staged scene, held still
  acc += Math.min(0.1, (now - last) / 1000);
  last = now;
  while (acc >= STEP) {
    update(world, STEP, input.held);
    acc -= STEP;
  }
  for (const e of world.events.splice(0)) playEvent(e);
  if (world.phase !== lastPhase) {
    lastPhase = world.phase;
    if (PHASE_LINES[lastPhase]) status.textContent = PHASE_LINES[lastPhase];
  }
  draw(ctx, world, isMuted());
}
requestAnimationFrame(frame);
