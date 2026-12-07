// render.js — one job: draw everything on the canvas. Title screen, pitch,
// crowd, players, ball, HUD, tactics panel, event log, banners, full-time
// tally. No game logic lives here; it only reads state.
import { PITCH, STADIUM, TOURNAMENT, TEAMS, LEAGUE_TABLE, CUP_BRACKET, TACTICS, CONTROLS } from './config.js';
import { clockLabel, computeGrade } from './state.js';
import { mulberry32 } from './random.js';

const W = 1280, H = 720;
const crowdDots = (() => {
  const rng = mulberry32(20261207);
  const dots = [];
  for (let i = 0; i < 900; i++) {
    dots.push({ x: rng(), y: rng(), c: ['#f5d76e', '#e74c3c', '#3498db', '#f8f8f8', '#2ecc71', '#e67e22'][Math.floor(rng() * 6)], ph: rng() * 6.28 });
  }
  return dots;
})();

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = 'rgba(8,24,40,0.88)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();
  if (title) {
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 13px Arial';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(title, x + 10, y + 8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 10, y + 26, w - 20, 1);
  }
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px Arial`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.22)';
  rr(ctx, x, y, w, h, 3); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0.02) { rr(ctx, x, y, Math.max(4, w * Math.min(1, frac)), h, 3); ctx.fill(); }
}

// ---------- crowd + pitch ----------
function drawCrowd(ctx, crowd, time) {
  ctx.fillStyle = '#24344d';
  ctx.fillRect(0, 64, W, 54);
  ctx.fillStyle = '#1c2b40';
  ctx.fillRect(0, 570, W, 54);
  const jump = crowd * 7;
  for (let i = 0; i < crowdDots.length; i++) {
    const d = crowdDots[i];
    const top = i % 2 === 0;
    const x = 8 + d.x * (W - 16);
    const baseY = top ? 72 + d.y * 38 : 578 + d.y * 38;
    const y = baseY - Math.abs(Math.sin(time * 6 + d.ph)) * jump * d.y;
    ctx.fillStyle = d.c;
    ctx.fillRect(x, y, 4, 4);
  }
  // Advertising boards between stands and pitch: solid strip, dark text.
  ctx.fillStyle = '#f8f8f8';
  ctx.fillRect(0, 112, W, 16);
  ctx.fillStyle = '#0a1a2e';
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('  LANTERN BAY ARENA  •  HARBOR CUP FINAL  •  27,183 IN ATTENDANCE  •  KICK-OFF 19:45', 8, 120);
}

function drawPitch(ctx) {
  const g = ctx.createLinearGradient(0, PITCH.y, 0, PITCH.y + PITCH.h);
  g.addColorStop(0, '#3fae4e'); g.addColorStop(1, '#2f9a3e');
  ctx.fillStyle = g;
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Mowing stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 8; i += 2) ctx.fillRect(PITCH.x + (i * PITCH.w) / 8, PITCH.y, PITCH.w / 8, PITCH.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line + centre circle + spot.
  ctx.beginPath(); ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y); ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h); ctx.stroke();
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 62, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 4, 0, Math.PI * 2); ctx.fill();
  // Boxes, penalty spots, arcs, corners — both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 130), PITCH.y + 78, 130, PITCH.h - 156);
    ctx.strokeRect(Math.min(x0, x0 + dir * 52), PITCH.y + 148, 52, PITCH.h - 296);
    ctx.beginPath(); ctx.arc(x0 + dir * 92, PITCH.y + PITCH.h / 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + dir * 92, PITCH.y + PITCH.h / 2, 46, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9); ctx.stroke();
    const cy = side === 0 ? PITCH.y : PITCH.y + PITCH.h;
    ctx.beginPath(); ctx.arc(PITCH.x, cy, 12, side === 0 ? 0 : -Math.PI / 2, side === 0 ? Math.PI / 2 : 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w, cy, 12, side === 0 ? Math.PI / 2 : Math.PI, side === 0 ? Math.PI : Math.PI * 1.5); ctx.stroke();
  }
  // Goals.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.x - PITCH.goalW : PITCH.x + PITCH.w;
    const gy = PITCH.y + (PITCH.h - PITCH.goalH) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(gx, gy, PITCH.goalW, PITCH.goalH);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.strokeRect(gx, gy, PITCH.goalW, PITCH.goalH);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath(); ctx.moveTo(gx, gy + (i * PITCH.goalH) / 6); ctx.lineTo(gx + PITCH.goalW, gy + (i * PITCH.goalH) / 6); ctx.stroke();
    }
  }
}

function drawPlayer(ctx, p, isUser, time) {
  const bob = Math.sin(time * 8 + p.index) * 1.5;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  // Shirt.
  ctx.fillStyle = p.kit;
  ctx.beginPath(); ctx.arc(p.x, p.y + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = p.trim; ctx.lineWidth = 2; ctx.stroke();
  // Number.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + bob);
  // Name tag for key players + the user-controlled one.
  if (isUser || p.role === 'ST' || p.role === 'AM') {
    ctx.font = 'bold 10px Arial';
    const w = ctx.measureText(p.name).width + 8;
    ctx.fillStyle = 'rgba(8,24,40,0.85)';
    rr(ctx, p.x - w / 2, p.y - 30 + bob, w, 14, 4); ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - 27 + bob);
  }
  if (isUser) {
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.moveTo(p.x - 6, p.y - 26 + bob); ctx.lineTo(p.x + 6, p.y - 26 + bob); ctx.lineTo(p.x, p.y - 19 + bob); ctx.closePath(); ctx.fill();
  }
  // Low stamina: red ring.
  if (p.stamina < 45) {
    ctx.strokeStyle = '#ff5a4d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x, p.y + bob, 14, -0.6, 0.6); ctx.stroke();
  }
}

function drawBall(ctx, ball, time) {
  const shadowScale = 1 - Math.min(0.5, ball.z / 120);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(ball.x, ball.y + 6, 8 * shadowScale, 3, 0, 0, Math.PI * 2); ctx.fill();
  const by = ball.y - ball.z * 0.9;
  // Motion trail when fast.
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > 4) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ball.x - ball.vx * 2.2, by - ball.vy * 2.2); ctx.lineTo(ball.x, by); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(ball.x, by, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(ball.x - 2, by - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ball.x + 3, by + 2, 1.6, 0, Math.PI * 2); ctx.fill();
}

// ---------- HUD ----------
function drawTopBar(ctx, match) {
  ctx.fillStyle = '#0a1a2e';
  ctx.fillRect(0, 0, W, 64);
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(0, 60, W, 4);
  text(ctx, `${TOURNAMENT.name} • ${TOURNAMENT.round} • ${TOURNAMENT.season}`, 16, 10, 13, '#ffd94d', 'left');
  text(ctx, `${STADIUM.name} — ${STADIUM.attendance.toLocaleString()} FANS`, 16, 32, 12, '#9fc3e8', 'left');
  // Score block, centred and huge.
  const cx = W / 2;
  text(ctx, TEAMS.home.abbr, cx - 210, 12, 20, '#ffffff', 'right');
  text(ctx, `${match.scoreHome}`, cx - 92, 4, 44, '#ffffff', 'center');
  text(ctx, '–', cx, 8, 36, '#ffd94d', 'center');
  text(ctx, `${match.scoreAway}`, cx + 92, 4, 44, '#ffffff', 'center');
  text(ctx, TEAMS.away.abbr, cx + 210, 12, 20, '#ffffff', 'left');
  text(ctx, clockLabel(match), cx, 47, 11, '#9fc3e8', 'center');
  // Right: half + threat + countdown.
  text(ctx, match.half === 1 ? '1ST HALF' : '2ND HALF', W - 16, 8, 14, '#ffffff', 'right');
  const threat = match.scoreHome > match.scoreAway
    ? `LEAD ${match.scoreHome}-${match.scoreAway} — HOLD IT`
    : match.scoreHome < match.scoreAway ? `DOWN ${match.scoreHome}-${match.scoreAway} — NEED A GOAL` : 'LEVEL — NEXT GOAL WINS THE CUP';
  text(ctx, threat, W - 16, 28, 12, match.scoreHome >= match.scoreAway ? '#7be495' : '#ff8a7a', 'right');
  text(ctx, match.phase === 'fulltime' ? 'FULL TIME 90:00' : `90:00 — ${Math.max(0, 90 - Math.floor(match.minute))} MIN TO GLORY`, W - 16, 46, 11, '#ffd94d', 'right');
}

function drawLeftPanel(ctx, match, players) {
  panel(ctx, 8, 128, 196, 300, 'TACTICS • 2-2-1  vs  2-2-1');
  const home = players.filter((p) => p.team === 'home');
  text(ctx, 'HARBOR LIGHTS — STAMINA', 18, 162, 11, '#9fc3e8', 'left');
  home.forEach((p, i) => {
    const y = 182 + i * 26;
    text(ctx, `${p.num} ${p.name.split(' ')[1].toUpperCase()}`, 18, y, 11, '#ffffff', 'left');
    const col = p.stamina > 65 ? '#7be495' : p.stamina > 45 ? '#ffd94d' : '#ff5a4d';
    bar(ctx, 108, y + 1, 78, 9, p.stamina / 100, col);
    text(ctx, `${Math.round(p.stamina)}%`, 190, y, 10, col, 'right');
  });
  text(ctx, `SUBS LEFT: ${match.subsLeft}  •  COACH: MARA VOSS`, 18, 344, 11, '#ffd94d', 'left');
  text(ctx, 'PRESS 1-4 TO CHANGE THE PLAN', 18, 362, 11, '#ffffff', 'left');
  TACTICS.forEach((t, i) => {
    const y = 380 + i * 0;
    void y; void t; void i;
  });
  // Decision box.
  panel(ctx, 8, 434, 196, 128, 'DECISION — COUNTER?');
  text(ctx, '3 v 2 BREAK — 88TH MIN', 18, 466, 11, '#ffffff', 'left');
  text(ctx, '1  PASS WIDE — LOW RISK', 18, 486, 12, '#7be495', 'left');
  text(ctx, '2  THROUGH BALL — HIGH RISK', 18, 504, 12, '#ff8a7a', 'left');
  text(ctx, '3  COUNTER — SHOOT NOW', 18, 522, 12, '#ffd94d', 'left');
  text(ctx, '4  HOLD — RECYCLE +4%', 18, 540, 12, '#9fc3e8', 'left');
}

function drawRightPanel(ctx, match) {
  panel(ctx, 1076, 128, 196, 300, 'MATCH LOG • LIVE');
  const evs = match.events.slice(-8);
  evs.forEach((e, i) => {
    const y = 162 + i * 32;
    const col = e.kind === 'goal' ? '#ffd94d' : '#ffffff';
    text(ctx, `${String(e.minute).padStart(2, '0')}'`, 1086, y, 11, '#9fc3e8', 'left');
    ctx.fillStyle = col;
    ctx.font = 'bold 11px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    wrapText(ctx, e.text, 1118, y, 146, 12);
  });
  panel(ctx, 1076, 434, 196, 128, 'COMMENTARY');
  const last = match.events[match.events.length - 1];
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Arial'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  wrapText(ctx, last ? `"${last.text}"` : '"And we are underway at Lantern Bay!"', 1086, 466, 176, 16);
  text(ctx, '— DARA QUILL, HARBOR RADIO', 1086, 536, 10, '#9fc3e8', 'left');
}

