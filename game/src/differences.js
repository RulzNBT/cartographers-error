// differences.js — the forger's alterations. Eight semantic kinds of map
// change, balanced on every sheet, placed with measured spacing so no two
// hide inside each other. Each difference names the element it alters and
// carries the alteration as data; render-map.js applies it to the Suspect
// Copy only. The audit renders both panels and proves every difference
// changes real pixels inside its own ring and nothing changes outside.

import { makeRng, hashSeed, dist2 } from './rng.js';
import { differenceCount, sceneIndexOf } from './districts.js';
import { pointAlong } from './map-generator.js';

export const DIFFERENCE_KINDS = [
  { id: 'road', name: 'Road rerouted', tell: 'An avenue bends where no bend was surveyed.' },
  { id: 'bridge', name: 'Bridge erased', tell: 'A crossing the empire paid for is simply gone.' },
  { id: 'label', name: 'Label swapped', tell: 'A street answers to another street’s name.' },
  { id: 'landmark', name: 'Landmark altered', tell: 'The symbol over a landmark is not its own.' },
  { id: 'rail', name: 'Railway broken', tell: 'The line stops dead, buffers and all.' },
  { id: 'contour', name: 'Contour shifted', tell: 'A hill has moved, politely, sideways.' },
  { id: 'zone', name: 'Zone repainted', tell: 'A whole block changed its legal colour.' },
  { id: 'legend', name: 'Legend falsified', tell: 'The key lies about its own symbols.' },
];

const GLYPHS = ['tower', 'dome', 'spire', 'wheel', 'anchor', 'signal', 'lock', 'fountain', 'mask', 'seal', 'stall', 'shaft'];
const ZONE_REPAINTS = ['#a9c08a', '#c98a7a', '#8fa8c8', '#d9b45c', '#9a86b8', '#7fb5a3'];

function candidatesFor(kind, sheet, rng) {
  switch (kind) {
    case 'road':
      return sheet.roadSegments.map(s => ({ targetId: s.id, x: s.cx, y: s.cy,
        data: { jog: (rng.chance(0.5) ? 1 : -1) * 17, vertical: s.vertical } }));
    case 'bridge':
      return sheet.bridges.map(b => ({ targetId: b.id, x: b.x, y: b.y, data: {} }));
    case 'label':
      return sheet.labels.map(l => {
        const others = sheet.district.streets.filter(s => !l.text.startsWith(s));
        return { targetId: l.id, x: l.x, y: l.y,
          data: { newText: `${rng.pick(others)} ${l.text.split(' ').pop()}` } };
      });
    case 'landmark':
      return sheet.landmarks.map(m => ({ targetId: m.id, x: m.x, y: m.y,
        data: { newGlyph: rng.pick(GLYPHS.filter(g => g !== m.glyph)) } }));
    case 'rail': {
      const out = [];
      for (let i = 0; i < 14; i++) {
        const t = 0.06 + (i / 13) * 0.88;
        const p = pointAlong(sheet.rail.points, t);
        out.push({ targetId: `rail-gap-${i}`, x: p.x, y: p.y, data: { t } });
      }
      return out;
    }
    case 'contour': {
      const out = [];
      for (const hill of sheet.hills) for (let ring = 0; ring < hill.rings; ring++) {
        const a = rng.range(0, Math.PI * 2);
        const r = hill.r0 + ring * 15;
        out.push({ targetId: `${hill.id}-ring-${ring}`,
          x: hill.x + Math.cos(a) * r, y: hill.y + Math.sin(a) * r * hill.squash,
          data: { hillId: hill.id, ring, dx: rng.range(11, 16) * (rng.chance(0.5) ? 1 : -1),
            dy: rng.range(8, 13) * (rng.chance(0.5) ? 1 : -1) } });
      }
      return out;
    }
    case 'zone':
      return sheet.blocks.map(b => ({ targetId: b.id, x: b.cx, y: b.cy,
        data: { newFill: rng.pick(ZONE_REPAINTS) } }));
    case 'legend':
      return sheet.legend.map(l => {
        const others = sheet.legend.filter(o => o.symbol !== l.symbol);
        return { targetId: l.id, x: l.x + 12, y: l.y,
          data: { newSymbol: rng.pick(others).symbol } };
      });
    default:
      return [];
  }
}

// Balanced kind counts: every kind appears floor(n/8) or ceil(n/8) times.
export function kindCounts(n, rotate = 0) {
  const base = Math.floor(n / 8), extra = n % 8;
  return DIFFERENCE_KINDS.map((k, i) => ({
    kind: k.id,
    count: base + (((i - rotate) % 8 + 8) % 8 < extra ? 1 : 0),
  }));
}

export function forgeDifferences(sheet) {
  const { districtIndex, sceneIndex } = sheet;
  const total = differenceCount(sceneIndexOf(districtIndex, sceneIndex));
  const rng = makeRng(hashSeed(districtIndex + 1, sceneIndex + 1, 0xf0123e));
  const pools = new Map(DIFFERENCE_KINDS.map(k => [k.id, rng.shuffle(candidatesFor(k.id, sheet, rng))]));
  // Rotate which kinds get the extra one, sheet by sheet, so the atlas as a
  // whole stays balanced too.
  const rotate = sceneIndexOf(districtIndex, sceneIndex) % 8;
  const order = kindCounts(total, rotate);

  // Scarce pools first (bridges, legend entries, landmarks, labels), then
  // the plentiful ones; maximin choice keeps every ring clear of the rest.
  // If a spacing cannot be met, restart the whole placement tighter —
  // measured across the atlas, never assumed.
  const scarcity = ['bridge', 'legend', 'landmark', 'label', 'contour', 'rail', 'zone', 'road'];
  const orderedKinds = scarcity.filter(k => remainingCount(order, k) > 0);
  for (let attempt = 0; attempt < 48; attempt++) {
    const spacing = Math.max(34, 66 - attempt * 2);
    if (attempt > 0) {
      for (const [kind, pool] of pools) pools.set(kind, rng.shuffle(pool));
    }
    const chosen = [];
    const usedTargets = new Set();
    const pickFor = (kind) => {
      let best = null, bestScore = -1;
      for (const cand of pools.get(kind)) {
        if (usedTargets.has(cand.targetId)) continue;
        let nearest = Infinity;
        for (const c of chosen) nearest = Math.min(nearest, Math.sqrt(dist2(cand.x, cand.y, c.x, c.y)));
        if (nearest < spacing) continue;
        const score = Math.min(nearest, 150) + rng.range(0, 26);
        if (score > bestScore) { bestScore = score; best = cand; }
      }
      return best;
    };
    let complete = true;
    for (const kind of orderedKinds) {
      for (let n = 0; n < remainingCount(order, kind); n++) {
        const cand = pickFor(kind);
        if (!cand) { complete = false; break; }
        chosen.push({ id: `diff-${chosen.length}`, kind, x: cand.x, y: cand.y, r: 34,
          targetId: cand.targetId, data: cand.data });
        usedTargets.add(cand.targetId);
      }
      if (!complete) break;
    }
    if (complete) return { differences: chosen, total, spacingUsed: spacing };
  }
  throw new Error(`cannot place differences on ${districtIndex}/${sceneIndex}`);
}

function remainingCount(order, kind) {
  const entry = order.find(w => w.kind === kind);
  return entry ? entry.count : 0;
}

export function alterationMap(differences) {
  const map = new Map();
  for (const d of differences) map.set(d.targetId, d);
  return map;
}
