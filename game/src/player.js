// GULL-7, the player's rescue skiff. It steers with acceleration and damping, so it answers
// in the same frame the keys move and still has weight; the mouse steers it toward the pointer
// while held. The boat tilts into its motion and leaves a wake behind it.

import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  const boat = {
    x: FIELD.width / 2,
    y: FIELD.bottom - 70,
    vx: 0,
    vy: 0,
    width: PLAYER.width,
    height: PLAYER.height,
    tilt: 0,
    invulnerable: 0,
    wakeTimer: 0,
  };

  function reset() {
    boat.x = FIELD.width / 2;
    boat.y = FIELD.bottom - 70;
    boat.vx = 0;
    boat.vy = 0;
    boat.tilt = 0;
    boat.invulnerable = 0;
    boat.wakeTimer = 0;
  }

  /**
   * One fixed step. `steer` is {x, y, byMouse}: keys give -1..1, the mouse gives a target
   * point in field coordinates. Returns true when a wake droplet should be spawned.
   */
  function step(dt, steer) {
    let ax = 0;
    let ay = 0;
    if (steer.byMouse) {
      const dx = steer.x - boat.x;
      const dy = steer.y - boat.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        ax = (dx / dist) * PLAYER.accel;
        ay = (dy / dist) * PLAYER.accel;
      }
    } else {
      ax = steer.x * PLAYER.accel;
      ay = steer.y * PLAYER.accel;
    }
    boat.vx += ax * dt;
    boat.vy += ay * dt;
    // Damping: the boat glides to a stop instead of sliding forever.
    const damp = Math.max(0, 1 - PLAYER.damping * dt);
    boat.vx *= damp;
    boat.vy *= damp;
    const speed = Math.hypot(boat.vx, boat.vy);
    if (speed > PLAYER.maxSpeed) {
      boat.vx = (boat.vx / speed) * PLAYER.maxSpeed;
      boat.vy = (boat.vy / speed) * PLAYER.maxSpeed;
    }
    boat.x += boat.vx * dt;
    boat.y += boat.vy * dt;
    boat.x = Math.min(FIELD.right - boat.width / 2, Math.max(FIELD.left + boat.width / 2, boat.x));
    boat.y = Math.min(FIELD.bottom - boat.height / 2, Math.max(FIELD.top + boat.height / 2, boat.y));
    boat.tilt += (Math.max(-0.22, Math.min(0.22, boat.vx / 2400)) - boat.tilt) * Math.min(1, dt * 10);
    if (boat.invulnerable > 0) boat.invulnerable = Math.max(0, boat.invulnerable - dt);

    boat.wakeTimer -= dt;
    if (speed > 90 && boat.wakeTimer <= 0) {
      boat.wakeTimer = 0.05;
      return true;
    }
    return false;
  }

  reset();
  return { boat, reset, step };
}