function wrapText(ctx, s, x, y, maxW, lh) {
  const words = s.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy); yy += lh; line = w;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

function drawBottomBar(ctx, match) {
  ctx.fillStyle = '#0a1a2e';
  ctx.fillRect(0, 624, W, 96);
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(0, 624, W, 3);
  const s = match.stats;
  const possH = Math.round(s.possHome);
  text(ctx, `POSSESSION  HBR ${possH}% — ${100 - possH}% NOR`, 16, 636, 13, '#ffffff', 'left');
  bar(ctx, 16, 656, 220, 8, possH / 100, '#1d6fe0');
  text(ctx, `SHOTS ${s.shotsHome}-${s.shotsAway}   ON TARGET ${s.onTargetHome}-${s.onTargetAway}   SAVES ${s.savesHome}-${s.savesAway}   CORNERS ${s.corners}`, 16, 672, 12, '#9fc3e8', 'left');
  text(ctx, 'TOP SCORER: KIAN SOLBERG 14 GOALS THIS CUP', 16, 694, 12, '#ffd94d', 'left');
  const cx = 640;
  text(ctx, 'WASD MOVE  •  SPACE PASS  •  S / CLICK GOAL SHOOT  •  SHIFT SPRINT  •  1-4 TACTIC  •  P PAUSE', cx, 640, 12, '#ffffff', 'center');
  text(ctx, 'MODE: ' + (match.mode === 'cup' ? 'CUP — FINAL' : match.mode === 'league' ? 'LEAGUE — MATCHDAY 12' : 'PENALTY SHOOTOUT — BEST OF 5'), cx, 664, 12, '#9fc3e8', 'center');
  text(ctx, 'CLICK THE PITCH TO PASS THERE  •  CLICK A GOAL TO SHOOT', cx, 688, 12, '#9fc3e8', 'center');
}

