// main.js - Emberfall Duel game state and turn flow.
// Play cards against the Warden: read its telegraphed intent, counter its
// suit, chain suits and run values in sequence for combo bonuses.

import { SUITS, beats } from './cards.js';
import { makeRng, buildDeck, drawCards } from './deck.js';
import { chooseIntent } from './opponent.js';
import { drawGame, drawTitle, drawEnd } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState(seed) {
  return {
    phase: 'title',
    rng: makeRng(seed),
    deck: [], discard: [], hand: [], oppHand: [],
    hp: 30, maxHp: 30, shield: 0,
    oppHp: 30, oppMax: 30, oppShield: 0, oppCharge: 0,
    energy: 3, maxEnergy: 3,
    round: 1, score: 0,
    intent: null, lastPlayed: null, lastPlayedAt: 0,
    turnPlays: [], hover: -1, selected: -1,
    log: '', comboText: '', comboUntil: 0,
    floaters: [], particles: [],
    shakeUntil: 0, shakeMag: 0, flashUntil: 0
  };
}

let state = freshState(20261218);

function floater(text, x, y, color, size = 36) {
  state.floaters.push({ text, x, y, color, size, born: performance.now() });
}

function burst(x, y, color, count = 22) {
  const now = performance.now();
  for (let i = 0; i < count; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = 40 + state.rng() * 150;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
      color, born: now, life: 750 + state.rng() * 500,
      size: 6 + state.rng() * 8, spin: state.rng() * 2 - 1
    });
  }
}

function confetti() {
  const colors = ['#e4572e', '#3f9e4d', '#2277c8', '#8b5cf6', '#ffd94d'];
  const now = performance.now();
  for (let i = 0; i < 130; i++) {
    state.particles.push({
      x: 120 + state.rng() * 1040, y: -20 - state.rng() * 160,
      vx: (state.rng() - 0.5) * 90, vy: 120 + state.rng() * 150,
      color: colors[i % colors.length], born: now,
      life: 2400 + state.rng() * 900, size: 8 + state.rng() * 9,
      spin: state.rng() * 2 - 1
    });
  }
}

function setIntent() {
  state.intent = chooseIntent(state);
  if (state.intent.kind === 'attack') state.oppCharge = 0;
}

function startGame() {
  const seed = (Date.now() % 2147483647) || 1;
  state = freshState(seed);
  state.phase = 'playing';
  state.deck = buildDeck(state.rng);
  const now = performance.now();
  drawCards(state, 'player', 5, now);
  drawCards(state, 'opp', 5, now);
  setIntent();
  state.log = 'Your move. Counter the Warden suit, chain your own.';
  sfx.deal();
}

function damageOpponent(amount, suitId) {
  const blocked = Math.min(state.oppShield, amount);
  state.oppShield -= blocked;
  const dealt = amount - blocked;
  state.oppHp -= dealt;
  state.score += dealt * 10 + blocked * 4;
  floater(blocked && !dealt ? `Blocked ${blocked}` : `-${dealt}`, 122, 188, '#ff7a4d', dealt >= 8 ? 46 : 36);
  burst(640, 210, SUITS[suitId].color, dealt >= 8 ? 34 : 18);
  if (dealt >= 8) {
    const now = performance.now();
    state.shakeUntil = now + 320;
    state.shakeMag = 7;
    state.flashUntil = now + 220;
  }
  sfx.hit(dealt >= 8);
  return dealt;
}

function damagePlayer(amount, suitId) {
  const blocked = Math.min(state.shield, amount);
  state.shield -= blocked;
  const dealt = amount - blocked;
  state.hp -= dealt;
  floater(blocked && !dealt ? `Blocked ${blocked}` : `-${dealt}`, 122, 468, '#ff5a5a', dealt >= 8 ? 46 : 36);
  burst(640, 470, SUITS[suitId].color, dealt >= 8 ? 34 : 18);
  if (dealt >= 8) {
    const now = performance.now();
    state.shakeUntil = now + 320;
    state.shakeMag = 8;
    state.flashUntil = now + 220;
  }
  sfx.hit(dealt >= 8);
  return dealt;
}

function checkEnd() {
  if (state.oppHp <= 0) {
    state.phase = 'won';
    state.score += state.hp * 25 + Math.max(0, 12 - state.round) * 100;
    confetti();
    sfx.win();
    return true;
  }
  if (state.hp <= 0) {
    state.phase = 'lost';
    sfx.lose();
    return true;
  }
  return false;
}

