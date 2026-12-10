'use strict';
/* =========================================================
   Minenarbeiter – ein gemütliches Grabe-Spiel
   ========================================================= */

// ---------- Konstanten ----------
const CELL = 6;          // Pixel pro Zelle (Welt-Pixel)
const W = 240;           // Weltbreite in Zellen
const H = 2900;          // Welttiefe in Zellen
const SURF = 45;         // Oberflächen-Grundhöhe (Zellen)
const CH = 32;           // Chunkgröße in Zellen
const CHPX = CH * CELL;  // Chunkgröße in Pixeln
const CW = Math.ceil(W / CH), CHN = Math.ceil(H / CH);
const HUT_X = Math.floor(W / 2); // Zelle der Hütte
const SAVE_KEY = 'minenarbeiter_save_v1';
const MAP_RESET_MS = 15 * 60 * 1000; // Mine formt sich alle 15 Minuten neu
const SHAFT_X0 = W - 10, SHAFT_X1 = W - 4; // Aufzugschacht ganz rechts (Zellen)
const SHAFTB = 11; // Grundwert für Schacht/Plattform (nur Optik, Material ist FOUND)

// ---------- Materialien ----------
const AIR = 0, BEDROCK = 8, FOUND = 9; // FOUND = Fundament unter dem Laden
const NZ = 7; // Anzahl Zonen
// Zonen (1..6)
const ZONES = [
  null,
  { name: 'Erdreich',       start: 0,    rock: '#9a6a43', back: '#4d3226', tier: 1 },
  { name: 'Steinschicht',   start: 240,  rock: '#8f96a8', back: '#3f4458', tier: 2 },
  { name: 'Rosengranit',    start: 560,  rock: '#c48f8f', back: '#5b3a48', tier: 3 },
  { name: 'Basaltgrotten',  start: 940,  rock: '#56739a', back: '#232c45', tier: 4 },
  { name: 'Kristallhöhlen', start: 1380, rock: '#8b6cc4', back: '#33245c', tier: 5 },
  { name: 'Magmatiefen',    start: 1860, rock: '#8f3c35', back: '#3c1512', tier: 6 },
  { name: 'Erdkern',        start: 2380, rock: '#d98a2b', back: '#4a2408', tier: 7 },
];
// Erze (id >= 10)
const ORES = {
  10: { name: 'Kohle',      color: '#2e2a2b', value: 1,    zone: 1, w: 0.65 },
  11: { name: 'Kupfer',     color: '#e8873a', value: 3,    zone: 1, w: 0.35 },
  12: { name: 'Zinn',       color: '#d7dee3', value: 6,    zone: 2, w: 0.6 },
  13: { name: 'Eisen',      color: '#c8664a', value: 9,    zone: 2, w: 0.4 },
  14: { name: 'Silber',     color: '#eef6ff', value: 20,   zone: 3, w: 0.62 },
  15: { name: 'Gold',       color: '#ffd23f', value: 35,   zone: 3, w: 0.38 },
  16: { name: 'Platin',     color: '#b4f0e8', value: 70,   zone: 4, w: 0.6 },
  17: { name: 'Smaragd',    color: '#2fe07a', value: 110,  zone: 4, w: 0.4 },
  18: { name: 'Amethyst',   color: '#e08bff', value: 220,  zone: 5, w: 0.62 },
  19: { name: 'Diamant',    color: '#9ffcff', value: 400,  zone: 5, w: 0.38 },
  20: { name: 'Rubin',      color: '#ff3d6a', value: 800,  zone: 6, w: 0.62 },
  21: { name: 'Sternenerz', color: '#fff27a', value: 1500, zone: 6, w: 0.38 },
  22: { name: 'Mondstein',  color: '#cfe3ff', value: 3000, zone: 7, w: 0.62 },
  23: { name: 'Kernkristall', color: '#ff9cf0', value: 6000, zone: 7, w: 0.38 },
};
const ORE_IDS = Object.keys(ORES).map(Number);

function tierOf(m) {
  if (m === AIR) return 0;
  if (m === BEDROCK || m === FOUND) return 99;
  if (m >= 10) return ORES[m].zone;
  return ZONES[m].tier;
}

// ---------- Ausrüstung ----------
const PICKS = [
  { name: 'Rostige Spitzhacke',  tier: 1, speed: 1.0, radius: 2.25, price: 0,      color: '#8a7d74' },
  { name: 'Eisen-Spitzhacke',    tier: 2, speed: 1.3, radius: 2.35, price: 150,    color: '#b9b9c4' },
  { name: 'Stahl-Spitzhacke',    tier: 3, speed: 1.65, radius: 2.45, price: 900,   color: '#dfe7f0' },
  { name: 'Titan-Spitzhacke',    tier: 4, speed: 2.1, radius: 2.55, price: 4000,   color: '#7fa3c9' },
  { name: 'Kristall-Spitzhacke', tier: 5, speed: 2.6, radius: 2.65, price: 15000,  color: '#c99bff' },
  { name: 'Magma-Spitzhacke',    tier: 6, speed: 3.2, radius: 2.8, price: 50000,   color: '#ff7a45' },
  { name: 'Sternen-Spitzhacke',  tier: 6, speed: 4.5, radius: 3.1, price: 160000,  color: '#fff27a' },
  { name: 'Dampfbohrer',         tier: 7, speed: 7,   radius: 3.2, price: 400000,  color: '#d6a84a', drill: true },
  { name: 'Diamantbohrer',       tier: 7, speed: 10,  radius: 3.4, price: 1000000, color: '#9ffcff', drill: true },
  { name: 'Plasmabohrer',        tier: 7, speed: 14,  radius: 3.7, price: 2500000, color: '#ff5cf0', drill: true },
  { name: 'Quantenbohrer',       tier: 7, speed: 20,  radius: 4.1, price: 6000000, color: '#b388ff', drill: true },
];
const BAGS = [
  { name: 'Stoffbeutel',          cap: 25,  price: 0 },
  { name: 'Lederbeutel',          cap: 45,  price: 80 },
  { name: 'Rucksack',             cap: 80,  price: 600 },
  { name: 'Großer Rucksack',      cap: 130, price: 3000 },
  { name: 'Expeditionsrucksack',  cap: 200, price: 12000 },
  { name: 'Bergbau-Kiepe',        cap: 320, price: 45000 },
  { name: 'Bodenlose Tasche',     cap: 500, price: 140000 },
];
const LAMPS = [
  { name: 'Kerzenhelm',      radius: 75,  price: 0 },
  { name: 'Öllampe',         radius: 100, price: 120 },
  { name: 'Karbidlampe',     radius: 130, price: 800 },
  { name: 'Grubenlampe',     radius: 165, price: 3500 },
  { name: 'Kristalllaterne', radius: 210, price: 14000 },
  { name: 'Sonnenstein',     radius: 270, price: 48000 },
];
const BOOTS = [
  { name: 'Alte Stiefel',       speed: 1.0,  price: 0 },
  { name: 'Wanderstiefel',      speed: 1.18, price: 300 },
  { name: 'Kletterstiefel',     speed: 1.38, price: 3000 },
  { name: 'Federstiefel',       speed: 1.6,  price: 25000 },
];
const ARMORS = [
  { name: 'Stoffmütze',       hp: 100, price: 0,      color: '#c9774a' },
  { name: 'Grubenhelm',       hp: 130, price: 250,    color: '#f5c242' },
  { name: 'Eisenhelm',        hp: 170, price: 1500,   color: '#b9b9c4' },
  { name: 'Titanhelm',        hp: 220, price: 8000,   color: '#7fa3c9' },
  { name: 'Kristallrüstung',  hp: 290, price: 30000,  color: '#c99bff' },
  { name: 'Magmapanzer',      hp: 380, price: 100000, color: '#ff7a45' },
  { name: 'Kernpanzer',       hp: 500, price: 600000, color: '#ffb347' },
];
const POTION = { name: 'Heiltrank', heal: 60, price: 60, max: 9 };
const BAG_COLS = ['#c9b18a', '#a0683e', '#6f8f4e', '#4f7a8f', '#8f4f6f', '#7a6a4a', '#3a2a5a'];
const LAMP_COLS = ['#ffe08a', '#ffc04a', '#ffffff', '#a9e0ff', '#e0a9ff', '#fff27a'];
const BOOT_COLS = ['#7a5232', '#4f7a3a', '#3a5a8f', '#e0e0ff'];
const UPGRADE_CATS = [
  { key: 'pick',  title: 'Werkzeuge', list: PICKS,  desc: p => `${p.drill ? 'Bohrer' : 'Spitzhacke'} · Härte ${p.tier} · Tempo ×${p.speed}` },
  { key: 'bag',   title: 'Taschen',   list: BAGS,   desc: b => `${b.cap} Erze Platz` },
  { key: 'lamp',  title: 'Lampen',    list: LAMPS,  desc: l => `Leuchtweite ${l.radius}` },
  { key: 'boots', title: 'Stiefel',   list: BOOTS,  desc: b => `Lauf- & Klettertempo ×${b.speed}` },
  { key: 'armor', title: 'Rüstung',   list: ARMORS, desc: a => `${a.hp} Lebenspunkte` },
];

