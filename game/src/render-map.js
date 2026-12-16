// render-map.js — draws one survey sheet onto a canvas. The same function
// draws the Imperial Survey (no alterations) and the Suspect Copy (the
// forger's alterations applied), so the two panels differ by exactly the
// forged elements and nothing else. Pure drawing: no state, no randomness.

import { PANEL, MAP, LEGEND, pointAlong } from './map-generator.js';

export function renderSheet(ctx, sheet, alterations, panelLabel) {
  const ink = sheet.district.ink;
  ctx.save();
  ctx.clearRect(0, 0, PANEL, PANEL);
  ctx.fillStyle = ink.paper;
  ctx.fillRect(0, 0, PANEL, PANEL);
  // Paper grain: fixed hatch so both panels share it identically.
  ctx.strokeStyle = ink.paperEdge;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.16;
  for (let x = -PANEL; x < PANEL; x += 72) {
    ctx.beginPath(); ctx.moveTo(x, PANEL); ctx.lineTo(x + PANEL, 0); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(PANEL/2,PANEL/2,PANEL*0.32,PANEL/2,PANEL/2,PANEL*0.74);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(58,38,16,0.09)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,PANEL,PANEL);

  drawBlocks(ctx, sheet, alterations);
  drawBoulevard(ctx, sheet);
  drawRoads(ctx, sheet, alterations);
  drawWater(ctx, sheet);
  drawRail(ctx, sheet, alterations);
  drawLandmarks(ctx, sheet, alterations);
  drawLabels(ctx, sheet, alterations);
  drawBridges(ctx, sheet, alterations);
  drawContours(ctx, sheet, alterations);
  drawDistrictWatermark(ctx, sheet);
  drawLegend(ctx, sheet, alterations);
  drawFrameAndCartouche(ctx, sheet, panelLabel);
  ctx.restore();
}

