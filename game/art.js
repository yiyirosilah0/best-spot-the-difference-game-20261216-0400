'use strict';
/* Kitewind Terraces — procedural scene art.
   Every scene is drawn twice: variant 0 (original) and variant 1 (changed).
   alt(id) is true only on the changed panel, so each listed difference is
   produced by exactly one conditional branch in the drawing code. */

const PW = 590, PH = 500; // panel size in scene-local coordinates

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- tiny drawing helpers (c = ctx) ---------- */
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); }
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fillStyle = fill; c.fill();
}
function line(c, x1, y1, x2, y2, stroke, w = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function curve(c, pts, stroke, w = 2) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i + 2 < pts.length; i += 2)
    c.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round'; c.stroke();
}
function grad(c, x, y, w, h, stops) {
  const g = c.createLinearGradient(x, y, x, y + h);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g; c.fillRect(x, y, w, h);
}
function text(c, s, x, y, size, fill, align = 'center', weight = 700) {
  c.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = fill;
  c.fillText(s, x, y);
}
function star(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r, a = rot + i * Math.PI / 5;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 34 * s, 15 * s, fill); ell(c, x - 24 * s, y + 5 * s, 24 * s, 11 * s, fill);
  ell(c, x + 26 * s, y + 5 * s, 26 * s, 12 * s, fill); ell(c, x + 2 * s, y - 9 * s, 24 * s, 14 * s, fill);
}
function bird(c, x, y, s, col) {
  curve(c, [[x - 11 * s, y], [x - 5 * s, y - 7 * s], [x, y], [x + 5 * s, y - 7 * s], [x + 11 * s, y]], col, 2.4 * s);
}
function flower(c, x, y, petal, s = 1) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    circ(c, x + Math.cos(a) * 4 * s, y + Math.sin(a) * 4 * s, 3.4 * s, petal);
  }
  circ(c, x, y, 2.6 * s, '#ffd94d');
}
function grassTufts(c, seed, y0, y1, n, cols) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = 8 + r() * (PW - 16), y = y0 + r() * (y1 - y0), h = 7 + r() * 9;
    const col = cols[(r() * cols.length) | 0];
    line(c, x, y, x - 3, y - h, col, 2); line(c, x + 3, y, x + 4, y - h - 2, col, 2);
    line(c, x + 6, y, x + 9, y - h + 1, col, 2);
  }
}
function kite(c, x, y, s, colA, colB, tailCol) {
  // diamond kite with cross spars and a bow tail
  poly(c, [[x, y - 34 * s], [x + 26 * s, y], [x, y + 40 * s], [x - 26 * s, y]], colA);
  poly(c, [[x, y - 34 * s], [x + 26 * s, y], [x, y]], colB);
  poly(c, [[x, y + 40 * s], [x - 26 * s, y], [x, y]], colB);
  line(c, x, y - 34 * s, x, y + 40 * s, 'rgba(60,40,20,.55)', 2);
  line(c, x - 26 * s, y, x + 26 * s, y, 'rgba(60,40,20,.55)', 2);
  circ(c, x, y, 4 * s, '#fff7e0');
  let px = x, py = y + 40 * s;
  for (let i = 0; i < 5; i++) {
    const nx = px + Math.sin(i * 1.7 + x) * 13 * s, ny = py + 15 * s;
    curve(c, [[px, py], [(px + nx) / 2, (py + ny) / 2], [nx, ny]], 'rgba(60,40,20,.6)', 1.6);
    poly(c, [[nx - 8 * s, ny - 4 * s], [nx, ny], [nx - 8 * s, ny + 5 * s]], tailCol);
    poly(c, [[nx + 8 * s, ny - 4 * s], [nx, ny], [nx + 8 * s, ny + 5 * s]], tailCol);
    px = nx; py = ny;
  }
}
function lantern(c, x, y, s, col, glow = true) {
  if (glow) { const g = c.createRadialGradient(x, y, 2, x, y, 30 * s);
    g.addColorStop(0, 'rgba(255,214,120,.55)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 30 * s, 0, 7); c.fill(); }
  ell(c, x, y, 13 * s, 16 * s, col);
  c.strokeStyle = 'rgba(90,40,10,.45)'; c.lineWidth = 1.4;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(k) * 13 * s + 0.1, 16 * s, 0, 0, 7); c.stroke();
  }
  rect(c, x - 6 * s, y - 19 * s, 12 * s, 4 * s, '#7a4a21');
  rect(c, x - 6 * s, y + 15 * s, 12 * s, 4 * s, '#7a4a21');
  line(c, x, y + 19 * s, x, y + 27 * s, '#c93b3b', 2.4);
}
function tree(c, x, y, s, leaf, trunk = '#6d4525') {
  poly(c, [[x - 6 * s, y], [x + 6 * s, y], [x + 3 * s, y - 42 * s], [x - 3 * s, y - 42 * s]], trunk);
  circ(c, x, y - 66 * s, 30 * s, leaf); circ(c, x - 24 * s, y - 48 * s, 21 * s, leaf);
  circ(c, x + 24 * s, y - 48 * s, 21 * s, leaf); circ(c, x - 8 * s, y - 82 * s, 19 * s, leaf);
}
function pennantString(c, x1, y1, x2, y2, sag, cols, skip = -1, recolor = -1, recolorTo = '#fff') {
  const n = 9;
  curve(c, [[x1, y1], [(x1 + x2) / 2, Math.max(y1, y2) + sag], [x2, y2]], 'rgba(70,50,30,.7)', 1.8);
  for (let i = 0; i < n; i++) {
    if (i === skip) continue;
    const t = (i + 0.5) / n;
    const x = x1 + (x2 - x1) * t;
    const y = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * (Math.max(y1, y2) + sag) + t * t * y2;
    poly(c, [[x - 9, y], [x + 9, y], [x, y + 20]], i === recolor ? recolorTo : cols[i % cols.length]);
  }
}