// ---------- Rauschen ----------
function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 3) {
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, y * f, s + i * 17); n += a; a *= 0.5; f *= 2; }
  return t / n;
}
// periodisches Rauschen für Texturen
function vnoiseP(x, y, P, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const m = i => ((i % P) + P) % P;
  const a = hash2(m(xi), m(yi), s), b = hash2(m(xi + 1), m(yi), s), c = hash2(m(xi), m(yi + 1), s), d = hash2(m(xi + 1), m(yi + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Texturen (256x256, kachelbar)
const TS = 256;
const TEX1 = new Float32Array(TS * TS); // weiche Flecken
const TEX2 = new Float32Array(TS * TS); // feine Körnung
(function buildTextures() {
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
    let t = 0, a = 0.5, n = 0;
    for (let o = 0; o < 4; o++) {
      const P = 16 << o; const f = P / TS;
      t += a * vnoiseP(x * f, y * f, P, 31 + o); n += a; a *= 0.5;
    }
    TEX1[y * TS + x] = t / n;
    TEX2[y * TS + x] = hash2(x, y, 77);
  }
})();

// ---------- Farben ----------
function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
const ZROCK = [], ZBACK = [];
for (let i = 1; i <= NZ; i++) { ZROCK[i] = hex(ZONES[i].rock); ZBACK[i] = hex(ZONES[i].back); }
ZROCK[BEDROCK] = hex('#2a2430'); ZBACK[BEDROCK] = hex('#141018');
ZROCK[FOUND] = hex('#b0a294'); ZBACK[FOUND] = hex('#4d3226');
ZROCK[SHAFTB] = hex('#9aa0ae'); ZBACK[SHAFTB] = hex('#2c2e38');
const ORECOL = {}; for (const id of ORE_IDS) ORECOL[id] = hex(ORES[id].color);
const GRASS = hex('#6cc24a'), GRASS2 = hex('#4e9e38');
const GASDOT = hex('#9be36a'), TNTDOT = hex('#e63c28');
const SHAFTCOL = hex('#2c2e38'), SHAFTWALL = hex('#4a4d5a'), RAILCOL = hex('#9aa0ae'), BEAMCOL = hex('#7a5232');

// ---------- Welt ----------
let seed = 12345;
const mat = new Uint8Array(W * H);
const base = new Uint8Array(W * H); // Grundgestein/Zone einer Zelle
const dug = new Uint8Array(Math.ceil(W * H / 8)); // vom Spieler gegrabene Zellen
const trap = new Uint8Array(W * H); // 1 = Giftgas, 2 = Steinschlag, 3 = Sprengfalle
let spikes = []; // Stachelfallen auf Höhlenböden {cx, cy}
const surfY = new Float32Array(W); // Oberfläche in Zellen (fließend)
const surfC = new Int32Array(W);   // erste feste Zelle
const bnd = []; // Zonengrenzen pro Spalte

function generateWorld() {
  const rnd = mulberry32(seed);
  for (let x = 0; x < W; x++) {
    let h = SURF + (fbm(x * 0.025, 0.5, seed) - 0.5) * 18;
    const d = Math.abs(x - HUT_X);
    if (d < 22) { const t = Math.max(0, (d - 12) / 10); h = SURF + (h - SURF) * t; }
    const de = SHAFT_X0 - 18 - x;
    if (de < 10) { const t = Math.max(0, de / 10); h = SURF + (h - SURF) * t; }
    surfY[x] = h;
    surfC[x] = Math.ceil(h);
  }
  for (let z = 1; z <= NZ; z++) {
    bnd[z] = new Float32Array(W);
    for (let x = 0; x < W; x++) bnd[z][x] = SURF + ZONES[z].start + (z === 1 ? -100 : (fbm(x * 0.035, z * 3.1, seed + 99) - 0.5) * 22);
  }
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (y < surfC[x]) { mat[i] = AIR; base[i] = 1; continue; }
      if (x === 0 || x === W - 1 || y >= H - 5) {
        const edge = y >= H - 5 ? (H - 5 + Math.floor(hash2(x, 0, seed) * 3) <= y) : true;
        if (edge) { mat[i] = BEDROCK; base[i] = BEDROCK; continue; }
      }
      let z = 1;
      while (z < NZ && y >= bnd[z + 1][x]) z++;
      base[i] = z;
      mat[i] = z;
      // Höhlen
      const depth = y - surfC[x];
      if (depth > 28) {
        const sc = z === 5 ? 0.6 : 1;
        const blob = fbm(x * 0.045 * sc, y * 0.07 * sc, seed + 5, 3);
        const fade = Math.min(1, (depth - 28) / 30);
        let cave = blob > 0.7 - (z === 5 ? 0.05 : 0) + (1 - fade) * 0.2;
        if (!cave && vnoise(x * 0.012, y * 0.012, seed + 11) > 0.62) {
          const worm = Math.abs(fbm(x * 0.02, y * 0.026, seed + 7, 2) - 0.5);
          const width = 0.006 + 0.012 * vnoise(x * 0.05, y * 0.05, seed + 13);
          cave = worm < width * fade;
        }
        if (cave) mat[i] = AIR;
      }
    }
  }
  // Erzadern
  for (let z = 1; z <= NZ; z++) {
    const top = SURF + ZONES[z].start, bottom = z < NZ ? SURF + ZONES[z + 1].start : H - 6;
    const area = W * (bottom - top);
    const count = Math.floor(area / (z === 1 ? 420 : 560));
    const ids = ORE_IDS.filter(id => ORES[id].zone === z);
    for (let c = 0; c < count; c++) {
      let x = 2 + rnd() * (W - 4), y = top + 6 + rnd() * (bottom - top);
      let r = rnd(), id = ids[0];
      for (const o of ids) { if (r < ORES[o].w) { id = o; break; } r -= ORES[o].w; }
      const size = 3 + Math.floor(rnd() * (id === ids[1] ? 3 : 5));
      for (let s = 0; s < size; s++) {
        const rad = 0.9 + rnd() * 0.8;
        for (let yy = Math.floor(y - rad); yy <= y + rad; yy++)
          for (let xx = Math.floor(x - rad); xx <= x + rad; xx++) {
            if (xx < 1 || xx >= W - 1 || yy < 0 || yy >= H) continue;
            const ii = yy * W + xx;
            if ((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 > rad * rad) continue;
            if (mat[ii] === base[ii] && base[ii] === z) mat[ii] = id;
          }
        x += (rnd() - 0.5) * 2.4; y += (rnd() - 0.5) * 2.4;
      }
    }
  }
}

function zoneTop(z) { return SURF + ZONES[z].start; }
function zoneBottom(z) { return z < NZ ? SURF + ZONES[z + 1].start : H - 6; }

function buildFoundation() {
  // unzerstörbarer Sockel unter dem Laden
  for (let y = SURF; y < SURF + 10; y++) for (let x = HUT_X - 11; x <= HUT_X + 12; x++) {
    const dy = (y - SURF) / 10;
    const half = 11.5 * (1 - dy * dy * 0.75) + (hash2(x, y, seed + 21) - 0.5) * 1.2;
    if (Math.abs(x - HUT_X - 0.5) > half) continue;
    const i = y * W + x; mat[i] = FOUND; base[i] = FOUND; trap[i] = 0;
  }
}

// Haltestellen: 0 = Oberfläche, danach je eine pro Zone ab Zone 2
function stopFloor(z) { return z <= 1 ? SURF : zoneTop(z) + 16; }
const STOPS = []; for (let z = 1; z <= NZ; z++) STOPS.push(z);
function buildElevator() {
  for (let y = SURF; y < H - 5; y++) for (let x = SHAFT_X0; x <= SHAFT_X1; x++) {
    const i = y * W + x; mat[i] = FOUND; base[i] = SHAFTB; trap[i] = 0;
  }
  for (let z = 2; z <= NZ; z++) {
    const fl = stopFloor(z);
    for (let x = SHAFT_X0 - 14; x < SHAFT_X0; x++) {
      for (let y = fl - 6; y < fl; y++) { const i = y * W + x; mat[i] = AIR; trap[i] = 0; if (base[i] === BEDROCK) base[i] = z; }
      for (let y = fl; y < fl + 2; y++) { const i = y * W + x; mat[i] = FOUND; base[i] = SHAFTB; trap[i] = 0; }
    }
  }
}
function inStation(cx, cy) {
  if (cx < SHAFT_X0 - 15 || cx > SHAFT_X1) return false;
  for (let z = 2; z <= NZ; z++) { const fl = stopFloor(z); if (cy >= fl - 7 && cy <= fl + 2) return true; }
  return false;
}

function generateTraps() {
  trap.fill(0);
  const rnd = mulberry32(seed ^ 0x5eed);
  spikes = [];
  for (let z = 1; z <= NZ; z++) {
    const top = zoneTop(z), bottom = zoneBottom(z);
    const area = W * (bottom - top);
    // versteckte Fallen im Gestein
    const count = Math.floor(area / Math.max(2500, 9000 - z * 1000));
    for (let c = 0; c < count; c++) {
      const x = 3 + rnd() * (W - 6), y = top + rnd() * (bottom - top);
      if (y < SURF + 35) continue;
      const r0 = rnd();
      const type = r0 < 0.4 ? 1 : r0 < 0.7 ? 2 : 3;
      const rad = type === 3 ? 0.9 : 1.2 + rnd() * 0.9;
      for (let yy = Math.floor(y - rad); yy <= y + rad; yy++)
        for (let xx = Math.floor(x - rad); xx <= x + rad; xx++) {
          if (xx < 1 || xx >= W - 1 || yy >= H) continue;
          if ((xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 > rad * rad) continue;
          const ii = yy * W + xx;
          if (mat[ii] !== AIR && mat[ii] < 10 && mat[ii] === base[ii] && !inStation(xx, yy)) trap[ii] = type;
        }
    }
    // Stachelfallen auf natürlichen Höhlenböden
    const sc = Math.floor(area / Math.max(1800, 6000 - z * 600));
    for (let c = 0; c < sc; c++) {
      let x = 2 + Math.floor(rnd() * (W - 4)), y = Math.floor(top + rnd() * (bottom - top));
      if (y < SURF + 40) continue;
      // nach unten bis zu einem Boden suchen
      let found = -1;
      for (let k = 0; k < 30 && y + k < H - 6; k++) {
        if (!solidCell(x, y + k) && solidCell(x, y + k + 1) && !solidCell(x, y + k - 1) && !solidCell(x, y + k - 2)) { found = y + k; break; }
      }
      if (found < 0) continue;
      const len = 2 + Math.floor(rnd() * 4);
      for (let dx = 0; dx < len; dx++) {
        const xx = x + dx;
        if (xx >= W - 1 || solidCell(xx, found) || !solidCell(xx, found + 1)) break;
        if (!inStation(xx, found)) spikes.push({ cx: xx, cy: found });
      }
    }
  }
}

function solidCell(x, y) {
  if (y < 0) return 0;
  if (x < 0 || x >= W || y >= H) return 1;
  return mat[y * W + x] !== AIR ? 1 : 0;
}
function getMat(x, y) {
  if (x < 0 || x >= W || y >= H) return BEDROCK;
  if (y < 0) return AIR;
  return mat[y * W + x];
}
function setDug(i) { dug[i >> 3] |= 1 << (i & 7); }

// ---------- Chunk-Rendering ----------
const chunkCache = new Map(); // key -> {canvas, dirty}
const tmpCanvas = document.createElement('canvas');

function edgeNoise(px, py) { return (TEX1[(py & 255) * TS + (px & 255)] - 0.5) * 0.55; }

// bilineare "Festigkeit" eines Pixels
function solidity(px, py) {
  const fx = px / CELL - 0.5, fy = py / CELL - 0.5;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  const tx = fx - x0, ty = fy - y0;
  const a = solidCell(x0, y0), b = solidCell(x0 + 1, y0), c = solidCell(x0, y0 + 1), d = solidCell(x0 + 1, y0 + 1);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

function renderChunk(cx, cy) {
  const key = cx + ',' + cy;
  let ch = chunkCache.get(key);
  if (!ch) {
    const cv = document.createElement('canvas'); cv.width = CHPX; cv.height = CHPX;
    ch = { canvas: cv, dirty: true, ctx: cv.getContext('2d') };
    chunkCache.set(key, ch);
  }
  const img = ch.ctx.createImageData(CHPX, CHPX);
  const d32 = new Uint32Array(img.data.buffer);
  const ox = cx * CHPX, oy = cy * CHPX;
  for (let ly = 0; ly < CHPX; ly++) {
    const py = oy + ly;
    if (py >= H * CELL) break;
    const fy = py / CELL - 0.5, y0 = Math.floor(fy), ty = fy - y0;
    const cellY = Math.floor(py / CELL);
    for (let lx = 0; lx < CHPX; lx++) {
      const px = ox + lx;
      if (px >= W * CELL) break;
      const fx = px / CELL - 0.5, x0 = Math.floor(fx), tx = fx - x0;
      const a = solidCell(x0, y0), b = solidCell(x0 + 1, y0), c = solidCell(x0, y0 + 1), d = solidCell(x0 + 1, y0 + 1);
      let v;
      if (a === b && b === c && c === d) v = a;
      else v = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty + edgeNoise(px, py);
      const cellX = Math.floor(px / CELL);
      const t1 = TEX1[(py & 255) * TS + (px & 255)];
      const t2 = TEX2[(py & 255) * TS + (px & 255)];
      let r, g, bl, al = 255;
      if (v > 0.5) {
        // fester Pixel – Material bestimmen
        let m = getMat(cellX, cellY);
        let bz;
        if (m === AIR) {
          // nächstgelegene feste Ecke
          let best = -1, bw = -1;
          const ws = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
          const cs = [[x0, y0], [x0 + 1, y0], [x0, y0 + 1], [x0 + 1, y0 + 1]];
          for (let k = 0; k < 4; k++) if (solidCell(cs[k][0], cs[k][1]) && ws[k] > bw) { bw = ws[k]; best = k; }
          const cc = cs[best < 0 ? 0 : best];
          m = getMat(cc[0], cc[1]);
          bz = baseAt(cc[0], cc[1]);
          if (m >= 10) m = bz;
        } else bz = baseAt(cellX, cellY);
        let col = ZROCK[bz] || ZROCK[1];
        let sh = 0.82 + t1 * 0.32 + (t2 - 0.5) * 0.1;
        // Schichtungen
        if (bz !== 1 && bz !== BEDROCK && bz !== FOUND) sh += Math.sin(py * 0.11 + t1 * 6 + px * 0.01) * 0.05;
        if (bz === SHAFTB) {
          const lxs = px - SHAFT_X0 * CELL, W2 = (SHAFT_X1 - SHAFT_X0 + 1) * CELL;
          if (lxs >= 0) {
            // Schacht: dunkles Metall, Schienen, Holzbalken
            col = SHAFTCOL; sh = 0.85 + t1 * 0.2;
            if (lxs < 3 || lxs >= W2 - 3) { col = SHAFTWALL; sh = 0.9 + t2 * 0.1; }
            else if ((lxs >= 8 && lxs < 11) || (lxs >= W2 - 11 && lxs < W2 - 8)) { col = RAILCOL; sh = 0.9 + ((py >> 2) & 1) * 0.1; }
            else if (py % 36 < 5) { col = BEAMCOL; sh = 0.8 + t1 * 0.3; }
          } else {
            // Plattform: Metallgitter
            col = RAILCOL; sh = ((px >> 1) + (py >> 1)) % 3 === 0 ? 0.55 : 0.9 + t2 * 0.1;
            if (py % 12 === 0) sh *= 0.6;
          }
        } else if (bz === FOUND) {
          const row = Math.floor(py / 5), off = (row & 1) * 6;
          const bxx = (px + off) % 12, byy = py % 5;
          sh = 0.86 + hash2(Math.floor((px + off) / 12), row, 9) * 0.28 + (t2 - 0.5) * 0.08;
          if (bxx === 0 || byy === 0) sh *= 0.6;
        }
        // Erz
        if (m >= 10 || anyOreNear(x0, y0)) {
          const o = oreField(x0, y0, tx, ty);
          const ov = o.v + (t1 - 0.5) * 1.1 + (TEX1[((py * 3) & 255) * TS + ((px * 3) & 255)] - 0.5) * 0.7;
          if (ov > 0.45) {
            col = ORECOL[o.id];
            // facettierte Brocken: grobes Raster mit zufälliger Helligkeit
            const facet = hash2((px + (py >> 1)) >> 2, (py - (px >> 2)) >> 2, 5);
            sh = 0.62 + facet * 0.5 + (t2 - 0.5) * 0.12;
            if (ov < 0.53) sh *= 0.55; // Rand der Brocken
            else if (t2 > 0.94) sh = 1.55; // Funkeln
          }
        }
        // versteckte Fallen – mit etwas Übung erkennbar
        if (cellX >= 0 && cellX < W && cellY >= 0 && cellY < H) {
          const tp = trap[cellY * W + cellX];
          if (tp === 1) { col = t2 > 0.965 ? GASDOT : [col[0] * 0.86, Math.min(255, col[1] * 1.1 + 10), col[2] * 0.8]; }
          else if (tp === 2) { const cr = TEX1[((py * 4 + 7) & 255) * TS + ((px * 4) & 255)]; if (Math.abs(cr - 0.5) < 0.03) sh *= 0.5; }
          else if (tp === 3) { if (t2 > 0.982) col = TNTDOT; }
        }
        // Gras an der Oberfläche
        const scx = Math.min(W - 1, Math.max(0, cellX));
        if (bz === 1 && cellY <= surfC[scx] + 2) {
          let gr = false;
          for (let k = 2; k <= 5; k += 3) {
            const qy = py - k;
            if (solidity(px, qy) + edgeNoise(px, qy) <= 0.5 && Math.floor(qy / CELL) <= surfC[scx]) gr = true;
          }
          if (gr && dugAt(scx, cellY) === 0) { col = t2 > 0.5 ? GRASS : GRASS2; sh = 0.95 + t1 * 0.15; }
        }
        // Kanten
        if (v < 0.6) sh *= 0.62;
        else if (v < 0.7) sh *= 0.82;
        // Lichtkante oben
        else if (solidity(px, py - 2) + edgeNoise(px, py - 2) <= 0.5) sh *= 1.18;
        r = col[0] * sh; g = col[1] * sh; bl = col[2] * sh;
      } else {
        // Luft: Himmel oder Rückwand
        const sx = Math.min(W - 1, Math.max(0, cellX));
        if (cellY <= surfC[sx]) { d32[ly * CHPX + lx] = 0; continue; }
        const bz = baseAt(sx, cellY);
        const col = ZBACK[bz] || ZBACK[1];
        let sh = 0.85 + t1 * 0.3 + (t2 - 0.5) * 0.06;
        // Schatten an den Rändern (Tiefe)
        if (v > 0.25) sh *= 0.55 + (0.5 - v) * 0.8;
        else if (v > 0.05) sh *= 0.8 + (0.25 - v) * 0.8;
        r = col[0] * sh; g = col[1] * sh; bl = col[2] * sh;
      }
      r = r > 255 ? 255 : r; g = g > 255 ? 255 : g; bl = bl > 255 ? 255 : bl;
      d32[ly * CHPX + lx] = (al << 24) | ((bl | 0) << 16) | ((g | 0) << 8) | (r | 0);
    }
  }
  ch.ctx.putImageData(img, 0, 0);
  ch.dirty = false;
  return ch;
}
function baseAt(x, y) {
  if (x < 0) x = 0; if (x >= W) x = W - 1; if (y < 0) y = 0; if (y >= H) y = H - 1;
  return base[y * W + x];
}
function dugAt(x, y) { const i = y * W + x; return (dug[i >> 3] >> (i & 7)) & 1; }
function anyOreNear(x0, y0) {
  return getMat(x0, y0) >= 10 || getMat(x0 + 1, y0) >= 10 || getMat(x0, y0 + 1) >= 10 || getMat(x0 + 1, y0 + 1) >= 10;
}
const _of = { v: 0, id: 10 };
function oreField(x0, y0, tx, ty) {
  const ms = [getMat(x0, y0), getMat(x0 + 1, y0), getMat(x0, y0 + 1), getMat(x0 + 1, y0 + 1)];
  const ws = [(1 - tx) * (1 - ty), tx * (1 - ty), (1 - tx) * ty, tx * ty];
  let v = 0, bw = -1, id = 10;
  for (let k = 0; k < 4; k++) if (ms[k] >= 10) { v += ws[k]; if (ws[k] > bw) { bw = ws[k]; id = ms[k]; } }
  _of.v = v; _of.id = id; return _of;
}

function markDirty(cx0, cy0, cx1, cy1) {
  // Zellbereich -> Chunks (mit Rand)
  const a = Math.floor((cx0 - 2) / CH), b = Math.floor((cx1 + 2) / CH);
  const c = Math.floor((cy0 - 2) / CH), d = Math.floor((cy1 + 2) / CH);
  for (let y = c; y <= d; y++) for (let x = a; x <= b; x++) {
    const ch = chunkCache.get(x + ',' + y); if (ch) ch.dirty = true;
  }
}

// ---------- Spielzustand ----------
const S = { money: 0, inv: {}, pick: 0, bag: 0, lamp: 0, boots: 0, armor: 0, potions: 1, hp: 100, maxDepth: 0, trapsDone: [] };
const P = { x: 0, y: 0, w: 8, h: 16, vx: 0, vy: 0, onGround: false, face: 1, walk: 0, swing: 0, invuln: 0, lastHurt: -99, stepOff: 0 };
const cam = { x: 0, y: 0 };
let scale = 2;
let invCount = () => Object.values(S.inv).reduce((a, b) => a + b, 0);
function maxHp() { return ARMORS[S.armor].hp; }

function spawnAtHut() {
  P.x = (HUT_X + 6) * CELL; P.y = (SURF - 1) * CELL - P.h; P.vx = P.vy = 0; P.stepOff = 0;
}

// ---------- Eingabe ----------
const keys = {};
const mouse = { x: 0, y: 0, down: false };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { closeShop(); closeElevator(); if (cheatOpen) toggleCheat(); return; }
  if (k === 'l' && !e.repeat && !(e.target && e.target.tagName === 'SELECT')) { toggleCheat(); return; }
  if (elevOpen) { if (k === 'e') closeElevator(); return; }
  if (shopOpen) { if (k === 'e') closeShop(); return; }
  if (ride) return;
  keys[k] = true;
  if (k === ' ') e.preventDefault();
  if (k === 'e') { if (nearElevator() >= 0) openElevator(); else tryOpenShop(); }
  if (k === 'h') startHome();
  if (k === 'q') drinkPotion();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener('mousedown', e => { mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; });
addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });

function resize() {
  canvas.width = innerWidth; canvas.height = innerHeight;
  scale = innerHeight > 1000 ? 3 : 2;
  ctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize);

// ---------- Physik ----------
function collides(x, y, w, h) {
  const x0 = Math.floor(x / CELL), x1 = Math.floor((x + w - 0.001) / CELL);
  const y0 = Math.floor(y / CELL), y1 = Math.floor((y + h - 0.001) / CELL);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (solidCell(cx, cy)) return true;
  return false;
}

function updatePlayer(dt) {
  if (CHEAT.fly) {
    const sp = 260;
    const hx = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
    const vy = ((keys['s'] || keys['arrowdown']) ? 1 : 0) - ((keys['w'] || keys[' '] || keys['arrowup']) ? 1 : 0);
    P.x = Math.max(0, Math.min(W * CELL - P.w, P.x + hx * sp * dt)); P.y = Math.max(-60, Math.min(H * CELL - P.h, P.y + vy * sp * dt));
    P.vx = P.vy = 0; if (hx) P.face = hx; P.onGround = false;
    return;
  }
  const boots = BOOTS[S.boots].speed;
  const left = keys['a'] || keys['arrowleft'], right = keys['d'] || keys['arrowright'];
  const up = keys['w'] || keys[' '] || keys['arrowup'];
  const dir = (right ? 1 : 0) - (left ? 1 : 0);
  const maxV = 82 * boots;
  const acc = P.onGround ? 900 : 500;
  if (dir) { P.vx += dir * acc * dt; if (Math.abs(P.vx) > maxV) P.vx = Math.sign(P.vx) * maxV; P.face = dir; }
  else { const f = (P.onGround ? 900 : 200) * dt; P.vx = Math.abs(P.vx) <= f ? 0 : P.vx - Math.sign(P.vx) * f; }

  const wallL = collides(P.x - 1.5, P.y + 2, 1, P.h - 4), wallR = collides(P.x + P.w + 0.5, P.y + 2, 1, P.h - 4);
  if (up && P.onGround) { P.vy = -235; P.onGround = false; }
  else if (up && (wallL || wallR) && P.vy > -60 * boots) { P.vy = -60 * boots; P.climbing = true; }
  else P.climbing = false;

  P.vy += 760 * dt; if (P.vy > 420) P.vy = 420;

  // horizontale Bewegung: Stufen hochsteigen und unter Kanten durchrutschen
  const dx = P.vx * dt;
  const steps = Math.ceil(Math.abs(dx) / 1.5) || 1;
  for (let s = 0; s < steps; s++) {
    const sx = dx / steps;
    if (!collides(P.x + sx, P.y, P.w, P.h)) { P.x += sx; continue; }
    let moved = false;
    for (let u = 1; u <= 10; u++) {
      if (!collides(P.x + sx, P.y - u, P.w, P.h)) { P.x += sx; P.y -= u; P.stepOff += u; moved = true; break; }
    }
    if (!moved && !P.onGround) {
      for (let d = 1; d <= 5; d++) {
        if (!collides(P.x + sx, P.y + d, P.w, P.h)) { P.x += sx; P.y += d; moved = true; break; }
      }
    }
    if (!moved) { P.vx = 0; break; }
  }
  // vertikal, mit Ecken-Korrektur wenn der Kopf irgendwo hängen bleibt
  const dy = P.vy * dt;
  const vs = Math.ceil(Math.abs(dy) / 1.5) || 1;
  P.onGround = false;
  for (let s = 0; s < vs; s++) {
    const sy = dy / vs;
    if (!collides(P.x, P.y + sy, P.w, P.h)) { P.y += sy; continue; }
    if (sy < 0) {
      let slid = false;
      const order = dir >= 0 ? [1, -1, 2, -2, 3, -3, 4, -4, 5, -5] : [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5];
      for (const o of order) {
        if (!collides(P.x + o, P.y, P.w, P.h) && !collides(P.x + o, P.y + sy, P.w, P.h)) { P.x += o; P.y += sy; slid = true; break; }
      }
      if (!slid) { P.vy = 0; break; }
    } else { P.onGround = true; P.vy = 0; break; }
  }
  if (!P.onGround && P.vy >= 0 && collides(P.x, P.y + 0.6, P.w, P.h)) P.onGround = true;
  P.x = Math.max(0, Math.min(W * CELL - P.w, P.x));
  P.stepOff *= Math.pow(0.0005, dt); // sanftes Nachziehen beim Stufensteigen
  if (P.onGround && Math.abs(P.vx) > 5) P.walk += dt * Math.abs(P.vx) * 0.15;
}

// ---------- Graben ----------
const dig = { key: -1, progress: 0, need: 1, hx: 0, hy: 0, active: false, blockedMsg: 0, dust: 0 };

function updateDig(dt) {
  dig.active = false;
  if (!mouse.down || menuOpen()) { dig.key = -1; dig.progress = 0; return; }
  const cxp = P.x + P.w / 2, cyp = P.y + P.h * 0.4;
  const mx = cam.x + mouse.x / scale, my = cam.y + mouse.y / scale;
  let dx = mx - cxp, dy = my - cyp; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  dig.dx = dx; dig.dy = dy;
  if (Math.abs(dx) > 0.2) P.face = Math.sign(dx);
  const pick = PICKS[S.pick];
  const reach = pick.drill ? 34 : 30;
  let hit = null;
  for (let t = 2; t <= reach; t += 1) {
    const x = cxp + dx * t, y = cyp + dy * t;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    if (solidCell(cx, cy)) { hit = { x, y, cx, cy }; break; }
  }
  if (!hit) { dig.key = -1; dig.progress = 0; return; }
  dig.active = true; dig.hx = hit.x; dig.hy = hit.y;
  const m = getMat(hit.cx, hit.cy);
  const tier = tierOf(m);
  if (tier > pick.tier) {
    P.swing += dt * 6;
    if (dig.blockedMsg <= 0) {
      if (m === BEDROCK) toast('Das Grundgestein ist unzerstörbar.');
      else if (m === FOUND) toast(baseAt(hit.cx, hit.cy) === SHAFTB ? 'Der Aufzugschacht ist unzerstörbar.' : 'Das Fundament des Ladens ist unzerstörbar.');
      else {
        const need = PICKS.find(p => p.tier >= tier);
        toast(`Zu hart! Du brauchst: ${need.name}`);
      }
      dig.blockedMsg = 2.5;
      for (let i = 0; i < 3; i++) spawnParticle(hit.x, hit.y, [255, 240, 200], 0.4, 1);
    }
    dig.progress = 0; return;
  }
  const key = hit.cy * W + hit.cx;
  if (key !== dig.key) { dig.key = key; dig.progress = 0; }
  dig.need = (0.22 + 0.13 * tier) / (pick.speed * (1 + 0.4 * (pick.tier - tier)));
  if (CHEAT.fastDig) dig.need = 0.02;
  dig.progress += dt;
  P.swing += dt * (10 + pick.speed * 3);
  dig.dust -= dt;
  if (dig.dust <= 0) {
    dig.dust = pick.drill ? 0.025 : 0.06;
    const col = m >= 10 ? ORECOL[m] : ZROCK[baseAt(hit.cx, hit.cy)];
    spawnParticle(hit.x, hit.y, col, 0.6, 0.8);
  }
  if (dig.progress >= dig.need) {
    digAt(hit.x + dx * CELL * 0.9, hit.y + dy * CELL * 0.9, pick, cxp, P.y + 5);
    dig.progress = 0; dig.key = -1;
    shake = Math.min(3, shake + (pick.drill ? 0.4 : 1.2));
  }
}

// Gräbt einen Kreis bei (wx, wy) und – ausgehend vom Oberkörper (fx, fy) – einen etwas
// schmaleren Gang dorthin, damit man nach dem Graben immer gut durchpasst.
function digAt(wx, wy, pick, fx = wx, fy = wy) {
  const r = pick.radius * CELL;
  const x0 = Math.floor((Math.min(wx, fx) - r * 1.2) / CELL), x1 = Math.floor((Math.max(wx, fx) + r * 1.2) / CELL);
  const y0 = Math.floor((Math.min(wy, fy) - r * 1.2) / CELL), y1 = Math.floor((Math.max(wy, fy) + r * 1.2) / CELL);
  const sx = wx - fx, sy = wy - fy, L2 = sx * sx + sy * sy;
  const cap = BAGS[S.bag].cap;
  const gained = {};
  const triggers = [];
  let full = false;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
    const i = cy * W + cx; const m = mat[i];
    if (m === AIR) continue;
    const pcx = (cx + 0.5) * CELL, pcy = (cy + 0.5) * CELL;
    let t = L2 > 0 ? ((pcx - fx) * sx + (pcy - fy) * sy) / L2 : 1;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ddx = pcx - (fx + sx * t), ddy = pcy - (fy + sy * t);
    const jitter = 0.78 + hash2(cx, cy, seed + 3) * 0.42;
    const rr = r * jitter * (0.7 + 0.3 * t);
    if (ddx * ddx + ddy * ddy > rr * rr) continue;
    if (tierOf(m) > pick.tier) continue;
    if (m >= 10) {
      if (invCount() >= cap) { full = true; continue; }
      S.inv[m] = (S.inv[m] || 0) + 1;
      gained[m] = (gained[m] || 0) + 1;
    }
    if (trap[i]) triggers.push({ type: trap[i], cx, cy });
    const col = m >= 10 ? ORECOL[m] : ZROCK[base[i]];
    mat[i] = AIR; setDug(i);
    if (Math.random() < 0.55) spawnParticle(pcx, pcy, col, 1, 1.3);
  }
  markDirty(x0, y0, x1, y1);
  spikes = spikes.filter(s => solidCell(s.cx, s.cy + 1) && !solidCell(s.cx, s.cy));
  for (const id in gained) floatText(wx, wy - 6, `+${gained[id]} ${ORES[id].name}`, ORES[id].color);
  if (full) toast('Tasche voll! Ab zum Laden (H = Heimkehr).');
  const done = {};
  for (const tr of triggers) {
    if (done[tr.type] || !trap[tr.cy * W + tr.cx]) continue;
    done[tr.type] = true;
    clearTrapCluster(tr.cx, tr.cy, tr.type);
    S.trapsDone.push(tr.cy * W + tr.cx);
    triggerTrap(tr.type, (tr.cx + 0.5) * CELL, (tr.cy + 0.5) * CELL, zoneAtCell(tr.cx, tr.cy));
  }
  updateHUD();
}