function drawBanner(ctx, match, time) {
  if (!match.banner) return;
  const now = performance.now() / 1000; // same clock showBanner uses
  if (now > match.bannerUntil) { match.banner = null; return; }
  const cx = W / 2, cy = 300;
  ctx.fillStyle = 'rgba(8,24,40,0.82)';
  rr(ctx, cx - 330, cy - 52, 660, 104, 12); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, match.banner.text, cx, cy - 40, 52, '#ffd94d', 'center');
  if (match.banner.sub) text(ctx, match.banner.sub, cx, cy + 22, 18, '#ffffff', 'center');
}

// ---------- screens ----------
function drawTitle(ctx, match, time) {
  ctx.fillStyle = '#0d2138';
  ctx.fillRect(0, 0, W, H);
  // Sky glow + stadium silhouette.
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, '#123a5e'); g.addColorStop(1, '#0d2138');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, 420);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1080, 110, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 26; i++) ctx.fillRect(40 + i * 48, 300 + ((i * 37) % 60), 34, 120);
  // Title block.
  text(ctx, 'HARBOR CUP FINAL', 64, 56, 20, '#ffd94d', 'left');
  text(ctx, 'HARBOR LIGHTS', 64, 84, 64, '#ffffff', 'left');
  text(ctx, 'vs NORTHGATE ROVERS', 64, 152, 40, '#9fc3e8', 'left');
  text(ctx, '6 TEAMS  •  12 PLAYERS  •  4 TACTICS  •  3 MODES  •  1 CUP — 90+2\' WINNER DECIDES IT', 64, 206, 15, '#ffd94d', 'left');
  text(ctx, 'CUP FINAL — TONIGHT 19:45, LANTERN BAY ARENA. WIN IT IN 90 MINUTES OR HOLD YOUR NERVE FROM THE SPOT.', 64, 232, 13, '#ffffff', 'left');
  // Records panel.
  panel(ctx, 64, 268, 360, 190, 'RECORDS');
  const recs = [
    ['BEST SCORE', '14,260'],
    ['MATCHES WON', '19  •  7 CUP WINS'],
    ['TOP SCORER', 'KIAN SOLBERG — 14'],
    ['CLEAN SHEETS', '6'],
    ['LAST RESULT', 'HBR 2-1 SALTMARKET (SF)'],
  ];
  recs.forEach((r, i) => {
    text(ctx, r[0], 78, 300 + i * 28, 13, '#9fc3e8', 'left');
    text(ctx, r[1], 410, 300 + i * 28, 13, '#ffffff', 'right');
  });
  // Mode menu.
  panel(ctx, 448, 268, 360, 190, 'CHOOSE YOUR MODE — CLICK OR PRESS 1 / 2 / 3');
  const modes = [
    ['1', 'CUP', 'Knockout — QF, SF, then the Final tonight'],
    ['2', 'LEAGUE', 'Matchday 12 — top of the table, 1 pt clear'],
    ['3', 'PENALTIES', 'Shootout — best of 5, sudden death'],
  ];
  modes.forEach((m, i) => {
    const y = 302 + i * 48;
    ctx.fillStyle = '#ffd94d';
    rr(ctx, 462, y - 2, 30, 30, 6); ctx.fill();
    text(ctx, m[0], 477, y + 3, 18, '#0a1a2e', 'center');
    text(ctx, m[1], 502, y, 16, '#ffffff', 'left');
    text(ctx, m[2], 502, y + 22, 11, '#9fc3e8', 'left');
  });
  // Bracket + league.
  panel(ctx, 832, 268, 384, 190, 'ROAD TO THE FINAL');
  const bracketRows = [
    'QF  HARBOR 3-1 CINDER QUAY',
    'QF  NORTHGATE 2-0 BEACON',
    'SF  HARBOR 2-1 SALTMARKET',
    'SF  NORTHGATE 4-0 OLD FERRY',
    'F   HARBOR v NORTHGATE — TONIGHT',
  ];
  bracketRows.forEach((row, i) => {
    text(ctx, row, 846, 300 + i * 26, 12, i === 4 ? '#ffd94d' : '#ffffff', 'left');
  });
  text(ctx, 'LEAGUE: 1 HARBOR 26  •  2 NORTHGATE 25  •  3 SALTMARKET 21', 846, 434, 11, '#ffd94d', 'left');
  // Teams strip.
  panel(ctx, 64, 482, 1152, 150, 'TONIGHT\'S TEAMS — 12 NAMED PLAYERS, NUMBERED SHIRTS');
  const all = [
    ['HBR', '#1d6fe0', '1 KESSLER (GK)', '4 FENN', '5 HALE', '7 MAREK', '8 ALDEN', '9 SOLBERG'],
    ['NOR', '#d21f2b', '1 OKAFOR (GK)', '3 BRANDT', '6 CARROW', '11 DRAPER', '10 WREN', '9 PERRIN'],
  ];
  all.forEach((row, ri) => {
    const y = 516 + ri * 52;
    ctx.fillStyle = row[1];
    rr(ctx, 78, y, 52, 34, 6); ctx.fill();
    text(ctx, row[0], 104, y + 9, 15, '#fff', 'center');
    row.slice(2).forEach((name, i) => text(ctx, name, 148 + i * 176, y + 9, 13, '#ffffff', 'left'));
  });
  text(ctx, 'PRESS 1 FOR CUP  •  2 FOR LEAGUE  •  3 FOR PENALTIES  •  CLICK A MODE ABOVE', 640, 668, 14, '#ffd94d', 'center');
  void time;
}