/* ================= Scene 1 — Kite Festival over the Terraces ================= */
function drawTerraces(c, alt) {
  grad(c, 0, 0, PW, PH, [[0, '#7ec8f7'], [0.45, '#bfe9fb'], [0.62, '#e8f9e2'], [1, '#cdeeb0']]);
  // sun with rays (diff: sun turns rose)
  const sunCol = alt('sun') ? '#ff7d9c' : '#ffb703';
  c.save(); c.translate(88, 76);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    line(c, Math.cos(a) * 40, Math.sin(a) * 40, Math.cos(a) * 54, Math.sin(a) * 54, sunCol, 5);
  }
  c.restore();
  circ(c, 88, 76, 36, sunCol); circ(c, 88, 76, 29, alt('sun') ? '#ffb3c6' : '#ffd60a');
  circ(c, 76, 70, 3.4, '#7a4a00'); circ(c, 100, 70, 3.4, '#7a4a00');
  curve(c, [[76, 84], [88, 93], [100, 84]], '#7a4a00', 3);
  cloud(c, 252, 52, 0.95, 'rgba(255,255,255,.95)');
  cloud(c, 520, 130, 0.8, 'rgba(255,255,255,.9)');
  cloud(c, 150, 150, 0.62, 'rgba(255,255,255,.85)');
  // distant volcano + hills
  poly(c, [[330, 262], [452, 128], [574, 262]], '#8fb8d8');
  poly(c, [[424, 162], [452, 128], [480, 162], [464, 154], [452, 166], [440, 154]], '#ffffff');
  poly(c, [[0, 268], [120, 196], [268, 268]], '#7fbf7a');
  poly(c, [[180, 270], [330, 205], [470, 270]], '#93cc84');
  // birds (diff: one bird fewer)
  const birds = [[318, 66], [352, 52], [386, 68], [340, 88]];
  birds.forEach(([x, y], i) => { if (!(alt('bird') && i === 2)) bird(c, x, y, 1, '#33566e'); });
  // kites
  kite(c, 205, 118, 1.25, alt('bigkite') ? '#12b5a5' : '#e63946', '#ffd166', '#457b9d'); // diff: colour
  if (!alt('smallkite')) kite(c, 478, 74, 0.72, '#8338ec', '#ffbe0b', '#e63946');          // diff: missing
  kite(c, 392, 168, 0.95, '#fb8500', '#fff3d6', '#2a9d8f');
  text(c, alt('kitenum') ? '3' : '7', 392, 160, 26, '#7a3b00');                            // diff: number
  kite(c, 96, 232, 0.6, '#3a86ff', '#ffffff', '#ffbe0b');
  kite(c, 528, 222, 0.55, '#06d6a0', '#073b4c', '#ef476f');
  // strings down to the terrace
  curve(c, [[205, 168], [238, 262], [262, 352]], 'rgba(70,50,30,.5)', 1.4);
  curve(c, [[392, 206], [372, 286], [356, 366]], 'rgba(70,50,30,.5)', 1.4);
  // rice terraces: stepped bands with water sheen
  const bands = [
    [262, '#a7dd8e'], [300, '#8fd07c'], [340, '#79c46d'], [382, '#63b45c'], [426, '#4da34f'], [466, '#3d9247'],
  ];
  bands.forEach(([y, col], bi) => {
    c.beginPath(); c.moveTo(0, y + 16);
    for (let x = 0; x <= PW; x += 30) c.lineTo(x, y + Math.sin(x / 95 + bi * 1.9) * 9);
    c.lineTo(PW, PH); c.lineTo(0, PH); c.closePath(); c.fillStyle = col; c.fill();
    c.beginPath();
    for (let x = 0; x <= PW; x += 30) { const yy = y + Math.sin(x / 95 + bi * 1.9) * 9; x ? c.lineTo(x, yy) : c.moveTo(x, yy); }
    c.strokeStyle = 'rgba(255,255,230,.75)'; c.lineWidth = 3; c.stroke();
    // seedling rows
    const r = rng(100 + bi);
    for (let i = 0; i < 46; i++) {
      const x = 6 + r() * (PW - 12), yy = y + 12 + r() * 26;
      line(c, x, yy, x - 2, yy - 7, 'rgba(24,90,40,.55)', 1.8);
      line(c, x + 3, yy, x + 5, yy - 8, 'rgba(24,90,40,.55)', 1.8);
    }
  });
  // flooded mirror strip the ducks paddle on
  ell(c, 300, 438, 118, 17, '#aee3f5');
  ell(c, 300, 434, 104, 12, '#d3f2fd');
  // ducks on the pond (diff: one duck missing)
  const duck = (x, y, s) => {
    ell(c, x, y, 15 * s, 9 * s, '#ffffff'); circ(c, x + 13 * s, y - 8 * s, 7 * s, '#ffffff');
    poly(c, [[x + 18 * s, y - 9 * s], [x + 27 * s, y - 6 * s], [x + 18 * s, y - 3 * s]], '#fb8500');
    circ(c, x + 15 * s, y - 10 * s, 1.8 * s, '#223');
    ell(c, x - 3 * s, y - 2 * s, 8 * s, 5 * s, '#e3edf5');
  };
  duck(252, 436, 1); if (!alt('duck')) duck(338, 442, 0.85); duck(296, 448, 0.7);
  // hut (diff: roof colour)
  rect(c, 84, 322, 74, 48, '#f4e3c1'); rect(c, 84, 322, 74, 8, '#e0c491');
  poly(c, [[70, 324], [121, 288], [172, 324]], alt('hutroof') ? '#4361ee' : '#b5651d');
  poly(c, [[70, 324], [121, 288], [172, 324], [160, 324], [121, 298], [82, 324]], 'rgba(0,0,0,.14)');
  rect(c, 108, 338, 24, 32, '#7a4a21'); circ(c, 127, 355, 2.6, '#ffd166');
  rect(c, 90, 334, 14, 14, '#ffe9a8'); rect(c, 140, 334, 14, 14, '#ffe9a8');
  line(c, 97, 334, 97, 348, '#b08954', 2); line(c, 147, 334, 147, 348, '#b08954', 2);
  // fruit tree (diff: fruit missing)
  tree(c, 48, 438, 1.05, '#2e8b47');
  if (!alt('fruit')) {
    const r = rng(7);
    for (let i = 0; i < 13; i++) circ(c, 48 + (r() - 0.5) * 78, 372 + (r() - 0.5) * 62, 5, '#ff5964');
  }
  tree(c, 548, 420, 0.9, '#35965a');
  // scarecrow (diff: hat colour)
  line(c, 448, 356, 448, 424, '#7a4a21', 5); line(c, 416, 378, 480, 378, '#7a4a21', 5);
  poly(c, [[428, 368], [468, 368], [474, 412], [422, 412]], '#e76f51');
  circ(c, 448, 352, 15, '#f2d5a0');
  ell(c, 448, 340, 26, 7, alt('hat') ? '#8338ec' : '#e9c46a');
  rect(c, 434, 322, 28, 16, alt('hat') ? '#8338ec' : '#e9c46a');
  circ(c, 443, 350, 2.2, '#333'); circ(c, 453, 350, 2.2, '#333');
  // pennant strings between poles (diff: one pennant recoloured)
  line(c, 196, 300, 196, 372, '#6d4525', 4); line(c, 540, 292, 540, 368, '#6d4525', 4);
  pennantString(c, 196, 302, 540, 294, 34, ['#e63946', '#ffd166', '#2a9d8f', '#3a86ff'],
    -1, alt('pennant') ? 4 : -1, '#ffffff');
  // people silhouettes flying kites
  const person = (x, y, shirt) => {
    circ(c, x, y - 34, 8, '#8d5a3b'); poly(c, [[x - 9, y], [x + 9, y], [x + 6, y - 26], [x - 6, y - 26]], shirt);
    line(c, x + 5, y - 22, x + 18, y - 34, '#8d5a3b', 4);
    line(c, x - 4, y, x - 7, y + 16, '#33415c', 5); line(c, x + 4, y, x + 8, y + 16, '#33415c', 5);
  };
  person(262, 356, '#e63946'); person(356, 372, '#3a86ff'); person(150, 404, '#fb8500');
  grassTufts(c, 42, 452, 496, 26, ['#2e7d3f', '#57a64b']);
  const rf = rng(99);
  for (let i = 0; i < 16; i++) flower(c, 14 + rf() * (PW - 28), 452 + rf() * 42,
    ['#ff8fab', '#ffffff', '#ffd166'][i % 3], 0.9);
}

