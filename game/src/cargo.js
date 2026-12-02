// Cargo crates: the thing to catch. They fall from the top of the harbour with a slight
// drift and a slow spin. A golden crate is rare and worth five times a plain one. A crate
// that reaches the water uncaught is lost, and the chain resets.

import { CRATE, FIELD, POOL_CRATES } from './config.js';

export const KIND_CRATE = 0;
export const KIND_GOLDEN = 1;

export function createCargo(random) {
  const crates = [];
  for (let index = 0; index < POOL_CRATES; index += 1) {
    crates.push({
      active: false, kind: KIND_CRATE, x: 0, y: 0, size: CRATE.size,
      vx: 0, vy: 0, spin: 0, angle: 0,
    });
  }

  function free() {
    for (let index = 0; index < crates.length; index += 1) {
      if (!crates[index].active) return crates[index];
    }
    return null;
  }

  function spawn(wave, x) {
    const crate = free();
    if (crate === null) return;
    const golden = random() < CRATE.goldenChance;
    crate.active = true;
    crate.kind = golden ? KIND_GOLDEN : KIND_CRATE;
    crate.size = golden ? CRATE.goldenSize : CRATE.size;
    crate.x = x ?? FIELD.left + random() * (FIELD.right - FIELD.left - crate.size);
    crate.y = -crate.size;
    crate.vx = (random() - 0.5) * CRATE.drift * 2;
    crate.vy = CRATE.fallSpeed + CRATE.fallSpeedPerWave * (wave - 1) + random() * CRATE.fallJitter;
    crate.spin = (random() - 0.5) * 1.6;
    crate.angle = (random() - 0.5) * 0.5;
  }

  /** Move every crate; returns the ones that reached the water this step. */
  function step(dt) {
    const lost = [];
    for (let index = 0; index < crates.length; index += 1) {
      const crate = crates[index];
      if (!crate.active) continue;
      crate.x += crate.vx * dt;
      crate.y += crate.vy * dt;
      crate.angle += crate.spin * dt;
      if (crate.x < FIELD.left) { crate.x = FIELD.left; crate.vx = Math.abs(crate.vx); }
      if (crate.x + crate.size > FIELD.right) { crate.x = FIELD.right - crate.size; crate.vx = -Math.abs(crate.vx); }
      if (crate.y > FIELD.bottom + 10) {
        crate.active = false;
        lost.push(crate);
      }
    }
    return lost;
  }

  function deactivateAll() {
    for (const crate of crates) crate.active = false;
  }

  return { crates, spawn, step, deactivateAll };
}
