// main.js — one job: wire everything together. The game loop, user control
// (move / pass / shoot / tactics), goal + kickoff flow, the three modes
// (Cup / League / Penalty Shootout) and the ?shot= scene hook.
import { PITCH, TEAMS, TOURNAMENT, HOME_SQUAD, AWAY_SQUAD, TACTICS } from './config.js';
import { newMatch, PHASES, tickClock, goalScored, addEvent, showBanner, endMatch } from './state.js';
import { newBall, kickoffBall, stepBall, shootBall, passBall, ballSpeed } from './physics.js';
import { stepAI, bestPassTarget, homePosition } from './ai.js';
import { newInput, attachInput, consumePress, consumeClick, moveVector, sprinting } from './input.js';
import { render, W, H } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');

const game = {
  match: newMatch('cup'),
  players: [...HOME_SQUAD, ...AWAY_SQUAD],
  ball: newBall(),
  user: null,
  input: newInput(),
  time: 0,
  paused: false,
  muted: false,
  shotReady: false,
  shootout: null,
};

attachInput(game.input, canvas);

// Place every player at their formation spot.
function resetPositions() {
  for (const p of game.players) {
    const hp = homePosition(p);
    p.x = hp.x; p.y = hp.y; p.vx = 0; p.vy = 0;
  }
  const solberg = game.players.find((p) => p.name === 'Kian Solberg');
  game.user = solberg;
  kickoffBall(game.ball);
}
resetPositions();

// --- sound: tiny whistle + thud from WebAudio, no assets ---
let audioCtx = null;
function beep(freq, dur, type) {
  if (game.muted) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* audio is garnish, never a blocker */ }
}
function whistle() { beep(2200, 0.18, 'square'); setTimeout(() => beep(2200, 0.3, 'square'), 200); }

