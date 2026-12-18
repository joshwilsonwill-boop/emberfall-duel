// render.js - all drawing. Procedural shapes only, system fonts, no images.

import { SUITS, SUIT_ORDER, effectLines, counterOf } from './cards.js';
import { intentText, intentHint } from './opponent.js';
import { isMuted } from './audio.js';

export const W = 1280;
export const H = 720;
export const CARD_W = 150;
export const CARD_H = 208;
export const HAND_Y = 492;

export const BUTTONS = {
  endTurn: { x: 1052, y: 574, w: 204, h: 62 },
  start: { x: 490, y: 556, w: 300, h: 68 },
  again: { x: 490, y: 540, w: 300, h: 68 }
};

export function handX(count, i) {
  const total = count * CARD_W + (count - 1) * 14;
  return (W - total) / 2 + i * (CARD_W + 14);
}

export function cardRect(state, i, now) {
  const lift = state.hover === i ? 24 : state.selected === i ? 30 : 0;
  const card = state.hand[i];
  const deal = card ? Math.max(0, Math.min(1, (now - card.born) / 320)) : 1;
  const ease = 1 - (1 - deal) * (1 - deal);
  return {
    x: handX(state.hand.length, i),
    y: HAND_Y - lift + (1 - ease) * 240,
    w: CARD_W, h: CARD_H
  };
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// One distinct silhouette per suit, so suits read by shape as well as colour.
export function drawSuitIcon(ctx, suitId, cx, cy, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(3, s * 0.14);
  ctx.lineCap = 'round';
  if (suitId === 'ember') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.75, cy - s * 0.25, cx + s * 0.62, cy + s * 0.45, cx + s * 0.34, cy + s * 0.78);
    ctx.bezierCurveTo(cx + s * 0.12, cy + s * 0.98, cx - s * 0.3, cy + s * 0.95, cx - s * 0.48, cy + s * 0.62);
    ctx.bezierCurveTo(cx - s * 0.72, cy + s * 0.15, cx - s * 0.28, cy - s * 0.35, cx, cy - s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.05, cy + s * 0.48, s * 0.2, s * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (suitId === 'thorn') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.72, cy);
    ctx.lineTo(cx, cy + s);
    ctx.lineTo(cx - s * 0.72, cy);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)';
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.62);
    ctx.lineTo(cx, cy + s * 0.62);
    ctx.stroke();
  } else if (suitId === 'tide') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.bezierCurveTo(cx + s * 0.62, cy - s * 0.1, cx + s * 0.72, cy + s * 0.3, cx + s * 0.55, cy + s * 0.62);
    ctx.bezierCurveTo(cx + s * 0.3, cy + s * 1.02, cx - s * 0.3, cy + s * 1.02, cx - s * 0.55, cy + s * 0.62);
    ctx.bezierCurveTo(cx - s * 0.72, cy + s * 0.3, cx - s * 0.62, cy - s * 0.1, cx, cy - s);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(cx - s * 0.24, cy + s * 0.42, s * 0.14, s * 0.26, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * s * 0.34, cy + Math.sin(a) * s * 0.34, s * 0.52, a + 0.4, a + 2.5);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const suit = SUITS[card.suit];
  const scale = w / CARD_W;
  ctx.save();
  if (opts.angle) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(opts.angle);
    ctx.translate(-w / 2, -h / 2);
    x = 0; y = 0;
  }
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = opts.glow ? 26 : 12;
  ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 14 * scale);
  ctx.fillStyle = opts.dim ? '#cfc9b8' : '#fdf6e3';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.glow ? 5 : 3;
  ctx.strokeStyle = opts.glow ? '#ffd94d' : suit.dark;
  ctx.stroke();

  // Coloured header band with suit name.
  ctx.save();
  rr(ctx, x, y, w, h, 14 * scale);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, 34 * scale);
  ctx.fillStyle = suit.light;
  ctx.fillRect(x, y + h - 58 * scale, w, 58 * scale);
  ctx.restore();

  text(ctx, suit.name, x + w / 2, y + 17 * scale, 19 * scale, '#ffffff');
  drawSuitIcon(ctx, card.suit, x + w / 2, y + h * 0.44, 34 * scale, suit.color);

  // Big value, top left and repeated small at bottom right.
  text(ctx, String(card.value), x + 24 * scale, y + 62 * scale, 44 * scale, suit.dark);
  text(ctx, String(card.value), x + w - 20 * scale, y + h - 72 * scale, 24 * scale, suit.dark);

  // Cost orb, top right.
  ctx.beginPath();
  ctx.arc(x + w - 22 * scale, y + 56 * scale, 17 * scale, 0, Math.PI * 2);
  ctx.fillStyle = '#f5b921';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8a5d00';
  ctx.stroke();
  text(ctx, String(card.cost), x + w - 22 * scale, y + 57 * scale, 22 * scale, '#4a3200');

  const lines = effectLines(card);
  text(ctx, lines[0], x + w / 2, y + h - 38 * scale, 21 * scale, suit.dark);
  if (lines[1]) text(ctx, lines[1], x + w / 2, y + h - 14 * scale, 19 * scale, suit.dark, 'center', 600);
  if (opts.keyLabel) {
    ctx.beginPath();
    ctx.arc(x + 20 * scale, y + h - 20 * scale, 13 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#173a3a';
    ctx.fill();
    text(ctx, opts.keyLabel, x + 20 * scale, y + h - 19 * scale, 16 * scale, '#ffffff');
  }
  ctx.restore();
}

