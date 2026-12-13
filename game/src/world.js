// Last Light Lagoon: the whole game simulation. Rendering reads this state;
// input calls press()/release()/key()/click(); main drains `events` for sound.
//
// A day lasts DAY_SECONDS. Cast with a charged power meter, wait for the bite,
// hook inside the window, then reel against a tension meter while the fish
// fights in bursts. Meet the day's coin quota to earn an upgrade and fish the
// next day under a new sky; miss it and the run ends with the logbook.

import { DAY_SECONDS, DOCK, FIELD, PALETTES, SPECIES, UPGRADES, quotaForDay } from './config.js';
import { clamp, lerp, makeRng } from './random.js';

const ROD_BASE = { x: DOCK.anglerX + 30, y: DOCK.deckY - 96 };
const ROD_LEN = 215;

export function rodTip(s) {
  const a = s.rodAngle;
  return { x: ROD_BASE.x + Math.cos(a) * ROD_LEN, y: ROD_BASE.y + Math.sin(a) * ROD_LEN };
}
export { ROD_BASE, ROD_LEN };

function pickSpecies(s, depthBonus) {
  const lure = s.upgrades.lure || 0;
  const dayBonus = (s.day - 1) * 1.6 + depthBonus * 6;
  const weightOf = (sp) => {
    switch (sp.rarity) {
      case 'junk': return 5;
      case 'common': return 44;
      case 'uncommon': return 25 + dayBonus * 0.4;
      case 'rare': return 13 + lure * 7 + dayBonus;
      case 'epic': return 5 + lure * 2.5 + dayBonus * 0.7;
      case 'legendary': return 1.4 + lure * 1.2 + dayBonus * 0.45;
      default: return 1;
    }
  };
  let total = 0;
  for (const sp of SPECIES) total += weightOf(sp);
  let roll = s.rng() * total;
  for (const sp of SPECIES) { roll -= weightOf(sp); if (roll <= 0) return sp; }
  return SPECIES[0];
}

function makeFish(s, species) {
  const w = species.weight[0] + s.rng() * (species.weight[1] - species.weight[0]);
  return { species, weight: Math.round(w * 10) / 10 };
}

function spawnAmbient(s) {
  s.fish = [];
  for (let i = 0; i < 8; i++) {
    const sp = SPECIES[Math.floor(s.rng() * 8)]; // the everyday swimmers
    const dir = s.rng() < 0.5 ? 1 : -1;
    s.fish.push({
      species: sp, x: 380 + s.rng() * 840, dir,
      y: FIELD.waterY + 70 + s.rng() * 320,
      speed: 22 + s.rng() * 34, phase: s.rng() * 6.28,
      scale: 0.55 + s.rng() * 0.5,
    });
  }
}

export function createWorld(seed) {
  const s = {
    rng: makeRng(seed), t: 0, phase: 'title', paused: false, showLog: false,
    day: 1, timeLeft: DAY_SECONDS, coins: 0, totalCoins: 0, quota: quotaForDay(1),
    combo: 0, bestCombo: 0, catches: [], log: {}, upgrades: {}, upgradeChoices: [],
    power: 0, powerDir: 1, castT: 0, castFrom: { x: 0, y: 0 }, castTo: { x: 0, y: 0 },
    bobber: { x: 0, y: 0 }, hookDepth: 120, waitT: 0, biteIn: 0, nibbles: [],
    biter: null, biteT: 0, biteWindow: 0.85,
    hooked: null, progress: 0, tension: 0, struggle: 0, struggleT: 0, snapT: 0, slackT: 0,
    rodAngle: -0.85, rodBend: 0, shake: 0, pendingEnd: false,
    card: null, toast: null, particles: [], floaters: [], events: [], fish: [],
    stats: { casts: 0, hookedCount: 0, snapped: 0, escaped: 0, perfects: 0 },
  };
  spawnAmbient(s);
  return s;
}

export const palette = (s) => PALETTES[(s.day - 1) % PALETTES.length];
export const comboMult = (s) => 1 + Math.min(s.combo, 4) * 0.25;
const dayLength = (s) => DAY_SECONDS + (s.upgrades.lantern || 0) * 20;

function toast(s, text, color = '#ffffff') { s.toast = { text, color, t: 0 }; }
function floater(s, x, y, text, color, size = 30) {
  s.floaters.push({ x, y, text, color, size, t: 0 });
}
export function burst(s, x, y, n, colors, speed = 160, gravity = 420, size = 4, life = 0.8) {
  for (let i = 0; i < n; i++) {
    const a = s.rng() * Math.PI * 2, v = speed * (0.3 + s.rng() * 0.9);
    s.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.55,
      g: gravity, size: size * (0.5 + s.rng()), life: life * (0.6 + s.rng() * 0.8), t: 0,
      color: colors[Math.floor(s.rng() * colors.length)],
    });
  }
}
function splash(s, x, big = false) {
  burst(s, x, FIELD.waterY, big ? 46 : 22, ['#eaf7ff', '#bfe6f7', '#8fd0ee'], big ? 240 : 150, 520, 4.5, 0.75);
  s.events.push(big ? 'splashBig' : 'splash');
}

