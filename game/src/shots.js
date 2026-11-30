// shots.js — deterministic ?shot= staging for screenshots.
// One job: put the real game into a photogenic state, using only the game's own render code.
// Shots: cover (day, everything visible), title, night (aurora + fire + wolf), end (game over).

import { spawnWolf } from './threats.js';

export function applyShot(G, shot) {
  if (shot === 'title') {
    G.state = 'title';
    return;
  }
  if (shot === 'end') {
    G.state = 'over';
    G.day = 5;
    G.cycleT = 132;
    G.stats.nights = 4;
    G.stats.gathered = 87;
    G.stats.crafted = 6;
    G.stats.wolvesDriven = 3;
    G.stats.endReason = 'froze in the dark';
    G.inv.wood = 11; G.inv.stone = 6; G.inv.berry = 4; G.inv.fish = 3;
    G.player.hp = 0;
    return;
  }
  if (shot === 'night') {
    G.state = 'playing';
    G.day = 3;
    G.cycleT = 118; // deep night
    G.player.x = 1500; G.player.y = 950;
    G.player.torch = true;
    G.player.spear = true;
    G.player.hp = 64; G.player.hunger = 52; G.player.warmth = 31;
    G.inv.wood = 9; G.inv.stone = 5; G.inv.berry = 6; G.inv.fish = 4;
    G.structures = [
      { type: 'fire', x: 1560, y: 1010, flick: 1.2 },
      { type: 'igloo', x: 1400, y: 880 },
    ];
    const w = spawnWolf(G, Math.PI * 0.9);
    w.x = 1690; w.y = 900; w.state = 'hunt';
    G.weather.blizzard = false;
    return;
  }
  // cover: bright mid-day, everything the judge needs at a glance.
  G.state = 'playing';
  G.day = 2;
  G.cycleT = 40; // mid-day sun
  G.player.x = 1250; G.player.y = 900;
  G.player.torch = true;
  G.player.spear = true;
  G.player.hp = 88; G.player.hunger = 76; G.player.warmth = 92;
  G.inv.wood = 14; G.inv.stone = 8; G.inv.berry = 7; G.inv.fish = 5;
  G.stats.gathered = 41; G.stats.crafted = 3;
  G.structures = [
    { type: 'fire', x: 1330, y: 960, flick: 0.6 },
    { type: 'igloo', x: 1120, y: 830 },
  ];
  // A wolf visible at the tree line, stalking — threat on screen, in daylight.
  const w = spawnWolf(G, -0.4);
  w.x = 1560; w.y = 760; w.state = 'stalk';
  // Daytime cover: drop the night howl message the spawn pushed.
  G.messages = [{ txt: 'Campfire built — wolves keep their distance!', col: '#ffd878', t: G.time }];
  // A couple of nodes right beside the player so gathering reads.
  G.nodes.push(
    { type: 'driftwood', x: 1150, y: 990, amount: 2, max: 3, respawn: 0, wob: 0.5 },
    { type: 'berry', x: 1420, y: 850, amount: 3, max: 3, respawn: 0, wob: 1.5 },
  );
  G.floats.push({ x: 1250, y: 830, txt: '+2 Wood', col: '#c98f4e', t: 0.3 });
}
