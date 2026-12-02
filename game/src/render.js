// The renderer: everything the player sees, painted on one 2D canvas at 1280x720 and
// scaled to the window. Neon harbour at night — cyan water, orange docks, magenta danger —
// with thick readable sprites, a sweeping lighthouse beam, and the HUD on top. Screens:
// title, play, paused, game over.

import { FIELD, FONT, FONT_BODY, PALETTE, WAVES } from './config.js';
import { KIND_GOLDEN } from './cargo.js';
import { drawHud, multiplierFor } from './hud.js';
import { KIND_SPLASH, KIND_TEXT, KIND_WAKE } from './particles.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function formatScore(score) {
  return String(score).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let beamAngle = 0;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawWater(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.water);
    g.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Slow harbour swell: faint moving lines.
    ctx.strokeStyle = 'rgba(25,227,255,0.10)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row += 1) {
      const y = 130 + row * 64 + Math.sin(time * 0.6 + row * 1.7) * 6;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 32) {
        const yy = y + Math.sin(x * 0.02 + time * 1.1 + row) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawDocks(time) {
    // Top quay: orange planks with bollards and stacked crates, behind the HUD.
    ctx.fillStyle = PALETTE.pier;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.dock;
    ctx.fillRect(0, 60, FIELD.width, 6);
    ctx.strokeStyle = PALETTE.pierLine;
    ctx.lineWidth = 2;
    for (let x = 20; x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 60);
      ctx.stroke();
    }
    for (let x = 60; x < FIELD.width; x += 160) {
      ctx.fillStyle = PALETTE.dockDark;
      ctx.beginPath();
      ctx.arc(x, 58, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.dock;
      ctx.beginPath();
      ctx.arc(x, 56, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Decorative stacked crates on the quay, between the lives and the score.
    ctx.fillStyle = '#8a5a22';
    ctx.fillRect(240, 18, 34, 34);
    ctx.fillRect(278, 18, 34, 34);
    ctx.fillRect(259, -12, 34, 30);
    ctx.strokeStyle = '#5d3c14';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 18, 34, 34);
    ctx.strokeRect(278, 18, 34, 34);
    // The lighthouse at top-left of the quay: striped tower and a sweeping beam.
    const lx = 190;
    const ly = 8;
    ctx.fillStyle = '#f4f7fa';
    ctx.fillRect(lx - 12, ly, 24, 52);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(lx - 12, ly + 14, 24, 10);
    ctx.fillRect(lx - 12, ly + 36, 24, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(lx, ly + 2, 9, 0, Math.PI * 2);
    ctx.fill();
    beamAngle += 0.008;
    const beamLen = 520;
    const bx = lx + Math.cos(beamAngle) * beamLen;
    const by = ly + 20 + Math.abs(Math.sin(beamAngle)) * 260;
    const beam = ctx.createLinearGradient(lx, ly + 20, bx, by);
    beam.addColorStop(0, 'rgba(255,194,51,0.20)');
    beam.addColorStop(1, 'rgba(255,194,51,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly + 20);
    ctx.lineTo(bx - 26, by - 18);
    ctx.lineTo(bx + 26, by + 18);
    ctx.closePath();
    ctx.fill();
    // Buoys bobbing in the water.
    for (const [bx2, phase] of [[180, 0], [640, 2.1], [1060, 4.2]]) {
      const bob = Math.sin(time * 1.4 + phase) * 4;
      ctx.fillStyle = PALETTE.dock;
      ctx.beginPath();
      ctx.arc(bx2, 660 + bob, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(bx2 - 2, 648 + bob, 4, 8);
    }
  }

  function drawCrate(crate, time) {
    ctx.save();
    ctx.translate(crate.x + crate.size / 2, crate.y + crate.size / 2);
    ctx.rotate(crate.angle);
    const s = crate.size;
    const golden = crate.kind === KIND_GOLDEN;
    ctx.fillStyle = golden ? '#7a5200' : '#8a5a22';
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeStyle = golden ? PALETTE.gold : '#5d3c14';
    ctx.lineWidth = 3;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s / 2);
    ctx.lineTo(s / 2, s / 2);
    ctx.moveTo(s / 2, -s / 2);
    ctx.lineTo(-s / 2, s / 2);
    ctx.stroke();
    // Glow stripe so a crate reads at a glance, even small.
    ctx.fillStyle = golden ? PALETTE.gold : PALETTE.cyan;
    ctx.fillRect(-s / 2, -5, s, 10);
    if (golden) {
      ctx.fillStyle = '#fff6d8';
      ctx.font = `900 ${Math.round(s * 0.42)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    }
    ctx.restore();
  }

  function drawMine(mine, time) {
    const blink = Math.sin(mine.blink * 6) > 0;
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.fillStyle = '#1a0b16';
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
    ctx.fill();
    // Spikes.
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * mine.radius * 0.8, Math.sin(a) * mine.radius * 0.8);
      ctx.lineTo(Math.cos(a) * (mine.radius + 9), Math.sin(a) * (mine.radius + 9));
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.magentaSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius - 3, 0, Math.PI * 2);
    ctx.stroke();
    // Blinking warning light.
    ctx.fillStyle = blink ? '#ff5b5b' : '#7a1020';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoss(boss, time) {
    if (!boss.active) return;
    const phase = boss.phase;
    // Tentacles first, so the body sits on top of them.
    const count = [3, 4, 6][phase - 1];
    for (let i = 0; i < count; i += 1) {
      const tent = boss.tentacles[i];
      ctx.strokeStyle = '#5c1030';
      ctx.lineWidth = phase === 3 ? 30 : 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y + 20);
      const midX = boss.x + Math.cos(tent.angle) * tent.length * 0.5;
      const midY = boss.y + Math.sin(tent.angle) * tent.length * 0.4 + 60;
      ctx.quadraticCurveTo(midX, midY, tent.tipX, tent.tipY);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.magentaSoft;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y + 20);
      ctx.quadraticCurveTo(midX, midY, tent.tipX, tent.tipY);
      ctx.stroke();
      // The tip: a glowing sucker ring, the part that hurts.
      ctx.fillStyle = PALETTE.magenta;
      ctx.beginPath();
      ctx.arc(tent.tipX, tent.tipY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(tent.tipX, tent.tipY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The body: a kraken head welded to a dock crane, eyes lit.
    ctx.save();
    ctx.translate(boss.x, boss.y);
    const r = boss.radius;
    const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    body.addColorStop(0, '#7a1f4d');
    body.addColorStop(1, '#2b0718');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 5;
    ctx.stroke();
    // Crane hook on top, angled off-centre so it never crosses the score: it reads as
    // harbour machinery, not a monster alone.
    ctx.strokeStyle = PALETTE.dock;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.7);
    ctx.lineTo(-r * 0.5 - 26, -r - 42);
    ctx.stroke();
    ctx.fillStyle = PALETTE.dock;
    ctx.beginPath();
    ctx.arc(-r * 0.5 - 30, -r - 52, 12, 0, Math.PI * 2);
    ctx.fill();
    // Eyes.
    const eyeY = -r * 0.18;
    const eyeDX = r * 0.42;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(side * eyeDX, eyeY, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.arc(side * eyeDX, eyeY, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mouth: a jagged grin.
    ctx.fillStyle = '#12040c';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.18, r * 0.28);
      ctx.lineTo(i * r * 0.18 + r * 0.08, r * 0.42);
      ctx.lineTo(i * r * 0.18 + r * 0.16, r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Phase label under the body, so the fight reads as a fight.
    ctx.textAlign = 'center';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = PALETTE.magentaSoft;
    ctx.fillText(`OLD MAW — PHASE ${phase}/3`, boss.x, boss.y + boss.radius + 34);
  }

  function drawBoat(boat, time) {
    ctx.save();
    ctx.translate(boat.x, boat.y);
    // Engine trail: fading cyan wake streaks behind the hull, so the boat reads as
    // moving even in a still frame (the staged shots never step the world).
    const trailLen = 46;
    const backX = -Math.sign(boat.vx || 1) * 1;
    for (let i = 0; i < 4; i += 1) {
      const t = i / 4;
      const tx = -34 - t * trailLen * 0.9 + (boat.vx > 0 ? -8 : 8) * t;
      const ty = 12 + Math.sin(time * 6 + i * 1.9) * 3;
      ctx.fillStyle = `rgba(25,227,255,${0.5 * (1 - t)})`;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 12 * (1 - t * 0.6), 3.5 * (1 - t * 0.5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glow halo: the boat is the brightest thing on the water, readable even as a
    // thumbnail — a soft cyan radial wash under the hull, wider than the boat.
    const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
    halo.addColorStop(0, 'rgba(25,227,255,0.42)');
    halo.addColorStop(0.55, 'rgba(25,227,255,0.16)');
    halo.addColorStop(1, 'rgba(25,227,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(boat.tilt);
    if (boat.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Hull: bright cyan-white, not the old flat orange — the skiff pops against the
    // dark water in every shot.
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.lineTo(30, -8);
    ctx.lineTo(22, 16);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.boat;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(26, 2);
    ctx.lineTo(21, 14);
    ctx.lineTo(-21, 14);
    ctx.closePath();
    ctx.fill();
    // Cabin and mast light, with a glow dot on the mast.
    ctx.fillStyle = PALETTE.boatWhite;
    ctx.fillRect(-12, -22, 24, 16);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(-8, -19, 16, 8);
    const mastGlow = ctx.createRadialGradient(0, -26, 1, 0, -26, 14);
    mastGlow.addColorStop(0, 'rgba(255,194,51,0.9)');
    mastGlow.addColorStop(1, 'rgba(255,194,51,0)');
    ctx.fillStyle = mastGlow;
    ctx.beginPath();
    ctx.arc(0, -26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, -26, 4, 0, Math.PI * 2);
    ctx.fill();
    // The name on the stern.
    ctx.fillStyle = '#fff';
    ctx.font = `700 10px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('GULL-7', 0, 12);
    ctx.restore();
  }

  // Magnet lines: every crate inside the catch radius gets a dashed cyan tether to
  // the boat, so "salvage" reads as the boat pulling cargo in. Drawn live in the real
  // game too, not just in the staged shots. A faint dashed ring marks the radius.
  function drawMagnetLines(state) {
    const boat = state.player;
    const RADIUS = 230;
    ctx.save();
    ctx.setLineDash([4, 10]);
    ctx.strokeStyle = 'rgba(126,240,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(boat.x, boat.y, RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2.5;
    for (const crate of state.crates) {
      if (!crate.active) continue;
      const cx = crate.x + crate.size / 2;
      const cy = crate.y + crate.size / 2;
      const dx = cx - boat.x;
      const dy = cy - boat.y;
      if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
      ctx.strokeStyle = crate.kind === KIND_GOLDEN ? 'rgba(255,194,51,0.95)' : 'rgba(25,227,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(boat.x, boat.y);
      ctx.stroke();
      // A bright pull-dot at the crate end of the line, so the tether reads at a glance.
      ctx.fillStyle = crate.kind === KIND_GOLDEN ? PALETTE.gold : '#bfefff';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const alpha = 1 - p.life / p.maxLife;
      if (p.kind === KIND_TEXT) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${p.size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      } else if (p.kind === KIND_WAKE) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === KIND_SPLASH ? 0.7 : 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(2,8,16,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `900 84px ${FONT}`;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText('KRAKEN HARBOR', FIELD.width / 2 + 4, 244);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText('KRAKEN HARBOR', FIELD.width / 2, 240);
    ctx.font = `900 34px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('SALVAGE RUSH', FIELD.width / 2, 292);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Catch the falling cargo. Dodge the mines. Graze one for a near-miss bonus.', FIELD.width / 2, 352);
    ctx.fillText('Chain crates to raise your combo to x8. Survive 12 waves — OLD MAW waits at the end.', FIELD.width / 2, 384);
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('ARROWS / WASD or hold the mouse to steer  •  SPACE to start  •  P to pause  •  M to mute', FIELD.width / 2, 440);
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) {
      ctx.font = `900 30px ${FONT}`;
      ctx.fillStyle = '#fff';
      ctx.fillText('PRESS SPACE OR CLICK TO PLAY', FIELD.width / 2, 510);
    }
    if (best > 0) {
      ctx.font = `700 20px ${FONT_BODY}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`BEST  ${formatScore(best)}`, FIELD.width / 2, 556);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(2,8,16,0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `900 64px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, 360);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Space to keep salvaging', FIELD.width / 2, 404);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(2,8,16,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    const won = state.survived;
    ctx.font = `900 72px ${FONT}`;
    ctx.fillStyle = won ? PALETTE.gold : PALETTE.magenta;
    ctx.fillText(won ? 'HARBOR SAVED!' : 'GAME OVER', FIELD.width / 2, 220);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(won ? 'The 99 seconds are up — the cargo is safe.' : 'GULL-7 went down with the cargo.', FIELD.width / 2, 258);
    // Final score, the biggest number on this screen.
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 330);
    ctx.font = `900 96px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.fillText(formatScore(state.score), FIELD.width / 2, 424);
    ctx.font = `900 28px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`BEST COMBO x${state.bestMultiplier}   •   CHAIN ${state.bestChain}   •   WAVE ${Math.min(state.wave, WAVES)}/${WAVES}`, FIELD.width / 2, 478);
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Crates caught ${state.caught}   •   Near misses ${state.nearMisses}`, FIELD.width / 2, 516);
    if (state.score >= best && state.score > 0) {
      ctx.font = `900 26px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('★ NEW BEST ★', FIELD.width / 2, 556);
    } else if (best > 0) {
      ctx.font = `700 20px ${FONT_BODY}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`BEST  ${formatScore(best)}`, FIELD.width / 2, 556);
    }
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) {
      ctx.font = `900 26px ${FONT}`;
      ctx.fillStyle = '#fff';
      ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 620);
    }
  }

  function draw(state, screen, best, time) {
    ctx.save();
    if (state.shake > 0) {
      const s = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawWater(time);
    drawDocks(time);
    for (const crate of state.crates) if (crate.active) drawCrate(crate, time);
    for (const mine of state.mines) if (mine.active) drawMine(mine, time);
    drawBoss(state.boss, time);
    drawMagnetLines(state);
    drawBoat(state.player, time);
    drawParticles(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,46,136,${state.flash * 0.5})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.restore();
    // HUD LAST, always above every entity: the world (water, docks, crates, mines,
    // boss, boat, particles, flash) is fully painted before this point, so no
    // tentacle, crate or particle can ever cover the score, lives, wave, timer,
    // combo or banner — the HUD's own dark backplates are painted with it.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    // Multiplier badge in play, bottom-left: the risk meter at a glance.
    if (screen === SCREEN_PLAY) {
      const mult = multiplierFor(state.chain);
      ctx.textAlign = 'left';
      ctx.font = `900 32px ${FONT}`;
      ctx.fillStyle = mult >= 5 ? PALETTE.gold : PALETTE.cyanSoft;
      ctx.fillText(`CHAIN ${state.chain}`, 24, FIELD.height - 24);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 16px ${FONT_BODY}`;
      ctx.fillText(`x${mult} multiplier`, 216, FIELD.height - 24);
    }
  }

  return { draw, resize };
}
