// The game's rules and state, with no drawing and no browser in it: the skiff, the falling
// crates and mines, the waves, the OLD MAW boss, the 99-second timer, the chain and the
// multiplier, lives and game over. step() advances one fixed step and returns what happened
// as bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import {
  COMBO, CRATE, FIELD, LIVES, MINE, PLAYER, ROUND_SECONDS, STEP, WAVE_SECONDS, WAVES,
} from './config.js';
import { createPlayer } from './player.js';
import { createCargo, KIND_GOLDEN } from './cargo.js';
import { createMines } from './mines.js';
import { createWaves, patternName } from './waves.js';
import { createBoss } from './boss.js';
import { createParticles, KIND_SPLASH } from './particles.js';
import { multiplierFor } from './hud.js';

export const EVENT_CRATE = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_NEAR_MISS = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WAVE = 32;
export const EVENT_BOSS = 64;
export const EVENT_TICK = 128;
export const EVENT_LOST_CRATE = 256;

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function createWorld(random) {
  const player = createPlayer();
  const cargo = createCargo(random);
  const mines = createMines(random);
  const waves = createWaves(random);
  const boss = createBoss(random);
  const particles = createParticles();
  const state = {
    player: player.boat,
    crates: cargo.crates,
    mines: mines.mines,
    boss: boss.boss,
    particles: particles.parts,
    score: 0,
    lives: LIVES,
    wave: 1,
    elapsed: 0,
    timeLeft: ROUND_SECONDS,
    chain: 0,
    bestChain: 0,
    bestMultiplier: 1,
    caught: 0,
    nearMisses: 0,
    banner: '',
    bannerT: 0,
    shake: 0,
    flash: 0,
    lastTickSecond: -1,
    over: false,
    survived: false,
  };

  function showBanner(text, seconds) {
    state.banner = text;
    state.bannerT = seconds;
  }

  function reset() {
    player.reset();
    cargo.deactivateAll();
    mines.deactivateAll();
    boss.stop();
    particles.deactivateAll();
    waves.reset();
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.elapsed = 0;
    state.timeLeft = ROUND_SECONDS;
    state.chain = 0;
    state.bestChain = 0;
    state.bestMultiplier = 1;
    state.caught = 0;
    state.nearMisses = 0;
    state.banner = '';
    state.bannerT = 0;
    state.shake = 0;
    state.flash = 0;
    state.lastTickSecond = -1;
    state.over = false;
    state.survived = false;
  }

  function addScore(base, x, y, label) {
    const mult = multiplierFor(state.chain);
    const points = base * mult;
    state.score += points;
    particles.popup(x, y, `${label} +${points}`, '#ffc233');
    return points;
  }

  function hitPlayer() {
    state.lives -= 1;
    state.chain = 0;
    state.shake = 0.5;
    state.flash = 0.45;
    player.boat.invulnerable = PLAYER.invulnerable;
    particles.burst(player.boat.x, player.boat.y, '#ff2e88', 26, 260);
    particles.burst(player.boat.x, player.boat.y, '#ff7a1a', 18, 200);
    if (state.lives <= 0) {
      state.over = true;
      state.survived = false;
      return EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * One fixed step. `steer` is the input vector; with `harmless` set (the title screen's
   * backdrop) things fall but nothing touches the player and nothing scores.
   */
  function step(dt, steer, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, ROUND_SECONDS - state.elapsed);
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);

    // The last ten seconds tick, one a second, so the ending lands.
    const whole = Math.ceil(state.timeLeft);
    if (state.timeLeft <= 10 && whole !== state.lastTickSecond && whole > 0) {
      state.lastTickSecond = whole;
      events |= EVENT_TICK;
      if (whole === 10) showBanner('LAST 10 SECONDS', 1.6);
    }

    // Waves climb every WAVE_SECONDS; wave 12 starts the boss.
    const wave = Math.min(WAVES, 1 + Math.floor(state.elapsed / WAVE_SECONDS));
    if (wave !== state.wave) {
      state.wave = wave;
      if (wave >= WAVES) {
        boss.start();
        showBanner('FINAL WAVE — OLD MAW', 2.4);
        events |= EVENT_BOSS;
      } else {
        showBanner(`WAVE ${wave} — ${patternName(wave)}`, 1.8);
        events |= EVENT_WAVE;
      }
    }

    if (player.step(dt, steer)) {
      particles.wake(player.boat.x, player.boat.y + player.boat.height / 2);
    }

    if (!harmless) {
      waves.step(dt, state.wave, (w, x) => cargo.spawn(w, x), (w, x, y) => mines.spawn(w, x, y));
    } else {
      // The title backdrop still rains a few crates and mines, for life behind the title.
      waves.step(dt, 1, (w, x) => cargo.spawn(w, x), (w, x, y) => mines.spawn(w, x, y));
    }

    // The boss, on wave 12 only.
    if (boss.boss.active) {
      const bossEvents = boss.step(dt);
      for (const ev of bossEvents) {
        if (ev === 'roar') events |= EVENT_BOSS;
        else if (ev === 'mineRing') {
          for (let i = 0; i < 5; i += 1) {
            const angle = (i / 5) * Math.PI * 2 + state.elapsed;
            mines.spawn(state.wave, boss.boss.x + Math.cos(angle) * 150, boss.boss.y + 60);
          }
        } else if (ev === 'crateBurst') {
          for (let i = 0; i < 3; i += 1) cargo.spawn(state.wave);
        }
      }
      // Tentacle tips are hazards, like mines.
      if (!harmless && player.boat.invulnerable === 0) {
        for (const tip of boss.hazardTips()) {
          const dx = tip.x - player.boat.x;
          const dy = tip.y - player.boat.y;
          if (dx * dx + dy * dy < (tip.r + 18) * (tip.r + 18)) {
            events |= hitPlayer();
            break;
          }
        }
      }
    }

    // Crates: fall, get caught, or reach the water and break the chain.
    const lost = cargo.step(dt);
    for (const crate of lost) {
      if (!harmless) {
        state.chain = 0;
        events |= EVENT_LOST_CRATE;
      }
      particles.burst(crate.x + crate.size / 2, FIELD.bottom, '#19e3ff', 8, 120, KIND_SPLASH);
    }
    if (!harmless) {
      const px = player.boat.x - player.boat.width / 2;
      const py = player.boat.y - player.boat.height / 2;
      for (let i = 0; i < state.crates.length; i += 1) {
        const crate = state.crates[i];
        if (!crate.active) continue;
        if (!overlaps(crate.x, crate.y, crate.size, crate.size, px, py, player.boat.width, player.boat.height)) continue;
        crate.active = false;
        state.chain += 1;
        state.bestChain = Math.max(state.bestChain, state.chain);
        state.bestMultiplier = Math.max(state.bestMultiplier, multiplierFor(state.chain));
        state.caught += 1;
        const cx = crate.x + crate.size / 2;
        const cy = crate.y + crate.size / 2;
        particles.burst(cx, cy, crate.kind === KIND_GOLDEN ? '#ffc233' : '#19e3ff', 12, 180);
        if (crate.kind === KIND_GOLDEN) {
          addScore(CRATE.goldenPoints, cx, cy, 'GOLD');
          events |= EVENT_GOLDEN;
        } else {
          addScore(CRATE.points, cx, cy, 'CRATE');
          events |= EVENT_CRATE;
        }
      }
    }

    // Mines: fall, pay near-misses, or hit the hull.
    mines.step(dt);
    if (!harmless) {
      const px = player.boat.x;
      const py = player.boat.y;
      for (let i = 0; i < state.mines.length; i += 1) {
        const mine = state.mines[i];
        if (!mine.active) continue;
        const dx = mine.x - px;
        const dy = mine.y - py;
        const dist = Math.hypot(dx, dy);
        if (!mine.nearMissed && dist < MINE.nearMissRadius + 20 && mine.y > py - 10 && mine.y < py + 70) {
          // Close, but it slid past: only count it once it is clearly going by.
          if (mine.y > py + 10) {
            mine.nearMissed = true;
            state.chain += COMBO.nearMissChain;
            state.bestChain = Math.max(state.bestChain, state.chain);
            state.bestMultiplier = Math.max(state.bestMultiplier, multiplierFor(state.chain));
            state.nearMisses += 1;
            addScore(MINE.nearMissPoints, mine.x, mine.y - 24, 'NEAR MISS');
            events |= EVENT_NEAR_MISS;
          }
        }
        if (dist < mine.radius + 16 && player.boat.invulnerable === 0) {
          mine.active = false;
          events |= hitPlayer();
          if (state.over) break;
        }
      }
    }

    particles.step(dt);

    // The 99 seconds are up: the round ends with whatever the harbour saved.
    if (state.timeLeft <= 0 && !state.over) {
      state.over = true;
      state.survived = state.lives > 0;
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, showBanner };
}
