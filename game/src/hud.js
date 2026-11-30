// hud.js — bars, inventory, day/night dial, messages, prompts.
// One job: everything the player reads on screen, in the same art as the world.

import { DAY_LEN, NIGHT_LEN, CYCLE_LEN } from './world.js';

export function bar(ctx, x, y, w, h, frac, fill, label, value) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 34, 0.62)';
  ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h, 6); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 10, y + h / 2 + 1);
  ctx.textAlign = 'right';
  ctx.fillText(String(value), x + w - 10, y + h / 2 + 1);
  ctx.restore();
}

const INV = [
  { key: 'wood', label: 'Wood' },
  { key: 'stone', label: 'Stone' },
  { key: 'berry', label: 'Berry' },
  { key: 'fish', label: 'Fish' },
];

// Canvas-drawn inventory icons: no emoji font needed, they read at any size.
export function drawInvIcon(ctx, key, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (key === 'wood') {
    ctx.fillStyle = '#7a5230';
    ctx.beginPath(); ctx.roundRect(-s * 0.55, -s * 0.28, s * 1.1, s * 0.56, s * 0.2); ctx.fill();
    ctx.fillStyle = '#c98f4e';
    ctx.beginPath(); ctx.arc(s * 0.55, 0, s * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s * 0.55, 0, s * 0.14, 0, Math.PI * 2); ctx.stroke();
  } else if (key === 'stone') {
    ctx.fillStyle = '#7d8ea0';
    ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.5, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b8c6d4';
    ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.1, s * 0.24, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'berry') {
    ctx.fillStyle = '#7a4a9e';
    ctx.beginPath(); ctx.arc(-s * 0.22, -s * 0.08, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.22, -s * 0.08, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, s * 0.22, s * 0.24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c98fd6';
    ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.16, s * 0.07, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'fish') {
    ctx.fillStyle = '#4da6d6';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.48, s * 0.26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.42, 0); ctx.lineTo(-s * 0.72, -s * 0.26); ctx.lineTo(-s * 0.72, s * 0.26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0b2233';
    ctx.beginPath(); ctx.arc(s * 0.28, -s * 0.04, s * 0.05, 0, Math.PI * 2); ctx.fill();
  } else if (key === 'torch') {
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.55); ctx.quadraticCurveTo(s * 0.3, -s * 0.1, s * 0.16, s * 0.18);
    ctx.quadraticCurveTo(0, s * 0.3, -s * 0.16, s * 0.18); ctx.quadraticCurveTo(-s * 0.3, -s * 0.1, 0, -s * 0.55);
    ctx.fill();
    ctx.fillStyle = '#ffd878';
    ctx.beginPath(); ctx.arc(0, s * 0.02, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-s * 0.05, s * 0.24, s * 0.1, s * 0.3);
  } else if (key === 'spear') {
    ctx.strokeStyle = '#c8d4de'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s * 0.5); ctx.lineTo(0, -s * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.22, -s * 0.28); ctx.lineTo(0, -s * 0.52); ctx.lineTo(s * 0.22, -s * 0.28); ctx.stroke();
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, s * 0.1); ctx.lineTo(0, s * 0.55); ctx.stroke();
  }
  ctx.restore();
}

