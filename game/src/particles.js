// Particles: splashes, sparks, wake droplets and floating score popups. One fixed pool,
// allocated once; nothing here allocates while the game runs.

import { POOL_PARTICLES } from './config.js';

export const KIND_SPARK = 0;
export const KIND_SPLASH = 1;
export const KIND_WAKE = 2;
export const KIND_TEXT = 3;

export function createParticles() {
  const parts = [];
  for (let index = 0; index < POOL_PARTICLES; index += 1) {
    parts.push({
      active: false, kind: KIND_SPARK, x: 0, y: 0, vx: 0, vy: 0,
      life: 0, maxLife: 1, size: 3, color: '#ffffff', text: '', gravity: 0,
    });
  }

  function free() {
    for (let index = 0; index < parts.length; index += 1) {
      if (!parts[index].active) return parts[index];
    }
    return null;
  }

  function burst(x, y, color, count, speed, kind) {
    for (let i = 0; i < count; i += 1) {
      const p = free();
      if (p === null) return;
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.6);
      p.active = true;
      p.kind = kind ?? KIND_SPARK;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - speed * 0.25;
      p.life = 0;
      p.maxLife = 0.5 + Math.random() * 0.5;
      p.size = 2 + Math.random() * 4;
      p.color = color;
      p.gravity = kind === KIND_SPLASH ? 500 : 140;
      p.text = '';
    }
  }

  function popup(x, y, text, color) {
    const p = free();
    if (p === null) return;
    p.active = true;
    p.kind = KIND_TEXT;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = -46;
    p.life = 0;
    p.maxLife = 1.1;
    p.size = 20;
    p.color = color;
    p.text = text;
    p.gravity = 0;
  }

  function wake(x, y) {
    const p = free();
    if (p === null) return;
    p.active = true;
    p.kind = KIND_WAKE;
    p.x = x + (Math.random() - 0.5) * 20;
    p.y = y;
    p.vx = (Math.random() - 0.5) * 20;
    p.vy = 30 + Math.random() * 30;
    p.life = 0;
    p.maxLife = 0.6;
    p.size = 3 + Math.random() * 4;
    p.color = '#bfefff';
    p.gravity = 0;
    p.text = '';
  }

  function step(dt) {
    for (let index = 0; index < parts.length; index += 1) {
      const p = parts[index];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function deactivateAll() {
    for (const p of parts) p.active = false;
  }

  return { parts, burst, popup, wake, step, deactivateAll };
}