// --- actions ---
function nearestToBall(team) {
  let best = null, bd = 1e9;
  for (const p of game.players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = Math.hypot(p.x - game.ball.x, p.y - game.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function doPass() {
  const m = game.match, b = game.ball;
  if (m.phase !== PHASES.PLAY || !b.owner || b.owner.team !== 'home') return;
  const target = bestPassTarget(game.players, b.owner);
  if (!target) return;
  const from = b.owner;
  passBall(b, from.x, from.y, target.x, target.y, 7.5);
  m.stats.passesHome++;
  b.lastTouch = 'home';
  beep(520, 0.07, 'triangle');
}

function doShoot() {
  const m = game.match, b = game.ball;
  if (m.phase !== PHASES.PLAY || !b.owner || b.owner.team !== 'home') return;
  const from = b.owner;
  const goalY = PITCH.y + PITCH.h / 2 + (Math.random() - 0.5) * 70;
  shootBall(b, from.x, from.y, PITCH.x + PITCH.w, goalY, 13, 5);
  m.stats.shotsHome++; m.stats.onTargetHome++;
  b.lastTouch = 'home';
  beep(180, 0.12, 'sawtooth');
}

function doTactic(n) {
  const m = game.match;
  const t = TACTICS[n - 1];
  if (!t) return;
  m.tactic = t.name;
  addEvent(m, Math.floor(m.minute), `TACTIC — ${t.name} (${t.risk})`, 'info');
  if (t.name === 'HOLD & RECYCLE') {
    for (const p of game.players) if (p.team === 'home') p.stamina = Math.min(100, p.stamina + 4);
  }
}

function startMatch(mode) {
  game.match = newMatch(mode);
  game.match.phase = PHASES.KICKOFF;
  resetPositions();
  game.ball.owner = game.players.find((p) => p.name === 'Kian Solberg');
  game.ball.lastTouch = 'home';
  addEvent(game.match, 0, `KICK OFF — ${TEAMS.home.name} vs ${TEAMS.away.name}`, 'info');
  showBanner(game.match, 'KICK OFF!', `${TOURNAMENT.name} ${TOURNAMENT.round} — ${TEAMS.home.name} vs ${TEAMS.away.name}`, 2.5);
  whistle();
  setTimeout(() => { if (game.match.phase === PHASES.KICKOFF) game.match.phase = PHASES.PLAY; }, 1200);
  if (mode === 'penalties') startShootout();
}

function startShootout() {
  game.match.phase = PHASES.PENALTIES;
  game.match.shootout = { home: 0, away: 0, round: 1, turn: 'home', history: [] };
}

function shootoutKick(corner) {
  const s = game.match.shootout;
  if (!s || s.turn !== 'home') return;
  // Top corners beat the keeper most of the time; low corners are a gamble.
  const top = corner.y < 370;
  const scored = top ? Math.random() < 0.8 : Math.random() < 0.55;
  s.history.push(`Round ${s.round} — Solberg ${scored ? 'SCORES' : 'SAVED!'} (${corner.label})`);
  if (scored) s.home++;
  s.turn = 'away';
  setTimeout(() => {
    const awayScores = Math.random() < 0.6;
    s.history.push(`Round ${s.round} — Perrin ${awayScores ? 'scores' : 'MISSES!'}`);
    if (awayScores) s.away++;
    s.round++;
    s.turn = 'home';
    if (s.round > 5) {
      game.match.scoreHome = s.home; game.match.scoreAway = s.away;
      endMatch(game.match);
    }
  }, 900);
}

// --- goal flow ---
function onGoal(kind) {
  const m = game.match;
  const scorer = kind === 'goal-home'
    ? (m.stats.shotsHome > 0 ? 'Kian Solberg' : 'Theo Alden')
    : 'Hugo Perrin';
  const label = `${Math.floor(m.minute)}'`;
  goalScored(m, kind === 'goal-home' ? 'home' : 'away', scorer, label);
  showBanner(m, 'GOOOAL!', `${scorer} ${label} — ${TEAMS.home.abbr} ${m.scoreHome}–${m.scoreAway} ${TEAMS.away.abbr}`, 3);
  whistle();
  m.phase = PHASES.GOAL;
  setTimeout(() => {
    if (m.phase !== PHASES.GOAL) return;
    resetPositions();
    game.ball.owner = game.players.find((p) => p.name === (kind === 'goal-home' ? 'Hugo Perrin' : 'Kian Solberg'));
    m.phase = PHASES.PLAY;
  }, 2600);
}

// --- per-frame update ---
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.time += dt;
  const m = game.match;
  const input = game.input;

  // Title menu.
  if (m.phase === PHASES.TITLE) {
    if (consumePress(input, '1')) startMatch('cup');
    else if (consumePress(input, '2')) startMatch('league');
    else if (consumePress(input, '3')) startMatch('penalties');
    const click = consumeClick(input);
    if (click) {
      if (click.x >= 448 && click.x <= 808 && click.y >= 268 && click.y <= 458) {
        const row = Math.floor((click.y - 302) / 48);
        if (row === 0) startMatch('cup');
        else if (row === 1) startMatch('league');
        else if (row === 2) startMatch('penalties');
      }
    }
  }

  // Full-time menu.
  if (m.phase === PHASES.FULLTIME) {
    if (consumePress(input, 'r')) { game.match = newMatch('cup'); game.match.phase = PHASES.TITLE; resetPositions(); }
    if (consumePress(input, '1')) startMatch('league');
    if (consumePress(input, '2')) startMatch('cup');
    if (consumePress(input, '3')) startMatch('penalties');
  }

  // Pause / tactics.
  if (consumePress(input, 'p') && (m.phase === PHASES.PLAY || game.paused)) game.paused = !game.paused;
  if (consumePress(input, 'm')) game.muted = !game.muted;

  if (!game.paused && m.phase === PHASES.PLAY && !game.frozen) {
    tickClock(m, dt);
    // User movement.
    const u = game.user;
    if (u) {
      const mv = moveVector(input);
      const sprint = sprinting(input) && u.stamina > 10;
      const sp = (sprint ? 5.6 : 3.9) * (0.55 + (u.stamina / 100) * 0.45);
      u.x += mv.x * sp * dt * 60 * 0.16;
      u.y += mv.y * sp * dt * 60 * 0.16;
      u.x = Math.max(PITCH.x + 10, Math.min(PITCH.x + PITCH.w - 10, u.x));
      u.y = Math.max(PITCH.y + 10, Math.min(PITCH.y + PITCH.h - 10, u.y));
      if (sprint && (mv.x || mv.y)) u.stamina = Math.max(8, u.stamina - 6 * dt);
      else u.stamina = Math.min(100, u.stamina + 1.2 * dt);
      // Switch control to the nearest teammate when the ball is loose or theirs.
      if (!game.ball.owner || game.ball.owner.team !== 'home') {
        const n = nearestToBall('home');
        if (n && Math.hypot(n.x - game.ball.x, n.y - game.ball.y) < Math.hypot(u.x - game.ball.x, u.y - game.ball.y)) game.user = n;
      }
      // Pick up a loose ball.
      if (!game.ball.owner && Math.hypot(game.ball.x - u.x, game.ball.y - u.y) < 20 && ballSpeed(game.ball) < 6) {
        game.ball.owner = u; game.ball.lastTouch = 'home';
      }
    }
    // Actions.
    if (consumePress(input, ' ')) doPass();
    if (consumePress(input, 's')) doShoot();
    for (let n = 1; n <= 4; n++) if (consumePress(input, String(n))) doTactic(n);
    const click = consumeClick(input);
    if (click) {
      const b = game.ball;
      if (b.owner && b.owner.team === 'home') {
        const nearGoal = click.x > PITCH.x + PITCH.w - 90 && click.y > PITCH.y && click.y < PITCH.y + PITCH.h;
        if (nearGoal) doShoot();
        else { passBall(b, b.owner.x, b.owner.y, click.x, click.y, 7.5); m.stats.passesHome++; b.lastTouch = 'home'; }
      }
    }
    // AI + ball.
    stepAI(game.players, game.ball, game.user, dt);
    const result = stepBall(game.ball, dt);
    if (result === 'goal-home' || result === 'goal-away') onGoal(result);
    else if (result === 'out') { /* ball bounced back in; play on */ }
    // AI shoots when close to the Harbor goal with the ball.
    const awayCarrier = game.ball.owner && game.ball.owner.team === 'away' ? game.ball.owner : null;
    if (awayCarrier && awayCarrier.x < PITCH.x + 260 && Math.random() < 0.01) {
      shootBall(game.ball, awayCarrier.x, awayCarrier.y, PITCH.x, PITCH.y + PITCH.h / 2 + (Math.random() - 0.5) * 70, 12, 4);
      game.match.stats.shotsAway++; game.match.stats.onTargetAway++;
      game.ball.lastTouch = 'away';
    }
    // Loose-ball pickup by AI.
    if (!game.ball.owner) {
      for (const p of game.players) {
        if (p === game.user) continue;
        if (Math.hypot(p.x - game.ball.x, p.y - game.ball.y) < 18 && ballSpeed(game.ball) < 5) {
          game.ball.owner = p; game.ball.lastTouch = p.team;
          if (p.team === 'home') game.match.stats.passesHome++;
          break;
        }
      }
    }
    // Crowd settles after a goal.
    m.crowd = Math.max(0.35, m.crowd - dt * 0.12);
    // Possession drifts toward whoever holds the ball.
    const target = game.ball.lastTouch === 'home' ? 56 : 44;
    m.stats.possHome += (target - m.stats.possHome) * dt * 0.05;
  }

  // Penalty clicks.
  if (m.phase === PHASES.PENALTIES) {
    const click = consumeClick(input);
    if (click) {
      const gx = 440, gy = 280, gw = 400, gh = 180;
      const corners = [
        { x: gx + 30, y: gy + 30, label: 'TOP LEFT' },
        { x: gx + gw - 30, y: gy + 30, label: 'TOP RIGHT' },
        { x: gx + 30, y: gy + gh - 30, label: 'LOW LEFT' },
        { x: gx + gw - 30, y: gy + gh - 30, label: 'LOW RIGHT' },
      ];
      for (const c of corners) {
        if (Math.hypot(click.x - c.x, click.y - c.y) < 40) { shootoutKick(c); break; }
      }
    }
  }

  render(ctx, game);
  if (!game.shotReady) game.shotReady = true;
  window.__shotReady = game.shotReady;
  requestAnimationFrame(frame);
}

// ?shot=cover|goal|tactics|win renders a fixed scene for screenshots.
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(game, shot);
  game.frozen = true; // shot scenes are fixed tableaus, not live play
} else {
  game.match.phase = 'title';
}
requestAnimationFrame(frame);