export function drawHUD(ctx, G) {
  const p = G.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Top-left: title chip + day.
  ctx.fillStyle = 'rgba(8, 18, 34, 0.62)';
  ctx.beginPath(); ctx.roundRect(16, 14, 300, 46, 10); ctx.fill();
  ctx.fillStyle = '#ffd878';
  ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('❄️ FROSTLINE', 30, 46);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`Day ${Math.min(7, G.day)} / 7`, 218, 45);

  // Meters (plain labels: the bar colour carries the meaning).
  bar(ctx, 16, 72, 300, 30, p.hp / 100, p.hp < 30 ? '#ff5b4d' : '#e0524d', 'Health', Math.ceil(p.hp));
  bar(ctx, 16, 110, 300, 30, p.hunger / 100, p.hunger < 30 ? '#ff9a3d' : '#e8913a', 'Hunger', Math.ceil(p.hunger));
  bar(ctx, 16, 148, 300, 30, p.warmth / 100, p.warmth < 30 ? '#5eb8ff' : '#3fa7d6', 'Warmth', Math.ceil(p.warmth));
  if (G.sky.night) {
    ctx.fillStyle = '#9fd8ff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('🌙 NIGHT — wolves hunt', 16, 200);
  } else if (G.sky.dayF > 0.8) {
    ctx.fillStyle = '#ffb066';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('🌇 Dusk soon — get to fire!', 16, 200);
  }
  if (G.weather.blizzard) {
    ctx.fillStyle = '#cfe6f5';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('🌨️ BLIZZARD — seek shelter!', 16, 226);
  }

  // Day/night dial, top-right.
  const cx = 1180, cy = 66, r = 46;
  ctx.fillStyle = 'rgba(8, 18, 34, 0.62)';
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = G.sky.night ? '#16233d' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  // day arc (gold) / night arc (dark blue)
  ctx.strokeStyle = '#ffd878'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (DAY_LEN / CYCLE_LEN) * Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#5b7fb5';
  ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2 + (DAY_LEN / CYCLE_LEN) * Math.PI * 2, -Math.PI / 2 + Math.PI * 2); ctx.stroke();
  const a = G.sky.angle;
  const hx = cx + Math.cos(a) * (r - 12), hy = cy + Math.sin(a) * (r - 12);
  ctx.fillStyle = G.sky.night ? '#f4f1de' : '#ff9d00';
  ctx.beginPath(); ctx.arc(hx, hy, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(G.sky.night ? '🌙 NIGHT' : '☀️ DAY', cx, cy + r + 32);

  // Inventory row, bottom centre.
  const slots = 6;
  const sw = 86, gap = 10;
  const total = slots * sw + (slots - 1) * gap;
  const x0 = (1280 - total) / 2, y0 = 720 - 104;
  ctx.fillStyle = 'rgba(8, 18, 34, 0.62)';
  ctx.beginPath(); ctx.roundRect(x0 - 14, y0 - 34, total + 28, 128, 12); ctx.fill();
  ctx.fillStyle = '#cfe6f5';
  ctx.font = 'bold 18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('INVENTORY  —  Q: eat  •  C: craft  •  E / click: gather', 640, y0 - 12);
  const items = [...INV];
  if (p.torch) items.push({ key: 'torch', label: 'Torch' });
  if (p.spear) items.push({ key: 'spear', label: 'Spear' });
  for (let i = 0; i < slots; i++) {
    const x = x0 + i * (sw + gap);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x, y0, sw, sw, 10); ctx.fill(); ctx.stroke();
    const it = items[i];
    if (it) {
      drawInvIcon(ctx, it.key, x + sw / 2, y0 + 30, 26);
      const count = it.key === 'torch' || it.key === 'spear' ? '✓' : String(G.inv[it.key] || 0);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 21px system-ui, sans-serif';
      ctx.fillText(count, x + sw / 2, y0 + 64);
      ctx.fillStyle = '#b8cfe0';
      ctx.font = '15px system-ui, sans-serif';
      ctx.fillText(it.label, x + sw / 2, y0 + 80);
    }
  }

  // Messages (top centre, newest last).
  ctx.textAlign = 'center';
  G.messages.slice(-3).forEach((m, i) => {
    const age = G.time - m.t;
    if (age > 6) return;
    ctx.globalAlpha = Math.max(0, 1 - (age - 4.5) / 1.5);
    ctx.fillStyle = 'rgba(8, 18, 34, 0.66)';
    ctx.font = 'bold 19px system-ui, sans-serif';
    const wdt = ctx.measureText(m.txt).width + 36;
    ctx.beginPath(); ctx.roundRect(640 - wdt / 2, 130 + i * 34, wdt, 28, 8); ctx.fill();
    ctx.fillStyle = m.col || '#ffffff';
    ctx.fillText(m.txt, 640, 130 + i * 34 + 20);
  });
  ctx.globalAlpha = 1;

  // Context prompt near the player.
  if (G.state === 'playing' && !G.craftOpen) {
    let hint = '';
    if (G.nearNode) hint = `E — gather ${G.nearNode}`;
    else if (G.nearHole) hint = 'E — fish at the ice hole';
    else if (G.wolves.length > 0 && p.spear) hint = 'Click a wolf — drive it off with your spear!';
    if (hint) {
      ctx.fillStyle = 'rgba(8, 18, 34, 0.7)';
      ctx.font = 'bold 19px system-ui, sans-serif';
      const wdt = ctx.measureText(hint).width + 30;
      ctx.beginPath(); ctx.roundRect(640 - wdt / 2, 720 - 168, wdt, 30, 8); ctx.fill();
      ctx.fillStyle = '#ffd878';
      ctx.fillText(hint, 640, 720 - 168 + 21);
    }
  }
  ctx.restore();
}

