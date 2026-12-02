// Every pixel of Kebun Rempah Nusantara: the garden beds, the plants at each
// growth stage, the watering can in hand, the seed and harvest inventory,
// the season calendar, the shop and market panels, and the title screen.
// The same LAYOUT constants drive both drawing and mouse hit-testing.
import { CROPS, CROP_ORDER, STAGE_NAMES, stageOf } from './crops.js';
import { SEASONS, seasonForDay, WEATHER_LABEL, DAYS_PER_YEAR } from './seasons.js';

export const W = 1280;
export const H = 720;

export const TOOLS = [
  { id: 'till', name: 'Cangkul', key: '1', color: '#8d6e63' },
  { id: 'plant', name: 'Benih', key: '2', color: '#66bb6a' },
  { id: 'water', name: 'Siram', key: '3', color: '#42a5f5' },
  { id: 'harvest', name: 'Panen', key: '4', color: '#ffa726' },
];

const BED_W = 196;
const BED_H = 138;
const BED_GAP_X = 12;
const BED_GAP_Y = 14;
const BED_OX = 28;
const BED_OY = 92;

export const LAYOUT = {
  garden: { x: 16, y: 76, w: 868, h: 572 },
  panel: { x: 900, y: 76, w: 364, h: 572 },
  tools: TOOLS.map((t, i) => ({ ...t, x: 908 + i * 89, y: 88, w: 81, h: 46 })),
  seedHeaderY: 150,
  seedRows: CROP_ORDER.map((id, i) => ({ id, x: 908, y: 170 + i * 30, w: 348, h: 28 })),
  harvestHeaderY: 366,
  harvestCells: CROP_ORDER.map((id, i) => ({
    id, x: 908 + (i % 3) * 118, y: 388 + Math.floor(i / 3) * 38, w: 110, h: 34,
  })),
  jamuRow: { x: 908, y: 470, w: 348, h: 30 },
  orderBox: { x: 908, y: 508, w: 348, h: 56 },
  orderButton: { x: 1148, y: 518, w: 100, h: 36 },
  shopButton: { x: 908, y: 576, w: 110, h: 48 },
  marketButton: { x: 1026, y: 576, w: 110, h: 48 },
  endDayButton: { x: 1144, y: 576, w: 112, h: 48 },
  modal: { x: 340, y: 110, w: 600, h: 500 },
  titleButton: { x: 490, y: 520, w: 300, h: 64 },
  overButton: { x: 490, y: 540, w: 300, h: 64 },
  helpButton: { x: 1180, y: 8, w: 84, h: 40 },
};

export function bedRect(index) {
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    x: BED_OX + col * (BED_W + BED_GAP_X),
    y: BED_OY + row * (BED_H + BED_GAP_Y),
    w: BED_W, h: BED_H,
  };
}

export function bedIndexAt(x, y) {
  for (let i = 0; i < 12; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

function inRect(x, y, r) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

export function toolIndexAt(x, y) {
  for (let i = 0; i < LAYOUT.tools.length; i += 1) {
    if (inRect(x, y, LAYOUT.tools[i])) return i;
  }
  return -1;
}

export function seedRowAt(x, y) {
  for (const row of LAYOUT.seedRows) if (inRect(x, y, row)) return row.id;
  return null;
}

export function harvestCellAt(x, y) {
  for (const cell of LAYOUT.harvestCells) if (inRect(x, y, cell)) return cell.id;
  return null;
}

/** What the mouse is over in the side panel: shop, market, end-day or the order button. */
export function panelButtonAt(x, y) {
  if (inRect(x, y, LAYOUT.shopButton)) return 'shop';
  if (inRect(x, y, LAYOUT.marketButton)) return 'market';
  if (inRect(x, y, LAYOUT.endDayButton)) return 'endday';
  if (inRect(x, y, LAYOUT.orderButton)) return 'order';
  if (inRect(x, y, LAYOUT.jamuRow)) return 'jamu';
  if (inRect(x, y, LAYOUT.helpButton)) return 'help';
  return null;
}

/** Buttons inside the shop / market modal: {action, crop} or {action:'close'}. */
export function modalButtonAt(state, x, y) {
  const m = LAYOUT.modal;
  if (x >= m.x + m.w - 52 && x < m.x + m.w - 12 && y >= m.y + 12 && y < m.y + 52) return { action: 'close' };
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const rowY = m.y + 92 + i * 56;
    if (x >= m.x + m.w - 128 && x < m.x + m.w - 28 && y >= rowY + 6 && y < rowY + 44) {
      return { action: state.shopOpen ? 'buy' : 'sell', crop: CROP_ORDER[i] };
    }
  }
  if (state.marketOpen && x >= m.x + 28 && x < m.x + 228 && y >= m.y + m.h - 64 && y < m.y + m.h - 20) {
    return { action: 'sellall' };
  }
  if (state.marketOpen && x >= m.x + m.w - 228 && x < m.x + m.w - 28 && y >= m.y + m.h - 64 && y < m.y + m.h - 20) {
    return { action: 'selljamu' };
  }
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, x, y0, y1, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 3;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, y1);
  ctx.stroke();
}