function playCard(index) {
  if (state.phase !== 'playing') return;
  const card = state.hand[index];
  if (!card) return;
  if (card.cost > state.energy) {
    state.log = `Not enough energy for ${SUITS[card.suit].name} ${card.value}.`;
    sfx.denied();
    return;
  }
  state.hand.splice(index, 1);
  state.energy -= card.cost;
  state.hover = -1;
  state.selected = -1;
  state.lastPlayed = card;
  state.lastPlayedAt = performance.now();
  sfx.play();

  // Combo rules: chain the same suit for +2, run values in sequence for +3.
  const prev = state.turnPlays[state.turnPlays.length - 1];
  let bonus = 0;
  const tags = [];
  if (prev && prev.suit === card.suit) { bonus += 2; tags.push(`CHAIN +2`); }
  if (prev && Math.abs(prev.value - card.value) === 1) { bonus += 3; tags.push(`RUN +3`); }

  // Counter rule: beating the intent suit adds +3 power and weakens it.
  let countered = false;
  if (state.intent && beats(card.suit, state.intent.suit)) {
    bonus += 3;
    countered = true;
    tags.push('COUNTER +3');
    if (state.intent.kind === 'attack' || state.intent.kind === 'drain') {
      state.intent.amount = Math.max(0, state.intent.amount - 3);
    }
  }
  if (tags.length) {
    state.comboText = `${tags.join(' + ')} - ${SUITS[card.suit].name} ${card.value}`;
    state.comboUntil = performance.now() + 1800;
    state.score += bonus * 15;
    sfx.combo();
  } else {
    state.comboText = '';
  }
  state.turnPlays.push(card);

  const v = card.value;
  if (card.suit === 'ember') {
    damageOpponent(v + bonus, card.suit);
    state.log = `Ember ${v} strikes${countered ? ' and blunts the intent' : ''}.`;
  } else if (card.suit === 'thorn') {
    state.shield += v + bonus;
    floater(`Shield +${v + bonus}`, 150, 470, '#9fd8ff', 30);
    sfx.shield();
    damageOpponent(2, card.suit);
    state.log = `Thorn ${v} raises your shield and pricks back.`;
  } else if (card.suit === 'tide') {
    const heal = Math.min(state.maxHp - state.hp, Math.ceil(v / 2) + bonus);
    state.hp += heal;
    floater(`+${heal} life`, 150, 470, '#7be382', 32);
    sfx.heal();
    if (v >= 6) { drawCards(state, 'player', 1, performance.now()); sfx.deal(); }
    state.log = `Tide ${v} mends you${v >= 6 ? ' and draws a card' : ''}.`;
  } else {
    damageOpponent(Math.ceil(v / 2) + bonus, card.suit);
    drawCards(state, 'player', 1, performance.now());
    sfx.deal();
    state.log = `Gale ${v} gusts through and draws a card.`;
  }

  state.discard.push(card);
  checkEnd();
}

function opponentActs() {
  const intent = state.intent;
  if (!intent) return;
  // The Warden spends a card from its hand to act.
  if (state.oppHand.length) {
    const i = Math.floor(state.rng() * state.oppHand.length);
    state.discard.push(state.oppHand.splice(i, 1)[0]);
  }
  if (intent.kind === 'attack') {
    state.log = `The Warden attacks for ${intent.amount}.`;
    damagePlayer(intent.amount, intent.suit);
  } else if (intent.kind === 'drain') {
    const dealt = damagePlayer(intent.amount, intent.suit);
    const healed = Math.min(state.oppMax - state.oppHp, dealt);
    state.oppHp += healed;
    state.log = `The Warden drains ${dealt} life from you.`;
  } else if (intent.kind === 'guard') {
    state.oppShield += intent.amount;
    const healed = Math.min(state.oppMax - state.oppHp, 3);
    state.oppHp += healed;
    floater(`Shield +${intent.amount}`, 122, 188, '#9fd8ff', 30);
    sfx.shield();
    state.log = 'The Warden guards and mends.';
  } else if (intent.kind === 'charge') {
    state.oppCharge += intent.amount;
    floater(`Charge +${intent.amount}`, 122, 188, '#ffd94d', 32);
    sfx.combo();
    state.log = 'The Warden charges. Its next attack will hurt.';
  }
}

function nextRound() {
  state.round += 1;
  state.maxEnergy = Math.min(5, 3 + Math.floor((state.round - 1) / 2));
  state.energy = state.maxEnergy;
  state.shield = Math.floor(state.shield / 2);
  state.oppShield = Math.floor(state.oppShield / 2);
  state.turnPlays = [];
  const now = performance.now();
  drawCards(state, 'player', Math.max(0, 5 - state.hand.length), now);
  drawCards(state, 'opp', Math.max(0, 5 - state.oppHand.length), now);
  setIntent();
  state.phase = 'playing';
  state.log = `Round ${state.round}. Read the intent, then strike.`;
  sfx.deal();
}

function endTurn() {
  if (state.phase !== 'playing') return;
  state.phase = 'enemy';
  state.hover = -1;
  state.comboText = '';
  setTimeout(() => {
    opponentActs();
    if (checkEnd()) return;
    setTimeout(nextRound, 700);
  }, 750);
}

const actions = {
  start: startGame,
  playCard,
  endTurn,
  hover(i) { state.hover = i; },
  select(i) { state.selected = i; state.hover = i; },
  toggleMute() { toggleMute(); }
};

attachInput(canvas, () => state, actions);

function frame(now) {
  state.floaters = state.floaters.filter((f) => now - f.born < 1200);
  state.particles = state.particles.filter((p) => now - p.born < p.life);
  if (state.phase === 'title') drawTitle(ctx, state, now);
  else if (state.phase === 'won' || state.phase === 'lost') drawEnd(ctx, state, now);
  else drawGame(ctx, state, now);
  requestAnimationFrame(frame);
}

// Screenshot staging: one synchronous deterministic paint, then ready.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const now = performance.now();
  state = stageShot(freshState(4242), shot, now);
  if (state.phase === 'title') drawTitle(ctx, state, now);
  else if (state.phase === 'won' || state.phase === 'lost') drawEnd(ctx, state, now);
  else drawGame(ctx, state, now);
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