function drawFullTime(ctx, match) {
  ctx.fillStyle = 'rgba(6,16,28,0.92)';
  ctx.fillRect(0, 0, W, H);
  const won = match.scoreHome > match.scoreAway;
  const drawn = match.scoreHome === match.scoreAway;
  text(ctx, won ? 'CHAMPIONS!' : drawn ? 'ALL SQUARE' : 'BEATEN AT THE DEATH', 640, 40, 56, won ? '#ffd94d' : '#ffffff', 'center');
  text(ctx, won ? 'HARBOR LIGHTS FC WIN THE HARBOR CUP  •  LANTERN BAY ARENA ERUPTS' : 'FULL TIME AT LANTERN BAY ARENA', 640, 108, 16, '#9fc3e8', 'center');
  text(ctx, `HARBOR ${match.scoreHome} – ${match.scoreAway} NORTHGATE`, 640, 140, 40, '#ffffff', 'center');
  // Scorers.
  text(ctx, 'SCORERS', 200, 210, 14, '#ffd94d', 'left');
  match.scorers.forEach((s, i) => {
    text(ctx, `${s.minute}  ${s.name}  (${s.team === 'home' ? 'HBR' : 'NOR'})`, 200, 234 + i * 22, 13, '#ffffff', 'left');
  });
  if (!match.scorers.length) text(ctx, 'No goals — a goalless final.', 200, 234, 13, '#ffffff', 'left');
  // Tally.
  panel(ctx, 640, 200, 440, 250, 'THE TALLY');
  (match.tally || []).forEach((row, i) => {
    const y = 234 + i * 30;
    text(ctx, row.label.toUpperCase(), 660, y, 13, '#9fc3e8', 'left');
    text(ctx, `${row.home}  —  ${row.away}`, 1060, y, 13, '#ffffff', 'right');
  });
  // Grade.
  const g = computeGrade(match);
  panel(ctx, 200, 330, 400, 120, 'YOUR GRADE');
  text(ctx, match.grade || g.grade, 400, 356, 64, '#ffd94d', 'center');
  text(ctx, `MATCH RATING ${g.grade} — ${g.pts} PTS`, 400, 424, 12, '#ffffff', 'center');
  // Next match pick.
  panel(ctx, 640, 470, 440, 120, 'NEXT MATCH — PICK ONE');
  text(ctx, '1  LEAGUE: HARBOR vs SALTMARKET — SUNDAY', 660, 502, 13, '#ffffff', 'left');
  text(ctx, '2  CUP DEFENCE: HARBOR vs CINDER QUAY', 660, 526, 13, '#ffffff', 'left');
  text(ctx, '3  REMATCH: HARBOR vs NORTHGATE — AGAIN', 660, 550, 13, '#ffffff', 'left');
  text(ctx, 'PRESS R TO PLAY AGAIN  •  PRESS 1 / 2 / 3 FOR THE NEXT MATCH', 640, 620, 14, '#ffd94d', 'center');
  text(ctx, 'CUP FINAL — 90+2\' WINNER  •  KIAN SOLBERG 9\' + 90+2\'  •  BEST: 14,260', 640, 660, 13, '#9fc3e8', 'center');
}

