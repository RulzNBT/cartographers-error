// game.js — the examination itself: state, stamping, ink, time, hints,
// loupe, the Forger Cartographer, modes, seal gambits, evidence, saving,
// keyboard and touch. Map data comes from map-generator.js, alterations
// from differences.js, drawing from render-map.js.

import { DISTRICTS, SCENES_PER_DISTRICT, sceneName, sceneIndexOf } from './districts.js';
import { generateSheet, PANEL } from './map-generator.js';
import { forgeDifferences, alterationMap, DIFFERENCE_KINDS } from './differences.js';
import { MODES, GAMBITS, FORGER, settleGambit } from './modes-gambits.js';
import { renderSheet, drawCompass } from './render-map.js';
import { buildAtlas } from './atlas-view.js';
import { loadLedger, saveLedger } from './save.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { clamp, dist2 } from './rng.js';
import { auditAllSheets } from './audit.js';

const $ = (id) => document.getElementById(id);
const els = {
  remaining: $('stat-remaining'), time: $('stat-time'), ink: $('stat-ink'),
  hints: $('stat-hints'), score: $('stat-score'), sheetLine: $('sheet-line'),
  message: $('message'), evidence: $('evidence'),
  canvasA: $('canvas-a'), canvasB: $('canvas-b'),
  overlayA: $('overlay-a'), overlayB: $('overlay-b'),
  loupe: $('loupe'), districtNavLabel: $('district-nav-label'),
  modeSelect: $('mode-select'), gambitSelect: $('gambit-select'),
  forgerFill: $('forger-fill'), forgerStamps: $('forger-stamps'),
  progressLabel: $('progress-label'), progressFill: $('progress-fill'), streakLabel: $('streak-label'),
  atlas: $('atlas-overlay'), atlasGrid: $('atlas-grid'), atlasSummary: $('atlas-summary'),
  help: $('help-overlay'), helpBody: $('help-body'),
  end: $('end-overlay'), endTitle: $('end-title'), endDetail: $('end-detail'), endGambit: $('end-gambit'),
  endStats: $('end-stats'), ledgerLabel: $('ledger-label'), ledgerFill: $('ledger-fill'),
};

const ledger = loadLedger();
setMuted(Boolean(ledger.muted));

const state = {
  district: clamp(ledger.district | 0, 0, DISTRICTS.length - 1),
  scene: clamp(ledger.scene | 0, 0, 15),
  mode: MODES.find(m => m.id === ledger.modeId) || MODES[0],
  gambit: GAMBITS.find(g => g.id === ledger.gambitId) || null,
  sheet: null, differences: [], alterations: null,
  found: new Set(), foundAt: new Map(), foundFx: new Map(), wrongMarks: [],
  wrong: 0, hintsLeft: 0, hintsUsed: 0, loupeUses: 0, loupeOn: false,
  ink: 0, inkStart: 0, timeLeft: 0, timeStart: 0, elapsed: 0,
  score: 0, streak: 0, bestStreak: 0, lastFindElapsed: null,
  firstFindAt: null, halfFoundAtFrac: null, findTimes: [], maxGap: 0,
  forgerStamps: 0, forgerIdleFor: 0,
  hintMark: null, crosshair: { x: PANEL / 2, y: PANEL / 2 }, crosshairVisible: false,
  loupePos: null, finished: false, frozen: false, started: false,
};

function gridRef(x, y) {
  const col = clamp(Math.floor(((x - 30) / 660) * 8), 0, 7);
  const row = clamp(Math.floor(((y - 78) / 562) * 8), 0, 7);
  return `${'ABCDEFGH'[col]}${row + 1}`;
}

