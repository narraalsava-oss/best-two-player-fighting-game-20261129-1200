// Particles: hit sparks, block sparks, dust, drifting embers and droplets, and the
// burst that goes off on a KO. One pool, allocated once, drawn as additive streaks
// and dots so they read even when the contact sheet shrinks them.
import { range } from './random.js';

const MAX = 420;

export function createParticles(rng) {
  const pool = [];
  for (let i = 0; i < MAX; i += 1) {
    pool.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#fff', gravity: 0, drag: 0.98, shape: 'dot' });
  }
  let cursor = 0;

  function spawn(x, y, vx, vy, life, size, color, gravity, shape) {
    const p = pool[cursor];
    cursor = (cursor + 1) % MAX;
    p.active = true;
    p.x = x; p.y = y; p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = life; p.size = size; p.color = color;
    p.gravity = gravity; p.drag = 0.98; p.shape = shape || 'dot';
  }

  return {
    /** A star burst where a hit lands. */
    burst(x, y, color, count, speed) {
      for (let i = 0; i < count; i += 1) {
        const a = range(rng, 0, Math.PI * 2);
        const s = range(rng, speed * 0.35, speed);
        spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, range(rng, 12, 26), range(rng, 2, 4.5), color, 0.12, 'streak');
      }
    },
    /** A small square-ish block spark. */
    blockSpark(x, y, color) {
      for (let i = 0; i < 10; i += 1) {
        const a = range(rng, -Math.PI / 2, Math.PI / 2);
        const s = range(rng, 2, 6);
        spawn(x, y, Math.cos(a) * s, Math.sin(a) * s - 1, range(rng, 8, 16), range(rng, 2, 3.5), color, 0.05, 'dot');
      }
    },
    /** One big impact star: a white-hot core with a coloured edge, big enough to
     * read against the bright sun glow behind the fight. It does not move; it
     * just fades, so it is at full strength through hit-stop. */
    star(x, y, size, color) {
      spawn(x, y, 0, 0, 12, size, color, 0, 'star');
    },
    /** Dust where a foot lands or a dash starts. */
    dust(x, y, count) {
      for (let i = 0; i < count; i += 1) {
        spawn(x + range(rng, -14, 14), y - range(rng, 0, 6), range(rng, -1.2, 1.2), range(rng, -1.6, -0.3), range(rng, 14, 26), range(rng, 3, 6), '#b8a88f', -0.02, 'dot');
      }
    },
    /** A slow ember rising off Ember, or a droplet off Tide. */
    mote(x, y, color, up) {
      spawn(x, y, range(rng, -0.3, 0.3), up ? range(rng, -1.1, -0.5) : range(rng, -0.4, 0.4), range(rng, 30, 60), range(rng, 1.5, 3), color, up ? -0.01 : 0.02, 'dot');
    },
    /** The big KO burst. */
    koBurst(x, y) {
      for (let i = 0; i < 46; i += 1) {
        const a = range(rng, 0, Math.PI * 2);
        const s = range(rng, 2, 11);
        spawn(x, y, Math.cos(a) * s, Math.sin(a) * s, range(rng, 22, 44), range(rng, 2.5, 5.5), i % 3 === 0 ? '#ffe066' : i % 3 === 1 ? '#ff7a2f' : '#ffffff', 0.14, 'streak');
      }
    },
    update() {
      for (const p of pool) {
        if (!p.active) continue;
        p.life -= 1;
        if (p.life <= 0) { p.active = false; continue; }
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.x += p.vx;
        p.y += p.vy;
      }
    },
    draw(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of pool) {
        if (!p.active) continue;
        const a = Math.max(0, p.life / p.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        if (p.shape === 'star') {
          // Opaque (not additive): a white star must read against the sun glow.
          ctx.globalCompositeOperation = 'source-over';
          const r = p.size * (0.6 + 0.4 * a);
          ctx.beginPath();
          for (let i = 0; i < 8; i += 1) {
            const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
            const rad = i % 2 === 0 ? r : r * 0.35;
            const px = p.x + Math.cos(ang) * rad;
            const py = p.y + Math.sin(ang) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = '#fff8e0';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = p.color;
          ctx.stroke();
          ctx.globalCompositeOperation = 'lighter';
          continue;
        }
        if (p.shape === 'streak') {
          ctx.fillRect(p.x - p.size, p.y - p.size * 0.4, p.size * 2, p.size * 0.8);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
    clear() {
      for (const p of pool) p.active = false;
    },
  };
}
