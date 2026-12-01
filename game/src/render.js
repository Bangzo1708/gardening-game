// Sunny Allotment — render: everything the player sees, drawn on canvas.
// One 1280x720 frame: sky and season calendar on top, seed inventory on
// the left, the beds in the middle with Mira the gardener and her watering
// can, the harvest basket and shop on the right, tools and the day's message
// along the bottom. Plants are drawn by hand at four growth stages, so a
// sprout, a leafy stem, a bush and a ripe crop all read at a glance.
// Animation (rain, bees, sparkles) runs off a frame counter, never the
// clock, so the same seed draws the same frame.
import {
  CAN_MAX, CROPS, CROP_KEYS, GOAL_COINS, GOAL_DAYS, GRID, SEASONS, TOOLS, TOOLBAR, VIEW,
} from './config.js';
import { seasonDay, seasonOf } from './world.js';

const TOOL_X = TOOLBAR.x;

function bedRect(col, row) {
  return {
    x: GRID.x + col * (GRID.cell + GRID.gap),
    y: GRID.y + row * (GRID.cell + GRID.gap),
    w: GRID.cell,
    h: GRID.cell,
  };
}

export function bedAtPoint(x, y) {
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const r = bedRect(col, row);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return row * GRID.cols + col;
    }
  }
  return -1;
}

function drawPlant(ctx, bed, rect, tick) {
  const crop = CROPS[bed.crop];
  const cx = rect.x + rect.w / 2;
  const base = rect.y + rect.h - 14;
  ctx.fillStyle = bed.water > 0 ? '#5a3a22' : '#7a5230';
  ctx.fillRect(rect.x + 6, rect.y + rect.h - 26, rect.w - 12, 20);
  if (bed.fertilized) {
    ctx.fillStyle = '#4c8a3f';
    ctx.fillRect(rect.x + 6, rect.y + rect.h - 30, rect.w - 12, 4);
  }
  if (bed.stage === 0) {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.moveTo(cx, base - 12);
    ctx.lineTo(cx - 6, base - 2);
    ctx.lineTo(cx + 6, base - 2);
    ctx.closePath();
    ctx.fill();
  } else if (bed.stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 26);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 10, base - 20, 10, 5, -0.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 10, base - 22, 10, 5, 0.5, 0, 7); ctx.fill();
  } else if (bed.stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 44);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 14, base - 30, 13, 6, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 14, base - 34, 13, 6, 0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, base - 44, 11, 6, 0, 0, 7); ctx.fill();
  } else {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 40);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 15, base - 28, 14, 6, -0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 15, base - 30, 14, 6, 0.6, 0, 7); ctx.fill();
    ctx.font = '34px serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.emoji, cx, base - 34);
    if (bed.crop === 'sunflower') {
      ctx.fillStyle = '#ffffffaa';
      ctx.beginPath(); ctx.arc(cx + 14, base - 54, 5 + Math.sin(tick / 20) * 1.5, 0, 7); ctx.fill();
    }
  }
  if (bed.water > 0) {
    ctx.fillStyle = '#4aa8ff';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('💧', rect.x + 4, rect.y + 16);
  }
  if (bed.pollinated) {
    ctx.font = '16px serif';
    ctx.textAlign = 'right';
    ctx.fillText('🐝', rect.x + rect.w - 4, rect.y + 20);
    ctx.textAlign = 'left';
  }
  if (bed.aphids) {
    ctx.font = '20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('🐛', cx, rect.y + 34);
    ctx.fillStyle = '#7a1f1f';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('APHIDS!', cx, rect.y + 12);
    ctx.textAlign = 'left';
  } else if (bed.stage === 3) {
    ctx.fillStyle = '#b96a00';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ READY! ★', cx, rect.y + 13);
    ctx.textAlign = 'left';
  }
}