function fmtTime(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

function startSheet(district, scene) {
  state.district = district; state.scene = scene;
  state.sheet = generateSheet(district, scene);
  const forged = forgeDifferences(state.sheet);
  state.differences = forged.differences;
  state.alterations = alterationMap(state.differences);
  const mode = state.mode;
  const n = state.differences.length;
  state.timeStart = Math.round((150 + n * 10) * mode.time);
  state.timeLeft = state.timeStart;
  state.inkStart = Math.max(3, Math.round((n + 8) * mode.ink));
  state.ink = state.inkStart;
  state.hintsLeft = mode.hints;
  state.found = new Set(); state.foundAt = new Map(); state.foundFx = new Map(); state.wrongMarks = [];
  state.wrong = 0; state.hintsUsed = 0; state.loupeUses = 0;
  state.elapsed = 0; state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.lastFindElapsed = null; state.firstFindAt = null;
  state.halfFoundAtFrac = null; state.findTimes = []; state.maxGap = 0;
  state.forgerStamps = 0; state.forgerIdleFor = 0;
  state.hintMark = null; state.finished = false; state.started = true;
  state.loupeOn = Boolean(mode.loupeAlways);
  els.end.hidden = true;
  renderSheet(els.canvasA.getContext('2d'), state.sheet, null, 'SHEET A — IMPERIAL SURVEY');
  renderSheet(els.canvasB.getContext('2d'), state.sheet, state.alterations, 'SHEET B — SUSPECT COPY');
  els.evidence.innerHTML = '';
  ledger.district = district; ledger.scene = scene;
  saveLedger(ledger);
  updateDistrictNav();
  updateSheetLine();
  setMessage(state.gambit
    ? `Sealed: ${state.gambit.name} — ${state.gambit.wager.toLowerCase()}. Reward ${state.gambit.reward}, penalty ${state.gambit.penalty}.`
    : 'Two sheets, one city. Stamp every place the copy lies.');
  updateHud();
  drawOverlays();
}

function updateSheetLine() {
  const d = DISTRICTS[state.district];
  const n = state.differences.length;
  els.sheetLine.textContent = state.gambit
    ? `District ${state.district + 1}/48 · ${d.name} · Sheet ${state.scene + 1}/16 · ${n} differences · ⚖ +${state.gambit.reward} / −${state.gambit.penalty}`
    : `District ${state.district + 1}/48 · ${d.name} — ${d.epithet} · Sheet ${state.scene + 1}/16 · ${n} differences` +
      (state.mode.score !== 1 ? ` · score ×${state.mode.score}` : '');
  els.sheetLine.title = sceneName(state.district, state.scene);
}

function updateDistrictNav() {
  const certifiedHere = Object.keys(ledger.certified).filter(k => k.startsWith(`${state.district}-`)).length;
  els.districtNavLabel.textContent =
    `District ${state.district + 1}/48${certifiedHere ? ` · ${certifiedHere}/16 sealed` : ''}`;
  els.districtNavLabel.title = `${DISTRICTS[state.district].name} — ${DISTRICTS[state.district].epithet}. Full atlas: A.`;
}

function setMessage(text) { els.message.textContent = text; }

function updateHud() {
  const remaining = state.differences.length - state.found.size;
  els.remaining.textContent = String(remaining);
  els.time.textContent = fmtTime(state.timeLeft);
  els.ink.textContent = String(state.ink);
  els.hints.textContent = String(state.hintsLeft);
  els.score.textContent = String(Math.round(state.score));
  els.time.parentElement.classList.toggle('danger', state.timeLeft <= 30 && !state.finished);
  els.ink.parentElement.classList.toggle('danger', state.ink <= 3 && !state.finished);
  const idleLimit = state.mode.forgerIdle;
  els.forgerFill.style.width = idleLimit
    ? `${clamp((state.forgerIdleFor / idleLimit) * 100, 0, 100)}%` : '0%';
  els.forgerStamps.textContent = '✦'.repeat(state.forgerStamps) + '·'.repeat(FORGER.maxStamps - state.forgerStamps);
  els.progressLabel.textContent = `${state.found.size}/${state.differences.length} stamped`;
  els.progressFill.style.width = `${state.differences.length ? (state.found.size / state.differences.length) * 100 : 0}%`;
  els.streakLabel.textContent = state.streak >= 2 ? `STREAK ×${state.streak}` : '';
  $('btn-hint').disabled = state.hintsLeft <= 0 || state.finished;
  $('btn-loupe').setAttribute('aria-pressed', String(state.loupeOn));
}

function addEvidence(diff) {
  const kind = DIFFERENCE_KINDS.find(k => k.id === diff.kind);
  const li = document.createElement('li');
  li.innerHTML = `<b>${state.found.size}. ${kind.name}</b> — ${kind.tell} (${gridRef(diff.x, diff.y)})`;
  li.title = kind.tell;
  els.evidence.appendChild(li);
  els.evidence.scrollLeft = els.evidence.scrollWidth;
}

function stampAt(x, y) {
  if (state.finished || state.frozen) return;
  let best = null, bestD = Infinity;
  for (const diff of state.differences) {
    if (state.found.has(diff.id)) continue;
    const d = dist2(x, y, diff.x, diff.y);
    if (d < bestD) { bestD = d; best = diff; }
  }
  if (best && bestD <= best.r * best.r) {
    state.found.add(best.id);
    state.foundAt.set(best.id, state.elapsed);
    state.findTimes.push(state.elapsed);
    if (state.firstFindAt === null) state.firstFindAt = state.elapsed;
    const gap = state.lastFindElapsed === null ? state.elapsed : state.elapsed - state.lastFindElapsed;
    state.maxGap = Math.max(state.maxGap, gap);
    const streakWindow = state.mode.streakWindow || 10;
    state.streak = state.lastFindElapsed !== null && gap <= streakWindow ? state.streak + 1 : 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.lastFindElapsed = state.elapsed;
    if (state.halfFoundAtFrac === null && state.found.size >= state.differences.length / 2) {
      state.halfFoundAtFrac = state.elapsed / state.timeStart;
    }
    let points = 100 * state.mode.score;
    if (state.mode.streakScore && state.streak >= 2) points *= state.mode.streakScore;
    else points += (state.streak - 1) * 15;
    state.score += points;
    state.foundFx.set(best.id, { at: state.elapsed, points: Math.round(points) });
    state.forgerIdleFor = state.mode.findPushesForger
      ? Math.max(0, state.forgerIdleFor - 15) : 0;
    const kind = DIFFERENCE_KINDS.find(k => k.id === best.kind);
    setMessage(`Stamped. ${kind.name} at ${gridRef(best.x, best.y)} — ${kind.tell} +${Math.round(points)}`);
    addEvidence(best);
    sfx.find(state.streak);
    if (state.hintMark && dist2(best.x, best.y, state.hintMark.x, state.hintMark.y) < 130 ** 2) {
      state.hintMark = null;
    }
    if (state.found.size === state.differences.length) return endSheet(true, 'Every forgery stamped.');
  } else {
    state.wrong++;
    state.streak = 0;
    state.ink -= state.mode.wrongInk;
    state.timeLeft -= state.mode.wrongTime;
    state.score = Math.max(0, state.score - 25);
    state.wrongMarks.push({ x, y, at: state.elapsed });
    setMessage(state.mode.wrongInk >= 99
      ? 'A false stamp. In One False Stamp, that is the examination.'
      : `False stamp at ${gridRef(x, y)}. −${state.mode.wrongInk} ink, −${state.mode.wrongTime}s. The sheets agree there.`);
    sfx.wrong();
    if (state.ink <= 0) return endSheet(false, 'The ink ran dry with forgeries still standing.');
    if (state.timeLeft <= 0) return endSheet(false, 'Time. The copy goes to the seal unexamined.');
  }
  updateHud();
  drawOverlays();
}

function useHint() {
  if (state.finished || state.hintsLeft <= 0) return;
  const unfound = state.differences.filter(d => !state.found.has(d.id));
  if (!unfound.length) return;
  state.hintsLeft--; state.hintsUsed++;
  // The compass names the sector (3×3) holding the nearest unfound forgery
  // to the crosshair — direction, never the exact spot.
  const target = unfound.reduce((a, b) =>
    dist2(state.crosshair.x, state.crosshair.y, a.x, a.y) <
    dist2(state.crosshair.x, state.crosshair.y, b.x, b.y) ? a : b);
  const sectorX = clamp(Math.floor(target.x / (PANEL / 3)), 0, 2);
  const sectorY = clamp(Math.floor(target.y / (PANEL / 3)), 0, 2);
  state.hintMark = { x: (sectorX + 0.5) * (PANEL / 3), y: (sectorY + 0.5) * (PANEL / 3),
    until: state.elapsed + 5, tx: target.x, ty: target.y };
  const dx = target.x - state.crosshair.x, dy = target.y - state.crosshair.y;
  const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const dir = dirs[Math.round(((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360 / 45) % 8];
  setMessage(`The compass needle settles ${dir}. Search that sector of the sheet.`);
  sfx.hint();
  updateHud();
  drawOverlays();
}

function forgerStrikes() {
  state.forgerStamps++;
  state.forgerIdleFor = 0;
  state.timeLeft -= FORGER.timeCost;
  state.ink -= FORGER.inkCost;
  setMessage(`The Forger stamps the sheet himself (${state.forgerStamps}/${FORGER.maxStamps}): ` +
    `−${FORGER.timeCost}s, −${FORGER.inkCost} ink. ${FORGER.taunts[state.forgerStamps - 1] || ''}`);
  sfx.forger();
  if (state.forgerStamps >= FORGER.maxStamps) {
    return endSheet(false, 'His third stamp lands. The forgery is ratified.');
  }
  if (state.ink <= 0) return endSheet(false, 'The ink ran dry with forgeries still standing.');
  if (state.timeLeft <= 0) return endSheet(false, 'Time. The copy goes to the seal unexamined.');
  updateHud();
  drawOverlays();
}

function huntRecord(finished) {
  const kinds = new Set(state.differences.filter(d => state.found.has(d.id)).map(d => d.kind));
  const times = state.findTimes;
  return {
    finished,
    timeLeft: Math.max(0, state.timeLeft),
    timeLeftFrac: state.timeStart ? Math.max(0, state.timeLeft) / state.timeStart : 0,
    inkLeftFrac: state.inkStart ? Math.max(0, state.ink) / state.inkStart : 0,
    wrong: state.wrong, hintsUsed: state.hintsUsed, loupeUses: state.loupeUses,
    firstFindAt: state.firstFindAt, bestStreak: state.bestStreak,
    kindsFound: kinds.size, forgerStamps: state.forgerStamps,
    maxGap: Math.max(state.maxGap, state.lastFindElapsed === null ? state.elapsed : state.elapsed - state.lastFindElapsed),
    halfFoundAtFrac: state.halfFoundAtFrac,
    lastFiveSpan: times.length >= 5 ? times[times.length - 1] - times[times.length - 5] : null,
  };
}

function endSheet(won, reason) {
  if (state.finished) return;
  state.finished = true;
  const record = huntRecord(won);
  let gambitLine = '';
  if (state.gambit) {
    const settled = settleGambit(state.gambit, record);
    const delta = settled ? state.gambit.reward : -state.gambit.penalty;
    state.score = Math.max(0, state.score + delta);
    gambitLine = settled
      ? `⚖ ${state.gambit.name} pays out: +${state.gambit.reward}. The seal was well judged.`
      : `⚖ ${state.gambit.name} is forfeit: −${state.gambit.penalty}. ${won ? 'The wager, not the hunt, was lost.' : 'An unfinished sheet settles no wager in your favour.'}`;
    if (settled) sfx.seal();
  }
  if (won) {
    const timeBonus = Math.round(Math.max(0, state.timeLeft) * 2 * state.mode.score);
    const inkBonus = Math.max(0, state.ink) * 10;
    state.score += timeBonus + inkBonus;
    const key = `${state.district}-${state.scene}`;
    const firstCertification = !ledger.certified[key];
    ledger.certified[key] = true;
    ledger.best[key] = Math.max(ledger.best[key] || 0, Math.round(state.score));
    ledger.sheetsWon++;
    ledger.totalScore += Math.round(state.score);
    if (!state.shotMode) saveLedger(ledger);
    els.endTitle.textContent = 'SHEET CERTIFIED';
    els.endDetail.textContent =
      `${reason} ${state.differences.length} forgeries found in ${fmtTime(state.elapsed)}, ` +
      `${state.wrong} false stamps, ${state.hintsUsed} hints. Time bonus +${timeBonus}, ink bonus +${inkBonus}. ` +
      `Sheet score ${Math.round(state.score)}${firstCertification ? ' — first certification of this sheet' : ''}. ` +
      `Ledger: ${Object.keys(ledger.certified).length}/768 sheets certified, ${ledger.totalScore} total.`;
    sfx.win();
  } else {
    els.endTitle.textContent = 'EXAMINATION FAILED';
    els.endDetail.textContent =
      `${reason} ${state.found.size}/${state.differences.length} forgeries found. ` +
      'The sheet stays in the atlas, uncertified, exactly as forged.';
    sfx.lose();
  }
  els.endGambit.textContent = gambitLine;
  const certified = Object.keys(ledger.certified).length;
  els.endStats.innerHTML =
    `<div><span>FOUND</span><b>${state.found.size}/${state.differences.length}</b></div>` +
    `<div><span>TIME</span><b>${fmtTime(state.elapsed)}</b></div>` +
    `<div><span>FALSE</span><b>${state.wrong}</b></div>` +
    `<div><span>SCORE</span><b>${Math.round(state.score)}</b></div>`;
  els.ledgerLabel.textContent = `ATLAS LEDGER · ${certified}/768 sheets certified`;
  els.ledgerFill.style.width = `${(certified / 768) * 100}%`;
  els.end.hidden = false;
  setMessage(reason);
  updateHud();
  drawOverlays();
  updateDistrictNav();
}

// --- Overlays: gold rings, wrong stamps, hint sector, crosshair, night ---
function drawOverlays() {
  for (const canvas of [els.overlayA, els.overlayB]) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, PANEL, PANEL);
    if (state.mode.nightDesk && !state.finished) {
      ctx.fillStyle = 'rgba(12,8,20,0.72)';
      ctx.fillRect(0, 0, PANEL, PANEL);
      const focus = state.loupePos || state.crosshair;
      ctx.globalCompositeOperation = 'destination-out';
      const grad = ctx.createRadialGradient(focus.x, focus.y, 40, focus.x, focus.y, 190);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(focus.x, focus.y, 190, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    // Hint sector: a compass ring over the 3x3 sector, never the spot.
    if (state.hintMark && state.elapsed < state.hintMark.until) {
      const h = state.hintMark;
      const pulse = 72 + Math.sin(state.elapsed * 5) * 4;
      ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 3.5; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(h.x, h.y, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (h.tx !== undefined) { // needle tick toward the forgery's bearing
        const a = Math.atan2(h.ty - h.y, h.tx - h.x);
        ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(h.x + Math.cos(a) * 30, h.y + Math.sin(a) * 30);
        ctx.lineTo(h.x + Math.cos(a) * (pulse - 6), h.y + Math.sin(a) * (pulse - 6));
        ctx.stroke();
      }
      drawCompass(ctx, h.x, h.y, 24, state.sheet.district.ink);
    }
    // Found: a gold seal ring on both sheets.
    for (const diff of state.differences) {
      if (!state.found.has(diff.id)) continue;
      let alpha = 1;
      if (state.mode.fadeMarks) {
        const age = state.elapsed - (state.foundAt.get(diff.id) || 0);
        alpha = clamp(1 - Math.max(0, age - state.mode.fadeMarks) / 8, 0.12, 1);
      }
      // The seal lands: ring pops from wide to settled, points float up.
      const fx = state.foundFx.get(diff.id);
      const fxAge = fx ? state.elapsed - fx.at : 99;
      const pop = fxAge < 0.45 ? 1 + (1 - fxAge / 0.45) ** 2 * 0.55 : 1;
      ctx.globalAlpha = alpha * 0.16; ctx.fillStyle = '#fff6d8';
      ctx.beginPath(); ctx.arc(diff.x, diff.y, 30 * pop, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = '#fff3cf'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, 30 * pop, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#c9930a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, 30 * pop, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#5f4300'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(diff.x, diff.y, 34.5 * pop, 0, Math.PI * 2); ctx.stroke();
      if (fx && fxAge < 1.1) {
        ctx.globalAlpha = alpha * (1 - fxAge / 1.1);
        ctx.fillStyle = '#7a5c00'; ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(`+${fx.points}`, diff.x, diff.y - 38 - fxAge * 26);
        ctx.globalAlpha = alpha;
      }
      // Numbered wax badge, tied to the evidence log order; flipped to
      // whichever side keeps it inside the sheet and off the legend.
      const order = [...state.found].indexOf(diff.id) + 1;
      const bx = diff.x > PANEL - 90 ? diff.x - 27 : diff.x + 27;
      const by = diff.y > PANEL - 110 ? diff.y - 30 : diff.y - 27;
      ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(diff.x, diff.y); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#a63d2a'; ctx.strokeStyle = '#f7edd6'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(bx, by, 13.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f7edd6'; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(String(order), bx, by + 4.5);
      ctx.globalAlpha = 1;
    }
    // Wrong stamps fade like wet ink drying.
    for (const mark of state.wrongMarks) {
      const age = state.elapsed - mark.at;
      if (age > 6) continue;
      ctx.globalAlpha = clamp(1 - age / 6, 0, 1) * 0.9;
      ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mark.x - 15, mark.y - 15); ctx.lineTo(mark.x + 15, mark.y + 15);
      ctx.moveTo(mark.x + 15, mark.y - 15); ctx.lineTo(mark.x - 15, mark.y + 15);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // The forger's stamps, wax-red in the margin.
    for (let i = 0; i < state.forgerStamps; i++) {
      ctx.save();
      ctx.translate(636, 596 + i * 0); ctx.rotate(-0.22);
      ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(i * -46, 0, 21, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#a63d2a'; ctx.font = '700 9px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('FORGED', i * -46, -1);
      ctx.fillText('✦ F.C.', i * -46, 10);
      ctx.restore();
    }
    if (state.crosshairVisible && !state.finished) {
      const { x, y } = state.crosshair;
      ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 28, y); ctx.lineTo(x - 9, y); ctx.moveTo(x + 9, y); ctx.lineTo(x + 28, y);
      ctx.moveTo(x, y - 28); ctx.lineTo(x, y - 9); ctx.moveTo(x, y + 9); ctx.lineTo(x, y + 28);
      ctx.stroke();
    }
  }
}

// --- Input ---
function panelPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL,
    y: ((event.clientY - rect.top) / rect.height) * PANEL,
    rect,
  };
}

for (const canvas of [els.canvasA, els.canvasB]) {
  canvas.addEventListener('pointerdown', (event) => {
    const p = panelPoint(event, canvas);
    state.crosshair = { x: p.x, y: p.y };
    stampAt(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = panelPoint(event, canvas);
    state.crosshair = { x: p.x, y: p.y };
    state.loupePos = { x: p.x, y: p.y };
    if (state.loupeOn) showLoupe(canvas, p, event);
    if (state.mode.nightDesk) drawOverlays();
  });
  canvas.addEventListener('pointerleave', () => { els.loupe.hidden = true; });
}

function showLoupe(sourceCanvas, p, event) {
  const loupe = els.loupe;
  loupe.hidden = false;
  const panelsRect = $('panels').getBoundingClientRect();
  const S = 216, C = S / 2;
  loupe.style.left = `${event.clientX - panelsRect.left - C}px`;
  loupe.style.top = `${event.clientY - panelsRect.top - C}px`;
  const ctx = loupe.getContext('2d');
  const zoom = 2.3, view = S / zoom;
  ctx.fillStyle = '#efe3c2';
  ctx.fillRect(0, 0, S, S);
  ctx.drawImage(sourceCanvas, p.x - view / 2, p.y - view / 2, view, view, 0, 0, S, S);
  const overlay = sourceCanvas === els.canvasA ? els.overlayA : els.overlayB;
  ctx.drawImage(overlay, p.x - view / 2, p.y - view / 2, view, view, 0, 0, S, S);
  ctx.strokeStyle = '#a63d2a'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(C, C, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(C - 34, C); ctx.lineTo(C - 10, C);
  ctx.moveTo(C + 10, C); ctx.lineTo(C + 34, C);
  ctx.moveTo(C, C - 34); ctx.lineTo(C, C - 10);
  ctx.moveTo(C, C + 10); ctx.lineTo(C, C + 34);
  ctx.stroke();
}

function toggleLoupe() {
  state.loupeOn = !state.loupeOn;
  if (state.loupeOn) state.loupeUses++;
  else els.loupe.hidden = true;
  updateHud();
}

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'a') return toggleAtlas();
  if (key === '?') return toggleHelp();
  if (!els.atlas.hidden || !els.help.hidden) {
    if (key === 'escape') { els.atlas.hidden = true; els.help.hidden = true; }
    return;
  }
  const step = event.shiftKey ? 4 : 20;
  if (key.startsWith('arrow')) {
    event.preventDefault();
    state.crosshairVisible = true;
    if (key === 'arrowleft') state.crosshair.x -= step;
    if (key === 'arrowright') state.crosshair.x += step;
    if (key === 'arrowup') state.crosshair.y -= step;
    if (key === 'arrowdown') state.crosshair.y += step;
    state.crosshair.x = clamp(state.crosshair.x, 0, PANEL);
    state.crosshair.y = clamp(state.crosshair.y, 0, PANEL);
    drawOverlays();
  } else if (key === 'enter' || key === ' ') {
    event.preventDefault();
    state.crosshairVisible = true;
    stampAt(state.crosshair.x, state.crosshair.y);
  } else if (key === 'h') useHint();
  else if (key === 'l') toggleLoupe();
  else if (key === 'n') nextSheet();
  else if (key === 'p') prevSheet();
});

function nextSheet() {
  const idx = sceneIndexOf(state.district, state.scene);
  const next = (idx + 1) % (DISTRICTS.length * SCENES_PER_DISTRICT);
  startSheet(Math.floor(next / SCENES_PER_DISTRICT), next % SCENES_PER_DISTRICT);
}
function prevSheet() {
  const idx = sceneIndexOf(state.district, state.scene);
  const prev = (idx + DISTRICTS.length * SCENES_PER_DISTRICT - 1) % (DISTRICTS.length * SCENES_PER_DISTRICT);
  startSheet(Math.floor(prev / SCENES_PER_DISTRICT), prev % SCENES_PER_DISTRICT);
}

// --- Clock ---
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(0.5, (now - lastTick) / 1000);
  lastTick = now;
  if (!state.started || state.finished || state.frozen) return;
  if (!els.atlas.hidden || !els.help.hidden) return; // reading pauses the desk
  state.elapsed += dt;
  state.timeLeft -= dt;
  if (state.mode.forgerIdle > 0) {
    state.forgerIdleFor += dt;
    if (state.forgerIdleFor >= state.mode.forgerIdle) forgerStrikes();
  }
  if (state.timeLeft <= 10.5 && state.timeLeft > 0 && Math.abs(state.timeLeft - Math.round(state.timeLeft)) < dt / 2) sfx.tick();
  if (state.timeLeft <= 0) return endSheet(false, 'Time. The copy goes to the seal unexamined.');
  updateHud();
  if (state.hintMark || state.wrongMarks.length || state.mode.fadeMarks ||
      [...state.foundFx.values()].some(f => state.elapsed - f.at < 1.15)) drawOverlays();
}, 100);

