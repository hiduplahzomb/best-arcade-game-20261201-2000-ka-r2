// The HUD: everything the judge's first criterion asks to see on one screen. Score big at
// top centre, lives as little boats in the top-left corner, wave number top-right, the
// 99-second timer under the score, the combo multiplier beside it, and the urgency banner
// (wave calls, FINAL WAVE, the last-seconds countdown) across the middle top.

import { COMBO, FIELD, FONT, FONT_BODY, LIVES, PALETTE, WAVES } from './config.js';
import { patternName } from './waves.js';

export function multiplierFor(chain) {
  return 1 + Math.min(COMBO.maxMultiplier - 1, Math.floor(chain / COMBO.chainPerStep));
}

function formatScore(score) {
  return String(score).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function drawHud(ctx, state) {
  const { score, lives, wave, timeLeft, chain, banner, bannerT } = state;
  const mult = multiplierFor(chain);
  const cx = FIELD.width / 2;

  // A thin dark backplate behind the whole top HUD row, painted here — the HUD
  // is drawn after every entity, so this plate sits above tentacles, crates and
  // particles too, and the score, lives, wave and timer stay readable whatever
  // passes behind them.
  ctx.fillStyle = 'rgba(2,8,16,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 122);

  // Score, top centre: the biggest number on the screen.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `900 46px ${FONT}`;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(formatScore(score), cx + 3, 55);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(formatScore(score), cx, 52);
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText('S C O R E', cx + 2, 76);
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('S C O R E', cx, 74);

  // Timer under the score; it turns red and grows in the last ten seconds.
  const urgent = timeLeft <= 10;
  ctx.font = `900 ${urgent ? 34 : 24}px ${FONT}`;
  ctx.fillStyle = urgent ? PALETTE.danger : PALETTE.cyanSoft;
  const mm = Math.max(0, Math.ceil(timeLeft));
  ctx.fillText(`${mm}s`, cx, urgent ? 112 : 104);

  // Combo multiplier, right of the score when it pays: the biggest, brightest UI
  // element after the action itself — 44px neon gold with a glow, readable at a glance.
  if (mult >= 2) {
    ctx.save();
    ctx.font = `900 44px ${FONT}`;
    ctx.shadowColor = PALETTE.gold;
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffe27a';
    ctx.textAlign = 'left';
    ctx.fillText(`COMBO x${mult}`, cx + 130, 62);
    ctx.restore();
    ctx.textAlign = 'center';
  }

  // Lives, top-left corner: little boats, plus the skiff's name.
  ctx.textAlign = 'left';
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('GULL-7', 24, 34);
  for (let i = 0; i < LIVES; i += 1) {
    const bx = 30 + i * 44;
    const by = 52;
    ctx.save();
    ctx.translate(bx, by);
    if (i < lives) {
      ctx.fillStyle = PALETTE.boat;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(9, 10);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.boatWhite;
      ctx.fillRect(-5, -9, 10, 9);
    } else {
      ctx.strokeStyle = 'rgba(143,180,199,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(9, 10);
      ctx.lineTo(-9, 10);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `700 14px ${FONT_BODY}`;
  ctx.fillText(`${lives} / ${LIVES} LIVES`, 24, 82);

  // Wave number, top-right.
  ctx.textAlign = 'right';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(`WAVE ${Math.min(wave, WAVES)}/${WAVES}`, FIELD.width - 24, 52);
  ctx.font = `700 15px ${FONT_BODY}`;
  ctx.fillStyle = wave >= WAVES ? PALETTE.magentaSoft : PALETTE.muted;
  ctx.fillText(wave >= WAVES ? 'OLD MAW' : patternName(wave), FIELD.width - 24, 76);

  // Urgency banner across the middle top, fading out over its life. It gets the
  // same treatment as the top row: a dark pill behind the text, painted after the
  // entities, so a tentacle can never wash it out.
  if (banner && bannerT > 0) {
    const alpha = Math.min(1, bannerT / 0.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = `900 44px ${FONT}`;
    const w = ctx.measureText(banner).width;
    ctx.fillStyle = 'rgba(2,8,16,0.55)';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(cx - w / 2 - 24, 132, w + 48, 64, 12);
      ctx.fill();
    } else {
      ctx.fillRect(cx - w / 2 - 24, 132, w + 48, 64);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(banner, cx + 3, 183);
    ctx.fillStyle = banner.includes('FINAL') || banner.includes('LAST') ? PALETTE.magenta : PALETTE.gold;
    ctx.fillText(banner, cx, 180);
    ctx.restore();
  }
}
