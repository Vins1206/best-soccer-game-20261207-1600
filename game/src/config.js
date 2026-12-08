// Pitch, teams, rules and tuning for Harbor Lights five-a-side.
export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 480;
export const HUD_HEIGHT = 46;
export const PITCH = { left: 36, top: 58, right: 1244, bottom: 428 };
export const PITCH_CENTER_Y = (PITCH.top + PITCH.bottom) / 2;
export const GOAL_MOUTH = 120;
export const GOAL_DEPTH = 20;
export const MATCH_SECONDS = 120;
export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 7;
export const GOAL_CELEBRATION_SECONDS = 2.6;

export const TEAMS = [
  { key: 'home', name: 'Harbor Lights', short: 'HAR', shirt: '#14b8a6', trim: '#0f766e', shorts: '#134e4a', attack: 1 },
  { key: 'away', name: 'Ember Rovers', short: 'EMB', shirt: '#f97316', trim: '#9a3412', shorts: '#431407', attack: -1 },
];

// Formation spots as fractions of the pitch (home defends the left goal;
// away mirrors). GK, two defenders, two forwards.
export const FORMATION = [
  { role: 'GK', x: 0.05, y: 0.5, num: 1 },
  { role: 'DF', x: 0.27, y: 0.26, num: 4 },
  { role: 'DF', x: 0.27, y: 0.74, num: 5 },
  { role: 'FW', x: 0.47, y: 0.3, num: 9 },
  { role: 'FW', x: 0.47, y: 0.7, num: 10 },
];

export const WALK_SPEED = 175;
export const SPRINT_SPEED = 245;
export const SPRINT_DRAIN = 34;
export const STAMINA_REGEN = 16;
export const PASS_SPEED = 520;
export const SHOT_SPEED = 820;
export const STEAL_SECONDS = 0.6;
export const PICKUP_SPEED = 300;
export const PASS_COOLDOWN_SECONDS = 0.7;
