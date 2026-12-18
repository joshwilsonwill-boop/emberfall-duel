// shots.js - deterministic staged states for screenshots (?shot=table|title|win|loss).

import { makeCard } from './cards.js';
import { makeRng } from './deck.js';

function hand(specs, now) {
  return specs.map(([suit, value]) => {
    const card = makeCard(suit, value);
    card.born = now - 2000;
    return card;
  });
}

function confetti(now, seed) {
  const rng = makeRng(seed);
  const colors = ['#e4572e', '#3f9e4d', '#2277c8', '#8b5cf6', '#ffd94d'];
  const out = [];
  for (let i = 0; i < 90; i++) {
    out.push({
      x: 140 + rng() * 1000, y: 40 + rng() * 420,
      vx: (rng() - 0.5) * 130, vy: 40 + rng() * 130,
      color: colors[i % colors.length],
      born: now - 350 - rng() * 250, life: 2200,
      size: 9 + rng() * 9, spin: rng() * 2 - 1
    });
  }
  return out;
}

export function stageShot(state, name, now) {
  state.deck = hand(Array.from({ length: 23 }, (_, i) => [['ember', 'thorn', 'tide', 'gale'][i % 4], 2 + (i % 8)]), now);
  state.discard = hand([['thorn', 7], ['ember', 5], ['tide', 4], ['gale', 6], ['ember', 3], ['thorn', 8]], now);
  state.oppHand = hand([['ember', 6], ['tide', 5], ['thorn', 8], ['gale', 4], ['ember', 9]], now);
  state.hand = hand([['gale', 7], ['ember', 8], ['thorn', 6], ['tide', 9], ['ember', 4]], now);
  state.round = 4;
  state.score = 1240;
  state.energy = 3;
  state.maxEnergy = 4;
  state.hp = 22;
  state.shield = 6;
  state.oppHp = 18;
  state.oppShield = 4;
  state.intent = { kind: 'attack', suit: 'ember', amount: 9, label: 'ATTACK' };
  state.lastPlayed = state.discard[0];
  state.lastPlayedAt = now - 2000;
  state.hover = 0;
  state.selected = -1;
  state.log = 'Thorn shield holds. Gale counters the coming Ember attack.';
  state.comboText = 'CHAIN +2 - THORN';
  state.comboUntil = now + 60000;
  state.floaters = [{ text: '-8', x: 122, y: 188, color: '#ff7a4d', born: now - 250, size: 40 }];
  state.particles = [];

  if (name === 'title') {
    state.phase = 'title';
    state.floaters = [];
    state.particles = [];
  } else if (name === 'win') {
    state.phase = 'won';
    state.oppHp = 0;
    state.oppShield = 0;
    state.hp = 14;
    state.round = 7;
    state.score = 2860;
    state.comboText = '';
    state.floaters = [];
    state.intent = null;
    state.log = '';
    state.particles = confetti(now, 1234);
  } else if (name === 'loss') {
    state.phase = 'lost';
    state.hp = 0;
    state.shield = 0;
    state.oppHp = 9;
    state.round = 8;
    state.score = 1730;
    state.comboText = '';
    state.floaters = [];
    state.intent = null;
    state.log = '';
  } else {
    state.phase = 'playing';
  }
  return state;
}