export function drawTitle(ctx, G) {
  ctx.save();
  // Frosty gradient sky + aurora band.
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#0d1b33'); g.addColorStop(0.55, '#1d3a5c'); g.addColorStop(1, '#0a1424');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    const base = 90 + i * 52;
    ctx.moveTo(0, base);
    for (let x = 0; x <= 1280; x += 60) ctx.lineTo(x, base + Math.sin(x * 0.008 + G.time * 0.4 + i * 2) * 24);
    ctx.lineTo(1280, base + 40); ctx.lineTo(0, base + 40); ctx.closePath();
    ctx.fillStyle = ['rgba(64,224,160,0.25)', 'rgba(80,180,255,0.2)', 'rgba(180,120,255,0.14)'][i];
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moon + mountains + pines silhouette
  ctx.fillStyle = '#f4f1de';
  ctx.beginPath(); ctx.arc(1060, 110, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16283f';
  ctx.beginPath(); ctx.moveTo(0, 560);
  for (const [px, py] of [[140, 430], [320, 500], [520, 420], [760, 510], [980, 440], [1280, 520]]) ctx.lineTo(px, py);
  ctx.lineTo(1280, 720); ctx.lineTo(0, 720); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eef5fb';
  ctx.fillRect(0, 600, 1280, 120);
  // Pine silhouettes and the trapper by the fire, on the snow.
  const pineSil = (x, y, s) => {
    ctx.fillStyle = '#123524';
    ctx.beginPath(); ctx.moveTo(x, y - 70 * s); ctx.lineTo(x + 34 * s, y); ctx.lineTo(x - 34 * s, y); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, y - 100 * s); ctx.lineTo(x + 24 * s, y - 34 * s); ctx.lineTo(x - 24 * s, y - 34 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#eef6fb';
    ctx.beginPath(); ctx.moveTo(x, y - 100 * s); ctx.lineTo(x + 10 * s, y - 74 * s); ctx.lineTo(x - 10 * s, y - 74 * s); ctx.closePath(); ctx.fill();
  };
  pineSil(120, 690, 1.1); pineSil(980, 695, 1.3); pineSil(1150, 688, 0.9); pineSil(760, 700, 0.8);
  // trapper: hooded teal figure with a lantern
  ctx.fillStyle = '#1f6f6b';
  ctx.beginPath(); ctx.moveTo(392, 606); ctx.quadraticCurveTo(408, 614, 406, 636); ctx.lineTo(404, 648); ctx.lineTo(380, 648); ctx.lineTo(378, 636); ctx.quadraticCurveTo(376, 614, 392, 606); ctx.fill();
  ctx.fillStyle = '#175450';
  ctx.beginPath(); ctx.arc(392, 606, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffcf6e';
  ctx.fillRect(404, 626, 7, 10);
  // campfire glow on the snow
  const lg = ctx.createRadialGradient(300, 640, 8, 300, 640, 150);
  lg.addColorStop(0, 'rgba(255, 170, 60, 0.55)'); lg.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(300, 640, 150, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath(); ctx.moveTo(300, 600); ctx.quadraticCurveTo(316, 624, 308, 642); ctx.quadraticCurveTo(300, 650, 292, 642); ctx.quadraticCurveTo(284, 624, 300, 600); ctx.fill();
  ctx.fillStyle = '#ffd878';
  ctx.beginPath(); ctx.moveTo(300, 614); ctx.quadraticCurveTo(309, 628, 305, 640); ctx.quadraticCurveTo(300, 645, 295, 640); ctx.quadraticCurveTo(291, 628, 300, 614); ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd878';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('❄️ FROSTLINE ❄️', 640, 210);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Survive 7 arctic nights', 640, 262);
  ctx.fillStyle = '#9fd8ff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText('Gather by day  •  Craft before dark  •  Survive the night', 640, 306);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '21px system-ui, sans-serif';
  ctx.fillText('WASD / arrows — move      E / click — gather & fish      Q — eat      C — craft', 640, 380);
  ctx.fillText('Warmth drains at night and in blizzards. Fire and igloo save you. Wolves hunt after dark.', 640, 414);
  // Start button
  const pulse = 1 + Math.sin(G.time * 3) * 0.04;
  ctx.save();
  ctx.translate(640, 500); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e8913a';
  ctx.beginPath(); ctx.roundRect(-150, -34, 300, 68, 14); ctx.fill();
  ctx.strokeStyle = '#ffd878'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-150, -34, 300, 68, 14); ctx.stroke();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('▶  START', 0, 11);
  ctx.restore();
  ctx.fillStyle = '#8fa3b5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('Survive to dawn of Day 8 to win. Health 0 = the cold wins.', 640, 580);
  ctx.restore();
}

export function drawEnd(ctx, G, win) {
  ctx.save();
  ctx.fillStyle = win ? 'rgba(10, 40, 26, 0.78)' : 'rgba(20, 10, 16, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = win ? '#7fe0a0' : '#ff8a7a';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(win ? '🏆 YOU SURVIVED!' : '☠️ THE COLD WINS', 640, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(win ? 'Dawn of Day 8 — seven nights behind you.' : `You ${G.stats.endReason || 'fell'} on Day ${G.day}.`, 640, 238);
  const rows = [
    ['Nights survived', String(G.stats.nights)],
    ['Resources gathered', String(G.stats.gathered)],
    ['Items crafted', String(G.stats.crafted)],
    ['Wolves driven off', String(G.stats.wolvesDriven)],
    ['Wood / Stone / Berries / Fish', `${G.inv.wood} / ${G.inv.stone} / ${G.inv.berry} / ${G.inv.fish}`],
  ];
  ctx.font = '26px system-ui, sans-serif';
  rows.forEach(([k, v], i) => {
    const y = 310 + i * 46;
    ctx.fillStyle = '#9fd8ff'; ctx.textAlign = 'right';
    ctx.fillText(k, 600, y);
    ctx.fillStyle = '#ffffff'; ctx.textAlign = 'left';
    ctx.fillText(v, 680, y);
  });
  ctx.fillStyle = '#e8913a';
  ctx.beginPath(); ctx.roundRect(490, 580, 300, 64, 14); ctx.fill();
  ctx.fillStyle = '#1a1206';
  ctx.font = 'bold 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('↻  PLAY AGAIN', 640, 622);
  ctx.restore();
}
