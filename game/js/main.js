// Ember Clash — boot, screen state machine and the 60 Hz game loop.
// Screens: title → select → fight (intro/fight/roundEnd/matchEnd).
// The game exposes window.__game for play-testing and a ?shot= mode that
// renders one fixed scene (used for the entry's screenshots).

import { STAGE, FIGHTERS } from './data.js';
import { Input } from './input.js';
import { Sfx } from './sfx.js';
import { Fight } from './fight.js';
import {
  drawStage, drawFighter, drawProjectiles, drawParticles, drawEmbers,
  drawHUD, drawTitle, drawSelect, drawMatchEnd, drawPaused,
} from './draw.js';
import { setupShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || '7');

const input = new Input(canvas);
const sfx = new Sfx();

const game = {
  screen: 'title', // title | select | fight
  fight: new Fight('kara', 'bram'),
  picking: 1,
  picked: { p1: null, p2: null },
  paused: false,
  embers: [],
  t: 0,
  shot: shotName,
};
game.fight.attachSfx(sfx);
window.__game = game;

// ambient forge embers drifting up (cosmetic)
function spawnEmber() {
  game.embers.push({
    x: 60 + Math.random() * 840, y: STAGE.groundY + 10,
    vy: -(0.3 + Math.random() * 0.7), drift: (Math.random() - 0.5) * 0.4,
    size: 1 + Math.random() * 2.2, a: 0.5 + Math.random() * 0.5,
    color: Math.random() < 0.7 ? '#ff9a3d' : '#ffd166', life: 0,
  });
}

function updateEmbers() {
  if (game.embers.length < 26 && Math.random() < 0.35) spawnEmber();
  for (const e of game.embers) {
    e.y += e.vy; e.x += e.drift + Math.sin((game.t + e.y) * 0.02) * 0.2; e.life++;
    if (e.y < 40) e.a -= 0.02;
  }
  game.embers = game.embers.filter((e) => e.y > 30 && e.a > 0);
}

function startFight() {
  game.fight = new Fight(game.picked.p1, game.picked.p2);
  game.fight.attachSfx(sfx);
  game.fight.startMatch();
  game.screen = 'fight';
  window.__game = game;
}

function backToSelect() {
  game.picked = { p1: null, p2: null };
  game.picking = 1;
  game.fight = new Fight('kara', 'bram');
  game.fight.attachSfx(sfx);
  game.screen = 'select';
  window.__game = game;
}

function render() {
  ctx.save();
  if (game.fight.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.fight.shake, (Math.random() - 0.5) * game.fight.shake);
  }
  drawStage(ctx, game.t);
  drawEmbers(ctx, game.embers);
  if (game.screen === 'title') {
    drawTitle(ctx, game.fight, game.t);
  } else if (game.screen === 'select') {
    drawSelect(ctx, game.fight, game.t, game.picking, game.picked);
  } else {
    drawFighter(ctx, game.fight.p1, game.t);
    drawFighter(ctx, game.fight.p2, game.t);
    drawProjectiles(ctx, game.fight.projectiles, game.t);
    drawParticles(ctx, game.fight.particles);
    drawHUD(ctx, game.fight, game.t);
    if (game.fight.phase === 'matchEnd') drawMatchEnd(ctx, game.fight, game.t);
    if (game.paused) drawPaused(ctx);
  }
  ctx.restore();
}

function update() {
  game.t++;
  updateEmbers();

  if (game.screen === 'title') {
    const start = input.hit('Enter') || input.hit('Space') || input.mouse.leftPressed;
    if (start) {
      sfx.ensure(); sfx.select();
      game.screen = 'select';
    }
  } else if (game.screen === 'select') {
    // mouse: click a portrait card
    if (input.mouse.leftPressed) {
      const mx = input.mouse.x, my = input.mouse.y;
      if (my > 150 && my < 370) {
        const choice = mx < 480 ? 'kara' : 'bram';
        pick(choice);
      }
    }
    if (game.picking === 1) {
      if (input.hit('Digit1')) pick('kara');
      if (input.hit('Digit2')) pick('bram');
    } else {
      if (input.hit('Digit9')) pick('kara');
      if (input.hit('Digit0')) pick('bram');
    }
    if (input.hit('Escape')) game.screen = 'title';
  } else {
    // fight screen
    if (input.hit('KeyP') || input.hit('Escape')) game.paused = !game.paused;
    if (input.hit('KeyM')) sfx.toggleMute();
    if (input.hit('KeyR') && game.fight.phase === 'matchEnd') {
      game.fight.p1.roundsWon = 0; game.fight.p2.roundsWon = 0;
      game.fight.round = 1;
      game.fight.resetRound();
    }
    if (!game.paused) game.fight.update(input);
    if (game.fight.phase === 'matchEnd') {
      const again = input.hit('Enter') || input.mouse.leftPressed;
      if (again) {
        const mx = input.mouse.x, my = input.mouse.y;
        if (input.hit('Enter') || (my > 260 && my < 312 && mx > 350 && mx < 610)) {
          sfx.select();
          backToSelect();
        }
      }
    }
  }
  input.endFrame();
}

function pick(choice) {
  sfx.ensure(); sfx.select();
  if (game.picking === 1) {
    game.picked.p1 = choice;
    game.picking = 2;
  } else {
    game.picked.p2 = choice;
    startFight();
  }
}

// ---- deterministic screenshot mode ----
if (shotName) {
  setupShot(game, shotName, shotSeed);
  game.t = 120; // fixed time so flames/embers are stable
  render();
  window.__shotReady = true;
} else {
  let last = 0;
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (!last) last = now;
    let dt = now - last;
    last = now;
    if (dt > 250) dt = 250;
    acc += dt;
    // fixed 60 Hz steps so combat timing never depends on frame rate
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      update();
    }
    render();
  }
  requestAnimationFrame(frame);
}