/* ================= Scene 2 — Floating Market at Dawn ================= */
function boat(c, x, y, s, hull, canopy, altStripes) {
  // hull
  poly(c, [[x - 78 * s, y], [x + 78 * s, y], [x + 56 * s, y + 26 * s], [x - 56 * s, y + 26 * s]], hull);
  poly(c, [[x - 78 * s, y], [x + 78 * s, y], [x + 70 * s, y + 9 * s], [x - 70 * s, y + 9 * s]], 'rgba(255,255,255,.22)');
  rect(c, x - 60 * s, y - 6 * s, 120 * s, 8 * s, '#8a5a33');
  // canopy on poles
  line(c, x - 52 * s, y - 4 * s, x - 52 * s, y - 52 * s, '#6d4525', 4 * s);
  line(c, x + 52 * s, y - 4 * s, x + 52 * s, y - 52 * s, '#6d4525', 4 * s);
  c.beginPath(); c.moveTo(x - 66 * s, y - 48 * s);
  c.quadraticCurveTo(x, y - 86 * s, x + 66 * s, y - 48 * s);
  c.lineTo(x + 58 * s, y - 40 * s); c.quadraticCurveTo(x, y - 72 * s, x - 58 * s, y - 40 * s);
  c.closePath(); c.fillStyle = canopy; c.fill();
  if (altStripes) { // canopy stripes appear / vanish
    c.save(); c.clip();
    for (let i = -3; i <= 3; i++) rect(c, x + i * 19 * s - 5 * s, y - 88 * s, 10 * s, 52 * s, 'rgba(255,255,255,.85)');
    c.restore();
  }
}
function crate(c, x, y, s, fruit) {
  rect(c, x - 20 * s, y - 14 * s, 40 * s, 18 * s, '#b08954');
  line(c, x - 20 * s, y - 6 * s, x + 20 * s, y - 6 * s, '#8a6535', 2);
  for (let i = 0; i < 6; i++) circ(c, x - 14 * s + (i % 3) * 14 * s, y - 16 * s - ((i / 3) | 0) * 9 * s, 7 * s, fruit);
}
function drawMarket(c, alt) {
  grad(c, 0, 0, PW, PH, [[0, '#ffd9a0'], [0.34, '#ffe9c9'], [0.52, '#cdeac0'], [0.56, '#7fc8bc'], [1, '#3d8f8a']]);
  circ(c, 500, 66, 30, '#ff9e4f'); circ(c, 500, 66, 23, '#ffc46b');
  cloud(c, 130, 56, 0.85, 'rgba(255,244,224,.95)'); cloud(c, 330, 40, 0.65, 'rgba(255,244,224,.9)');
  // riverside houses
  const house = (x, y, w, h, wall, roof) => {
    rect(c, x, y, w, h, wall);
    poly(c, [[x - 6, y], [x + w / 2, y - 26], [x + w + 6, y]], roof);
    rect(c, x + 8, y + 12, 14, 16, '#7fb6c9'); rect(c, x + w - 22, y + 12, 14, 16, '#7fb6c9');
    line(c, x + 15, y + 12, x + 15, y + 28, '#5a8a9c', 2); line(c, x + w - 15, y + 12, x + w - 15, y + 28, '#5a8a9c', 2);
    rect(c, x + w / 2 - 8, y + h - 30, 16, 30, '#7a4a21');
  };
  house(18, 150, 92, 84, '#f6d7b0', '#c1443c');
  house(126, 138, 104, 96, '#f9e7c8', '#2a7f76');
  house(372, 142, 98, 92, '#f3d9c8', '#7d4f9e');
  house(486, 152, 90, 82, '#f6e3b4', '#c1443c');
  // arched bridge centre-back
  c.beginPath(); c.moveTo(232, 238); c.quadraticCurveTo(295, 168, 358, 238);
  c.lineTo(358, 252); c.quadraticCurveTo(295, 190, 232, 252); c.closePath();
  c.fillStyle = '#a9714b'; c.fill();
  for (let i = 0; i <= 6; i++) { const t = i / 6, x = 238 + t * 114, y = 232 - Math.sin(t * Math.PI) * 44;
    line(c, x, y, x, y - 16, '#7a4a21', 3); }
  curve(c, [[238, 216], [295, 172], [352, 216]], '#7a4a21', 3.4);
  // sign board on bridge (diff: number)
  rrect(c, 268, 176, 54, 30, 5, '#7a4a21'); rrect(c, 272, 180, 46, 22, 4, '#fff3d6');
  text(c, alt('signnum') ? '9' : '5', 295, 192, 21, '#b23a2e');
  // trees behind houses
  tree(c, 118, 176, 0.85, '#3e9e57'); tree(c, 478, 182, 0.8, '#2e8b47');
  // lantern strings across the river (diff: one lantern colour)
  line(c, 30, 96, 30, 250, '#6d4525', 5); line(c, 560, 96, 560, 250, '#6d4525', 5);
  curve(c, [[30, 100], [295, 152], [560, 100]], 'rgba(90,60,30,.75)', 2);
  const lantCols = ['#e63946', '#ffb703', '#2a9d8f', '#e63946', '#ffb703', '#2a9d8f', '#e63946'];
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7, x = 30 + 530 * t;
    const y = (1 - t) * (1 - t) * 100 + 2 * (1 - t) * t * 152 + t * t * 100;
    line(c, x, y, x, y + 12, 'rgba(90,60,30,.8)', 1.6);
    const col = (alt('lantern') && i === 3) ? '#3a86ff' : lantCols[i];
    lantern(c, x, y + 30, 0.95, col);
  }
  // water ripples + reflections
  const r = rng(5);
  for (let i = 0; i < 70; i++) {
    const x = r() * PW, y = 262 + r() * 228, w = 14 + r() * 34;
    line(c, x, y, x + w, y, `rgba(255,255,255,${0.10 + r() * 0.22})`, 2.4);
  }
  // left fruit boat (diff: canopy stripes)
  boat(c, 150, 356, 1.15, '#8a4b2a', '#e63946', !alt('stripes'));
  crate(c, 104, 348, 1, '#fb8500'); crate(c, 150, 344, 1, '#e63946'); crate(c, 196, 348, 1, '#ffd166');
  circ(c, 128, 316, 9, '#8d5a3b'); poly(c, [[116, 348], [140, 348], [134, 324], [122, 324]], '#2a9d8f');
  ell(c, 128, 306, 17, 5, '#e9c46a'); // seller hat
  // cat on the bow (diff: missing)
  if (!alt('cat')) {
    ell(c, 228, 340, 13, 9, '#f4a259'); circ(c, 240, 332, 8, '#f4a259');
    poly(c, [[234, 326], [236, 317], [240, 325]], '#f4a259');
    poly(c, [[242, 325], [246, 317], [248, 326]], '#f4a259');
    curve(c, [[216, 338], [206, 330], [208, 318]], '#f4a259', 4);
    circ(c, 243, 331, 1.6, '#223');
  }
  // right flower boat (diff: umbrella colour)
  boat(c, 440, 392, 1.05, '#6d4525', '#2a7f76', true);
  const flowerCols = ['#ff8fab', '#ffd166', '#c77dff', '#ff5964'];
  for (let i = 0; i < 4; i++) {
    const x = 386 + i * 36;
    poly(c, [[x - 13, 386], [x + 13, 386], [x + 8, 362], [x - 8, 362]], '#b08954');
    for (let j = 0; j < 5; j++) flower(c, x - 9 + (j % 3) * 9, 356 - ((j / 3) | 0) * 9, flowerCols[(i + j) % 4], 1.05);
  }
  line(c, 508, 386, 508, 316, '#6d4525', 4);
  c.beginPath(); c.moveTo(466, 322); c.quadraticCurveTo(508, 282, 550, 322);
  c.quadraticCurveTo(529, 312, 508, 322); c.quadraticCurveTo(487, 312, 466, 322); c.closePath();
  c.fillStyle = alt('umbrella') ? '#8338ec' : '#ffb703'; c.fill();
  // small middle boat with pots (diff: pot count)
  boat(c, 298, 452, 0.8, '#7a4a21', '#3a86ff', false);
  const pots = alt('pots') ? 2 : 3;
  for (let i = 0; i < pots; i++) {
    const x = 262 + i * 34;
    poly(c, [[x - 11, 446], [x + 11, 446], [x + 7, 426], [x - 7, 426]], '#c1443c');
    ell(c, x, 426, 11, 4, '#8f2f28');
  }
  circ(c, 338, 420, 8, '#8d5a3b'); poly(c, [[327, 446], [349, 446], [344, 427], [332, 427]], '#e76f51');
  // foreground dock + crates (diff: crate of mangoes missing)
  rect(c, 0, 462, 150, 12, '#8a5a33');
  for (let i = 0; i < 5; i++) line(c, 6 + i * 30, 462, 6 + i * 30, 474, '#6d4525', 3);
  crate(c, 44, 462, 1.1, '#fb8500');
  if (!alt('mangoes')) crate(c, 104, 462, 1.1, '#ffd60a');
  // hanging fish sign right (diff: fish colour)
  line(c, 556, 250, 556, 300, '#6d4525', 4); line(c, 556, 262, 516, 262, '#6d4525', 4);
  line(c, 524, 262, 524, 278, 'rgba(90,60,30,.8)', 1.8);
  ell(c, 524, 292, 20, 10, alt('fish') ? '#3a86ff' : '#e76f51');
  poly(c, [[506, 292], [492, 282], [492, 302]], alt('fish') ? '#3a86ff' : '#e76f51');
  circ(c, 536, 289, 2.4, '#fff'); circ(c, 536, 289, 1.3, '#223');
  // lily pads + lotus
  const rl = rng(21);
  for (let i = 0; i < 9; i++) {
    const x = 20 + rl() * (PW - 40), y = 272 + rl() * 60;
    ell(c, x, y, 15, 6, 'rgba(46,139,71,.85)');
  }
  flower(c, 66, 292, '#ff8fab', 1.3); flower(c, 520, 340, '#ff8fab', 1.2);
}

