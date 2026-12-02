// OLD MAW, the kraken-crane boss of wave 12. It has no health bar — there is no weapon in
// this harbour — it is a hazard with three phases on a timer. Phase 1: three tentacles sweep
// the water. Phase 2: four tentacles, and it spits rings of mines. Phase 3: it rears up to
// fill most of the screen, six tentacles, mines and crates in bursts. Touching a tentacle
// tip costs a life, like a mine.

import { BOSS, FIELD } from './config.js';

export function createBoss(random) {
  const boss = {
    active: false,
    phase: 1,
    t: 0,
    x: FIELD.width / 2,
    y: -160,
    radius: BOSS.bodyRadius[0],
    tentacles: [],
    mineTimer: 0,
    crateTimer: 0,
    roarPlayed: false,
  };
  for (let i = 0; i < 6; i += 1) {
    boss.tentacles.push({ angle: 0, length: 0, sweep: 0, speed: 0, tipX: 0, tipY: 0 });
  }

  function start() {
    boss.active = true;
    boss.phase = 1;
    boss.t = 0;
    boss.x = FIELD.width / 2;
    boss.y = 150;
    boss.radius = BOSS.bodyRadius[0];
    boss.mineTimer = BOSS.mineRingEvery;
    boss.crateTimer = BOSS.crateBurstEvery;
    boss.roarPlayed = false;
    for (let i = 0; i < boss.tentacles.length; i += 1) {
      const tent = boss.tentacles[i];
      tent.angle = (i / boss.tentacles.length) * Math.PI * 2;
      tent.length = 150;
      tent.sweep = random() * Math.PI * 2;
      tent.speed = 0.9 + random() * 0.5;
    }
  }

  function stop() {
    boss.active = false;
  }

  /**
   * One fixed step. Returns 'roar' once when the boss surfaces, 'mineRing' and 'crateBurst'
   * when the world should spawn them, so the world owns the pools.
   */
  function step(dt) {
    const events = [];
    if (!boss.active) return events;
    boss.t += dt;
    const phase = boss.t >= BOSS.phaseAt[2] ? 3 : boss.t >= BOSS.phaseAt[1] ? 2 : 1;
    if (phase !== boss.phase) {
      boss.phase = phase;
      boss.radius = BOSS.bodyRadius[phase - 1];
      if (phase === 3) boss.y = 210;
    }
    if (!boss.roarPlayed) {
      boss.roarPlayed = true;
      events.push('roar');
    }
    // The body bobs and drifts toward the middle of the harbour.
    boss.y += (phase === 3 ? 255 : 150 - boss.y) * dt * 0.6;
    boss.x += Math.sin(boss.t * 0.7) * 22 * dt;
    const count = BOSS.tentacles[phase - 1];
    for (let i = 0; i < count; i += 1) {
      const tent = boss.tentacles[i];
      tent.sweep += tent.speed * dt * (phase === 3 ? 1.5 : 1);
      const spread = (Math.PI * 2) / count;
      tent.angle = spread * i + Math.sin(tent.sweep) * 0.55;
      tent.length += ((phase === 3 ? 330 : 190) - tent.length) * dt * 1.2;
      tent.tipX = boss.x + Math.cos(tent.angle) * tent.length;
      tent.tipY = boss.y + Math.sin(tent.angle) * tent.length * 0.8 + 40;
    }
    boss.mineTimer -= dt;
    if (boss.mineTimer <= 0) {
      boss.mineTimer = BOSS.mineRingEvery;
      events.push('mineRing');
    }
    boss.crateTimer -= dt;
    if (boss.crateTimer <= 0) {
      boss.crateTimer = BOSS.crateBurstEvery;
      events.push('crateBurst');
    }
    return events;
  }

  /** The live tentacle tips, for collision checks. */
  function hazardTips() {
    if (!boss.active) return [];
    const count = BOSS.tentacles[boss.phase - 1];
    const tips = [];
    for (let i = 0; i < count; i += 1) {
      tips.push({ x: boss.tentacles[i].tipX, y: boss.tentacles[i].tipY, r: 22 });
    }
    return tips;
  }

  return { boss, start, stop, step, hazardTips };
}