export function drawCardBack(ctx, x, y, w, h, angle = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  rr(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fillStyle = '#5b2333';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8b34b';
  ctx.stroke();
  rr(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 7);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(232,179,75,.65)';
  ctx.stroke();
  drawSuitIcon(ctx, 'ember', 0, -4, w * 0.24, '#e8b34b');
  ctx.restore();
}

function hpBar(ctx, x, y, w, hp, max, color) {
  rr(ctx, x, y, w, 22, 11);
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.fill();
  const frac = Math.max(0, Math.min(1, hp / max));
  if (frac > 0) {
    rr(ctx, x + 2, y + 2, Math.max(18, (w - 4) * frac), 18, 9);
    ctx.fillStyle = color;
    ctx.fill();
  }
  text(ctx, `${Math.max(0, hp)} / ${max}`, x + w / 2, y + 12, 16, '#ffffff');
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(8,32,32,.82)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(232,179,75,.55)';
  ctx.stroke();
}

function drawTable(ctx) {
  const g = ctx.createRadialGradient(640, 350, 120, 640, 360, 820);
  g.addColorStop(0, '#1d5c50');
  g.addColorStop(0.55, '#14453d');
  g.addColorStop(1, '#0a2622');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.beginPath();
  ctx.ellipse(640, 360, 560, 300, 0, 0, Math.PI * 2);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(232,179,75,.4)';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(640, 360, 528, 272, 0, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  ctx.stroke();
  // Faint suit ring in the middle of the felt.
  SUIT_ORDER.forEach((id, i) => {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    drawSuitIcon(ctx, id, 640 + Math.cos(a) * 205, 355 + Math.sin(a) * 108, 20, 'rgba(255,255,255,.14)');
  });
}

function drawFighter(ctx, state, who) {
  const opp = who === 'opp';
  const x = opp ? 24 : 24;
  const y = opp ? 20 : 492;
  panel(ctx, x, y, 196, 128);
  // Portrait medallion, drawn from shapes.
  ctx.beginPath();
  ctx.arc(x + 42, y + 44, 30, 0, Math.PI * 2);
  ctx.fillStyle = opp ? '#5b2333' : '#1d5c50';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8b34b';
  ctx.stroke();
  drawSuitIcon(ctx, opp ? 'ember' : 'gale', x + 42, y + 44, 17, '#ffd94d');
  text(ctx, opp ? 'WARDEN' : 'YOU', x + 134, y + 32, 21, '#ffffff');
  const shield = opp ? state.oppShield : state.shield;
  text(ctx, shield > 0 ? `Shield ${shield}` : 'No shield', x + 132, y + 58, 16,
    shield > 0 ? '#9fd8ff' : 'rgba(255,255,255,.55)', 'center', 600);
  hpBar(ctx, x + 14, y + 84, 168, opp ? state.oppHp : state.hp, opp ? state.oppMax : state.maxHp,
    opp ? '#e4572e' : '#57c84d');
}

function drawIntent(ctx, state, now) {
  const intent = state.intent;
  if (!intent) return;
  const suit = SUITS[intent.suit];
  const pulse = 1 + Math.sin(now / 260) * 0.012;
  ctx.save();
  ctx.translate(640, 186);
  ctx.scale(pulse, pulse);
  rr(ctx, -238, -30, 476, 60, 14);
  ctx.fillStyle = 'rgba(40,10,14,.92)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = suit.color;
  ctx.stroke();
  drawSuitIcon(ctx, intent.suit, -202, 0, 19, suit.color);
  text(ctx, `WARDEN INTENT: ${intentText(intent)} ${suit.name}`, 6, -12, 24, '#ffffff');
  const counter = SUITS[counterOf(intent.suit)];
  text(ctx, intentHint(intent), 6, 15, 17, counter.light, 'center', 600);
  ctx.restore();
}

function drawCenter(ctx, state, now) {
  // Deck and discard piles at the sides of the felt.
  drawCardBack(ctx, 70, 292, 74, 104, -0.06);
  text(ctx, `Deck ${state.deck.length}`, 107, 418, 16, 'rgba(255,255,255,.8)', 'center', 600);
  if (state.discard.length) {
    drawCard(ctx, state.discard[state.discard.length - 1], 1136, 292, 74, 104, { dim: true });
  } else {
    rr(ctx, 1136, 292, 74, 104, 10);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,.3)';
    ctx.stroke();
  }
  text(ctx, `Discard ${state.discard.length}`, 1173, 418, 16, 'rgba(255,255,255,.8)', 'center', 600);

  if (state.lastPlayed) {
    const t = Math.min(1, (now - state.lastPlayedAt) / 380);
    const ease = 1 - (1 - t) * (1 - t);
    const x = 640 - 55 + (1 - ease) * 120;
    const y = 248 + (1 - ease) * 150;
    drawCard(ctx, state.lastPlayed, x, y, 110, 152, { angle: (1 - ease) * 0.35 - 0.04 });
  }
  if (state.comboText && now < state.comboUntil) {
    const t = Math.min(1, (state.comboUntil - now) / 400);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t + 0.25);
    rr(ctx, 440, 414, 400, 44, 22);
    ctx.fillStyle = '#f5b921';
    ctx.fill();
    text(ctx, state.comboText, 640, 437, 24, '#3a2800');
    ctx.restore();
  } else if (state.log) {
    text(ctx, state.log, 640, 437, 19, 'rgba(255,255,255,.88)', 'center', 600);
  }
}