// ---------- Fallen ----------
const gasClouds = [], boulders = [], bombs = [];
let hurtFlash = 0, dotAcc = 0;
function zoneAtCell(cx, cy) { let z = baseAt(cx, cy); if (z === BEDROCK) z = NZ; if (!ZONES[z]) z = 1; return z; }
function clearTrapCluster(cx, cy, type) {
  const stack = [[cx, cy]]; let n = 0;
  while (stack.length && n < 400) {
    const [x, y] = stack.pop();
    if (x < 0 || x >= W || y < 0 || y >= H) continue;
    const i = y * W + x;
    if (trap[i] !== type) continue;
    trap[i] = 0; n++;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  markDirty(cx - 4, cy - 4, cx + 4, cy + 4);
}
function triggerTrap(type, x, y, z) {
  if (type === 1) {
    gasClouds.push({ x, y, r: 4, maxR: 34 + z * 2, life: 7, dps: 5 + z * 3, seed: Math.random() * 10 });
    toast('☠️ Giftgas! Schnell weg hier!');
  } else if (type === 2) {
    toast('⚠️ Steinschlag!');
    shake = Math.max(shake, 4);
    const n = 4 + z;
    for (let k = 0; k < n; k++) {
      const bx = x + (Math.random() - 0.5) * 56;
      let by = y - 20 - Math.random() * 40, tries = 0;
      while (tries < 60 && solidCell(Math.floor(bx / CELL), Math.floor(by / CELL))) { by += 2; tries++; }
      if (tries >= 60) continue;
      boulders.push({ x: bx, y: by, vy: 0, r: 2 + Math.random() * 2.2, delay: 0.25 + Math.random() * 1.3, dmg: 8 + z * 4, col: ZROCK[zoneAtCell(Math.floor(bx / CELL), Math.floor(by / CELL))] });
    }
  } else if (type === 3) {
    bombs.push({ x, y, fuse: 1.8, z });
    toast('💣 Sprengfalle! Lauf!');
  }
}
function explode(b) {
  const R = 3.8 * CELL;
  const cx0 = Math.floor((b.x - R * 1.3) / CELL), cx1 = Math.floor((b.x + R * 1.3) / CELL);
  const cy0 = Math.floor((b.y - R * 1.3) / CELL), cy1 = Math.floor((b.y + R * 1.3) / CELL);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    if (cx < 1 || cx >= W - 1 || cy < 0 || cy >= H) continue;
    const i = cy * W + cx, m = mat[i];
    if (m === AIR || tierOf(m) > b.z) continue;
    const dx = (cx + 0.5) * CELL - b.x, dy = (cy + 0.5) * CELL - b.y;
    const j = 0.7 + hash2(cx, cy, seed + 8) * 0.5;
    if (dx * dx + dy * dy > (R * j) ** 2) continue;
    mat[i] = AIR; setDug(i);
  }
  markDirty(cx0, cy0, cx1, cy1);
  spikes = spikes.filter(s => solidCell(s.cx, s.cy + 1) && !solidCell(s.cx, s.cy));
  for (let k = 0; k < 70; k++) {
    const c = k % 3 === 0 ? [255, 220, 90] : k % 3 === 1 ? [255, 120, 40] : [90, 80, 80];
    spawnParticle(b.x, b.y, c, 2.2, 1.2);
  }
  explosions.push({ x: b.x, y: b.y, t: 0 });
  shake = 8;
  const d = Math.hypot(P.x + P.w / 2 - b.x, P.y + P.h / 2 - b.y);
  if (d < 60) hurt((30 + b.z * 12) * (1 - d / 75), b.x, b.y, 'Eine Explosion');
}
const explosions = [];

