// Ember Clash — deterministic screenshot scenes.
// Each ?shot= state builds one fixed frame of the game (no randomness,
// no animation loop) so the entry's screenshots are exact renders of the
// game's own code at a chosen moment.

import { STAGE } from './data.js';
import { Fight } from './fight.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fixedEmbers(rng) {
  const embers = [];
  for (let i = 0; i < 18; i++) {
    embers.push({
      x: 60 + rng() * 840, y: 80 + rng() * 380,
      vy: 0, drift: 0, size: 1 + rng() * 2.2,
      a: 0.4 + rng() * 0.5,
      color: rng() < 0.7 ? '#ff9a3d' : '#ffd166', life: 0,
    });
  }
  return embers;
}

function fixedSparks(fight, rng, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2;
    const v = 2 + rng() * 4;
    fight.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
      life: 3, maxLife: 16, color, size: 2 + rng() * 2.5, gravity: 0.25,
    });
  }
}

export function setupShot(game, name, seed) {
  const rng = mulberry32(seed);
  game.embers = fixedEmbers(rng);

  if (name === 'title') {
    game.screen = 'title';
    game.fight = new Fight('kara', 'bram');
    window.__game = game;
    return;
  }

  if (name === 'fight') {
    game.screen = 'fight';
    const f = new Fight('kara', 'bram');
    f.phase = 'fight'; f.phaseT = 40;
    f.round = 1;
    f.timer = 47 * 60;
    f.p1.x = 420; f.p1.state = 'attack'; f.p1.stateT = 6;
    f.p1.move = { key: 'jab', startup: 4, active: 3, recovery: 8 };
    f.p1.moveT = 5; f.p1.facing = 1; f.p1.hp = 100; f.p1.hpShown = 100; f.p1.meter = 35;
    f.p2.x = 498; f.p2.state = 'hit'; f.p2.stateT = 3; f.p2._stun = 11; f.p2.blocked = false;
    f.p2.facing = -1; f.p2.hp = 68; f.p2.hpShown = 68; f.p2.meter = 60; f.p2.flash = 5;
    f.banner = { text: '', sub: '', t: 99, dur: 40 };
    fixedSparks(f, rng, 478, 402, '#ffb347', 14);
    fixedSparks(f, rng, 478, 402, '#ffffff', 5);
    game.fight = f;
    window.__game = game;
    return;
  }

  if (name === 'special') {
    game.screen = 'fight';
    const f = new Fight('kara', 'bram');
    f.phase = 'fight'; f.phaseT = 90;
    f.round = 2;
    f.timer = 38 * 60;
    f.p1.x = 300; f.p1.state = 'attack'; f.p1.stateT = 16;
    f.p1.move = { key: 'special', startup: 13, active: 2, recovery: 19 };
    f.p1.moveT = 15; f.p1.facing = 1; f.p1.hp = 86; f.p1.hpShown = 86; f.p1.meter = 12;
    f.p1.roundsWon = 1;
    f.p2.x = 700; f.p2.state = 'block'; f.p2.stateT = 8;
    f.p2.facing = -1; f.p2.hp = 82; f.p2.hpShown = 82; f.p2.meter = 40;
    f.projectiles = [{
      x: 520, y: STAGE.groundY - 64, vx: 7, owner: f.p1,
      damage: 7, color: f.p1.def.color, glow: f.p1.def.glow, life: 5, radius: 13,
    }];
    f.banner = { text: '', sub: '', t: 99, dur: 40 };
    game.fight = f;
    window.__game = game;
    return;
  }

  if (name === 'ko') {
    game.screen = 'fight';
    const f = new Fight('kara', 'bram');
    f.phase = 'matchEnd'; f.phaseT = 30;
    f.round = 2;
    f.timer = 21 * 60;
    f.p1.x = 380; f.p1.state = 'win'; f.p1.stateT = 30; f.p1.facing = 1;
    f.p1.hp = 54; f.p1.hpShown = 54; f.p1.meter = 80; f.p1.roundsWon = 2;
    f.p2.x = 640; f.p2.state = 'ko'; f.p2.stateT = 60; f.p2.facing = -1;
    f.p2.hp = 0; f.p2.hpShown = 0; f.p2.meter = 20; f.p2.roundsWon = 0;
    f.winner = f.p1;
    f.banner = { text: 'KARA WINS!', sub: 'Press ENTER or click REMATCH to fight again', t: 0, dur: 9999 };
    fixedSparks(f, rng, 640, 430, '#ffb347', 10);
    game.fight = f;
    window.__game = game;
    return;
  }

  // unknown shot name: fall back to the title screen
  game.screen = 'title';
  game.fight = new Fight('kara', 'bram');
  window.__game = game;
}
