'use strict';
/* Kitewind Terraces — spot-the-difference game logic.
   Canvas 1280x720: HUD band on top, two 590x500 picture panels, footer hints.
   Click either panel to mark a difference; both sides get a ring + check. */

const W = 1280, H = 720;
const PANEL_Y = 118, PANEL_X = [38, 652]; // left / right panel origins
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  scene: 0, found: new Set(), score: 0, totalScore: 0,
  time: 0, sceneTime: 0, mistakes: 0, streak: 0, bestStreak: 0,
  hints: 3, mode: 'play', // play | sceneDone | gameDone | paused
  marks: [],        // wrong-click X marks {panel,x,y,t}
  particles: [],    // celebration sparks {panel,x,y,vx,vy,t,col}
  hintPulse: null,  // {diff,t}
  reticle: { panel: 1, x: PW / 2, y: PH / 2, show: false },
  toast: '', toastT: 0, muted: false, shot: 0, lastFoundAt: 0,
  stars: [0, 0, 0, 0], done: [false, false, false, false],
};
const scene = () => SCENES[state.scene];
const remaining = () => scene().diffs.length - state.found.size;

/* ---------------- sound: tiny WebAudio synth ---------------- */
let AC = null;
function audio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* silent */ } }
  if (AC && AC.state === 'suspended') AC.resume();
  return AC;
}
function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slide = 0) {
  if (state.muted) return;
  const ac = audio(); if (!ac) return;
  const t0 = ac.currentTime + when;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
const sfx = {
  found: () => { tone(880, 0.14, 'sine', 0.18); tone(1318, 0.22, 'sine', 0.16, 0.08); },
  wrong: () => tone(170, 0.22, 'sawtooth', 0.10, 0, -70),
  hint: () => { tone(1174, 0.16, 'triangle', 0.14); tone(1568, 0.2, 'triangle', 0.12, 0.1); },
  click: () => tone(620, 0.06, 'triangle', 0.08),
  done: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.12)),
  fanfare: () => [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.42, 'triangle', 0.17, i * 0.14)),
};

/* ---------------- scene flow ---------------- */
function loadScene(i, keepScore = true) {
  state.scene = i;
  state.found = new Set();
  state.mistakes = 0; state.streak = 0; state.hints = 3;
  state.sceneTime = 0; state.marks = []; state.particles = [];
  state.hintPulse = null; state.mode = 'play';
  if (!keepScore) { state.score = 0; state.totalScore = 0; state.time = 0; state.stars = [0, 0, 0, 0]; state.done = [false, false, false, false]; }
  state.toast = scene().name; state.toastT = 2.2;
}
function finishScene() {
  const timeBonus = Math.max(0, 300 - Math.floor(state.sceneTime) * 2);
  state.score += timeBonus;
  const stars = state.mistakes === 0 && state.hints >= 2 ? 3 : (state.mistakes <= 3 ? 2 : 1);
  state.stars[state.scene] = Math.max(state.stars[state.scene], stars);
  state.done[state.scene] = true;
  state.lastBonus = timeBonus;
  if (state.done.every(Boolean)) { state.mode = 'gameDone'; sfx.fanfare(); }
  else { state.mode = 'sceneDone'; sfx.done(); }
}
function nextScene() {
  for (let k = 1; k <= 4; k++) {
    const i = (state.scene + k) % 4;
    if (!state.done[i]) { loadScene(i); return; }
  }
  loadScene((state.scene + 1) % 4);
}

/* ---------------- marking differences ---------------- */
function burst(panel, x, y) {
  const cols = ['#ffd166', '#06d6a0', '#ff8fab', '#7bf1d3', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 130;
    state.particles.push({ panel, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50,
      t: 0, life: 0.65 + Math.random() * 0.4, col: cols[i % cols.length] });
  }
}
function markAt(panel, x, y) {
  if (state.mode !== 'play') return;
  const hit = scene().diffs.find(d => !state.found.has(d.id) &&
    Math.hypot(d.x - x, d.y - y) <= Math.max(d.r, 30));
  if (hit) {
    state.found.add(hit.id);
    state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
    const gain = 100 + (state.streak - 1) * 25;
    state.score += gain;
    state.toast = `${hit.label}  +${gain}`; state.toastT = 2.4;
    burst(0, hit.x, hit.y); burst(1, hit.x, hit.y);
    if (state.hintPulse && state.hintPulse.diff.id === hit.id) state.hintPulse = null;
    sfx.found();
    if (remaining() === 0) setTimeout(finishScene, 650);
  } else {
    state.mistakes++; state.streak = 0;
    state.score = Math.max(0, state.score - 25);
    state.sceneTime += 5; state.time += 5;
    state.marks.push({ panel, x, y, t: 0 });
    state.toast = 'Not there — +5s penalty'; state.toastT = 1.6;
    sfx.wrong();
  }
}
function useHint() {
  if (state.mode !== 'play' || state.hints <= 0) return;
  const left = scene().diffs.filter(d => !state.found.has(d.id));
  if (!left.length) return;
  state.hints--; state.score = Math.max(0, state.score - 50);
  state.hintPulse = { diff: left[(Math.random() * left.length) | 0], t: 0 };
  state.toast = 'Hint used  −50'; state.toastT = 1.6;
  sfx.hint();
}

