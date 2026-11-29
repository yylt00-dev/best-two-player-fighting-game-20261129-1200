// Ember Clash — fighter and move data.
// Two original fighters, one stage. All art is drawn in code (draw.js);
// nothing here names or copies any commercial game.

export const STAGE = {
  width: 960,
  height: 540,
  groundY: 472,
  minX: 46,
  maxX: 914,
  roundTime: 60, // seconds per round
  roundsToWin: 2,
};

// Move table: every move has distinct reach, speed and recovery so the
// match-up rewards reading the opponent.
export const MOVES = {
  jab: {
    key: 'jab', label: 'Jab', damage: 4, range: 62, height: 92,
    startup: 4, active: 3, recovery: 8, hitstun: 11, blockstun: 7,
    pushback: 4, hitstop: 4, meterGain: 9, chip: 1, air: true,
  },
  heavy: {
    key: 'heavy', label: 'Heavy swing', damage: 9, range: 88, height: 100,
    startup: 11, active: 4, recovery: 17, hitstun: 17, blockstun: 11,
    pushback: 9, hitstop: 7, meterGain: 14, chip: 2, air: false,
  },
  special: {
    key: 'special', label: 'Forge blast', damage: 7, range: 0, height: 40,
    startup: 13, active: 2, recovery: 19, hitstun: 14, blockstun: 9,
    pushback: 6, hitstop: 5, meterGain: 0, chip: 1, cost: 50, air: false,
    projectileSpeed: 7,
  },
};

export const FIGHTERS = {
  kara: {
    id: 'kara',
    name: 'KARA',
    title: 'the Ember Smith',
    color: '#ff5a2a',
    dark: '#a32e12',
    glow: '#ffb347',
    accent: '#ffd166',
    skin: '#e8b48c',
    cloth: '#7a2d1d',
    weapon: 'hammer',
    speed: 3.4,
    jump: -14.5,
    height: 96,
    blurb: 'Swings a forge hammer. Slow heavy blows, huge reach.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Frost Warden',
    color: '#2fa8ff',
    dark: '#155a8a',
    glow: '#8fd8ff',
    accent: '#bfe9ff',
    skin: '#c9d6e8',
    cloth: '#1d3a5f',
    weapon: 'spear',
    speed: 3.8,
    jump: -15.5,
    height: 104,
    blurb: 'Fights with a frost spear. Quicker feet, longer jab.',
  },
};

// Per-fighter reach tweaks: Bram's jab is a spear thrust, so it reaches
// further; Kara's heavy hammer swing hits harder.
export const FIGHTER_MOVES = {
  kara: {
    jab: { ...MOVES.jab, range: 58, damage: 4 },
    heavy: { ...MOVES.heavy, range: 92, damage: 10 },
    special: { ...MOVES.special },
  },
  bram: {
    jab: { ...MOVES.jab, range: 76, damage: 4 },
    heavy: { ...MOVES.heavy, range: 84, damage: 8 },
    special: { ...MOVES.special },
  },
};

export const CONTROLS = {
  p1: {
    label: 'PLAYER 1 — KARA / BRAM',
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
    hint: 'A/D move · W jump · S block · F jab · G heavy · H blast · mouse click = jab',
  },
  p2: {
    label: 'PLAYER 2 — KARA / BRAM',
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyK', heavy: 'KeyL', special: 'Semicolon',
    hint: '←/→ move · ↑ jump · ↓ block · K jab · L heavy · ; blast',
  },
};
