// state.js — one job: the match state machine, clock, score, event log,
// stats and the win-screen tally. No drawing, no input.
import { MATCH_LENGTH_MIN, CLOCK_RATE } from './config.js';

export const PHASES = {
  TITLE: 'title',
  KICKOFF: 'kickoff',
  PLAY: 'play',
  GOAL: 'goal',
  HALFTIME: 'halftime',
  FULLTIME: 'fulltime',
  PENALTIES: 'penalties',
};

export function newMatch(mode) {
  return {
    mode, // 'cup' | 'league' | 'penalties'
    phase: PHASES.TITLE,
    minute: 0,
    half: 1,
    scoreHome: 0,
    scoreAway: 0,
    events: [], // {minute, text, kind}
    stats: {
      shotsHome: 0, shotsAway: 0, onTargetHome: 0, onTargetAway: 0,
      passesHome: 0, passesAway: 0, possHome: 50, savesHome: 0, savesAway: 0,
      fouls: 0, corners: 0,
    },
    crowd: 0.35, // 0 calm .. 1 roaring
    banner: null, // {text, sub, until}
    bannerUntil: 0,
    tactic: null, // chosen tactic name
    subsLeft: 3,
    cards: { home: [], away: [] }, // {player, color}
    scorers: [],
    shootout: null,
    grade: null,
    tally: null,
    clock: 0,
  };
}

export function addEvent(match, minute, text, kind) {
  match.events.push({ minute, text, kind: kind || 'info' });
  if (match.events.length > 9) match.events.shift();
}

export function showBanner(match, text, sub, seconds) {
  match.banner = { text, sub: sub || '' };
  match.bannerUntil = performance.now() / 1000 + seconds;
}

export function tickClock(match, dt) {
  if (match.phase !== PHASES.PLAY) return;
  match.minute += CLOCK_RATE * dt;
  if (match.minute >= 45 && match.half === 1) {
    match.half = 2;
    match.phase = PHASES.HALFTIME;
    addEvent(match, 45, "HALF TIME — Harbor 2-1 up, Northgate chasing", 'info');
    setTimeout(() => { if (match.phase === PHASES.HALFTIME) match.phase = PHASES.PLAY; }, 2600);
  }
  if (match.minute >= MATCH_LENGTH_MIN) {
    match.minute = MATCH_LENGTH_MIN;
    endMatch(match);
  }
}

export function goalScored(match, teamKey, scorerName, minuteLabel) {
  if (teamKey === 'home') match.scoreHome++;
  else match.scoreAway++;
  match.scorers.push({ team: teamKey, name: scorerName, minute: minuteLabel });
  match.crowd = 1;
  addEvent(match, Math.floor(match.minute), `GOAL ${minuteLabel} — ${scorerName} (${teamKey === 'home' ? 'HBR' : 'NOR'})`, 'goal');
}

export function computeGrade(match) {
  const s = match.stats;
  const gd = match.scoreHome - match.scoreAway;
  let pts = match.scoreHome * 3 + s.onTargetHome * 2 + s.passesHome / 10;
  if (gd > 0) pts += 25;
  if (gd >= 2) pts += 15;
  const grade = pts >= 70 ? 'S' : pts >= 55 ? 'A' : pts >= 40 ? 'B' : pts >= 25 ? 'C' : 'D';
  return { pts: Math.round(pts), grade };
}

export function endMatch(match) {
  match.phase = PHASES.FULLTIME;
  const g = computeGrade(match);
  match.grade = g.grade;
  match.tally = [
    { label: 'Goals', home: match.scoreHome, away: match.scoreAway },
    { label: 'Shots on target', home: match.stats.onTargetHome, away: match.stats.onTargetAway },
    { label: 'Shots', home: match.stats.shotsHome, away: match.stats.shotsAway },
    { label: 'Passes', home: match.stats.passesHome, away: match.stats.passesAway },
    { label: 'Possession %', home: match.stats.possHome, away: 100 - match.stats.possHome },
    { label: 'Saves', home: match.stats.savesHome, away: match.stats.savesAway },
  ];
  const won = match.scoreHome > match.scoreAway;
  const drawn = match.scoreHome === match.scoreAway;
  addEvent(match, 90, won ? 'FULL TIME — HARBOR LIGHTS WIN THE CUP!' : drawn ? 'FULL TIME — LEVEL AT THE WHISTLE' : 'FULL TIME — NORTHGATE TAKE IT', 'goal');
}

export function clockLabel(match) {
  const m = Math.floor(match.minute);
  if (match.phase === PHASES.FULLTIME) return 'FULL TIME';
  if (m >= 90) return "90+2'";
  if (m >= 45 && match.half === 1) return "45+1'";
  return `${String(m).padStart(2, '0')}:${String(Math.floor((match.minute - m) * 60)).padStart(2, '0')}`;
}
