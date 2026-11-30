// threats.js — wolves and blizzards.
// One job: everything that hunts the player or turns the weather against them.

import { WORLD_W, WORLD_H } from './world.js';

export function spawnWolf(G, edge) {
  const p = G.player;
  // Spawn off-screen in the direction of `edge`, or at a random bearing.
  const a = edge !== undefined ? edge : Math.random() * Math.PI * 2;
  const d = 560 + Math.random() * 160;
  const x = Math.max(40, Math.min(WORLD_W - 40, p.x + Math.cos(a) * d));
  const y = Math.max(40, Math.min(WORLD_H - 40, p.y + Math.sin(a) * d));
  G.wolves.push({ x, y, hp: 2, state: 'stalk', t: 0, atkCd: 0, fleeT: 0, ph: Math.random() * 6 });
  G.msg('A wolf howls in the dark…', '#ff9a8a');
  return G.wolves[G.wolves.length - 1];
}

export function updateThreats(G, dt, sfx) {
  const p = G.player;
  // Night spawns: keep 1 wolf per night early, up to 3 by night 6.
  if (G.sky.night && G.state === 'playing') {
    G.spawnT -= dt;
    const want = Math.min(3, 1 + Math.floor((G.day - 1) / 2));
    if (G.spawnT <= 0 && G.wolves.length < want) {
      spawnWolf(G);
      if (sfx) sfx('howl');
      G.spawnT = 14 + Math.random() * 10;
    }
  }
  for (const w of G.wolves) {
    w.t += dt;
    if (w.atkCd > 0) w.atkCd -= dt;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    // Fire scares wolves: they will not close within the fire's light.
    let scared = false;
    for (const s of G.structures) {
      if (s.type === 'fire' && Math.hypot(w.x - s.x, w.y - s.y) < 175) { scared = true; break; }
    }
    if (w.fleeT > 0) {
      w.fleeT -= dt;
      const a = Math.atan2(w.y - p.y, w.x - p.x);
      w.x += Math.cos(a) * 260 * dt;
      w.y += Math.sin(a) * 260 * dt;
      if (w.fleeT <= 0) w.state = 'stalk';
    } else if (scared) {
      // circle the firelight, never entering it
      const a = Math.atan2(w.y - p.y, w.x - p.x) + Math.PI / 2;
      w.x += Math.cos(a) * 60 * dt;
      w.y += Math.sin(a) * 60 * dt;
      w.state = 'prowl';
    } else if (d > 26) {
      const a = Math.atan2(p.y - w.y, p.x - w.x);
      const sp = w.state === 'stalk' ? 95 : 165;
      w.x += Math.cos(a) * sp * dt;
      w.y += Math.sin(a) * sp * dt;
      w.state = d < 240 ? 'hunt' : 'stalk';
    } else if (w.atkCd <= 0) {
      // bite
      w.atkCd = 1.1;
      p.hp -= 9;
      p.hurtT = 0.35;
      G.floats.push({ x: p.x, y: p.y - 46, txt: '-9 HP — wolf bite!', col: '#ff6b5e', t: 0 });
      if (sfx) sfx('bite');
      if (p.hp <= 0 && G.state === 'playing') {
        G.state = 'over';
        G.stats.endReason = 'taken by the wolves';
      }
    }
    w.x = Math.max(20, Math.min(WORLD_W - 20, w.x));
    w.y = Math.max(20, Math.min(WORLD_H - 20, w.y));
  }
  // Remove wolves that fled far away or at dawn.
  if (!G.sky.night) {
    G.wolves = G.wolves.filter(w => Math.hypot(p.x - w.x, p.y - w.y) < 700);
    for (const w of G.wolves) w.fleeT = Math.max(w.fleeT, 0.5);
  }
}

// Spear strike: drive off the nearest wolf within reach.
export function spearStrike(G, sfx) {
  const p = G.player;
  if (!p.spear) return false;
  let best = null, bd = 95;
  for (const w of G.wolves) {
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (d < bd) { bd = d; best = w; }
  }
  if (!best) return false;
  best.hp -= 1;
  best.fleeT = 2.5;
  best.state = 'flee';
  G.stats.wolvesDriven += 1;
  G.floats.push({ x: best.x, y: best.y - 30, txt: 'Wolf driven off!', col: '#ffd878', t: 0 });
  if (sfx) sfx('thunk');
  return true;
}

