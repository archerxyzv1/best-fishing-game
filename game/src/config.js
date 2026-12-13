// Last Light Lagoon: field geometry, day palettes, the fish table and upgrades.
// The scene is a cross-section: sky and dock above the waterline, the lagoon
// and its fish below it, so the line, the hook and the fish are always visible.

export const FIELD = { width: 1280, height: 720, waterY: 302 };
export const DOCK = { deckY: 288, edgeX: 318, anglerX: 238 };
export const DAY_SECONDS = 100;
export const quotaForDay = (day) => 200 + (day - 1) * 180;

// One palette per day, cycling: dawn, bright noon, golden hour, dusk, starlight.
export const PALETTES = [
  { name: 'Dawn', sky: ['#2e4a7a', '#7d9fc4', '#f6c99b'], sun: '#ffd9a0', sunX: 0.78, sunY: 0.34, sunR: 44,
    hillsFar: '#4a6a94', hillsNear: '#33506e', pines: '#223c52', water: ['#3d7ea6', '#1d4e6e', '#0e2f47'],
    glow: 'rgba(255,205,150,', night: 0 },
  { name: 'Bright Noon', sky: ['#3a8fd9', '#79c2ee', '#d8f2fb'], sun: '#fff3c4', sunX: 0.62, sunY: 0.16, sunR: 40,
    hillsFar: '#6fa8c8', hillsNear: '#47806e', pines: '#2c5c46', water: ['#2fa3c7', '#17708f', '#0b4258'],
    glow: 'rgba(255,244,190,', night: 0 },
  { name: 'Golden Hour', sky: ['#46306e', '#c65d7b', '#ffb36b'], sun: '#ffcf87', sunX: 0.72, sunY: 0.40, sunR: 58,
    hillsFar: '#6e4a72', hillsNear: '#4a3358', pines: '#2e2138', water: ['#b96a72', '#5d4a72', '#232038'],
    glow: 'rgba(255,180,105,', night: 0.15 },
  { name: 'Dusk', sky: ['#1d2347', '#5a4470', '#e88a5f'], sun: '#ffb37a', sunX: 0.80, sunY: 0.46, sunR: 50,
    hillsFar: '#3c3560', hillsNear: '#2a2547', pines: '#191630', water: ['#6a5278', '#33305c', '#14122c'],
    glow: 'rgba(255,160,105,', night: 0.55 },
  { name: 'Starlight', sky: ['#060a24', '#14204d', '#2c3a6e'], sun: '#f4f0dc', sunX: 0.76, sunY: 0.20, sunR: 34,
    hillsFar: '#1c2850', hillsNear: '#131c3c', pines: '#0a1028', water: ['#1d3a66', '#10244a', '#060f28'],
    glow: 'rgba(220,230,255,', night: 1 },
];

