// gather.js — resource nodes, gathering, fishing, pickups.
// One job: everything the player collects from the world.

import { WORLD_W, WORLD_H } from './world.js';

export const NODE_DEFS = {
  driftwood: { label: 'Driftwood', gives: 'wood', icon: '🪵', col: '#c98f4e', amount: 2 },
  pine: { label: 'Pine branch', gives: 'wood', icon: '🌲', col: '#2e8a58', amount: 2 },
  berry: { label: 'Berries', gives: 'berry', icon: '🫐', col: '#e06ba8', amount: 3 },
  stone: { label: 'Stone', gives: 'stone', icon: '🪨', col: '#9fb0c0', amount: 2 },
};

export function makeNodes(rnd) {
  const nodes = [];
  const place = (type, n, minX, maxX, minY, maxY) => {
    for (let i = 0; i < n; i++) {
      nodes.push({
        type, x: minX + rnd() * (maxX - minX), y: minY + rnd() * (maxY - minY),
        amount: 3, max: 3, respawn: 0, wob: rnd() * 6.28,
      });
    }
  };
  place('driftwood', 9, 120, WORLD_W - 120, 120, WORLD_H - 120);
  place('pine', 12, 150, WORLD_W - 150, 150, WORLD_H - 150);
  place('berry', 8, 120, WORLD_W - 120, 120, WORLD_H - 120);
  place('stone', 9, 120, WORLD_W - 120, 120, WORLD_H - 120);
  return nodes;
}

export function nearestNode(G, maxD) {
  let best = null, bd = maxD;
  for (const n of G.nodes) {
    if (n.amount <= 0) continue;
    const d = Math.hypot(G.player.x - n.x, G.player.y - n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

export function nearHole(G) {
  return Math.hypot(G.player.x - G.hole.x, G.player.y - G.hole.y) < 70;
}

export function gather(G, sfx) {
  const p = G.player;
  // Fishing first if standing at the hole.
  if (nearHole(G)) {
    if (G.fishCd > 0) { G.msg('The hole is quiet… wait a moment.', '#cfe6f5'); return; }
    G.fishCd = 2.2;
    G.inv.fish += 1;
    G.stats.gathered += 1;
    G.floats.push({ x: p.x, y: p.y - 46, txt: '+1 Fish', col: '#7fd4ff', t: 0 });
    if (sfx) sfx('pickup');
    return;
  }
  const n = nearestNode(G, 64);
  if (!n) { G.msg('Nothing to gather here — walk to a glowing node.', '#cfe6f5'); return; }
  const def = NODE_DEFS[n.type];
  n.amount -= 1;
  if (n.amount <= 0) n.respawn = 45; // regrows after 45 s
  G.inv[def.gives] += def.amount;
  G.stats.gathered += def.amount;
  G.floats.push({ x: n.x, y: n.y - 30, txt: `+${def.amount} ${def.label}`, col: def.col, t: 0 });
  if (sfx) sfx('pickup');
}

export function updateGather(G, dt) {
  if (G.fishCd > 0) G.fishCd -= dt;
  for (const n of G.nodes) {
    if (n.amount <= 0) {
      n.respawn -= dt;
      if (n.respawn <= 0) { n.amount = n.max; }
    }
  }
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter(f => f.t < 1.4);
}

export function drawNodes(ctx, G, cam) {
  // Ice hole prompt ring.
  const holePulse = 1 + Math.sin(G.time * 3) * 0.12;
  ctx.strokeStyle = 'rgba(255, 210, 120, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(G.hole.x, G.hole.y, 34 * holePulse, 24 * holePulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#0b2233';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.strokeText('ICE HOLE — fish here', G.hole.x, G.hole.y - 34);
  ctx.fillText('ICE HOLE — fish here', G.hole.x, G.hole.y - 34);

  for (const n of G.nodes) {
    if (n.amount <= 0) continue;
    if (n.x < cam.x - 60 || n.x > cam.x + 1340 || n.y < cam.y - 60 || n.y > cam.y + 780) continue;
    const pulse = 1 + Math.sin(G.time * 2.5 + n.wob) * 0.1;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.scale(pulse, pulse);
    if (n.type === 'driftwood') {
      ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16, 4); ctx.lineTo(14, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(16, 6); ctx.stroke();
    } else if (n.type === 'pine') {
      ctx.fillStyle = '#1d5c3f';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(18, 2); ctx.lineTo(-18, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#eef6fb';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(8, -18); ctx.lineTo(-8, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4a3220'; ctx.fillRect(-3, 2, 6, 10);
    } else if (n.type === 'berry') {
      ctx.fillStyle = '#2e6b45';
      ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7a4a9e';
      ctx.beginPath(); ctx.arc(-6, -4, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -2, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 6, 5, 0, Math.PI * 2); ctx.fill();
    } else if (n.type === 'stone') {
      ctx.fillStyle = '#7d8ea0';
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#b8c6d4';
      ctx.beginPath(); ctx.ellipse(-4, -4, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    // amount pips
    ctx.fillStyle = '#fff';
    for (let i = 0; i < n.amount; i++) {
      ctx.beginPath(); ctx.arc(n.x - 10 + i * 10, n.y + 22, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Floating pickup texts.
  ctx.textAlign = 'center';
  for (const f of G.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillStyle = f.col;
    ctx.fillText(f.txt, f.x, f.y - f.t * 34);
  }
  ctx.globalAlpha = 1;
}
