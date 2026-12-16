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
const ZONE_REPAINTS = ['#6f9e4a', '#c25e4a', '#4a6fc2', '#d9a441', '#8a5fc2', '#2f8a7a', '#b84a7a'];
// Click radius per kind: the ring must cover the element that changed,
// so stamping anywhere on the visible lie counts (nearest ring wins).
export const HIT_RADIUS = { road: 54, bridge: 54, label: 56, landmark: 40,
  rail: 50, contour: 70, zone: 68, legend: 44 };

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function colourDistance(a, b) {
  const [r1, g1, b1] = hexRgb(a), [r2, g2, b2] = hexRgb(b);
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

function candidatesFor(kind, sheet, rng) {
  switch (kind) {
    case 'road': {
      const waterSamples = [];
      for (let i = 0; i <= 40; i++) waterSamples.push(pointAlong(sheet.water.points, i / 40));
      const clearOfWater = (s) => waterSamples.every(p =>
        Math.hypot(p.x - s.cx, p.y - s.cy) > sheet.water.width / 2 + 30);
      return sheet.roadSegments.filter(clearOfWater).map(s => ({ targetId: s.id, x: s.cx, y: s.cy,
        data: { jog: (rng.chance(0.5) ? 1 : -1) * 19, vertical: s.vertical } }));
    }
    case 'bridge':
      return sheet.bridges.map(b => ({ targetId: b.id, x: b.x, y: b.y, data: {} }));
    case 'label': {
      // A foreign street name, not another street of this district: the
      // swapped label never duplicates a true label elsewhere on the sheet.
      const FOREIGN = ['Alderman', 'Bishop', 'Canal', 'Drovers', 'Elm', 'Foundry',
        'Granary', 'Holloway', 'Ironmonger', 'Jubilee', 'Kestrel', 'Limekiln',
        'Maltster', 'Nightingale', 'Ostler', 'Pinfold', 'Quarry', 'Ropemaker',
        'Saltpeter', 'Tannery', 'Underhill', 'Vintner', 'Woolpack', 'Yardley'];
      return sheet.labels.map(l => {
        const current = l.text.split(' ')[0];
        const others = FOREIGN.filter(s =>
          s !== current && s[0] !== current[0] && Math.abs(s.length - current.length) >= 2);
        const pool = others.length ? others : FOREIGN.filter(s => s !== current);
        return { targetId: l.id, x: l.x, y: l.y,
          data: { newText: `${rng.pick(pool)} ${l.text.split(' ').pop()}` } };
      });
    }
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
        // Candidate centres at and around the summit, so two altered rings
        // of one hill can still sit clear of each other. The alteration
        // itself: the ring is redrawn one contour-step wider or narrower.
        const offsets = [[0, 0], [24, 0], [-24, 0], [0, 19], [0, -19], [17, 13], [-17, -13]];
        for (const [ox, oy] of offsets) {
          out.push({ targetId: `${hill.id}-ring-${ring}`,
            x: hill.x + ox, y: hill.y + oy,
            data: { hillId: hill.id, ring, dr: (rng.chance(0.5) ? 1 : -1) * 16 } });
        }
      }
      return out;
    }
    case 'zone': {
      const ink = sheet.district.ink;
      return sheet.blocks.map(b => {
        const trueFill = b.zone === 'park' ? ink.park : ink.zones[b.tone];
        const newFill = ZONE_REPAINTS.reduce((best, c) =>
          colourDistance(c, trueFill) > colourDistance(best, trueFill) ? c : best);
        return { targetId: b.id, x: b.cx, y: b.cy, data: { newFill } };
      });
    }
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
  for (let attempt = 0; attempt < 80; attempt++) {
    const spacing = Math.max(30, 66 - attempt * 2);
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
        chosen.push({ id: `diff-${chosen.length}`, kind, x: cand.x, y: cand.y, r: HIT_RADIUS[kind],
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
