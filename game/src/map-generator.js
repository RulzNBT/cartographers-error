// map-generator.js — builds one survey sheet as data: city blocks and their
// buildings, avenues, a river/canal/harbour, a railway, contour hills,
// landmarks, street labels, bridges and a legend. The model is pure data
// (no drawing), generated from the sheet seed, so both panels render the
// identical city and the forger's alterations are applied as data too.

import { makeRng, hashSeed } from './rng.js';
import { DISTRICTS } from './districts.js';

export const PANEL = 720;
export const MAP = { x0: 30, y0: 78, x1: 690, y1: 640 };
export const LEGEND = { x0: 30, y0: 652, x1: 690, y1: 702 };

const ZONE_KINDS = ['houses', 'houses', 'houses', 'shops', 'works', 'civic', 'park', 'houses', 'shops', 'yard'];

export function generateSheet(districtIndex, sceneIndex) {
  const district = DISTRICTS[districtIndex];
  const rng = makeRng(hashSeed(districtIndex + 1, sceneIndex + 1, 0xc0ffee));
  const density = 0.55 + (districtIndex / 47) * 0.45; // later districts denser

  // Avenue grid: jittered verticals and horizontals.
  const cols = 6, rows = 5;
  const vx = [], hy = [];
  for (let i = 0; i <= cols; i++) vx.push(MAP.x0 + (i / cols) * (MAP.x1 - MAP.x0) + (i > 0 && i < cols ? rng.range(-16, 16) : 0));
  for (let i = 0; i <= rows; i++) hy.push(MAP.y0 + (i / rows) * (MAP.y1 - MAP.y0) + (i > 0 && i < rows ? rng.range(-14, 14) : 0));

  // City blocks between avenues, each with a zone and building footprints.
  const blocks = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = vx[c] + 9, y = hy[r] + 9, w = vx[c + 1] - vx[c] - 18, h = hy[r + 1] - hy[r] - 18;
    const zone = rng.pick(ZONE_KINDS);
    // Buildings as street-frontage terraces: surveyed rows facing the
    // avenues around a courtyard, not confetti scattered over the block.
    // Later districts fill more of their frontage (density).
    const buildings = [];
    const fill = 0.62 + density * 0.38;
    const terraceRow = (horizontal, fixed, from, to, depth) => {
      let cursor = from;
      while (cursor < to - 9) {
        const len = Math.min(rng.range(27, 42), to - cursor);
        if (rng.chance(fill)) {
          buildings.push(horizontal
            ? { x: cursor, y: fixed, w: len - 1.5, h: depth, tone: rng.next() }
            : { x: fixed, y: cursor, w: depth, h: len - 1.5, tone: rng.next() });
        }
        cursor += len + rng.range(0.5, 2.5);
      }
    };
    if (zone === 'park') {
      buildings.push({ x: x + 6, y: y + 6, w: 24, h: 16, tone: rng.next() });
      buildings.push({ x: x + w - 30, y: y + h - 22, w: 24, h: 16, tone: rng.next() });
    } else {
      terraceRow(true, y + 4, x + 4, x + w - 4, rng.range(20, 24));
      terraceRow(true, y + h - 4 - 22, x + 4, x + w - 4, rng.range(20, 24));
      terraceRow(false, x + 4, y + 27, y + h - 27, rng.range(20, 24));
      terraceRow(false, x + w - 4 - 22, y + 27, y + h - 27, rng.range(20, 24));
      // A larger hall in the courtyard of civic/works/shops blocks.
      if (zone === 'civic' || zone === 'works' || zone === 'shops') {
        buildings.push({ x: x + w / 2 - rng.range(17, 23), y: y + h / 2 - rng.range(11, 15),
          w: rng.range(34, 46), h: rng.range(22, 30), tone: rng.next(), hall: true });
      } else if (rng.chance(0.6)) { // mews cottages behind the frontage
        for (let i = 0; i < 2; i++) buildings.push({
          x: x + rng.range(20, Math.max(21, w - 34)), y: y + rng.range(20, Math.max(21, h - 32)),
          w: rng.range(16, 22), h: rng.range(13, 18), tone: rng.next() });
      }
    }
    const trees = [];
    if (zone === 'park') for (let i = 0; i < 5; i++) trees.push({ x: x + rng.range(10, w - 10), y: y + rng.range(10, h - 10), r: rng.range(9, 13) });

    blocks.push({ id: `block-${r}-${c}`, x, y, w, h, zone, tone: rng.int(0, 5), buildings, trees,
      cx: x + w / 2, cy: y + h / 2 });
  }

  // Water: a river/canal polyline crossing the sheet, or a harbour edge.
  // Even the dry districts carry the imperial aqueduct, so every sheet has
  // water, bridges, and something for the forger to erase.
  const waterKind = district.water === 'none' ? 'aqueduct' : district.water;
  const water = { kind: waterKind, points: [], width: waterKind === 'canal' ? 26 : waterKind === 'aqueduct' ? 17 : 38 };
  if (true) {
    const horizontal = rng.chance(0.6);
    const steps = 7;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      if (district.water === 'harbour') {
        water.points.push({ x: MAP.x0 + t * (MAP.x1 - MAP.x0), y: MAP.y1 - 52 - Math.sin(t * 5.2 + rng.range(0, 1)) * 20 - rng.range(0, 14) });
      } else if (horizontal) {
        water.points.push({ x: MAP.x0 - 10 + t * (MAP.x1 - MAP.x0 + 20), y: MAP.y0 + (0.3 + rng.range(0, 0.4)) * (MAP.y1 - MAP.y0) + Math.sin(t * 6 + rng.range(0, 2)) * 26 });
      } else {
        water.points.push({ x: MAP.x0 + (0.3 + rng.range(0, 0.4)) * (MAP.x1 - MAP.x0) + Math.sin(t * 6 + rng.range(0, 2)) * 26, y: MAP.y0 - 10 + t * (MAP.y1 - MAP.y0 + 20) });
      }
    }
    water.horizontal = district.water === 'harbour' ? true : horizontal;
  }

  // Bridges where avenues cross the water (seven, spaced along it).
  const bridges = [];
  if (water.points.length) {
    for (let i = 0; i < 7; i++) {
      const t = 0.08 + i * 0.14 + rng.range(-0.02, 0.02);
      const p = pointAlong(water.points, t);
      bridges.push({ id: `bridge-${i}`, x: p.x, y: p.y, angle: p.angle + Math.PI / 2, len: water.width + 30 });
    }
  }

  // Railway: a sweeping curve with stations, drawn with sleepers.
  const rail = { points: [], stations: [] };
  if (district.rail > 0) {
    const yBase = rng.range(0.25, 0.75);
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      rail.points.push({ x: MAP.x0 - 8 + t * (MAP.x1 - MAP.x0 + 16),
        y: MAP.y0 + yBase * (MAP.y1 - MAP.y0) + Math.sin(t * 3.4 + rng.range(0, 1)) * 60 * district.rail });
    }
    for (let i = 0; i < 3; i++) {
      const p = pointAlong(rail.points, 0.22 + i * 0.28);
      rail.stations.push({ id: `station-${i}`, x: p.x, y: p.y });
    }
  }

  // Contour hills: three or four ringed summits.
  const hills = [];
  const hillCount = rng.int(3, 4);
  for (let i = 0; i < hillCount; i++) {
    hills.push({ id: `hill-${i}`, x: rng.range(MAP.x0 + 90, MAP.x1 - 90), y: rng.range(MAP.y0 + 80, MAP.y1 - 80),
      rings: 4, r0: rng.range(14, 20), squash: rng.range(0.72, 0.95), rot: rng.range(0, Math.PI) });
  }

  // Landmarks on chosen blocks, each with an icon glyph.
  const glyphs = ['tower', 'dome', 'spire', 'wheel', 'anchor', 'signal', 'lock', 'fountain', 'mask', 'seal', 'stall', 'shaft'];
  const shuffledBlocks = rng.shuffle(blocks.filter(b => b.zone !== 'park'));
  const landmarks = district.landmarks.map((name, i) => {
    const b = shuffledBlocks[i % shuffledBlocks.length];
    return { id: `landmark-${i}`, name, glyph: i === 0 ? district.glyph : glyphs[(i * 5 + districtIndex) % glyphs.length],
      x: b.cx + rng.range(-14, 14), y: b.cy + rng.range(-12, 12) };
  });

  // Street labels along avenues plus the district name across the sheet.
  const labels = [];
  const streetNames = rng.shuffle(district.streets);
  for (let i = 0; i < 6; i++) {
    const vertical = i % 2 === 0;
    labels.push({ id: `label-${i}`, text: `${streetNames[i]} ${vertical ? 'Street' : 'Row'}`,
      x: vertical ? vx[1 + (i % 5)] - 7 : rng.range(MAP.x0 + 100, MAP.x1 - 100),
      y: vertical ? rng.range(MAP.y0 + 100, MAP.y1 - 100) : hy[1 + (i % 4)] + 17,
      angle: vertical ? -Math.PI / 2 : 0 });
  }
  for (let i = 0; i < 4; i++) {
    labels.push({ id: `label-${6 + i}`, text: `${streetNames[6 + i]} Lane`,
      x: rng.range(MAP.x0 + 100, MAP.x1 - 100), y: hy[1 + i] - 7, angle: 0 });
  }

  // No two street labels share an anchor: a swapped label must never hide
  // under its neighbour's plate.
  for (let i = 0; i < labels.length; i++) {
    for (let guard = 0; guard < 24; guard++) {
      const clash = labels.slice(0, i).some(o =>
        Math.hypot(labels[i].x - o.x, labels[i].y - o.y) < 78);
      if (!clash) break;
      labels[i].y += 34;
      if (labels[i].y > MAP.y1 - 40) { labels[i].y = MAP.y0 + 60 + (i * 37) % 120; labels[i].x += 46; }
      if (labels[i].x > MAP.x1 - 90) labels[i].x = MAP.x0 + 90 + (i * 53) % 140;
    }
  }

  // Legend: eight symbol entries along the bottom strip.
  const legendKinds = [
    ['road', 'Avenue'], ['rail', 'Railway'], ['water', 'Water'], ['bridge', 'Bridge'],
    ['park', 'Gardens'], ['contour', 'Contour'], ['landmark', 'Landmark'], ['works', 'Works'],
  ];
  const legend = legendKinds.map(([symbol, text], i) => ({
    id: `legend-${i}`, symbol, text,
    x: LEGEND.x0 + 14 + i * ((LEGEND.x1 - LEGEND.x0 - 20) / 8), y: (LEGEND.y0 + LEGEND.y1) / 2,
  }));

  // Road segments (between intersections) — candidates for a rerouted road.
  const roadSegments = [];
  for (let c = 1; c < cols; c++) for (let r = 0; r < rows; r++) {
    roadSegments.push({ id: `road-v-${c}-${r}`, x1: vx[c], y1: hy[r], x2: vx[c], y2: hy[r + 1],
      cx: vx[c], cy: (hy[r] + hy[r + 1]) / 2, vertical: true });
  }
  for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
    roadSegments.push({ id: `road-h-${r}-${c}`, x1: vx[c], y1: hy[r], x2: vx[c + 1], y2: hy[r],
      cx: (vx[c] + vx[c + 1]) / 2, cy: hy[r], vertical: false });
  }

  // Decorative glyphs of the district's trade, scattered on blocks.
  const decorations = [];
  for (let i = 0; i < 8; i++) {
    const b = rng.pick(blocks);
    decorations.push({ glyph: district.glyph, x: b.x + rng.range(8, Math.max(9, b.w - 8)),
      y: b.y + rng.range(8, Math.max(9, b.h - 8)), s: rng.range(0.7, 1.1) });
  }

  return { district, districtIndex, sceneIndex, vx, hy, blocks, water, bridges,
    rail, hills, landmarks, labels, legend, roadSegments, decorations, density };
}

export function pointAlong(points, t) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    segs.push(len); total += len;
  }
  let d = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const f = segs[i] ? Math.min(1, d / segs[i]) : 0;
      const a = points[i], b = points[i + 1];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f,
        angle: Math.atan2(b.y - a.y, b.x - a.x) };
    }
    d -= segs[i];
  }
  const last = points[points.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}