function updateTraps(dt) {
  const pcx = P.x + P.w / 2, pcy = P.y + P.h / 2;
  for (let i = gasClouds.length - 1; i >= 0; i--) {
    const c = gasClouds[i];
    c.life -= dt; c.r += (c.maxR - c.r) * Math.min(1, dt * 1.5);
    if (c.life <= 0) { gasClouds.splice(i, 1); continue; }
    if (Math.random() < 0.5) {
      const a = Math.random() * 7, rr = Math.random() * c.r;
      spawnParticle(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr, [150, 230, 90], 0.15, 0.6);
    }
    const fade = Math.min(1, c.life);
    if (Math.hypot(pcx - c.x, pcy - c.y) < c.r * fade) hurtDot(c.dps * dt, 'Giftgas');
  }
  for (let i = boulders.length - 1; i >= 0; i--) {
    const b = boulders[i];
    if (b.delay > 0) {
      b.delay -= dt;
      if (Math.random() < 0.25) spawnParticle(b.x, b.y, b.col, 0.15, 0.4);
      continue;
    }
    b.vy = Math.min(380, b.vy + 520 * dt);
    const ny = b.y + b.vy * dt;
    let gone = false;
    if (solidCell(Math.floor(b.x / CELL), Math.floor((ny + b.r) / CELL))) gone = true;
    else b.y = ny;
    if (!gone && b.x + b.r > P.x && b.x - b.r < P.x + P.w && b.y + b.r > P.y && b.y - b.r < P.y + P.h) {
      hurt(b.dmg, b.x, b.y - 10, 'Steinschlag'); gone = true;
    }
    if (gone || b.y > H * CELL) {
      for (let k = 0; k < 8; k++) spawnParticle(b.x, b.y, b.col, 0.7, 0.8);
      boulders.splice(i, 1);
    }
  }
  for (let i = bombs.length - 1; i >= 0; i--) {
    const b = bombs[i];
    b.fuse -= dt;
    if (Math.random() < 0.7) spawnParticle(b.x, b.y - 5, [255, 210, 80], 0.3, 0.3);
    if (b.fuse <= 0) { bombs.splice(i, 1); explode(b); }
  }
  for (let i = explosions.length - 1; i >= 0; i--) { explosions[i].t += dt; if (explosions[i].t > 0.4) explosions.splice(i, 1); }
  // Stacheln
  if (P.invuln <= 0) {
    for (const s of spikes) {
      const sx0 = s.cx * CELL, sy0 = s.cy * CELL;
      if (P.x + P.w > sx0 + 1 && P.x < sx0 + CELL - 1 && P.y + P.h > sy0 + 2.5 && P.y < sy0 + CELL) {
        hurt(8 + zoneAtCell(s.cx, s.cy) * 4, P.x + P.w / 2 - P.face, P.y + P.h + 20, 'Eine Stachelfalle');
        break;
      }
    }
  }
}

// ---------- Leben ----------
function hurt(dmg, sx, sy, reason) {
  if (CHEAT.god) return;
  if (P.invuln > 0 || S.hp <= 0) return;
  dmg = Math.max(1, Math.round(dmg));
  S.hp -= dmg; P.invuln = 0.9; P.lastHurt = time; hurtFlash = 0.5;
  shake = Math.min(7, shake + 3);
  const cx = P.x + P.w / 2;
  const dir = Math.sign(cx - sx) || -P.face;
  P.vx = dir * 120; P.vy = -190;
  floatText(cx, P.y - 4, `-${dmg}`, '#ff5a5a');
  if (S.hp <= 0) die(reason);
}
function hurtDot(dmg, reason) {
  if (CHEAT.god) return;
  if (S.hp <= 0) return;
  S.hp -= dmg; P.lastHurt = time; hurtFlash = Math.max(hurtFlash, 0.25); dotAcc += dmg;
  if (dotAcc >= 5) { floatText(P.x + P.w / 2, P.y - 4, `-${Math.round(dotAcc)}`, '#9be36a'); dotAcc = 0; }
  if (S.hp <= 0) die(reason);
}
function die(reason) {
  let lost = 0;
  for (const id in S.inv) {
    const l = Math.ceil(S.inv[id] / 2); S.inv[id] -= l; lost += l;
    if (S.inv[id] <= 0) delete S.inv[id];
  }
  S.hp = maxHp(); homeT = -1;
  gasClouds.length = 0; boulders.length = 0;
  spawnAtHut();
  cam.y = P.y - canvas.height / scale / 2;
  banner('Ohnmächtig!', `${reason} hat dich erwischt.${lost ? ` Du hast ${lost} Erze verloren.` : ''}`);
  updateHUD(); save();
}
function updateHealth(dt) {
  P.invuln -= dt;
  hurtFlash = Math.max(0, hurtFlash - dt);
  const mh = maxHp();
  if (S.hp < mh && time - P.lastHurt > 4) {
    const atSurface = P.y < (SURF + 3) * CELL;
    S.hp = Math.min(mh, S.hp + (atSurface ? 20 : 1.5) * dt);
  }
  if (S.hp > mh) S.hp = mh;
}
function drinkPotion() {
  if (S.potions <= 0) { toast('Keine Heiltränke! Im Laden gibt es welche.'); return; }
  if (S.hp >= maxHp()) { toast('Du bist schon kerngesund.'); return; }
  S.potions--; S.hp = Math.min(maxHp(), S.hp + POTION.heal);
  floatText(P.x + P.w / 2, P.y - 4, `+${POTION.heal}`, '#7dff9a');
  for (let k = 0; k < 14; k++) spawnParticle(P.x + P.w / 2, P.y + 6, [255, 120, 160], 0.5, 0.9);
  updateHUD();
}

// ---------- Partikel & Texte ----------
const particles = [];
function spawnParticle(x, y, col, power, life) {
  if (particles.length > 700) particles.shift();
  const a = Math.random() * Math.PI * 2, sp = (20 + Math.random() * 60) * power;
  particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30 * power, col, life: life * (0.6 + Math.random() * 0.6), max: life, s: Math.random() < 0.3 ? 2 : 1 });
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += 400 * dt;
    const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
    if (solidCell(Math.floor(nx / CELL), Math.floor(ny / CELL))) {
      if (solidCell(Math.floor(p.x / CELL), Math.floor(ny / CELL))) { p.vy *= -0.3; p.vx *= 0.6; }
      else { p.vx *= -0.4; }
    } else { p.x = nx; p.y = ny; }
  }
}
const texts = [];
function floatText(x, y, t, color) { texts.push({ x, y, t, color, life: 1.4 }); }

// ---------- Heimkehr ----------
let homeT = -1;
function startHome() {
  if (homeT >= 0 || ride) return;
  if (P.y < (SURF + 2) * CELL) { toast('Du bist schon an der Oberfläche.'); return; }
  homeT = 0;
}
function updateHome(dt) {
  const el = document.getElementById('channel');
  if (homeT < 0) { el.style.display = 'none'; return; }
  homeT += dt;
  el.style.display = 'block';
  document.getElementById('channelfill').style.width = Math.min(100, homeT / 2.2 * 100) + '%';
  if (Math.random() < 0.6) spawnParticle(P.x + Math.random() * P.w, P.y + P.h, [170, 210, 255], 0.5, 0.8);
  if (homeT >= 2.2) {
    homeT = -1; spawnAtHut();
    cam.y = P.y - canvas.height / scale / 2;
    toast('Willkommen zurück an der Oberfläche!');
  }
}

// ---------- UI ----------
let toastTimer = 0;
function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.add('show'); toastTimer = 2.6;
}
let bannerTimer = 0;
function banner(title, sub) {
  const el = document.getElementById('banner');
  el.innerHTML = title + (sub ? `<small>${sub}</small>` : '');
  el.classList.add('show'); bannerTimer = 3;
}
function fmt(n) { return Math.floor(n).toLocaleString('de-DE'); }

function updateHUD() {
  document.getElementById('money').textContent = fmt(S.money);
  const cap = BAGS[S.bag].cap, n = invCount();
  const fill = document.getElementById('bagfill');
  fill.style.width = Math.min(100, n / cap * 100) + '%';
  fill.classList.toggle('full', n >= cap);
  document.getElementById('bagtext').textContent = `${n}/${cap}`;
  document.getElementById('pickname').textContent = PICKS[S.pick].name;
  document.getElementById('potions').textContent = S.potions;
  updateHpHUD();
  const list = document.getElementById('invlist');
  list.innerHTML = ORE_IDS.filter(id => S.inv[id]).map(id =>
    `<span class="ore"><span class="dot" style="background:${ORES[id].color}"></span>${S.inv[id]}</span>`).join('');
}