/** One plant, drawn procedurally: every crop looks different at every stage. */
export function drawPlant(ctx, cropId, stage, cx, baseY, scale, time) {
  const crop = CROPS[cropId];
  const sway = Math.sin(time * 1.4 + cx * 0.05) * 2 * scale;
  const s = scale;
  ctx.save();
  ctx.translate(sway, 0);
  if (stage === 0) {
    stem(ctx, cx, baseY, baseY - 10 * s, crop.stem, 2);
    leaf(ctx, cx, baseY - 10 * s, -0.6, 12 * s, crop.leaf);
    leaf(ctx, cx, baseY - 10 * s, -2.5, 12 * s, crop.leaf);
    ctx.restore();
    return;
  }
  if (cropId === 'wortel') {
    for (let i = -2; i <= 2; i += 1) {
      stem(ctx, cx + i * 6 * s, baseY, baseY - (26 + Math.abs(i) * -3) * s, crop.stem, 2.5);
      leaf(ctx, cx + i * 6 * s, baseY - 26 * s, -0.5 - i * 0.25, 16 * s, crop.leaf);
    }
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 2 * s, 13 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 4 * s, 16 * s, 9 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3e0';
      ctx.fillRect(cx - 10 * s, baseY - 6 * s, 20 * s, 2 * s);
    }
    ctx.restore();
    return;
  }
  if (cropId === 'jagung') {
    const h = stage === 1 ? 34 : stage === 2 ? 58 : 84;
    stem(ctx, cx, baseY, baseY - h * s, crop.stem, 4);
    leaf(ctx, cx, baseY - h * 0.45 * s, -0.9, 34 * s, crop.leaf);
    leaf(ctx, cx, baseY - h * 0.65 * s, -2.2, 34 * s, crop.leaf);
    leaf(ctx, cx, baseY - h * 0.3 * s, -1.4, 26 * s, crop.leaf);
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ctx.save();
      ctx.translate(cx - 12 * s, baseY - 34 * s);
      ctx.rotate(0.35);
      rr(ctx, -6 * s, -16 * s, 12 * s, 32 * s, 6 * s);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = crop.fruit;
      ctx.save();
      ctx.translate(cx + 12 * s, baseY - 30 * s);
      ctx.rotate(-0.35);
      rr(ctx, -6 * s, -16 * s, 12 * s, 32 * s, 6 * s);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }
  // Bushy crops: cabai, tomat, kunyit, jahe.
  const bushR = stage === 1 ? 16 : stage === 2 ? 26 : 34;
  const topY = baseY - bushR * 1.1 * s;
  stem(ctx, cx, baseY, topY, crop.stem, 3.5);
  for (let i = 0; i < 5; i += 1) {
    const a = -Math.PI / 2 + (i - 2) * 0.55;
    leaf(ctx, cx, topY + 6 * s, a, bushR * 1.15 * s, i % 2 ? crop.leaf : crop.stem);
  }
  ctx.fillStyle = crop.leaf;
  ctx.beginPath();
  ctx.arc(cx, topY, bushR * 0.75 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - bushR * 0.45 * s, topY + 8 * s, bushR * 0.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + bushR * 0.45 * s, topY + 8 * s, bushR * 0.5 * s, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 3) {
    if (cropId === 'cabai') {
      for (let i = 0; i < 5; i += 1) {
        const fx = cx + (i - 2) * 13 * s;
        const fy = topY + 6 * s + (i % 2) * 10 * s;
        ctx.fillStyle = crop.fruit;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate((i - 2) * 0.25);
        ctx.beginPath();
        ctx.ellipse(0, 8 * s, 4 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (cropId === 'tomat') {
      for (let i = 0; i < 4; i += 1) {
        const fx = cx + (i - 1.5) * 16 * s;
        const fy = topY + (i % 2 ? 16 : 4) * s;
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(fx, fy, 8 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.arc(fx - 2.5 * s, fy - 2.5 * s, 2 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cropId === 'kunyit') {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(cx + (i - 1) * 14 * s, topY - 12 * s - i * 4 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.fruit2;
      ctx.beginPath();
      ctx.arc(cx, topY - 18 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.arc(cx + (i - 1.5) * 12 * s, topY - 8 * s - (i % 2) * 8 * s, 5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawBed(ctx, state, index, time) {
  const bed = state.beds[index];
  const r = bedRect(index);
  const cx = r.x + r.w / 2;
  const soilY = r.y + r.h - 34;
  // Soil patch.
  ctx.fillStyle = bed.tilled ? (bed.water > 0.4 ? '#5d4037' : '#795548') : '#7fae56';
  rr(ctx, r.x, r.y + 18, r.w, r.h - 18, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (bed.tilled) {
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + 18 + (i * (r.h - 18)) / 4);
      ctx.lineTo(r.x + r.w - 10, r.y + 18 + (i * (r.h - 18)) / 4);
      ctx.stroke();
    }
  } else {
    // Grass tufts on an untilled bed.
    ctx.strokeStyle = '#558b2f';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const gx = r.x + 24 + i * 36;
      const gy = r.y + 60 + (i % 2) * 26;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 4, gy - 12);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 4, gy - 12);
      ctx.stroke();
    }
  }
  if (bed.crop) {
    const stage = stageOf(bed.growth);
    drawPlant(ctx, bed.crop, stage, cx, soilY + 16, 1.05, time);
    // Growth bar.
    const barW = 120;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, cx - barW / 2, r.y + r.h - 14, barW, 8, 4);
    ctx.fill();
    ctx.fillStyle = stage === 3 ? '#ffd54f' : '#8bc34a';
    rr(ctx, cx - barW / 2, r.y + r.h - 14, barW * Math.max(0.06, bed.growth), 8, 4);
    ctx.fill();
    if (stage === 3) {
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ SIAP PANEN', cx, r.y + 14);
    } else {
      ctx.fillStyle = '#fff';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${CROPS[bed.crop].name} · ${STAGE_NAMES[stage]}`, cx, r.y + 14);
    }
  // Season boost badge: a gold coin showing the growth multiplier.
  const season = seasonForDay(state.day);
  if (season.boost.includes(bed.crop)) {
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 18, r.y + 32, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a1887f';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#5d4037';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('×1,5', r.x + r.w - 18, r.y + 36);
  }
  } else if (bed.tilled) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Siap ditanam', cx, r.y + 70);
  }
  if (bed.water > 0.4) {
    ctx.fillStyle = '#4fc3f7';
    ctx.beginPath();
    ctx.arc(r.x + 16, r.y + 30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('~', r.x + 16, r.y + 33);
  }
  if (state.hoverBed === index) {
    ctx.strokeStyle = state.tool === 'harvest' ? '#ffa726' : '#fff';
    ctx.lineWidth = 3;
    rr(ctx, r.x - 2, r.y + 16, r.w + 4, r.h - 16, 14);
    ctx.stroke();
  }
}

function drawWateringCan(ctx, x, y, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#78909c';
  rr(ctx, -16, -14, 32, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-14, -20, 20, 8);
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(16, -6);
  ctx.lineTo(34, 4);
  ctx.stroke();
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(36, 6, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#90a4ae';
  ctx.beginPath();
  ctx.arc(-20, -2, 9, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  if (pouring) {
    ctx.fillStyle = 'rgba(79,195,247,0.9)';
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(38 + i * 2, 16 + i * 9, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawToolCursor(ctx, state) {
  const { x, y } = state.mouse;
  if (state.screen !== 'play') return;
  if (state.shopOpen || state.marketOpen) return;
  if (state.tool === 'water') {
    drawWateringCan(ctx, x, y, state.mouse.down);
    return;
  }
  ctx.save();
  ctx.translate(x, y);
  if (state.tool === 'till') {
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(14, -14);
    ctx.stroke();
    ctx.fillStyle = '#b0bec5';
    ctx.beginPath();
    ctx.moveTo(14, -14);
    ctx.lineTo(28, -10);
    ctx.lineTo(22, 2);
    ctx.lineTo(12, -2);
    ctx.closePath();
    ctx.fill();
  } else if (state.tool === 'plant') {
    ctx.fillStyle = '#fdd835';
    rr(ctx, -12, -10, 24, 18, 3);
    ctx.fill();
    ctx.fillStyle = '#558b2f';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(CROPS[state.selectedSeed].name.slice(0, 5).toUpperCase(), 0, 3);
  } else if (state.tool === 'harvest') {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, 14, 0, Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(14, 2);
    ctx.stroke();
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(-5, -2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fdd835';
    ctx.beginPath();
    ctx.arc(6, -3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#33691e';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('KEBUN REMPAH', 18, 28);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#dcedc8';
  ctx.fillText('NUSANTARA', 18, 48);
  // Season calendar: four blocks, one per season, with day ticks and a marker.
  const calX = 400;
  const calW = 440;
  const season = seasonForDay(state.day);
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < SEASONS.length; i += 1) {
    const s = SEASONS[i];
    const bx = calX + (i * calW) / 4;
    ctx.fillStyle = s.color;
    rr(ctx, bx + 2, 8, calW / 4 - 4, 30, 6);
    ctx.fill();
    ctx.fillStyle = i === season.index ? '#1b5e20' : 'rgba(0,0,0,0.45)';
    ctx.fillText(s.short, bx + calW / 8, 27);
    for (let d = 0; d < 7; d += 1) {
      const tx = bx + 12 + (d * (calW / 4 - 24)) / 6;
      const dayNo = i * 7 + d + 1;
      ctx.fillStyle = dayNo <= state.day ? '#1b5e20' : 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(tx, 48, dayNo === state.day ? 6 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`${season.name} · hari ke-${season.dayInSeason}`, calX + calW / 2, 62);
  // Coins, day, weather on the right.
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(880, 24, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('K', 880, 28);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(state.coins), 900, 31);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#dcedc8';
  ctx.fillText(`Hari ${state.day}/${DAYS_PER_YEAR}`, 900, 50);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(WEATHER_LABEL[state.weather], 1170, 30);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#dcedc8';
  ctx.fillText(season.tip, 1170, 50);
  // Help button.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, LAYOUT.helpButton.x, LAYOUT.helpButton.y, LAYOUT.helpButton.w, LAYOUT.helpButton.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Bantuan', 1222, 33);
}

function drawPanel(ctx, state) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f5f0e1';
  rr(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Tools.
  for (const t of LAYOUT.tools) {
    const active = state.tool === t.id;
    ctx.fillStyle = active ? t.color : '#fff';
    rr(ctx, t.x, t.y, t.w, t.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff' : '#bcaaa4';
    ctx.lineWidth = active ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = active ? '#fff' : '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.name, t.x + t.w / 2, t.y + 20);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = active ? 'rgba(255,255,255,0.8)' : '#8d6e63';
    ctx.fillText(`tombol ${t.key}`, t.x + t.w / 2, t.y + 36);
  }
  // Seed inventory.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BENIH — klik untuk memilih', 908, LAYOUT.seedHeaderY + 12);
  for (const row of LAYOUT.seedRows) {
    const crop = CROPS[row.id];
    const selected = state.selectedSeed === row.id && state.tool === 'plant';
    ctx.fillStyle = selected ? '#c8e6c9' : '#fff';
    rr(ctx, row.x, row.y, row.w, row.h, 6);
    ctx.fill();
    ctx.strokeStyle = selected ? '#43a047' : '#e0d6c8';
    ctx.lineWidth = selected ? 2 : 1;
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(row.x + 14, row.y + 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = '13px sans-serif';
    ctx.fillText(crop.name, row.x + 28, row.y + 18);
    ctx.fillStyle = '#8d6e63';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${crop.days} hari · ${crop.blurb}`, row.x + 92, row.y + 18);
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`x${state.seeds[row.id] || 0}`, row.x + row.w - 8, row.y + 18);
    ctx.textAlign = 'left';
  }
  // Harvest basket.
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('KERANJANG PANEN — klik untuk jual 1', 908, LAYOUT.harvestHeaderY + 12);
  for (const cell of LAYOUT.harvestCells) {
    const crop = CROPS[cell.id];
    ctx.fillStyle = '#fff8e1';
    rr(ctx, cell.x, cell.y, cell.w, cell.h, 6);
    ctx.fill();
    ctx.strokeStyle = '#e0d6c8';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cell.x + 14, cell.y + 17, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = '12px sans-serif';
    ctx.fillText(crop.name, cell.x + 26, cell.y + 21);
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`x${state.harvest[cell.id] || 0}`, cell.x + cell.w - 8, cell.y + 21);
    ctx.textAlign = 'left';
  }
  // Jamu row.
  const jamu = LAYOUT.jamuRow;
  ctx.fillStyle = '#fff3e0';
  rr(ctx, jamu.x, jamu.y, jamu.w, jamu.h, 6);
  ctx.fill();
  ctx.strokeStyle = '#e0d6c8';
  ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = '13px sans-serif';
  ctx.fillText('Jamu Kunyit Asam  x' + state.jamu + '  (1 kunyit + 1 jahe)', jamu.x + 10, jamu.y + 20);
  ctx.fillStyle = '#e65100';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('klik: racik', jamu.x + jamu.w - 10, jamu.y + 20);
  ctx.textAlign = 'left';
  // Order board.
  const ob = LAYOUT.orderBox;
  const order = state.order;
  ctx.fillStyle = order.done ? '#e8f5e9' : '#fffde7';
  rr(ctx, ob.x, ob.y, ob.w, ob.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#f0d060';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('PESANAN HARI INI', ob.x + 10, ob.y + 18);
  ctx.font = '13px sans-serif';
  ctx.fillText(
    order.done ? `Selesai! Terima kasih.` : `${order.qty}x ${CROPS[order.crop].name}  →  +${order.reward} koin`,
    ob.x + 10, ob.y + 38,
  );
  if (!order.done) {
    ctx.fillStyle = '#ffb300';
    rr(ctx, LAYOUT.orderButton.x, LAYOUT.orderButton.y, LAYOUT.orderButton.w, LAYOUT.orderButton.h, 8);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Penuhi', LAYOUT.orderButton.x + 50, LAYOUT.orderButton.y + 23);
    ctx.textAlign = 'left';
  }
  // Bottom buttons.
  const buttons = [
    { r: LAYOUT.shopButton, label: 'Toko Benih', sub: '(B)', color: '#66bb6a' },
    { r: LAYOUT.marketButton, label: 'Pasar', sub: '(M)', color: '#ffa726' },
    { r: LAYOUT.endDayButton, label: 'Akhiri Hari', sub: '(Spasi)', color: '#42a5f5' },
  ];
  for (const b of buttons) {
    ctx.fillStyle = b.color;
    rr(ctx, b.r.x, b.r.y, b.r.w, b.r.h, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.r.x + b.r.w / 2, b.r.y + 21);
    ctx.font = '11px sans-serif';
    ctx.fillText(b.sub, b.r.x + b.r.w / 2, b.r.y + 38);
    ctx.textAlign = 'left';
  }
}

function drawModal(ctx, state) {
  const m = LAYOUT.modal;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fffdf5';
  rr(ctx, m.x, m.y, m.w, m.h, 16);
  ctx.fill();
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(state.shopOpen ? 'TOKO BENIH' : 'PASAR — JUAL PANEN', m.x + 28, m.y + 44);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#8d6e63';
  ctx.fillText(state.shopOpen ? 'Benih segar setiap hari. Harga benih tetap.' : `Harga hari ini (Hari ${state.day}) — berubah tiap hari.`, m.x + 28, m.y + 66);
  ctx.fillStyle = '#e0d6c8';
  ctx.beginPath();
  ctx.arc(m.x + m.w - 32, m.y + 32, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', m.x + m.w - 32, m.y + 38);
  ctx.textAlign = 'left';
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const rowY = m.y + 92 + i * 56;
    ctx.fillStyle = i % 2 ? '#faf6ec' : '#fff';
    rr(ctx, m.x + 20, rowY, m.w - 40, 50, 8);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.arc(m.x + 48, rowY + 25, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(crop.name, m.x + 72, rowY + 22);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#8d6e63';
    ctx.fillText(`${crop.days} hari · ${crop.blurb} · benih ${state.seeds[id] || 0} · panen ${state.harvest[id] || 0}`, m.x + 72, rowY + 40);
    const price = state.shopOpen ? crop.cost : state.prices[id];
    const label = state.shopOpen ? `Beli ${price}k` : `Jual ${price}k`;
    ctx.fillStyle = state.shopOpen ? '#66bb6a' : '#ffa726';
    rr(ctx, m.x + m.w - 128, rowY + 6, 100, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, m.x + m.w - 78, rowY + 30);
    ctx.textAlign = 'left';
  }
  if (state.marketOpen) {
    ctx.fillStyle = '#42a5f5';
    rr(ctx, m.x + 28, m.y + m.h - 64, 200, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Jual Semua Panen', m.x + 128, m.y + m.h - 36);
    ctx.fillStyle = '#e65100';
    rr(ctx, m.x + m.w - 228, m.y + m.h - 64, 200, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(`Jual Jamu x${state.jamu} (${state.prices.jamu}k)`, m.x + m.w - 128, m.y + m.h - 36);
    ctx.textAlign = 'left';
  }
}

function drawGardenScene(ctx, state, time) {
  const g = LAYOUT.garden;
  // Grass.
  ctx.fillStyle = '#8bc34a';
  rr(ctx, g.x, g.y, g.w, g.h, 14);
  ctx.fill();
  ctx.fillStyle = '#7cb342';
  for (let i = 0; i < 40; i += 1) {
    const gx = g.x + 24 + ((i * 173) % (g.w - 48));
    const gy = g.y + 20 + ((i * 97) % (g.h - 40));
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dirt path below the beds.
  ctx.fillStyle = '#d7b98a';
  rr(ctx, BED_OX - 6, 548, 830, 34, 10);
  ctx.fill();
  // Scarecrow at the right end of the path: pole, crossbar, red shirt,
  // a smiling face and a wide straw hat.
  const sx = 812;
  const sy = 566;
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(sx, sy - 26);
  ctx.lineTo(sx, sy + 12);
  ctx.moveTo(sx - 18, sy - 12);
  ctx.lineTo(sx + 18, sy - 12);
  ctx.stroke();
  ctx.fillStyle = '#e53935';
  rr(ctx, sx - 16, sy - 24, 32, 24, 4);
  ctx.fill();
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(sx, sy - 30, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.arc(sx - 3, sy - 32, 1.5, 0, Math.PI * 2);
  ctx.arc(sx + 3, sy - 32, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d7a94a';
  ctx.beginPath();
  ctx.ellipse(sx, sy - 38, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx, sy - 40, 8, Math.PI, 0);
  ctx.fill();
  // Flower strip along the path.
  for (let i = 0; i < 8; i += 1) {
    const fx = 60 + i * 84;
    ctx.fillStyle = i % 2 ? '#f48fb1' : '#fff176';
    ctx.beginPath();
    ctx.arc(fx, 606, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8f00';
    ctx.beginPath();
    ctx.arc(fx, 606, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 12; i += 1) drawBed(ctx, state, i, time);
  // Rain streaks.
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(174,214,241,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i += 1) {
      const rx = ((i * 137 + time * 220) % (g.w + 40)) + g.x - 20;
      const ry = ((i * 89 + time * 420) % (g.h + 40)) + g.y - 20;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 16);
      ctx.stroke();
    }
  }
  // Water droplets.
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(79,195,247,${1 - p.t / p.life})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floating texts.
  for (const f of state.floats) {
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.globalAlpha = 1 - f.t / 1.4;
    ctx.fillText(f.text, f.x, f.y - f.t * 30);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#33691e';
  ctx.fillRect(0, 656, W, 64);
  ctx.fillStyle = '#dcedc8';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('1-4 alat · klik bedeng · B toko · M pasar · Spasi akhiri hari · Esc tutup', 18, 682);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  const season = seasonForDay(state.day);
  ctx.fillText(`Target tahun ini: 500 koin · sudah ${state.stats.earned} koin dari panen`, 18, 704);
  if (state.messageT > 0 && state.message) {
    ctx.fillStyle = '#fffde7';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(state.message, 1262, 690);
    ctx.textAlign = 'left';
  }
  void season;
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 0, W, H);
  // Decorative garden strip.
  ctx.fillStyle = '#558b2f';
  ctx.fillRect(0, 560, W, 160);
  for (let i = 0; i < 12; i += 1) {
    const cx = 40 + i * 106;
    drawPlant(ctx, CROP_ORDER[i % CROP_ORDER.length], 3, cx, 660, 1.1, time);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('KEBUN REMPAH', 640, 150);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('NUSANTARA', 640, 215);
  ctx.fillStyle = '#dcedc8';
  ctx.font = '20px sans-serif';
  ctx.fillText('Tanam cabai, tomat, wortel, jagung, kunyit & jahe — siram tiap hari,', 640, 270);
  ctx.fillText('panen di musim yang tepat, racik jamu, dan penuhi pesanan pasar!', 640, 300);
  ctx.fillStyle = '#66bb6a';
  rr(ctx, LAYOUT.titleButton.x, LAYOUT.titleButton.y, LAYOUT.titleButton.w, LAYOUT.titleButton.h, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('MULAI BERKEBUN', 640, LAYOUT.titleButton.y + 42);
  ctx.fillStyle = '#dcedc8';
  ctx.font = '15px sans-serif';
  ctx.fillText('28 hari · 4 musim · 6 tanaman rempah · target 500 koin', 640, 706);
  ctx.textAlign = 'left';
  void state;
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20,30,15,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TAHUN BERKEBUN SELESAI!', 640, 200);
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Koin akhir: ${state.coins}`, 640, 270);
  ctx.fillStyle = '#dcedc8';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Tanam: ${state.stats.planted} · Panen: ${state.stats.harvested} · Disiram: ${state.stats.watered}`, 640, 320);
  ctx.fillText(`Koin dari panen: ${state.stats.earned}`, 640, 352);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = state.coins >= 500 ? '#aeea00' : '#fff';
  ctx.fillText(state.coins >= 500 ? '★ Target 500 koin TERCAPAI! Kebunmu luar biasa! ★' : 'Target 500 koin belum tercapai — coba lagi musim depan!', 640, 410);
  ctx.fillStyle = '#66bb6a';
  rr(ctx, LAYOUT.overButton.x, LAYOUT.overButton.y, LAYOUT.overButton.w, LAYOUT.overButton.h, 14);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('MAIN LAGI', 640, LAYOUT.overButton.y + 41);
  ctx.textAlign = 'left';
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, 0, W, H);
  const m = { x: 340, y: 140, w: 600, h: 440 };
  ctx.fillStyle = '#fffdf5';
  rr(ctx, m.x, m.y, m.w, m.h, 16);
  ctx.fill();
  ctx.fillStyle = '#4e342e';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Cara Bermain', m.x + 28, m.y + 46);
  ctx.font = '15px sans-serif';
  const lines = [
    '1. Cangkul (1) bedeng kosong, lalu tanam benih (2).',
    '2. Siram (3) dengan gembor setiap hari — tanaman',
    '    kering tumbuh lambat.',
    '3. Panen (4) saat tanaman "Siap panen".',
    '4. Jual panen di Pasar (M). Harga berubah tiap hari.',
    '5. Penuhi Pesanan Harian untuk bonus koin.',
    '6. Racik Jamu dari 1 kunyit + 1 jahe — harganya tinggi!',
    '7. Tanam sesuai musim: tanaman musimnya tumbuh 1,5x.',
    '8. Hujan menyiram semua bedeng gratis.',
    '9. Akhiri Hari (Spasi) untuk maju ke hari berikut.',
    '    Target: 500 koin dalam 28 hari.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, m.x + 28, m.y + 84 + i * 30));
  ctx.fillStyle = '#8d6e63';
  ctx.font = '13px sans-serif';
  ctx.fillText('Klik di mana saja / Esc untuk menutup.', m.x + 28, m.y + m.h - 24);
}

/** Draw the whole game for the current state. */
export function drawGame(ctx, state) {
  const time = state.time;
  if (state.screen === 'title') {
    drawTitle(ctx, state, time);
    return;
  }
  if (state.screen === 'over') {
    drawTopBar(ctx, state);
    drawGardenScene(ctx, state, time);
    drawPanel(ctx, state);
    drawBottomBar(ctx, state);
    drawOver(ctx, state);
    return;
  }
  drawTopBar(ctx, state);
  drawGardenScene(ctx, state, time);
  drawPanel(ctx, state);
  drawBottomBar(ctx, state);
  if (state.shopOpen || state.marketOpen) drawModal(ctx, state);
  if (state.helpOpen) drawHelp(ctx);
  drawToolCursor(ctx, state);
}
