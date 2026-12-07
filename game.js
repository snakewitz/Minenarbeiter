'use strict';
/* =========================================================
   Minenarbeiter – ein gemütliches Grabe-Spiel
   ========================================================= */

// ---------- Konstanten ----------
const CELL = 6;          // Pixel pro Zelle (Welt-Pixel)
const W = 240;           // Weltbreite in Zellen
const H = 2400;          // Welttiefe in Zellen
const SURF = 45;         // Oberflächen-Grundhöhe (Zellen)
const CH = 32;           // Chunkgröße in Zellen
const CHPX = CH * CELL;  // Chunkgröße in Pixeln
const CW = Math.ceil(W / CH), CHN = Math.ceil(H / CH);
const HUT_X = Math.floor(W / 2); // Zelle der Hütte
const SAVE_KEY = 'minenarbeiter_save_v1';

// ---------- Materialien ----------
const AIR = 0, BEDROCK = 7;
// Zonen (1..6)
const ZONES = [
  null,
  { name: 'Erdreich',       start: 0,    rock: '#9a6a43', back: '#4d3226', tier: 1 },
  { name: 'Steinschicht',   start: 240,  rock: '#8f96a8', back: '#3f4458', tier: 2 },
  { name: 'Rosengranit',    start: 560,  rock: '#c48f8f', back: '#5b3a48', tier: 3 },
  { name: 'Basaltgrotten',  start: 940,  rock: '#56739a', back: '#232c45', tier: 4 },
  { name: 'Kristallhöhlen', start: 1380, rock: '#8b6cc4', back: '#33245c', tier: 5 },
  { name: 'Magmatiefen',    start: 1860, rock: '#8f3c35', back: '#3c1512', tier: 6 },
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
};
const ORE_IDS = Object.keys(ORES).map(Number);

function tierOf(m) {
  if (m === AIR) return 0;
  if (m === BEDROCK) return 99;
  if (m >= 10) return ORES[m].zone;
  return ZONES[m].tier;
}