/* ================= Scene 3 — Toy Rocket Workshop ================= */
function drawWorkshop(c, alt) {
  grad(c, 0, 0, PW, PH, [[0, '#3b4470'], [0.7, '#4a5484'], [1, '#39406b']]);
  // wallpaper stars pattern
  const r = rng(3);
  for (let i = 0; i < 90; i++) star(c, r() * PW, r() * 400, 3 + r() * 3, 'rgba(255,235,170,.20)');
  rect(c, 0, 404, PW, 96, '#6b4a2f'); // floor
  for (let i = 0; i < 8; i++) line(c, 0, 416 + i * 12, PW, 416 + i * 12, 'rgba(0,0,0,.18)', 2);
  // rug (diff: stripe colour)
  ell(c, 295, 456, 190, 34, '#7d4f9e'); ell(c, 295, 456, 158, 26, alt('rug') ? '#2a9d8f' : '#e63946');
  ell(c, 295, 456, 120, 18, '#ffd166');
  // round window with night sky (diff: moon becomes full / crescent flips)
  circ(c, 104, 104, 66, '#8a5a33'); circ(c, 104, 104, 58, '#141c3f');
  const rs = rng(11);
  for (let i = 0; i < 26; i++) star(c, 56 + rs() * 96, 56 + rs() * 96, 2.6, '#ffeeb0');
  if (alt('moon')) { circ(c, 128, 84, 17, '#ffeeb0'); }
  else { circ(c, 128, 84, 17, '#ffeeb0'); circ(c, 138, 78, 15, '#141c3f'); }
  line(c, 104, 46, 104, 162, '#8a5a33', 5); line(c, 46, 104, 162, 104, '#8a5a33', 5);
  // wall clock (diff: time changes)
  circ(c, 486, 92, 42, '#f4e3c1'); circ(c, 486, 92, 42, 'rgba(0,0,0,0)');
  c.beginPath(); c.arc(486, 92, 42, 0, 7); c.strokeStyle = '#8a5a33'; c.lineWidth = 7; c.stroke();
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
    line(c, 486 + Math.cos(a) * 32, 92 + Math.sin(a) * 32, 486 + Math.cos(a) * 37, 92 + Math.sin(a) * 37, '#5a4632', 3); }
  const hourA = (alt('clock') ? 9.0 : 4.0) / 12 * Math.PI * 2 - Math.PI / 2;
  const minA = (alt('clock') ? 0 : 20) / 60 * Math.PI * 2 - Math.PI / 2;
  line(c, 486, 92, 486 + Math.cos(hourA) * 20, 92 + Math.sin(hourA) * 20, '#333', 5);
  line(c, 486, 92, 486 + Math.cos(minA) * 30, 92 + Math.sin(minA) * 30, '#333', 3.6);
  circ(c, 486, 92, 4, '#e63946');
  // poster (diff: planet colour)
  rrect(c, 216, 44, 118, 92, 6, '#f7f0dc');
  rect(c, 224, 52, 102, 76, '#1d2a5e');
  circ(c, 262, 90, 21, alt('planet') ? '#06d6a0' : '#ff8fab');
  ell(c, 262, 92, 36, 9, 'none'); // placeholder no-op keeps layout honest
  c.beginPath(); c.ellipse(262, 92, 37, 10, -0.35, 0, 7);
  c.strokeStyle = '#ffd166'; c.lineWidth = 5; c.stroke();
  star(c, 306, 66, 7, '#ffeeb0'); star(c, 236, 116, 5, '#ffeeb0');
  text(c, 'TO THE STARS', 275, 124, 11, '#ffeeb0');
  // shelf with books + jars (diff: one book colour)
  rect(c, 356, 196, 206, 10, '#8a5a33');
  const bookCols = ['#e63946', '#2a9d8f', '#ffd166', '#3a86ff', '#8338ec'];
  bookCols.forEach((col, i) => {
    const use = (alt('book') && i === 2) ? '#06d6a0' : col;
    rect(c, 366 + i * 22, 150, 17, 46, use);
    rect(c, 366 + i * 22, 158, 17, 5, 'rgba(255,255,255,.5)');
  });
  // jars
  [492, 528].forEach((x, i) => {
    rrect(c, x - 14, 158, 28, 38, 6, 'rgba(200,230,255,.75)');
    rect(c, x - 14, 152, 28, 8, '#c1443c');
    circ(c, x - 5, 182, 5, i ? '#ffd166' : '#ff8fab'); circ(c, x + 6, 188, 5, '#2a9d8f');
  });
  // bunting across the top (diff: one flag missing)
  pennantString(c, 176, 26, 430, 22, 26, ['#e63946', '#ffd166', '#2a9d8f', '#ff8fab'],
    alt('bunting') ? 4 : -1);
  // big toy rocket centre (diff: fin colour)
  const rx = 268;
  poly(c, [[rx - 52, 392], [rx - 96, 448], [rx - 44, 448]], alt('fin') ? '#3a86ff' : '#e63946');
  poly(c, [[rx + 52, 392], [rx + 96, 448], [rx + 44, 448]], alt('fin') ? '#3a86ff' : '#e63946');
  c.beginPath();
  c.moveTo(rx - 54, 448); c.lineTo(rx - 54, 300);
  c.quadraticCurveTo(rx - 54, 208, rx, 168);
  c.quadraticCurveTo(rx + 54, 208, rx + 54, 300);
  c.lineTo(rx + 54, 448); c.closePath();
  const rg = c.createLinearGradient(rx - 54, 0, rx + 54, 0);
  rg.addColorStop(0, '#cfd8e6'); rg.addColorStop(0.45, '#ffffff'); rg.addColorStop(1, '#aebdd2');
  c.fillStyle = rg; c.fill();
  poly(c, [[rx - 54, 300], [rx + 54, 300], [rx + 54, 326], [rx - 54, 326]], '#e63946');
  circ(c, rx, 262, 27, '#8a5a33'); circ(c, rx, 262, 21, '#aee3f5');
  circ(c, rx - 7, 254, 7, 'rgba(255,255,255,.8)');
  star(c, rx, 368, 19, '#ffb703');
  text(c, alt('rocketnum') ? '8' : '6', rx, 412, 30, '#33566e'); // diff: number
  // workbench left with tools (diff: wrench missing)
  rect(c, 26, 356, 168, 14, '#8a5a33'); rect(c, 36, 370, 12, 58, '#6d4525'); rect(c, 172, 370, 12, 58, '#6d4525');
  rect(c, 26, 396, 168, 8, '#75502e');
  // lamp (diff: shade colour / lit)
  line(c, 62, 356, 62, 306, '#444', 5); line(c, 62, 306, 92, 284, '#444', 5);
  poly(c, [[78, 272], [116, 284], [104, 306], [74, 296]], alt('lamp') ? '#5a6b8c' : '#ffb703');
  if (!alt('lamp')) circ(c, 96, 300, 26, 'rgba(255,214,120,.35)');
  // toolbox + tools on bench
  rrect(c, 118, 326, 62, 30, 5, '#c1443c'); rect(c, 118, 338, 62, 5, '#8f2f28');
  curve(c, [[132, 326], [149, 310], [166, 326]], '#8f2f28', 5);
  if (!alt('wrench')) {
    c.save(); c.translate(52, 344); c.rotate(-0.5);
    rect(c, -4, -4, 34, 8, '#b9c6d6'); circ(c, 34, 0, 9, '#b9c6d6'); circ(c, 38, -3, 6, '#4a5484');
    c.restore();
  }
  // screwdriver + screws
  line(c, 96, 348, 118, 340, '#e63946', 7); line(c, 118, 340, 134, 335, '#b9c6d6', 3.4);
  circ(c, 84, 350, 3, '#d7e1ee'); circ(c, 92, 353, 3, '#d7e1ee');
  // robot toy right (diff: antenna ball missing)
  rrect(c, 452, 330, 66, 58, 10, '#9fb4c9'); rrect(c, 462, 344, 46, 30, 6, '#dce8f4');
  circ(c, 476, 356, 5, '#e63946'); circ(c, 494, 356, 5, '#2a9d8f');
  rect(c, 474, 366, 22, 4, '#5a6b8c');
  rrect(c, 458, 282, 54, 44, 10, '#b9cbe0');
  circ(c, 475, 302, 7, '#22304a'); circ(c, 496, 302, 7, '#22304a');
  circ(c, 477, 300, 2.4, '#fff'); circ(c, 498, 300, 2.4, '#fff');
  curve(c, [[476, 316], [485, 321], [495, 316]], '#22304a', 2.6);
  line(c, 485, 282, 485, 262, '#8fa5bd', 4);
  if (!alt('antenna')) star(c, 485, 252, 11, '#ffd60a');
  line(c, 452, 344, 428, 372, '#8fa5bd', 9); line(c, 518, 344, 542, 372, '#8fa5bd', 9);
  rect(c, 462, 388, 16, 26, '#8fa5bd'); rect(c, 494, 388, 16, 26, '#8fa5bd');
  ell(c, 470, 418, 14, 6, '#5a6b8c'); ell(c, 502, 418, 14, 6, '#5a6b8c');
  // cardboard boxes stacked by the bench
  rect(c, 96, 428, 76, 56, '#c99e67'); line(c, 96, 442, 172, 442, '#a67c4a', 3);
  line(c, 134, 428, 134, 484, '#a67c4a', 3);
  rrect(c, 108, 450, 30, 22, 3, '#fff3d6');
  text(c, '21', 123, 462, 15, '#7a4a21');
  rect(c, 392, 440, 62, 44, '#b98d55'); line(c, 392, 452, 454, 452, '#96703f', 3);
  // paint pots on floor
  [[206, '#e63946'], [232, '#2a9d8f'], [258, '#ffd166']].forEach(([x, col]) => {
    rect(c, x - 11, 462, 22, 20, '#e8edf4'); ell(c, x, 462, 11, 4, col);
  });
  // string lights right wall
  curve(c, [[356, 120], [460, 158], [566, 116]], 'rgba(0,0,0,.35)', 2);
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7, x = 356 + 210 * t;
    const y = (1 - t) * (1 - t) * 120 + 2 * (1 - t) * t * 158 + t * t * 116;
    circ(c, x, y + 9, 6, ['#ffd166', '#ff8fab', '#7bf1d3'][i % 3]);
  }
}