function drawBlocks(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  for (const b of sheet.blocks) {
    const alt = alterations?.get(b.id);
    ctx.fillStyle = b.zone === 'park' ? ink.park : ink.zones[b.tone];
    ctx.fillRect(b.x, b.y, b.w, b.h);
    if (alt) { // the repainted zone: wrong legal colour, hatched like fresh ink
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = alt.data.newFill;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 0.28; ctx.strokeStyle = alt.data.newFill; ctx.lineWidth = 2.2;
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      ctx.beginPath();
      for (let hx = b.x - b.h; hx < b.x + b.w; hx += 11) {
        ctx.moveTo(hx, b.y + b.h); ctx.lineTo(hx + b.h, b.y);
      }
      ctx.stroke(); ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = ink.roadCase;
    ctx.globalAlpha = 0.45; ctx.lineWidth = 1;
    ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);
    ctx.globalAlpha = 1;
    // Buildings as surveyed roofs: cast shadow, pitched ridge, annex wing,
    // courtyard notch — a roof plan, not confetti. Form derives from the
    // footprint itself so both panels draw the identical roof.
    for (const bd of b.buildings) {
      const w = bd.w, h = bd.h;
      const seed = Math.abs(Math.sin(bd.x * 12.9898 + bd.y * 78.233) * 43758.5453) % 1;
      ctx.fillStyle = ink.ink; ctx.globalAlpha = 0.16;
      ctx.fillRect(bd.x + 2.5, bd.y + 3, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink.roofs[Math.floor(bd.tone * ink.roofs.length) % ink.roofs.length];
      ctx.fillRect(bd.x, bd.y, w, h);
      if (bd.hall && seed > 0.4) ctx.fillRect(bd.x + w * 0.62, bd.y + h * 0.55, w * 0.5, h * 0.6); // annex wing
      ctx.globalAlpha = 0.48; ctx.strokeStyle = ink.ink; ctx.lineWidth = 0.8;
      ctx.strokeRect(bd.x + 0.5, bd.y + 0.5, w - 1, h - 1);
      ctx.globalAlpha = 0.5; ctx.strokeStyle = ink.paper; ctx.lineWidth = 1.1;
      ctx.beginPath(); // roof ridge + hips
      if (w >= h) { ctx.moveTo(bd.x + 2, bd.y + h / 2); ctx.lineTo(bd.x + w - 2, bd.y + h / 2);
        ctx.moveTo(bd.x + 2, bd.y + 2); ctx.lineTo(bd.x + 5, bd.y + h / 2);
        ctx.moveTo(bd.x + w - 2, bd.y + 2); ctx.lineTo(bd.x + w - 5, bd.y + h / 2); }
      else { ctx.moveTo(bd.x + w / 2, bd.y + 2); ctx.lineTo(bd.x + w / 2, bd.y + h - 2); }
      ctx.stroke();
      if (bd.hall && seed < 0.55) { ctx.globalAlpha = 0.85; ctx.fillStyle = ink.paper;
        ctx.fillRect(bd.x + w * 0.36, bd.y + h * 0.3, w * 0.28, h * 0.4); } // courtyard
      if (w > 24 && h > 16) { // chimney + dormer: inhabited roofs, not flat blocks
        ctx.globalAlpha = 0.9; ctx.fillStyle = ink.ink;
        ctx.fillRect(bd.x + w * (0.16 + seed * 0.55), bd.y + 3, 4, 6);
        ctx.fillStyle = ink.paper;
        ctx.fillRect(bd.x + w * (0.62 - seed * 0.3), bd.y + h * 0.58, 6, 4);
      }
    }
    ctx.globalAlpha = 1;
    // Back alleys quartering the block.
    ctx.strokeStyle = ink.paper; ctx.globalAlpha = 0.16; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w / 2, b.y + 3); ctx.lineTo(b.x + b.w / 2, b.y + b.h - 3);
    ctx.moveTo(b.x + 3, b.y + b.h / 2); ctx.lineTo(b.x + b.w - 3, b.y + b.h / 2);
    ctx.stroke(); ctx.globalAlpha = 1;
    drawDistrictDressing(ctx, sheet, b, ink);
    drawZoneMarks(ctx, b, ink);
    if (b.zone === 'park') { // gravel walks crossing at a fountain plaza
      ctx.strokeStyle = ink.paper; ctx.globalAlpha = 0.75; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(b.x + 4, b.cy); ctx.lineTo(b.x + b.w - 4, b.cy);
      ctx.moveTo(b.cx, b.y + 4); ctx.lineTo(b.cx, b.y + b.h - 4); ctx.stroke();
      ctx.globalAlpha = 1; ctx.fillStyle = ink.water;
      ctx.beginPath(); ctx.arc(b.cx, b.cy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.2; ctx.stroke();
    }
    for (const t of b.trees) {
      ctx.fillStyle = 'rgba(40,60,30,0.35)';
      ctx.beginPath(); ctx.arc(t.x + 2, t.y + 2.5, t.r * 1.25, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4e7038';
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r * 1.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6f9a52';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.35, t.y - t.r * 0.4, t.r * 0.75, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#8fb46a';
      ctx.beginPath(); ctx.arc(t.x - t.r * 0.5, t.y - t.r * 0.55, t.r * 0.38, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Trade glyphs of the district, stamped small on the blocks.
  ctx.fillStyle = ink.ink;
  sheet.decorations.forEach((d, i) => {
    if (i % 2) return;
    ctx.globalAlpha = 0.18;
    drawGlyph(ctx, d.glyph, d.x, d.y, 9 * d.s, ink.ink);
  });
  ctx.globalAlpha = 1;
}

// Each archetype dresses its courtyards differently, so the 48 districts
// do not share one skeleton: quay lines, sidings, spoil heaps, star
// circles, hedge knots... Drawn under roads/water/landmarks, identical on
// both sheets, deterministic from the block itself.
function drawDistrictDressing(ctx, sheet, b, ink) {
  if (b.zone === 'park') return;
  const seed = Math.abs(Math.sin(b.x * 3.7 + b.y * 9.1) * 24634.63) % 1;
  const cx = b.x + b.w * (0.3 + seed * 0.4), cy = b.y + b.h * (0.32 + ((seed * 7) % 1) * 0.36);
  ctx.save();
  ctx.strokeStyle = ink.ink; ctx.fillStyle = ink.ink;
  ctx.globalAlpha = 0.18; ctx.lineWidth = 1.2;
  switch (sheet.district.kind) {
    case 'harbour': case 'canal': // quay / towpath lines
      for (let i = -1; i <= 1; i++) { ctx.beginPath();
        ctx.moveTo(cx - 16, cy + i * 6); ctx.lineTo(cx + 16, cy + i * 6); ctx.stroke(); }
      break;
    case 'rail': case 'mill': // siding / leat parallels with sleepers
      ctx.beginPath(); ctx.moveTo(cx - 17, cy - 4); ctx.lineTo(cx + 17, cy - 4);
      ctx.moveTo(cx - 17, cy + 4); ctx.lineTo(cx + 17, cy + 4); ctx.stroke();
      for (let x = -14; x <= 14; x += 7) { ctx.beginPath();
        ctx.moveTo(cx + x, cy - 6); ctx.lineTo(cx + x, cy + 6); ctx.stroke(); }
      break;
    case 'market': case 'theatre': // stall / marquee dots in rows
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        ctx.beginPath(); ctx.arc(cx - 16 + c * 8, cy - 8 + r * 8, 1.7, 0, Math.PI * 2); ctx.fill(); }
      break;
    case 'fortress': // bastion diamond
      ctx.beginPath(); ctx.moveTo(cx, cy - 14); ctx.lineTo(cx + 14, cy);
      ctx.lineTo(cx, cy + 14); ctx.lineTo(cx - 14, cy); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'observatory': // star-chart circles
      for (const r of [5, 10, 15]) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx - 15, cy); ctx.lineTo(cx + 15, cy); ctx.stroke();
      break;
    case 'mine': // spoil-heap triangles
      for (const dx of [-11, 0, 11]) { ctx.beginPath();
        ctx.moveTo(cx + dx - 8, cy + 8); ctx.lineTo(cx + dx, cy - 8);
        ctx.lineTo(cx + dx + 8, cy + 8); ctx.closePath(); ctx.stroke(); }
      break;
    case 'garden': // hedge knot
      ctx.strokeRect(cx - 14, cy - 10, 28, 20); ctx.strokeRect(cx - 8, cy - 5, 16, 10);
      break;
    case 'university': // quadrangle
      ctx.strokeRect(cx - 15, cy - 11, 30, 22);
      ctx.beginPath(); ctx.moveTo(cx - 15, cy - 11); ctx.lineTo(cx + 15, cy + 11);
      ctx.moveTo(cx + 15, cy - 11); ctx.lineTo(cx - 15, cy + 11); ctx.stroke();
      break;
    case 'archive': // shelf lines
      for (let i = 0; i < 4; i++) { ctx.beginPath();
        ctx.moveTo(cx - 15, cy - 9 + i * 6); ctx.lineTo(cx + 15, cy - 9 + i * 6); ctx.stroke();
        ctx.fillRect(cx - 12 + ((seed * 13 + i * 7) % 18), cy - 12 + i * 6, 3, 5); }
      break;
    default: break;
  }
  ctx.restore();
}

function drawZoneMarks(ctx, b, ink) {
  ctx.save();
  ctx.strokeStyle = ink.ink; ctx.fillStyle = ink.ink; ctx.lineWidth = 1.3;
  ctx.globalAlpha = 0.38;
  if (b.zone === 'shops') { // striped awnings along the top edge
    for (let x = b.x + 4; x < b.x + b.w - 8; x += 11) {
      ctx.beginPath(); ctx.moveTo(x, b.y + 3); ctx.lineTo(x + 6, b.y + 9); ctx.lineTo(x + 11, b.y + 3); ctx.stroke();
    }
  } else if (b.zone === 'works') { // chimneys
    for (let i = 0; i < 3; i++) {
      const x = b.x + 10 + i * (b.w / 3.4);
      ctx.fillRect(x, b.y + 5, 5, 15);
      ctx.beginPath(); ctx.arc(x + 2.5, b.y + 2, 3.4, 0, Math.PI * 2); ctx.stroke();
    }
  } else if (b.zone === 'civic') { // pediment and columns
    ctx.beginPath();
    ctx.moveTo(b.cx - 20, b.y + 13); ctx.lineTo(b.cx, b.y + 4); ctx.lineTo(b.cx + 20, b.y + 13);
    ctx.closePath(); ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(b.cx + i * 8, b.y + 15); ctx.lineTo(b.cx + i * 8, b.y + 26); ctx.stroke();
    }
  } else if (b.zone === 'yard') { // stacked crates
    for (let i = 0; i < 5; i++) {
      ctx.strokeRect(b.x + 7 + (i % 3) * 13, b.y + b.h - 20 + Math.floor(i / 3) * 11, 10, 9);
    }
  }
  ctx.restore();
}

function drawContours(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  ctx.strokeStyle = ink.contour;
  for (const hill of sheet.hills) {
    for (let ring = 0; ring < hill.rings; ring++) {
      const alt = alterations?.get(`${hill.id}-ring-${ring}`);
      const cx = hill.x;
      const cy = hill.y;
      const r = Math.max(7, hill.r0 + ring * 13 + (alt ? alt.data.dr : 0));
      ctx.lineWidth = alt ? 4.2 : (ring === 0 ? 2.5 : 2.1);
      ctx.globalAlpha = alt ? 0.96 : 0.52;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * hill.squash, hill.rot, 0, Math.PI * 2);
      ctx.stroke();
      // Hachures on the outermost ring, the surveyor's signature.
      if (ring === hill.rings - 1) {
        ctx.globalAlpha = 0.32;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + hill.rot;
          const x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r * hill.squash;
          ctx.beginPath(); ctx.moveTo(x1, y1);
          ctx.lineTo(x1 + Math.cos(a) * 5, y1 + Math.sin(a) * 5); ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink.contour;
    ctx.beginPath(); ctx.arc(hill.x, hill.y, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'italic 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${118 + sheet.hills.indexOf(hill) * 37} ft`, hill.x, hill.y - 6);
  }
}

function roadPath(ctx, seg, jog) {
  ctx.beginPath();
  if (!jog) { ctx.moveTo(seg.x1, seg.y1); ctx.lineTo(seg.x2, seg.y2); return; }
  const mx = (seg.x1 + seg.x2) / 2, my = (seg.y1 + seg.y2) / 2;
  if (seg.vertical) {
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x1, my - 26); ctx.lineTo(seg.x1 + jog, my - 8);
    ctx.lineTo(seg.x1 + jog, my + 8); ctx.lineTo(seg.x1, my + 26);
    ctx.lineTo(seg.x2, seg.y2);
  } else {
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(mx - 26, seg.y1); ctx.lineTo(mx - 8, seg.y1 + jog);
    ctx.lineTo(mx + 8, seg.y1 + jog); ctx.lineTo(mx + 26, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
  }
}

// One grand diagonal boulevard per sheet, its bearing set by the district —
// breaks the avenue grid so no two districts share a skeleton.
function drawBoulevard(ctx, sheet) {
  const ink = sheet.district.ink;
  const a = (sheet.districtIndex % 6) * 0.42 - 1.05 + (sheet.sceneIndex % 3) * 0.13;
  const cx = PANEL / 2, cy = (MAP.y0 + MAP.y1) / 2, L = 520;
  const x1 = cx - Math.cos(a) * L, y1 = cy - Math.sin(a) * L;
  const x2 = cx + Math.cos(a) * L, y2 = cy + Math.sin(a) * L;
  ctx.save();
  ctx.beginPath(); ctx.rect(MAP.x0, MAP.y0, MAP.x1 - MAP.x0, MAP.y1 - MAP.y0); ctx.clip();
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink.roadCase; ctx.globalAlpha=0.55; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = ink.road; ctx.globalAlpha=0.82; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = ink.roadCase; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.2; ctx.setLineDash([9, 9]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]); ctx.globalAlpha = 1;
  // Plane trees down both kerbs.
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
    const nx = Math.cos(a + Math.PI / 2) * 12, ny = Math.sin(a + Math.PI / 2) * 12;
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = '#4e7038';
      ctx.beginPath(); ctx.arc(x + nx * sgn, y + ny * sgn, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7ba45c';
      ctx.beginPath(); ctx.arc(x + nx * sgn - 1.3, y + ny * sgn - 1.5, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Central plaza where the boulevard crosses the sheet's heart.
  ctx.fillStyle = ink.road; ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ink.water;
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.restore();
}

function drawRoads(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  const segs = [];
  for (let c = 0; c < sheet.vx.length; c++) for (let r = 0; r < sheet.hy.length - 1; r++) {
    segs.push({ id: `road-v-${c}-${r}`, x1: sheet.vx[c], y1: sheet.hy[r], x2: sheet.vx[c], y2: sheet.hy[r + 1], vertical: true });
  }
  for (let r = 0; r < sheet.hy.length; r++) for (let c = 0; c < sheet.vx.length - 1; c++) {
    segs.push({ id: `road-h-${r}-${c}`, x1: sheet.vx[c], y1: sheet.hy[r], x2: sheet.vx[c + 1], y2: sheet.hy[r], vertical: false });
  }
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass === 0 ? ink.roadCase : ink.road;
    ctx.lineWidth = pass === 0 ? 13 : 9;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const seg of segs) {
      const alt = alterations?.get(seg.id);
      roadPath(ctx, seg, alt ? alt.data.jog : 0);
      ctx.stroke();
    }
  }
  // Centre dashes on the avenues.
  ctx.strokeStyle = ink.roadCase;
  ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.setLineDash([7, 7]);
  for (const seg of segs) {
    const alt = alterations?.get(seg.id);
    roadPath(ctx, seg, alt ? alt.data.jog : 0);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

function drawRail(ctx, sheet, alterations) {
  if (!sheet.rail.points.length) return;
  const ink = sheet.district.ink;
  const gaps = [];
  if (alterations) for (const d of alterations.values()) if (d.kind === 'rail') gaps.push(d.data.t);
  const inGap = (t) => gaps.some(g => Math.abs(t - g) < 0.07);
  // Sleepers, then the twin rails as one surveyed line.
  ctx.strokeStyle = ink.rail;
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    if (inGap(t)) continue;
    const p = pointAlong(sheet.rail.points, t);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    ctx.lineWidth = 2.4; ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x - nx * 6, p.y - ny * 6); ctx.lineTo(p.x + nx * 6, p.y + ny * 6);
    ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.lineWidth = 2.6;
  let drawing = false;
  ctx.beginPath();
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const p = pointAlong(sheet.rail.points, t);
    if (inGap(t)) { drawing = false; continue; }
    if (!drawing) { ctx.moveTo(p.x, p.y); drawing = true; } else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  // Buffer stops where the forger broke the line.
  for (const g of gaps) {
    for (const edge of [g - 0.07, g + 0.07]) {
      const p = pointAlong(sheet.rail.points, edge);
      const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
      ctx.strokeStyle = ink.accent; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(p.x - nx * 11, p.y - ny * 11); ctx.lineTo(p.x + nx * 11, p.y + ny * 11);
      ctx.stroke();
    }
  }
  for (const st of sheet.rail.stations) {
    ctx.fillStyle = ink.paper;
    ctx.strokeStyle = ink.rail; ctx.lineWidth = 2;
    ctx.fillRect(st.x - 9, st.y - 6, 18, 12);
    ctx.strokeRect(st.x - 9, st.y - 6, 18, 12);
    ctx.fillStyle = ink.rail;
    ctx.beginPath(); ctx.arc(st.x, st.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, sheet) {
  const w = sheet.water;
  if (!w.points.length) return;
  const ink = sheet.district.ink;
  const trace = () => {
    ctx.beginPath();
    ctx.moveTo(w.points[0].x, w.points[0].y);
    for (let i = 1; i < w.points.length - 1; i++) {
      const mx = (w.points[i].x + w.points[i + 1].x) / 2;
      const my = (w.points[i].y + w.points[i + 1].y) / 2;
      ctx.quadraticCurveTo(w.points[i].x, w.points[i].y, mx, my);
    }
    ctx.lineTo(w.points[w.points.length - 1].x, w.points[w.points.length - 1].y);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = ink.waterDeep; ctx.lineWidth = w.width + 5; trace(); ctx.stroke();
  ctx.strokeStyle = ink.water; ctx.lineWidth = w.width; trace(); ctx.stroke();
  // Current marks along the flow.
  ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.38; ctx.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) {
    const p = pointAlong(w.points, (i + 0.5) / 8);
    const dx = Math.cos(p.angle) * 9, dy = Math.sin(p.angle) * 9;
    ctx.beginPath(); ctx.moveTo(p.x - dx, p.y - dy); ctx.lineTo(p.x + dx, p.y + dy); ctx.stroke();
  }
  ctx.globalAlpha = 0.36; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.3;
  for (let i = 0; i < 10; i++) { // wavelets off the centreline
    const p = pointAlong(w.points, (i + 0.5) / 10);
    const nx = Math.cos(p.angle + Math.PI / 2), ny = Math.sin(p.angle + Math.PI / 2);
    const off = ((i * 37) % 13) - 6;
    ctx.beginPath(); ctx.arc(p.x + nx * off, p.y + ny * off, 4.5, p.angle, p.angle + Math.PI); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const bt of [0.24, 0.58, 0.86]) { // moored barges, identical on both sheets
    const p = pointAlong(w.points, bt);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.fillStyle = ink.ink; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(-13, -3.4); ctx.lineTo(9, -3.4); ctx.lineTo(14, 0); ctx.lineTo(9, 3.4); ctx.lineTo(-13, 3.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ink.paper; ctx.fillRect(-7, -2, 9, 4);
    ctx.restore(); ctx.globalAlpha = 1;
  }
  if (w.kind === 'aqueduct') {
    ctx.fillStyle = ink.ink; ctx.font = 'italic 11px Georgia, serif'; ctx.textAlign = 'center';
    const p = pointAlong(w.points, 0.5);
    ctx.fillText('Imperial Aqueduct', p.x, p.y - w.width / 2 - 6);
  }
}

function drawBridges(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  for (const b of sheet.bridges) {
    if (alterations?.has(b.id)) { // erased: only the abutments remain
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
      ctx.fillStyle = ink.roadCase; ctx.strokeStyle = ink.ink; ctx.lineWidth = 2;
      for (const end of [-1, 1]) {
        ctx.fillRect(end * (b.len / 2) - (end > 0 ? 11 : 0), -11, 11, 22);
        ctx.strokeRect(end * (b.len / 2) - (end > 0 ? 11 : 0), -11, 11, 22);
        ctx.strokeStyle = ink.accent; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(end * (b.len / 2 - 11), -8); ctx.lineTo(end * (b.len / 2 - 2), 8);
        ctx.moveTo(end * (b.len / 2 - 11), 8); ctx.lineTo(end * (b.len / 2 - 2), -8);
        ctx.stroke(); ctx.strokeStyle = ink.ink; ctx.lineWidth = 2;
      }
      ctx.strokeStyle = ink.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-13, -9); ctx.lineTo(13, 9);
      ctx.moveTo(13, -9); ctx.lineTo(-13, 9);
      ctx.stroke();
      ctx.restore();
      continue;
    }
    ctx.save();
    ctx.translate(b.x, b.y); ctx.rotate(b.angle);
    ctx.fillStyle = 'rgba(30,20,10,0.45)';
    ctx.fillRect(-b.len / 2 + 3, -5, b.len, 16);
    ctx.fillStyle = ink.road;
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 2.6;
    ctx.fillRect(-b.len / 2, -8, b.len, 16);
    ctx.strokeRect(-b.len / 2, -8, b.len, 16);
    ctx.strokeStyle = ink.accent; ctx.lineWidth = 2.2;
    for (const side of [-8, 8]) {
      ctx.beginPath(); ctx.moveTo(-b.len / 2, side); ctx.lineTo(b.len / 2, side); ctx.stroke();
      for (let x = -b.len / 2 + 5; x < b.len / 2; x += 8) {
        ctx.beginPath(); ctx.moveTo(x, side); ctx.lineTo(x, side * 0.55); ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawLandmarks(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  for (const m of sheet.landmarks) {
    const alt = alterations?.get(m.id);
    ctx.fillStyle = ink.paper;
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.8;
    ctx.fillStyle='rgba(40,26,12,0.28)'; ctx.beginPath(); ctx.arc(m.x+2,m.y+3,26,0,Math.PI*2); ctx.fill(); ctx.fillStyle=ink.paper; ctx.beginPath(); ctx.arc(m.x, m.y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink.gold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(m.x, m.y, 21.5, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, alt ? alt.data.newGlyph : m.glyph, m.x, m.y, 31, ink.accent);
    ctx.textAlign = 'center';
    ctx.font = '700 11.5px Georgia, serif';
    if (ctx.measureText(m.name.toUpperCase()).width > 88) ctx.font = '700 9.5px Georgia, serif';
    const tw = Math.min(96, ctx.measureText(m.name.toUpperCase()).width);
    ctx.fillStyle = ink.paper; ctx.globalAlpha = 1;
    ctx.fillRect(m.x - tw / 2 - 4, m.y + 28, tw + 8, 16);
    ctx.globalAlpha = 1; ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 0.8;
    ctx.strokeRect(m.x - tw / 2 - 4, m.y + 28, tw + 8, 16);
    ctx.fillStyle = ink.ink;
    ctx.fillText(m.name.toUpperCase(), m.x, m.y + 40);
  }
}

function drawLabels(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  ctx.fillStyle = ink.ink;
  ctx.font = 'italic 700 17px Georgia, serif';
  ctx.textAlign = 'center';
  for (const l of sheet.labels) {
    const alt = alterations?.get(l.id);
    ctx.save();
    ctx.translate(l.x, l.y); ctx.rotate(l.angle);
    const text = alt ? alt.data.newText : l.text;
    const tw = ctx.measureText(text).width;
    ctx.globalAlpha = 0.78; ctx.fillStyle = ink.paper;
    ctx.beginPath(); ctx.roundRect(-tw / 2 - 5, -14, tw + 10, 19, 5); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = ink.ink;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }
}

function drawDistrictWatermark(ctx, sheet) {
  const ink = sheet.district.ink;
  ctx.save();
  ctx.translate(PANEL / 2, PANEL / 2 + 8);
  ctx.rotate(-0.16);
  ctx.fillStyle = ink.ink; ctx.globalAlpha = 0.04;
  ctx.font = '700 54px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(sheet.district.name.toUpperCase(), 0, 0);
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawLegendSymbol(ctx, symbol, x, y, ink) {
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  if (symbol === 'road') {
    ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
    ctx.strokeStyle = ink.road; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
  } else if (symbol === 'rail') {
    ctx.strokeStyle = ink.rail;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
    for (const dx of [-8, -3, 2, 7]) { ctx.beginPath(); ctx.moveTo(dx, -5); ctx.lineTo(dx, 5); ctx.stroke(); }
  } else if (symbol === 'water') {
    ctx.strokeStyle = ink.waterDeep; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-4, -5, 3, 1); ctx.quadraticCurveTo(7, 4, 11, 0); ctx.stroke();
  } else if (symbol === 'bridge') {
    ctx.strokeStyle = ink.ink;
    ctx.strokeRect(-11, -5, 22, 10);
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(11, 0); ctx.stroke();
  } else if (symbol === 'park') {
    ctx.fillStyle = ink.park; ctx.fillRect(-11, -7, 22, 14);
    ctx.fillStyle = '#5d7d43';
    ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (symbol === 'contour') {
    ctx.strokeStyle = ink.contour;
    for (const r of [4, 8]) { ctx.beginPath(); ctx.ellipse(0, 0, r + 3, r, 0, 0, Math.PI * 2); ctx.stroke(); }
  } else if (symbol === 'landmark') {
    ctx.strokeStyle = ink.ink;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, 'tower', 0, 0, 11, ink.accent);
  } else if (symbol === 'works') {
    ctx.fillStyle = ink.zones[4]; ctx.fillRect(-11, -7, 22, 14);
    ctx.fillStyle = ink.ink; ctx.globalAlpha = 0.55;
    ctx.fillRect(-7, -4, 6, 4); ctx.fillRect(2, 1, 6, 4);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawLegend(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.4;
  ctx.strokeRect(LEGEND.x0, LEGEND.y0, LEGEND.x1 - LEGEND.x0, LEGEND.y1 - LEGEND.y0);
  ctx.fillStyle = ink.ink;
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'left';
  for (const entry of sheet.legend) {
    const alt = alterations?.get(entry.id);
    drawLegendSymbol(ctx, alt ? alt.data.newSymbol : entry.symbol, entry.x + 12, entry.y, ink);
    ctx.fillText(entry.text, entry.x + 28, entry.y + 3.5);
  }
}

function drawFrameAndCartouche(ctx, sheet, panelLabel) {
  const ink = sheet.district.ink;
  ctx.strokeStyle = ink.ink;
  ctx.lineWidth = 2.6; ctx.strokeRect(14, 14, PANEL - 28, PANEL - 28);
  for (const [cx, cy] of [[14,14],[PANEL-14,14],[14,PANEL-14],[PANEL-14,PANEL-14]]) {
    ctx.fillStyle = ink.gold; ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink.accent; ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineWidth = 0.9; ctx.strokeRect(20, 20, PANEL - 40, PANEL - 40);
  // Grid coordinates, the examiner's shorthand.
  ctx.fillStyle = ink.ink; ctx.font = '600 10px Georgia, serif'; ctx.textAlign = 'center';
  const letters = 'ABCDEFGH';
  for (let i = 0; i < 8; i++) {
    const x = MAP.x0 + ((i + 0.5) / 8) * (MAP.x1 - MAP.x0);
    ctx.fillText(letters[i], x, 70);
    const y = MAP.y0 + ((i + 0.5) / 8) * (MAP.y1 - MAP.y0);
    ctx.fillText(String(i + 1), 24, y + 3);
  }
  // Cartouche: district, sheet, and which copy this panel is.
  ctx.textAlign = 'left';
  ctx.fillStyle = ink.accent;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(panelLabel, 30, 40);
  ctx.fillStyle = ink.ink;
  ctx.font = '700 21px Georgia, serif';
  ctx.fillText(sheet.district.name, 30, 62);
  ctx.font = 'italic 12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Sheet ${sheet.sceneIndex + 1} of 16 · District ${sheet.districtIndex + 1} of 48`, 628, 62);
  ctx.textAlign = 'left';
  drawCompass(ctx, 664, 44, 19, ink);
  // Scale bar.
  ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? ink.paper : ink.ink;
    ctx.fillRect(452 + i * 26, 34, 26, 6);
    ctx.strokeRect(452 + i * 26, 34, 26, 6);
  }
  ctx.fillStyle = ink.ink; ctx.font = '9px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('0        ¼        ½        ¾        1 mile', 504, 30);
}

export function drawCompass(ctx, x, y, r, ink) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? r : r * 0.55;
    ctx.fillStyle = i === 0 ? ink.accent : ink.ink;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.32) * r * 0.28, Math.sin(a + 0.32) * r * 0.28);
    ctx.lineTo(Math.cos(a - 0.32) * r * 0.28, Math.sin(a - 0.32) * r * 0.28);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = ink.accent; ctx.font = '700 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r - 3);
  ctx.restore();
}

// Twelve landmark glyphs, drawn as surveyed symbols.
export function drawGlyph(ctx, glyph, x, y, s, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = color; ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.4, s * 0.11); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 2;
  switch (glyph) {
    case 'tower':
      ctx.strokeRect(-u * 0.55, -u * 0.4, u * 1.1, u * 1.3);
      for (const dx of [-0.55, -0.18, 0.18]) ctx.fillRect(dx * u, -u * 0.75, u * 0.28, u * 0.35);
      ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.28, Math.PI, 0); ctx.stroke();
      break;
    case 'dome':
      ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.85, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-u, u * 0.35); ctx.lineTo(u, u * 0.35);
      ctx.moveTo(-u * 0.7, u * 0.35); ctx.lineTo(-u * 0.7, u * 0.9);
      ctx.moveTo(u * 0.7, u * 0.35); ctx.lineTo(u * 0.7, u * 0.9);
      ctx.moveTo(0, -u * 0.5); ctx.lineTo(0, -u * 0.95); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -u * 0.95, u * 0.14, 0, Math.PI * 2); ctx.fill();
      break;
    case 'spire':
      ctx.beginPath(); ctx.moveTo(0, -u); ctx.lineTo(u * 0.45, u * 0.1); ctx.lineTo(-u * 0.45, u * 0.1);
      ctx.closePath(); ctx.stroke();
      ctx.strokeRect(-u * 0.55, u * 0.1, u * 1.1, u * 0.8);
      ctx.beginPath(); ctx.arc(0, u * 0.5, u * 0.2, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'wheel':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * u * 0.9, Math.sin(a) * u * 0.9); ctx.stroke();
      }
      break;
    case 'anchor':
      ctx.beginPath(); ctx.arc(0, -u * 0.7, u * 0.28, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.42); ctx.lineTo(0, u * 0.85);
      ctx.moveTo(-u * 0.55, -u * 0.1); ctx.lineTo(u * 0.55, -u * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, u * 0.1, u * 0.8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      break;
    case 'signal':
      ctx.beginPath(); ctx.moveTo(0, u); ctx.lineTo(0, -u * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -u * 0.8); ctx.lineTo(u * 0.95, -u * 0.45); ctx.lineTo(0, -u * 0.1);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.35, u * 0.22, 0, Math.PI * 2); ctx.fill();
      break;
    case 'lock':
      ctx.strokeRect(-u * 0.85, -u * 0.5, u * 0.5, u * 1.2);
      ctx.strokeRect(u * 0.35, -u * 0.5, u * 0.5, u * 1.2);
      ctx.beginPath(); ctx.moveTo(-u * 0.35, -u * 0.5); ctx.lineTo(u * 0.35, u * 0.7);
      ctx.moveTo(u * 0.35, -u * 0.5); ctx.lineTo(-u * 0.35, u * 0.7); ctx.stroke();
      break;
    case 'fountain':
      ctx.beginPath(); ctx.moveTo(0, u * 0.9); ctx.lineTo(0, -u * 0.2); ctx.stroke();
      for (const dir of [-1, 0, 1]) {
        ctx.beginPath(); ctx.moveTo(0, -u * 0.2);
        ctx.quadraticCurveTo(dir * u * 0.7, -u * 0.95, dir * u * 0.95, u * 0.35); ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, u * 0.75, u * 0.95, u * 0.28, 0, 0, Math.PI); ctx.stroke();
      break;
    case 'mask':
      ctx.beginPath(); ctx.ellipse(0, 0, u * 0.75, u * 0.95, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(-u * 0.32, -u * 0.25, u * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(u * 0.32, -u * 0.25, u * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, u * 0.25, u * 0.42, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      break;
    case 'seal':
      ctx.beginPath(); ctx.arc(0, 0, u * 0.9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, u * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5;
        const px = Math.cos(a) * u * 0.45, py = Math.sin(a) * u * 0.45;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'stall':
      ctx.beginPath(); ctx.moveTo(-u, -u * 0.25); ctx.lineTo(0, -u * 0.9); ctx.lineTo(u, -u * 0.25); ctx.stroke();
      ctx.strokeRect(-u * 0.8, -u * 0.25, u * 1.6, u * 0.95);
      ctx.beginPath(); ctx.moveTo(-u * 0.8, u * 0.2); ctx.lineTo(u * 0.8, u * 0.2); ctx.stroke();
      break;
    case 'shaft':
      ctx.beginPath(); ctx.moveTo(-u * 0.8, u * 0.9); ctx.lineTo(0, -u * 0.9); ctx.lineTo(u * 0.8, u * 0.9);
      ctx.moveTo(-u * 0.45, u * 0.1); ctx.lineTo(u * 0.45, u * 0.1); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -u * 0.55, u * 0.3, 0, Math.PI * 2); ctx.stroke();
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, u * 0.6, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