function drawGardener(ctx, world, tick) {
  // Mira stands on the grass below the seed panel, watering can in hand.
  const x = 128;
  const y = 512;
  const bob = Math.sin(tick / 24) * 1.5;
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x - 14, y + 46, 12, 56);
  ctx.fillRect(x + 4, y + 46, 12, 56);
  ctx.fillStyle = '#3f7d44';
  ctx.fillRect(x - 20, y, 40, 52);
  ctx.fillStyle = '#e8b13c';
  ctx.fillRect(x - 20, y + 20, 40, 6); // apron strap
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(x, y - 14 + bob, 16, 0, 7); ctx.fill();
  ctx.fillStyle = '#e8b13c';
  ctx.beginPath(); ctx.arc(x, y - 20 + bob, 17, Math.PI, 0); ctx.fill();
  ctx.fillRect(x - 20, y - 24 + bob, 40, 5);
  // arm reaching right, watering can in hand, drops falling
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + 18, y + 14); ctx.lineTo(x + 46, y + 30); ctx.stroke();
  ctx.fillStyle = '#5b8dd9';
  ctx.fillRect(x + 42, y + 22, 34, 22);
  ctx.fillRect(x + 72, y + 26, 14, 6);
  ctx.fillStyle = '#7fb2ff';
  ctx.beginPath(); ctx.moveTo(x + 86, y + 32); ctx.lineTo(x + 94, y + 44); ctx.lineTo(x + 80, y + 44); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const dy = ((tick / 2 + i * 12) % 36);
    ctx.globalAlpha = 1 - dy / 40;
    ctx.beginPath(); ctx.arc(x + 88 + i * 4, y + 48 + dy, 3, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Mira the gardener', x + 22, y + 120);
  ctx.fillStyle = '#2f5d8a';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('💧 Watering can ' + world.water + '/' + CAN_MAX, x + 22, y + 138);
  ctx.textAlign = 'left';
}

function drawSky(ctx, world, tick) {
  const season = SEASONS[seasonOf(world.day)];
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, VIEW.width, 96);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 96, VIEW.width, VIEW.height - 96);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1180, 48, 28, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffffffcc';
  ctx.beginPath(); ctx.ellipse(200 + (tick % 400) / 8, 40, 60, 18, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(700, 30, 70, 16, 0, 0, 7); ctx.fill();
  if (world.weather === 'rainy') {
    ctx.strokeStyle = '#7fb2ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 48; i++) {
      const rx = (i * 97) % VIEW.width;
      const ry = 100 + ((i * 53 + tick * 3) % 560);
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 14); ctx.stroke();
    }
  }
  if (seasonOf(world.day) === 3) {
    // winter snowflakes drifting down
    ctx.fillStyle = '#ffffffdd';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 113 + tick) % VIEW.width;
      const sy = 100 + ((i * 71 + tick * 2) % 560);
      ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, 7); ctx.fill();
    }
  }
}

function drawTopBar(ctx, world) {
  const season = SEASONS[seasonOf(world.day)];
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sunny Allotment', 24, 44);
  ctx.font = '16px sans-serif';
  ctx.fillText(
    'Day ' + world.day + '  •  ' + season.name + ' ' + seasonDay(world.day) + '/7  •  ' + world.weather
    + (world.bees ? '  •  🐝 ' + world.bees + ' bee' + (world.bees > 1 ? 's' : '') + ' visited!' : ''),
    24, 70,
  );
  // season calendar, top right
  ctx.fillStyle = '#ffffffd9';
  ctx.fillRect(760, 14, 500, 68);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('SEASON CALENDAR — ' + season.name.toUpperCase(), 776, 34);
  SEASONS.forEach((s, i) => {
    const x = 776 + i * 118;
    ctx.fillStyle = i === seasonOf(world.day) ? '#2f7d32' : '#dfe8d8';
    ctx.fillRect(x, 42, 108, 30);
    ctx.fillStyle = i === seasonOf(world.day) ? '#fff' : '#33502f';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, x + 54, 61);
    if (i === seasonOf(world.day)) {
      for (let d = 0; d < 7; d++) {
        ctx.fillStyle = d < seasonDay(world.day) ? '#ffd23f' : '#ffffff88';
        ctx.fillRect(x + 8 + d * 14, 64, 10, 4);
      }
    }
  });
  ctx.textAlign = 'left';
}

