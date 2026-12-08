// Every tuning number and colour in one place. The playfield is a fixed 960x640 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Top 48 px are the scoreboard bar; the pitch runs below it.

export const FIELD = { width: 960, height: 640, bar: 48 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A 90-second match: short enough to finish, long enough for a comeback. */
export const MATCH_SECONDS = 90;

export const BALL = { radius: 8, friction: 1.1, maxSpeed: 720, kickSpeed: 500 };

export const PLAYER = {
  radius: 13,
  speed: 245,
  aiSpeed: 228,
  gkSpeed: 240,
  /** Seconds a player must wait between kicks, so holding Space is not a machine gun. */
  kickCooldown: 0.35,
};

/** Goal mouth, centred on the pitch; the goal line sits GOAL.line in from each end. */
export const GOAL = { line: 26, depth: 22, halfMouth: 75 };

/** Kick-off formation spots, Blue (left, attacks right) and Red mirrored. */
export const SPOTS = {
  blue: [
    [62, 344], [225, 225], [225, 463], [385, 285], [385, 403],
  ],
  red: [
    [898, 344], [735, 225], [735, 463], [575, 285], [575, 403],
  ],
};

export const PALETTE = {
  bar: '#0d1f14',
  pitchA: '#2f9e44',
  pitchB: '#2b8f3e',
  line: '#eef7ee',
  stand: '#14291b',
  azure: '#2f7fe0',
  azureDark: '#1d5cb3',
  crimson: '#e04b3a',
  crimsonDark: '#b33226',
  ball: '#f8faf8',
  text: '#eef1f5',
  muted: '#aeb8ae',
  gold: '#f2c94c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the most Blue goals in one match is kept between visits (this browser only). */
export const BEST_KEY = 'super-strikers-90.best';
