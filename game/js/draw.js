// Ember Clash — all canvas drawing: the Twin Forges stage, the two
// fighters (drawn from code, no image files), particles, HUD and menus.
// Fighters are drawn with a small pose system: each state sets a lean,
// a crouch and arm/weapon angles, and the body is built from those.

import { STAGE } from './data.js';

const W = STAGE.width, H = STAGE.height, GY = STAGE.groundY;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// ---- stage ----
export function drawStage(ctx, t) {
  // sky / back wall
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1a0f14');
  sky.addColorStop(0.55, '#2b1611');
  sky.addColorStop(1, '#120a08');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // stone bricks
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let row = 0; row < 7; row++) {
    const y = 30 + row * 34;
    for (let col = 0; col < 12; col++) {
      const x = ((row % 2) * 40) + col * 80 - 40;
      ctx.fillRect(x + 2, y + 2, 76, 30);
    }
  }

  // great furnace arch, centre-back
  const glow = ctx.createRadialGradient(480, 300, 10, 480, 300, 260);
  glow.addColorStop(0, 'rgba(255,150,40,0.55)');
  glow.addColorStop(0.5, 'rgba(255,90,20,0.18)');
  glow.addColorStop(1, 'rgba(255,90,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(180, 40, 600, 420);
  ctx.fillStyle = '#241a16';
  ctx.beginPath();
  ctx.moveTo(360, 420); ctx.lineTo(360, 260);
  ctx.arc(480, 260, 120, Math.PI, 0);
  ctx.lineTo(600, 420); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(400, 420); ctx.lineTo(400, 290);
  ctx.arc(480, 290, 80, Math.PI, 0);
  ctx.lineTo(560, 420); ctx.closePath(); ctx.fill();
  const inner = ctx.createRadialGradient(480, 380, 5, 480, 380, 90);
  inner.addColorStop(0, '#ffe08a');
  inner.addColorStop(0.6, '#ff8c2a');
  inner.addColorStop(1, '#c23d00');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.moveTo(420, 420); ctx.lineTo(420, 320);
  ctx.arc(480, 320, 60, Math.PI, 0);
  ctx.lineTo(540, 420); ctx.closePath(); ctx.fill();
  // furnace bars
  ctx.fillStyle = '#1a1210';
  for (let i = 0; i < 4; i++) ctx.fillRect(428 + i * 26, 330, 8, 90);

  // hanging chains
  ctx.strokeStyle = '#3a2c22'; ctx.lineWidth = 4;
  for (const cx of [180, 780]) {
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, 120); ctx.stroke();
    ctx.fillStyle = '#4a382a';
    ctx.beginPath(); ctx.arc(cx, 128, 9, 0, Math.PI * 2); ctx.fill();
  }

  // torches with flickering flames
  for (const tx of [120, 840]) {
    ctx.fillStyle = '#4a382a'; ctx.fillRect(tx - 4, 250, 8, 46);
    const fl = 1 + Math.sin(t * 0.25 + tx) * 0.15;
    const fg = ctx.createRadialGradient(tx, 238, 2, tx, 238, 26 * fl);
    fg.addColorStop(0, 'rgba(255,220,120,0.95)');
    fg.addColorStop(0.5, 'rgba(255,140,40,0.5)');
    fg.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(tx, 238, 26 * fl, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath();
    ctx.moveTo(tx, 222 - 4 * fl);
    ctx.quadraticCurveTo(tx + 9, 238, tx, 250);
    ctx.quadraticCurveTo(tx - 9, 238, tx, 222 - 4 * fl);
    ctx.fill();
  }

  // side banners
  for (const [bx, col] of [[60, '#a32e12'], [900, '#155a8a']]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(bx - 26, 60); ctx.lineTo(bx + 26, 60); ctx.lineTo(bx + 26, 210);
    ctx.lineTo(bx, 186); ctx.lineTo(bx - 26, 210); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(bx < 480 ? 'K' : 'B', bx, 140);
  }

  // floor
  const floor = ctx.createLinearGradient(0, GY, 0, H);
  floor.addColorStop(0, '#3d2b20');
  floor.addColorStop(1, '#1c130e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = 'rgba(255,120,30,0.5)';
  ctx.fillRect(0, GY, W, 3);
  // lava cracks
  ctx.strokeStyle = 'rgba(255,110,25,0.65)'; ctx.lineWidth = 2;
  for (const [cx, cy, len] of [[200, 505, 60], [700, 515, 80], [480, 525, 50], [330, 520, 40]]) {
    ctx.beginPath();
    ctx.moveTo(cx - len / 2, cy);
    ctx.lineTo(cx - len / 6, cy - 4); ctx.lineTo(cx + len / 5, cy + 3); ctx.lineTo(cx + len / 2, cy - 2);
    ctx.stroke();
  }
  // anvil prop, left of the furnace
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(268, GY - 34, 14, 34);
  ctx.fillRect(252, GY - 46, 46, 14);
  ctx.fillStyle = '#3d3d44';
  ctx.fillRect(246, GY - 58, 58, 13);
  ctx.beginPath(); ctx.moveTo(246, GY - 58); ctx.lineTo(232, GY - 52); ctx.lineTo(246, GY - 45); ctx.closePath(); ctx.fill();
}

// ---- fighter pose ----
function poseFor(f, t) {
  const p = { lean: 0.06, crouch: 0, legSpread: 14, legLift: 0, frontArm: 0.5, backArm: 2.4, weapon: -0.9, weaponOut: 0, headTilt: 0, bob: Math.sin(t * 0.08 + f.x) * 1.5 };
  switch (f.state) {
    case 'walk':
      p.lean = 0.14; p.legSpread = 22; p.legLift = Math.abs(Math.sin(f.walkPhase)) * 10;
      p.frontArm = 0.9; p.backArm = 2.0; p.weapon = -0.6;
      break;
    case 'jump':
      p.lean = 0.12; p.crouch = 4; p.legSpread = 10; p.legLift = 12; p.frontArm = 1.2; p.weapon = -0.4;
      break;
    case 'block':
      p.lean = -0.08; p.crouch = 8; p.legSpread = 22; p.frontArm = 1.9; p.backArm = 1.5; p.weapon = 0.4;
      break;
    case 'hit':
      p.lean = f.blocked ? -0.1 : -0.32; p.crouch = f.blocked ? 6 : 2; p.headTilt = -0.2;
      p.frontArm = 2.2; p.backArm = 2.8; p.weapon = 0.6;
      break;
    case 'ko':
      p.lean = 0; p.crouch = 0;
      break;
    case 'win':
      p.lean = -0.06; p.frontArm = -2.4; p.backArm = -2.0; p.weapon = -2.6; p.weaponOut = 6;
      p.bob = -Math.abs(Math.sin(t * 0.15)) * 4;
      break;
    case 'attack': {
      const m = f.move;
      const mt = f.moveT;
      if (!m) break;
      if (m.key === 'jab') {
        const ext = mt >= m.startup && mt < m.startup + m.active ? 1 : 0.45;
        p.lean = 0.28; p.frontArm = 0.15; p.weaponOut = ext * 26; p.backArm = 2.2; p.weapon = 0.1;
      } else if (m.key === 'heavy') {
        if (mt < m.startup) { p.lean = -0.18; p.weapon = -2.4; p.frontArm = -2.2; }
        else if (mt < m.startup + m.active) { p.lean = 0.4; p.weapon = 0.9; p.frontArm = 0.7; p.weaponOut = 30; }
        else { p.lean = 0.3; p.weapon = 0.7; p.frontArm = 0.6; }
      } else if (m.key === 'special') {
        p.lean = 0.3; p.frontArm = 0.2; p.backArm = 0.2; p.weapon = 0.2; p.weaponOut = 20;
      }
      break;
    }
    default:
      break;
  }
  return p;
}

export function drawFighter(ctx, f, t) {
  const def = f.def;
  const h = def.height;
  const p = poseFor(f, t);

  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(f.x, GY + 6, 34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (f.state === 'ko') {
    // fallen: body tipped over, head near the ground
    ctx.translate(f.x, GY - 4);
    ctx.scale(f.facing * 1.25, 1.25);
    ctx.rotate(1.35);
  } else {
    ctx.translate(f.x, GY + p.bob * 0.4);
    ctx.scale(f.facing * 1.25, 1.25);
    ctx.rotate(p.lean);
    ctx.translate(0, p.crouch);
  }

  const hipY = -52, shoulderY = -h + 26, headY = -h + 8;
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;

  // legs
  limb(ctx, -6, hipY, -p.legSpread + legSwing, -p.legLift, 11, '#241a16');
  limb(ctx, 6, hipY, p.legSpread - legSwing, 0, 11, '#1c1310');
  // boots
  ctx.fillStyle = '#17100c';
  ctx.fillRect(-p.legSpread + legSwing - 8, -p.legLift - 6, 16, 7);
  ctx.fillRect(p.legSpread - legSwing - 8, -6, 16, 7);

  // torso
  ctx.fillStyle = def.cloth;
  rr(ctx, -17, shoulderY, 34, hipY - shoulderY + 6, 9);
  ctx.fill();
  ctx.fillStyle = def.dark;
  ctx.fillRect(-17, -58, 34, 6); // belt
  ctx.fillStyle = def.accent;
  ctx.fillRect(-4, -58, 8, 6);

  if (def.id === 'kara') {
    // apron + forge glow on the chest
    ctx.fillStyle = 'rgba(255,150,60,0.25)';
    rr(ctx, -12, shoulderY + 4, 24, 30, 6); ctx.fill();
  } else {
    // long frost coat
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.moveTo(-17, shoulderY + 10); ctx.lineTo(17, shoulderY + 10);
    ctx.lineTo(22, -18); ctx.lineTo(-22, -18); ctx.closePath(); ctx.fill();
    // cape
    ctx.fillStyle = 'rgba(47,168,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(-14, shoulderY + 6); ctx.lineTo(-30, -14); ctx.lineTo(-12, -10); ctx.closePath(); ctx.fill();
  }

  // back arm
  const shoulderX = -4;
  limb(ctx, shoulderX, shoulderY + 8, shoulderX - 14 + Math.cos(p.backArm) * 16, shoulderY + 8 + Math.sin(p.backArm) * 16, 9, def.skin);

  // head
  ctx.save();
  ctx.translate(2, headY);
  ctx.rotate(p.headTilt);
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
  if (def.id === 'kara') {
    // horned smith's helm
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(0, -2, 13.5, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-24, -20, -20, -26); ctx.quadraticCurveTo(-12, -18, -8, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, -8); ctx.quadraticCurveTo(24, -20, 20, -26); ctx.quadraticCurveTo(12, -18, 8, -10); ctx.closePath(); ctx.fill();
    // beard
    ctx.fillStyle = '#5a3a22';
    ctx.beginPath(); ctx.moveTo(-9, 6); ctx.quadraticCurveTo(0, 20, 9, 6); ctx.quadraticCurveTo(0, 10, -9, 6); ctx.fill();
  } else {
    // frost hood
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(0, -2, 14.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, -4); ctx.quadraticCurveTo(-4, -26, 8, -24); ctx.quadraticCurveTo(16, -12, 12, -2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = def.glow;
    ctx.beginPath(); ctx.arc(4, 0, 2, 0, Math.PI * 2); ctx.fill(); // eye glint
  }
  ctx.restore();

  // front arm + weapon
  const fx = 6 + Math.cos(p.frontArm) * 20 + p.weaponOut;
  const fy = shoulderY + 8 + Math.sin(p.frontArm) * 20;
  limb(ctx, 6, shoulderY + 8, fx, fy, 9, def.skin);
  ctx.fillStyle = def.skin;
  ctx.beginPath(); ctx.arc(fx, fy, 6, 0, Math.PI * 2); ctx.fill();

  if (def.id === 'kara') {
    // hammer: handle from the fist, head at the end
    const wa = p.weapon + p.frontArm;
    const hx = fx + Math.cos(wa) * 34, hy = fy + Math.sin(wa) * 34;
    limb(ctx, fx, fy, hx, hy, 6, '#6b4a2f');
    ctx.save();
    ctx.translate(hx, hy); ctx.rotate(wa + Math.PI / 2);
    ctx.fillStyle = '#3d3d44';
    rr(ctx, -13, -8, 26, 16, 4); ctx.fill();
    ctx.fillStyle = def.glow;
    ctx.fillRect(-13, -8, 26, 3);
    ctx.restore();
  } else {
    // spear: long shaft through the fist
    const wa = p.weapon + p.frontArm;
    const tipX = fx + Math.cos(wa) * 52, tipY = fy + Math.sin(wa) * 52;
    const buttX = fx - Math.cos(wa) * 22, buttY = fy - Math.sin(wa) * 22;
    limb(ctx, buttX, buttY, tipX, tipY, 4, '#7a5c38');
    ctx.save();
    ctx.translate(tipX, tipY); ctx.rotate(wa);
    ctx.fillStyle = def.glow;
    ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-4, -6); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // block shimmer
  if (f.state === 'block' || (f.state === 'hit' && f.blocked)) {
    ctx.strokeStyle = 'rgba(127,212,255,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(26, -56, 30, -1.1, 1.1); ctx.stroke();
    ctx.fillStyle = 'rgba(127,212,255,0.12)';
    ctx.beginPath(); ctx.arc(26, -56, 30, -1.1, 1.1); ctx.closePath(); ctx.fill();
  }

  // hit flash: a soft impact glow on the chest, not a card
  if (f.flash > 0) {
    const fg = ctx.createRadialGradient(0, -60, 2, 0, -60, 46);
    fg.addColorStop(0, 'rgba(255,255,255,0.9)');
    fg.addColorStop(0.5, 'rgba(255,220,140,0.45)');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(0, -60, 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- projectiles, particles, embers ----
export function drawProjectiles(ctx, projectiles, t) {
  for (const pr of projectiles) {
    const pulse = 1 + Math.sin(t * 0.4) * 0.12;
    const g = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, 30 * pulse);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, pr.glow);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, 30 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
    // trail
    ctx.fillStyle = pr.glow;
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.35 - i * 0.08;
      ctx.beginPath(); ctx.arc(pr.x - pr.vx * i * 2.2, pr.y, pr.radius - i * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, a);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawEmbers(ctx, embers) {
  for (const e of embers) {
    ctx.globalAlpha = e.a;
    ctx.fillStyle = e.color;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ----
function healthBar(ctx, x, y, w, h, hp, hpShown, flip, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, x - 2, y - 2, w + 4, h + 4, 5); ctx.fill();
  // ghost of recent damage
  ctx.fillStyle = '#ffd166';
  const gw = (w * Math.max(0, hpShown)) / 100;
  if (flip) ctx.fillRect(x + w - gw, y, gw, h); else ctx.fillRect(x, y, gw, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ff2e4d');
  ctx.fillStyle = grad;
  const fw = (w * Math.max(0, hp)) / 100;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h); else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 4); ctx.stroke();
}

export function drawHUD(ctx, fight, t) {
  const p1 = fight.p1, p2 = fight.p2;
  // ease the ghost bars toward real hp
  for (const f of [p1, p2]) {
    if (f.hpShown === undefined) f.hpShown = f.hp;
    f.hpShown += (f.hp - f.hpShown) * 0.08;
    if (Math.abs(f.hp - f.hpShown) < 0.3) f.hpShown = f.hp;
  }

  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.def.name, 22, 20);
  ctx.fillText(p1.def.title, 92, 20);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, 938, 20);
  ctx.fillText(p2.def.title, 868, 20);

  healthBar(ctx, 20, 26, 400, 20, p1.hp, p1.hpShown, false, p1.def.color);
  healthBar(ctx, 540, 26, 400, 20, p2.hp, p2.hpShown, true, p2.def.color);

  // round pips
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(30 + i * 20, 58, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(930 - i * 20, 58, 6, 0, Math.PI * 2); ctx.fill();
  }

  // timer
  const secs = Math.max(0, Math.ceil(fight.timer / 60));
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.beginPath(); ctx.arc(480, 40, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = secs <= 10 ? '#ff4444' : '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(480, 40, 27, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = secs <= 10 ? '#ff6666' : '#fff';
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(secs), 480, 48);

  // meter bars
  const meterBar = (x, flip, f) => {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, x - 2, 500 - 2, 204, 12, 5); ctx.fill();
    const mg = ctx.createLinearGradient(x, 0, x + 200, 0);
    mg.addColorStop(0, '#7fd4ff'); mg.addColorStop(1, '#ffd166');
    ctx.fillStyle = mg;
    const mw = 200 * (f.meter / 100);
    if (flip) ctx.fillRect(x + 200 - mw, 500, mw, 8); else ctx.fillRect(x, 500, mw, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px Verdana, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(f.meter >= 50 ? 'BLAST READY' : 'METER', flip ? x + 200 : x, 494);
  };
  meterBar(20, false, p1);
  meterBar(740, true, p2);

  // round label + hints
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '12px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${fight.round} · first to ${2} · P pause · M sound`, 480, 532);

  // banner (not during the match-end overlay, which has its own title)
  const b = fight.banner;
  if (fight.phase !== 'matchEnd' && b.t < b.dur && b.text) {
    const pop = b.t < 8 ? 0.7 + (b.t / 8) * 0.3 : 1;
    ctx.save();
    ctx.translate(480, 210);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px Georgia, serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(b.text, 0, 0);
    const bg = ctx.createLinearGradient(0, -50, 0, 10);
    bg.addColorStop(0, '#ffe08a'); bg.addColorStop(1, '#ff5a2a');
    ctx.fillStyle = bg;
    ctx.fillText(b.text, 0, 0);
    if (b.sub) {
      ctx.font = 'bold 20px Verdana, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.strokeText(b.sub, 0, 38);
      ctx.fillStyle = '#fff';
      ctx.fillText(b.sub, 0, 38);
    }
    ctx.restore();
  }
}

// ---- screens ----
export function drawTitle(ctx, fight, t, selected) {
  ctx.fillStyle = 'rgba(10,5,5,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const tg = ctx.createLinearGradient(0, 60, 0, 140);
  tg.addColorStop(0, '#ffe08a'); tg.addColorStop(1, '#ff5a2a');
  ctx.font = 'bold 84px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText('EMBER CLASH', 480, 110);
  ctx.fillStyle = tg;
  ctx.fillText('EMBER CLASH', 480, 110);
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillStyle = '#8fd8ff';
  ctx.fillText('— DUEL OF THE TWIN FORGES —', 480, 148);
  ctx.fillStyle = '#fff';
  ctx.font = '15px Verdana, sans-serif';
  ctx.fillText('A two-player fighting game. Two fighters, one screen, first to 2 rounds.', 480, 176);

  // the two fighters posing on the stage strip
  const ghost1 = { ...fight.p1, state: 'win', x: 330, y: GY, facing: 1, flash: 0 };
  const ghost2 = { ...fight.p2, state: 'idle', x: 630, y: GY, facing: -1, flash: 0 };
  drawFighter(ctx, ghost1, t);
  drawFighter(ctx, ghost2, t);
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('KARA · the Ember Smith', 330, GY + 30);
  ctx.fillStyle = '#8fd8ff';
  ctx.fillText('BRAM · the Frost Warden', 630, GY + 30);

  // start button
  const pulse = 1 + Math.sin(t * 0.12) * 0.04;
  ctx.save();
  ctx.translate(480, 232); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ff5a2a';
  rr(ctx, -130, -26, 260, 52, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  rr(ctx, -130, -26, 260, 52, 10); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px Verdana, sans-serif';
  ctx.fillText('▶  START FIGHT', 0, 8);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('or press ENTER', 480, 280);

  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H forge blast · mouse click = jab', 480, 318);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; forge blast', 480, 340);
}

export function drawSelect(ctx, fight, t, picking, picked) {
  ctx.fillStyle = 'rgba(10,5,5,0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('CHOOSE YOUR FIGHTER', 480, 90);
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.fillStyle = picking === 1 ? '#ffb347' : '#8fd8ff';
  ctx.fillText(picking === 1 ? 'PLAYER 1 — click a portrait, or press 1 / 2' : 'PLAYER 2 — click a portrait, or press 9 / 0', 480, 124);

  const cards = [
    { def: fight.p1.def, x: 250, key: '1', pickedBy: picked.p1 === 'kara' ? 'P1' : picked.p2 === 'kara' ? 'P2' : null },
    { def: fight.p2.def, x: 710, key: '2', pickedBy: picked.p1 === 'bram' ? 'P1' : picked.p2 === 'bram' ? 'P2' : null },
  ];
  // note: portraits show both fighters; the picked label follows the choice
  for (const [i, c] of cards.entries()) {
    const def = i === 0 ? fight.p1.def : fight.p2.def;
    const ghost = { def, defId: def.id, state: 'idle', x: c.x, y: 330, facing: i === 0 ? 1 : -1, flash: 0, walkPhase: 0 };
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, c.x - 110, 150, 220, 220, 12); ctx.fill();
    ctx.strokeStyle = c.pickedBy ? '#ffd166' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = c.pickedBy ? 4 : 2;
    rr(ctx, c.x - 110, 150, 220, 220, 12); ctx.stroke();
    drawFighter(ctx, ghost, t);
    ctx.fillStyle = def.color;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText(def.name, c.x, 392 - 40);
    ctx.fillStyle = '#fff';
    ctx.font = '14px Verdana, sans-serif';
    ctx.fillText(def.title, c.x, 392 - 14);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillText(def.blurb, c.x, 392 + 8, 200);
    if (c.pickedBy) {
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 16px Verdana, sans-serif';
      ctx.fillText(`✓ ${c.pickedBy}`, c.x, 392 + 32);
    }
  }
}

export function drawMatchEnd(ctx, fight, t) {
  ctx.fillStyle = 'rgba(10,5,5,0.6)';
  ctx.fillRect(0, 0, W, H);
  const w = fight.winner;
  ctx.textAlign = 'center';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  const text = `${w.def.name} WINS THE MATCH!`;
  ctx.strokeText(text, 480, 180);
  const g = ctx.createLinearGradient(0, 130, 0, 190);
  g.addColorStop(0, '#ffe08a'); g.addColorStop(1, w.def.color);
  ctx.fillStyle = g;
  ctx.fillText(text, 480, 180);
  ctx.font = '18px Verdana, sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(`${fight.p1.def.name} ${fight.p1.roundsWon} — ${fight.p2.roundsWon} ${fight.p2.def.name}`, 480, 220);
  ctx.fillStyle = '#ff5a2a';
  rr(ctx, 350, 260, 260, 52, 10); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  rr(ctx, 350, 260, 260, 52, 10); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px Verdana, sans-serif';
  ctx.fillText('↻  REMATCH', 480, 294);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('or press ENTER', 480, 340);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('PAUSED', 480, 260);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Press P to resume', 480, 296);
}