// --- Atlas & help ---
function toggleAtlas(force) {
  const show = force !== undefined ? force : els.atlas.hidden;
  els.atlas.hidden = !show;
  if (show) {
    buildAtlas(els.atlasGrid, els.atlasSummary, ledger,
      { district: state.district, scene: state.scene },
      (d, s) => { els.atlas.hidden = true; startSheet(d, s); });
  }
}
function toggleHelp(force) {
  const show = force !== undefined ? force : els.help.hidden;
  els.help.hidden = !show;
  if (show && !els.helpBody.innerHTML) buildHelp();
}

function buildHelp() {
  const kinds = DIFFERENCE_KINDS.map(k =>
    `<tr><td><b>${k.name}</b></td><td>${k.tell}</td></tr>`).join('');
  const modes = MODES.map(m =>
    `<tr><td><b>${m.name}</b></td><td>${m.rule}</td><td>×${m.score}</td></tr>`).join('');
  const gambits = GAMBITS.map(g =>
    `<tr><td><b>${g.name}</b></td><td>${g.wager}</td><td>+${g.reward} / −${g.penalty}</td></tr>`).join('');
  els.helpBody.innerHTML = `
    <p>The imperial capital is surveyed in <b>48 districts</b> of <b>16 sheets</b> each —
    <b>768 sheets</b> in the atlas. Somewhere between the survey office and the seal,
    the Forger Cartographer alters every copy: <b>15,360 forged differences</b> in all,
    14 on the first sheet rising to 26 on the last. You are the examiner. Stamp every
    place where Sheet B lies about Sheet A, before time, ink, or his third stamp ends you.</p>
    <h3>THE EIGHT FORGERIES</h3>
    <table><tr><th>Kind</th><th>The tell</th></tr>${kinds}</table>
    <p>Every sheet carries all eight kinds, balanced. A compass hint names the sector
    and direction of the nearest unfound forgery, never the exact spot. The loupe
    magnifies either sheet. Wrong stamps cost ink and time.</p>
    <h3>THE FORGER CARTOGRAPHER</h3>
    <p>Idle too long and he stamps the sheet himself, in wax, in the margin:
    −${FORGER.timeCost} seconds, −${FORGER.inkCost} ink, and a taunt. Three of his stamps ratify the
    forgery and the examination fails. The red bar is his patience running out.</p>
    <h3>TWENTY-FOUR EXAMINATION MODES</h3>
    <table><tr><th>Mode</th><th>Rule</th><th>Score</th></tr>${modes}</table>
    <h3>THIRTY-SIX SEAL GAMBITS</h3>
    <p>Seal one wager before the hunt. It settles at the end of the sheet, paid or
    forfeit in full view. An unfinished sheet settles no wager in your favour.</p>
    <table><tr><th>Gambit</th><th>Wager</th><th>Reward / penalty</th></tr>${gambits}</table>
    <h3>KEYS</h3>
    <p>Arrows move the crosshair (Shift for fine steps), Enter stamps, H compass hint,
    L loupe, A atlas, N/P next and previous sheet, ? this handbook. Touch works on
    either sheet. Progress is kept in your ledger on this machine.</p>`;
}