/* ================= Scene 4 — Paper Zoo at Twilight ================= */
function paperTree(c, x, y, s, leaf) {
  rect(c, x - 5 * s, y - 44 * s, 10 * s, 44 * s, '#7a4a5e');
  circ(c, x, y - 74 * s, 32 * s, leaf); circ(c, x - 26 * s, y - 52 * s, 22 * s, leaf);
  circ(c, x + 26 * s, y - 52 * s, 22 * s, leaf);
  c.beginPath(); c.arc(x, y - 74 * s, 32 * s, 0, 7);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.setLineDash([6, 6]); c.stroke(); c.setLineDash([]);
}
function drawZoo(c, alt) {
  grad(c, 0, 0, PW, PH, [[0, '#43306e'], [0.42, '#7d4f9e'], [0.66, '#e88ca0'], [0.74, '#f7c59f'], [1, '#5e8c61']]);
  const r = rng(8);
  for (let i = 0; i < 60; i++) star(c, r() * PW, r() * 210, 2.4 + r() * 2.4, 'rgba(255,240,200,.8)');
  // moon (diff: crescent flips side)
  circ(c, 516, 70, 27, '#ffeeb0');
  circ(c, alt('moon') ? 502 : 530, 62, 23, '#4a3577');
  cloud(c, 120, 64, 0.8, 'rgba(255,214,224,.85)'); cloud(c, 330, 44, 0.6, 'rgba(255,214,224,.7)');
  // entrance arch + sign (diff: sign word number)
  rect(c, 232, 150, 14, 150, '#8a5a7a'); rect(c, 344, 150, 14, 150, '#8a5a7a');
  c.beginPath(); c.arc(295, 152, 68, Math.PI, 0); c.lineTo(363, 166); c.arc(295, 166, 68, 0, Math.PI, true);
  c.closePath(); c.fillStyle = '#a9718f'; c.fill();
  rrect(c, 240, 92, 110, 34, 8, '#fff3d6');
  text(c, alt('sign') ? 'ZOO 8' : 'ZOO 6', 295, 110, 24, '#7d3b5e');
  // pennants on arch (diff: one missing)
  pennantString(c, 238, 158, 352, 158, 20, ['#ffd166', '#ff8fab', '#7bf1d3', '#ffffff'],
    alt('pennant') ? 5 : -1);
  // ground + path
  rect(c, 0, 356, PW, 144, '#5e8c61');
  ell(c, 295, 500, 330, 120, '#6fa373');
  poly(c, [[258, 500], [332, 500], [310, 356], [280, 356]], '#e8d3a8');
  for (let i = 0; i < 6; i++) ell(c, 295, 378 + i * 22, 12 + i * 3, 5, 'rgba(160,130,90,.5)');
  paperTree(c, 52, 368, 0.95, alt('tree') ? '#ff8fab' : '#3e7d5a');   // diff: blossom colour
  paperTree(c, 540, 366, 1.0, '#35705a');
  paperTree(c, 176, 340, 0.72, '#478a63');
  // giraffe left (diff: scarf colour)
  const gx = 156, gy = 456;
  rect(c, gx - 34, gy - 66, 12, 66, '#f2b04e'); rect(c, gx + 24, gy - 66, 12, 66, '#f2b04e');
  rect(c, gx - 22, gy - 60, 11, 60, '#e09a35'); rect(c, gx + 12, gy - 60, 11, 60, '#e09a35');
  ell(c, gx, gy - 84, 52, 30, '#f7bc5c');
  poly(c, [[gx + 34, gy - 96], [gx + 62, gy - 178], [gx + 82, gy - 170], [gx + 52, gy - 82]], '#f7bc5c');
  ell(c, gx + 82, gy - 176, 24, 15, '#f7bc5c', 0.4);
  ell(c, gx + 98, gy - 166, 13, 9, '#f9d08a', 0.4);
  circ(c, gx + 80, gy - 182, 3.4, '#333'); circ(c, gx + 104, gy - 168, 2.2, '#8a5a33');
  line(c, gx + 66, gy - 190, gx + 62, gy - 208, '#c98a3a', 5); circ(c, gx + 62, gy - 210, 6, '#c98a3a');
  line(c, gx + 80, gy - 192, gx + 80, gy - 210, '#c98a3a', 5); circ(c, gx + 80, gy - 212, 6, '#c98a3a');
  const spots = [[-30, -92], [-6, -76], [16, -96], [34, -78], [52, -128], [58, -152], [-42, -76]];
  spots.forEach(([dx, dy]) => ell(c, gx + dx, gy + dy, 9, 7, '#c97b2d'));
  // scarf around neck base
  poly(c, [[gx + 30, gy - 108], [gx + 58, gy - 122], [gx + 64, gy - 106], [gx + 38, gy - 90]],
    alt('scarf') ? '#3a86ff' : '#e63946');
  poly(c, [[gx + 40, gy - 96], [gx + 52, gy - 100], [gx + 56, gy - 66], [gx + 44, gy - 62]],
    alt('scarf') ? '#3a86ff' : '#e63946');
  // elephant right (diff: balloon missing)
  const ex = 452, ey = 456;
  rect(c, ex - 44, ey - 56, 17, 56, '#93a5c4'); rect(c, ex + 28, ey - 56, 17, 56, '#93a5c4');
  rect(c, ex - 24, ey - 50, 16, 50, '#7e92b5'); rect(c, ex + 8, ey - 50, 16, 50, '#7e92b5');
  ell(c, ex, ey - 86, 64, 42, '#a9bcd9');
  circ(c, ex + 58, ey - 104, 32, '#a9bcd9');
  ell(c, ex + 44, ey - 102, 20, 26, '#8fa5c9'); ell(c, ex + 44, ey - 102, 12, 17, '#f2b8c6');
  circ(c, ex + 68, ey - 112, 3.6, '#223');
  curve(c, [[ex + 84, ey - 96], [ex + 102, ey - 62], [ex + 94, ey - 32]], '#7e92b5', 16);
  curve(c, [[ex + 84, ey - 96], [ex + 102, ey - 62], [ex + 94, ey - 32]], '#a9bcd9', 10);
  poly(c, [[ex + 76, ey - 78], [ex + 96, ey - 66], [ex + 78, ey - 64]], '#ffffff');
  curve(c, [[ex - 62, ey - 104], [ex - 76, ey - 76], [ex - 70, ey - 52]], '#8fa5c9', 6);
  // saddle blanket (diff: pattern stripe)
  poly(c, [[ex - 34, ey - 122], [ex + 22, ey - 122], [ex + 28, ey - 84], [ex - 28, ey - 84]], '#e63946');
  rect(c, ex - 31, ey - 104, 56, 8, alt('blanket') ? '#ffd60a' : '#2a9d8f');
  if (!alt('balloon')) {
    curve(c, [[ex + 92, ey - 34], [ex + 88, ey - 96], [ex + 78, ey - 150]], 'rgba(255,255,255,.8)', 1.8);
    ell(c, ex + 78, ey - 178, 24, 29, '#ff5964');
    ell(c, ex + 70, ey - 190, 8, 12, 'rgba(255,255,255,.55)');
    poly(c, [[ex + 73, ey - 150], [ex + 83, ey - 150], [ex + 78, ey - 142]], '#c93b4a');
  }
  // panda centre-left foreground (diff: bamboo missing)
  const px = 238, py = 470;
  ell(c, px, py - 26, 30, 26, '#ffffff'); circ(c, px, py - 62, 23, '#ffffff');
  circ(c, px - 18, py - 80, 9, '#333a45'); circ(c, px + 18, py - 80, 9, '#333a45');
  ell(c, px - 9, py - 64, 6, 8, '#333a45', 0.4); ell(c, px + 9, py - 64, 6, 8, '#333a45', -0.4);
  circ(c, px - 9, py - 65, 2.2, '#fff'); circ(c, px + 9, py - 65, 2.2, '#fff');
  ell(c, px, py - 54, 4.4, 3.2, '#333a45');
  ell(c, px - 28, py - 34, 10, 17, '#333a45', 0.5); ell(c, px + 28, py - 34, 10, 17, '#333a45', -0.5);
  ell(c, px - 18, py - 4, 12, 7, '#333a45'); ell(c, px + 18, py - 4, 12, 7, '#333a45');
  if (!alt('bamboo')) {
    line(c, px + 34, py - 8, px + 44, py - 78, '#3e9e57', 6);
    for (let i = 0; i < 4; i++) ell(c, px + 44 + (i % 2 ? 11 : -9), py - 62 - i * 7, 11, 4.4, '#57b06b', i % 2 ? -0.6 : 0.6);
  }
  // flamingos in pond right-front (diff: one missing)
  ell(c, 392, 478, 66, 17, '#7fc8d8'); ell(c, 392, 474, 54, 12, '#a8dff0');
  const flamingo = (x, y, s) => {
    line(c, x, y, x - 2 * s, y + 22 * s, '#e56b8c', 3);
    ell(c, x, y - 8 * s, 17 * s, 11 * s, '#ff8fab');
    curve(c, [[x + 14 * s, y - 12 * s], [x + 24 * s, y - 30 * s], [x + 16 * s, y - 38 * s]], '#ff8fab', 6 * s);
    circ(c, x + 15 * s, y - 39 * s, 6.4 * s, '#ff8fab');
    poly(c, [[x + 20 * s, y - 41 * s], [x + 31 * s, y - 37 * s], [x + 20 * s, y - 34 * s]], '#333a45');
    ell(c, x - 4 * s, y - 10 * s, 10 * s, 6 * s, '#f2729b');
  };
  flamingo(362, 462, 1); if (!alt('flamingo')) flamingo(414, 468, 0.85);
  // fence + lamps (diff: lamp colour)
  for (let i = 0; i < 12; i++) {
    const x = 14 + i * 50;
    if (x > 240 && x < 350) continue;
    rect(c, x, 330, 7, 34, '#e8dcc8'); poly(c, [[x - 1, 330], [x + 8, 330], [x + 3.5, 320]], '#e8dcc8');
  }
  rect(c, 0, 340, 240, 5, '#d9c9a8'); rect(c, 350, 340, 240, 5, '#d9c9a8');
  const lampPost = (x, col) => {
    line(c, x, 384, x, 316, '#4a3a5e', 5);
    circ(c, x, 306, 17, 'rgba(255,220,150,.35)');
    circ(c, x, 306, 10, col); rect(c, x - 12, 292, 24, 5, '#4a3a5e');
  };
  lampPost(196, alt('lamp') ? '#7bf1d3' : '#ffd166');
  lampPost(398, '#ffd166');
  // fireflies + flowers
  const rf = rng(17);
  for (let i = 0; i < 22; i++) circ(c, rf() * PW, 300 + rf() * 180, 2.2, 'rgba(255,240,160,.85)');
  for (let i = 0; i < 18; i++) flower(c, 12 + rf() * (PW - 24), 428 + rf() * 64,
    ['#ff8fab', '#ffd166', '#ffffff'][i % 3], 0.95);
  grassTufts(c, 31, 446, 496, 22, ['#3e7d4a', '#57a64b']);
}