function updateHpHUD() {
  const mh = maxHp();
  document.getElementById('hpfill').style.width = Math.max(0, S.hp / mh * 100) + '%';
  document.getElementById('hptext').textContent = `${Math.max(0, Math.ceil(S.hp))}/${mh}`;
}
let curZone = 0;
function updateDepthHUD() {
  const cy = Math.floor((P.y + P.h) / CELL);
  const depth = Math.max(0, (cy - SURF) * 0.5);
  document.getElementById('depth').textContent = fmt(depth) + ' m';
  let z = 0;
  const zx = Math.min(SHAFT_X0 - 2, Math.floor((P.x + P.w / 2) / CELL));
  if (cy > surfC[zx] + 1) z = baseAt(zx, cy - 1);
  if (z === BEDROCK) z = NZ;
  if (!ZONES[z]) z = 0;
  if (z > (S.maxZone || 1)) {
    S.maxZone = z;
    if (z >= 2) setTimeout(() => toast(`🛗 Neue Aufzug-Station freigeschaltet: ${ZONES[z].name}`), 1800);
  }
  if (z !== curZone) {
    curZone = z;
    document.getElementById('zone').textContent = z ? ZONES[z].name : 'Oberfläche';
    if (z > 0 && depth > S.maxDepth - 5) {
      const ores = ORE_IDS.filter(id => ORES[id].zone === z).map(id => ORES[id].name).join(' & ');
      banner(`${ZONES[z].name}`, `Hier findest du ${ores}`);
    }
  }
  if (depth > S.maxDepth) S.maxDepth = depth;
}

// ---------- Laden ----------
let shopOpen = false;
let shopTab = 'pick';
function nearHut() {
  return Math.abs(P.x + P.w / 2 - (HUT_X + 0.5) * CELL) < 60 && P.y < (SURF + 2) * CELL;
}
function tryOpenShop() {
  if (!nearHut()) { toast('Der Laden ist an der Hütte an der Oberfläche.'); return; }
  shopOpen = true; mouse.down = false;
  for (const k in keys) keys[k] = false;
  document.getElementById('shop').classList.remove('hidden');
  renderShop();
}
function closeShop() {
  if (!shopOpen) return;
  shopOpen = false; document.getElementById('shop').classList.add('hidden');
  save();
}

// --- Item-Bilder (werden einmal gezeichnet und zwischengespeichert) ---
const iconCache = {};
function icon(cat, i) {
  const key = cat + i;
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  g.lineJoin = 'round'; g.lineCap = 'round';
  const OUT = '#2a1a10';
  if (cat === 'pick') {
    const t = PICKS[i];
    if (t.drill) {
      g.translate(32, 32); g.rotate(-Math.PI / 4);
      g.fillStyle = '#3a2a20'; g.fillRect(-30, -5, 10, 10);
      g.fillStyle = '#5d5d6e'; g.fillRect(-21, -10, 21, 20);
      g.fillStyle = t.color; g.fillRect(-13, -10, 5, 20);
      g.strokeStyle = OUT; g.lineWidth = 2.5; g.strokeRect(-21, -10, 21, 20);
      g.fillStyle = t.color;
      g.beginPath(); g.moveTo(0, -11); g.lineTo(28, 0); g.lineTo(0, 11); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 2;
      for (let k = 0; k < 4; k++) { const x = 3 + k * 6; const h = 11 * (1 - x / 28); g.beginPath(); g.moveTo(x, -h); g.lineTo(x + 4, h * 0.8); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-19, -8, 17, 3);
    } else {
      g.strokeStyle = OUT; g.lineWidth = 8; g.beginPath(); g.moveTo(12, 54); g.lineTo(42, 22); g.stroke();
      g.strokeStyle = '#a0683e'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(12, 54); g.lineTo(42, 22); g.stroke();
      g.fillStyle = t.color; g.strokeStyle = OUT; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(18, 10); g.quadraticCurveTo(60, -6, 60, 44); g.quadraticCurveTo(46, 18, 18, 10); g.closePath();
      g.fill(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(26, 9); g.quadraticCurveTo(52, 2, 55, 30); g.stroke();
      g.fillStyle = OUT; g.fillRect(39, 17, 8, 8);
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(46, 11, 2.5, 0, 7); g.fill();
    }
  } else if (cat === 'bag') {
    const col = BAG_COLS[i];
    g.strokeStyle = OUT; g.lineWidth = 2.5;
    if (i < 2) {
      g.fillStyle = col; g.beginPath(); g.ellipse(32, 40, 20, 18, 0, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(22, 16); g.lineTo(42, 16); g.lineTo(37, 25); g.lineTo(27, 25); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#7a4a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(25, 25); g.lineTo(39, 25); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(24, 36, 5, 8, 0.4, 0, 7); g.fill();
    } else {
      g.fillStyle = col; roundRectG(g, 13, 12, 38, 46, 10); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.2)'; roundRectG(g, 13, 12, 38, 18, 9); g.fill(); g.stroke();
      g.fillStyle = col; roundRectG(g, 20, 36, 24, 14, 4); g.fill(); g.stroke();
      g.fillStyle = '#e8c070'; g.fillRect(29, 27, 6, 6); g.strokeRect(29, 27, 6, 6);
      if (i === 6) { g.fillStyle = '#c99bff'; for (const [x, y] of [[22, 44], [40, 20], [44, 50]]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); } }
      if (i >= 4) { g.fillStyle = '#e8c070'; g.fillRect(14, 30, 36, 3); }
    }
  } else if (cat === 'lamp') {
    const col = LAMP_COLS[i];
    const gl = g.createRadialGradient(32, 36, 2, 32, 36, 16 + i * 3);
    gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.beginPath(); g.arc(32, 36, 16 + i * 3, 0, 7); g.fill();
    g.strokeStyle = OUT; g.lineWidth = 2.5;
    if (i === 0) {
      g.fillStyle = '#f5c242'; g.beginPath(); g.arc(32, 50, 14, Math.PI, 0); g.fill(); g.stroke();
      g.fillStyle = '#f3ead0'; g.fillRect(28, 24, 8, 16); g.strokeRect(28, 24, 8, 16);
      g.fillStyle = '#ff9a2a'; g.beginPath(); g.ellipse(32, 18, 3.5, 6, 0, 0, 7); g.fill();
      g.fillStyle = '#fff3a0'; g.beginPath(); g.ellipse(32, 19, 1.6, 3, 0, 0, 7); g.fill();
    } else {
      g.beginPath(); g.arc(32, 14, 7, Math.PI, 0); g.stroke();
      g.fillStyle = '#5a4a3a'; g.fillRect(21, 14, 22, 7); g.strokeRect(21, 14, 22, 7);
      g.fillStyle = col; g.fillRect(23, 21, 18, 22); g.strokeRect(23, 21, 18, 22);
      g.fillStyle = '#5a4a3a'; g.fillRect(19, 43, 26, 7); g.strokeRect(19, 43, 26, 7);
      g.strokeStyle = 'rgba(60,40,20,0.6)'; g.beginPath(); g.moveTo(32, 21); g.lineTo(32, 43); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(25, 23, 3, 10);
    }
  } else if (cat === 'boots') {
    const col = BOOT_COLS[i];
    g.strokeStyle = OUT; g.lineWidth = 2.5; g.fillStyle = col;
    g.beginPath(); g.moveTo(18, 10); g.lineTo(36, 10); g.lineTo(36, 36); g.lineTo(50, 40); g.quadraticCurveTo(58, 43, 56, 50); g.lineTo(16, 50); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a2a20'; g.fillRect(14, 50, 44, 6); g.strokeRect(14, 50, 44, 6);
    g.strokeStyle = '#f3ead0'; g.lineWidth = 2;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(24, 18 + k * 7); g.lineTo(34, 18 + k * 7); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(20, 12, 4, 30);
    if (i === 3) { g.fillStyle = '#ffffff'; g.strokeStyle = OUT; g.lineWidth = 1.5; g.beginPath(); g.moveTo(16, 22); g.lineTo(4, 14); g.lineTo(8, 24); g.lineTo(3, 28); g.lineTo(16, 30); g.closePath(); g.fill(); g.stroke(); }
  } else if (cat === 'armor') {
    const col = ARMORS[i].color;
    g.strokeStyle = OUT; g.lineWidth = 2.5; g.fillStyle = col;
    if (i === 0) {
      g.beginPath(); g.arc(32, 40, 20, Math.PI, 0); g.fill(); g.stroke();
      g.fillStyle = '#f3ead0'; g.beginPath(); g.arc(32, 16, 5, 0, 7); g.fill(); g.stroke();
      g.fillStyle = col; g.fillRect(10, 38, 44, 7); g.strokeRect(10, 38, 44, 7);
    } else {
      g.beginPath(); g.arc(32, 42, 22, Math.PI, 0); g.fill(); g.stroke();
      g.fillRect(6, 40, 52, 7); g.strokeRect(6, 40, 52, 7);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(32, 20); g.lineTo(32, 40); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(24, 30, 4, 7, 0.5, 0, 7); g.fill();
      if (i === 1) { g.fillStyle = '#fff6c0'; g.strokeStyle = OUT; g.beginPath(); g.arc(32, 32, 5, 0, 7); g.fill(); g.stroke(); }
      if (i >= 4) { g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(32, 12); g.lineTo(35, 20); g.lineTo(29, 20); g.closePath(); g.fill(); }
    }
  } else if (cat === 'potion') {
    g.strokeStyle = OUT; g.lineWidth = 2.5;
    g.fillStyle = 'rgba(220,240,255,0.6)'; g.beginPath(); g.arc(32, 42, 16, 0, 7); g.fill();
    g.fillRect(27, 14, 10, 16);
    g.fillStyle = '#ff4f7a'; g.beginPath(); g.arc(32, 42, 13, -0.3, Math.PI + 0.3); g.fill();
    g.beginPath(); g.arc(32, 42, 16, 0, 7); g.stroke(); g.strokeRect(27, 14, 10, 16);
    g.fillStyle = '#a0683e'; g.fillRect(26, 8, 12, 7); g.strokeRect(26, 8, 12, 7);
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.ellipse(25, 38, 3, 5, 0.4, 0, 7); g.fill();
  }
  return (iconCache[key] = c.toDataURL());
}
function roundRectG(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
const RARITY = ['#9a9a9a', '#5fb34a', '#3d8fe0', '#9a4fe0', '#e0a030', '#e0503a', '#ff5ccf', '#40d0c0', '#7a7aff', '#ff3d9a', '#c0a0ff'];

function renderShop() {
  document.getElementById('shopMoney').textContent = fmt(S.money);
  // Verkaufen
  const sl = document.getElementById('sellList');
  const ids = ORE_IDS.filter(id => S.inv[id]);
  sl.innerHTML = ids.length ? ids.map(id => `
    <div class="sellrow">
      <span class="dot" style="background:${ORES[id].color}"></span>
      <span class="name">${ORES[id].name} ×${S.inv[id]}</span>
      <span class="val"><b>${fmt(ORES[id].value * S.inv[id])}</b></span>
    </div>`).join('') : '<div class="empty">Deine Tasche ist leer. Ab in die Mine!</div>';
  const total = ids.reduce((s, id) => s + ORES[id].value * S.inv[id], 0);
  const sa = document.getElementById('sellAll');
  sa.textContent = total ? `Alles verkaufen (+${fmt(total)})` : 'Alles verkaufen';
  sa.disabled = !total;
  // Reiter
  const tabs = [...UPGRADE_CATS.map(c => ({ key: c.key, title: c.title })), { key: 'potion', title: 'Tränke' }];
  const tabEl = document.getElementById('tabs');
  tabEl.innerHTML = tabs.map(t => `<button class="tab ${t.key === shopTab ? 'active' : ''}" data-tab="${t.key}">
    <img src="${icon(t.key, t.key === 'potion' ? 0 : S[t.key])}">${t.title}</button>`).join('');
  tabEl.querySelectorAll('.tab').forEach(b => b.onclick = () => { shopTab = b.dataset.tab; renderShop(); });
  // Items
  const grid = document.getElementById('itemGrid');
  if (shopTab === 'potion') {
    const can = S.money >= POTION.price && S.potions < POTION.max;
    grid.innerHTML = `<div class="item next" style="--rar:#e0503a">
      <div class="iconbox"><img src="${icon('potion', 0)}"></div>
      <div class="iname">${POTION.name}</div>
      <div class="idesc">Heilt ${POTION.heal} Leben · Taste <b>Q</b><br>Im Gepäck: ${S.potions}/${POTION.max}</div>
      <div class="ifoot"><button data-buy="potion" ${can ? '' : 'disabled'}><span class="coin"></span> ${fmt(POTION.price)}</button></div>
    </div>`;
  } else {
    const c = UPGRADE_CATS.find(c => c.key === shopTab);
    const cur = S[c.key];
    grid.innerHTML = c.list.map((it, i) => {
      let state, foot;
      if (i < cur) { state = 'owned'; foot = '<span class="tag own">✔ Besessen</span>'; }
      else if (i === cur) { state = 'equipped'; foot = '<span class="tag eq">Ausgerüstet</span>'; }
      else if (i === cur + 1) { state = 'next'; foot = `<button data-buy="${c.key}" ${S.money < it.price ? 'disabled' : ''}><span class="coin"></span> ${fmt(it.price)}</button>`; }
      else { state = 'locked'; foot = `<span class="tag lock">🔒 <span class="coin"></span> ${fmt(it.price)}</span>`; }
      return `<div class="item ${state}" style="--rar:${RARITY[Math.min(i, RARITY.length - 1)]}">
        <div class="iconbox"><img src="${icon(c.key, i)}"></div>
        <div class="iname">${it.name}</div>
        <div class="idesc">${c.desc(it)}</div>
        <div class="ifoot">${foot}</div>
      </div>`;
    }).join('');
  }
  grid.querySelectorAll('button[data-buy]').forEach(b => b.onclick = () => buy(b.dataset.buy));
}
function buy(cat) {
  if (cat === 'potion') {
    if (S.money < POTION.price || S.potions >= POTION.max) return;
    S.money -= POTION.price; S.potions++;
    toast('Heiltrank gekauft!');
  } else {
    const c = UPGRADE_CATS.find(c => c.key === cat);
    const next = c.list[S[cat] + 1];
    if (!next || S.money < next.price) return;
    S.money -= next.price; S[cat]++;
    if (cat === 'armor') S.hp = maxHp();
    toast(`Gekauft: ${next.name}!`);
  }
  updateHUD(); renderShop(); save();
}
document.getElementById('sellAll').onclick = () => {
  let total = 0;
  for (const id in S.inv) total += ORES[id].value * S.inv[id];
  S.money += total; S.inv = {};
  if (total) toast(`Verkauft für ${fmt(total)} Münzen!`);
  updateHUD(); renderShop(); save();
};
document.getElementById('closeShop').onclick = closeShop;
document.getElementById('closeElev').onclick = closeElevator;
document.getElementById('resetGame').onclick = () => {
  if (!confirm('Wirklich ein neues Spiel starten? Dein Fortschritt geht verloren.')) return;
  localStorage.removeItem(SAVE_KEY);
  removeEventListener('beforeunload', save);
  location.reload();
};

// ---------- Speichern ----------
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); }
function unb64(str, u8) { const s = atob(str); for (let i = 0; i < s.length && i < u8.length; i++) u8[i] = s.charCodeAt(i); }
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ seed, S, px: P.x, py: P.y, dug: b64(dug) }));
  } catch (e) { /* Speicher voll o.ä. */ }
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) { return null; }
}

