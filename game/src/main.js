// main.js — game loop, states, input, camera. FROSTLINE: survive 7 arctic nights.
// One job: wire the modules together and run the game.

import { makeWorld, skyAt, updateWeather, drawWorld, DAY_LEN, NIGHT_LEN, CYCLE_LEN, WORLD_W, WORLD_H, mulberry32 } from './world.js';
import { createPlayer, updatePlayer, drawPlayer, eat } from './player.js';
import { makeNodes, nearestNode, nearHole, gather, updateGather, drawNodes, NODE_DEFS } from './gather.js';
import { craft, drawStructures, drawCraftMenu, RECIPES } from './craft.js';
import { updateThreats, drawWolves, spearStrike } from './threats.js';
import { drawHUD, drawTitle, drawEnd } from './hud.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = 1280, H = 720;

let G = null;
const input = { up: false, down: false, left: false, right: false };

function newGame(seed) {
  const rnd = mulberry32(seed || 20261130);
  const world = makeWorld(seed || 20261130);
  const g = {
    time: 0,
    state: 'title',
    day: 1,
    cycleT: 8, // morning of day 1
    sky: skyAt(8),
    world,
    nodes: makeNodes(rnd),
    hole: { x: world.lake.x + 40, y: world.lake.y + 20 },
    player: createPlayer(900, 700),
    inv: { wood: 0, stone: 0, berry: 2, fish: 0 },
    structures: [],
    wolves: [],
    weather: { t: 0, blizzard: false, blizzardT: 0, blizzardDur: 0, nextBlizzard: 40 + Math.random() * 50 },
    messages: [],
    floats: [],
    fishCd: 0,
    spawnT: 8,
    craftOpen: false,
    cam: { x: 0, y: 0 },
    nearNode: null,
    nearHole: false,
    stats: { nights: 0, gathered: 0, crafted: 0, wolvesDriven: 0, endReason: '' },
    _warmWarned: false,
    _hungerWarned: false,
    _nightChimed: false,
    seed: seed || 20261130,
  };
  g.msg = (txt, col) => { g.messages.push({ txt, col: col || '#ffffff', t: g.time }); if (g.messages.length > 5) g.messages.shift(); };
  return g;
}

function resetGame() {
  const seed = (G ? G.seed : 20261130) + 1;
  G = newGame(seed);
  G.state = 'playing';
  G.msg('Day 1 — gather wood, stone and food before dark.', '#ffd878');
}

function startFromTitle() {
  ensureAudio();
  G.state = 'playing';
  sfx('chime');
  G.msg('Day 1 — gather wood, stone and food before dark.', '#ffd878');
}

// ---- input ----
const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
};
window.addEventListener('keydown', (e) => {
  if (KEYMAP[e.code] !== undefined) { input[KEYMAP[e.code]] = true; e.preventDefault(); }
  if (e.code === 'KeyM') toggleMute();
  if (e.repeat) return;
  if (e.code === 'KeyC' || e.code === 'Escape') {
    if (G.state === 'playing') { G.craftOpen = !G.craftOpen; sfx('click'); }
  }
  if (e.code === 'KeyE' && G.state === 'playing' && !G.craftOpen) {
    ensureAudio();
    if (spearStrike(G, sfx)) return;
    gather(G, sfx);
  }
  if (e.code === 'KeyQ' && G.state === 'playing') {
    ensureAudio();
    const ate = eat(G);
    if (ate) sfx('eat');
  }
  if (G.craftOpen && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
    const r = RECIPES[Number(e.code.slice(-1)) - 1];
    if (r) craft(G, r.id, sfx);
  }
  if (e.code === 'Enter' || e.code === 'Space') {
    if (G.state === 'title') startFromTitle();
    else if (G.state === 'over' || G.state === 'win') resetGame();
  }
});
window.addEventListener('keyup', (e) => {
  if (KEYMAP[e.code] !== undefined) input[KEYMAP[e.code]] = false;
});
// Never keep walking after the player tabs away: stuck keys are the cheapest death in the game.
window.addEventListener('blur', () => {
  input.up = input.down = input.left = input.right = false;
});

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
canvas.addEventListener('click', (e) => {
  ensureAudio();
  const p = canvasPos(e);
  if (G.state === 'title') {
    if (p.x > 490 && p.x < 790 && p.y > 466 && p.y < 534) startFromTitle();
    return;
  }
  if (G.state === 'over' || G.state === 'win') {
    if (p.x > 490 && p.x < 790 && p.y > 580 && p.y < 644) resetGame();
    return;
  }
  if (G.state !== 'playing') return;
  if (G.craftOpen) {
    // craft menu rows
    const x0 = 340, y0 = 110;
    for (let i = 0; i < RECIPES.length; i++) {
      const y = y0 + 120 + i * 92;
      if (p.x > x0 + 24 && p.x < x0 + 576 && p.y > y && p.y < y + 76) {
        craft(G, RECIPES[i].id, sfx);
        return;
      }
    }
    G.craftOpen = false;
    return;
  }
  // World click: spear a nearby wolf, else walk-gather if a node is near.
  const wx = p.x + G.cam.x, wy = p.y + G.cam.y;
  let hitWolf = false;
  for (const w of G.wolves) {
    if (Math.hypot(wx - w.x, wy - w.y) < 60) { hitWolf = true; break; }
  }
  if (hitWolf && G.player.spear) { spearStrike(G, sfx); return; }
  if (G.nearNode || G.nearHole) gather(G, sfx);
});