/* ================= scene registry ================= */
const SCENES = [
  {
    id: 'terraces', name: 'Kite Festival Terraces', draw: drawTerraces,
    diffs: [
      { id: 'sun', x: 88, y: 76, r: 52, label: 'The sun turned rose' },
      { id: 'bigkite', x: 205, y: 118, r: 46, label: 'The big kite changed colour' },
      { id: 'smallkite', x: 478, y: 74, r: 40, label: 'A purple kite vanished' },
      { id: 'bird', x: 386, y: 68, r: 30, label: 'One bird flew away' },
      { id: 'kitenum', x: 392, y: 162, r: 34, label: 'The kite number changed' },
      { id: 'hutroof', x: 121, y: 306, r: 44, label: 'The hut roof turned blue' },
      { id: 'fruit', x: 48, y: 372, r: 44, label: 'The tree lost its fruit' },
      { id: 'hat', x: 448, y: 336, r: 36, label: "The scarecrow's hat changed" },
      { id: 'duck', x: 338, y: 438, r: 34, label: 'A duck is missing' },
      { id: 'pennant', x: 368, y: 330, r: 34, label: 'One pennant turned white' },
    ],
  },
  {
    id: 'market', name: 'Floating Market Dawn', draw: drawMarket,
    diffs: [
      { id: 'lantern', x: 295, y: 156, r: 34, label: 'The middle lantern turned blue' },
      { id: 'signnum', x: 295, y: 192, r: 36, label: 'The bridge sign number changed' },
      { id: 'stripes', x: 150, y: 292, r: 52, label: 'The canopy lost its stripes' },
      { id: 'cat', x: 232, y: 332, r: 36, label: 'The cat left the boat' },
      { id: 'umbrella', x: 508, y: 304, r: 46, label: 'The umbrella turned purple' },
      { id: 'pots', x: 330, y: 436, r: 36, label: 'One clay pot is missing' },
      { id: 'mangoes', x: 104, y: 446, r: 40, label: 'The mango crate vanished' },
      { id: 'fish', x: 516, y: 292, r: 38, label: 'The fish sign turned blue' },
    ],
  },
  {
    id: 'workshop', name: 'Toy Rocket Workshop', draw: drawWorkshop,
    diffs: [
      { id: 'moon', x: 128, y: 84, r: 36, label: 'The moon became full' },
      { id: 'clock', x: 486, y: 92, r: 48, label: 'The clock shows a new time' },
      { id: 'planet', x: 262, y: 90, r: 42, label: 'The poster planet changed colour' },
      { id: 'book', x: 418, y: 172, r: 34, label: 'One book changed colour' },
      { id: 'bunting', x: 303, y: 44, r: 34, label: 'A bunting flag is missing' },
      { id: 'fin', x: 196, y: 420, r: 46, label: 'The rocket fins turned blue' },
      { id: 'rocketnum', x: 268, y: 412, r: 36, label: 'The rocket number changed' },
      { id: 'lamp', x: 96, y: 288, r: 40, label: 'The desk lamp went out' },
      { id: 'wrench', x: 66, y: 344, r: 36, label: 'The wrench vanished' },
      { id: 'antenna', x: 485, y: 252, r: 34, label: "The robot lost its star" },
    ],
  },
  {
    id: 'zoo', name: 'Paper Zoo Twilight', draw: drawZoo,
    diffs: [
      { id: 'moon', x: 516, y: 70, r: 40, label: 'The crescent flipped side' },
      { id: 'sign', x: 295, y: 110, r: 44, label: 'The zoo sign number changed' },
      { id: 'pennant', x: 302, y: 176, r: 34, label: 'A pennant is missing' },
      { id: 'tree', x: 52, y: 298, r: 50, label: 'The tree blossomed pink' },
      { id: 'scarf', x: 202, y: 352, r: 40, label: "The giraffe's scarf changed" },
      { id: 'balloon', x: 530, y: 278, r: 44, label: 'The balloon floated away' },
      { id: 'blanket', x: 449, y: 356, r: 42, label: 'The blanket stripe changed' },
      { id: 'bamboo', x: 278, y: 424, r: 40, label: "The panda's bamboo vanished" },
      { id: 'flamingo', x: 422, y: 440, r: 42, label: 'One flamingo is missing' },
      { id: 'lamp', x: 196, y: 306, r: 36, label: 'A lamp glows mint now' },
    ],
  },
];
