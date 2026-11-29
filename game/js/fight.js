// Ember Clash — fight engine: physics, moves, hit resolution, rounds.
// One fixed 60 Hz step. Hitstop freezes the fighters for a few frames on
// every clean hit; a block reads as chip damage plus a blue spark.

import { STAGE, FIGHTER_MOVES, FIGHTERS, CONTROLS } from './data.js';

const GRAVITY = 0.8;
const BODY_HALF = 26;

export function createFighter(defId, side, x) {
  const def = FIGHTERS[defId];
  return {
    defId, def, side,
    x, y: STAGE.groundY, vx: 0, vy: 0,
    facing: side === 0 ? 1 : -1,
    onGround: true,
    hp: 100, maxHp: 100, meter: 0,
    state: 'intro', stateT: 0,
    move: null, moveT: 0, hasHit: false, airAttack: false,
    roundsWon: 0,
    blocking: false,
    flash: 0,
    walkPhase: 0,
    projectileSpawned: false,
  };
}

export class Fight {
  constructor(p1Id, p2Id) {
    this.p1 = createFighter(p1Id, 0, 300);
    this.p2 = createFighter(p2Id, 1, 660);
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = STAGE.roundTime * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.projectiles = [];
    this.particles = [];
    this.banner = { text: 'ROUND 1', sub: 'First to 2 rounds wins', t: 0, dur: 70 };
    this.winner = null; // fighter that won the match
    this.roundWinner = null;
    this.drawRound = false;
    this._sfx = null;
  }

  attachSfx(sfx) { this._sfx = sfx; }
  _play(name) { if (this._sfx) this._sfx[name](); }

  resetRound() {
    for (const [f, x] of [[this.p1, 300], [this.p2, 660]]) {
      f.x = x; f.y = STAGE.groundY; f.vx = 0; f.vy = 0;
      f.facing = f.side === 0 ? 1 : -1;
      f.hp = 100; f.meter = 0;
      f.state = 'intro'; f.stateT = 0; f.move = null; f.hasHit = false;
      f.blocking = false; f.flash = 0; f.projectileSpawned = false;
    }
    this.projectiles = [];
    this.particles = [];
    this.phase = 'intro';
    this.phaseT = 0;
    this.timer = STAGE.roundTime * 60;
    this.hitstop = 0;
    this.shake = 0;
    this.roundWinner = null;
    this.drawRound = false;
    this.banner = { text: `ROUND ${this.round}`, sub: 'First to 2 rounds wins', t: 0, dur: 70 };
  }

  startMatch() { this.resetRound(); }

