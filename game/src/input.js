// Keyboard, mouse and touch, unified: one "hold" button (Space / mouse /
// touch) charges, casts, hooks and reels; letter keys handle pause, logbook,
// mute and upgrade picks.

import { click, key, press, release } from './world.js';

export function attachInput(canvas, world, hooks) {
  const state = { held: false };
  let holdSource = null;

  const toGame = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
  };

  const down = (source, e) => {
    hooks.onGesture();
    if (holdSource) return;
    if (e) {
      const p = toGame(e);
      if (click(world, p.x, p.y)) return; // upgrade card consumed the click
    }
    holdSource = source;
    state.held = true;
    press(world);
  };
  const up = (source) => {
    if (holdSource !== source) return;
    holdSource = null;
    state.held = false;
    release(world);
  };

  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); down('pointer', e); });
  window.addEventListener('pointerup', () => up('pointer'));
  window.addEventListener('pointercancel', () => up('pointer'));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'spacebar') {
      e.preventDefault();
      if (!e.repeat) down('space', null);
      return;
    }
    if (k === 'm') { hooks.onGesture(); hooks.onMute(); return; }
    if (['p', 'escape', 'l', 'r', 'enter', '1', '2', '3'].includes(k)) {
      hooks.onGesture();
      key(world, k);
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === ' ') up('space');
  });
  window.addEventListener('blur', () => { up('pointer'); up('space'); });

  return state;
}
