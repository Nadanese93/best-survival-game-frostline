// world.js — terrain, lake, pines, weather, day/night cycle (FROSTLINE).
// One job: own the arctic world and its sky. No gameplay rules here.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WORLD_W = 2600;
export const WORLD_H = 1900;
export const DAY_LEN = 90;   // seconds of daylight
export const NIGHT_LEN = 60; // seconds of night
export const CYCLE_LEN = DAY_LEN + NIGHT_LEN;

export function makeWorld(seed) {
  const rnd = mulberry32(seed);
  const pines = [];
  const drifts = [];
  const rocks = [];
  // Frozen lake, centre-east of the map.
  const lake = { x: 1750, y: 950, rx: 330, ry: 210 };
  for (let i = 0; i < 150; i++) {
    const x = 60 + rnd() * (WORLD_W - 120);
    const y = 60 + rnd() * (WORLD_H - 120);
    const dl = ((x - lake.x) / lake.rx) ** 2 + ((y - lake.y) / lake.ry) ** 2;
    if (dl < 1.25) continue; // keep the lake clear of trees
    pines.push({ x, y, s: 0.7 + rnd() * 0.9, hue: rnd() });
  }
  for (let i = 0; i < 90; i++) drifts.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H, r: 30 + rnd() * 90, a: 0.05 + rnd() * 0.08 });
  for (let i = 0; i < 40; i++) rocks.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H, r: 6 + rnd() * 16 });
  // Snowfall particles, world-space so they drift with the camera.
  const flakes = [];
  for (let i = 0; i < 420; i++) flakes.push({ x: rnd() * WORLD_W, y: rnd() * WORLD_H, s: 1 + rnd() * 2.6, v: 18 + rnd() * 30, ph: rnd() * 6.28 });
  return { seed, pines, drifts, rocks, lake, flakes };
}

// t: seconds into the current day cycle. Returns light 0..1 (1 = noon), night flag, sun/moon angle.
export function skyAt(t) {
  const dayF = Math.min(1, t / DAY_LEN);
  const night = t >= DAY_LEN;
  let light;
  if (!night) {
    // dawn -> noon -> dusk curve
    light = 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, dayF));
  } else {
    const nf = (t - DAY_LEN) / NIGHT_LEN;
    light = 0.16 + 0.06 * Math.sin(Math.PI * Math.min(1, nf));
  }
  const angle = (t / CYCLE_LEN) * Math.PI * 2 - Math.PI / 2; // dial position
  return { night, light, angle, dayF, nightF: night ? (t - DAY_LEN) / NIGHT_LEN : 0 };
}

export function updateWeather(G, dt) {
  const w = G.weather;
  w.t += dt;
  if (!w.blizzard && w.t > w.nextBlizzard) {
    w.blizzard = true; w.blizzardT = 0; w.blizzardDur = 14 + Math.random() * 10;
    G.msg('BLIZZARD! Find fire or shelter — Warmth is draining fast.', '#9fd8ff');
  }
  if (w.blizzard) {
    w.blizzardT += dt;
    if (w.blizzardT > w.blizzardDur) { w.blizzard = false; w.t = 0; w.nextBlizzard = 55 + Math.random() * 70; }
  }
  for (const f of G.world.flakes) {
    f.y += f.v * dt * (w.blizzard ? 3.2 : 1);
    f.x += Math.sin(f.ph + w.t * 0.7) * 14 * dt + (w.blizzard ? 90 * dt : 4 * dt);
    if (f.y > WORLD_H + 10) { f.y = -10; f.x = Math.random() * WORLD_W; }
    if (f.x > WORLD_W + 10) f.x = -10;
    if (f.x < -10) f.x = WORLD_W + 10;
  }
}

