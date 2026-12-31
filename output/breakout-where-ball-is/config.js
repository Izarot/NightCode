export const CONFIG = {
  WIDTH: 1920,
  HEIGHT: 1080,
  PADDLE_WIDTH: 120,
  PADDLE_HEIGHT: 20,
  COMET_RADIUS: 10,
  BRICK_WIDTH: 92,
  BRICK_HEIGHT: 36,
  MAX_LEVELS: 10
};
export const COLORS = {
  bg: '#050812',
  paddleLight: '#00ff88',
  paddleDark: '#008844',
  paddleTrail: 'rgba(0,255,136,0.2)',
  cometCore: '#00ff88',
  normal: '#4488ff',
  reinforced: '#ff8800',
  explosive: '#ff4444',
  phasing: '#ff44ff',
  indestruct: '#444444'
};
export const BRICK_TYPES = {
  normal: { hp: 1, score: 100, color: COLORS.normal },
  reinforced: { hp: 3, score: 300, color: COLORS.reinforced },
  explosive: { hp: 1, score: 500, color: COLORS.explosive },
  phasing: { hp: 2, score: 400, color: COLORS.phasing },
  indestruct: { hp: 999, score: 0, color: COLORS.indestruct }
};