function drawCoins(ctx, world) {
  ctx.fillStyle = '#fff8dc';
  ctx.fillRect(24, 96, 240, 44);
  ctx.fillStyle = '#7a5a00';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('🪙 ' + world.coins + ' coins', 36, 126);
  if (world.goalMet) {
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('🏆 Golden Trowel!', 170, 126);
  }
  // goal progress: earn GOAL_COINS by day GOAL_DAYS
  ctx.fillStyle = '#ffffff99';
  ctx.fillRect(24, 142, 240, 10);
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(24, 142, 240 * Math.min(1, world.earned / GOAL_COINS), 10);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = '11px sans-serif';
  ctx.fillText('Goal: earn ' + GOAL_COINS + ' coins by day ' + GOAL_DAYS + ' — ' + world.earned + '/' + GOAL_COINS, 24, 166);
}

function drawSeedPanel(ctx, world) {
  ctx.fillStyle = '#ffffffd9';
  ctx.fillRect(24, 172, 240, 330);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🌱 SEED INVENTORY', 36, 198);
  CROP_KEYS.forEach((key, i) => {
    const y = 218 + i * 54;
    const crop = CROPS[key];
    ctx.fillStyle = world.selectedSeed === key ? '#ffe9a8' : '#f2f7ee';
    ctx.fillRect(30, y, 228, 48);
    ctx.font = '26px serif';
    ctx.fillText(crop.emoji, 40, y + 36);
    ctx.fillStyle = '#1d3a1e';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name + (crop.favourite === seasonOf(world.day) ? ' ♥' : ''), 78, y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#4a6b45';
    ctx.fillText('x' + world.seeds[key] + '  •  ' + crop.days + ' days  •  sells ' + crop.sell, 78, y + 38);
    if (crop.favourite === seasonOf(world.day)) {
      ctx.fillStyle = '#2f7d32';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('♥ loves ' + SEASONS[crop.favourite].name, 252, y + 20);
      ctx.textAlign = 'left';
    }
  });
}

function drawBeds(ctx, world, tick) {
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      const rect = bedRect(col, row);
      ctx.fillStyle = '#6b4a2a';
      ctx.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8);
      ctx.fillStyle = SEASONS[seasonOf(world.day)].soil;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      const bed = world.beds[row * GRID.cols + col];
      if (bed.crop) drawPlant(ctx, bed, rect, tick);
      else {
        ctx.fillStyle = '#a08055';
        ctx.font = '13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('empty', rect.x + rect.w / 2, rect.y + rect.h / 2 + 5);
        ctx.textAlign = 'left';
      }
    }
  }
}

