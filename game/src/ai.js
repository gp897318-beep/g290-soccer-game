// ai.js — one job: move every player who is not user-controlled.
// Teammates hold shape, press when out of possession, make runs;
// opponents press the ball, track back, and the keeper guards the line.
import { PITCH } from './config.js';

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return;
  const s = Math.min(speed, d / Math.max(dt, 0.001)) * dt;
  const tired = 0.55 + (p.stamina / 100) * 0.45; // worn players run slower
  p.x += (dx / d) * s * tired;
  p.y += (dy / d) * s * tired;
  p.x = clamp(p.x, PITCH.x + 10, PITCH.x + PITCH.w - 10);
  p.y = clamp(p.y, PITCH.y + 10, PITCH.y + PITCH.h - 10);
}

function drain(p, dt, amount) {
  p.stamina = clamp(p.stamina - amount * dt, 8, 100);
}

export function homePosition(p) {
  return {
    x: PITCH.x + p.x0 * PITCH.w,
    y: PITCH.y + p.y0 * PITCH.h,
  };
}

// ball: the ball object. user: the user-controlled player (or null).
export function stepAI(players, ball, user, dt) {
  const ballTeam = ball.owner ? ball.owner.team : ball.lastTouch;
  for (const p of players) {
    if (p === user) continue;
    const hp = homePosition(p);
    const isGK = p.role === 'GK';
    const myTeamHasBall = ballTeam === p.team;
    const iHaveBall = ball.owner === p;

    if (isGK) {
      // Keeper shuffles along the goal line, tracking the ball's height.
      const goalX = p.team === 'home' ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
      const targetY = PITCH.y + PITCH.h / 2 + (ball.y - (PITCH.y + PITCH.h / 2)) * 0.35;
      moveToward(p, goalX, targetY, 3.4, dt);
      if (ball.owner == null && Math.hypot(ball.x - p.x, ball.y - p.y) < 34 && Math.abs(ball.vx) > 2) {
        // Dive at a loose shot: smother it.
        ball.vx *= 0.15; ball.vy *= 0.15; ball.owner = p; ball.lastTouch = p.team;
      }
      continue;
    }

    if (iHaveBall) {
      // Dribble upfield toward the opponent goal, away from the nearest foe.
      const dir = p.team === 'home' ? 1 : -1;
      let tx = p.x + dir * 60, ty = p.y;
      let nearest = null, nd = 1e9;
      for (const q of players) {
        if (q.team === p.team) continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < nd) { nd = d; nearest = q; }
      }
      if (nearest && nd < 70) { ty = p.y + (p.y < nearest.y ? -50 : 50); }
      moveToward(p, tx, ty, p.speed * 0.85, dt);
      drain(p, dt, 1.2);
      continue;
    }

    if (myTeamHasBall) {
      // Support run: push upfield into space, stay onside of the ball.
      const dir = p.team === 'home' ? 1 : -1;
      const tx = clamp(hp.x + dir * 90, PITCH.x + 30, PITCH.x + PITCH.w - 30);
      const ty = clamp(hp.y + (ball.y - hp.y) * 0.25, PITCH.y + 30, PITCH.y + PITCH.h - 30);
      moveToward(p, tx, ty, p.speed * 0.7, dt);
    } else {
      // Out of possession: nearest two press the ball, the rest track back.
      const dBall = Math.hypot(ball.x - p.x, ball.y - p.y);
      const teammates = players.filter((q) => q.team === p.team && q.role !== 'GK');
      const sorted = [...teammates].sort((a, b) =>
        Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y));
      const pressing = sorted.indexOf(p) < 2;
      if (pressing) {
        moveToward(p, ball.x, ball.y, p.speed, dt);
        drain(p, dt, 1.6);
        // Tackle: win a loose or slowly-moving ball.
        if (ball.owner && ball.owner.team !== p.team && dBall < 22) {
          ball.owner = p; ball.lastTouch = p.team;
        }
      } else {
        const dir = p.team === 'home' ? -1 : 1;
        moveToward(p, hp.x + dir * 40, hp.y, p.speed * 0.6, dt);
        p.stamina = clamp(p.stamina + 1.5 * dt, 8, 100); // recover while tracking back
      }
    }
  }
}

// Pick the best pass target for the passer: a teammate ahead, in space.
export function bestPassTarget(players, passer) {
  const dir = passer.team === 'home' ? 1 : -1;
  let best = null, bestScore = -1e9;
  for (const q of players) {
    if (q.team !== passer.team || q === passer || q.role === 'GK') continue;
    const ahead = (q.x - passer.x) * dir;
    const dist = Math.hypot(q.x - passer.x, q.y - passer.y);
    let space = 1e9;
    for (const foe of players) {
      if (foe.team === passer.team) continue;
      space = Math.min(space, Math.hypot(foe.x - q.x, foe.y - q.y));
    }
    const score = ahead * 0.6 + space * 1.4 - dist * 0.4;
    if (score > bestScore) { bestScore = score; best = q; }
  }
  return best;
}
