// save.js — the examiner's ledger, kept in localStorage: which of the 576
// sheets are certified, the best score on each, total score, and settings.
// A corrupted or foreign ledger is detected and replaced, never trusted.

const KEY = 'cartographers-error-ledger-v1';

export function freshLedger() {
  return { version: 1, certified: {}, best: {}, totalScore: 0, sheetsWon: 0,
    modeId: 'imperial', gambitId: null, muted: false, district: 0, scene: 0 };
}

function isLedger(v) {
  return v && typeof v === 'object' && v.version === 1 &&
    v.certified && typeof v.certified === 'object' && !Array.isArray(v.certified) &&
    v.best && typeof v.best === 'object' &&
    Number.isFinite(v.totalScore) && Number.isFinite(v.sheetsWon);
}

export function loadLedger(storage = safeStorage()) {
  if (!storage) return freshLedger();
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return freshLedger();
    const parsed = JSON.parse(raw);
    if (!isLedger(parsed)) return freshLedger();
    return { ...freshLedger(), ...parsed };
  } catch {
    return freshLedger(); // corrupted JSON: start a clean ledger, keep playing
  }
}

export function saveLedger(ledger, storage = safeStorage()) {
  if (!storage) return false;
  try {
    storage.setItem(KEY, JSON.stringify(ledger));
    return true;
  } catch {
    return false; // quota or privacy mode: the game continues unsaved
  }
}

function safeStorage() {
  try {
    const s = window.localStorage;
    const probe = '__ce_probe__';
    s.setItem(probe, '1'); s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

export function certifiedCount(ledger) {
  return Object.keys(ledger.certified).length;
}
