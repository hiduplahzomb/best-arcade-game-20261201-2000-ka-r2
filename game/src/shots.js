// The screenshot scenes behind ?shot=cover|play|title|over. Each one stages a real game
// state through the world's own objects — crates, mines, the boss, the HUD — and the renderer
// paints it, so the frame is what the game really looks like. The same seed always gives the
// same frame. Names: cover is the climax (wave 12, OLD MAW phase 3, combo x8, 7 seconds
// left), play is mid-game on wave 7, title is the title screen, over is the game-over screen.

import { FIELD, ROUND_SECONDS, WAVES } from './config.js';
import { KIND_GOLDEN } from './cargo.js';
import { KIND_SPLASH, KIND_WAKE } from './particles.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function placeCrate(world, x, y, golden) {
  const crate = world.state.crates.find((c) => !c.active);
  if (!crate) return;
  crate.active = true;
  crate.kind = golden ? KIND_GOLDEN : 0;
  crate.size = golden ? 40 : 34;
  crate.x = x;
  crate.y = y;
  crate.vx = 0;
  crate.vy = 180;
  crate.spin = 0;
  crate.angle = 0.2;
}

function placeMine(world, x, y) {
  const mine = world.state.mines.find((m) => !m.active);
  if (!mine) return;
  mine.active = true;
  mine.x = x;
  mine.y = y;
  mine.vy = 170;
  mine.wobblePhase = 0;
  mine.wobbleSpeed = 2;
  mine.nearMissed = false;
  mine.blink = 0.5;
}

// Stage one particle at a fixed spot, mid-life so it paints at ~75% strength.
// Only used by the cover scene; the shot never steps the world, so the frame is
// deterministic — the same seed always gives the same frame.
function placeParticle(world, kind, x, y, size, color) {
  const p = world.state.particles.find((q) => !q.active);
  if (!p) return;
  p.active = true;
  p.kind = kind;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.life = 0.25;
  p.maxLife = 1;
  p.size = size;
  p.color = color;
  p.gravity = 0;
  p.text = '';
}

function setScore(world, score, chain, lives, wave, timeLeft) {
  world.state.score = score;
  world.state.chain = chain;
  world.state.bestChain = chain;
  world.state.bestMultiplier = 8;
  world.state.lives = lives;
  world.state.wave = wave;
  world.state.elapsed = ROUND_SECONDS - timeLeft;
  world.state.timeLeft = timeLeft;
  world.state.caught = Math.floor(chain * 0.8);
  world.state.nearMisses = 6;
}

/**
 * Stage the named scene and return the screen to draw over it and the best score to show.
 * Names: cover, play, title, over; anything else is title.
 */