  // ---- particles (hit sparks, dust, embers) ----
  burst(x, y, color, n, speed, life, size) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
        life: 0, maxLife: life * (0.6 + Math.random() * 0.7),
        color, size: size * (0.7 + Math.random() * 0.6), gravity: 0.25,
      });
    }
  }

  dust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2.4, vy: -Math.random() * 1.2,
        life: 0, maxLife: 18 + Math.random() * 10,
        color: '#8a7a66', size: 3 + Math.random() * 3, gravity: -0.02,
      });
    }
  }

  _updateParticles() {
    for (const p of this.particles) {
      p.life++;
      p.x += p.vx; p.y += p.vy; p.vy += p.gravity;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife && p.y < STAGE.groundY + 30);
  }

  // ---- moves ----
  _startMove(f, moveKey) {
    const table = FIGHTER_MOVES[f.defId];
    const move = table[moveKey];
    if (!move) return false;
    if (moveKey === 'special' && f.meter < move.cost) return false;
    if (moveKey === 'special') f.meter -= move.cost;
    f.move = move;
    f.moveT = 0;
    f.hasHit = false;
    f.projectileSpawned = false;
    f.state = 'attack';
    f.stateT = 0;
    f.vx = 0;
    if (moveKey === 'special') this._play('special');
    return true;
  }

  _tryHit(attacker, defender) {
    const move = attacker.move;
    if (!move || attacker.hasHit) return;
    if (attacker.moveT < move.startup || attacker.moveT >= move.startup + move.active) return;
    const dx = (defender.x - attacker.x) * attacker.facing;
    if (dx < -10) return; // defender is behind the attacker
    if (dx > move.range + BODY_HALF) return; // out of reach
    if (Math.abs(defender.y - attacker.y) > 90) return;
    attacker.hasHit = true;
    const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
    if (blocked) {
      defender.hp = Math.max(0, defender.hp - move.chip);
      defender.state = 'hit'; defender.stateT = 0; defender.blocked = true;
      defender._stun = move.blockstun;
      defender.vx = attacker.facing * 2.5;
      this.burst(defender.x - attacker.facing * 20, defender.y - 70, '#7fd4ff', 10, 4, 14, 3);
      this._play('block');
      attacker.meter = Math.min(100, attacker.meter + 3);
    } else {
      defender.hp = Math.max(0, defender.hp - move.damage);
      defender.state = 'hit'; defender.stateT = 0; defender.blocked = false;
      defender._stun = move.hitstun;
      defender.vx = attacker.facing * move.pushback;
      defender.flash = 6;
      this.hitstop = move.hitstop;
      if (move.key === 'heavy') this.shake = 7;
      const sparkColor = move.key === 'heavy' ? '#ffd166' : attacker.def.glow;
      this.burst(defender.x - attacker.facing * 20, defender.y - 70, sparkColor, move.key === 'heavy' ? 18 : 12, 5, 16, 3.5);
      this.burst(defender.x - attacker.facing * 20, defender.y - 70, '#ffffff', 5, 3, 10, 2);
      if (move.key === 'heavy') this._play('heavy'); else this._play('jab');
      attacker.meter = Math.min(100, attacker.meter + move.meterGain);
      defender.meter = Math.min(100, defender.meter + 5);
      if (defender.hp <= 0) this._endRound(attacker, defender);
    }
  }

  _spawnProjectile(f) {
    const move = f.move;
    this.projectiles.push({
      x: f.x + f.facing * 40, y: f.y - 64,
      vx: f.facing * move.projectileSpeed, owner: f,
      damage: move.damage, color: f.def.color, glow: f.def.glow,
      life: 0, radius: 13,
    });
    this.burst(f.x + f.facing * 44, f.y - 64, f.def.glow, 8, 3, 12, 3);
  }

  _updateProjectiles() {
    for (const pr of this.projectiles) {
      pr.x += pr.vx;
      pr.life++;
      const target = pr.owner === this.p1 ? this.p2 : this.p1;
      if (target.state !== 'ko' && Math.abs(pr.x - target.x) < BODY_HALF + pr.radius
        && Math.abs(pr.y - (target.y - 55)) < 60) {
        const blocked = target.state === 'block' && target.facing === -pr.owner.facing;
        if (blocked) {
          target.hp = Math.max(0, target.hp - 1);
          target.state = 'hit'; target.stateT = 0; target.blocked = true; target._stun = 9;
          target.vx = pr.owner.facing * 2;
          this.burst(pr.x, pr.y, '#7fd4ff', 10, 4, 14, 3);
          this._play('block');
        } else {
          target.hp = Math.max(0, target.hp - pr.damage);
          target.state = 'hit'; target.stateT = 0; target.blocked = false; target._stun = 14;
          target.vx = pr.owner.facing * 6; target.flash = 6;
          this.hitstop = 5;
          this.burst(pr.x, pr.y, pr.glow, 16, 5, 16, 3.5);
          this._play('heavy');
          pr.owner.meter = Math.min(100, pr.owner.meter + 8);
          target.meter = Math.min(100, target.meter + 5);
          if (target.hp <= 0) this._endRound(pr.owner, target);
        }
        pr.life = 9999; // consumed
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life < 200 && p.x > 0 && p.x < STAGE.width);
  }

  _endRound(winner, loser) {
    if (this.phase !== 'fight') return;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.roundWinner = winner;
    loser.state = 'ko'; loser.stateT = 0; loser.vx = 0;
    winner.state = 'win'; winner.stateT = 0;
    winner.roundsWon += 1;
    this.shake = 10;
    this.banner = { text: 'K.O.!', sub: `${winner.def.name} takes the round`, t: 0, dur: 150 };
    this._play('ko');
  }

  _endRoundTimeout() {
    if (this.phase !== 'fight') return;
    const p1 = this.p1, p2 = this.p2;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    if (p1.hp === p2.hp) {
      this.drawRound = true;
      this.roundWinner = null;
      p1.state = 'idle'; p2.state = 'idle';
      this.banner = { text: 'TIME UP — DRAW', sub: 'No one takes the round', t: 0, dur: 150 };
    } else {
      const winner = p1.hp > p2.hp ? p1 : p2;
      const loser = winner === p1 ? p2 : p1;
      this.roundWinner = winner;
      winner.roundsWon += 1;
      winner.state = 'win'; winner.stateT = 0;
      loser.state = 'ko'; loser.stateT = 0;
      this.banner = { text: 'TIME UP', sub: `${winner.def.name} takes the round`, t: 0, dur: 150 };
    }
    this._play('bell');
  }

  // ---- per-fighter update ----
  _updateFighter(f, foe, input, controls) {
    f.stateT++;
    if (f.flash > 0) f.flash--;
    const c = controls;

    if (f.state === 'ko' || f.state === 'win' || f.state === 'intro') {
      f.vx *= 0.8;
    } else if (f.state === 'hit') {
      if (f.stateT >= (f._stun || 10)) { f.state = 'idle'; f.stateT = 0; f.vx = 0; }
    } else if (f.state === 'attack') {
      f.moveT++;
      const move = f.move;
      if (move.key === 'special' && !f.projectileSpawned && f.moveT >= move.startup) {
        this._spawnProjectile(f);
        f.projectileSpawned = true;
      }
      this._tryHit(f, foe);
      if (f.moveT >= move.startup + move.active + move.recovery) {
        f.state = 'idle'; f.stateT = 0; f.move = null;
      }
    } else {
      // idle / walk / jump / block: read input
      const left = input.down(c.left);
      const right = input.down(c.right);
      const dir = (right ? 1 : 0) - (left ? 1 : 0);
      const wantBlock = input.down(c.block);
      const wantJump = input.hit(c.jump);
      const wantJab = input.hit(c.jab) || (f.side === 0 && input.mouse.leftPressed);
      const wantHeavy = input.hit(c.heavy) || (f.side === 0 && input.mouse.rightPressed);
      const wantSpecial = input.hit(c.special);

      if (f.state === 'block') {
        if (!wantBlock) { f.state = 'idle'; f.stateT = 0; }
        f.vx = 0;
      } else if (f.state === 'jump') {
        if (dir !== 0) f.vx = dir * f.def.speed * 0.9;
        if (wantJab && !f.airAttack) {
          f.airAttack = true;
          this._startMove(f, 'jab');
        }
      } else {
        // idle or walk
        if (wantBlock) {
          f.state = 'block'; f.stateT = 0; f.vx = 0;
        } else if (wantJump && f.onGround) {
          f.vy = f.def.jump;
          f.onGround = false;
          f.state = 'jump'; f.stateT = 0; f.airAttack = false;
          this.dust(f.x, f.y, 5);
          this._play('jump');
        } else if (wantJab) {
          this._startMove(f, 'jab');
        } else if (wantHeavy) {
          this._startMove(f, 'heavy');
        } else if (wantSpecial) {
          this._startMove(f, 'special');
        } else if (dir !== 0) {
          f.state = 'walk'; f.vx = dir * f.def.speed;
          f.walkPhase += 0.25;
          if (f.onGround && Math.floor(f.walkPhase) % 12 === 0) this.dust(f.x, f.y, 1);
        } else {
          f.state = 'idle'; f.vx = 0;
        }
      }
      // face the opponent while free to move
      if (f.state === 'idle' || f.state === 'walk' || f.state === 'jump') {
        f.facing = foe.x >= f.x ? 1 : -1;
      }
    }

    // physics
    if (!f.onGround) {
      f.vy += GRAVITY;
      f.y += f.vy;
      if (f.y >= STAGE.groundY) {
        f.y = STAGE.groundY; f.vy = 0; f.onGround = true;
        if (f.state === 'jump' || f.state === 'attack') {
          f.state = 'idle'; f.stateT = 0; f.move = null; f.airAttack = false;
          this.dust(f.x, f.y, 6);
        }
      }
    }
    f.x += f.vx;
    if (f.state !== 'attack') f.vx *= 0.7;
    f.x = Math.max(STAGE.minX, Math.min(STAGE.maxX, f.x));
  }

  _separate() {
    const a = this.p1, b = this.p2;
    const dx = b.x - a.x;
    const min = BODY_HALF * 2 + 4;
    if (Math.abs(dx) < min && Math.abs(a.y - b.y) < 80) {
      const push = (min - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      a.x = Math.max(STAGE.minX, a.x - push * dir);
      b.x = Math.min(STAGE.maxX, b.x + push * dir);
    }
  }

  update(input) {
    if (this.banner.t < this.banner.dur) this.banner.t++;
    if (this.shake > 0) this.shake--;
    this._updateParticles();

    if (this.phase === 'intro') {
      this.phaseT++;
      if (this.phaseT === 1) this._play('bell');
      if (this.phaseT >= 70) {
        this.phase = 'fight'; this.phaseT = 0;
        this.banner = { text: 'FIGHT!', sub: '', t: 0, dur: 40 };
        this.p1.state = 'idle'; this.p2.state = 'idle';
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.phaseT++;
      this._updateProjectiles();
      // let the loser stay down; winner idles in victory pose
      if (this.phaseT >= 150) {
        if (this.roundWinner && this.roundWinner.roundsWon >= STAGE.roundsToWin) {
          this.phase = 'matchEnd'; this.phaseT = 0;
          this.winner = this.roundWinner;
          this.banner = { text: `${this.winner.def.name} WINS!`, sub: 'Press ENTER or click REMATCH to fight again', t: 0, dur: 9999 };
          this._play('bell');
        } else {
          if (!this.drawRound) this.round++;
          this.resetRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.phaseT++;
      return;
    }

    // phase === 'fight'
    if (this.hitstop > 0) { this.hitstop--; return; }
    if (this.timer > 0) {
      this.timer--;
      if (this.timer === 0) { this._endRoundTimeout(); return; }
    }
    this._updateFighter(this.p1, this.p2, input, CONTROLS.p1);
    this._updateFighter(this.p2, this.p1, input, CONTROLS.p2);
    this._separate();
    this._updateProjectiles();
  }
}
