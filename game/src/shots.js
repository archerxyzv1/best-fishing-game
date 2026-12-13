// Screenshot scenes behind ?shot=start|play|catch|end&seed=N. Each stages a
// real moment of the game (same state the simulation produces) and freezes
// it, so the dossier screenshots are honest renders of the game's own code.

import { SPECIES, UPGRADES, quotaForDay } from './config.js';
import { burst, update } from './world.js';

const species = (id) => SPECIES.find((sp) => sp.id === id);

function settle(s, seconds) {
  for (let i = 0; i < seconds * 60; i++) update(s, 1 / 60, false);
  s.events.length = 0;
}

function seedLog(s) {
  const rows = [
    ['perch', 4, 0.8, 96], ['dace', 3, 0.4, 41], ['cat', 2, 2.4, 88],
    ['trout', 2, 1.7, 132], ['pike', 1, 3.1, 118], ['koi', 1, 1.6, 136],
    ['snapper', 1, 2.2, 172], ['boot', 1, 0.4, 2],
  ];
  for (const [id, count, best, total] of rows) s.log[id] = { count, best, total };
}

export function stageShot(name, s) {
  if (name === 'play') {
    // Golden hour, day 3, mid-reel: a Golden Koi fighting near the surface.
    settle(s, 2.2);
    s.day = 3; s.phase = 'reel'; s.coins = 386; s.quota = quotaForDay(3);
    s.timeLeft = 47; s.combo = 3; s.bestCombo = 3; s.totalCoins = 1042;
    s.catches = [
      { species: species('trout'), weight: 1.4, value: 77, perfect: false },
      { species: species('perch'), weight: 0.7, value: 23, perfect: true },
      { species: species('pike'), weight: 2.6, value: 124, perfect: false },
      { species: species('dace'), weight: 0.3, value: 13, perfect: false },
    ];
    seedLog(s);
    s.power = 0.84; s.hookDepth = 246;
    s.bobber = { x: 845, y: 300 };
    s.hooked = { species: species('koi'), weight: 1.8, perfect: true, x: 643, y: 366 };
    s.progress = 58; s.tension = 63; s.struggle = 1; s.struggleT = 0.8;
    s.rodAngle = -0.55; s.rodBend = 0.72;
    burst(s, 643, 302, 30, ['#eaf7ff', '#bfe6f7', '#8fd0ee'], 210, 520, 4.5, 0.9);
    for (let i = 0; i < 14; i++) update(s, 1 / 60, true);
    s.tension = 63; s.progress = 58; s.struggle = 1;
    s.hooked.x = 643; s.hooked.y = 366; s.bobber.x = 845;
    return;
  }
  if (name === 'catch') {
    // Dusk, day 4: the catch card for an epic King Salmon, perfect hook.
    settle(s, 2.4);
    s.day = 4; s.phase = 'caught'; s.coins = 512; s.quota = quotaForDay(4);
    s.timeLeft = 33; s.combo = 4; s.bestCombo = 4; s.totalCoins = 1718;
    const salmon = { species: species('salmon'), weight: 5.4, value: 503, perfect: true };
    s.catches = [salmon, { species: species('eel'), weight: 0.9, value: 107, perfect: false }];
    seedLog(s);
    s.log.salmon = { count: 1, best: 5.4, total: 503 };
    s.card = { ...salmon, t: 0.5 };
    s.rodAngle = -1.0; s.rodBend = 0.15;
    burst(s, 760, 330, 36, ['#ffd94d', '#fff3c4', '#ffb36b', '#ffffff'], 260, 260, 4, 1.2);
    for (let i = 0; i < 10; i++) update(s, 1 / 60, false);
    s.card.t = 0.5;
    return;
  }
  if (name === 'end') {
    // Day complete: the log of what the day was worth, plus the upgrade shop.
    settle(s, 2.0);
    s.day = 2; s.phase = 'dayend'; s.coins = 431; s.quota = quotaForDay(2);
    s.timeLeft = 0; s.combo = 2; s.bestCombo = 5; s.totalCoins = 743;
    s.catches = [
      { species: species('koi'), weight: 1.6, value: 136, perfect: false },
      { species: species('snapper'), weight: 2.2, value: 172, perfect: true },
      { species: species('trout'), weight: 1.1, value: 48, perfect: false },
      { species: species('perch'), weight: 0.6, value: 16, perfect: false },
      { species: species('perch'), weight: 0.8, value: 21, perfect: false },
      { species: species('cat'), weight: 1.9, value: 38, perfect: false },
    ];
    seedLog(s);
    s.upgrades = { lure: 1 };
    s.upgradeChoices = [UPGRADES[0], UPGRADES[2], UPGRADES[5]];
    return;
  }
  // start: the title over a golden-hour lagoon (day 3's sky shows best).
  s.day = 3; s.phase = 'title';
  settle(s, 3.2);
  s.phase = 'title';
}