function drawPine(ctx, x, y, s, hue, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // trunk
  ctx.fillStyle = dark ? '#2a1d12' : '#4a3220';
  ctx.fillRect(-3, -6, 6, 14);
  // three snow-dusted tiers
  const tiers = [
    { w: 46, y: -8, c: dark ? '#123524' : '#1d5c3f' },
    { w: 36, y: -26, c: dark ? '#16402e' : '#257049' },
    { w: 24, y: -42, c: dark ? '#1a4a37' : '#2e8a58' },
  ];
  for (const t of tiers) {
    ctx.fillStyle = t.c;
    ctx.beginPath();
    ctx.moveTo(0, t.y - 14); ctx.lineTo(t.w / 2, t.y + 8); ctx.lineTo(-t.w / 2, t.y + 8);
    ctx.closePath(); ctx.fill();
    // snow cap on the tier
    ctx.fillStyle = dark ? '#b9c9d6' : '#eef6fb';
    ctx.beginPath();
    ctx.moveTo(0, t.y - 14); ctx.lineTo(t.w * 0.22, t.y - 2); ctx.lineTo(-t.w * 0.22, t.y - 2);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawWorld(ctx, G, cam) {
  const { night, light } = G.sky;
  const W = WORLD_W, H = WORLD_H;
  // Snow ground.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (night) { g.addColorStop(0, '#14213a'); g.addColorStop(1, '#070d1c'); }
  else { g.addColorStop(0, '#eef5fb'); g.addColorStop(1, '#d7e6f2'); }
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 40, cam.y - 40, 1360, 800);

  // Distant mountains, drawn in screen space at the world edges.
  ctx.save();
  ctx.fillStyle = night ? '#1b2a47' : '#b9cfe4';
  const mx = cam.x, my = cam.y;
  ctx.beginPath();
  ctx.moveTo(mx - 40, my + 210);
  const peaks = [[120, 90], [300, 40], [470, 120], [640, 60], [820, 130], [1000, 50], [1180, 120], [1360, 80]];
  for (const [px, py] of peaks) ctx.lineTo(mx + px, my + py);
  ctx.lineTo(mx + 1360, my + 210);
  ctx.closePath(); ctx.fill();
  // snow caps
  ctx.fillStyle = night ? '#6d84a8' : '#ffffff';
  for (const [px, py] of [[300, 40], [640, 60], [1000, 50]]) {
    ctx.beginPath();
    ctx.moveTo(mx + px - 26, my + py + 26); ctx.lineTo(mx + px, my + py); ctx.lineTo(mx + px + 26, my + py + 26);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // Snow drifts.
  for (const d of G.world.drifts) {
    if (d.x < cam.x - 120 || d.x > cam.x + 1400 || d.y < cam.y - 120 || d.y > cam.y + 840) continue;
    ctx.fillStyle = night ? 'rgba(160,190,220,0.10)' : `rgba(255,255,255,${d.a + 0.25})`;
    ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * 0.36, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Frozen lake: pale ice with cracks and a dark fishing hole.
  const L = G.world.lake;
  ctx.save();
  ctx.fillStyle = night ? '#274b66' : '#bfe3f2';
  ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx, L.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = night ? 'rgba(190,220,240,0.35)' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(L.x, L.y, L.rx - 14, L.ry - 12, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = night ? 'rgba(200,230,250,0.25)' : 'rgba(120,170,200,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.x - 180, L.y - 40); ctx.lineTo(L.x - 60, L.y + 10); ctx.lineTo(L.x + 40, L.y - 30); ctx.lineTo(L.x + 170, L.y + 30);
  ctx.moveTo(L.x - 120, L.y + 70); ctx.lineTo(L.x + 20, L.y + 40); ctx.lineTo(L.x + 140, L.y + 80);
  ctx.stroke();
  ctx.restore();
  // Ice hole (fishing spot).
  ctx.fillStyle = '#0b2233';
  ctx.beginPath(); ctx.ellipse(G.hole.x, G.hole.y, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dff2fb'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(G.hole.x, G.hole.y, 26, 18, 0, 0, Math.PI * 2); ctx.stroke();

  // Rocks.
  for (const r of G.world.rocks) {
    if (r.x < cam.x - 40 || r.x > cam.x + 1320 || r.y < cam.y - 40 || r.y > cam.y + 760) continue;
    ctx.fillStyle = night ? '#3a4a5e' : '#8fa3b5';
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = night ? '#5b7189' : '#dfe9f1';
    ctx.beginPath(); ctx.ellipse(r.x - r.r * 0.25, r.y - r.r * 0.25, r.r * 0.5, r.r * 0.28, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Pines, sorted by y so nearer trees overlap.
  const vis = G.world.pines.filter(p => p.x > cam.x - 80 && p.x < cam.x + 1360 && p.y > cam.y - 90 && p.y < cam.y + 810);
  vis.sort((a, b) => a.y - b.y);
  for (const p of vis) drawPine(ctx, p.x, p.y, p.s, p.hue, night);

  // Sun / moon in the sky (screen space), kept clear of the HUD dial.
  const sx = cam.x + 540, sy = cam.y + 78;
  if (night) {
    // cold blue moonlight halo, so the moon lights a dangerous night
    const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 80);
    halo.addColorStop(0, 'rgba(150, 190, 255, 0.30)');
    halo.addColorStop(1, 'rgba(150, 190, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(sx, sy, 80, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f7f3e2';
    ctx.beginPath(); ctx.arc(sx, sy, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8d2b0';
    ctx.beginPath(); ctx.arc(sx - 7, sy - 5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 8, sy + 7, 3.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(255, 214, 120, 0.35)';
    ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd878';
    ctx.beginPath(); ctx.arc(sx, sy, 27, 0, Math.PI * 2); ctx.fill();
  }

  // Aurora at night: slow ribbons across the top of the view.
  if (night) {
    ctx.save();
    ctx.globalAlpha = 0.5 + 0.2 * Math.sin(G.time * 0.4);
    for (let i = 0; i < 3; i++) {
    ctx.beginPath();
      const base = cam.y + 30 + i * 46;
      ctx.moveTo(cam.x - 20, base);
      for (let x = 0; x <= 1320; x += 60) {
        ctx.lineTo(cam.x + x, base + Math.sin(x * 0.008 + G.time * 0.5 + i * 2) * 26);
      }
      ctx.lineTo(cam.x + 1320, base + 44);
      ctx.lineTo(cam.x - 20, base + 44);
      ctx.closePath();
      ctx.fillStyle = ['rgba(64,224,160,0.20)', 'rgba(80,180,255,0.16)', 'rgba(180,120,255,0.12)'][i];
      ctx.fill();
    }
    ctx.restore();
    // stars — more of them, a few bright
    for (let i = 0; i < 120; i++) {
      const sx2 = cam.x + ((i * 211) % 1280), sy2 = cam.y + ((i * 97) % 300);
      const s2 = i % 9 === 0 ? 3 : 2;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.9)';
      ctx.fillRect(sx2, sy2, s2, s2);
    }
  }

  // Snowfall.
  ctx.fillStyle = night ? 'rgba(230,240,255,0.85)' : 'rgba(255,255,255,0.95)';
  for (const f of G.world.flakes) {
    if (f.x < cam.x - 10 || f.x > cam.x + 1290 || f.y < cam.y - 10 || f.y > cam.y + 730) continue;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.s, 0, Math.PI * 2); ctx.fill();
  }

  // Night darkness + vignette (screen space, after the world): night must feel
  // dangerous, not just darker. Wolves, fire, player and HUD draw after this,
  // so they stay bright against the cold dark — warm glow reads by contrast.
  if (night) {
    ctx.fillStyle = `rgba(6, 11, 26, ${0.30 + 0.10 * (1 - light / 0.22)})`;
    ctx.fillRect(cam.x, cam.y, 1280, 720);
    const v = ctx.createRadialGradient(cam.x + 640, cam.y + 360, 240, cam.x + 640, cam.y + 360, 740);
    v.addColorStop(0, 'rgba(4, 8, 20, 0)');
    v.addColorStop(1, 'rgba(4, 8, 20, 0.45)');
    ctx.fillStyle = v;
    ctx.fillRect(cam.x, cam.y, 1280, 720);
  }
  if (G.weather.blizzard) {
    ctx.fillStyle = 'rgba(210, 225, 240, 0.28)';
    ctx.fillRect(cam.x, cam.y, 1280, 720);
  }
  void light;
}