/* ---------------- input ---------------- */
function toScene(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * W / r.width;
  const y = (ev.clientY - r.top) * H / r.height;
  for (let p = 0; p < 2; p++) {
    const lx = x - PANEL_X[p], ly = y - PANEL_Y;
    if (lx >= 0 && lx < PW && ly >= 0 && ly < PH) return { panel: p, x: lx, y: ly };
  }
  return null;
}
canvas.addEventListener('pointerdown', ev => {
  audio();
  if (state.mode === 'sceneDone') { nextScene(); return; }
  if (state.mode === 'gameDone') { loadScene(0, false); return; }
  if (state.mode === 'paused') { state.mode = 'play'; return; }
  const hit = toScene(ev);
  if (hit) { state.reticle = { ...hit, show: false }; markAt(hit.panel, hit.x, hit.y); }
});
const KEYS_MOVE = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
window.addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === ' ' || k.startsWith('arrow')) ev.preventDefault();
  audio();
  if (KEYS_MOVE[k]) {
    const [dx, dy] = KEYS_MOVE[k], step = ev.shiftKey ? 42 : 16;
    state.reticle.show = true;
    state.reticle.x = Math.min(PW - 8, Math.max(8, state.reticle.x + dx * step));
    state.reticle.y = Math.min(PH - 8, Math.max(8, state.reticle.y + dy * step));
    return;
  }
  if (k === 'q') { state.reticle.panel = 0; state.reticle.show = true; }
  else if (k === 'e') { state.reticle.panel = 1; state.reticle.show = true; }
  else if (k === ' ' || k === 'enter') {
    if (state.mode === 'sceneDone') nextScene();
    else if (state.mode === 'gameDone') loadScene(0, false);
    else markAt(state.reticle.panel, state.reticle.x, state.reticle.y);
  }
  else if (k === 'h') useHint();
  else if (k >= '1' && k <= '4') loadScene(Number(k) - 1);
  else if (k === 'n') { if (state.mode !== 'play' || remaining() === 0) nextScene(); else nextScene(); }
  else if (k === 'r') loadScene(state.scene);
  else if (k === 'p') state.mode = state.mode === 'paused' ? 'play' : (state.mode === 'play' ? 'paused' : state.mode);
  else if (k === 'm') { state.muted = !state.muted; state.toast = state.muted ? 'Sound off' : 'Sound on'; state.toastT = 1.2; }
});