// ---------- Zeichnen ----------
let shake = 0, time = 0;
const clouds = Array.from({ length: 9 }, (_, i) => ({ x: Math.random() * W * CELL, y: 20 + Math.random() * 120, s: 0.6 + Math.random() * 0.8, v: 3 + Math.random() * 5 }));
const trees = [];
(function () {
  const r = mulberry32(99);
  for (let x = 6; x < W - 6; x += 5 + Math.floor(r() * 9)) {
    if (Math.abs(x - HUT_X) < 16 || x > SHAFT_X0 - 20) continue;
    trees.push({ x, h: 26 + r() * 26, t: r() < 0.35 ? 'pine' : 'round', c: r() });
  }
})();

function drawSky(viewW, viewH) {
  const surfaceScreen = (SURF * CELL - cam.y) * scale;
  const g = ctx.createLinearGradient(0, surfaceScreen - 500 * scale, 0, surfaceScreen);
  g.addColorStop(0, '#6fb7f2'); g.addColorStop(0.7, '#a8dcf5'); g.addColorStop(1, '#fde7b8');
  ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
  if (surfaceScreen < -50) return;
  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  // Sonne
  const sy = SURF * CELL - 190 - cam.y;
  ctx.fillStyle = 'rgba(255,240,170,0.35)'; ctx.beginPath(); ctx.arc(viewW * 0.78, sy, 34, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(viewW * 0.78, sy, 22, 0, 7); ctx.fill();
  // Wolken
  for (const c of clouds) {
    const x = ((c.x - cam.x * 0.3) % (W * CELL + 200) + W * CELL + 200) % (W * CELL + 200) - 100;
    const y = SURF * CELL - 230 + c.y - cam.y * 0.9 - (SURF * CELL - cam.y) * 0.1 + 0;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const [ox, oy, r] of [[0, 0, 12], [12, -5, 14], [26, 0, 11], [13, 4, 12]]) { ctx.beginPath(); ctx.arc(x + ox * c.s, y + oy * c.s, r * c.s, 0, 7); ctx.fill(); }
  }
  // Ferne Hügel (Parallaxe)
  const hy = SURF * CELL - cam.y;
  for (const [par, col, amp, off] of [[0.25, '#9cc9a0', 40, 0], [0.5, '#7fb77e', 26, 5]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, viewH);
    for (let x = 0; x <= viewW + 8; x += 8) {
      const wx = x + cam.x * par;
      ctx.lineTo(x, hy - 10 - amp * (0.5 + 0.5 * Math.sin(wx * 0.012 + off) * Math.cos(wx * 0.005 + off)) );
    }
    ctx.lineTo(viewW, viewH); ctx.fill();
  }
  ctx.restore();
}

function drawTrees() {
  for (const t of trees) {
    const x = (t.x + 0.5) * CELL, y = surfY[t.x] * CELL + 3;
    if (x < cam.x - 60 || x > cam.x + canvas.width / scale + 60) continue;
    if (solidCell(t.x, surfC[t.x]) === 0) continue; // Boden weggegraben
    const sway = Math.sin(time * 1.3 + t.x) * 1.5;
    ctx.fillStyle = '#7a4e2e'; ctx.fillRect(x - 2, y - t.h * 0.45, 4, t.h * 0.45);
    if (t.t === 'pine') {
      ctx.fillStyle = t.c > 0.5 ? '#3f8f4f' : '#357d45';
      for (let k = 0; k < 3; k++) {
        const ty = y - t.h * 0.35 - k * t.h * 0.2, w = t.h * (0.32 - k * 0.07);
        ctx.beginPath(); ctx.moveTo(x - w + sway * k * 0.3, ty); ctx.lineTo(x + w + sway * k * 0.3, ty); ctx.lineTo(x + sway * (k + 1) * 0.4, ty - t.h * 0.35); ctx.fill();
      }
    } else {
      const cols = t.c > 0.5 ? ['#5fae4a', '#4e9a3d', '#7cc65d'] : ['#77b84a', '#5c9e3a', '#93d064'];
      const cy = y - t.h * 0.62, r = t.h * 0.28;
      ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(x + sway, cy + 3, r, 0, 7); ctx.fill();
      ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(x - r * 0.5 + sway, cy + 2, r * 0.75, 0, 7); ctx.arc(x + r * 0.55 + sway, cy + 1, r * 0.7, 0, 7); ctx.fill();
      ctx.fillStyle = cols[2]; ctx.beginPath(); ctx.arc(x - r * 0.2 + sway, cy - r * 0.35, r * 0.55, 0, 7); ctx.fill();
    }
  }
}