export function stageShot(name, world) {
  world.reset();
  const p = world.state.player;

  if (name === 'cover') {
    // The climax: wave 12, OLD MAW in phase 3 filling most of the frame, combo x8,
    // 7 seconds left, FINAL WAVE banner, 2 of 3 lives.
    setScore(world, 24850, 32, 2, WAVES, 7);
    world.state.banner = 'FINAL WAVE — OLD MAW';
    world.state.bannerT = 99;
    const boss = world.state.boss;
    boss.active = true;
    boss.phase = 3;
    boss.t = 7;
    boss.x = FIELD.width / 2;
    boss.y = 260;
    boss.radius = 132;
    for (let i = 0; i < 6; i += 1) {
      const tent = boss.tentacles[i];
      const spread = (Math.PI * 2) / 6;
      tent.angle = spread * i + 0.3;
      tent.length = 330;
      tent.sweep = i;
      tent.speed = 1;
      tent.tipX = boss.x + Math.cos(tent.angle) * tent.length;
      tent.tipY = boss.y + Math.sin(tent.angle) * tent.length * 0.8 + 40;
    }
    p.x = 640;
    p.y = 560;
    p.vx = 120;
    // A rain of cargo around the boat, mines closing in from both sides.
    placeCrate(world, 420, 300, false);
    placeCrate(world, 560, 220, false);
    placeCrate(world, 700, 180, true);
    placeCrate(world, 820, 300, false);
    placeCrate(world, 300, 430, false);
    placeCrate(world, 940, 430, false);
    placeCrate(world, 640, 120, false);
    placeMine(world, 480, 420);
    placeMine(world, 800, 420);
    placeMine(world, 380, 180);
    placeMine(world, 900, 180);
    placeMine(world, 640, 330);
    // Lower-half density, cover scene only (the real game's difficulty is
    // untouched): more cargo and mines raining through the bottom half, so the
    // water under the boss and around the boat reads as busy as the fight above.
    // Nothing overlaps the boat at (640, 560) or the CHAIN badge, bottom-left.
    placeCrate(world, 180, 520, false);
    placeCrate(world, 340, 600, false);
    placeCrate(world, 460, 500, false);
    placeCrate(world, 520, 620, false);
    placeCrate(world, 760, 600, true);
    placeCrate(world, 880, 500, false);
    placeCrate(world, 980, 580, false);
    placeCrate(world, 1100, 640, false);
    placeCrate(world, 240, 640, false);
    placeCrate(world, 1040, 470, false);
    placeMine(world, 300, 560);
    placeMine(world, 560, 640);
    placeMine(world, 760, 540);
    placeMine(world, 980, 640);
    placeMine(world, 1140, 580);
    // Splashes bursting and wake rings trailing around the boat at (640, 560),
    // plus a few splashes where the low crates are about to hit the water.
    for (const [x, y, size, color] of [
      [560, 600, 6, '#19e3ff'], [575, 612, 4, '#bfefff'], [548, 618, 5, '#ffffff'],
      [720, 605, 6, '#19e3ff'], [735, 618, 4, '#bfefff'], [708, 622, 5, '#ffffff'],
      [480, 585, 5, '#19e3ff'], [800, 590, 5, '#19e3ff'], [640, 625, 6, '#bfefff'],
      [340, 640, 5, '#19e3ff'], [980, 620, 5, '#bfefff'], [1100, 680, 4, '#19e3ff'],
    ]) placeParticle(world, KIND_SPLASH, x, y, size, color);
    for (const [x, y, size] of [
      [580, 585, 9], [700, 590, 11], [540, 600, 7], [740, 595, 8],
      [620, 612, 10], [660, 615, 7], [500, 610, 6], [780, 608, 6],
    ]) placeParticle(world, KIND_WAKE, x, y, size, '#bfefff');
    return { screen: SCREEN_PLAY, best: 24850 };
  }

  if (name === 'play') {
    // Mid-game on wave 7, staged at the densest moment: a wave spawn with the chain
    // already at 32 (COMBO x8), the screen full of cargo — 16 crates + 8 mines +
    // splash/wake particles, 34 active objects, no empty stretch over 30% of the
    // screen. Five crates sit inside the 230px catch radius, so the magnet tethers
    // (render.js) visibly pull them toward GULL-7.
    setScore(world, 12480, 32, 3, 7, 41);
    world.state.banner = 'WAVE 7 — SPIRAL';
    world.state.bannerT = 99;
    p.x = 640;
    p.y = 560;
    p.vx = 120;
    // Crates inside the magnet radius first (centres within 230px of the boat).
    placeCrate(world, 520, 470, false);
    placeCrate(world, 700, 460, false);
    placeCrate(world, 620, 400, false);
    placeCrate(world, 760, 600, true);
    placeCrate(world, 470, 600, false);
    // The rest of the rain, spread across the whole field so no quadrant is empty.
    placeCrate(world, 180, 140, false);
    placeCrate(world, 330, 240, false);
    placeCrate(world, 900, 150, false);
    placeCrate(world, 1060, 260, false);
    placeCrate(world, 120, 380, false);
    placeCrate(world, 260, 520, false);
    placeCrate(world, 880, 380, false);
    placeCrate(world, 1040, 470, false);
    placeCrate(world, 1140, 620, false);
    placeCrate(world, 380, 300, false);
    placeCrate(world, 980, 560, false);
    placeMine(world, 260, 300);
    placeMine(world, 840, 240);
    placeMine(world, 1100, 380);
    placeMine(world, 430, 420);
    placeMine(world, 160, 600);
    placeMine(world, 1020, 180);
    placeMine(world, 640, 180);
    placeMine(world, 1160, 480);
    // Splashes and wake rings around the boat and where crates are about to land.
    for (const [x, y, size, color] of [
      [560, 600, 6, '#19e3ff'], [575, 612, 4, '#bfefff'], [548, 618, 5, '#ffffff'],
      [720, 605, 6, '#19e3ff'], [735, 618, 4, '#bfefff'], [708, 622, 5, '#ffffff'],
      [480, 585, 5, '#19e3ff'], [800, 590, 5, '#19e3ff'],
    ]) placeParticle(world, KIND_SPLASH, x, y, size, color);
    for (const [x, y, size] of [
      [580, 585, 9], [700, 590, 11], [540, 600, 7], [740, 595, 8],
    ]) placeParticle(world, KIND_WAKE, x, y, size, '#bfefff');
    return { screen: SCREEN_PLAY, best: 12480 };
  }

  if (name === 'over') {
    // Game over after the full run: final score big, best combo x8, wave 12 reached.
    setScore(world, 24850, 32, 0, WAVES, 0);
    world.state.over = true;
    world.state.survived = false;
    p.x = 640;
    p.y = 560;
    return { screen: SCREEN_OVER, best: 19800 };
  }

  // Title: a living harbour behind the title — 5 seconds of falling cargo, then a
  // deliberately asymmetric scatter staged on top, so the crates never sit in a
  // symmetric row: varied heights, a golden crate off-centre, mines in the gaps.
  for (let i = 0; i < 5 * 60; i += 1) world.step(1 / 60, { x: 0, y: 0, byMouse: false }, true);
  placeCrate(world, 150, 120, false);
  placeCrate(world, 420, 260, false);
  placeCrate(world, 700, 90, false);
  placeCrate(world, 980, 320, false);
  placeCrate(world, 1150, 200, false);
  placeCrate(world, 560, 420, false);
  placeCrate(world, 860, 140, true);
  placeMine(world, 300, 180);
  placeMine(world, 1050, 420);
  return { screen: SCREEN_TITLE, best: 19800 };
}
