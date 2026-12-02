// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// KRAKEN HARBOR: a neon night harbour. Orange dock, cyan water, magenta danger.

export const FIELD = { width: 1280, height: 720, top: 84, bottom: 700, left: 48, right: 1232 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One round lasts 99 seconds; the 12th wave is the OLD MAW boss wave. */
export const ROUND_SECONDS = 99;
export const WAVES = 12;
export const WAVE_SECONDS = ROUND_SECONDS / WAVES;

export const PLAYER = {
  width: 64,
  height: 40,
  accel: 2600,
  maxSpeed: 430,
  damping: 5.2,
  invulnerable: 1.6,
};

export const LIVES = 3;

export const CRATE = {
  size: 34,
  goldenSize: 40,
  fallSpeed: 165,
  fallSpeedPerWave: 13,
  fallJitter: 55,
  drift: 26,
  points: 50,
  goldenPoints: 250,
  goldenChance: 0.09,
};

export const MINE = {
  radius: 20,
  fallSpeed: 150,
  fallSpeedPerWave: 12,
  fallJitter: 45,
  wobble: 46,
  /** A mine that slides past this close without touching pays a near-miss bonus. */
  nearMissRadius: 62,
  nearMissPoints: 25,
};

/** Chain of crates caught in a row; every 4 chain steps the multiplier climbs, to x8. */
export const COMBO = { chainPerStep: 4, maxMultiplier: 8, nearMissChain: 2 };

/** Wave patterns, in order, then repeating: spiral, rain, crossfire. */
export const PATTERNS = ['SPIRAL', 'RAIN', 'CROSSFIRE'];
export const SPAWN = {
  baseInterval: 0.62,
  intervalPerWave: -0.032,
  minInterval: 0.16,
  mineShare: 0.34,
  mineSharePerWave: 0.012,
};

export const BOSS = {
  /** Seconds into wave 12 when each phase begins. */
  phaseAt: [0, 3, 6],
  bodyRadius: [74, 96, 132],
  tentacles: [3, 4, 6],
  mineRingEvery: 2.2,
  crateBurstEvery: 1.4,
};

/** How many falling things and particles can exist at once; pools are allocated once. */
export const POOL_CRATES = 48;
export const POOL_MINES = 40;
export const POOL_PARTICLES = 240;

export const PALETTE = {
  waterDeep: '#04101e',
  water: '#07273d',
  waterLight: '#0a3a56',
  dock: '#ff7a1a',
  dockDark: '#b34d00',
  pier: '#1c2f45',
  pierLine: '#2c4a68',
  cyan: '#19e3ff',
  cyanSoft: '#7ef0ff',
  magenta: '#ff2e88',
  magentaSoft: '#ff7ab8',
  gold: '#ffc233',
  boat: '#ff8c1a',
  boatWhite: '#f4f7fa',
  text: '#f2f7fb',
  muted: '#8fb4c7',
  danger: '#ff3b30',
  foam: '#bfefff',
};

export const FONT = '"Arial Black", "Segoe UI", system-ui, sans-serif';
export const FONT_BODY = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'kraken-harbor.best';