function drawHarvestPanel(ctx, world) {
  ctx.fillStyle = '#ffffffd9';
  ctx.fillRect(1020, 172, 236, 330);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🧺 HARVEST BASKET', 1032, 198);
  CROP_KEYS.forEach((key, i) => {
    const y = 222 + i * 56;
    const crop = CROPS[key];
    ctx.font = '24px serif';
    ctx.fillText(crop.emoji, 1032, y + 34);
    ctx.fillStyle = '#1d3a1e';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name + ' x' + world.harvest[key], 1066, y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#4a6b45';
    ctx.fillText('sells ' + crop.sell + ' each', 1066, y + 38);
    ctx.fillStyle = '#2f7d32';
    ctx.fillRect(1196, y + 10, 48, 28);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BUY ' + crop.seedCost, 1220, y + 29);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(1020, 512, 236, 40);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL ALL HARVEST', 1138, 537);
  ctx.fillStyle = '#8a6a42';
  ctx.fillRect(1020, 560, 236, 40);
  ctx.fillStyle = '#fff';
  ctx.fillText('MAKE FERTILIZER (3 🍂)', 1138, 585);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = '12px sans-serif';
  ctx.fillText('Compost: ' + world.compost + '  •  Fertilizer: ' + world.fertilizer, 1138, 620);
  ctx.fillStyle = '#1d3a1e';
  ctx.fillRect(1020, 632, 236, 56);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText('🌙 END DAY  (Space)', 1138, 654);
  ctx.font = '12px sans-serif';
  ctx.fillText('The can refills each morning', 1138, 674);
  ctx.textAlign = 'left';
}

function drawToolbar(ctx, world) {
  TOOLS.forEach((tool, i) => {
    const x = TOOL_X + i * (TOOLBAR.width + TOOLBAR.gap);
    ctx.fillStyle = world.tool === tool.id ? '#ffd23f' : '#ffffffd9';
    ctx.fillRect(x, TOOLBAR.y, TOOLBAR.width, TOOLBAR.height);
    ctx.fillStyle = '#1d3a1e';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(tool.label, x + TOOLBAR.width / 2, TOOLBAR.y + 26);
  });
  ctx.textAlign = 'left';
}

function drawMessage(ctx, world) {
  ctx.fillStyle = '#1d3a1e';
  ctx.fillRect(24, 676, 880, 32);
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.fillText(world.message, 36, 697);
}

function drawHelp(ctx) {
  ctx.fillStyle = '#000000b8';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8dc';
  ctx.fillRect(340, 130, 600, 460);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('How to play Sunny Allotment', 640, 180);
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'left';
  const lines = [
    '🌱 Pick a seed (Q W E R T), click a bed to plant it.',
    '💧 Water it with the can — watered beds grow each day.',
    '🌧️ Rain waters every bed for free. Watch the weather!',
    '♥️ Crops grow faster in their favourite season.',
    '🐝 Bees pollinate beds: faster growth and a double harvest.',
    '🐛 Aphids stop growth — wash them off with water.',
    '🍂 Compost a plant, then make fertilizer (3 compost = 1).',
    '🧺 Harvest ripe crops, sell them, buy more seeds.',
    '🏆 Earn 200 coins by day 28 for the Golden Trowel!',
    '',
    'Mouse: click beds, buttons and panels. Keyboard: 1-5 tools,',
    'Q W E R T seeds, Space next day, S sell, M mute, H help.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 380, 220 + i * 28));
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press H or click anywhere to close', 640, 560);
  ctx.textAlign = 'left';
}

function drawTitle(ctx, world, tick) {
  ctx.fillStyle = '#00000055';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#fff8dc';
  ctx.fillRect(290, 170, 700, 380);
  ctx.fillStyle = '#1d3a1e';
  ctx.font = 'bold 52px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌻 Sunny Allotment', 640, 260);
  ctx.font = '20px sans-serif';
  ctx.fillText('Plant it. Water it. Watch it grow. Sell the harvest.', 640, 300);
  ctx.font = '16px sans-serif';
  ctx.fillText('A tiny garden game: 5 crops, 4 seasons, bees, aphids, compost', 640, 330);
  ctx.fillText('and one very determined gardener with a watering can.', 640, 356);
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(490, 390, 300, 56);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  const pulse = 0.85 + Math.sin(tick / 18) * 0.15;
  ctx.globalAlpha = pulse;
  ctx.fillText('▶  CLICK TO START', 640, 426);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1d3a1e';
  ctx.font = '14px sans-serif';
  ctx.fillText('Mouse + keyboard  •  1-5 tools  •  Space ends the day  •  H for help', 640, 490);
  ctx.fillText('Goal: earn 200 coins by day 28 and win the Golden Trowel', 640, 516);
  ctx.textAlign = 'left';
}

/** Draw one full frame of the game. `screen` is 'title' or 'play'. */
export function drawGame(ctx, world, screen, tick, showHelp) {
  drawSky(ctx, world, tick);
  drawTopBar(ctx, world);
  drawCoins(ctx, world);
  drawSeedPanel(ctx, world);
  drawBeds(ctx, world, tick);
  drawGardener(ctx, world, tick);
  drawHarvestPanel(ctx, world);
  drawToolbar(ctx, world);
  drawMessage(ctx, world);
  if (showHelp) drawHelp(ctx);
  else if (screen === 'title') drawTitle(ctx, world, tick);
}
