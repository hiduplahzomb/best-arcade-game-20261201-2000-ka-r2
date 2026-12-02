// Wave patterns: how each wave throws crates and mines at the harbour. Three patterns
// rotate and tighten as the waves climb: SPIRAL drops things along a sweeping arc, RAIN
// drops a dense shower across the whole width, CROSSFIRE launches mines from both sides
// on diagonal courses. Wave 12 hands over to the OLD MAW boss.

import { FIELD, PATTERNS, SPAWN } from './config.js';

export function patternName(wave) {
  return PATTERNS[(wave - 1) % PATTERNS.length];
}

export function createWaves(random) {
  let timer = 0;
  let spiralAngle = 0;
  let rainSide = 1;

  function reset() {
    timer = 0.4;
    spiralAngle = 0;
    rainSide = 1;
  }

  function interval(wave) {
    return Math.max(SPAWN.minInterval, SPAWN.baseInterval + SPAWN.intervalPerWave * (wave - 1));
  }

  function mineShare(wave) {
    return Math.min(0.55, SPAWN.mineShare + SPAWN.mineSharePerWave * (wave - 1));
  }

  /**
   * One fixed step of spawning for `wave`. Returns 'crate' or 'mine' when something was
   * spawned, so the world can count it; the actual spawn calls live in the world.
   */
  function step(dt, wave, spawnCrate, spawnMine) {
    timer -= dt;
    if (timer > 0) return null;
    timer += interval(wave);
    const pattern = patternName(wave);
    const roll = random();
    if (pattern === 'SPIRAL') {
      spiralAngle += 0.85;
      const cx = FIELD.width / 2 + Math.sin(spiralAngle) * (FIELD.width / 2 - 120);
      if (roll < mineShare(wave)) spawnMine(wave, cx);
      else spawnCrate(wave, cx - 17);
      return roll < mineShare(wave) ? 'mine' : 'crate';
    }
    if (pattern === 'RAIN') {
      // A burst of three across the width, so the player must pick a lane.
      const base = FIELD.left + 60 + random() * (FIELD.right - FIELD.left - 120);
      for (let i = 0; i < 3; i += 1) {
        const x = base + (i - 1) * 150;
        if (x < FIELD.left + 20 || x > FIELD.right - 20) continue;
        if (random() < mineShare(wave)) spawnMine(wave, x);
        else spawnCrate(wave, x - 17);
      }
      return 'crate';
    }
    // CROSSFIRE: mines drift in from alternating sides, crates down the middle.
    rainSide = -rainSide;
    if (roll < 0.5) {
      spawnMine(wave, rainSide > 0 ? FIELD.left + 30 : FIELD.right - 30);
      return 'mine';
    }
    spawnCrate(wave);
    return 'crate';
  }

  reset();
  return { reset, step, patternName };
}
