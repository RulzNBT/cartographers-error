// atlas-view.js — the atlas page: all 48 districts as thumbnail sheets,
// each with its 16 survey sheets as clickable cells (768 in all). Certified
// sheets are marked from the ledger; clicking a cell opens that sheet.

import { DISTRICTS, SCENES_PER_DISTRICT, sceneName, differenceCount, sceneIndexOf } from './districts.js';
import { generateSheet } from './map-generator.js';
import { renderSheet } from './render-map.js';

export function buildAtlas(gridEl, summaryEl, ledger, current, onOpenSheet) {
  gridEl.innerHTML = '';
  let certifiedTotal = 0;
  DISTRICTS.forEach((district, d) => {
    const card = document.createElement('section');
    card.className = 'atlas-card' + (d === current.district ? ' current' : '');

    const thumb = document.createElement('canvas');
    thumb.width = 180; thumb.height = 148;
    thumb.setAttribute('aria-label', `Thumbnail sheet of ${district.name}`);
    const tctx = thumb.getContext('2d');
    // Uniform scale, cropped to the map itself: no squashed districts.
    tctx.scale(180 / 720, 180 / 720);
    tctx.translate(0, -64);
    renderSheet(tctx, generateSheet(d, 0), null, `DISTRICT ${d + 1}`);
    card.appendChild(thumb);

    const title = document.createElement('h3');
    title.textContent = `${d + 1}. ${district.name}`;
    card.appendChild(title);
    const epithet = document.createElement('p');
    epithet.className = 'epithet';
    epithet.textContent = district.epithet;
    card.appendChild(epithet);

    const cells = document.createElement('div');
    cells.className = 'atlas-cells';
    let certifiedHere = 0;
    for (let s = 0; s < SCENES_PER_DISTRICT; s++) {
      const key = `${d}-${s}`;
      const certified = Boolean(ledger.certified[key]);
      if (certified) { certifiedHere++; certifiedTotal++; }
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.textContent = certified ? `${s + 1}✓` : String(s + 1);
      cell.title = `${sceneName(d, s)} — ${differenceCount(sceneIndexOf(d, s))} differences`;
      cell.className = (certified ? 'certified ' : '') +
        (d === current.district && s === current.scene ? 'current' : '');
      cell.addEventListener('click', () => onOpenSheet(d, s));
      cells.appendChild(cell);
    }
    card.appendChild(cells);

    const foot = document.createElement('p');
    foot.className = 'atlas-foot';
    const first = differenceCount(sceneIndexOf(d, 0));
    const last = differenceCount(sceneIndexOf(d, SCENES_PER_DISTRICT - 1));
    foot.textContent = `${certifiedHere}/16 certified · ${first}–${last}`;
    card.appendChild(foot);
    gridEl.appendChild(card);
  });
  summaryEl.textContent =
    '48 districts · 768 sheets · 15,360 forged differences · ' +
    (certifiedTotal > 0
      ? `${certifiedTotal} sheet${certifiedTotal === 1 ? '' : 's'} certified in your ledger. `
      : 'your ledger tracks every certified sheet. ') +
    'Every cell opens its sheet.';
}
