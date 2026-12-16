// audit.js — the examiner audits himself. Renders both panels of every one
// of the 576 sheets and measures, pixel by pixel, that each forged
// difference really changes the copy inside its own ring, that nothing
// else changes anywhere, and that counts, kinds and spacing hold across
// the whole atlas. Run from the browser console: __CE__.auditAllSheets().

import { DISTRICT_COUNT, SCENES_PER_DISTRICT, sceneName } from './districts.js';
import { generateSheet, PANEL } from './map-generator.js';
import { forgeDifferences, alterationMap, DIFFERENCE_KINDS } from './differences.js';
import { renderSheet } from './render-map.js';

const CHANGE_THRESHOLD = 36; // per-channel delta that counts as changed ink
const MIN_CHANGED_PIXELS = 40; // inside a difference's ring

export async function auditAllSheets(onProgress = () => {}) {
  const canvasA = document.createElement('canvas');
  const canvasB = document.createElement('canvas');
  canvasA.width = canvasB.width = PANEL;
  canvasA.height = canvasB.height = PANEL;
  const ctxA = canvasA.getContext('2d', { willReadFrequently: true });
  const ctxB = canvasB.getContext('2d', { willReadFrequently: true });

  const report = {
    sheets: 0, differences: 0, names: new Set(),
    minChangedInRing: Infinity, weakest: null,
    maxChangedOutside: 0, worstOutside: null,
    kindTotals: Object.fromEntries(DIFFERENCE_KINDS.map(k => [k.id, 0])),
    minSpacing: Infinity, countRange: [Infinity, -Infinity],
    failures: [],
  };

  for (let d = 0; d < DISTRICT_COUNT; d++) {
    for (let s = 0; s < SCENES_PER_DISTRICT; s++) {
      const sheet = generateSheet(d, s);
      const { differences } = forgeDifferences(sheet);
      report.sheets++;
      report.differences += differences.length;
      report.names.add(sceneName(d, s));
      report.countRange[0] = Math.min(report.countRange[0], differences.length);
      report.countRange[1] = Math.max(report.countRange[1], differences.length);
      for (const diff of differences) report.kindTotals[diff.kind]++;
      for (let i = 0; i < differences.length; i++) {
        for (let j = i + 1; j < differences.length; j++) {
          const dist = Math.hypot(differences[i].x - differences[j].x,
            differences[i].y - differences[j].y);
          report.minSpacing = Math.min(report.minSpacing, dist);
        }
      }

      renderSheet(ctxA, sheet, null, 'A');
      renderSheet(ctxB, sheet, alterationMap(differences), 'A');
      const imgA = ctxA.getImageData(0, 0, PANEL, PANEL);
      const imgB = ctxB.getImageData(0, 0, PANEL, PANEL);
      const a = imgA.data, b = imgB.data;
      const a32 = new Uint32Array(imgA.data.buffer);
      const b32 = new Uint32Array(imgB.data.buffer);

      // Changed-pixel map, then attribute each changed pixel to a ring.
      const inRing = new Array(differences.length).fill(0);
      let outside = 0;
      for (let y = 0; y < PANEL; y++) {
        for (let x = 0; x < PANEL; x++) {
          const p = y * PANEL + x;
          if (a32[p] === b32[p]) continue; // identical ink, fast path
          const idx = p * 4;
          const delta = Math.max(
            Math.abs(a[idx] - b[idx]),
            Math.abs(a[idx + 1] - b[idx + 1]),
            Math.abs(a[idx + 2] - b[idx + 2]));
          if (delta <= CHANGE_THRESHOLD) continue;
          // Attribute to the nearest ring that contains the pixel.
          let bestI = -1, bestD = Infinity;
          for (let i = 0; i < differences.length; i++) {
            const diff = differences[i];
            const dx = x - diff.x, dy = y - diff.y;
            const d2 = dx * dx + dy * dy;
            const reach = diff.r + (diff.kind === 'contour' ? 36 : 18);
            if (d2 <= reach * reach && d2 < bestD) { bestD = d2; bestI = i; }
          }
          if (bestI >= 0) inRing[bestI]++; else outside++;
        }
      }
      differences.forEach((diff, i) => {
        if (inRing[i] < report.minChangedInRing) {
          report.minChangedInRing = inRing[i];
          report.weakest = { district: d, scene: s, kind: diff.kind, pixels: inRing[i] };
        }
        if (inRing[i] < MIN_CHANGED_PIXELS) {
          report.failures.push(
            `sheet ${d}/${s} ${diff.kind} at ${Math.round(diff.x)},${Math.round(diff.y)}: only ${inRing[i]} changed pixels`);
        }
      });
      if (outside > report.maxChangedOutside) {
        report.maxChangedOutside = outside;
        report.worstOutside = { district: d, scene: s, pixels: outside };
      }
      if (outside > 0) {
        report.failures.push(`sheet ${d}/${s}: ${outside} changed pixels outside every ring`);
      }
    }
    onProgress(d + 1, DISTRICT_COUNT);
    await new Promise(r => setTimeout(r, 0)); // keep the page alive
  }
  report.uniqueNames = report.names.size;
  delete report.names;
  return report;
}