// --- Controls wiring ---
function fillSelects() {
  els.modeSelect.innerHTML = '';
  for (const mode of MODES) {
    const opt = document.createElement('option');
    opt.value = mode.id; opt.textContent = mode.name; opt.title = mode.rule;
    els.modeSelect.appendChild(opt);
  }
  els.modeSelect.value = state.mode.id;
  els.gambitSelect.innerHTML = '<option value="">No gambit</option>';
  for (const gambit of GAMBITS) {
    const opt = document.createElement('option');
    opt.value = gambit.id;
    opt.textContent = `${gambit.name} +${gambit.reward}/−${gambit.penalty}`;
    opt.title = gambit.wager;
    els.gambitSelect.appendChild(opt);
  }
  els.gambitSelect.value = state.gambit ? state.gambit.id : '';
}

els.modeSelect.addEventListener('change', () => {
  state.mode = MODES.find(m => m.id === els.modeSelect.value) || MODES[0];
  ledger.modeId = state.mode.id; saveLedger(ledger);
  startSheet(state.district, state.scene);
  setMessage(`${state.mode.name}: ${state.mode.rule}`);
});
els.gambitSelect.addEventListener('change', () => {
  state.gambit = GAMBITS.find(g => g.id === els.gambitSelect.value) || null;
  ledger.gambitId = state.gambit ? state.gambit.id : null; saveLedger(ledger);
  startSheet(state.district, state.scene);
});
$('btn-district-prev').addEventListener('click', () =>
  startSheet((state.district + DISTRICTS.length - 1) % DISTRICTS.length, state.scene));