function drawHut() {
  const x = (HUT_X + 0.5) * CELL, y = SURF * CELL + 1;
  // Haus
  ctx.fillStyle = '#b5764a'; ctx.fillRect(x - 30, y - 34, 60, 34);
  ctx.fillStyle = '#9a6038';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - 30, y - 34 + i * 7, 60, 1);
  // Dach
  ctx.fillStyle = '#c4483c'; ctx.beginPath(); ctx.moveTo(x - 38, y - 32); ctx.lineTo(x, y - 58); ctx.lineTo(x + 38, y - 32); ctx.fill();
  ctx.fillStyle = '#a83a30'; ctx.fillRect(x - 38, y - 34, 76, 3);
  // Schornstein + Rauch
  ctx.fillStyle = '#7d6a6a'; ctx.fillRect(x + 16, y - 56, 7, 14);
  for (let i = 0; i < 4; i++) {
    const t = (time * 0.35 + i / 4) % 1;
    ctx.fillStyle = `rgba(235,235,235,${0.6 * (1 - t)})`;
    ctx.beginPath(); ctx.arc(x + 19 + Math.sin(t * 6 + i) * 3 + t * 8, y - 60 - t * 30, 3 + t * 5, 0, 7); ctx.fill();
  }
  // Tür & Fenster
  ctx.fillStyle = '#6b3f22'; ctx.fillRect(x - 6, y - 18, 12, 18);
  ctx.fillStyle = '#ffd36b'; ctx.fillRect(x + 3, y - 10, 2, 2);
  ctx.fillStyle = '#ffe9a3'; ctx.fillRect(x - 24, y - 24, 11, 9); ctx.fillRect(x + 13, y - 24, 11, 9);
  ctx.fillStyle = '#6b3f22'; ctx.fillRect(x - 19, y - 24, 1, 9); ctx.fillRect(x + 18, y - 24, 1, 9);
  // Schild
  ctx.fillStyle = '#e8c68a'; ctx.fillRect(x - 16, y - 46, 32, 9);
  ctx.fillStyle = '#5a3418'; ctx.font = 'bold 7px Trebuchet MS'; ctx.textAlign = 'center'; ctx.fillText('LADEN', x, y - 39);
  // Lore daneben
  ctx.fillStyle = '#555'; ctx.fillRect(x + 36, y - 10, 16, 8);
  ctx.fillStyle = '#e8873a'; ctx.beginPath(); ctx.arc(x + 40, y - 10, 3, 0, 7); ctx.arc(x + 46, y - 11, 3, 0, 7); ctx.fill();
  ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x + 39, y - 1, 2, 0, 7); ctx.arc(x + 49, y - 1, 2, 0, 7); ctx.fill();
  if (nearHut() && !menuOpen()) {
    const by = y - 70 + Math.sin(time * 4) * 2;
    ctx.fillStyle = 'rgba(40,26,30,0.85)'; roundRect(x - 22, by - 9, 44, 13, 4); ctx.fill();
    ctx.fillStyle = '#ffd77a'; ctx.font = 'bold 8px Trebuchet MS'; ctx.fillText('[E] Laden', x, by);
  }
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function drawPlayer() {
  const x = P.x + P.w / 2, y = P.y + P.h + P.stepOff;
  const f = P.face;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  if (P.invuln > 0 && Math.floor(time * 18) % 2) ctx.globalAlpha = 0.45;
  // Beine
  const lg = P.onGround ? Math.sin(P.walk) * 3 : 1.5;
  ctx.fillStyle = '#3b4a7a';
  ctx.fillRect(-3 + lg * 0.5, -6, 3, 6); ctx.fillRect(0.5 - lg * 0.5, -6, 3, 6);
  ctx.fillStyle = '#4a2e1c'; ctx.fillRect(-3.5 + lg * 0.5, -1.5, 4, 1.5); ctx.fillRect(0 - lg * 0.5, -1.5, 4, 1.5);
  // Körper (Latzhose + Hemd)
  ctx.fillStyle = '#d9534f'; ctx.fillRect(-4, -13, 8, 7);
  ctx.fillStyle = '#3b5ea8'; ctx.fillRect(-4, -9, 8, 4); ctx.fillRect(-3, -13, 1.5, 4); ctx.fillRect(1.5, -13, 1.5, 4);
  // Kopf
  ctx.fillStyle = '#f2c79b'; ctx.fillRect(-3, -18, 6, 5);
  ctx.fillStyle = '#5a3a20'; ctx.fillRect(f > 0 ? -3 : 1, -15, 2, 2); // Bart-Andeutung
  ctx.fillStyle = '#222'; ctx.fillRect(f > 0 ? 1 : -2, -17, 1, 1);
  // Helm
  ctx.fillStyle = ARMORS[S.armor].color; ctx.fillRect(-4, -20, 8, 3); ctx.fillRect(-3, -21, 6, 1);
  ctx.fillStyle = '#fff6c0'; ctx.fillRect(f > 0 ? 3 : -5, -20, 2, 2);
  // Spitzhacke
  const tool = PICKS[S.pick];
  const digging = !ride && (dig.active || (mouse.down && !menuOpen()));
  let ang;
  if (tool.drill) {
    if (digging) ang = Math.atan2(dig.dy || 0, dig.dx || f) + (dig.active ? (Math.random() - 0.5) * 0.08 : 0);
    else ang = f > 0 ? 0.35 : Math.PI - 0.35;
  } else if (digging) {
    const aim = Math.atan2(dig.dy || 0, dig.dx || f);
    ang = aim + Math.sin(P.swing) * 0.9 - 0.3 * f;
  } else ang = f > 0 ? -0.9 : Math.PI + 0.9;
  ctx.translate(0, -11);
  ctx.rotate(ang);
  if (tool.drill) {
    ctx.fillStyle = '#3a2a20'; ctx.fillRect(0, -1.5, 3, 3);
    ctx.fillStyle = '#5d5d6e'; ctx.fillRect(2.5, -2.8, 7, 5.6);
    ctx.fillStyle = tool.color; ctx.fillRect(5, -2.8, 1.6, 5.6);
    ctx.beginPath(); ctx.moveTo(9.5, -3.2); ctx.lineTo(17, 0); ctx.lineTo(9.5, 3.2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 0.7;
    const spin = dig.active ? time * 60 : 0;
    for (let k = 0; k < 3; k++) {
      const xx = 9.5 + ((spin + k * 2.5) % 7.5);
      const hh = 3.2 * (1 - (xx - 9.5) / 7.5);
      ctx.beginPath(); ctx.moveTo(xx, -hh); ctx.lineTo(xx + 1.2, hh); ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(0, -0.8, 11, 1.6);
    ctx.fillStyle = tool.color;
    ctx.beginPath(); ctx.moveTo(10, -5); ctx.quadraticCurveTo(13, 0, 10, 5); ctx.lineTo(11.5, 0); ctx.closePath(); ctx.fill();
    ctx.fillRect(9.5, -2, 3, 4);
  }
  // Hand
  ctx.fillStyle = '#f2c79b'; ctx.fillRect(3, -1.2, 2.4, 2.4);
  ctx.restore();
}

function drawDigTarget() {
  if (!dig.active) return;
  const p = Math.min(1, dig.progress / dig.need);
  ctx.strokeStyle = `rgba(255,255,255,${0.35 + p * 0.4})`;
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.arc(dig.hx, dig.hy, 3 + p * 4, 0, Math.PI * 2 * Math.max(0.05, p)); ctx.stroke();
}

function drawLighting(viewW, viewH) {
  const depthCells = (P.y + P.h) / CELL - SURF;
  const dark = Math.max(0, Math.min(1, (depthCells - 8) / 110)) * 0.74;
  if (dark <= 0.01) return;
  const lc = lightCanvas;
  if (lc.width !== canvas.width || lc.height !== canvas.height) { lc.width = canvas.width; lc.height = canvas.height; }
  const l = lc.getContext('2d');
  l.globalCompositeOperation = 'source-over';
  l.clearRect(0, 0, lc.width, lc.height);
  const zb = ZBACK[curZone || 1] || ZBACK[1];
  l.fillStyle = `rgba(${zb[0] * 0.25 | 0},${zb[1] * 0.25 | 0},${zb[2] * 0.3 | 0},${dark})`;
  l.fillRect(0, 0, lc.width, lc.height);
  l.globalCompositeOperation = 'destination-out';
  const R = LAMPS[S.lamp].radius * scale * (1 + Math.sin(time * 7) * 0.012);
  const sx = (P.x + P.w / 2 - cam.x) * scale, sy = (P.y + 3 - cam.y) * scale;
  const g = l.createRadialGradient(sx, sy, R * 0.1, sx, sy, R);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  l.fillStyle = g; l.beginPath(); l.arc(sx, sy, R, 0, 7); l.fill();
  for (let z = 2; z <= NZ; z++) {
    const wx = (SHAFT_X0 - 7) * CELL, wy = (stopFloor(z) - 4) * CELL;
    const lx = (wx - cam.x) * scale, ly = (wy - cam.y) * scale, LR = 70 * scale;
    if (ly < -LR || ly > lc.height + LR) continue;
    const gl = l.createRadialGradient(lx, ly, 0, lx, ly, LR);
    gl.addColorStop(0, 'rgba(0,0,0,0.9)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
    l.fillStyle = gl; l.beginPath(); l.arc(lx, ly, LR, 0, 7); l.fill();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lc, 0, 0);
  // warmer Schein
  const g2 = ctx.createRadialGradient(sx, sy, 0, sx, sy, R * 0.8);
  g2.addColorStop(0, `rgba(255,200,120,${0.12 * dark})`); g2.addColorStop(1, 'rgba(255,200,120,0)');
  ctx.fillStyle = g2; ctx.fillRect(sx - R, sy - R, R * 2, R * 2);
}
const lightCanvas = document.createElement('canvas');

function render() {
  const viewW = canvas.width / scale, viewH = canvas.height / scale;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSky(viewW, viewH);
  let sx = 0, sy = 0;
  if (shake > 0) { sx = (Math.random() - 0.5) * shake; sy = (Math.random() - 0.5) * shake; }
  const ox = Math.round((cam.x + sx) * scale), oy = Math.round((cam.y + sy) * scale);
  ctx.setTransform(scale, 0, 0, scale, -ox, -oy);
  ctx.imageSmoothingEnabled = false;

  // Bäume hinter dem Boden? -> davor, aber zuerst Chunks
  const c0 = Math.max(0, Math.floor(cam.x / CHPX)), c1 = Math.min(CW - 1, Math.floor((cam.x + viewW) / CHPX));
  const r0 = Math.max(0, Math.floor(cam.y / CHPX)), r1 = Math.min(CHN - 1, Math.floor((cam.y + viewH) / CHPX));
  let budget = 6; // max. neu gerenderte Chunks pro Frame
  for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
    let ch = chunkCache.get(cx + ',' + cy);
    if (!ch || ch.dirty) {
      if (ch && ch.dirty && dirtyNear(cx, cy)) ch = renderChunk(cx, cy);
      else if (budget > 0 || !ch) { ch = renderChunk(cx, cy); budget--; }
    }
    ch.used = time;
    ctx.drawImage(ch.canvas, cx * CHPX, cy * CHPX);
  }
  if (chunkCache.size > 220) pruneCache();

  drawHut();
  drawElevator(viewH);
  drawTrees();
  drawSpikes(viewW, viewH);
  drawBoulders();
  drawPlayer();
  drawCageFront();
  // Partikel
  for (const p of particles) {
    const a = Math.min(1, p.life / p.max * 2);
    ctx.fillStyle = `rgba(${p.col[0] | 0},${p.col[1] | 0},${p.col[2] | 0},${a})`;
    ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s);
  }
  drawDigTarget();
  // Texte
  ctx.textAlign = 'center'; ctx.font = 'bold 7px Trebuchet MS';
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.fillStyle = '#2a1a10'; ctx.fillText(t.t, t.x + 0.6, t.y + 0.6);
    ctx.fillStyle = t.color; ctx.fillText(t.t, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  drawLighting(viewW, viewH);
  // Gas, Bomben und Explosionen leuchten auch im Dunkeln
  ctx.setTransform(scale, 0, 0, scale, -ox, -oy);
  drawGasAndBombs();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (hurtFlash > 0) {
    const w = canvas.width, h = canvas.height;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(200,20,20,${hurtFlash})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}
function drawSpikes(viewW, viewH) {
  ctx.lineWidth = 0.6;
  for (const s of spikes) {
    const x = s.cx * CELL, y = (s.cy + 1) * CELL + 1;
    if (x < cam.x - 10 || x > cam.x + viewW + 10 || y < cam.y - 10 || y > cam.y + viewH + 10) continue;
    for (let k = 0; k < 2; k++) {
      const bx = x + k * 3, hh = 4 + ((s.cx + k) % 2);
      ctx.fillStyle = '#c9ccd6'; ctx.strokeStyle = '#3a3a48';
      ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + 1.5, y - hh); ctx.lineTo(bx + 3, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#9a2a2a'; ctx.fillRect(bx + 1.2, y - hh + 0.4, 0.6, 1);
    }
  }
}
function drawBoulders() {
  for (const b of boulders) {
    if (b.delay > 0) continue;
    ctx.fillStyle = `rgb(${b.col[0] * 0.8 | 0},${b.col[1] * 0.8 | 0},${b.col[2] * 0.8 | 0})`;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.4, 0, 7); ctx.fill();
  }
}
function drawGasAndBombs() {
  for (const c of gasClouds) {
    const fade = Math.min(1, c.life) * 0.32;
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + time * 0.6 + c.seed, rr = c.r * 0.45;
      const x = c.x + Math.cos(a) * rr, y = c.y + Math.sin(a * 1.3) * rr * 0.7;
      const g = ctx.createRadialGradient(x, y, 0, x, y, c.r * 0.7);
      g.addColorStop(0, `rgba(140,230,80,${fade})`); g.addColorStop(1, 'rgba(140,230,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, c.r * 0.7, 0, 7); ctx.fill();
    }
  }
  for (const b of bombs) {
    ctx.fillStyle = '#c4302b'; ctx.fillRect(b.x - 3, b.y - 4, 6, 8);
    ctx.fillStyle = '#e8c070'; ctx.fillRect(b.x - 3, b.y - 1, 6, 1.5);
    ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(b.x, b.y - 4); ctx.quadraticCurveTo(b.x + 2, b.y - 7, b.x + 1, b.y - 8); ctx.stroke();
    if (Math.floor(time * (b.fuse < 0.6 ? 16 : 7)) % 2) {
      ctx.fillStyle = 'rgba(255,80,40,0.35)'; ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(b.x + 1, b.y - 8, 1.3, 0, 7); ctx.fill();
  }
  for (const e of explosions) {
    const r = 6 + e.t * 90, a = 1 - e.t / 0.4;
    const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
    g.addColorStop(0, `rgba(255,250,200,${a})`); g.addColorStop(0.5, `rgba(255,150,50,${a * 0.7})`); g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 7); ctx.fill();
  }
}
function dirtyNear(cx, cy) {
  const pcx = (P.x / CHPX) | 0, pcy = (P.y / CHPX) | 0;
  return Math.abs(cx - pcx) <= 1 && Math.abs(cy - pcy) <= 1;
}
function pruneCache() {
  const arr = [...chunkCache.entries()].sort((a, b) => (a[1].used || 0) - (b[1].used || 0));
  for (let i = 0; i < arr.length - 160; i++) chunkCache.delete(arr[i][0]);
}

// ---------- Karte neu formen ----------
function zoneForDepthCells(cy) { let z = 1; for (let k = 1; k <= NZ; k++) if (cy >= zoneTop(k)) z = k; return z; }
function buildMap() {
  generateWorld();
  buildFoundation();
  buildElevator();
  generateTraps();
}
let mapWarn = 0;
function updateMapTimer() {
  const rem = Math.max(0, MAP_RESET_MS - (Date.now() - S.mapStart));
  const sec = Math.ceil(rem / 1000);
  const el = document.getElementById('maptimer');
  el.textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  el.classList.toggle('soon', sec <= 60);
  if (sec <= 60 && mapWarn < 1) { mapWarn = 1; toast('⏳ In 1 Minute formt sich die Mine neu!'); }
  if (sec <= 10 && mapWarn < 2) { mapWarn = 2; toast('⏳ Noch 10 Sekunden – die Erde bebt!'); }
  if (sec <= 10) shake = Math.max(shake, 0.8);
  if (rem <= 0) resetMap();
}
function resetMap() {
  seed = (Math.random() * 1e9) | 0;
  closeShop(); closeElevator();
  buildMap();
  dug.fill(0);
  S.trapsDone = []; S.mapStart = Date.now(); mapWarn = 0;
  chunkCache.clear();
  gasClouds.length = 0; boulders.length = 0; bombs.length = 0; explosions.length = 0; particles.length = 0;
  ride = null; homeT = -1; elevStop = 1;
  spawnAtHut();
  cam.y = P.y - canvas.height / scale / 2;
  banner('Die Mine hat sich neu geformt!', 'Neue Gänge, neue Erze – deine Ausrüstung bleibt.');
  save();
}

// ---------- Minenaufzug ----------
const SHAFT_CX = (SHAFT_X0 + SHAFT_X1 + 1) / 2 * CELL;
let elevOpen = false, ride = null, elevStop = 1, wheelAngle = 0, cageY = SURF * CELL;
function menuOpen() { return shopOpen || elevOpen; }
function nearElevator() {
  const feet = P.y + P.h;
  if (P.x + P.w < (SHAFT_X0 - 8) * CELL || P.x > SHAFT_X0 * CELL + 2) return -1;
  for (const z of STOPS) if (Math.abs(feet - stopFloor(z) * CELL) < 10) return z;
  return -1;
}
function stopName(z) { return z <= 1 ? 'Oberfläche' : ZONES[z].name; }
function openElevator() {
  const here = nearElevator();
  if (here < 0) return;
  elevOpen = true; mouse.down = false;
  for (const k in keys) keys[k] = false;
  const list = document.getElementById('elevList');
  list.innerHTML = STOPS.map(z => {
    const unlocked = z <= 1 || z <= (S.maxZone || 1);
    const depth = Math.round((stopFloor(z) - SURF) * 0.5);
    const color = z <= 1 ? '#6cc24a' : ZONES[z].rock;
    let right;
    if (z === here) right = '<span class="tag eq">Du bist hier</span>';
    else if (unlocked) right = `<button data-stop="${z}">${z < here ? '▲ Hochfahren' : '▼ Runterfahren'}</button>`;
    else right = `<span class="tag lock">🔒 Erreiche zuerst diese Zone</span>`;
    return `<div class="stop ${unlocked ? '' : 'locked'} ${z === here ? 'here' : ''}">
      <span class="swatch" style="background:${color}"></span>
      <div class="sinfo"><b>${stopName(z)}</b><small>${depth} m Tiefe</small></div>
      ${right}
    </div>`;
  }).join('');
  list.querySelectorAll('button[data-stop]').forEach(b => b.onclick = () => startRide(+b.dataset.stop));
  document.getElementById('elev').classList.remove('hidden');
}
function closeElevator() {
  if (!elevOpen) return;
  elevOpen = false; document.getElementById('elev').classList.add('hidden');
}
function startRide(z) {
  closeElevator();
  const from = nearElevator();
  const y0 = stopFloor(from < 0 ? elevStop : from) * CELL, y1 = stopFloor(z) * CELL;
  ride = { y0, y1, t: 0, dur: 1.6 + Math.abs(y1 - y0) / 2600, z };
  homeT = -1;
}
function updateRide(dt) {
  ride.t += dt;
  const u = Math.min(1, ride.t / ride.dur);
  const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
  const prev = cageY;
  cageY = ride.y0 + (ride.y1 - ride.y0) * e;
  wheelAngle += (cageY - prev) * 0.08;
  P.x = SHAFT_CX - P.w / 2; P.y = cageY - P.h - 1; P.vx = P.vy = 0; P.stepOff = 0;
  if (Math.random() < Math.abs(cageY - prev) * 0.02) spawnParticle(SHAFT_CX + (Math.random() < 0.5 ? -13 : 13), cageY - Math.random() * 24, [255, 220, 120], 0.4, 0.4);
  if (u >= 1) {
    elevStop = ride.z;
    P.x = (SHAFT_X0 - 3) * CELL - P.w; P.y = ride.y1 - P.h - 0.5;
    toast(`🛗 ${stopName(ride.z)} – ${Math.round((stopFloor(ride.z) - SURF) * 0.5)} m`);
    ride = null;
  }
}
function drawElevator(viewH) {
  if (!ride) cageY = stopFloor(elevStop) * CELL;
  const cx = SHAFT_CX, gy = SURF * CELL;
  // Förderturm an der Oberfläche
  if (gy - 110 < cam.y + viewH && gy > cam.y - 20) {
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 26, gy); ctx.lineTo(cx - 5, gy - 86); ctx.moveTo(cx + 26, gy); ctx.lineTo(cx + 5, gy - 86); ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = '#8a6440';
    for (let k = 1; k < 4; k++) {
      const yy = gy - k * 21, w = 26 - k * 5.2;
      ctx.beginPath(); ctx.moveTo(cx - w, yy); ctx.lineTo(cx + w, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - w, yy); ctx.lineTo(cx + w - 5, yy + 21); ctx.moveTo(cx + w, yy); ctx.lineTo(cx - w + 5, yy + 21); ctx.stroke();
    }
    ctx.fillStyle = '#5a3a20'; ctx.fillRect(cx - 9, gy - 90, 18, 4);
    // Seilrad
    const wy = gy - 96;
    ctx.strokeStyle = '#3a3d48'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(cx, wy, 10, 0, 7); ctx.stroke();
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) { const a = wheelAngle + k * Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 10, wy + Math.sin(a) * 10); ctx.lineTo(cx - Math.cos(a) * 10, wy - Math.sin(a) * 10); ctx.stroke(); }
    ctx.fillStyle = '#c4483c'; ctx.beginPath(); ctx.arc(cx, wy, 2.5, 0, 7); ctx.fill();
    // Schild
    ctx.fillStyle = '#e8c68a'; ctx.fillRect(cx - 50, gy - 30, 30, 10);
    ctx.fillStyle = '#5a3418'; ctx.font = 'bold 6.5px Trebuchet MS'; ctx.textAlign = 'center'; ctx.fillText('AUFZUG', cx - 35, gy - 22.5);
    ctx.fillStyle = '#7a5232'; ctx.fillRect(cx - 36, gy - 20, 2, 20);
  }
  // Seil
  ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx, gy - 86); ctx.lineTo(cx, cageY - 26); ctx.stroke();
  // Stationen (Schilder + Lampen)
  ctx.textAlign = 'center';
  for (let z = 2; z <= NZ; z++) {
    const fy = stopFloor(z) * CELL;
    if (fy < cam.y - 40 || fy > cam.y + viewH + 40) continue;
    const sx = (SHAFT_X0 - 8) * CELL;
    const unlocked = z <= (S.maxZone || 1);
    ctx.fillStyle = '#7a5232'; ctx.fillRect(sx - 1, fy - 22, 2, 22);
    ctx.fillStyle = unlocked ? '#e8c68a' : '#9a8a7a'; ctx.fillRect(sx - 26, fy - 32, 52, 11);
    ctx.fillStyle = '#5a3418'; ctx.font = 'bold 6px Trebuchet MS'; ctx.fillText((unlocked ? '' : '🔒 ') + ZONES[z].name, sx, fy - 24.5);
    const lx = (SHAFT_X0 - 3) * CELL;
    ctx.strokeStyle = '#333'; ctx.beginPath(); ctx.moveTo(lx, fy - 36); ctx.lineTo(lx, fy - 30); ctx.stroke();
    ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(lx, fy - 28, 2.2, 0, 7); ctx.fill();
  }
  // Korb (Rückseite)
  ctx.fillStyle = 'rgba(30,30,36,0.85)'; ctx.fillRect(cx - 13, cageY - 26, 26, 26);
  if (nearElevator() >= 0 && !menuOpen() && !ride) {
    const fy = stopFloor(nearElevator()) * CELL, bx = (SHAFT_X0 - 4) * CELL;
    const by = fy - 44 + Math.sin(time * 4) * 2;
    ctx.fillStyle = 'rgba(40,26,30,0.85)'; roundRect(bx - 24, by - 9, 48, 13, 4); ctx.fill();
    ctx.fillStyle = '#ffd77a'; ctx.font = 'bold 8px Trebuchet MS'; ctx.fillText('[E] Aufzug', bx, by);
  }
}
function drawCageFront() {
  const cx = SHAFT_CX;
  ctx.strokeStyle = '#c9a040'; ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 13, cageY - 26, 26, 26);
  ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(201,160,64,0.8)';
  for (let k = 1; k < 5; k++) { const x = cx - 13 + k * 5.2; ctx.beginPath(); ctx.moveTo(x, cageY - 26); ctx.lineTo(x, cageY); ctx.stroke(); }
  ctx.fillStyle = '#8a6a30'; ctx.fillRect(cx - 14, cageY - 28, 28, 3); ctx.fillRect(cx - 14, cageY - 1, 28, 3);
}

