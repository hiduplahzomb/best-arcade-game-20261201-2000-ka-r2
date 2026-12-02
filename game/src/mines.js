// Mines: the thing to dodge. Spiked magenta spheres that fall with a sideways wobble and a
// blinking warning light. A mine that slides past the hull without touching pays a near-miss
// bonus and feeds the combo; a mine that touches the hull costs a life.

import { FIELD, MINE, POOL_MINES } from './config.js';

export function createMines(random) {
  const mines = [];
  for (let index = 0; index < POOL_MINES; index += 1) {
    mines.push({
      active: false, x: 0, y: 0, radius: MINE.radius,
      vy: 0, wobblePhase: 0, wobbleSpeed: 0, nearMissed: false, blink: 0,
    });
  }

  function free() {
    for (let index = 0; index < mines.length; index += 1) {
      if (!mines[index].active) return mines[index];
    }
    return null;
  }

  function spawn(wave, x, y) {
    const mine = free();
    if (mine === null) return null;
    mine.active = true;
    mine.x = x ?? FIELD.left + random() * (FIELD.right - FIELD.left);
    mine.y = y ?? -MINE.radius * 2;
    mine.vy = MINE.fallSpeed + MINE.fallSpeedPerWave * (wave - 1) + random() * MINE.fallJitter;
    mine.wobblePhase = random() * Math.PI * 2;
    mine.wobbleSpeed = 1.6 + random() * 1.4;
    mine.nearMissed = false;
    mine.blink = random();
    return mine;
  }

  /** Move every mine; returns the ones that fell out of the harbour this step. */
  function step(dt) {
    const gone = [];
    for (let index = 0; index < mines.length; index += 1) {
      const mine = mines[index];
      if (!mine.active) continue;
      mine.wobblePhase += mine.wobbleSpeed * dt;
      mine.x += Math.sin(mine.wobblePhase) * MINE.wobble * dt;
      mine.y += mine.vy * dt;
      mine.blink += dt;
      if (mine.y > FIELD.bottom + 30) {
        mine.active = false;
        gone.push(mine);
      }
    }
    return gone;
  }

  function deactivateAll() {
    for (const mine of mines) mine.active = false;
  }

  return { mines, spawn, step, deactivateAll };
}
