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
  ctx.globalAlpha = 0.07;
  for (let x = -PANEL; x < PANEL; x += 72) {
    ctx.beginPath(); ctx.moveTo(x, PANEL); ctx.lineTo(x + PANEL, 0); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const vg = ctx.createRadialGradient(PANEL/2,PANEL/2,PANEL*0.32,PANEL/2,PANEL/2,PANEL*0.74);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(58,38,16,0.09)');
  ctx.fillStyle=vg; ctx.fillRect(0,0,PANEL,PANEL);

  drawSceneBackdrop(ctx, sheet);
  drawBlocks(ctx, sheet, alterations);
  drawForegroundCast(ctx, sheet);
  drawBoulevard(ctx, sheet);
  drawRoads(ctx, sheet, alterations);
  drawWater(ctx, sheet);
  drawRail(ctx, sheet, alterations);
  drawLife(ctx, sheet);
  drawHeroFeature(ctx, sheet);
  drawForgedOverlays(ctx, sheet, alterations);
  drawLabels(ctx, sheet, alterations);
  drawLandmarks(ctx, sheet, alterations);
  drawBridges(ctx, sheet, alterations);
  drawContours(ctx, sheet, alterations);
  drawDistrictWatermark(ctx, sheet);
  drawLegend(ctx, sheet, alterations);
  drawFrameAndCartouche(ctx, sheet, panelLabel);
  ctx.restore();
}