// ---- update ----
function update(dt) {
  G.time += dt;
  if (G.state !== 'playing') return;
  // Day/night clock.
  const wasNight = G.sky.night;
  G.cycleT += dt;
  if (G.cycleT >= CYCLE_LEN) {
    G.cycleT -= CYCLE_LEN;
    G.day += 1;
    G.stats.nights += 1;
    if (G.day > 7) {
      G.state = 'win';
      sfx('win');
      return;
    }
    G.msg(`Dawn of Day ${G.day} — you survived the night!`, '#7fe0a0');
    sfx('chime');
  }
  G.sky = skyAt(G.cycleT);
  if (G.sky.night && !wasNight) {
    G.msg('Night falls — wolves are coming. Stay near fire!', '#ff9a8a');
    sfx('howl');
  }
  if (!G.sky.night && wasNight) {
    G.msg('Dawn breaks. The wolves retreat.', '#7fe0a0');
  }

  updateWeather(G, dt);
  updatePlayer(G, dt, input);
  updateGather(G, dt);
  updateThreats(G, dt, sfx);

  // Proximity prompts.
  const n = nearestNode(G, 64);
  G.nearNode = n ? NODE_DEFS[n.type].label : null;
  G.nearHole = nearHole(G);

  // Camera follows the player, clamped to the world.
  const p = G.player;
  G.cam.x = Math.max(0, Math.min(WORLD_W - W, p.x - W / 2));
  G.cam.y = Math.max(0, Math.min(WORLD_H - H, p.y - H / 2));
}

// ---- render ----
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  if (G.state === 'title') { drawTitle(ctx, G); return; }
  if (G.state === 'over' || G.state === 'win') {
    // Draw the frozen world behind the end panel.
    renderWorld();
    drawEnd(ctx, G, G.state === 'win');
    return;
  }
  renderWorld();
  if (G.craftOpen) drawCraftMenu(ctx, G);
  drawHUD(ctx, G);
}

function renderWorld() {
  const cam = G.cam;
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  drawWorld(ctx, G, cam);
  drawNodes(ctx, G, cam);
  drawStructures(ctx, G, cam);
  drawWolves(ctx, G, cam);
  drawPlayer(ctx, G);
  ctx.restore();
  // Warmth vignette when freezing.
  if (G.player.warmth < 25 && G.state === 'playing') {
    const v = ctx.createRadialGradient(640, 360, 200, 640, 360, 720);
    v.addColorStop(0, 'rgba(80,160,255,0)');
    v.addColorStop(1, 'rgba(80,160,255,0.28)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
  }
  // Hurt flash.
  if (G.player.hurtT > 0) {
    ctx.fillStyle = `rgba(255, 40, 30, ${G.player.hurtT * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ---- boot ----
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
G = newGame(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 20261130);
const shot = params.get('shot');
if (shot) {
  applyShot(G, shot);
  // Stage the camera on the player for framed shots.
  const p = G.player;
  G.cam.x = Math.max(0, Math.min(WORLD_W - W, p.x - W / 2));
  G.cam.y = Math.max(0, Math.min(WORLD_H - H, p.y - H / 2));
  if (shot === 'cover' || shot === 'night') {
    // Frame the action: player slightly left of centre, fire and wolf in view.
    G.cam.x = Math.max(0, Math.min(WORLD_W - W, p.x - 560));
    G.cam.y = Math.max(0, Math.min(WORLD_H - H, p.y - 400));
  }
  G.sky = skyAt(G.cycleT);
  // One deterministic render so the screenshot is the staged state.
  updateWeather(G, 0.016);
  render();
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