function drawPenalties(ctx, match) {
  const s = match.shootout;
  ctx.fillStyle = 'rgba(6,16,28,0.88)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'PENALTY SHOOTOUT', 640, 60, 48, '#ffd94d', 'center');
  text(ctx, 'BEST OF 5 — SUDDEN DEATH AFTER THAT. CLICK A CORNER TO PLACE YOUR SHOT.', 640, 122, 15, '#ffffff', 'center');
  text(ctx, `HARBOR ${s.home}  –  ${s.away} NORTHGATE`, 640, 160, 36, '#ffffff', 'center');
  text(ctx, `ROUND ${s.round} OF 5  •  ${s.turn === 'home' ? 'YOUR KICK — KIAN SOLBERG STEPS UP' : 'NORTHGATE TO KICK — BRAM OKAFOR IN GOAL'}`, 640, 210, 15, '#9fc3e8', 'center');
  // Goal + corners.
  const gx = 440, gy = 280, gw = 400, gh = 180;
  ctx.fillStyle = '#2f9a3e'; ctx.fillRect(gx - 20, gy - 20, gw + 40, gh + 40);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(gx, gy, gw, gh);
  const corners = [
    { x: gx + 30, y: gy + 30, label: 'TOP LEFT' },
    { x: gx + gw - 30, y: gy + 30, label: 'TOP RIGHT' },
    { x: gx + 30, y: gy + gh - 30, label: 'LOW LEFT' },
    { x: gx + gw - 30, y: gy + gh - 30, label: 'LOW RIGHT' },
  ];
  corners.forEach((c) => {
    ctx.fillStyle = 'rgba(255,217,77,0.9)';
    ctx.beginPath(); ctx.arc(c.x, c.y, 16, 0, Math.PI * 2); ctx.fill();
    text(ctx, c.label, c.x, c.y + 24, 11, '#ffffff', 'center');
  });
  text(ctx, '⚽ BALL ON THE SPOT — 12 YARDS OUT', 640, gy + gh + 30, 13, '#ffffff', 'center');
  // Kick history.
  s.history.forEach((h, i) => {
    text(ctx, `${h}`, 640, 540 + i * 20, 12, '#ffffff', 'center');
  });
  text(ctx, 'CLICK A YELLOW CIRCLE TO SHOOT  •  THE KEEPER GUESSES — TOP CORNERS BEAT HIM MOST', 640, 668, 13, '#ffd94d', 'center');
}

