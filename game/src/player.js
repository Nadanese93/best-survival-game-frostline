// player.js — the hooded trapper: movement, meters, lantern light.
// One job: the character and the three survival meters.

import { WORLD_W, WORLD_H } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, dir: 1, moving: false, walkPh: 0,
    hp: 100, hunger: 100, warmth: 100,
    torch: false, spear: false, speed: 205,
    hurtT: 0, eatT: 0,
  };
}

export function nearFire(G) {
  for (const s of G.structures) {
    if (s.type === 'fire') {
      const d = Math.hypot(G.player.x - s.x, G.player.y - s.y);
      if (d < 170) return true;
    }
  }
  return false;
}

export function insideIgloo(G) {
  for (const s of G.structures) {
    if (s.type === 'igloo') {
      const d = Math.hypot(G.player.x - s.x, G.player.y - s.y);
      if (d < 95) return true;
    }
  }
  return false;
}

export function updatePlayer(G, dt, input) {
  const p = G.player;
  let mx = 0, my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const len = Math.hypot(mx, my) || 1;
  mx /= len; my /= len;
  const speed = p.speed * (G.weather.blizzard ? 0.75 : 1);
  p.x += mx * speed * dt;
  p.y += my * speed * dt;
  p.x = Math.max(30, Math.min(WORLD_W - 30, p.x));
  p.y = Math.max(30, Math.min(WORLD_H - 30, p.y));
  p.moving = mx !== 0 || my !== 0;
  if (mx !== 0) p.dir = mx > 0 ? 1 : -1;
  if (p.moving) p.walkPh += dt * 10;
  if (p.hurtT > 0) p.hurtT -= dt;
  if (p.eatT > 0) p.eatT -= dt;

  // --- meters ---
  const night = G.sky.night;
  const blizzard = G.weather.blizzard;
  const warm = nearFire(G);
  const shelter = insideIgloo(G);
  // Hunger drains steadily; faster when sprinting through a blizzard.
  p.hunger -= dt * (blizzard ? 0.5 : 0.32);
  // Warmth: night and blizzard drain it; fire and igloo restore it.
  if (shelter) p.warmth += dt * 6;
  else if (warm) p.warmth += dt * 4;
  else if (blizzard) p.warmth -= dt * 2.6;
  else if (night) p.warmth -= dt * 1.15;
  else p.warmth -= dt * 0.12;
  p.warmth = Math.max(0, Math.min(100, p.warmth));
  p.hunger = Math.max(0, Math.min(100, p.hunger));
  // Starving or freezing hurts.
  if (p.hunger <= 0) p.hp -= dt * 2.2;
  if (p.warmth <= 0) p.hp -= dt * 3.5;
  if (p.warmth < 25 && !G._warmWarned) { G._warmWarned = true; G.msg('You are freezing! Get to a fire or build shelter.', '#ffb066'); }
  if (p.warmth > 40) G._warmWarned = false;
  if (p.hunger < 25 && !G._hungerWarned) { G._hungerWarned = true; G.msg('You are starving — eat berries or fish (press Q).', '#ffb066'); }
  if (p.hunger > 40) G._hungerWarned = false;
  p.hp = Math.max(0, Math.min(100, p.hp));
  if (p.hp <= 0 && G.state === 'playing') {
    G.state = 'over';
    G.stats.endReason = p.warmth <= 0 ? 'froze in the dark' : p.hunger <= 0 ? 'starved' : 'taken by the wolves';
  }
}

export function eat(G) {
  const p = G.player;
  if (G.inv.fish > 0) {
    G.inv.fish--; p.hunger = Math.min(100, p.hunger + 34); p.hp = Math.min(100, p.hp + 4);
    G.floats.push({ x: p.x, y: p.y - 46, txt: '+34 Hunger (fish)', col: '#7fe0a0', t: 0 });
    p.eatT = 0.4;
    return 'fish';
  }
  if (G.inv.berry > 0) {
    G.inv.berry--; p.hunger = Math.min(100, p.hunger + 16);
    G.floats.push({ x: p.x, y: p.y - 46, txt: '+16 Hunger (berries)', col: '#ff9ecf', t: 0 });
    p.eatT = 0.4;
    return 'berry';
  }
  G.msg('Nothing to eat — gather berries or fish first.', '#ffd28a');
  return null;
}

export function drawPlayer(ctx, G) {
  const p = G.player;
  const bob = p.moving ? Math.sin(p.walkPh) * 2.5 : 0;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  // shadow
  ctx.fillStyle = 'rgba(20, 30, 50, 0.25)';
  ctx.beginPath(); ctx.ellipse(0, 12 - bob, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
  // hooded cloak (teal parka with fur trim)
  ctx.fillStyle = p.hurtT > 0 && Math.floor(G.time * 12) % 2 === 0 ? '#c0392b' : '#1f6f6b';
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.quadraticCurveTo(16, -18, 14, 2);
  ctx.lineTo(10, 12); ctx.lineTo(-10, 12); ctx.lineTo(-14, 2);
  ctx.quadraticCurveTo(-16, -18, 0, -26);
  ctx.fill();
  // fur trim
  ctx.strokeStyle = '#f2e8d5'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -20, 9, Math.PI, 0); ctx.stroke();
  // hood + face
  ctx.fillStyle = '#175450';
  ctx.beginPath(); ctx.arc(0, -20, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(p.dir * 3, -19, 6, 0, Math.PI * 2); ctx.fill();
  // eyes
  ctx.fillStyle = '#1c2733';
  ctx.fillRect(p.dir * 3 - 3, -21, 2.4, 2.4);
  ctx.fillRect(p.dir * 3 + 2, -21, 2.4, 2.4);
  // spear in hand
  if (p.spear) {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.dir * 12, 8); ctx.lineTo(p.dir * 20, -30); ctx.stroke();
    ctx.fillStyle = '#c8d4de';
    ctx.beginPath(); ctx.moveTo(p.dir * 20, -30); ctx.lineTo(p.dir * 24, -20); ctx.lineTo(p.dir * 16, -20); ctx.closePath(); ctx.fill();
  }
  // lantern glow (warm light pool)
  const glowR = p.torch ? 190 : 110;
  const lg = ctx.createRadialGradient(0, -8, 6, 0, -8, glowR);
  lg.addColorStop(0, 'rgba(255, 190, 90, 0.34)');
  lg.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(0, -8, glowR, 0, Math.PI * 2); ctx.fill();
  // lantern
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-16, -4, 9, 12);
  ctx.fillStyle = '#ffcf6e';
  ctx.fillRect(-14.5, -1.5, 6, 7);
  ctx.restore();
}