// ---------- Cheat-Modus (Taste L) ----------
const CHEAT = { god: false, fastDig: false, fly: false };
let cheatOpen = false;
function toggleCheat() {
  cheatOpen = !cheatOpen;
  document.getElementById('cheat').classList.toggle('hidden', !cheatOpen);
  if (cheatOpen) renderCheat();
}
function renderCheat() {
  const zones = STOPS.map(z => `<option value="${z}">${stopName(z)}</option>`).join('');
  document.getElementById('cheatBody').innerHTML = `
    <div class="cgroup"><b>Geld</b>
      <button data-c="money1">+1.000</button><button data-c="money2">+100.000</button><button data-c="money3">+10 Mio.</button>
    </div>
    <div class="cgroup"><b>Ausrüstung</b>
      <button data-c="maxall">Alles max</button><button data-c="minall">Alles Start</button>
      <button data-c="toolup">Werkzeug +1</button><button data-c="tooldown">Werkzeug −1</button>
    </div>
    <div class="cgroup"><b>Tasche</b>
      <button data-c="fill">Mit Erzen füllen</button><button data-c="empty">Leeren</button>
    </div>
    <div class="cgroup"><b>Schalter</b>
      <label><input type="checkbox" data-t="god" ${CHEAT.god ? 'checked' : ''}> Unverwundbar</label>
      <label><input type="checkbox" data-t="fastDig" ${CHEAT.fastDig ? 'checked' : ''}> Blitz-Graben</label>
      <label><input type="checkbox" data-t="fly" ${CHEAT.fly ? 'checked' : ''}> Fliegen (W/S, durch Wände)</label>
    </div>
    <div class="cgroup"><b>Teleport</b>
      <select id="cheatZone">${zones}</select><button data-c="tp">Hin!</button><button data-c="unlock">Alle Stationen frei</button>
    </div>
    <div class="cgroup"><b>Fallen testen</b>
      <button data-c="t1">Giftgas</button><button data-c="t2">Steinschlag</button><button data-c="t3">Sprengfalle</button>
      <button data-c="heal">Heilen</button>
    </div>
    <div class="cgroup"><b>Mine</b>
      <button data-c="reset10">Reset in 10 s</button><button data-c="resetnow">Jetzt neu formen</button>
    </div>`;
  document.querySelectorAll('#cheatBody button[data-c]').forEach(b => b.onclick = () => { cheatAction(b.dataset.c); b.blur(); });
  document.querySelectorAll('#cheatBody input[data-t]').forEach(c => c.onchange = () => { CHEAT[c.dataset.t] = c.checked; c.blur(); });
}
function cheatAction(c) {
  const pz = Math.max(1, curZone || 1);
  switch (c) {
    case 'money1': S.money += 1000; break;
    case 'money2': S.money += 100000; break;
    case 'money3': S.money += 10000000; break;
    case 'maxall': for (const k of UPGRADE_CATS) S[k.key] = k.list.length - 1; S.hp = maxHp(); S.potions = POTION.max; break;
    case 'minall': for (const k of UPGRADE_CATS) S[k.key] = 0; S.hp = maxHp(); break;
    case 'toolup': S.pick = Math.min(PICKS.length - 1, S.pick + 1); break;
    case 'tooldown': S.pick = Math.max(0, S.pick - 1); break;
    case 'fill': {
      const cap = BAGS[S.bag].cap; const ids = ORE_IDS.filter(id => ORES[id].zone === pz);
      while (invCount() < cap) { const id = ids[Math.random() < 0.6 ? 0 : 1]; S.inv[id] = (S.inv[id] || 0) + 1; }
      break;
    }
    case 'empty': S.inv = {}; break;
    case 'tp': {
      const z = +document.getElementById('cheatZone').value;
      ride = null; homeT = -1; elevStop = z;
      P.x = (SHAFT_X0 - 3) * CELL - P.w; P.y = stopFloor(z) * CELL - P.h - 0.5; P.vx = P.vy = 0;
      cam.y = P.y - canvas.height / scale / 2;
      break;
    }
    case 'unlock': S.maxZone = NZ; break;
    case 't1': case 't2': case 't3': {
      const dir = P.face || 1;
      triggerTrap(+c[1], P.x + P.w / 2 + dir * 25, P.y + 2, pz);
      break;
    }
    case 'heal': S.hp = maxHp(); break;
    case 'reset10': S.mapStart = Date.now() - MAP_RESET_MS + 10000; mapWarn = 1; break;
    case 'resetnow': resetMap(); break;
  }
  updateHUD(); if (shopOpen) renderShop(); save();
}

// ---------- Alles zurücksetzen ----------
function resetEverything() {
  if (!confirm('Wirklich ALLES zurücksetzen?\n\nGeld, Ausrüstung, Erze, Aufzug-Stationen und die Mine werden gelöscht. Das kann man nicht rückgängig machen.')) return;
  removeEventListener('beforeunload', save);
  localStorage.removeItem(SAVE_KEY);
  location.reload();
}
document.getElementById('resetAll').onclick = e => { e.currentTarget.blur(); resetEverything(); };
document.getElementById('closeCheat').onclick = toggleCheat;

// ---------- Hauptschleife ----------
let last = performance.now(), saveTimer = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  time += dt;
  if (ride) updateRide(dt);
  else if (!menuOpen()) {
    updatePlayer(dt);
    updateDig(dt);
    updateTraps(dt);
    updateHealth(dt);
  }
  updateMapTimer();
  updateHpHUD();
  updateHome(dt);
  updateParticles(dt);
  for (let i = texts.length - 1; i >= 0; i--) { texts[i].life -= dt; texts[i].y -= 14 * dt; if (texts[i].life <= 0) texts.splice(i, 1); }
  for (const c of clouds) c.x += c.v * dt;
  dig.blockedMsg -= dt;
  shake = Math.max(0, shake - dt * 10);
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) document.getElementById('toast').classList.remove('show'); }
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) document.getElementById('banner').classList.remove('show'); }

  // Kamera
  const viewW = canvas.width / scale, viewH = canvas.height / scale;
  const tx = P.x + P.w / 2 - viewW / 2, ty = P.y + P.h / 2 - viewH / 2;
  const k = ride ? 1 - Math.pow(1e-9, dt) : 1 - Math.pow(0.0025, dt);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  if (W * CELL > viewW) cam.x = Math.max(0, Math.min(W * CELL - viewW, cam.x));
  else cam.x = (W * CELL - viewW) / 2;
  cam.y = Math.max(-80, Math.min(H * CELL - viewH, cam.y));

  updateDepthHUD();
  render();
  saveTimer += dt;
  if (saveTimer > 8) { saveTimer = 0; save(); }
  requestAnimationFrame(frame);
}

// ---------- Start ----------
function start() {
  resize();
  const sv = load();
  const expired = !sv || !sv.S || !sv.S.mapStart || Date.now() - sv.S.mapStart >= MAP_RESET_MS;
  if (sv && sv.seed && !expired) seed = sv.seed; else seed = (Math.random() * 1e9) | 0;
  buildMap();
  if (sv) {
    Object.assign(S, sv.S);
    if (!S.maxZone) S.maxZone = zoneForDepthCells(SURF + S.maxDepth * 2);
    if (expired) { sv.dug = null; S.trapsDone = []; S.mapStart = Date.now(); sv.px = -1; }
    if (!Array.isArray(S.trapsDone)) S.trapsDone = [];
    if (sv.dug) {
      unb64(sv.dug, dug);
      for (let i = 0; i < W * H; i++) if ((dug[i >> 3] >> (i & 7)) & 1) {
        if (mat[i] === FOUND || mat[i] === BEDROCK) dug[i >> 3] &= ~(1 << (i & 7));
        else mat[i] = AIR;
      }
    }
    for (const i of S.trapsDone) if (trap[i]) clearTrapCluster(i % W, Math.floor(i / W), trap[i]);
    spikes = spikes.filter(s => solidCell(s.cx, s.cy + 1) && !solidCell(s.cx, s.cy));
    S.hp = Math.min(S.hp || maxHp(), maxHp());
    P.x = sv.px; P.y = sv.py;
    if (sv.px < 0 || collides(P.x, P.y, P.w, P.h)) spawnAtHut();
    if (expired && sv.S.mapStart) setTimeout(() => banner('Die Mine hat sich neu geformt!', 'Neue Gänge, neue Erze – deine Ausrüstung bleibt.'), 400);
  } else {
    S.mapStart = Date.now();
    spawnAtHut();
    setTimeout(() => banner('Willkommen, Minenarbeiter!', 'Grab dich in die Tiefe und verkauf deine Erze im Laden.'), 400);
  }
  cam.x = P.x - canvas.width / scale / 2; cam.y = P.y - canvas.height / scale / 2;
  updateHUD();
  document.getElementById('loading').classList.add('hidden');
  addEventListener('beforeunload', save);
  requestAnimationFrame(frame);
}
setTimeout(start, 30);
