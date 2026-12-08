// All tuning numbers for Super Strikers 90 in one place. Pure data, no logic.
// The field is 960x640 logical units; the renderer scales it to the window.
export const CFG = {
  FIELD_W: 960,
  FIELD_H: 640,
  GOAL_TOP: 240,
  GOAL_BOTTOM: 400,
  GOAL_DEPTH: 30,
  MATCH_SECONDS: 90,

  PLAYER_R: 14,
  BALL_R: 9,
  PLAYER_SPEED: 238,
  AI_SPEED: 242,
  GK_SPEED: 252,
  KICK_SPEED: 560,
  KICK_RANGE: 30,
  KICK_COOLDOWN: 0.35,
  AI_KICK_COOLDOWN: 1.1, // AI shoots less often than a human can
  BALL_FRICTION: 1.05, // exponential damping per second
  WALL_BOUNCE: 0.62,
  MAX_BALL_SPEED: 720,

  GOAL_BANNER_SECONDS: 1.8,
  KICKOFF_SECONDS: 0.9,

  COLORS: {
    pitchA: '#3aa655',
    pitchB: '#32984d',
    line: 'rgba(255,255,255,0.9)',
    azure: '#2f7bff',
    azureDark: '#1c56c4',
    crimson: '#ff4d4d',
    crimsonDark: '#c42f2f',
    ball: '#ffffff',
    scoreBar: '#101d33',
  },
};

// Kickoff / formation spots. Blue defends the left goal (x=0) and attacks
// right; red is the mirror image. [x, y] per role, in field units.
export const FORMATION = {
  azure: {
    GK: [46, 320],
    DF1: [250, 195],
    DF2: [250, 445],
    FW1: [450, 320],
    FW2: [470, 430],
  },
  crimson: {
    GK: [914, 320],
    DF1: [710, 195],
    DF2: [710, 445],
    FW1: [560, 320],
    FW2: [490, 210],
  },
};

export const ROLES = ['GK', 'DF1', 'DF2', 'FW1', 'FW2'];