function startDay(s) {
  s.coins = 0; s.catches = []; s.quota = quotaForDay(s.day);
  s.timeLeft = dayLength(s); s.phase = 'aim'; s.pendingEnd = false;
  s.hooked = null; s.biter = null; s.card = null;
  spawnAmbient(s);
}

function startRun(s) {
  s.day = 1; s.totalCoins = 0; s.combo = 0; s.bestCombo = 0;
  s.log = {}; s.upgrades = {};
  s.stats = { casts: 0, hookedCount: 0, snapped: 0, escaped: 0, perfects: 0 };
  startDay(s);
  toast(s, 'Day 1 — Dawn. Earn ' + s.quota + ' coins before dark!', '#ffe9b0');
}

function endDay(s) {
  s.hooked = null; s.biter = null;
  if (s.coins >= s.quota) {
    s.phase = 'dayend'; s.events.push('dayend');
    const pool = [...UPGRADES];
    s.upgradeChoices = [];
    for (let i = 0; i < 3; i++) s.upgradeChoices.push(pool.splice(Math.floor(s.rng() * pool.length), 1)[0]);
  } else {
    s.phase = 'gameover'; s.events.push('gameover');
  }
}

function afterCatch(s) {
  s.card = null;
  if (s.pendingEnd || s.timeLeft <= 0) endDay(s);
  else s.phase = 'aim';
}

function loseFish(s, kind) {
  if (kind === 'snap') { s.stats.snapped++; toast(s, 'The line snapped!', '#ff9d8a'); s.events.push('snap'); }
  if (kind === 'escape') { s.stats.escaped++; toast(s, 'It slipped the hook…', '#ffd9a0'); s.events.push('escape'); }
  if (kind === 'steal') { toast(s, 'Too slow — it stole the bait!', '#ffd9a0'); s.events.push('escape'); }
  if (!(s.upgrades.gloves > 0 && kind !== 'snap')) s.combo = 0;
  s.hooked = null; s.biter = null; s.shake = Math.max(s.shake, 6);
  if (s.pendingEnd || s.timeLeft <= 0) endDay(s); else s.phase = 'aim';
}

export function press(s) {
  if (s.paused) return;
  s.events.push('press');
  switch (s.phase) {
    case 'title': startRun(s); break;
    case 'aim': s.phase = 'charge'; s.power = 0; s.powerDir = 1; break;
    case 'wait': // reel the empty line back in
      s.phase = 'aim'; s.biter = null; toast(s, 'Reeled in. Cast again!', '#cfe8f7'); break;
    case 'bite': {
      const perfect = s.biteT < s.biteWindow * 0.38;
      s.hooked = { ...s.biter, perfect, x: s.bobber.x, y: FIELD.waterY + s.hookDepth };
      s.biter = null; s.phase = 'reel';
      s.progress = 0; s.tension = 26; s.snapT = 0; s.slackT = 0;
      s.struggle = 0; s.struggleT = 0.9 + s.rng() * 0.8;
      s.stats.hookedCount++;
      if (perfect) { s.stats.perfects++; floater(s, s.bobber.x, FIELD.waterY - 70, 'PERFECT HOOK!', '#ffd94d', 36); }
      splash(s, s.bobber.x, true);
      s.events.push(perfect ? 'perfect' : 'hook');
      break;
    }
    case 'caught': afterCatch(s); break;
    case 'gameover': startRun(s); break;
    default: break;
  }
}

export function release(s) {
  if (s.paused || s.phase !== 'charge') return;
  const tip = rodTip(s);
  s.castFrom = { x: tip.x, y: tip.y };
  s.castTo = { x: 440 + s.power * 700, y: FIELD.waterY };
  s.hookDepth = 70 + s.power * 210;
  s.castT = 0; s.phase = 'cast'; s.stats.casts++;
  s.events.push('cast');
}

export function key(s, k) {
  if (k === 'p' || k === 'escape') {
    if (s.phase !== 'title') s.paused = !s.paused;
    return;
  }
  if (s.paused) return;
  if (k === 'l') { s.showLog = !s.showLog; return; }
  if (s.showLog) { s.showLog = false; return; }
  if (s.phase === 'dayend' && ['1', '2', '3'].includes(k)) chooseUpgrade(s, Number(k) - 1);
  else if (k === 'r' && (s.phase === 'gameover' || s.phase === 'dayend')) startRun(s);
  else if (k === 'enter' && (s.phase === 'title' || s.phase === 'gameover')) press(s);
}

