// The renderer: everything the player sees, drawn on one canvas in code — the dusk
// arena, the two spirit fighters, the HUD, the banners and the screens. The logical
// field is 1280x720 and is scaled to fit the window, so screenshots at 1280x720 are
// pixel-perfect.
import { FIELD, FIGHTER, MATCH, PALETTE, FONT } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dispHp = [100, 100];
  let cw = 1280;
  let ch = 720;

  // Precomputed drifting clouds and distant islands (fixed, so shots reproduce).
  const clouds = [
    { x: 90, y: 110, s: 1.0, v: 0.12 }, { x: 420, y: 70, s: 0.7, v: 0.09 },
    { x: 700, y: 150, s: 1.2, v: 0.15 }, { x: 1020, y: 90, s: 0.8, v: 0.1 },
    { x: 240, y: 200, s: 0.6, v: 0.07 }, { x: 880, y: 210, s: 0.9, v: 0.11 },
    { x: 1150, y: 180, s: 0.55, v: 0.08 }, { x: 560, y: 240, s: 0.75, v: 0.06 },
  ];
  const islands = [
    { x: 180, y: 300, s: 1.0, ph: 0 }, { x: 1090, y: 270, s: 0.8, ph: 2.1 }, { x: 640, y: 180, s: 0.6, ph: 4.0 },
  ];

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = canvas.clientWidth || 1280;
    ch = canvas.clientHeight || 720;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
  }

  function drawBackground(m, t) {
    // Dusk sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.45, PALETTE.skyMid);
    sky.addColorStop(0.78, PALETTE.skyLow);
    sky.addColorStop(1, PALETTE.horizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun.
    ctx.save();
    ctx.globalAlpha = 0.9;
    const sun = ctx.createRadialGradient(640, 470, 10, 640, 470, 150);
    sun.addColorStop(0, '#ffe9b8');
    sun.addColorStop(0.35, PALETTE.sun);
    sun.addColorStop(1, 'rgba(242,166,90,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(640, 470, 150, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Drifting clouds.
    for (const c of clouds) {
      const x = ((c.x + t * c.v) % (FIELD.width + 260)) - 130;
      ctx.fillStyle = PALETTE.cloud;
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 78 * c.s, 20 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 46 * c.s, c.y + 7 * c.s, 52 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 48 * c.s, c.y + 8 * c.s, 44 * c.s, 13 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Distant floating islands.
    for (const is of islands) {
      const bob = Math.sin(t / 90 + is.ph) * 5;
      const y = is.y + bob;
      ctx.fillStyle = PALETTE.island;
      ctx.beginPath();
      ctx.moveTo(is.x - 70 * is.s, y);
      ctx.lineTo(is.x + 70 * is.s, y);
      ctx.lineTo(is.x + 34 * is.s, y + 44 * is.s);
      ctx.lineTo(is.x - 34 * is.s, y + 44 * is.s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.islandTop;
      rr(ctx, is.x - 70 * is.s, y - 10 * is.s, 140 * is.s, 14 * is.s, 7 * is.s);
      ctx.fill();
    }
    // Arena platform.
    const g = FIELD.groundY;
    ctx.fillStyle = PALETTE.platform;
    ctx.beginPath();
    ctx.moveTo(40, g);
    ctx.lineTo(1240, g);
    ctx.lineTo(1190, g + 62);
    ctx.lineTo(90, g + 62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.platformTop;
    rr(ctx, 40, g - 8, 1200, 14, 7);
    ctx.fill();
    // Glowing runes on the platform face.
    ctx.fillStyle = PALETTE.rune;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t / 40);
    for (let i = 0; i < 7; i += 1) {
      const x = 180 + i * 160;
      ctx.save();
      ctx.translate(x, g + 34);
      ctx.rotate(Math.sin(t / 55 + i) * 0.1);
      ctx.fillRect(-2, -12, 4, 24);
      ctx.fillRect(-10, -2, 20, 4);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    // Arena edge markers.
    ctx.fillStyle = PALETTE.platformEdge;
    ctx.fillRect(FIELD.minX - 4, g - 26, 4, 26);
    ctx.fillRect(FIELD.maxX, g - 26, 4, 26);
  }

  function drawFighter(f, t) {
    const ember = f.kind === 'ember';
    const body = ember ? PALETTE.ember : PALETTE.tide;
    const deep = ember ? PALETTE.emberDeep : PALETTE.tideDeep;
    const glow = ember ? PALETTE.emberGlow : PALETTE.tideGlow;
    const skin = ember ? '#ff9a5c' : '#8fd8ff';
    const dark = ember ? '#7a1e0e' : '#0e2f66';

    // Ground shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(f.x, FIELD.groundY + 6, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);

    // Pose: where the joints are, from the state.
    const st = f.state;
    const bob = st === 'idle' || st === 'block' ? Math.sin(t / 22 + f.id * 2.4) * 2 : 0;
    const crouch = st === 'crouch' || st === 'blockstun';
    const hipY = crouch ? -54 : -78;
    const shoulderY = crouch ? -90 : -128;
    const headY = crouch ? -112 : -152;
    let lean = 0;
    if (st === 'walk') lean = 0.1;
    if (st === 'hitstun') lean = -0.24;
    if (st === 'block' || st === 'blockstun') lean = -0.1;
    if (st === 'attack' && f.move) {
      if (f.move.name === 'Heavy Kick') lean = 0.12;
      if (f.move.name === 'Cinder Dash') lean = 0.38;
      if (f.move.name === 'Surge Wave') lean = 0.08;
    }
    ctx.rotate(lean);

    if (st === 'ko') {
      drawDown(f, ember, body, deep, glow, skin, dark, t);
      ctx.restore();
      return;
    }

    // Legs.
    const step = st === 'walk' ? Math.sin(f.walkPhase) * 16 : 0;
    const legColor = deep;
    if (st === 'attack' && f.move && f.move.name === 'Heavy Kick') {
      // Extended kick leg, standing leg planted.
      limb(ctx, 0, hipY, -12, -40, 15, legColor);
      limb(ctx, -12, -40, -18, -2, 13, legColor);
      limb(ctx, 0, hipY, 46, -66, 15, legColor);
      limb(ctx, 46, -66, 104, -70, 13, ember ? '#ffb347' : '#7fe3ff');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(104, -70, 9, 0, Math.PI * 2);
      ctx.fill();
    } else if (st === 'jump') {
      limb(ctx, 0, hipY, 20, -34, 14, legColor);
      limb(ctx, 20, -34, 30, -12, 12, legColor);
      limb(ctx, 0, hipY, -18, -30, 14, legColor);
      limb(ctx, -18, -30, -30, -6, 12, legColor);
    } else if (crouch) {
      limb(ctx, 0, hipY, 24, -26, 15, legColor);
      limb(ctx, 24, -26, 30, -2, 13, legColor);
      limb(ctx, 0, hipY, -22, -26, 15, legColor);
      limb(ctx, -22, -26, -28, -2, 13, legColor);
    } else {
      limb(ctx, 0, hipY, 14 + step, -40, 15, legColor);
      limb(ctx, 14 + step, -40, 20 + step, -2, 13, legColor);
      limb(ctx, 0, hipY, -14 - step, -40, 15, legColor);
      limb(ctx, -14 - step, -40, -20 - step, -2, 13, legColor);
    }

    // Torso: Ember angular, Tide flowing.
    ctx.fillStyle = body;
    if (ember) {
      ctx.beginPath();
      ctx.moveTo(-20, hipY + 4);
      ctx.lineTo(20, hipY + 4);
      ctx.lineTo(14, shoulderY + 6);
      ctx.lineTo(-14, shoulderY + 6);
      ctx.closePath();
      ctx.fill();
      // Flame crest on the chest.
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(0, shoulderY + 22);
      ctx.lineTo(8, shoulderY + 38);
      ctx.lineTo(0, shoulderY + 34);
      ctx.lineTo(-8, shoulderY + 38);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, (hipY + shoulderY) / 2, 21, (hipY - shoulderY) / 2 + 8, 0, 0, Math.PI * 2);
      ctx.fill();
      // Wave band on the chest.
      ctx.strokeStyle = glow;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, shoulderY + 26);
      ctx.quadraticCurveTo(0, shoulderY + 16, 16, shoulderY + 26);
      ctx.stroke();
    }

    // Arms.
    const shX = 0;
    const shY = shoulderY + 8;
    const armColor = ember ? body : body;
    if (st === 'attack' && f.move) {
      const m = f.move;
      if (m.name === 'Ember Jab' || m.name === 'Dive Jab') {
        limb(ctx, shX, shY, 30, shY + 2, 13, armColor);
        limb(ctx, 30, shY + 2, 82, shY - 2, 12, skin);
        ctx.fillStyle = skin;
        ctx.beginPath();
        ctx.arc(86, shY - 2, 9, 0, Math.PI * 2);
        ctx.fill();
        limb(ctx, shX, shY, -18, shY + 16, 12, armColor);
        limb(ctx, -18, shY + 16, -26, shY + 30, 11, skin);
      } else if (m.name === 'Heavy Kick') {
        limb(ctx, shX, shY, -24, shY + 6, 13, armColor);
        limb(ctx, -24, shY + 6, -40, shY + 22, 11, skin);
        limb(ctx, shX, shY, 18, shY - 10, 12, armColor);
        limb(ctx, 18, shY - 10, 34, shY - 22, 11, skin);
      } else if (m.name === 'Cinder Dash') {
        limb(ctx, shX, shY, -26, shY + 4, 13, armColor);
        limb(ctx, -26, shY + 4, -44, shY + 18, 11, skin);
        limb(ctx, shX, shY, -20, shY - 12, 12, armColor);
        limb(ctx, -20, shY - 12, -36, shY - 26, 11, skin);
      } else if (m.name === 'Surge Wave') {
        limb(ctx, shX, shY, 34, shY - 6, 13, armColor);
        limb(ctx, 34, shY - 6, 66, shY - 8, 12, skin);
        limb(ctx, shX, shY, 30, shY + 14, 13, armColor);
        limb(ctx, 30, shY + 14, 60, shY + 12, 12, skin);
        // The wave gathering between the hands.
        ctx.fillStyle = glow;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(74, shY + 2, 12 + Math.sin(t / 5) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else if (st === 'block' || st === 'blockstun' || crouch) {
      // Crossed guard in front of the face.
      limb(ctx, shX, shY, 22, shY - 12, 13, armColor);
      limb(ctx, 22, shY - 12, 34, shY - 30, 11, skin);
      limb(ctx, shX, shY, 18, shY + 8, 13, armColor);
      limb(ctx, 18, shY + 8, 30, shY - 8, 11, skin);
    } else if (st === 'hitstun') {
      limb(ctx, shX, shY, -16, shY - 22, 12, armColor);
      limb(ctx, -16, shY - 22, -30, shY - 38, 11, skin);
      limb(ctx, shX, shY, 20, shY - 18, 12, armColor);
      limb(ctx, 20, shY - 18, 34, shY - 34, 11, skin);
    } else if (st === 'win') {
      limb(ctx, shX, shY, -14, shY - 30, 12, armColor);
      limb(ctx, -14, shY - 30, -24, shY - 52, 11, skin);
      limb(ctx, shX, shY, 14, shY - 30, 12, armColor);
      limb(ctx, 14, shY - 30, 24, shY - 52, 11, skin);
    } else {
      // Guard: front hand up by the face, back hand at the chest.
      const guardBob = bob;
      limb(ctx, shX, shY, 24, shY - 10 + guardBob, 13, armColor);
      limb(ctx, 24, shY - 10 + guardBob, 34, shY - 28 + guardBob, 11, skin);
      limb(ctx, shX, shY, -16, shY + 14, 12, armColor);
      limb(ctx, -16, shY + 14, -24, shY + 28, 11, skin);
    }

    // Head.
    const hx = 6;
    const hy = headY + bob;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(hx, hy, 17, 0, Math.PI * 2);
    ctx.fill();
    // Crest: Ember's flame spikes, Tide's wave curl.
    if (ember) {
      ctx.fillStyle = PALETTE.emberGlow;
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - 10);
      ctx.lineTo(hx - 4, hy - 34);
      ctx.lineTo(hx + 2, hy - 16);
      ctx.lineTo(hx + 10, hy - 30);
      ctx.lineTo(hx + 14, hy - 8);
      ctx.lineTo(hx + 8, hy - 12);
      ctx.lineTo(hx - 8, hy - 8);
      ctx.closePath();
      ctx.fill();
      // Eyes: determined ember eyes.
      ctx.fillStyle = dark;
      ctx.fillRect(hx + 4, hy - 4, 6, 2.5);
    } else {
      ctx.fillStyle = PALETTE.tideGlow;
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy - 6);
      ctx.quadraticCurveTo(hx - 6, hy - 30, hx + 12, hy - 22);
      ctx.quadraticCurveTo(hx + 2, hy - 12, hx - 6, hy - 10);
      ctx.quadraticCurveTo(hx - 2, hy - 4, hx - 14, hy - 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(hx + 4, hy - 4, 6, 2.5);
    }

    // Special ready glow: a ring under the fighter when the special is off cooldown.
    if (f.specialCooldown <= 0 && st !== 'ko') {
      ctx.strokeStyle = glow;
      ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t / 18);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -2, 40, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Hit flash: a white wash over the figure.
    if (f.flash > 0) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, (hipY + headY) / 2, 34, (headY - hipY) / -2 + 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawDown(f, ember, body, deep, glow, skin, dark, t) {
    // A downed fighter, sprawled on the platform, head away from the opponent.
    ctx.fillStyle = deep;
    rr(ctx, -52, -24, 96, 20, 10);
    ctx.fill();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(-56, -14, 15, 0, Math.PI * 2);
    ctx.fill();
    if (ember) {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(-68, -22);
      ctx.lineTo(-62, -36);
      ctx.lineTo(-54, -22);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(-70, -18, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    limb(ctx, 30, -16, 58, -30, 11, skin);
    limb(ctx, 30, -12, 56, 2, 11, skin);
    limb(ctx, -38, -8, -52, 4, 10, deep);
    limb(ctx, -38, -4, -30, 8, 10, deep);
    // Dizzy stars.
    ctx.fillStyle = '#ffe066';
    for (let i = 0; i < 3; i += 1) {
      const a = t / 30 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(-56 + Math.cos(a) * 24, -40 + Math.sin(a) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawProjectile(p) {
    const dir = p.vx > 0 ? 1 : -1;
    ctx.save();
    ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
    ctx.scale(dir, 1);
    const grad = ctx.createLinearGradient(-30, 0, 30, 0);
    grad.addColorStop(0, 'rgba(47,183,255,0.25)');
    grad.addColorStop(0.6, '#2fb7ff');
    grad.addColorStop(1, '#bdf3ff');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-28, 18);
    ctx.quadraticCurveTo(-6, -26, 26, -14);
    ctx.quadraticCurveTo(34, -4, 22, 6);
    ctx.quadraticCurveTo(10, 26, -28, 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.arc(14, -6, 5, 0, Math.PI * 2);
    ctx.arc(2, 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(m, screen) {
    const [f1, f2] = m.fighters;
    // Ease the displayed health toward the real health (damage trails).
    dispHp[0] += (f1.hp - dispHp[0]) * 0.08;
    dispHp[1] += (f2.hp - dispHp[1]) * 0.08;
    const barY = 26;
    const barH = 24;
    const barW = 500;
    function healthBar(x, w, hp, disp, color, flip) {
      ctx.fillStyle = PALETTE.barBack;
      rr(ctx, x, barY, w, barH, 6);
      ctx.fill();
      const frac = Math.max(0, hp / 100);
      const dfrac = Math.max(0, disp / 100);
      // Trailing pale damage.
      ctx.fillStyle = '#e8e0d0';
      const dw = w * dfrac;
      if (flip) { rr(ctx, x + w - dw, barY + 3, dw, barH - 6, 4); ctx.fill(); }
      else { rr(ctx, x, barY + 3, dw, barH - 6, 4); ctx.fill(); }
      const fw = w * frac;
      const grad = ctx.createLinearGradient(x, barY, x, barY + barH);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      if (flip) { rr(ctx, x + w - fw, barY + 3, fw, barH - 6, 4); ctx.fill(); }
      else { rr(ctx, x, barY + 3, fw, barH - 6, 4); ctx.fill(); }
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      rr(ctx, x, barY, w, barH, 6);
      ctx.stroke();
    }
    healthBar(40, barW, f1.hp, dispHp[0], PALETTE.barP1, false);
    healthBar(740, barW, f2.hp, dispHp[1], PALETTE.barP2, true);
    // Names and round pips.
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 22px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('EMBER', 40, barY + barH + 28);
    ctx.textAlign = 'right';
    ctx.fillText('TIDE', 1240, barY + barH + 28);
    for (let i = 0; i < MATCH.roundsToWin; i += 1) {
      ctx.fillStyle = i < f1.wins ? PALETTE.barP1 : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(52 + i * 26, barY + barH + 52, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < f2.wins ? PALETTE.barP2 : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1228 - i * 26, barY + barH + 52, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Special cooldown bars under the health bars.
    function coolBar(x, w, f, color) {
      const frac = 1 - Math.max(0, f.specialCooldown) / 150;
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      rr(ctx, x, barY + barH + 66, w, 7, 3);
      ctx.fill();
      if (frac > 0) {
        ctx.fillStyle = color;
        rr(ctx, x, barY + barH + 66, w * frac, 7, 3);
        ctx.fill();
      }
      ctx.fillStyle = PALETTE.muted;
      ctx.font = '11px ' + FONT;
      ctx.textAlign = 'left';
      ctx.fillText(frac >= 1 ? 'SPECIAL READY' : 'SPECIAL', x, barY + barH + 88);
    }
    coolBar(40, 150, f1, PALETTE.barP1);
    ctx.textAlign = 'right';
    coolBar(1090, 150, f2, PALETTE.barP2);
    ctx.textAlign = 'left';
    // Timer.
    const secs = Math.max(0, Math.ceil(m.timerFrames / 60));
    ctx.fillStyle = '#241a3d';
    ctx.beginPath();
    ctx.arc(640, 44, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = secs <= 10 ? PALETTE.ko : 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = secs <= 10 ? '#ff6b61' : PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(String(secs), 640, 55);
    ctx.textAlign = 'left';
    // Round label.
    ctx.fillStyle = PALETTE.muted;
    ctx.font = 'bold 13px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('ROUND ' + m.round, 640, 96);
    ctx.textAlign = 'left';
    // Controls hint.
    ctx.fillStyle = 'rgba(245,239,228,0.75)';
    ctx.font = '13px ' + FONT;
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · H special', 40, 700);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special', 1240, 700);
    ctx.textAlign = 'left';
  }

  function banner(text, sub, scale, color) {
    ctx.save();
    ctx.translate(640, 330);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px ' + FONT;
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(20,10,30,0.85)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color || PALETTE.text;
    ctx.fillText(text, 0, 0);
    if (sub) {
      ctx.font = 'bold 26px ' + FONT;
      ctx.lineWidth = 7;
      ctx.strokeText(sub, 0, 52);
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(sub, 0, 52);
    }
    ctx.restore();
    ctx.textAlign = 'left';
  }

  function drawTitle(m, t, cpu) {
    ctx.fillStyle = 'rgba(16,10,28,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.emberGlow;
    ctx.font = 'bold 92px ' + FONT;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,10,30,0.9)';
    ctx.strokeText('EMBER', 640, 190);
    ctx.fillText('EMBER', 640, 190);
    ctx.fillStyle = PALETTE.tideGlow;
    ctx.strokeText('TIDE', 640, 282);
    ctx.fillText('TIDE', 640, 282);
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 30px ' + FONT;
    ctx.fillText('—  vs  —', 640, 232);
    ctx.font = '22px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('A duel of drifting elements · best of 3 rounds · 60 seconds a round', 640, 330);
    // Controls panel.
    ctx.fillStyle = 'rgba(20,14,36,0.72)';
    rr(ctx, 250, 372, 780, 168, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.ember;
    ctx.font = 'bold 20px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('PLAYER 1 — EMBER', 290, 408);
    ctx.fillStyle = PALETTE.tide;
    ctx.fillText('PLAYER 2 — TIDE', 700, 408);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '17px ' + FONT;
    const rows1 = ['A / D — move', 'W — jump', 'S — crouch & block', 'F — jab (fast, short)', 'G — heavy kick (slow, long)', 'H — Cinder Dash (special)'];
    const rows2 = ['← / → — move', '↑ — jump', '↓ — crouch & block', ', — jab (fast, short)', '. — heavy kick (slow, long)', '/ — Surge Wave (special)'];
    rows1.forEach((r, i) => ctx.fillText(r, 290, 434 + i * 20));
    rows2.forEach((r, i) => ctx.fillText(r, 700, 434 + i * 20));
    ctx.textAlign = 'center';
    ctx.font = 'bold 24px ' + FONT;
    const blink = 0.65 + 0.35 * Math.sin(t / 14);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffe066';
    ctx.fillText('ENTER — two players' + (cpu ? '      C — versus CPU' : ''), 640, 590);
    ctx.globalAlpha = 1;
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Hold away from your rival to block · blocking stops chip damage, not all of it · P pauses', 640, 622);
    ctx.textAlign = 'left';
  }

  function draw(m, screen, info) {
    resize();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, (canvas.width - FIELD.width * scale) / 2, (canvas.height - FIELD.height * scale) / 2);
    const t = m.ambientT || 0;

    // Screen shake.
    if (m.shake > 0.5) {
      const s = m.shake;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }

    drawBackground(m, t);
    for (const p of m.projectiles) drawProjectile(p);
    // Draw the further fighter first so the nearer one overlaps correctly.
    const [f1, f2] = m.fighters;
    const order = f1.x < f2.x ? [f1, f2] : [f2, f1];
    // The fighter closer to the camera (lower on screen) draws last; here both stand
    // on the same line, so draw the one behind (smaller x when facing right) first.
    drawFighter(order[0], t);
    drawFighter(order[1], t);
    m.particles.draw(ctx);
    drawHud(m, screen);

    if (screen === SCREEN_TITLE) {
      drawTitle(m, t, info && info.cpu);
    } else if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(16,10,28,0.66)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      banner('PAUSED', 'P to resume · controls are at the bottom of the screen', 1, PALETTE.text);
    } else if (m.phase === 'intro') {
      const s = Math.min(1, m.phaseT / 12);
      banner('ROUND ' + m.round, m.phaseT > 55 ? 'FIGHT!' : '', s, PALETTE.text);
    } else if (m.phase === 'roundEnd' || (m.phase === 'fight' && m.koBanner)) {
      const s = Math.min(1, (m.phaseT || 0) / 10 + 0.6);
      if (m.koBanner === 'KO') banner('K.O.!', m.roundWinner ? m.roundWinner.name + ' takes the round' : '', s, PALETTE.ko);
      else if (m.koBanner === 'TIME UP') banner('TIME UP', m.roundWinner ? m.roundWinner.name + ' takes the round' : 'draw — the round is replayed', s, PALETTE.text);
    } else if (m.phase === 'matchEnd' && m.winner) {
      const s = Math.min(1, m.phaseT / 14);
      banner(m.winner.name + ' WINS!', 'press ENTER for a rematch', s, m.winner.kind === 'ember' ? PALETTE.emberGlow : PALETTE.tideGlow);
    }
  }

  return { draw, resize };
}