function drawFx(ctx, state, now) {
  for (const p of state.particles) {
    const age = (now - p.born) / p.life;
    if (age < 0 || age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age;
    ctx.translate(p.x + p.vx * age * 2.2, p.y + p.vy * age * 2.2 + age * age * 190);
    ctx.rotate(p.spin * age * 6);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  for (const f of state.floaters) {
    const age = (now - f.born) / 1100;
    if (age < 0 || age > 1) continue;
    ctx.save();
    ctx.globalAlpha = 1 - age * age;
    text(ctx, f.text, f.x, f.y - age * 64, f.size || 36, f.color);
    ctx.restore();
  }
}

function drawButton(ctx, rect, label, sub, enabled = true) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fillStyle = enabled ? '#e4572e' : '#5a5a52';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = enabled ? '#ffd94d' : 'rgba(255,255,255,.3)';
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 - (sub ? 11 : 0), 26, '#ffffff');
  if (sub) text(ctx, sub, rect.x + rect.w / 2, rect.y + rect.h / 2 + 17, 15, 'rgba(255,255,255,.85)', 'center', 600);
  ctx.restore();
}

export function drawGame(ctx, state, now) {
  ctx.save();
  if (now < state.shakeUntil) {
    const m = state.shakeMag * (state.shakeUntil - now) / 320;
    ctx.translate(Math.sin(now * 0.09) * m, Math.cos(now * 0.11) * m * 0.7);
  }
  drawTable(ctx);

  // Opponent hand as fanned backs.
  const n = state.oppHand.length;
  for (let i = 0; i < n; i++) {
    const x = 640 + (i - (n - 1) / 2) * 92 - 41;
    drawCardBack(ctx, x, 24 + Math.abs(i - (n - 1) / 2) * 7, 82, 114, (i - (n - 1) / 2) * 0.07);
  }
  drawFighter(ctx, state, 'opp');
  drawFighter(ctx, state, 'player');

  panel(ctx, 1052, 20, 204, 92);
  text(ctx, `ROUND ${state.round}`, 1154, 44, 24, '#ffffff');
  text(ctx, `Score ${state.score}`, 1154, 74, 19, '#ffd94d', 'center', 600);
  text(ctx, isMuted() ? 'M: sound off' : 'M: sound on', 1154, 130, 15, 'rgba(255,255,255,.6)', 'center', 600);

  drawIntent(ctx, state, now);
  drawCenter(ctx, state, now);

  // Player hand.
  state.hand.forEach((card, i) => {
    const r = cardRect(state, i, now);
    const playable = state.phase === 'playing' && card.cost <= state.energy;
    const counter = state.intent && SUITS[card.suit].beats === state.intent.suit;
    drawCard(ctx, card, r.x, r.y, r.w, r.h, {
      dim: !playable,
      glow: playable && (state.hover === i || counter),
      keyLabel: String(i + 1)
    });
    if (counter && playable) {
      text(ctx, 'COUNTER +3', r.x + r.w / 2, r.y - 16, 17, '#ffd94d');
    }
  });

  // Energy pips and end turn.
  panel(ctx, 1052, 492, 204, 70);
  text(ctx, 'ENERGY', 1154, 512, 16, 'rgba(255,255,255,.75)', 'center', 600);
  for (let i = 0; i < state.maxEnergy; i++) {
    ctx.beginPath();
    ctx.arc(1154 + (i - (state.maxEnergy - 1) / 2) * 34, 540, 12, 0, Math.PI * 2);
    ctx.fillStyle = i < state.energy ? '#f5b921' : 'rgba(255,255,255,.18)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = i < state.energy ? '#8a5d00' : 'rgba(255,255,255,.35)';
    ctx.stroke();
  }
  drawButton(ctx, BUTTONS.endTurn, 'END TURN', 'Space', state.phase === 'playing');
  if (state.phase === 'enemy') {
    text(ctx, 'The Warden acts...', 640, 470, 22, '#ffd94d');
  }

  drawFx(ctx, state, now);
  if (now < state.flashUntil) {
    ctx.fillStyle = `rgba(255,80,40,${0.16 * (state.flashUntil - now) / 220})`;
    ctx.fillRect(-20, -20, W + 40, H + 40);
  }
  ctx.restore();
}