// ---------- Ausrüstung ----------
const PICKS = [
  { name: 'Rostige Spitzhacke',  tier: 1, speed: 1.0, radius: 2.25, price: 0 },
  { name: 'Eisen-Spitzhacke',    tier: 2, speed: 1.3, radius: 2.35, price: 150 },
  { name: 'Stahl-Spitzhacke',    tier: 3, speed: 1.65, radius: 2.45, price: 900 },
  { name: 'Titan-Spitzhacke',    tier: 4, speed: 2.1, radius: 2.55, price: 4000 },
  { name: 'Kristall-Spitzhacke', tier: 5, speed: 2.6, radius: 2.65, price: 15000 },
  { name: 'Magma-Spitzhacke',    tier: 6, speed: 3.2, radius: 2.8, price: 50000 },
  { name: 'Sternen-Spitzhacke',  tier: 6, speed: 4.5, radius: 3.1, price: 160000 },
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
const UPGRADE_CATS = [
  { key: 'pick', title: 'Spitzhacke', list: PICKS, desc: p => `Stufe ${p.tier} · Tempo ×${p.speed}` },
  { key: 'bag',  title: 'Tasche',     list: BAGS,  desc: b => `${b.cap} Erze Platz` },
  { key: 'lamp', title: 'Lampe',      list: LAMPS, desc: l => `Leuchtweite ${l.radius}` },
  { key: 'boots', title: 'Stiefel',   list: BOOTS, desc: b => `Lauf- & Klettertempo ×${b.speed}` },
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
for (let i = 1; i <= 6; i++) { ZROCK[i] = hex(ZONES[i].rock); ZBACK[i] = hex(ZONES[i].back); }
ZROCK[BEDROCK] = hex('#2a2430'); ZBACK[BEDROCK] = hex('#141018');
const ORECOL = {}; for (const id of ORE_IDS) ORECOL[id] = hex(ORES[id].color);
const GRASS = hex('#6cc24a'), GRASS2 = hex('#4e9e38');

// ---------- Welt ----------
let seed = 12345;
const mat = new Uint8Array(W * H);
const base = new Uint8Array(W * H); // Grundgestein/Zone einer Zelle
const dug = new Uint8Array(Math.ceil(W * H / 8)); // vom Spieler gegrabene Zellen
const surfY = new Float32Array(W); // Oberfläche in Zellen (fließend)
const surfC = new Int32Array(W);   // erste feste Zelle
const bnd = []; // Zonengrenzen pro Spalte

function generateWorld() {
  const rnd = mulberry32(seed);
  for (let x = 0; x < W; x++) {
    let h = SURF + (fbm(x * 0.025, 0.5, seed) - 0.5) * 18;
    const d = Math.abs(x - HUT_X);
    if (d < 22) { const t = Math.max(0, (d - 12) / 10); h = SURF + (h - SURF) * t; }
    surfY[x] = h;
    surfC[x] = Math.ceil(h);
  }
  for (let z = 1; z <= 6; z++) {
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
      while (z < 6 && y >= bnd[z + 1][x]) z++;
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
  for (let z = 1; z <= 6; z++) {
    const top = SURF + ZONES[z].start, bottom = z < 6 ? SURF + ZONES[z + 1].start : H - 6;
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
        if (bz !== 1 && bz !== BEDROCK) sh += Math.sin(py * 0.11 + t1 * 6 + px * 0.01) * 0.05;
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
const S = { money: 0, inv: {}, pick: 0, bag: 0, lamp: 0, boots: 0, maxDepth: 0 };
const P = { x: 0, y: 0, w: 9, h: 18, vx: 0, vy: 0, onGround: false, face: 1, walk: 0, swing: 0 };
const cam = { x: 0, y: 0 };
let scale = 2;
let invCount = () => Object.values(S.inv).reduce((a, b) => a + b, 0);

function spawnAtHut() {
  P.x = (HUT_X + 6) * CELL; P.y = (SURF - 4) * CELL - P.h; P.vx = P.vy = 0;
}

// ---------- Eingabe ----------
const keys = {};
const mouse = { x: 0, y: 0, down: false };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'escape') { closeShop(); return; }
  if (shopOpen) return;
  keys[k] = true;
  if (k === ' ') e.preventDefault();
  if (k === 'e') tryOpenShop();
  if (k === 'h') startHome();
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

  // horizontale Bewegung mit Stufen-Steigen
  let dx = P.vx * dt;
  const steps = Math.ceil(Math.abs(dx) / 1.5) || 1;
  for (let s = 0; s < steps; s++) {
    const sx = dx / steps;
    if (!collides(P.x + sx, P.y, P.w, P.h)) { P.x += sx; continue; }
    let stepped = false;
    for (let up2 = 1; up2 <= CELL + 1; up2++) {
      if (!collides(P.x + sx, P.y - up2, P.w, P.h)) { P.x += sx; P.y -= up2; stepped = true; break; }
    }
    if (!stepped) { P.vx = 0; break; }
  }
  // vertikal
  let dy = P.vy * dt;
  const vs = Math.ceil(Math.abs(dy) / 1.5) || 1;
  P.onGround = false;
  for (let s = 0; s < vs; s++) {
    const sy = dy / vs;
    if (!collides(P.x, P.y + sy, P.w, P.h)) P.y += sy;
    else { if (sy > 0) P.onGround = true; P.vy = 0; break; }
  }
  if (!P.onGround && P.vy >= 0 && collides(P.x, P.y + 0.6, P.w, P.h)) P.onGround = true;
  P.x = Math.max(0, Math.min(W * CELL - P.w, P.x));
  if (P.onGround && Math.abs(P.vx) > 5) P.walk += dt * Math.abs(P.vx) * 0.15;
}

// ---------- Graben ----------
const dig = { key: -1, progress: 0, need: 1, hx: 0, hy: 0, active: false, blockedMsg: 0, dust: 0 };

function updateDig(dt) {
  dig.active = false;
  if (!mouse.down || shopOpen) { dig.key = -1; dig.progress = 0; return; }
  const cxp = P.x + P.w / 2, cyp = P.y + P.h * 0.4;
  const mx = cam.x + mouse.x / scale, my = cam.y + mouse.y / scale;
  let dx = mx - cxp, dy = my - cyp; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
  if (Math.abs(dx) > 0.2) P.face = Math.sign(dx);
  const reach = 30;
  let hit = null;
  for (let t = 2; t <= reach; t += 1) {
    const x = cxp + dx * t, y = cyp + dy * t;
    const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
    if (solidCell(cx, cy)) { hit = { x, y, cx, cy }; break; }
  }
  if (!hit) { dig.key = -1; dig.progress = 0; return; }
  dig.active = true; dig.hx = hit.x; dig.hy = hit.y; dig.dx = dx; dig.dy = dy;
  const m = getMat(hit.cx, hit.cy);
  const tier = tierOf(m);
  const pick = PICKS[S.pick];
  if (tier > pick.tier) {
    P.swing += dt * 6;
    if (dig.blockedMsg <= 0) {
      if (m === BEDROCK) toast('Das Grundgestein ist unzerstörbar.');
      else {
        const need = PICKS.find(p => p.tier >= tier);
        toast(`Zu hart! Du brauchst eine ${need.name}.`);
      }
      dig.blockedMsg = 2.5;
      for (let i = 0; i < 3; i++) spawnParticle(hit.x, hit.y, [255, 240, 200], 0.4, 1);
    }
    dig.progress = 0; return;
  }
  const key = hit.cy * W + hit.cx;
  if (key !== dig.key) { dig.key = key; dig.progress = 0; }
  dig.need = (0.22 + 0.13 * tier) / (pick.speed * (1 + 0.4 * (pick.tier - tier)));
  dig.progress += dt;
  P.swing += dt * (10 + pick.speed * 3);
  dig.dust -= dt;
  if (dig.dust <= 0) {
    dig.dust = 0.06;
    const col = m >= 10 ? ORECOL[m] : ZROCK[baseAt(hit.cx, hit.cy)];
    spawnParticle(hit.x, hit.y, col, 0.6, 0.8);
  }
  if (dig.progress >= dig.need) {
    digAt(hit.x + dx * CELL * 0.9, hit.y + dy * CELL * 0.9, pick);
    dig.progress = 0; dig.key = -1;
    shake = Math.min(3, shake + 1.2);
  }
}

function digAt(wx, wy, pick) {
  const r = pick.radius * CELL;
  const x0 = Math.floor((wx - r * 1.2) / CELL), x1 = Math.floor((wx + r * 1.2) / CELL);
  const y0 = Math.floor((wy - r * 1.2) / CELL), y1 = Math.floor((wy + r * 1.2) / CELL);
  const cap = BAGS[S.bag].cap;
  const gained = {};
  let full = false;
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    if (cx < 0 || cx >= W || cy < 0 || cy >= H) continue;
    const i = cy * W + cx; const m = mat[i];
    if (m === AIR) continue;
    const ddx = (cx + 0.5) * CELL - wx, ddy = (cy + 0.5) * CELL - wy;
    const jitter = 0.78 + hash2(cx, cy, seed + 3) * 0.42;
    if (ddx * ddx + ddy * ddy > (r * jitter) ** 2) continue;
    if (tierOf(m) > pick.tier) continue;
    // Spieler nicht einsperren: kein Problem, wir graben nur weg
    if (m >= 10) {
      if (invCount() >= cap) { full = true; continue; }
      S.inv[m] = (S.inv[m] || 0) + 1;
      gained[m] = (gained[m] || 0) + 1;
    }
    const col = m >= 10 ? ORECOL[m] : ZROCK[base[i]];
    mat[i] = AIR; setDug(i);
    if (Math.random() < 0.55) spawnParticle((cx + 0.5) * CELL, (cy + 0.5) * CELL, col, 1, 1.3);
  }
  markDirty(x0, y0, x1, y1);
  for (const id in gained) floatText(wx, wy - 6, `+${gained[id]} ${ORES[id].name}`, ORES[id].color);
  if (full) toast('Tasche voll! Ab zum Laden (H = Heimkehr).');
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
  if (homeT >= 0) return;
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
  const list = document.getElementById('invlist');
  list.innerHTML = ORE_IDS.filter(id => S.inv[id]).map(id =>
    `<span class="ore"><span class="dot" style="background:${ORES[id].color}"></span>${S.inv[id]}</span>`).join('');
}

let curZone = 0;
function updateDepthHUD() {
  const cy = Math.floor((P.y + P.h) / CELL);
  const depth = Math.max(0, (cy - SURF) * 0.5);
  document.getElementById('depth').textContent = fmt(depth) + ' m';
  let z = 0;
  if (cy > surfC[Math.floor((P.x + P.w / 2) / CELL)] + 1) z = baseAt(Math.floor((P.x + P.w / 2) / CELL), cy);
  if (z === BEDROCK) z = 6;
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
function renderShop() {
  document.getElementById('shopMoney').textContent = fmt(S.money);
  const sl = document.getElementById('sellList');
  const ids = ORE_IDS.filter(id => S.inv[id]);
  sl.innerHTML = ids.length ? ids.map(id => `
    <div class="sellrow">
      <span class="dot" style="background:${ORES[id].color}"></span>
      <span class="name">${ORES[id].name} ×${S.inv[id]}</span>
      <span class="val">je ${fmt(ORES[id].value)} → <b>${fmt(ORES[id].value * S.inv[id])}</b></span>
    </div>`).join('') : '<div class="empty">Deine Tasche ist leer. Ab in die Mine!</div>';
  const total = ids.reduce((s, id) => s + ORES[id].value * S.inv[id], 0);
  const sa = document.getElementById('sellAll');
  sa.textContent = total ? `Alles verkaufen (+${fmt(total)})` : 'Alles verkaufen';
  sa.disabled = !total;
  const up = document.getElementById('upgrades');
  up.innerHTML = UPGRADE_CATS.map(c => {
    const cur = c.list[S[c.key]], next = c.list[S[c.key] + 1];
    return `<div class="upg">
      <div class="top"><span class="cat">${c.title}</span><span class="cur">Aktuell: ${cur.name}</span></div>
      ${next ? `<div class="next"><div><b>${next.name}</b><div class="desc">${c.desc(next)}</div></div>
        <button data-cat="${c.key}" ${S.money < next.price ? 'disabled' : ''}><span class="coin"></span> ${fmt(next.price)}</button></div>`
        : '<div class="max">✔ Beste Stufe erreicht!</div>'}
    </div>`;
  }).join('');
  up.querySelectorAll('button').forEach(b => b.onclick = () => buy(b.dataset.cat));
}
function buy(cat) {
  const c = UPGRADE_CATS.find(c => c.key === cat);
  const next = c.list[S[cat] + 1];
  if (!next || S.money < next.price) return;
  S.money -= next.price; S[cat]++;
  toast(`Gekauft: ${next.name}!`);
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
document.getElementById('resetGame').onclick = () => {
  if (!confirm('Wirklich ein neues Spiel starten? Dein Fortschritt geht verloren.')) return;
  localStorage.removeItem(SAVE_KEY); location.reload();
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
    if (Math.abs(x - HUT_X) < 16) continue;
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
  if (nearHut() && !shopOpen) {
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
  const x = P.x + P.w / 2, y = P.y + P.h;
  const f = P.face;
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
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
  ctx.fillStyle = '#f5c242'; ctx.fillRect(-4, -20, 8, 3); ctx.fillRect(-3, -21, 6, 1);
  ctx.fillStyle = '#fff6c0'; ctx.fillRect(f > 0 ? 3 : -5, -20, 2, 2);
  // Spitzhacke
  let ang;
  if (dig.active || (mouse.down && !shopOpen)) {
    const aim = Math.atan2(dig.dy || 0, dig.dx || f);
    ang = aim + Math.sin(P.swing) * 0.9 - 0.3 * f;
  } else ang = f > 0 ? -0.9 : Math.PI + 0.9;
  ctx.translate(0, -11);
  ctx.rotate(ang);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(0, -0.8, 11, 1.6);
  const pc = ['#8a7d74', '#b9b9c4', '#d4dbe6', '#e0e6ea', '#c99bff', '#ff7a45', '#fff27a'][S.pick];
  ctx.fillStyle = pc;
  ctx.beginPath(); ctx.moveTo(10, -5); ctx.quadraticCurveTo(13, 0, 10, 5); ctx.lineTo(11.5, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(9.5, -2, 3, 4);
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
  drawTrees();
  drawPlayer();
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
}
function dirtyNear(cx, cy) {
  const pcx = (P.x / CHPX) | 0, pcy = (P.y / CHPX) | 0;
  return Math.abs(cx - pcx) <= 1 && Math.abs(cy - pcy) <= 1;
}
function pruneCache() {
  const arr = [...chunkCache.entries()].sort((a, b) => (a[1].used || 0) - (b[1].used || 0));
  for (let i = 0; i < arr.length - 160; i++) chunkCache.delete(arr[i][0]);
}

// ---------- Hauptschleife ----------
let last = performance.now(), saveTimer = 0;
function frame(now) {
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  time += dt;
  if (!shopOpen) {
    updatePlayer(dt);
    updateDig(dt);
  }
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
  const k = 1 - Math.pow(0.0025, dt);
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
  if (sv && sv.seed) seed = sv.seed; else seed = (Math.random() * 1e9) | 0;
  generateWorld();
  if (sv) {
    Object.assign(S, sv.S);
    if (sv.dug) {
      unb64(sv.dug, dug);
      for (let i = 0; i < W * H; i++) if ((dug[i >> 3] >> (i & 7)) & 1) mat[i] = AIR;
    }
    P.x = sv.px; P.y = sv.py;
    if (collides(P.x, P.y, P.w, P.h)) spawnAtHut();
  } else {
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