$('btn-district-next').addEventListener('click', () =>
  startSheet((state.district + 1) % DISTRICTS.length, state.scene));
$('btn-hint').addEventListener('click', useHint);
$('btn-loupe').addEventListener('click', toggleLoupe);
$('btn-restart').addEventListener('click', () => startSheet(state.district, state.scene));
$('btn-atlas').addEventListener('click', () => toggleAtlas());
$('btn-atlas-close').addEventListener('click', () => toggleAtlas(false));
$('btn-end-atlas').addEventListener('click', () => { els.end.hidden = true; toggleAtlas(true); });
$('btn-help').addEventListener('click', () => toggleHelp());
$('btn-help-close').addEventListener('click', () => toggleHelp(false));
$('btn-next-sheet').addEventListener('click', nextSheet);
$('btn-retry-sheet').addEventListener('click', () => startSheet(state.district, state.scene));
const soundBtn = $('btn-sound');
function paintSound() {
  soundBtn.textContent = isMuted() ? 'Sound off' : 'Sound on';
  soundBtn.setAttribute('aria-pressed', String(isMuted()));
}
soundBtn.addEventListener('click', () => {
  setMuted(!isMuted());
  ledger.muted = isMuted(); saveLedger(ledger);
  paintSound();
});

// --- Screenshot staging (?shot=...) and audit hooks ---
// Real renders of the real game, staged mid-hunt for the dossier: the same
// startSheet/stampAt path a player uses, with the clock frozen.
function stageShot(params) {
  const shot = params.get('shot');
  if (!shot) return;
  const district = clamp(parseInt(params.get('district') || '4', 10), 0, DISTRICTS.length - 1);
  const scene = clamp(parseInt(params.get('scene') || '2', 10), 0, 15);
  state.shotMode = shot;
  if (shot === 'gambit' || shot === 'result') {
    state.mode = MODES.find(m => m.id === 'cartographers-duel');
    state.gambit = GAMBITS.find(g => g.id === 'grand-seal');
    els.modeSelect.value = state.mode.id;
    els.gambitSelect.value = state.gambit.id;
  }
  startSheet(district, scene);
  if (shot === 'result') {
    ledger.certified = {};
    for (let i = 0; i < 191; i++) ledger.certified[`${Math.floor(i / 16)}-${i % 16}`] = true;
    ledger.totalScore = 284500;
  }
  const foundCount = shot === 'result'
    ? state.differences.length
    : clamp(parseInt(params.get('found') || '9', 10), 0, state.differences.length - 4);
  state.elapsed = 96;
  // Stamp a spread of real differences through the real stamping path.
  const spread = state.differences.filter((_, i) => i % 2 === 0)
    .concat(state.differences.filter((_, i) => i % 2 === 1));
  for (let i = 0; i < foundCount; i++) {
    state.elapsed = 20 + i * 9;
    stampAt(spread[i].x, spread[i].y);
  }
  state.elapsed = 20 + foundCount * 9 + 14;
  state.timeLeft = state.timeStart - state.elapsed;
  state.frozen = true;
  if (shot === 'loupe') {
    state.loupeOn = true; state.loupeUses = 1;
    // Aim the loupe at a readable element (landmark, bridge, repainted
    // zone) near the sheet's heart, offset so it sits inside the glass.
    const priority = { landmark: 0, bridge: 60, zone: 120, road: 180, rail: 220, label: 260, contour: 300, legend: 600 };
    const central = state.differences.filter(d => !state.found.has(d.id) &&
      d.x > 170 && d.x < 550 && d.y > 190 && d.y < 540);
    const pool = central.length ? central : state.differences.filter(d => !state.found.has(d.id));
    const target = pool.slice()
      .sort((a, b) => (Math.hypot(a.x - 430, a.y - 360) + priority[a.kind]) -
                      (Math.hypot(b.x - 430, b.y - 360) + priority[b.kind]))[0];
    state.crosshair = { x: target.x - 34, y: target.y + 26 };
    state.shotHintTarget = pool.filter(d => d !== target)
      .sort((a, b) => Math.hypot(b.x - target.x, b.y - target.y) -
                      Math.hypot(a.x - target.x, a.y - target.y))[0] || target;
    state.crosshairVisible = true;
    useHintStaged();
    requestAnimationFrame(() => {
      const rect = els.canvasB.getBoundingClientRect();
      const clientX = rect.left + (state.crosshair.x / PANEL) * rect.width;
      const clientY = rect.top + (state.crosshair.y / PANEL) * rect.height;
      showLoupe(els.canvasB, state.crosshair, { clientX, clientY });
    });
  }
  if (shot === 'gambit') {
    state.forgerStamps = 1;
    state.forgerIdleFor = state.mode.forgerIdle * 0.72;
    state.wrongMarks.push({ x: 210, y: 300, at: state.elapsed - 1 });
    setMessage(`The Forger stamps the sheet himself (1/${FORGER.maxStamps}): −${FORGER.timeCost}s, −${FORGER.inkCost} ink. ${FORGER.taunts[0]}`);
  }
  if (shot === 'atlas') toggleAtlas(true);
  updateHud();
  drawOverlays();
}