export const RARITY = {
  junk:      { label: 'Junk',      color: '#9aa3ad', stars: 0 },
  common:    { label: 'Common',    color: '#7fd08c', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#57b6e8', stars: 2 },
  rare:      { label: 'Rare',      color: '#c792ff', stars: 3 },
  epic:      { label: 'Epic',      color: '#ff9d5c', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffd94d', stars: 5 },
};

// weight: kg range; value: coins per kg; fight: reel difficulty 0..1;
// body/belly/fin: paint; pattern: stripes | spots | plain | band | glow.
export const SPECIES = [
  { id: 'perch',   name: 'Pond Perch',        rarity: 'common',    weight: [0.2, 0.9],  value: 26,  fight: 0.18, size: 0.72, body: '#e8a13c', belly: '#f7dc9e', fin: '#c96f2e', pattern: 'stripes', depth: [0.15, 0.55] },
  { id: 'dace',    name: 'Silver Dace',       rarity: 'common',    weight: [0.1, 0.5],  value: 34,  fight: 0.12, size: 0.58, body: '#b9cdd6', belly: '#eef6f8', fin: '#7fa3b3', pattern: 'plain',   depth: [0.08, 0.4] },
  { id: 'cat',     name: 'Whisker Catfish',   rarity: 'common',    weight: [0.8, 2.6],  value: 20,  fight: 0.34, size: 1.0,  body: '#5d6e7e', belly: '#aebac2', fin: '#42525f', pattern: 'plain',   depth: [0.55, 0.92], whiskers: true },
  { id: 'trout',   name: 'Rainbow Trout',     rarity: 'uncommon',  weight: [0.5, 1.9],  value: 44,  fight: 0.42, size: 0.85, body: '#7fae8e', belly: '#f2c9c4', fin: '#4e7d63', pattern: 'spots',   depth: [0.2, 0.6], band: '#e87a8a' },
  { id: 'pike',    name: 'Striped Pike',      rarity: 'uncommon',  weight: [1.0, 3.6],  value: 38,  fight: 0.55, size: 1.15, body: '#4e7d4a', belly: '#d8e4b0', fin: '#33552f', pattern: 'spots',   depth: [0.3, 0.7], long: true },
  { id: 'koi',     name: 'Golden Koi',        rarity: 'rare',      weight: [0.6, 2.1],  value: 85,  fight: 0.48, size: 0.9,  body: '#f2b63c', belly: '#ffe9b0', fin: '#e07f2e', pattern: 'spots',   depth: [0.15, 0.5] },
  { id: 'eel',     name: 'Moon Eel',          rarity: 'rare',      weight: [0.4, 1.3],  value: 95,  fight: 0.6,  size: 1.05, body: '#8e9fe8', belly: '#dfe6ff', fin: '#5a6cc4', pattern: 'glow',    depth: [0.5, 0.9], long: true },
  { id: 'snapper', name: 'Ruby Snapper',      rarity: 'rare',      weight: [0.9, 2.8],  value: 78,  fight: 0.58, size: 0.95, body: '#d84a5c', belly: '#f6c0b8', fin: '#a82e40', pattern: 'stripes', depth: [0.35, 0.75] },
  { id: 'salmon',  name: 'King Salmon',       rarity: 'epic',      weight: [3.0, 7.5],  value: 62,  fight: 0.78, size: 1.3,  body: '#c46a7a', belly: '#f4dcd2', fin: '#8e4250', pattern: 'spots',   depth: [0.25, 0.65] },
  { id: 'sturgeon',name: 'Starlight Sturgeon',rarity: 'legendary', weight: [5.0, 12.0], value: 90,  fight: 0.95, size: 1.55, body: '#3c4a8e', belly: '#aab6e8', fin: '#28325e', pattern: 'glow',    depth: [0.45, 0.85], long: true },
  { id: 'boot',    name: 'Old Boot',          rarity: 'junk',      weight: [0.4, 0.4],  value: 6,   fight: 0.05, size: 0.7,  body: '#6e5136', belly: '#8a6a48', fin: '#543e28', pattern: 'boot',    depth: [0.7, 0.95] },
  { id: 'can',     name: 'Tin Can',           rarity: 'junk',      weight: [0.1, 0.1],  value: 40,  fight: 0.04, size: 0.45, body: '#aab4bc', belly: '#d6dee4', fin: '#7e8a92', pattern: 'can',     depth: [0.6, 0.95] },
];

export const UPGRADES = [
  { id: 'rod',    name: 'Willow Rod',    icon: 'rod',    text: 'Line tolerates +35% more tension before it snaps.' },
  { id: 'lure',   name: 'Firefly Lure',  icon: 'lure',   text: 'Fish bite sooner, and rare fish visit far more often.' },
  { id: 'basket', name: 'Big Basket',    icon: 'basket', text: 'Every catch is worth +25% more coins.' },
  { id: 'lantern',name: 'Storm Lantern', icon: 'lantern',text: 'Each day lasts 20 seconds longer.' },
  { id: 'gloves', name: 'Grip Gloves',   icon: 'gloves', text: 'Reel 30% faster and keep your combo through a miss.' },
  { id: 'charm',  name: 'Lucky Charm',   icon: 'charm',  text: 'Perfect hooks pay double, and the bite window widens.' },
];
