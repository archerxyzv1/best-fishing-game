// Last Light Lagoon rendering: a painted cross-section lagoon, all canvas
// shapes, no images. Sky, hills and lighthouse above the waterline; god rays,
// kelp and the fish below it; the dock, angler and bending rod on the left.

import { DOCK, FIELD, RARITY, SPECIES } from './config.js';
import { TAU, clamp, lerp, makeRng } from './random.js';
import { ROD_BASE, comboMult, palette, rodTip } from './world.js';

const W = FIELD.width, H = FIELD.height, WY = FIELD.waterY;
const FONT = '"Trebuchet MS","Segoe UI",system-ui,sans-serif';

// Fixed decorative scatter (same every run, so screenshots are stable).
const deco = (() => {
  const r = makeRng(1234567);
  const many = (n, fn) => Array.from({ length: n }, fn);
  return {
    stars: many(130, () => ({ x: r() * W, y: r() * WY * 0.85, s: 0.6 + r() * 1.7, p: r() * TAU })),
    clouds: many(7, () => ({ x: r() * W, y: 34 + r() * 130, s: 0.7 + r() * 1.15, v: 4 + r() * 7 })),
    pinesFar: many(46, () => ({ x: 330 + r() * 930, h: 26 + r() * 40 })),
    pinesNear: many(30, () => ({ x: 400 + r() * 860, h: 40 + r() * 58 })),
    kelp: many(16, () => ({ x: 380 + r() * 880, h: 90 + r() * 190, p: r() * TAU })),
    rocks: many(12, () => ({ x: 360 + r() * 900, s: 16 + r() * 44 })),
    bubbles: many(26, () => ({ x: 380 + r() * 860, y: r(), v: 14 + r() * 26, s: 1.5 + r() * 3 })),
    pads: many(6, () => ({ x: 520 + r() * 680, s: 16 + r() * 22, flower: r() < 0.4 })),
    reeds: many(22, () => ({ x: 1150 + r() * 120, h: 60 + r() * 90, p: r() * TAU })),
    fireflies: many(22, () => ({ x: 360 + r() * 880, y: WY - 30 - r() * 130, p: r() * TAU })),
  };
})();

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function text(c, str, x, y, size, color, align = 'center', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`;
  c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText(str, x, y);
}
function shadowText(c, str, x, y, size, color, align = 'center', weight = 800) {
  c.save();
  c.shadowColor = 'rgba(10,16,40,0.55)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  text(c, str, x, y, size, color, align, weight);
  c.restore();
}

// ---------------------------------------------------------------- fish art
function fishPath(c, L, tall) {
  c.beginPath();
  c.moveTo(L * 0.5, 0);
  c.bezierCurveTo(L * 0.28, -tall, -L * 0.18, -tall * 0.92, -L * 0.42, -tall * 0.28);
  c.bezierCurveTo(-L * 0.48, 0, -L * 0.48, 0, -L * 0.42, tall * 0.28);
  c.bezierCurveTo(-L * 0.18, tall * 0.92, L * 0.28, tall, L * 0.5, 0);
  c.closePath();
}

export function drawFish(c, sp, x, y, dir, scale, t, opts = {}) {
  const L = 96 * scale * sp.size;
  const tall = L * (sp.long ? 0.21 : 0.30);
  const wag = Math.sin(t * 7 + (opts.phase || 0)) * 0.35;
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  if (opts.tilt) c.rotate(opts.tilt);
  c.globalAlpha = opts.alpha ?? 1;

  if (sp.pattern === 'boot' || sp.pattern === 'can') {
    c.rotate(Math.sin(t * 2 + (opts.phase || 0)) * 0.15);
    if (sp.pattern === 'boot') {
      c.fillStyle = sp.body;
      rr(c, -L * 0.22, -L * 0.42, L * 0.4, L * 0.62, 8); c.fill();
      rr(c, -L * 0.22, L * 0.08, L * 0.72, L * 0.26, 10); c.fill();
      c.fillStyle = sp.fin; rr(c, -L * 0.26, L * 0.3, L * 0.8, L * 0.12, 5); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)'; rr(c, -L * 0.14, -L * 0.36, L * 0.12, L * 0.5, 6); c.fill();
    } else {
      c.fillStyle = sp.body; rr(c, -L * 0.3, -L * 0.42, L * 0.6, L * 0.84, 7); c.fill();
      c.fillStyle = '#c94f4f'; c.fillRect(-L * 0.3, -L * 0.12, L * 0.6, L * 0.3);
      c.fillStyle = sp.belly; c.beginPath(); c.ellipse(0, -L * 0.42, L * 0.3, L * 0.09, 0, 0, TAU); c.fill();
    }
    c.restore();
    return;
  }

  if (sp.pattern === 'glow') { c.shadowColor = sp.body; c.shadowBlur = 22; }
  // Tail
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(-L * 0.4, 0);
  c.quadraticCurveTo(-L * 0.62, -tall * 1.05 + wag * tall, -L * 0.66, -tall * 1.15 + wag * tall * 1.4);
  c.quadraticCurveTo(-L * 0.56, wag * tall * 0.6, -L * 0.66, tall * 1.15 + wag * tall * 1.4);
  c.quadraticCurveTo(-L * 0.62, tall * 1.05 + wag * tall, -L * 0.4, 0);
  c.fill();
  // Dorsal fin
  c.beginPath();
  c.moveTo(-L * 0.18, -tall * 0.82);
  c.quadraticCurveTo(L * 0.02, -tall * 1.5, L * 0.2, -tall * 0.78);
  c.quadraticCurveTo(0, -tall * 0.62, -L * 0.18, -tall * 0.82);
  c.fill();
  c.shadowBlur = 0;
  // Body with a light belly
  const grad = c.createLinearGradient(0, -tall, 0, tall);
  grad.addColorStop(0, sp.body); grad.addColorStop(0.55, sp.body); grad.addColorStop(1, sp.belly);
  fishPath(c, L, tall);
  c.fillStyle = grad; c.fill();
  c.save();
  fishPath(c, L, tall); c.clip();
  if (sp.pattern === 'stripes') {
    c.fillStyle = 'rgba(30,30,50,0.28)';
    for (let i = 0; i < 4; i++) {
      const sx = L * (0.22 - i * 0.17);
      c.beginPath();
      c.moveTo(sx, -tall); c.quadraticCurveTo(sx - L * 0.05, 0, sx, tall);
      c.lineTo(sx - L * 0.075, tall); c.quadraticCurveTo(sx - L * 0.12, 0, sx - L * 0.075, -tall);
      c.fill();
    }
  } else if (sp.pattern === 'spots') {
    const r = makeRng(sp.id.length * 977 + 13);
    c.fillStyle = 'rgba(40,36,60,0.30)';
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.arc((r() - 0.5) * L * 0.85, (r() - 0.5) * tall * 1.5, 2.2 + r() * 3.4, 0, TAU);
      c.fill();
    }
  } else if (sp.pattern === 'glow') {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.arc(L * (0.32 - i * 0.11), Math.sin(i * 1.7) * tall * 0.3, 2.6, 0, TAU);
      c.fill();
    }
  }
  if (sp.band) {
    c.fillStyle = sp.band; c.globalAlpha *= 0.75;
    c.beginPath(); c.ellipse(0, 0, L * 0.46, tall * 0.34, 0, 0, TAU); c.fill();
    c.globalAlpha = opts.alpha ?? 1;
  }
  // Sheen along the back
  c.fillStyle = 'rgba(255,255,255,0.20)';
  c.beginPath(); c.ellipse(L * 0.02, -tall * 0.55, L * 0.4, tall * 0.3, -0.08, 0, TAU); c.fill();
  c.restore();
  // Pectoral fin, gill, eye, mouth
  c.fillStyle = sp.fin;
  c.beginPath();
  c.moveTo(L * 0.12, tall * 0.25);
  c.quadraticCurveTo(-L * 0.02, tall * 0.95, -L * 0.14, tall * 0.8);
  c.quadraticCurveTo(L * 0.0, tall * 0.35, L * 0.12, tall * 0.25);
  c.fill();
  c.strokeStyle = 'rgba(30,34,54,0.35)'; c.lineWidth = 2;
  c.beginPath(); c.arc(L * 0.24, 0, tall * 0.72, -1.1, 1.1); c.stroke();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(L * 0.36, -tall * 0.28, Math.max(3, L * 0.055), 0, TAU); c.fill();
  c.fillStyle = '#1c2233';
  c.beginPath(); c.arc(L * 0.375, -tall * 0.28, Math.max(1.8, L * 0.032), 0, TAU); c.fill();
  c.strokeStyle = 'rgba(30,34,54,0.5)';
  c.beginPath(); c.arc(L * 0.47, tall * 0.12, L * 0.05, 0.4, 2.2); c.stroke();
  if (sp.whiskers) {
    c.strokeStyle = 'rgba(230,238,244,0.8)'; c.lineWidth = 2;
    for (const sgn of [-1, 1]) {
      c.beginPath();
      c.moveTo(L * 0.46, tall * 0.1);
      c.quadraticCurveTo(L * 0.62, tall * (0.1 + sgn * 0.35), L * 0.7, tall * (0.05 + sgn * 0.62));
      c.stroke();
    }
  }
  c.restore();
}

// ------------------------------------------------------------------- scene
function drawSky(c, s, pal) {
  const g = c.createLinearGradient(0, 0, 0, WY);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(0.62, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, W, WY + 2);

  if (pal.night > 0.05) {
    for (const st of deco.stars) {
      c.globalAlpha = pal.night * (0.45 + 0.55 * Math.abs(Math.sin(s.t * 1.4 + st.p)));
      c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(st.x, st.y, st.s, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }

  const sunX = pal.sunX * W, sunY = pal.sunY * WY;
  const glow = c.createRadialGradient(sunX, sunY, 0, sunX, sunY, pal.sunR * 5.2);
  glow.addColorStop(0, pal.glow + '0.55)'); glow.addColorStop(1, pal.glow + '0)');
  c.fillStyle = glow; c.fillRect(sunX - pal.sunR * 5.2, sunY - pal.sunR * 5.2, pal.sunR * 10.4, pal.sunR * 10.4);
  c.fillStyle = pal.sun;
  c.beginPath(); c.arc(sunX, sunY, pal.sunR, 0, TAU); c.fill();
  if (pal.night > 0.8) { // crescent shadow for the moon
    c.fillStyle = pal.sky[0];
    c.beginPath(); c.arc(sunX + pal.sunR * 0.42, sunY - pal.sunR * 0.22, pal.sunR * 0.86, 0, TAU); c.fill();
  }

  // Clouds: soft stacked ellipses drifting slowly.
  c.fillStyle = pal.night > 0.5 ? 'rgba(40,48,90,0.45)' : 'rgba(255,238,224,0.5)';
  for (const cl of deco.clouds) {
    const cx = ((cl.x + s.t * cl.v) % (W + 320)) - 160;
    for (const [ox, oy, r] of [[0, 0, 42], [-38, 8, 30], [40, 9, 32], [4, -16, 30]]) {
      c.beginPath(); c.ellipse(cx + ox * cl.s, cl.y + oy * cl.s, r * cl.s, r * 0.42 * cl.s, 0, 0, TAU); c.fill();
    }
  }

  // Birds at golden hour.
  if (pal.night < 0.4) {
    c.strokeStyle = 'rgba(40,34,60,0.65)'; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 263 + s.t * 26) % (W + 120)) - 60;
      const by = 74 + (i % 3) * 30 + Math.sin(s.t * 2 + i) * 5;
      const flap = Math.sin(s.t * 7 + i * 1.7) * 5;
      c.beginPath();
      c.moveTo(bx - 11, by + flap); c.quadraticCurveTo(bx - 4, by - 4, bx, by);
      c.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      c.stroke();
    }
  }

  // Hills and pine shores.
  const hill = (base, amp, color, seed) => {
    c.fillStyle = color; c.beginPath(); c.moveTo(0, WY);
    for (let x = 0; x <= W; x += 32) {
      const y = base - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.011 + seed * 2) * amp * 0.3;
      c.lineTo(x, y);
    }
    c.lineTo(W, WY); c.closePath(); c.fill();
  };
  hill(WY - 46, 92, pal.hillsFar, 1.3);
  const pine = (x, h, color) => {
    c.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      const wdt = h * (0.52 - i * 0.13), yy = WY - i * h * 0.3;
      c.beginPath();
      c.moveTo(x - wdt / 2, yy); c.lineTo(x + wdt / 2, yy); c.lineTo(x, yy - h * 0.52);
      c.closePath(); c.fill();
    }
  };
  for (const p of deco.pinesFar) pine(p.x, p.h, pal.hillsNear);
  hill(WY - 8, 44, pal.hillsNear, 4.1);
  for (const p of deco.pinesNear) pine(p.x, p.h, pal.pines);

  // Lighthouse on the right point, beam sweeping after dusk.
  const lx = 1108;
  c.fillStyle = pal.pines;
  c.beginPath(); c.moveTo(lx - 46, WY); c.lineTo(lx + 60, WY); c.lineTo(lx + 26, WY - 26); c.lineTo(lx - 20, WY - 26); c.closePath(); c.fill();
  c.fillStyle = '#e8e2d4';
  c.beginPath(); c.moveTo(lx - 13, WY - 24); c.lineTo(lx + 13, WY - 24); c.lineTo(lx + 9, WY - 104); c.lineTo(lx - 9, WY - 104); c.closePath(); c.fill();
  c.fillStyle = '#c94f4f';
  c.beginPath(); c.moveTo(lx - 11.4, WY - 52); c.lineTo(lx + 11.4, WY - 52); c.lineTo(lx + 10.2, WY - 76); c.lineTo(lx - 10.2, WY - 76); c.closePath(); c.fill();
  c.fillStyle = '#2c3247'; rr(c, lx - 11, WY - 122, 22, 20, 3); c.fill();
  c.beginPath(); c.moveTo(lx - 15, WY - 122); c.lineTo(lx + 15, WY - 122); c.lineTo(lx, WY - 140); c.closePath(); c.fill();
  const lampOn = pal.night > 0.1;
  c.fillStyle = lampOn ? '#ffe9a0' : '#9fb4c4';
  c.beginPath(); c.arc(lx, WY - 112, 6.5, 0, TAU); c.fill();
  if (lampOn) {
    const a = Math.sin(s.t * 0.35) * 0.5 + Math.PI;
    const bg = c.createRadialGradient(lx, WY - 112, 0, lx, WY - 112, 340);
    bg.addColorStop(0, 'rgba(255,233,160,0.35)'); bg.addColorStop(1, 'rgba(255,233,160,0)');
    c.fillStyle = bg;
    c.beginPath(); c.moveTo(lx, WY - 112);
    c.arc(lx, WY - 112, 340, a - 0.09, a + 0.09); c.closePath(); c.fill();
  }
}

function drawWater(c, s, pal) {
  const g = c.createLinearGradient(0, WY, 0, H);
  g.addColorStop(0, pal.water[0]); g.addColorStop(0.35, pal.water[1]); g.addColorStop(1, pal.water[2]);
  c.fillStyle = g; c.fillRect(0, WY, W, H - WY);

  // Sun glitter column on the surface.
  const sunX = pal.sunX * W;
  for (let i = 0; i < 46; i++) {
    const yy = WY + 6 + i * 4.6;
    const wdt = 26 + i * 3.4;
    const off = Math.sin(s.t * 2.2 + i * 1.9) * (8 + i * 0.7);
    c.globalAlpha = Math.max(0, 0.34 - i * 0.007);
    c.fillStyle = pal.sun;
    rr(c, sunX + off - wdt / 2, yy, wdt, 3, 1.5); c.fill();
  }
  c.globalAlpha = 1;

  // God rays slanting down.
  c.save();
  c.beginPath(); c.rect(0, WY, W, H - WY); c.clip();
  for (let i = 0; i < 6; i++) {
    const rx = 430 + i * 150 + Math.sin(s.t * 0.4 + i) * 22;
    const rg = c.createLinearGradient(0, WY, 0, H);
    rg.addColorStop(0, pal.glow + '0.16)'); rg.addColorStop(1, pal.glow + '0)');
    c.fillStyle = rg;
    c.beginPath();
    c.moveTo(rx, WY); c.lineTo(rx + 56, WY); c.lineTo(rx + 190, H); c.lineTo(rx + 60, H);
    c.closePath(); c.fill();
  }
  // Sandy floor, rocks, kelp.
  c.fillStyle = 'rgba(0,0,0,0.22)';
  c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) c.lineTo(x, H - 26 - Math.sin(x * 0.008 + 2) * 14);
  c.lineTo(W, H); c.closePath(); c.fill();
  c.fillStyle = 'rgba(16,26,44,0.55)';
  for (const r of deco.rocks) {
    c.beginPath(); c.ellipse(r.x, H - 18, r.s, r.s * 0.45, 0, Math.PI, TAU); c.fill();
  }
  c.strokeStyle = 'rgba(46,140,110,0.65)'; c.lineWidth = 7; c.lineCap = 'round';
  for (const k of deco.kelp) {
    c.beginPath(); c.moveTo(k.x, H - 14);
    c.quadraticCurveTo(k.x + Math.sin(s.t * 1.1 + k.p) * 20, H - 14 - k.h * 0.55,
      k.x + Math.sin(s.t * 1.1 + k.p + 1) * 30, H - 14 - k.h);
    c.stroke();
  }
  // Rising bubbles.
  c.strokeStyle = 'rgba(220,242,255,0.5)'; c.lineWidth = 1.4;
  for (const b of deco.bubbles) {
    const yy = H - 30 - ((b.y * (H - WY) + s.t * b.v) % (H - WY - 60));
    c.beginPath(); c.arc(b.x + Math.sin(s.t * 2 + b.y * 9) * 4, yy, b.s, 0, TAU); c.stroke();
  }
  c.restore();

  // Surface wave line.
  c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2.6;
  c.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = WY + Math.sin(x * 0.045 + s.t * 3.1) * 2.6 + Math.sin(x * 0.013 - s.t * 1.7) * 2;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WY + 12 + Math.sin(x * 0.03 - s.t * 2.3) * 3;
    if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
  }
  c.stroke();

  // Lily pads.
  for (const p of deco.pads) {
    const y = WY + 4 + Math.sin(s.t * 2 + p.x) * 2;
    c.fillStyle = '#2e7d52';
    c.beginPath(); c.ellipse(p.x, y, p.s, p.s * 0.3, 0, 0.35, TAU - 0.35); c.lineTo(p.x, y); c.fill();
    if (p.flower) {
      c.fillStyle = '#f6a8c8';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        c.beginPath(); c.ellipse(p.x + Math.cos(a) * 6, y - 4 + Math.sin(a) * 3, 6, 4, a, 0, TAU); c.fill();
      }
      c.fillStyle = '#ffd94d';
      c.beginPath(); c.arc(p.x, y - 4, 3.6, 0, TAU); c.fill();
    }
  }
  // Reeds, right foreground.
  c.strokeStyle = 'rgba(38,96,66,0.9)'; c.lineWidth = 4; c.lineCap = 'round';
  for (const r of deco.reeds) {
    const sway = Math.sin(s.t * 1.3 + r.p) * 7;
    c.beginPath(); c.moveTo(r.x, WY + 26);
    c.quadraticCurveTo(r.x + sway * 0.4, WY - r.h * 0.5, r.x + sway, WY - r.h);
    c.stroke();
    c.fillStyle = '#6e5136';
    c.beginPath(); c.ellipse(r.x + sway, WY - r.h - 8, 4.5, 13, sway * 0.01, 0, TAU); c.fill();
  }
  if (pal.night > 0.3) {
    for (const f of deco.fireflies) {
      const a = pal.night * Math.max(0, Math.sin(s.t * 1.8 + f.p));
      c.globalAlpha = a * 0.9; c.fillStyle = '#ffe98a';
      c.beginPath(); c.arc(f.x + Math.sin(s.t * 0.7 + f.p) * 18, f.y + Math.cos(s.t * 0.9 + f.p) * 10, 2.4, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
}

// ------------------------------------------------------------- dock & hero
function drawDock(c, s, pal) {
  const deckY = DOCK.deckY;
  // Posts going into the water
  c.fillStyle = '#4a3626';
  for (const px of [36, 150, 268]) {
    c.fillRect(px, deckY, 20, 150);
    c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(px, deckY + 26, 20, 5);
    c.fillStyle = '#4a3626';
  }
  // Deck planks
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? '#7a5a3c' : '#86664a';
    c.fillRect(-6, deckY + i * 0 + 0, DOCK.edgeX + 14, 4);
    c.fillRect(i * 48 - 6, deckY, 44, 15);
  }
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-6, deckY + 13, DOCK.edgeX + 14, 4);
  c.fillStyle = 'rgba(255,220,170,0.35)'; c.fillRect(-6, deckY, DOCK.edgeX + 14, 3);

  // Crate and bucket of the day's catch
  c.fillStyle = '#8a6a48'; rr(c, 52, deckY - 46, 56, 46, 4); c.fill();
  c.strokeStyle = 'rgba(60,40,22,0.6)'; c.lineWidth = 3;
  c.strokeRect(56, deckY - 42, 48, 38);
  c.beginPath(); c.moveTo(56, deckY - 42); c.lineTo(104, deckY - 4); c.moveTo(104, deckY - 42); c.lineTo(56, deckY - 4); c.stroke();
  const bx = 150;
  c.fillStyle = '#5d7d8e';
  c.beginPath(); c.moveTo(bx - 26, deckY - 40); c.lineTo(bx + 26, deckY - 40); c.lineTo(bx + 20, deckY); c.lineTo(bx - 20, deckY); c.closePath(); c.fill();
  c.fillStyle = '#47616f'; c.fillRect(bx - 27, deckY - 44, 54, 8);
  if (s.catches.length) { // fish tails poking out of the bucket
    const last = s.catches[s.catches.length - 1].species;
    drawFish(c, last, bx + 2, deckY - 52, 1, 0.42, s.t, { tilt: -1.15 });
  }
  // Lantern post
  const lx = 292;
  c.fillStyle = '#3c2c1e'; c.fillRect(lx - 4, deckY - 128, 8, 128);
  c.fillRect(lx - 4, deckY - 128, 34, 7);
  const sway = Math.sin(s.t * 1.6) * 3;
  const gx = lx + 26 + sway, gy = deckY - 104;
  if (pal.night > 0.05) {
    const g = c.createRadialGradient(gx, gy, 0, gx, gy, 120);
    g.addColorStop(0, `rgba(255,205,120,${0.5 * pal.night})`); g.addColorStop(1, 'rgba(255,205,120,0)');
    c.fillStyle = g; c.fillRect(gx - 120, gy - 120, 240, 240);
  }
  c.strokeStyle = '#3c2c1e'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(lx + 26, deckY - 121); c.lineTo(gx, gy - 14); c.stroke();
  c.fillStyle = '#2c3247'; rr(c, gx - 11, gy - 14, 22, 28, 4); c.fill();
  c.fillStyle = pal.night > 0.05 ? '#ffd98a' : '#c8d6de';
  rr(c, gx - 7, gy - 9, 14, 18, 3); c.fill();
}

function drawAngler(c, s) {
  const x = DOCK.anglerX, feet = DOCK.deckY;
  const bob = Math.sin(s.t * 2.1) * 1.6;
  const lean = s.phase === 'reel' ? -6 - s.tension * 0.05 : s.phase === 'charge' ? 4 : 0;
  c.save();
  c.translate(x, feet);
  c.fillStyle = 'rgba(0,0,0,0.25)';
  c.beginPath(); c.ellipse(2, 3, 40, 7, 0, 0, TAU); c.fill();
  // Legs and boots
  c.fillStyle = '#3e5a6e';
  rr(c, -16, -58, 15, 52, 6); c.fill();
  rr(c, 4, -58, 15, 52, 6); c.fill();
  c.fillStyle = '#2c2c34';
  rr(c, -20, -12, 24, 12, 5); c.fill();
  rr(c, 2, -12, 26, 12, 5); c.fill();
  // Torso: shirt + fishing vest
  c.save();
  c.translate(lean * 0.4, bob * 0.4);
  c.fillStyle = '#c65d4a'; rr(c, -21, -118, 44, 66, 14); c.fill();
  c.fillStyle = '#7d8a4a'; rr(c, -21, -118, 20, 66, 10); c.fill(); rr(c, 5, -118, 18, 66, 10); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.18)';
  rr(c, -18, -92, 14, 16, 3); c.fill(); rr(c, 8, -92, 12, 16, 3); c.fill();
  // Arms reaching to the rod grip
  const hand = { x: ROD_BASE.x - x, y: ROD_BASE.y - feet };
  c.strokeStyle = '#c65d4a'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(12, -106); c.quadraticCurveTo(30, -96, hand.x, hand.y + 4); c.stroke();
  c.beginPath(); c.moveTo(-8, -104); c.quadraticCurveTo(16, -84, hand.x - 12, hand.y + 12); c.stroke();
  c.fillStyle = '#e8b08a';
  c.beginPath(); c.arc(hand.x, hand.y + 4, 8, 0, TAU); c.fill();
  c.beginPath(); c.arc(hand.x - 12, hand.y + 12, 7.5, 0, TAU); c.fill();
  // Head, beard, hat
  c.fillStyle = '#e8b08a';
  c.beginPath(); c.arc(2 + lean * 0.3, -136, 19, 0, TAU); c.fill();
  c.fillStyle = '#5a4632';
  c.beginPath(); c.arc(6 + lean * 0.3, -126, 13, 0.15, Math.PI - 0.4); c.fill();
  c.fillStyle = '#1c2233';
  c.beginPath(); c.arc(13 + lean * 0.3, -140, 2.6, 0, TAU); c.fill();
  c.fillStyle = '#d9a84e';
  c.beginPath(); c.ellipse(2 + lean * 0.3, -150, 31, 7.5, -0.06, 0, TAU); c.fill();
  c.beginPath(); c.arc(0 + lean * 0.3, -150, 17, Math.PI, TAU); c.fill();
  c.fillStyle = '#b03a3a'; c.fillRect(-17 + lean * 0.3, -154, 34, 6);
  c.restore();
  c.restore();
}

function bentTip(s) {
  const tip = rodTip(s);
  const a = s.rodAngle + Math.PI / 2;
  return { x: tip.x + Math.cos(a) * s.rodBend * 46, y: tip.y + Math.sin(a) * s.rodBend * 46 };
}

function drawRodAndLine(c, s) {
  const tip = bentTip(s);
  const base = ROD_BASE;
  const mid = {
    x: lerp(base.x, tip.x, 0.55) + Math.cos(s.rodAngle + Math.PI / 2) * s.rodBend * 14,
    y: lerp(base.y, tip.y, 0.55) + Math.sin(s.rodAngle + Math.PI / 2) * s.rodBend * 14,
  };
  c.strokeStyle = '#6e4a2e'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(base.x - 26, base.y + 16); c.lineTo(base.x, base.y); c.stroke();
  const grad = c.createLinearGradient(base.x, base.y, tip.x, tip.y);
  grad.addColorStop(0, '#8a5a34'); grad.addColorStop(1, '#c98d54');
  c.strokeStyle = grad; c.lineWidth = 4.5;
  c.beginPath(); c.moveTo(base.x, base.y); c.quadraticCurveTo(mid.x, mid.y, tip.x, tip.y); c.stroke();
  // Reel
  c.fillStyle = '#2c3247';
  c.beginPath(); c.arc(base.x + 4, base.y + 13, 10, 0, TAU); c.fill();
  c.fillStyle = '#c8d6de';
  c.beginPath(); c.arc(base.x + 4, base.y + 13, 4.5, 0, TAU); c.fill();

  const inWater = ['cast', 'wait', 'bite', 'reel'].includes(s.phase);
  c.strokeStyle = 'rgba(245,250,255,0.9)'; c.lineWidth = 1.8;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  if (inWater) {
    const tx = s.phase === 'reel' && s.hooked ? s.hooked.x : s.bobber.x;
    const ty = s.phase === 'reel' && s.hooked ? Math.min(s.hooked.y, WY + 6) : s.bobber.y;
    const sag = s.phase === 'reel' ? 4 : 46;
    c.quadraticCurveTo((tip.x + tx) / 2, Math.max(tip.y, ty) + sag, tx, ty);
  } else {
    const sway = Math.sin(s.t * 1.8) * 6;
    c.quadraticCurveTo(tip.x + 14 + sway, tip.y + 66, tip.x + 8 + sway, tip.y + 118);
  }
  c.stroke();

  if (['wait', 'bite'].includes(s.phase)) {
    // Leader line down to the hook and bait
    const hx = s.bobber.x, hy = WY + s.hookDepth;
    c.strokeStyle = 'rgba(245,250,255,0.55)'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(s.bobber.x, s.bobber.y + 6);
    c.quadraticCurveTo(hx + Math.sin(s.t * 2.2) * 7, (s.bobber.y + hy) / 2, hx, hy);
    c.stroke();
    c.strokeStyle = '#d6dee4'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(hx, hy + 5, 6, Math.PI * 0.9, Math.PI * 2.25); c.stroke();
    c.fillStyle = '#e87a8a'; // the worm
    c.beginPath(); c.ellipse(hx + 3, hy + 2, 7, 4, 0.7, 0, TAU); c.fill();
    // Ripple rings around the bobber
    for (let i = 0; i < 3; i++) {
      const u = ((s.t * 0.55 + i / 3) % 1);
      c.strokeStyle = `rgba(255,255,255,${0.5 * (1 - u)})`; c.lineWidth = 2;
      c.beginPath(); c.ellipse(s.bobber.x, WY + 3, 12 + u * 46, 3.5 + u * 11, 0, 0, TAU); c.stroke();
    }
  }
  if (inWater && s.phase !== 'reel') drawBobber(c, s.bobber.x, s.bobber.y, s.t);
  if (!inWater && s.phase !== 'caught') {
    const sway = Math.sin(s.t * 1.8) * 6;
    drawBobber(c, tip.x + 8 + sway, tip.y + 118, s.t);
  }
  if (s.phase === 'bite') {
    const u = clamp(s.biteT / s.biteWindow, 0, 1);
    const bx = s.bobber.x, by = WY - 74 + Math.sin(s.t * 16) * 4;
    c.strokeStyle = `rgba(255,217,77,${0.9 - u * 0.5})`; c.lineWidth = 5;
    c.beginPath(); c.arc(bx, by, 30, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - u)); c.stroke();
    c.fillStyle = '#ffd94d';
    c.beginPath(); c.arc(bx, by, 24, 0, TAU); c.fill();
    text(c, '!', bx, by + 1, 34, '#5a3a10', 'center', 900);
    shadowText(c, 'HOOK IT!', bx, by - 52, 26, '#ffd94d');
  }
}

function drawBobber(c, x, y, t) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2.6) * 0.14);
  c.fillStyle = '#e8e2d4';
  c.beginPath(); c.arc(0, 0, 11, 0, Math.PI); c.fill();
  c.fillStyle = '#d83a3a';
  c.beginPath(); c.arc(0, 0, 11, Math.PI, TAU); c.fill();
  c.fillStyle = '#2c3247'; c.fillRect(-1.6, -19, 3.2, 10);
  c.fillStyle = '#ffd94d';
  c.beginPath(); c.arc(0, -20, 3.6, 0, TAU); c.fill();
  c.restore();
}

// --------------------------------------------------------------------- HUD
function pill(c, x, y, w, h) {
  c.fillStyle = 'rgba(16,22,44,0.62)';
  rr(c, x, y, w, h, h / 2); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1.6;
  rr(c, x, y, w, h, h / 2); c.stroke();
}
function coinIcon(c, x, y, r) {
  c.fillStyle = '#ffd94d';
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = '#c9962e'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(x, y, r - 2.4, 0, TAU); c.stroke();
  text(c, '¢', x, y + 1, r * 1.25, '#8a6414', 'center', 900);
}

function drawHud(c, s, muted) {
  const pal = palette(s);
  pill(c, 18, 16, 252, 46);
  text(c, `Day ${s.day} · ${pal.name}`, 40, 40, 23, '#ffffff', 'left', 800);

  // Daylight bar with a travelling sun
  const total = 100 + (s.upgrades.lantern || 0) * 20;
  const frac = clamp(s.timeLeft / total, 0, 1);
  pill(c, 440, 16, 400, 46);
  const bg = c.createLinearGradient(462, 0, 818, 0);
  bg.addColorStop(0, '#7d9fc4'); bg.addColorStop(0.6, '#ffb36b'); bg.addColorStop(1, '#5a4470');
  c.fillStyle = 'rgba(255,255,255,0.16)'; rr(c, 462, 32, 356, 14, 7); c.fill();
  c.fillStyle = bg; rr(c, 462, 32, Math.max(14, 356 * frac), 14, 7); c.fill();
  c.fillStyle = '#ffdf8a';
  c.beginPath(); c.arc(462 + 356 * frac, 39, 11, 0, TAU); c.fill();
  c.strokeStyle = '#e8a13c'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(462 + 356 * frac, 39, 11, 0, TAU); c.stroke();
  if (s.timeLeft <= 15 && s.phase !== 'title') {
    shadowText(c, `${Math.ceil(s.timeLeft)}s`, 640, 82, 24, Math.sin(s.t * 8) > 0 ? '#ff9d8a' : '#ffffff');
  }

  pill(c, 1010, 16, 252, 46);
  coinIcon(c, 1042, 39, 14);
  const met = s.coins >= s.quota;
  text(c, met ? `${s.coins} / ${s.quota} ✓` : `${s.coins} / ${s.quota}`, 1066, 40, 25, met ? '#8fe8a8' : '#ffffff', 'left', 800);

  if (s.combo > 0) {
    pill(c, 18, 72, 196, 42);
    text(c, `Combo ×${comboMult(s).toFixed(2).replace(/0$/, '')}`, 38, 94, 21, '#ffd94d', 'left', 800);
    for (let i = 0; i < Math.min(s.combo, 8); i++) {
      c.fillStyle = '#ff9d5c';
      c.beginPath(); c.arc(150 + i * 0, 94, 0, 0, TAU); c.fill();
    }
  }
  pill(c, 1096, 72, 166, 42);
  text(c, `Catches ${s.catches.length}`, 1179, 94, 20, '#dfeaf4', 'center', 700);
  text(c, muted ? 'M: sound off' : 'M: sound · L: log · P: pause', 1262, 706, 15, 'rgba(255,255,255,0.55)', 'right', 600);
}

const PROMPTS = {
  aim: 'Hold SPACE or mouse to charge your cast',
  charge: 'Release in the golden zone for deep water!',
  cast: '…',
  wait: 'Wait for the bite… (click to reel back in)',
  bite: 'NOW! Press SPACE or click to hook!',
  reel: 'HOLD to reel — ease off when it fights!',
  caught: 'Click to cast again',
};
function drawPrompt(c, s) {
  const p = PROMPTS[s.phase];
  if (!p) return;
  c.font = `700 23px ${FONT}`;
  const w = c.measureText(p).width + 52;
  pill(c, 640 - w / 2, 656, w, 46);
  text(c, p, 640, 680, 23, s.phase === 'bite' ? '#ffd94d' : '#ffffff');
}

function drawMeters(c, s) {
  if (s.phase === 'charge') {
    const x = 470, y = 596, w = 340, h = 26;
    pill(c, x - 16, y - 40, w + 32, 84);
    text(c, 'CAST POWER', 640, y - 18, 17, '#cfe0f0');
    c.fillStyle = 'rgba(255,255,255,0.16)'; rr(c, x, y, w, h, 13); c.fill();
    c.fillStyle = 'rgba(255,217,77,0.5)'; rr(c, x + w * 0.72, y, w * 0.2, h, 8); c.fill();
    const g = c.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#57b6e8'); g.addColorStop(0.72, '#8fe8a8'); g.addColorStop(1, '#ffd94d');
    c.fillStyle = g; rr(c, x, y, Math.max(h, w * s.power), h, 13); c.fill();
    text(c, 'deep = rare', x + w * 0.82, y + h + 15, 14, '#ffd94d');
  }
  if (s.phase === 'reel' && s.hooked) {
    const x = 440, w = 400;
    pill(c, x - 20, 540, w + 40, 104);
    const sp = s.hooked.species;
    text(c, `${sp.name} · ${s.hooked.weight.toFixed(1)} kg`, 640, 562, 21, RARITY[sp.rarity].color, 'center', 800);
    // Progress
    c.fillStyle = 'rgba(255,255,255,0.16)'; rr(c, x, 578, w, 15, 7); c.fill();
    c.fillStyle = '#57b6e8'; rr(c, x, 578, Math.max(15, w * s.progress / 100), 15, 7); c.fill();
    text(c, 'reel-in', x + w + 8, 586, 14, '#cfe0f0', 'left', 600);
    // Tension with safe zone
    const ty = 606;
    c.fillStyle = 'rgba(255,255,255,0.16)'; rr(c, x, ty, w, 18, 9); c.fill();
    c.fillStyle = 'rgba(127,208,140,0.55)'; rr(c, x + w * 0.18, ty, w * 0.57, 18, 6); c.fill();
    c.fillStyle = 'rgba(255,93,93,0.65)'; rr(c, x + w * 0.85, ty, w * 0.15, 18, 6); c.fill();
    const tx = x + w * clamp(s.tension / 100, 0, 1);
    c.fillStyle = s.tension >= 100 ? (Math.sin(s.t * 18) > 0 ? '#ff5d5d' : '#ffffff') : '#ffffff';
    rr(c, tx - 4, ty - 5, 8, 28, 4); c.fill();
    text(c, 'line tension', x + w + 8, ty + 10, 14, '#cfe0f0', 'left', 600);
    if (s.struggle) shadowText(c, "IT'S FIGHTING — EASE OFF!", 640, 516, 25, '#ff9d8a');
    else if (s.tension < 8) shadowText(c, 'Too slack — reel!', 640, 516, 23, '#ffd9a0');
  }
}

// --------------------------------------------------------------- overlays
function panel(c, x, y, w, h, alpha = 0.86) {
  c.save();
  c.shadowColor = 'rgba(6,10,28,0.5)'; c.shadowBlur = 34; c.shadowOffsetY = 10;
  c.fillStyle = `rgba(18,26,52,${alpha})`;
  rr(c, x, y, w, h, 26); c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255,220,160,0.45)'; c.lineWidth = 2;
  rr(c, x, y, w, h, 26); c.stroke();
}
function stars(c, x, y, n, color) {
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i < n ? color : 'rgba(255,255,255,0.22)';
    const sx = x + i * 30;
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5;
      const r = k % 2 ? 6 : 13;
      const px = sx + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill();
  }
}

function drawTitle(c, s) {
  const g = c.createLinearGradient(0, 0, 0, 330);
  g.addColorStop(0, 'rgba(10,14,38,0.55)'); g.addColorStop(1, 'rgba(10,14,38,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 330);
  shadowText(c, 'LAST LIGHT LAGOON', 640, 92, 74, '#fff3d6', 'center', 900);
  shadowText(c, 'One dock, one rod, and every fish in the lagoon before dark.', 640, 148, 25, '#ffe0b8', 'center', 600);
  panel(c, 340, 186, 600, 148, 0.78);
  const steps = [
    ['1  CAST', 'Hold & release — deep water, rarer fish'],
    ['2  HOOK', 'Press the instant the bobber dives'],
    ['3  REEL', 'Hold to pull, ease off when it fights'],
  ];
  steps.forEach(([a, b], i) => {
    text(c, a, 386, 222 + i * 42, 22, '#ffd94d', 'left', 900);
    text(c, b, 492, 222 + i * 42, 21, '#eaf2fa', 'left', 600);
  });
  const pulse = 1 + Math.sin(s.t * 3.4) * 0.03;
  c.save(); c.translate(640, 392); c.scale(pulse, pulse);
  pill(c, -260, -30, 520, 60);
  text(c, 'Click or press SPACE to start Day 1', 0, 1, 26, '#ffffff', 'center', 800);
  c.restore();
  shadowText(c, 'Meet each day’s coin quota, earn upgrades, and fill the logbook — 12 species await.', 640, 448, 19, 'rgba(255,255,255,0.9)', 'center', 600);
}

function drawCaughtCard(c, s) {
  const card = s.card;
  if (!card) return;
  const sp = card.species, rar = RARITY[sp.rarity];
  const pop = clamp(card.t / 0.28, 0, 1);
  const scale = 0.8 + 0.2 * (1 - (1 - pop) * (1 - pop));
  c.save();
  c.translate(760, 330); c.scale(scale, scale);
  panel(c, -270, -196, 540, 392, 0.9);
  text(c, sp.rarity === 'junk' ? 'You fished up…' : 'You caught a', 0, -158, 22, '#cfe0f0', 'center', 600);
  shadowText(c, sp.name, 0, -118, 42, '#ffffff', 'center', 900);
  stars(c, -60, -80, rar.stars, rar.color);
  text(c, rar.label, 92, -79, 21, rar.color, 'left', 800);
  // Water disc behind the fish
  const g = c.createRadialGradient(0, 6, 8, 0, 6, 118);
  g.addColorStop(0, 'rgba(87,182,232,0.5)'); g.addColorStop(1, 'rgba(87,182,232,0.04)');
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 6, 118, 0, TAU); c.fill();
  drawFish(c, sp, 0, 6 + Math.sin(s.t * 3) * 5, 1, 1.55, s.t, { tilt: Math.sin(s.t * 2.4) * 0.06 });
  text(c, `${card.weight.toFixed(1)} kg`, -150, 128, 27, '#eaf2fa', 'center', 800);
  coinIcon(c, 52, 128, 15);
  text(c, `+${card.value}`, 76, 129, 29, '#ffd94d', 'left', 900);
  if (card.perfect) {
    pill(c, -86, 150, 172, 34);
    text(c, 'PERFECT HOOK!', 0, 168, 18, '#ffd94d', 'center', 900);
  }
  c.restore();
}

function logRows(s) {
  return SPECIES.map((sp) => ({ sp, log: s.log[sp.id] || null }))
    .sort((a, b) => (b.log?.total || 0) - (a.log?.total || 0));
}

function drawLogbook(c, s, title, subtitle) {
  panel(c, 290, 66, 700, 588, 0.92);
  shadowText(c, title, 640, 112, 40, '#fff3d6', 'center', 900);
  text(c, subtitle, 640, 150, 20, '#cfe0f0', 'center', 600);
  text(c, 'Species', 352, 188, 17, '#8fa8c0', 'left', 700);
  text(c, 'Caught', 700, 188, 17, '#8fa8c0', 'center', 700);
  text(c, 'Best', 800, 188, 17, '#8fa8c0', 'center', 700);
  text(c, 'Value', 910, 188, 17, '#8fa8c0', 'right', 700);
  logRows(s).forEach(({ sp, log }, i) => {
    const y = 220 + i * 34;
    if (i % 2 === 0) { c.fillStyle = 'rgba(255,255,255,0.05)'; rr(c, 330, y - 15, 620, 31, 8); c.fill(); }
    c.fillStyle = RARITY[sp.rarity].color;
    c.beginPath(); c.arc(352, y, 6, 0, TAU); c.fill();
    text(c, log ? sp.name : '???', 372, y, 20, log ? '#ffffff' : 'rgba(255,255,255,0.4)', 'left', 700);
    text(c, log ? String(log.count) : '—', 700, y, 20, '#eaf2fa');
    text(c, log ? `${log.best.toFixed(1)} kg` : '—', 800, y, 20, '#eaf2fa');
    text(c, log ? `${log.total}¢` : '—', 910, y, 20, '#ffd94d', 'right', 700);
  });
}

function upgradeIcon(c, icon, x, y) {
  c.save(); c.translate(x, y);
  c.strokeStyle = '#ffd94d'; c.fillStyle = '#ffd94d'; c.lineWidth = 5; c.lineCap = 'round';
  if (icon === 'rod') {
    c.beginPath(); c.moveTo(-26, 26); c.quadraticCurveTo(6, -6, 28, -28); c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#ffffff';
    c.beginPath(); c.moveTo(28, -28); c.quadraticCurveTo(34, 2, 26, 22); c.stroke();
    c.fillStyle = '#d83a3a'; c.beginPath(); c.arc(26, 24, 6, 0, TAU); c.fill();
  } else if (icon === 'lure') {
    c.beginPath(); c.ellipse(0, 0, 17, 11, -0.5, 0, TAU); c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3;
    c.beginPath(); c.arc(8, 14, 9, Math.PI * 0.8, Math.PI * 2.1); c.stroke();
    c.fillStyle = '#fff3c4';
    for (const [dx, dy] of [[-26, -18], [22, -24], [30, 4]]) { c.beginPath(); c.arc(dx, dy, 3.4, 0, TAU); c.fill(); }
  } else if (icon === 'basket') {
    c.beginPath(); c.moveTo(-26, -8); c.lineTo(26, -8); c.lineTo(19, 26); c.lineTo(-19, 26); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(90,58,16,0.7)'; c.lineWidth = 3;
    for (const yy of [4, 15]) { c.beginPath(); c.moveTo(-23, yy); c.lineTo(23, yy); c.stroke(); }
    c.strokeStyle = '#ffd94d'; c.lineWidth = 5;
    c.beginPath(); c.arc(0, -8, 20, Math.PI, TAU); c.stroke();
  } else if (icon === 'lantern') {
    rr(c, -15, -24, 30, 46, 6); c.stroke();
    c.fillStyle = '#ffe9a0'; rr(c, -9, -16, 18, 30, 4); c.fill();
    c.strokeStyle = '#ffd94d';
    c.beginPath(); c.moveTo(-8, -24); c.quadraticCurveTo(0, -38, 8, -24); c.stroke();
  } else if (icon === 'gloves') {
    c.beginPath();
    c.moveTo(-14, 26); c.lineTo(-14, -6); c.quadraticCurveTo(-14, -26, -2, -26);
    c.quadraticCurveTo(10, -26, 10, -10); c.lineTo(24, -2); c.quadraticCurveTo(30, 6, 22, 12);
    c.lineTo(12, 16); c.lineTo(12, 26); c.closePath(); c.fill();
  } else { // charm
    c.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 13 : 29;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.fill();
  }
  c.restore();
}

function drawDayEnd(c, s) {
  c.fillStyle = 'rgba(8,12,32,0.45)'; c.fillRect(0, 0, W, H);
  panel(c, 240, 58, 800, 252, 0.92);
  shadowText(c, `Day ${s.day} complete!`, 640, 104, 44, '#fff3d6', 'center', 900);
  coinIcon(c, 512, 152, 16);
  text(c, `${s.coins} coins earned · quota ${s.quota} beaten`, 540, 153, 25, '#8fe8a8', 'left', 800);
  const bySpecies = {};
  for (const ct of s.catches) {
    const e = bySpecies[ct.species.id] || (bySpecies[ct.species.id] = { sp: ct.species, n: 0, v: 0 });
    e.n++; e.v += ct.value;
  }
  const rows = Object.values(bySpecies).sort((a, b) => b.v - a.v).slice(0, 4);
  rows.forEach((r, i) => {
    const x = 330 + (i % 2) * 330, y = 204 + Math.floor(i / 2) * 44;
    drawFish(c, r.sp, x, y, 1, 0.5, s.t, {});
    text(c, `${r.sp.name} ×${r.n}`, x + 52, y - 8, 20, '#ffffff', 'left', 700);
    text(c, `${r.v}¢`, x + 52, y + 15, 18, '#ffd94d', 'left', 700);
  });
  if (!rows.length) text(c, 'A quiet day on the water.', 640, 224, 21, '#cfe0f0');
  shadowText(c, 'Choose one upgrade for tomorrow (click or press 1 · 2 · 3)', 640, 344, 25, '#ffffff');
  s.upgradeChoices.forEach((up, i) => {
    const cx = 640 + (i - 1) * 330;
    panel(c, cx - 150, 375, 300, 190, 0.94);
    upgradeIcon(c, up.icon, cx, 428);
    text(c, up.name, cx, 478, 25, '#ffd94d', 'center', 900);
    const owned = s.upgrades[up.id] || 0;
    if (owned) text(c, `owned ×${owned}`, cx, 504, 15, '#8fe8a8');
    // Wrap the description by hand into two lines.
    const words = up.text.split(' ');
    let line1 = '', line2 = '';
    for (const w of words) {
      if ((line1 + ' ' + w).trim().length <= 26 && !line2) line1 = (line1 + ' ' + w).trim();
      else line2 = (line2 + ' ' + w).trim();
    }
    text(c, line1, cx, 528, 17, '#eaf2fa', 'center', 600);
    text(c, line2, cx, 550, 17, '#eaf2fa', 'center', 600);
    c.fillStyle = '#ffd94d';
    c.beginPath(); c.arc(cx - 122, 403, 15, 0, TAU); c.fill();
    text(c, String(i + 1), cx - 122, 404, 18, '#5a3a10', 'center', 900);
  });
}

function drawGameOver(c, s) {
  c.fillStyle = 'rgba(8,12,32,0.5)'; c.fillRect(0, 0, W, H);
  drawLogbook(c, s, 'The lagoon keeps its secrets…',
    `Day ${s.day}: ${s.coins} of ${s.quota} coins · ${s.totalCoins} coins over the run · best combo ×${(1 + Math.min(s.bestCombo, 4) * 0.25).toFixed(2).replace(/0$/, '')}`);
  const pulse = 1 + Math.sin(s.t * 3.4) * 0.03;
  c.save(); c.translate(640, 686); c.scale(pulse, pulse);
  pill(c, -240, -24, 480, 48);
  text(c, 'Click or press R to fish again', 0, 1, 23, '#ffffff', 'center', 800);
  c.restore();
}

// -------------------------------------------------------------------- draw
export function draw(c, s, muted) {
  const pal = palette(s);
  c.save();
  if (s.shake > 0.2) {
    c.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
  }
  drawSky(c, s, pal);
  drawWater(c, s, pal);
  for (const f of s.fish) {
    drawFish(c, f.species, f.x, f.y + Math.sin(s.t * 1.6 + f.phase) * 7, f.dir, f.scale, s.t, { phase: f.phase, alpha: 0.92 });
  }
  if (s.biter) {
    drawFish(c, s.biter.species, s.biter.x, s.biter.y, s.biter.dir || -1, 0.95, s.t, {});
  }
  if (s.hooked) {
    const tilt = s.struggle ? Math.sin(s.t * 22) * 0.22 : Math.sin(s.t * 5) * 0.08;
    drawFish(c, s.hooked.species, s.hooked.x, s.hooked.y, -1, 1.05, s.t, { tilt });
  }
  drawDock(c, s, pal);
  drawAngler(c, s);
  drawRodAndLine(c, s);

  for (const p of s.particles) {
    c.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of s.floaters) {
    c.globalAlpha = clamp(1.4 - f.t, 0, 1);
    shadowText(c, f.text, f.x, f.y, f.size, f.color, 'center', 900);
  }
  c.globalAlpha = 1;

  if (s.phase === 'title') drawTitle(c, s);
  else {
    drawHud(c, s, muted);
    if (s.phase === 'caught') drawCaughtCard(c, s);
    if (s.phase === 'dayend') drawDayEnd(c, s);
    if (s.phase === 'gameover') drawGameOver(c, s);
    if (!['dayend', 'gameover'].includes(s.phase)) { drawMeters(c, s); drawPrompt(c, s); }
  }
  if (s.toast && !['dayend', 'gameover'].includes(s.phase)) {
    const a = clamp(2.6 - s.toast.t, 0, 1);
    c.globalAlpha = a;
    shadowText(c, s.toast.text, 640, 118, 27, s.toast.color);
    c.globalAlpha = 1;
  }
  if (s.showLog && s.phase !== 'title') {
    c.fillStyle = 'rgba(8,12,32,0.5)'; c.fillRect(0, 0, W, H);
    drawLogbook(c, s, 'Lagoon Logbook',
      `Day ${s.day} · ${s.totalCoins} coins all-time · press L to close`);
  }
  if (s.paused) {
    c.fillStyle = 'rgba(8,12,32,0.55)'; c.fillRect(0, 0, W, H);
    shadowText(c, 'Paused', 640, 320, 56, '#ffffff', 'center', 900);
    text(c, 'Press P or Esc to keep fishing', 640, 372, 23, '#cfe0f0');
  }
  // Soft vignette to finish the painting.
  const v = c.createRadialGradient(640, 360, 420, 640, 360, 860);
  v.addColorStop(0, 'rgba(6,8,24,0)'); v.addColorStop(1, 'rgba(6,8,24,0.30)');
  c.fillStyle = v; c.fillRect(0, 0, W, H);
  c.restore();
}