/* ---------------- rendering ---------------- */
function fmtTime(s) {
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  return `${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}
function drawPanel(p, now) {
  const ox = PANEL_X[p];
  ctx.save();
  ctx.shadowColor = 'rgba(10,16,40,.45)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rrect(ctx, ox - 5, PANEL_Y - 5, PW + 10, PH + 10, 18, '#f7f0dc');
  ctx.restore();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(ox, PANEL_Y, PW, PH, 13); ctx.clip();
  ctx.translate(ox, PANEL_Y);
  const alt = id => p === 1 && scene().diffs.some(d => d.id === id);
  scene().draw(ctx, alt);
  // found rings + checks on BOTH panels
  for (const d of scene().diffs) {
    if (!state.found.has(d.id)) continue;
    const pulse = 1 + Math.sin(now / 320) * 0.04;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse, 0, 7);
    ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * pulse + 5, 0, 7);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.4; ctx.stroke();
    const bx = d.x + d.r * 0.72, by = d.y - d.r * 0.72;
    circ(ctx, bx, by, 14, '#06d6a0');
    ctx.beginPath(); ctx.arc(bx, by, 14, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.6; ctx.stroke();
    curve(ctx, [[bx - 7, by + 1], [bx - 2, by + 6], [bx + 8, by - 7]], '#ffffff', 4);
  }
  // hint pulse
  if (state.hintPulse && state.mode === 'play') {
    const d = state.hintPulse.diff, t = state.hintPulse.t;
    const rr = d.r + 14 + Math.sin(t * 7) * 9;
    ctx.beginPath(); ctx.arc(d.x, d.y, rr, 0, 7);
    ctx.strokeStyle = `rgba(255,209,102,${0.95 - t * 0.22})`; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x, d.y, rr + 10, 0, 7);
    ctx.strokeStyle = `rgba(255,209,102,${0.45 - t * 0.12})`; ctx.lineWidth = 3; ctx.stroke();
  }
  // wrong marks
  for (const m of state.marks) {
    if (m.panel !== p) continue;
    const a = Math.max(0, 1 - m.t / 0.9), s = 15;
    ctx.globalAlpha = a;
    line(ctx, m.x - s, m.y - s, m.x + s, m.y + s, '#e63946', 6);
    line(ctx, m.x + s, m.y - s, m.x - s, m.y + s, '#e63946', 6);
    ctx.globalAlpha = 1;
  }
  // particles
  for (const pt of state.particles) {
    if (pt.panel !== p) continue;
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    circ(ctx, pt.x, pt.y, 4.2, pt.col);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // panel tag
  rrect(ctx, ox + 14, PANEL_Y + 12, 118, 30, 15, p === 0 ? 'rgba(20,32,64,.82)' : 'rgba(160,40,70,.88)');
  text(ctx, p === 0 ? 'ORIGINAL' : 'CHANGED', ox + 73, PANEL_Y + 28, 16, '#ffffff');
}
function drawHUD(now) {
  grad(ctx, 0, 0, W, H, [[0, '#1b2450'], [0.55, '#232f63'], [1, '#17204a']]);
  // faint stars in the backdrop
  const r = rng(4);
  for (let i = 0; i < 70; i++) star(ctx, r() * W, r() * H, 2 + r() * 2.6, 'rgba(255,240,200,.16)');
  text(ctx, 'KITEWIND TERRACES', 38, 34, 27, '#ffd166', 'left', 800);
  text(ctx, `Scene ${state.scene + 1}/4 · ${scene().name}`, 38, 66, 19, '#cdd8ff', 'left', 600);
  // progress dots per difference
  scene().diffs.forEach((d, i) => {
    const x = 44 + i * 26, y = 92;
    circ(ctx, x, y, 8, state.found.has(d.id) ? '#06d6a0' : 'rgba(255,255,255,.22)');
    if (state.found.has(d.id)) curve(ctx, [[x - 4, y], [x - 1, y + 4], [x + 5, y - 4]], '#fff', 2.2);
  });
  // big remaining counter, centre
  const left = remaining();
  rrect(ctx, 436, 14, 408, 76, 20, left === 0 ? '#06d6a0' : '#ffd166');
  text(ctx, left === 0 ? 'ALL FOUND!' : `${left} DIFFERENCE${left === 1 ? '' : 'S'} LEFT`,
    640, 53, 30, '#2a1e05', 'center', 800);
  // right stats
  const stat = (x, label, value, col = '#ffffff') => {
    text(ctx, label, x, 32, 14, '#93a5d8', 'center', 700);
    text(ctx, value, x, 62, 27, col, 'center', 800);
  };
  stat(884, 'SCORE', String(state.score));
  stat(992, 'TIME', fmtTime(state.sceneTime));
  stat(1092, 'STREAK', `×${state.streak}`, state.streak >= 3 ? '#ffb703' : '#ffffff');
  stat(1196, 'HINTS (H)', '●'.repeat(state.hints) + '○'.repeat(3 - state.hints), '#7bf1d3');
  // footer controls + toast
  text(ctx, 'Click either picture to mark  ·  Arrows/WASD + Space  ·  Q/E switch picture  ·  H hint (−50)  ·  1–4 scene  ·  N next  ·  R restart  ·  P pause  ·  M mute',
    W / 2, 688, 16.5, '#a9b8e8', 'center', 600);
  if (state.toastT > 0 && state.mode === 'play') {
    ctx.globalAlpha = Math.min(1, state.toastT);
    rrect(ctx, W / 2 - 260, 632, 520, 38, 19, 'rgba(10,16,40,.88)');
    text(ctx, state.toast, W / 2, 652, 19, '#ffeeb0');
    ctx.globalAlpha = 1;
  }
  // keyboard reticle
  if (state.reticle.show && state.mode === 'play') {
    const x = PANEL_X[state.reticle.panel] + state.reticle.x;
    const y = PANEL_Y + state.reticle.y;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, 7);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3.4; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]);
    circ(ctx, x, y, 3.4, '#ffd166');
  }
}
function overlay(title, lines, foot) {
  ctx.fillStyle = 'rgba(12,18,44,.72)'; ctx.fillRect(0, 0, W, H);
  rrect(ctx, W / 2 - 330, 168, 660, 384, 26, '#f7f0dc');
  rrect(ctx, W / 2 - 330, 168, 660, 384, 26, 'rgba(0,0,0,0)');
  ctx.beginPath(); ctx.roundRect(W / 2 - 330, 168, 660, 384, 26);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.stroke();
  text(ctx, title, W / 2, 226, 42, '#2a3566', 'center', 800);
  lines.forEach((ln, i) => text(ctx, ln, W / 2, 292 + i * 42, 24, '#44507e', 'center', 600));
  rrect(ctx, W / 2 - 190, 472, 380, 52, 26, '#06d6a0');
  text(ctx, foot, W / 2, 499, 22, '#07332a', 'center', 800);
}
function drawOverlays() {
  if (state.mode === 'paused') {
    overlay('Paused', ['Take a breath. The kites will wait.'], 'Press P or click to resume');
  } else if (state.mode === 'sceneDone') {
    const st = state.stars[state.scene];
    overlay(`${scene().name} — clear!`, [
      '★'.repeat(st) + '☆'.repeat(3 - st),
      `Time ${fmtTime(state.sceneTime)} · Mistakes ${state.mistakes} · Time bonus +${state.lastBonus || 0}`,
      `Score so far: ${state.score}`,
    ], 'Click or press Space for next scene');
  } else if (state.mode === 'gameDone') {
    const total = state.stars.reduce((a, b) => a + b, 0);
    overlay('Every difference found!', [
      `Stars: ${total} / 12      Best streak: ×${state.bestStreak}`,
      `Final score: ${state.score}      Total time: ${fmtTime(state.time)}`,
      'The terraces, market, workshop and zoo',
      'all match again. Well spotted!',
    ], 'Click or press Space to play again');
  }
}

/* ---------------- main loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'play' && !state.shot) { state.time += dt; state.sceneTime += dt; }
  if (state.toastT > 0) state.toastT -= dt;
  state.marks = state.marks.filter(m => (m.t += dt) < 0.95);
  state.particles = state.particles.filter(pt => {
    pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
    return pt.t < pt.life;
  });
  if (state.hintPulse) { state.hintPulse.t += dt; if (state.hintPulse.t > 3.2) state.hintPulse = null; }
  drawHUD(now);
  drawPanel(0, now); drawPanel(1, now);
  drawOverlays();
  requestAnimationFrame(frame);
}

/* ---------------- screenshot poses (?shot=1..4) ---------------- */
function applyShot(n) {
  state.shot = n;
  loadScene(n - 1, false);
  // pre-found differences spread across the picture so the rings read clearly
  const preIdx = [[0, 1, 5, 8], [0, 2, 4, 6], [0, 1, 5, 7, 9], [0, 3, 5, 8]][n - 1];
  preIdx.forEach(i => state.found.add(scene().diffs[i].id));
  state.score = [1450, 1180, 1725, 1390][n - 1];
  state.sceneTime = [47, 63, 38, 55][n - 1];
  state.time = state.sceneTime;
  state.streak = [4, 3, 5, 4][n - 1];
  state.hints = [2, 3, 2, 1][n - 1];
  state.toast = ''; state.toastT = 0;
}
const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam && /^[1-4]$/.test(shotParam)) applyShot(Number(shotParam));
else loadScene(0, false);
requestAnimationFrame(frame);

/* exposed for automated play-testing */
window.__game = {
  state, scene, remaining, markAt, useHint, loadScene, PANEL_X, PANEL_Y,
  diffScreen: i => {
    const d = scene().diffs[i];
    return { id: d.id, x: PANEL_X[1] + d.x, y: PANEL_Y + d.y, r: d.r };
  },
};