// Illustrated scene family: sky, skyline and a foreground cast turn each
// sheet from a top-down map into an inhabited district scene. All elements
// are original canvas illustration, deterministic and identical per panel.
function drawSceneBackdrop(ctx, sheet) {
  const ink = sheet.district.ink, kind = sheet.district.kind;
  const skies = { harbour:['#bfe3ef','#f6e3ba'], rail:['#cfdcea','#f2ddba'], market:['#f6d9ae','#fff0cf'],
    fortress:['#c8d4e2','#ecd9b8'], canal:['#bfe0dc','#f4e8c2'], observatory:['#2e3d63','#7d86b8'],
    mine:['#d8c9b4','#f0ddba'], garden:['#cdeac0','#f7ecc2'], university:['#d7e4ef','#f4e6c4'],
    mill:['#cfe4da','#f2e2ba'], theatre:['#4a3560','#b87a8a'], archive:['#e6d3ae','#f7ecd2'] };
  const [top,bottom] = skies[kind] || skies.market;
  const g = ctx.createLinearGradient(0,MAP.y0,0,MAP.y1);
  g.addColorStop(0,top); g.addColorStop(0.55,bottom); g.addColorStop(1,ink.paper);
  ctx.fillStyle=g; ctx.fillRect(MAP.x0,MAP.y0,MAP.x1-MAP.x0,MAP.y1-MAP.y0);
  const night = kind==='observatory'||kind==='theatre';
  ctx.fillStyle = night ? '#f6ead0' : '#f7c948';
  ctx.beginPath(); ctx.arc(MAP.x1-92,MAP.y0+52,night?20:27,0,Math.PI*2); ctx.fill();
  if (night) { ctx.fillStyle=top; ctx.beginPath(); ctx.arc(MAP.x1-80,MAP.y0+44,18,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#fff3cf'; for(let i=0;i<42;i++){const x=MAP.x0+((i*97+sheet.districtIndex*31)%620),y=MAP.y0+14+((i*53)%150);ctx.fillRect(x,y,2,2);} }
  ctx.fillStyle='rgba(255,252,240,.82)';
  for (let i=0;i<5;i++){const x=MAP.x0+70+i*128+((sheet.sceneIndex*17+i*29)%34),y=MAP.y0+34+((i*23)%38);
    ctx.beginPath();ctx.ellipse(x,y,34,11,0,0,Math.PI*2);ctx.ellipse(x+24,y+3,25,9,0,0,Math.PI*2);ctx.fill();}
  // Distant skyline: towers, domes and spires specific in silhouette.
  ctx.fillStyle = night ? 'rgba(28,24,48,.55)' : 'rgba(96,78,58,.42)';
  for (let i=0;i<11;i++){const x=MAP.x0+i*62-8,h=(kind==='harbour'||kind==='canal'?34:kind==='fortress'?92:54)+((i*37+sheet.districtIndex*13)%72),y=MAP.y0+150;
    ctx.fillRect(x,y-h,46,h);
    ctx.beginPath();ctx.moveTo(x-3,y-h);ctx.lineTo(x+23,y-h-24-((i*11)%18));ctx.lineTo(x+49,y-h);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(244,201,93,.8)';
    for(let wI=0;wI<3;wI++)ctx.fillRect(x+8+wI*13,y-h+16+((i+wI)%3)*14,5,7);
    ctx.fillStyle = night ? 'rgba(28,24,48,.55)' : 'rgba(96,78,58,.42)';}
  ctx.fillStyle='rgba(122,96,62,.30)';ctx.fillRect(MAP.x0,MAP.y1-54,MAP.x1-MAP.x0,54);
}
function drawForegroundCast(ctx, sheet) {
  const seed=(sheet.districtIndex*7+sheet.sceneIndex*3)%10/10;
  const xs=[170,300,430,560];
  xs.forEach((x,i)=>drawPerson(ctx,x,MAP.y1-10,(seed+i*0.19)%1,5.2+((i+sheet.sceneIndex)%3)*0.5));
  ctx.strokeStyle='rgba(70,50,30,.5)';ctx.lineWidth=2;
  for(const x of []){ctx.beginPath();ctx.moveTo(x,MAP.y1-4);ctx.lineTo(x,MAP.y1-72);ctx.stroke();
    ctx.fillStyle='#f4c95d';ctx.beginPath();ctx.arc(x,MAP.y1-78,8,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(70,50,30,.5)';ctx.strokeRect(x-8,MAP.y1-88,16,20);}
}


function drawForgedOverlays(ctx, sheet, alterations) {
  if (!alterations) return;
  for (const b of sheet.blocks) { const alt=alterations.get(b.id); if(!alt) continue;
    ctx.save();ctx.beginPath();ctx.arc(b.cx,b.cy,60,0,Math.PI*2);ctx.clip();ctx.globalAlpha=0.5;ctx.fillStyle=alt.data.newFill;ctx.fillRect(b.x,b.y,b.w,b.h);ctx.restore();
    ctx.globalAlpha=0.75; ctx.strokeStyle=alt.data.newFill; ctx.lineWidth=4;
    ctx.save();ctx.beginPath();ctx.arc(b.cx,b.cy,60,0,Math.PI*2);ctx.clip();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();ctx.beginPath();
    for(let hx=b.x-b.h;hx<b.x+b.w;hx+=13){ctx.moveTo(hx,b.y+b.h);ctx.lineTo(hx+b.h,b.y);}ctx.stroke();ctx.restore();ctx.globalAlpha=1; }
  for (const seg of sheet.roadSegments) { const alt=alterations.get(seg.id); if(!alt) continue;
    ctx.save();ctx.beginPath();ctx.arc(seg.cx,seg.cy,50,0,Math.PI*2);ctx.clip();ctx.strokeStyle=sheet.district.ink.roadCase;ctx.lineWidth=14;ctx.lineCap='round';roadPath(ctx,seg,alt.data.jog);ctx.stroke();
    ctx.strokeStyle=sheet.district.ink.road;ctx.lineWidth=10;roadPath(ctx,seg,alt.data.jog);ctx.stroke();ctx.restore(); }
}

function drawBlocks(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  for (const b of sheet.blocks) {
    const alt = alterations?.get(b.id);
    ctx.globalAlpha = b.zone === 'park' ? 0.72 : 0.42;
    ctx.fillStyle = b.zone === 'park' ? ink.park : ink.zones[b.tone];
    ctx.fillRect(b.x, b.y, b.w, b.h); ctx.globalAlpha = 1;
    if (alt) { // the repainted zone: wrong legal colour, hatched like fresh ink
      ctx.globalAlpha = 0.96;
      ctx.fillStyle = alt.data.newFill;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.globalAlpha = 0.55; ctx.strokeStyle = alt.data.newFill; ctx.lineWidth = 3.2;
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      ctx.beginPath();
      for (let hx = b.x - b.h; hx < b.x + b.w; hx += 11) {
        ctx.moveTo(hx, b.y + b.h); ctx.lineTo(hx + b.h, b.y);
      }
      ctx.stroke(); ctx.restore();
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = ink.roadCase;
    ctx.globalAlpha = 0.18; ctx.lineWidth = 1;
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
      const roofC = ink.roofs[Math.floor(bd.tone * ink.roofs.length) % ink.roofs.length];
      const wallC = ['#f2dfba','#e8cfa8','#dfe4d2','#efd8c8','#e4d7ef','#f6e8c9'][Math.floor(seed*6)%6];
      ctx.fillStyle = wallC; ctx.fillRect(bd.x, bd.y+3, w, h-3);
      ctx.fillStyle = roofC; ctx.beginPath();
      ctx.moveTo(bd.x-1.5,bd.y+5); ctx.lineTo(bd.x+w*0.5,bd.y-3.5); ctx.lineTo(bd.x+w+1.5,bd.y+5);
      ctx.lineTo(bd.x+w-2,bd.y+8); ctx.lineTo(bd.x+2,bd.y+8); ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(70,45,25,.55)'; ctx.fillRect(bd.x+w*0.44,bd.y+h-8,Math.max(4,w*0.12),8);
      // Sunlit south wall: a shallow diorama extrusion under every roof.
      ctx.globalAlpha = 0.34; ctx.fillStyle = ink.paper;
      ctx.fillRect(bd.x + 1, bd.y + h - 3.5, w - 2, 3.5); ctx.globalAlpha = 1;
      if (w > 17 && h > 12) { // lit windows — inhabited, not surveyed voids
        ctx.fillStyle = '#f4c95d';
        const wins = 2 + Math.floor(seed * 2);
        for (let wi = 0; wi < wins; wi++) {
          ctx.globalAlpha = 0.55 + ((seed * (wi + 3)) % 0.4);
          ctx.fillRect(bd.x + 4 + ((seed * 97 + wi * 13) % Math.max(5, w - 11)), bd.y + h - 9, 4.6, 5.6);
        }
        ctx.globalAlpha = 1;
      }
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
      if (w > 34 && h > 22) { // chimney + dormer: inhabited roofs, not flat blocks
        ctx.globalAlpha = 0.9; ctx.fillStyle = ink.ink;
        ctx.fillRect(bd.x + w * (0.16 + seed * 0.55), bd.y + 3, 4, 6);
        ctx.fillStyle = ink.paper;
        ctx.fillRect(bd.x + w * (0.62 - seed * 0.3), bd.y + h * 0.58, 6, 4);
      }
    }
    ctx.globalAlpha = 1;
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
      if (alt) { // fresh ink glow under the shifted ring
        ctx.lineWidth = 11; ctx.globalAlpha = 0.35; ctx.strokeStyle = ink.accent;
        ctx.beginPath();
        ctx.ellipse(cx, cy, r, r * hill.squash, hill.rot, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ink.contour;
      }
      ctx.lineWidth = alt ? 6.4 : (ring === 0 ? 2.2 : 1.7);
      ctx.globalAlpha = alt ? 0.98 : 0.38;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r, r * hill.squash, hill.rot, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink.contour;
    ctx.beginPath(); ctx.arc(hill.x, hill.y, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'italic 700 10.5px Georgia, serif';
    ctx.textAlign = 'center';
    const ft = `${118 + sheet.hills.indexOf(hill) * 37} ft`;
    ctx.fillStyle = ink.paper; ctx.globalAlpha = 0.85;
    ctx.fillRect(hill.x - 17, hill.y - 17, 34, 13); ctx.globalAlpha = 1;
    ctx.fillStyle = ink.contour;
    ctx.fillText(ft, hill.x, hill.y - 7);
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
    ctx.lineWidth = pass === 0 ? 14 : 10;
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
      ctx.strokeStyle = ink.accent; ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(p.x - nx * 14, p.y - ny * 14); ctx.lineTo(p.x + nx * 14, p.y + ny * 14);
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

// --- Hero feature -------------------------------------------------------
// One large, inhabited set-piece per sheet, drawn in the courtyard of a
// central block and specific to the district's trade: a ship under crane,
// a train at the platform, market stalls, a fortress wall, lock gates, a
// dome and telescope, a mine headframe, a bandstand maze, a quadrangle
// spire, a mill wheel, a theatre marquee, archive shelves. Identical on
// both sheets; landmarks, labels, bridges and contours draw over it, so
// no forgery hides beneath it. This is what makes the 48 districts read
// as twelve different places, not one grid in four inks.
function drawHeroFeature(ctx, sheet) {
  const ink = sheet.district.ink;
  // Central block, clear of landmark medallions and bridges, so the
  // set-piece is never buried under a medallion; scene varies the choice.
  const blocks = sheet.blocks.filter(b => b.zone !== 'park');
  const scored = blocks.map((b, i) => {
    let score = Math.hypot(b.cx - PANEL / 2, b.cy - PANEL / 2) * 0.6
      + ((i * 37 + sheet.sceneIndex * 11 + sheet.districtIndex * 5) % 23);
    const avoid = (x, y, clear, weight) => {
      const d = Math.hypot(b.cx - x, b.cy - y);
      if (d < clear) score += (clear - d) * weight;
    };
    for (const m of sheet.landmarks) avoid(m.x, m.y, 135, 30);
    for (const br of sheet.bridges) avoid(br.x, br.y, 115, 25);
    for (const l of sheet.labels) avoid(l.x, l.y, 125, 25);
    for (const seg of sheet.roadSegments) avoid(seg.cx, seg.cy, 105, 18);
    for (const h of sheet.hills) avoid(h.x, h.y, 150, 30);
    if (sheet.rail.points.length) {
      for (let t = 0; t <= 20; t++) {
        const pt = pointAlong(sheet.rail.points, t / 20);
        avoid(pt.x, pt.y, 105, 22);
      }
    }
    if (sheet.water.points.length) {
      for (let t = 0; t <= 20; t++) {
        const pt = pointAlong(sheet.water.points, t / 20);
        avoid(pt.x, pt.y, 95, 14);
      }
    }
    return { b, score };
  }).sort((a, z) => a.score - z.score);
  const pick = scored[0].b;
  const cx = pick.cx, cy = pick.cy + 4;
  const kind = sheet.district.kind;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.55, 1.55);
  // Courtyard stage: pale plaza disc so the set-piece reads at a glance.
  ctx.fillStyle = ink.paper; ctx.globalAlpha = 0.32;
  ctx.beginPath(); ctx.ellipse(0, 16, 52, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink.ink; ctx.fillStyle = ink.ink;
  ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const accent = ink.accent, gold = ink.gold;
  const roof = ink.roofs[1];
  if (kind === 'harbour' || kind === 'canal') {
    // Ship hull, mast and sail (harbour) or lock gates and barge (canal).
    ctx.fillStyle = '#6e4a2a';
    ctx.beginPath(); ctx.moveTo(-42, 12); ctx.lineTo(42, 12); ctx.lineTo(30, 28); ctx.lineTo(-30, 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -38); ctx.stroke();
    ctx.fillStyle = ink.paper;
    ctx.beginPath(); ctx.moveTo(2, -36); ctx.quadraticCurveTo(30, -18, 2, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(18, -33); ctx.lineTo(0, -28); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = ink.waterDeep; ctx.lineWidth = 3;
    for (const dx of [-34, -8, 20]) { ctx.beginPath(); ctx.arc(dx, 33, 8, Math.PI, 0); ctx.stroke(); }
    if (kind === 'canal') { // lock gate posts either side
      ctx.fillStyle = ink.ink; ctx.fillRect(-50, -16, 6, 44); ctx.fillRect(44, -16, 6, 44);
      ctx.strokeStyle = ink.ink; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(-47, -16); ctx.lineTo(-12, 10); ctx.moveTo(47, -16); ctx.lineTo(12, 10); ctx.stroke();
    }
  } else if (kind === 'rail' || kind === 'mill') {
    if (kind === 'rail') { // locomotive at the platform
      ctx.fillStyle = '#37474f'; ctx.fillRect(-44, -6, 58, 20); ctx.strokeRect(-44, -6, 58, 20);
      ctx.fillRect(14, -24, 24, 38); ctx.strokeRect(14, -24, 24, 38);
      ctx.fillStyle = ink.paper; ctx.fillRect(19, -19, 13, 12);
      ctx.fillStyle = '#263238'; ctx.fillRect(-40, -20, 10, 14);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-44, 14); ctx.lineTo(-56, 26); ctx.lineTo(-44, 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = ink.ink;
      for (const dx of [-32, -10, 24]) { ctx.beginPath(); ctx.arc(dx, 20, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(dx, 20, 3, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = ink.ink; }
      ctx.strokeStyle = 'rgba(90,84,78,0.7)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-35, -22); ctx.bezierCurveTo(-44, -34, -28, -38, -34, -48); ctx.stroke();
    } else { // great mill wheel over the leat
      ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, -4, 30, 0, Math.PI * 2); ctx.stroke();
      ctx.lineWidth = 3.4;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(Math.cos(a) * 30, -4 + Math.sin(a) * 30); ctx.stroke(); }
      ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -4, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = roof; ctx.fillRect(30, -30, 26, 56); ctx.strokeRect(30, -30, 26, 56);
      ctx.fillStyle = ink.paper; ctx.fillRect(37, -20, 12, 14);
      ctx.strokeStyle = ink.waterDeep; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-52, 30); ctx.quadraticCurveTo(0, 20, 52, 30); ctx.stroke();
    }
  } else if (kind === 'market' || kind === 'theatre') {
    if (kind === 'market') { // three striped stalls, goods, bunting
      for (const dx of [-36, 0, 36]) {
        ctx.fillStyle = '#8a6f45'; ctx.fillRect(dx - 15, 2, 30, 20); ctx.strokeRect(dx - 15, 2, 30, 20);
        for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? ink.paper : accent;
          ctx.beginPath(); ctx.moveTo(dx - 18 + i * 9, -12); ctx.lineTo(dx - 9 + i * 9, -12);
          ctx.lineTo(dx - 13 + i * 9, 2); ctx.lineTo(dx - 18 + i * 9, 2); ctx.closePath(); ctx.fill(); }
        ctx.fillStyle = gold;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(dx - 8 + i * 8, 8, 3.4, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-52, -26); ctx.quadraticCurveTo(0, -14, 52, -26); ctx.stroke();
      for (let i = 0; i < 7; i++) { const x = -45 + i * 15, y = -24 + Math.sin(i / 6 * Math.PI) * 6;
        ctx.fillStyle = [accent, gold, '#4a6e3a'][i % 3];
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y); ctx.lineTo(x + 4, y + 9); ctx.closePath(); ctx.fill(); }
    } else { // theatre marquee with lit bulbs and masks
      ctx.fillStyle = '#5d3a6e'; ctx.fillRect(-40, -34, 80, 58); ctx.strokeRect(-40, -34, 80, 58);
      ctx.fillStyle = ink.paper; ctx.fillRect(-34, -28, 68, 20); ctx.strokeRect(-34, -28, 68, 20);
      ctx.fillStyle = accent; ctx.font = '700 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('TONIGHT', 0, -14);
      ctx.fillStyle = gold;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-36 + i * 9, -36, 2.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-36 + i * 9, 26, 2.6, 0, Math.PI * 2); ctx.fill(); }
      drawGlyph(ctx, 'mask', -16, 10, 26, ink.paper);
      drawGlyph(ctx, 'mask', 16, 10, 26, gold);
    }
  } else if (kind === 'fortress' || kind === 'mine') {
    if (kind === 'fortress') { // crenellated wall, two towers, banner
      ctx.fillStyle = '#9a8a76'; ctx.fillRect(-48, -8, 96, 34); ctx.strokeRect(-48, -8, 96, 34);
      for (let i = 0; i < 8; i++) ctx.fillRect(-48 + i * 12, -16, 7, 8);
      for (const dx of [-48, 34]) { ctx.fillRect(dx, -34, 14, 60); ctx.strokeRect(dx, -34, 14, 60);
        ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(dx - 3, -34); ctx.lineTo(dx + 7, -48); ctx.lineTo(dx + 17, -34); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#9a8a76'; }
      ctx.fillStyle = ink.ink; ctx.beginPath(); ctx.arc(0, 26, 13, Math.PI, 0); ctx.lineTo(13, 26); ctx.lineTo(-13, 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent; ctx.fillRect(-2, -40, 4, 24);
      ctx.beginPath(); ctx.moveTo(2, -40); ctx.lineTo(24, -34); ctx.lineTo(2, -28); ctx.closePath(); ctx.fill();
    } else { // mine headframe and winding wheel
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-34, 28); ctx.lineTo(-6, -40); ctx.moveTo(34, 28); ctx.lineTo(6, -40);
      ctx.moveTo(-24, 2); ctx.lineTo(24, 2); ctx.stroke();
      ctx.strokeStyle = ink.ink; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(0, -40, 13, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(Math.cos(a) * 13, -40 + Math.sin(a) * 13); ctx.stroke(); }
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -27); ctx.lineTo(0, 8); ctx.stroke();
      ctx.fillStyle = '#37474f'; ctx.fillRect(-13, 8, 26, 16); ctx.strokeRect(-13, 8, 26, 16);
      ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(30, 24, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(42, 26, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (kind === 'observatory' || kind === 'university') {
    if (kind === 'observatory') { // dome, telescope, stars
      ctx.fillStyle = ink.roofs[3]; ctx.fillRect(-30, 2, 60, 26); ctx.strokeRect(-30, 2, 60, 26);
      ctx.fillStyle = '#5b7d99'; ctx.beginPath(); ctx.arc(0, 2, 30, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(42, -40); ctx.stroke();
      ctx.strokeStyle = ink.ink; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(46, -44); ctx.stroke();
      ctx.fillStyle = gold;
      for (const [sx, sy] of [[-44, -34], [-30, -46], [30, -50], [48, -24], [-50, -14]]) {
        ctx.beginPath(); ctx.arc(sx, sy, 2.6, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = ink.paper; ctx.fillRect(-8, 12, 16, 16); ctx.strokeRect(-8, 12, 16, 16);
    } else { // quadrangle hall and spire
      ctx.fillStyle = ink.roofs[0]; ctx.fillRect(-42, -2, 84, 30); ctx.strokeRect(-42, -2, 84, 30);
      ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-46, -2); ctx.lineTo(0, -24); ctx.lineTo(46, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = ink.roofs[3]; ctx.fillRect(-9, -24, 18, 30); ctx.strokeRect(-9, -24, 18, 30);
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-12, -24); ctx.lineTo(0, -52); ctx.lineTo(12, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f4c95d';
      for (const dx of [-32, -18, 12, 26]) ctx.fillRect(dx, 8, 8, 12);
      ctx.fillStyle = ink.ink; ctx.beginPath(); ctx.arc(0, 28, 8, Math.PI, 0); ctx.lineTo(8, 28); ctx.lineTo(-8, 28); ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'garden') { // bandstand in a hedge maze
    ctx.strokeStyle = '#4e7038'; ctx.lineWidth = 6;
    ctx.strokeRect(-50, -24, 100, 52); ctx.strokeRect(-36, -12, 72, 32);
    ctx.fillStyle = ink.paper; ctx.fillRect(-20, -8, 40, 30); ctx.strokeStyle = ink.ink; ctx.lineWidth = 2.4; ctx.strokeRect(-20, -8, 40, 30);
    ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(-26, -8); ctx.lineTo(0, -34); ctx.lineTo(26, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(0, -38, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 2.4;
    for (const dx of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(dx, -4); ctx.lineTo(dx, 22); ctx.stroke(); }
    ctx.fillStyle = '#c65d7a';
    for (const [fx, fy] of [[-44, 22], [44, 22], [-44, -18], [44, -18]]) { ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill(); }
  } else { // archive: towering shelves and the great seal
    ctx.fillStyle = '#6e4a2a'; ctx.fillRect(-46, -36, 92, 62); ctx.strokeRect(-46, -36, 92, 62);
    const spines = [accent, gold, '#4a6e3a', '#2e5a6e', '#5d3a6e', ink.paper];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) {
      ctx.fillStyle = spines[(i + r * 3) % spines.length];
      ctx.fillRect(-42 + i * 9, -32 + r * 20, 6.5, 16);
    }
    ctx.fillStyle = accent; ctx.strokeStyle = '#7a2a1c'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(34, 30, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink.paper; ctx.font = '700 14px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('✦', 34, 35);
  }
  ctx.restore();
  // The district's people, large enough to read as characters.
  const seed = (sheet.districtIndex * 13 + sheet.sceneIndex * 7) % 10 / 10;
  drawPerson(ctx, cx - 52, cy + 42, seed, 3.1);
  drawPerson(ctx, cx + 2, cy + 46, (seed + 0.37) % 1, 3.4);
  drawPerson(ctx, cx + 56, cy + 42, (seed + 0.71) % 1, 3.1);
}

// Inhabitants: tiny coated figures with hats, deterministic from block
// position so both sheets carry the identical crowd. Parks stroll, markets
// haggle, civic steps queue, quays haul — character at map scale.
const COATS = ['#8c3b2e', '#2e5a6e', '#6e5a2e', '#4a6e3a', '#5d3a6e', '#a05a2c', '#37474f'];
function drawPerson(ctx, x, y, seed, s = 1) {
  const coat = COATS[Math.floor(seed * COATS.length) % COATS.length];
  const skin = ['#f0c297','#c98a5e','#8a5a3b','#e8b98a'][Math.floor(seed*4)%4];
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineCap='round';
  ctx.fillStyle = 'rgba(40,26,12,0.32)';
  ctx.beginPath(); ctx.ellipse(1.5, 6.2, 5.2, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle='#33261a'; ctx.lineWidth=1.7;
  ctx.beginPath(); ctx.moveTo(-1.4,3.4); ctx.lineTo(-2.2,6); ctx.moveTo(1.4,3.4); ctx.lineTo(2.4,6); ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.moveTo(-3.1,4.6); ctx.quadraticCurveTo(-2.8,-1.8,-1.6,-2.8);
  ctx.lineTo(1.6,-2.8); ctx.quadraticCurveTo(2.8,-1.8,3.1,4.6);
  ctx.quadraticCurveTo(0,5.6,-3.1,4.6); ctx.fill();
  ctx.strokeStyle=coat; ctx.lineWidth=1.8;
  ctx.beginPath(); ctx.moveTo(-2,-1.6); ctx.lineTo(-4.2,1.8+(seed%0.3)*5);
  ctx.moveTo(2,-1.6); ctx.lineTo(4.3,0.6+(seed%0.4)*5); ctx.stroke();
  ctx.fillStyle='#f4c95d'; ctx.fillRect(-0.45,-2.4,0.9,5.6);
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0,-4.7,2.35,0,Math.PI*2); ctx.fill();
  ctx.fillStyle='#2b2118';
  ctx.beginPath(); ctx.arc(-0.8,-4.8,0.28,0,Math.PI*2); ctx.arc(0.8,-4.8,0.28,0,Math.PI*2); ctx.fill();
  ctx.strokeStyle='#7a4632'; ctx.lineWidth=0.55;
  ctx.beginPath(); ctx.arc(0,-4.15,0.85,0.25,Math.PI-0.25); ctx.stroke();
  ctx.fillStyle = seed > 0.66 ? '#7a2a1c' : seed > 0.33 ? '#2b2118' : '#6e4a2a';
  if (seed > 0.5) { ctx.fillRect(-3.4,-6.5,6.8,1.25); ctx.fillRect(-2,-9,4,2.7); }
  else { ctx.beginPath(); ctx.arc(0,-6.2,2.65,Math.PI,0); ctx.fill(); ctx.fillRect(-3.5,-6.4,7,1); }
  if (seed > 0.72) { ctx.fillStyle='#c9930a'; ctx.fillRect(3.5,1.2,3.2,4); }
  ctx.restore();
}

function drawLife(ctx, sheet) {
  const ink = sheet.district.ink;
  for (const b of sheet.blocks) {
    const seed = Math.abs(Math.sin(b.x * 7.13 + b.y * 3.71) * 28001.8) % 1;
    const crowd = b.zone === 'park' ? 5 : b.zone === 'shops' ? 4
      : b.zone === 'civic' ? 3 : b.zone === 'yard' ? 2 : 0;
    for (let i = 0; i < crowd; i++) {
      const px = b.x + 12 + ((seed * 131 + i * 37) % Math.max(12, b.w - 24));
      const py = b.y + 16 + ((seed * 71 + i * 23) % Math.max(12, b.h - 28));
      drawPerson(ctx, px, py, (seed + i * 0.173) % 1, 1.7 + ((seed * (i + 2)) % 0.5));
    }
    if (b.zone === 'park') { // flower beds + benches around the fountain
      for (let i = 0; i < 14; i++) {
        ctx.fillStyle = ['#c65d7a', '#e8b84b', '#f2ead8'][i % 3]; ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(b.x + 8 + ((seed * 197 + i * 29) % Math.max(10, b.w - 16)),
          b.y + 8 + ((seed * 89 + i * 41) % Math.max(10, b.h - 16)), 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = '#6e4a2a';
      ctx.fillRect(b.cx - 20, b.cy + 12, 13, 3.4); ctx.fillRect(b.cx + 8, b.cy - 15, 13, 3.4);
    }
    if (b.zone === 'works') { // smoke curls over the chimneys
      ctx.strokeStyle = 'rgba(90,84,78,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const sx = b.x + 12.5 + i * (b.w / 3.4), sy = b.y + 3;
        ctx.beginPath(); ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx - 5, sy - 8, sx + 6, sy - 13, sx + 2, sy - 21); ctx.stroke();
      }
    }
    if (b.zone === 'houses' && seed > 0.45) { // laundry lines across the courtyard
      ctx.strokeStyle = 'rgba(60,44,26,0.5)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(b.x + 14, b.cy - 6); ctx.lineTo(b.x + b.w - 14, b.cy - 2); ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = ['#f2ead8', '#b8523f', '#5d7d9e', '#e8b84b'][i % 4]; ctx.globalAlpha = 0.9;
        const lx = b.x + 18 + i * ((b.w - 40) / 3);
        ctx.fillRect(lx, b.cy - 6 + i * 1.1, 7, 8.5);
      }
      ctx.globalAlpha = 1;
    }
  }
  // Gulls over the water, identical on both sheets.
  if (sheet.water.points.length) {
    ctx.strokeStyle = 'rgba(43,33,24,0.75)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (const t of [0.16, 0.42, 0.7, 0.9]) {
      const p = pointAlong(sheet.water.points, t);
      const gx = p.x + ((t * 977) % 31) - 15, gy = p.y - 22 - ((t * 613) % 17);
      ctx.beginPath();
      ctx.moveTo(gx - 6, gy); ctx.quadraticCurveTo(gx - 2, gy - 4, gx, gy);
      ctx.quadraticCurveTo(gx + 2, gy - 4, gx + 6, gy); ctx.stroke();
    }
  }
  // The surveyor and the Forger meet at the central plaza.
  drawPerson(ctx, PANEL / 2 - 13, (MAP.y0 + MAP.y1) / 2 + 30, 0.31, 1.35);
  drawPerson(ctx, PANEL / 2 + 14, (MAP.y0 + MAP.y1) / 2 + 31, 0.83, 1.35);
  ctx.fillStyle = ink.accent;
  ctx.beginPath(); ctx.arc(PANEL / 2 + 14, (MAP.y0 + MAP.y1) / 2 + 18, 2.6, 0, Math.PI * 2); ctx.fill();
}

// --- Label deconfliction -------------------------------------------------
// Every text plate (street label, landmark name) is placed against the
// rects already claimed by landmarks, hills, bridges and earlier plates,
// trying offsets until it overlaps nothing. Identical on both sheets
// except the swapped label's own text, whose plate is sized to fit both.
function rectsOverlap(a, b, pad = 2) {
  return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
}
function claimedRects(sheet) {
  const rects = [];
  for (const m of sheet.landmarks) rects.push({ x0: m.x - 28, y0: m.y - 28, x1: m.x + 28, y1: m.y + 28 });
  for (const h of sheet.hills) rects.push({ x0: h.x - 74, y0: h.y - 62, x1: h.x + 74, y1: h.y + 62 });
  for (const br of sheet.bridges) rects.push({ x0: br.x - 30, y0: br.y - 30, x1: br.x + 30, y1: br.y + 30 });
  if (sheet.rail.points.length) for (let i = 0; i <= 10; i++) {
    const p = pointAlong(sheet.rail.points, i / 10);
    rects.push({ x0: p.x - 26, y0: p.y - 18, x1: p.x + 26, y1: p.y + 18 });
  }
  return rects;
}
function placePlate(cx, cy, w, h, angle, claimed) {
  const cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
  const hw = (w * cos + h * sin) / 2, hh = (w * sin + h * cos) / 2;
  const along = [0, -12, 12];
  const perp = [0, -16, 16, -32, 32, -46, 46];
  let best = null, bestScore = Infinity;
  for (const p of perp) for (const a of along) {
    const dx = Math.cos(angle) * a - Math.sin(angle) * p;
    const dy = Math.sin(angle) * a + Math.cos(angle) * p;
    const x = Math.min(Math.max(cx + dx, MAP.x0 + hw + 2), MAP.x1 - hw - 2);
    const y = Math.min(Math.max(cy + dy, MAP.y0 + hh + 2), MAP.y1 - hh - 2);
    const rect = { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh };
    let score = Math.abs(a) + Math.abs(p) * 1.6;
    for (const c of claimed) if (rectsOverlap(rect, c)) score += 400;
    if (score < bestScore) { bestScore = score; best = { x, y, rect }; if (score < 1) break; }
    if (bestScore < 1) break;
  }
  claimed.push(best.rect);
  return best;
}

function drawLandmarks(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  const claimed = sheet._plateClaimed || claimedRects(sheet);
  for (const m of sheet.landmarks) {
    const alt = alterations?.get(m.id);
    ctx.fillStyle = ink.paper;
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 1.8;
    ctx.fillStyle='rgba(40,26,12,0.28)'; ctx.beginPath(); ctx.arc(m.x+2,m.y+3,29,0,Math.PI*2); ctx.fill(); ctx.fillStyle=ink.paper; ctx.beginPath(); ctx.arc(m.x, m.y, 29, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = ink.gold; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(m.x, m.y, 24, 0, Math.PI * 2); ctx.stroke();
    drawGlyph(ctx, alt ? alt.data.newGlyph : m.glyph, m.x, m.y, 36, ink.accent);
    ctx.textAlign = 'center';
    ctx.font = '700 11.5px Georgia, serif';
    if (ctx.measureText(m.name.toUpperCase()).width > 88) ctx.font = '700 9.5px Georgia, serif';
    const tw = Math.min(96, ctx.measureText(m.name.toUpperCase()).width);
    const plate = placePlate(m.x, m.y + 42, tw + 8, 16, 0, claimed);
    ctx.fillStyle = ink.paper; ctx.globalAlpha = 1;
    ctx.fillRect(plate.x - tw / 2 - 4, plate.y - 8, tw + 8, 16);
    ctx.globalAlpha = 1; ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 0.8;
    ctx.strokeRect(plate.x - tw / 2 - 4, plate.y - 8, tw + 8, 16);
    ctx.fillStyle = ink.ink;
    ctx.fillText(m.name.toUpperCase(), plate.x, plate.y + 4);
  }
}

function drawLabels(ctx, sheet, alterations) {
  const ink = sheet.district.ink;
  ctx.fillStyle = ink.ink;
  ctx.font = 'italic 700 18.5px Georgia, serif';
  ctx.textAlign = 'center';
  const claimed = claimedRects(sheet);
  sheet._plateClaimed = claimed;
  for (const l of sheet.labels) {
    const alt = alterations?.get(l.id);
    const text = alt ? alt.data.newText : l.text;
    // Fixed plate width from the original text (+ room for a longer forged
    // name) so placement and plate are identical on both sheets and only
    // the lettering differs.
    const tw = ctx.measureText(l.text).width + 36;
    const plate = placePlate(l.x, l.y - 5, tw + 10, 19, l.angle, claimed);
    ctx.save();
    ctx.translate(plate.x, plate.y + 5); ctx.rotate(l.angle);
    ctx.globalAlpha = 0.92; ctx.fillStyle = ink.paper;
    ctx.beginPath(); ctx.roundRect(-tw / 2 - 5, -14, tw + 10, 19, 5); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = ink.roadCase; ctx.lineWidth = 0.8; ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = ink.ink;
    ctx.strokeStyle = ink.ink; ctx.lineWidth = 0.7; ctx.strokeText(text, 0, 0);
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
