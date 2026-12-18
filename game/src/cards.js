// cards.js - the four original suits, their colours, shapes and effects.
// Ember burns Thorn, Thorn drinks Tide, Tide drowns Gale, Gale scatters Ember.

export const SUITS = {
  ember: {
    id: 'ember', name: 'EMBER', shape: 'flame', beats: 'thorn',
    color: '#e4572e', dark: '#8f2d12', light: '#ffd9c4',
    verb: 'Strike', blurb: 'Damage = value'
  },
  thorn: {
    id: 'thorn', name: 'THORN', shape: 'diamond', beats: 'tide',
    color: '#3f9e4d', dark: '#1d5c2a', light: '#d2f2d8',
    verb: 'Guard', blurb: 'Shield, deal 2'
  },
  tide: {
    id: 'tide', name: 'TIDE', shape: 'drop', beats: 'gale',
    color: '#2277c8', dark: '#124a80', light: '#cfe8ff',
    verb: 'Mend', blurb: 'Heal, draw at 6+'
  },
  gale: {
    id: 'gale', name: 'GALE', shape: 'swirl', beats: 'ember',
    color: '#8b5cf6', dark: '#4c2a99', light: '#e7dcff',
    verb: 'Gust', blurb: 'Half damage, draw'
  }
};

export const SUIT_ORDER = ['ember', 'thorn', 'tide', 'gale'];

// The suit that counters (beats) the given suit.
export function counterOf(suitId) {
  return SUIT_ORDER.find((id) => SUITS[id].beats === suitId);
}

export function beats(a, b) {
  return SUITS[a].beats === b;
}

let nextId = 1;

export function makeCard(suitId, value) {
  const cost = value <= 3 ? 1 : value <= 6 ? 2 : 3;
  return { uid: nextId++, suit: suitId, value, cost, born: 0, flip: 0 };
}

// Short effect lines printed on the card face.
export function effectLines(card) {
  const v = card.value;
  switch (card.suit) {
    case 'ember': return [`Deal ${v}`, 'damage'];
    case 'thorn': return [`Shield ${v}`, 'Deal 2'];
    case 'tide': return [`Heal ${Math.ceil(v / 2)}`, v >= 6 ? 'Draw 1' : ''];
    case 'gale': return [`Deal ${Math.ceil(v / 2)}`, 'Draw 1'];
    default: return ['', ''];
  }
}
