// shots.js — one job: deterministic scene setups for the maker's screenshots.
// Each setup places the real game objects (players, ball, clock, log, banner)
// so a screenshot is a true render of the game's own code, not a mock.
// Called from main.js when the page opens with ?shot=<name>.
import { PITCH } from './config.js';
import { addEvent, showBanner, goalScored, computeGrade } from './state.js';
import { mulberry32 } from './random.js';

function placePlayers(game, rng) {
  for (const p of game.players) {
    const hx = PITCH.x + p.x0 * PITCH.w;
    const hy = PITCH.y + p.y0 * PITCH.h;
    // Small deterministic jitter so the scene reads as a live match.
    p.x = hx + (rng() - 0.5) * 70;
    p.y = hy + (rng() - 0.5) * 50;
    p.homeX = hx; p.homeY = hy;
  }
}

export function applyShot(game, name) {
  const rng = mulberry32(7);
  const m = game.match;
  placePlayers(game, rng);
  const solberg = game.players.find((p) => p.name === 'Kian Solberg');
  const wren = game.players.find((p) => p.name === 'Felix Wren');
  const alden = game.players.find((p) => p.name === 'Theo Alden');

  if (name === 'cover') {
    // Title screen: the cover candidate A (records + modes + bracket).
    m.phase = 'title';
    game.time = 0;
  } else if (name === 'goal') {
    // Cover candidate B: last-minute winner, 90+2', crowd roaring.
    m.phase = 'play';
    m.minute = 90.4;
    m.half = 2;
    m.scoreHome = 2; m.scoreAway = 1;
    m.stats.shotsHome = 14; m.stats.shotsAway = 9;
    m.stats.onTargetHome = 7; m.stats.onTargetAway = 4;
    m.stats.passesHome = 312; m.stats.passesAway = 268;
    m.stats.possHome = 54; m.stats.savesHome = 3; m.stats.savesAway = 5;
    m.stats.corners = 6;
    m.events.length = 0;
    addEvent(m, 9, "GOAL 9' — SOLBERG heads in cross", 'goal');
    addEvent(m, 34, "GOAL 34' — PERRIN levels from spot", 'goal');
    addEvent(m, 61, "SAVED! KESSLER tips Wren over", 'info');
    addEvent(m, 71, "YELLOW — Brandt stops counter", 'info');
    addEvent(m, 78, "SUB — Fenn off, Hale on", 'info');
    addEvent(m, 88, "OFF THE POST! Draper hits wood", 'info');
    addEvent(m, 90, "GOAL 90+2' — SOLBERG WINS IT!", 'goal');
    m.scorers = [
      { team: 'home', name: 'Kian Solberg', minute: "9'" },
      { team: 'away', name: 'Hugo Perrin', minute: "34'" },
      { team: 'home', name: 'Kian Solberg', minute: "90+2'" },
    ];
    // Solberg on the ball, clean through, keeper beaten — the shot is rising.
    solberg.x = PITCH.x + PITCH.w - 190; solberg.y = PITCH.y + PITCH.h / 2 - 30;
    game.user = solberg;
    game.ball.x = solberg.x + 20; game.ball.y = solberg.y + 8;
    game.ball.vx = 9; game.ball.vy = -2.5; game.ball.vz = 4.5;
    game.ball.owner = null; game.ball.lastTouch = 'home';
    wren.x = PITCH.x + PITCH.w - 320; wren.y = PITCH.y + PITCH.h / 2 + 60;
    m.crowd = 1;
    showBanner(m, 'GOOOAL!', "SOLBERG 90+2' — HARBOR WIN THE CUP AT THE DEATH", 600);
    game.time = 0;
  } else if (name === 'tactics') {
    // Frame sistem/codex: paused tactics + formation + stamina + decision.
    m.phase = 'play';
    m.minute = 71.5;
    m.half = 2;
    m.scoreHome = 1; m.scoreAway = 1;
    m.stats.shotsHome = 9; m.stats.shotsAway = 8;
    m.stats.onTargetHome = 4; m.stats.onTargetAway = 3;
    m.stats.passesHome = 248; m.stats.passesAway = 231;
    m.stats.possHome = 52; m.stats.savesHome = 2; m.stats.savesAway = 3;
    m.stats.corners = 4;
    m.events.length = 0;
    addEvent(m, 9, "GOAL 9' — SOLBERG heads in cross", 'goal');
    addEvent(m, 34, "GOAL 34' — PERRIN levels from spot", 'goal');
    addEvent(m, 58, "SUB — Hale on for Fenn", 'info');
    addEvent(m, 63, "CHANCE — Alden's ball cut out", 'info');
    addEvent(m, 71, "PAUSED — COACH VOSS CALLS THE PLAN", 'info');
    alden.x = PITCH.x + PITCH.w / 2; alden.y = PITCH.y + PITCH.h / 2;
    game.user = alden;
    game.ball.owner = alden;
    game.paused = true;
    game.time = 0;
  } else if (name === 'win') {
    // Full-time screen: tally + grade + next-match pick.
    m.phase = 'fulltime';
    m.minute = 90;
    m.half = 2;
    m.scoreHome = 2; m.scoreAway = 1;
    m.stats.shotsHome = 14; m.stats.shotsAway = 9;
    m.stats.onTargetHome = 7; m.stats.onTargetAway = 4;
    m.stats.passesHome = 312; m.stats.passesAway = 268;
    m.stats.possHome = 54; m.stats.savesHome = 3; m.stats.savesAway = 5;
    m.stats.corners = 6;
    m.scorers = [
      { team: 'home', name: 'Kian Solberg', minute: "9'" },
      { team: 'away', name: 'Hugo Perrin', minute: "34'" },
      { team: 'home', name: 'Kian Solberg', minute: "90+2'" },
    ];
    m.grade = computeGrade(m).grade;
    m.tally = [
      { label: 'Goals', home: 2, away: 1 },
      { label: 'Shots on target', home: 7, away: 4 },
      { label: 'Shots', home: 14, away: 9 },
      { label: 'Passes', home: 312, away: 268 },
      { label: 'Possession %', home: 54, away: 46 },
      { label: 'Saves', home: 3, away: 5 },
    ];
    m.events.length = 0;
    addEvent(m, 90, 'FULL TIME — HARBOR LIGHTS WIN THE CUP!', 'goal');
    m.crowd = 1;
    game.time = 0;
  }
  game.shotReady = true;
}