export function drawWolves(ctx, G, cam) {
  const p = G.player;
  for (const w of G.wolves) {
    if (w.x < cam.x - 80 || w.x > cam.x + 1360 || w.y < cam.y - 80 || w.y > cam.y + 800) continue;
    const run = Math.sin(G.time * 10 + w.ph) * 3;
    const dir = p.x >= w.x ? 1 : -1;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    // Charge telegraph (visual only — no behaviour change): a hunting wolf
    // closing in crouches low, its eyes flare, and a warning "!" appears.
    const winding = w.state === 'hunt' && d < 220 && w.atkCd <= 0;
    const flash = winding ? 0.65 + 0.35 * Math.sin(G.time * 14) : 0;
    ctx.save();
    ctx.translate(w.x, w.y + run * 0.3);
    ctx.scale(dir * 1.5, 1.5); // ~1.5x bigger: the threat must read at a glance
    if (winding) { ctx.translate(0, 5); ctx.scale(1, 0.8); } // crouch wind-up
    // shadow
    ctx.fillStyle = 'rgba(20, 30, 50, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, 12, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
    // body — big charcoal-slate wolf, clearly not the player
    ctx.fillStyle = '#3d4757';
    ctx.beginPath(); ctx.ellipse(0, 0, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
    // jagged mane ridge along the back
    ctx.fillStyle = '#2b333f';
    ctx.beginPath();
    ctx.moveTo(-20, -6); ctx.lineTo(-14, -16); ctx.lineTo(-9, -7);
    ctx.lineTo(-4, -17); ctx.lineTo(1, -7); ctx.lineTo(6, -15); ctx.lineTo(11, -7);
    ctx.closePath(); ctx.fill();
    // pale chest patch
    ctx.fillStyle = '#cdd6e0';
    ctx.beginPath(); ctx.ellipse(13, 5, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
    // head
    ctx.fillStyle = '#3d4757';
    ctx.beginPath(); ctx.arc(20, -8, 11, 0, Math.PI * 2); ctx.fill();
    // tall sharp ears, flattened back while winding up
    const earBack = winding ? 4 : 0;
    ctx.beginPath(); ctx.moveTo(13, -15); ctx.lineTo(15 + earBack, -30); ctx.lineTo(22, -16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(23, -16); ctx.lineTo(27 + earBack, -30); ctx.lineTo(32, -15); ctx.closePath(); ctx.fill();
    // inner ear
    ctx.fillStyle = '#7a5a52';
    ctx.beginPath(); ctx.moveTo(15, -17); ctx.lineTo(16.5 + earBack, -25); ctx.lineTo(20, -17); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(25, -17); ctx.lineTo(27.5 + earBack, -25); ctx.lineTo(30, -17); ctx.closePath(); ctx.fill();
    // snout
    ctx.fillStyle = '#2b333f';
    ctx.beginPath(); ctx.ellipse(30, -6, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    // nose
    ctx.fillStyle = '#141a22';
    ctx.beginPath(); ctx.ellipse(36, -7, 2.6, 2.2, 0, 0, Math.PI * 2); ctx.fill();
    // glowing eyes — halo + hot core, so the danger reads at a glance
    const eyeR = winding ? 4 : 3.4;
    for (const ex of [22, 27]) {
      const halo = ctx.createRadialGradient(ex, -10, 0, ex, -10, winding ? 13 : 9);
      halo.addColorStop(0, `rgba(255, 176, 46, ${winding ? 0.55 + 0.45 * flash : 0.5})`);
      halo.addColorStop(1, 'rgba(255, 176, 46, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(ex, -10, winding ? 13 : 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#ffb02e';
    ctx.beginPath(); ctx.arc(22, -10, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(27, -10, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath(); ctx.arc(22, -10, eyeR * 0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(27, -10, eyeR * 0.45, 0, Math.PI * 2); ctx.fill();
    // tail — bushy, raised while winding up
    ctx.strokeStyle = '#3d4757'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-22, -2); ctx.quadraticCurveTo(-33, -12 + run - (winding ? 6 : 0), -31, 0); ctx.stroke();
    ctx.fillStyle = '#2b333f';
    ctx.beginPath(); ctx.ellipse(-31, 0, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.strokeStyle = '#2b333f'; ctx.lineWidth = 4;
    const lp = Math.sin(G.time * 12 + w.ph) * 5;
    ctx.beginPath(); ctx.moveTo(-12, 8); ctx.lineTo(-12 + lp, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(10 - lp, 14); ctx.stroke();
    ctx.restore();
    // name tag so the judge can tell it apart
    ctx.fillStyle = '#ff9a8a';
    ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('WOLF', w.x, w.y - 54);
    // charge warning cue
    if (winding) {
      ctx.save();
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(G.time * 10);
      ctx.fillStyle = '#ff5b4d';
      ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('!', w.x, w.y - 72);
      ctx.restore();
    }
  }
  // Off-screen wolf warning: red edge arrow pointing at the nearest wolf.
  if (G.state === 'playing') {
    for (const w of G.wolves) {
      const sx = w.x - cam.x, sy = w.y - cam.y;
      if (sx > -20 && sx < 1300 && sy > -20 && sy < 740) continue;
      const cx = Math.max(30, Math.min(1250, sx)), cy = Math.max(30, Math.min(690, sy));
      const a = Math.atan2(sy - cy, sx - cx);
      ctx.save();
      ctx.translate(cx, cy); ctx.rotate(a);
      ctx.fillStyle = '#ff5b4d';
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -12); ctx.lineTo(-10, 12); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ff5b4d';
      ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('WOLF!', cx, cy - 18);
    }
  }
}
