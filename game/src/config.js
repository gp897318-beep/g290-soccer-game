// config.js — one job: every named thing in the game (teams, players, stadium,
// tournament, tactics, controls). All names are invented for this game.
export const PITCH = { x: 96, y: 118, w: 1088, h: 452, goalW: 14, goalH: 120 };

export const STADIUM = {
  name: 'Lantern Bay Arena',
  city: 'Harbor Lights',
  capacity: 28400,
  attendance: 27183,
};

export const TOURNAMENT = {
  name: 'HARBOR CUP',
  round: 'FINAL',
  season: '2026-27',
  prize: 'Harbor Cup + $20 top prize',
};

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Harbor Lights FC',
    short: 'HARBOR',
    abbr: 'HBR',
    kit: '#1d6fe0', // royal blue
    kitTrim: '#ffffff',
    shorts: '#0d3f8c',
    coach: 'Mara Voss',
    formation: '2-2-1',
  },
  away: {
    key: 'away',
    name: 'Northgate Rovers',
    short: 'NORTHGATE',
    abbr: 'NOR',
    kit: '#d21f2b', // deep red
    kitTrim: '#101010',
    shorts: '#101010',
    coach: 'Tomas Rook',
    formation: '2-2-1',
  },
};

// Squad: 6 per side (5 outfield + goalkeeper). Numbers, roles and stamina
// are the game's own data; stamina values are deliberately uneven so the
// tactics panel shows real wear (never all 100%).
function squad(team, players) {
  return players.map((p, i) => ({
    ...p,
    team: team.key,
    kit: team.kit,
    trim: team.kitTrim,
    x: 0, y: 0, vx: 0, vy: 0,
    homeX: 0, homeY: 0,
    stamina: p.stamina,
    hasBall: false,
    index: i,
  }));
}

export const HOME_SQUAD = squad(TEAMS.home, [
  { name: 'Ivo Kessler', num: 1, role: 'GK', stamina: 96, speed: 3.1, x0: 0.05, y0: 0.50 },
  { name: 'Dario Fenn', num: 4, role: 'CB', stamina: 78, speed: 3.4, x0: 0.20, y0: 0.28 },
  { name: 'Lennox Hale', num: 5, role: 'CB', stamina: 71, speed: 3.3, x0: 0.20, y0: 0.72 },
  { name: 'Jules Marek', num: 7, role: 'RW', stamina: 64, speed: 4.6, x0: 0.42, y0: 0.16 },
  { name: 'Theo Alden', num: 8, role: 'CM', stamina: 58, speed: 4.0, x0: 0.38, y0: 0.50 },
  { name: 'Kian Solberg', num: 9, role: 'ST', stamina: 66, speed: 4.4, x0: 0.48, y0: 0.50 },
]);

export const AWAY_SQUAD = squad(TEAMS.away, [
  { name: 'Bram Okafor', num: 1, role: 'GK', stamina: 94, speed: 3.1, x0: 0.95, y0: 0.50 },
  { name: 'Silas Brandt', num: 3, role: 'CB', stamina: 82, speed: 3.4, x0: 0.80, y0: 0.28 },
  { name: 'Nils Carrow', num: 6, role: 'CB', stamina: 69, speed: 3.3, x0: 0.80, y0: 0.72 },
  { name: 'Owen Draper', num: 11, role: 'LW', stamina: 61, speed: 4.7, x0: 0.58, y0: 0.84 },
  { name: 'Felix Wren', num: 10, role: 'AM', stamina: 55, speed: 4.1, x0: 0.62, y0: 0.50 },
  { name: 'Hugo Perrin', num: 9, role: 'ST', stamina: 73, speed: 4.3, x0: 0.52, y0: 0.50 },
]);

export const LEAGUE_TABLE = [
  { team: 'Harbor Lights FC', p: 11, w: 8, d: 2, l: 1, gf: 24, ga: 9, pts: 26 },
  { team: 'Northgate Rovers', p: 11, w: 8, d: 1, l: 2, gf: 22, ga: 11, pts: 25 },
  { team: 'Saltmarket Utd', p: 11, w: 6, d: 3, l: 2, gf: 18, ga: 12, pts: 21 },
  { team: 'Cinder Quay', p: 11, w: 5, d: 2, l: 4, gf: 15, ga: 14, pts: 17 },
  { team: 'Beacon Athletic', p: 11, w: 3, d: 3, l: 5, gf: 12, ga: 17, pts: 12 },
  { team: 'Old Ferry Town', p: 11, w: 1, d: 1, l: 9, gf: 7, ga: 25, pts: 4 },
];

export const CUP_BRACKET = [
  { round: 'QUARTER-FINAL', home: 'Harbor Lights FC', away: 'Cinder Quay', score: '3-1' },
  { round: 'QUARTER-FINAL', home: 'Northgate Rovers', away: 'Beacon Athletic', score: '2-0' },
  { round: 'SEMI-FINAL', home: 'Harbor Lights FC', away: 'Saltmarket Utd', score: '2-1' },
  { round: 'SEMI-FINAL', home: 'Northgate Rovers', away: 'Old Ferry Town', score: '4-0' },
  { round: 'FINAL', home: 'Harbor Lights FC', away: 'Northgate Rovers', score: 'TONIGHT' },
];

export const TACTICS = [
  { name: 'PASS WIDE', risk: 'LOW RISK', cost: 'keeps possession', key: '1' },
  { name: 'THROUGH BALL', risk: 'HIGH RISK', cost: 'beats the line', key: '2' },
  { name: 'COUNTER ATTACK', risk: 'HIGH RISK', cost: '3 v 2 break', key: '3' },
  { name: 'HOLD & RECYCLE', risk: 'LOW RISK', cost: 'stamina +4%', key: '4' },
];

export const CONTROLS = [
  ['WASD / ARROWS', 'move'],
  ['SPACE', 'pass'],
  ['S / CLICK GOAL', 'shoot'],
  ['SHIFT', 'sprint (stamina)'],
  ['CLICK PITCH', 'pass there'],
  ['1-4', 'tactic'],
  ['P', 'pause / tactics'],
  ['M', 'mute'],
];

export const MATCH_LENGTH_MIN = 90; // game minutes
export const CLOCK_RATE = 0.5; // game minutes per real second