export function render(ctx, game) {
  const { match, players, ball, user, time, paused } = game;
  ctx.clearRect(0, 0, W, H);
  if (match.phase === 'title') { drawTitle(ctx, match, time); return; }
  if (match.phase === 'fulltime') {
    drawTopBar(ctx, match);
    drawCrowd(ctx, match.crowd, time);
    drawPitch(ctx);
    drawFullTime(ctx, match);
    return;
  }
  if (match.phase === 'penalties') {
    drawTopBar(ctx, match);
    drawPenalties(ctx, match);
    drawBottomBar(ctx, match);
    return;
  }
  // Live match (play / kickoff / goal / halftime).
  drawTopBar(ctx, match);
  drawCrowd(ctx, match.crowd, time);
  drawPitch(ctx);
  for (const p of players) drawPlayer(ctx, p, p === user, time);
  drawBall(ctx, ball, time);
  drawLeftPanel(ctx, match, players);
  drawRightPanel(ctx, match);
  drawBottomBar(ctx, match);
  drawBanner(ctx, match, time);
  if (match.phase === 'halftime') {
    ctx.fillStyle = 'rgba(6,16,28,0.75)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'HALF TIME', 640, 280, 56, '#ffd94d', 'center');
    text(ctx, `HARBOR ${match.scoreHome} – ${match.scoreAway} NORTHGATE  •  SECOND HALF STARTS IN A MOMENT`, 640, 350, 16, '#ffffff', 'center');
    text(ctx, 'COACH VOSS: "KEEP THE BALL. MAKE THEM CHASE."', 640, 386, 15, '#9fc3e8', 'center');
  }
  if (paused) {
    ctx.fillStyle = 'rgba(6,16,28,0.82)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'TACTICS — PAUSED', 640, 90, 44, '#ffd94d', 'center');
    text(ctx, 'FORMATION 2-2-1  •  PRESSING: HIGH  •  TEMPO: QUICK  •  WIDTH: WIDE', 640, 150, 15, '#ffffff', 'center');
    panel(ctx, 240, 190, 800, 300, 'FORMATION — HARBOR LIGHTS 2-2-1 (6-A-SIDE)');
    const spots = [
      ['1', 'KESSLER', 300, 340], ['4', 'FENN', 460, 260], ['5', 'HALE', 460, 420],
      ['7', 'MAREK', 660, 230], ['8', 'ALDEN', 660, 340], ['9', 'SOLBERG', 880, 340],
    ];
    spots.forEach(([num, name, x, y]) => {
      ctx.fillStyle = '#1d6fe0';
      ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, num, x, y - 10, 18, '#fff', 'center');
      text(ctx, name, x, y + 32, 11, '#fff', 'center');
    });
    text(ctx, 'STAMINA WATCH: ALDEN 58% — SUB HIM AT 70\' OR LOSE THE MIDFIELD', 640, 520, 14, '#ff8a7a', 'center');
    text(ctx, 'PRESS P TO RESUME  •  1-4 TO CHANGE THE PLAN', 640, 556, 14, '#ffd94d', 'center');
  }
}

export { W, H };
