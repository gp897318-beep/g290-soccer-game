// physics.js — one job: the ball. Movement, friction, shots, bounces,
// goal-line detection. No drawing, no AI.
import { PITCH } from './config.js';

export function newBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0, z: 0, vz: 0, // z = height off the ground (shots rise)
    owner: null, // player object with the ball, or null when loose
    lastTouch: 'home',
  };
}

export function kickoffBall(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0; ball.vy = 0; ball.z = 0; ball.vz = 0;
  ball.owner = null;
}

export function shootBall(ball, fromX, fromY, targetX, targetY, power, lift) {
  const dx = targetX - fromX, dy = targetY - fromY;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = lift;
  ball.z = 0;
  ball.owner = null;
}

export function passBall(ball, fromX, fromY, targetX, targetY, power) {
  shootBall(ball, fromX, fromY, targetX, targetY, power, 0);
  ball.vz = 0;
}

// Advance the ball one frame. Returns 'goal-home' | 'goal-away' | 'out' | null.
export function stepBall(ball, dt) {
  if (ball.owner) {
    ball.x = ball.owner.x + 14;
    ball.y = ball.owner.y + 10;
    ball.z = 0;
    return null;
  }
  ball.x += ball.vx * dt * 60;
  ball.y += ball.vy * dt * 60;
  ball.z += ball.vz * dt * 60;
  if (ball.z > 0) ball.vz -= 0.55 * dt * 60; // gravity pulls a rising shot down
  if (ball.z < 0) { ball.z = 0; ball.vz = 0; }
  ball.vx *= Math.pow(0.985, dt * 60);
  ball.vy *= Math.pow(0.985, dt * 60);
  if (Math.hypot(ball.vx, ball.vy) < 0.2) { ball.vx = 0; ball.vy = 0; }

  const goalTop = PITCH.y + (PITCH.h - PITCH.goalH) / 2;
  const goalBot = goalTop + PITCH.goalH;
  const inMouth = ball.y > goalTop && ball.y < goalBot;
  // Left goal = Harbor defends it; a ball crossing it is a Northgate goal.
  if (ball.x < PITCH.x - PITCH.goalW && inMouth && ball.z < 26) return 'goal-away';
  if (ball.x > PITCH.x + PITCH.w + PITCH.goalW && inMouth && ball.z < 26) return 'goal-home';
  // Bounce off the pitch edges (outside the goal mouth).
  if (ball.x < PITCH.x + 8) { ball.x = PITCH.x + 8; ball.vx = Math.abs(ball.vx) * 0.55; }
  if (ball.x > PITCH.x + PITCH.w - 8) { ball.x = PITCH.x + PITCH.w - 8; ball.vx = -Math.abs(ball.vx) * 0.55; }
  if (ball.y < PITCH.y + 8) { ball.y = PITCH.y + 8; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y + PITCH.h - 8) { ball.y = PITCH.y + PITCH.h - 8; ball.vy = -Math.abs(ball.vy) * 0.55; }
  return null;
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