export function click(s, x, y) {
  if (s.phase === 'dayend' && !s.paused) {
    // Upgrade cards: three 300x190 panels centred at y=470 (see render.js).
    for (let i = 0; i < 3; i++) {
      const cx = 640 + (i - 1) * 330;
      if (Math.abs(x - cx) < 150 && Math.abs(y - 470) < 95) { chooseUpgrade(s, i); return true; }
    }
  }
  return false;
}

function chooseUpgrade(s, i) {
  const up = s.upgradeChoices[i];
  if (!up) return;
  s.upgrades[up.id] = (s.upgrades[up.id] || 0) + 1;
  s.events.push('upgrade');
  s.day++;
  startDay(s);
  toast(s, 'Day ' + s.day + ' — ' + palette(s).name + '. Quota ' + s.quota + ' coins!', '#ffe9b0');
}

function landCatch(s) {
  const h = s.hooked;
  const sp = h.species;
  const basket = 1 + (s.upgrades.basket || 0) * 0.25;
  const perfectBonus = h.perfect ? (s.upgrades.charm ? 2 : 1.5) : 1;
  const isJunk = sp.rarity === 'junk';
  const value = Math.max(2, Math.round(h.weight * sp.value * (isJunk ? 1 : comboMult(s)) * basket * perfectBonus));
  s.coins += value; s.totalCoins += value;
  if (!isJunk) { s.combo++; s.bestCombo = Math.max(s.bestCombo, s.combo); }
  const entry = { species: sp, weight: h.weight, value, perfect: h.perfect };
  s.catches.push(entry);
  const log = s.log[sp.id] || (s.log[sp.id] = { count: 0, best: 0, total: 0 });
  log.count++; log.best = Math.max(log.best, h.weight); log.total += value;
  s.card = { ...entry, t: 0 };
  s.phase = 'caught'; s.hooked = null;
  burst(s, DOCK.edgeX + 30, FIELD.waterY - 40, 42, ['#ffd94d', '#fff3c4', '#ffb36b', '#ffffff'], 230, 300, 4, 1.1);
  splash(s, DOCK.edgeX + 16, true);
  floater(s, DOCK.edgeX + 60, FIELD.waterY - 130, '+' + value + ' coins', '#ffd94d', 34);
  s.events.push(isJunk ? 'junk' : 'caught');
}

