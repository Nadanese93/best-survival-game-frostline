// craft.js — recipes and the craft menu.
// One job: turn gathered resources into answers to danger.

export const RECIPES = [
  { id: 'fire', name: 'Campfire', icon: '🔥', cost: { wood: 4, stone: 2 }, key: '1',
    desc: 'Restores Warmth, scares wolves away.' },
  { id: 'igloo', name: 'Igloo', icon: '🧊', cost: { wood: 6, stone: 4 }, key: '2',
    desc: 'Shelter: restores Warmth, blocks blizzards.' },
  { id: 'torch', name: 'Torch', icon: '🕯️', cost: { wood: 2, fish: 1 }, key: '3',
    desc: 'Fish-oil light — see the night coming.' },
  { id: 'spear', name: 'Spear', icon: '🔱', cost: { wood: 3, stone: 1 }, key: '4',
    desc: 'Drive off a wolf with a click.' },
];

export function canCraft(G, r) {
  return Object.entries(r.cost).every(([k, v]) => (G.inv[k] || 0) >= v);
}

export function craft(G, id, sfx) {
  const r = RECIPES.find(x => x.id === id);
  if (!r) return false;
  if (!canCraft(G, r)) {
    const missing = Object.entries(r.cost).filter(([k, v]) => (G.inv[k] || 0) < v)
      .map(([k, v]) => `${v - (G.inv[k] || 0)} more ${k}`).join(', ');
    G.msg(`Need ${missing} for ${r.name}.`, '#ffb066');
    return false;
  }
  for (const [k, v] of Object.entries(r.cost)) G.inv[k] -= v;
  const p = G.player;
  if (r.id === 'fire') {
    G.structures.push({ type: 'fire', x: p.x + p.dir * 46, y: p.y + 14, flick: Math.random() * 6 });
    G.floats.push({ x: p.x, y: p.y - 46, txt: 'Campfire built!', col: '#ffb066', t: 0 });
  } else if (r.id === 'igloo') {
    G.structures.push({ type: 'igloo', x: p.x + p.dir * 60, y: p.y + 10 });
    G.floats.push({ x: p.x, y: p.y - 46, txt: 'Igloo built — shelter!', col: '#9fd8ff', t: 0 });
  } else if (r.id === 'torch') {
    p.torch = true;
    G.floats.push({ x: p.x, y: p.y - 46, txt: 'Torch lit!', col: '#ffd878', t: 0 });
  } else if (r.id === 'spear') {
    p.spear = true;
    G.floats.push({ x: p.x, y: p.y - 46, txt: 'Spear crafted!', col: '#c8d4de', t: 0 });
  }
  G.stats.crafted += 1;
  if (sfx) sfx('craft');
  return true;
}

export function drawStructures(ctx, G, cam) {
  for (const s of G.structures) {
    if (s.x < cam.x - 120 || s.x > cam.x + 1400 || s.y < cam.y - 120 || s.y > cam.y + 840) continue;
    if (s.type === 'fire') {
      const fl = 1 + Math.sin(G.time * 9 + s.flick) * 0.14;
      // warm light pool
      const lg = ctx.createRadialGradient(s.x, s.y - 10, 8, s.x, s.y - 10, 150);
      lg.addColorStop(0, 'rgba(255, 170, 60, 0.5)');
      lg.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(s.x, s.y - 10, 150, 0, Math.PI * 2); ctx.fill();
      // stone ring
      ctx.fillStyle = '#7d8ea0';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 22, s.y + Math.sin(a) * 10, 6, 0, Math.PI * 2); ctx.fill();
      }
      // logs
      ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x - 14, s.y + 4); ctx.lineTo(s.x + 14, s.y - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x - 14, s.y - 4); ctx.lineTo(s.x + 14, s.y + 4); ctx.stroke();
      // flame
      ctx.save();
      ctx.translate(s.x, s.y - 8); ctx.scale(fl, fl);
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.quadraticCurveTo(14, -8, 8, 6); ctx.quadraticCurveTo(0, 12, -8, 6); ctx.quadraticCurveTo(-14, -8, 0, -30);
      ctx.fill();
      ctx.fillStyle = '#ffd878';
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.quadraticCurveTo(8, -4, 4, 5); ctx.quadraticCurveTo(0, 9, -4, 5); ctx.quadraticCurveTo(-8, -4, 0, -18);
      ctx.fill();
      ctx.restore();
      // embers
      ctx.fillStyle = 'rgba(255, 140, 40, 0.9)';
      for (let i = 0; i < 3; i++) {
        const ey = s.y - 34 - ((G.time * 22 + i * 17) % 26);
        ctx.beginPath(); ctx.arc(s.x + Math.sin(G.time * 3 + i * 2) * 8, ey, 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (s.type === 'igloo') {
      // light pool inside
      const lg = ctx.createRadialGradient(s.x, s.y, 6, s.x, s.y, 110);
      lg.addColorStop(0, 'rgba(160, 210, 255, 0.25)');
      lg.addColorStop(1, 'rgba(160, 210, 255, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(s.x, s.y, 110, 0, Math.PI * 2); ctx.fill();
      // dome of ice blocks
      ctx.fillStyle = '#cfe6f5';
      ctx.beginPath(); ctx.arc(s.x, s.y, 46, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8fb8d4'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, 46, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y, 30, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x - 30, s.y - 8); ctx.lineTo(s.x + 30, s.y - 8); ctx.stroke();
      // doorway
      ctx.fillStyle = '#0b2233';
      ctx.beginPath(); ctx.arc(s.x, s.y, 13, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0b2233';
      ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText('IGLOO — shelter', s.x, s.y - 56);
      ctx.fillText('IGLOO — shelter', s.x, s.y - 56);
    }
  }
}

export function drawCraftMenu(ctx, G) {
  if (!G.craftOpen) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 34, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  const x0 = 340, y0 = 110, w = 600, h = 500;
  ctx.fillStyle = '#10233d';
  ctx.strokeStyle = '#4d7ea8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 16); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd878';
  ctx.font = 'bold 34px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CRAFT  —  spend wood to stay alive', 640, y0 + 52);
  ctx.fillStyle = '#cfe6f5';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Wood spent on fire cannot become a spear. Choose well.', 640, y0 + 84);
  RECIPES.forEach((r, i) => {
    const y = y0 + 120 + i * 92;
    const ok = canCraft(G, r);
    ctx.fillStyle = ok ? '#1d3a5c' : '#1a2636';
    ctx.strokeStyle = ok ? '#6fb7e8' : '#3a4a5e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(x0 + 24, y, w - 48, 76, 10); ctx.fill(); ctx.stroke();
    ctx.font = '34px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(r.icon, x0 + 42, y + 50);
    ctx.fillStyle = ok ? '#ffffff' : '#8fa3b5';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(`${r.key}. ${r.name}`, x0 + 96, y + 32);
    ctx.fillStyle = '#b8cfe0';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(r.desc, x0 + 96, y + 58);
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    ctx.fillStyle = ok ? '#7fe0a0' : '#ff9a8a';
    ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(cost, x0 + w - 44, y + 46);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = '#8fa3b5';
  ctx.font = '18px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('Click a recipe or press 1–4  •  C or Esc to close', 640, y0 + h - 18);
  ctx.restore();
}
