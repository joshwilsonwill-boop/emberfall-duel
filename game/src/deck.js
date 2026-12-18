// deck.js - seeded random numbers and deck building / drawing.

import { SUIT_ORDER, makeCard } from './cards.js';

// Small deterministic PRNG so screenshot states and replays are stable.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function shuffle(list, rng) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 40 cards: each suit holds values 2 through 9, plus a second copy of 4 and 7.
export function buildDeck(rng) {
  const cards = [];
  for (const suit of SUIT_ORDER) {
    for (let v = 2; v <= 9; v++) cards.push(makeCard(suit, v));
    cards.push(makeCard(suit, 4));
    cards.push(makeCard(suit, 7));
  }
  return shuffle(cards, rng);
}

export function drawCards(state, who, count, now) {
  const hand = who === 'player' ? state.hand : state.oppHand;
  const drawn = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard, state.rng);
      state.discard = [];
    }
    if (hand.length >= 7) break;
    const card = state.deck.pop();
    card.born = now + drawn.length * 90;
    hand.push(card);
    drawn.push(card);
  }
  return drawn;
}