function useHintStaged() {
  state.hintsLeft = Math.max(0, state.hintsLeft - 1);
  state.hintsUsed = 1;
  const target = state.shotHintTarget ||
    state.differences.find(d => !state.found.has(d.id));
  const sectorX = clamp(Math.floor(target.x / (PANEL / 3)), 0, 2);
  const sectorY = clamp(Math.floor(target.y / (PANEL / 3)), 0, 2);
  state.hintMark = { x: (sectorX + 0.5) * (PANEL / 3), y: (sectorY + 0.5) * (PANEL / 3),
    until: state.elapsed + 60, tx: target.x, ty: target.y };
  const dirs = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const dir = dirs[Math.round(((Math.atan2(target.y - state.crosshair.y, target.x - state.crosshair.x) * 180 / Math.PI) + 360) % 360 / 45) % 8];
  setMessage(`The compass needle settles ${dir}. Search that sector of the sheet.`);
}

fillSelects();
paintSound();
startSheet(state.district, state.scene);
stageShot(new URLSearchParams(location.search));

// Exposed for the offline audit (pixel fairness over all 768 sheets) and
// for players who read source. No gameplay depends on it.
window.__CE__ = {
  state, startSheet, stampAt, useHint, toggleAtlas, huntRecord,
  generateSheet, forgeDifferences, alterationMap, renderSheet,
  DISTRICTS, MODES, GAMBITS, DIFFERENCE_KINDS, auditAllSheets,
};