export function update(s, dt, held) {
  if (s.paused) return;
  s.t += dt;
  s.shake = Math.max(0, s.shake - dt * 26);
  if (s.toast) { s.toast.t += dt; if (s.toast.t > 2.6) s.toast = null; }
  for (const p of s.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  s.particles = s.particles.filter((p) => p.t < p.life);
  for (const f of s.floaters) { f.t += dt; f.y -= 44 * dt; }
  s.floaters = s.floaters.filter((f) => f.t < 1.6);

  // Ambient fish always swim (also behind the title and summary screens).
  for (const f of s.fish) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1240) f.dir = -1;
    if (f.x < 360) f.dir = 1;
  }

  const timed = ['aim', 'charge', 'cast', 'wait', 'bite', 'reel', 'caught'].includes(s.phase);
  if (timed && !s.showLog) {
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      if (['aim', 'charge', 'wait'].includes(s.phase)) { endDay(s); return; }
      s.pendingEnd = true;
    }
  }

  // Rod pose targets per phase, eased for a hand-drawn feel.
  let targetAngle = -0.85, targetBend = 0.04;
  if (s.phase === 'charge') { targetAngle = -1.25 - s.power * 0.35; targetBend = 0.1 + s.power * 0.25; }
  if (s.phase === 'cast') { targetAngle = -0.35; targetBend = 0.3; }
  if (['wait', 'bite'].includes(s.phase)) { targetAngle = -0.42; targetBend = s.phase === 'bite' ? 0.55 : 0.12; }
  if (s.phase === 'reel') { targetAngle = -0.55; targetBend = 0.25 + (s.tension / 100) * 0.75; }
  if (s.phase === 'caught') { targetAngle = -1.0; targetBend = 0.15; }
  s.rodAngle = lerp(s.rodAngle, targetAngle, Math.min(1, dt * 9));
  s.rodBend = lerp(s.rodBend, targetBend, Math.min(1, dt * 7));

  switch (s.phase) {
    case 'charge':
      s.power += s.powerDir * dt / 1.15;
      if (s.power >= 1) { s.power = 1; s.powerDir = -1; }
      if (s.power <= 0) { s.power = 0; s.powerDir = 1; }
      break;

    case 'cast': {
      s.castT += dt / 0.95;
      const u = Math.min(1, s.castT);
      s.bobber.x = lerp(s.castFrom.x, s.castTo.x, u);
      s.bobber.y = lerp(s.castFrom.y, s.castTo.y, u) - Math.sin(u * Math.PI) * 190;
      if (u >= 1) {
        s.phase = 'wait'; s.waitT = 0;
        const lure = 1 + (s.upgrades.lure || 0) * 0.45;
        s.biteIn = (1.7 + s.rng() * 2.8) / lure;
        s.nibbles = [0.45, 0.72].map((f) => f * s.biteIn + s.rng() * 0.3);
        const sp = pickSpecies(s, s.power);
        s.biter = { ...makeFish(s, sp), x: s.bobber.x + 260, y: FIELD.waterY + s.hookDepth + 30, dir: -1 };
        splash(s, s.bobber.x);
      }
      break;
    }

    case 'wait': {
      s.waitT += dt;
      s.bobber.y = FIELD.waterY + Math.sin(s.t * 2.6) * 3;
      if (s.biter) { // the chosen fish glides in under the bobber
        const tx = s.bobber.x, ty = FIELD.waterY + s.hookDepth;
        s.biter.x = lerp(s.biter.x, tx, Math.min(1, dt * 1.4));
        s.biter.y = lerp(s.biter.y, ty, Math.min(1, dt * 1.4));
        s.biter.dir = tx >= s.biter.x ? 1 : -1;
      }
      while (s.nibbles.length && s.waitT >= s.nibbles[0]) {
        s.nibbles.shift();
        burst(s, s.bobber.x, FIELD.waterY, 8, ['#eaf7ff', '#bfe6f7'], 80, 420, 3, 0.5);
        s.events.push('nibble');
      }
      if (s.waitT >= s.biteIn) {
        s.phase = 'bite'; s.biteT = 0;
        s.biteWindow = 0.85 + (s.upgrades.charm || 0) * 0.25;
        splash(s, s.bobber.x);
        s.events.push('bite');
      }
      break;
    }

    case 'bite':
      s.biteT += dt;
      s.bobber.y = FIELD.waterY + 14 + Math.sin(s.t * 30) * 2;
      if (s.biteT >= s.biteWindow) loseFish(s, 'steal');
      break;

    case 'reel': {
      const h = s.hooked, fight = h.species.fight;
      s.struggleT -= dt;
      if (s.struggleT <= 0) {
        s.struggle = s.struggle > 0 ? 0 : 1;
        s.struggleT = s.struggle
          ? 0.55 + s.rng() * (0.5 + fight * 0.9)
          : 0.9 + s.rng() * 1.1 - fight * 0.35;
        if (s.struggle) s.events.push('struggle');
      }
      const rodFactor = 1 + (s.upgrades.rod || 0) * 0.35;
      const reelSpeed = (13.5 - fight * 5.5) * (1 + (s.upgrades.gloves || 0) * 0.3);
      if (held) {
        s.progress += reelSpeed * (s.struggle ? 0.32 : 1) * dt;
        s.tension += ((s.struggle ? 44 + fight * 34 : 17 + fight * 10) / rodFactor) * dt;
        if (Math.floor(s.t * 14) !== Math.floor((s.t - dt) * 14)) s.events.push('reelClick');
      } else {
        s.tension -= 58 * dt;
        s.progress -= 2.2 * dt;
      }
      if (s.struggle && !held) s.tension += 7 * dt;
      s.progress = clamp(s.progress, 0, 100);
      s.tension = clamp(s.tension, 0, 112);

      if (s.tension >= 100) { s.snapT += dt; s.shake = Math.max(s.shake, 4); }
      else s.snapT = Math.max(0, s.snapT - dt * 2);
      if (s.tension < 5) s.slackT += dt; else s.slackT = 0;

      const u = s.progress / 100;
      h.x = lerp(s.bobber.x, DOCK.edgeX + 46, u) + (s.struggle ? Math.sin(s.t * 26) * 7 : 0);
      h.y = lerp(FIELD.waterY + s.hookDepth, FIELD.waterY + 16, u * u) + Math.sin(s.t * 7) * 5;
      s.bobber.x = h.x; s.bobber.y = FIELD.waterY + Math.sin(s.t * 9) * 4;
      if (u > 0.72 && s.struggle && s.rng() < dt * 9) splash(s, h.x);

      if (s.snapT > 0.45) loseFish(s, 'snap');
      else if (s.slackT > 1.25) loseFish(s, 'escape');
      else if (s.progress >= 100) landCatch(s);
      break;
    }

    case 'caught':
      s.card.t += dt;
      if (s.card.t > 2.6) afterCatch(s);
      break;

    default: break;
  }
}