export function drawTitle(ctx, state, now) {
  drawTable(ctx);
  text(ctx, 'EMBERFALL DUEL', 640, 84, 72, '#fdf6e3');
  text(ctx, 'Outplay the Warden. Every suit beats another.', 640, 132, 23, '#ffd94d', 'center', 600);

  SUIT_ORDER.forEach((id, i) => {
    const suit = SUITS[id];
    const x = 640 + (i - 1.5) * 168 - 62;
    const bob = Math.sin(now / 600 + i * 1.4) * 5;
    drawCard(ctx, { suit: id, value: [8, 7, 6, 5][i], cost: [3, 3, 2, 2][i] }, x, 162 + bob, 124, 172, { angle: (i - 1.5) * 0.05 });
    text(ctx, suit.blurb, x + 62, 356, 15, 'rgba(255,255,255,.85)', 'center', 600);
    text(ctx, `beats ${SUITS[suit.beats].name}`, x + 62, 378, 15, suit.light, 'center', 700);
  });

  panel(ctx, 300, 402, 680, 132);
  const lines = [
    'Play cards with mouse or keys 1-5. Energy refills each round.',
    'The Warden telegraphs its intent. Counter its suit for +3.',
    'Chain the same suit, or run values in sequence, for combo bonuses.',
    'Drop the Warden to 0 life before it drops you. M mutes, R restarts.'
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 428 + i * 28, 19, '#ffffff', 'center', 600));
  drawButton(ctx, BUTTONS.start, 'START DUEL', 'Enter');
  drawFx(ctx, state, now);
}

export function drawEnd(ctx, state, now) {
  drawGame(ctx, state, now);
  ctx.fillStyle = state.phase === 'won' ? 'rgba(10,40,24,.72)' : 'rgba(44,10,14,.74)';
  ctx.fillRect(0, 0, W, H);
  const won = state.phase === 'won';
  text(ctx, won ? 'THE WARDEN FALLS' : 'THE WARDEN PREVAILS', 640, 240, 62, '#fdf6e3');
  text(ctx, won ? 'Emberfall is yours. Clean counters, clean chains.' : 'Your hand is spent. Read the intent, counter the suit, try again.',
    640, 294, 22, 'rgba(255,255,255,.9)', 'center', 600);
  panel(ctx, 440, 334, 400, 132);
  text(ctx, `Rounds ${state.round}`, 640, 366, 24, '#ffffff');
  text(ctx, `Score ${state.score}`, 640, 402, 24, '#ffd94d');
  text(ctx, `Life left ${Math.max(0, state.hp)} / ${state.maxHp}`, 640, 438, 22, '#ffffff', 'center', 600);
  drawButton(ctx, BUTTONS.again, 'PLAY AGAIN', 'Enter or R');
  drawFx(ctx, state, now);
}
